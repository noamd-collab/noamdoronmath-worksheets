"""Cloud worker bridge to the frozen 2.8.17-cloud-pdf-docx lean skill.

Verifies exact per-file SHA-256 hashes of the bundled lean skill and middle-7.3.4
reference skill before running, uses provider.py's bounded TLS transport for
OpenAI calls (at most 3 calls total: 1 initial + up to 2 targeted slot repairs),
and never modifies any skill file on disk.
"""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
import hashlib
import io
import json
import math
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import sys
import tarfile
import time

from provider import OPENAI_CHAT_URL, ZAI_ALLOWED_URLS, author_config, author_config_for, author_provider, request_author_json
from validation import GenerationError, reject

HERE = Path(__file__).resolve().parent
LEAN_MODEL_WINDOW_SECONDS = 420
LEAN_CALL_TIMEOUT_SECONDS = 240
LEAN_MAX_CALLS = 3


def _sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _safe_rel(name: str) -> PurePosixPath:
    p = PurePosixPath(name)
    if not name or p.is_absolute() or ".." in p.parts or str(p) != name or "\\" in name:
        raise ValueError("Unsafe skill member path")
    return p


def load_lean_lock(app_dir: Path = HERE) -> dict:
    lock_path = app_dir / "lean-skill-lock.json"
    if not lock_path.is_file() or lock_path.is_symlink():
        raise GenerationError("RUNTIME_NOT_CONFIGURED", "Lean skill lockfile is missing")
    return json.loads(lock_path.read_text(encoding="utf-8"))


def _verify_tree_against_map(root: Path, expected_files: dict[str, str], expected_agg_sha: str, code: str) -> None:
    if not root.is_dir() or root.is_symlink():
        reject(code, f"Skill directory missing or symlink: {root}")
    canonical = json.dumps(expected_files, sort_keys=True, separators=(",", ":")).encode("utf-8")
    if _sha(canonical) != expected_agg_sha:
        reject(code, "Invalid aggregate lock hash")
    seen: set[str] = set()
    for p in sorted(root.rglob("*")):
        if p.is_symlink():
            reject(code, "Symlinks are forbidden inside locked skill directories")
        if not p.is_file():
            continue
        if "__pycache__" in p.parts or p.name == ".DS_Store":
            continue
        rel = p.relative_to(root).as_posix()
        _safe_rel(rel)
        if rel not in expected_files or _sha(p.read_bytes()) != expected_files[rel]:
            reject(code, f"Skill file hash mismatch: {rel}")
        seen.add(rel)
    if seen != set(expected_files):
        reject(code, "Skill directory file set differs from lock")


def lean_paths(app_dir: Path = HERE) -> tuple[Path, Path, Path]:
    lean_dir = Path(os.environ.get("LEAN_SKILL_PATH") or (app_dir / "lean_skill"))
    elem_raw = os.environ.get("ELEMENTARY_SKILL_PATH")
    if not elem_raw:
        reject("RUNTIME_NOT_CONFIGURED", "ELEMENTARY_SKILL_PATH is not configured")
    mid_raw = os.environ.get("LEAN_MIDDLE_SKILL_PATH")
    if not mid_raw:
        default_container = Path("/opt/noam/skills/middle-7.3.4")
        local_staged = Path("/Users/noamdoron/agy-site/staged-reference-skills/middle-7.3.4/hebrew-math-worksheet-v5")
        mid_dir = default_container if default_container.is_dir() else local_staged
    else:
        mid_dir = Path(mid_raw)
    return lean_dir, Path(elem_raw), mid_dir


def verify_lean_runtime(app_dir: Path = HERE, *, require_extracted_middle: bool = False) -> dict:
    lock = load_lean_lock(app_dir)
    lean_spec = lock.get("leanSkill") or {}
    mid_spec = lock.get("middleReferenceSkill") or {}
    if lean_spec.get("version") != "2.8.17-cloud-pdf-docx":
        reject("RUNTIME_NOT_CONFIGURED", "Unexpected lean skill version")
    lean_dir, elem_dir, mid_dir = lean_paths(app_dir)
    _verify_tree_against_map(lean_dir, lean_spec["files"], lean_spec["sha256"], "SKILL_LOCK_MISMATCH")
    if mid_dir.is_dir():
        _verify_tree_against_map(mid_dir, mid_spec["files"], mid_spec["sha256"], "SKILL_LOCK_MISMATCH")
    elif require_extracted_middle:
        reject("RUNTIME_NOT_CONFIGURED", f"Middle 7.3.4 skill directory missing: {mid_dir}")
    else:
        archive_path = app_dir / mid_spec["archivePath"]
        if not archive_path.is_file() or archive_path.is_symlink():
            reject("RUNTIME_NOT_CONFIGURED", "Middle 7.3.4 skill archive missing")
        blob = archive_path.read_bytes()
        if len(blob) != mid_spec["archiveBytes"] or _sha(blob) != mid_spec["archiveSha256"]:
            reject("SKILL_LOCK_MISMATCH", "Middle 7.3.4 skill archive hash mismatch")
    if not elem_dir.is_dir():
        reject("RUNTIME_NOT_CONFIGURED", "Elementary reference skill directory missing")
    return {
        "leanSkillVersion": lean_spec["version"],
        "leanSkillSha256": lean_spec["sha256"],
        "middleReferenceVersion": mid_spec["version"],
        "middleReferenceSha256": mid_spec["sha256"],
        "leanDir": lean_dir,
        "elementaryDir": elem_dir,
        "middleDir": mid_dir,
    }


def install_middle_734_archive(app_dir: Path, target_dir: Path) -> None:
    lock = load_lean_lock(app_dir)
    spec = lock["middleReferenceSkill"]
    archive_path = app_dir / spec["archivePath"]
    blob = archive_path.read_bytes()
    if len(blob) != spec["archiveBytes"] or _sha(blob) != spec["archiveSha256"]:
        raise ValueError("middle-7.3.4 archive checksum mismatch")
    expected_files = spec["files"]
    canonical = json.dumps(expected_files, sort_keys=True, separators=(",", ":")).encode("utf-8")
    if _sha(canonical) != spec["sha256"]:
        raise ValueError("middle-7.3.4 aggregate lock hash mismatch")
    found: dict[str, bytes] = {}
    total = 0
    with tarfile.open(fileobj=io.BytesIO(blob), mode="r:gz") as tf:
        for member in tf:
            _safe_rel(member.name)
            if not member.isfile() or member.name not in expected_files or member.name in found:
                raise ValueError("Unexpected, duplicate or non-file member in middle-7.3.4 archive")
            total += member.size
            if member.size > 16_000_000 or total > 32_000_000:
                raise ValueError("middle-7.3.4 archive exceeds size bound")
            data = tf.extractfile(member).read()
            if _sha(data) != expected_files[member.name]:
                raise ValueError("middle-7.3.4 member hash mismatch: " + member.name)
            found[member.name] = data
    if set(found) != set(expected_files):
        raise ValueError("middle-7.3.4 archive is incomplete")
    if target_dir.exists():
        raise ValueError("Target directory for middle-7.3.4 already exists")
    target_dir.mkdir(mode=0o755, parents=True)
    for rel, data in found.items():
        out = target_dir / rel
        out.parent.mkdir(mode=0o755, parents=True, exist_ok=True)
        with out.open("xb") as f:
            f.write(data)
        out.chmod(0o644)


def _normalize_lesson_for_lean_skill(lesson: dict, entry: dict) -> dict:
    if lesson.get("version") == 3 and isinstance(lesson.get("lessonBoundary"), dict) and lesson["lessonBoundary"].get("kind") == "curriculum_scope":
        return lesson
    from runtime_catalog import catalog as load_runtime_catalog

    rc = load_runtime_catalog()
    concept_ids = [f"{entry['topicId']}#{idx}" for idx in range(len(entry.get("allowedConcepts") or [0]))] or [f"{entry['topicId']}#0"]
    adapted = deepcopy(lesson)
    adapted["version"] = 3
    adapted["lessonBoundary"] = {
        "version": 1,
        "kind": "curriculum_scope",
        "curriculumSha256": rc.sha256,
        "conceptIds": concept_ids,
    }
    return adapted


# A sheet whose selection kept fewer questions than the grade minimum is delivered
# shorter instead of failing (Noam, 4 December 2026, answering "a sheet no longer
# fails at this stage": "רק 1"). remote_worker adds the existing SHORTER_SHEET
# teacher note to the result. The existing gates stay: a shorter sheet still prints
# two to four challenges (general_source) and, where figures are required, at least
# 60% figure questions (G75); text questions are left out to keep that share.
SHORT_SHEET_MINIMUM = 6  # lesson_select.MINIMUM_SHEET: never under six questions
G75_FIGURE_SHARE = 0.60


def _shorter_sheet(sel: dict, *, allow_figures: bool, grade: int) -> dict | None:
    """What a selection that did not pass may still deliver, or None when the sheet fails as before."""
    questions = [q for q in sel.get("questions") or [] if isinstance(q, dict)]
    figure_rule = allow_figures and grade >= 7
    trimmed = 0
    if figure_rule:
        figures = sum(1 for q in questions if "figure" in q)
        keep_others = math.floor(figures * (1 - G75_FIGURE_SHARE) / G75_FIGURE_SHARE + 1e-9)
        others = [i for i, q in enumerate(questions) if "figure" not in q]
        if len(others) > keep_others:
            # Leave out plain text questions before worded drawings and challenges, later ones first.
            order = sorted(others, key=lambda i: (bool(questions[i].get("star")), bool(questions[i].get("drawingFromWords")), -i))
            drop = set(order[: len(others) - keep_others])
            trimmed = len(drop)
            questions = [q for i, q in enumerate(questions) if i not in drop]
    stars = sum(1 for q in questions if q.get("star"))
    if len(questions) < SHORT_SHEET_MINIMUM or not 2 <= stars <= 4:
        return None
    if figure_rule and sum(1 for q in questions if "figure" in q) / len(questions) < G75_FIGURE_SHARE - 1e-9:
        return None
    figure_dropped = dict(sel.get("figureDropped") or {})
    if trimmed:
        figure_dropped["G75_INSUFFICIENT_FIGURES"] = figure_dropped.get("G75_INSUFFICIENT_FIGURES", 0) + trimmed
    return {**sel, "passed": True, "failureCode": None, "questions": questions, "delivered": len(questions),
            "g75Trimmed": trimmed, "figureDropped": figure_dropped}


def _dropped_codes(sel: dict, requested: int) -> dict[str, int]:
    """Why each question missing from a shorter sheet is missing: the figure rule it was left
    out for, the last refusal code of its slot, or QUESTION_MISSING when the author never wrote
    it. The codes add up to exactly the questions missing (requested minus printed), which is
    the count the job result reports beside them."""
    left = max(0, requested - len(sel.get("questions") or []))
    counts: dict[str, int] = {}
    # Questions left out for a figure rule were on the sheet before, so each is one of the gap.
    for code, count in (sel.get("figureDropped") or {}).items():
        take = min(int(count), left)
        if take > 0:
            counts[code] = counts.get(code, 0) + take
            left -= take
    # An author who wrote more questions than requested covers some refusals with the extra
    # ones, so refusals beyond the gap are not counted (Codex's review of #856: 15 written for
    # 14, three refused, 12 printed, two missing).
    refusals = [r for r in sel.get("refusals") or [] if isinstance(r, dict)]
    for slot in sel.get("missingSlots") or []:
        if left <= 0:
            break
        row = next((r for r in reversed(refusals) if r.get("slot") == slot and r.get("codes")), None)
        head = str(row["codes"][0]).split(":", 1)[0] if row else "QUESTION_MISSING"
        if re.fullmatch(r"[A-Z][A-Z0-9_]{0,59}", head):
            counts[head] = counts.get(head, 0) + 1
            left -= 1
    # missingSlots names only the slots the author wrote; the rest of the gap was never written.
    if left > 0:
        counts["QUESTION_MISSING"] = counts.get("QUESTION_MISSING", 0) + left
    return {code: min(99, count) for code, count in counts.items()}


# Two figure rules are checked only when the sheet is drawn: G75 REUSE (one drawing on at
# most two questions, emit_html) and G76 DOMINANCE (one shape on at most max(2, ceil(drawn
# / 5)) drawn questions, gate_variety). Both name the questions over their cap. A sheet that
# fails on them, and on nothing else, is drawn again without those questions instead of
# failing whole, as long as it still meets the shorter-sheet rules above (Noam, 4 December
# 2026: "זה עדיף פחות שאלות מ-20 מאשר שאלות גיאומטריה בלי שרטוט"). The live g9r:kite run of
# that night drew three kites for fifteen questions.
RENDER_SALVAGE_ROUNDS = 5
# The render error is the tail of the skill's traceback. Its last line is the assertion:
# "AssertionError: G75 (figure variety, level a): <rules joined by '; '>" or
# "AssertionError: G76 (variety scales, level a): <rules joined by ' | '>". The source line
# above it ("    raise AssertionError(...") is indented and does not match.
_FIGURE_ASSERTION_RE = re.compile(r"^AssertionError: (G75 \(figure variety|G76 \(variety scales), level [^)\n]*\): (.*)$", re.M)
_REUSE_RE = re.compile(
    r"the same drawing serves ((?:questions [0-9]+(?:, [0-9]+)*)(?:; questions [0-9]+(?:, [0-9]+)*)*) \(cap is ([0-9]+)\): "
    r"draw what each of those questions adds — a diagonal, an altitude, a midpoint, a new point"
)
_DOMINANCE_RE = re.compile(
    r"DOMINANCE: one shape carries [0-9]+ of the [0-9]+ drawn questions \(([0-9]+(?:, [0-9]+)*)\) — the cap at this size is ([0-9]+)\. "
)


def _render_passed(manifest: dict) -> bool:
    gates = manifest.get("gates") or []
    return (manifest.get("status") == "needs_review" and manifest.get("automatedChecksPassed") is True
            and bool(gates) and all(g.get("status") == "PASS" for g in gates))


def _figure_rule_refusals(manifest: dict) -> list[tuple[str, int, list[int]]]:
    """[(code, cap, question numbers)] when the render failed on G75 REUSE or G76 DOMINANCE and
    on nothing else; empty for any other failure. Another figure rule in the same message
    (G75 COVER or OBJECTS, G76 SCALE or PART), another G4 finding, or another failed gate fails
    the sheet as before (Codex's review of #856: DOMINANCE together with SCALE on ten
    questions was shortened to six instead of failing)."""
    failed = [g for g in manifest.get("gates") or [] if g.get("status") != "PASS"]
    if not failed or any(g.get("name") != "G4_TABLES_AND_FIGURES" for g in failed):
        return []
    errors = [str(e) for g in failed for e in g.get("errors") or []]
    if len(errors) != 1:
        return []  # a G4 finding of the source beside the render failure, or no message at all
    assertions = _FIGURE_ASSERTION_RE.findall(errors[0])
    if len(assertions) != 1:
        return []
    gate, rules = assertions[0]
    if gate.startswith("G75"):
        reuse = _REUSE_RE.fullmatch(rules)  # REUSE is listed first; COVER or OBJECTS would follow it
        if not reuse:
            return []
        return [("G75_INSUFFICIENT_FIGURES", int(reuse.group(2)), [int(n) for n in group.split(", ")])
                for group in re.findall(r"questions ([0-9]+(?:, [0-9]+)*)", reuse.group(1))]
    parts = rules.split(" | ")
    dominance = _DOMINANCE_RE.match(parts[0])
    if len(parts) != 1 or not dominance:
        return []
    return [("G76_FIGURE_VARIETY", int(dominance.group(2)), [int(n) for n in dominance.group(1).split(", ")])]


def _without_refused_figures(sel: dict, refused: list[tuple[str, int, list[int]]], *, allow_figures: bool, grade: int) -> dict | None:
    """The sheet without the questions over a figure cap (question numbers count from 1 in
    sheet order), or None when nothing can be left out or the rest is no sheet."""
    questions = [q for q in sel.get("questions") or [] if isinstance(q, dict)]
    drop: dict[int, str] = {}
    for code, cap, numbers in refused:
        members = [n for n in dict.fromkeys(numbers) if 1 <= n <= len(questions) and n not in drop]
        # Challenges stay where they can (a sheet prints two to four), and later questions leave first.
        order = sorted(members, key=lambda n: (bool(questions[n - 1].get("star")), -n))
        for n in order[: max(0, len(members) - cap)]:
            drop[n] = code
    if not drop:
        return None
    figure_dropped = dict(sel.get("figureDropped") or {})
    for code in drop.values():
        figure_dropped[code] = figure_dropped.get(code, 0) + 1
    rest = [q for n, q in enumerate(questions, 1) if n not in drop]
    return _shorter_sheet({**sel, "questions": rest, "figureDropped": figure_dropped}, allow_figures=allow_figures, grade=grade)


def _render_with_figure_salvage(sel: dict, render, *, allow_figures: bool, grade: int, vary_placement=None) -> tuple[dict, dict]:
    """Draw the sheet with render(questions); while it fails only on G75 REUSE or G76
    DOMINANCE, draw it again without the questions over the cap. Returns the sheet drawn
    last and its manifest; the caller decides whether that manifest passed."""
    manifest = render(sel["questions"])
    for _round in range(RENDER_SALVAGE_ROUNDS):
        if _render_passed(manifest):
            break
        refused = _figure_rule_refusals(manifest)
        fewer = _without_refused_figures(sel, refused, allow_figures=allow_figures, grade=grade) if refused else None
        if fewer is None:
            break
        if vary_placement is not None and allow_figures and grade >= 7:
            vary_placement(fewer["questions"])  # G77 still wants both placements among what is left
        sel = fewer
        manifest = render(sel["questions"])
    return sel, manifest


def author_and_render_lean_job(
    lesson: dict,
    target: Path,
    *,
    app_dir: Path = HERE,
    set_phase,
    lost_check,
    claimed_at: float | None = None,
    metadata: dict | None = None,
    summary: dict | None = None,
) -> tuple[dict, Path]:
    """Run one cloud job end-to-end through the verified 2.8.17-cloud-pdf-docx pipeline."""
    selected_provider = author_provider()
    if selected_provider not in ("openai", "zai"):
        reject("PROVIDER_CONFIG_INVALID", "Lean skill cloud runner requires TEACHER_AUTHOR_PROVIDER=openai or zai")
    verified = verify_lean_runtime(app_dir, require_extracted_middle=True)
    key, endpoint, chosen_model = author_config()
    if selected_provider == "openai" and endpoint != OPENAI_CHAT_URL:
        reject("PROVIDER_CONFIG_INVALID", "Unexpected OpenAI endpoint")
    if selected_provider == "zai" and endpoint not in ZAI_ALLOWED_URLS:
        reject("PROVIDER_CONFIG_INVALID", "Unexpected ZAI endpoint")

    lean_dir = verified["leanDir"]
    elem_dir = verified["elementaryDir"]
    mid_dir = verified["middleDir"].resolve()
    scripts_dir = (lean_dir / "scripts").resolve()
    app_resolved = app_dir.resolve()

    prev_sys_path = list(sys.path)
    prev_mid_env = os.environ.get("MIDDLE_SKILL_PATH")
    prev_mid_resolved = str(Path(prev_mid_env).resolve()) if prev_mid_env else None
    os.environ["MIDDLE_SKILL_PATH"] = str(mid_dir)
    # Guarantee middle-7.3.4 precedes any 7.2.0 path and evict stale middle modules if cached from 7.2.0.
    cleaned_path = [
        p for p in sys.path
        if p not in (str(mid_dir), str(scripts_dir), str(app_resolved), prev_mid_env, prev_mid_resolved)
    ]
    sys.path[:] = [str(mid_dir), str(scripts_dir), str(app_resolved)] + cleaned_path
    for mod_name in ("describe", "figkit", "deliver", "emit_html", "emit_plus", "wspec_build"):
        cached_mod = sys.modules.get(mod_name)
        mod_file = getattr(cached_mod, "__file__", None) if cached_mod is not None else None
        if mod_file:
            resolved_mod = Path(mod_file).resolve()
            if not resolved_mod.is_relative_to(mid_dir) and not resolved_mod.is_relative_to(app_resolved):
                sys.modules.pop(mod_name, None)
    try:
        try:
            return _run_lean_job_body(
                lesson=lesson,
                target=target,
                app_dir=app_dir,
                lean_dir=lean_dir,
                elem_dir=elem_dir,
                mid_dir=mid_dir,
                verified=verified,
                key=key,
                endpoint=endpoint,
                chosen_model=chosen_model,
                selected_provider=selected_provider,
                set_phase=set_phase,
                lost_check=lost_check,
                claimed_at=claimed_at,
                metadata=metadata,
                summary=summary,
            )
        except GenerationError as primary_exc:
            fallback_provider = (os.environ.get("TEACHER_FALLBACK_PROVIDER") or "").strip().lower()
            has_openai_key = bool((os.environ.get("OPENAI_API_KEY") or "").strip())
            if (
                selected_provider == "zai"
                and fallback_provider == "openai"
                and has_openai_key
                and primary_exc.code not in ("TOPIC_NOT_SUPPORTED_YET", "TOPIC_LEVEL_UNSUPPORTED")
                and not lost_check()
            ):
                fb_key, fb_endpoint, fb_model = author_config_for("openai")
                if fb_endpoint != OPENAI_CHAT_URL:
                    reject("PROVIDER_CONFIG_INVALID", "Unexpected OpenAI fallback endpoint")
                if target.exists() and not target.is_symlink():
                    shutil.rmtree(target)
                if isinstance(metadata, dict):
                    metadata.clear()
                if isinstance(summary, dict):
                    summary.clear()
                if isinstance(metadata, dict):
                    metadata["fallbackFrom"] = {
                        "provider": selected_provider,
                        "model": chosen_model,
                        "code": primary_exc.code,
                    }
                return _run_lean_job_body(
                    lesson=lesson,
                    target=target,
                    app_dir=app_dir,
                    lean_dir=lean_dir,
                    elem_dir=elem_dir,
                    mid_dir=mid_dir,
                    verified=verified,
                    key=fb_key,
                    endpoint=fb_endpoint,
                    chosen_model=fb_model,
                    selected_provider="openai",
                    set_phase=set_phase,
                    lost_check=lost_check,
                    claimed_at=claimed_at,
                    metadata=metadata,
                    summary=summary,
                )
            raise
    finally:
        sys.path[:] = prev_sys_path
        if prev_mid_env is None:
            os.environ.pop("MIDDLE_SKILL_PATH", None)
        else:
            os.environ["MIDDLE_SKILL_PATH"] = prev_mid_env


def _run_lean_job_body(
    *,
    lesson: dict,
    target: Path,
    app_dir: Path,
    lean_dir: Path,
    elem_dir: Path,
    mid_dir: Path,
    verified: dict,
    key: str,
    endpoint: str,
    chosen_model: str,
    selected_provider: str = "openai",
    set_phase,
    lost_check,
    claimed_at: float | None,
    metadata: dict | None,
    summary: dict | None,
) -> tuple[dict, Path]:
    import catalog_registry
    import cloud_author_adapter as caa
    import coordinate_system_fast as csf
    import rule_extractor
    from run_cloud_experiment import _catalog_title_and_rule
    import teacher_generator as tg

    tg.DEFAULT_GENERATOR_REPO = app_dir
    tg.DEFAULT_ELEMENTARY_SKILL = elem_dir
    tg.DEFAULT_MIDDLE_SKILL = mid_dir
    caa._ENGINE_REPO_DIR = app_dir

    state = summary if isinstance(summary, dict) else {}
    measured = metadata if isinstance(metadata, dict) else {}
    state.update(stage="author", attempts=0, corrections=0)
    t_start = time.monotonic()
    claimed = t_start if claimed_at is None else claimed_at

    if target.is_symlink() or target.exists():
        raise RuntimeError("JOB_PATH_DENIED")
    target.mkdir(mode=0o700)

    cat = catalog_registry.load_topic_catalog(lean_dir / "topic_catalog.json")
    try:
        entry = catalog_registry.resolve_topic_entry(
            cat,
            grade_number=int(lesson["gradeNumber"]),
            topic_id=str(lesson["topicId"]),
            level=str(lesson["level"]),
            question_count=int(lesson["questionCount"]),
            explicit_short_sheet=bool(lesson.get("explicitShortSheet")),
        )
    except catalog_registry.CatalogResolutionError as exc:
        reject("TOPIC_NOT_SUPPORTED_YET", exc.code)

    lean_lesson = _normalize_lesson_for_lean_skill(lesson, entry)
    grade = int(lean_lesson["gradeNumber"])
    goal = str(lean_lesson.get("lessonGoal", "practice"))
    rules = rule_extractor.extract_relevant_rules(
        grade_number=grade,
        topic_entry=entry,
        level=str(lean_lesson["level"]),
        lesson_goal=goal,
        elementary_skill_dir=elem_dir,
        middle_skill_dir=mid_dir,
    )
    cfg = caa.validate_backend_provider(selected_provider, chosen_model, endpoint, grade=grade)
    body = caa.build_cloud_request_body(config=cfg, lesson=lean_lesson, extracted_rules=rules)

    agg_usage = {"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0, "cached_tokens": 0, "reasoning_tokens": 0}

    def _accumulate_usage(u: dict) -> None:
        if not isinstance(u, dict):
            return
        for k in ("prompt_tokens", "completion_tokens", "total_tokens"):
            if type(u.get(k)) is int:
                agg_usage[k] += u[k]
        ptd = u.get("prompt_tokens_details")
        if isinstance(ptd, dict) and type(ptd.get("cached_tokens")) is int:
            agg_usage["cached_tokens"] += ptd["cached_tokens"]
        ctd = u.get("completion_tokens_details")
        if isinstance(ctd, dict) and type(ctd.get("reasoning_tokens")) is int:
            agg_usage["reasoning_tokens"] += ctd["reasoning_tokens"]

    def _record_call_meta(call_meta: dict, *, is_repair: bool) -> None:
        measured["provider"] = selected_provider
        measured["providerCalled"] = True
        measured["requestedModel"] = chosen_model
        if "responseModel" in call_meta:
            measured["responseModel"] = call_meta["responseModel"]
        if "responseReceived" in call_meta:
            measured["responseReceived"] = call_meta["responseReceived"]
        for k in ("httpStatus", "attempts", "finishReason", "providerError", "timeoutPhase", "replyDefect", "httpDiagnostic"):
            if k in call_meta:
                measured[k] = call_meta[k]
        if "httpStatus" in call_meta:
            state["httpStatus"] = call_meta["httpStatus"]
        else:
            state.pop("httpStatus", None)
        if "providerError" in call_meta:
            state["providerError"] = call_meta["providerError"]
        else:
            state.pop("providerError", None)
        _accumulate_usage(call_meta.get("usage") or {})
        usage_out = {k: agg_usage[k] for k in ("prompt_tokens", "completion_tokens", "total_tokens") if agg_usage[k] > 0}
        if agg_usage["cached_tokens"] > 0:
            usage_out["prompt_tokens_details"] = {"cached_tokens": agg_usage["cached_tokens"]}
        if agg_usage["reasoning_tokens"] > 0:
            usage_out["completion_tokens_details"] = {"reasoning_tokens": agg_usage["reasoning_tokens"]}
        measured["usage"] = usage_out
        if is_repair:
            measured["correctionRequested"] = True

    def _call_openai(req_body: dict, is_repair: bool) -> dict:
        if lost_check():
            raise RuntimeError("JOB_LEASE_LOST")
        if time.monotonic() - claimed >= LEAN_MODEL_WINDOW_SECONDS:
            reject("PROVIDER_UNAVAILABLE", "Model call window expired before completion")
        set_phase("authoring")
        call_meta: dict = {}
        try:
            reply = request_author_json(endpoint, key, req_body, call_meta, LEAN_CALL_TIMEOUT_SECONDS)
        finally:
            _record_call_meta(call_meta, is_repair=is_repair)
        if not isinstance(reply, dict):
            reject("INVALID_MODEL_OUTPUT", "Model reply must be a JSON object")
        return reply

    def _call_openai_parallel(shard_bodies: list[dict]) -> list[dict]:
        if lost_check():
            raise RuntimeError("JOB_LEASE_LOST")
        if time.monotonic() - claimed >= LEAN_MODEL_WINDOW_SECONDS:
            reject("PROVIDER_UNAVAILABLE", "Model call window expired before completion")
        set_phase("authoring")
        shard_metas: list[dict] = [{} for _ in shard_bodies]

        def _run_shard(idx_and_body: tuple[int, dict]) -> dict:
            s_idx, s_body = idx_and_body
            if lost_check():
                raise RuntimeError("JOB_LEASE_LOST")
            return request_author_json(endpoint, key, s_body, shard_metas[s_idx], LEAN_CALL_TIMEOUT_SECONDS)

        try:
            with ThreadPoolExecutor(max_workers=min(4, len(shard_bodies))) as pool:
                replies = list(pool.map(_run_shard, enumerate(shard_bodies)))
        finally:
            for sm in shard_metas:
                if sm:
                    _record_call_meta(sm, is_repair=False)
        for rep in replies:
            if not isinstance(rep, dict):
                reject("INVALID_MODEL_OUTPUT", "Model reply must be a JSON object")
        return replies

    if selected_provider == "zai":
        use_fast_coord = (
            os.environ.get("TEACHER_ENABLE_FAST_COORDINATE") == "1"
            and csf.eligible_for_fast_coordinate_author(lean_lesson)
        )
        use_parallel_ai = (
            not use_fast_coord
            and os.environ.get("TEACHER_PARALLEL_AUTHOR") != "0"
            and int(lean_lesson.get("questionCount") or 0) >= 8
        )
    else:
        use_fast_coord = (
            csf.eligible_for_fast_coordinate_author(lean_lesson)
            and os.environ.get("TEACHER_DISABLE_FAST_COORDINATE") != "1"
        )
        use_parallel_ai = (
            not use_fast_coord
            and os.environ.get("TEACHER_PARALLEL_AUTHOR") == "1"
            and int(lean_lesson.get("questionCount") or 0) >= 12
        )

    try:
        if use_fast_coord:
            state["attempts"] = 0
            measured["providerCalled"] = False
            measured["responseReceived"] = False
            raw_v2 = csf.author_fast_coordinate_v2(lean_lesson)
        elif use_parallel_ai:
            state["attempts"] = 1
            shard_bodies = caa.build_parallel_shard_request_bodies(
                config=cfg, lesson=lean_lesson, extracted_rules=rules
            )
            if len(shard_bodies) > 1:
                shard_replies = _call_openai_parallel(shard_bodies)
                raw_v2 = caa.merge_parallel_shard_drafts(shard_replies, lesson=lean_lesson)
            else:
                raw_v2 = _call_openai(shard_bodies[0], is_repair=False)
        else:
            state["attempts"] = 1
            raw_v2 = _call_openai(body, is_repair=False)
        state["stage"] = "source"
        allow_figures = bool((rules.get("figurePolicy") or {}).get("geometryFiguresAllowed"))
        last_attempt_draft = deepcopy(raw_v2)
        repaired_slots_count = 0
        effective_max_calls = 1 if use_fast_coord else (2 if use_parallel_ai else LEAN_MAX_CALLS)

        def _repair_slot_cb(*, empty_slots: list[int], refusals: list[dict]) -> dict:
            nonlocal last_attempt_draft, repaired_slots_count
            state["corrections"] += 1
            case_title, case_rule = _catalog_title_and_rule(
                cat, entry, rules, goal, raw_v2.get("title") or entry.get("title") or "", raw_v2.get("rule_hebrew") or ""
            )
            rep_body = caa.build_targeted_repair_request_body(
                config=cfg,
                lesson=lean_lesson,
                empty_slots=empty_slots,
                refusals=refusals,
                topic_title=case_title,
                topic_rule=case_rule,
                allow_figures=allow_figures,
                extracted_rules=rules,
                rejected_draft=last_attempt_draft,
            )
            rep_json = _call_openai(rep_body, is_repair=True)
            state["stage"] = "source"
            patches: dict = {}
            for slot_idx, q_patch in zip(empty_slots, rep_json.get("questions") or []):
                patches[f"Q{slot_idx}"] = q_patch
            repaired_slots_count += sum(1 for k in patches if k.startswith("Q"))
            if len(empty_slots) >= int(lean_lesson.get("questionCount") or 20):
                last_attempt_draft = deepcopy(rep_json)
                if isinstance(rep_json.get("reserves"), list) and rep_json["reserves"]:
                    patches["_reserves"] = rep_json["reserves"]
                if isinstance(rep_json.get("title"), str) and rep_json["title"].strip():
                    raw_v2["title"] = rep_json["title"]
                if isinstance(rep_json.get("rule_hebrew"), str) and rep_json["rule_hebrew"].strip():
                    raw_v2["rule_hebrew"] = rep_json["rule_hebrew"]
            return patches

        sel = caa.select_with_reserves_and_repairs(
            raw_v2,
            grade=grade,
            requested_count=int(lean_lesson["questionCount"]),
            eval_fn=caa.safe_eval_math_expr,
            repair_slot_fn=None if use_fast_coord else _repair_slot_cb,
            max_calls=effective_max_calls,
            allow_figures=allow_figures,
            topic_meta=entry,
        )
        if not sel.get("passed"):
            shorter = _shorter_sheet(sel, allow_figures=allow_figures, grade=grade)
            if shorter is not None:
                if allow_figures and grade >= 7:
                    caa.ensure_figure_placement_variety(shorter["questions"])
                sel = shorter
        if not sel.get("passed"):
            # For the container log: how many questions passed before the sheet failed.
            state["delivered"] = len(sel.get("questions") or [])
            fail_code = str(sel.get("failureCode") or "QUALITY_GATE_FAILED").split(":", 1)[0]
            if not re.fullmatch(r"[A-Z][A-Z0-9_]{0,59}", fail_code):
                fail_code = "QUALITY_GATE_FAILED"
            refusal_counts: dict[str, int] = {}
            for row in sel.get("refusals") or []:
                if not isinstance(row, dict):
                    continue
                for raw_code in row.get("codes") or []:
                    head = str(raw_code).split(":", 1)[0]
                    if re.fullmatch(r"[A-Z][A-Z0-9_]{0,59}", head):
                        refusal_counts[head] = min(999, refusal_counts.get(head, 0) + 1)
            state["gate"] = "fail"
            state["firstCode"] = fail_code
            state["selectionCode"] = fail_code
            if refusal_counts:
                state["refusalCodes"] = dict(sorted(refusal_counts.items())[:40])
            reject("QUALITY_GATE_FAILED", f"Lean skill selection did not pass ({fail_code})")

        raw_rule_he = caa._normalize_prefix_hyphen(
            caa._normalize_middle_house_spelling(str(raw_v2.get("rule_hebrew") or ""), grade)
        )
        if caa._is_analytic_graph_lesson(lean_lesson) and raw_rule_he:
            raw_rule_he = caa._prepare_analytic_prose(raw_rule_he, grade)[0]
        clean_title, clean_rule = _catalog_title_and_rule(
            cat,
            entry,
            rules,
            goal,
            caa._normalize_prefix_hyphen(caa._normalize_middle_house_spelling(str(raw_v2.get("title") or ""), grade)),
            raw_rule_he,
        )
        requested_count = int(lean_lesson["questionCount"])
        set_phase("rendering")
        state["stage"] = "render"
        pipeline_dir = target / "pipeline"
        secret_keys = (
            "OPENAI_API_KEY",
            "ZAI_API_KEY",
            "ZAI_OAUTH_TOKEN",
            "ZAI_REFRESH_TOKEN",
            "QWEN_API_KEY",
            "DASHSCOPE_API_KEY",
            "GEMINI_API_KEY",
            "TEACHER_GENERATION_SERVICE_KEY",
            "SUPABASE_SERVICE_ROLE_KEY",
        )

        def _render(questions: list[dict]) -> dict:
            compiled_for_pipeline = {
                "version": 4,
                "title": clean_title,
                "rule": clean_rule,
                "sections": [
                    {
                        "title": clean_title,
                        "conceptIds": lean_lesson["lessonBoundary"]["conceptIds"],
                        "questions": [
                            {
                                **{k: v for k, v in q.items() if k != "items"},
                                "items": [{ik: iv for ik, iv in it.items() if ik != "_verifiedAnswer"} for it in q["items"]],
                            }
                            for q in questions
                        ],
                    }
                ],
            }
            # A shorter sheet is checked as the sheet it is: general_source counts every
            # printed question against questionCount (SOURCE_VOLUME), and the catalog
            # accepts a count under the topic minimum only for an explicit short sheet.
            pipeline_lesson = lean_lesson
            if len(questions) < requested_count:
                pipeline_lesson = {**lean_lesson, "questionCount": len(questions), "explicitShortSheet": True}
            if pipeline_dir.exists():
                shutil.rmtree(pipeline_dir)  # an earlier drawing of this sheet that failed its figure gate
            saved_secrets = {k: os.environ.pop(k) for k in secret_keys if k in os.environ}
            try:
                return tg.generate_teacher_worksheet(
                    pipeline_lesson,
                    pipeline_dir,
                    output_mode="pdf_and_docx",
                    author_fn=(lambda **_kw: compiled_for_pipeline),
                    generator_repo_dir=app_dir,
                    elementary_skill_dir=elem_dir,
                    middle_skill_dir=mid_dir,
                )
            finally:
                os.environ.update(saved_secrets)

        sel, lean_manifest = _render_with_figure_salvage(
            sel, _render, allow_figures=allow_figures, grade=grade, vary_placement=caa.ensure_figure_placement_variety
        )
        if len(sel["questions"]) < requested_count:
            state["droppedCodes"] = _dropped_codes(sel, requested_count)
        gates = lean_manifest.get("gates") or []
        if not _render_passed(lean_manifest):
            state["gate"] = "fail"
            bad_gate = next((str(g.get("name")) for g in gates if g.get("status") != "PASS"), None)
            if bad_gate:
                norm_gate = bad_gate.upper().replace("-", "_")[:39]
                if re.fullmatch(r"[A-Z][A-Z0-9_]{0,39}", norm_gate):
                    state["gateCode"] = norm_gate
            err_head = str(lean_manifest.get("errorCode") or "").split(":", 1)[0]
            if re.fullmatch(r"[A-Z][A-Z0-9_]{0,59}", err_head):
                state["firstCode"] = err_head
            reject("QUALITY_GATE_FAILED", str(lean_manifest.get("errorCode") or "QUALITY_GATE_FAILED"))

        raw_artifacts = lean_manifest.get("artifacts") or []
        artifacts = []
        for art in raw_artifacts:
            kind = art.get("kind")
            rel_path = str(art.get("path") or "")
            if kind in ("pdf", "docx") and rel_path in ("deliverables/sheet.pdf", "deliverables/sheet.docx") and (pipeline_dir / rel_path).is_file():
                artifacts.append({"kind": kind, "path": rel_path, "sha256": art["sha256"], "bytes": art["bytes"]})
        if {a["kind"] for a in artifacts} != {"pdf", "docx"} or len(artifacts) != 2:
            reject("QUALITY_GATE_FAILED", "Lean skill did not produce both PDF and DOCX artifacts")

        measured["validated"] = True
        measured["authorContract"] = "worksheet-source/4"
        state.update(
            gate="deliver",
            printed=len(sel["questions"]),
            replaced=int(sel.get("replacedFromReserves", 0)) + repaired_slots_count,
            dropped=max(0, int(lean_lesson["questionCount"]) - len(sel["questions"])),
        )
        worker_manifest = {
            "status": "needs_review",
            "authoringProfile": "general-skill-source/v1",
            "automatedChecksPassed": True,
            "renderingChecksPassed": True,
            "humanReviewRequired": True,
            "skill": {
                "name": "teacher-worksheet-generator",
                "version": verified["leanSkillVersion"],
                "sha256": verified["leanSkillSha256"],
            },
            "steps": [{"name": str(g["name"]), "status": "PASS"} for g in gates],
            "artifacts": artifacts,
            "reviewFindings": [],
            "unverifiedAnswers": [],
        }
        return worker_manifest, pipeline_dir
    finally:
        measured["elapsedSeconds"] = round(time.monotonic() - t_start, 3)
        measured["authorCalls"] = state.get("attempts", 0)
        measured["correctionCalls"] = state.get("corrections", 0)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--install-middle-734", type=Path, help="Verify and extract middle-7.3.4.tar.gz to target directory")
    parser.add_argument("--verify", action="store_true", help="Verify lean-skill-lock.json against installed directories")
    args = parser.parse_args()
    if args.install_middle_734:
        install_middle_734_archive(HERE, args.install_middle_734)
        return
    if args.verify:
        info = verify_lean_runtime(HERE)
        print(json.dumps({k: str(v) if isinstance(v, Path) else v for k, v in info.items()}, ensure_ascii=False))
        return
    parser.error("Pass --install-middle-734 <dir> or --verify")


if __name__ == "__main__":
    main()
