"""Offline (0 NIS) integration tests for the bundled 2.8.17 lean skill in remote_worker."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
import hashlib
import json
import os
from pathlib import Path
import socket
import sys
import tempfile
import unittest
from unittest.mock import patch

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE))
import lean_worker_runner as lwr
import provider
import remote_worker
from validation import GenerationError

SAVED_V2816_ROOT = Path(
    "/Users/noamdoron/Desktop/הוראה ובית ספר/לאתר noamdoronmath/Skills for the Website/teacher-worksheet-generator/experiments/claude-live-v2816-terra/live_work/gpt-6.1-terra"
)
ELEM_105_DIR = Path("/Users/noamdoron/agy-site/staged-reference-skills/elementary-1.0.5/hebrew-math-worksheet-elementary")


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
                # Tampering with any file inside extracted middle-7.3.4 fails closed
                (mid_out / "SKILL.md").write_text("tampered", encoding="utf-8")
                with self.assertRaises(GenerationError) as caught:
                    lwr.verify_lean_runtime(HERE, require_extracted_middle=True)
                self.assertEqual(caught.exception.code, "SKILL_LOCK_MISMATCH")

    @unittest.skipUnless(SAVED_V2816_ROOT.is_dir() and ELEM_105_DIR.is_dir(), "Requires local saved v2816 reply and elementary skill")
    def test_remote_worker_processes_openai_lean_job_end_to_end_at_zero_cost(self):
        from runtime_catalog import catalog as load_rc

        rc = load_rc()
        cases = [
            ("01_g3_division_practice", 3, "ג10", 12, "22222222-2222-4222-8222-222222222201"),
            ("04_g7_equations", 7, "g7:equations", 20, "22222222-2222-4222-8222-222222222204"),
            ("05_g8_pythagoras_geo", 8, "g8:pythagoras", 20, "22222222-2222-4222-8222-222222222205"),
        ]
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
                "ELEMENTARY_SKILL_PATH": str(ELEM_105_DIR),
                "LEAN_MIDDLE_SKILL_PATH": str(mid_out),
                "LEAN_SKILL_PATH": str(HERE / "lean_skill"),
            }
            for folder_name, grade_num, topic_id, q_count, job_id in cases:
                with self.subTest(case=folder_name):
                    raw_reply_bytes = (SAVED_V2816_ROOT / folder_name / "raw-response.json").read_bytes()
                    req_saved = json.loads((SAVED_V2816_ROOT / folder_name / "request.json").read_text(encoding="utf-8"))
                    user_payload = json.loads(req_saved["messages"][1]["content"])
                    topic_concepts = len(next(t for t in rc.topics if t["topicId"] == topic_id)["concepts"])
                    lesson = {
                        "version": 3,
                        "gradeNumber": grade_num,
                        "topicId": topic_id,
                        "level": "b",
                        "lessonGoal": user_payload.get("lessonGoal", "practice"),
                        "lastLesson": user_payload.get("lastLesson") or "תרגלנו בשיעור האחרון את הנושא.",
                        "alreadyLearned": user_payload.get("alreadyLearned") or ["בסיס הנושא"],
                        "minutes": 45,
                        "questionCount": q_count,
                        "explicitShortSheet": False,
                        "lessonBoundary": {
                            "version": 1,
                            "kind": "curriculum_scope",
                            "curriculumSha256": rc.sha256,
                            "conceptIds": [f"{topic_id}#{i}" for i in range(min(4, topic_concepts))],
                        },
                    }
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
                    self.assertEqual(len(fake_remote.uploads), 2)
                    pdf_key = f"/storage/v1/object/{remote_worker.BUCKET}/{owner_id}/{job_id}/sheet.pdf"
                    docx_key = f"/storage/v1/object/{remote_worker.BUCKET}/{owner_id}/{job_id}/sheet.docx"
                    self.assertTrue(fake_remote.uploads[pdf_key].startswith(b"%PDF-"))
                    self.assertTrue(fake_remote.uploads[docx_key].startswith(b"PK"))

                    final_patch = fake_remote.patches[-1]
                    self.assertEqual(final_patch["status"], "needs_review")
                    self.assertEqual(final_patch["phase"], "needs_review")
                    res = final_patch["result"]
                    self.assertIs(res["automatedChecksPassed"], True)
                    self.assertEqual(res["skill"]["version"], "2.8.17-cloud-pdf-docx")
                    self.assertTrue(all(c["status"] == "PASS" for c in res["checks"]))
                    self.assertEqual({a["kind"] for a in res["artifacts"]}, {"pdf", "docx"})
                    for a in res["artifacts"]:
                        uploaded = fake_remote.uploads[pdf_key if a["kind"] == "pdf" else docx_key]
                        self.assertEqual(hashlib.sha256(uploaded).hexdigest(), a["sha256"])


if __name__ == "__main__":
    unittest.main()
