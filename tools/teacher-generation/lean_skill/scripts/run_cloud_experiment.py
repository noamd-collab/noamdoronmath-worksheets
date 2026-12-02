#!/usr/bin/env python3
"""Standardized Experiment Runner for Claude — Cloud PDF + Editable Word (.docx) Short Skill (2.8.17-cloud-pdf-docx).

Modes:
  --mode offline : 100% local, ZERO network/paid calls. Renders real WeasyPrint PDFs AND editable
                   Word (.docx) files on the structured benchmark bank (NEVER claimed as live model
                   authoring), exports page-1 PNG previews via PyMuPDF, runs ALL 5 fast gates + RTL
                   isolation + DOCX G90/Parity checks, and outputs JSON + Markdown tables with
                   verified 26.11.2026 cost projections.
  --mode live    : Requires explicit `--approved-by-noam` flag AND valid commercial API key
                   (blocks Token Plan hosts automatically via `TOKEN_PLAN_FORBIDDEN_IN_BACKEND`).
                   Saves FULL request, HTTP error bodies, raw envelopes, and v2 model replies;
                   runs SymPy v2 validation + up to 2 targeted repair rounds (<= 3 calls total)
                   AND full 5-gate WeasyPrint PDF + DOCX pipeline + PNG preview on actual model output.
"""
from __future__ import annotations

import argparse
from copy import deepcopy
import json
import os
from pathlib import Path
import shutil
import ssl
import sys
import time
import urllib.error
import urllib.request

SCRIPT_DIR = Path(__file__).resolve().parent
SKILL_ROOT = SCRIPT_DIR.parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from catalog_registry import load_topic_catalog
from cloud_author_adapter import (
    CloudAuthorError,
    build_cloud_request_body,
    build_targeted_repair_request_body,
    estimate_sheet_cost,
    safe_eval_math_expr,
    select_with_reserves_and_repairs,
    validate_backend_provider,
)
from rule_extractor import extract_relevant_rules
from teacher_generator import (
    DEFAULT_ELEMENTARY_SKILL,
    DEFAULT_GENERATOR_REPO,
    DEFAULT_MIDDLE_SKILL,
    generate_teacher_worksheet,
)

BENCHMARK_CASES = [
    {"id": "01_g3_division_practice", "grade": 3, "topicId": "ג10", "level": "b", "goal": "practice", "qCount": 12, "lastLesson": "תרגול חילוק בתחום לוח הכפל וקשר לכפל."},
    {"id": "02_g3_division_review", "grade": 3, "topicId": "ג10", "level": "b", "goal": "review", "qCount": 12, "lastLesson": "חזרה מסכמת על חילוק, נעלם ובדיקה בכפל."},
    {"id": "03_g5_tables_average", "grade": 5, "topicId": "ה16", "level": "b", "goal": "practice", "qCount": 14, "lastLesson": "חישוב ממוצע וקריאת נתונים מטבלאות."},
    {"id": "04_g7_equations", "grade": 7, "topicId": "g7:equations", "level": "b", "goal": "practice", "qCount": 20, "lastLesson": "פתרון משוואות ממעלה ראשונה בנעלם אחד."},
    {"id": "05_g8_pythagoras_geo", "grade": 8, "topicId": "g8:pythagoras", "level": "b", "goal": "practice", "qCount": 20, "lastLesson": "משפט פיתגורס במצולעים ובמערכת צירים."},
]


def _render_pdf_preview_png(pdf_path: Path, png_path: Path, *, all_pages_dir: Path | None = None) -> int:
    import pymupdf

    with pymupdf.open(str(pdf_path)) as doc:
        pages = doc.page_count
        if pages >= 1:
            png_path.parent.mkdir(parents=True, exist_ok=True)
            for idx in range(pages):
                pix = doc[idx].get_pixmap(dpi=144)
                if idx == 0:
                    pix.save(str(png_path))
                if all_pages_dir is not None:
                    all_pages_dir.mkdir(parents=True, exist_ok=True)
                    pix.save(str(all_pages_dir / f"page_{idx + 1:02d}.png"))
        return pages


def _build_lesson(cat: dict, case: dict) -> dict:
    entry = cat["byId"][case["topicId"]]
    return {
        "version": 3,
        "gradeNumber": case["grade"],
        "topicId": case["topicId"],
        "level": case["level"],
        "lessonGoal": case["goal"],
        "lastLesson": case["lastLesson"],
        "alreadyLearned": [],
        "minutes": 45,
        "questionCount": case["qCount"],
        "explicitShortSheet": False,
        "lessonBoundary": {
            "version": 1,
            "kind": "curriculum_scope",
            "curriculumSha256": cat["sha256"],
            "conceptIds": [f"{case['topicId']}#{i}" for i in range(len(entry["allowedConcepts"]))],
        },
    }


def _select_benchmark_cases(case_filters: list[str] | None) -> list[dict]:
    """Filter BENCHMARK_CASES when --cases is supplied (supports space- and comma-separated IDs)."""
    cases_pool = list(BENCHMARK_CASES)
    if not case_filters:
        return cases_pool
    wanted: list[str] = []
    for raw in case_filters:
        for part in str(raw).split(","):
            cid = part.strip()
            if cid and cid not in wanted:
                wanted.append(cid)
    if not wanted:
        return cases_pool
    valid_ids = {c["id"] for c in cases_pool}
    unknown = [cid for cid in wanted if cid not in valid_ids]
    if unknown:
        raise ValueError(f"Unknown --cases ID(s): {', '.join(unknown)}. Valid IDs: {', '.join(c['id'] for c in cases_pool)}")
    wanted_set = set(wanted)
    return [c for c in cases_pool if c["id"] in wanted_set]


def run_offline_suite(
    out_dir: Path,
    models_to_project: list[str],
    *,
    output_mode: str = "pdf_and_docx",
    cases: list[str] | None = None,
) -> dict:
    out_dir = out_dir.resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    cat = load_topic_catalog(SKILL_ROOT / "topic_catalog.json")
    rows = []

    for case in _select_benchmark_cases(cases):
        lesson = _build_lesson(cat, case)
        case_dir = out_dir / "work" / case["id"]
        if case_dir.exists():
            shutil.rmtree(case_dir)
        manifest = generate_teacher_worksheet(
            lesson,
            case_dir,
            output_mode=output_mode,
            generator_repo_dir=DEFAULT_GENERATOR_REPO,
            elementary_skill_dir=DEFAULT_ELEMENTARY_SKILL,
            middle_skill_dir=DEFAULT_MIDDLE_SKILL,
        )
        pdf_art = next((a for a in manifest.get("artifacts", []) if a.get("kind") == "pdf"), None)
        docx_art = next((a for a in manifest.get("artifacts", []) if a.get("kind") == "docx"), None)
        pdf_pages = 0
        png_rel = None
        if manifest["status"] == "needs_review" and pdf_art:
            pdf_file = case_dir / pdf_art["path"]
            png_file = out_dir / "previews" / f"{case['id']}_p1.png"
            pdf_pages = _render_pdf_preview_png(pdf_file, png_file)
            png_rel = str(png_file.relative_to(out_dir))

        entry = cat["byId"][case["topicId"]]
        rules = extract_relevant_rules(
            grade_number=case["grade"],
            topic_entry=entry,
            level=case["level"],
            lesson_goal=case["goal"],
            elementary_skill_dir=DEFAULT_ELEMENTARY_SKILL,
            middle_skill_dir=DEFAULT_MIDDLE_SKILL,
        )
        cfg = validate_backend_provider("openai", "gpt-6.1-terra", "https://api.openai.com/v1", grade=case["grade"])
        req_body = build_cloud_request_body(config=cfg, lesson=lesson, extracted_rules=rules)
        prompt_bytes = sum(len(m["content"].encode("utf-8")) for m in req_body["messages"])

        est_in = max(1800, prompt_bytes // 2)
        est_cached = int(est_in * 0.72)
        est_out = 3600 if case["grade"] <= 6 else 5800
        projections = {
            m: estimate_sheet_cost(model=m, prompt_tokens=est_in, cached_tokens=est_cached, output_tokens=est_out)
            for m in models_to_project
        }

        rows.append(
            {
                "id": case["id"],
                "grade": case["grade"],
                "topicId": case["topicId"],
                "goal": case["goal"],
                "sourceMode": (manifest.get("provenance") or {}).get("sourceMode", "structured_bank"),
                "status": manifest["status"],
                "passed": manifest["automatedChecksPassed"],
                "outputMode": manifest.get("outputMode", output_mode),
                "artifactKinds": [a["kind"] for a in manifest.get("artifacts", [])],
                "docxGenerated": docx_art is not None,
                "docxBytes": int(docx_art["bytes"]) if docx_art else 0,
                "rtlFindingsCount": manifest.get("rtlFindingsCount", 0),
                "answerVerificationBreakdown": manifest.get("answerVerificationBreakdown"),
                "hasUnverifiedReviewAnswers": manifest.get("hasUnverifiedReviewAnswers", False),
                "pdfPages": pdf_pages,
                "previewPng": png_rel,
                "compactPromptBytes": prompt_bytes,
                "timingsMs": manifest["timingsMs"],
                "projectedCosts": {m: p["totalCostAgorot"] for m, p in projections.items()},
                "gpt61TerraMargins": projections.get("gpt-6.1-terra", {}).get("planMarginsAt100PctUsage"),
            }
        )

    skill_ver = "2.8.17-cloud-pdf-docx" if output_mode != "pdf_only" else "2.0.0-cloud-pdf"
    mode_badge = "PDF + Word עריך" if output_mode != "pdf_only" else "PDF-only"
    summary = {
        "mode": "offline_structured_bank_only",
        "paidCallsMade": 0,
        "skillVersion": skill_ver,
        "outputMode": output_mode,
        "casesTotal": len(rows),
        "casesPassed": sum(1 for r in rows if r["passed"]),
        "rows": rows,
    }
    (out_dir / "EXPERIMENT-REPORT.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    status_desc = (
        "WeasyPrint PDF אמיתי + קובץ Word (.docx) עריך + שערי RTL/G90/Parity מופעלים, אפס `build_v72.py`"
        if output_mode != "pdf_only"
        else "WeasyPrint אמיתי + שער RTL מופעל, אפס `DOCX` ואפס `build_v72.py`"
    )
    md_lines = [
        f"# דוח ניסוי אופליין — סקיל ענן `{skill_ver}` (`{mode_badge}`)",
        "",
        "> **הבהרה:** בדיקת רינדור ושערים על **מקור מובנה אופליין** (`structured_bank` / `structured_fixture`, `0` קריאות API בתשלום — אינו תוצר מודל חי).",
        "",
        f"- **סטטוס:** `{summary['casesPassed']}/{summary['casesTotal']}` עברו ({status_desc}).",
        "",
        "| תרחיש | כיתה | נושא | סטטוס | RTL חשופים | תשובות (`computed/fig/review`) | עמ׳ PDF | DOCX (KB) | `docxMs` | פרומפט | `renderMs` | תחזית `gpt-6.1-terra` (אג׳) | תחזית `gpt-5-mini` (אג׳) | תצוגת PNG |",
        "|---|---:|---|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---|",
    ]
    for r in rows:
        bd = r.get("answerVerificationBreakdown") or {}
        bd_txt = f"{bd.get('computed', 0)}/{bd.get('figure', 0)}/{bd.get('review', 0)}"
        rev_cnt = int(bd.get("review", 0) or 0)
        status_cell = ("REVIEW" if rev_cnt else "PASS") if r["passed"] else ("REVIEW" if rev_cnt else "FAIL")
        docx_kb = f"{round(r['docxBytes'] / 1024.0, 1)}" if r.get("docxGenerated") else "-"
        docx_ms = f"{r['timingsMs'].get('docxRenderMs', 0.0)} ms" if r.get("docxGenerated") else "-"
        md_lines.append(
            f"| `{r['id']}` | {r['grade']} | `{r['topicId']}` | {status_cell} | "
            f"{r['rtlFindingsCount']} | `{bd_txt}` | {r['pdfPages']} | {docx_kb} | {docx_ms} | {r['compactPromptBytes']} B | "
            f"{r['timingsMs']['renderMs']} ms | {r['projectedCosts'].get('gpt-6.1-terra', '-')} | "
            f"{r['projectedCosts'].get('gpt-5-mini', '-')} | `{r['previewPng'] or '-'}` |"
        )
    (out_dir / "EXPERIMENT-SUMMARY.md").write_text("\n".join(md_lines) + "\n", encoding="utf-8")
    return summary


def _build_ssl_context() -> ssl.SSLContext:
    ca_file = os.environ.get("SSL_CERT_FILE", "").strip()
    if ca_file and Path(ca_file).is_file():
        return ssl.create_default_context(cafile=ca_file)
    try:
        import certifi

        cpath = certifi.where()
        if cpath and Path(cpath).is_file():
            return ssl.create_default_context(cafile=cpath)
    except ImportError:
        pass
    if Path("/etc/ssl/cert.pem").is_file():
        return ssl.create_default_context(cafile="/etc/ssl/cert.pem")
    return ssl.create_default_context()


def _http_post_json(endpoint: str, api_key: str, body: dict) -> dict:
    req = urllib.request.Request(
        endpoint,
        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=180, context=_build_ssl_context()) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _catalog_title_and_rule(cat: dict, entry: dict, rules: dict, goal: str, fallback_title: str, fallback_rule: str) -> tuple[str, str]:
    src_rel = (entry.get("sourceSpec") or {}).get("structuredSource")
    if src_rel:
        p = Path(src_rel) if Path(src_rel).is_absolute() else (cat["baseDir"] / src_rel)
        if p.is_file():
            try:
                bank = json.loads(p.read_text(encoding="utf-8"))
                t = (bank.get("titleByGoal") or {}).get(goal) or bank.get("title") or entry.get("title")
                r = (bank.get("ruleByGoal") or {}).get(goal) or bank.get("rule")
                if t and r:
                    return t, r
            except Exception:
                pass
    goal_prefix = (rules.get("goalProfile") or {}).get("titlePrefixHe") or "דף עבודה"
    grade_he = f"כיתה {'אבגדהוזחט'[entry['gradeNumber'] - 1]}׳"
    clean_title = f"{goal_prefix}: {entry['title']} ({grade_he})"
    return clean_title, fallback_rule


def run_live_single_probe(
    *,
    provider: str,
    model: str,
    base_url: str,
    api_key_env: str,
    out_dir: Path,
    approved_by_noam: bool,
    max_calls: int = 3,
    output_mode: str = "pdf_and_docx",
    transport_fn=None,
    cases: list[str] | None = None,
) -> dict:
    max_calls_clamped = max(1, min(3, int(max_calls)))
    if not approved_by_noam:
        raise CloudAuthorError(
            "LIVE_APPROVAL_REQUIRED",
            "Live paid model calls are blocked unless --approved-by-noam is explicitly passed after Noam approves the cost estimate.",
        )
    # Validate provider & block interactive Token Plan before reading any secret!
    _ = validate_backend_provider(provider, model, base_url, grade=7)
    api_key = "" if transport_fn is not None else os.environ.get(api_key_env, "").strip()
    if transport_fn is None and not api_key:
        raise CloudAuthorError("API_KEY_MISSING", f"Environment variable {api_key_env} is not set.")

    post_fn = transport_fn or (lambda ep, payload: _http_post_json(ep, api_key, payload))
    out_dir = out_dir.resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    cat = load_topic_catalog(SKILL_ROOT / "topic_catalog.json")
    results = []

    for case in _select_benchmark_cases(cases):
        case_dir = out_dir / "live_work" / model / case["id"]
        if case_dir.exists():
            shutil.rmtree(case_dir)
        case_dir.mkdir(parents=True, exist_ok=True)

        lesson = _build_lesson(cat, case)
        entry = cat["byId"][case["topicId"]]
        rules = extract_relevant_rules(
            grade_number=case["grade"],
            topic_entry=entry,
            level=case["level"],
            lesson_goal=case["goal"],
            elementary_skill_dir=DEFAULT_ELEMENTARY_SKILL,
            middle_skill_dir=DEFAULT_MIDDLE_SKILL,
        )
        cfg_case = validate_backend_provider(provider, model, base_url, grade=case["grade"])
        endpoint = cfg_case.base_url + ("" if cfg_case.base_url.endswith("/chat/completions") else "/chat/completions")
        body = build_cloud_request_body(config=cfg_case, lesson=lesson, extracted_rules=rules)
        (case_dir / "request.json").write_text(json.dumps(body, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

        t0 = time.monotonic()
        total_prompt_tok = 0
        total_cached_tok = 0
        total_output_tok = 0
        calls_made = 0

        try:
            if str(DEFAULT_GENERATOR_REPO) not in sys.path:
                sys.path.insert(0, str(DEFAULT_GENERATOR_REPO))
            calls_made += 1
            envelope = post_fn(endpoint, body)
            (case_dir / "raw-response.json").write_text(json.dumps(envelope, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            usage = envelope.get("usage") or {}
            total_prompt_tok += int(usage.get("prompt_tokens", 0))
            total_cached_tok += int((usage.get("prompt_tokens_details") or {}).get("cached_tokens", 0))
            total_output_tok += int(usage.get("completion_tokens", 0))

            choice0 = (envelope.get("choices") or [{}])[0]
            finish_reason = choice0.get("finish_reason")
            if finish_reason == "length":
                raise CloudAuthorError("OUTPUT_TRUNCATED_LENGTH", "Model response hit token limit (finish_reason='length') before completing JSON")
            content_raw = ((choice0.get("message") or {}).get("content") or "").strip()
            raw_v2 = json.loads(content_raw)
            (case_dir / "model-v2.json").write_text(json.dumps(raw_v2, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

            allow_figures = bool((rules.get("figurePolicy") or {}).get("geometryFiguresAllowed"))
            last_attempt_draft = deepcopy(raw_v2)

            def _repair_slot_cb(*, empty_slots: list[int], refusals: list[dict]) -> dict:
                nonlocal calls_made, total_prompt_tok, total_cached_tok, total_output_tok, last_attempt_draft
                (case_dir / "v2-refusals-before-repair.json").write_text(
                    json.dumps({"emptySlots": empty_slots, "refusals": refusals}, ensure_ascii=False, indent=2) + "\n",
                    encoding="utf-8",
                )
                calls_made += 1
                case_title, case_rule = _catalog_title_and_rule(
                    cat,
                    entry,
                    rules,
                    case["goal"],
                    raw_v2.get("title") or entry["title"],
                    raw_v2.get("rule_hebrew") or "",
                )
                rep_body = build_targeted_repair_request_body(
                    config=cfg_case,
                    lesson=lesson,
                    empty_slots=empty_slots,
                    refusals=refusals,
                    topic_title=case_title,
                    topic_rule=case_rule,
                    allow_figures=allow_figures,
                    extracted_rules=rules,
                    rejected_draft=last_attempt_draft,
                )
                (case_dir / f"repair-request-{calls_made}.json").write_text(
                    json.dumps(rep_body, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
                )
                rep_env = post_fn(endpoint, rep_body)
                (case_dir / f"repair-response-{calls_made}.json").write_text(
                    json.dumps(rep_env, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
                )
                u2 = rep_env.get("usage") or {}
                total_prompt_tok += int(u2.get("prompt_tokens", 0))
                total_cached_tok += int((u2.get("prompt_tokens_details") or {}).get("cached_tokens", 0))
                total_output_tok += int(u2.get("completion_tokens", 0))
                rep_choice0 = (rep_env.get("choices") or [{}])[0]
                if rep_choice0.get("finish_reason") == "length":
                    raise CloudAuthorError("OUTPUT_TRUNCATED_LENGTH", "Repair response hit token limit (finish_reason='length')")
                rep_txt = ((rep_choice0.get("message") or {}).get("content") or "").strip()
                rep_json = json.loads(rep_txt)
                patches = {}
                for slot_idx, q_patch in zip(empty_slots, rep_json.get("questions", [])):
                    patches[f"Q{slot_idx}"] = q_patch
                if len(empty_slots) >= int(lesson.get("questionCount") or 20):
                    last_attempt_draft = deepcopy(rep_json)
                    if isinstance(rep_json.get("reserves"), list) and rep_json["reserves"]:
                        patches["_reserves"] = rep_json["reserves"]
                    if isinstance(rep_json.get("title"), str) and rep_json["title"].strip():
                        raw_v2["title"] = rep_json["title"]
                    if isinstance(rep_json.get("rule_hebrew"), str) and rep_json["rule_hebrew"].strip():
                        raw_v2["rule_hebrew"] = rep_json["rule_hebrew"]
                return patches

            sel = select_with_reserves_and_repairs(
                raw_v2,
                grade=case["grade"],
                requested_count=case["qCount"],
                eval_fn=safe_eval_math_expr,
                repair_slot_fn=_repair_slot_cb if max_calls_clamped > 1 else None,
                max_calls=max_calls_clamped,
                allow_figures=allow_figures,
                topic_meta=entry,
            )
            (case_dir / "v2-selection.json").write_text(
                json.dumps({k: v for k, v in sel.items() if k != "questions"}, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )

            from cloud_author_adapter import _normalize_middle_house_spelling, _normalize_prefix_hyphen

            clean_title, clean_rule = _catalog_title_and_rule(
                cat,
                entry,
                rules,
                case["goal"],
                _normalize_prefix_hyphen(_normalize_middle_house_spelling(raw_v2["title"], case["grade"])),
                _normalize_prefix_hyphen(_normalize_middle_house_spelling(raw_v2["rule_hebrew"], case["grade"])),
            )
            pipeline_dir = case_dir / "pipeline"
            compiled_for_pipeline = {
                "version": 4,
                "title": clean_title,
                "rule": clean_rule,
                "sections": [
                    {
                        "title": clean_title,
                        "conceptIds": lesson["lessonBoundary"]["conceptIds"],
                        "questions": [
                            {
                                **{k: v for k, v in q.items() if k != "items"},
                                "items": [
                                    {ik: iv for ik, iv in it.items() if ik != "_verifiedAnswer"}
                                    for it in q["items"]
                                ],
                            }
                            for q in sel["questions"]
                        ],
                    }
                ],
            }
            if sel["passed"]:
                manifest = generate_teacher_worksheet(
                    lesson,
                    pipeline_dir,
                    output_mode=output_mode,
                    author_fn=(lambda **_kw: compiled_for_pipeline),
                    generator_repo_dir=DEFAULT_GENERATOR_REPO,
                    elementary_skill_dir=DEFAULT_ELEMENTARY_SKILL,
                    middle_skill_dir=DEFAULT_MIDDLE_SKILL,
                )
            else:
                v2_fail_code = sel.get("failureCode") or next(
                    (
                        str(c).split(":", 1)[0]
                        for ref in reversed(sel.get("refusals", []))
                        if isinstance(ref, dict) and isinstance(ref.get("slot"), int) and ref["slot"] >= 1
                        for c in (ref.get("codes") or [])
                    ),
                    None,
                ) or next(
                    (
                        str(c).split(":", 1)[0]
                        for ref in sel.get("refusals", [])
                        if isinstance(ref, dict)
                        for c in (ref.get("codes") or [])
                        if str(c).startswith("G75_INSUFFICIENT_FIGURES")
                    ),
                    None,
                ) or "V2_SELECTION_FAILED"
                manifest = {
                    "status": "failed",
                    "automatedChecksPassed": False,
                    "errorCode": v2_fail_code,
                    "rtlFindingsCount": 0,
                    "artifacts": [],
                }
            pdf_art = next((a for a in manifest.get("artifacts", []) if a.get("kind") == "pdf"), None)
            docx_art = next((a for a in manifest.get("artifacts", []) if a.get("kind") == "docx"), None)
            pdf_pages = 0
            png_rel = None
            if manifest["status"] == "needs_review" and pdf_art:
                pdf_file = pipeline_dir / pdf_art["path"]
                png_file = out_dir / "previews" / model / f"{case['id']}_p1.png"
                all_pages_dir = out_dir / "previews" / model / case["id"]
                pdf_pages = _render_pdf_preview_png(pdf_file, png_file, all_pages_dir=all_pages_dir)
                png_rel = str(png_file.relative_to(out_dir))

            cost = estimate_sheet_cost(
                model=model,
                prompt_tokens=total_prompt_tok,
                cached_tokens=total_cached_tok,
                output_tokens=total_output_tok,
            )
            results.append(
                {
                    "id": case["id"],
                    "httpOk": True,
                    "v2Passed": sel["passed"],
                    "pipelinePassed": manifest["automatedChecksPassed"],
                    "outputMode": manifest.get("outputMode", output_mode),
                    "artifactKinds": [a["kind"] for a in manifest.get("artifacts", [])],
                    "docxGenerated": docx_art is not None,
                    "docxBytes": int(docx_art["bytes"]) if docx_art else 0,
                    "docxRenderMs": (manifest.get("timingsMs") or {}).get("docxRenderMs", 0.0),
                    "errorCode": manifest.get("errorCode"),
                    "callsMade": calls_made,
                    "repairsUsed": sel["repairRoundsUsed"],
                    "deliveredQuestions": sel["delivered"],
                    "rtlFindingsCount": manifest.get("rtlFindingsCount", 0),
                    "pdfPages": pdf_pages,
                    "previewPng": png_rel,
                    "finishReason": finish_reason,
                    "elapsedSeconds": round(time.monotonic() - t0, 2),
                    "totalCost": cost,
                }
            )
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8", errors="replace")[:4000]
            (case_dir / "http-error.txt").write_text(f"HTTP {exc.code}\n{err_body}\n", encoding="utf-8")
            fail_entry = {
                "id": case["id"],
                "httpOk": False,
                "v2Passed": False,
                "pipelinePassed": False,
                "callsMade": calls_made,
                "elapsedSeconds": round(time.monotonic() - t0, 2),
                "httpStatus": exc.code,
                "errorType": type(exc).__name__,
                "errorBody": err_body,
            }
            if total_prompt_tok > 0 or total_output_tok > 0:
                fail_entry["totalCost"] = estimate_sheet_cost(
                    model=model,
                    prompt_tokens=total_prompt_tok,
                    cached_tokens=total_cached_tok,
                    output_tokens=total_output_tok,
                )
            results.append(fail_entry)
        except Exception as exc:
            err_code = getattr(exc, "code", None)
            err_msg = f"{type(exc).__name__} ({err_code}): {exc}" if err_code else f"{type(exc).__name__}: {exc}"
            (case_dir / "error.txt").write_text(err_msg + "\n", encoding="utf-8")
            fail_entry = {
                "id": case["id"],
                "httpOk": False,
                "v2Passed": False,
                "pipelinePassed": False,
                "callsMade": calls_made,
                "elapsedSeconds": round(time.monotonic() - t0, 2),
                "errorType": type(exc).__name__,
                "errorBody": err_msg[:2000],
            }
            if err_code:
                fail_entry["errorCode"] = err_code
            if total_prompt_tok > 0 or total_output_tok > 0:
                fail_entry["totalCost"] = estimate_sheet_cost(
                    model=model,
                    prompt_tokens=total_prompt_tok,
                    cached_tokens=total_cached_tok,
                    output_tokens=total_output_tok,
                )
            results.append(fail_entry)

    report = {
        "mode": "live",
        "provider": provider,
        "model": model,
        "outputMode": output_mode,
        "maxCalls": max_calls_clamped,
        "results": results,
    }
    (out_dir / f"LIVE-EXPERIMENT-{provider}-{model}.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return report


def main() -> int:
    p = argparse.ArgumentParser(description="Cloud PDF + Editable Word (.docx) Short Skill Experiment Runner (for Claude)")
    p.add_argument("--mode", choices=("offline", "live"), default="offline")
    p.add_argument("--out", default=str(SKILL_ROOT / "experiments/offline-baseline"))
    p.add_argument("--provider", default="openai", choices=("openai", "qwen"))
    p.add_argument("--model", default="gpt-6.1-terra")
    p.add_argument("--base-url", default="https://api.openai.com/v1")
    p.add_argument("--api-key-env", default="OPENAI_API_KEY")
    p.add_argument("--max-calls", type=int, default=3, help="Max model calls per worksheet (1 disables repair calls; up to 3).")
    p.add_argument("--output-mode", choices=("pdf_and_docx", "pdf_only"), default="pdf_and_docx")
    p.add_argument("--cases", nargs="+", default=None, help="Optional benchmark case IDs to run (space- or comma-separated); omit to run all 5.")
    p.add_argument("--approved-by-noam", action="store_true")
    args = p.parse_args()

    if args.mode == "offline":
        res = run_offline_suite(
            Path(args.out),
            ["gpt-6.1-terra", "gpt-6.1-sol", "gpt-5-mini", "qwen3.8-flash"],
            output_mode=args.output_mode,
            cases=args.cases,
        )
        print(json.dumps({"mode": "offline", "outputMode": args.output_mode, "passed": res["casesPassed"], "total": res["casesTotal"], "out": str(Path(args.out).resolve())}))
        return 0 if res["casesPassed"] == res["casesTotal"] else 1

    res = run_live_single_probe(
        provider=args.provider,
        model=args.model,
        base_url=args.base_url,
        api_key_env=args.api_key_env,
        out_dir=Path(args.out),
        approved_by_noam=args.approved_by_noam,
        max_calls=args.max_calls,
        output_mode=args.output_mode,
        cases=args.cases,
    )
    ok_pipeline = sum(1 for r in res["results"] if r.get("pipelinePassed"))
    print(json.dumps({"mode": "live", "model": args.model, "pipelinePassedCount": ok_pipeline, "total": len(res["results"])}))
    return 0 if ok_pipeline == len(res["results"]) else 1


if __name__ == "__main__":
    raise SystemExit(main())
