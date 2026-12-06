"""Offline (0 NIS) integration tests for the bundled 2.8.17 lean skill in remote_worker."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
import hashlib
import io
import json
import os
from pathlib import Path
import socket
import subprocess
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
    ("claude-v2817-replay-stability/live_work/gpt-6.1-terra/05_g8_pythagoras_geo", True),
    ("claude-v2817-replay-terra-v26run/live_work/gpt-6.1-terra/03_g5_tables_average", True),
)
# Saved runs that failed before 4 December 2026 and now deliver a shorter sheet:
# 16 questions passed (50% figures), so three text questions make way for G75's 60%.
SHORTER_MULTICALL = {
    "claude-v2817-replay-stability/live_work/gpt-6.1-terra/05_g8_pythagoras_geo": (13, 20),
}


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


def _q(n: int, *, figure: bool = False, star: bool = False, worded: bool = False) -> dict:
    q = {"intro": f"Q{n}", "star": star, "items": []}
    if figure:
        q["figure"] = {"kind": "triangle"}
    if worded:
        q["drawingFromWords"] = True
    return q


class ShorterSheetSelectionTests(unittest.TestCase):
    """lean_worker_runner._shorter_sheet: what a selection under the grade minimum may still deliver."""

    def test_geometry_sheet_keeps_every_figure_and_enough_text_for_sixty_percent(self):
        questions = [_q(i, figure=True) for i in range(1, 9)] + [_q(i) for i in range(9, 14)] + [_q(i, star=True) for i in range(14, 17)]
        sel = {"passed": False, "failureCode": "G75_INSUFFICIENT_FIGURES", "questions": questions, "missingSlots": [1, 6, 7, 9],
               "refusals": [{"slot": 1, "codes": ["DESCRIBE_REFUSED"]}, {"slot": 6, "round": 2, "codes": ["PROSE_CONTAINS_RAW_MARKUP_OR_BRACKETS:x"]},
                            {"slot": 7, "codes": ["DESCRIBE_REFUSED"]}]}
        short = lwr._shorter_sheet(sel, allow_figures=True, grade=9)
        self.assertTrue(short["passed"])
        self.assertIsNone(short["failureCode"])
        self.assertEqual([q["intro"] for q in short["questions"]],
                         [f"Q{i}" for i in range(1, 9)] + ["Q9", "Q10"] + ["Q14", "Q15", "Q16"])
        self.assertEqual((short["delivered"], short["g75Trimmed"]), (13, 3))
        self.assertEqual(lwr._dropped_codes(short, 20),
                         {"DESCRIBE_REFUSED": 2, "PROSE_CONTAINS_RAW_MARKUP_OR_BRACKETS": 1, "QUESTION_MISSING": 1, "G75_INSUFFICIENT_FIGURES": 3})
        # Two more asked for than the author wrote: those two were never written.
        self.assertEqual(lwr._dropped_codes(short, 22)["QUESTION_MISSING"], 3)
        self.assertIs(sel["questions"], questions)  # the selection itself is not changed

    def test_questions_never_written_are_reported_missing(self):
        # Codex, 4 December 2026: 12 of 14 written and all passed, so selection passed with
        # no missing slot, and the report showed two dropped questions without a reason.
        sel = {"passed": True, "questions": [_q(i) for i in range(1, 13)], "missingSlots": [], "refusals": []}
        self.assertEqual(lwr._dropped_codes(sel, 14), {"QUESTION_MISSING": 2})
        self.assertEqual(lwr._dropped_codes(sel, 12), {})

    def test_refusals_covered_by_extra_questions_are_not_counted(self):
        # Codex's review of #856: 15 written for 14, three refused, 12 printed. Two questions are
        # missing, so two reasons are given, and the reasons always add up to the missing count.
        refusals = [{"slot": n, "codes": ["TOO_FEW_ITEMS"]} for n in (13, 14, 15)]
        sel = {"passed": True, "questions": [_q(i) for i in range(1, 13)], "missingSlots": [13, 14, 15], "refusals": refusals}
        self.assertEqual(lwr._dropped_codes(sel, 14), {"TOO_FEW_ITEMS": 2})
        # Questions left out for a figure rule were on the sheet before, so they count first.
        figure_sel = {**sel, "questions": [_q(i) for i in range(1, 11)], "figureDropped": {"G75_INSUFFICIENT_FIGURES": 2}}
        self.assertEqual(lwr._dropped_codes(figure_sel, 14), {"G75_INSUFFICIENT_FIGURES": 2, "TOO_FEW_ITEMS": 2})
        self.assertEqual(lwr._dropped_codes(figure_sel, 20), {"G75_INSUFFICIENT_FIGURES": 2, "TOO_FEW_ITEMS": 3, "QUESTION_MISSING": 5})
        for case, requested in ((sel, 12), (sel, 14), (figure_sel, 14), (figure_sel, 20)):
            self.assertEqual(sum(lwr._dropped_codes(case, requested).values()), requested - len(case["questions"]))

    def test_text_questions_leave_before_worded_drawings_and_challenges(self):
        # Four figures allow two other questions: the plain one leaves first, then the later worded drawing.
        questions = [_q(1, figure=True), _q(2, figure=True), _q(3, figure=True), _q(4, figure=True, star=True),
                     _q(5, worded=True), _q(6, star=True), _q(7, worded=True), _q(8)]
        short = lwr._shorter_sheet({"questions": questions}, allow_figures=True, grade=8)
        self.assertEqual([q["intro"] for q in short["questions"]], ["Q1", "Q2", "Q3", "Q4", "Q5", "Q6"])
        self.assertEqual(short["g75Trimmed"], 2)

    def test_no_figure_rule_below_grade_seven_or_without_figures(self):
        questions = [_q(i) for i in range(1, 9)] + [_q(9, star=True), _q(10, star=True)]
        for allow_figures, grade in ((True, 5), (False, 9)):
            short = lwr._shorter_sheet({"questions": questions}, allow_figures=allow_figures, grade=grade)
            self.assertEqual((short["delivered"], short["g75Trimmed"]), (10, 0))

    def test_sheet_still_fails_under_six_questions_or_outside_two_to_four_challenges(self):
        five =[_q(1), _q(2), _q(3), _q(4, star=True), _q(5, star=True)]
        self.assertIsNone(lwr._shorter_sheet({"questions": five}, allow_figures=False, grade=9))
        one_star = [_q(i) for i in range(1, 10)] + [_q(10, star=True)]
        self.assertIsNone(lwr._shorter_sheet({"questions": one_star}, allow_figures=False, grade=9))
        five_stars = [_q(i) for i in range(1, 6)] + [_q(i, star=True) for i in range(6, 11)]
        self.assertIsNone(lwr._shorter_sheet({"questions": five_stars}, allow_figures=False, grade=9))
        # Three figures allow two text questions: five questions are too few.
        few_figures = [_q(1, figure=True), _q(2, figure=True), _q(3, figure=True, star=True)] + [_q(i) for i in range(4, 12)] + [_q(12, star=True)]
        self.assertIsNone(lwr._shorter_sheet({"questions": few_figures}, allow_figures=True, grade=9))
        self.assertIsNone(lwr._shorter_sheet({"questions": []}, allow_figures=False, grade=9))

    def test_failure_line_reports_how_many_questions_passed(self):
        self.assertEqual(remote_worker.failure_detail(None, {"stage": "source", "delivered": 16}, None)["delivered"], 16)
        for bad in (100, -1, "16", True):
            self.assertNotIn("delivered", remote_worker.failure_detail(None, {"stage": "source", "delivered": bad}, None))


# The live g9r:kite run of 4 December 2026, as the render stage saw it after selection:
# 20 questions, 19 drawn, challenges 17-20. Three kites carry fifteen questions, and the
# kite 10/17/16 is also drawn on its own for question 1.
_KITE_DRAWINGS = {**{n: "kite-13-15-24" for n in (2, 3, 6, 9, 12, 19)},
                  **{n: "kite-10-17-16" for n in (4, 7, 10, 13, 18)},
                  **{n: "kite-5-13-8" for n in (5, 11, 14, 20)}}
_KITE_SHAPES = {1: "kite-10-17-16", **_KITE_DRAWINGS}


def _kite_sheet() -> list[dict]:
    questions = []
    for n in range(1, 21):
        q = _q(n, figure=n != 16, star=n >= 17)
        if n != 16:
            q["figure"] = {"kind": "describe", "drawing": _KITE_DRAWINGS.get(n, f"own-{n}"), "shape": _KITE_SHAPES.get(n, f"shape-{n}")}
        questions.append(q)
    return questions


def _figure_gate_manifest(error: str | None, source_findings: tuple[str, ...] = ()) -> dict:
    """A manifest whose G4 gate holds the render failure as fast_gates words it: the last 1,500
    characters of the skill's traceback, whose source line repeats the assertion's head."""
    gates = [{"name": name, "status": "PASS", "errors": []} for name in ("G1_SCOPE_LEVEL_GOAL", "G2_MATH_AND_FINAL_ANSWERS", "G3_HEBREW_AND_RTL")]
    errors = list(source_findings)
    if error:
        g75 = error.startswith("G75")
        source_line = ('    raise AssertionError("G75 (figure variety, level %s): "' if g75
                       else '    raise AssertionError("G76 (variety scales, level %s): %s"')
        errors.append(f'הרינדור נכשל בשלב middle_direct_render: ile "/tmp/middle-7.3.4/gate_variety.py", line 385, in assert_variety_scales\n'
                      f"{source_line}\nAssertionError: {error}")
    gates.append({"name": "G4_TABLES_AND_FIGURES", "status": "FAIL" if errors else "PASS", "errors": errors})
    gates.append({"name": "G5_PDF_DOCX_PARITY", "status": "PASS", "errors": []})
    if errors:
        code = "G75_INSUFFICIENT_FIGURES" if not error or error.startswith("G75") else "G76_FIGURE_VARIETY"
        return {"status": "failed", "automatedChecksPassed": False, "errorCode": code, "gates": gates}
    return {"status": "needs_review", "automatedChecksPassed": True, "gates": gates}


_DOMINANCE_4_OF_10 = ("DOMINANCE: one shape carries 4 of the 10 drawn questions (1, 4, 7, 10) — the cap at this size is 2. "
                      "Those questions may each add their own diagonal or altitude and still be the same object; "
                      "change the SHAPE, not the decoration")
_SCALE_10_ON_3 = ("SCALE: 10 drawn question(s) on 3 object(s) — a sheet this size owes 4 (one per 3 drawn, capped at 8). "
                  "A flat floor of 3 objects is a floor for an 8-question sheet, not for this one")
_REUSE_2_3_6 = ("the same drawing serves questions 2, 3, 6 (cap is 2): draw what each of those questions adds — "
                "a diagonal, an altitude, a midpoint, a new point")


def _fake_figure_render(questions: list[dict]) -> dict:
    """The two render-stage rules, with the messages of the pinned middle-7.3.4 skill."""
    drawn = {n: q["figure"] for n, q in enumerate(questions, 1) if "figure" in q}
    groups: dict[str, list[int]] = {}
    for n, fig in drawn.items():
        groups.setdefault(fig["drawing"], []).append(n)
    over = sorted((g for g in groups.values() if len(g) > 2), key=len, reverse=True)
    if over:
        return _figure_gate_manifest("G75 (figure variety, level a): the same drawing serves %s (cap is 2): draw what each of "
                                     "those questions adds — a diagonal, an altitude, a midpoint, a new point"
                                     % "; ".join("questions " + ", ".join(map(str, g)) for g in over))
    shapes: dict[str, list[int]] = {}
    for n, fig in drawn.items():
        shapes.setdefault(fig["shape"], []).append(n)
    busiest = max(shapes.values(), key=len)
    allowed = max(2, -(-len(drawn) // 5))
    if len(busiest) > allowed:
        return _figure_gate_manifest("G76 (variety scales, level a): DOMINANCE: one shape carries %d of the %d drawn questions (%s) — "
                                     "the cap at this size is %d. Those questions may each add their own diagonal or altitude and "
                                     "still be the same object; change the SHAPE, not the decoration"
                                     % (len(busiest), len(drawn), ", ".join(map(str, busiest)), allowed))
    return _figure_gate_manifest(None)


class FigureRuleSalvageTests(unittest.TestCase):
    """lean_worker_runner: a sheet that fails only on G75 REUSE or G76 DOMINANCE is drawn again without the questions over the cap."""

    def test_reuse_and_dominance_refusals_are_read_from_the_figure_gate(self):
        first = _fake_figure_render(_kite_sheet())
        self.assertEqual(lwr._figure_rule_refusals(first), [
            ("G75_INSUFFICIENT_FIGURES", 2, [2, 3, 6, 9, 12, 19]),
            ("G75_INSUFFICIENT_FIGURES", 2, [4, 7, 10, 13, 18]),
            ("G75_INSUFFICIENT_FIGURES", 2, [5, 11, 14, 20]),
        ])
        dominance = _figure_gate_manifest("G76 (variety scales, level a): DOMINANCE: one shape carries 3 of the 10 drawn questions "
                                          "(1, 3, 9) — the cap at this size is 2. Those questions may each add their own diagonal")
        self.assertEqual(lwr._figure_rule_refusals(dominance), [("G76_FIGURE_VARIETY", 2, [1, 3, 9])])

    def test_other_failures_are_not_salvaged(self):
        scale_only = _figure_gate_manifest("G76 (variety scales, level a): SCALE: 17 drawn question(s) on 4 object(s)")
        self.assertEqual(lwr._figure_rule_refusals(scale_only), [])
        also_parity = _fake_figure_render(_kite_sheet())
        also_parity["gates"][-1] = {"name": "G5_PDF_DOCX_PARITY", "status": "FAIL", "errors": ["LayoutError"]}
        self.assertEqual(lwr._figure_rule_refusals(also_parity), [])
        self.assertEqual(lwr._figure_rule_refusals({"status": "needs_review", "gates": []}), [])

    def test_another_figure_rule_in_the_same_message_is_not_salvaged(self):
        # Codex's review of #856: DOMINANCE together with SCALE on ten questions was shortened
        # to six instead of failing. Only REUSE or DOMINANCE alone is drawn again.
        self.assertEqual(lwr._figure_rule_refusals(_figure_gate_manifest("G76 (variety scales, level a): " + _DOMINANCE_4_OF_10)),
                         [("G76_FIGURE_VARIETY", 2, [1, 4, 7, 10])])
        self.assertEqual(lwr._figure_rule_refusals(_figure_gate_manifest("G75 (figure variety, level a): " + _REUSE_2_3_6)),
                         [("G75_INSUFFICIENT_FIGURES", 2, [2, 3, 6])])
        part = "PART: חלק א׳ (4 drawn, 1 object) — a part that walks one shape through every question is a drill. Give the part a second point set"
        cover = "a figure sheet with drawings on 5 of 10 questions (50%, floor 60%)"
        objects = "9 drawn questions but only 2 object(s) drawn — vary the shapes and the point sets across the parts (floor 3 objects)"
        for message in ("G76 (variety scales, level a): " + _DOMINANCE_4_OF_10 + " | " + _SCALE_10_ON_3,
                        "G76 (variety scales, level a): " + _DOMINANCE_4_OF_10 + " | " + part,
                        "G75 (figure variety, level a): " + _REUSE_2_3_6 + "; " + cover,
                        "G75 (figure variety, level a): " + _REUSE_2_3_6 + "; " + objects,
                        "G75 (figure variety, level a): " + cover):
            self.assertEqual(lwr._figure_rule_refusals(_figure_gate_manifest(message)), [], message)

    def test_a_source_finding_beside_the_render_failure_is_not_salvaged(self):
        manifest = _figure_gate_manifest("G75 (figure variety, level a): " + _REUSE_2_3_6, source_findings=("Q4: a table without a header row",))
        self.assertEqual(lwr._figure_rule_refusals(manifest), [])

    def test_a_combined_figure_failure_is_drawn_once(self):
        # Codex's case: three shapes 4/3/3 on ten drawn questions fail DOMINANCE and SCALE together.
        questions = [_q(i, figure=True) for i in range(1, 8)] + [_q(i, figure=True, star=True) for i in range(8, 11)]
        drawn_with = []
        def render(qs):
            drawn_with.append(len(qs))
            return _figure_gate_manifest("G76 (variety scales, level a): " + _DOMINANCE_4_OF_10 + " | " + _SCALE_10_ON_3)
        sel = {"passed": True, "questions": questions}
        kept, manifest = lwr._render_with_figure_salvage(sel, render, allow_figures=True, grade=9)
        self.assertEqual(drawn_with, [10])
        self.assertIs(kept, sel)
        self.assertFalse(lwr._render_passed(manifest))
        self.assertEqual(manifest["errorCode"], "G76_FIGURE_VARIETY")

    def test_the_kite_sheet_comes_out_with_ten_drawn_and_varied_questions(self):
        drawn_with = []
        varied = []
        def render(questions):
            drawn_with.append([q["intro"] for q in questions])
            return _fake_figure_render(questions)
        sel, manifest = lwr._render_with_figure_salvage({"passed": True, "questions": _kite_sheet()}, render, allow_figures=True,
                                                        grade=9, vary_placement=lambda qs: varied.append(len(qs)))
        self.assertTrue(lwr._render_passed(manifest))
        self.assertEqual([len(q) for q in drawn_with], [20, 11, 10])
        # Two of each kite stay, challenges first; then the kite 10/17/16 is over its cap of two.
        self.assertEqual(drawn_with[1], ["Q1", "Q2", "Q4", "Q5", "Q8", "Q15", "Q16", "Q17", "Q18", "Q19", "Q20"])
        self.assertEqual([q["intro"] for q in sel["questions"]], ["Q1", "Q2", "Q5", "Q8", "Q15", "Q16", "Q17", "Q18", "Q19", "Q20"])
        self.assertEqual(varied, [11, 10])
        self.assertEqual(lwr._dropped_codes(sel, 20), {"G75_INSUFFICIENT_FIGURES": 9, "G76_FIGURE_VARIETY": 1})

    def test_a_sheet_that_would_be_too_short_still_fails(self):
        # One drawing on eight questions: only two may stay, and a sheet is never under six questions.
        questions = [_q(n, figure=True, star=n == 8) for n in range(1, 9)]
        for q in questions:
            q["figure"] = {"kind": "describe", "drawing": "same", "shape": "same"}
        renders = []
        def render(qs):
            renders.append(len(qs))
            return _fake_figure_render(qs)
        sel, manifest = lwr._render_with_figure_salvage({"passed": True, "questions": questions}, render, allow_figures=True, grade=9)
        self.assertFalse(lwr._render_passed(manifest))
        self.assertEqual(renders, [8])
        self.assertEqual(len(sel["questions"]), 8)

    def test_a_passing_sheet_is_drawn_once(self):
        questions = [_q(n, figure=True, star=n > 8) for n in range(1, 11)]
        for n, q in enumerate(questions, 1):
            q["figure"] = {"kind": "describe", "drawing": f"d{n}", "shape": f"s{n}"}
        renders = []
        sel, manifest = lwr._render_with_figure_salvage({"passed": True, "questions": questions},
                                                        lambda qs: renders.append(len(qs)) or _fake_figure_render(qs),
                                                        allow_figures=True, grade=9)
        self.assertTrue(lwr._render_passed(manifest))
        self.assertEqual(renders, [10])
        self.assertNotIn("figureDropped", sel)


# Draw one coordinate plane at compile, then again from its record the way the render
# stage does (general_adapters.MIDDLE_BRIDGE). Run in a fresh interpreter so the pinned
# middle-7.3.4 figkit is the one imported.
_PLANE_RECORD_SCRIPT = r"""
import json, sys
from pathlib import Path
app, mid, work = map(Path, sys.argv[1:4])
fig = json.loads(sys.argv[4])
sys.path[:0] = [str(mid), str(app)]
import general_adapters as ga
(work / "figures").mkdir(parents=True)
drawn_figure = ga._figure(fig, False, 8, work)
svg = drawn_figure[0]
drawn = drawn_figure[2] if len(drawn_figure) > 2 else fig  # until 4 December the record was the source figure
recorded = json.loads((work / "figures" / "q8.json").read_text(encoding="utf-8"))["constructorInput"]
outcome = {"source": [fig["xr"], fig["yr"]], "drawn": [drawn["xr"], drawn["yr"]], "recorded": recorded == drawn}
for name, spec in (("fromRecord", drawn), ("fromSource", fig)):
    (work / "levels.json").write_text(json.dumps([{"questions": [{"fig": svg, "_generalFigure": spec}]}], ensure_ascii=False), encoding="utf-8")
    try:
        exec(compile(ga.MIDDLE_BRIDGE, str(work / "content.py"), "exec"), {"__file__": str(work / "content.py"), "__name__": "content"})
        outcome[name] = "ok"
    except Exception as exc:
        outcome[name] = type(exc).__name__
print(json.dumps(outcome))
"""


class CoordinatePlaneRecordTests(unittest.TestCase):
    def test_render_stage_redraws_the_wider_window_the_compile_drew(self):
        # The live g9r:kite run of 4 December 2026 (questions 8 and 15): vertex A at
        # (0, 4) falls on the y-axis number 4, so the pinned skill refuses the window
        # the model asked for and the compile draws one two units wider. The record
        # used to keep the asked window, the render stage redrew that one and the
        # whole sheet failed with G5_PDF_DOCX_PARITY.
        kite = {
            "kind": "coordinate_plane", "xr": [-5, 5], "yr": [-5, 5], "placement": "wide",
            "points": [{"name": "A", "x": 0, "y": 4}, {"name": "B", "x": 3, "y": 0},
                       {"name": "C", "x": 0, "y": -3}, {"name": "D", "x": -3, "y": 0}],
            "segments": [["A", "B"], ["B", "C"], ["C", "D"], ["D", "A"], ["A", "C"], ["B", "D"]],
        }
        with tempfile.TemporaryDirectory() as tmp:
            mid = Path(tmp) / "middle-7.3.4"
            lwr.install_middle_734_archive(HERE, mid)
            run = subprocess.run(
                [sys.executable, "-B", "-c", _PLANE_RECORD_SCRIPT, str(HERE), str(mid), str(Path(tmp) / "work"), json.dumps(kite)],
                capture_output=True, text=True, timeout=120, env={**os.environ, "MIDDLE_SKILL_PATH": str(mid)},
            )
            self.assertEqual(run.returncode, 0, run.stderr[-1500:])
            outcome = json.loads(run.stdout.strip().splitlines()[-1])
        self.assertEqual(outcome["source"], [[-5, 5], [-5, 5]])  # the source itself is not changed
        self.assertEqual(outcome["drawn"], [[-6, 6], [-6, 6]])
        self.assertTrue(outcome["recorded"])
        self.assertEqual(outcome["fromRecord"], "ok")
        self.assertEqual(outcome["fromSource"], "LayoutError")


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

    def _assert_request_matches_saved(self, sent_obj: dict, saved_obj: dict, msg: str = "") -> None:
        init_clause = " בשדות task.expression ו־task.rhs_expression כתבו כפל במפורש עם '*' (למשל '2*x = 14', '2*(x + 3) = 16', לעולם לא '2x')."
        repair_clause = ", כפל ב־task נכתב במפורש עם '*' ('2*x = 14', '2*(x + 3) = 16')"
        sent_norm = json.loads(json.dumps(sent_obj))
        sent_norm.pop("stream", None)
        sent_norm.pop("stream_options", None)
        sys_txt = sent_norm["messages"][0]["content"]
        self.assertTrue(init_clause in sys_txt or repair_clause in sys_txt or "בכל שאלה לפחות" in sys_txt, msg)
        sent_norm["messages"][0]["content"] = sys_txt.replace(init_clause, "").replace(repair_clause, "")
        self.assertEqual(sent_norm, saved_obj, msg)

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
                    self._assert_request_matches_saved(sent_obj, saved_req, cid)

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
                        self._assert_request_matches_saved(sent_obj, saved_obj, f"Request mismatch in {rel_dir}/{req_name}")
                        total_requests_checked += 1

                    if rel_dir in SHORTER_MULTICALL:
                        printed, requested = SHORTER_MULTICALL[rel_dir]
                        final = [p for p in fake_remote.patches if isinstance(p, dict) and p.get("status") == "needs_review"]
                        self.assertEqual(len(final), 1)
                        result = final[0]["result"]
                        self.assertTrue(all(c["status"] == "PASS" for c in result["checks"]))
                        self.assertEqual((result["salvage"]["printedQuestions"], result["salvage"]["requestedQuestions"]), (printed, requested))
                        self.assertEqual(result["salvage"]["dropped"]["codes"].get("G75_INSUFFICIENT_FIGURES"), 3)
                        self.assertEqual([f["count"] for f in result["reviewFindings"] if f["code"] == "SHORTER_SHEET"], [requested - printed])
                    elif expect_pass:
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

    def _deliver_saved_g3_division(self, raw_reply_bytes: bytes):
        """process_job on a grade 3 division reply asking for 14 questions, with empty corrections;
        returns the job result and the fake opener."""
        cat = load_topic_catalog(HERE / "lean_skill" / "topic_catalog.json")
        rc = load_rc()
        rc_topics = {t["topicId"]: t for t in rc.topics}
        case = next(c for c in rce.BENCHMARK_CASES if c["id"] == "01_g3_division_practice")
        topic = rc_topics[case["topicId"]]
        lesson = dict(rce._build_lesson(cat, case))
        lesson["questionCount"] = 14  # the saved reply holds 12 questions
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
            opener = _SeqFakeOpener([raw_reply_bytes] + [empty_repair] * 4)
            fake_remote = _FakeSupabaseRemote(job_id, owner_id)
            with patch.dict(os.environ, env, clear=False), \
                 patch("provider.build_opener", return_value=opener), \
                 patch.object(socket.socket, "connect", side_effect=AssertionError("Network blocked in 0 NIS test")):
                remote_worker.process_job(fake_remote, job, work_root)
            final = [p for p in fake_remote.patches if isinstance(p, dict) and p.get("status") == "needs_review"]
            self.assertEqual(len(final), 1)
            return final[0]["result"], opener

    @unittest.skipUnless(SAVED_V2816_ROOT.is_dir() and ELEM_105_DIR.is_dir(), "Requires local saved v2816 reply and elementary skill")
    def test_shorter_sheet_is_delivered_with_the_shorter_sheet_teacher_note(self):
        # Noam, 4 December 2026 ("רק 1"): a sheet no longer fails because fewer questions
        # passed than were asked for. Until then this case failed at render with SOURCE_VOLUME.
        raw_reply_bytes = (SAVED_V2816_ROOT / "01_g3_division_practice" / "raw-response.json").read_bytes()
        result, opener = self._deliver_saved_g3_division(raw_reply_bytes)
        self.assertEqual(sorted(a["kind"] for a in result["artifacts"]), ["docx", "pdf"])
        self.assertTrue(all(c["status"] == "PASS" for c in result["checks"]))
        self.assertEqual(result["salvage"]["requestedQuestions"], 14)
        self.assertEqual(result["salvage"]["printedQuestions"], 12)
        self.assertEqual(result["salvage"]["dropped"]["count"], 2)
        self.assertEqual(result["salvage"]["dropped"]["codes"], {"QUESTION_MISSING": 2})
        notes = [f for f in result["reviewFindings"] if f["code"] == "SHORTER_SHEET"]
        self.assertEqual(len(notes), 1)
        self.assertEqual(notes[0]["count"], 2)
        self.assertTrue(notes[0]["note"].startswith("בדף יש פחות שאלות מהמספר שהתבקש"))
        self.assertEqual(len(opener.requests), 1)  # no paid correction call for a shorter sheet

    @unittest.skipUnless(SAVED_V2816_ROOT.is_dir() and ELEM_105_DIR.is_dir(), "Requires local saved v2816 reply and elementary skill")
    def test_refusals_covered_by_extra_questions_are_not_reported_as_dropped(self):
        # Codex's review of #856: 15 questions written for 14, three of them refused, 12 printed.
        # The result said two questions were dropped but gave three reasons.
        raw = json.loads((SAVED_V2816_ROOT / "01_g3_division_practice" / "raw-response.json").read_text(encoding="utf-8"))
        content = json.loads(raw["choices"][0]["message"]["content"])
        two_items = {**content["questions"][0], "items": content["questions"][0]["items"][:2]}  # grade 3 needs three
        content["questions"] += [{**two_items, "slot_id": f"q{n}"} for n in (13, 14, 15)]
        content["reserves"] = []
        raw["choices"][0]["message"]["content"] = json.dumps(content, ensure_ascii=False)
        result, _opener = self._deliver_saved_g3_division(json.dumps(raw, ensure_ascii=False).encode("utf-8"))
        salvage = result["salvage"]
        self.assertEqual((salvage["requestedQuestions"], salvage["printedQuestions"]), (14, 12))
        self.assertEqual(salvage["dropped"], {"count": 2, "codes": {"TOO_FEW_ITEMS": 2}})
        notes = [f for f in result["reviewFindings"] if f["code"] == "SHORTER_SHEET"]
        self.assertEqual([n["count"] for n in notes], [2])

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
                    if path == "/rest/v1/rpc/claim_teacher_generation_job_v2":
                        return [{**self._claimed_job, "delivery_mode": "legacy"}]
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

    def test_implicit_multiplication_normalisation_and_prompt_repair_guidance(self):
        import cloud_author_adapter as caa
        import sympy as sp

        x = sp.Symbol("x")
        cases = [
            ("2x", 2 * x),
            ("-3x + 5", -3 * x + 5),
            ("2(x + 3)", 2 * (x + 3)),
            ("2 (x + 3)", 2 * (x + 3)),
            ("(x + 2)3", (x + 2) * 3),
            ("(x + 1)(x - 1)", (x + 1) * (x - 1)),
            ("x(x + 4)", x * (x + 4)),
            ("2sqrt(9)", sp.Integer(6)),
            ("sqrt(3^2 + 4^2)", sp.Integer(5)),
            ("(2 + 3)(4 + 1)", sp.Integer(25)),
        ]
        for raw_expr, expected in cases:
            with self.subTest(expr=raw_expr):
                self.assertEqual(sp.simplify(caa.safe_eval_math_expr(raw_expr) - expected), 0)

        # Disallowed function calls remain fail-closed.
        for bad_expr in ("f(x)", "sin(x)", "2__x"):
            with self.subTest(bad=bad_expr), self.assertRaises(ValueError):
                caa.safe_eval_math_expr(bad_expr)

        # Elementary variable prohibition in task.expression remains strictly enforced.
        elem_q = {
            "slot_id": "1",
            "is_challenge": False,
            "hebrew_intro": "חשבו את התרגילים.",
            "table": None,
            "figure": None,
            "drawing_from_words": False,
            "items": [
                {"hebrew_prompt": "חשבו.", "math_display": "___ × 4 = 28", "task": {"kind": "evaluate", "expression": "2x", "rhs_expression": None, "figure_operation": None, "figure_point": None, "unit": ""}},
                {"hebrew_prompt": "חשבו.", "math_display": "28 : 4", "task": {"kind": "evaluate", "expression": "28 / 4", "rhs_expression": None, "figure_operation": None, "figure_point": None, "unit": ""}},
                {"hebrew_prompt": "חשבו.", "math_display": "32 : 4", "task": {"kind": "evaluate", "expression": "32 / 4", "rhs_expression": None, "figure_operation": None, "figure_point": None, "unit": ""}},
            ],
        }
        ok_elem, _, errs_elem = caa.validate_v2_question_and_compile_to_v4(
            elem_q, grade=3, eval_fn=caa.safe_eval_math_expr, schema_version="worksheet-cloud-pdf/v2.3"
        )
        self.assertFalse(ok_elem)
        self.assertIn("ITEM_1_ELEMENTARY_VARIABLE_IN_TASK", errs_elem)

        # Prompt & repair guidance explicitly instruct '*' in task.expression.
        cfg = caa.validate_backend_provider("openai", "gpt-6.1-terra", "https://api.openai.com/v1", grade=7)
        req_body = caa.build_cloud_request_body(
            config=cfg,
            lesson={"gradeNumber": 7, "topicId": "g7:equations", "level": "b", "questionCount": 20, "lessonGoal": "practice"},
            extracted_rules={"referenceEdition": "7.3.4-dev", "allowedConcepts": ["משוואות"], "forbiddenConcepts": [], "figurePolicy": {"geometryFiguresAllowed": False}},
        )
        self.assertIn("2*x = 14", req_body["messages"][0]["content"])
        rep_body = caa.build_targeted_repair_request_body(
            config=cfg,
            lesson={"gradeNumber": 7, "topicId": "g7:equations", "level": "b", "questionCount": 20, "lessonGoal": "practice"},
            empty_slots=[1, 2],
            refusals=[{"slot": 1, "round": 0, "codes": ["ITEM_1_MATH_UNSOLVABLE"]}],
        )
        self.assertIn("2*x = 14", rep_body["messages"][0]["content"])
        full_rep_msg = caa._explain_full_sheet_rejection_he(
            [{"slot": 1, "round": 0, "codes": ["ITEM_1_MATH_UNSOLVABLE"]}], grade=7
        )
        self.assertIn("2*x = 14", full_rep_msg)

    @unittest.skipUnless(ELEM_105_DIR.is_dir(), "Requires staged elementary reference skill")
    def test_saved_pr831_implicit_multiplication_reply_passes_g1_to_g5_with_zero_repairs(self):
        cat = load_topic_catalog(HERE / "lean_skill" / "topic_catalog.json")
        rc = load_rc()
        rc_topics = {t["topicId"]: t for t in rc.topics}
        topic = rc_topics["g7:equations"]
        case = next(c for c in rce.BENCHMARK_CASES if c["topicId"] == "g7:equations")
        lesson = dict(rce._build_lesson(cat, case))
        lesson["lessonBoundary"] = {
            "version": 1,
            "kind": "curriculum_scope",
            "curriculumSha256": rc.sha256,
            "conceptIds": [f"g7:equations#{i}" for i in range(len(topic["concepts"]))],
        }
        synthetic_questions = []
        for q_idx in range(1, 21):
            is_chal = q_idx >= 18
            base = q_idx + 1
            if is_chal:
                items = [
                    {"hebrew_prompt": "פתרו.", "math_display": f"2(x + {base}) = {2 * (base + 3)}", "task": {"kind": "solve_linear", "expression": f"2(x + {base}) = {2 * (base + 3)}", "rhs_expression": None, "figure_operation": None, "figure_point": None, "unit": ""}},
                    {"hebrew_prompt": "פתרו.", "math_display": f"3(x - {base}) = x + {base + 6}", "task": {"kind": "solve_linear", "expression": f"3(x - {base}) = x + {base + 6}", "rhs_expression": None, "figure_operation": None, "figure_point": None, "unit": ""}},
                    {"hebrew_prompt": "פתרו.", "math_display": f"(x + {base})3 = {3 * (base + 4)}", "task": {"kind": "solve_linear", "expression": f"(x + {base})3 = {3 * (base + 4)}", "rhs_expression": None, "figure_operation": None, "figure_point": None, "unit": ""}},
                ]
            else:
                items = [
                    {"hebrew_prompt": "פתרו.", "math_display": f"{base}x = {base * 5}", "task": {"kind": "solve_linear", "expression": f"{base}x = {base * 5}", "rhs_expression": None, "figure_operation": None, "figure_point": None, "unit": ""}},
                    {"hebrew_prompt": "פתרו.", "math_display": f"2x + {base} = {2 * 7 + base}", "task": {"kind": "solve_linear", "expression": f"2x + {base} = {2 * 7 + base}", "rhs_expression": None, "figure_operation": None, "figure_point": None, "unit": ""}},
                    {"hebrew_prompt": "פתרו.", "math_display": f"4x - {base} = 2x + {12 - base}", "task": {"kind": "solve_linear", "expression": f"4x - {base} = 2x + {12 - base}", "rhs_expression": None, "figure_operation": None, "figure_point": None, "unit": ""}},
                ]
            synthetic_questions.append({
                "slot_id": str(q_idx),
                "is_challenge": is_chal,
                "hebrew_intro": "פתרו את המשוואות.",
                "table": None,
                "figure": None,
                "drawing_from_words": False,
                "items": items,
            })
        payloads = [("synthetic_implicit_mul", {
            "schema_version": "worksheet-cloud-pdf/v2.3",
            "title": "דף תרגול: משוואות ממעלה ראשונה",
            "rule_hebrew": "מבצעים אותה פעולה בשני אגפי המשוואה ובודקים בהצבה.",
            "questions": synthetic_questions,
            "reserves": [],
        })]
        pr831_reply3 = EXP_ROOT / "claude-worker-deploy-f39daf86" / "pr831-runs" / "reply3-1.json"
        if pr831_reply3.is_file():
            payloads.append(("pr831_reply3_1", json.loads(pr831_reply3.read_text(encoding="utf-8"))))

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
            for idx, (label, v2_obj) in enumerate(payloads, start=950):
                with self.subTest(case=label):
                    envelope = {
                        "id": f"chatcmpl-{label}",
                        "model": "gpt-6.1-terra",
                        "choices": [{"finish_reason": "stop", "message": {"content": json.dumps(v2_obj, ensure_ascii=False)}}],
                        "usage": {"prompt_tokens": 2617, "completion_tokens": 5745, "total_tokens": 8362},
                    }
                    # Single reply only: any repair attempt raises AssertionError in _SeqFakeOpener!
                    opener = _SeqFakeOpener([json.dumps(envelope, ensure_ascii=False).encode("utf-8")])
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
                    with patch.dict(os.environ, env, clear=False), \
                         patch("provider.build_opener", return_value=opener), \
                         patch.object(socket.socket, "connect", side_effect=AssertionError("Network blocked in 0 NIS test")):
                        remote_worker.process_job(fake_remote, job, work_root)
                    self.assertEqual(len(opener.requests), 1)
                    final_patch = fake_remote.patches[-1]
                    self.assertEqual(final_patch["status"], "needs_review")
                    res = final_patch["result"]
                    self.assertIs(res["automatedChecksPassed"], True)
                    self.assertEqual([c["status"] for c in res["checks"]], ["PASS"] * 5)
                    self.assertEqual(len(fake_remote.uploads), 2)


if __name__ == "__main__":
    unittest.main()
