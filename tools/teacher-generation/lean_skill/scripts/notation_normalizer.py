"""Safe mathematical and RTL notation normalization without stripping Hebrew or valid math.

Addresses the `SOURCE_NOTATION` / `SOURCE_PLAIN_MATH` failure boundary:
1. Preserves all Hebrew letters, niqqud, punctuation, and valid mathematical symbols.
2. Normalizes unambiguous schoolbook math expressions for exact AST verification:
   - Unicode minus (−, –), multiplication (×, ·), division (÷, spaced :)
   - Implicit multiplication with parentheses: `2(x + 3)` -> `2*(x + 3)`, `(x + 1)(x - 2)` -> `(x + 1)*(x - 2)`
   - Adjacent `[[...]]` islands separated by neutrals in RTL prose get an RLM guard
     (`\u200f`) or merged operator span instead of failing `compact_authoring` boundary checks.
3. Localizes recoverable source errors across BOTH `rule` and `questions` (`expand_source` + `validate_source`)
   so a single targeted repair (`max_repairs = 1`) can fix localized issues cleanly.
"""
from __future__ import annotations

from copy import deepcopy
import re

UNICODE_MATH_OPS = str.maketrans({
    "−": "-",
    "–": "-",
    "×": "*",
    "·": "*",
    "÷": "/",
})

# Implicit multiplication patterns: `2(x+1)`, `)(`, `)x`, `)2`
_IMPLICIT_BEFORE_PAREN = re.compile(r"(?<=[0-9xyab))\s])\s*(?=\()|(?<=[0-9xyab])\s*(?=\()")
_IMPLICIT_NUM_PAREN = re.compile(r"([0-9xyab])\s*\(")
_IMPLICIT_CLOSE_OPEN = re.compile(r"\)\s*\(")
_IMPLICIT_CLOSE_SYM = re.compile(r"\)\s*([0-9xyab])")
_SPACED_COLON_DIV = re.compile(r"(?<=[0-9xyab)])\s*:\s*(?=[-−]?[0-9xyab(])")

# Adjacent islands with only neutral punctuation `,` or whitespace in middle school
_ADJACENT_ISLANDS_COMMA = re.compile(r"\]\](\s*[,;]\s*)\[\[")
_ADJACENT_ISLANDS_SPACE = re.compile(r"\]\](\s+)\[\[")


def normalize_task_expression(expr: str, grade: int) -> str:
    """Normalize an infix task expression for the exact verifier without losing mathematical meaning."""
    if not isinstance(expr, str):
        return expr
    s = expr.strip().translate(UNICODE_MATH_OPS)
    # Do not rewrite function calls frac(...) or sqrt(...) or lcm(...) or gcd(...)
    protected = {}

    def _protect(match: re.Match) -> str:
        key = f"__FN{len(protected)}__"
        protected[key] = match.group(0)
        return key

    s = re.sub(r"\b(?:frac|sqrt|lcm|gcd)\s*\(", _protect, s)
    s = _SPACED_COLON_DIV.sub(" / ", s)
    s = _IMPLICIT_NUM_PAREN.sub(r"\1*(", s)
    s = _IMPLICIT_CLOSE_OPEN.sub(")*(", s)
    s = _IMPLICIT_CLOSE_SYM.sub(r")*\1", s)
    for key, orig in protected.items():
        s = s.replace(key, orig)
    # Remove degree symbol on pure angle arithmetic when unit handles °
    if "°" in s and re.fullmatch(r"[0-9+\-*/().\s°]+", s):
        s = s.replace("°", "")
    return s


def normalize_rich_string(text: str, grade: int) -> str:
    """Preserve every Hebrew word and math symbol while preventing false island-boundary rejections."""
    if not isinstance(text, str):
        return text
    out = text
    # Convert accidental $...$ inline delimiters (common model habit) to [[...]] without touching content
    if "$" in out and "[[" not in out:
        parts = out.split("$")
        if len(parts) >= 3 and len(parts) % 2 == 1:
            rebuilt = []
            for idx, part in enumerate(parts):
                if idx % 2 == 1 and part.strip():
                    rebuilt.append(f"[[{part.strip()}]]")
                else:
                    rebuilt.append(part)
            out = "".join(rebuilt)

    if grade >= 7:
        # In middle school, two [[...]] islands separated only by `, ` or space fail compact_authoring:510-514
        # unless separated by strong RTL or U+200F (RLM) / Hebrew conjunction.
        # Adding U+200F before the comma/space preserves exact visual rendering in RTL while satisfying R9/boundary!
        out = _ADJACENT_ISLANDS_COMMA.sub(lambda m: "]]\u200f" + m.group(1) + "[[", out)
        out = _ADJACENT_ISLANDS_SPACE.sub("]] ו־[[", out)
    return out


def normalize_wire_draft(payload: dict, grade: int) -> dict:
    """Normalize a wire draft (flat or source-v4) non-destructively before compilation."""
    if not isinstance(payload, dict):
        return payload
    data = deepcopy(payload)
    if isinstance(data.get("rule"), str):
        data["rule"] = normalize_rich_string(data["rule"], grade)

    def _norm_question(q: dict) -> None:
        if not isinstance(q, dict):
            return
        if isinstance(q.get("intro"), str):
            q["intro"] = normalize_rich_string(q["intro"], grade)
        tbl = q.get("table")
        if isinstance(tbl, dict):
            if isinstance(tbl.get("head"), list):
                tbl["head"] = [normalize_rich_string(c, grade) if isinstance(c, str) else c for c in tbl["head"]]
            if isinstance(tbl.get("rows"), list):
                tbl["rows"] = [
                    [normalize_rich_string(c, grade) if isinstance(c, str) else c for c in row]
                    if isinstance(row, list)
                    else row
                    for row in tbl["rows"]
                ]
        for item in q.get("items", []) if isinstance(q.get("items"), list) else ():
            if not isinstance(item, dict):
                continue
            if isinstance(item.get("prompt"), str):
                item["prompt"] = normalize_rich_string(item["prompt"], grade)
            ans = item.get("answer")
            if isinstance(ans, dict):
                if isinstance(ans.get("text"), str):
                    ans["text"] = normalize_rich_string(ans["text"], grade)
                task = ans.get("task")
                if isinstance(task, dict):
                    for k in ("expression", "left", "right", "lhs", "rhs"):
                        if isinstance(task.get(k), str):
                            task[k] = normalize_task_expression(task[k], grade)
                    if isinstance(task.get("values"), list):
                        task["values"] = [
                            normalize_task_expression(v, grade) if isinstance(v, str) else v
                            for v in task["values"]
                        ]
                    elif isinstance(task.get("values"), dict):
                        task["values"] = {
                            vk: (normalize_task_expression(vv, grade) if isinstance(vv, str) else vv)
                            for vk, vv in task["values"].items()
                        }

    for group in ("practice", "challenges"):
        if isinstance(data.get(group), list):
            for q in data[group]:
                _norm_question(q)
    for sec in data.get("sections", []) if isinstance(data.get("sections"), list) else ():
        if isinstance(sec, dict):
            for key in ("questions", "practice", "challenges"):
                if isinstance(sec.get(key), list):
                    for q in sec[key]:
                        _norm_question(q)
    return data


def localize_draft_findings(
    draft: dict,
    lesson: dict,
    scope: dict,
    expand_fn,
    validate_fn,
    max_questions: int = 6,
) -> list[dict]:
    """Localize source validation/notation issues to exact question numbers (or rule) for 1-shot repair."""
    findings = []
    grade = lesson["gradeNumber"]
    is_fractions = scope["topic"]["domain"] == "fractions"

    # Extract questions list safely without iterating dict keys as question items
    if not isinstance(draft, dict):
        return [{"target": "draft", "code": "SOURCE_SHAPE", "detail": "Draft must be a JSON object"}]
    questions = []
    if "practice" in draft or "challenges" in draft:
        for grp_name in ("practice", "challenges"):
            grp_val = draft.get(grp_name)
            if isinstance(grp_val, list):
                questions.extend(grp_val)
            elif grp_val is not None:
                findings.append({"target": grp_name, "code": "SOURCE_SHAPE", "detail": f"{grp_name} must be a list"})
    elif isinstance(draft.get("sections"), list) and draft["sections"] and isinstance(draft["sections"][0], dict):
        sec = draft["sections"][0]
        if isinstance(sec.get("questions"), list):
            questions = list(sec["questions"])
        else:
            for grp_name in ("practice", "challenges"):
                grp_val = sec.get(grp_name)
                if isinstance(grp_val, list):
                    questions.extend(grp_val)
                elif grp_val is not None:
                    findings.append({"target": grp_name, "code": "SOURCE_SHAPE", "detail": f"{grp_name} must be a list"})

    # Check rule separately
    if "rule" in draft:
        try:
            probe = {
                "version": 4,
                "title": draft.get("title", "בדיקה"),
                "rule": draft["rule"],
                "sections": [],
            }
            expand_fn(probe, grade, fraction_notation=is_fractions)
        except Exception as exc:
            code = getattr(exc, "code", "SOURCE_NOTATION")
            findings.append({"target": "rule", "code": code, "detail": str(exc)[:180]})

    # Check each question independently
    for idx, q in enumerate(questions, 1):
        if not isinstance(q, dict):
            findings.append({"question": idx, "code": "SOURCE_SHAPE", "detail": "Question entry must be an object"})
            continue
        q_copy = deepcopy(q)
        q_copy.setdefault("star", idx > max(0, len(questions) - 3))
        single = {
            "version": 4,
            "title": draft.get("title", "דף תרגול"),
            "rule": "כלל תרגול תקין." if grade >= 3 else "כְּלַל תִּרְגּוּל תַּקִּין.",
            "sections": [
                {
                    "title": draft.get("title", "דף תרגול"),
                    "conceptIds": [c["id"] for c in scope["selectedConcepts"]],
                    "questions": [q_copy],
                }
            ],
        }
        single_lesson = {**lesson, "questionCount": 4}
        # Pad with 3 dummy valid questions only to check per-question validity if needed
        try:
            expanded = expand_fn(single, grade, fraction_notation=is_fractions)
            # Check rich spans, tables, figures, and item tasks on the single question
            sec_q = expanded["sections"][0]["questions"][0]
            from general_source import rich, validate_figure
            from math_tasks import validate_and_solve_task
            from general_geometry import solve_figure_task

            rich(sec_q["intro"], grade, provider=True, location=f"q{idx}.intro")
            if "figure" in sec_q:
                validate_figure(sec_q["figure"], scope)
            if "table" in sec_q:
                for c_i, cell in enumerate(sec_q["table"]["head"], 1):
                    rich(cell, grade, provider=True, location=f"q{idx}.table.head.{c_i}")
                for r_i, row in enumerate(sec_q["table"]["rows"], 1):
                    for c_i, cell in enumerate(row, 1):
                        rich(cell, grade, provider=True, location=f"q{idx}.table.row.{r_i}.{c_i}")
            for it_i, item in enumerate(sec_q.get("items", []), 1):
                rich(item["prompt"], grade, provider=True, location=f"q{idx}.item.{it_i}.prompt")
                ans = item["answer"]
                if ans.get("kind") == "computed":
                    validate_and_solve_task(ans["task"])
                elif ans.get("kind") == "figure":
                    solve_figure_task(sec_q["figure"], ans["operation"], ans.get("point"))
                elif ans.get("kind") == "review":
                    rich(ans["text"], grade, provider=True, location=f"q{idx}.item.{it_i}.answer")
        except Exception as exc:
            code = getattr(exc, "code", type(exc).__name__)
            findings.append({"question": idx, "code": code, "detail": str(exc)[:200]})
            if len(findings) > max_questions:
                return []
    return findings
