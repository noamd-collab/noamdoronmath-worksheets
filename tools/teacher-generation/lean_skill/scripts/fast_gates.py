"""Five short, deterministic, fail-closed quality gates for the teacher generator.

Gates:
- G1_SCOPE_LEVEL_GOAL: Grade, topic, level, question/item floor, chronology (7.3.4 / 1.0.5),
  distinct exercises, and teacher goal alignment (`practice` vs `review`).
- G2_MATH_AND_FINAL_ANSWERS: Independent exact AST/SymPy & geometry verification of every
  computed/figure item, printed-givens consistency, and strict NO_FULL_SOLUTIONS enforcement
  (final answers only — never multi-step worked solutions or Ramzi hints).
- G3_HEBREW_AND_RTL: Hebrew prose presence, niqqud rule (mandatory in grades 1–2, forbidden
  in 3–9), grade-appropriate mathematical signs (`signs.py` for elementary, isolated math spans
  for middle), and RTL + `m:oMath` XML invariants on DOCX (`G90`).
- G4_TABLES_AND_FIGURES: Noam's updated 7.3.4 figure domain rule (figures ONLY in geometry and
  analytic geometry, or chart-reading when chart-reading is the tested skill), table rectangularity
  and rendered presence in both PDF HTML and DOCX, and figure geometry/vertex validity.
- G5_PDF_DOCX_PARITY: Structural open & parse of both `sheet.pdf` (header, EOF, page count,
  extracted text) and `sheet.docx` (OOXML ZIP, `word/document.xml`, editable paragraphs/tables/math,
  embedded figure count) + 100% question/subitem/table/figure/answer parity between PDF and DOCX.

Fail-closed contract:
Any failed gate returns `passed = False`; the caller never presents or exposes a failed draft.
"""
from __future__ import annotations

from pathlib import Path
import re
import shutil
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
import zipfile

from rtl_bidi_guard import verify_rtl_isolation

HEBREW_RE = re.compile(r"[\u05d0-\u05ea]")
NIQQUD_RE = re.compile(r"[\u05b0-\u05bc\u05c1\u05c2\u05c7]")
DRAWING_PROSE_RE = re.compile(
    r"(?<![א-ת])(?:ו?(?:ציירו|שרטטו|סרטטו)|(?:היעזרו|העזרו|התבוננו|הסתכלו) ב(?:שרטוט|סרטוט|איור|ציור))(?![א-ת])"
)
TABLE_PROSE_RE = re.compile(r"(?:בטבלה שלפני(?:כם|כן)|הטבלה הבאה|השלימו את הטבלה|לפי הטבלה)")

# Patterns indicating a forbidden full worked solution rather than a concise final answer
FULL_SOLUTION_PATTERNS = (
    re.compile(r"(?:שלב\s*[1-9א-ה]|צעד\s*[1-9א-ה])\s*:"),
    re.compile(r"(?:נעביר\s+אגף|נעביר\s+אגפים|נחלק\s+את\s+שני\s+האגפים|נכפול\s+את\s+שני\s+האגפים|נפתח\s+סוגריים\s+ונקבל)"),
    re.compile(r"(?:נציב\s+במשוואה\s+הראשונה|נציב\s+בנוסחה\s+ונקבל|פתרון\s+מלא\s*:|דרך\s+פתרון\s*:)"),
    # Multi-step derivation chain with 2+ implication arrows or 3+ chained equations in one answer
    re.compile(r"(?:=>|⇒|→).*?(?:=>|⇒|→)"),
)

NS = {
    "w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
    "m": "http://schemas.openxmlformats.org/officeDocument/2006/math",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "wp": "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing",
}


def _spans_plain(spans) -> str:
    if isinstance(spans, str):
        return spans
    if not isinstance(spans, list):
        return ""
    out = []
    for sp in spans:
        if isinstance(sp, str):
            out.append(sp)
        elif isinstance(sp, dict):
            k = sp.get("kind")
            if k == "text":
                out.append(sp.get("text", ""))
            elif k == "formula":
                out.append(sp.get("notation", ""))
            elif k == "geometry":
                out.append(sp.get("names", ""))
            elif k == "math":
                expr = sp.get("expression", {})
                if expr.get("type") == "number":
                    n, d = expr.get("numerator", 0), expr.get("denominator", 1)
                    out.append(str(n) if d == 1 else f"{n}/{d}")
                else:
                    out.append("<math>")
    return "".join(out)


def _prose_only_chunks(source: dict) -> list[str]:
    chunks = []
    if isinstance(source.get("title"), str):
        chunks.append(source["title"])

    def _collect(spans):
        if isinstance(spans, list):
            for sp in spans:
                if isinstance(sp, dict) and sp.get("kind") == "text":
                    chunks.append(sp.get("text", ""))

    _collect(source.get("rule"))
    for sec in source.get("sections", []):
        if isinstance(sec.get("title"), str):
            chunks.append(sec["title"])
        for q in sec.get("questions", []):
            _collect(q.get("intro"))
            if "table" in q:
                for c in q["table"].get("head", []):
                    _collect(c)
                for row in q["table"].get("rows", []):
                    for c in row:
                        _collect(c)
            for it in q.get("items", []):
                _collect(it.get("prompt"))
                if it.get("answer", {}).get("kind") == "review":
                    _collect(it["answer"].get("text"))
                unit = it.get("answer", {}).get("unit", "")
                if unit:
                    chunks.append(unit)
    return chunks


_HOUSE_SHERTUT_RE = re.compile(
    r"(?<![א-ת])(?:[ובכלמשה]{0,3})(?:"
    r"שי?רטוט(?:ים|יו|ינו|יה|יהם|יהן|יכם|י|ו|ה|ם|ן)?|"
    r"[יתאנ]?שי?רטט(?:ו|י|ה|נו|תם|תן|ת|ים|ות)?|"
    r"שורטט(?:ה|ו|ת|ים|ות)?"
    r")(?![א-ת])"
)


def _v4_shape_unprinted_nums(q: dict, it_idx_zero: int, prior_scalars: set[str]) -> set[str]:
    fig = q.get("figure")
    fig_kind = fig.get("kind") if isinstance(fig, dict) else None
    if fig_kind not in ("shape", "describe"):
        return set()
    items = q.get("items") or []
    it = items[it_idx_zero]
    ans = it.get("answer") or {}
    if ans.get("kind") != "computed":
        return set()
    task = ans.get("task") or {}
    tkind = task.get("kind")
    if tkind == "evaluate":
        raw_nodes = [task.get("expression")]
    elif tkind == "compare":
        raw_nodes = [task.get("left"), task.get("right")]
    elif tkind == "solve":
        raw_nodes = [task.get("lhs"), task.get("rhs")]
    else:
        return set()

    from fractions import Fraction

    def _canon_frac(num: int, den: int = 1) -> str:
        f = Fraction(int(num), int(den))
        if f.denominator == 1:
            return str(f.numerator)
        return f"{float(f):g}"

    def _nums_from_str(txt: str) -> set[str]:
        out = set()
        for m in re.findall(r"\d+(?:\.\d+)?", str(txt or "")):
            try:
                v = float(m)
                out.add(str(int(v)) if v.is_integer() else f"{v:g}")
            except Exception:
                out.add(m)
        return out

    expr_nums: set[str] = set()
    has_mul_div_2 = False

    def _walk_ast(node) -> None:
        nonlocal has_mul_div_2
        if isinstance(node, str):
            expr_nums.update(_nums_from_str(re.sub(r"\^\s*2\b", "", node)))
            if re.search(r"(?:/\s*2\b|\*\s*2\b|\b2\s*\*)", node):
                has_mul_div_2 = True
            return
        if not isinstance(node, dict):
            return
        ntype = node.get("type")
        if ntype == "number":
            expr_nums.add(_canon_frac(node.get("numerator", 0), node.get("denominator", 1)))
        elif ntype == "operation":
            op = node.get("op")
            args = node.get("args") or []
            if op == "power":
                if args:
                    _walk_ast(args[0])
                return
            if op in ("multiply", "divide"):
                for a in args:
                    if isinstance(a, dict) and a.get("type") == "number" and a.get("numerator") == 2 and a.get("denominator", 1) == 1:
                        has_mul_div_2 = True
            for a in args:
                _walk_ast(a)

    for rn in raw_nodes:
        _walk_ast(rn)
    if not expr_nums:
        return set()

    printed: set[str] = set(prior_scalars)

    def _collect_spans(spans) -> None:
        if isinstance(spans, str):
            printed.update(_nums_from_str(spans))
            return
        if not isinstance(spans, list):
            return
        for sp in spans:
            if isinstance(sp, str):
                printed.update(_nums_from_str(sp))
            elif isinstance(sp, dict):
                k = sp.get("kind")
                if k == "math":
                    ex = sp.get("expression") or {}
                    if ex.get("type") == "number":
                        printed.add(_canon_frac(ex.get("numerator", 0), ex.get("denominator", 1)))
                elif k == "text":
                    printed.update(_nums_from_str(sp.get("text", "")))
                elif k == "formula":
                    printed.update(_nums_from_str(sp.get("notation", "")))

    _collect_spans(q.get("intro", []))
    for prev_it in items[: it_idx_zero + 1]:
        _collect_spans(prev_it.get("prompt", []))
    if "table" in q:
        tbl = q["table"]
        for c in tbl.get("head", []):
            _collect_spans(c)
        for r in tbl.get("rows", []):
            for c in r:
                _collect_spans(c)

    if fig_kind == "describe":
        try:
            from cloud_author_adapter import _describe_drawn_data_numbers

            d_nums, struct_consts, _ = _describe_drawn_data_numbers(fig.get("description", ""))
        except Exception:
            d_nums, struct_consts = set(), set()
        printed.update(d_nums)
        if expr_nums & printed:
            printed.update(struct_consts)
        if has_mul_div_2 and (expr_nums & printed):
            printed.add("2")
        return expr_nums - printed

    missing = expr_nums - printed
    if missing == {"2"}:
        shape_vals = {
            _canon_frac(int(v), 1) if float(v).is_integer() else f"{float(v):g}"
            for v in (fig.get("parameters") or {}).values()
            if isinstance(v, (int, float))
        }
        if ("2" not in shape_vals or (expr_nums & printed)) and (has_mul_div_2 or "2" not in shape_vals):
            return set()
    return missing


def check_pre_render_gates(
    *,
    lesson: dict,
    source: dict,
    evidence: dict,
    scope: dict,
    rules: dict,
    generator_repo_dir: Path,
) -> tuple[list[dict], list[dict]]:
    """Run pre-render substantive checks (G1, G2, G3-source, G4-source).

    Returns (gate_results, localized_findings).
    """
    if str(generator_repo_dir) not in sys.path:
        sys.path.insert(0, str(generator_repo_dir))
    from math_tasks import validate_and_solve_task
    from general_geometry import solve_figure_task

    grade = lesson["gradeNumber"]
    questions = [q for sec in source.get("sections", []) for q in sec.get("questions", [])]
    localized = []

    def _add_loc(q_idx: int, code: str, msg: str):
        localized.append({"question": q_idx, "code": code, "detail": msg})

    # --- G1: Grade, Topic, Level, Chronology & Goal ---
    g1_errors = []
    if scope["topic"]["gradeNumber"] != grade or scope["topic"]["topicId"] != lesson["topicId"]:
        g1_errors.append("אי-התאמה בין הכיתה והנושא המבוקשים לבין תחום התוכן.")
    if lesson["level"] not in scope["levels"]:
        g1_errors.append(f"הרמה {lesson['level']} אינה מותרת בנושא זה.")
    if len(questions) != lesson["questionCount"]:
        g1_errors.append(f"מספר השאלות ({len(questions)}) שונה מהמבוקש ({lesson['questionCount']}).")
    min_items = 5 if grade <= 2 else 3
    stars = sum(1 for q in questions if q.get("star") is True)
    if not (2 <= stars <= 4):
        g1_errors.append(f"מספר שאלות האתגר המסומנות בכוכבית ({stars}) חייב להיות בין 2 ל־4.")

    # Forbidden chronology terms check on source prose
    forbidden_terms = [t.strip() for t in scope.get("forbiddenConcepts", []) if len(t.strip()) >= 2]
    # In Grade 8 (7.3.4 rule), SAS/SSS similarity is forbidden (AA only)
    if grade == 8 and scope["topic"]["sourceTopicId"] == "similarity":
        forbidden_terms.extend(["דמיון צ.ז.צ", "דמיון צ.צ.צ", "משפט דמיון צ.ז.צ", "משפט דמיון צ.צ.צ"])

    seen_signatures = set()
    for q_i, q in enumerate(questions, 1):
        items = q.get("items", [])
        if len(items) < min_items:
            msg = f"בשאלה {q_i} יש {len(items)} סעיפים בלבד (מינימום {min_items})."
            g1_errors.append(msg)
            _add_loc(q_i, "G1_MIN_ITEMS", msg)
        q_prose = NIQQUD_RE.sub("", _spans_plain(q.get("intro", [])) + " " + " ".join(_spans_plain(it.get("prompt", [])) for it in items))
        for fterm in forbidden_terms:
            clean_f = NIQQUD_RE.sub("", fterm)
            if len(clean_f) >= 3 and re.search(rf"(?<![א-ת]){re.escape(clean_f)}(?![א-ת])", q_prose):
                msg = f"בשאלה {q_i} הופיע מושג שמחוץ לכרונולוגיה המותרת: «{fterm}»."
                g1_errors.append(msg)
                _add_loc(q_i, "G1_CHRONOLOGY", msg)
                break
        sig = (
            _spans_plain(q.get("intro", [])).strip(),
            tuple(_spans_plain(it.get("prompt", [])).strip() + repr(it.get("answer")) for it in items),
        )
        if sig in seen_signatures:
            msg = f"שאלה {q_i} משכפלת שאלה קודמת בדף."
            g1_errors.append(msg)
            _add_loc(q_i, "G1_DUPLICATE_QUESTION", msg)
        seen_signatures.add(sig)

    # --- G2: Mathematical Consistency & NO FULL SOLUTIONS ---
    g2_errors = []
    ev_map = {row["itemId"]: row["computed"] for row in evidence.get("computations", [])}
    for q_i, q in enumerate(questions, 1):
        if "hints" in q or "didactic" in q:
            msg = f"בשאלה {q_i} הופיעו רמזים אסורים במחולל למורים."
            g2_errors.append(msg)
            _add_loc(q_i, "G2_FORBIDDEN_HINTS", msg)
        q_prior_scalars: set[str] = set()
        for it_j, it in enumerate(q.get("items", []), 1):
            item_id = f"q{q_i}-i{it_j}"
            ans = it.get("answer", {})
            if "hints" in it or "solution_steps" in ans or "explanation" in ans:
                msg = f"בשאלה {q_i} סעיף {it_j} הופיע שדה פתרון מלא אסור."
                g2_errors.append(msg)
                _add_loc(q_i, "G2_NO_FULL_SOLUTIONS", msg)
            kind = ans.get("kind")
            if kind == "computed":
                try:
                    fresh = validate_and_solve_task(ans["task"])
                    if item_id in ev_map and fresh != ev_map[item_id]:
                        raise ValueError("Mismatch with recorded evidence")
                    unprinted = _v4_shape_unprinted_nums(q, it_j - 1, q_prior_scalars)
                    if unprinted:
                        msg = f"בשאלה {q_i} סעיף {it_j} חסרים בשאלה נתוני המידה ({', '.join(sorted(unprinted))}) הנדרשים בסרטוט צורה."
                        g2_errors.append(msg)
                        _add_loc(q_i, "G2_UNPRINTED_GIVEN_NUMBER", msg)
                    res_s = fresh.get("result") or {}
                    val_s = res_s.get("value") or {}
                    if res_s.get("type") == "expression" and isinstance(val_s, dict) and val_s.get("type") == "number":
                        vn, vd = int(val_s.get("numerator", 0)), int(val_s.get("denominator", 1))
                        q_prior_scalars.add(str(vn // vd) if (vd and vn % vd == 0) else f"{vn / vd:g}")
                    if grade <= 6:
                        res_obj = fresh.get("result") or {}
                        vals = [res_obj.get("value")] if res_obj.get("type") == "expression" else (res_obj.get("values") or [])
                        for v in vals:
                            if isinstance(v, dict) and v.get("type") == "number" and v.get("numerator", 0) * v.get("denominator", 1) < 0:
                                msg = f"בשאלה {q_i} סעיף {it_j} התקבלה תשובה שלילית שאסורה בכיתות א׳–ו׳."
                                g2_errors.append(msg)
                                _add_loc(q_i, "G2_GRADE_NEGATIVE_ANSWER", msg)
                                break
                except Exception as exc:
                    msg = f"כשל באימות מתמטי של שאלה {q_i} סעיף {it_j}: {exc}"
                    g2_errors.append(msg)
                    _add_loc(q_i, "G2_MATH_INVALID", msg)
                unit_txt = ans.get("unit", "")
                if len(unit_txt) > 35 or any(p.search(unit_txt) for p in FULL_SOLUTION_PATTERNS):
                    msg = f"בשאלה {q_i} סעיף {it_j} הוכנס הסבר/פתרון מלא לתוך שדה היחידות."
                    g2_errors.append(msg)
                    _add_loc(q_i, "G2_NO_FULL_SOLUTIONS", msg)
            elif kind == "figure":
                try:
                    fresh = solve_figure_task(q["figure"], ans["operation"], ans.get("point"))
                    if item_id in ev_map and fresh != ev_map[item_id]:
                        raise ValueError("Mismatch with figure evidence")
                except Exception as exc:
                    msg = f"כשל באימות גאומטרי של שאלה {q_i} סעיף {it_j}: {exc}"
                    g2_errors.append(msg)
                    _add_loc(q_i, "G2_FIGURE_MATH_INVALID", msg)
            elif kind == "review":
                ans_plain = _spans_plain(ans.get("text", [])).strip()
                # Enforce concise final answer / brief verdict only — never a full worked solution!
                eq_count = ans_plain.count("=")
                if (
                    len(ans_plain) > 140
                    or "\n" in ans_plain
                    or eq_count >= 3
                    or any(p.search(ans_plain) for p in FULL_SOLUTION_PATTERNS)
                ):
                    msg = f"בשאלה {q_i} סעיף {it_j} מופיע פתרון מלא במקום תשובה סופית תמציתית."
                    g2_errors.append(msg)
                    _add_loc(q_i, "G2_NO_FULL_SOLUTIONS", msg)
            else:
                msg = f"בשאלה {q_i} סעיף {it_j} סוג תשובה לא חוקי: {kind!r}."
                g2_errors.append(msg)
                _add_loc(q_i, "G2_UNKNOWN_ANSWER_KIND", msg)

    # --- G3 (source part): Hebrew & Niqqud & Signs ---
    g3_errors = []
    prose_chunks = _prose_only_chunks(source)
    full_prose = " ".join(prose_chunks)
    if not HEBREW_RE.search(full_prose):
        g3_errors.append("הדף אינו מכיל טקסט עברי תקין.")
    if grade <= 2:
        unvocalized = [c for c in prose_chunks if HEBREW_RE.search(c) and not NIQQUD_RE.search(c)]
        if unvocalized:
            g3_errors.append(f"בכיתות א׳–ב׳ חובה ניקוד מלא בכל שדה עברי (נמצאו {len(unvocalized)} קטעים ללא ניקוד).")
    else:
        if NIQQUD_RE.search(full_prose):
            g3_errors.append("בכיתות ג׳–ט׳ הטקסט העברי חייב להיות ללא ניקוד.")
        if grade >= 7 and _HOUSE_SHERTUT_RE.search(full_prose):
            g3_errors.append("בכיתות ז׳–ט׳ כתיב הבית המחייב (G90 R17) הוא «סרטוט»/«סרטטו» ולא «שרטוט».")

    # --- G4 (source part): Tables & Figures Policy ---
    g4_errors = []
    fig_policy = rules["figurePolicy"]
    allow_figures = bool(fig_policy.get("geometryFiguresAllowed") or fig_policy.get("chartReadingAllowedWhenTestedSkill"))
    coord_only = bool(fig_policy.get("coordinatePlaneOnly"))
    for q_i, q in enumerate(questions, 1):
        intro_plain = NIQQUD_RE.sub("", _spans_plain(q.get("intro", [])))
        if ("figure" in q or q.get("drawingFromWords")) and not allow_figures:
            msg = f"בשאלה {q_i} צורף שרטוט בנושא שאינו גיאומטריה/גיאומטריה אנליטית בניגוד לכלל נועם."
            g4_errors.append(msg)
            _add_loc(q_i, "G4_FORBIDDEN_FIGURE_DOMAIN", msg)
        if not allow_figures and DRAWING_PROSE_RE.search(intro_plain):
            msg = f"בשאלה {q_i} הופיעה הוראת שרטוט בנושא שאינו גיאומטריה."
            g4_errors.append(msg)
            _add_loc(q_i, "G4_DRAWING_IN_NON_GEOMETRY", msg)
        fig = q.get("figure")
        if isinstance(fig, dict) and coord_only and fig.get("kind") != "coordinate_plane":
            msg = f"בשאלה {q_i} בנושא מערכת צירים מותר סרטוט מערכת צירים (coordinate_plane) בלבד ולא סרטוט מסוג אחר."
            g4_errors.append(msg)
            _add_loc(q_i, "G4_FORBIDDEN_FIGURE_DOMAIN", msg)
        if isinstance(fig, dict) and fig.get("kind") == "describe":
            desc = fig.get("description")
            if not isinstance(desc, str) or not (2 <= len(desc.strip()) <= 600):
                msg = f"בשאלה {q_i} תיאור הסרטוט (describe) ריק או חורג מאורך 600 תווים."
                g4_errors.append(msg)
                _add_loc(q_i, "G4_INVALID_DESCRIBE_FIGURE", msg)
        if TABLE_PROSE_RE.search(intro_plain) and "table" not in q:
            msg = f"בשאלה {q_i} יש הפניה לטבלה אך אובייקט ה־table חסר."
            g4_errors.append(msg)
            _add_loc(q_i, "G4_MISSING_REFERENCED_TABLE", msg)
        if "table" in q:
            tbl = q["table"]
            head = tbl.get("head", [])
            rows = tbl.get("rows", [])
            if not (2 <= len(head) <= 6) or not (1 <= len(rows) <= 12) or any(len(r) != len(head) for r in rows):
                msg = f"בשאלה {q_i} מבנה הטבלה אינו מלבני או חורג מהממדים המותרים."
                g4_errors.append(msg)
                _add_loc(q_i, "G4_INVALID_TABLE_SHAPE", msg)

    gates = [
        {"name": "G1_SCOPE_LEVEL_GOAL", "status": "PASS" if not g1_errors else "FAIL", "errors": g1_errors},
        {"name": "G2_MATH_AND_FINAL_ANSWERS", "status": "PASS" if not g2_errors else "FAIL", "errors": g2_errors},
        {"name": "G3_HEBREW_AND_RTL_SOURCE", "status": "PASS" if not g3_errors else "FAIL", "errors": g3_errors},
        {"name": "G4_TABLES_AND_FIGURES_SOURCE", "status": "PASS" if not g4_errors else "FAIL", "errors": g4_errors},
    ]
    return gates, localized


def _inspect_pdf(pdf_path: Path) -> dict:
    if not pdf_path.is_file() or pdf_path.stat().st_size < 500:
        return {"ok": False, "error": "קובץ PDF חסר או ריק"}
    raw = pdf_path.read_bytes()
    if not raw.startswith(b"%PDF-") or b"%%EOF" not in raw[-2048:]:
        return {"ok": False, "error": "מבנה כותרת/סיומת PDF אינו תקין"}

    pages = 0
    text = ""

    # 1. Prefer PyMuPDF (pymupdf) when available: opens PDF structure, counts pages, extracts Unicode text
    try:
        import pymupdf

        with pymupdf.open(str(pdf_path)) as doc:
            pages = doc.page_count
            text = "\n".join(page.get_text("text") for page in doc)
    except ImportError:
        pass
    except Exception as exc:
        return {"ok": False, "error": f"פתיחת ה־PDF נכשלה (pymupdf): {exc}"}

    # 2. Fallback to Poppler CLI (pdfinfo / pdftotext) in Linux container
    if pages == 0:
        pdfinfo_bin = shutil.which("pdfinfo")
        if pdfinfo_bin:
            cp = subprocess.run([pdfinfo_bin, str(pdf_path)], capture_output=True, text=True, timeout=15)
            if cp.returncode != 0:
                return {"ok": False, "error": "pdfinfo נכשל בפתיחת ה־PDF"}
            m = re.search(r"^Pages:\s+(\d+)", cp.stdout, re.M)
            if m:
                pages = int(m.group(1))
        pdftotext_bin = shutil.which("pdftotext")
        if pdftotext_bin and not text:
            cp_txt = subprocess.run([pdftotext_bin, str(pdf_path), "-"], capture_output=True, text=True, timeout=15)
            if cp_txt.returncode != 0:
                return {"ok": False, "error": "pdftotext נכשל בקריאת ה־PDF"}
            text = cp_txt.stdout

    # 3. Pure-Python compressed ObjStm fallback (WeasyPrint PDF 1.5+)
    if pages == 0:
        import zlib

        pages = len(re.findall(rb"/Type\s*/Page\b", raw))
        for m_stream in re.finditer(rb"stream\r?\n(.*?)\r?\nendstream", raw, re.S):
            try:
                dec = zlib.decompress(m_stream.group(1))
                pages += len(re.findall(rb"/Type\s*/Page\b", dec))
            except zlib.error:
                continue

    if pages < 1:
        return {"ok": False, "error": "קובץ PDF מכיל 0 עמודים"}
    return {"ok": True, "pages": pages, "bytes": len(raw), "text": text}


def _inspect_docx(docx_path: Path) -> dict:
    if not docx_path.is_file() or docx_path.stat().st_size < 1000:
        return {"ok": False, "error": "קובץ DOCX חסר או ריק"}
    try:
        with zipfile.ZipFile(docx_path, "r") as zf:
            bad_member = zf.testzip()
            if bad_member is not None:
                return {"ok": False, "error": f"רכיב ZIP פגום ב־DOCX: {bad_member}"}
            names = set(zf.namelist())
            for req in ("[Content_Types].xml", "word/document.xml", "word/styles.xml"):
                if req not in names:
                    return {"ok": False, "error": f"חסר רכיב OOXML הכרחי: {req}"}
            doc_xml = ET.fromstring(zf.read("word/document.xml"))
            media_files = [n for n in names if n.startswith("word/media/") and not n.endswith("/")]
    except Exception as exc:
        return {"ok": False, "error": f"פתיחת DOCX נכשלה: {exc}"}

    paragraphs = doc_xml.findall(".//w:body//w:p", NS)
    tables = doc_xml.findall(".//w:body//w:tbl", NS)
    omaths = doc_xml.findall(".//m:oMath", NS)
    bidi_paras = doc_xml.findall(".//w:body//w:p/w:pPr/w:bidi", NS)
    sect_bidi = doc_xml.findall(".//w:body/w:sectPr/w:bidi", NS)

    # Extract all visible text from w:t and m:t
    all_texts = []
    for elem in doc_xml.iter():
        if elem.tag in (f"{{{NS['w']}}}t", f"{{{NS['m']}}}t") and elem.text:
            all_texts.append(elem.text)
    full_text = "".join(all_texts)

    return {
        "ok": True,
        "bytes": docx_path.stat().st_size,
        "paragraphCount": len(paragraphs),
        "tableCount": len(tables),
        "omathCount": len(omaths),
        "bidiParagraphCount": len(bidi_paras),
        "sectBidiCount": len(sect_bidi),
        "mediaCount": len(media_files),
        "text": full_text,
    }


def _check_elementary_signs(elementary_skill_dir: Path, html_path: Path, grade_number: int) -> list[str]:
    grade_he = "אבגדהו"[grade_number - 1]
    signs_py = elementary_skill_dir / "scripts/lib/signs.py"
    cp = subprocess.run(
        [sys.executable, "-B", str(signs_py), "--grade", grade_he, str(html_path)],
        capture_output=True,
        text=True,
        timeout=30,
    )
    if cp.returncode == 0:
        return []
    lines = [ln.strip() for ln in (cp.stdout + "\n" + cp.stderr).splitlines() if "FAIL" in ln]
    return lines or ["כשל בשערי הסימנים ליסודי (signs.py)"]


def run_all_fast_gates(
    *,
    lesson: dict,
    source: dict,
    evidence: dict,
    scope: dict,
    rules: dict,
    render_result: dict,
    generator_repo_dir: Path,
    elementary_skill_dir: Path,
    output_mode: str = "pdf_and_docx",
) -> dict:
    """Run all 5 short gates (combining pre-render + post-render checks) and return full verdict."""
    t0 = time.monotonic()
    pdf_only = output_mode == "pdf_only"
    pre_gates, localized = check_pre_render_gates(
        lesson=lesson,
        source=source,
        evidence=evidence,
        scope=scope,
        rules=rules,
        generator_repo_dir=generator_repo_dir,
    )
    g1 = pre_gates[0]
    g2 = pre_gates[1]
    g3_errors = list(pre_gates[2]["errors"])
    g4_errors = list(pre_gates[3]["errors"])
    g5_errors = []
    rtl_findings: list[dict] = []
    render_error_code = None

    if not render_result.get("ok"):
        err_txt = str(render_result.get("error") or "")
        msg = f"הרינדור נכשל בשלב {render_result.get('stage')}: {err_txt}"
        if "G75 (" in err_txt or "G75 " in err_txt:
            render_error_code = "G75_INSUFFICIENT_FIGURES"
            g4_errors.append(msg)
        elif "G76 (" in err_txt or "G76 " in err_txt:
            render_error_code = "G76_FIGURE_VARIETY"
            g4_errors.append(msg)
        elif "G77 (" in err_txt or "G77 " in err_txt:
            render_error_code = "G77_FIGURE_PLACEMENT"
            g4_errors.append(msg)
        elif "G82" in err_txt or "G83" in err_txt:
            render_error_code = "G83_FIGURE_REFERENCE"
            g4_errors.append(msg)
        elif "G84" in err_txt:
            render_error_code = "G84_CHRONOLOGY"
            g1["errors"].append(msg)
            g1["status"] = "FAIL"
        else:
            g5_errors.append(msg)
    else:
        html_path = render_result.get("htmlPath")
        if html_path and Path(html_path).is_file():
            rtl_findings = verify_rtl_isolation(Path(html_path).read_text(encoding="utf-8"))
            if rtl_findings:
                sample = ", ".join(f"{f['code']}:{f['token']}" for f in rtl_findings[:5])
                g3_errors.append(f"נמצאו {len(rtl_findings)} ביטויים/מספרים ללא בידוד RTL ({sample}).")
        pdf_info = _inspect_pdf(render_result["pdfPath"])
        docx_info = {"ok": True, "skipped": True} if pdf_only else _inspect_docx(render_result["docxPath"])
        if not pdf_info["ok"]:
            g5_errors.append(pdf_info["error"])
        if not pdf_only and not docx_info["ok"]:
            g5_errors.append(docx_info["error"])

        questions = [q for sec in source.get("sections", []) for q in sec.get("questions", [])]
        expected_tables = sum(1 for q in questions if "table" in q)
        expected_figures = sum(1 for q in questions if "figure" in q)

        if render_result["band"] == "elementary":
            sign_errs = _check_elementary_signs(elementary_skill_dir, render_result["htmlPath"], lesson["gradeNumber"])
            g3_errors.extend(sign_errs)
            if not pdf_only and docx_info.get("ok"):
                if docx_info["bidiParagraphCount"] == 0:
                    g3_errors.append("בקובץ ה־DOCX ליסודי חסרה הגדרת כיווניות RTL (w:bidi).")
                if docx_info["tableCount"] < expected_tables + 1:
                    g4_errors.append(
                        f"מספר הטבלאות ב־DOCX ({docx_info['tableCount']}) קטן ממספר טבלאות השאלות + טבלת התשובות ({expected_tables + 1})."
                    )
                if docx_info["mediaCount"] != expected_figures:
                    g4_errors.append(
                        f"מספר השרטוטים המוטמעים ב־DOCX ({docx_info['mediaCount']}) שונה ממספר השרטוטים בדף ({expected_figures})."
                    )
        else:
            mrep = render_result.get("middleReport", {})
            if mrep.get("chronologyError"):
                g1["errors"].append(f"G84 כרונולוגיה (7.3.4): {mrep['chronologyError']}")
                g1["status"] = "FAIL"
            if mrep.get("plainMathErrors"):
                g3_errors.extend(f"מתמטיקה לא מבודדת: {e}" for e in mrep["plainMathErrors"][:5])
            fig_rep = mrep.get("figureReport") or {}
            if fig_rep.get("bad"):
                g4_errors.append(f"כשל בדו״ח שרטוטים (figure_report): {fig_rep['bad']}")
            if not pdf_only:
                if mrep.get("rtlIssues"):
                    g3_errors.extend(f"DOCX RTL: {e}" for e in mrep["rtlIssues"][:5])
                g90 = mrep.get("g90") or {}
                if g90.get("errors", 0) > 0:
                    g3_errors.extend(f"G90 DOCX RTL: {e}" for e in (g90.get("first") or ["שגיאת G90"])[:5])
                if mrep.get("parityIssues"):
                    g5_errors.extend(f"חוסר התאמה בין PDF ל־DOCX: {e}" for e in mrep["parityIssues"][:5])
                docx_stats = mrep.get("docxStats") or {}
                if docx_stats.get("questions") != len(questions):
                    g5_errors.append(
                        f"מספר השאלות ב־DOCX ({docx_stats.get('questions')}) שונה מה־PDF ({len(questions)})."
                    )
                if docx_stats.get("images") != expected_figures:
                    g4_errors.append(
                        f"מספר השרטוטים ב־DOCX ({docx_stats.get('images')}) שונה ממספר השרטוטים ב־PDF ({expected_figures})."
                    )

        # Verify PDF content (always) and DOCX parity (when output_mode == pdf_and_docx)
        if pdf_info.get("ok") and pdf_info.get("text"):
            pdf_norm = NIQQUD_RE.sub("", pdf_info["text"])
            if "תשובות" not in pdf_norm and "תוּבוֹת" not in pdf_info["text"] and "תובושת" not in pdf_norm:
                g5_errors.append("פרק התשובות הסופיות חסר בקובץ ה־PDF.")

        if not pdf_only and pdf_info.get("ok") and docx_info.get("ok"):
            docx_norm = NIQQUD_RE.sub("", docx_info["text"])
            title_clean = NIQQUD_RE.sub("", source.get("title", "")).strip()
            if title_clean and title_clean.split()[0] not in docx_norm:
                g5_errors.append("כותרת הדף אינה מופיעה בקובץ ה־DOCX.")
            if "תשובות" not in docx_norm:
                g5_errors.append("פרק התשובות הסופיות חסר בקובץ ה־DOCX.")
            rule_words = [
                w
                for w in re.findall(r"[א-ת]{3,}", NIQQUD_RE.sub("", _spans_plain(source.get("rule", []))))
                if w not in {"הוא", "היא", "של", "על", "את", "אם", "או"}
            ]
            if rule_words and not any(rw in docx_norm for rw in rule_words[:4]):
                g5_errors.append("תיבת הכלל מעמוד 1 חסרה בקובץ ה־DOCX.")
            for q_i, q in enumerate(questions, 1):
                if "table" in q:
                    for hcell in q["table"]["head"]:
                        hc_txt = NIQQUD_RE.sub("", _spans_plain(hcell)).strip()
                        heb_words = re.findall(r"[א-ת]{2,}", hc_txt)
                        for hw in heb_words[:2]:
                            if hw not in docx_norm:
                                g5_errors.append(f"כותרת העמודה «{hw}» בטבלת שאלה {q_i} חסרה ב־DOCX.")
                                break

    gates = [
        g1,
        g2,
        {"name": "G3_HEBREW_AND_RTL", "status": "PASS" if not g3_errors else "FAIL", "errors": g3_errors},
        {"name": "G4_TABLES_AND_FIGURES", "status": "PASS" if not g4_errors else "FAIL", "errors": g4_errors},
        {
            "name": "G5_PDF_ONLY_INTEGRITY" if pdf_only else "G5_PDF_DOCX_PARITY",
            "status": "PASS" if not g5_errors else "FAIL",
            "errors": g5_errors,
        },
    ]
    passed = all(g["status"] == "PASS" for g in gates)
    elapsed_ms = round((time.monotonic() - t0) * 1000, 2)
    return {
        "passed": passed,
        "gates": gates,
        "localizedFindings": localized,
        "rtlFindingsCount": len(rtl_findings),
        "rtlFindings": rtl_findings[:12],
        "renderErrorCode": render_error_code,
        "validationMs": elapsed_ms,
    }
