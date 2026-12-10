"""Bounded, data-only authoring contract for original worksheet drafts.

Version four separates original prose from expressions that the exact kernel
actually proves. No provider field can certify a draft or introduce code, raw
markup, file paths, renderer options, or human approvals. A successful parse is
not a pedagogical, prose, geometric-proof, or visual approval.
"""
from __future__ import annotations

from copy import deepcopy
import json
import re

from math_tasks import inspect_ast, validate_and_solve_task, MathTaskError
from general_geometry import solve_figure_task, FIGURE_OPERATIONS

CONTROL = re.compile(r"[\x00-\x08\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]")
MARKUP = re.compile(r"[<>$\\]|(?:https?|file|data):", re.I)
HEBREW = re.compile(r"[\u05d0-\u05ea]")
NIQQUD = re.compile(r"[\u05b0-\u05bc\u05c1\u05c2\u05c7]")
NAMES = re.compile(r"[A-Z]{1,12}\Z")
MAX_BYTES = 160_000
MAX_ITEMS = 180
SHAPES = {
    "rectangle": {"w", "h"}, "square": {"a"},
    "parallelogram": {"a", "b", "angle"}, "rhombus": {"d1", "d2"},
    "trapezoid": {"a", "b", "h", "dx"}, "kite": {"a", "b", "q"},
    "triangle": {"a", "b", "c"}, "polygon": {"n", "a"}, "circle": {"r"},
}


class GeneralSourceError(ValueError):
    # One-based position of the refused question and of its item, when the
    # raiser knows them. A later stage replaces that question; it must not
    # have to parse a message.
    question = None
    item = None

    def __init__(self, code, message, *, question=None, item=None):
        self.code = code
        if question is not None:
            self.question = question
        if item is not None:
            self.item = item
        super().__init__(message)

    def at(self, question, item=None):
        """Record where the refusal happened, keeping an earlier, more exact position."""
        if self.question is None:
            self.question, self.item = question, item
        return self


def bad(code, message):
    raise GeneralSourceError(code, message)


def exact(value, required, optional=()):
    if type(value) is not dict or not set(required) <= set(value) or set(value) - set(required) - set(optional):
        bad("SOURCE_SHAPE", "Unexpected or missing source fields")


def text(value, maximum=1000, empty=False):
    if (type(value) is not str or len(value) > maximum or (not empty and not value.strip())
            or CONTROL.search(value) or MARKUP.search(value)):
        bad("SOURCE_TEXT", "Text must be bounded plain text; use typed mathematics instead of markup")
    return value


def bounded_int(value, lo, hi):
    if type(value) is not int or not lo <= value <= hi:
        bad("SOURCE_NUMBER", "Integer outside supported bounds")
    return value


def rich(value, grade, *, provider=False, location=""):
    # Only the provider boundary accepts equivalent wire representations.
    # Do not infer the meaning of bare math, labels, markup or unknown objects.
    if provider:
        if type(value) in (str, dict):
            value = [value]
        if type(value) is list and 1 <= len(value) <= 30:
            from compact_authoring import provider_span_array
            value = provider_span_array(value, grade)
            value = [
                {"kind": "text", "text": span}
                if type(span) is str and HEBREW.search(span)
                and re.fullmatch(r"[א-ת\u05b0-\u05bc\u05c1\u05c2\u05c7\u05be\u05f3\u05f4 .,!?׳״:;…()\-]+", span)
                else span for span in value
            ]

    if type(value) is not list or not 1 <= len(value) <= 30:
        bad("SOURCE_RICH_TEXT", "A text block needs one to thirty typed spans" + (" at " + location if location else ""))
    for span in value:
        if type(span) is not dict:
            bad("SOURCE_RICH_TEXT", "Expected a typed span" + (" at " + location if location else ""))
        kind = span.get("kind")
        if kind == "text":
            exact(span, ("kind", "text")); text(span["text"], 1200)
            if grade >= 7 and re.search(r"[0-9A-Za-z]", span["text"]):
                bad("SOURCE_PLAIN_MATH", "Middle-school numbers and Latin names require typed spans" + (" at " + location if location else ""))
        elif kind == "math":
            exact(span, ("kind", "expression")); inspect_ast(span["expression"])
        elif kind == "formula":
            from compact_authoring import display_parts
            exact(span, ("kind", "notation"))
            display_parts(span["notation"],grade)
        elif kind == "geometry":
            exact(span, ("kind", "type", "names"))
            lengths = {"point": (1, 1), "segment": (2, 2), "triangle": (3, 3), "angle": (3, 3), "polygon": (3, 8)}
            if grade < 7 or type(span["type"]) is not str or span["type"] not in lengths or type(span["names"]) is not str or not NAMES.fullmatch(span["names"]):
                bad("SOURCE_NOTATION", "Geometry notation requires bounded uppercase names in middle school")
            low, high = lengths[span["type"]]
            if not low <= len(span["names"]) <= high or len(set(span["names"])) != len(span["names"]):
                bad("SOURCE_NOTATION", "Wrong number of distinct points")
        else:
            bad("SOURCE_RICH_TEXT", "Unsupported text span" + (" at " + location if location else ""))
    return deepcopy(value)


DRAWING_REQUEST = re.compile(
    r"(?<![א-ת])(?:ו?(?:ציירו|שרטטו|סרטטו)|(?:היעזרו|העזרו|התבוננו|הסתכלו) "
    r"ב(?:שרטוט|סרטוט|איור|ציור|תרשים)|(?:הוסיפו|השלימו|צרו|הכינו) (?:שרטוט|סרטוט|איור|ציור|תרשים))(?![א-ת])"
)


ANALYTIC_GRAPH_TOPIC_IDS = frozenset({
    "g8:functions_intro",
    "g8:slope_linear",
    "g8:systems_basic",
    "g9r:quad_func_and_eq",
    "g9r:quad_inequalities",
    "g9r:system_degree_2",
    "g9r:function_properties",
    "g9m:linear_function",
    "g9m:quad_partial",
})
COORDINATE_PLANE_TOPIC_IDS = frozenset({"g7:coordinate_system", "g7:points_on_graph"}) | ANALYTIC_GRAPH_TOPIC_IDS


def pure_geometry_topic(scope):
    """Only a pure geometry domain in the pinned curriculum permits general Euclidean drawings."""
    return scope["topic"]["domain"] in ("geometry", "analytic_geometry", "גיאומטרי", "גאומטרי")


def coordinate_plane_topic(scope):
    """Coordinate-system topics allow coordinate_plane figures and plotting from words."""
    return scope["topic"].get("topicId") in COORDINATE_PLANE_TOPIC_IDS


def coordinate_plane_only_topic(scope):
    """Return True when only coordinate_plane figures (never Euclidean shapes) are allowed."""
    return coordinate_plane_topic(scope) and not pure_geometry_topic(scope)


def geometry_topic(scope):
    """Only a geometry domain (or explicit coordinate-system topic) permits drawings."""
    return pure_geometry_topic(scope) or coordinate_plane_topic(scope)


def validate_figure(fig, scope):
    if type(fig) is not dict or not geometry_topic(scope):
        bad("DRAWING_POLICY", "This topic does not permit this figure")
    kind = fig["kind"]
    if coordinate_plane_only_topic(scope) and kind != "coordinate_plane":
        bad("DRAWING_POLICY", "Coordinate-system topics permit only coordinate_plane figures")
    middle = scope["topic"]["skillId"] == "middle"
    if kind == "coordinate_plane" and middle:
        exact(fig,("kind","xr","yr","points","segments"),("placement","curves","dashed_segments"))
        if fig.get("placement","side") not in ("side","wide"):bad("SOURCE_FIGURE","Unknown coordinate figure placement")
        raw_curves=fig.get("curves")
        has_curves=isinstance(raw_curves,list) and len(raw_curves)>0
        axis_limit=12 if has_curves else 10
        span_limit=20 if has_curves else 16
        for key in ("xr","yr"):
            span=fig[key]
            if type(span) is not list or len(span)!=2:bad("SOURCE_FIGURE","Axes need two integer bounds")
            for value in span:bounded_int(value,-axis_limit,axis_limit)
            if not span[0]<=0<=span[1] or not 2<=span[1]-span[0]<=span_limit:bad("SOURCE_FIGURE","Coordinate window must contain the origin")
        min_pts=0 if has_curves else 1
        if type(fig["points"]) is not list or not min_pts<=len(fig["points"])<=8:bad("SOURCE_FIGURE","Coordinate plane needs one to eight points")
        names=set()
        for point in fig["points"]:
            exact(point,("name","x","y"))
            if type(point["name"]) is not str or not re.fullmatch("[A-Z]",point["name"]) or point["name"] in names:bad("SOURCE_FIGURE","Points need unique uppercase names")
            names.add(point["name"]);bounded_int(point["x"],*fig["xr"]);bounded_int(point["y"],*fig["yr"])
        if len({(p["x"],p["y"]) for p in fig["points"]})!=len(fig["points"]):bad("SOURCE_FIGURE","Distinct names require distinct points")
        if type(fig["segments"]) is not list or len(fig["segments"])>10:bad("SOURCE_FIGURE","Too many coordinate segments")
        for pair in fig["segments"]:
            if type(pair) is not list or len(pair)!=2 or pair[0]==pair[1] or any(type(n) is not str or n not in names for n in pair):bad("SOURCE_FIGURE","Segments must reference existing distinct points")
        if raw_curves is not None:
            if type(raw_curves) is not list or len(raw_curves)>2:bad("SOURCE_FIGURE","Coordinate plane supports up to two curves")
            x0,x1=fig["xr"]; y0,y1=fig["yr"]
            for curve in raw_curves:
                exact(curve,("a","b","c"),("label",))
                lbl=curve.get("label")
                if lbl is not None and (type(lbl) is not str or lbl not in ("","f","g","h","p","l")):
                    bad("SOURCE_FIGURE","Curve label must be a standard function letter or empty")
                coeffs=[]
                for k in ("a","b","c"):
                    val=curve[k]
                    if type(val) not in (int,float) or abs(val)>24 or round(val*4)!=val*4:
                        bad("SOURCE_FIGURE","Curve coefficient out of bounds")
                    coeffs.append(float(val))
                ca,cb,cc=coeffs
                in_win=sum(1 for step in range(41) if y0 <= ca*(x0+(x1-x0)*step/40.0)**2 + cb*(x0+(x1-x0)*step/40.0) + cc <= y1)
                if in_win < 3:
                    bad("SOURCE_FIGURE","Curve does not pass visibly through the selected coordinate window")
        raw_dashed=fig.get("dashed_segments")
        if raw_dashed is not None:
            if type(raw_dashed) is not list or len(raw_dashed)>4:bad("SOURCE_FIGURE","Too many dashed segments")
            for pair in raw_dashed:
                if type(pair) is not list or len(pair)!=2 or pair[0]==pair[1]:bad("SOURCE_FIGURE","Dashed segment needs two distinct points")
                for pt in pair:
                    if type(pt) is not list or len(pt)!=2:bad("SOURCE_FIGURE","Dashed point needs two integer coordinates")
                    bounded_int(pt[0],*fig["xr"]);bounded_int(pt[1],*fig["yr"])
    elif kind == "shape" and middle:
        exact(fig, ("kind", "shape", "parameters", "names", "rotate"))
        shape = fig["shape"]
        if type(shape) is not str or shape not in SHAPES:
            bad("SOURCE_FIGURE", "Unknown pinned shape constructor")
        exact(fig["parameters"], SHAPES[shape])
        for k, v in fig["parameters"].items():
            bounded_int(v, 0 if k == "dx" else 1, 179 if k == "angle" else 100)
        if shape == "polygon":
            bounded_int(fig["parameters"]["n"], 3, 8)
        if shape == "triangle":
            a, b, c = (fig["parameters"][k] for k in "abc")
            if max(a, b, c) * 2 >= a + b + c:
                bad("SOURCE_GEOMETRY", "Degenerate or impossible triangle")
        count = {"triangle": 3, "circle": 1, "polygon": fig["parameters"].get("n", 0)}.get(shape, 4)
        if type(fig["names"]) is not str or not NAMES.fullmatch(fig["names"]) or len(fig["names"]) != count or len(set(fig["names"])) != count:
            bad("SOURCE_FIGURE", "Shape requires one distinct uppercase name per vertex")
        bounded_int(fig["rotate"], -180, 180)
    elif kind == "grid_shape" and not middle:
        exact(fig, ("kind", "cells"))
        cells = fig["cells"]
        if type(cells) is not list or not 1 <= len(cells) <= 8 or type(cells[0]) is not list or not 1 <= len(cells[0]) <= 10:
            bad("SOURCE_FIGURE", "Grid is bounded to eight by ten")
        if any(type(r) is not list or len(r) != len(cells[0]) or any(type(x) is not int or x not in (0, 1) for x in r) for r in cells) or not any(map(any, cells)):
            bad("SOURCE_FIGURE", "Invalid cell mask")
    elif kind == "solid" and not middle:
        exact(fig, ("kind", "shape", "dimensions"))
        if fig["shape"] not in ("box", "cube", "prism", "pyramid") or type(fig["dimensions"]) is not list or len(fig["dimensions"]) != 3:
            bad("SOURCE_FIGURE", "Unsupported solid")
        for value in fig["dimensions"]:
            bounded_int(value, 1, 8)
        if fig["shape"]=="cube" and len(set(fig["dimensions"]))!=1:
            bad("SOURCE_FIGURE","Cube dimensions must all be equal")
    elif kind == "describe" and middle:
        exact(fig, ("kind", "description"), ("seed", "rotate", "placement"))
        desc = text(fig["description"], 600)
        if NIQQUD.search(desc):
            bad("SOURCE_NIQQUD", "Grades three and up use unvocalized prose")
        if "seed" in fig:
            bounded_int(fig["seed"], 0, 1000)
        if "rotate" in fig:
            bounded_int(fig["rotate"], -180, 180)
        if fig.get("placement", "side") not in ("side", "wide"):
            bad("SOURCE_FIGURE", "Unknown describe figure placement")
    else:
        bad("SOURCE_FIGURE", "Figure constructor is not supported by this pinned skill")
    return deepcopy(fig)


def validate_prose(value, grade, scope, *, require_hebrew=False):
    prose = " ".join(_prose_strings(value))
    # The pointed "צַיְּרוּ" of grades one and two is spelled צירו.
    if not geometry_topic(scope) and (DRAWING_REQUEST.search(NIQQUD.sub("", prose)) or (
            grade <= 2 and re.search(r"(?<![א-ת])ו?צירו(?![א-ת])", NIQQUD.sub("", prose)))):
        bad("DRAWING_POLICY", "Only geometry lessons can give drawing instructions")
    if require_hebrew and not HEBREW.search(prose):
        bad("SOURCE_LANGUAGE", "Expected original Hebrew worksheet prose")
    if grade >= 3 and NIQQUD.search(prose):
        bad("SOURCE_NIQQUD", "Grades three and up use unvocalized prose")
    # The live line keeps its field-level pointing rule. The stricter word-level
    # check from the smooth-UX branch rejects valid abbreviations such as ס״מ.
    if grade <= 2 and any(HEBREW.search(s) and not NIQQUD.search(s) for s in _prose_strings(value)):
        bad("SOURCE_NIQQUD", "Grades one and two require vocalized prose in every Hebrew text field")


def check_printed_variable(question, item, answer, solved):
    """The letter that a solve task's key prints in place of its contract letter (compact_authoring.rename_unknown).

    It is a single lowercase letter outside x, y, a and b that the question
    itself prints, and the task solves for x.
    """
    name = answer["printedVariable"]
    task = solved["question"]
    printed = [span.get("notation", "") for span in question["intro"] + item["prompt"] if span.get("kind") == "formula"]
    printed += [span.get("text", "") for span in question["intro"] + item["prompt"] if span.get("kind") == "text"]
    if (type(name) is not str or not re.fullmatch(r"[a-z]", name) or name in "xyab"
            or task.get("kind") != "solve" or task.get("variable") != "x"
            or not any(re.search(r"(?<![A-Za-z])" + name + r"(?![A-Za-z])", text) for text in printed)):
        bad("SOURCE_NOTATION", "A printed variable must be a letter that the question prints")


def validate_question(question, grade, scope, *, provider, qcount, evidence, pending):
    """Validate and normalize one expanded question, preserving its printed position."""
    exact(question, ("intro", "star", "items"), ("table", "figure", "drawingFromWords"))
    question["intro"] = rich(question["intro"], grade, provider=provider, location=f"q{qcount}.intro")
    if type(question["star"]) is not bool:
        bad("SOURCE_STAR", "Star must be boolean")
    if "table" in question:
        table = question["table"]; exact(table, ("head", "rows"))
        if type(table["head"]) is not list or not 2 <= len(table["head"]) <= 6 or type(table["rows"]) is not list or not 1 <= len(table["rows"]) <= 12:
            bad("SOURCE_TABLE", "Table exceeds supported size")
        for col, cell in enumerate(table["head"]):
            table["head"][col] = rich(cell, grade, provider=provider, location=f"q{qcount}.table.head.{col+1}")
        for row_num, row in enumerate(table["rows"], 1):
            if type(row) is not list or len(row) != len(table["head"]):
                bad("SOURCE_TABLE", "Table rows must have the header width")
            for col, cell in enumerate(row):
                row[col] = rich(cell, grade, provider=provider, location=f"q{qcount}.table.row.{row_num}.{col+1}")
    else:
        from compact_authoring import requires_existing_table
        if requires_existing_table(question):
            bad("SOURCE_TABLE", f"The question refers to a table that was not supplied at q{qcount}")
    if "figure" in question:
        validate_figure(question["figure"], scope)
    if "drawingFromWords" in question:
        if type(question["drawingFromWords"]) is not bool or not geometry_topic(scope):
            bad("DRAWING_POLICY","Drawing-from-words is permitted only in an authorized figure topic")
        if question["drawingFromWords"] and "figure" in question:
            bad("SOURCE_FIGURE","A drawing-from-words task must leave the requested figure blank")
    if type(question["items"]) is not list or not (5 if grade <= 2 else 3) <= len(question["items"]) <= 9:
        bad("SOURCE_ITEMS", "Broad worksheets require at least five items per question in grades one and two, and three items otherwise")
    keys = {}  # the solved task of each computed item, for the leak check below
    for j, item in enumerate(question["items"], 1):
        exact(item, ("prompt", "answer"))
        item["prompt"] = rich(item["prompt"], grade, provider=provider, location=f"q{qcount}.item.{j}.prompt")
        answer = item["answer"]
        if type(answer) is not dict:
            bad("SOURCE_ANSWER", "Expected typed answer")
        item_id = f"q{qcount}-i{j}"
        if answer.get("kind") == "computed":
            exact(answer, ("kind", "task", "unit"), ("notation", "printedVariable")); text(answer["unit"], 50, empty=True)
            solved = validate_and_solve_task(answer["task"])
            if "printedVariable" in answer:
                check_printed_variable(question, item, answer, solved)
            from printed_tasks import match_printed_task, printed_table_row, validate_computed_request
            validate_computed_request(question, item, solved, grade, location=f"q{qcount}.item.{j}")
            match_printed_task(item, solved, grade)
            printed_table_row(question, item, solved)
            if grade <= 6:
                from printed_elementary import printed_intent
                printed_intent(question, item, solved, grade, location=f"q{qcount}.item.{j}")
            if "notation" in answer:
                from compact_authoring import expression
                notation = answer["notation"]
                typed = solved["question"]
                sides = notation.split("___") if type(notation) is str else []
                if typed["kind"] == "compare" and len(sides) == 2:
                    # The written spelling of both compared sides, around the sign blank.
                    matches = [expression(side, grade) for side in sides] == [typed["left"], typed["right"]]
                else:
                    matches = (type(notation) is str and typed["kind"] == "evaluate"
                               and expression(notation, grade) == typed["expression"])
                if not matches:
                    bad("SOURCE_NOTATION", "The printed calculation must equal its exact typed task")
            from printed_parts import check_item, check_key_print
            try:
                decision = check_item(question, item, solved, grade, authored=provider)
                # The key as printed: only the solutions the item asks for, never beside its own prompt.
                keyed = check_key_print(question, item, solved, grade)
            except GeneralSourceError as error:
                if error.code == "PRINTED_ANSWER_KIND":
                    # A drawing outside geometry is refused as a drawing, whatever its answer.
                    try:
                        validate_prose({"intro": question["intro"], "prompt": item["prompt"]}, grade, scope)
                    except GeneralSourceError as policy:
                        raise policy.at(qcount, j)
                raise error.at(qcount, j)
            evidence.append({"itemId": item_id, "computed": solved})
            keys[j] = keyed
            if decision is not None and decision.proof["bound"] == "story":
                # The verdict is exact for the typed claim. That the claim reads a
                # story correctly is as unverified as in any word problem; a yes or
                # a no hides a misreading, so the teacher is told.
                pending.append({"itemId": item_id, "question": qcount, "item": j, "kind": "decision",
                                "reason": "The decided claim was typed from a story; its reading of the words is unverified"})
        elif answer.get("kind") == "figure":
            exact(answer,("kind","operation","unit"),("point",));text(answer["unit"],50,empty=True)
            if "figure" not in question or answer["operation"] not in FIGURE_OPERATIONS:
                bad("SOURCE_FIGURE_TASK","Figure answers must bind to the question's actual figure")
            try:solved=solve_figure_task(question["figure"],answer["operation"],answer.get("point"))
            except ValueError:bad("SOURCE_FIGURE_TASK","This figure quantity has no implemented exact verifier")
            from printed_parts import check_item
            try:
                check_item(question, item, solved, grade)
            except GeneralSourceError as error:
                raise error.at(qcount, j)
            evidence.append({"itemId":item_id,"computed":solved})
        elif answer.get("kind") == "review":
            exact(answer, ("kind", "text"))
            answer["text"] = rich(answer["text"], grade, provider=provider, location=f"q{qcount}.item.{j}.answer")
            pending.append({"itemId": item_id, "question": qcount, "item": j, "kind": "review",
                            "reason": "No implemented exact verifier for this authored answer or proof"})
        elif answer.get("kind") in ("label", "open"):
            # A name that no kernel computes, or a task that has no key at all.
            # Both are listed for the teacher; neither is ever a verified answer.
            from answer_kinds import check_label, check_open
            try:
                if answer["kind"] == "label":
                    exact(answer, ("kind", "text")); text(answer["text"], 40)
                    check_label(question, item, grade)
                else:
                    exact(answer, ("kind",))
                    check_open(question, item, grade)
            except GeneralSourceError as error:
                raise error.at(qcount, j)
            pending.append({"itemId": item_id, "question": qcount, "item": j, "kind": answer["kind"],
                            "reason": "A label is printed as authored; no exact verifier" if answer["kind"] == "label"
                            else "No key is printed; the teacher checks this item"})
        else:
            bad("SOURCE_ANSWER", "Supported answers: computed, figure, label or open in elementary, review in middle school")
    from printed_parts import answer_leak
    leak = answer_leak(question, keys)
    if leak is not None:
        raise GeneralSourceError("PRINTED_ANSWER_LEAK", "An item prints the answer of an earlier item of the same question",
                                 question=qcount, item=leak)
    validate_prose(question, grade, scope)


def validate_source(lesson, payload, scope, *, provider=False):
    try:
        return _validate_source(lesson, payload, scope, provider=provider)
    except MathTaskError as error:
        raise GeneralSourceError(error.code, "A typed mathematical task is invalid or outside the supported exact verifier") from None


def _validate_source(lesson, payload, scope, *, provider):
    """Return normalized source plus evidence, never an approval assertion."""
    try:
        size = len(json.dumps(payload, ensure_ascii=False, allow_nan=False).encode("utf-8"))
    except (TypeError, ValueError, RecursionError):
        bad("SOURCE_JSON", "Source must be finite JSON")
    if size > MAX_BYTES:
        bad("SOURCE_SIZE", "Source exceeds byte budget")
    exact(payload, ("version", "title", "rule", "sections"))
    if type(payload["version"]) is not int or payload["version"] != 4:
        bad("SOURCE_VERSION", "Expected source version four")
    if scope["topic"]["gradeNumber"] != lesson["gradeNumber"] or scope["topic"]["topicId"] != lesson["topicId"] or lesson["level"] not in scope["levels"]:
        bad("SOURCE_SCOPE", "Lesson and trusted curriculum scope disagree")
    grade = lesson["gradeNumber"]
    normalized = deepcopy(payload)
    text(payload["title"], 160)
    normalized["rule"] = rich(payload["rule"], grade, provider=provider, location="rule")
    if type(payload["sections"]) is not list or not 1 <= len(payload["sections"]) <= 8:
        bad("SOURCE_SECTIONS", "Need one to eight sections")
    allowed = {c["id"] for c in scope["selectedConcepts"]}
    seen, evidence, pending, qcount, item_count, stars = set(), [], [], 0, 0, 0
    for section in normalized["sections"]:
        exact(section, ("title", "conceptIds", "questions"))
        text(section["title"], 160)
        if type(section["conceptIds"]) is not list or not section["conceptIds"] or any(type(c) is not str or c not in allowed for c in section["conceptIds"]) or len(set(section["conceptIds"])) != len(section["conceptIds"]):
            bad("SOURCE_CONCEPT", "Sections must bind to selected source concepts")
        seen.update(section["conceptIds"])
        if type(section["questions"]) is not list or not 1 <= len(section["questions"]) <= 30:
            bad("SOURCE_QUESTIONS", "Empty or oversized section")
        for question in section["questions"]:
            qcount += 1
            validate_question(question, grade, scope, provider=provider, qcount=qcount,
                              evidence=evidence, pending=pending)
            stars += int(question["star"])
            item_count += len(question["items"])
    if qcount != lesson["questionCount"] or not 4 <= qcount <= 30 or item_count > MAX_ITEMS:
        bad("SOURCE_VOLUME", "Source must exactly match the requested question count and item budget")
    if seen != allowed:
        bad("SOURCE_COVERAGE", "Every selected concept must be represented by a section")
    if not 2 <= stars <= 4:
        bad("SOURCE_STARS", "The pinned skill requires two to four starred questions")
    validate_prose(normalized, grade, scope, require_hebrew=True)
    if grade == 2 and scope["topic"]["topicId"] == "ב05" and allowed == {"ב05#1"}:
        from no_carry_addition import validate_topic_math
        validate_topic_math(normalized)
    if provider and len(json.dumps(normalized, ensure_ascii=False).encode("utf-8")) > MAX_BYTES:
        bad("SOURCE_SIZE", "Source exceeds byte budget")
    return {"source": normalized, "evidence": {"version": 1, "computations": evidence,
        "unverifiedAnswers": pending, "reviewRequired": True,
        "verificationScope": "Typed tasks only. Prose-task alignment, chronology, pedagogy, figure claims and visual output require independent review.",
        "curriculumSha256": scope["curriculum"]["sha256"]}}


def _prose_strings(value):
    if type(value) is dict:
        for key, child in value.items():
            if key in ("text", "title", "unit") and type(child) is str:
                yield child
            elif type(child) in (dict, list):
                yield from _prose_strings(child)
    elif type(value) is list:
        for child in value:
            yield from _prose_strings(child)


def authoring_schema(lesson, scope):
    """JSON Schema guides authoring; validate_source remains authoritative."""
    def obj(properties, required=None):
        return {"type": "object", "properties": properties, "required": list(properties) if required is None else required, "additionalProperties": False}
    def arr(item, minimum=1, maximum=30):
        return {"type": "array", "items": item, "minItems": minimum, "maxItems": maximum}
    plain_pattern=r"^(?![\s\S]*(?:[<>$\\]|(?:[hH][tT][tT][pP][sS]?|[fF][iI][lL][eE]|[dD][aA][tT][aA]):|[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]))[\s\S]*$"
    st = {"type": "string", "maxLength": 1200, "minLength": 1,"pattern":plain_pattern}
    grade = lesson["gradeNumber"]
    if grade <= 2:
        # This also covers titles copied from the unvocalized catalogue.
        vocalized = {"pattern": r"^(?:[^א-ת]*|[\s\S]*[\u05b0-\u05bc\u05c1\u05c2\u05c7][\s\S]*)$"}
        st["allOf"] = [vocalized]
    prose_st=dict(st)
    if lesson["gradeNumber"]>=7:
        prose_st["allOf"]=[{"pattern":r"^[^0-9A-Za-z]*$"}]
    num = {"type": "integer", "minimum": -1_000_000, "maximum": 1_000_000}
    expr = {"$ref": "#/$defs/expression"}
    task = {"$ref": "#/$defs/task"}
    rt = {"$ref": "#/$defs/rich"}
    middle = scope["topic"]["skillId"] == "middle"
    variables = {"enum": ["x", "y", "a", "b"]}
    rational = obj({"type": {"const": "number"}, "numerator": num,
                    "denominator": {"type": "integer", "minimum": 1, "maximum": 1_000_000}})
    multiple_ops = ["add"] if grade == 1 else ["add", "multiply"]
    binary_ops = ["subtract"] if grade == 1 else ["subtract", "divide"]
    if grade >= 4:
        binary_ops.append("power")
    expressions = [rational,
                   obj({"type": {"const": "operation"}, "op": {"enum": multiple_ops}, "args": arr(expr, 2, 6)}),
                   obj({"type": {"const": "operation"}, "op": {"enum": binary_ops}, "args": arr(expr, 2, 2)})]
    tasks = [obj({"kind": {"enum": ["evaluate", "simplify", "factor", "expand"]}, "expression": expr}),
             obj({"kind": {"const": "compare"}, "left": expr, "right": expr}),
             # A yes/no question: the kernel decides the claim, the author never writes the verdict.
             obj({"kind": {"const": "decide"}, "relation": {"enum": ["eq", "ne", "lt", "le", "gt", "ge", "divisible", "not_divisible"]},
                  "left": expr, "right": expr}),
             obj({"kind": {"const": "decide"}, "relation": {"enum": ["in", "not_in"]}, "left": expr, "values": arr(expr, 2, 12)}),
             obj({"kind": {"const": "statistics"}, "operation": {"enum": ["mean", "median", "mode", "range", "sort"]},
                  "values": arr(rational, 1, 64)})]
    spans = [obj({"kind": {"const": "text"}, "text": prose_st}),
             obj({"kind": {"const": "math"}, "expression": expr})]
    if middle:
        expressions.extend([
            obj({"type": {"const": "symbol"}, "name": variables}),
            obj({"type": {"const": "operation"}, "op": {"const": "sqrt"}, "args": arr(expr, 1, 1)})])
        tasks.extend([
            obj({"kind": {"const": "solve"}, "lhs": expr, "rhs": expr, "variable": variables}),
            obj({"kind": {"const": "substitute"}, "expression": expr, "values": {
                "type": "object", "properties": {name: expr for name in variables["enum"]},
                "additionalProperties": False, "minProperties": 1}}),
            obj({"kind": {"const": "solve_system"}, "variables": arr(variables, 2, 2),
                 "equations": arr(obj({"lhs": expr, "rhs": expr}), 2, 2)}),
            obj({"kind": {"const": "inequality"}, "variable": variables, "lhs": expr, "rhs": expr,
                 "relation": {"enum": ["lt", "le", "gt", "ge"]}})])
        spans.append(obj({"kind": {"const": "geometry"},
                          "type": {"enum": ["point", "segment", "triangle", "angle", "polygon"]},
                          "names": {"type": "string", "pattern": "^[A-Z]{1,8}$"}}))
    expression = {"oneOf": expressions}
    rich_schema = arr({"oneOf": spans})
    unit_schema={"type":"string","maxLength":50,"pattern":plain_pattern}
    if grade <= 2:
        unit_schema["allOf"] = [vocalized]
    answers = [obj({"kind": {"const": "computed"}, "task": task, "unit": unit_schema})]
    if scope["topic"]["skillId"] == "middle":
        answers.append(obj({"kind": {"const": "review"}, "text": rt}))
    else:
        # A short Hebrew name for a naming question, and an item that the teacher checks.
        label_schema = {"type": "string", "minLength": 1, "maxLength": 40, "pattern": r"^[^0-9A-Za-z\[\]<>$\\]*$"}
        if grade <= 2:
            label_schema["allOf"] = [vocalized]
        answers += [obj({"kind": {"const": "label"}, "text": label_schema}), obj({"kind": {"const": "open"}})]
    answer = {"oneOf": answers}
    figures = []
    coord_only = coordinate_plane_only_topic(scope)
    if scope["topic"]["skillId"] == "middle" and geometry_topic(scope):
        if not coord_only:
            for shape, keys in SHAPES.items():
                figures.append(obj({"kind": {"const": "shape"}, "shape": {"const": shape}, "parameters": obj({k: {"type": "integer", "minimum": 0 if k == "dx" else 1, "maximum": 179 if k == "angle" else 100} for k in sorted(keys)}), "names": {"type": "string", "pattern": "^[A-Z]{1,8}$"}, "rotate": {"type": "integer", "minimum": -180, "maximum": 180}}))
        coord_curve=obj({"a":{"type":"number","minimum":-24,"maximum":24},"b":{"type":"number","minimum":-24,"maximum":24},"c":{"type":"number","minimum":-24,"maximum":24},"label":{"type":"string","enum":["","f","g","h","p","l"]}},["a","b","c"])
        coord_dashed=arr(arr({"type":"integer","minimum":-12,"maximum":12},2,2),2,2)
        figures.append(obj({"kind":{"const":"coordinate_plane"},"xr":arr({"type":"integer","minimum":-12,"maximum":12},2,2),"yr":arr({"type":"integer","minimum":-12,"maximum":12},2,2),"points":arr(obj({"name":{"type":"string","pattern":"^[A-Z]$"},"x":{"type":"integer","minimum":-12,"maximum":12},"y":{"type":"integer","minimum":-12,"maximum":12}}),0,8),"segments":arr(arr({"type":"string","pattern":"^[A-Z]$"},2,2),0,10),"curves":arr(coord_curve,0,2),"dashed_segments":arr(coord_dashed,0,4),"placement":{"enum":["side","wide"]}},["kind","xr","yr","points","segments"]))
        if not coord_only:
            figures.append(obj({"kind":{"const":"describe"},"description":st,"seed":{"type":"integer","minimum":0,"maximum":1000},"rotate":{"type":"integer","minimum":-180,"maximum":180},"placement":{"enum":["side","wide"]}},["kind","description"]))
    elif scope["topic"]["skillId"] == "elementary" and geometry_topic(scope):
        figures += [obj({"kind": {"const": "grid_shape"}, "cells": arr(arr({"enum": [0, 1]}, 1, 10), 1, 8)}), obj({"kind": {"const": "solid"}, "shape": {"enum": ["box", "cube", "prism", "pyramid"]}, "dimensions": arr({"type": "integer", "minimum": 1, "maximum": 8}, 3, 3)})]
    props = {"intro": rt, "star": {"type": "boolean"}, "items": arr(obj({"prompt": rt, "answer": answer}), 5 if lesson["gradeNumber"]<=2 else 3, 9), "table": obj({"head": arr(rt, 2, 6), "rows": arr(arr(rt, 2, 6), 1, 12)})}
    if figures:
        props["figure"] = {"oneOf": figures}
        props["drawingFromWords"]={"type":"boolean"}
        allowed_fig_ops = ["x_coordinate", "y_coordinate", "coordinates", "quadrant", "distance_x_axis", "distance_y_axis", "maximum", "minimum"] if coord_only else list(FIGURE_OPERATIONS)
        answers.append(obj({"kind":{"const":"figure"},"operation":{"enum":allowed_fig_ops},"unit":unit_schema,"point":{"type":"string","pattern":"^[A-Z]$"}},["kind","operation","unit"]))
    question = obj(props, ["intro", "star", "items"])
    result = obj({"version": {"const": 4}, "title": {**st,"maxLength":160}, "rule": rt, "sections": arr(obj({"title": {**st,"maxLength":160}, "conceptIds": arr({"enum": [c["id"] for c in scope["selectedConcepts"]]}, 1, len(scope["selectedConcepts"])), "questions": arr(question, 1, lesson["questionCount"])}), 1, 8)})
    result["$defs"] = {"expression": expression, "task": {"oneOf": tasks}, "rich": rich_schema}
    return result
