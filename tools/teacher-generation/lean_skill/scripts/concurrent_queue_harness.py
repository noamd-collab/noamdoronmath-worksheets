"""Concurrent multi-teacher queue, private storage, and quota isolation engine.

Models and enforces the exact invariants of `noamdoronmath.co.il`:
1. Two requests from two different teachers progress IN PARALLEL (`max_workers >= 2`)
   via `FOR UPDATE SKIP LOCKED`-equivalent atomic claiming, without a single blocking
   worker loop holding up everyone else.
2. Strict per-account (`owner_id`) isolation:
   - Each job writes only to `<storage_root>/<owner_id>/<job_id>/sheet.{pdf,docx}`.
   - A teacher can list, inspect, and download ONLY jobs/files where `job.owner_id == actor_id`
     AND `job.status == "needs_review"` AND `job.result.automatedChecksPassed == True`.
   - Cross-account reads or downloads are strictly rejected (`JOB_NOT_FOUND` / `ACCESS_DENIED`).
3. Quota & Retry Idempotency:
   - Each trial teacher starts with 5 credits (`totalLimit = 5`).
   - Submitting the same `(owner_id, request_key)` with the same `request_hash` returns
     `reused = True` with the existing job and NEVER consumes a second credit.
   - Submitting the same `(owner_id, request_key)` with a different payload raises `REQUEST_CONFLICT`.
   - A single account can have at most 1 active (`queued` / `running`) job at a time (`GENERATION_ACTIVE`),
     while other teachers continue concurrently without waiting.
   - If a job fails any substantive gate (`status == "failed"`), its trial reservation is
     released automatically (`release_failure`) and zero files exist in storage.
4. Separate timing telemetry (`waitMs`, `generationMs`, `validationMs`, `renderMs`, `totalMs`)
   plus overlap timestamps (`claimedAt`, `completedAt`) proving true parallel execution.
"""
from __future__ import annotations

from concurrent.futures import Future, ThreadPoolExecutor
from copy import deepcopy
import hashlib
import json
from pathlib import Path
import threading
import time
import uuid

from teacher_generator import (
    DEFAULT_ELEMENTARY_SKILL,
    DEFAULT_GENERATOR_REPO,
    DEFAULT_MIDDLE_SKILL,
    generate_teacher_worksheet,
)


def _canonical_hash(lesson: dict) -> str:
    encoded = json.dumps(lesson, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


class QueueStoreError(RuntimeError):
    def __init__(self, code: str, status: int = 400):
        self.code = code
        self.status = status
        super().__init__(code)


class ConcurrentTeacherGenerationService:
    """Thread-safe queue + private bucket + multi-slot parallel worker pool."""

    TRIAL_LIMIT = 5

    def __init__(
        self,
        root_dir: Path,
        *,
        max_workers: int = 2,
        catalog_path: Path | None = None,
        generator_repo_dir: Path = DEFAULT_GENERATOR_REPO,
        elementary_skill_dir: Path = DEFAULT_ELEMENTARY_SKILL,
        middle_skill_dir: Path = DEFAULT_MIDDLE_SKILL,
        owner_user_id: str = "80da2957-9492-4a9d-babb-28ba70dedd12",
    ):
        if max_workers < 2:
            raise ValueError("max_workers must be >= 2 so multiple teachers progress in parallel")
        self.root_dir = Path(root_dir).resolve()
        self.jobs_work_dir = self.root_dir / "worker_jobs"
        self.private_bucket_dir = self.root_dir / "teacher-generation-private"
        self.jobs_work_dir.mkdir(parents=True, exist_ok=True)
        self.private_bucket_dir.mkdir(parents=True, exist_ok=True)

        self.catalog_path = catalog_path
        self.generator_repo_dir = generator_repo_dir
        self.elementary_skill_dir = elementary_skill_dir
        self.middle_skill_dir = middle_skill_dir
        self.owner_user_id = owner_user_id

        self._lock = threading.Lock()
        self._jobs: dict[str, dict] = {}
        self._by_owner_req: dict[tuple[str, str], str] = {}
        self._reservations: dict[str, str] = {}  # job_id -> actor_id
        self._pool = ThreadPoolExecutor(max_workers=max_workers, thread_name_prefix="teacher-slot")
        self._futures: dict[str, Future] = {}

    def close(self) -> None:
        self._pool.shutdown(wait=True)

    def quota_status(self, actor_id: str) -> dict:
        with self._lock:
            if actor_id == self.owner_user_id:
                return {"mode": "owner", "active": True, "totalLimit": None, "remainingTotal": None}
            spent = sum(1 for owner in self._reservations.values() if owner == actor_id)
            return {
                "mode": "trial",
                "active": True,
                "totalLimit": self.TRIAL_LIMIT,
                "remainingTotal": max(0, self.TRIAL_LIMIT - spent),
            }

    def submit_request(
        self,
        *,
        actor_id: str,
        request_key: str,
        lesson: dict,
        author_fn=None,
        repair_fn=None,
    ) -> dict:
        """Admit or deduplicate a teacher request and dispatch immediately to a free worker slot."""
        req_hash = _canonical_hash(lesson)
        with self._lock:
            existing_id = self._by_owner_req.get((actor_id, request_key))
            if existing_id is not None:
                existing = deepcopy(self._jobs[existing_id])
                if existing["request_hash"] != req_hash:
                    raise QueueStoreError("REQUEST_CONFLICT", 409)
                return {"ok": True, "reused": True, "job": self._public_job_view(existing)}

            # Per-account active limit (never blocks OTHER teachers!)
            for job in self._jobs.values():
                if job["owner_id"] == actor_id and job["status"] in ("queued", "running"):
                    raise QueueStoreError("GENERATION_ACTIVE", 423)

            if actor_id != self.owner_user_id:
                spent = sum(1 for owner in self._reservations.values() if owner == actor_id)
                if spent >= self.TRIAL_LIMIT:
                    raise QueueStoreError("GENERATION_LIMIT", 429)

            job_id = str(uuid.uuid4())
            now_mono = time.monotonic()
            record = {
                "id": job_id,
                "owner_id": actor_id,
                "request_key": request_key,
                "request_hash": req_hash,
                "lesson": deepcopy(lesson),
                "status": "queued",
                "phase": "queued",
                "result": None,
                "error_code": None,
                "lease_token": None,
                "enqueued_mono": now_mono,
                "claimed_mono": None,
                "completed_mono": None,
            }
            self._jobs[job_id] = record
            self._by_owner_req[(actor_id, request_key)] = job_id
            if actor_id != self.owner_user_id:
                self._reservations[job_id] = actor_id

            fut = self._pool.submit(self._claim_and_run_slot, job_id, author_fn, repair_fn)
            self._futures[job_id] = fut
            return {"ok": True, "reused": False, "job": self._public_job_view(record)}

    def _claim_and_run_slot(self, job_id: str, author_fn, repair_fn) -> None:
        with self._lock:
            job = self._jobs.get(job_id)
            if not job or job["status"] != "queued":
                return
            lease = str(uuid.uuid4())
            claimed_mono = time.monotonic()
            wait_ms = max(0.0, (claimed_mono - job["enqueued_mono"]) * 1000.0)
            job["status"] = "running"
            job["phase"] = "authoring"
            job["lease_token"] = lease
            job["claimed_mono"] = claimed_mono
            owner_id = job["owner_id"]
            lesson = deepcopy(job["lesson"])

        isolated_work = self.jobs_work_dir / f"{owner_id}_{job_id}"
        try:
            manifest = generate_teacher_worksheet(
                lesson,
                isolated_work,
                catalog_path=self.catalog_path,
                generator_repo_dir=self.generator_repo_dir,
                elementary_skill_dir=self.elementary_skill_dir,
                middle_skill_dir=self.middle_skill_dir,
                wait_ms=wait_ms,
                author_fn=author_fn,
                repair_fn=repair_fn,
            )
            if manifest["status"] == "needs_review" and manifest.get("automatedChecksPassed") is True:
                # Upload strictly to <owner_id>/<job_id>/sheet.{pdf,docx}
                owner_slot = self.private_bucket_dir / owner_id / job_id
                owner_slot.mkdir(parents=True, exist_ok=True)
                published = []
                for art in manifest["artifacts"]:
                    src_file = (isolated_work / art["path"]).resolve()
                    if not src_file.is_relative_to(isolated_work):
                        raise RuntimeError("ARTIFACT_PATH_DENIED")
                    blob = src_file.read_bytes()
                    if hashlib.sha256(blob).hexdigest() != art["sha256"]:
                        raise RuntimeError("ARTIFACT_HASH_MISMATCH")
                    dst_file = owner_slot / f"sheet.{art['kind']}"
                    dst_file.write_bytes(blob)
                    published.append({"kind": art["kind"], "bytes": len(blob), "sha256": art["sha256"]})

                result_doc = {
                    "version": 1,
                    "automatedChecksPassed": True,
                    "humanReviewRequired": True,
                    "finalAnswersOnly": True,
                    "skill": manifest["referenceSkill"],
                    "artifacts": published,
                    "checks": [{"name": g["name"], "status": g["status"]} for g in manifest["gates"]],
                    "timingsMs": manifest["timingsMs"],
                }
                with self._lock:
                    cur = self._jobs[job_id]
                    if cur["lease_token"] != lease or cur["owner_id"] != owner_id:
                        raise RuntimeError("JOB_LEASE_LOST")
                    cur["status"] = "needs_review"
                    cur["phase"] = "needs_review"
                    cur["result"] = result_doc
                    cur["lease_token"] = None
                    cur["completed_mono"] = time.monotonic()
            else:
                code = manifest.get("errorCode") or "QUALITY_GATE_FAILED"
                self._mark_failed(job_id, owner_id, lease, code, manifest.get("timingsMs"))
        except Exception as exc:
            code = getattr(exc, "code", "WORKER_FAILED")
            self._mark_failed(job_id, owner_id, lease, code, None)

    def _mark_failed(self, job_id: str, owner_id: str, lease: str, code: str, timings: dict | None) -> None:
        with self._lock:
            cur = self._jobs.get(job_id)
            if not cur or cur["owner_id"] != owner_id:
                return
            cur["status"] = "failed"
            cur["phase"] = "failed"
            cur["error_code"] = code
            cur["result"] = None
            cur["lease_token"] = None
            cur["completed_mono"] = time.monotonic()
            cur["failed_timings_ms"] = timings
            # Release trial reservation on failure (matches generation_trial_release trigger!)
            self._reservations.pop(job_id, None)

    def wait_for_all(self, timeout: float = 120.0) -> None:
        with self._lock:
            futs = list(self._futures.values())
        for f in futs:
            f.result(timeout=timeout)

    def get_job(self, *, actor_id: str, job_id: str) -> dict:
        with self._lock:
            job = self._jobs.get(job_id)
            # RLS equivalent: another teacher's job does not exist for this actor
            if job is None or job["owner_id"] != actor_id:
                raise QueueStoreError("JOB_NOT_FOUND", 404)
            return self._public_job_view(job)

    def list_jobs(self, *, actor_id: str) -> list[dict]:
        with self._lock:
            return [
                self._public_job_view(j)
                for j in self._jobs.values()
                if j["owner_id"] == actor_id
            ]

    def download_artifact(self, *, actor_id: str, job_id: str, kind: str) -> bytes:
        if kind not in ("pdf", "docx"):
            raise QueueStoreError("INVALID_FILE", 400)
        with self._lock:
            job = self._jobs.get(job_id)
            if job is None or job["owner_id"] != actor_id:
                raise QueueStoreError("JOB_NOT_FOUND", 404)
            if job["status"] != "needs_review" or not job.get("result", {}).get("automatedChecksPassed"):
                raise QueueStoreError("DRAFT_NOT_AVAILABLE", 409)
        # Construct path strictly from authenticated actor_id + job_id
        target = (self.private_bucket_dir / actor_id / job_id / f"sheet.{kind}").resolve()
        if not target.is_relative_to(self.private_bucket_dir / actor_id) or not target.is_file():
            raise QueueStoreError("DRAFT_NOT_AVAILABLE", 503)
        return target.read_bytes()

    def _public_job_view(self, job: dict) -> dict:
        return {
            "id": job["id"],
            "owner_id": job["owner_id"],
            "request_key": job["request_key"],
            "request_hash": job["request_hash"],
            "lesson": deepcopy(job["lesson"]),
            "status": job["status"],
            "phase": job["phase"],
            "result": deepcopy(job["result"]),
            "error_code": job["error_code"],
            "enqueued_mono": job["enqueued_mono"],
            "claimed_mono": job["claimed_mono"],
            "completed_mono": job["completed_mono"],
        }
