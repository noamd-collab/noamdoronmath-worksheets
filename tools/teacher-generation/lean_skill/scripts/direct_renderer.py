"""Direct PDF + Editable Word (.docx) renderer using the existing reference engines.

Crucial design:
- Uses the EXISTING rendering engines (`emit_plus` + `emit_html` + WeasyPrint + `emit_docx`
  from 7.3.4-dev for middle school; `ws_html` + `build_pdf` + `build_docx` from 1.0.5-noam
  for elementary) on a SINGLE canonical IR so PDF and DOCX always share identical
  exercises, givens, tables, and figures.
- Does NOT run `build_v72.py` (the 25-step local package-production harness with
  `catalog_build`, `landing_build`, `selfcheck_noam_package`, `verify_export`, and
  full-page Tesseract OCR).
- Executes each render in an isolated subprocess and isolated job folder so parallel
  teacher requests never share global module state (`sys.path`, `emit_plus` patches)
  and never mix files.
- Records `compileMs`, `pdfRenderMs`, and `docxRenderMs` separately.
"""
from __future__ import annotations

import json
import os
from pathlib import Path
import subprocess
import sys
import time

MIDDLE_RENDER_SCRIPT = r"""
import importlib.util
import json
import sys
import time
from pathlib import Path

sys.dont_write_bytecode = True
skill_dir = Path(sys.argv[1]).resolve()
work_dir = Path(sys.argv[2]).resolve()
out_pdf = Path(sys.argv[3]).resolve()
out_docx = Path(sys.argv[4]).resolve()
report_json = Path(sys.argv[5]).resolve()
pdf_only = len(sys.argv) > 6 and sys.argv[6] == "--pdf-only"

sys.path.insert(0, str(skill_dir))

import weasyprint
import deliver as D
import emit_html as E
import emit_plus as EP
import wspec_build as WB

EP.install(verbose=False)

spec = importlib.util.spec_from_file_location("content", work_dir / "content.py")
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

if not getattr(mod, "LEVELS", None) or len(mod.LEVELS) != 1:
    raise RuntimeError("Expected exactly one level in content.py")

L = mod.LEVELS[0]
L.setdefault("title", getattr(mod, "TITLE", "דף עבודה"))
_GRADE_HE = {"7": "כיתה ז׳", "8": "כיתה ח׳", "9": "כיתה ט׳"}
if str(L.get("grade", "")).strip() in _GRADE_HE:
    L["grade"] = _GRADE_HE[str(L["grade"]).strip()]

import re as _re_wp
for _q_wp, _ans_row in zip(L.get("questions", []), L.get("answers", [])):
    if not isinstance(_ans_row, (list, tuple)) or len(_ans_row) < 2:
        continue
    _q_intro = str(_q_wp.get("intro", ""))
    for _it_wp, _ans_pair in zip(_q_wp.get("items", []), _ans_row[1]):
        if not (isinstance(_ans_pair, list) and len(_ans_pair) >= 2 and isinstance(_ans_pair[1], str)):
            continue
        _m_wp = _re_wp.match(r"^\$([a-z])\s*=\s*([^$]+)\$(\s+\S.*)?$", _ans_pair[1])
        if _m_wp:
            _v_wp = _m_wp.group(1)
            _q_text = _q_intro + " " + str(_it_wp.get("text", ""))
            if not _re_wp.search(rf"(?<![A-Za-z]){_v_wp}(?![A-Za-z])", _q_text):
                _ans_pair[1] = f"${_m_wp.group(2)}${_m_wp.group(3) or ''}"

# Normalize once -> single canonical IR shared by PDF and DOCX
Ln = D.normalize(WB.expand_level(L))

# 1. Render PDF via emit_html + WeasyPrint
t_pdf0 = time.monotonic()
html_str = E.build_html(Ln)
html_str = html_str.replace(
    "</style>",
    "\n.good{break-before:avoid;page-break-before:avoid;margin-top:8px}\n.q:last-of-type{break-after:avoid;page-break-after:avoid}\n</style>",
    1,
)
(work_dir / "sheet.html").write_text(html_str, encoding="utf-8")
doc = weasyprint.HTML(string=html_str, base_url=str(skill_dir)).render()
out_pdf.parent.mkdir(parents=True, exist_ok=True)
doc.write_pdf(str(out_pdf))
pdf_pages = len(doc.pages)
fig_report = E.figure_report(L)
pdf_ms = round((time.monotonic() - t_pdf0) * 1000, 2)

# Check chronology directly via 7.3.4 build_plus (fast, in-memory)
chrono_error = None
try:
    import build_plus as BP
    BP.assert_chronology(L, package=getattr(mod, "PACKAGE", None), verbose=False)
except Exception as exc:
    chrono_error = str(exc)

# Check plain math directly on html_str (exact check_plain_math.py logic)
import html as _html_mod, re as _re_mod
plain_math_errors = []
_ans_idx = html_str.find("תשובות סופיות")
if _ans_idx >= 0:
    _ans_part = html_str[_ans_idx:]
    _out_chunks, _depth, _mdepth = [], 0, None
    for _m in _re_mod.finditer(r"<(/?)span([^>]*)>|<[^>]+>|[^<]+", _ans_part):
        _tok = _m.group(0)
        if _tok.startswith("<span"):
            _depth += 1
            if _mdepth is None and _re_mod.search(r'class="[^"]*\bm\b', _tok):
                _mdepth = _depth
        elif _tok.startswith("</span"):
            if _mdepth == _depth:
                _mdepth = None
            _depth -= 1
        elif not _tok.startswith("<") and _mdepth is None:
            _out_chunks.append(_html_mod.unescape(_tok))
    _ans_txt = "".join(_out_chunks)
    plain_math_errors = [
        b for b in _re_mod.findall(r".{0,15}[A-Za-z∠△≅≠√↔∥⊥=<>²^$\\].{0,15}", _ans_txt)
        if not _re_mod.search(r"Noam|noam|http|©", b)
    ]
    plain_math_errors += _re_mod.findall(r".{0,10}[א-ת][0-9A-Za-z].{0,10}", _ans_txt)

# 2. Render DOCX only when requested (skipped only when --pdf-only is explicitly requested)
docx_ms = 0.0
docx_check_ms = 0.0
docx_stats_out = None
rtl_issues = []
parity_issues = []
g90_report = None
if not pdf_only:
    t_docx0 = time.monotonic()
    import emit_docx as EDX
    out_docx.parent.mkdir(parents=True, exist_ok=True)
    docx_stats = EDX.build_docx(
        Ln,
        out_docx,
        figure_renderer=EDX.WeasyFigureRenderer(),
        meta={"subject": L.get("title", ""), "description": f"{L.get('title', '')} · {L.get('level', '')}"},
    )
    docx_ms = round((time.monotonic() - t_docx0) * 1000, 2)
    t_chk0 = time.monotonic()
    rtl_issues = EDX.rtl_invariants(out_docx)
    parity_issues = EDX.parity_report(out_docx, Ln)
    g90_report = EDX.run_g90(out_docx, None, timeout=30)
    docx_check_ms = round((time.monotonic() - t_chk0) * 1000, 2)
    docx_stats_out = {
        "questions": docx_stats["questions"],
        "items": docx_stats["items"],
        "answers": docx_stats["answers"],
        "omath": docx_stats["omath"],
        "images": docx_stats["images"],
        "wideIslands": len(docx_stats.get("wide_islands", [])),
        "sha256": docx_stats["sha256"],
    }

report = {
    "ok": True,
    "band": "middle",
    "pdfOnly": pdf_only,
    "pdfPages": pdf_pages,
    "pdfRenderMs": pdf_ms,
    "docxRenderMs": docx_ms,
    "docxCheckMs": docx_check_ms,
    "figureReport": fig_report,
    "chronologyError": chrono_error,
    "plainMathErrors": plain_math_errors,
    "docxStats": docx_stats_out,
    "rtlIssues": rtl_issues,
    "parityIssues": parity_issues,
    "g90": g90_report,
}
report_json.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
"""


def _clean_env() -> dict[str, str]:
    env = {
        k: v
        for k, v in os.environ.items()
        if k in ("PATH", "HOME", "TMPDIR", "TEMP", "TMP", "XDG_CACHE_HOME", "XDG_CONFIG_HOME", "XDG_DATA_HOME", "LANG", "LC_ALL", "DYLD_FALLBACK_LIBRARY_PATH", "FONTCONFIG_PATH")
    }
    env["PYTHONDONTWRITEBYTECODE"] = "1"
    if sys.platform == "darwin":
        env.setdefault("DYLD_FALLBACK_LIBRARY_PATH", "/opt/homebrew/lib")
    return env


def render_pdf_and_docx(
    *,
    lesson: dict,
    validated_source: dict,
    scope: dict,
    work_dir: Path,
    generator_repo_dir: Path,
    elementary_skill_dir: Path,
    middle_skill_dir: Path,
    timeout_seconds: int = 180,
    output_mode: str = "pdf_and_docx",
) -> dict:
    """Compile validated source-v4 into canonical IR and render sheet.pdf (plus sheet.docx unless pdf_only)."""
    pdf_only = output_mode == "pdf_only"
    work_dir = work_dir.resolve()
    work_dir.mkdir(parents=True, exist_ok=True)
    env = _clean_env()

    is_elementary = scope["topic"]["skillId"] == "elementary"
    skill_dir = elementary_skill_dir if is_elementary else middle_skill_dir

    # Step 1: Compile source-v4 to trusted skill inputs in an isolated subprocess
    t_comp0 = time.monotonic()
    (work_dir / "lesson.json").write_text(json.dumps(lesson, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (work_dir / "model-output.json").write_text(
        json.dumps(validated_source, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    (work_dir / "curriculum-scope.json").write_text(
        json.dumps(scope, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    adapter_py = generator_repo_dir / "general_adapters.py"
    cp_comp = subprocess.run(
        [sys.executable, "-B", str(adapter_py), "--skill", str(skill_dir), "--work", str(work_dir)],
        cwd=work_dir,
        env=env,
        capture_output=True,
        text=True,
        timeout=timeout_seconds,
    )
    compile_ms = round((time.monotonic() - t_comp0) * 1000, 2)
    if cp_comp.returncode != 0:
        return {
            "ok": False,
            "stage": "compile_adapter",
            "compileMs": compile_ms,
            "pdfRenderMs": 0.0,
            "docxRenderMs": 0.0,
            "error": (cp_comp.stderr or cp_comp.stdout)[-1200:].strip(),
        }

    pdf_path = work_dir / "sheet.pdf"
    docx_path = work_dir / "sheet.docx"

    if is_elementary:
        html_path = work_dir / "sheet.html"
        # Render PDF
        t_pdf0 = time.monotonic()
        cp_pdf = subprocess.run(
            [sys.executable, "-B", str(skill_dir / "scripts/build_pdf.py"), str(html_path), str(pdf_path)],
            cwd=work_dir,
            env=env,
            capture_output=True,
            text=True,
            timeout=timeout_seconds,
        )
        pdf_ms = round((time.monotonic() - t_pdf0) * 1000, 2)
        if cp_pdf.returncode != 0 or not pdf_path.is_file():
            return {
                "ok": False,
                "stage": "pdf_render",
                "compileMs": compile_ms,
                "pdfRenderMs": pdf_ms,
                "docxRenderMs": 0.0,
                "error": (cp_pdf.stderr or cp_pdf.stdout)[-1200:].strip(),
            }

        # Render DOCX unless --pdf-only is explicitly requested
        docx_ms = 0.0
        if not pdf_only:
            t_docx0 = time.monotonic()
            cp_docx = subprocess.run(
                [sys.executable, "-B", str(skill_dir / "scripts/build_docx.py"), str(html_path), str(docx_path)],
                cwd=work_dir,
                env=env,
                capture_output=True,
                text=True,
                timeout=timeout_seconds,
            )
            docx_ms = round((time.monotonic() - t_docx0) * 1000, 2)
            if cp_docx.returncode != 0 or not docx_path.is_file():
                return {
                    "ok": False,
                    "stage": "docx_render",
                    "compileMs": compile_ms,
                    "pdfRenderMs": pdf_ms,
                    "docxRenderMs": docx_ms,
                    "error": (cp_docx.stderr or cp_docx.stdout)[-1200:].strip(),
                }

        return {
            "ok": True,
            "band": "elementary",
            "pdfOnly": pdf_only,
            "pdfPath": pdf_path,
            "docxPath": None if pdf_only else docx_path,
            "htmlPath": html_path,
            "compileMs": compile_ms,
            "pdfRenderMs": pdf_ms,
            "docxRenderMs": docx_ms,
            "docxCheckMs": 0.0,
        }

    # Middle school: run direct in-process PDF (and optional DOCX) render script against 7.3.4
    helper_py = work_dir / "_middle_direct_render.py"
    report_json = work_dir / "middle-render-report.json"
    helper_py.write_text(MIDDLE_RENDER_SCRIPT, encoding="utf-8")
    mid_cmd = [
        sys.executable,
        "-B",
        str(helper_py),
        str(skill_dir),
        str(work_dir),
        str(pdf_path),
        str(docx_path),
        str(report_json),
    ]
    if pdf_only:
        mid_cmd.append("--pdf-only")
    cp_mid = subprocess.run(
        mid_cmd,
        cwd=work_dir,
        env=env,
        capture_output=True,
        text=True,
        timeout=timeout_seconds,
    )
    need_docx_ok = True if pdf_only else docx_path.is_file()
    if cp_mid.returncode != 0 or not report_json.is_file() or not pdf_path.is_file() or not need_docx_ok:
        return {
            "ok": False,
            "stage": "middle_direct_render",
            "compileMs": compile_ms,
            "pdfRenderMs": 0.0,
            "docxRenderMs": 0.0,
            "error": (cp_mid.stderr or cp_mid.stdout)[-1500:].strip(),
        }

    rep = json.loads(report_json.read_text(encoding="utf-8"))
    return {
        "ok": True,
        "band": "middle",
        "pdfOnly": pdf_only,
        "pdfPath": pdf_path,
        "docxPath": None if pdf_only else docx_path,
        "htmlPath": work_dir / "sheet.html",
        "compileMs": compile_ms,
        "pdfRenderMs": rep["pdfRenderMs"],
        "docxRenderMs": rep["docxRenderMs"],
        "docxCheckMs": rep["docxCheckMs"],
        "middleReport": rep,
    }
