"""Local mocked tests; no Docker, cloud, provider, or database calls."""
import base64
import io
import zipfile
import importlib.util
import json
from pathlib import Path
from types import SimpleNamespace
import sys
import tempfile
import unittest
from unittest.mock import patch
from datetime import datetime, timedelta, timezone

SCRIPTS = Path(__file__).resolve().parents[1]


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, SCRIPTS / file)
    module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
    return module


probe = load('http_probe', 'teacher-free-http-qualification.py')
worker = load('http_fake_worker', 'teacher-free-http-worker.py')


class Resources(unittest.TestCase):
    def sample(self):
        return {'memory.max': probe.MEMORY, 'memory.swap.max': 0, 'cpu.max': '10000 100000',
                'memory.peak': 350 * 1024 * 1024,
                'memory.events': {'oom': 0, 'oom_kill': 0, 'oom_group_kill': 0},
                'cpu.stat': {'usage_usec': 1000000}}

    def test_pass_requires_actual_resources_health_and_alive_server(self):
        summary = {'passed': True, 'healthPassed': True, 'elapsedSeconds': 160}
        state = {'OOMKilled': False, 'Running': True}
        self.assertTrue(probe.successful(summary, self.sample(), state))
        for change in ({'healthPassed': False}, {'elapsedSeconds': 1051}, {'passed': False}):
            self.assertFalse(probe.successful({**summary, **change}, self.sample(), state))
        for change in ({'Running': False}, {'OOMKilled': True}):
            self.assertFalse(probe.successful(summary, self.sample(), {**state, **change}))
        for change in ({'memory.peak': None}, {'memory.peak': probe.MEMORY + 1}, {'memory.swap.max': 1},
                       {'cpu.max': 'max 100000'}, {'cpu.max': '20000 100000'}, {'memory.events': None},
                       {'memory.events': {'oom': 1, 'oom_kill': 0, 'oom_group_kill': 0}}, {'cpu.stat': None}):
            self.assertFalse(probe.successful(summary, {**self.sample(), **change}, state))

    def test_mounts_readonly_and_actual_entrypoint_preserved(self):
        args = probe.create_arguments('fixture-image', 'grade3-division', Path('/tmp/fixture.json'), Path('/tmp/real.py'))
        self.assertNotIn('--entrypoint', args)
        self.assertEqual(args[args.index('--network') + 1], 'none')
        self.assertEqual(args[args.index('--memory-swap') + 1], '512m')
        mounts = [args[i + 1] for i, a in enumerate(args) if a == '--mount']
        self.assertEqual(len(mounts), 4)
        self.assertTrue(all(m.endswith(',readonly') for m in mounts))
        self.assertTrue(any('dst=/opt/noam/app/remote_worker.real.py' in m for m in mounts))
        self.assertTrue(any('dst=/opt/noam/app/remote_worker.py' in m for m in mounts))
        self.assertFalse(any('PYTHONPATH' in a for a in args))
        self.assertIn('QWEN_API_KEY=' + worker.SYNTHETIC, args)
        self.assertIn('TEACHER_GENERATION_SERVICE_KEY=' + worker.SYNTHETIC, args)

    def test_cgroup_missing_metrics_fail_closed(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.assertFalse(probe.limits_match(probe.metrics(Path(tmp))))


class OfflineTransport(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.patch = patch.object(worker, 'ROOT', Path(self.temp.name)); self.patch.start()
        self.addCleanup(self.patch.stop)
        # The host probes only the offline transport. The follow-on constrained
        # image executes the real worker with its pinned Python dependencies.
        self.real = SimpleNamespace(BUCKET='teacher-generation-private', ARTIFACT_LIMIT=15728640,
                                    ARTIFACT_MIMES={'application/pdf',
                                                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})
        worker.bind(self.real, {'lesson': 'synthetic'}, {'raw': 'synthetic'}, {'canonical': True})
        self.remote = self.real.Remote(worker.SYNTHETIC)
        self.claim = '/rest/v1/rpc/claim_teacher_generation_job'
        self.heartbeat = '/rest/v1/noam_teacher_generation_workers?on_conflict=id'
        self.patch_url = ('/rest/v1/noam_teacher_generation_jobs?select=id,owner_id&id=eq.' + worker.JOB
                          + '&owner_id=eq.' + worker.ACTOR + '&lease_token=eq.' + worker.LEASE
                          + '&status=eq.running&lease_until=gt.' + datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z'))

    def test_mixed_worker_claims_the_explicit_legacy_fixture_once(self):
        rows = self.remote.call(self.claim + '_v2', 'POST', {})
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]['delivery_mode'], 'legacy')
        self.assertEqual(self.remote.call(self.claim + '_v2', 'POST', {}), [])
        self.assertEqual(self.remote.call(self.claim, 'POST', {}), [])

    def test_browser_claim_rebuilds_real_frames_checks_content_and_refuses_storage(self):
        worker.bind(self.real, {'lesson': 'synthetic'}, {}, {}, browser=True)
        remote = self.real.Remote(worker.SYNTHETIC)
        self.assertEqual(remote.call(self.claim, 'POST', {}), [])
        self.assertEqual(remote.call(self.claim + '_v2', 'POST', {})[0]['delivery_mode'], 'browser-v1')
        with io.BytesIO() as output:
            with zipfile.ZipFile(output, 'w') as document:
                document.writestr('word/document.xml', '<document/>')
            word = output.getvalue()
        data = {'docx': word, 'pdf': b'%PDF-' + b'x' * 50000}
        manifest = [{'kind': kind, 'bytes': len(content), 'sha256': worker.sha(content)} for kind, content in data.items()]
        wire = '/realtime/v1/api/broadcast'
        def send(event, **frame):
            message = {'topic': 'teacher-delivery:' + worker.ACTOR + ':' + worker.REQUEST_KEY,
                       'private': True, 'event': event,
                       'payload': {'v': 1, 'jobId': worker.JOB, 'requestKey': worker.REQUEST_KEY, **frame}}
            remote.call(wire, 'POST', {'messages': [message]})
        for kind, content in data.items():
            for index in reversed(range((len(content) + 49151) // 49152)):
                send('worksheet-chunk', kind=kind, index=index, size=len(content),
                     data=base64.b64encode(content[49152 * index:49152 * (index + 1)]).decode())
        with self.assertRaisesRegex(RuntimeError, 'RECEIVED_DIGEST_MISMATCH'):
            send('worksheet-manifest', artifacts=[{**item, 'sha256': 'a' * 64} for item in manifest])
        send('worksheet-manifest', artifacts=manifest)
        with worker.state() as saved:
            self.assertEqual(saved['browserReceipt'], manifest)
            self.assertEqual(saved['uploads'], {})
        path = '/storage/v1/object/' + self.real.BUCKET + '/' + worker.ACTOR + '/' + worker.JOB + '/sheet.pdf'
        with self.assertRaisesRegex(RuntimeError, 'UNEXPECTED_REMOTE'):
            remote.call(path, 'POST', raw=data['pdf'], mime='application/pdf')

    def test_refuses_any_real_key_and_unknown_remote_operation(self):
        with self.assertRaisesRegex(RuntimeError, 'SYNTHETIC'):
            self.real.Remote('possibly-real-key')
        with self.assertRaisesRegex(RuntimeError, 'UNEXPECTED_REMOTE'):
            self.remote.call('/rest/v1/other_private_table')

    def test_one_claim_and_heartbeat_only_after_claim(self):
        with self.assertRaisesRegex(RuntimeError, 'HEARTBEAT_BEFORE_CLAIM'):
            self.remote.call(self.heartbeat, 'POST', {'id': 'primary'})
        [job] = self.remote.call(self.claim, 'POST', {})
        self.assertEqual(job['owner_id'], worker.ACTOR)
        self.assertEqual(self.remote.call(self.patch_url, 'PATCH', {'phase': 'authoring'}),
                         [{'id': worker.JOB, 'owner_id': worker.ACTOR}])
        wrong_actor = self.patch_url.replace(worker.ACTOR, worker.JOB)
        self.assertEqual(self.remote.call(wrong_actor, 'PATCH', {'phase': 'rendering'}), [])
        self.assertEqual(self.remote.call(self.claim, 'POST', {}), [])
        self.remote.call(self.heartbeat, 'POST', {'id': 'primary'})
        with worker.state() as s:
            self.assertEqual((s['claimedJobs'], s['claims'], s['heartbeats']), (1, 2, 1))

    def test_cas_wrong_lease_expiry_and_terminal_update_fail(self):
        self.remote.call(self.claim, 'POST', {})
        self.assertEqual(self.remote.call(self.patch_url.replace(worker.LEASE, worker.JOB), 'PATCH', {'phase': 'authoring'}), [])
        with worker.state() as s:
            s['job']['lease_until'] = (datetime.now(timezone.utc) - timedelta(seconds=1)).isoformat()
        self.assertEqual(self.remote.call(self.patch_url, 'PATCH', {'phase': 'authoring'}), [])

    def test_completion_requires_both_exact_verified_uploads(self):
        self.remote.call(self.claim, 'POST', {})
        with self.assertRaisesRegex(RuntimeError, 'INVALID_COMPLETION'):
            self.remote.call(self.patch_url, 'PATCH', {'status': 'needs_review', 'result': {'automatedChecksPassed': False}})
        prefix = '/storage/v1/object/' + self.real.BUCKET + '/' + worker.ACTOR + '/' + worker.JOB + '/sheet.'
        for kind, blob, mime in [('pdf', b'%PDF-fixture', 'application/pdf'),
                                 ('docx', b'PKfixture', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')]:
            self.remote.call(prefix + kind, 'POST', raw=blob, mime=mime)
            self.assertEqual((worker.ROOT / ('uploads/sheet.' + kind)).read_bytes(), blob)
        with worker.state() as s:
            artifacts = list(s['uploads'].values())
        result = {'automatedChecksPassed': True, 'humanReviewRequired': True, 'artifacts': artifacts,
                  'checks': [{'name': 'real-pipeline-check', 'status': 'PASS'}]}
        self.assertEqual(self.remote.call(self.patch_url, 'PATCH', {'status': 'needs_review', 'result': result}),
                         [{'id': worker.JOB, 'owner_id': worker.ACTOR}])
        with worker.state() as saved:
            self.assertEqual(saved['job']['status'], 'needs_review')
        self.assertEqual(self.remote.call(self.patch_url, 'PATCH', {'phase': 'rendering'}), [])

    def test_upload_mime_duplicate_and_wrong_prefix_rejected(self):
        prefix = '/storage/v1/object/' + self.real.BUCKET + '/' + worker.ACTOR + '/' + worker.JOB + '/sheet.pdf'
        with self.assertRaisesRegex(RuntimeError, 'UNEXPECTED_UPLOAD'):
            self.remote.call(prefix, 'POST', raw=b'%PDF-test', mime='text/plain')
        self.remote.call(prefix, 'POST', raw=b'%PDF-test', mime='application/pdf')
        with self.assertRaisesRegex(RuntimeError, 'UNEXPECTED_UPLOAD'):
            self.remote.call(prefix, 'POST', raw=b'%PDF-test', mime='application/pdf')
        with self.assertRaisesRegex(RuntimeError, 'UNEXPECTED_REMOTE'):
            self.remote.call(prefix.replace(worker.ACTOR, 'another-owner'), 'POST', raw=b'%PDF-test', mime='application/pdf')

    def test_author_checks_canonical_and_cannot_retry(self):
        fake_provider = SimpleNamespace(derive_author_parameters=lambda *args: {'canonical': True})
        fake_validation = SimpleNamespace(validate_lesson=lambda *args, **kwargs: {}, validate_model=lambda *args: None)
        fake_quality = SimpleNamespace(prepare_didactics=lambda *args: None)
        with patch.dict(sys.modules, {'provider': fake_provider, 'validation': fake_validation, 'author_quality': fake_quality}):
            self.assertEqual(self.real.author_lesson({'lesson': 'synthetic'}), {'canonical': True})
            with self.assertRaisesRegex(RuntimeError, 'AUTHOR_RETRY_DENIED'):
                self.real.author_lesson({'lesson': 'synthetic'})
            fake_provider.derive_author_parameters = lambda *args: {'changed': True}
            with self.assertRaisesRegex(RuntimeError, 'CANONICAL_FIXTURE_CHANGED'):
                self.real.author_lesson({'lesson': 'synthetic'})


if __name__ == '__main__':
    unittest.main()
