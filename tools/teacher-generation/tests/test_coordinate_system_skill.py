"""Offline tests for coordinate-system skill support, exact operations, schema, and G75-G78 variety."""
from __future__ import annotations

from copy import deepcopy
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest

HERE = Path(__file__).resolve().parents[1]
ROOT = HERE.parents[1]
_raw_elem = Path(
    os.environ.get("ELEMENTARY_SKILL_PATH")
    or "/Users/noamdoron/agy-site/staged-reference-skills/elementary-1.0.5/hebrew-math-worksheet-elementary"
)
ELEM_DIR = _raw_elem if (_raw_elem / "SKILL.md").is_file() else (_raw_elem / "hebrew-math-worksheet-elementary")
MIDDLE_DIR = Path(
    os.environ.get("LEAN_MIDDLE_SKILL_PATH")
    or "/Users/noamdoron/agy-site/staged-reference-skills/middle-7.3.4/hebrew-math-worksheet-v5"
)
PIN = "57adca1891cbc2ef333709a6adee18045da23035f9e981f091673d2f8547527b"
PROJECTION = HERE / "generation-curriculum.json"

for _p in (str(HERE), str(HERE / "lean_skill" / "scripts"), str(MIDDLE_DIR)):
    if _p not in sys.path:
        sys.path.insert(0, _p)

import catalog_registry
import cloud_author_adapter as caa
import compact_authoring
import fast_gates
import general_adapters
import general_geometry
import general_source
import rule_extractor
from curriculum_scope import load_curriculum_scope, validate_curriculum_scope
from notation_normalizer import normalize_wire_draft


def _coord_q(
    slot: int,
    *,
    intro: str,
    figure: dict | None,
    items: list[dict],
    drawing_from_words: bool = False,
    table: dict | None = None,
    is_challenge: bool = False,
) -> dict:
    return {
        "slot_id": f"Q{slot}",
        "is_challenge": is_challenge,
        "hebrew_intro": intro,
        "table": table,
        "figure": figure,
        "drawing_from_words": drawing_from_words,
        "items": items,
    }


def _fig_item(prompt: str, op: str, point: str | None = None, unit: str = "") -> dict:
    return {
        "hebrew_prompt": prompt,
        "math_display": "",
        "task": {
            "kind": "figure_measure",
            "expression": "",
            "rhs_expression": None,
            "figure_operation": op,
            "figure_point": point,
            "unit": unit,
        },
    }


def _eval_item(prompt: str, expr: str, math_display: str = "", unit: str = "") -> dict:
    return {
        "hebrew_prompt": prompt,
        "math_display": math_display,
        "task": {
            "kind": "evaluate",
            "expression": expr,
            "rhs_expression": None,
            "figure_operation": None,
            "figure_point": None,
            "unit": unit,
        },
    }


def _cmp_item(prompt: str, left: str, right: str, math_display: str) -> dict:
    return {
        "hebrew_prompt": prompt,
        "math_display": math_display,
        "task": {
            "kind": "compare",
            "expression": left,
            "rhs_expression": right,
            "figure_operation": None,
            "figure_point": None,
            "unit": "",
        },
    }


def _solve_item(prompt: str, lhs: str, rhs: str, math_display: str, unit: str = "") -> dict:
    return {
        "hebrew_prompt": prompt,
        "math_display": math_display,
        "task": {
            "kind": "solve_linear",
            "expression": lhs,
            "rhs_expression": rhs,
            "figure_operation": None,
            "figure_point": None,
            "unit": unit,
        },
    }


class CoordinateSystemSkillTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.catalog = catalog_registry.load_topic_catalog(HERE / "lean_skill" / "topic_catalog.json")
        cls.scope_catalog = load_curriculum_scope(PROJECTION, PIN)

    def test_rule_extractor_enables_coordinate_plane_only_on_coordinate_topics(self) -> None:
        for tid in ("g7:coordinate_system", "g7:points_on_graph"):
            entry = self.catalog["byId"][tid]
            rules = rule_extractor.extract_relevant_rules(
                grade_number=7,
                topic_entry=entry,
                level="b",
                lesson_goal="practice",
                elementary_skill_dir=ELEM_DIR,
                middle_skill_dir=MIDDLE_DIR,
            )
            self.assertTrue(rules["figurePolicy"]["geometryFiguresAllowed"], msg=tid)
            self.assertTrue(rules["figurePolicy"]["coordinatePlaneOnly"], msg=tid)

        for tid in ("g7:equations", "g9m:graph_reading", "ב25"):
            entry = self.catalog["byId"][tid]
            rules = rule_extractor.extract_relevant_rules(
                grade_number=int(entry["gradeNumber"]),
                topic_entry=entry,
                level="b",
                lesson_goal="practice",
                elementary_skill_dir=ELEM_DIR,
                middle_skill_dir=MIDDLE_DIR,
            )
            self.assertFalse(rules["figurePolicy"]["geometryFiguresAllowed"], msg=tid)
            if "coordinatePlaneOnly" in rules["figurePolicy"]:
                self.assertFalse(rules["figurePolicy"]["coordinatePlaneOnly"], msg=tid)

    def test_new_figure_operations_solve_and_render(self) -> None:
        fig = {
            "kind": "coordinate_plane",
            "xr": [-6, 6],
            "yr": [-6, 6],
            "points": [
                {"name": "A", "x": 3, "y": 4},
                {"name": "B", "x": -3, "y": 4},
                {"name": "C", "x": -2, "y": -5},
                {"name": "D", "x": 5, "y": -1},
                {"name": "E", "x": 0, "y": 0},
                {"name": "F", "x": 4, "y": 0},
                {"name": "G", "x": 0, "y": -3},
            ],
            "segments": [],
        }

        coords = general_geometry.solve_figure_task(fig, "coordinates", "B")
        self.assertEqual(coords["result"]["type"], "coordinate_pair")
        self.assertEqual(general_adapters._answer_text(coords, "", 7), "$(−3, 4)$")

        expected_quads = {
            "A": "רביע א׳",
            "B": "רביע ב׳",
            "C": "רביע ג׳",
            "D": "רביע ד׳",
            "E": "ראשית הצירים",
            "F": "ציר ה־$x$",
            "G": "ציר ה־$y$",
        }
        for pt, want_text in expected_quads.items():
            qres = general_geometry.solve_figure_task(fig, "quadrant", pt)
            self.assertEqual(general_adapters._answer_text(qres, "", 7), want_text)

        dx_res = general_geometry.solve_figure_task(fig, "distance_x_axis", "C")
        self.assertEqual(dx_res["result"]["value"]["numerator"], 5)
        dy_res = general_geometry.solve_figure_task(fig, "distance_y_axis", "B")
        self.assertEqual(dy_res["result"]["value"]["numerator"], 3)

    def test_request_body_uses_coordinate_only_schema_and_slot_plan(self) -> None:
        cfg = caa.validate_backend_provider("openai", "gpt-5-mini", "https://api.openai.com/v1", grade=7)
        for tid in ("g7:coordinate_system", "g7:points_on_graph"):
            entry = self.catalog["byId"][tid]
            rules = rule_extractor.extract_relevant_rules(
                grade_number=7,
                topic_entry=entry,
                level="b",
                lesson_goal="practice",
                elementary_skill_dir=ELEM_DIR,
                middle_skill_dir=MIDDLE_DIR,
            )
            lesson = {
                "version": 3,
                "gradeNumber": 7,
                "topicId": tid,
                "level": "b",
                "lessonGoal": "practice",
                "lastLesson": "למדנו מערכת צירים, ארבעת הרביעים, וסימון וקריאה של נקודות בכל הרביעים.",
                "alreadyLearned": [],
                "minutes": 45,
                "questionCount": 20,
                "explicitShortSheet": False,
            }
            body = caa.build_cloud_request_body(config=cfg, lesson=lesson, extracted_rules=rules)
            schema = body["response_format"]["json_schema"]["schema"]
            q_props = schema["properties"]["questions"]["items"]["properties"]
            fig_kinds = {
                kind_val
                for opt in q_props["figure"]["anyOf"]
                if "properties" in opt
                for kind_val in (opt["properties"]["kind"].get("enum") or [opt["properties"]["kind"].get("const")])
                if kind_val
            }
            self.assertEqual(fig_kinds, {"coordinate_plane"})
            fig_ops = q_props["items"]["items"]["properties"]["task"]["properties"]["figure_operation"]["anyOf"][0]["enum"]
            for op in ("coordinates", "quadrant", "distance_x_axis", "distance_y_axis"):
                self.assertIn(op, fig_ops)
            for shape_only in ("area", "perimeter", "diameter", "side_count"):
                self.assertNotIn(shape_only, fig_ops)

            user_obj = json.loads(body["messages"][1]["content"])
            self.assertIn("coordinateSystemSlotPlan", user_obj["topicRules"])
            slot_txt = json.dumps(user_obj["topicRules"]["coordinateSystemSlotPlan"], ensure_ascii=False)
            if tid == "g7:points_on_graph":
                self.assertIn("ברביע הראשון", slot_txt)
            else:
                self.assertIn("בארבעה רביעים", slot_txt)

    def test_v2_and_fast_gates_reject_euclidean_shape_on_coordinate_system(self) -> None:
        entry = self.catalog["byId"]["g7:coordinate_system"]
        bad_q = _coord_q(
            1,
            intro="נתון מלבן ABCD שאורכי צלעותיו הם 4 ס״מ ו־3 ס״מ.",
            figure={"kind": "shape", "shape": "rectangle", "w": 4, "h": 3, "a": None, "b": None, "c": None, "d1": None, "d2": None, "dx": None, "r": None, "angle": None, "names": "ABCD", "rotate": 0},
            items=[
                _eval_item("חשבו את ההיקף.", "2*(4+3)"),
                _eval_item("חשבו את השטח.", "4*3"),
                _eval_item("חשבו את ההפרש.", "4-3"),
            ],
        )
        ok, _comp, errs = caa.validate_v2_question_and_compile_to_v4(
            bad_q, grade=7, eval_fn=caa.safe_eval_math_expr, allow_figures=True, topic_meta=entry
        )
        self.assertFalse(ok)
        self.assertIn("FORBIDDEN_NON_COORD_FIGURE", errs)

    def test_diverse_20q_coordinate_system_end_to_end_passes_all_gates(self) -> None:
        entry = self.catalog["byId"]["g7:coordinate_system"]
        rules = rule_extractor.extract_relevant_rules(
            grade_number=7,
            topic_entry=entry,
            level="b",
            lesson_goal="practice",
            elementary_skill_dir=ELEM_DIR,
            middle_skill_dir=MIDDLE_DIR,
        )
        lesson = {
            "version": 3,
            "gradeNumber": 7,
            "topicId": "g7:coordinate_system",
            "level": "b",
            "lessonGoal": "practice",
            "lastLesson": "למדנו מערכת צירים, ארבעת הרביעים, וסימון וקריאה של נקודות בכל הרביעים.",
            "alreadyLearned": [],
            "minutes": 45,
            "questionCount": 20,
            "explicitShortSheet": False,
            "lessonBoundary": {
                "version": 1,
                "kind": "curriculum_scope",
                "curriculumSha256": PIN,
                "conceptIds": [f"g7:coordinate_system#{i}" for i in range(3)],
            },
        }

        questions = [
            # Q1 (side): Family 1 - point reading across quadrants
            _coord_q(
                1,
                intro="לפניכם מערכת צירים ובה מסומנות שלוש נקודות.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-5, 5],
                    "yr": [-4, 5],
                    "points": [{"name": "A", "x": 3, "y": 4}, {"name": "B", "x": -4, "y": 2}, {"name": "C", "x": -2, "y": -3}],
                    "segments": [],
                    "placement": "side",
                },
                items=[
                    _fig_item("רשמו את שיעורי הנקודה A.", "coordinates", "A"),
                    _fig_item("מצאו את שיעור ה־x של הנקודה B.", "x_coordinate", "B"),
                    _fig_item("מצאו את שיעור ה־y של הנקודה C.", "y_coordinate", "C"),
                ],
            ),
            # Q2 (wide): Family 1 - points on axes and origin
            _coord_q(
                2,
                intro="בסרטוט מערכת הצירים מסומנות נקודות על הצירים ובאחד הרביעים.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-6, 6],
                    "yr": [-5, 5],
                    "points": [{"name": "D", "x": 5, "y": 0}, {"name": "E", "x": 0, "y": -4}, {"name": "F", "x": 0, "y": 0}, {"name": "G", "x": 2, "y": -3}],
                    "segments": [],
                    "placement": "wide",
                },
                items=[
                    _fig_item("רשמו את שיעורי הנקודה D.", "coordinates", "D"),
                    _fig_item("רשמו את שיעורי הנקודה E.", "coordinates", "E"),
                    _fig_item("מהו מיקום הנקודה F במערכת הצירים?", "quadrant", "F"),
                ],
            ),
            # Q3 (side): Family 1 - four quadrants reading
            _coord_q(
                3,
                intro="קראו ממערכת הצירים את הנתונים של הנקודות המסומנות.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-7, 5],
                    "yr": [-6, 4],
                    "points": [{"name": "H", "x": -6, "y": 3}, {"name": "K", "x": 4, "y": -5}, {"name": "M", "x": -1, "y": 1}],
                    "segments": [],
                    "placement": "side",
                },
                items=[
                    _fig_item("מהם שיעורי הנקודה H?", "coordinates", "H"),
                    _fig_item("מהם שיעורי הנקודה K?", "coordinates", "K"),
                    _fig_item("מהו שיעור ה־y של הנקודה M?", "y_coordinate", "M"),
                ],
            ),
            # Q4 (wide): Family 2 - quadrant / axis classification
            _coord_q(
                4,
                intro="קבעו עבור כל נקודה במערכת הצירים באיזה רביע היא נמצאת או על איזה ציר היא מונחת.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-5, 6],
                    "yr": [-6, 4],
                    "points": [{"name": "P", "x": -3, "y": 2}, {"name": "Q", "x": -4, "y": -5}, {"name": "R", "x": 0, "y": 3}],
                    "segments": [],
                    "placement": "wide",
                },
                items=[
                    _fig_item("היכן נמצאת הנקודה P?", "quadrant", "P"),
                    _fig_item("היכן נמצאת הנקודה Q?", "quadrant", "Q"),
                    _fig_item("על איזה ציר מונחת הנקודה R?", "quadrant", "R"),
                ],
            ),
            # Q5 (side): Family 2 - distances to x and y axes
            _coord_q(
                5,
                intro="לפניכם נקודות המסומנות במערכת הצירים.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-6, 6],
                    "yr": [-5, 5],
                    "points": [{"name": "A", "x": -5, "y": 2}, {"name": "B", "x": 4, "y": -4}, {"name": "C", "x": 1, "y": 3}],
                    "segments": [],
                    "placement": "side",
                },
                items=[
                    _fig_item("מהו המרחק של הנקודה A מציר ה־y?", "distance_y_axis", "A", "יחידות"),
                    _fig_item("מהו המרחק של הנקודה B מציר ה־x?", "distance_x_axis", "B", "יחידות"),
                    _cmp_item("השוו בין מרחק הנקודה A מציר ה־y למרחק הנקודה B מציר ה־x.", "5", "4", "5 ___ 4"),
                ],
            ),
            # Q6 (wide): Family 2 - maximum / minimum y & quadrant mix
            _coord_q(
                6,
                intro="במערכת הצירים מתואר גובהן של נקודות תצפית שונות.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-4, 7],
                    "yr": [-5, 7],
                    "points": [{"name": "S", "x": 6, "y": -2}, {"name": "T", "x": 2, "y": 6}, {"name": "U", "x": -3, "y": -4}],
                    "segments": [],
                    "placement": "wide",
                },
                items=[
                    _fig_item("מצאו את שיעור ה־y המרבי מבין הנקודות.", "maximum", None),
                    _fig_item("מצאו את שיעור ה־y המזערי מבין הנקודות.", "minimum", None),
                    _fig_item("באיזה רביע נמצאת הנקודה S?", "quadrant", "S"),
                ],
            ),
            # Q7 (side): Family 3 - translations from plotted points
            _coord_q(
                7,
                intro="הנקודות הנתונות במערכת הצירים עוברות הזזות מקבילות לצירים.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-5, 5],
                    "yr": [-5, 5],
                    "points": [{"name": "A", "x": -2, "y": 3}, {"name": "B", "x": 4, "y": -1}],
                    "segments": [],
                    "placement": "side",
                },
                items=[
                    _eval_item("מזיזים את הנקודה A ימינה ב־5 יחידות. מהו שיעור ה־x החדש?", "-2 + 5"),
                    _eval_item("מזיזים את הנקודה A מטה ב־7 יחידות. מהו שיעור ה־y החדש?", "3 - 7"),
                    _eval_item("מזיזים את הנקודה B שמאלה ב־6 יחידות. מהו שיעור ה־x החדש?", "4 - 6"),
                ],
            ),
            # Q8 (wide): Family 3 - reflections across axes and origin (no figure needed or word-based)
            _coord_q(
                8,
                intro="מבצעים שיקוף של נקודות במערכת הצירים.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-6, 6],
                    "yr": [-6, 6],
                    "points": [{"name": "K", "x": 3, "y": -5}, {"name": "L", "x": -4, "y": 2}],
                    "segments": [],
                    "placement": "wide",
                },
                items=[
                    _eval_item("משקפים את הנקודה K ביחס לציר ה־x. מהו שיעור ה־y החדש?", "0 - (-5)"),
                    _eval_item("משקפים את הנקודה K ביחס לציר ה־y. מהו שיעור ה־x החדש?", "0 - 3"),
                    _eval_item("חשבו את סכום השיעורים של הנקודה L.", "-4 + 2"),
                ],
            ),
            # Q9 (drawing_from_words=true): Family 3 - student plots shifts from words (satisfies G83 words_share=3..5 for level b)
            _coord_q(
                9,
                intro="סרטטו מערכת צירים, סמנו נקודה בשיעור x השווה ל־3 ובשיעור y השווה ל־4, וסמנו גם את מיקומיה החדשים לאחר ההזזות.",
                figure=None,
                drawing_from_words=True,
                items=[
                    _eval_item("אם מזיזים את הנקודה ימינה ב־8 יחידות, מה יהיה שיעור ה־x החדש?", "3 + 8"),
                    _eval_item("אם מזיזים את הנקודה מעלה ב־6 יחידות, מה יהיה שיעור ה־y החדש?", "4 + 6"),
                    _eval_item("לאחר הזזה שמאלה ב־5 יחידות מן המצב ההתחלתי, מה יהיה שיעור ה־x?", "3 - 5"),
                ],
            ),
            # Q10 (wide): Family 4 - horizontal segment length across quadrants
            _coord_q(
                10,
                intro="בסרטוט שלפניכם מסומנים שני קטעים אופקיים במערכת הצירים.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-6, 7],
                    "yr": [-4, 6],
                    "points": [{"name": "A", "x": -5, "y": 3}, {"name": "B", "x": 4, "y": 3}, {"name": "C", "x": -2, "y": -2}, {"name": "D", "x": 6, "y": -2}],
                    "segments": [["A", "B"], ["C", "D"]],
                    "placement": "wide",
                },
                items=[
                    _eval_item("חשבו את אורך הקטע AB.", "4 - (-5)", "", "יחידות"),
                    _eval_item("חשבו את אורך הקטע CD.", "6 - (-2)", "", "יחידות"),
                    _cmp_item("השוו בין אורך הקטע AB לאורך הקטע CD.", "4 - (-5)", "6 - (-2)", "9 ___ 8"),
                ],
            ),
            # Q11 (side): Family 4 - vertical segment lengths across x-axis
            _coord_q(
                11,
                intro="במערכת הצירים מסומנים שני קטעים אנכיים המקבילים לציר ה־y.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-4, 6],
                    "yr": [-6, 6],
                    "points": [{"name": "E", "x": 2, "y": 5}, {"name": "F", "x": 2, "y": -3}, {"name": "G", "x": -3, "y": 4}, {"name": "H", "x": -3, "y": -5}],
                    "segments": [["E", "F"], ["G", "H"]],
                    "placement": "side",
                },
                items=[
                    _eval_item("חשבו את אורך הקטע EF.", "5 - (-3)", "", "יחידות"),
                    _eval_item("חשבו את אורך הקטע GH.", "4 - (-5)", "", "יחידות"),
                    _eval_item("מהו ההפרש בין אורך הקטע GH לאורך הקטע EF?", "(4 - (-5)) - (5 - (-3))", "", "יחידות"),
                ],
            ),
            # Q12 (wide): Family 4 - L-shaped Manhattan path
            _coord_q(
                12,
                intro="מסלול הולך מהנקודה A אל הנקודה B ומשם אל הנקודה C במקביל לצירים.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-5, 6],
                    "yr": [-4, 6],
                    "points": [{"name": "A", "x": -4, "y": 1}, {"name": "B", "x": 3, "y": 1}, {"name": "C", "x": 3, "y": 5}],
                    "segments": [["A", "B"], ["B", "C"]],
                    "placement": "wide",
                },
                items=[
                    _eval_item("חשבו את אורך הקטע AB.", "3 - (-4)", "", "יחידות"),
                    _eval_item("חשבו את אורך הקטע BC.", "5 - 1", "", "יחידות"),
                    _eval_item("חשבו את האורך הכולל של המסלול מ־A ל־C דרך B.", "(3 - (-4)) + (5 - 1)", "", "יחידות"),
                ],
            ),
            # Q13 (wide): Family 5 - axis-aligned rectangle in coordinate plane
            _coord_q(
                13,
                intro="המרובע ABCD מסורטט במערכת הצירים וצלעותיו מקבילות לצירים.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-5, 6],
                    "yr": [-4, 5],
                    "points": [
                        {"name": "A", "x": -3, "y": -2},
                        {"name": "B", "x": 4, "y": -2},
                        {"name": "C", "x": 4, "y": 3},
                        {"name": "D", "x": -3, "y": 3},
                    ],
                    "segments": [["A", "B"], ["B", "C"], ["C", "D"], ["D", "A"]],
                    "placement": "wide",
                },
                items=[
                    _eval_item("חשבו את אורך הצלע AB.", "4 - (-3)", "", "יחידות"),
                    _eval_item("חשבו את אורך הצלע BC.", "3 - (-2)", "", "יחידות"),
                    _eval_item("חשבו את היקף המלבן ABCD.", "2 * ((4 - (-3)) + (3 - (-2)))", "", "יחידות"),
                ],
            ),
            # Q14 (wide): Family 5 - axis-aligned square
            _coord_q(
                14,
                intro="במערכת הצירים מסורטט ריבוע PQRS שצלעותיו מקבילות לצירים.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-6, 4],
                    "yr": [-2, 8],
                    "points": [
                        {"name": "P", "x": -4, "y": 1},
                        {"name": "Q", "x": 2, "y": 1},
                        {"name": "R", "x": 2, "y": 7},
                        {"name": "S", "x": -4, "y": 7},
                    ],
                    "segments": [["P", "Q"], ["Q", "R"], ["R", "S"], ["S", "P"]],
                    "placement": "wide",
                },
                items=[
                    _eval_item("חשבו את אורך צלע הריבוע.", "2 - (-4)", "", "יחידות"),
                    _eval_item("חשבו את היקף הריבוע.", "4 * (2 - (-4))", "", "יחידות"),
                    _eval_item("חשבו את שטח הריבוע.", "(2 - (-4)) * (2 - (-4))", "", "יח״ר"),
                ],
            ),
            # Q15 (table): Family 6 - summary table of shifts/lengths (no single-cell lookup)
            _coord_q(
                15,
                intro="בטבלה שלפניכם מוצגים שיעורי ההתחלה של נקודות לפני הזזה ימינה ב־3 יחידות ומעלה ב־2 יחידות.",
                figure=None,
                table={
                    "head": ["נקודה", "שיעור ה־x", "שיעור ה־y"],
                    "rows": [["A", "2", "5"], ["B", "4", "1"], ["C", "6", "7"]],
                },
                items=[
                    _eval_item("מהו שיעור ה־x החדש של הנקודה A לאחר ההזזה?", "2 + 3"),
                    _eval_item("מהו שיעור ה־y החדש של הנקודה B לאחר ההזזה?", "1 + 2"),
                    _eval_item("חשבו את סכום שיעורי ה־x ההתחלתיים של שלוש הנקודות בטבלה.", "2 + 4 + 6"),
                ],
            ),
            # Q16 (drawing_from_words=true): Family 6 - student plots a rectangle
            _coord_q(
                16,
                intro="סרטטו מערכת צירים וסמנו את הקודקודים של מלבן שרוחבו מן המספר 2 עד המספר 8 על ציר ה־x וגובהו מן המספר 1 עד המספר 5 על ציר ה־y.",
                figure=None,
                drawing_from_words=True,
                items=[
                    _eval_item("חשבו את אורך הצלע האופקית של המלבן שסרטטתם.", "8 - 2", "", "יחידות"),
                    _eval_item("חשבו את אורך הצלע האנכית של המלבן שסרטטתם.", "5 - 1", "", "יחידות"),
                    _eval_item("חשבו את שטח המלבן שסרטטתם.", "(8 - 2) * (5 - 1)", "", "יח״ר"),
                ],
            ),
            # Q17 (side): Family 5 - axis-aligned right triangle area (vertical & horizontal legs)
            _coord_q(
                17,
                intro="במערכת הצירים מסורטט משולש ישר־זווית ABC שניצביו מקבילים לצירים.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-2, 8],
                    "yr": [-2, 7],
                    "points": [
                        {"name": "A", "x": 1, "y": 1},
                        {"name": "B", "x": 7, "y": 1},
                        {"name": "C", "x": 1, "y": 5},
                    ],
                    "segments": [["A", "B"], ["A", "C"], ["B", "C"]],
                    "placement": "side",
                },
                items=[
                    _eval_item("חשבו את אורך הניצב האופקי AB.", "7 - 1", "", "יחידות"),
                    _eval_item("חשבו את אורך הניצב האנכי AC.", "5 - 1", "", "יחידות"),
                    _eval_item("חשבו את שטח המשולש ABC.", "((7 - 1) * (5 - 1)) / 2", "", "יח״ר"),
                ],
            ),
            # Q18 (drawing_from_words=true, star=true): Challenge 1 - student plots & calculates path across quadrants
            _coord_q(
                18,
                intro="סרטטו מערכת צירים וסמנו עליה מסלול מלבני מהנקודה המתחילה בשיעור x השווה ל־1 ובשיעור y השווה ל־2, העוברת 6 יחידות ימינה ואחר כך 5 יחידות מעלה.",
                figure=None,
                drawing_from_words=True,
                is_challenge=True,
                items=[
                    _eval_item("מהו שיעור ה־x של הנקודה הסופית בסרטוט שלכם?", "1 + 6"),
                    _eval_item("מהו שיעור ה־y של הנקודה הסופית בסרטוט שלכם?", "2 + 5"),
                    _eval_item("מהו שטח המלבן שהמסלול יוצר יחד עם הקטע החוזר?", "6 * 5", "", "יח״ר"),
                ],
            ),
            # Q19 (wide, star=true): Challenge 2 - missing vertex / area puzzle on grid
            _coord_q(
                19,
                intro="בסרטוט מוצגות שלוש נקודות המשלימות מלבן KLMN שצלעותיו מקבילות לצירים (K, L ו־M מופיעות).",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-6, 6],
                    "yr": [-5, 6],
                    "points": [
                        {"name": "K", "x": -5, "y": -2},
                        {"name": "L", "x": 3, "y": -2},
                        {"name": "M", "x": 3, "y": 4},
                    ],
                    "segments": [["K", "L"], ["L", "M"]],
                    "placement": "wide",
                },
                is_challenge=True,
                items=[
                    _fig_item("באיזה רביע נמצאת הנקודה M?", "quadrant", "M"),
                    _eval_item("חשבו את היקף המלבן KLMN.", "2 * ((3 - (-5)) + (4 - (-2)))", "", "יחידות"),
                    _eval_item("חשבו את שטח המלבן KLMN.", "(3 - (-5)) * (4 - (-2))", "", "יח״ר"),
                ],
            ),
            # Q20 (wide, star=true): Challenge 3 - solve_linear for unknown coordinate on coordinate plane
            _coord_q(
                20,
                intro="הקטע AB במערכת הצירים מקביל לציר ה־x. אורך הקטע AB מהנקודה A המתחילה בשיעור 2 של ציר ה־x שווה ל־7 יחידות לכיוון ימין.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-4, 10],
                    "yr": [-3, 5],
                    "points": [{"name": "A", "x": 2, "y": 3}, {"name": "P", "x": -3, "y": -1}],
                    "segments": [],
                    "placement": "wide",
                },
                is_challenge=True,
                items=[
                    _solve_item("פתרו את המשוואה כדי למצוא את שיעור ה־x של הנקודה B.", "x - 2", "7", "x - 2 = 7"),
                    _fig_item("באיזה רביע נמצאת הנקודה P?", "quadrant", "P"),
                    _eval_item("מהו הפרש מרחקי הנקודה P מהצירים (בשיעור חיובי)?", "3 - 1", "", "יחידות"),
                ],
            ),
        ]

        reserves = [
            _coord_q(
                21,
                intro="קראו את נתוני הנקודות מהמערכת.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-5, 5],
                    "yr": [-5, 5],
                    "points": [{"name": "X", "x": -1, "y": -4}, {"name": "Y", "x": 2, "y": 3}],
                    "segments": [],
                    "placement": "side",
                },
                items=[
                    _fig_item("מצאו את שיעורי הנקודה X.", "coordinates", "X"),
                    _fig_item("מצאו את הרביע של הנקודה Y.", "quadrant", "Y"),
                    _fig_item("מצאו את מרחק X מציר ה־x.", "distance_x_axis", "X", "יחידות"),
                ],
            ),
            _coord_q(
                22,
                intro="מצאו אורכים והיקף ממערכת הצירים.",
                figure={
                    "kind": "coordinate_plane",
                    "xr": [-4, 6],
                    "yr": [-4, 6],
                    "points": [{"name": "M", "x": -2, "y": 1}, {"name": "N", "x": 4, "y": 1}],
                    "segments": [["M", "N"]],
                    "placement": "wide",
                },
                is_challenge=True,
                items=[
                    _eval_item("חשבו את אורך MN.", "4 - (-2)"),
                    _eval_item("חשבו הזזה ב־3 יחידות ימינה.", "4 + 3"),
                    _fig_item("מהו המרחק של M מציר ה־y?", "distance_y_axis", "M"),
                ],
            ),
        ]

        raw_v2 = {
            "schema_version": "worksheet-cloud-pdf/v2.3",
            "title": "מערכת צירים והרחבתה — דף עבודה מגוון",
            "rule_hebrew": "במערכת צירים הנקודה נרשמת כזוג סדור ששיעורו הראשון על ציר ה־x ושיעורו השני על ציר ה־y.",
            "questions": questions,
            "reserves": reserves,
        }

        sel = caa.select_with_reserves_and_repairs(
            raw_v2,
            grade=7,
            requested_count=20,
            eval_fn=caa.safe_eval_math_expr,
            repair_slot_fn=None,
            max_calls=1,
            allow_figures=True,
            topic_meta=entry,
        )
        self.assertTrue(sel["passed"], msg=sel.get("refusals"))
        self.assertEqual(sel["delivered"], 20)
        self.assertEqual(sel["refusals"], [])
        self.assertTrue(sel["figureVariety"]["passed"], msg=sel["figureVariety"])

        # Compile through compact_authoring -> validate_source -> compile_source -> fast_gates + middle-7.3.4
        v4_wire = {
            "version": 4,
            "title": raw_v2["title"],
            "rule": raw_v2["rule_hebrew"],
            "sections": [
                {
                    "title": "תרגול מגוון במערכת הצירים",
                    "conceptIds": [f"g7:coordinate_system#{i}" for i in range(3)],
                    "questions": [{k: v for k, v in q.items()} for q in sel["questions"]],
                }
            ],
        }
        for q in v4_wire["sections"][0]["questions"]:
            for it in q["items"]:
                it.pop("_verifiedAnswer", None)

        norm = normalize_wire_draft(v4_wire, 7)
        expanded = compact_authoring.expand_source(norm, 7, fraction_notation=False)
        scope = validate_curriculum_scope(self.scope_catalog, 7, "g7:coordinate_system", lesson["lessonBoundary"])
        checked = general_source.validate_source(lesson, expanded, scope, provider=True)

        gate_results, findings = fast_gates.check_pre_render_gates(
            lesson=lesson,
            source=checked["source"],
            evidence=checked["evidence"],
            scope=scope,
            rules=rules,
            generator_repo_dir=HERE,
        )
        for g in gate_results:
            self.assertEqual(g["status"], "PASS", msg=f"{g['name']}: {g['errors']} findings={findings}")

        with tempfile.TemporaryDirectory() as tmpdir:
            compiled = general_adapters.compile_source(
                lesson, checked, scope, str(MIDDLE_DIR), tmpdir
            )
            self.assertEqual(compiled["skill"], "middle")
            levels_data = json.loads((Path(tmpdir) / "levels.json").read_text(encoding="utf-8"))
            self.assertEqual(len(levels_data), 1)
            lvl = levels_data[0]
            self.assertTrue(lvl.get("figure_topic"))
            answers_txt = json.dumps(lvl["answers"], ensure_ascii=False)
            self.assertIn("רביע א׳", answers_txt)
            self.assertIn("רביע ד׳", answers_txt)
            self.assertIn("ראשית הצירים", answers_txt)
            self.assertIn("ציר ה־$y$", answers_txt)
            self.assertIn("$(3, 4)$", answers_txt)
            self.assertIn("$(−6, 3)$", answers_txt)

            # Verify G75 / G76 / G77(G83) / G78 directly using pinned middle-7.3.4 gates
            import emit_html as E
            import gate_variety as GV

            level_qs = []
            svgs = []
            for i, (sel_q, lvl_q) in enumerate(zip(sel["questions"], lvl["questions"]), 1):
                svg = caa._render_middle_figure_svg(sel_q["figure"]) if isinstance(sel_q.get("figure"), dict) else None
                if svg:
                    svgs.append(svg)
                q_row = {
                    "n": i,
                    "intro": lvl_q.get("intro", ""),
                    "fig": svg,
                    "items": [(it["label"], it["text"], it["space"]) for it in lvl_q.get("items", [])],
                }
                if lvl_q.get("table"):
                    q_row["table"] = lvl_q["table"]
                level_qs.append(q_row)
            self.assertGreaterEqual(len(svgs), 12)
            gate_level = {
                "key": lvl["key"],
                "title": lvl["title"],
                "figure_sheet": True,
                "figure_topic": lvl.get("figure_topic", True),
                "curriculum": lvl.get("curriculum", {}),
                "words_share": {int(k): v for k, v in (lvl.get("words_share") or {}).items()},
                "questions": level_qs,
            }
            E.assert_figure_variety(gate_level)
            GV.assert_variety_scales(gate_level, verbose=False)
            GV.assert_visual_density(gate_level, verbose=False)
            GV.assert_one_plane_look(gate_level, verbose=False)
            placements = {(q["figure"].get("placement") or "side") for q in sel["questions"] if "figure" in q}
            self.assertEqual(placements, {"side", "wide"})


if __name__ == "__main__":
    unittest.main()
