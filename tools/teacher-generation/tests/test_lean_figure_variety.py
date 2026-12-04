"""Offline unit tests for render-exact G75 + G76 figure variety checks inside cloud_author_adapter."""
from __future__ import annotations

from copy import deepcopy
import json
import os
from pathlib import Path
import sys
import unittest

HERE = Path(__file__).resolve().parents[1]
MIDDLE_DIR = Path(
    os.environ.get("LEAN_MIDDLE_SKILL_PATH")
    or "/Users/noamdoron/agy-site/staged-reference-skills/middle-7.3.4/hebrew-math-worksheet-v5"
)
for _p in (str(HERE), str(HERE / "lean_skill" / "scripts"), str(MIDDLE_DIR)):
    if _p not in sys.path:
        sys.path.insert(0, _p)

import cloud_author_adapter as caa
import emit_html as E
import gate_variety as GV


KITE_TRIPLES = (
    (10, 17, 16),  # half BD = 8 -> AM=6, CM=15
    (13, 15, 24),  # half BD = 12 -> AM=5, CM=9
    (5, 13, 8),    # half BD = 4 -> AM=3, CM=sqrt(153)
    (10, 13, 12),  # half BD = 6 -> AM=8, CM=sqrt(133)
    (15, 20, 24),  # half BD = 12 -> AM=9, CM=16
    (17, 25, 30),  # half BD = 15 -> AM=8, CM=20
    (10, 20, 12),  # half BD = 6 -> AM=8, CM=sqrt(364)
    (25, 29, 40),  # half BD = 20 -> AM=15, CM=21
    (13, 20, 24),  # half BD = 12 -> AM=5, CM=16
    (17, 17, 16),  # half BD = 8 -> AM=15, CM=15 (Wait: rhombus-like kite; use distinct sides below)
)

DISTINCT_KITE_TRIPLES = (
    (10, 17, 16),
    (13, 15, 24),
    (5, 13, 8),
    (10, 13, 12),
    (13, 20, 24),
    (17, 25, 30),
    (26, 30, 48),
    (10, 26, 16),
    (8, 17, 12),
    (9, 15, 12),
    (12, 20, 18),
    (6, 14, 10),
)


def _make_kite_v23_q(
    slot: int,
    *,
    ab: int,
    bc: int,
    bd: int,
    rotate: int = 0,
    placement: str = "wide",
    is_challenge: bool = False,
) -> dict:
    return {
        "slot_id": f"Q{slot}",
        "is_challenge": is_challenge,
        "hebrew_intro": f"בדלתון ABCD האלכסון הראשי הוא AC. אורך הצלע AB הוא {ab} ס״מ, אורך הצלע BC הוא {bc} ס״מ ואורך האלכסון BD הוא {bd} ס״מ.",
        "table": None,
        "figure": {
            "kind": "describe",
            "description": f"דלתון ABCD; אלכסונים; M מפגש האלכסונים; AB = {ab}; BC = {bc}; BD = {bd}",
            "rotate": rotate,
            "placement": placement,
        },
        "drawing_from_words": False,
        "items": [
            {
                "hebrew_prompt": "חשבו את אורך הקטע BM.",
                "math_display": "",
                "unit_hebrew": "ס״מ",
                "task": {"kind": "evaluate", "expression": f"{bd} / 2"},
            },
            {
                "hebrew_prompt": "חשבו את היקף הדלתון.",
                "math_display": "",
                "unit_hebrew": "ס״מ",
                "task": {"kind": "evaluate", "expression": f"2 * ({ab} + {bc})"},
            },
            {
                "hebrew_prompt": "חשבו את אורך האלכסון AC.",
                "math_display": "",
                "unit_hebrew": "ס״מ",
                "task": {
                    "kind": "evaluate",
                    "expression": f"sqrt({ab}^2 - ({bd}/2)^2) + sqrt({bc}^2 - ({bd}/2)^2)",
                },
            },
        ],
    }


def _make_plane_v23_q(slot: int, *, top_y: int, right_x: int, bottom_y: int) -> dict:
    xr = [-max(5, right_x + 2), max(5, right_x + 2)]
    yr = [min(-5, bottom_y - 2), max(6, top_y + 2)]
    return {
        "slot_id": f"Q{slot}",
        "is_challenge": False,
        "hebrew_intro": "בסרטוט דלתון ABCD במערכת הצירים, האלכסון הראשי AC מונח על ציר ה־y והאלכסון המשני BD מונח על ציר ה־x.",
        "table": None,
        "figure": {
            "kind": "coordinate_plane",
            "xr": xr,
            "yr": yr,
            "points": [
                {"name": "A", "x": 0, "y": top_y},
                {"name": "B", "x": right_x, "y": 0},
                {"name": "C", "x": 0, "y": bottom_y},
                {"name": "D", "x": -right_x, "y": 0},
            ],
            "segments": [["A", "B"], ["B", "C"], ["C", "D"], ["D", "A"], ["A", "C"], ["B", "D"]],
            "placement": "wide",
        },
        "drawing_from_words": False,
        "items": [
            {
                "hebrew_prompt": "חשבו את אורך האלכסון AC.",
                "math_display": "",
                "unit_hebrew": "ס״מ",
                "task": {"kind": "evaluate", "expression": f"{top_y} - ({bottom_y})"},
            },
            {
                "hebrew_prompt": "חשבו את אורך האלכסון BD.",
                "math_display": "",
                "unit_hebrew": "ס״מ",
                "task": {"kind": "evaluate", "expression": f"2 * {right_x}"},
            },
            {
                "hebrew_prompt": "חשבו את שטח הדלתון.",
                "math_display": "",
                "unit_hebrew": "סמ״ר",
                "task": {"kind": "evaluate", "expression": f"(({top_y} - ({bottom_y})) * (2 * {right_x})) / 2"},
            },
        ],
    }


def _kite_topic_meta() -> dict:
    return {"topicId": "g9r:kite", "title": "דלתון", "domain": "גיאומטרי", "gradeNumber": 9}


def _assert_render_gates_pass(questions: list[dict]) -> None:
    level_qs = []
    for i, q in enumerate(questions, 1):
        svg = caa._render_middle_figure_svg(q["figure"]) if "figure" in q else None
        level_qs.append({"n": i, "fig": svg, "items": []})
    L = {"key": "a", "title": "דלתון", "figure_sheet": True, "questions": level_qs}
    E.assert_figure_variety(L)
    GV.assert_variety_scales(L, verbose=False)


class LeanFigureVarietyTests(unittest.TestCase):
    def _build_repetitive_20q_kite_draft(self) -> dict:
        # Mirror our live kite failure: 3 kite triples repeated 6/6/5 times + 3 coordinate planes.
        qs = []
        triples_cycle = [
            (10, 17, 16),  # Q1
            (13, 15, 24),  # Q2
            (13, 15, 24),  # Q3
            (10, 17, 16),  # Q4
            (5, 13, 8),    # Q5
            (13, 15, 24),  # Q6
            (10, 17, 16),  # Q7
            None,          # Q8 -> plane
            (13, 15, 24),  # Q9
            (10, 17, 16),  # Q10
            (5, 13, 8),    # Q11
            (13, 15, 24),  # Q12
            (10, 17, 16),  # Q13
            (5, 13, 8),    # Q14
            None,          # Q15 -> plane
            (5, 13, 8),    # Q16
            None,          # Q17 -> plane
            (10, 17, 16),  # Q18
            (13, 15, 24),  # Q19
            (5, 13, 8),    # Q20
        ]
        planes = {
            8: (4, 3, -3),
            15: (4, 3, -2),
            17: (6, 4, -2),
        }
        for i in range(1, 21):
            if i in planes:
                t, r, b = planes[i]
                qs.append(_make_plane_v23_q(i, top_y=t, right_x=r, bottom_y=b))
            else:
                ab, bc, bd = triples_cycle[i - 1]
                qs.append(
                    _make_kite_v23_q(
                        i,
                        ab=ab,
                        bc=bc,
                        bd=bd,
                        rotate=0,
                        placement="side" if i == 1 else "wide",
                        is_challenge=(i >= 18),
                    )
                )
        return {
            "schema_version": "worksheet-cloud-pdf/v2.3",
            "title": "דף תרגול: דלתון (כיתה ט׳)",
            "rule_hebrew": "בדלתון שני זוגות של צלעות סמוכות שוות והאלכסון הראשי מאונך למשני וחוצה אותו.",
            "questions": qs,
            "reserves": [],
        }

    def test_detects_g75_reuse_g76_dominance_and_scale_and_repairs_to_pass(self) -> None:
        raw = self._build_repetitive_20q_kite_draft()
        repair_calls: list[dict] = []

        def _repair_cb(*, empty_slots: list[int], refusals: list[dict]) -> dict:
            repair_calls.append({"empty_slots": list(empty_slots), "refusals": deepcopy(refusals)})
            patches = {}
            rotations = [15, -15, 30, -30, 45, -45, 90, -90, 20, -20, 10, -10]
            # Assign unique (triple, rotate) pairs across all requested slots so G75 reuse + G76 dominance/scale pass.
            pool = DISTINCT_KITE_TRIPLES[3:]
            for k, slot_num in enumerate(empty_slots):
                ab, bc, bd = pool[k % len(pool)]
                rot = rotations[(k + (k // len(pool)) * 3) % len(rotations)]
                patches[f"Q{slot_num}"] = _make_kite_v23_q(
                    slot_num,
                    ab=ab,
                    bc=bc,
                    bd=bd,
                    rotate=rot,
                    placement="side" if k % 2 == 0 else "wide",
                    is_challenge=(slot_num >= 18),
                )
            return patches

        sel = caa.select_with_reserves_and_repairs(
            raw,
            grade=9,
            requested_count=20,
            eval_fn=caa.safe_eval_math_expr,
            repair_slot_fn=_repair_cb,
            max_calls=3,
            allow_figures=True,
            topic_meta=_kite_topic_meta(),
        )
        self.assertTrue(sel["passed"])
        self.assertEqual(sel["delivered"], 20)
        self.assertGreaterEqual(len(repair_calls), 1)
        first_ref = next(
            r for r in repair_calls[0]["refusals"]
            if isinstance(r, dict) and any("G75_FIGURE_REUSE" in str(c) or "G76_DOMINANCE" in str(c) for c in r.get("codes", []))
        )
        self.assertTrue(first_ref.get("avoidFigureDescriptions"))
        self.assertTrue(first_ref.get("figureRequiredSlots"))
        self.assertTrue(sel["figureVariety"]["passed"], msg=str(sel["figureVariety"]))
        _assert_render_gates_pass(sel["questions"])

    def test_zero_cost_reserve_swap_uses_fresh_figure_family(self) -> None:
        raw = self._build_repetitive_20q_kite_draft()
        # Give 10+ distinct reserves? Give 1 reserve with a fresh kite triple and verify it replaces a duplicate at 0 repair cost.
        raw["reserves"] = [
            _make_kite_v23_q(21, ab=13, bc=20, bd=24, rotate=25, placement="side", is_challenge=False),
        ]
        repair_calls: list[list[int]] = []

        def _repair_cb(*, empty_slots: list[int], refusals: list[dict]) -> dict:
            repair_calls.append(list(empty_slots))
            patches = {}
            pool = DISTINCT_KITE_TRIPLES[4:]
            for k, slot_num in enumerate(empty_slots):
                ab, bc, bd = pool[k % len(pool)]
                rot = (15 + 11 * k) if k % 2 == 0 else -(15 + 11 * k)
                patches[f"Q{slot_num}"] = _make_kite_v23_q(
                    slot_num, ab=ab, bc=bc, bd=bd, rotate=rot,
                    placement="side" if k % 2 == 0 else "wide", is_challenge=(slot_num >= 18),
                )
            return patches

        sel = caa.select_with_reserves_and_repairs(
            raw,
            grade=9,
            requested_count=20,
            eval_fn=caa.safe_eval_math_expr,
            repair_slot_fn=_repair_cb,
            max_calls=3,
            allow_figures=True,
            topic_meta=_kite_topic_meta(),
        )
        self.assertEqual(sel["replacedFromReserves"], 1)
        self.assertTrue(sel["passed"])
        self.assertTrue(sel["figureVariety"]["passed"])
        self.assertIn("AB = 13; BC = 20; BD = 24", json.dumps(sel["questions"], ensure_ascii=False))

    def test_variety_repair_missing_figure_never_strips_existing_figure(self) -> None:
        raw = self._build_repetitive_20q_kite_draft()

        def _bad_repair_cb(*, empty_slots: list[int], refusals: list[dict]) -> dict:
            # Return a text-only question (figure=None) for the first requested slot: must be rejected, preserving original figure!
            s0 = empty_slots[0]
            return {
                f"Q{s0}": {
                    "slot_id": f"Q{s0}",
                    "is_challenge": False,
                    "hebrew_intro": "בדלתון ABCD האלכסון הראשי הוא AC, אורך AB הוא 10 ס״מ ואורך BC הוא 17 ס״מ.",
                    "table": None,
                    "figure": None,
                    "drawing_from_words": True,
                    "items": [
                        {"hebrew_prompt": "חשבו את היקף הדלתון.", "math_display": "", "unit_hebrew": "ס״מ", "task": {"kind": "evaluate", "expression": "2*(10+17)"}},
                        {"hebrew_prompt": "חשבו את סכום AB ו־BC.", "math_display": "", "unit_hebrew": "ס״מ", "task": {"kind": "evaluate", "expression": "10+17"}},
                        {"hebrew_prompt": "חשבו את הפרש BC ו־AB.", "math_display": "", "unit_hebrew": "ס״מ", "task": {"kind": "evaluate", "expression": "17-10"}},
                    ],
                }
            }

        sel = caa.select_with_reserves_and_repairs(
            raw,
            grade=9,
            requested_count=20,
            eval_fn=caa.safe_eval_math_expr,
            repair_slot_fn=_bad_repair_cb,
            max_calls=2,
            allow_figures=True,
            topic_meta=_kite_topic_meta(),
        )
        # No hard failure gate, and ALL 20 slots kept their figures (no geometry question stripped of figure).
        self.assertTrue(sel["passed"])
        self.assertEqual(sum(1 for q in sel["questions"] if "figure" in q), 20)
        self.assertTrue(
            any("G75_REPAIR_STILL_MISSING_FIGURE" in (r.get("codes") or []) for r in sel["refusals"] if isinstance(r, dict))
        )

    def test_no_new_hard_rejection_gate_when_repair_unavailable(self) -> None:
        raw = self._build_repetitive_20q_kite_draft()
        sel = caa.select_with_reserves_and_repairs(
            raw,
            grade=9,
            requested_count=20,
            eval_fn=caa.safe_eval_math_expr,
            repair_slot_fn=None,
            max_calls=1,
            allow_figures=True,
            topic_meta=_kite_topic_meta(),
        )
        self.assertTrue(sel["passed"])
        self.assertEqual(sel["delivered"], 20)
        self.assertFalse(sel["figureVariety"]["passed"])
        self.assertTrue(sel["figureVariety"]["reasonCodes"])

    def test_prompts_include_rotate_variety_and_avoid_descriptions(self) -> None:
        cfg = caa.validate_backend_provider("openai", "gpt-6.1-terra", "https://api.openai.com/v1", grade=9)
        lesson = {
            "version": 3,
            "gradeNumber": 9,
            "topicId": "g9r:kite",
            "level": "a",
            "lessonGoal": "practice",
            "lastLesson": "דלתון",
            "alreadyLearned": [],
            "minutes": 45,
            "questionCount": 20,
            "explicitShortSheet": False,
        }
        rules = {
            "allowedConcepts": ["דלתון"],
            "forbiddenConcepts": [],
            "figurePolicy": {"geometryFiguresAllowed": True},
        }
        body = caa.build_cloud_request_body(config=cfg, lesson=lesson, extracted_rules=rules)
        user_txt = body["messages"][1]["content"]
        self.assertIn("rotate", user_txt)
        self.assertIn("גיוון סרטוטים", user_txt)

        rep_body = caa.build_targeted_repair_request_body(
            config=cfg,
            lesson=lesson,
            empty_slots=[3, 6],
            refusals=[
                {
                    "slot": 0,
                    "codes": ["G75_FIGURE_REUSE:6_cap_2", "G76_DOMINANCE:6_of_19_cap_4"],
                    "replaceSlots": [3, 6],
                    "figureRequiredSlots": ["Q3", "Q6"],
                    "avoidFigureDescriptions": ["דלתון ABCD; אלכסונים; M מפגש האלכסונים; AB = 13; BC = 15; BD = 24"],
                }
            ],
            allow_figures=True,
        )
        rep_sys = rep_body["messages"][0]["content"]
        rep_user = json.loads(rep_body["messages"][1]["content"])
        self.assertIn("avoidFigureDescriptions", rep_sys)
        self.assertIn("rotate", rep_sys)
        self.assertEqual(
            rep_user["avoidFigureDescriptions"],
            ["דלתון ABCD; אלכסונים; M מפגש האלכסונים; AB = 13; BC = 15; BD = 24"],
        )

    def test_richness_guide_examples_compile_with_describe_across_all_topics(self) -> None:
        topic_ids = (
            "g9r:kite",
            "g9m:kite_and_isosceles",
            "g9r:parallelogram",
            "g9m:parallels_and_parallelogram",
            "g9r:rectangle",
            "g9r:rhombus",
            "g9r:square",
            "g9m:trapezoid",
            "g8:triangle_parts",
            "g7:areas",
            "g9r:right_triangle_median",
        )
        checked = 0
        for tid in topic_ids:
            guide = caa._build_geometry_figure_richness_guide(tid)
            self.assertIsNotNone(guide, msg=tid)
            examples = guide.get("verifiedExamples") or []
            self.assertGreaterEqual(len(examples), 4, msg=tid)
            for desc in examples:
                svg = caa._render_middle_figure_svg({"kind": "describe", "description": desc, "rotate": 0, "placement": "wide"})
                self.assertIn("<svg", svg or "", msg=f"{tid}: {desc}")
                checked += 1
        self.assertGreaterEqual(checked, 40)

    def test_richness_guide_attached_only_to_non_pyth20_middle_planar_geometry(self) -> None:
        cfg = caa.validate_backend_provider("openai", "gpt-6.1-terra", "https://api.openai.com/v1", grade=9)
        base = {
            "version": 3,
            "gradeNumber": 9,
            "level": "a",
            "lessonGoal": "practice",
            "lastLesson": "",
            "alreadyLearned": [],
            "minutes": 45,
            "questionCount": 20,
            "explicitShortSheet": False,
        }
        geo_rules = {"allowedConcepts": [], "forbiddenConcepts": [], "figurePolicy": {"geometryFiguresAllowed": True}}
        no_fig_rules = {"allowedConcepts": [], "forbiddenConcepts": [], "figurePolicy": {"geometryFiguresAllowed": False}}

        for tid in ("g9r:kite", "g9r:parallelogram", "g9m:trapezoid", "g8:triangle_parts"):
            body = caa.build_cloud_request_body(config=cfg, lesson={**base, "topicId": tid}, extracted_rules=geo_rules)
            user_obj = json.loads(body["messages"][1]["content"])
            self.assertIn("figureRichnessGuide", user_obj["topicRules"], msg=tid)

        for skipped_tid in ("g8:pythagoras", "g8:cylinder_cone", "g8:pythagoras_3d"):
            g = 8
            body = caa.build_cloud_request_body(
                config=cfg,
                lesson={**base, "gradeNumber": g, "topicId": skipped_tid},
                extracted_rules=geo_rules,
            )
            user_obj = json.loads(body["messages"][1]["content"])
            self.assertNotIn("figureRichnessGuide", user_obj["topicRules"], msg=skipped_tid)

        alg_body = caa.build_cloud_request_body(
            config=cfg,
            lesson={**base, "topicId": "g9r:quad_func_and_eq"},
            extracted_rules=no_fig_rules,
        )
        self.assertNotIn("figureRichnessGuide", json.loads(alg_body["messages"][1]["content"])["topicRules"])

    def test_g78_narrow_side_describe_auto_promotes_to_wide(self) -> None:
        crowded = {
            "kind": "describe",
            "description": "מקבילית ABCD; אלכסונים; M מפגש האלכסונים; BD = 20; ∠A = 84°",
            "rotate": 45,
            "placement": "side",
        }
        fig, errs = caa._normalize_and_validate_figure(crowded)
        self.assertEqual(errs, [])
        self.assertIsNotNone(fig)
        self.assertEqual(fig["placement"], "wide")
        svg = caa._render_middle_figure_svg(fig)
        self.assertIsNotNone(svg)
        GV.assert_one_plane_look({"key": "a", "title": "מקבילית", "figure_sheet": True, "questions": [{"n": 1, "fig": svg, "items": []}]}, verbose=False)

        compact = {
            "kind": "describe",
            "description": "משולש ישר־זווית ABC; AB = 12; AC = 5",
            "rotate": 0,
            "placement": "side",
        }
        c_fig, c_errs = caa._normalize_and_validate_figure(compact)
        self.assertEqual(c_errs, [])
        self.assertIsNotNone(c_fig)
        self.assertEqual(c_fig["placement"], "side")

    def test_stage2_all_catalog_geometry_examples_curriculum_safe_and_adapter_identical(self) -> None:
        import general_adapters as ga

        cat = json.loads((HERE / "lean_skill" / "topic_catalog.json").read_text(encoding="utf-8"))
        topics = cat["topics"]
        if isinstance(topics, dict):
            topics = list(topics.values())
        checked = 0
        for t in topics:
            if int(t.get("gradeNumber") or 0) < 7 or t.get("domain") != "גיאומטרי":
                continue
            tid = t["topicId"]
            guide = caa._build_geometry_figure_richness_guide(tid, forbidden_concepts=t.get("forbiddenConcepts"))
            if guide is None:
                continue
            for desc in guide["verifiedExamples"]:
                self.assertNotIn("מעגל", desc, msg=f"{tid}: forbidden circle")
                if tid.startswith("g9m:"):
                    self.assertNotIn("טרפז שווה־שוקיים", desc, msg=tid)
                    if "ישר־זווית" in desc:
                        self.assertNotIn("תיכון", desc, msg=tid)
                fig, errs = caa._normalize_and_validate_figure(
                    {"kind": "describe", "description": desc, "rotate": 0, "placement": "wide"}
                )
                self.assertEqual(errs, [], msg=f"{tid}: {desc} -> {errs}")
                svg_caa = caa._render_middle_figure_svg(fig)
                svg_ga = ga._build_describe_svg(desc, seed=0, rotate=0, size=230.0)
                self.assertEqual(svg_caa, svg_ga, msg=f"{tid}: parity mismatch on {desc}")
                GV.assert_one_plane_look(
                    {"key": "a", "title": "", "figure_sheet": True, "questions": [{"n": 1, "fig": svg_caa, "items": []}]},
                    verbose=False,
                )
                checked += 1
        self.assertGreaterEqual(checked, 60)

    def test_stage2_constructive_clause_types_and_refusals(self) -> None:
        constructive_cases = [
            "מלבן ABCD; AB = 16; BC = 12; E אמצע AB; F אמצע BC; G אמצע CD; H אמצע DA; קטע EF; קטע FG; קטע GH; קטע HE",
            "דלתון ABCD; אלכסונים; M מפגש האלכסונים; AB = 10; BC = 17; BD = 16; E על MC; קטע BE; קטע DE",
            "משולש ABC; AB = 14; AC = 11; BC = 12; D על AC; קטע BD; המשך BC עד E",
            "טרפז שווה־שוקיים ABCD; AB = 18; CD = 9; AD = 9; CE מקביל ל־DA עד AB",
        ]
        for desc in constructive_cases:
            fig, errs = caa._normalize_and_validate_figure(
                {"kind": "describe", "description": desc, "rotate": 15, "placement": "wide"}
            )
            self.assertEqual(errs, [], msg=f"{desc} -> {errs}")
            svg = caa._render_middle_figure_svg(fig)
            self.assertIn("<svg", svg or "")

        bad_fig, bad_errs = caa._normalize_and_validate_figure(
            {"kind": "describe", "description": "מלבן ABCD; AB = 12; BC = 6; קטע AZ", "rotate": 0, "placement": "wide"}
        )
        self.assertIsNone(bad_fig)
        self.assertTrue(any("DESCRIBE_REFUSED" in e and "אינה מוגדרת" in e for e in bad_errs), msg=str(bad_errs))

    def test_shape_family_key_distinguishes_aspect_ratios_and_collapses_scale_and_rotation(self) -> None:
        caa._ensure_middle_skill_on_path()
        import gate_variety as GV
        import general_adapters as ga

        r_12_5 = {"kind": "shape", "shape": "rectangle", "parameters": {"w": 12, "h": 5}, "names": "ABCD", "rotate": 0}
        r_24_10 = {"kind": "shape", "shape": "rectangle", "parameters": {"w": 24, "h": 10}, "names": "EFGH", "rotate": 15}
        r_5_12 = {"kind": "shape", "shape": "rectangle", "parameters": {"w": 5, "h": 12}, "names": "KLMN", "rotate": 90}
        r_24_7 = {"kind": "shape", "shape": "rectangle", "parameters": {"w": 24, "h": 7}, "names": "PQRS", "rotate": 0}
        r_20_15 = {"kind": "shape", "shape": "rectangle", "parameters": {"w": 20, "h": 15}, "names": "TUVW", "rotate": 0}

        svgs = {}
        fams = {}
        for name, spec in (("12x5", r_12_5), ("24x10", r_24_10), ("5x12", r_5_12), ("24x7", r_24_7), ("20x15", r_20_15)):
            svg_caa = caa._render_middle_figure_svg(spec)
            svg_ga = ga._build_shape_svg(spec)
            self.assertIsNotNone(svg_caa)
            self.assertEqual(svg_caa, svg_ga, msg=name)
            svgs[name] = svg_caa
            fams[name] = GV.figure_family_plus(svg_caa)

        self.assertEqual(fams["12x5"], fams["24x10"])
        self.assertEqual(fams["12x5"], fams["5x12"])
        self.assertEqual(len({fams["12x5"], fams["24x7"], fams["20x15"]}), 3)


if __name__ == "__main__":
    unittest.main()
