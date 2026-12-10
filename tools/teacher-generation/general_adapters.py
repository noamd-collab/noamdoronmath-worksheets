"""Compile validated data-only drafts to the two unchanged pinned skill inputs.

The generated content.py is constant trusted glue. Model strings are stored
only in JSON and escaped by the elementary adapter or the middle skill's seg.
This compiler does not run builds, skip gates, approve prose, or publish files.
"""
from __future__ import annotations

import argparse
from copy import deepcopy
import hashlib
import html
import re
import json
from pathlib import Path
import sys

from general_source import GeneralSourceError, validate_source
from math_tasks import to_house_math, validate_and_solve_task
from general_geometry import solve_figure_task, measure_elementary_svg
from no_carry_addition import needs_printed_task, states_entire_task
from printed_percentages import percentage_evidence
from printed_tasks import match_printed_task, matching_solution_choices, printed_solve, printed_table_row
from printed_elementary import guard_counting_input, place_intro, printed_intent, validate_counting_values
from printed_parts import answer_form, bind_parts, carries_data, chosen_solutions, comparison_blank, narrowed, printed_calculation, shows_task
from answer_kinds import TEACHER_CHECK, bind_decision

LETTERS = "אבגדהוזחטי"
LEVELS = {"a": "רמה א׳", "b": "רמה ב׳", "e": "מצוינות"}
_FIX_CROSSING_DIAGS_SRC = r"""
def _fix_crossing_diags(svg):
    import math as _math
    import re as _re

    pm = _re.search(r'<polygon\b[^>]*\bpoints="([^"]+)"[^>]*\bid="poly-([A-Z]{4})"', svg)
    if not pm:
        return svg
    pts = [tuple(map(float, pair.split(","))) for pair in pm.group(1).strip().split()]
    if len(pts) != 4:
        return svg
    names = pm.group(2)
    d1_pair = (names[0] + names[2], names[2] + names[0])
    d2_pair = (names[1] + names[3], names[3] + names[1])

    lines = {}
    for lm in _re.finditer(r"<line\b[^>]*>", svg):
        tag = lm.group(0)
        idm = _re.search(r'\bid="seg-([A-Z]{2})"', tag)
        if not idm:
            continue
        coords = []
        ok_c = True
        for attr in ("x1", "y1", "x2", "y2"):
            cm = _re.search(r'\b' + attr + r'="([^"]+)"', tag)
            if not cm:
                ok_c = False
                break
            coords.append(float(cm.group(1)))
        if ok_c:
            lines[idm.group(1)] = tuple(coords)

    d1_key = next((k for k in d1_pair if k in lines), None)
    d2_key = next((k for k in d2_pair if k in lines), None)
    if not d1_key or not d2_key:
        return svg

    texts = {}
    for tm in _re.finditer(r"<text\b([^>]*)>([^<]*)</text>", svg):
        attrs, val = tm.group(1), tm.group(2)
        idm = _re.search(r'\bid="lbl-([A-Za-z0-9]+)"', attrs)
        xm = _re.search(r'\bx="([^"]+)"', attrs)
        ym = _re.search(r'\by="([^"]+)"', attrs)
        if not (idm and xm and ym):
            continue
        fs_m = _re.search(r'\bfont-size="([^"]+)"', attrs)
        fs = float(fs_m.group(1)) if fs_m else 10.67
        texts[idm.group(1)] = (float(xm.group(1)), float(ym.group(1)), fs, val.strip(), tm.group(0))

    diag_lbls = [k for k in (*d1_pair, *d2_pair) if k in texts]
    if not diag_lbls:
        return svg

    ax1, ay1, ax2, ay2 = lines[d1_key]
    bx1, by1, bx2, by2 = lines[d2_key]
    denom = (ax1 - ax2) * (by1 - by2) - (ay1 - ay2) * (bx1 - bx2)
    if abs(denom) < 1e-6:
        return svg
    t_int = ((ax1 - bx1) * (by1 - by2) - (ay1 - by1) * (bx1 - bx2)) / denom
    ix = ax1 + t_int * (ax2 - ax1)
    iy = ay1 + t_int * (ay2 - ay1)

    u1_len = max(1e-6, _math.hypot(ax2 - ax1, ay2 - ay1))
    u2_len = max(1e-6, _math.hypot(bx2 - bx1, by2 - by1))
    e1 = ((ax2 - ax1) / u1_len, (ay2 - ay1) / u1_len)
    e2 = ((bx2 - bx1) / u2_len, (by2 - by1) / u2_len)

    def _quad_of(x, y):
        dx, dy = x - ix, y - iy
        return (1 if (dx * e1[0] + dy * e1[1]) >= 0 else -1, 1 if (dx * e2[0] + dy * e2[1]) >= 0 else -1)

    def _pt_in_poly(x, y):
        inside = False
        for i in range(4):
            x1p, y1p = pts[i]
            x2p, y2p = pts[(i + 1) % 4]
            if ((y1p > y) != (y2p > y)) and (x < (x2p - x1p) * (y - y1p) / (y2p - y1p + 1e-12) + x1p):
                inside = not inside
        return inside

    def _seg_box_dist(cx, cy, hw, hh, seg):
        x1s, y1s, x2s, y2s = seg
        best = 1e9
        for s_i in range(17):
            s = s_i / 16.0
            px = x1s + s * (x2s - x1s)
            py = y1s + s * (y2s - y1s)
            d = _math.hypot(max(abs(px - cx) - hw, 0.0), max(abs(py - cy) - hh, 0.0))
            if d < best:
                best = d
        return best

    poly_edges = [(pts[i][0], pts[i][1], pts[(i + 1) % 4][0], pts[(i + 1) % 4][1]) for i in range(4)]
    obstacles = [(ix, iy, 3.0, 3.0)]
    used_quads = set()
    for lid, (tx, ty, fs, _val, _tag) in texts.items():
        if lid not in diag_lbls and len(lid) == 1 and lid not in names:
            cy_m = ty - 0.35 * fs
            obstacles.append((tx, cy_m, 5.5, 5.5))
            used_quads.add(_quad_of(tx, cy_m))

    def _diag_len(lbl_k):
        seg_k = d1_key if lbl_k in d1_pair else d2_key
        lx1, ly1, lx2, ly2 = lines[seg_k]
        return _math.hypot(lx2 - lx1, ly2 - ly1)

    out_svg = svg
    for lbl_k in sorted(diag_lbls, key=_diag_len):
        _tx, _ty, fs, val, full_tag = texts[lbl_k]
        hw = max(3.6, 3.0 * len(val))
        hh = 0.40 * fs
        my_seg = lines[d1_key] if lbl_k in d1_pair else lines[d2_key]
        other_seg = lines[d2_key] if lbl_k in d1_pair else lines[d1_key]
        best_score = -1e9
        best_xy = None
        for ex, ey in ((my_seg[0], my_seg[1]), (my_seg[2], my_seg[3])):
            arm_len = _math.hypot(ex - ix, ey - iy)
            if arm_len < 12.0:
                continue
            ux, uy = (ex - ix) / arm_len, (ey - iy) / arm_len
            nx, ny = -uy, ux
            for pad in (5.2, 3.4):
                d_perp = abs(nx) * hw + abs(ny) * hh + pad
                for frac in (0.44, 0.35, 0.26, 0.50):
                    if frac * arm_len < 9.0:
                        continue
                    for sgn in (1.0, -1.0):
                        cx = ix + (frac * arm_len) * ux + sgn * d_perp * nx
                        cy = iy + (frac * arm_len) * uy + sgn * d_perp * ny
                        if not _pt_in_poly(cx, cy):
                            continue
                        c_edges = min(_seg_box_dist(cx, cy, hw, hh, e) for e in poly_edges)
                        c_other = _seg_box_dist(cx, cy, hw, hh, other_seg)
                        c_obs = min(
                            _math.hypot(max(abs(cx - ox) - (hw + ow), 0.0), max(abs(cy - oy) - (hh + oh), 0.0))
                            for ox, oy, ow, oh in obstacles
                        )
                        min_c = min(c_edges, c_other, c_obs)
                        if min_c < 1.5:
                            continue
                        q_tag = _quad_of(cx, cy)
                        quad_bonus = 6.0 if q_tag not in used_quads else 0.0
                        pad_bonus = 1.5 if pad > 4.0 else 0.0
                        score = min(min_c, 16.0) + quad_bonus + pad_bonus - 0.015 * cy
                        if score > best_score:
                            best_score = score
                            best_xy = (cx, cy, q_tag)
        if best_xy is not None:
            cx, cy, q_tag = best_xy
            obstacles.append((cx, cy, hw + 2.0, hh + 2.0))
            used_quads.add(q_tag)
            new_x = "%.2f" % cx
            new_y = "%.2f" % (cy + 0.35 * fs)
            new_tag = _re.sub(r'\bx="[^"]+"', 'x="' + new_x + '"', full_tag, count=1)
            new_tag = _re.sub(r'\by="[^"]+"', 'y="' + new_y + '"', new_tag, count=1)
            out_svg = out_svg.replace(full_tag, new_tag, 1)
    return out_svg
"""
exec(_FIX_CROSSING_DIAGS_SRC, globals())
_CONSTRUCTIVE_DESCRIBE_SRC = r"""
def _split_constructive_clauses(norm_desc):
    import re as _re
    parts = [p.strip() for p in _re.split(r"[;\n]+", str(norm_desc or "")) if p.strip()]
    if not parts:
        return norm_desc, [], []
    head = parts[0]
    m_ring = _re.search(r"([A-Z]{3,12})\s*$", head)
    ring = m_ring.group(1) if m_ring else ""
    side_pairs = {frozenset((ring[i], ring[(i + 1) % len(ring)])) for i in range(len(ring))} if len(ring) >= 3 else set()

    mid_rx = _re.compile(r"^([A-Z])\s+אמצע\s+([A-Z])([A-Z])$")
    on_rx = _re.compile(r"^([A-Z])\s+על\s+([A-Z])([A-Z])$")
    ratio_rx = _re.compile(r"^([A-Z])([A-Z])\s*:\s*([A-Z])([A-Z])\s*=\s*(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)$")
    seg_rx = _re.compile(r"^(?:(?:ה)?קטע(?:\s+מקווקו)?|קו\s+עזר)\s+([A-Z])([A-Z])$")
    ext_rx = _re.compile(r"^(?:המשך|הארכת)\s+(?:(?:ה)?צלע\s+|(?:ה)?קטע\s+)?([A-Z])([A-Z])\s+עד\s+(?:הנקודה\s+)?([A-Z])(?:\s*\(?(מקווקו)\)?)?$")
    par_rx = _re.compile(r"^([A-Z])([A-Z])\s*(?:∥|\|\||מקביל(?:ה)?\s*ל[־\s-]?)\s*([A-Z])([A-Z])\s+(?:עד|על)\s+(?:(?:ה)?צלע\s+|(?:ה)?קטע\s+)?([A-Z])([A-Z])$")

    mid_count = sum(1 for p in parts[1:] if mid_rx.match(p))
    non_side_pts = {}
    for p in parts[1:]:
        m_on = on_rx.match(p)
        if m_on:
            pt, a, b = m_on.group(1), m_on.group(2), m_on.group(3)
            if frozenset((a, b)) not in side_pairs:
                non_side_pts[pt] = (a, b)

    ratio_t = {}
    ratio_nums = []
    consumed_ratios = set()
    for idx, p in enumerate(parts[1:], 1):
        m_r = ratio_rx.match(p)
        if not m_r:
            continue
        a1, b1, a2, b2 = m_r.group(1), m_r.group(2), m_r.group(3), m_r.group(4)
        m_v, n_v = float(m_r.group(5)), float(m_r.group(6))
        for pt, (sx, sy) in non_side_pts.items():
            if m_v > 0 and n_v > 0 and ({a1, b1}, {a2, b2}) == ({sx, pt}, {pt, sy}):
                ratio_t[pt] = m_v / (m_v + n_v)
                ratio_nums.extend([m_v, n_v])
                consumed_ratios.add(idx)
                break

    base_parts = [head]
    ops = []
    for idx, p in enumerate(parts[1:], 1):
        if idx in consumed_ratios:
            continue
        m_s = seg_rx.match(p)
        if m_s:
            ops.append(("seg", m_s.group(1), m_s.group(2), ("מקווקו" in p or "קו עזר" in p)))
            continue
        m_e = ext_rx.match(p)
        if m_e:
            ops.append(("extend", m_e.group(1), m_e.group(2), m_e.group(3), 0.45, bool(m_e.group(4))))
            continue
        m_p = par_rx.match(p)
        if m_p:
            ops.append(("par_hit", m_p.group(1), m_p.group(2), m_p.group(3), m_p.group(4), m_p.group(5), m_p.group(6)))
            continue
        m_m = mid_rx.match(p)
        if m_m:
            pt, a, b = m_m.group(1), m_m.group(2), m_m.group(3)
            if (frozenset((a, b)) not in side_pairs) or (mid_count >= 3):
                ops.append(("mid_notick", pt, a, b))
                continue
        m_on = on_rx.match(p)
        if m_on:
            pt, a, b = m_on.group(1), m_on.group(2), m_on.group(3)
            if frozenset((a, b)) not in side_pairs:
                ops.append(("on_any", pt, a, b, ratio_t.get(pt, 0.55)))
                continue
        base_parts.append(p)
    return "; ".join(base_parts), ops, ratio_nums


def _run_constructive_op(S, g, d, op):
    kind = op[0]
    if kind == "seg":
        _, p_nm, q_nm, dashed = op
        for nm in (p_nm, q_nm):
            if nm not in d:
                raise ValueError("הנקודה %s אינה מוגדרת עדיין לפני 'קטע %s%s'" % (nm, p_nm, q_nm))
        if dashed:
            a, b = S._H(g, d, p_nm), S._H(g, d, q_nm)
            g.line(a, b, dash="4,3", w=1.2)
        else:
            S.segment(g, d, p_nm, q_nm, w=1.2)
    elif kind == "mid_notick":
        _, pt, a_nm, b_nm = op
        for nm in (a_nm, b_nm):
            if nm not in d:
                raise ValueError("הנקודה %s אינה מוגדרת לפני '%s אמצע %s%s'" % (nm, pt, a_nm, b_nm))
        if pt in d:
            raise ValueError("האות %s כבר בשימוש בשרטוט" % pt)
        S.midpoint(g, d, a_nm, b_nm, name=pt, ticks=False)
    elif kind == "on_any":
        _, pt, a_nm, b_nm, t_val = op
        for nm in (a_nm, b_nm):
            if nm not in d:
                raise ValueError("הנקודה %s אינה מוגדרת לפני '%s על %s%s'" % (nm, pt, a_nm, b_nm))
        if pt in d:
            raise ValueError("האות %s כבר בשימוש בשרטוט" % pt)
        S.point_at(g, d, a_nm, b_nm, float(t_val), pt)
    elif kind == "extend":
        _, a_nm, b_nm, name, by, dashed = op
        for nm in (a_nm, b_nm):
            if nm not in d:
                raise ValueError("הנקודה %s אינה מוגדרת לפני 'המשך %s%s עד %s'" % (nm, a_nm, b_nm, name))
        if name in d:
            raise ValueError("האות %s כבר בשימוש בשרטוט" % name)
        S.extend(g, d, a_nm, b_nm, by=float(by), name=name, dash=("4,3" if dashed else None))
    elif kind == "par_hit":
        _, p_nm, e_nm, a_nm, b_nm, c_nm, k_nm = op
        for nm in (p_nm, a_nm, b_nm, c_nm, k_nm):
            if nm not in d:
                raise ValueError("הנקודה %s אינה מוגדרת לפני הבנייה '%s%s מקביל ל־%s%s עד %s%s'" % (nm, p_nm, e_nm, a_nm, b_nm, c_nm, k_nm))
        if e_nm in d:
            raise ValueError("האות %s כבר בשימוש בשרטוט" % e_nm)
        p = S._H(g, d, p_nm)
        a, b = S._H(g, d, a_nm), S._H(g, d, b_nm)
        c, k = S._H(g, d, c_nm), S._H(g, d, k_nm)
        px, py = g.pts[p]
        dx, dy = g.pts[b][0] - g.pts[a][0], g.pts[b][1] - g.pts[a][1]
        cx, cy = g.pts[c]
        vx, vy = g.pts[k][0] - cx, g.pts[k][1] - cy
        det = dx * (-vy) - dy * (-vx)
        if abs(det) <= 1e-9:
            raise ValueError("הישר המקביל מתלכד או מקביל לצלע %s%s" % (c_nm, k_nm))
        u = ((cx - px) * (-vy) - (cy - py) * (-vx)) / det
        v = (dx * (cy - py) - dy * (cx - px)) / det
        if u <= 1e-6 or not (0.08 <= v <= 0.92):
            raise ValueError("המקביל מ־%s אל %s%s אינו פוגש את %s%s בתוך הקטע" % (p_nm, a_nm, b_nm, c_nm, k_nm))
        S.point_at(g, d, c_nm, k_nm, v, e_nm)
        S.segment(g, d, p_nm, e_nm, w=1.2)
        pn, _ = S._free_parallel_n(g, a, b, None)
        if pn:
            S.parallel_marks(g, d, [(p_nm, e_nm), (a_nm, b_nm)], n=pn)


def _build_describe_svg(norm_desc, *, seed=0, rotate=0, size=None):
    base_text, ops, _ = _split_constructive_clauses(norm_desc)
    if not ops:
        from describe import build
        return _fix_crossing_diags(build(norm_desc, seed=seed, rotate=rotate, size=size))
    import generate as G
    import shapekit as S
    import time as _time
    gen = G.Generator(base_text, seed=seed)
    desc = gen.description
    rng = gen._rng(seed)
    deadline = _time.monotonic() + gen.cap
    G._static_checks(desc)
    tries = 8 if G._has_freedom(desc) else 1
    extra_fam = "+" + "+".join(str(op[0]) for op in ops)
    last = None
    for _attempt in range(tries):
        try:
            sol = G._solve(desc, rng, deadline)
            G._readable(desc, sol)
            G._accidents(desc, sol)
            use = G._fam_for(desc, sol, extra_fam)
            g, d = G._draw(desc, sol, rotate, use, size)
            for op in ops:
                _run_constructive_op(S, g, d, op)
            svg = S.finish(g, use)
            G._read_back(svg, desc, sol)
            return _fix_crossing_diags(svg)
        except Exception as exc:
            last = exc
    raise last

def _shape_call_norm(spec):
    shape = str(spec.get("shape", ""))
    params = dict(spec.get("parameters") or {})
    if shape == "parallelogram" and params.get("a") == params.get("b"):
        shape, params = "rhombus", {"a": params.get("a"), "angle": params.get("angle")}
    elif shape == "triangle":
        params["variant"] = "sss"
    elif shape == "trapezoid":
        if params.get("dx") == 0:
            params.pop("dx", None)
            params["variant"] = "right"
        else:
            params["variant"] = "scalene"
    return shape, params

def _shape_fam_key(shape, params):
    import hashlib as _hashlib
    if shape in ("square", "circle"):
        return "general." + shape
    ang = (
        round(min(float(params["angle"]), 180.0 - float(params["angle"])), 3)
        if "angle" in params and params["angle"] is not None
        else None
    )
    if shape == "rectangle":
        w, h = float(params["w"]), float(params["h"])
        lo, hi = min(w, h), max(w, h)
        sig = ("rect", round(hi / lo, 3))
    elif shape == "rhombus":
        if "d1" in params and "d2" in params and params["d1"] is not None:
            lo, hi = min(float(params["d1"]), float(params["d2"])), max(float(params["d1"]), float(params["d2"]))
            sig = ("rhom_d", round(hi / lo, 3))
        else:
            sig = ("rhom_a", ang)
    elif shape == "parallelogram":
        lo, hi = min(float(params["a"]), float(params["b"])), max(float(params["a"]), float(params["b"]))
        sig = ("para", round(hi / lo, 3), ang)
    elif shape == "triangle":
        s = sorted([float(params["a"]), float(params["b"]), float(params["c"])])
        sig = ("tri", round(s[1] / s[0], 3), round(s[2] / s[0], 3))
    elif shape == "trapezoid":
        a, b, h = float(params["a"]), float(params["b"]), float(params["h"])
        dx = float(params.get("dx", 0.0) or 0.0)
        lo = min(x for x in (a, b, h) if x > 0)
        sig = ("trap", params.get("variant", "scalene"), round(a / lo, 3), round(b / lo, 3), round(h / lo, 3), round(dx / lo, 3))
    else:
        sig = (shape,)
    return "general.%s-%s" % (shape, _hashlib.sha256(repr(sig).encode("utf-8")).hexdigest()[:6])

def _build_shape_svg(spec):
    import shapekit as SK
    shape, params = _shape_call_norm(spec)
    fam = _shape_fam_key(shape, params)
    g, _ = SK.shape(
        shape,
        rotate=int(spec.get("rotate", 0) or 0),
        names=str(spec.get("names") or ""),
        marks=True,
        fam=fam,
        **params,
    )
    return SK.finish(g, fam)
"""
exec(_CONSTRUCTIVE_DESCRIBE_SRC, globals())
MIDDLE_BRIDGE = 'import json\nimport re\nfrom pathlib import Path\n' + _FIX_CROSSING_DIAGS_SRC + _CONSTRUCTIVE_DESCRIBE_SRC + '''
LEVELS = json.loads((Path(__file__).parent / "levels.json").read_text(encoding="utf-8"))
def _recorded_figure(spec):
    if spec["kind"] == "coordinate_plane":
        from figkit_plus import plane, wide
        points = {p["name"]: (p["x"], p["y"]) for p in spec["points"]}
        builder = wide if spec.get("placement") == "wide" else plane
        curves = [
            (lambda x, a=float(c["a"]), b=float(c["b"]), cc=float(c["c"]): a * x * x + b * x + cc, (c.get("label") or None))
            for c in spec.get("curves") or ()
        ]
        dashed = [((d[0][0], d[0][1]), (d[1][0], d[1][1])) for d in spec.get("dashed_segments") or ()]
        kwargs = {
            "points": [(xy, name) for name, xy in points.items()],
            "solid": [(points[a], points[b]) for a, b in spec["segments"]],
        }
        if curves:
            kwargs["curves"] = curves
        if dashed:
            kwargs["dashed"] = dashed
        return builder(tuple(spec["xr"]), tuple(spec["yr"]), **kwargs)
    if spec["kind"] == "describe":
        desc = re.sub(r"\\(\\s*לא\\s+בסרטוט\\s*\\)", "(לא בשרטוט)", spec["description"])
        size = 230.0 if spec.get("placement") == "wide" else None
        return _build_describe_svg(desc, seed=spec.get("seed", 0), rotate=spec.get("rotate", 0), size=size)
    return _build_shape_svg(spec)
for level in LEVELS:
    if "words_share" in level:
        level["words_share"] = {int(k): v for k, v in level["words_share"].items()}
    for question in level["questions"]:
        if "_generalFigure" in question:
            svg = _recorded_figure(question.pop("_generalFigure"))
            if svg != question["fig"]:
                raise ValueError("Recorded figure differs from the compiled canonical figure")
            question["fig"] = svg
STRICT_FIGURES = True
'''


def dump(path, data):
    Path(path).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def _load_skill(skill, elementary):
    # These paths are trusted configuration, verified against skill-lock by the
    # caller before the isolated compiler process is started.
    paths = [skill / "scripts", skill / "scripts/lib"] if elementary else [skill]
    sys.path[:0] = [str(p) for p in paths]


def _elementary_math(ast, grade, H, *, blank=False, number_spellings=None):
    kind = ast["type"]
    if kind == "number":
        if number_spellings:
            from numeric_literals import printed_number
            spelling = printed_number(ast, number_spellings)
            if spelling is not None:
                return html.escape(spelling.replace("-", "−"))
        return H.fmt(ast["numerator"], grade) if ast["denominator"] == 1 else H.frac(ast["numerator"], ast["denominator"], grade)
    if kind == "symbol":
        if blank and ast["name"] == "x":
            return "___"
        raise GeneralSourceError("ELEMENTARY_SYMBOL", "The elementary adapter has no approved symbolic-variable typography")
    if kind == "constant":
        raise GeneralSourceError("ELEMENTARY_SYMBOL", "The elementary adapter has no approved typography for a named constant")
    op, args = ast["op"], ast["args"]
    if op == "sqrt":
        raise GeneralSourceError("ELEMENTARY_SQRT", "Roots are outside elementary signs")
    if op == "power":
        if grade in ("א", "ב", "ג"):
            raise GeneralSourceError("ELEMENTARY_POWER", "Power typography starts in grade four")
        return "(" + _elementary_math(args[0], grade, H, blank=blank, number_spellings=number_spellings) + ")<sup>" + _elementary_math(args[1], grade, H, blank=blank, number_spellings=number_spellings) + "</sup>"
    operator = {"add": "+", "subtract": "-", "multiply": "*", "divide": ":"}[op]
    values = []
    for index, arg in enumerate(args):
        value = _elementary_math(arg, grade, H, blank=blank, number_spellings=number_spellings)
        if _needs_brackets(op, index, arg, grade):
            value = "(" + value + ")"
        values.append(value)
    return (" " + H.op(operator, grade) + " ").join(values)


_PRECEDENCE = {"add": 1, "subtract": 1, "multiply": 2, "divide": 2}


def _needs_brackets(parent, index, child, grade):
    """Brackets that change the reading stay; "(124 − 38) + 15" loses its pair.

    A first operand is read first in any case. Before the order of operations
    is taught (grade four), a later product inside a sum keeps its brackets,
    because a pupil who reads from left to right would get another value.
    """
    if child["type"] != "operation":
        return False
    if child["op"] not in _PRECEDENCE:
        return child["op"] != "power"  # a power prints its own bracketed base
    outer, inner = _PRECEDENCE[parent], _PRECEDENCE[child["op"]]
    if inner < outer:
        return True
    if index == 0:
        return False
    if inner > outer:
        return grade in ("א", "ב", "ג")
    return parent in ("subtract", "divide")


def _notation(span):
    names = span["names"]
    if span["type"] == "angle":
        return "\\angle{" + names + "}"
    if span["type"] == "triangle":
        return "\\tri " + names
    return names


# Both pinned middle emitters support these macros in native math islands.
# Unicode relation glyphs can instead select an unshipped fallback font.
_MIDDLE_RELATIONS = str.maketrans({"≤": r"\leq", "≥": r"\geq", "≠": r"\neq"})


def _middle_math(text):
    return "$" + text.translate(_MIDDLE_RELATIONS) + "$"


def _formula(notation, grade, H):
    text = _formula_text(notation, grade, H)
    return H.ltr(text) if H else _middle_math(text)


def _formula_text(notation, grade, H):
    """The printed contents of one formula, before its direction wrapper."""
    from compact_authoring import display_parts, schoolbook_tokens
    number_grade = LETTERS.index(grade) + 1 if H else grade
    tokens = schoolbook_tokens(notation, number_grade) if H else None
    if tokens is not None:
        # Reconstruct the exact checked operands and brackets. Adding brackets
        # around a product in a sum would reveal which operation comes first.
        rendered = []
        previous = None
        for token in tokens:
            if token in ("(", ")", "___"):
                rendered.append(token)
            elif token in ("=", "<", ">", "≤", "≥", "≠"):
                rendered.append(" " + html.escape(token) + " ")
            elif token in ("+", "-", "*", "/"):
                sign = H.op(":" if token == "/" else token, grade)
                unary = token == "-" and previous in (None, "(", "+", "-", "*", "/")
                rendered.append(sign if unary else " " + sign + " ")
            elif token.isascii() and token.isdigit() and str(int(token)) == token:
                rendered.append(H.fmt(int(token), grade))
            else:
                rendered.append(html.escape(token))
            previous = token
        return "".join(rendered)
    rendered = []
    for part in display_parts(notation, number_grade):
        if isinstance(part,str):
            if H and part.isascii() and part.isdigit() and str(int(part)) == part:
                # One side of a sign blank: a plain number in the grade's spelling.
                rendered.append(H.fmt(int(part), grade))
            else:
                rendered.append(html.escape(part.replace("-", "−")) if H else part.replace("-", "−"))
            continue
        tree, aliases, spellings = part
        if H:
            rendered.append(_elementary_math(tree,grade,H,blank=bool(aliases),number_spellings=spellings))
        else:
            # Only genuine one-letter variables sit next to their coefficient.
            # A blank or a segment name keeps the sign: 3 · ___, AB · CD.
            text = to_house_math(tree,number_spellings=spellings,
                                 schoolbook=all(re.fullmatch("[a-z]",name) for name in aliases.values()))
            # Every letter of the rendering is a symbol, also where two stand together (bx, ax^2);
            # only the house macros (\f, \g, \sqrt, \pi) are words, and they are kept.
            rendered.append(re.sub(r"\\[A-Za-z]+|[xyab]",
                                   lambda match: match[0] if match[0].startswith("\\") else aliases.get(match[0],match[0]),
                                   text))
    return " ".join(rendered)


def _span_text(span, grade, H):
    """One printed operand, unwrapped, so that a key can join two of them."""
    if span["kind"] == "formula":
        return _formula_text(span["notation"], grade, H)
    return _elementary_math(span["expression"], grade, H) if H else to_house_math(span["expression"], schoolbook=True)


def rich_text(spans, grade, H=None):
    result = []
    for span in spans:
        if span["kind"] == "text":
            result.append(html.escape(span["text"]) if H else span["text"])
        elif span["kind"] == "math":
            result.append(H.ltr(_elementary_math(span["expression"], grade, H)) if H else _middle_math(to_house_math(span["expression"], schoolbook=True)))
        elif span["kind"] == "formula":
            result.append(_formula(span["notation"],grade,H))
        elif span["kind"] == "geometry":
            result.append(_middle_math(_notation(span)))
    return "".join(result)


def _prints_calculation(item, computed, number_grade=None):
    # The same exercise can arrive both in a pupil math span and its exact
    # task. Preserve the printed span and retain the independent solution.
    if not computed or computed["question"]["kind"] != "evaluate":
        return False
    mathematics = [span for span in item["prompt"] if span["kind"] != "text"]
    if number_grade and mathematics and mathematics[-1]["kind"] == "formula":
        from compact_authoring import expression, has_written_number, schoolbook_tokens
        notation = mathematics[-1]["notation"]
        if (has_written_number(notation) or schoolbook_tokens(notation, number_grade) is not None) and not re.search(r"[<>=!≤≥≠]", notation):
            # Coordinates and named-geometry labels are display only.
            from compact_authoring import COORDINATE
            if not COORDINATE.fullmatch(notation) and not re.search(r"[A-Z]|___", notation):
                try:
                    return expression(notation, number_grade) == computed["question"]["expression"]
                except GeneralSourceError:
                    return False
    return mathematics == [{"kind": "math", "expression": computed["question"]["expression"]}]


def _task_text(solved, grade, H=None, *, notation=None):
    """Question math is always rendered from the same AST as its answer."""
    task = solved["question"]
    if notation is not None:
        return _formula(notation, grade, H)
    render = (lambda ast: _elementary_math(ast, grade, H)) if H else (lambda ast: to_house_math(ast, schoolbook=True))
    wrap = H.ltr if H else _middle_math
    kind = task["kind"]
    if kind == "figure_measure":
        figure=task["figure"]
        # Read-off tasks must not print the requested coordinate.
        # Shape measurements, however, need visible dimensions: the pinned
        # shapekit marks types but does not label constructor measurements.
        # Bind these givens directly to the same typed constructor values.
        if figure["kind"]=="shape" and task["operation"]!="side_count":
            params=figure["parameters"];shape=figure["shape"]
            n=lambda key:wrap(render({"type":"number","numerator":params[key],"denominator":1}))
            if shape=="rectangle":return "נתון: אורכי שתי צלעות סמוכות במלבן הם "+n("w")+" ו־"+n("h")+"."
            if shape=="square":return "נתון: אורך צלע הריבוע הוא "+n("a")+"."
            if shape=="triangle":return "נתון: אורכי צלעות המשולש הם "+n("a")+", "+n("b")+", "+n("c")+"."
            if shape=="rhombus":return "נתון: אורכי אלכסוני המעוין הם "+n("d1")+" ו־"+n("d2")+"."
            if shape=="trapezoid":return "נתון: אורכי בסיסי הטרפז הם "+n("a")+" ו־"+n("b")+", והגובה בין הבסיסים הוא "+n("h")+"."
            if shape=="parallelogram":return "נתון: אורכי שתי צלעות סמוכות במקבילית הם "+n("a")+" ו־"+n("b")+"."
            if shape=="polygon":return "נתון: המצולע משוכלל, ובו "+n("n")+" צלעות. אורך כל צלע הוא "+n("a")+"."
            if shape=="circle":return "נתון: רדיוס המעגל הוא "+n("r")+"."
        if figure["kind"]=="coordinate_plane" and task["operation"] in ("x_coordinate","y_coordinate"):
            axis="x" if task["operation"]=="x_coordinate" else "y"
            return "קראו את שיעור ה־"+wrap(axis)+" של הנקודה "+wrap(task["point"])+"."
        return ""
    if kind in ("gcd","lcm"):
        label = "המחלק המשותף הגדול ביותר של " if kind == "gcd" else "הכפולה המשותפת הקטנה ביותר של "
        return label + wrap(render(task["left"])) + " ושל " + wrap(render(task["right"]))
    if kind == "solve":
        return wrap(render(task["lhs"]) + " = " + render(task["rhs"]))
    if kind == "compare":
        return wrap(render(task["left"]) + " ___ " + render(task["right"]))
    if kind == "solve_system":
        return "; ".join(wrap(render(eq["lhs"])+" = "+render(eq["rhs"])) for eq in task["equations"])
    if kind == "inequality":
        return wrap(render(task["lhs"])+" "+{"lt":"<","le":"≤","gt":">","ge":"≥"}[task["relation"]]+" "+render(task["rhs"]))
    if kind == "statistics":
        return ", ".join(wrap(render(value)) for value in task["values"])
    expression = wrap(render(task["expression"]))
    if kind == "substitute":
        values = ", ".join(wrap(name + " = " + render(ast)) for name, ast in task["values"].items())
        return expression + (" עבור " if not H else " עֲבוּר " if grade in "אב" else " עבור ") + values
    return expression


def _mixed_number(value, grade, H):
    """A mixed number for an improper fraction, in the notation of each band."""
    if value.get("type") != "number" or value["denominator"] <= 1 or abs(value["numerator"]) <= value["denominator"]:
        return None
    n, d = value["numerator"], value["denominator"]
    whole, rest = divmod(abs(n), d)
    sign = "−" if n < 0 else ""
    if H:
        return sign + H.fmt(whole, grade) + H.frac(rest, d, grade)
    return sign + str(whole) + r"\f{" + str(rest) + "}{" + str(d) + "}"


_SINGULAR_UNIT_FOR_ONE = {
    "דקות": "דקה",
    "עמודים": "עמוד",
    "שקלים": "שקל",
    "תלמידים": "תלמיד",
    "ספרים": "ספר",
    "שעות": "שעה",
    "ימים": "יום",
    "כדורים": "כדור",
    "תפוזים": "תפוז",
    "קלפים": "קלף",
    "מדבקות": "מדבקה",
    "עפרונות": "עיפרון",
    "שקיות": "שקית",
    "קבוצות": "קבוצה",
    "פרחים": "פרח",
    "אחים": "אח",
}


def _unit_for_value(unit: str, result: dict) -> str:
    if result.get("type") == "expression":
        v = result.get("value")
        if isinstance(v, dict) and v.get("type") == "number" and v.get("numerator") == 1 and v.get("denominator") == 1:
            return _SINGULAR_UNIT_FOR_ONE.get(unit.strip(), unit)
    return unit


def _answer_text(solved, unit, grade, H=None, *, original_variable=None, notation=None, forms=frozenset(), sides=None):
    """Print the exact key in the written form of its question.

    ``forms`` and ``sides`` only choose a spelling (two money decimals, a mixed
    number, the compared sides as printed). They never change a value.
    """
    render = (lambda ast: _elementary_math(ast, grade, H)) if H else (lambda ast: to_house_math(ast, schoolbook=True))
    wrap = H.ltr if H else _middle_math
    # A percent sign belongs to its number, inside the formula: "30%", "x = 20%".
    # Printed after the formula as prose, the right-to-left line puts it on the wrong side.
    percent = (unit or "").strip() == "%" and solved["result"]["type"] in ("expression", "list", "solutions")
    value_wrap = (lambda text: wrap(text + "%")) if percent else wrap
    if percent:
        unit = ""
    result = solved["result"]
    if result["type"] == "expression":
        from numeric_literals import decimal_result
        decimal = decimal_result(result["value"], notation, money="money" in forms)
        if decimal is None and "decimal" in forms:
            from printed_parts import terminating_decimal
            # The item asks for a decimal; a value without one is refused at source validation.
            decimal = terminating_decimal(result["value"])
            if decimal is None:
                raise GeneralSourceError("PRINTED_ANSWER_KIND", "The item asks for a decimal and its exact answer has no finite decimal")
        mixed = _mixed_number(result["value"], grade, H) if "mixed" in forms and decimal is None else None
        answer = value_wrap(decimal if decimal is not None else mixed if mixed is not None else render(result["value"]))
    elif result["type"] == "comparison":
        sign = {"less": "<", "equal": "=", "greater": ">"}[result["relation"]]
        relation = html.escape(sign) if H else sign
        if sides:
            # The pupil sees these two sides; the key repeats them with the sign.
            answer = wrap(_span_text(sides[0], grade, H) + " " + relation + " " + _span_text(sides[1], grade, H))
        elif notation and notation.count("___") == 1:
            answer = _formula(notation.replace("___", sign), grade, H)
        else:
            answer = wrap(render(solved["question"]["left"])+" "+relation+" "+render(solved["question"]["right"]))
    elif result["type"] == "decision":
        # A verdict is printed only by _decision_text, from a claim bound to the printed question.
        raise GeneralSourceError("PRINTED_ANSWER_KIND", "A decided claim has no key without its printed question")
    elif result["type"] == "list":
        answer = ", ".join(value_wrap(render(value)) for value in result["values"]) or "אין שכיח"
    elif result["type"] == "system":
        answer = "אין פתרון בתחום ההצבה" if result["classification"] == "none" else "; ".join(", ".join(wrap(name+" = "+render(solution[name])) for name in result["variables"]) for solution in result["solutions"])
    elif result["type"] == "intervals":
        def interval(row):
            lo, hi, variable = row["lower"], row["upper"], result["variable"]
            if lo is None and hi is None:
                return "כל מספר ממשי"
            if lo is not None and hi is not None and lo == hi:
                return wrap(variable+" = "+render(lo))
            if lo is None:
                return wrap(variable+(" ≤ " if row["upperClosed"] else " < ")+render(hi))
            if hi is None:
                return wrap(variable+(" ≥ " if row["lowerClosed"] else " > ")+render(lo))
            return wrap(render(lo)+(" ≤ " if row["lowerClosed"] else " < ")+variable+(" ≤ " if row["upperClosed"] else " < ")+render(hi))
        answer = " או ".join(interval(row) for row in result["intervals"]) or "אין פתרון בתחום ההצבה"
    elif result["type"] == "coordinate_pair":
        answer = wrap("(" + render(result["x"]) + ", " + render(result["y"]) + ")")
    elif result["type"] == "text":
        txt = str(result["text"])
        if txt in ("ציר ה־x", "ציר ה־y"):
            prefix, axis = txt[:-1], txt[-1]
            answer = (html.escape(prefix) if H else prefix) + wrap(axis)
        else:
            answer = html.escape(txt) if H else txt
    else:
        if result["classification"] == "finite":
            answer = ", ".join(value_wrap(result["variable"] + " = " + render(value)) for value in result["values"])
        elif result["classification"] == "none":
            answer = "אין פתרון בתחום ההצבה"
        else:
            answer = "כל מספר ממשי בתחום ההצבה"
    if unit:
        unit_disp = _unit_for_value(unit, result)
        answer += " " + (html.escape(unit_disp) if H else unit_disp)
    conditions = solved["domain"]["conditions"]
    if conditions:
        domain = []
        for condition in conditions:
            # Elementary symbolic denominator restrictions are not supported.
            condition_math = render(condition["expression"])
            if original_variable:
                condition_math = re.sub(r"(?<![A-Za-z])x(?![A-Za-z])", original_variable, condition_math)
            domain.append(wrap(condition_math + (" שונה מאפס" if H else " \\neq 0")))
        answer += ". תחום ההצבה: " + ", ".join(domain)
    return answer


def _decision_text(decision, grade, H=None):
    """Print a computed verdict and the exact calculations behind it.

    The words are fixed and the numbers are the kernel's. When a calculation
    has no approved typography in this grade, the verdict stands alone.
    """
    render = (lambda ast: _elementary_math(ast, grade, H)) if H else (lambda ast: to_house_math(ast, schoolbook=True))
    wrap = H.ltr if H else _middle_math
    verdict = decision.verdict(pointed=bool(H) and grade in "אב")
    reasons = []
    try:
        for step in decision.steps:
            if step[0] == "value":
                uneven = (step[1]["op"] == "divide" and step[2].get("denominator", 1) != 1
                          and all(arg.get("type") == "number" and arg["denominator"] == 1 for arg in step[1]["args"]))
                if H and grade in "אבגד" and uneven:
                    continue  # before grade five a quotient is not written as a fraction
                reasons.append(wrap(render(step[1]) + " = " + render(step[2])))
            elif H:
                dividend, divisor, quotient, remainder = step[1:]
                division = wrap(render({"type": "operation", "op": "divide", "args": [dividend, divisor]})
                                + " = " + render(quotient))
                if remainder["numerator"]:
                    division += " (" + ("שְׁאֵרִית" if grade in "אב" else "שארית") + " " + wrap(render(remainder)) + ")"
                reasons.append(division)
            else:
                dividend, divisor, quotient, remainder = step[1:]
                product = {"type": "operation", "op": "multiply", "args": [divisor, quotient]}
                whole = product if not remainder["numerator"] else {"type": "operation", "op": "add", "args": [product, remainder]}
                reasons.append(wrap(render(dividend) + " = " + to_house_math(whole)))
    except (GeneralSourceError, ValueError):
        reasons = []
    text = html.escape(verdict) if H else verdict
    return text + (". " + ", ".join(reasons) if reasons else "")


# The refusals of the pinned figure constructors: a shape they will not draw
# and a layout their checker refuses. Anything else is a fault, not a refusal.
FIGURE_REFUSALS = ("DescribeError", "GenerateError", "SolidUndrawable", "ShapeError", "LayoutError", "ValueError")


def figure_refused(exc):
    """Whether an exception of a figure constructor is one of its refusals."""
    return any(cls.__name__ in FIGURE_REFUSALS for cls in type(exc).__mro__)


def _wider(span, limit=10):
    """An axis window two units wider: one unit on each side, both on one side at the limit."""
    low, high = span[0] - 1, span[1] + 1
    if high > limit:
        low, high = low - (high - limit), limit
    if low < -limit:
        low, high = -limit, min(limit, high + (-limit - low))
    return [low, high]


def _shape_call(fig):
    """The pinned constructor and its arguments for a validated shape.

    A shape whose given measures have only one reading is drawn as that
    shape: a parallelogram with equal adjacent sides is the rhombus with that
    side and angle, and a trapezoid whose leg leaves the base at offset 0 is
    the right trapezoid. Everything else is passed on unchanged.
    """
    shape, params = fig["shape"], dict(fig["parameters"])
    if shape == "parallelogram" and params.get("a") == params.get("b"):
        return "rhombus", {"a": params["a"], "angle": params["angle"]}
    if shape == "triangle":
        params["variant"] = "sss"
    elif shape == "trapezoid":
        if params.get("dx") == 0:
            params.pop("dx")
            params["variant"] = "right"
        else:
            params["variant"] = "scalene"
    return shape, params


def _figure(fig, elementary, index, work):
    """Invoke only explicit trusted skill constructors with validated fields."""
    kind = fig["kind"]
    if elementary:
        import svg_elementary_ext as SX
        if kind == "grid_shape":
            svg = SX.area_grid_shape(fig["cells"])
        elif kind == "solid":
            svg = SX.polyhedron_3d(kind="triangular_prism" if fig["shape"] == "prism" else fig["shape"], dims=tuple(fig["dimensions"]))
        else:
            raise ValueError("Unsupported elementary geometry figure")
    elif kind=="coordinate_plane":
        from figkit_plus import plane, wide
        points={p["name"]:(p["x"],p["y"]) for p in fig["points"]}
        curves=[
            (lambda x, a=float(c["a"]), b=float(c["b"]), cc=float(c["c"]): a * x * x + b * x + cc, (c.get("label") or None))
            for c in fig.get("curves") or ()
        ]
        dashed=[((d[0][0],d[0][1]),(d[1][0],d[1][1])) for d in fig.get("dashed_segments") or ()]
        limit=12 if curves else 10
        pts_arg=[(xy,name) for name,xy in points.items()]
        solid_arg=[(points[a],points[b]) for a,b in fig["segments"]]
        # Coordinate object identity is measured from actual point sets / curves by
        # figkit.figure_family. A Euclidean fam tag would incorrectly collapse
        # distinct coordinate graphs into one declared shape (G76 contract).
        def _draw_cp(xr_v, yr_v, place):
            fn=wide if place=="wide" else plane
            kw={"points":pts_arg,"solid":solid_arg}
            if curves:
                kw["curves"]=curves
            if dashed:
                kw["dashed"]=dashed
            return fn(tuple(xr_v),tuple(yr_v),**kw)
        place0="wide" if fig.get("placement")=="wide" else "side"
        candidates=[(fig["xr"],fig["yr"],place0),(_wider(fig["xr"],limit),_wider(fig["yr"],limit),place0)]
        if place0!="wide":
            candidates.append((fig["xr"],fig["yr"],"wide"))
            candidates.append((_wider(fig["xr"],limit),_wider(fig["yr"],limit),"wide"))
        svg=None
        last_exc=None
        for xr_v,yr_v,pl_v in candidates:
            try:
                svg=_draw_cp(xr_v,yr_v,pl_v)
                if [xr_v,yr_v]!=[fig["xr"],fig["yr"]] or (fig.get("placement") and pl_v!=fig.get("placement")) or (not fig.get("placement") and pl_v=="wide"):
                    fig={**fig,"xr":xr_v,"yr":yr_v,"placement":pl_v}
                break
            except Exception as exc:  # noqa: BLE001 - only the skill's layout refusal is retried
                if type(exc).__name__!="LayoutError":
                    raise
                last_exc=exc
        if svg is None:
            raise last_exc
    elif kind == "describe":
        desc = re.sub(r"\(\s*לא\s+בסרטוט\s*\)", "(לא בשרטוט)", fig["description"])
        size = 230.0 if fig.get("placement") == "wide" else None
        svg = _build_describe_svg(desc, seed=fig.get("seed", 0), rotate=fig.get("rotate", 0), size=size)
    else:
        svg = _build_shape_svg(fig)
    path = work / "figures" / f"q{index}.svg"
    path.write_text(svg, encoding="utf-8")
    dump(path.with_suffix(".json"), {"version": 1, "constructorInput": fig, "sha256": hashlib.sha256(svg.encode("utf-8")).hexdigest()})
    return svg, path.relative_to(work).as_posix(), fig


def compile_source(lesson, validated, scope, skill_path, work, *, printed_answers=None, printed_fractions=False):
    """Write skill build inputs. A caller must still run every applicable gate.

    ``validated`` is revalidated rather than trusting deserialized evidence.
    Elementary unsupported prose/proof answers require a real Ledger proof and
    are refused before build inputs. Middle-school prose remains explicitly
    unverified; all unchanged proof/didactic gates must still run.
    """
    checked = validate_source(lesson, validated["source"], scope)
    source, evidence = checked["source"], checked["evidence"]
    work = Path(work); skill = Path(skill_path)
    work.mkdir(parents=True, exist_ok=True)
    dump(work / "general-source.json", source)
    dump(work / "general-evidence.json", evidence)
    elementary = scope["topic"]["skillId"] == "elementary"
    refused = [row for row in evidence["unverifiedAnswers"] if row.get("kind") not in ("label", "open", "decision")]
    if refused and elementary:
        where = re.fullmatch(r"q([1-9][0-9]?)-i([1-9])", refused[0]["itemId"])
        raise GeneralSourceError("UNVERIFIED_ANSWERS", "This draft contains prose or proof answers without an implemented exact verifier; no deliverable was compiled",
                                 question=int(where[1]) if where else None, item=int(where[2]) if where else None)
    if printed_fractions:
        from fraction_lesson import eligible
        if not elementary or not eligible(lesson):
            raise GeneralSourceError("FRACTION_SCOPE", "Printed fractions require the supported lesson scope")
    if printed_answers is not None and not elementary:
        raise GeneralSourceError("PRINTED_TASK_MISMATCH", "Counting evidence must belong to an elementary worksheet")
    _load_skill(skill, elementary)
    (work / "figures").mkdir(exist_ok=True)
    # The question being compiled. A refusal raised there names that question;
    # a position the raiser already recorded (question and item) is kept.
    cursor = {"question": None}
    try:
        if elementary:
            _compile_elementary(lesson, source, evidence, scope, skill, work, printed_answers=printed_answers, printed_fractions=printed_fractions, cursor=cursor)
        else:
            _compile_middle(lesson, source, evidence, scope, skill, work, cursor=cursor)
    except GeneralSourceError as error:
        raise (error.at(cursor["question"]) if cursor["question"] else error)
    return {"skill": scope["topic"]["skillId"], "work": str(work), "sourcePath": str(work / "worksheet-source.json"), "evidencePath": str(work / "general-evidence.json"), "unverifiedAnswerCount": len(evidence["unverifiedAnswers"]),
            # For a teacher note: which printed answers no kernel verified, and which items have no key.
            "unverifiedAnswers": [{"question": row.get("question"), "item": row.get("item"), "kind": row.get("kind", "review")}
                                  for row in evidence["unverifiedAnswers"]],
            "reviewRequired": True}


_PARTS_NUMBER = re.compile(r"(?<![.\d])\d{4,}(?![\d])")


def _elementary_item(lesson, question, item, computed, n, j, grade, H, ledger, *, intro_spans, printed_answers, printed_fractions):
    """Render one item: the pupil line and its key, each bound to what is printed.

    Every binder either proves that the prompt already shows the exercise or
    raises. The typed task is printed after the prompt only by shows_task.
    """
    item_id = f"q{n}-i{j}"
    number_grade = lesson["gradeNumber"]
    notation = item["answer"].get("notation")
    figure_task = item["answer"]["kind"] == "figure"
    prompt = rich_text(item["prompt"], grade, H)
    seen = dict(question, intro=intro_spans)
    if computed is None:
        # A label is the author's own plain Hebrew, escaped. An open item has
        # no key: a fixed line sends it to the teacher. Neither enters the ledger.
        if item["answer"]["kind"] == "label":
            return prompt + ' <div class="ansline"></div>', html.escape(item["answer"]["text"])
        return prompt + ' <div class="open-work"></div>', html.escape(TEACHER_CHECK)
    if not figure_task and computed["question"].get("kind") == "decide":
        decision = bind_decision(seen, item, computed, number_grade)
        # A fresh calculation, not a model-provided answer or boolean.
        repeated = validate_and_solve_task(item["answer"]["task"])
        ledger.claim(f"{n}.{j}", "תוצאת המשימה המתמטית המודפסת בלבד", (repeated == computed, computed), method="sympy")
        ledger.claim(f"{n}.{j}.decision", "ההכרעה המודפסת היא הכרעת הטענה שבשאלה",
                     (repeated["result"]["holds"] is decision.holds, decision.proof), method="closed_form")
        return prompt + ' <div class="ansline"></div>', _decision_text(decision, grade, H)
    forms = frozenset() if figure_task else answer_form(seen, item, computed)
    keyed = computed if figure_task else narrowed(computed, chosen_solutions(seen, item, computed))
    answer = _answer_text(keyed, item["answer"]["unit"], grade, H, notation=notation, forms=forms)
    # True once a binder has tied the key to the exercise that the prompt shows.
    bound = states_entire_task(lesson, n-1, j-1, item) or _prints_calculation(item, computed, number_grade)
    intent = (printed_intent(question, item, computed, number_grade, location=f"q{n}.item.{j}")
              or printed_table_row(question, item, computed))
    if intent:
        bound = True
        if intent["rule"] in ("write_expression", "write_division"):
            entered = _elementary_math(intent["expression"], grade, H)
            result = _elementary_math(intent.get("value", computed["result"]["value"]), grade, H)
            answer = H.ltr(entered + " = " + result)
        ledger.claim(f"{n}.{j}.intent", "הפעולות והנתונים אומתו מול השאלה המודפסת",
                     intent, method="closed_form")
    visible = match_printed_task(item, computed, number_grade)
    if visible:
        bound = True
        if visible.label:
            answer = html.escape(visible.label) + " (" + answer + ")"
        ledger.claim(f"{n}.{j}.visible", "התשובה אומתה מול הביטוי המודפס",
                     visible.proof, method="closed_form")
    if printed_fractions:
        from fraction_lesson import printed_evidence
        proof = printed_evidence(question, j - 1, computed)
        ledger.claim(f"{n}.{j}.printed", "תשובה שנבדקה מול השברים המודפסים", proof, method="closed_form")
        bound = True
    guard_counting_input(lesson, question, item, computed)
    # Multi-part keys and the fail-closed guard for several blanks.
    binding = bind_parts(question, item, computed, number_grade)
    if printed_answers is not None:
        from counting_lesson import answer_from_prompt
        counted = answer_from_prompt(intro_spans, item["prompt"])
        if type(counted) is not int or counted != printed_answers[item_id]:
            raise GeneralSourceError("PRINTED_TASK_MISMATCH", "The printed words and exact counting key disagree")
        bound = True
        ledger.claim(f"{n}.{j}.printed", "תשובה שנבדקה מול המילים המודפסות",
                     {"countFromWords": counted, "evaluated": computed["result"]["value"]}, method="closed_form")
    if binding:
        # The key answers every blank. The prompt shows the givens unless the
        # binder read them from the typed task of a prompt without numbers.
        bound = bound or binding.proof.get("givens") != "task"
        # Tuples are formulas computed here; strings are prose and are escaped.
        answer = "".join(H.ltr(_PARTS_NUMBER.sub(lambda m: H.fmt(int(m[0]), grade), p[0])) if isinstance(p, tuple)
                         else html.escape(p) for p in binding.parts)
        ledger.claim(f"{n}.{j}.printed", "התשובה לכל מקום ריק חושבה מנתוני השאלה המודפסים",
                     binding.proof, method="closed_form")
    if not figure_task:
        sign = comparison_blank(item, computed, number_grade)
        if sign:
            bound = True
            answer = _answer_text(computed, item["answer"]["unit"], grade, H, sides=sign["sides"])
            ledger.claim(f"{n}.{j}.sign", "סימן ההשוואה אומת מול שני האגפים המודפסים",
                         {"rule": sign["rule"], "left": sign["left"], "right": sign["right"]}, method="closed_form")
        calculation = printed_calculation(question, item, computed, number_grade)
        if calculation:
            bound = True
            ledger.claim(f"{n}.{j}.calculation", "התשובה היא ערך התרגיל המודפס", calculation, method="closed_form")
    show = not bound and (shows_task(seen, item, computed, middle_geometry=False) or needs_printed_task(lesson, n-1, j-1, item))
    task_text = _task_text(computed, grade, H, notation=notation) if show else ""
    # A fresh calculation, not a model-provided answer or boolean.
    repeated = solve_figure_task(question["figure"],item["answer"]["operation"],item["answer"].get("point")) if figure_task else validate_and_solve_task(item["answer"]["task"])
    ledger.claim(f"{n}.{j}", "תוצאת המשימה המתמטית המודפסת בלבד", (repeated == computed, computed), method="closed_form" if figure_task else "sympy")
    return prompt + " " + task_text + '<div class="ansline"></div>', answer


def _compile_elementary(lesson, source, evidence, scope, skill, work, *, printed_answers=None, printed_fractions=False, cursor=None):
    cursor = {} if cursor is None else cursor  # compile_source reads the question being compiled
    import ws_html as H
    from content_truth import Ledger
    grade = LETTERS[lesson["gradeNumber"] - 1]
    ab = lesson["gradeNumber"] <= 2
    solved = {row["itemId"]: row["computed"] for row in evidence["computations"]}
    if printed_answers is not None:
        validate_counting_values(lesson, solved, printed_answers)
    ledger = Ledger(str(work / "verified.json"))
    qs, canon, n = [], [], 0
    for section in source["sections"]:
        for question in section["questions"]:
            n += 1; pieces, items, answers, source_items = [], [], [], []
            cursor["question"] = n
            revised_intro = place_intro(lesson, question)
            intro_spans = [{"kind":"text","text":revised_intro}] if revised_intro else question["intro"]
            intro = rich_text(intro_spans, grade, H)
            sec_hdr = ""
            if question is section["questions"][0] and section["title"] != source["title"] and len(source["sections"]) > 1:
                sec_hdr = '<div class="reminder section-title">' + html.escape(section["title"]) + '</div>'
            if "table" in question:
                table = question["table"]
                pieces.append('<table class="work-table" dir="rtl"><thead><tr>' + ''.join('<th>'+rich_text(c, grade, H)+'</th>' for c in table["head"]) + '</tr></thead><tbody>' + ''.join('<tr>'+''.join('<td>'+rich_text(c, grade, H)+'</td>' for c in row)+'</tr>' for row in table["rows"]) + '</tbody></table>')
            figpath = None
            if "figure" in question:
                svg, figpath, _drawn = _figure(question["figure"], True, n, work)
                measurement=measure_elementary_svg(question["figure"],svg)
                if not measurement[0]:
                    raise GeneralSourceError("UNVERIFIED_FIGURE","The rendered elementary figure has no passing measured-SVG assertion", question=n)
                ledger.claim(str(n),"בדיקת הנתונים בשרטוט המודפס",measurement,method="figure_assert")
                pieces.append(H.fig(svg))
            for j, item in enumerate(question["items"], 1):
                item_id = f"q{n}-i{j}"; computed = solved.get(item_id)
                if computed is None and item["answer"]["kind"] not in ("label", "open"):
                    raise GeneralSourceError("UNVERIFIED_ANSWERS", "An elementary answer has no exact verifier", question=n, item=j)
                try:
                    body, answer = _elementary_item(lesson, question, item, computed, n, j, grade, H, ledger,
                                                    intro_spans=intro_spans, printed_answers=printed_answers,
                                                    printed_fractions=printed_fractions)
                except GeneralSourceError as error:
                    # A later stage replaces exactly this question.
                    raise error.at(n, j)
                pieces.append('<div class="sub">'+LETTERS[j-1]+'. '+body+'</div>')
                items.append(H.plain(body)); answers.append(answer)
                source_items.append({"id": item_id, "label": LETTERS[j-1], "text": H.plain(body), "answer": H.plain(answer), "task": computed["question"], "verificationId": f"{n}.{j}"}
                                    if computed else
                                    {"id": item_id, "label": LETTERS[j-1], "text": H.plain(body), "answer": H.plain(answer), "task": None,
                                     "verification": "unverified label; teacher review required" if item["answer"]["kind"] == "label"
                                     else "no key; the teacher checks this item"})
            q = {"n": str(n), "intro": H.plain(intro), "items": items, "answer": H.plain(H.keyed(answers)), "star": question["star"]}
            if figpath:
                q["fig"] = figpath
            qs.append((q, sec_hdr + intro, ''.join(pieces), H.keyed(answers)))
            canon.append({"id": f"q{n}", "n": n, "section": section["title"], "conceptIds": section["conceptIds"], "intro": intro_spans, "table": question.get("table"), "figure": question.get("figure"), "items": source_items})
    cursor["question"] = None
    # The pinned content schema is {n, intro, items, answer, fig}. The star stays
    # in the HTML, where G50 counts it; in content.json the pinned difficulty
    # proxy (G61) would add two points to exactly the three challenge questions.
    gate_questions = [{k: v for k, v in q[0].items() if k != "star"} for q in qs]
    from claim_words import register
    register(ledger, gate_questions)
    ledger.save()
    meta = {"band": "elementary-ab" if ab else "elementary", "grade": grade, "level": {"a":"א", "b":"ב", "e":"מצוינות"}[lesson["level"]], "topic": source["title"], "topic_id": scope["topic"]["sourceTopicId"], "domain": scope["topic"]["domain"]}
    dump(work / "content.json", {"meta": meta, "questions": gate_questions})
    dump(work / "worksheet-source.json", {"version": 4, "meta": dict(meta, gradeNumber=lesson["gradeNumber"], levelCode={"a":"A", "b":"B", "e":"E"}[lesson["level"]], topicId=lesson["topicId"]), "questions": canon, "reviewRequired": True})
    template = (skill / "assets/worksheet_template_elementary.html").read_text(encoding="utf-8")
    head = template.split("<body", 1)[0]
    # Keep long answer keys readable even when they continue across a page break.
    answer_layout = ("table.ans td{padding:8px}"
                     "table.ans tr:nth-last-child(-n+6):not(:last-child){break-after:avoid}")
    head = head.replace('</head>', '<style>'+answer_layout+'.answers span.ltr{direction:ltr;unicode-bidi:isolate;display:inline-block;white-space:nowrap}.work-table{border-collapse:collapse;width:100%;margin:8px 0}.work-table td,.work-table th{border:1px solid #9cb5c8;padding:6px;text-align:center}.section-title{font-size:18px;color:#286ca1}.rule-box{margin:8px 0 10px;padding:8px 12px;border:1px solid #93c5fd;border-radius:6px;background:#f8fafc}.open-work{min-height:3.2cm;margin:4px 0 8px;border:1px dashed #9cb5c8;border-radius:6px}</style></head>', 1)
    body = ['<body class="'+('band-ab' if ab else 'band-gd' if lesson["gradeNumber"]<=4 else 'band-hv')+'">', '<div class="unit">'+html.escape(source["title"])+'</div><hr class="unit-rule">', '<div class="subtitle">'+LEVELS[lesson["level"]]+' · כיתה '+grade+'׳</div>', '<div class="details"><span>שם: ____________________</span><span>כיתה: ________</span><span>תאריך: __________</span></div>', '<p class="rule-box">'+rich_text(source["rule"], grade, H)+'</p>', '<ol class="questions">']
    for q, intro, rendered, answer in qs:
        body.append('<li'+(' class="starred"' if q["star"] else '')+'>'+('<span class="star"></span> ' if q["star"] else '')+intro+rendered+'</li>')
    body += ['</ol><div class="goodluck">'+('בְּהַצְלָחָה!' if ab else 'בהצלחה!')+'</div>', '<div class="answers"><h2>'+('תְּשׁוּבוֹת סוֹפִיּוֹת' if ab else 'תשובות סופיות')+'</h2><table class="ans">']
    for q, intro, rendered, answer in qs:
        body.append('<tr><td class="qn">'+H.ltr(q["n"]+'.')+'</td><td>'+answer+'</td></tr>')
    body.append('</table></div></body></html>')
    (work / "sheet.html").write_text(head+'\n'.join(body), encoding="utf-8")


def _compile_middle(lesson, source, evidence, scope, skill, work, *, cursor=None):
    cursor = {} if cursor is None else cursor  # compile_source reads the question being compiled
    from general_source import ANALYTIC_GRAPH_TOPIC_IDS, geometry_topic
    has_any_fig = any("figure" in q or q.get("drawingFromWords") for s in source["sections"] for q in s["questions"])
    analytic_algebra_only = scope["topic"].get("topicId") in ANALYTIC_GRAPH_TOPIC_IDS and not has_any_fig
    is_geo_topic = bool(geometry_topic(scope) and not analytic_algebra_only) if scope.get("topic", {}).get("domain") else None
    solved = {row["itemId"]: row["computed"] for row in evidence["computations"]}
    qs, answers, canon, n = [], [], [], 0
    words_share={}
    printed_checks = {}
    for section in source["sections"]:
        first = n + 1
        for question in section["questions"]:
            n += 1; items, answer_items, source_items = [], [], []
            cursor["question"] = n
            intro = rich_text(question["intro"], lesson["gradeNumber"])
            q = {"n": n, "intro": intro, "star": question["star"], "items": items, "to_prove": []}
            solutions = [solved.get(f"q{n}-i{j}") for j in range(1, len(question["items"]) + 1)]
            bank = matching_solution_choices(question, solutions, lesson["gradeNumber"])
            if bank:
                options, reused = bank
                q["given"] = [rich_text([option], lesson["gradeNumber"]) for option in options]
                if reused:
                    intro += " אפשר לבחור אותו פתרון ליותר ממשוואה אחת."
                    q["intro"] = intro
            if question.get("drawingFromWords"):
                words_share[n]="משימת סרטוט על סמך נתונים מילוליים; מקום הסרטוט נשמר ריק"
            if n == first and not (len(source["sections"]) == 1 and section["title"] == source["title"]):
                q["part"] = [section["title"], str(first)+"–"+str(first+len(section["questions"])-1)]
            if "figure" in question:
                try:
                    q["fig"], path, drawn = _figure(question["figure"], False, n, work)
                except Exception as exc:  # noqa: BLE001 - only the pinned constructors' refusals are named
                    if not figure_refused(exc):
                        raise
                    # A figure the pinned constructors refuse names its question, which a later stage replaces.
                    raise GeneralSourceError("SOURCE_FIGURE", "The pinned skill cannot draw this figure").at(n) from None
                q["_generalFigure"] = drawn
            if "table" in question:
                table = question["table"]
                q["table"] = {"head": [rich_text(c, lesson["gradeNumber"]) for c in table["head"]], "rows": [[rich_text(c, lesson["gradeNumber"]) for c in row] for row in table["rows"]], "hcol": True}
            for j, item in enumerate(question["items"], 1):
                item_id = f"q{n}-i{j}"; computed = solved.get(item_id)
                prompt = rich_text(item["prompt"], lesson["gradeNumber"])
                try:
                    printed = (percentage_evidence(lesson, question["intro"], item, computed)
                               or printed_table_row(question, item, computed))
                    bound = match_printed_task(item, computed, lesson["gradeNumber"])
                    label = printed_solve(item["prompt"], computed["question"], lesson["gradeNumber"]) if computed else None
                    sign = comparison_blank(item, computed, lesson["gradeNumber"]) if computed else None
                    calculation = printed_calculation(question, item, computed, lesson["gradeNumber"]) if computed else None
                    decision = bind_decision(question, item, computed, lesson["gradeNumber"]) if computed else None
                except GeneralSourceError as error:
                    # A later stage replaces exactly this question.
                    raise error.at(n, j)
                if isinstance(label, str) and label != computed["question"]["variable"]:
                    # Use the original, verified variable in the answer, its conditions and the skill targets.
                    computed = deepcopy(computed)
                    computed["result"]["variable"] = label
                    computed["domain"]["variables"] = [label]
                if isinstance(label, str):
                    printed = {"rule": "printed_equation", "variable": label}
                elif computed and item["answer"].get("printedVariable"):
                    # The question's own letter, which the compiler wrote as x (rename_unknown).
                    label = item["answer"]["printedVariable"]
                    computed = deepcopy(computed)
                    computed["result"]["variable"] = label
                    computed["domain"]["variables"] = [label]
                if bound:
                    printed = bound.proof
                if sign:
                    printed = {"rule": sign["rule"], "left": sign["left"], "right": sign["right"]}
                if calculation and not printed:
                    printed = calculation
                if decision:
                    printed = decision.proof
                if printed:
                    printed_checks[item_id] = printed
                show_task = (computed and not printed and not _prints_calculation(item, computed, lesson["gradeNumber"])
                             and shows_task(question, item, computed, middle_geometry=is_geo_topic))
                body = prompt+(" "+_task_text(computed, lesson["gradeNumber"], notation=item["answer"].get("notation")) if show_task else "")
                # The key prints only the solutions that the item's words ask for.
                keyed = narrowed(computed, chosen_solutions(question, item, computed)) if computed and not decision else computed
                answer = _answer_text(keyed, item["answer"]["unit"], lesson["gradeNumber"], original_variable=label, notation=item["answer"].get("notation"),
                                      forms=answer_form(question, item, computed), sides=sign["sides"] if sign else None) if computed and not decision else rich_text(item["answer"]["text"], lesson["gradeNumber"]) if not computed else _decision_text(decision, lesson["gradeNumber"])
                if bound and bound.label:
                    answer = bound.label + " (" + answer + ")"
                space=280 if question.get("drawingFromWords") and j==len(question["items"]) else 46 if question["star"] else 32
                # The item's stated givens. Without a printed task, the numbers of a
                # shared story live in the intro, and the pinned checks must see them there.
                given = [body] if show_task or not computed or not carries_data(question["intro"]) else [body, intro]
                row = {"label": LETTERS[j-1], "text": body, "space": space, "answer": answer, "given": given, "to_prove": []}
                result = computed["result"] if computed else {}
                if result.get("classification") == "finite" and result.get("variable"):
                    row["variables"] = computed["domain"]["variables"]
                    row["to_prove"] = [{"type":"find", "quantity":"variable", "of":result["variable"], "value":answer}]
                elif computed:
                    # A typed numeric/algebraic task has an exact private
                    # result, even when that result is a list or interval.
                    row["variables"] = computed["domain"]["variables"]
                    row["to_prove"] = [{"type":"find", "quantity":"value", "what":"תוצאת המשימה המתמטית בסעיף", "value":answer}]
                else:
                    # The pinned didactic gate must retain REVIEW, not a forged
                    # relation or an empty target presented as verified.
                    row["no_target_reason"] = "תוצאה של משימה מתמטית מוקלדת; נדרש לבדוק התאמה בין הניסוח, המשימה וההקשר"
                items.append(row); answer_items.append([LETTERS[j-1], answer])
                source_items.append({"id": item_id, "label": LETTERS[j-1], "text": body, "answer": answer, "task": computed["question"] if computed else None, "verification": "typed answer and verified printed givens" if printed else "typed task only" if computed else "unverified prose/proof; owner review required"})
            qs.append(q); answers.append([n, answer_items, question["star"]])
            canon.append({"id":f"q{n}", "n":n, "intro":intro, "section":section["title"], "conceptIds":section["conceptIds"], "items":source_items, "table":question.get("table"), "figure":question.get("figure")})
    cursor["question"] = None
    if geometry_topic(scope) and not analytic_algebra_only:
        figure_topic = True
    elif analytic_algebra_only:
        figure_topic = [False, "דף משוואות אלגברי ללא סרטוטי גרפים"]
    else:
        figure_topic = [False, "הנושא אינו גיאומטריה; הוראת נועם אוסרת שרטוטים בנושא זה"]
    level = {"level": LEVELS[lesson["level"]], "key": {"a":"a", "b":"b", "e":"c"}[lesson["level"]], "grade": str(lesson["gradeNumber"]), "keep_questions": True, "figure_topic": figure_topic, "title": source["title"], "rule": rich_text(source["rule"], lesson["gradeNumber"]), "questions": qs, "answers": answers, "curriculum": {"topic":scope["topic"]["sourceTopicId"], "track":scope["topic"]["sourceTrack"]}}
    if words_share:
        # JSON object keys are strings; trusted bridge restores integer ids
        # expected by the pinned skill. Model text is never Python source.
        level["words_share"]={str(k):v for k,v in words_share.items()}
    dump(work / "levels.json", [level])
    dump(work / "worksheet-source.json", {"version":4, "meta":{"gradeNumber":lesson["gradeNumber"], "levelCode":lesson["level"], "topicId":lesson["topicId"]}, "questions":canon, "reviewRequired":True})
    verification = {"version":1, "scope":"typed tasks only", "computations":evidence["computations"], "proseReviewRequired":True}
    if printed_checks:
        verification.update(scope="typed tasks and checked printed givens", printedChecks=printed_checks)
    dump(work / "verified.json", verification)
    # Constant bridge: no provider-controlled source is interpolated as Python.
    (work / "content.py").write_text(MIDDLE_BRIDGE+'PACKAGE = "G'+str(lesson["gradeNumber"])+'-T90"\n', encoding="utf-8")


FAILURE_RECORD = "adapter-failure.json"


def _main(args, wd):
    load = lambda name: json.loads((wd / name).read_text(encoding="utf-8"))
    lesson, payload, scope = load("lesson.json"), load("model-output.json"), load("curriculum-scope.json")
    import division_facts
    import square_lesson
    import pythagoras_lesson
    import fraction_lesson
    import counting_lesson
    from triangle_lesson import VERSION, compile_triangle
    if payload.get("version") == fraction_lesson.VERSION:
        result = fraction_lesson.compile_fractions(lesson, payload, scope, args.skill, wd)
    elif payload.get("version") == counting_lesson.VERSION:
        result = counting_lesson.compile_counting(lesson, payload, scope, args.skill, wd)
    elif payload.get("version") == division_facts.VERSION:
        result = division_facts.compile_source(lesson, payload, args.skill, wd)
    elif payload.get("version") == pythagoras_lesson.VERSION:
        result = pythagoras_lesson.compile_pythagoras(lesson, payload, scope, args.skill, wd)
    elif payload.get("version") in (square_lesson.VERSION, square_lesson.INTRO_VERSION):
        result = square_lesson.compile_square(lesson, payload, scope, args.skill, wd)
    elif payload.get("version") == VERSION:
        result = compile_triangle(lesson, payload, scope, args.skill, wd)
    else:
        result = compile_source(lesson, validate_source(lesson, payload, scope), scope, args.skill, wd)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--skill", required=True); ap.add_argument("--work", required=True)
    args = ap.parse_args(); wd = Path(args.work)
    try:
        _main(args, wd)
    except GeneralSourceError as error:
        # The parent process reads this record instead of parsing a traceback
        # (skill_feedback.adapter_refusal). It holds a code and a position
        # only, never model text.
        dump(wd / FAILURE_RECORD, {"version": 1, "step": "trusted-adapter", "code": error.code,
                                   "question": error.question, "item": error.item})
        raise
