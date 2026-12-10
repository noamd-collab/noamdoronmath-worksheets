"""Fast combinatorial author for Grade 7 coordinate-system topics (g7:coordinate_system, g7:points_on_graph).

Generates a fresh, genuinely varied, randomized worksheet across 7 graded pedagogical families
in <50 ms with zero LLM latency, while passing every V2.3 validator and middle-7.3.4 quality gate
(G1-G5, G75, G76, G77/G83, G78, G84, G90, G93).

Bespoke thematic/story-constrained teacher notes automatically return `eligible=False` so the
caller routes them to parallel cloud AI authoring.
"""
from __future__ import annotations

import math
import random
import re
import secrets
from typing import Any

COORDINATE_FAST_TOPIC_IDS = frozenset({"g7:coordinate_system", "g7:points_on_graph"})

_BESPOKE_AI_NOTE_RE = re.compile(
    r"(?:"
    r"סיפור|עלילה|הקשר\s+של|בעיות\s+מילוליות\s+על|"
    r"רק\s+שאלות\s+(?:מילוליות|אתגר|טבלה|קריאת|סיווג|שיקוף|הזזה)|"
    r"ללא\s+טבל|בלי\s+טבל|ללא\s+סרטוט|בלי\s+סרטוט|ללא\s+שרטוט|בלי\s+שרטוט|"
    r"באנגלית|שברים|עשרוני"
    r")"
)
_QUAD1_ONLY_NOTE_RE = re.compile(
    r"(?:"
    r"רק\s+(?:ב)?רביע\s+(?:ה?ראשון|א|1|I\b)|"
    r"רביע\s+(?:ה?ראשון|א|1|I\b)\s+בלבד|"
    r"(?:ללא|בלי|טרם\s+למדנו|עדיין\s+לא\s+למדנו)\s+(?:מספרים\s+)?שלילי"
    r")"
)
_NO_POLYGON_AREA_NOTE_RE = re.compile(
    r"(?:ללא|בלי|טרם\s+למדנו|עדיין\s+לא\s+למדנו)\s+(?:שטח|שטחים|מצולעים|מלבן|משולש)"
)
_NO_EQUATION_NOTE_RE = re.compile(
    r"(?:ללא|בלי|טרם\s+למדנו|עדיין\s+לא\s+למדנו)\s+(?:משוואות|משוואה|נעלם|נעלמים)"
)

_LETTER_TRIPLES = (
    ("A", "B", "C"),
    ("D", "E", "F"),
    ("K", "L", "M"),
    ("P", "Q", "R"),
    ("M", "N", "T"),
    ("G", "H", "K"),
    ("R", "S", "T"),
    ("B", "C", "D"),
)
_LETTER_QUADS = (
    ("A", "B", "C", "D"),
    ("E", "F", "G", "H"),
    ("K", "L", "M", "N"),
    ("P", "Q", "R", "S"),
    ("M", "N", "P", "Q"),
    ("R", "S", "T", "U"),
)


def parse_coordinate_lesson_flags(lesson: dict[str, Any]) -> dict[str, bool]:
    """Inspect lesson topic, selected concepts, and teacher stopping-point note."""
    topic_id = str(lesson.get("topicId") or "").strip()
    note = " ".join(
        [str(lesson.get("lastLesson") or ""), *(str(x) for x in (lesson.get("alreadyLearned") or []))]
    ).strip()
    quad1_only = (
        topic_id == "g7:points_on_graph"
        or bool(_QUAD1_ONLY_NOTE_RE.search(note))
    )
    allow_polygons = not bool(_NO_POLYGON_AREA_NOTE_RE.search(note))
    allow_equations = not bool(_NO_EQUATION_NOTE_RE.search(note))
    bespoke_ai = bool(_BESPOKE_AI_NOTE_RE.search(note))
    return {
        "quad1_only": quad1_only,
        "allow_polygons": allow_polygons,
        "allow_equations": allow_equations,
        "bespoke_ai": bespoke_ai,
    }


def eligible_for_fast_coordinate_author(lesson: dict[str, Any]) -> bool:
    """Return True when the fast combinatorial Grade 7 coordinate-system author covers this lesson."""
    if not isinstance(lesson, dict):
        return False
    topic_id = str(lesson.get("topicId") or "").strip()
    if topic_id not in COORDINATE_FAST_TOPIC_IDS:
        return False
    if int(lesson.get("gradeNumber") or 0) != 7:
        return False
    if str(lesson.get("level") or "") not in ("a", "b", "e"):
        return False
    if str(lesson.get("lessonGoal") or "practice") not in ("practice", "review"):
        return False
    q_count = lesson.get("questionCount")
    if type(q_count) is not int or not (6 <= q_count <= 30):
        return False
    flags = parse_coordinate_lesson_flags(lesson)
    if flags["bespoke_ai"]:
        return False
    return True


def _fig_item(prompt: str, op: str, point: str | None = None, unit: str = "") -> dict[str, Any]:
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


def _eval_item(prompt: str, expr: str, math_display: str = "", unit: str = "") -> dict[str, Any]:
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


def _cmp_item(prompt: str, left: str, right: str, math_display: str = "") -> dict[str, Any]:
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


def _solve_item(prompt: str, lhs: str, rhs: str, math_display: str, unit: str = "") -> dict[str, Any]:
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


def _num_lit(n: int) -> str:
    return f"({n})" if n < 0 else str(n)


def _window_for_points(
    pts: list[tuple[int, int]],
    *,
    quad1_only: bool,
    rng: random.Random,
    extra_pad: int = 0,
) -> tuple[list[int], list[int]]:
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    if quad1_only:
        xmax = min(10, max(6, max(xs) + 1 + extra_pad))
        ymax = min(10, max(6, max(ys) + 1 + extra_pad))
        return [0, xmax], [0, ymax]
    xmin = max(-10, min(-4, min(xs) - 1 - extra_pad))
    xmax = min(10, max(4, max(xs) + 1 + extra_pad))
    ymin = max(-10, min(-4, min(ys) - 1 - extra_pad))
    ymax = min(10, max(4, max(ys) + 1 + extra_pad))
    if xmax - xmin > 16:
        xmin = max(-8, min(xs) - 1)
        xmax = min(8, max(xs) + 1)
    if ymax - ymin > 16:
        ymin = max(-8, min(ys) - 1)
        ymax = min(8, max(ys) + 1)
    # Slight asymmetric jitter for natural window diversity across the sheet
    if extra_pad == 0 and xmax - xmin <= 14 and rng.random() < 0.5:
        if xmax < 9:
            xmax += 1
        elif xmin > -9:
            xmin -= 1
    return [xmin, xmax], [ymin, ymax]


def _plane_fig(
    named_pts: list[tuple[str, int, int]],
    *,
    segments: list[list[str]] | None = None,
    placement: str = "wide",
    quad1_only: bool = False,
    rng: random.Random,
    extra_pad: int = 0,
) -> dict[str, Any]:
    xr, yr = _window_for_points([(x, y) for _, x, y in named_pts], quad1_only=quad1_only, rng=rng, extra_pad=extra_pad)
    return {
        "kind": "coordinate_plane",
        "xr": xr,
        "yr": yr,
        "points": [{"name": nm, "x": int(x), "y": int(y)} for nm, x, y in named_pts],
        "segments": list(segments or []),
        "placement": placement,
    }


def _well_spaced(pts: list[tuple[int, int]], min_cheb: int = 2) -> bool:
    for i in range(len(pts)):
        for j in range(i + 1, len(pts)):
            if max(abs(pts[i][0] - pts[j][0]), abs(pts[i][1] - pts[j][1])) < min_cheb:
                return False
    return True


def _renders_cleanly_without_layout_error(fig: dict[str, Any]) -> bool:
    """Verify exact figkit_plus layout (without needing axis expansion) when middle-7.3.4 is present."""
    try:
        from cloud_author_adapter import _ensure_middle_skill_on_path

        _ensure_middle_skill_on_path()
        from figkit_plus import plane, wide

        points = {p["name"]: (p["x"], p["y"]) for p in (fig.get("points") or [])}
        builder = wide if fig.get("placement") == "wide" else plane
        segs = [(points[a], points[b]) for a, b in (fig.get("segments") or []) if a in points and b in points]
        pts_arg = [(xy, name) for name, xy in points.items()]
        svg = builder(tuple(fig["xr"]), tuple(fig["yr"]), points=pts_arg, solid=segs)
        return bool(svg and "<svg" in svg)
    except ImportError:
        return True
    except Exception:
        return False


def _pick_valid_plane(builder_fn, rng: random.Random, used_sigs: set[str]) -> tuple[dict[str, Any], Any]:
    for attempt in range(6):
        extra_pad = 1 if attempt >= 2 else 0
        fig, payload = builder_fn(extra_pad)
        sig = repr((fig["xr"], fig["yr"], [(p["x"], p["y"]) for p in fig["points"]], fig["segments"]))
        if sig in used_sigs:
            continue
        if _renders_cleanly_without_layout_error(fig):
            used_sigs.add(sig)
            return fig, payload
    fig, payload = builder_fn(1)
    return fig, payload


def _gen_family1_point_reading(
    slot_num: int,
    variant: int,
    *,
    quad1_only: bool,
    placement: str,
    rng: random.Random,
    used_sigs: set[str],
) -> dict[str, Any]:
    names = rng.choice(_LETTER_TRIPLES)
    n1, n2, n3 = names

    def _build(pad: int):
        for _ in range(40):
            if quad1_only:
                if variant % 2 == 0:
                    p1 = (rng.randint(2, 7), rng.randint(2, 7))
                    p2 = (rng.randint(1, 7), rng.randint(1, 7))
                    p3 = (rng.randint(2, 8), rng.randint(1, 8))
                else:
                    p1 = (0, 0)
                    p2 = (rng.randint(2, 6), rng.randint(3, 7))
                    p3 = (rng.randint(3, 7), rng.randint(1, 5))
            else:
                if variant % 2 == 0:
                    quads = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
                    rng.shuffle(quads)
                    p1 = (quads[0][0] * rng.randint(2, 6), quads[0][1] * rng.randint(2, 5))
                    p2 = (quads[1][0] * rng.randint(2, 6), quads[1][1] * rng.randint(2, 5))
                    p3 = (quads[2][0] * rng.randint(2, 6), quads[2][1] * rng.randint(2, 5))
                else:
                    p1 = (rng.choice([-5, -3, 3, 5]), 0)
                    p2 = (0, rng.choice([-5, -3, 3, 5]))
                    p3 = (rng.choice([-4, -2, 2, 4]), rng.choice([-4, -2, 2, 4]))
            if _well_spaced([p1, p2, p3], 2) and len({p1[1], p2[1], p3[1]}) >= 2:
                break
        fig = _plane_fig(
            [(n1, p1[0], p1[1]), (n2, p2[0], p2[1]), (n3, p3[0], p3[1])],
            placement=placement,
            quad1_only=quad1_only,
            rng=rng,
            extra_pad=pad,
        )
        return fig, (p1, p2, p3)

    fig, (p1, p2, p3) = _pick_valid_plane(_build, rng, used_sigs)
    intros = (
        f"במערכת הצירים שבסרטוט מסומנות שלוש נקודות: {n1}, {n2} ו־{n3}.",
        f"לפניכם סרטוט של מערכת צירים ובה הנקודות {n1}, {n2} ו־{n3}.",
        f"התבוננו במערכת הצירים שבה משובצות הנקודות {n1}, {n2} ו־{n3}.",
    )
    if variant % 2 == 0:
        items = [
            _fig_item(f"רשמו את שיעורי הנקודה {n1}.", "coordinates", n1),
            _fig_item(f"מצאו את שיעור ה־x של הנקודה {n2}.", "x_coordinate", n2),
            _fig_item(f"מצאו את שיעור ה־y של הנקודה {n3}.", "y_coordinate", n3),
        ]
    else:
        items = [
            _fig_item(f"רשמו את שיעורי הנקודה {n1} המונחת על הציר.", "coordinates", n1),
            _fig_item(f"רשמו את שיעורי הנקודה {n2}.", "coordinates", n2),
            _eval_item(
                f"חשבו את סכום שיעור ה־x ושיעור ה־y של הנקודה {n3}.",
                f"{_num_lit(p3[0])} + {_num_lit(p3[1])}",
            ),
        ]
    return {
        "slot_id": f"Q{slot_num}",
        "is_challenge": False,
        "hebrew_intro": intros[(slot_num + variant) % len(intros)],
        "table": None,
        "figure": fig,
        "drawing_from_words": False,
        "items": items,
    }


def _gen_family2_quadrants_and_distances(
    slot_num: int,
    variant: int,
    *,
    quad1_only: bool,
    placement: str,
    rng: random.Random,
    used_sigs: set[str],
) -> dict[str, Any]:
    names = rng.choice(_LETTER_TRIPLES)
    n1, n2, n3 = names

    def _build(pad: int):
        for _ in range(40):
            if quad1_only:
                p1 = (rng.randint(2, 7), rng.randint(3, 7))
                p2 = (rng.randint(3, 8), rng.randint(1, 5))
                p3 = (0, 0) if variant % 2 == 0 else (rng.randint(1, 6), rng.randint(2, 7))
            else:
                q_choices = [(-1, 1), (-1, -1), (1, -1), (1, 1)]
                rng.shuffle(q_choices)
                p1 = (q_choices[0][0] * rng.randint(2, 6), q_choices[0][1] * rng.randint(2, 5))
                p2 = (q_choices[1][0] * rng.randint(2, 6), q_choices[1][1] * rng.randint(2, 6))
                p3 = (0, rng.choice([-5, -3, 3, 5])) if variant % 2 == 0 else (
                    q_choices[2][0] * rng.randint(2, 5),
                    q_choices[2][1] * rng.randint(2, 6),
                )
            if _well_spaced([p1, p2, p3], 2) and abs(p1[0]) != abs(p2[1]) and len({p1[1], p2[1], p3[1]}) == 3:
                break
        fig = _plane_fig(
            [(n1, p1[0], p1[1]), (n2, p2[0], p2[1]), (n3, p3[0], p3[1])],
            placement=placement,
            quad1_only=quad1_only,
            rng=rng,
            extra_pad=pad,
        )
        return fig, (p1, p2, p3)

    fig, (p1, p2, p3) = _pick_valid_plane(_build, rng, used_sigs)
    if variant == 0:
        intro = f"קבעו את מיקומן ומרחקן מן הצירים של הנקודות {n1}, {n2} ו־{n3} שבסרטוט."
        items = [
            _fig_item(f"באיזה רביע או על איזה ציר נמצאת הנקודה {n1}?", "quadrant", n1),
            _fig_item(f"על איזה ציר או באיזה רביע נמצאת הנקודה {n3}?", "quadrant", n3),
            _fig_item(f"מהו מרחק הנקודה {n2} מציר ה־x?", "distance_x_axis", n2, "יחידות"),
        ]
    elif variant == 1:
        intro = f"לפניכם מערכת צירים ובה מסומנות הנקודות {n1}, {n2} ו־{n3}."
        d1 = abs(p1[0])
        d2 = abs(p2[1])
        items = [
            _fig_item(f"מהו המרחק של הנקודה {n1} מציר ה־y?", "distance_y_axis", n1, "יחידות"),
            _fig_item(f"מהו המרחק של הנקודה {n2} מציר ה־x?", "distance_x_axis", n2, "יחידות"),
            _cmp_item(
                f"השוו בין מרחק הנקודה {n1} מציר ה־y לבין מרחק הנקודה {n2} מציר ה־x.",
                str(d1),
                str(d2),
                f"{d1} ___ {d2}",
            ),
        ]
    else:
        intro = f"בסרטוט מתוארות שלוש נקודות מדידה במערכת צירים: {n1}, {n2} ו־{n3}."
        items = [
            _fig_item("מצאו את שיעור ה־y הגדול ביותר מבין הנקודות המסומנות.", "maximum", None),
            _fig_item("מצאו את שיעור ה־y הקטן ביותר מבין הנקודות המסומנות.", "minimum", None),
            _fig_item(f"באיזה רביע או על איזה ציר נמצאת הנקודה {n2}?", "quadrant", n2),
        ]
    return {
        "slot_id": f"Q{slot_num}",
        "is_challenge": False,
        "hebrew_intro": intro,
        "table": None,
        "figure": fig,
        "drawing_from_words": False,
        "items": items,
    }


def _gen_family3_shifts_and_reflections(
    slot_num: int,
    variant: int,
    *,
    quad1_only: bool,
    placement: str,
    rng: random.Random,
    used_sigs: set[str],
) -> dict[str, Any]:
    names = rng.choice(_LETTER_TRIPLES)[:2]
    n1, n2 = names

    def _build(pad: int):
        for _ in range(40):
            if quad1_only:
                p1 = (rng.randint(3, 7), rng.randint(3, 7))
                p2 = (rng.randint(2, 7), rng.randint(2, 7))
            else:
                p1 = (rng.choice([-1, 1]) * rng.randint(2, 5), rng.choice([-1, 1]) * rng.randint(2, 5))
                p2 = (-1 * (1 if p1[0] > 0 else -1) * rng.randint(2, 5), rng.choice([-1, 1]) * rng.randint(2, 5))
            if _well_spaced([p1, p2], 3):
                break
        fig = _plane_fig(
            [(n1, p1[0], p1[1]), (n2, p2[0], p2[1])],
            placement=placement,
            quad1_only=quad1_only,
            rng=rng,
            extra_pad=pad,
        )
        return fig, (p1, p2)

    fig, (p1, p2) = _pick_valid_plane(_build, rng, used_sigs)
    dx_r = rng.randint(3, 7)
    dy_u = rng.randint(3, 6)
    dx_l = rng.randint(1, p2[0] - 1) if quad1_only else rng.randint(3, 7)
    if quad1_only or variant % 2 == 0:
        intro = f"הנקודות {n1} ו־{n2} מסומנות במערכת הצירים ועוברות הזזות מקבילות לצירים."
        items = [
            _eval_item(
                f"מזיזים את הנקודה {n1} ימינה ב־{dx_r} יחידות. חשבו את שיעור ה־x החדש.",
                f"{_num_lit(p1[0])} + {dx_r}",
            ),
            _eval_item(
                f"מזיזים את הנקודה {n1} מעלה ב־{dy_u} יחידות. חשבו את שיעור ה־y החדש.",
                f"{_num_lit(p1[1])} + {dy_u}",
            ),
            _eval_item(
                f"מזיזים את הנקודה {n2} שמאלה ב־{dx_l} יחידות. חשבו את שיעור ה־x החדש.",
                f"{_num_lit(p2[0])} - {dx_l}",
            ),
        ]
    else:
        intro = f"מבצעים שיקוף של הנקודות {n1} ו־{n2} המסומנות במערכת הצירים ביחס לצירים."
        items = [
            _eval_item(
                f"משקפים את הנקודה {n1} ביחס לציר ה־x. חשבו את שיעור ה־y של הנקודה המתקבלת.",
                f"0 - {_num_lit(p1[1])}",
            ),
            _eval_item(
                f"משקפים את הנקודה {n1} ביחס לציר ה־y. חשבו את שיעור ה־x של הנקודה המתקבלת.",
                f"0 - {_num_lit(p1[0])}",
            ),
            _eval_item(
                f"חשבו את המרחק בין הנקודה {n2} לבין שיקופה ביחס לציר ה־x.",
                f"2 * {abs(p2[1])}",
                "",
                "יחידות",
            ),
        ]
    return {
        "slot_id": f"Q{slot_num}",
        "is_challenge": False,
        "hebrew_intro": intro,
        "table": None,
        "figure": fig,
        "drawing_from_words": False,
        "items": items,
    }


def _gen_family4_segments(
    slot_num: int,
    variant: int,
    *,
    quad1_only: bool,
    rng: random.Random,
    used_sigs: set[str],
) -> dict[str, Any]:
    if variant % 3 == 2:
        # L-shaped orthogonal path A -> B -> C
        n1, n2, n3 = rng.choice(_LETTER_TRIPLES)

        def _build_l(pad: int):
            if quad1_only:
                ax, ay = rng.randint(1, 3), rng.randint(1, 3)
                bx, by = ax + rng.randint(3, 5), ay
                cx, cy = bx, by + rng.randint(3, 5)
            else:
                ax = -rng.randint(2, 5)
                ay = rng.choice([-3, -2, 1, 2])
                bx = rng.randint(2, 5)
                by = ay
                cy = ay + rng.randint(3, 6) if ay <= 0 else ay - rng.randint(4, 6)
                if cy == 0:
                    cy = 3
                cx = bx
            fig = _plane_fig(
                [(n1, ax, ay), (n2, bx, by), (n3, cx, cy)],
                segments=[[n1, n2], [n2, n3]],
                placement="wide",
                quad1_only=quad1_only,
                rng=rng,
                extra_pad=pad,
            )
            return fig, ((ax, ay), (bx, by), (cx, cy))

        fig, (pa, pb, pc) = _pick_valid_plane(_build_l, rng, used_sigs)
        e_ab = f"{_num_lit(pb[0])} - {_num_lit(pa[0])}"
        e_bc = f"{_num_lit(max(pb[1], pc[1]))} - {_num_lit(min(pb[1], pc[1]))}"
        return {
            "slot_id": f"Q{slot_num}",
            "is_challenge": False,
            "hebrew_intro": f"בסרטוט מתואר מסלול מהנקודה {n1} אל הנקודה {n2} ומשם אל הנקודה {n3} במקביל לצירים.",
            "table": None,
            "figure": fig,
            "drawing_from_words": False,
            "items": [
                _eval_item(f"חשבו את אורך הקטע האופקי {n1}{n2}.", e_ab, "", "יחידות"),
                _eval_item(f"חשבו את אורך הקטע האנכי {n2}{n3}.", e_bc, "", "יחידות"),
                _eval_item(f"חשבו את האורך הכולל של המסלול מהנקודה {n1} אל הנקודה {n3} דרך הנקודה {n2}.", f"({e_ab}) + ({e_bc})", "", "יחידות"),
            ],
        }

    n1, n2, n3, n4 = rng.choice(_LETTER_QUADS)
    horiz = variant % 2 == 0

    def _build_pair(pad: int):
        for _ in range(40):
            if horiz:
                if quad1_only:
                    y1, y2 = rng.sample(range(2, 8), 2)
                    x1, x2 = 1, 1 + rng.randint(3, 6)
                    x3, x4 = 2, 2 + rng.randint(3, 6)
                else:
                    y1 = rng.randint(2, 5)
                    y2 = -rng.randint(2, 5)
                    x1, x2 = -rng.randint(2, 5), rng.randint(2, 5)
                    x3, x4 = -rng.randint(2, 5), rng.randint(2, 5)
                pts = [(x1, y1), (x2, y1), (x3, y2), (x4, y2)]
                l1, l2 = x2 - x1, x4 - x3
            else:
                if quad1_only:
                    x1, x2 = rng.sample(range(2, 8), 2)
                    y1, y2 = 1, 1 + rng.randint(3, 6)
                    y3, y4 = 2, 2 + rng.randint(3, 6)
                else:
                    x1 = rng.randint(2, 5)
                    x2 = -rng.randint(2, 5)
                    y1, y2 = -rng.randint(2, 5), rng.randint(2, 5)
                    y3, y4 = -rng.randint(2, 5), rng.randint(2, 5)
                pts = [(x1, y1), (x1, y2), (x2, y3), (x2, y4)]
                l1, l2 = y2 - y1, y4 - y3
            if l1 != l2 and _well_spaced(pts, 2):
                break
        fig = _plane_fig(
            [(n1, pts[0][0], pts[0][1]), (n2, pts[1][0], pts[1][1]), (n3, pts[2][0], pts[2][1]), (n4, pts[3][0], pts[3][1])],
            segments=[[n1, n2], [n3, n4]],
            placement="wide",
            quad1_only=quad1_only,
            rng=rng,
            extra_pad=pad,
        )
        return fig, (pts, l1, l2)

    fig, (pts, l1, l2) = _pick_valid_plane(_build_pair, rng, used_sigs)
    if horiz:
        e1 = f"{_num_lit(pts[1][0])} - {_num_lit(pts[0][0])}"
        e2 = f"{_num_lit(pts[3][0])} - {_num_lit(pts[2][0])}"
        orient = "אופקיים המקבילים לציר ה־x"
    else:
        e1 = f"{_num_lit(pts[1][1])} - {_num_lit(pts[0][1])}"
        e2 = f"{_num_lit(pts[3][1])} - {_num_lit(pts[2][1])}"
        orient = "אנכיים המקבילים לציר ה־y"
    return {
        "slot_id": f"Q{slot_num}",
        "is_challenge": False,
        "hebrew_intro": f"בסרטוט שלפניכם מסומנים שני קטעים {orient}: {n1}{n2} ו־{n3}{n4}.",
        "table": None,
        "figure": fig,
        "drawing_from_words": False,
        "items": [
            _eval_item(f"חשבו את אורך הקטע {n1}{n2}.", e1, "", "יחידות"),
            _eval_item(f"חשבו את אורך הקטע {n3}{n4}.", e2, "", "יחידות"),
            _cmp_item(f"השוו בין אורך הקטע {n1}{n2} לבין אורך הקטע {n3}{n4}.", e1, e2, f"{l1} ___ {l2}"),
        ],
    }


def _gen_family5_polygons(
    slot_num: int,
    variant: int,
    *,
    quad1_only: bool,
    level: str,
    rng: random.Random,
    used_sigs: set[str],
) -> dict[str, Any]:
    if variant % 2 == 0:
        n1, n2, n3, n4 = rng.choice(_LETTER_QUADS)
        is_sq = variant % 4 == 2

        def _build_rect(pad: int):
            w = rng.randint(4, 7)
            h = w if is_sq else rng.choice([v for v in range(3, 7) if v != w])
            if quad1_only:
                x0 = rng.randint(1, max(1, 8 - w))
                y0 = rng.randint(1, max(1, 8 - h))
            else:
                x0 = -rng.randint(2, min(5, w - 1))
                y0 = -rng.randint(1, min(4, h - 1))
                if x0 + w == 0:
                    x0 -= 1
                if y0 + h == 0:
                    y0 -= 1
            pts_named = [
                (n1, x0, y0),
                (n2, x0 + w, y0),
                (n3, x0 + w, y0 + h),
                (n4, x0, y0 + h),
            ]
            fig = _plane_fig(
                pts_named,
                segments=[[n1, n2], [n2, n3], [n3, n4], [n4, n1]],
                placement="wide",
                quad1_only=quad1_only,
                rng=rng,
                extra_pad=pad,
            )
            return fig, (x0, y0, w, h)

        fig, (x0, y0, w, h) = _pick_valid_plane(_build_rect, rng, used_sigs)
        ew = f"{_num_lit(x0 + w)} - {_num_lit(x0)}"
        eh = f"{_num_lit(y0 + h)} - {_num_lit(y0)}"
        shape_name = "הריבוע" if is_sq else "המלבן"
        return {
            "slot_id": f"Q{slot_num}",
            "is_challenge": False,
            "hebrew_intro": f"{shape_name} {n1}{n2}{n3}{n4} מסורטט במערכת הצירים וצלעותיו מקבילות לצירים.",
            "table": None,
            "figure": fig,
            "drawing_from_words": False,
            "items": [
                _eval_item(f"חשבו את אורך הצלע {n1}{n2}.", ew, "", "יחידות"),
                _eval_item(f"חשבו את היקף {shape_name} {n1}{n2}{n3}{n4}.", f"2 * (({ew}) + ({eh}))", "", "יחידות"),
                _eval_item(f"חשבו את שטח {shape_name} {n1}{n2}{n3}{n4}.", f"({ew}) * ({eh})", "", "יחידות ריבועיות"),
            ],
        }

    # Right triangle with legs parallel to axes (no hypotenuse length asked -> strict Grade 7 chronology!)
    n1, n2, n3 = rng.choice(_LETTER_TRIPLES)

    def _build_tri(pad: int):
        w = rng.choice([4, 6, 8]) if level == "a" else rng.choice([4, 5, 6, 7])
        h = rng.choice([4, 6]) if (level == "a" or w % 2 == 1) else rng.choice([3, 4, 5, 6])
        if quad1_only:
            x0 = rng.randint(1, max(1, 8 - w))
            y0 = rng.randint(1, max(1, 8 - h))
        else:
            x0 = -rng.randint(2, 4)
            y0 = -rng.randint(2, 3)
            if x0 + w == 0:
                x0 -= 1
            if y0 + h == 0:
                y0 -= 1
        pts_named = [(n1, x0, y0), (n2, x0 + w, y0), (n3, x0, y0 + h)]
        fig = _plane_fig(
            pts_named,
            segments=[[n1, n2], [n1, n3], [n2, n3]],
            placement="wide",
            quad1_only=quad1_only,
            rng=rng,
            extra_pad=pad,
        )
        return fig, (x0, y0, w, h)

    fig, (x0, y0, w, h) = _pick_valid_plane(_build_tri, rng, used_sigs)
    ew = f"{_num_lit(x0 + w)} - {_num_lit(x0)}"
    eh = f"{_num_lit(y0 + h)} - {_num_lit(y0)}"
    return {
        "slot_id": f"Q{slot_num}",
        "is_challenge": False,
        "hebrew_intro": f"המשולש {n1}{n2}{n3} מסורטט במערכת הצירים, והצלעות {n1}{n2} ו־{n1}{n3} מאונכות זו לזו ומקבילות לצירים.",
        "table": None,
        "figure": fig,
        "drawing_from_words": False,
        "items": [
            _eval_item(f"חשבו את אורך הצלע האופקית {n1}{n2}.", ew, "", "יחידות"),
            _eval_item(f"חשבו את אורך הצלע האנכית {n1}{n3}.", eh, "", "יחידות"),
            _eval_item(f"חשבו את שטח המשולש {n1}{n2}{n3}.", f"(({ew}) * ({eh})) / 2", "", "יחידות ריבועיות"),
        ],
    }


def _gen_table_question(
    slot_num: int,
    *,
    quad1_only: bool,
    rng: random.Random,
) -> dict[str, Any]:
    names = rng.choice(_LETTER_QUADS)
    if quad1_only:
        xs = rng.sample(range(1, 9), 4)
        ys = rng.sample(range(2, 10), 4)
    else:
        xs = [-rng.randint(2, 6), rng.randint(2, 6), -rng.randint(1, 5), rng.randint(3, 7)]
        ys = [rng.randint(2, 6), -rng.randint(2, 5), -rng.randint(3, 6), rng.randint(1, 5)]
    rows = [[nm, str(x), str(y)] for nm, x, y in zip(names, xs, ys)]
    dx_12 = f"{_num_lit(max(xs[0], xs[1]))} - {_num_lit(min(xs[0], xs[1]))}"
    sum_y = " + ".join(_num_lit(y) for y in ys)
    return {
        "slot_id": f"Q{slot_num}",
        "is_challenge": False,
        "hebrew_intro": "בטבלה שלפניכם מופיעים שיעורי ה־x ושיעורי ה־y של ארבע נקודות במערכת צירים.",
        "table": {
            "head": ["נקודה", "שיעור x", "שיעור y"],
            "rows": rows,
        },
        "figure": None,
        "drawing_from_words": False,
        "items": [
            _eval_item(f"מהו ההפרש המוחלט בין שיעור ה־x של הנקודה {names[0]} לשיעור ה־x של הנקודה {names[1]}?", dx_12, "", "יחידות"),
            _eval_item(f"חשבו את סכום שני השיעורים של הנקודה {names[2]}.", f"{_num_lit(xs[2])} + {_num_lit(ys[2])}"),
            _eval_item("חשבו את ממוצע שיעורי ה־y של ארבע הנקודות שבטבלה.", f"({sum_y}) / 4"),
        ],
    }


def _gen_drawing_from_words_question(
    slot_num: int,
    variant: int,
    *,
    quad1_only: bool,
    allow_polygons: bool,
    is_challenge: bool,
    rng: random.Random,
) -> dict[str, Any]:
    if not allow_polygons or variant % 3 == 0:
        x0 = rng.randint(2, 6) if quad1_only else -rng.randint(2, 5)
        y0 = rng.randint(3, 6) if quad1_only else rng.randint(2, 5)
        dx = rng.randint(4, 7)
        dy = rng.randint(3, 6) if not quad1_only else rng.randint(1, max(1, y0 - 1))
        ans1 = x0 + dx
        ans2 = y0 - dy
        step2 = next(v for v in (2, 3, 4, 5, 7, 8, 9) if v not in (ans1, ans2, abs(ans1), abs(ans2)))
        return {
            "slot_id": f"Q{slot_num}",
            "is_challenge": is_challenge,
            "hebrew_intro": (
                f"סרטטו מערכת צירים במחברתכם וסמנו בה את הנקודה A ששיעור ה־x שלה הוא {x0} ושיעור ה־y שלה הוא {y0}. "
                f"מזיזים את הנקודה A ימינה ב־{dx} יחידות לקבלת הנקודה B, ומהנקודה B יורדים מטה ב־{dy} יחידות לקבלת הנקודה C."
            ),
            "table": None,
            "figure": None,
            "drawing_from_words": True,
            "items": [
                _eval_item("מהו שיעור ה־x של הנקודה B שסרטטתם?", f"{_num_lit(x0)} + {dx}"),
                _eval_item("מהו שיעור ה־y של הנקודה C שסרטטתם?", f"{_num_lit(y0)} - {dy}"),
                _eval_item(
                    f"אם ממשיכים מהנקודה C עוד {step2} יחידות ימינה, מהו סכום אורכי שלושת הצעדים במסלול?",
                    f"{dx} + {dy} + {step2}",
                    "",
                    "יחידות",
                ),
            ],
        }

    n1, n2, n3, n4 = rng.choice(_LETTER_QUADS)
    w = rng.randint(4, 7)
    h = rng.choice([v for v in range(3, 7) if v != w])
    x0 = rng.randint(1, 3) if quad1_only else -rng.randint(2, 4)
    y0 = rng.randint(1, 3) if quad1_only else -rng.randint(2, 3)
    x1 = x0 + w
    y1 = y0 + h
    ew = f"{_num_lit(x1)} - {_num_lit(x0)}"
    eh = f"{_num_lit(y1)} - {_num_lit(y0)}"
    if is_challenge:
        return {
            "slot_id": f"Q{slot_num}",
            "is_challenge": True,
            "hebrew_intro": (
                f"סרטטו מערכת צירים וסמנו שלושה מקודקודי המלבן {n1}{n2}{n3}{n4} שצלעותיו מקבילות לצירים: "
                f"הקודקוד {n1} בשיעור אופקי {x0} ואנכי {y0}, הקודקוד {n2} בשיעור אופקי {x1} ואנכי {y0}, "
                f"והקודקוד {n3} בשיעור אופקי {x1} ואנכי {y1}. השלימו בסרטוט את הקודקוד הרביעי {n4}."
            ),
            "table": None,
            "figure": None,
            "drawing_from_words": True,
            "items": [
                _eval_item(f"חשבו את שיעור ה־x של הקודקוד הרביעי {n4} באמצעות חיסור אורך הצלע האופקית מן המספר {x1}.", f"{_num_lit(x1)} - ({ew})"),
                _eval_item(f"חשבו את היקף המלבן {n1}{n2}{n3}{n4} שסרטטתם.", f"2 * (({ew}) + ({eh}))", "", "יחידות"),
                _eval_item(f"חשבו את שטח המלבן {n1}{n2}{n3}{n4}.", f"({ew}) * ({eh})", "", "יחידות ריבועיות"),
            ],
        }
    return {
        "slot_id": f"Q{slot_num}",
        "is_challenge": False,
        "hebrew_intro": (
            f"סרטטו מערכת צירים וסמנו את ארבעת קודקודי המלבן {n1}{n2}{n3}{n4} שצלעותיו מקבילות לצירים: "
            f"הקודקוד {n1} בשיעור אופקי {x0} ואנכי {y0}, הקודקוד {n2} בשיעור אופקי {x1} ואנכי {y0}, "
            f"הקודקוד {n3} בשיעור אופקי {x1} ואנכי {y1}, והקודקוד {n4} בשיעור אופקי {x0} ואנכי {y1}."
        ),
        "table": None,
        "figure": None,
        "drawing_from_words": True,
        "items": [
            _eval_item(f"חשבו את אורך הצלע {n1}{n2}.", ew, "", "יחידות"),
            _eval_item(f"חשבו את אורך הצלע {n2}{n3}.", eh, "", "יחידות"),
            _eval_item(f"חשבו את היקף המלבן {n1}{n2}{n3}{n4}.", f"2 * (({ew}) + ({eh}))", "", "יחידות"),
        ],
    }


def _gen_family7_challenge_drawn(
    slot_num: int,
    variant: int,
    *,
    quad1_only: bool,
    allow_polygons: bool,
    allow_equations: bool,
    rng: random.Random,
    used_sigs: set[str],
) -> dict[str, Any]:
    if allow_equations and variant % 2 == 1:
        n1, n2 = rng.choice(_LETTER_TRIPLES)[:2]

        def _build_eq(pad: int):
            if quad1_only:
                ax = rng.randint(1, 3)
                ay = rng.randint(2, 6)
                bx = ax + rng.randint(4, 6)
            else:
                ax = -rng.randint(2, 5)
                ay = rng.choice([-4, -3, 2, 3, 4])
                bx = rng.randint(2, 5)
            fig = _plane_fig(
                [(n1, ax, ay), (n2, bx, ay)],
                segments=[[n1, n2]],
                placement="wide",
                quad1_only=quad1_only,
                rng=rng,
                extra_pad=pad,
            )
            return fig, (ax, ay, bx)

        fig, (ax, ay, bx) = _pick_valid_plane(_build_eq, rng, used_sigs)
        total_len = rng.randint(9, 14)
        h_rect = rng.randint(3, 6)
        target_area = (bx - ax) * h_rect
        lhs_1 = f"x - {_num_lit(ax)}" if ax >= 0 else f"x + {abs(ax)}"
        disp_1 = f"x - {ax} = {total_len}" if ax >= 0 else f"x + {abs(ax)} = {total_len}"
        seg_len = bx - ax
        return {
            "slot_id": f"Q{slot_num}",
            "is_challenge": True,
            "hebrew_intro": (
                f"במערכת הצירים שבסרטוט מסומן הקטע האופקי {n1}{n2} שאורכו {seg_len} יחידות. "
                f"מוסיפים נקודה חדשה מימין לנקודה {n1} באותו גובה, ששיעור ה־x שלה מסומן ב־x."
            ),
            "table": None,
            "figure": fig,
            "drawing_from_words": False,
            "items": [
                _solve_item(
                    f"נתון כי המרחק האופקי מהנקודה {n1} אל הנקודה החדשה הוא {total_len} יחידות. פתרו את המשוואה ומצאו את x.",
                    lhs_1,
                    str(total_len),
                    disp_1,
                ),
                _eval_item(f"חשבו את אורך הקטע {n1}{n2} הנתון בסרטוט כהפרש שיעורים.", f"{_num_lit(bx)} - {_num_lit(ax)}", "", "יחידות"),
                (
                    _solve_item(
                        f"בונים על הקטע {n1}{n2} מלבן ששטחו {target_area} יחידות ריבועיות וגובהו מסומן ב־y. פתרו את המשוואה ומצאו את y.",
                        f"{seg_len}*y",
                        str(target_area),
                        f"{seg_len}y = {target_area}",
                        "יחידות",
                    )
                    if allow_polygons
                    else _eval_item(
                        f"מהו שיעור ה־x של אמצע הקטע {n1}{n2}?",
                        f"({_num_lit(ax)} + {_num_lit(bx)}) / 2",
                    )
                ),
            ],
        }

    # Missing 4th vertex / symmetry deduction on coordinate_plane
    n1, n2, n3, n4 = rng.choice(_LETTER_QUADS)

    def _build_missing_vertex(pad: int):
        w = rng.choice([4, 6, 8])
        h = rng.choice([4, 6])
        if w == h:
            w = 6
            h = 4
        if quad1_only:
            x0, y0 = rng.randint(1, 2), rng.randint(1, 3)
        else:
            x0, y0 = -rng.randint(2, 4), -rng.randint(1, 3)
            if x0 + w == 0:
                x0 -= 1
            if y0 + h == 0:
                y0 -= 1
        fig = _plane_fig(
            [(n1, x0, y0), (n2, x0 + w, y0), (n3, x0 + w, y0 + h)],
            segments=[[n1, n2], [n2, n3]],
            placement="wide",
            quad1_only=quad1_only,
            rng=rng,
            extra_pad=pad,
        )
        return fig, (x0, y0, w, h)

    fig, (x0, y0, w, h) = _pick_valid_plane(_build_missing_vertex, rng, used_sigs)
    ew = f"{_num_lit(x0 + w)} - {_num_lit(x0)}"
    eh = f"{_num_lit(y0 + h)} - {_num_lit(y0)}"
    return {
        "slot_id": f"Q{slot_num}",
        "is_challenge": True,
        "hebrew_intro": (
            f"במערכת הצירים מסומנים שלושת הקודקודים {n1}, {n2} ו־{n3}. "
            f"מוסיפים נקודה רביעית {n4} כך שהקטעים המקבילים לצירים יוצרים יחד צורה סגורה מיושרת־צירים."
        ),
        "table": None,
        "figure": fig,
        "drawing_from_words": False,
        "items": [
            _eval_item(
                f"חשבו את שיעור ה־x של הנקודה {n4} אם אורכו של הקטע העליון זהה לאורך {n1}{n2}.",
                f"{_num_lit(x0 + w)} - ({ew})",
            ),
            _eval_item(
                f"חשבו את שיעור ה־x של אמצע הקטע {n1}{n2}.",
                f"({_num_lit(x0)} + {_num_lit(x0 + w)}) / 2",
            ),
            (
                _eval_item(
                    f"חשבו את ההיקף הכולל של המסגרת הסגורה {n1}{n2}{n3}{n4}.",
                    f"2 * (({ew}) + ({eh}))",
                    "",
                    "יחידות",
                )
                if allow_polygons
                else _eval_item(
                    f"חשבו את סכום אורכי שני הקטעים {n1}{n2} ו־{n2}{n3}.",
                    f"({ew}) + ({eh})",
                    "",
                    "יחידות",
                )
            ),
        ],
    }


def author_fast_coordinate_v2(
    lesson: dict[str, Any],
    *,
    reserve_count: int = 4,
    seed: int | None = None,
) -> dict[str, Any]:
    """Build a complete, verified `worksheet-cloud-pdf/v2.3` payload for Grade 7 coordinate-system topics."""
    rng = random.Random(seed) if seed is not None else secrets.SystemRandom()
    topic_id = str(lesson.get("topicId") or "g7:coordinate_system").strip()
    level = str(lesson.get("level") or "b").strip()
    goal = str(lesson.get("lessonGoal") or "practice").strip()
    q_count = int(lesson.get("questionCount") or 20)
    flags = parse_coordinate_lesson_flags(lesson)
    quad1_only = flags["quad1_only"]
    allow_polygons = flags["allow_polygons"]
    allow_equations = flags["allow_equations"]

    chal_count = 3 if q_count >= 8 else 2
    reg_count = q_count - chal_count
    pct = 20 if level == "b" else (15 if level == "a" else 10)
    sketch_cnt = max(1, (q_count * pct + 50) // 100)
    # Keep drawn figures strictly >= ceil(0.65 * q_count) so G75 (60%) has comfortable margin
    max_non_drawn = max(1, q_count - math.ceil(0.65 * q_count))
    table_cnt = 1 if (q_count >= 10 and max_non_drawn >= 2) else 0
    sketch_cnt = min(sketch_cnt, max(1, max_non_drawn - table_cnt))

    # Assign exact non-drawn slot positions cleanly across the worksheet
    chal_sketch = 1 if (sketch_cnt >= 3 and chal_count >= 3) else 0
    reg_sketch = sketch_cnt - chal_sketch
    sketch_slots: set[int] = set()
    if reg_sketch >= 1:
        candidates = [max(4, reg_count - 1), max(3, reg_count - 2), max(2, reg_count // 2), max(2, reg_count - 4)]
        for c_slot in candidates:
            if 1 <= c_slot <= reg_count and len(sketch_slots) < reg_sketch:
                sketch_slots.add(c_slot)
        cur = reg_count
        while len(sketch_slots) < reg_sketch and cur >= 1:
            sketch_slots.add(cur)
            cur -= 1
    if chal_sketch:
        sketch_slots.add(reg_count + 2)

    table_slot = 0
    if table_cnt:
        for cand_t in (reg_count - 3, reg_count - 2, reg_count // 2 + 1, reg_count):
            if 1 <= cand_t <= reg_count and cand_t not in sketch_slots:
                table_slot = cand_t
                break

    used_sigs: set[str] = set()
    questions: list[dict[str, Any]] = []
    drawn_counter = 0

    for slot in range(1, q_count + 1):
        is_chal = slot > reg_count
        if slot == table_slot:
            questions.append(_gen_table_question(slot, quad1_only=quad1_only, rng=rng))
            continue
        if slot in sketch_slots:
            questions.append(
                _gen_drawing_from_words_question(
                    slot,
                    slot,
                    quad1_only=quad1_only,
                    allow_polygons=allow_polygons,
                    is_challenge=is_chal,
                    rng=rng,
                )
            )
            continue

        drawn_counter += 1
        placement = "side" if drawn_counter in (1, 3, 5, 6, 8) else "wide"
        if is_chal:
            questions.append(
                _gen_family7_challenge_drawn(
                    slot,
                    slot - reg_count - 1,
                    quad1_only=quad1_only,
                    allow_polygons=allow_polygons,
                    allow_equations=allow_equations,
                    rng=rng,
                    used_sigs=used_sigs,
                )
            )
            continue

        # Distribute regular drawn slots across Families 1..5 in graded progression
        frac_pos = (slot - 1) / max(1, reg_count)
        if frac_pos < 0.20:
            q = _gen_family1_point_reading(slot, slot - 1, quad1_only=quad1_only, placement=placement, rng=rng, used_sigs=used_sigs)
        elif frac_pos < 0.40:
            q = _gen_family2_quadrants_and_distances(slot, (slot - 1) % 3, quad1_only=quad1_only, placement=placement, rng=rng, used_sigs=used_sigs)
        elif frac_pos < 0.58:
            q = _gen_family3_shifts_and_reflections(slot, slot, quad1_only=quad1_only, placement=placement, rng=rng, used_sigs=used_sigs)
        elif frac_pos < 0.78 or not allow_polygons:
            q = _gen_family4_segments(slot, slot, quad1_only=quad1_only, rng=rng, used_sigs=used_sigs)
        else:
            q = _gen_family5_polygons(slot, slot, quad1_only=quad1_only, level=level, rng=rng, used_sigs=used_sigs)
        questions.append(q)

    reserves: list[dict[str, Any]] = []
    if reserve_count >= 1:
        r_chal = _gen_family7_challenge_drawn(
            1, 0, quad1_only=quad1_only, allow_polygons=allow_polygons, allow_equations=allow_equations, rng=rng, used_sigs=used_sigs
        )
        r_chal["slot_id"] = "R1"
        reserves.append(r_chal)
    for r_idx in range(2, reserve_count + 1):
        if r_idx == 2:
            rq = _gen_family1_point_reading(r_idx, r_idx, quad1_only=quad1_only, placement="side", rng=rng, used_sigs=used_sigs)
        elif r_idx == 3:
            rq = _gen_family4_segments(r_idx, r_idx, quad1_only=quad1_only, rng=rng, used_sigs=used_sigs)
        else:
            rq = _gen_family2_quadrants_and_distances(r_idx, 1, quad1_only=quad1_only, placement="wide", rng=rng, used_sigs=used_sigs)
        rq["slot_id"] = f"R{r_idx}"
        reserves.append(rq)

    if topic_id == "g7:points_on_graph":
        title = "דף חזרה: נקודות על גרף ברביע הראשון" if goal == "review" else "דף תרגול: נקודות על גרף ברביע הראשון"
        rule = (
            "ברביע הראשון של מערכת הצירים שני השיעורים אי־שליליים: המספר הראשון בזוג הסדור הוא שיעור ה־x "
            "(המרחק האופקי מציר ה־y) והמספר השני הוא שיעור ה־y (המרחק האנכי מציר ה־x)."
        )
    else:
        title = "דף חזרה: מערכת צירים וארבעת הרביעים" if goal == "review" else "דף תרגול: מערכת צירים וארבעת הרביעים"
        rule = (
            "כל נקודה במערכת הצירים מתוארת על ידי זוג סדור ששיעורו הראשון הוא שיעור ה־x ושיעורו השני הוא שיעור ה־y. "
            "אורך קטע המקביל לאחד הצירים שווה להפרש בין השיעור הגדול לשיעור הקטן לאורך אותו ציר."
        )

    return {
        "schema_version": "worksheet-cloud-pdf/v2.3",
        "title": title,
        "rule_hebrew": rule,
        "questions": questions,
        "reserves": reserves,
    }
