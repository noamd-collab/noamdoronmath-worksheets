"""End-to-end orchestrator for the Short Website Teacher Worksheet Generator Skill.

Enforces:
1. Selective rule extraction from updated reference skills (7.3.4-dev / 1.0.5-noam).
2. Data-driven catalog lookup preferring verified structured sources, with explicit
   missing-data error messages for unsupported topics.
3. Safe notation normalization (preserving all Hebrew and valid math symbols).
4. At most ONE targeted repair (`MAX_REPAIRS = 1`) instead of retry chains.
5. Direct PDF + editable DOCX rendering without `build_v72.py`.
6. Five short fail-closed automated checks (`G1`–`G5`): never marks a file passed
   or exposes downloadable files when any substantive check fails.
7. Separate timing logs for `waitMs`, `generationMs`, `validationMs`, and `renderMs`.
"""
from __future__ import annotations

from copy import deepcopy
import hashlib
import json
from pathlib import Path
import shutil
import sys
import time

SCRIPT_DIR = Path(__file__).resolve().parent
SKILL_ROOT = SCRIPT_DIR.parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from catalog_registry import CatalogResolutionError, load_topic_catalog, resolve_worksheet_source
from cloud_author_adapter import ensure_figure_placement_variety, safe_eval_math_expr, select_with_reserves_and_repairs
from direct_renderer import render_pdf_and_docx
from fast_gates import check_pre_render_gates, run_all_fast_gates
from notation_normalizer import localize_draft_findings, normalize_wire_draft
from rule_extractor import extract_relevant_rules

WALL_CEILING_MS = 600_000  # 10 minutes hard ceiling (not normal target duration)
MAX_REPAIRS = 1

DEFAULT_GENERATOR_REPO = Path("/Users/noamdoron/agy-site/wt-teacher-two-tier-cloud/tools/teacher-generation")
DEFAULT_ELEMENTARY_SKILL = Path(
    "/Users/noamdoron/agy-site/staged-reference-skills/elementary-1.0.5/hebrew-math-worksheet-elementary"
)
DEFAULT_MIDDLE_SKILL = Path(
    "/Users/noamdoron/agy-site/staged-reference-skills/middle-7.3.4/hebrew-math-worksheet-v5"
)


def _sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _sympy_eval(expr: str):
    return safe_eval_math_expr(expr)


def _compile_v2_draft_if_needed(raw_draft: dict, lesson: dict, scope: dict | None = None, rules: dict | None = None) -> dict:
    if not isinstance(raw_draft, dict) or raw_draft.get("schema_version") not in ("worksheet-cloud-pdf/v2", "worksheet-cloud-pdf/v2.3"):
        return raw_draft
    from general_source import GeneralSourceError, geometry_topic

    allow_figures = bool((rules or {}).get("figurePolicy", {}).get("geometryFiguresAllowed")) or (bool(scope) and geometry_topic(scope))
    topic_meta = (scope or {}).get("topic")
    sel = select_with_reserves_and_repairs(
        raw_draft,
        grade=lesson["gradeNumber"],
        requested_count=lesson["questionCount"],
        eval_fn=_sympy_eval,
        allow_figures=allow_figures,
        topic_meta=topic_meta,
    )
    if not sel["passed"]:
        first_ref = sel["refusals"][0] if sel["refusals"] else {}
        raise GeneralSourceError(
            "V2_VALIDATION_FAILED",
            f"Structured v2 draft delivered {sel['delivered']}/{sel['gradeMinimum']} valid questions: {first_ref}",
        )
    practice_qs = []
    challenge_qs = []
    for q in sel["questions"]:
        q_clean = {k: v for k, v in q.items() if k != "star"}
        q_clean["items"] = [
            {ik: iv for ik, iv in it.items() if ik != "_verifiedAnswer"}
            for it in q_clean["items"]
        ]
        if q.get("star"):
            challenge_qs.append(q_clean)
        else:
            practice_qs.append(q_clean)
    from cloud_author_adapter import _normalize_middle_house_spelling, _normalize_prefix_hyphen

    grade_num = int(lesson["gradeNumber"])
    return {
        "title": _normalize_prefix_hyphen(_normalize_middle_house_spelling(str(raw_draft["title"]), grade_num)),
        "rule": _normalize_prefix_hyphen(_normalize_middle_house_spelling(str(raw_draft["rule_hebrew"]), grade_num)),
        "practice": practice_qs,
        "challenges": challenge_qs,
    }


def _expand_and_validate_draft(
    raw_draft: dict,
    lesson: dict,
    scope: dict,
    generator_repo_dir: Path,
    rules: dict | None = None,
) -> tuple[dict, dict]:
    if str(generator_repo_dir) not in sys.path:
        sys.path.insert(0, str(generator_repo_dir))
    import compact_authoring
    from general_provider import assemble_sections, split_reserves
    from general_source import GeneralSourceError, validate_source
    from skill_authoring import bind_content

    grade = lesson["gradeNumber"]
    is_fractions = scope["topic"]["domain"] == "fractions"
    try:
        candidate = _compile_v2_draft_if_needed(raw_draft, lesson, scope=scope, rules=rules)
        if not isinstance(candidate, dict):
            raise GeneralSourceError("SOURCE_SHAPE", "Draft payload must be a JSON object")
        if "reserves" in candidate:
            if "sections" in candidate or "version" in candidate:
                candidate = {k: v for k, v in candidate.items() if k != "reserves"}
            else:
                candidate, _usable_reserves, _dropped = split_reserves(candidate)
        normalized = normalize_wire_draft(candidate, grade)
        bound = bind_content(normalized, scope)
        assembled = assemble_sections(bound, lesson["questionCount"])
        expanded = compact_authoring.expand_source(assembled, grade, fraction_notation=is_fractions)
        validated = validate_source(lesson, expanded, scope, provider=True)
    except GeneralSourceError:
        raise
    except (ValueError, TypeError, AttributeError, KeyError) as exc:
        raise GeneralSourceError("SOURCE_SHAPE", f"Invalid draft shape ({type(exc).__name__}): {exc}") from None
    return validated["source"], validated["evidence"]


def _apply_targeted_question_patches(draft: dict, patches: dict) -> dict:
    """Apply question-indexed replacements (`{"q1": {...}, "rule": "..."}`) to a draft."""
    updated = deepcopy(draft)
    if "rule" in patches:
        updated["rule"] = deepcopy(patches["rule"])
    if "practice" in updated and "challenges" in updated:
        p_len = len(updated["practice"])
        for key, replacement in patches.items():
            if not key.startswith("q"):
                continue
            idx = int(key[1:]) - 1
            rep = deepcopy(replacement)
            rep.pop("star", None)
            if idx < p_len:
                updated["practice"][idx] = rep
            else:
                updated["challenges"][idx - p_len] = rep
    elif isinstance(updated.get("sections"), list) and updated["sections"]:
        qs = updated["sections"][0]["questions"]
        for key, replacement in patches.items():
            if not key.startswith("q"):
                continue
            idx = int(key[1:]) - 1
            star = qs[idx].get("star", idx >= len(qs) - 3)
            rep = deepcopy(replacement)
            rep["star"] = star
            qs[idx] = rep
    return updated


def generate_teacher_worksheet(
    lesson: dict,
    work_dir: Path,
    *,
    catalog_path: Path | None = None,
    generator_repo_dir: Path = DEFAULT_GENERATOR_REPO,
    elementary_skill_dir: Path = DEFAULT_ELEMENTARY_SKILL,
    middle_skill_dir: Path = DEFAULT_MIDDLE_SKILL,
    wait_ms: float = 0.0,
    author_fn=None,
    repair_fn=None,
    output_mode: str = "pdf_and_docx",
) -> dict:
    """Run the complete short-skill teacher generation pipeline in an isolated `work_dir`."""
    t_start = time.monotonic()
    work_dir = Path(work_dir).resolve()
    if work_dir.exists() and any(work_dir.iterdir()):
        raise ValueError(f"Work directory must be empty and isolated: {work_dir}")
    work_dir.mkdir(parents=True, exist_ok=True)

    cat_file = Path(catalog_path) if catalog_path else (SKILL_ROOT / "topic_catalog.json")
    if str(generator_repo_dir) not in sys.path:
        sys.path.insert(0, str(generator_repo_dir))
    import compact_authoring
    from general_source import GeneralSourceError, validate_source

    initial_gen_ms = 0.0
    repair_gen_ms = 0.0
    pre_val_ms = 0.0
    post_val_ms = 0.0
    compile_ms = 0.0
    pdf_render_ms = 0.0
    docx_render_ms = 0.0
    repairs_used = 0

    # 1. Load catalog & resolve topic + rules + initial draft
    t_gen0 = time.monotonic()
    try:
        catalog = load_topic_catalog(cat_file)
        # First validate topic entry so we can extract rules before authoring
        from catalog_registry import resolve_topic_entry

        entry = resolve_topic_entry(
            catalog,
            grade_number=lesson["gradeNumber"],
            topic_id=lesson["topicId"],
            level=lesson["level"],
            question_count=lesson["questionCount"],
            explicit_short_sheet=bool(lesson.get("explicitShortSheet")),
        )
        rules = extract_relevant_rules(
            grade_number=lesson["gradeNumber"],
            topic_entry=entry,
            level=lesson["level"],
            lesson_goal=lesson.get("lessonGoal", "practice"),
            elementary_skill_dir=elementary_skill_dir,
            middle_skill_dir=middle_skill_dir,
        )
        (work_dir / "extracted-rules.json").write_text(
            json.dumps(rules, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        effective_author_fn = author_fn
        if effective_author_fn is None:
            import os as _os_tg
            from coordinate_system_fast import author_fast_coordinate_v2, eligible_for_fast_coordinate_author

            if eligible_for_fast_coordinate_author(lesson) and _os_tg.environ.get("TEACHER_DISABLE_FAST_COORDINATE") != "1":
                effective_author_fn = lambda **_kw: author_fast_coordinate_v2(lesson)
        raw_draft, scope, provenance = resolve_worksheet_source(
            catalog, lesson, rules=rules, author_fn=effective_author_fn
        )
        initial_gen_ms = round((time.monotonic() - t_gen0) * 1000, 2)
    except CatalogResolutionError as exc:
        initial_gen_ms = round((time.monotonic() - t_gen0) * 1000, 2)
        total_ms = round(wait_ms + (time.monotonic() - t_start) * 1000, 2)
        result = {
            "status": "unsupported",
            "automatedChecksPassed": False,
            "errorCode": exc.code,
            "messageHe": exc.message_he,
            "missingFields": exc.missing_fields,
            "topicId": lesson.get("topicId"),
            "gradeNumber": lesson.get("gradeNumber"),
            "repairsUsed": 0,
            "artifacts": [],
            "gates": [],
            "timingsMs": {
                "waitMs": round(wait_ms, 2),
                "generationMs": initial_gen_ms,
                "initialGenerationMs": initial_gen_ms,
                "repairGenerationMs": 0.0,
                "validationMs": 0.0,
                "preRenderValidationMs": 0.0,
                "postRenderValidationMs": 0.0,
                "renderMs": 0.0,
                "compileMs": 0.0,
                "pdfRenderMs": 0.0,
                "docxRenderMs": 0.0,
                "totalMs": total_ms,
                "wallCeilingMs": WALL_CEILING_MS,
            },
        }
        (work_dir / "manifest.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        return result

    # 2. Pre-render validation (with at most 1 targeted repair if needed)
    def _validate_pre(draft_candidate: dict) -> tuple[bool, dict | None, dict | None, list[dict], list[dict], str | None]:
        try:
            src, ev = _expand_and_validate_draft(draft_candidate, lesson, scope, generator_repo_dir, rules=rules)
        except GeneralSourceError as exc:
            locs = localize_draft_findings(
                normalize_wire_draft(draft_candidate, lesson["gradeNumber"]),
                lesson,
                scope,
                compact_authoring.expand_source,
                validate_source,
            )
            return False, None, None, [], locs, f"{exc.code}: {exc}"
        gates, locs = check_pre_render_gates(
            lesson=lesson,
            source=src,
            evidence=ev,
            scope=scope,
            rules=rules,
            generator_repo_dir=generator_repo_dir,
        )
        all_ok = all(g["status"] == "PASS" for g in gates)
        err_code = None if all_ok else next((g["name"] for g in gates if g["status"] == "FAIL"), "PRE_GATE_FAILED")
        return all_ok, src, ev, gates, locs, err_code

    t_val0 = time.monotonic()
    pre_ok, source_v4, evidence, pre_gates, localized, pre_err = _validate_pre(raw_draft)
    pre_val_ms += round((time.monotonic() - t_val0) * 1000, 2)

    if not pre_ok and callable(repair_fn) and repairs_used < MAX_REPAIRS and 1 <= len(localized) <= 6:
        repairs_used += 1
        t_rep0 = time.monotonic()
        patches = repair_fn(draft=deepcopy(raw_draft), findings=localized, lesson=lesson, rules=rules)
        raw_draft = _apply_targeted_question_patches(raw_draft, patches)
        repair_gen_ms += round((time.monotonic() - t_rep0) * 1000, 2)

        t_val1 = time.monotonic()
        pre_ok, source_v4, evidence, pre_gates, localized, pre_err = _validate_pre(raw_draft)
        pre_val_ms += round((time.monotonic() - t_val1) * 1000, 2)

    if not pre_ok or source_v4 is None or evidence is None:
        total_ms = round(wait_ms + (time.monotonic() - t_start) * 1000, 2)
        code = pre_err.split(":", 1)[0] if isinstance(pre_err, str) else "SOURCE_VALIDATION_FAILED"
        failed_manifest = {
            "status": "failed",
            "automatedChecksPassed": False,
            "errorCode": code,
            "errorDetail": pre_err,
            "topicId": lesson["topicId"],
            "gradeNumber": lesson["gradeNumber"],
            "level": lesson["level"],
            "lessonGoal": lesson.get("lessonGoal", "practice"),
            "provenance": provenance,
            "repairsUsed": repairs_used,
            "gates": pre_gates,
            "artifacts": [],
            "timingsMs": {
                "waitMs": round(wait_ms, 2),
                "generationMs": round(initial_gen_ms + repair_gen_ms, 2),
                "initialGenerationMs": initial_gen_ms,
                "repairGenerationMs": repair_gen_ms,
                "validationMs": round(pre_val_ms, 2),
                "preRenderValidationMs": round(pre_val_ms, 2),
                "postRenderValidationMs": 0.0,
                "renderMs": 0.0,
                "compileMs": 0.0,
                "pdfRenderMs": 0.0,
                "docxRenderMs": 0.0,
                "totalMs": total_ms,
                "wallCeilingMs": WALL_CEILING_MS,
            },
        }
        (work_dir / "manifest.json").write_text(
            json.dumps(failed_manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        return failed_manifest

    # 3. Direct PDF (and optionally DOCX) render (diversify figure placement first in Grades 7-9 so G77 never fails)
    if lesson["gradeNumber"] >= 7:
        for sec in source_v4.get("sections", []):
            ensure_figure_placement_variety(sec.get("questions", []))
    pdf_only = output_mode == "pdf_only"
    render_Attempt_dir = work_dir / "render_pass_1"
    render_res = render_pdf_and_docx(
        lesson=lesson,
        validated_source=source_v4,
        scope=scope,
        work_dir=render_Attempt_dir,
        generator_repo_dir=generator_repo_dir,
        elementary_skill_dir=elementary_skill_dir,
        middle_skill_dir=middle_skill_dir,
        output_mode=output_mode,
    )
    compile_ms += render_res.get("compileMs", 0.0)
    pdf_render_ms += render_res.get("pdfRenderMs", 0.0)
    docx_render_ms += render_res.get("docxRenderMs", 0.0)

    # 4. Run all 5 fast gates on rendered outputs
    gate_verdict = run_all_fast_gates(
        lesson=lesson,
        source=source_v4,
        evidence=evidence,
        scope=scope,
        rules=rules,
        render_result=render_res,
        generator_repo_dir=generator_repo_dir,
        elementary_skill_dir=elementary_skill_dir,
        output_mode=output_mode,
    )
    post_val_ms += gate_verdict["validationMs"] + render_res.get("docxCheckMs", 0.0)

    # Single targeted repair if post-render check found localizable question issue and budget unused
    if (
        not gate_verdict["passed"]
        and callable(repair_fn)
        and repairs_used < MAX_REPAIRS
        and 1 <= len(gate_verdict["localizedFindings"]) <= 6
    ):
        repairs_used += 1
        t_rep1 = time.monotonic()
        patches = repair_fn(
            draft=deepcopy(raw_draft),
            findings=gate_verdict["localizedFindings"],
            lesson=lesson,
            rules=rules,
        )
        raw_draft = _apply_targeted_question_patches(raw_draft, patches)
        repair_gen_ms += round((time.monotonic() - t_rep1) * 1000, 2)

        t_val2 = time.monotonic()
        pre_ok2, source_v4_2, evidence_2, _, _, _ = _validate_pre(raw_draft)
        pre_val_ms += round((time.monotonic() - t_val2) * 1000, 2)
        if pre_ok2 and source_v4_2 is not None and evidence_2 is not None:
            source_v4, evidence = source_v4_2, evidence_2
            render_Attempt_dir = work_dir / "render_pass_2"
            render_res = render_pdf_and_docx(
                lesson=lesson,
                validated_source=source_v4,
                scope=scope,
                work_dir=render_Attempt_dir,
                generator_repo_dir=generator_repo_dir,
                elementary_skill_dir=elementary_skill_dir,
                middle_skill_dir=middle_skill_dir,
                output_mode=output_mode,
            )
            compile_ms += render_res.get("compileMs", 0.0)
            pdf_render_ms += render_res.get("pdfRenderMs", 0.0)
            docx_render_ms += render_res.get("docxRenderMs", 0.0)
            gate_verdict = run_all_fast_gates(
                lesson=lesson,
                source=source_v4,
                evidence=evidence,
                scope=scope,
                rules=rules,
                render_result=render_res,
                generator_repo_dir=generator_repo_dir,
                elementary_skill_dir=elementary_skill_dir,
                output_mode=output_mode,
            )
            post_val_ms += gate_verdict["validationMs"] + render_res.get("docxCheckMs", 0.0)

    total_elapsed_ms = round(wait_ms + (time.monotonic() - t_start) * 1000, 2)
    within_ceiling = total_elapsed_ms <= WALL_CEILING_MS
    if not within_ceiling:
        gate_verdict["passed"] = False
        gate_verdict["gates"].append(
            {"name": "WALL_TIME_CEILING", "status": "FAIL", "errors": [f"חריגה מתקרת 10 הדקות ({total_elapsed_ms} ms)."]}
        )

    # 5. Fail-closed deliverable publication (Decision A3: REVIEW answers NEVER count as automated PASS)
    computed_cnt = figure_cnt = review_cnt = 0
    for sec in source_v4.get("sections", []):
        for q in sec.get("questions", []):
            for it in q.get("items", []):
                k = (it.get("answer") or {}).get("kind")
                if k == "computed":
                    computed_cnt += 1
                elif k == "figure":
                    figure_cnt += 1
                else:
                    review_cnt += 1

    if review_cnt > 0 and gate_verdict["passed"]:
        gate_verdict["passed"] = False
        for g in gate_verdict["gates"]:
            if g["name"] == "G2_MATH_AND_FINAL_ANSWERS":
                g["status"] = "FAIL"
                g["errors"].append(f"נמצאו {review_cnt} תשובות מסוג review שלא אומתו בקוד (REVIEW אינו PASS לפי הוראת נועם).")

    artifacts = []
    deliver_dir = work_dir / "deliverables"
    if gate_verdict["passed"]:
        deliver_dir.mkdir(parents=True, exist_ok=True)
        final_pdf = deliver_dir / "sheet.pdf"
        shutil.copy2(render_res["pdfPath"], final_pdf)
        artifacts = [
            {
                "kind": "pdf",
                "path": "deliverables/sheet.pdf",
                "bytes": final_pdf.stat().st_size,
                "sha256": _sha256(final_pdf),
            }
        ]
        if not pdf_only and render_res.get("docxPath"):
            final_docx = deliver_dir / "sheet.docx"
            shutil.copy2(render_res["docxPath"], final_docx)
            artifacts.append(
                {
                    "kind": "docx",
                    "path": "deliverables/sheet.docx",
                    "bytes": final_docx.stat().st_size,
                    "sha256": _sha256(final_docx),
                }
            )
        status = "needs_review"
        error_code = None
    else:
        if deliver_dir.exists():
            shutil.rmtree(deliver_dir)
        status = "needs_human_review" if review_cnt > 0 else "failed"
        error_code = (
            "UNVERIFIED_REVIEW_ANSWERS"
            if review_cnt > 0
            else (
                gate_verdict.get("renderErrorCode")
                or next((g["name"] for g in gate_verdict["gates"] if g["status"] == "FAIL"), "QUALITY_GATE_FAILED")
            )
        )

    generation_total = round(initial_gen_ms + repair_gen_ms, 2)
    validation_total = round(pre_val_ms + post_val_ms, 2)
    render_total = round(compile_ms + pdf_render_ms + docx_render_ms, 2)
    expected_artifact_count = 1 if pdf_only else 2

    manifest = {
        "schema": "noam-website-teacher-manifest/v2",
        "skillVersion": "2.8.17-cloud-pdf-docx" if not pdf_only else "2.0.0-cloud-pdf",
        "outputMode": output_mode,
        "referenceSkill": {
            "band": rules["band"],
            "edition": rules["referenceEdition"],
            "rulesUtf8Bytes": rules["utf8Bytes"],
            "referenceFiles": rules["referenceFiles"],
        },
        "status": status,
        "automatedChecksPassed": bool(status == "needs_review" and len(artifacts) == expected_artifact_count),
        "humanReviewRequired": True,
        "finalAnswersOnly": True,
        "answerVerificationBreakdown": {
            "computed": computed_cnt,
            "figure": figure_cnt,
            "review": review_cnt,
        },
        "hasUnverifiedReviewAnswers": review_cnt > 0,
        "rtlFindingsCount": gate_verdict.get("rtlFindingsCount", 0),
        "errorCode": error_code,
        "topicId": lesson["topicId"],
        "gradeNumber": lesson["gradeNumber"],
        "level": lesson["level"],
        "lessonGoal": lesson.get("lessonGoal", "practice"),
        "questionCount": lesson["questionCount"],
        "provenance": provenance,
        "repairsUsed": repairs_used,
        "maxRepairsAllowed": MAX_REPAIRS,
        "gates": gate_verdict["gates"],
        "artifacts": artifacts,
        "timingsMs": {
            "waitMs": round(wait_ms, 2),
            "generationMs": generation_total,
            "initialGenerationMs": initial_gen_ms,
            "repairGenerationMs": repair_gen_ms,
            "validationMs": validation_total,
            "preRenderValidationMs": round(pre_val_ms, 2),
            "postRenderValidationMs": round(post_val_ms, 2),
            "renderMs": render_total,
            "compileMs": round(compile_ms, 2),
            "pdfRenderMs": round(pdf_render_ms, 2),
            "docxRenderMs": round(docx_render_ms, 2),
            "totalMs": total_elapsed_ms,
            "wallCeilingMs": WALL_CEILING_MS,
        },
    }
    (work_dir / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return manifest
