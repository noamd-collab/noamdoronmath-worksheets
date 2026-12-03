"""Offline (0 NIS) integration tests for the bundled 2.8.17 lean skill in remote_worker."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
import hashlib
import io
import json
import os
from pathlib import Path
import socket
import sys
import tempfile
import unittest
from unittest.mock import patch

import docx
import fitz

HERE = Path(__file__).resolve().parents[1]
for _p in (str(HERE), str(HERE / "lean_skill" / "scripts")):
    if _p not in sys.path:
        sys.path.insert(0, _p)

from catalog_registry import load_topic_catalog
import lean_worker_runner as lwr
import provider
import remote_worker
import run_cloud_experiment as rce
from runtime_catalog import catalog as load_rc
from validation import GenerationError

EXP_ROOT = Path(
    "/Users/noamdoron/Desktop/הוראה ובית ספר/לאתר noamdoronmath/Skills for the Website/teacher-worksheet-generator/experiments"
)
SAVED_V2816_ROOT = EXP_ROOT / "claude-live-v2816-terra" / "live_work" / "gpt-6.1-terra"
ELEM_105_DIR = Path(
    os.environ.get("ELEMENTARY_SKILL_PATH")
    or "/Users/noamdoron/agy-site/staged-reference-skills/elementary-1.0.5/hebrew-math-worksheet-elementary"
)
MULTICALL_CASES = (
    ("claude-v2817-replay-live-v2813/live_work/gpt-6.1-terra/05_g8_pythagoras_geo", True),
    ("claude-v2817-replay-live-v289/live_work/gpt-6.1-terra/05_g8_pythagoras_geo", True),
    ("claude-v2817-replay-stability/live_work/gpt-6.1-terra/05_g8_pythagoras_geo", False),
    ("claude-v2817-replay-terra-v26run/live_work/gpt-6.1-terra/03_g5_tables_average", True),
)


class _FakeHTTPResponse:
    def __init__(self, raw_bytes: bytes, status: int = 200):
        self._raw = raw_bytes
        self.status = status

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def read(self, limit: int = -1) -> bytes:
        return self._raw if limit < 0 else self._raw[:limit]


class _FakeOpener:
    def __init__(self, reply_bytes: bytes):
        self.reply_bytes = reply_bytes
        self.requests = []

    def open(self, req, timeout=None):
        self.requests.append((req, timeout))
        return _FakeHTTPResponse(self.reply_bytes, 200)


class _SeqFakeOpener:
    def __init__(self, replies: list[bytes]):
        self.replies = list(replies)
        self.requests = []

    def open(self, req, timeout=None):
        idx = len(self.requests)
        self.requests.append((req, timeout))
        if idx >= len(self.replies):
            raise AssertionError("Worker made more HTTP calls than saved replies")
        return _FakeHTTPResponse(self.replies[idx], 200)


class _FakeSupabaseRemote:
    def __init__(self, job_id: str, owner_id: str):
        self.job_id = job_id
        self.owner_id = owner_id
        self.uploads: dict[str, bytes] = {}
        self.patches: list[dict] = []

    def call(self, path, method="GET", value=None, raw=None, mime=None, prefer=None):
        if path.startswith("/storage/v1/bucket/"):
            return {
                "id": remote_worker.BUCKET,
                "public": False,
                "file_size_limit": remote_worker.ARTIFACT_LIMIT,
                "allowed_mime_types": sorted(remote_worker.ARTIFACT_MIMES),
            }
        if path.startswith("/rest/v1/noam_teacher_generation_jobs?select=id,owner_id,lesson"):
            return []
        if method == "PATCH" and path.startswith("/rest/v1/noam_teacher_generation_jobs"):
            self.patches.append(value)
            return [{"id": self.job_id, "owner_id": self.owner_id}]
        if method == "POST" and path.startswith("/storage/v1/object/"):
            self.uploads[path] = raw
            return {"Key": path}
        if method == "POST" and path.startswith("/rest/v1/noam_teacher_generation_workers"):
            return [{"id": "primary"}]
        raise AssertionError(f"Unexpected remote call: {method} {path}")


def _pdf_pages_pixel_equal(pdf_a: bytes, pdf_b: bytes, dpi: int = 150) -> tuple[int, list[int]]:
    doc_a = fitz.open(stream=pdf_a, filetype="pdf")
    doc_b = fitz.open(stream=pdf_b, filetype="pdf")
    try:
        if len(doc_a) != len(doc_b):
            return max(len(doc_a), len(doc_b)), list(range(1, max(len(doc_a), len(doc_b)) + 1))
        changed: list[int] = []
        for idx in range(len(doc_a)):
            pix_a = doc_a[idx].get_pixmap(dpi=dpi, alpha=False)
            pix_b = doc_b[idx].get_pixmap(dpi=dpi, alpha=False)
            if (pix_a.width, pix_a.height, pix_a.samples) != (pix_b.width, pix_b.height, pix_b.samples):
                changed.append(idx + 1)
        return len(doc_a), changed
    finally:
        doc_a.close()
        doc_b.close()


def _docx_lines(blob: bytes) -> list[str]:
    doc = docx.Document(io.BytesIO(blob))
    lines = [p.text for p in doc.paragraphs if p.text.strip()]
    for table in doc.tables:
        for row in table.rows:
            lines.append(" | ".join(cell.text.strip() for cell in row.cells))
    return lines


class LeanWorkerIntegrationTests(unittest.TestCase):
    def test_lean_lock_verifies_bundled_2817_and_extracts_middle_734_deterministically(self):
        with tempfile.TemporaryDirectory() as tmp:
            mid_out = Path(tmp) / "middle-7.3.4"
            lwr.install_middle_734_archive(HERE, mid_out)
            with patch.dict(
                os.environ,
                {
                    "ELEMENTARY_SKILL_PATH": str(ELEM_105_DIR),
                    "LEAN_MIDDLE_SKILL_PATH": str(mid_out),
                    "LEAN_SKILL_PATH": str(HERE / "lean_skill"),
                },
                clear=False,
            ):
                info = lwr.verify_lean_runtime(HERE, require_extracted_middle=True)
                self.assertEqual(info["leanSkillVersion"], "2.8.17-cloud-pdf-docx")
                self.assertEqual(info["middleReferenceVersion"], "7.3.4-dev")
                (mid_out / "SKILL.md").write_text("tampered", encoding="utf-8")
                with self.assertRaises(GenerationError) as caught:
                    lwr.verify_lean_runtime(HERE, require_extracted_middle=True)
                self.assertEqual(caught.exception.code, "SKILL_LOCK_MISMATCH")

    @unittest.skipUnless(SAVED_V2816_ROOT.is_dir() and ELEM_105_DIR.is_dir(), "Requires local saved v2816 reply and elementary skill")
    def test_remote_worker_processes_all_5_paid_sheets_pixel_identically_at_zero_cost(self):
        cat = load_topic_catalog(HERE / "lean_skill" / "topic_catalog.json")
        rc = load_rc()
        rc_topics = {t["topicId"]: t for t in rc.topics}
        owner_id = "33333333-3333-4333-8333-333333333333"
        lease_token = "44444444-4444-4444-8444-444444444444"
        total_pages = 0

        with tempfile.TemporaryDirectory() as tmp:
            mid_out = Path(tmp) / "middle-7.3.4"
            lwr.install_middle_734_archive(HERE, mid_out)
            work_root = (Path(tmp) / "jobs").resolve()
            work_root.mkdir()
            env = {
                "TEACHER_AUTHOR_PROVIDER": "openai",
                "OPENAI_API_KEY": "sk-proj-FIXTURE-NEVER-SENT-OVER-NETWORK",
                "OPENAI_MODEL": "gpt-6.1-terra",
                "ELEMENTARY_SKILL_PATH": str(ELEM_105_DIR),
                "LEAN_MIDDLE_SKILL_PATH": str(mid_out),
                "LEAN_SKILL_PATH": str(HERE / "lean_skill"),
            }
            for idx, case in enumerate(rce.BENCHMARK_CASES, start=1):
                cid = case["id"]
                with self.subTest(case=cid):
                    saved_dir = SAVED_V2816_ROOT / cid
                    raw_reply_bytes = (saved_dir / "raw-response.json").read_bytes()
                    saved_req = json.loads((saved_dir / "request.json").read_text(encoding="utf-8"))
                    topic = rc_topics[case["topicId"]]
                    lesson = dict(rce._build_lesson(cat, case))
                    lesson["lessonBoundary"] = {
                        "version": 1,
                        "kind": "curriculum_scope",
                        "curriculumSha256": rc.sha256,
                        "conceptIds": [f"{case['topicId']}#{i}" for i in range(len(topic["concepts"]))],
                    }
                    job_id = f"22222222-2222-4222-8222-{idx:012d}"
                    job = {
                        "id": job_id,
                        "owner_id": owner_id,
                        "status": "running",
                        "lease_token": lease_token,
                        "lease_until": (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat(),
                        "lesson": lesson,
                    }
                    fake_opener = _FakeOpener(raw_reply_bytes)
                    fake_remote = _FakeSupabaseRemote(job_id, owner_id)

                    with patch.dict(os.environ, env, clear=False), \
                         patch("provider.build_opener", return_value=fake_opener), \
                         patch.object(socket.socket, "connect", side_effect=AssertionError("Network blocked in 0 NIS test")):
                        remote_worker.process_job(fake_remote, job, work_root)

                    self.assertEqual(len(fake_opener.requests), 1)
                    sent_req, _ = fake_opener.requests[0]
                    self.assertEqual(sent_req.full_url, provider.OPENAI_CHAT_URL)
                    self.assertEqual(sent_req.get_header("Accept"), "text/event-stream")
                    sent_obj = json.loads(sent_req.data.decode("utf-8"))
                    self.assertIs(sent_obj.get("stream"), True)
                    self.assertEqual(sent_obj.get("stream_options"), {"include_usage": True})
                    self.assertEqual({k: v for k, v in sent_obj.items() if k not in ("stream", "stream_options")}, saved_req)

                    pdf_key = f"/storage/v1/object/{remote_worker.BUCKET}/{owner_id}/{job_id}/sheet.pdf"
                    docx_key = f"/storage/v1/object/{remote_worker.BUCKET}/{owner_id}/{job_id}/sheet.docx"
                    self.assertEqual(len(fake_remote.uploads), 2)
                    paid_pdf = (saved_dir / "pipeline" / "deliverables" / "sheet.pdf").read_bytes()
                    paid_docx = (saved_dir / "pipeline" / "deliverables" / "sheet.docx").read_bytes()
                    pages, changed = _pdf_pages_pixel_equal(fake_remote.uploads[pdf_key], paid_pdf)
                    self.assertEqual(changed, [], f"PDF pixel diff in {cid}: pages {changed}")
                    total_pages += pages
                    self.assertEqual(_docx_lines(fake_remote.uploads[docx_key]), _docx_lines(paid_docx))

                    final_patch = fake_remote.patches[-1]
                    self.assertEqual(final_patch["status"], "needs_review")
                    res = final_patch["result"]
                    self.assertIs(res["automatedChecksPassed"], True)
                    self.assertEqual(res["skill"]["version"], "2.8.17-cloud-pdf-docx")
                    for a in res["artifacts"]:
                        uploaded = fake_remote.uploads[pdf_key if a["kind"] == "pdf" else docx_key]
                        self.assertEqual(hashlib.sha256(uploaded).hexdigest(), a["sha256"])

            self.assertEqual(total_pages, 42)

    @unittest.skipUnless(
        all((EXP_ROOT / rel).is_dir() for rel, _ in MULTICALL_CASES) and ELEM_105_DIR.is_dir(),
        "Requires local saved v2817 multicall replay dirs and elementary skill",
    )
    def test_remote_worker_multicall_repairs_match_verified_2817_runner_at_zero_cost(self):
        cat = load_topic_catalog(HERE / "lean_skill" / "topic_catalog.json")
        rc = load_rc()
        rc_topics = {t["topicId"]: t for t in rc.topics}
        owner_id = "33333333-3333-4333-8333-333333333333"
        lease_token = "44444444-4444-4444-8444-444444444444"
        total_requests_checked = 0

        with tempfile.TemporaryDirectory() as tmp:
            mid_out = Path(tmp) / "middle-7.3.4"
            lwr.install_middle_734_archive(HERE, mid_out)
            work_root = (Path(tmp) / "jobs").resolve()
            work_root.mkdir()
            env = {
                "TEACHER_AUTHOR_PROVIDER": "openai",
                "OPENAI_API_KEY": "sk-proj-FIXTURE-NEVER-SENT-OVER-NETWORK",
                "OPENAI_MODEL": "gpt-6.1-terra",
                "ELEMENTARY_SKILL_PATH": str(ELEM_105_DIR),
                "LEAN_MIDDLE_SKILL_PATH": str(mid_out),
                "LEAN_SKILL_PATH": str(HERE / "lean_skill"),
            }
            for idx, (rel_dir, expect_pass) in enumerate(MULTICALL_CASES, start=51):
                with self.subTest(run=rel_dir):
                    saved_dir = EXP_ROOT / rel_dir
                    cid = saved_dir.name
                    case = next(c for c in rce.BENCHMARK_CASES if c["id"] == cid)
                    topic = rc_topics[case["topicId"]]
                    lesson = dict(rce._build_lesson(cat, case))
                    lesson["lessonBoundary"] = {
                        "version": 1,
                        "kind": "curriculum_scope",
                        "curriculumSha256": rc.sha256,
                        "conceptIds": [f"{case['topicId']}#{i}" for i in range(len(topic["concepts"]))],
                    }
                    reply_files = ["raw-response.json"] + sorted(p.name for p in saved_dir.glob("repair-response-*.json"))
                    req_files = ["request.json"] + sorted(p.name for p in saved_dir.glob("repair-request-*.json"))
                    opener = _SeqFakeOpener([(saved_dir / name).read_bytes() for name in reply_files])
                    job_id = f"22222222-2222-4222-8222-{idx:012d}"
                    job = {
                        "id": job_id,
                        "owner_id": owner_id,
                        "status": "running",
                        "lease_token": lease_token,
                        "lease_until": (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat(),
                        "lesson": lesson,
                    }
                    fake_remote = _FakeSupabaseRemote(job_id, owner_id)
                    if expect_pass:
                        with patch.dict(os.environ, env, clear=False), \
                             patch("provider.build_opener", return_value=opener), \
                             patch.object(socket.socket, "connect", side_effect=AssertionError("Network blocked in 0 NIS test")):
                            remote_worker.process_job(fake_remote, job, work_root)
                    else:
                        with patch.dict(os.environ, env, clear=False), \
                             patch("provider.build_opener", return_value=opener), \
                             patch.object(socket.socket, "connect", side_effect=AssertionError("Network blocked in 0 NIS test")), \
                             self.assertRaises(GenerationError):
                            remote_worker.process_job(fake_remote, job, work_root)

                    self.assertEqual(len(opener.requests), len(req_files))
                    for (sent_req, _), req_name in zip(opener.requests, req_files):
                        self.assertEqual(sent_req.get_header("Accept"), "text/event-stream")
                        sent_obj = json.loads(sent_req.data.decode("utf-8"))
                        saved_obj = json.loads((saved_dir / req_name).read_text(encoding="utf-8"))
                        self.assertIs(sent_obj.get("stream"), True)
                        self.assertEqual(sent_obj.get("stream_options"), {"include_usage": True})
                        self.assertEqual(
                            {k: v for k, v in sent_obj.items() if k not in ("stream", "stream_options")},
                            saved_obj,
                            f"Request mismatch in {rel_dir}/{req_name}",
                        )
                        total_requests_checked += 1

                    if expect_pass:
                        pdf_key = f"/storage/v1/object/{remote_worker.BUCKET}/{owner_id}/{job_id}/sheet.pdf"
                        paid_pdf = (saved_dir / "pipeline" / "deliverables" / "sheet.pdf").read_bytes()
                        _, changed = _pdf_pages_pixel_equal(fake_remote.uploads[pdf_key], paid_pdf)
                        self.assertEqual(changed, [], f"PDF pixel diff in {rel_dir}: pages {changed}")

            self.assertEqual(total_requests_checked, 11)

    @unittest.skipUnless(SAVED_V2816_ROOT.is_dir() and ELEM_105_DIR.is_dir(), "Requires local saved v2816 reply and elementary skill")
    def test_lean_route_loads_describe_734_when_middle_skill_path_is_720_and_hides_secrets_in_render(self):
        import tarfile
        import cloud_author_adapter as caa
        import teacher_generator as tg

        cat = load_topic_catalog(HERE / "lean_skill" / "topic_catalog.json")
        rc = load_rc()
        rc_topics = {t["topicId"]: t for t in rc.topics}
        case = next(c for c in rce.BENCHMARK_CASES if c["id"] == "05_g8_pythagoras_geo")
        saved_dir = SAVED_V2816_ROOT / "05_g8_pythagoras_geo"
        raw_reply_bytes = (saved_dir / "raw-response.json").read_bytes()
        topic = rc_topics[case["topicId"]]
        lesson = dict(rce._build_lesson(cat, case))
        lesson["lessonBoundary"] = {
            "version": 1,
            "kind": "curriculum_scope",
            "curriculumSha256": rc.sha256,
            "conceptIds": [f"{case['topicId']}#{i}" for i in range(len(topic["concepts"]))],
        }

        with tempfile.TemporaryDirectory() as tmp:
            mid_720 = (Path(tmp) / "middle-7.2.0").resolve()
            mid_720.mkdir()
            with tarfile.open(HERE / "cloud" / "container" / "skills" / "middle.tar.gz", "r:gz") as tf:
                tf.extractall(mid_720, filter="data")
            mid_734 = (Path(tmp) / "middle-7.3.4").resolve()
            lwr.install_middle_734_archive(HERE, mid_734)
            work_root = (Path(tmp) / "jobs").resolve()
            work_root.mkdir()

            # Pre-seed sys.path and sys.modules with describe from 7.2.0 to simulate container MIDDLE_SKILL_PATH=7.2.0
            prev_path = list(sys.path)
            sys.modules.pop("describe", None)
            sys.path.insert(0, str(mid_720))
            try:
                import describe as desc_before

                self.assertTrue(Path(desc_before.__file__).resolve().is_relative_to(mid_720))

                observed_describe_files: list[Path] = []
                observed_render_env_keys: list[set[str]] = []
                orig_desc_fn = caa._describe_drawn_data_numbers
                orig_gen_fn = tg.generate_teacher_worksheet

                def wrapped_desc_fn(raw_desc: str):
                    res = orig_desc_fn(raw_desc)
                    observed_describe_files.append(Path(sys.modules["describe"].__file__).resolve())
                    return res

                def wrapped_gen_fn(*args, **kwargs):
                    observed_render_env_keys.append(set(os.environ.keys()))
                    return orig_gen_fn(*args, **kwargs)

                job_id = "22222222-2222-4222-8222-000000000734"
                owner_id = "33333333-3333-4333-8333-333333333333"
                job = {
                    "id": job_id,
                    "owner_id": owner_id,
                    "status": "running",
                    "lease_token": "44444444-4444-4444-8444-444444444444",
                    "lease_until": (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat(),
                    "lesson": lesson,
                }
                env = {
                    "TEACHER_AUTHOR_PROVIDER": "openai",
                    "OPENAI_API_KEY": "sk-proj-FIXTURE-NEVER-SENT-OVER-NETWORK",
                    "SUPABASE_SERVICE_ROLE_KEY": "sb-secret-fixture",
                    "OPENAI_MODEL": "gpt-6.1-terra",
                    "ELEMENTARY_SKILL_PATH": str(ELEM_105_DIR),
                    "MIDDLE_SKILL_PATH": str(mid_720),
                    "LEAN_MIDDLE_SKILL_PATH": str(mid_734),
                    "LEAN_SKILL_PATH": str(HERE / "lean_skill"),
                }
                fake_opener = _FakeOpener(raw_reply_bytes)
                fake_remote = _FakeSupabaseRemote(job_id, owner_id)
                with patch.dict(os.environ, env, clear=False), \
                     patch.object(caa, "_describe_drawn_data_numbers", side_effect=wrapped_desc_fn), \
                     patch.object(tg, "generate_teacher_worksheet", side_effect=wrapped_gen_fn), \
                     patch("provider.build_opener", return_value=fake_opener), \
                     patch.object(socket.socket, "connect", side_effect=AssertionError("Network blocked in 0 NIS test")):
                    remote_worker.process_job(fake_remote, job, work_root)
                    self.assertEqual(os.environ.get("MIDDLE_SKILL_PATH"), str(mid_720))
                    self.assertEqual(os.environ.get("OPENAI_API_KEY"), "sk-proj-FIXTURE-NEVER-SENT-OVER-NETWORK")

                self.assertGreater(len(observed_describe_files), 0)
                self.assertTrue(all(p.is_relative_to(mid_734) for p in observed_describe_files), observed_describe_files)
                self.assertEqual(len(observed_render_env_keys), 1)
                self.assertNotIn("OPENAI_API_KEY", observed_render_env_keys[0])
                self.assertNotIn("SUPABASE_SERVICE_ROLE_KEY", observed_render_env_keys[0])

                # Check 10: engine math_tasks module was NOT evicted/reloaded; only 1 MathTaskError class exists
                cur_mt = sys.modules.get("math_tasks")
                self.assertIsNotNone(cur_mt)
                mt_cls_ids = {id(cur_mt.MathTaskError)}
                for mod in list(sys.modules.values()):
                    cls = getattr(mod, "MathTaskError", None)
                    if cls is not None:
                        mt_cls_ids.add(id(cls))
                self.assertEqual(len(mt_cls_ids), 1)
            finally:
                sys.path[:] = prev_path

    @unittest.skipUnless(SAVED_V2816_ROOT.is_dir() and ELEM_105_DIR.is_dir(), "Requires local saved v2816 reply and elementary skill")
    def test_shorter_sheet_remains_rejected_by_source_volume_matching_verified_2817(self):
        cat = load_topic_catalog(HERE / "lean_skill" / "topic_catalog.json")
        rc = load_rc()
        rc_topics = {t["topicId"]: t for t in rc.topics}
        case = next(c for c in rce.BENCHMARK_CASES if c["id"] == "01_g3_division_practice")
        saved_dir = SAVED_V2816_ROOT / "01_g3_division_practice"
        raw_reply_bytes = (saved_dir / "raw-response.json").read_bytes()
        topic = rc_topics[case["topicId"]]
        lesson = dict(rce._build_lesson(cat, case))
        lesson["questionCount"] = 14  # Unfilled slots above 12 remain rejected by SOURCE_VOLUME unless Noam decides otherwise
        lesson["lessonBoundary"] = {
            "version": 1,
            "kind": "curriculum_scope",
            "curriculumSha256": rc.sha256,
            "conceptIds": [f"{case['topicId']}#{i}" for i in range(len(topic["concepts"]))],
        }
        with tempfile.TemporaryDirectory() as tmp:
            mid_out = Path(tmp) / "middle-7.3.4"
            lwr.install_middle_734_archive(HERE, mid_out)
            work_root = (Path(tmp) / "jobs").resolve()
            work_root.mkdir()
            job_id = "22222222-2222-4222-8222-000000000814"
            owner_id = "33333333-3333-4333-8333-333333333333"
            job = {
                "id": job_id,
                "owner_id": owner_id,
                "status": "running",
                "lease_token": "44444444-4444-4444-8444-444444444444",
                "lease_until": (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat(),
                "lesson": lesson,
            }
            env = {
                "TEACHER_AUTHOR_PROVIDER": "openai",
                "OPENAI_API_KEY": "sk-proj-FIXTURE-NEVER-SENT-OVER-NETWORK",
                "OPENAI_MODEL": "gpt-6.1-terra",
                "ELEMENTARY_SKILL_PATH": str(ELEM_105_DIR),
                "LEAN_MIDDLE_SKILL_PATH": str(mid_out),
                "LEAN_SKILL_PATH": str(HERE / "lean_skill"),
            }
            empty_repair = json.dumps({"choices": [{"finish_reason": "stop", "message": {"content": json.dumps({"questions": []})}}], "usage": {"prompt_tokens": 10, "completion_tokens": 5}}).encode("utf-8")
            opener = _SeqFakeOpener([raw_reply_bytes, empty_repair, empty_repair])
            fake_remote = _FakeSupabaseRemote(job_id, owner_id)
            with patch.dict(os.environ, env, clear=False), \
                 patch("provider.build_opener", return_value=opener), \
                 patch.object(socket.socket, "connect", side_effect=AssertionError("Network blocked in 0 NIS test")), \
                 self.assertRaises(GenerationError) as caught:
                remote_worker.process_job(fake_remote, job, work_root)
            self.assertEqual(caught.exception.code, "QUALITY_GATE_FAILED")
            self.assertEqual(caught.exception.job_failure["stage"], "render")
            self.assertEqual(caught.exception.job_failure["httpStatus"], 200)
            self.assertEqual(caught.exception.job_failure["attempts"], 1)
            self.assertEqual(caught.exception.job_failure["corrections"], 0)
            self.assertEqual(caught.exception.job_failure["firstCode"], "SOURCE_VOLUME")

    @unittest.skipUnless(SAVED_V2816_ROOT.is_dir() and ELEM_105_DIR.is_dir(), "Requires local saved v2816 reply and elementary skill")
    def test_remote_worker_sse_stream_replay_and_sanitised_generation_failed_diagnostics_at_zero_cost(self):
        from contextlib import redirect_stdout
        from urllib.error import HTTPError

        cat = load_topic_catalog(HERE / "lean_skill" / "topic_catalog.json")
        rc = load_rc()
        rc_topics = {t["topicId"]: t for t in rc.topics}
        case = next(c for c in rce.BENCHMARK_CASES if c["id"] == "01_g3_division_practice")
        saved_dir = SAVED_V2816_ROOT / "01_g3_division_practice"
        saved_env = json.loads((saved_dir / "raw-response.json").read_text(encoding="utf-8"))
        content_str = saved_env["choices"][0]["message"]["content"]
        paid_pdf = (saved_dir / "pipeline" / "deliverables" / "sheet.pdf").read_bytes()
        paid_docx = (saved_dir / "pipeline" / "deliverables" / "sheet.docx").read_bytes()

        def build_sse_bytes(text: str, usage: dict) -> bytes:
            step = max(1, len(text) // 400)
            out = [b": keep-alive\n\n"]
            for i in range(0, len(text), step):
                chunk = {"id": "c-sse", "model": "gpt-6.1-terra", "choices": [{"index": 0, "delta": {"content": text[i:i + step]}, "finish_reason": None}]}
                out.append(b"data: " + json.dumps(chunk, ensure_ascii=False).encode("utf-8") + b"\n\n")
            out.append(b'data: {"id":"c-sse","model":"gpt-6.1-terra","choices":[{"index":0,"delta":{},"finish_reason":"stop"}],"usage":null}\n\n')
            out.append(b"data: " + json.dumps({"id": "c-sse", "model": "gpt-6.1-terra", "choices": [], "usage": usage}).encode("utf-8") + b"\n\n")
            out.append(b"data: [DONE]\n\n")
            return b"".join(out)

        class _StreamingOpener:
            def __init__(self, outcomes):
                self.outcomes = list(outcomes)
                self.requests = []
            def open(self, req, timeout=None):
                self.requests.append((req, timeout))
                item = self.outcomes.pop(0)
                if isinstance(item, BaseException):
                    raise item
                bio = io.BytesIO(item)
                resp = type("SSEResp", (), {
                    "status": 200,
                    "headers": {"Content-Type": "text/event-stream; charset=utf-8"},
                    "__enter__": lambda s: s,
                    "__exit__": lambda *a: False,
                    "readline": bio.readline,
                    "read": bio.read,
                })()
                return resp

        topic = rc_topics[case["topicId"]]
        lesson = dict(rce._build_lesson(cat, case))
        lesson["lessonBoundary"] = {
            "version": 1,
            "kind": "curriculum_scope",
            "curriculumSha256": rc.sha256,
            "conceptIds": [f"{case['topicId']}#{i}" for i in range(len(topic["concepts"]))],
        }
        owner_id = "33333333-3333-4333-8333-333333333333"
        lease_token = "44444444-4444-4444-8444-444444444444"

        with tempfile.TemporaryDirectory() as tmp:
            mid_out = Path(tmp) / "middle-7.3.4"
            lwr.install_middle_734_archive(HERE, mid_out)
            work_root = (Path(tmp) / "jobs").resolve()
            work_root.mkdir()
            env = {
                "TEACHER_AUTHOR_PROVIDER": "openai",
                "OPENAI_API_KEY": "sk-proj-FIXTURE-NEVER-SENT-OVER-NETWORK",
                "OPENAI_MODEL": "gpt-6.1-terra",
                "TEACHER_GENERATION_SERVICE_KEY": "sb-service-fixture",
                "ELEMENTARY_SKILL_PATH": str(ELEM_105_DIR),
                "LEAN_MIDDLE_SKILL_PATH": str(mid_out),
                "LEAN_SKILL_PATH": str(HERE / "lean_skill"),
            }

            # 1) End-to-end SSE stream replay produces pixel-identical PDF + identical DOCX lines.
            job_ok_id = "22222222-2222-4222-8222-000000000901"
            job_ok = {
                "id": job_ok_id, "owner_id": owner_id, "status": "running", "lease_token": lease_token,
                "lease_until": (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat(), "lesson": lesson,
            }
            sse_opener = _StreamingOpener([build_sse_bytes(content_str, saved_env.get("usage") or {"prompt_tokens": 100, "completion_tokens": 200, "total_tokens": 300})])
            fake_remote_ok = _FakeSupabaseRemote(job_ok_id, owner_id)
            with patch.dict(os.environ, env, clear=False), \
                 patch("provider.build_opener", return_value=sse_opener), \
                 patch.object(socket.socket, "connect", side_effect=AssertionError("Network blocked in 0 NIS test")):
                remote_worker.process_job(fake_remote_ok, job_ok, work_root)
            pdf_key = f"/storage/v1/object/{remote_worker.BUCKET}/{owner_id}/{job_ok_id}/sheet.pdf"
            docx_key = f"/storage/v1/object/{remote_worker.BUCKET}/{owner_id}/{job_ok_id}/sheet.docx"
            _, changed = _pdf_pages_pixel_equal(fake_remote_ok.uploads[pdf_key], paid_pdf)
            self.assertEqual(changed, [])
            self.assertEqual(_docx_lines(fake_remote_ok.uploads[docx_key]), _docx_lines(paid_docx))

            # 2) HTTP 504 logs httpStatus=504 and providerError=server_error in generation_failed with zero body text.
            class _ClaimOnceRemote(_FakeSupabaseRemote):
                def __init__(self, jid, oid, claimed_job):
                    super().__init__(jid, oid)
                    self._claimed_job = claimed_job
                def call(self, path, method="GET", value=None, raw=None, mime=None, prefer=None):
                    if path == "/rest/v1/rpc/claim_teacher_generation_job":
                        return [self._claimed_job]
                    return super().call(path, method=method, value=value, raw=raw, mime=mime, prefer=prefer)

            job_504_id = "22222222-2222-4222-8222-000000000902"
            job_504 = {**job_ok, "id": job_504_id}
            err_504 = HTTPError(provider.OPENAI_CHAT_URL, 504, "Gateway Timeout", {}, io.BytesIO("PRIVATE_504_GATEWAY_HTML_שלום".encode("utf-8")))
            out_504 = io.StringIO()
            with patch.dict(os.environ, env, clear=False), \
                 patch.object(sys, "argv", ["remote_worker.py", "--once", "--work-dir", str(work_root)]), \
                 patch.object(remote_worker, "check_readiness", return_value={"ready": True}), \
                 patch.object(remote_worker, "Remote", return_value=_ClaimOnceRemote(job_504_id, owner_id, job_504)), \
                 patch("provider.build_opener", return_value=_StreamingOpener([err_504])), \
                 patch.object(socket.socket, "connect", side_effect=AssertionError("Network blocked in 0 NIS test")), \
                 redirect_stdout(out_504):
                remote_worker.main()
            ev_504 = json.loads(out_504.getvalue())
            self.assertEqual(ev_504["event"], "generation_failed")
            self.assertEqual((ev_504["code"], ev_504["httpStatus"], ev_504["providerError"], ev_504["attempts"]),
                             ("PROVIDER_HTTP_ERROR", 504, "server_error", 1))
            self.assertNotIn("PRIVATE_", out_504.getvalue())
            self.assertTrue(out_504.getvalue().isascii())

            # 3) Selection failure logs httpStatus=200, selectionCode and refusalCodes counts without any prose.
            bad_sheet = json.dumps({
                "title": "חילוק סודי PRIVATE_PROSE",
                "rule_hebrew": "כלל סודי PRIVATE_PROSE",
                "questions": [{"slot": 1, "is_challenge": False, "intro": "שאלה סודית PRIVATE_PROSE", "items": []}],
                "reserves": [],
            }, ensure_ascii=False)
            bad_repair = json.dumps({"questions": []}, ensure_ascii=False)
            job_gate_id = "22222222-2222-4222-8222-000000000903"
            job_gate = {**job_ok, "id": job_gate_id}
            out_gate = io.StringIO()
            with patch.dict(os.environ, env, clear=False), \
                 patch.object(sys, "argv", ["remote_worker.py", "--once", "--work-dir", str(work_root)]), \
                 patch.object(remote_worker, "check_readiness", return_value={"ready": True}), \
                 patch.object(remote_worker, "Remote", return_value=_ClaimOnceRemote(job_gate_id, owner_id, job_gate)), \
                 patch("provider.build_opener", return_value=_StreamingOpener([
                     build_sse_bytes(bad_sheet, {"prompt_tokens": 50, "completion_tokens": 40, "total_tokens": 90}),
                     build_sse_bytes(bad_repair, {"prompt_tokens": 30, "completion_tokens": 10, "total_tokens": 40}),
                     build_sse_bytes(bad_repair, {"prompt_tokens": 30, "completion_tokens": 10, "total_tokens": 40}),
                 ])), \
                 patch.object(socket.socket, "connect", side_effect=AssertionError("Network blocked in 0 NIS test")), \
                 redirect_stdout(out_gate):
                remote_worker.main()
            ev_gate = json.loads(out_gate.getvalue())
            self.assertEqual((ev_gate["event"], ev_gate["code"], ev_gate["stage"], ev_gate["httpStatus"], ev_gate["attempts"], ev_gate["corrections"]),
                             ("generation_failed", "QUALITY_GATE_FAILED", "source", 200, 1, 2))
            self.assertRegex(ev_gate["selectionCode"], r"^[A-Z][A-Z0-9_]{0,59}$")
            self.assertEqual(ev_gate["firstCode"], ev_gate["selectionCode"])
            self.assertTrue(ev_gate["refusalCodes"])
            for k_code, v_cnt in ev_gate["refusalCodes"].items():
                self.assertRegex(k_code, r"^[A-Z][A-Z0-9_]{0,59}$")
                self.assertGreater(v_cnt, 0)
            self.assertNotIn("PRIVATE_", out_gate.getvalue())
            self.assertTrue(out_gate.getvalue().isascii())


if __name__ == "__main__":
    unittest.main()
