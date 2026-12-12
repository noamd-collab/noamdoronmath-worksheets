"""Model-agnostic Cloud Authoring Adapter (V2.3: OpenAI gpt-6.1-terra / gpt-6.1-sol / gpt-5-mini / Qwen 3.8 Flash).

Enforces Noam's architectural decisions (26.11.2026):
1. Pure AST math parser (`safe_eval_math_expr` using `ast.parse(..., mode="eval")`): ZERO `eval()`, ZERO `sympify()`.
2. Full `worksheet-cloud-pdf/v2.3` schema supporting separated Hebrew prose + typed math + tables +
   geometry figures (`shape` / `coordinate_plane` / `drawing_from_words` / `figure_measure`) while keeping
   backward compatibility for `"worksheet-cloud-pdf/v2"` replays.
3. Strict fail-closed validators:
   - Allowlist for short bare calculation prompts (`.` / `:` / none, plural or singular) + zero cue-word gaps on word problems.
   - All 26 single-letter Latin math variables in middle school (`a`..`z`), zero variables (`x`/`?`) in elementary (`<=6`), `sqrt(...)` instead of fractional `^(1/2)`.
   - Two-sided `compare` enforcement (never lets single-sided `"8 + 3"` pass).
   - No meta-labels (`שאלת רזרבה`, `אין רמזים`) or duplicate item numbering (`1. מצאו`).
   - Non-spaced time/date/ratio exclusions (`10:30`, `2:3`, `26/11`, `1-20`) in RTL prose checks.
   - Topic-operation alignment (`division` / `average` / `equations`) & figure domain policy (geometry only).
   - Digits required in word problems for `v2.3` (blocks Hebrew number words over 10 in prose).
4. Token Plan hard blocker (`TOKEN_PLAN_FORBIDDEN_IN_BACKEND`), `10,000` repair cap for OpenAI reasoning models,
   `16,000` cap for Qwen `json_schema`, and verified 26.11.2026 API pricing + BOI FX (`3.334`).
"""
from __future__ import annotations

import ast
from copy import deepcopy
from dataclasses import dataclass
import json
import math
import os
from pathlib import Path
import re
import sys
import unicodedata
from urllib.parse import urlparse

# Verified November 26, 2026 API rates (USD per 1,000,000 tokens)
MODEL_PRICING_PER_1M: dict[str, dict[str, float]] = {
    "gpt-6.1-terra": {"input": 1.00, "cached_input": 0.05, "output": 5.00},
    "gpt-6.1-sol": {"input": 2.00, "cached_input": 0.10, "output": 10.00},
    "gpt-5-mini": {"input": 0.25, "cached_input": 0.025, "output": 2.00},
    "gpt-4.1-mini": {"input": 0.40, "cached_input": 0.10, "output": 1.60},
    "gpt-6.1": {"input": 2.00, "cached_input": 0.10, "output": 10.00},
    "qwen3.8-flash": {"input": 0.15, "cached_input": 0.016, "output": 0.47},
    "glm-5.3-flash": {"input": 0.0, "cached_input": 0.0, "output": 0.0},
    "GLM-5.3-Flash": {"input": 0.0, "cached_input": 0.0, "output": 0.0},
    "glm-5.1": {"input": 0.0, "cached_input": 0.0, "output": 0.0},
    "glm-5-turbo": {"input": 0.0, "cached_input": 0.0, "output": 0.0},
}

DEFAULT_USD_TO_NIS = 3.334  # Bank of Israel representative rate verified 2026-11-26
CLOUD_PDF_INFRA_USD = 0.002  # WeasyPrint ~1-2s on Cloudflare / Cloud Run container
MAX_MODEL_CALLS = 3  # 1 initial + up to 2 targeted repair rounds
GRADE_MINIMUMS = {1: 8, 2: 8, 3: 12, 4: 12, 5: 14, 6: 14, 7: 20, 8: 20, 9: 20}

ALLOWED_BACKEND_HOSTS = {
    "openai": {"api.openai.com"},
    "zai": {"api.z.ai"},
    "qwen": {
        "dashscope.aliyuncs.com",
        "dashscope-intl.aliyuncs.com",
        "dashscope-us.aliyuncs.com",
        "cn-hongkong.dashscope.aliyuncs.com",
    },
}
FORBIDDEN_INTERACTIVE_HOSTS = {"token-plan.maas.qwencloudapi.com"}

_BARE_ISLAND_BRACKETS = re.compile(r"\[\[|\]\]")
_HTML_OR_LATEX = re.compile(r"<[a-z/]|\\frac|\\sqrt|\$")
_RAW_MATH_IN_PROSE = (
    ("PERCENT", re.compile(r"(?<![A-Za-z0-9])\d+(?:\.\d+)?%")),
    ("RELATION", re.compile(r"[A-Za-z0-9]\s*[=<>≤≥]\s*[A-Za-z0-9]")),
    ("POWER", re.compile(r"[A-Za-z0-9)][²³⁴⁵⁶⁷⁸⁹]|\b[A-Za-z0-9]+\^[0-9]+")),
    ("ARITH_EXPR", re.compile(r"(?<![A-Za-z0-9])\d+(?:\.\d+)?(?:\s+[+\-−*/:×·=<>≤≥]\s+|\s*[+×·=<>≤≥]\s*)\d+(?:\.\d+)?")),
)
_TABLE_REF_RE = re.compile(r"(?:בטבלה|לפי הטבלה|השלימו את הטבלה|הטבלה הבאה|הטבלה שלפני)")
_DRAWING_INSTRUCTION_RE = re.compile(
    r"(?<![א-ת])(?:סרטט[וי]?|שרטט[וי]?|לסרטט|לשרטט|צייר[וי]?|לצייר|סרטוט\s+משלכם|שרטוט\s+משלכם)(?![א-ת])"
)
_COMPARE_PROSE_RE = re.compile(r"(?:איזה\s+(?:ביטוי|מספר|שבר|ערך)?\s*(?:גדול|קטן)\s+יותר|השוו\s+בין|סמנו\s+(?:<|>|=))")
# Allow short bare drill directives (plural or singular, ending with '.', ':', or nothing; 0 digits; 0 '?')
_BARE_CALC_ALLOWLIST_RE = re.compile(
    r"^\s*(?:חשבו?|פתרו?|פשטו?|השלימו?|מצאו?|כתבו?|רשמו?|השוו?)"
    r"(?:\s+[א-ת־\"׳]{1,14}){0,4}\s*[.:]?\s*$"
)
_META_LABEL_IN_PROSE_RE = re.compile(r"(?:שאלת\s+רזרבה|אין\s+רמזים|פתרונות\s+מלאים|\bרזרבה\s*:)")
_DUP_NUMBERING_OR_LABEL_RE = re.compile(r"^\s*(?:\d{1,2}\s*[.)]\s+|[א-י][׳']\s*[.)]\s+|סעיף\s+[א-י][׳']?\s*[.:]?\s*$)")
_NUMBER_WORD_OVER_TEN_RE = re.compile(
    r"(?<![א-ת])[ובלמכשה]?(?:עשרים|שלושים|ארבעים|חמישים|שישים|שבעים|שמונים|תשעים|"
    r"(?:אחת|שתים|שתיים|שלוש|ארבע|חמש|שש|שבע|שמונה|תשע)\s+עשרה|"
    r"(?:אחד|שנים|שניים|שלושה|ארבעה|חמישה|שישה|שבעה|שמונה|תשעה)\s+עשר)(?![א-ת])"
)

_SAFE_MATH_VARS = set("abcdefghijklmnopqrstuvwxyz")


def _insert_implicit_multiplication(expr: str) -> str:
    """Insert explicit '*' for schoolbook juxtaposition ('2x', '2(x+3)', '(x+1)(x-1)', '(x+2)3', 'x(x+2)')."""
    s = str(expr or "")
    if not s:
        return s
    s = re.sub(r"(\d)(?=[A-Za-z])(?!(?:frac|lcm|gcd)\b)", r"\1*", s)
    s = re.sub(r"([\d)])\s*(?=\()", r"\1*", s)
    s = re.sub(r"\)\s*(?=[A-Za-z\d])(?!(?:frac|lcm|gcd)\b)", r")*", s)
    s = re.sub(r"(?<![A-Za-z0-9_])([xyab])\s*(?=\()", r"\1*", s)
    return s


def safe_eval_math_expr(expr: str):
    """Parse and evaluate a math expression using Python `ast.parse` ONLY (NEVER eval/sympify)."""
    import sympy as sp

    raw = str(expr or "").strip()
    if not raw or len(raw) > 160 or "_" in raw:
        raise ValueError("Expression empty, too long, or contains forbidden underscore")
    norm = _insert_implicit_multiplication(
        raw.replace("^", "**").replace("−", "-").replace("×", "*").replace("·", "*").replace(":", "/")
    )
    try:
        tree = ast.parse(norm, mode="eval")
    except SyntaxError as exc:
        raise ValueError(f"Invalid math syntax: {exc}") from None

    def _convert(node):
        if isinstance(node, ast.Expression):
            return _convert(node.body)
        if isinstance(node, ast.Constant):
            val = node.value
            if isinstance(val, bool) or not isinstance(val, (int, float)):
                raise ValueError("Unsupported constant type in expression")
            return sp.Integer(val) if isinstance(val, int) else sp.Rational(str(val))
        if isinstance(node, ast.Name):
            if node.id not in _SAFE_MATH_VARS:
                raise ValueError(f"Unsupported symbol in expression: {node.id}")
            return sp.Symbol(node.id)
        if isinstance(node, ast.UnaryOp):
            operand = _convert(node.operand)
            if isinstance(node.op, ast.UAdd):
                return operand
            if isinstance(node.op, ast.USub):
                return -operand
            raise ValueError("Unsupported unary operator")
        if isinstance(node, ast.BinOp):
            left = _convert(node.left)
            right = _convert(node.right)
            if isinstance(node.op, ast.Add):
                return left + right
            if isinstance(node.op, ast.Sub):
                return left - right
            if isinstance(node.op, ast.Mult):
                return left * right
            if isinstance(node.op, ast.Div):
                if right == 0:
                    raise ValueError("Division by zero")
                return left / right
            if isinstance(node.op, ast.Pow):
                if not right.is_Integer or abs(int(right)) > 12:
                    raise ValueError("USE_SQRT_NOT_FRACTIONAL_POWER")
                return left**right
            raise ValueError("Unsupported binary operator")
        if isinstance(node, ast.Call):
            if (
                isinstance(node.func, ast.Name)
                and node.func.id == "sqrt"
                and len(node.args) == 1
                and not node.keywords
            ):
                return sp.sqrt(_convert(node.args[0]))
            raise ValueError("Only single-argument sqrt(...) calls are permitted")
        raise ValueError(f"Disallowed AST node: {type(node).__name__}")

    return _convert(tree)


class CloudAuthorError(ValueError):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code


@dataclass(frozen=True)
class ProviderConfig:
    provider: str  # "openai" | "qwen"
    model: str
    base_url: str
    reasoning_effort: str | None = None  # "none" | "low" | "medium"


def validate_backend_provider(provider: str, model: str, base_url: str, *, grade: int = 7) -> ProviderConfig:
    """Validate provider/host/model strictly; block interactive-only Token Plan endpoints in backend."""
    prov = (provider or "openai").strip().lower()
    if prov not in ALLOWED_BACKEND_HOSTS:
        raise CloudAuthorError("PROVIDER_UNSUPPORTED", f"Unsupported cloud authoring provider: {prov}")
    u = urlparse((base_url or "").strip())
    host = (u.hostname or "").lower()
    if u.scheme != "https" or not host:
        raise CloudAuthorError("PROVIDER_CONFIG_INVALID", "HTTPS provider URL is required")
    if host in FORBIDDEN_INTERACTIVE_HOSTS:
        raise CloudAuthorError(
            "TOKEN_PLAN_FORBIDDEN_IN_BACKEND",
            "Token Plan endpoint (token-plan.maas.qwencloudapi.com) is interactive-only and forbidden for website backend workers.",
        )
    workspace_ok = prov == "qwen" and bool(
        re.fullmatch(
            r"[a-z0-9][a-z0-9-]{0,62}\.(?:cn-beijing|ap-southeast-1|ap-northeast-1|eu-central-1|us-east-1|cn-hongkong)\.maas\.aliyuncs\.com",
            host,
        )
    )
    if host not in ALLOWED_BACKEND_HOSTS[prov] and not workspace_ok:
        raise CloudAuthorError("PROVIDER_HOST_DENIED", f"Host {host!r} is not allowlisted for {prov}")
    if model not in MODEL_PRICING_PER_1M:
        raise CloudAuthorError("MODEL_UNSUPPORTED", f"Model {model!r} is not in the approved cloud pricing catalog")
    effort = None
    if prov == "openai":
        if model in ("gpt-5-mini", "gpt-6.1-sol"):
            effort = "low"
        elif model in ("gpt-6.1-terra", "gpt-6.1"):
            effort = "none" if grade <= 6 else "low"
    elif prov == "zai":
        raw_effort = (os.environ.get("ZAI_REASONING_EFFORT") or "max").strip().lower()
        if raw_effort not in ("max", "high", "medium", "low"):
            raise CloudAuthorError("PROVIDER_CONFIG_INVALID", f"Unsupported ZAI reasoning effort: {raw_effort!r}")
        effort = raw_effort
    return ProviderConfig(provider=prov, model=model, base_url=base_url.rstrip("/"), reasoning_effort=effort)


def build_structured_v2_schema(
    question_count: int,
    reserve_count: int = 4,
    *,
    allow_figures: bool = True,
    coordinate_plane_only: bool = False,
    analytic_graphs: bool = False,
) -> dict:
    """OpenAI strict:true & Z.AI compliant V2.3 JSON Schema (supports tables + geometry + curves)."""
    nullable_int = {"anyOf": [{"type": "integer"}, {"type": "null"}]}
    nullable_str = {"anyOf": [{"type": "string"}, {"type": "null"}]}

    all_figure_ops = [
        "area",
        "perimeter",
        "x_coordinate",
        "y_coordinate",
        "diameter",
        "side_count",
        "maximum",
        "minimum",
    ]
    coord_figure_ops = [
        "x_coordinate",
        "y_coordinate",
        "coordinates",
        "quadrant",
        "distance_x_axis",
        "distance_y_axis",
        "maximum",
        "minimum",
    ]
    allowed_fig_ops = coord_figure_ops if (allow_figures and coordinate_plane_only) else all_figure_ops

    task_schema = {
        "type": "object",
        "additionalProperties": False,
        "required": ["kind", "expression", "rhs_expression", "figure_operation", "figure_point", "unit"],
        "properties": {
            "kind": {"type": "string", "enum": ["evaluate", "compare", "solve_linear"] + (["solve_quadratic"] if analytic_graphs else []) + ["figure_measure"]},
            "expression": {"type": "string"},
            "rhs_expression": nullable_str,
            "figure_operation": {
                "anyOf": [
                    {
                        "type": "string",
                        "enum": allowed_fig_ops,
                    },
                    {"type": "null"},
                ]
            },
            "figure_point": nullable_str,
            "unit": {"type": "string"},
        },
    }
    item_schema = {
        "type": "object",
        "additionalProperties": False,
        "required": ["hebrew_prompt", "math_display", "task"],
        "properties": {
            "hebrew_prompt": {"type": "string"},
            "math_display": {"type": "string"},
            "task": task_schema,
        },
    }
    table_schema = {
        "anyOf": [
            {
                "type": "object",
                "additionalProperties": False,
                "required": ["head", "rows"],
                "properties": {
                    "head": {"type": "array", "items": {"type": "string"}},
                    "rows": {"type": "array", "items": {"type": "array", "items": {"type": "string"}}},
                },
            },
            {"type": "null"},
        ]
    }
    shape_figure_schema = {
        "type": "object",
        "additionalProperties": False,
        "required": ["kind", "shape", "names", "rotate", "a", "b", "c", "w", "h", "d1", "d2", "dx", "r", "angle"],
        "properties": {
            "kind": {"type": "string", "enum": ["shape"]},
            "shape": {"type": "string", "enum": ["rectangle", "square", "triangle", "rhombus", "trapezoid", "parallelogram", "circle"]},
            "names": {"type": "string"},
            "rotate": {"type": "integer"},
            "a": nullable_int,
            "b": nullable_int,
            "c": nullable_int,
            "w": nullable_int,
            "h": nullable_int,
            "d1": nullable_int,
            "d2": nullable_int,
            "dx": nullable_int,
            "r": nullable_int,
            "angle": nullable_int,
        },
    }
    coord_axis_schema: dict = {"type": "array", "items": {"type": "integer"}}
    if allow_figures:
        coord_axis_schema["description"] = "[min, max] integers in -10..10 containing 0 with max - min <= 16"
    coord_figure_schema = {
        "type": "object",
        "additionalProperties": False,
        "required": ["kind", "xr", "yr", "points", "segments", "placement"] + (["curves", "dashed_segments"] if analytic_graphs else []),
        "properties": {
            "kind": {"type": "string", "enum": ["coordinate_plane"]},
            "xr": deepcopy(coord_axis_schema),
            "yr": deepcopy(coord_axis_schema),
            "points": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": False,
                    "required": ["name", "x", "y"],
                    "properties": {
                        "name": {"type": "string"},
                        "x": {"type": "integer"},
                        "y": {"type": "integer"},
                    },
                },
            },
            "segments": {"type": "array", "items": {"type": "array", "items": {"type": "string"}}},
            "placement": {"type": "string", "enum": ["wide", "side"]},
            **(
                {
                    "curves": {
                        "type": "array",
                        "description": "1 or 2 curves y = a*x^2 + b*x + c (set a=0 for straight line y = b*x + c)",
                        "items": {
                            "type": "object",
                            "additionalProperties": False,
                            "required": ["a", "b", "c", "label"],
                            "properties": {
                                "a": {"type": "number"},
                                "b": {"type": "number"},
                                "c": {"type": "number"},
                                "label": nullable_str,
                            },
                        },
                    },
                    "dashed_segments": {
                        "type": "array",
                        "items": {"type": "array", "items": {"type": "array", "items": {"type": "integer"}}},
                    },
                }
                if analytic_graphs
                else {}
            ),
        },
    }
    if allow_figures and coordinate_plane_only:
        figure_schema = {"anyOf": [coord_figure_schema, {"type": "null"}]}
    elif allow_figures:
        describe_figure_schema = {
            "type": "object",
            "additionalProperties": False,
            "required": ["kind", "description", "rotate", "placement"],
            "properties": {
                "kind": {"type": "string", "enum": ["describe"]},
                "description": {"type": "string"},
                "rotate": {"type": "integer"},
                "placement": {"type": "string", "enum": ["wide", "side"]},
            },
        }
        figure_schema = {"anyOf": [describe_figure_schema, shape_figure_schema, coord_figure_schema, {"type": "null"}]}
    else:
        figure_schema = {"anyOf": [shape_figure_schema, coord_figure_schema, {"type": "null"}]}

    question_schema = {
        "type": "object",
        "additionalProperties": False,
        "required": ["slot_id", "is_challenge", "hebrew_intro", "table", "figure", "drawing_from_words", "items"],
        "properties": {
            "slot_id": {"type": "string"},
            "is_challenge": {"type": "boolean"},
            "hebrew_intro": {"type": "string"},
            "table": table_schema,
            "figure": figure_schema,
            "drawing_from_words": {"type": "boolean"},
            "items": {"type": "array", "items": item_schema},
        },
    }
    return {
        "type": "object",
        "additionalProperties": False,
        "required": ["schema_version", "title", "rule_hebrew", "questions", "reserves"],
        "properties": {
            "schema_version": {"type": "string", "enum": ["worksheet-cloud-pdf/v2.3"]},
            "title": {"type": "string"},
            "rule_hebrew": {"type": "string"},
            "questions": {"type": "array", "items": question_schema},
            "reserves": {"type": "array", "items": question_schema},
        },
    }


def _notation_contract_for_grade(
    grade: int,
    *,
    allow_figures: bool,
    level: str,
    question_count: int = 20,
    require_integer_answers: bool = False,
    is_pythagoras_20: bool = False,
    coordinate_plane_only: bool = False,
    analytic_graphs: bool = False,
) -> dict:
    band_contract = {
        "addressing": "פנייה ברבים בלבד (חשבו:, פתרו:, מצאו:, השוו:).",
        "wordProblemNumbers": "מספרים רגילים בסיפור כותבים בספרות ('45 מדבקות') — לעולם לא במילים מעל 10 ('ארבעים וחמש').",
        "itemPromptDiscipline": (
            "בלי מספור ב־hebrew_prompt ('1.', 'א.') ובלי תוויות ('שאלת רזרבה'). סעיף חישוב עם math_display יכול לשאת פקודה קצרה ('חשבו.'). "
            "אין לכתוב שאלות של איתור טעות או תיקון תשובה נתונה (כגון 'דנה כתבה שהתשובה היא...'). גוונו ניסוחים ומבנים."
        ),
    }
    if grade <= 6:
        int_note = (
            " בחרו מספרים כך שכל תשובה סופית (מנה, נעלם או ממוצע) תהיה מספר שלם ללא שארית וללא שבר."
            if require_integer_answers
            else ""
        )
        band_contract["elementaryNotation"] = (
            "נעלם חסר הוא '___' בלבד (ללא אות וללא '?'). בתרגיל השלמת נעלם כמו '___ × 4 = 28' או '___ : 5 = 7' "
            "חובה להשתמש ב־kind='evaluate' עם הפעולה ההפוכה ('28 / 4', '7 * 5') — לעולם לא kind='solve_linear' ולא אות ב־task.expression! "
            "ב־math_display: חילוק ':' ('24 : 6'), כפל '×'/'x'. תשובות >= 0 בלבד."
            + int_note
        )
    else:
        band_contract["middleNotation"] = (
            "שורש ריבועי נכתב sqrt(...) בלבד (למשל sqrt(3^2 + 4^2), לעולם לא ^(1/2)!). "
            "חילוק בחטיבה נכתב ב־'/' (למשל 'x / 2 = 6', לעולם לא ':'). "
            "ב־solve_linear משוואה ממעלה ראשונה בלבד (נעלם מועדף: x). אל תחזרו על תשובת סעיף קודם בתוך סעיף מאוחר באותה שאלה."
        )
    if allow_figures:
        sketch_pct = "20%" if level == "b" else ("15%" if level == "a" else "10%")
        min_figs = math.ceil(0.60 * question_count)
        term_note = (
            " מונחים בעברית תקנית: שיעורי הנקודה (לא 'קואורדינטות'), מערכת צירים (לא 'מישור קרטזי'), ניצבים (לא 'רגלי משולש')."
            if grade >= 7
            else ""
        )
        if grade >= 8 and analytic_graphs:
            sketch_cnt = max(1, (question_count * (20 if level == "b" else (15 if level == "a" else 10)) + 50) // 100)
            quad_clause = (
                "לפתרון משוואה ריבועית (חיתוך עם ציר x או חיתוך פרבולה וישר) השתמשו ב־task.kind='solve_quadratic' "
                "(ולמשוואה ממעלה ראשונה ב־'solve_linear'). "
                if grade >= 9
                else "לפתרון משוואה ממעלה ראשונה השתמשו ב־task.kind='solve_linear'. "
            )
            band_contract["geometryContract"] = (
                f"גרפים של פונקציות במערכת צירים (חוקי G83+G76): חובה שבכל {question_count} השאלות יהיה figure מסוג coordinate_plane עם curves "
                f"(לפחות {min_figs} שאלות כאלה וכן בכל שאלות הרזרבה), או משימת סרטוט מילולי (drawing_from_words=true, בדיוק {sketch_cnt} שאלות בדף), "
                "או טבלת ערכים (table, 1–2 שאלות) — לעולם לא שאלת טקסט ריקה! "
                "כתבו תמיד 'סרטוט'/'סרטטו' (לעולם לא 'שרטוט') ו'שיעורי הנקודה'/'מערכת צירים'/'קדקוד הפרבולה'/'ציר סימטריה' "
                "(לעולם לא 'קואורדינטה', 'אבסציסה', 'אורדינטה', 'מישור קרטזי'). "
                "חובה: בכל שאלה עם גרף עקומה שבו נדרש חישוב אלגברי, הזזה, שיקוף או חיתוך — כתבו את משוואות הפונקציות במפורש בתוך hebrew_intro "
                "בתוך סוגריים כפולים, למשל [[f(x) = x^2 - 4x + 3]], [[g(x) = -x^2 + 4]] או [[y = x - 1]]. "
                "גוונו placement בין 'side' ל־'wide' (לפחות 2 'side' ולפחות 2 'wide'), והשתמשו ב־dashed_segments לציר סימטריה או הטלות. "
                + quad_clause
                + "ב־figure_measure (כגון coordinates, x_coordinate, y_coordinate) ציינו תמיד את אות הנקודה המסומנת ב־hebrew_prompt (למשל 'מצאו את שיעור ה־y של נקודת החיתוך C עם ציר ה־y.'). "
                "ב־compare על גרף פונקציה הציגו math_display נקי כגון 'f(1) ___ f(3)', 'f(2) ___ g(2)' או 'f(-1) ___ 0' (והציבו את הערכים לחישוב ב־task.expression ו־task.rhs_expression); "
                "לעולם אל תנפחו מספרים קבועים עם '+ 0', '- 0', '* 1', '0 * ...' או '0 - x^2' (כתבו '0', '3', '-1' ו־'-(-3)^2' ישירות!)."
            )
        elif grade >= 7 and coordinate_plane_only:
            sketch_cnt = max(1, (question_count * (20 if level == "b" else (15 if level == "a" else 10)) + 50) // 100)
            band_contract["geometryContract"] = (
                f"מערכת צירים (חוקי G83): חובה שבכל {question_count} השאלות יהיה סרטוט coordinate_plane תקין, או משימת סרטוט מילולי (drawing_from_words=true), או טבלה — לעולם לא שאלת טקסט ריקה בלי figure, בלי table ובלי drawing_from_words! "
                f"לפחות {min_figs} מתוך {question_count} שאלות חייבות לכלול figure מסוג kind='coordinate_plane' בלבד (ללא shape וללא describe), וגם בכל שאלות הרזרבה חובה לכלול coordinate_plane תקין. "
                f"חובה שיהיו בדיוק {sketch_cnt} שאלות סרטוט מילולי (כ־{sketch_pct}: figure=null, drawing_from_words=true, פתיח 'סרטטו...', כל הנתונים במילים ובספרות בלי להפנות ל'סרטוט שלפניכם'), ו־1–2 שאלות עם table (figure=null, drawing_from_words=false). "
                "כתבו תמיד 'סרטוט'/'סרטטו' (לעולם לא 'שרטוט'). "
                "גוונו placement בין 'side' ל־'wide' (לפחות 2 'side' ולפחות 2 'wide' עם נקודות, חלונות xr/yr וקטעים מגוונים בטווח -10..10 המכילים 0 ובמרווח <= 16). "
                "לקריאת נתון מנקודה בסרטוט השתמשו אך ורק ב־task.kind='figure_measure' עם figure_operation מתאים: "
                "'coordinates' (זוג סדור, עם figure_point), 'quadrant' (רביע/ציר/ראשית, עם figure_point), "
                "'x_coordinate' / 'y_coordinate' (עם figure_point), 'distance_x_axis' / 'distance_y_axis' (מרחק מציר, עם figure_point), "
                "'maximum' / 'minimum' (ללא figure_point). "
                "לעולם אל תשתמשו ב־kind='evaluate' עם מספר קבוע בודד (כגון '3'); בחישובים השתמשו בביטוי חיבור/חיסור/כפל/חילוק (כגון הזזה, שיקוף, אורך קטע אופקי/אנכי '4 - (-3)', היקף או שטח מלבן/משולש ישר־צירים). "
                "כרונולוגיית ז׳ מחייבת: אין להשתמש במשפט פיתגורס, בנוסחת מרחק אלכסוני sqrt, בשיפוע או במשוואת ישר y=mx+b — כל אורכי הקטעים רק לאורך צירים או מקבילים לצירים! "
                "מינוח תקני (חובה): 'מערכת צירים', 'שיעורי הנקודה', 'שיעור ה־x', 'שיעור ה־y', 'רביע א׳/ב׳/ג׳/ד׳', 'ראשית הצירים', 'ציר ה־x', 'ציר ה־y' — "
                "אסור להשתמש ב'קואורדינטה', 'קואורדינטות', 'אבסציסה', 'אורדינטה', 'מישור קרטזי'."
            )
        elif grade >= 7:
            placement_variety_clause = (
                "בסרטוט describe השתמשו ב־task.kind='evaluate' (לא figure_measure), וגוונו placement בין 'side' ל־'wide' (לטרפז, לדלתון ולמערכת צירים תנו 'wide'). "
                if is_pythagoras_20
                else (
                    "בסרטוט describe השתמשו ב־task.kind='evaluate' (לא figure_measure), וגוונו placement בין 'side' ל־'wide' (למערכת צירים תנו 'wide', למרובעים מסובבים עם abs(rotate) >= 30 או עם אלכסונים וזוויות העדיפו 'wide', ובמצולעים שלבו בין 'wide' ל־'side'). "
                    "גיוון סרטוטים (חובה): אל תחזרו על אותן מידות או על אותו סרטוט יותר מפעמיים בכל הדף — שלבו לפחות 7–8 סטי מידות/פרופורציות שונים "
                    "(למשל בדלתון: שלשות פיתגוריות ומידות שונות כגון 10/17/16, 13/15/24, 5/13/8, 10/13/12, 13/20/24, 17/25/30, 26/30/48 ועוד), "
                    "גוונו rotate בין 0, 15, -15, 30, -30, 45, 90 ואותיות קודקודים (ABCD, EFGH, KLMN, PQRS), "
                    "וגוונו גם בבניות הפנימיות לפי figureRichnessGuide: אלכסון יחיד ('אלכסון AC'/'אלכסון BD'), שני אלכסונים ומפגש ('אלכסונים; M מפגש האלכסונים'), "
                    "קשתות זוויות ומעלות ('∠A = 76°'), גבהים, תיכונים, חוצי זווית ונקודות/יחסים על צלע — כדי שהסרטוטים יהיו עשירים ומעניינים. "
                )
            )
            band_contract["geometryContract"] = (
                f"גיאומטריה: לפחות {min_figs} מתוך {question_count} שאלות חייבות לכלול figure מצויר תקין (לא סרטוט מילולי), "
                f"וגם בכל שאלות הרזרבה בגיאומטריה חובה לכלול figure תקין. בכ־{sketch_pct} סרטוט מילולי (figure=null, drawing_from_words=true). "
                "כתבו תמיד 'סרטוט'/'סרטטו' (לעולם לא 'שרטוט'). "
                "לצורות אוקלידיות העדיפו figure עם kind='describe' כדי שהמידות והסימונים יצוירו על הסרטוט. "
                "המשפט הראשון ב־description הוא אך ורק שם הצורה ואותיות הקודקודים (בלי שום הסבר או מילת 'כש...' לפני ';'), לדוגמה: "
                "'משולש ישר־זווית ABC; AB = 12; AC = 5', 'משולש שווה־שוקיים ABC; AC = 13; AB = 10; CH גובה אל AB', "
                "'מלבן ABCD; AB = 12; BC = 5; אלכסון AC', 'ריבוע ABCD; AB = 6', "
                "'מעוין ABCD; אלכסונים; M מפגש האלכסונים; AC = 12; BD = 16', "
                "'דלתון ABCD; אלכסונים; M מפגש האלכסונים; AB = 10; BC = 17; BD = 16 (לא בסרטוט)', "
                "'טרפז ישר־זווית ABCD; AB = 17; CD = 8; AD = 12; CH גובה אל AB', "
                "'טרפז שווה־שוקיים ABCD; AB = 22; CD = 10; AD = 10; DH גובה אל AB'. "
                "סדר הקודקודים הקבוע במנוע (אל תכתבו אותו בתוך description): במשולש ישר־זווית הזווית הישרה בקודקוד הראשון A והניצב הארוך נכתב ראשון; "
                "במשולש שווה־שוקיים קודקוד הראש הוא C והבסיס AB; בטרפז ישר־זווית הזוויות הישרות ב־A,D והגובה AD שונה מהבסיסים ביותר מ־5%. "
                "אחרי ';' כתבו נתון אחד בכל משפט (CM תיכון אל AB בלי M אמצע AB כפול; E על CD; במעוין אלכסונים מלאים AC,BD ולא חצאים AM,BM; "
                "בדלתון שתי צלעות ואלכסון אחד בלבד כגון AB,BC,BD — לעולם לא שני אלכסונים AC,BD נתונים יחד ולא חצאים; "
                "בטרפז שווה־שוקיים בסיסים, שוק וקו גובה ללא אורך עליו). "
                + placement_variety_clause
                + "למערכת צירים: kind='coordinate_plane' עם xr, yr בטווח -10..10 המכילים את 0 וחלון <= 16. "
                "בסרטוט shape חלופי המידות אינן מצוירות על הסרטוט וחובה לכותבן בספרות בפרוזה, עם הפרמטרים המדויקים בלבד והיתר null."
                + term_note
            )
        else:
            band_contract["geometryContract"] = (
                f"גיאומטריה: לפחות {min_figs} מתוך {question_count} שאלות חייבות לכלול figure תקין או drawing_from_words=true, "
                f"וגם בכל שאלות הרזרבה בגיאומטריה חובה לכלול figure תקין. בכ־{sketch_pct} סרטוט מילולי (figure=null, drawing_from_words=true). "
                "כתבו תמיד 'סרטוט'/'סרטטו' (לעולם לא 'שרטוט'). בסרטוט צורה (shape) המידות אינן מופיעות על הסרטוט — חובה לכתוב את כל המידות והנתונים המספריים בספרות ב־hebrew_intro או ב־hebrew_prompt (או במערכת צירים). "
                "פרמטרים מדויקים בלבד לצורה (והיתר null!): rectangle(w,h), square(a), triangle(a,b,c), rhombus(d1,d2), "
                "trapezoid(a,b,h,dx), parallelogram(a,b,angle), circle(r). names באותיות גדולות ייחודיות לפי קודקודים (3 במשולש, 4 במרובע), rotate בין -180 ל־180."
                + term_note
            )
    else:
        band_contract["geometryContract"] = "אינו גיאומטריה: חובה figure=null, drawing_from_words=false בכל שאלה."
    return band_contract


_PLANAR_PYTHAGORAS_TOPIC_IDS = frozenset({"g7:pythagoras", "g8:pythagoras", "g9m:pythagoras"})
_COORDINATE_SYSTEM_TOPIC_IDS = frozenset({"g7:coordinate_system", "g7:points_on_graph"})
_ANALYTIC_GRAPH_TOPIC_IDS = frozenset({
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


def _is_coordinate_plane_only_topic(topic_meta: dict | None, *, allow_figures: bool) -> bool:
    """Return True when only coordinate_plane figures (no Euclidean shapes) are permitted."""
    if not allow_figures or not isinstance(topic_meta, dict):
        return False
    if "coordinatePlaneOnly" in topic_meta:
        return bool(topic_meta.get("coordinatePlaneOnly"))
    tid = str(topic_meta.get("id") or topic_meta.get("topicId") or "").strip()
    dom = str(topic_meta.get("domain") or "").strip()
    return tid in (_COORDINATE_SYSTEM_TOPIC_IDS | _ANALYTIC_GRAPH_TOPIC_IDS) and dom not in ("geometry", "analytic_geometry", "גיאומטרי", "גאומטרי")


def _is_coordinate_system_lesson(lesson: dict) -> bool:
    """Return True for Grade 7 coordinate-system lessons that use the graded coordinate-plane slot plan."""
    return str(lesson.get("topicId", "")).strip() in _COORDINATE_SYSTEM_TOPIC_IDS


def _is_analytic_graph_lesson(lesson: dict) -> bool:
    """Return True for Grade 8–9 function, linear, parabola, and parabola+line topics."""
    return str(lesson.get("topicId", "")).strip() in _ANALYTIC_GRAPH_TOPIC_IDS


def _build_analytic_graph_slot_plan(lesson: dict, reserve_count: int = 4) -> dict:
    """Build a diverse analytic-geometry slot plan using native 7.3.4 figkit_plus curves."""
    tid = str(lesson.get("topicId", "")).strip()
    level = str(lesson.get("level", "b")).strip()
    q_count = int(lesson.get("questionCount") or 20)
    sketch_cnt = max(1, (q_count * (20 if level == "b" else (15 if level == "a" else 10)) + 50) // 100)
    reg_res = max(0, reserve_count - 1)
    if tid == "g9r:system_degree_2":
        slots = [
            "Q1–Q4 (פרבולה וישר אופקי או עולה בחיתוך בשתי נקודות, is_challenge=false): coordinate_plane עם 2 עקומות curves=[{פרבולה}, {ישר}] (למשל y=x^2-4x+3 ו-y=x-1), נקודות A,B של החיתוך עם שיעורים שלמים, קדקוד V, מציאת נקודות החיתוך ב-solve_quadratic ואורך קטע/שטח.",
            "Q5–Q8 (פרבולה הפוכה + ישר יורד או משופע, placement='wide'/'side'): חלונות xr,yr מגוונים (-10..10), מציאת נקודות חיתוך (solve_quadratic), ערכי y (evaluate) וחיתוך עם ציר y.",
            "Q9–Q12 (ישר משיק או פרבולה + צירים + ציר סימטריה מקווקו dashed_segments): קווים מקווקווים להטלות/ציר סימטריה, חישוב שטח משולש שקדקודיו נקודות החיתוך והראשית/הקדקוד.",
            "Q13–Q15 (שתי פרבולות או מערכת + טבלת ערכים): שאלה אחת עם table לבדיקת נקודות משותפות/ערכים ו-2 שאלות coordinate_plane עם curves (שתי פרבולות או פרבולה+ישר).",
            f"Q16–Q17 (משימות סרטוט במילים, figure=null, drawing_from_words=true): כללו בדף בדיוק {sketch_cnt} שאלות סרטוט במילים ('סרטטו באותה מערכת צירים את הפרבולה... ואת הישר...') — וכל שאלה אחרת שאינה טבלה חייבת coordinate_plane תקין.",
            f"Q18–Q{q_count} (אתגר, is_challenge=true): בעיות פרבולה עם ישר הכוללות מציאת משולש/שטח בין נקודות חיתוך ונקודות צירים, ופתרון מערכות ממעלה שנייה (solve_quadratic).",
        ]
    elif tid == "g9r:function_properties":
        slots = [
            "Q1–Q4 (תכונות של גרף פונקציה — חיתוך עם הצירים, קדקוד/קיצון, ציר סימטריה, חיוביות ושליליות, עלייה וירידה, is_challenge=false): coordinate_plane עם curves=[{a,b,c,label:'f'}], ציר סימטריה ב־dashed_segments, נקודות A,B,C,V שלמות, ומשוואת הפרבולה ב־hebrew_intro בצורת [[f(x) = ...]]. שלבו figure_measure (עם שם הנקודה בפרומפט), solve_quadratic, evaluate ו־compare נקי (כגון math_display='f(1) ___ f(3)' או 'f(2) ___ 0').",
            "Q5–Q8 (הזזה אנכית והזזה אופקית, placement='wide'/'side'): חובה לכלול לפחות 3 גרפים עם 2 עקומות באותה מערכת צירים curves=[{f}, {g}] המציגים את הפרבולה המקורית f ואת המוזזת g (למשל [[f(x) = x^2 - 4]] ו־[[g(x) = x^2 - 1]] להזזה אנכית, ו־[[f(x) = x^2]] ו־[[g(x) = x^2 - 4x + 4]] להזזה אופקית), עם קדקודים V,W ונקודות חיתוך שלמות, שאלות על שיעור הקדקוד החדש, חישוב ערכים והשוואה 'f(2) ___ g(2)'.",
            "Q9–Q12 (שיקוף ביחס לציר ה־x וטרנספורמציות משולבות, placement='wide'/'side'): חובה לכלול לפחות 3 גרפים עם 2 עקומות curves=[{f}, {g}] שבהם g מתקבלת משיקוף של f ביחס לציר ה־x (כגון [[f(x) = x^2 - 4]] ו־[[g(x) = -x^2 + 4]], או [[f(x) = x^2 - 2x - 3]] ו־[[g(x) = -x^2 + 2x + 3]]), בדיקת נקודות משותפות על ציר ה־x, השוואת ערכי קיצון ושינוי תחומי עלייה/ירידה וחיוביות/שליליות.",
            "Q13–Q15 (הקשר בין משוואות לגרף של פונקציה + טבלת ערכים): שאלה אחת עם table של ערכי f(x) ו־g(x) (כולל חישוב הפרשים/סכומים/ערכים מוזזים) ו־2 שאלות coordinate_plane עם curves (כולל פרבולה+ישר או שתי פרבולות ופתרון משוואה ב־solve_quadratic).",
            f"Q16–Q17 (משימות סרטוט במילים, figure=null, drawing_from_words=true): בדיוק {sketch_cnt} שאלות סרטוט במילים ('סרטטו באותה מערכת צירים את הפרבולה [[f(x) = ...]] ואת הפרבולה המתקבלת מהזזה/שיקוף...') עם שאלות חישוב נלוות על קדקוד וחיתוכים.",
            f"Q18–Q{q_count} (אתגר רב־שלבי, is_challenge=true): שילוב הזזה אנכית+אופקית ושיקוף על 2 עקומות curves=[f, g], מציאת נקודות חיתוך בין פרבולה לישר או שתי פרבולות (solve_quadratic עם פתרונות שלמים או חצאים יפים ללא שורשים אי־רציונליים מיותרים), וחישוב מרחקים ושטח משולש שקדקודיו קדקודי הפרבולות או נקודות החיתוך. הקפידו לחשב נכון את נוסחת ההזזה (למשל שיקוף של x^2-4 ואז הזזה p ימינה ו־k מעלה נותן -(x-p)^2+4+k) ולוודא שכל נקודה מסומנת (A,B,C,V,W) נמצאת במדויק על אחת העקומות!",
        ]
    elif tid in ("g9r:quad_func_and_eq", "g9m:quad_partial", "g9r:quad_inequalities"):
        slots = [
            "Q1–Q4 (פרבולה קדקודית וסטנדרטית — קדקוד, ציר סימטריה ונקודות חיתוך עם הצירים, is_challenge=false): coordinate_plane עם curves=[{a,b,c,label:'f'}], ציר סימטריה ב-dashed_segments, נקודות A,B,V,C — מציאת אפסים (solve_quadratic) וערך ב-evaluate.",
            "Q5–Q8 (פרבולה כלפי מעלה ומטה, שיפועים שונים ומרווחים שונים): a שונה (1, -1, 0.5, 2, -0.5), הצבה והשוואת ערכים, שטח משולש הנוצר מנקודות החיתוך עם הצירים.",
            "Q9–Q12 (פרבולה עם קו ישר אופקי y=k או ישר y=mx+n, placement='wide'/'side'): curves עם 2 עקומות [פרבולה, ישר], חיתוך בשתי נקודות שלמות, ופתרון משוואה ריבועית (solve_quadratic).",
            "Q13–Q15 (קריאת תחום חיוביות/עלייה מטבלה או מגרף + טבלת ערכים): שאלה אחת עם table ו-2 שאלות coordinate_plane מגוונות.",
            f"Q16–Q17 (סרטוט במילים, figure=null, drawing_from_words=true): בדיוק {sketch_cnt} שאלות סרטוט פרבולה במילים.",
            f"Q18–Q{q_count} (אתגר, is_challenge=true): שטחי מצולעים החסומים תחת/מעל פרבולה וישר, ומערכת עם פרבולה וישר ב-solve_quadratic.",
        ]
    else:
        slots = [
            "Q1–Q4 (קריאת גרף קווי, שיפוע ונקודת חיתוך עם ציר y, is_challenge=false): coordinate_plane עם curves=[{a:0,b:m,c:k,label:'f'}], נקודות שלמות על הישר, חישוב ערכים ו-solve_linear.",
            "Q5–Q8 (ישרים עולים ויורדים, ישרים מקבילים ושיפוע שלילי/חיובי, ערבוב 'side' ו-'wide'): עקומות ישרים שונות בכל שאלה.",
            "Q9–Q12 (שני ישרים נחתכים על אותו גרף!): curves=[{a:0,b:m1,c:k1,label:'f'}, {a:0,b:m2,c:k2,label:'g'}], נקודת חיתוך P עם שיעורים שלמים, פתרון ב-solve_linear ושטח משולש עם הצירים.",
            "Q13–Q15 (טבלאות ערכים וקצב שינוי + גרף): שאלה עם table ו-2 שאלות coordinate_plane עם curves.",
            f"Q16–Q17 (משימות סרטוט במילים, figure=null, drawing_from_words=true): בדיוק {sketch_cnt} שאלות סרטוט גרף ישר במילים.",
            f"Q18–Q{q_count} (אתגר, is_challenge=true): שטחי משולשים בין שני ישרים נחתכים והצירים, ובעיות השוואת תעריפים ליניאריים.",
        ]
    return {
        "instruction": (
            f"בנו את {q_count} השאלות לפי המשפחות המדורגות עם גרפים אמיתיים ב-coordinate_plane ו-curves! "
            f"חוקי G83+G76+G77: חובה שבכל {q_count} השאלות יהיה coordinate_plane עם curves, או table (1–2 שאלות), או drawing_from_words=true (בדיוק {sketch_cnt} שאלות סרטוט). "
            "בחרו מקדמי פרבולה וישר כך שנקודות הקדקוד ונקודות החיתוך יהיו מספרים שלמים בתוך xr,yr (למשל xr=[-5,5], yr=[-6,6]) וגוונו מקדמים, צירים ונקודות בכל שאלה כדי לעבור את G76. "
            "בכל משבצת עם figure, כתבו את משוואות העקומות במפורש בתוך hebrew_intro בצורת [[f(x) = x^2 - 4x + 3]] / [[g(x) = -x^2 + 4]] / [[y = x - 1]]. "
            "בכל סעיף figure_measure ציינו את אות הנקודה המסומנת ב־hebrew_prompt (למשל 'מצאו את שיעור ה־y של נקודת החיתוך C עם ציר ה־y.'). "
            "בסעיפי compare על פונקציה כתבו math_display נקי כגון 'f(1) ___ f(3)', 'f(2) ___ g(2)' או 'f(-1) ___ 0' (לעולם אל תוסיפו '+ 0', '* 1', '0 * ...' או '0 - x^2'). "
            "חובה לשלב לפחות 2 סרטוטים ב-placement='side' (למשל ישר או פרבולה פשוטה בחלון קומפקטי) ולפחות 2 ב-placement='wide'. "
            "מינוח תקני: 'מערכת צירים', 'שיעורי הנקודה', 'קדקוד הפרבולה', 'ציר סימטריה', 'סרטוט'/'סרטטו' (לעולם לא 'שרטוט', 'אבסציסה', 'אורדינטה'). "
            f"ב-reserves החזירו {reserve_count} שאלות עצמאיות עם coordinate_plane + curves (1 is_challenge=true ו-{reg_res} is_challenge=false)."
        ),
        "slots": slots,
        "reservesPlan": f"R1: אתגר עם coordinate_plane ו-curves (wide); R2–R{reserve_count}: רגילות עם coordinate_plane ו-curves.",
    }


def _build_coordinate_system_slot_plan(lesson: dict, reserve_count: int = 4) -> dict:
    """Build a graded, high-variety coordinate-system slot plan spanning 7 pedagogical families."""
    topic_id = str(lesson.get("topicId", "")).strip()
    level = str(lesson.get("level", "b")).strip()
    q_count = int(lesson.get("questionCount") or 20)
    sketch_cnt = max(1, (q_count * (20 if level == "b" else (15 if level == "a" else 10)) + 50) // 100)
    reg_res = max(0, reserve_count - 1)
    quad1_only = topic_id == "g7:points_on_graph"
    if quad1_only:
        slots = [
            "Q1–Q3 (פתיחה — קריאת נקודות ברביע א׳, is_challenge=false): coordinate_plane ברביע הראשון (xr=[0,8]..[0,10], yr=[0,8]..[0,10], ערבוב 'side' ו־'wide') עם קריאת שיעורי נקודות וצירים (coordinates, x_coordinate, y_coordinate).",
            "Q4–Q6 (מיקום יחסי, מקסימום/מינימום והזזות, is_challenge=false): coordinate_plane שונה עם maximum / minimum של שיעורי y וכן הזזת נקודות ימינה/שמאלה/מעלה/מטה (evaluate עם חיבור/חיסור מפורש).",
            "Q7–Q9 (אורכי קטעים אופקיים ואנכיים והשוואה, is_challenge=false, placement='wide'): coordinate_plane עם קטעים (segments) המקבילים לצירים — חישוב אורכים כהפרש שיעורים (evaluate), השוואת אורכים או סכומי שיעורים (compare).",
            "Q10–Q12 (מצולעים מיושרי־צירים — מלבן, ריבוע ומשולש ישר־זווית, is_challenge=false, placement='wide'): coordinate_plane עם 3–4 קודקודים מחוברים ב־segments — אורכי צלעות, היקף ושטח ((x2 - x1)*(y2 - y1) או חצי מכפלת ניצבים).",
            "Q13–Q14 (טבלה + מערכת צירים בהקשר יומיומי, is_challenge=false): שאלה אחת עם table המרכזת נקודות/נתונים על גרף ושאלה עם coordinate_plane בסיפור יומיומי (תנועה בצעדים ברביע א׳).",
            f"Q15–Q17 (משימות סרטוט במילים + סרטוט רחב, is_challenge=false): שלבו כ־{sketch_cnt} שאלות סרטוט במילים (figure=null, drawing_from_words=true, פתיח 'סרטטו מערכת צירים...') בכל הדף (כולל ב־Q18 אם תרצו) ויתר המשבצות עם coordinate_plane.",
            f"Q18–Q{q_count} (אתגר, is_challenge=true): מציאת קודקוד רביעי של מלבן, פתרון משוואה ליניארית למציאת שיעור נעלם x בהינתן אורך קטע או שטח (solve_linear), ובעיית היסק רב־שלבית ברביע א׳.",
        ]
        reserves_plan = (
            f"R1: שאלת אתגר אחת (is_challenge=true) עם coordinate_plane ברביע א׳ (placement='wide'); "
            f"R2–R{reserve_count}: {reg_res} שאלות רגילות (is_challenge=false) מגוונות עם coordinate_plane תקין ברביע א׳."
        )
    else:
        slots = [
            "Q1–Q3 (משפחה 1 — קריאת שיעורי נקודות בארבעה רביעים ועל הצירים, is_challenge=false): coordinate_plane מגוונים (ערבוב 'side' ו־'wide', חלונות שונים בטווח -10..10 המכילים 0) עם figure_measure מסוג coordinates, x_coordinate, y_coordinate (כל רביעי א׳–ד׳, ראשית הצירים וצירים).",
            "Q4–Q6 (משפחה 2 — סיווג רביעים/צירים, מקסימום/מינימום ומרחק מצירים, is_challenge=false): coordinate_plane שונה עם figure_measure מסוג quadrant, distance_x_axis, distance_y_axis, maximum, minimum (וגם compare בין מרחקי נקודות מציר ה־x או מציר ה־y).",
            "Q7–Q9 (משפחה 3 — הזזות ושיקופים במערכת הצירים, is_challenge=false): ב־Q7–Q8 השתמשו ב־coordinate_plane למציאת שיעורים חדשים לאחר הזזה או שיקוף (task.kind='evaluate' כגון '(-3) + 5', '0 - (-4)'); וב־Q9 אם נדרשת משימת סרטוט מילולי נוספת השתמשו ב־drawing_from_words=true (או ב־coordinate_plane שלישי).",
            "Q10–Q12 (משפחה 4 — אורכי קטעים אופקיים ואנכיים בין נקודות, is_challenge=false, placement='wide'): coordinate_plane עם קטעים (segments) מאונכים/מקבילים לצירים (מעבר בין רביעים!) — חישוב אורכים באמצעות הפרשי שיעורים ב־evaluate והשוואה (compare). אסור אלכסונים או פיתגורס בכיתה ז׳!",
            "Q13–Q15 (משפחה 5 — מצולעים מיושרי־צירים: מלבן, ריבוע ומשולש ישר־זווית, is_challenge=false, placement='wide'): ב־Q13–Q14 השתמשו ב־coordinate_plane עם 3–4 נקודות מחוברות ב־segments (אורכים, היקף ושטח ב־evaluate); וב־Q15 ספקו table מסכמת של נקודות/הזזות לחישוב ב־evaluate.",
            f"Q16–Q17 (משפחה 6 — משימות סרטוט במילים ויישום, is_challenge=false): כללו בדף בסך הכול בדיוק {sketch_cnt} משימות סרטוט במילים (figure=null, drawing_from_words=true, פתיח 'סרטטו מערכת צירים...' בלי מילות הצבעה כמו 'בסרטוט שלפניכם') — וכל משבצת שאינה drawing_from_words ואינה table חייבת לכלול coordinate_plane תקין!",
            f"Q18–Q{q_count} (משפחה 7 — אתגר וחשיבה גבוהה, is_challenge=true): מציאת קודקוד חסר של מלבן/משולש על coordinate_plane, משימת סרטוט במילים אתגרית (כחלק מסך {sketch_cnt} המשימות), ושאלה אחת עם solve_linear למציאת שיעור נעלם (בהינתן אורך קטע, שטח מלבן או סימטריה).",
        ]
        reserves_plan = (
            f"R1: שאלת אתגר אחת (is_challenge=true) עם coordinate_plane (placement='wide'); "
            f"R2–R{reserve_count}: {reg_res} שאלות רגילות (is_challenge=false) ממשפחות שונות עם coordinate_plane תקין (ערבוב 'side' ו־'wide')."
        )
    return {
        "instruction": (
            f"בנו את {q_count} השאלות לפי 7 המשפחות המדורגות שלמטה כדי להשיג גיוון אמיתי במערכת הצירים (אין לחזור פעמיים ברצף על אותה תבנית סעיפים או על אותן נקודות). "
            f"כ־{max(2, q_count - 3)} שאלות רגילות (is_challenge=false) ו־3 שאלות אתגר בסוף (is_challenge=true). "
            f"כלל G83 מחייב: כל אחת מ־{q_count} השאלות חייבת להכיל figure מסוג coordinate_plane, או drawing_from_words=true (בדיוק {sketch_cnt} שאלות כאלה בדף, לעיתים +-1), או table (1–2 שאלות) — אסור להשאיר שאלה בלי figure, בלי table ובלי drawing_from_words=true! "
            "חובה: כל שאלות האורכים והשטחים עוסקות אך ורק בקטעים אופקיים או אנכיים המקבילים לצירים — אסור בהחלט פיתגורס, אלכסון עם sqrt, שיפוע או y=mx+b. "
            "חובה לשלב לפחות 2 סרטוטים ב־placement='side' ולפחות 2 ב־placement='wide'. "
            "במשימות coordinates / quadrant / x_coordinate / y_coordinate / distance_x_axis / distance_y_axis / maximum / minimum השתמשו רק ב־task.kind='figure_measure' (ולא evaluate עם מספר קבוע). "
            "מונחים בעברית תקנית בלבד: 'שיעורי הנקודה', 'שיעור ה־x', 'שיעור ה־y', 'מערכת צירים', 'סרטוט'/'סרטטו' — לעולם לא 'קואורדינטה', 'אבסציסה', 'אורדינטה', 'מישור קרטזי' או 'שרטוט'."
        ),
        "slots": slots,
        "reservesPlan": reserves_plan,
    }


def _is_planar_pythagoras_lesson(lesson: dict) -> bool:
    """Return True for planar Pythagoras 20-question worksheets that receive the graded slot plan."""
    return (
        str(lesson.get("topicId", "")).strip() in _PLANAR_PYTHAGORAS_TOPIC_IDS
        and int(lesson.get("questionCount") or 0) == 20
    )


def _build_pythagoras_slot_plan(reserve_count: int = 4) -> dict:
    """Build the approved 20-slot Pythagoras progression plan (prompt-only, no new rejection gate)."""
    reg_res = max(0, reserve_count - 1)
    return {
        "instruction": (
            "בנו את 20 השאלות בדיוק לפי סדר המשבצות המדורג שלמטה כדי להבטיח גיוון צורות וסעיפים (אל תחזרו על אותה תבנית סעיפים). "
            "משבצות 1–17 הן רגילות (is_challenge=false), ומשבצות 18–20 הן 3 שאלות אתגר (is_challenge=true). "
            "במשבצות 5–16 ו־19–20 תנו לסרטוטים placement='wide' (גדולים), ובמשבצות 1–4 השאירו משולשים ישרי־זווית ב־placement='side' לגיוון. "
            "כתבו מילות ספירה בעברית רגילה ('שני הניצבים', 'שתי הצלעות השונות', לא '2 הניצבים'), בעוד מידות ומספרים גדולים נכתבים בספרות. "
            f"ב־reserves החזירו {reserve_count} שאלות עם figure מצויר תקין: שאלת אתגר אחת (is_challenge=true) ו־{reg_res} שאלות רגילות (is_challenge=false)."
        ),
        "slots": [
            "Q1–Q2 (פתיחה, is_challenge=false): משולש ישר־זווית בסיסי ב־describe בסיבובים שונים — Q1: מציאת יתר, היקף ושטח; Q2: מציאת ניצב חסר, היקף ושטח.",
            "Q3–Q4 (שורש והפרש דרכים, is_challenge=false): משולש ישר־זווית ב־describe — Q3: ניצבים שנותנים יתר עם שורש לא־שלם (sqrt) והיקף/שטח; Q4: שאלת חישוב ב־task.kind='evaluate' של הפרש דרכים ('בכמה קצרה הדרך הישירה לאורך היתר מהליכה לאורך שני הניצבים?') לצד חישוב היתר והשטח.",
            "Q5–Q7 (מלבן וריבוע, is_challenge=false, placement='wide'): describe עם אלכסון AC ו־placement='wide' — Q5: מלבן (אלכסון משתי צלעות והיקף משולש); Q6: מלבן (צלע חסרה מאלכסון וצלע, שטח והיקף המלבן); Q7: ריבוע (אלכסון מצלע או צלע מאלכסון, שטח והיקף).",
            "Q8–Q10 (משולש שווה־שוקיים, is_challenge=false, placement='wide'): describe עם גובה CH לבסיס AB ו־placement='wide' — Q8: גובה לבסיס ושטח משוק ובסיס ('משולש שווה־שוקיים ABC; AC = 13; AB = 10; CH גובה אל AB'); ב־Q9 וב־Q10 הגובה נתון במילים ובספרות ב־hebrew_intro (לעולם אל תכתבו CH = ... או גובה = ... בתוך description!) והצלע שמחפשים נכתבת ב־description עם '(לא בסרטוט)': Q9 (מציאת שוק מגובה ובסיס, והיקף — למשל 'משולש שווה־שוקיים ABC; AB = 16; AC = 10 (לא בסרטוט); CH גובה אל AB' כשהגובה 6 כתוב ב־hebrew_intro); Q10 (מציאת בסיס משוק וגובה, ושטח — למשל 'משולש שווה־שוקיים ABC; AC = 10; AB = 12 (לא בסרטוט); CH גובה אל AB' כשהגובה 8 כתוב ב־hebrew_intro).",
            "Q11–Q13 (מעוין וטרפז ישר־זווית, is_challenge=false, placement='wide'): describe ב־placement='wide' — Q11: מעוין עם אלכסונים מלאים AC, BD ו־M (צלע, היקף ושטח); Q12: מעוין עם צלע ואלכסון אחד ו־M (מציאת האלכסון השני ושטח); Q13: טרפז ישר־זווית עם גובה AD וקו גובה CH אל AB (שוק משופעת, היקף ושטח).",
            "Q14–Q16 (מערכת צירים, is_challenge=false, placement='wide'): kind='coordinate_plane' (xr, yr בתחום -10..10, placement='wide') — Q14: מרחק בין שתי נקודות ברביע הראשון; Q15: מרחק בין נקודות עם שיעורים שליליים; Q16: משולש ישר־זווית על הצירים (אורכי צלעות, היקף ושטח).",
            "Q17–Q18 (שתי משימות סרטוט במילים, figure=null, drawing_from_words=true): Q17 (רגילה, is_challenge=false): שאלה מילולית מהמציאות כמשימת סרטוט שבה התלמיד מסרטט בעצמו (figure=null, drawing_from_words=true, פתיח המבקש 'סרטטו...', כגון סולם הנשען על קיר או מסלול צפון־מזרח); Q18 (אתגר ראשון, is_challenge=true): משימת סרטוט במילים רב־שלבית (figure=null, drawing_from_words=true, פתיח המבקש 'סרטטו...') במצולע או במערכת צירים.",
            "Q19–Q20 (אתגר דו־שלבי, is_challenge=true, placement='wide'): סרטוט describe רב־שלבי (placement='wide') — שאלה אחת בדלתון עם שתי צלעות ואלכסון אחד בלבד ו־M (למשל AB, BC ו־BD עם אלכסונים ו־M מפגש האלכסונים — לעולם לא שני אלכסונים נתונים יחד!) ושאלה אחת בטרפז שווה־שוקיים עם בסיסים, שוק וקו גובה (למשל AB, CD, שוק AD ו־DH גובה אל AB ללא אורך על הגובה) או צורה דו־שלבית של פיתגורס (מציאת קטע ביניים ואז צלע/היקף/שטח של המצולע כולו).",
        ],
        "reservesPlan": f"R1: שאלת אתגר אחת (is_challenge=true) עם figure מצויר תקין (placement='wide'); R2–R{reserve_count}: {reg_res} שאלות רגילות (is_challenge=false) עם figure מצויר תקין מצורות מגוונות.",
    }


def _build_geometry_figure_richness_guide(
    topic_id: str, *, forbidden_concepts: list[str] | None = None
) -> dict | None:
    """Return curriculum-strict, engine-verified describe construction guidance for rich planar geometry figures."""
    tid = str(topic_id or "").strip().lower()
    if tid in _COORDINATE_SYSTEM_TOPIC_IDS or any(skip in tid for skip in ("cylinder_cone", "pythagoras_3d", "analytic", "linear_func", "graph")):
        return None

    forbid_txt = " ".join(str(x or "") for x in (forbidden_concepts or []))
    no_iso_trap = (
        ("טרפז שווה שוקיים" in forbid_txt)
        or ("טרפז שווה-שוקיים" in forbid_txt)
        or tid.startswith("g9m:")
    )
    no_hyp_median = ("תיכון ליתר" in forbid_txt) or tid.startswith("g9m:")
    no_midsegment = "קטע אמצעים" in forbid_txt

    if "kite" in tid:
        examples = [
            "דלתון ABCD; אלכסונים; O מפגש האלכסונים; AB = 13; BC = 20; BD = 24; E אמצע OA; F אמצע OC; קטע BE; קטע ED; קטע BF; קטע FD",
            "דלתון ABCD; אלכסונים; M מפגש האלכסונים; AB = 10; BC = 17; BD = 16; E על MC; קטע BE; קטע DE",
            "דלתון EFGH; אלכסונים; M מפגש האלכסונים; ∠E = 76°; ∠G = 44°",
            "דלתון KLMN; אלכסון KM; KL = 10; LM = 17; ∠K = 80°; המשך KL עד P",
            "דלתון PQRS; אלכסון QS; PQ = 10; QR = 17; ∠P = 76°",
            "דלתון ABCD; אלכסון AC; ∠BAC = 38°; ∠BCA = 24°",
        ]
        if "isosceles" in tid:
            examples.extend(
                [
                    "משולש שווה־שוקיים ABC; CH גובה אל AB; ∠A = 68°; AB = 12",
                    "משולש שווה־שוקיים ABC; CH גובה אל AB; BD תיכון אל AC; AC = 13; AB = 10",
                    "משולש שווה־שוקיים DEF; EK חוצה זווית E; DF = 13; DE = 10",
                ]
            )
    elif "parallelogram" in tid:
        examples = [
            "מקבילית ABCD; אלכסונים; O מפגש האלכסונים; AB = 16; BC = 10; ∠A = 65°; E אמצע OA; F אמצע OC; קטע BE; קטע ED; קטע DF; קטע FB",
            "מקבילית ABCD; DH גובה אל AB; DK גובה אל BC; AB = 14; BC = 10; ∠A = 60°",
            "מקבילית PQRS; PE חוצה זווית P; PQ = 14; PS = 9; ∠P = 70°",
            "מקבילית EFGH; EF = 15; FG = 9; ∠E = 65°; K על GH; קטע EK; קטע FK",
            "מקבילית KLMN; אלכסון KM; KL = 14; LM = 9; ∠K = 65°; המשך KL עד P",
        ]
    elif "rectangle" in tid:
        examples = [
            "מלבן ABCD; AB = 16; BC = 12; E אמצע AB; F אמצע BC; G אמצע CD; H אמצע DA; קטע EF; קטע FG; קטע GH; קטע HE",
            "מלבן ABCD; AB = 14; BC = 8; E על CD; קטע AE; קטע BE",
            "מלבן ABCD; DE חוצה זווית D; CF חוצה זווית C; AB = 16; BC = 6",
            "מלבן PQRS; G על RS; RG : GS = 1 : 2; PQ = 12; QR = 6; קטע PG; קטע QG",
            "מלבן ABCD; אלכסון AC; BH גובה אל AC; AB = 12; BC = 9",
            "מלבן KLMN; אלכסון KM; KL = 15; LM = 8; המשך KL עד P",
            "מלבן EFGH; אלכסונים; M מפגש האלכסונים; EF = 12; FG = 5",
        ]
    elif "rhombus" in tid:
        examples = [
            "מעוין ABCD; אלכסונים; O מפגש האלכסונים; AC = 16; BD = 12; E אמצע OA; F אמצע OC; קטע BE; קטע ED; קטע DF; קטע FB",
            "מעוין KLMN; NH גובה אל KL; אלכסון KM; KL = 12; ∠K = 60°",
            "מעוין EFGH; אלכסון FH; EF = 10; ∠E = 60°; המשך EF עד P",
            "מעוין ABCD; אלכסונים; M מפגש האלכסונים; AC = 12; BD = 16",
            "מעוין PQRS; אלכסון PR; PQ = 13; ∠Q = 115°",
        ]
    elif "square" in tid:
        examples = [
            "ריבוע ABCD; AB = 12; E אמצע BC; F אמצע CD; קטע AE; קטע AF; קטע EF",
            "ריבוע PQRS; PQ = 10; E אמצע PQ; F אמצע QR; G אמצע RS; H אמצע SP; קטע EF; קטע FG; קטע GH; קטע HE",
            "ריבוע EFGH; אלכסונים; M מפגש האלכסונים; EF = 10",
            "ריבוע KLMN; G על KN; KL = 10; ∠GLK = 37°",
        ]
    elif "trapezoid" in tid:
        if no_iso_trap:
            examples = [
                "טרפז ABCD; AB = 20; CD = 8; CE מקביל ל־DA עד AB",
                "טרפז ישר־זווית ABCD; אלכסון AC; CH גובה אל AB; AB = 17; CD = 8; AD = 12",
                "טרפז ישר־זווית EFGH; אלכסונים; M מפגש האלכסונים; EF = 18; GH = 8; EH = 12",
                "טרפז KLMN; KL = 18; MN = 8; MH גובה אל KL; אלכסון KM",
            ]
        else:
            examples = [
                "טרפז שווה־שוקיים ABCD; AB = 18; CD = 9; AD = 9; CE מקביל ל־DA עד AB",
                "טרפז שווה־שוקיים EFGH; אלכסון EG; EF = 20; GH = 10; EH = 13; HK גובה אל EF",
                "טרפז שווה־שוקיים PQRS; אלכסונים; M מפגש האלכסונים; PQ = 20; RS = 10; PS = 13",
                "טרפז ישר־זווית KLMN; אלכסון KM; MH גובה אל KL; KL = 17; MN = 8; KN = 12",
            ]
    elif "similarity" in tid:
        examples = [
            "משולש ABC; AB = 15; AC = 12; BC = 14; D על AB; AD : DB = 2 : 3; DE מקביל ל־BC עד AC",
            "משולש DEF; DE = 18; DF = 15; EF = 16; K אמצע DE; KL מקביל ל־EF עד DF",
            "משולש ישר־זווית ABC; AB = 12; AC = 9; AH גובה אל BC",
            "טרפז ישר־זווית ABCD; אלכסונים; M מפגש האלכסונים; AB = 18; CD = 9; AD = 12",
            "טרפז PQRS; אלכסונים; M מפגש האלכסונים; PQ = 20; RS = 8; PS = 10",
            "מלבן ABCD; AB = 16; BC = 12; E על AD; אלכסון BD; EF מקביל ל־AB עד BD",
        ]
    elif "30_60_90" in tid:
        examples = [
            "משולש ישר־זווית ABC; BC = 12; ∠B = 30°",
            "משולש ישר־זווית DEF; EF = 16; ∠E = 30°; DH גובה אל EF",
            "משולש ישר־זווית KLM; KL = 12; ∠M = 60°",
            "משולש שווה־צלעות ABC; AB = 12; CH גובה אל AB",
            "מלבן ABCD; אלכסון AC; AC = 14; ∠BAC = 30°",
            "מעוין PQRS; אלכסונים; M מפגש האלכסונים; PQ = 10; ∠P = 60°",
        ]
    else:
        examples = [
            "משולש ABC; AB = 14; AC = 11; BC = 12; D על AC; קטע BD; המשך BC עד E",
            "משולש ABC; CM תיכון אל AB; AE חוצה זווית A; AB = 15; AC = 10; ∠A = 60°",
            "משולש שווה־שוקיים ABC; CH גובה אל AB; BD תיכון אל AC; AC = 13; AB = 10",
            "משולש ישר־זווית ABC; AB = 12; AC = 5; AH גובה אל BC",
            "מלבן ABCD; AB = 16; BC = 10; E על CD; קטע AE; קטע BE",
            "מקבילית ABCD; DH גובה אל AB; DK גובה אל BC; AB = 14; BC = 10; ∠A = 60°",
        ]
        if ("right_triangle_median" in tid) or (not no_hyp_median):
            examples.append("משולש ישר־זווית ABC; AB = 12; AC = 5; AD תיכון אל BC")

    midseg_rule = (
        " המושג 'קטע אמצעים' אסור בנושא זה — כשמחברים אמצעי צלעות או נקודות ליצירת צורה פנימית, "
        "נסחו את השאלה דרך אורכים נתונים, חפיפה, משפט פיתגורס או הפרש שטחים בלבד (ללא הזכרת קטע אמצעים)."
        if no_midsegment
        else ""
    )

    return {
        "instruction": (
            "בחטיבת הביניים השתמשו ב־figure.kind='describe' לכל צורה מישורית (או kind='coordinate_plane' לשאלות מערכת צירים בלבד) — "
            "לעולם אל תשתמשו ב־kind='shape' (שמצייר מצולע ריק ללא מידות, ללא אלכסונים וללא סימוני נקודות פנימיות). "
            "כדי שהסרטוטים בדף יהיו יצירתיים, מעניינים וברמת ספרי הלימוד, שלבו ב־35%–40% לפחות מהסרטוטים בדף בניות עזר או צורה שמכילה צורה "
            "מתוך verifiedExamples: חיבור קטעים פנימיים ליצירת דלתון/מקבילית/מעוין/ריבוע/משולש בתוך צורה ('E אמצע AB; ...; קטע EF'), "
            "בניית מקביל המחלק צורה לשתיים ('CE מקביל ל־DA עד AB' / 'DE מקביל ל־BC עד AC'), הארכת צלע לזווית חיצונית ('המשך KL עד P'), "
            "ושני קווים מיוחדים באותו סרטוט (שני גבהים 'DH גובה אל AB; DK גובה אל BC', שני חוצי זווית 'DE חוצה זווית D; CF חוצה זווית C', או אלכסון+גובה). "
            "שאר הסרטוטים ישלבו אלכסון יחיד, שני אלכסונים ומפגש, וקשתות זווית מגוונות — תוך שמירה קפדנית על חומר תוכנית הלימודים (allowedConcepts/forbiddenConcepts), "
            "גיוון מידות, rotate שונה (0, 15, -15, 30, -30, 45, 90), גיוון placement ('side'/'wide') ואותיות קודקודים שונות."
        ),
        "safetyRules": (
            "כללי תקינות ובטיחות לקוריקולום ול־describe: "
            "1) אין להוסיף מעגלים (מעגל חסום/חוסם) בסרטוטים אלא אם הנושא עצמו עוסק במעגל. "
            "2) אל תתנו נתוני יתר סותרים — בדלתון תנו או 3 אורכים (AB, BC, BD), או שתי צלעות + זווית, או 2 זוויות בלבד; לעולם לא AB, BC, BD וזווית יחד. "
            "3) בדלתון אל תכתבו שתי זוויות סמוכות על אותו קודקוד צלע (כמו '∠ABD = ...; ∠CBD = ...') — העדיפו זוויות קודקוד ('∠A = 76°; ∠C = 44°') או חלוקת הקודקודים הנגדיים ('∠BAC = 38°; ∠BCA = 24°'). "
            "4) הימנעו מזווית בלתי מוצהרת הקרובה ל־90° (85°–95°), ובמשולש כללי ('משולש ABC') שמרו על הפרש >= 10% בין צלעות שאינן שוות. "
            "5) אורכי גבהים, חוצי זווית או חצאי אלכסונים כתבו בפרוזה (hebrew_intro) בלבד — לעולם אל תכתבו 'CH = ...' או 'AM = ...' בתוך description; להסתרת צלע מחושבת הוסיפו '(לא בשרטוט)'. "
            "6) לעולם אל תכתבו שתי צורות נפרדות בשדה description (כגון 'משולש ABC ומשולש DEF') — ב־similarity העדיפו בניית מקביל/שעון־חול/גובה ליתר בצורה אחת מתוך verifiedExamples, או סרטטו את המשולש הראשון בלבד ב־description ואת נתוני המשולש הדומה השני כתבו בספרות ב־hebrew_intro. "
            "7) במשולש ישר־זווית ABC (הזווית הישרה ב־A והניצב הארוך AB) הזווית החדה ב־B היא תמיד <= 45° (למשל 'BC = 12; ∠B = 30°')."
            + midseg_rule
        ),
        "verifiedExamples": examples,
    }


def build_cloud_request_body(
    *,
    config: ProviderConfig,
    lesson: dict,
    extracted_rules: dict,
    reserve_count: int = 4,
) -> dict:
    """Build a compact Structured Outputs request body safe for OpenAI 2026 & Qwen."""
    grade = lesson["gradeNumber"]
    level = lesson["level"]
    fig_pol = extracted_rules.get("figurePolicy", {})
    allow_figures = bool(fig_pol.get("geometryFiguresAllowed"))
    is_pythagoras_20 = _is_planar_pythagoras_lesson(lesson)
    is_coord_lesson = _is_coordinate_system_lesson(lesson)
    is_analytic_lesson = _is_analytic_graph_lesson(lesson)
    coord_only = bool(fig_pol.get("coordinatePlaneOnly")) or (
        (is_coord_lesson or is_analytic_lesson) and allow_figures and str(extracted_rules.get("domain") or "") not in ("geometry", "analytic_geometry", "גיאומטרי", "גאומטרי")
    )
    schema = build_structured_v2_schema(
        lesson["questionCount"],
        reserve_count=reserve_count,
        allow_figures=bool(allow_figures and grade >= 7),
        coordinate_plane_only=bool(coord_only and grade >= 7),
        analytic_graphs=bool(is_analytic_lesson and allow_figures and grade >= 8),
    )
    min_items = 5 if grade <= 2 else 3
    if is_pythagoras_20:
        line1 = (
            f"1. כמות ומבנה: החזר בדיוק {lesson['questionCount']} שאלות ב־questions לפי סדר המשבצות ב־pythagorasSlotPlan "
            f"(מהן 3 שאלות אתגר עם is_challenge=true במשבצות 18–20 בסוף ברמה גבוהה יותר), "
            f"ועוד {reserve_count} שאלות רזרבה עצמאיות עם figure מצויר תקין "
            f"(מהן שאלת אתגר אחת עם is_challenge=true ו־{max(0, reserve_count - 1)} רגילות עם is_challenge=false). "
            f"בכל שאלה לפחות {min_items} סעיפים. כל סעיף חייב להשתייך לנושא.\n"
        )
        line2 = (
            "2. עברית ומספרים: בשדות hebrew_intro ו־hebrew_prompt כתוב עברית טבעית נקייה. "
            "מידות ומספרים מ־11 ומעלה בספרות ('45 מדבקות', '12 ס״מ', לא 'ארבעים וחמש'), "
            "ומילות ספירה בעברית רגילה ('שני הניצבים', 'שתי הצלעות השונות', לא '2 הניצבים'). "
            "אסור לשים בעברית ביטוי עם פעולה/יחס (24 : 6, 30%, 7^2, x+2=5), [[...]], HTML או LaTeX, ואסור פנייה ביחיד, מספור ('1.', 'א.') או תוויות ('שאלת רזרבה').\n"
        )
    elif is_coord_lesson:
        line1 = (
            f"1. כמות ומבנה: החזר בדיוק {lesson['questionCount']} שאלות ב־questions לפי המשפחות המדורגות ב־coordinateSystemSlotPlan "
            f"(מהן 3 שאלות אתגר עם is_challenge=true בסוף ברמה גבוהה יותר), "
            f"ועוד {reserve_count} שאלות רזרבה עצמאיות עם figure תקין מסוג coordinate_plane "
            f"(מהן שאלת אתגר אחת עם is_challenge=true ו־{max(0, reserve_count - 1)} רגילות עם is_challenge=false). "
            f"בכל שאלה לפחות {min_items} סעיפים. כל סעיף חייב להשתייך למערכת הצירים.\n"
        )
        line2 = (
            "2. עברית ומספרים: בשדות hebrew_intro ו־hebrew_prompt כתוב עברית טבעית נקייה (בלי 'קואורדינטה', 'אבסציסה', 'אורדינטה', 'מישור קרטזי' או 'שרטוט' — כתוב 'שיעורי הנקודה', 'מערכת צירים', 'סרטוט'). "
            "מספרים רגילים בסיפור בספרות בלבד ('12 יחידות', לא 'שתים עשרה'). "
            "אסור לשים בעברית ביטוי עם פעולה/יחס (24 : 6, 30%, 7^2, x+2=5), [[...]], HTML או LaTeX, ואסור פנייה ביחיד, מספור ('1.', 'א.') או תוויות ('שאלת רזרבה').\n"
        )
    elif is_analytic_lesson and allow_figures and grade >= 8:
        line1 = (
            f"1. כמות ומבנה: החזר בדיוק {lesson['questionCount']} שאלות ב־questions לפי סדר המשפחות ב־analyticGraphSlotPlan "
            f"(מהן 3 שאלות אתגר עם is_challenge=true בסוף ברמה גבוהה יותר), "
            f"ועוד {reserve_count} שאלות רזרבה עצמאיות עם figure תקין מסוג coordinate_plane + curves "
            f"(מהן שאלת אתגר אחת עם is_challenge=true ו־{max(0, reserve_count - 1)} רגילות עם is_challenge=false). "
            f"בכל שאלה לפחות {min_items} סעיפים. כל סעיף חייב להשתייך לנושא.\n"
        )
        line2 = (
            "2. עברית, משוואות ומינוח: בשדות hebrew_intro ו־hebrew_prompt כתוב עברית טבעית נקייה "
            "(כתוב 'מערכת צירים', 'שיעורי הנקודה', 'קדקוד הפרבולה', 'ציר סימטריה', 'סרטוט'/'סרטטו' — לעולם לא 'שרטוט', 'קואורדינטה', 'אבסציסה', 'אורדינטה', 'מישור קרטזי'). "
            "מספרים רגילים בסיפור בספרות בלבד. "
            "בכל שאלה עם גרף עקומה שבו שואלים על חישוב ערכים, הזזות, שיקוף או חיתוכים, חובה לכתוב את משוואות העקומות במפורש בתוך hebrew_intro בתוך סוגריים כפולים, "
            "למשל [[f(x) = x^2 - 4x + 3]], [[g(x) = -x^2 + 4]], [[y = x - 1]] או [[x = 2]]. "
            "אסור HTML, אסור LaTeX, אסור פנייה ביחיד, אסור מספור ('1.', 'א.') ואסור תוויות ('שאלת רזרבה').\n"
        )
    else:
        line1 = (
            f"1. כמות ומבנה: החזר בדיוק {lesson['questionCount']} שאלות ב־questions (מהן 3 שאלות אתגר עם is_challenge=true בסוף ברמה גבוהה יותר), "
            f"ועוד {reserve_count} שאלות רזרבה עצמאיות. בכל שאלה לפחות {min_items} סעיפים. כל סעיף חייב להשתייך לנושא (בלי חיבור/חיסור בדף חילוק).\n"
        )
        line2 = (
            "2. עברית ומספרים: בשדות hebrew_intro ו־hebrew_prompt כתוב עברית טבעית נקייה. מספרים רגילים בסיפור בספרות בלבד ('45 מדבקות', לא 'ארבעים וחמש'). "
            "אסור לשים בעברית ביטוי עם פעולה/יחס (24 : 6, 30%, 7^2, x+2=5), [[...]], HTML או LaTeX, ואסור פנייה ביחיד, מספור ('1.', 'א.') או תוויות ('שאלת רזרבה').\n"
        )
    if is_analytic_lesson and allow_figures and grade >= 8:
        line4 = (
            "4. משימה (task): חישוב -> kind='evaluate' (+ - * / ^ ו־sqrt(...), לעולם לא ^(1/2)); "
            "השוואה -> kind='compare' עם rhs_expression (למשל math_display='f(1) ___ f(3)' או 'f(-1) ___ 0' וערכי החישוב ב־expression ו־rhs_expression; "
            "לעולם אל תכתבו '+ 0', '- 0', '* 1', '0 * ...' או '0 - x^2' — כתבו קבוע ישירות כמו '0' או '3' ומינוס אונארי כמו '-(-3)^2'); "
            + ("משוואה ריבועית / חיתוך פרבולה -> kind='solve_quadratic', משוואה ליניארית -> kind='solve_linear'; " if grade >= 9 else "משוואה ליניארית -> kind='solve_linear'; ")
            + "קריאה מגרף -> kind='figure_measure' עם figure תקין וציון אות הנקודה (A/B/C/V) ב־hebrew_prompt. "
            "בשדות task.expression ו־task.rhs_expression כתבו כפל במפורש עם '*' (למשל 'x^2 - 4*x + 3', '2*x - 1', לעולם לא '2x' ולא f(x)).\n"
        )
        line5 = (
            "5. טבלאות וגרפים: בהפניה לטבלה ספק table מלבני שכל סעיף בו מחשב (סכום/הפרש/ערך מוזז — לא שליפת תא בודד). "
            "לגרפי פונקציות השתמשו ב־figure.kind='coordinate_plane' עם curves (1 או 2 עקומות f, g), dashed_segments לציר סימטריה ונקודות שלמות A,B,C,V,W.\n"
        )
    else:
        line4 = (
            "4. משימה (task): חישוב -> kind='evaluate' (+ - * / ^ ו־sqrt(...), לעולם לא ^(1/2)); השוואה -> kind='compare' עם rhs_expression; "
            "משוואה בחטיבה -> kind='solve_linear' (ביסודי נעלם חסר עם evaluate הפוך!); סרטוט -> kind='figure_measure' עם figure תקין. "
            "בשדות task.expression ו־task.rhs_expression כתבו כפל במפורש עם '*' (למשל '2*x = 14', '2*(x + 3) = 16', לעולם לא '2x').\n"
        )
        line5 = (
            "5. טבלאות וסרטוטים: בהפניה לטבלה ספק table מלבני שכל סעיף בו מחשב (סכום/הפרש/ממוצע — לא שליפת תא בודד). סרטוטים בגיאומטריה בלבד ('סרטוט', לא 'שרטוט') עם כל המידות כתובות בספרות בשאלה.\n"
        )
    line3 = (
        "3. אפס הדלפת פתרון: בבעיה מילולית השאר math_display=\"\". מלא math_display רק בתרגיל/משוואה מפורשים או בהשוואה דו־אגפית ('18 : 3 ___ 12 : 2' או 'f(1) ___ f(3)'). "
        "אל תדפיס בתוך סעיף ערך שכבר התקבל כתשובה בסעיף קודם של אותה שאלה, ואין לכתוב שאלות של איתור טעות או תיקון תשובה נתונה.\n"
        if (is_analytic_lesson and allow_figures and grade >= 8)
        else (
            "3. אפס הדלפת פתרון: בבעיה מילולית השאר math_display=\"\". מלא math_display רק בתרגיל/משוואה מפורשים או בהשוואה דו־אגפית ('18 : 3 ___ 12 : 2'). "
            "אל תדפיס בתוך סעיף ערך שכבר התקבל כתשובה בסעיף קודם של אותה שאלה, ואין לכתוב שאלות של איתור טעות או תיקון תשובה נתונה.\n"
        )
    )
    system_msg = (
        "אתה מחבר דפי עבודה במתמטיקה בעברית לפי תוכנית הלימודים הישראלית.\n"
        "החזר JSON תקני בלבד לפי הסכמה worksheet-cloud-pdf/v2.3 והקפד על כל הכללים:\n"
        + line1
        + line2
        + line3
        + line4
        + line5
        + "6. ניקוד: א׳–ב׳ ניקוד מלא; ג׳–ט׳ בלי ניקוד כלל. א׳–ו׳ תשובות >= 0, נעלם '___' וחילוק ':'. rule_hebrew הוא כלל פדגוגי לתלמיד."
    )
    meta = _topic_meta_for_lesson(lesson)
    concepts_txt = " ".join(str(c) for c in extracted_rules.get("allowedConcepts", []))
    is_frac_or_dec = bool(meta["is_frac_or_dec"]) or any(
        tok in concepts_txt for tok in ("שבר", "עשרונ", "אחוז", "שארית", "3.14", "פאי")
    )
    require_int = grade <= 6 and not is_frac_or_dec
    topic_rules = {
        "referenceEdition": extracted_rules.get("referenceEdition"),
        "allowedConcepts": extracted_rules.get("allowedConcepts", []),
        "forbiddenConcepts": extracted_rules.get("forbiddenConcepts", []),
        "niqqudRequired": grade <= 2,
        "figurePolicy": fig_pol,
        "notationContract": _notation_contract_for_grade(
            grade,
            allow_figures=allow_figures,
            level=level,
            question_count=lesson["questionCount"],
            require_integer_answers=require_int,
            is_pythagoras_20=is_pythagoras_20,
            coordinate_plane_only=bool(coord_only and grade >= 7),
            analytic_graphs=bool(is_analytic_lesson and allow_figures and grade >= 8),
        ),
        "levelRules": extracted_rules.get("levelProfile", extracted_rules.get("levelRules", {})),
        "goalRules": extracted_rules.get("goalProfile", {}),
    }
    if is_pythagoras_20:
        topic_rules["pythagorasSlotPlan"] = _build_pythagoras_slot_plan(reserve_count=reserve_count)
    elif is_coord_lesson:
        topic_rules["coordinateSystemSlotPlan"] = _build_coordinate_system_slot_plan(lesson, reserve_count=reserve_count)
    elif is_analytic_lesson and allow_figures:
        topic_rules["analyticGraphSlotPlan"] = _build_analytic_graph_slot_plan(lesson, reserve_count=reserve_count)
    elif allow_figures and grade >= 7 and not coord_only:
        rich_guide = _build_geometry_figure_richness_guide(
            str(lesson.get("topicId", "")),
            forbidden_concepts=extracted_rules.get("forbiddenConcepts"),
        )
        if rich_guide:
            topic_rules["figureRichnessGuide"] = rich_guide
    compact_user = {
        "gradeNumber": grade,
        "topicId": lesson["topicId"],
        "level": level,
        "lessonGoal": lesson.get("lessonGoal", "practice"),
        "questionCount": lesson["questionCount"],
        "reserveCount": reserve_count,
        "minItemsPerQuestion": min_items,
        "teacherLastLesson": lesson.get("lastLesson", ""),
        "topicRules": topic_rules,
    }
    body: dict = {
        "model": config.model,
        "messages": [
            {"role": "system", "content": system_msg},
            {"role": "user", "content": json.dumps(compact_user, ensure_ascii=False)},
        ],
        "response_format": {
            "type": "json_schema",
            "json_schema": {"name": "worksheet_cloud_pdf_v23", "strict": True, "schema": schema},
        },
    }
    if config.provider == "openai":
        body["max_completion_tokens"] = 16000 if (config.model == "gpt-6.1-sol" or (allow_figures and grade >= 7)) else 12000
        if config.reasoning_effort is not None:
            body["reasoning_effort"] = config.reasoning_effort
        if config.reasoning_effort in (None, "none"):
            body["temperature"] = 0.25
    elif config.provider == "zai":
        body["max_tokens"] = 32768
        body["thinking"] = {"type": "enabled"}
        body["reasoning_effort"] = config.reasoning_effort or "max"
    else:
        body["max_tokens"] = 16000  # generous cap so Qwen never truncates while bounding cost
        body["temperature"] = 0.25
        body["enable_thinking"] = False
    return body


_SHARD_GEO_PALETTES = (
    "קבוצת אותיות קודקודים ABCD / ABC, זוויות סיבוב rotate ב־0 או 15, תמהיל placement של 'side' ו־'wide', ומידות בסיסיות נקיות (למשל 6/8/10, 12/5, 10/17/16).",
    "קבוצת אותיות קודקודים EFGH / DEF, זוויות סיבוב rotate ב־-15 או 30, תמהיל placement של 'wide' ו־'side', ומידות שונות מחלק א׳ (למשל 9/12/15, 14/8, 13/15/24, זוויות 65°/70°).",
    "קבוצת אותיות קודקודים KLMN / KLM, זוויות סיבוב rotate ב־-30 או 45, placement='wide', בניות עזר/מקביל/נקודות פנימיות ומידות חדשות (למשל 8/15/17, 16/10, 15/12/14).",
    "קבוצת אותיות קודקודים PQRS / PQR, זוויות סיבוב rotate ב־60 או 90, placement='wide', בניות רב־שלביות ומידות חדשות (למשל 7/24/25, 18/12, 17/25/30, 20/12).",
)


def build_parallel_shard_request_bodies(
    *,
    config: ProviderConfig,
    lesson: dict,
    extracted_rules: dict,
    reserve_count: int = 4,
) -> list[dict]:
    """Split a worksheet into 2 or 4 concurrent provider requests (~15-30s wall time)."""
    q_total = int(lesson.get("questionCount") or 20)
    min_parallel = 8 if config.provider == "zai" else 12
    if q_total < min_parallel:
        return [build_cloud_request_body(config=config, lesson=lesson, extracted_rules=extracted_rules, reserve_count=reserve_count)]

    num_shards = 4 if q_total >= 16 else 2
    base_q = q_total // num_shards
    rem_q = q_total % num_shards
    shard_counts = [base_q + (1 if i < rem_q else 0) for i in range(num_shards)]

    base_r = reserve_count // num_shards
    rem_r = reserve_count % num_shards
    shard_reserves = [base_r + (1 if i >= num_shards - rem_r else 0) for i in range(num_shards)]

    grade = int(lesson["gradeNumber"])
    level = str(lesson["level"])
    fig_pol = extracted_rules.get("figurePolicy", {})
    allow_figures = bool(fig_pol.get("geometryFiguresAllowed"))
    is_coord_lesson = _is_coordinate_system_lesson(lesson)
    is_analytic_lesson = _is_analytic_graph_lesson(lesson)
    is_pythagoras_20 = _is_planar_pythagoras_lesson(lesson)
    coord_only = bool(fig_pol.get("coordinatePlaneOnly")) or (
        (is_coord_lesson or is_analytic_lesson) and allow_figures and str(extracted_rules.get("domain") or "") not in ("geometry", "analytic_geometry", "גיאומטרי", "גאומטרי")
    )

    pct = 20 if level == "b" else (15 if level == "a" else 10)
    total_sketch = max(1, (q_total * pct + 50) // 100) if (allow_figures and grade >= 7) else 0
    sketch_per_shard = [0] * num_shards
    for s_i in range(total_sketch):
        # Place drawing_from_words slots primarily in the second half of the sheet
        target_shard = (num_shards - 1 - (s_i % min(num_shards, 3))) % num_shards
        sketch_per_shard[target_shard] += 1

    shard_bodies: list[dict] = []
    cursor = 1
    for idx in range(num_shards):
        s_cnt = shard_counts[idx]
        r_cnt = max(1, shard_reserves[idx])
        start_q = cursor
        end_q = cursor + s_cnt - 1
        cursor = end_q + 1
        is_last = idx == num_shards - 1
        chal_cnt = min(3, s_cnt) if is_last else 0
        reg_cnt = s_cnt - chal_cnt
        chal_res = 1 if is_last else 0
        reg_res = max(0, r_cnt - chal_res)
        sk_cnt = min(sketch_per_shard[idx], max(0, s_cnt - 2))

        shard_lesson = {**deepcopy(lesson), "questionCount": s_cnt}
        body = build_cloud_request_body(
            config=config,
            lesson=shard_lesson,
            extracted_rules=extracted_rules,
            reserve_count=r_cnt,
        )
        user_obj = json.loads(body["messages"][1]["content"])
        # Slice slot plans if present so the shard only authors its own global range
        t_rules = user_obj.get("topicRules") or {}
        if is_pythagoras_20 and "pythagorasSlotPlan" in t_rules:
            t_rules["pythagorasSlotPlan"]["instruction"] = (
                f"זהו פלח {idx + 1}/{num_shards} (שאלות Q{start_q}–Q{end_q} מתוך {q_total}). "
                f"החזירו בדיוק {s_cnt} שאלות עבור משבצות Q{start_q}–Q{end_q} בלבד ועוד {r_cnt} רזרבות!"
            )
        if is_coord_lesson and "coordinateSystemSlotPlan" in t_rules:
            t_rules["coordinateSystemSlotPlan"]["instruction"] = (
                f"זהו פלח {idx + 1}/{num_shards} (שאלות Q{start_q}–Q{end_q} מתוך {q_total}). "
                f"החזירו בדיוק {s_cnt} שאלות עבור משבצות Q{start_q}–Q{end_q} בלבד ({sk_cnt} מהן עם drawing_from_words=true והשאר עם coordinate_plane) ועוד {r_cnt} רזרבות!"
            )
        if is_analytic_lesson and "analyticGraphSlotPlan" in t_rules:
            t_rules["analyticGraphSlotPlan"]["instruction"] = (
                f"זהו פלח {idx + 1}/{num_shards} (שאלות Q{start_q}–Q{end_q} מתוך {q_total}). "
                f"החזירו בדיוק {s_cnt} שאלות למשבצות Q{start_q}–Q{end_q} בלבד ({sk_cnt} עם drawing_from_words=true והשאר עם coordinate_plane + curves מגוונות ושונות מפלחים אחרים!) ועוד {r_cnt} רזרבות עם coordinate_plane + curves!"
            )

        geo_shard_note = ""
        if allow_figures and grade >= 7:
            min_drawn_shard = max(1, s_cnt - sk_cnt - (1 if ((is_coord_lesson or is_analytic_lesson) and idx == num_shards - 2) else 0))
            palette = _SHARD_GEO_PALETTES[idx % len(_SHARD_GEO_PALETTES)]
            extra_curve = " עם curves ושיעורים ייחודיים לפלח זה" if is_analytic_lesson else ""
            geo_shard_note = (
                f" גיוון סרטוטים ייחודי לפלח {idx + 1}/{num_shards}: השתמשו ב־{palette} "
                f"לפחות {min_drawn_shard} מתוך {s_cnt} השאלות בפלח זה חייבות לכלול figure מצויר תקין (kind={'coordinate_plane' if coord_only else 'describe'}){extra_curve}, "
                f"ו־{sk_cnt} שאלות עם figure=null ו־drawing_from_words=true (עם פתיח 'סרטטו...'). "
                f"גם כל {r_cnt} שאלות הרזרבה חייבות לכלול figure מצויר תקין."
            )

        shard_directive = (
            f"\nהנחיית פלח מקבילי ({idx + 1} מתוך {num_shards}, משבצות גלובליות Q{start_q}–Q{end_q}): "
            f"החזירו ב־questions בדיוק {s_cnt} שאלות (slot_id: Q{start_q}..Q{end_q}): "
            + (
                f"{reg_cnt} שאלות רגילות (is_challenge=false) ו־{chal_cnt} שאלות אתגר בסוף (is_challenge=true); "
                if chal_cnt > 0
                else f"כולן {reg_cnt} שאלות רגילות (is_challenge=false בלבד, ללא שאלות אתגר בפלח זה!); "
            )
            + f"וב־reserves החזירו בדיוק {r_cnt} שאלות רזרבה עצמאיות "
            + (
                f"({chal_res} עם is_challenge=true ו־{reg_res} עם is_challenge=false)."
                if chal_res > 0
                else f"(כולן עם is_challenge=false)."
            )
            + geo_shard_note
        )

        # Replace top-level line 1 challenge requirement for non-final shards so there is zero contradiction
        sys_txt = body["messages"][0]["content"]
        if chal_cnt == 0:
            sys_txt = sys_txt.replace("(מהן 3 שאלות אתגר עם is_challenge=true בסוף ברמה גבוהה יותר)", "(כולן רגילות עם is_challenge=false בפלח זה)")
            sys_txt = sys_txt.replace("(מהן 3 שאלות אתגר עם is_challenge=true במשבצות 18–20 בסוף ברמה גבוהה יותר)", "(כולן רגילות עם is_challenge=false בפלח זה)")
        body["messages"][0]["content"] = sys_txt + shard_directive

        user_obj["shardAssignment"] = {
            "shardIndex": idx + 1,
            "totalShards": num_shards,
            "globalSlotRange": f"Q{start_q}..Q{end_q}",
            "regularQuestionsRequired": reg_cnt,
            "challengeQuestionsRequired": chal_cnt,
            "reserveQuestionsRequired": r_cnt,
            "sketchFromWordsTarget": sk_cnt,
        }
        body["messages"][1]["content"] = json.dumps(user_obj, ensure_ascii=False)
        if config.provider == "openai":
            body["max_completion_tokens"] = 7500 if num_shards >= 4 else 9500
        shard_bodies.append(body)

    return shard_bodies


def merge_parallel_shard_drafts(shard_replies: list[dict], *, lesson: dict) -> dict:
    """Merge parallel shard V2.3 replies in shard order into a single full-sheet V2.3 payload."""
    merged_questions: list[dict] = []
    chal_reserves: list[dict] = []
    reg_reserves: list[dict] = []
    title = ""
    rule_he = ""
    q_total = int(lesson.get("questionCount") or 20)
    num_shards = len(shard_replies)

    for s_idx, rep in enumerate(shard_replies):
        if not isinstance(rep, dict):
            continue
        if not title and isinstance(rep.get("title"), str) and rep["title"].strip():
            title = rep["title"].strip()
        if not rule_he and isinstance(rep.get("rule_hebrew"), str) and rep["rule_hebrew"].strip():
            rule_he = rep["rule_hebrew"].strip()
        is_last = s_idx == num_shards - 1
        qs = [deepcopy(q) for q in (rep.get("questions") or []) if isinstance(q, dict)]
        if not is_last:
            for q in qs:
                q["is_challenge"] = False
        merged_questions.extend(qs)

        for rq in rep.get("reserves") or []:
            if not isinstance(rq, dict):
                continue
            rc = deepcopy(rq)
            if bool(rc.get("is_challenge")):
                chal_reserves.append(rc)
            else:
                reg_reserves.append(rc)

    # Ensure exact slot_id numbering Q1..QN and enforce 3 challenges at tail when q_total >= 8
    want_chals = 3 if q_total >= 8 else 2
    for idx, q in enumerate(merged_questions):
        q["slot_id"] = f"Q{idx + 1}"
        if idx < max(0, len(merged_questions) - want_chals):
            q["is_challenge"] = False
        else:
            q["is_challenge"] = True

    merged_reserves = (chal_reserves[:1] + reg_reserves + chal_reserves[1:])
    for r_i, rq in enumerate(merged_reserves, 1):
        rq["slot_id"] = f"R{r_i}"

    if not title or not rule_he:
        fb_title, fb_rule = _resolve_topic_title_and_rule(lesson)
        title = title or fb_title
        rule_he = rule_he or fb_rule

    return {
        "schema_version": "worksheet-cloud-pdf/v2.3",
        "title": title,
        "rule_hebrew": rule_he,
        "questions": merged_questions,
        "reserves": merged_reserves,
    }


def _topic_meta_for_lesson(lesson: dict) -> dict:
    """Look up compact topic domain/title/fraction metadata from topic_catalog.json."""
    topic_id = str(lesson.get("topicId", "")).strip()
    skill_root = Path(__file__).resolve().parents[1]
    cat_path = skill_root / "topic_catalog.json"
    info = {"domain": "", "title": topic_id, "allow_figures": False, "is_frac_or_dec": False}
    if cat_path.is_file():
        try:
            cat_data = json.loads(cat_path.read_text(encoding="utf-8"))
            entry = next((t for t in (cat_data.get("topics") or []) if t.get("topicId") == topic_id), None)
            if isinstance(entry, dict):
                dom = str(entry.get("domain") or "").strip()
                title = str(entry.get("title") or topic_id)
                concepts_txt = " ".join(str(c) for c in (entry.get("allowedConcepts") or []))
                combined = f"{title} {concepts_txt}"
                is_frac = dom in ("fractions", "decimals") or any(
                    tok in combined for tok in ("שבר", "עשרונ", "אחוז", "שארית", "3.14", "פאי")
                )
                is_coord = topic_id in (_COORDINATE_SYSTEM_TOPIC_IDS | _ANALYTIC_GRAPH_TOPIC_IDS)
                is_geom = dom in ("geometry", "analytic_geometry", "גיאומטרי", "גאומטרי")
                info = {
                    "topicId": topic_id,
                    "domain": dom,
                    "title": title,
                    "allow_figures": bool(is_geom or is_coord),
                    "coordinatePlaneOnly": bool(is_coord and not is_geom),
                    "is_frac_or_dec": is_frac,
                }
        except Exception:
            pass
    return info


def _resolve_topic_title_and_rule(lesson: dict) -> tuple[str, str]:
    """Resolve Hebrew topic title and pedagogical rule for repair prompts without requiring network/caller state."""
    topic_id = str(lesson.get("topicId", "")).strip()
    goal = str(lesson.get("lessonGoal", "practice")).strip()
    skill_root = Path(__file__).resolve().parents[1]
    cat_path = skill_root / "topic_catalog.json"
    title = topic_id
    rule = ""
    if cat_path.is_file():
        try:
            cat_data = json.loads(cat_path.read_text(encoding="utf-8"))
            topics = cat_data.get("topics") or []
            entry = next((t for t in topics if t.get("topicId") == topic_id), None)
            if isinstance(entry, dict):
                title = str(entry.get("title") or topic_id)
                src_rel = ((entry.get("sourceSpec") or {}).get("structuredSource") or "").strip()
                if src_rel:
                    bank_path = Path(src_rel) if Path(src_rel).is_absolute() else (skill_root / src_rel)
                    if bank_path.is_file():
                        bank = json.loads(bank_path.read_text(encoding="utf-8"))
                        title = str((bank.get("titleByGoal") or {}).get(goal) or bank.get("title") or title)
                        rule = str((bank.get("ruleByGoal") or {}).get(goal) or bank.get("rule") or "")
                if not rule:
                    concepts = [str(c).strip() for c in (entry.get("allowedConcepts") or []) if str(c).strip()]
                    if concepts:
                        rule = f"נושא הדף ({title}): " + ", ".join(concepts[:4]) + "."
        except Exception:
            pass
    if not rule:
        rule = f"נושא הדף: {title}."
    return title, rule


_ENGINE_NIQQUD_RE = re.compile(r"[\u05b0-\u05bc\u05c1\u05c2\u05c7]")


def _draft_has_hebrew_niqqud(rejected_draft: dict | str | None) -> bool:
    """Return True if any Hebrew text field in a rejected v2/v2.3 reply contains engine niqqud marks."""
    if isinstance(rejected_draft, str):
        return bool(_ENGINE_NIQQUD_RE.search(rejected_draft))
    if not isinstance(rejected_draft, dict):
        return False
    for top_key in ("title", "rule_hebrew", "rule"):
        val = rejected_draft.get(top_key)
        if isinstance(val, str) and _ENGINE_NIQQUD_RE.search(val):
            return True
    for list_key in ("questions", "reserves"):
        q_list = rejected_draft.get(list_key)
        if not isinstance(q_list, list):
            continue
        for q in q_list:
            if not isinstance(q, dict):
                continue
            for q_key in ("hebrew_intro", "intro"):
                qv = q.get(q_key)
                if isinstance(qv, str) and _ENGINE_NIQQUD_RE.search(qv):
                    return True
            fig = q.get("figure")
            if isinstance(fig, dict):
                desc = fig.get("description")
                if isinstance(desc, str) and _ENGINE_NIQQUD_RE.search(desc):
                    return True
            tbl = q.get("table")
            if isinstance(tbl, dict):
                head = tbl.get("head")
                if isinstance(head, list):
                    for cell in head:
                        if isinstance(cell, str) and _ENGINE_NIQQUD_RE.search(cell):
                            return True
                rows = tbl.get("rows")
                if isinstance(rows, list):
                    for row in rows:
                        if isinstance(row, list):
                            for cell in row:
                                if isinstance(cell, str) and _ENGINE_NIQQUD_RE.search(cell):
                                    return True
            items = q.get("items")
            if isinstance(items, list):
                for it in items:
                    if not isinstance(it, dict):
                        continue
                    for it_key in ("hebrew_prompt", "prompt"):
                        iv = it.get(it_key)
                        if isinstance(iv, str) and _ENGINE_NIQQUD_RE.search(iv):
                            return True
                    task = it.get("task")
                    if isinstance(task, dict):
                        unit = task.get("unit")
                        if isinstance(unit, str) and _ENGINE_NIQQUD_RE.search(unit):
                            return True
    return False


def _dominant_slot_refusal_code(refusals: list[dict]) -> str:
    """Return the most frequent refusal code head among the latest round's per-slot refusals."""
    counts: dict[str, int] = {}
    latest_round = max(
        (int(r.get("round") or 0) for r in refusals if isinstance(r, dict) and int(r.get("slot") or 0) >= 1),
        default=0,
    )
    for r in refusals:
        if not isinstance(r, dict) or int(r.get("slot") or 0) < 1:
            continue
        if int(r.get("round") or 0) != latest_round:
            continue
        for c in r.get("codes") or []:
            head = str(c).split(":", 1)[0].strip()
            if head:
                counts[head] = counts.get(head, 0) + 1
    if not counts:
        return "VALIDATION_FAILED"
    return max(counts.items(), key=lambda kv: kv[1])[0]


def _explain_full_sheet_rejection_he(
    refusals: list[dict],
    *,
    grade: int,
    rejected_draft: dict | str | None = None,
) -> str:
    """Build a single plain-Hebrew sentence explaining why the previous full-sheet attempt was rejected."""
    if grade >= 3 and _draft_has_hebrew_niqqud(rejected_draft):
        return (
            "תיקון חובה מהניסיון הקודם: הדף הקודם נדחה משום שהופיעו בו סימני ניקוד (ENGINE_SOURCE_NIQQUD) — "
            "בכיתות ג׳–ט׳ אסור לנקד כלל, ולכן כתבו את כל הדף מחדש בכתיב מלא תקני בלי אף סימן ניקוד."
        )
    dom = _dominant_slot_refusal_code(refusals)
    if dom == "ENGINE_SOURCE_NIQQUD":
        if grade >= 3:
            return (
                "תיקון חובה מהניסיון הקודם: הדף הקודם נדחה משום שהופיעו בו סימני ניקוד (ENGINE_SOURCE_NIQQUD) — "
                "בכיתות ג׳–ט׳ אסור לנקד כלל, ולכן כתבו את כל הדף מחדש בכתיב מלא תקני בלי אף סימן ניקוד."
            )
        return (
            "תיקון חובה מהניסיון הקודם: הדף הקודם נדחה בשל חוסר ניקוד (ENGINE_SOURCE_NIQQUD) — "
            "בכיתות א׳–ב׳ חובה לנקד ניקוד מלא בכל הטקסט העברי."
        )
    if dom in ("ENGINE_SOURCE_PLAIN_MATH", "RAW_MATH_IN_HEBREW_PROSE"):
        return (
            "תיקון חובה מהניסיון הקודם: הדף הקודם נדחה בשל ביטויים מתמטיים בטקסט העברי או שם לטיני שאינו צמוד לשם העצם — "
            "השאירו בטקסט העברי עברית נקייה בלבד וכתבו אותיות קודקודים מיד אחרי שם העצם (כגון 'הצלע BC')."
        )
    if dom == "PROSE_CONTAINS_RAW_MARKUP_OR_BRACKETS":
        return (
            "תיקון חובה מהניסיון הקודם: הדף הקודם נדחה בשל סוגריים מרובעים [[...]] או סימוני עיצוב בטקסט העברי — "
            "כתבו עברית רגילה בלבד ללא [[...]], HTML או LaTeX."
        )
    if dom == "DESCRIBE_REFUSED":
        return (
            "תיקון חובה מהניסיון הקודם: הדף הקודם נדחה משום שתיאורי הסרטוט ב־describe לא תאמו את התבניות המותרות — "
            "הקפידו על משפט ראשון עם שם הצורה והקודקודים בלבד לפי הדוגמאות בחוזה הסרטוטים."
        )
    if "PRINTED_ANSWER_LEAK" in dom:
        return (
            "תיקון חובה מהניסיון הקודם: הדף הקודם נדחה משום שהודפס ביטוי החישוב ב־math_display או דלפה תשובה מסעיף קודם — "
            "בבעיות מילוליות ובשאלות סרטוט השאירו math_display ריק."
        )
    if "MATH_UNSOLVABLE" in dom:
        return (
            "תיקון חובה מהניסיון הקודם: הדף הקודם נדחה משום שביטויי המשימה ב־task.expression לא ניתנו לפענוח מתמטי — "
            "כתבו ב־task.expression וב־task.rhs_expression כפל מפורש עם '*' (למשל '2*x = 14' ו־'2*(x + 3) = 16'), חילוק ב־'/' ושורש sqrt(...)."
        )
    return (
        f"תיקון חובה מהניסיון הקודם: כל שאלות הדף הקודם נדחו בשער האימות ({dom}) — "
        "בנו מחדש דף מלא העומד בכל כללי הסכמה והחוזה ללא שגיאה זו."
    )


def _load_extracted_rules_fallback(lesson: dict, *, allow_figures: bool) -> dict:
    """Load extracted_rules from topic_catalog.json when a caller did not pass them explicitly."""
    skill_root = Path(__file__).resolve().parents[1]
    cat_path = skill_root / "topic_catalog.json"
    if cat_path.is_file():
        try:
            from catalog_registry import load_topic_catalog
            from rule_extractor import extract_relevant_rules
            from teacher_generator import DEFAULT_ELEMENTARY_SKILL, DEFAULT_MIDDLE_SKILL

            cat = load_topic_catalog(cat_path)
            entry = cat["byId"].get(str(lesson.get("topicId", "")).strip())
            if entry is not None:
                return extract_relevant_rules(
                    grade_number=int(lesson["gradeNumber"]),
                    topic_entry=entry,
                    level=str(lesson.get("level", "b")),
                    lesson_goal=str(lesson.get("lessonGoal", "practice")),
                    elementary_skill_dir=DEFAULT_ELEMENTARY_SKILL,
                    middle_skill_dir=DEFAULT_MIDDLE_SKILL,
                )
        except Exception:
            pass
    return {
        "referenceEdition": "7.3.4-dev" if int(lesson.get("gradeNumber", 7)) >= 7 else "1.0.5-noam",
        "allowedConcepts": [],
        "forbiddenConcepts": [],
        "figurePolicy": {"geometryFiguresAllowed": bool(allow_figures)},
    }


def build_targeted_repair_request_body(
    *,
    config: ProviderConfig,
    lesson: dict,
    empty_slots: list[int],
    refusals: list[dict],
    topic_title: str = "",
    topic_rule: str = "",
    allow_figures: bool | None = None,
    extracted_rules: dict | None = None,
    rejected_draft: dict | str | None = None,
) -> dict:
    """Build a compact targeted repair request for partial rejections, or full-request retry if all slots were rejected."""
    grade = lesson["gradeNumber"]
    min_items = 5 if grade <= 2 else 3
    meta = _topic_meta_for_lesson(lesson)
    auto_title, auto_rule = _resolve_topic_title_and_rule(lesson)
    resolved_title = str(topic_title or "").strip() or auto_title
    resolved_rule = str(topic_rule or "").strip() or auto_rule
    elem_int_note = (
        " בחרו מספרים כך שכל תשובה סופית תהיה מספר שלם ללא שארית וללא שבר."
        if (grade <= 6 and not meta["is_frac_or_dec"])
        else ""
    )
    elem_note = (
        "ביסודי נעלם חסר '___' עם kind='evaluate' ופעולה הפוכה ('28 / 4', לעולם לא solve_linear ולא אות ב־task) ותשובות >= 0."
        + elem_int_note
        + " "
        if grade <= 6
        else "בחטיבה חילוק נכתב ב־'/' (למשל 'x / 2 = 6', לעולם לא ':'), כפל ב־task נכתב במפורש עם '*' ('2*x = 14', '2*(x + 3) = 16'), ושורש רק sqrt(...) (ללא ^(1/2)). אל תחזרו על תשובת סעיף קודם באותה שאלה. "
    )
    g75_note = (
        " בתיקון G75_INSUFFICIENT_FIGURES כל שאלה מוחלפת חייבת לכלול figure תקין או drawing_from_words=true."
        if any("G75_INSUFFICIENT_FIGURES" in str(r) for r in refusals)
        else ""
    )
    _variety_prefixes = ("G75_FIGURE_REUSE", "G76_DOMINANCE", "G76_SCALE", "G76_PART", "G75_FAMILIES")
    has_variety_refusal = any(
        isinstance(r, dict) and any(any(str(c).startswith(p) for p in _variety_prefixes) for c in (r.get("codes") or []))
        for r in refusals
    )
    avoid_descs: list[str] = []
    for ref in refusals:
        if not isinstance(ref, dict):
            continue
        for desc_item in ref.get("avoidFigureDescriptions") or []:
            s_desc = str(desc_item or "").strip()
            if s_desc and s_desc not in avoid_descs:
                avoid_descs.append(s_desc)
    variety_note = (
        " בתיקון גיוון סרטוטים (G75/G76): השתמשו ב־figure.kind='describe' בלבד (לעולם לא kind='shape' שמצייר מצולע ריק ללא מידות וללא קווים פנימיים!), "
        "ואל תוסיפו רק אלכסון/גובה/נקודה לאותן מידות (G76 סופר את הצורה והמידות עצמן!). "
        "בחרו מידות/פרופורציות חדשות שאינן מופיעות ב־avoidFigureDescriptions, שנו את rotate (כגון -30, -15, 15, 30, 45, 90) ואותיות קודקודים, "
        "וגם גוונו את הבנייה הפנימית (אלכסון יחיד, שני אלכסונים ומפגש M, קשתות זווית, גובה, תיכון, חוצה זווית או נקודה על צלע) לפי verifiedExamples, "
        "ושמרו על figure מצויר תקין בכל משבצת ב־figureRequiredSlots (לעולם לא figure=null)."
        if has_variety_refusal
        else ""
    )
    is_coord_lesson = _is_coordinate_system_lesson(lesson)
    is_analytic_lesson = _is_analytic_graph_lesson(lesson)
    is_geo = bool(allow_figures) if allow_figures is not None else bool(meta["allow_figures"])
    if g75_note or has_variety_refusal:
        is_geo = True
    coord_only = bool(meta.get("coordinatePlaneOnly")) or (
        (is_coord_lesson or is_analytic_lesson) and is_geo and str(meta.get("domain") or "") not in ("geometry", "analytic_geometry", "גיאומטרי", "גאומטרי")
    )
    if is_analytic_lesson and is_geo and grade >= 8 and has_variety_refusal:
        variety_note = (
            " בתיקון גיוון גרפי פונקציות (G75/G76): גוונו מקדמי העקומות (a,b,c), חלונות xr/yr (בטווח -10..10), "
            "נקודות חיתוך וקדקודים שלמים, וקיבעו figure מסוג coordinate_plane עם curves (תמהיל 'side' ו־'wide') בכל משבצת ב־figureRequiredSlots."
        )
    elif coord_only and has_variety_refusal:
        variety_note = (
            " בתיקון גיוון מערכת צירים (G75/G76): גוונו חלונות xr/yr (בטווח -10..10), סטים חדשים של נקודות וקטעים, "
            "וקיבעו figure מסוג coordinate_plane (תמהיל 'side' ו־'wide') בכל משבצת ב־figureRequiredSlots."
        )
    req_fig_slots: list[str] = []
    for ref in refusals:
        if not isinstance(ref, dict):
            continue
        for key in ("figureRequiredSlots", "replaceSlots"):
            for item_s in ref.get(key) or []:
                s_lbl = item_s if str(item_s).startswith("Q") else f"Q{item_s}"
                if s_lbl not in req_fig_slots:
                    req_fig_slots.append(s_lbl)
    if not req_fig_slots and g75_note:
        req_fig_slots = [f"Q{s}" for s in empty_slots]
    q_count = int(lesson.get("questionCount") or 20)
    if len(empty_slots) >= q_count and q_count > 0:
        resolved_rules = extracted_rules if isinstance(extracted_rules, dict) else _load_extracted_rules_fallback(lesson, allow_figures=is_geo)
        full_body = build_cloud_request_body(
            config=config,
            lesson=lesson,
            extracted_rules=resolved_rules,
        )
        reason_sentence = _explain_full_sheet_rejection_he(
            refusals,
            grade=grade,
            rejected_draft=rejected_draft,
        )
        full_body["messages"][0]["content"] = full_body["messages"][0]["content"] + "\n" + reason_sentence
        return full_body
    min_figs = math.ceil(0.60 * q_count)
    schema = build_structured_v2_schema(
        len(empty_slots),
        reserve_count=0,
        allow_figures=bool(is_geo and grade >= 7),
        coordinate_plane_only=bool(coord_only and grade >= 7),
        analytic_graphs=bool(is_analytic_lesson and is_geo and grade >= 8),
    )
    if is_geo and is_analytic_lesson and grade >= 8:
        geo_repair_note = (
            f"כתבו 'סרטוט'/'סרטטו' (לא 'שרטוט') ו'שיעורי הנקודה'/'מערכת צירים'/'קדקוד הפרבולה' (לא 'קואורדינטה'). "
            f"בגרפי פונקציות חייבים לפחות {min_figs} מתוך {q_count} סרטוטי coordinate_plane עם curves (ערבבו placement='side' ו־'wide', והוסיפו dashed_segments לציר סימטריה). "
            "כתבו את משוואות העקומות במפורש בתוך hebrew_intro בצורת [[f(x) = ...]] / [[g(x) = ...]] / [[y = ...]]. "
            + ("למשוואה ריבועית/חיתוך פרבולה השתמשו ב־solve_quadratic ולמשוואה ליניארית ב־solve_linear. " if grade >= 9 else "למשוואה ליניארית השתמשו ב־solve_linear. ")
            + "ב־figure_measure ציינו את אות הנקודה (A/B/C/V) ב־hebrew_prompt. "
            "ב־compare השתמשו ב־math_display נקי כגון 'f(1) ___ f(3)' ואל תנפחו קבועים עם '+ 0', '* 1' או '0 * ...'. "
        )
    elif is_geo and coord_only and grade >= 7:
        geo_repair_note = (
            f"כתבו 'סרטוט'/'סרטטו' (לא 'שרטוט') ו'שיעורי הנקודה'/'מערכת צירים' (לא 'קואורדינטה'). "
            f"במערכת צירים חייבים לפחות {min_figs} מתוך {q_count} סרטוטי coordinate_plane (ללא shape וללא describe; ערבבו placement='side' ו־'wide'). "
            "למדידת נקודה/רביע/מרחק מציר השתמשו ב־figure_measure ('coordinates', 'quadrant', 'x_coordinate', 'y_coordinate', 'distance_x_axis', 'distance_y_axis' עם figure_point). "
            "באורכים ושטחים עסקו בקטעים אופקיים/אנכיים בלבד (בלי פיתגורס או sqrt). "
        )
    else:
        geo_repair_note = (
            f"כתבו 'סרטוט'/'סרטטו' (לא 'שרטוט'). בדף גיאומטריה חייבים לפחות {min_figs} מתוך {q_count} סרטוטים מצוירים (drawing_from_words אינו נספר ברצפה). "
            "בסרטוט צורה המידות אינן מצוירות על הסרטוט — חובה לכתוב את כל המידות בספרות ב־hebrew_intro או ב־hebrew_prompt, ולהעביר רק את הפרמטרים המדויקים של הצורה והיתר null. "
            + (
                "בסרטוט describe המשפט הראשון הוא שם הצורה והקודקודים בלבד (למשל 'משולש ישר־זווית ABC' או 'משולש שווה־שוקיים ABC' בלי 'כש...' או זווית), "
                "ולאחר ';' נתוני צלעות/גובה (למשל 'משולש ישר־זווית ABC; AB = 12; AC = 5' או 'מעוין ABCD; אלכסונים; M מפגש האלכסונים; AC = 12; BD = 16'), "
                "והשתמשו ב־task.kind='evaluate'. משבצות ב־figureRequiredSlots חייבות לכלול figure מצויר תקין (לא figure=null). "
                if grade >= 7
                else ""
            )
            if is_geo
            else ""
        )
    system_msg = (
        f"תקן אך ורק את השאלות שנדחו בדף העבודה בנושא «{resolved_title}» לפי קודי השגיאה והכלל המרכזי. "
        "מספרים בסיפור כתוב בספרות (ללא מילים מעל 10). ללא מספור ('1.', 'א.') וללא תוויות פנימיות. "
        + elem_note
        + geo_repair_note
        + "בטבלאות כל סעיף דורש חישוב (לא שליפת תא בודד). "
        + f"בשאלת compare הצג שני אגפים (left ___ right). בכל שאלה לפחות {min_items} סעיפים."
        + g75_note
        + variety_note
        + " החזר JSON תקני בלבד."
    )
    user_payload = {
        "gradeNumber": grade,
        "topicId": lesson["topicId"],
        "topicTitle": resolved_title,
        "topicRule": resolved_rule,
        "level": lesson["level"],
        "repairSlots": [f"Q{s}" for s in empty_slots],
        "refusals": refusals[-12:],
    }
    if is_geo and grade >= 7:
        user_payload["figureFloor"] = f"{min_figs} מתוך {q_count}"
        if req_fig_slots:
            user_payload["figureRequiredSlots"] = req_fig_slots
        if avoid_descs:
            user_payload["avoidFigureDescriptions"] = avoid_descs[:20]
        if has_variety_refusal and not coord_only and not _is_planar_pythagoras_lesson(lesson):
            rich_guide = _build_geometry_figure_richness_guide(
                str(lesson.get("topicId", "")),
                forbidden_concepts=(extracted_rules or {}).get("forbiddenConcepts") if isinstance(extracted_rules, dict) else None,
            )
            if rich_guide:
                user_payload["verifiedExamples"] = rich_guide["verifiedExamples"]
    body: dict = {
        "model": config.model,
        "messages": [
            {"role": "system", "content": system_msg},
            {"role": "user", "content": json.dumps(user_payload, ensure_ascii=False)},
        ],
        "response_format": {
            "type": "json_schema",
            "json_schema": {"name": "worksheet_cloud_pdf_v23_repair", "strict": True, "schema": schema},
        },
    }
    if config.provider == "openai":
        body["max_completion_tokens"] = 10000
        if config.reasoning_effort is not None:
            body["reasoning_effort"] = config.reasoning_effort
        if config.reasoning_effort in (None, "none"):
            body["temperature"] = 0.2
    else:
        body["max_tokens"] = 16000
        body["temperature"] = 0.2
        body["enable_thinking"] = False
    return body


_NIQQUD_EXCEPT_MAQAF_RE = re.compile(r"[\u0591-\u05bd\u05bf-\u05c7]")
_MIDDLE_GLOSSARY_PATHS = (
    Path(__file__).resolve().parents[1] / "data" / "glossary_he.json",
    Path(
        os.environ.get(
            "MIDDLE_SKILL_PATH",
            "/Users/noamdoron/agy-site/staged-reference-skills/middle-7.3.4/hebrew-math-worksheet-v5",
        )
    )
    / "glossary_he.json",
)
_MIDDLE_GLOSSARY_PATH = next((p for p in _MIDDLE_GLOSSARY_PATHS if p.is_file()), _MIDDLE_GLOSSARY_PATHS[0])
_FALLBACK_MIDDLE_FORBIDDEN = (
    ("cartesian_plane_anglicism", ["7", "8", "9"], r"מישור[\s־-]+ה?קרטזי", "מערכת צירים"),
    ("coordinates_abscissa_ordinate_anglicism", ["7", "8", "9"], r"אבסציס(?:ה|ות)|אורדינט(?:ה|ות)|קואורדינט(?:ה|ות)", "שיעורי הנקודה, שיעור ה־x, שיעור ה־y"),
    ("triangle_legs_raglayim_anglicism", ["7", "8", "9"], r"רגלי[\s־-]+(?:ה)?משולש|שתי[\s־-]+הרגליים[\s־-]+של[\s־-]+(?:ה)?משולש", "ניצבים"),
    ("nishlamot", ["7", "8", "9"], r"נשלמ(?:ות|ת|ים)|זוו?יו?ת[\s־-]+ה?נשלמה", "זוויות צמודות / משלימות זו את זו לזווית שטוחה"),
)
_CACHED_GLOSSARY_RULES: list[tuple[str, set[str], re.Pattern, str]] | None = None


def _get_middle_glossary_forbidden() -> list[tuple[str, set[str], re.Pattern, str]]:
    global _CACHED_GLOSSARY_RULES
    if _CACHED_GLOSSARY_RULES is not None:
        return _CACHED_GLOSSARY_RULES
    raw_entries: list[tuple[str, list[str], str, str]] = []
    glossary_path = next((p for p in _MIDDLE_GLOSSARY_PATHS if p.is_file()), None)
    if glossary_path is not None:
        try:
            gloss = json.loads(glossary_path.read_text(encoding="utf-8"))
            for item in gloss.get("forbidden", []):
                pat = item.get("pattern")
                fid = str(item.get("id", "R17"))
                grades = list((item.get("scope") or {}).get("grades") or ["7", "8", "9"])
                use_instead = str(item.get("use_instead", ""))
                if pat:
                    raw_entries.append((fid, grades, pat, use_instead))
        except Exception:
            raw_entries = []
    if not raw_entries:
        raw_entries = list(_FALLBACK_MIDDLE_FORBIDDEN)
    compiled: list[tuple[str, set[str], re.Pattern, str]] = []
    for fid, grades, pat, use_instead in raw_entries:
        rx = re.compile(rf"(?<![א-ת])(?:[ובכלמשה]{{0,3}})(?:{pat})(?![א-ת])")
        compiled.append((fid, {str(g) for g in grades}, rx, use_instead))
    _CACHED_GLOSSARY_RULES = compiled
    return compiled


_SHERTUT_NOUN_RE = re.compile(r"(?<![א-ת])([ובכלמשה]{0,3})שי?רטוט(ים|יו|ינו|יה|יהם|יהן|יכם|י|ו|ה|ם|ן)?(?![א-ת])")
_SHURTAT_RE = re.compile(r"(?<![א-ת])([ובכלמשה]{0,3})שורטט(ה|ו|ת|ים|ות)?(?![א-ת])")
_SHERTUT_VERB_RE = re.compile(r"(?<![א-ת])([ובכלמשה]{0,3})([יתאנ]?)שי?רטט(ו|י|ה|נו|תם|תן|ת|ים|ות)?(?![א-ת])")


def _normalize_middle_house_spelling(text: str, grade: int) -> str:
    """Replace house-spelling 'שרטוט' inflections with 'סרטוט' in Grades 7-9 prose before G90/G3 gates."""
    if grade < 7 or not text:
        return text
    out = _SHERTUT_NOUN_RE.sub(lambda m: f"{m.group(1)}סרטוט{m.group(2) or ''}", text)
    out = _SHURTAT_RE.sub(lambda m: f"{m.group(1)}סורטט{m.group(2) or ''}", out)
    out = _SHERTUT_VERB_RE.sub(lambda m: f"{m.group(1)}{m.group(2) or ''}סרטט{m.group(3) or ''}", out)
    return out


_HEBREW_PREFIX_HYPHEN_RE = re.compile(
    r"(?<![א-ת\u05b0-\u05bc\u05c1\u05c2\u05c7])"
    r"("
    r"[ובכלמשה]"
    r"|ו[בכלמשה]"
    r"|ש[בכלמשה]"
    r"|[בכלמ]ה"
    r"|[במל]כ"
    r"|כש"
    r"|וש[בכלמשה]"
    r"|ו[בכלמ]ה"
    r"|ו[במל]כ"
    r"|ש[בכלמ]ה"
    r"|ש[במל]כ"
    r"|כש[בכלמה]"
    r")-(?=[0-9A-Za-zא-ת])"
)


def _normalize_prefix_hyphen(text: str) -> str:
    """Replace ASCII hyphen after 1-to-3 letter Hebrew prefix (מש״ה וכל״ב) with Hebrew maqaf (־) in printed prose."""
    if not text or "-" not in text:
        return text
    return _HEBREW_PREFIX_HYPHEN_RE.sub(r"\1־", text)


_normalize_vav_hyphen = _normalize_prefix_hyphen


def _check_middle_glossary_forbidden(text: str, grade: int) -> list[str]:
    """Enforce middle-school glossary_he.json R17 forbidden terms at V2 validation time."""
    if grade < 7 or not text:
        return []
    norm = unicodedata.normalize("NFC", text)
    norm = _NIQQUD_EXCEPT_MAQAF_RE.sub("", norm)
    norm = norm.replace("'", "׳").replace('"', "״")
    hits: list[str] = []
    g_str = str(grade)
    for fid, grades, rx, use_instead in _get_middle_glossary_forbidden():
        if g_str not in grades:
            continue
        m = rx.search(norm)
        if m:
            hits.append(f"FORBIDDEN_GLOSSARY_TERM ({fid}: {m.group(0)} -> {use_instead})")
    return hits


def _norm_math_sig(text: str) -> str:
    s = str(text or "").strip().replace(" ", "")
    s = s.replace("−", "-").replace("×", "*").replace("x", "*").replace("·", "*").replace(":", "/")
    return s


def _prepare_analytic_prose(text: str, grade: int) -> tuple[str, str]:
    """For analytic-graph topics, validate/preserve [[...]] and bare function equations/calls/inequalities for LTR math islands."""
    import compact_authoring as ca

    src = str(text or "")
    if not src:
        return "", ""
    # Temporarily mask existing [[...]] spans before auto-wrapping bare equations.
    existing: list[str] = []

    def _mask(m: re.Match) -> str:
        existing.append(m.group(0))
        return f"__ISLAND_{len(existing) - 1}__"

    masked = re.sub(r"\[\[[^\]]+\]\]", _mask, src)
    bare_eq_re = re.compile(
        r"(?<![A-Za-z0-9_])(?:"
        r"(?:[fgh]\s*\([^()]{1,24}\)|y)\s*(?:=|<=|>=|!=|[<>≤≥≠])\s*[-−]?\s*[0-9A-Za-z_^*+\-−/(). ]{1,48}"
        r"|[-−]?\d+(?:\.\d+)?\s*(?:<=|>=|[<>≤≥])\s*x\s*(?:<=|>=|[<>≤≥])\s*[-−]?\d+(?:\.\d+)?"
        r"|x\s*(?:=|<=|>=|!=|[<>≤≥≠])\s*[-−]?\d+(?:/\d+|\.\d+)?"
        r"|[-−]?[fgh]\s*\([^()]{1,24}\)(?:\s*[+\-−]\s*\d+(?:\.\d+)?)?"
        r")"
    )

    def _wrap_bare(m: re.Match) -> str:
        raw = m.group(0)
        trimmed = raw.rstrip()
        lead_ws = raw[: len(raw) - len(raw.lstrip())]
        trail_ws = raw[len(trimmed):]
        core = trimmed.lstrip()
        trail_punct = ""
        while core and (core[-1] in ".,;:?!" or (core[-1] == "(" and core.count("(") > core.count(")"))):
            trail_punct = core[-1] + trail_punct
            core = core[:-1].rstrip()
        if not core:
            return raw
        try:
            ca.display_parts(core, grade)
            return f"{lead_ws}[[{core}]]{trail_punct}{trail_ws}"
        except Exception:
            return raw

    wrapped = bare_eq_re.sub(_wrap_bare, masked)
    for idx_m, orig in enumerate(existing):
        wrapped = wrapped.replace(f"__ISLAND_{idx_m}__", orig)

    scrubbed = wrapped
    for m in re.finditer(r"\[\[([^\]]+)\]\]", wrapped):
        notation = m.group(1).strip()
        try:
            ca.display_parts(notation, grade)
        except Exception:
            return wrapped, wrapped  # let _check_prose_clean report PROSE_CONTAINS_RAW_MARKUP_OR_BRACKETS
    scrubbed = re.sub(r"\[\[[^\]]+\]\]", "א", wrapped)
    return wrapped, scrubbed


def _check_prose_clean(text: str, *, strict_word_numbers: bool = False) -> list[str]:
    codes: list[str] = []
    if not text or len(text) < 2:
        codes.append("PROSE_TOO_SHORT")
        return codes
    if _BARE_ISLAND_BRACKETS.search(text) or _HTML_OR_LATEX.search(text):
        codes.append("PROSE_CONTAINS_RAW_MARKUP_OR_BRACKETS")
    if _META_LABEL_IN_PROSE_RE.search(text):
        codes.append("META_LABEL_IN_PROSE")
    if _DUP_NUMBERING_OR_LABEL_RE.match(text):
        codes.append("DUPLICATE_ITEM_NUMBERING")
    for kind, pat in _RAW_MATH_IN_PROSE:
        if pat.search(text):
            codes.append(f"RAW_MATH_IN_HEBREW_PROSE:{kind}")
    if strict_word_numbers and _NUMBER_WORD_OVER_TEN_RE.search(text):
        codes.append("HEBREW_NUMBER_WORDS_OVER_TEN")
    return codes


_SHAPE_PARAMS: dict[str, set[str]] = {
    "rectangle": {"w", "h"},
    "square": {"a"},
    "parallelogram": {"a", "b", "angle"},
    "rhombus": {"d1", "d2"},
    "trapezoid": {"a", "b", "h", "dx"},
    "triangle": {"a", "b", "c"},
    "circle": {"r"},
}
_ALL_SHAPE_PARAM_KEYS = ("a", "b", "c", "w", "h", "d1", "d2", "dx", "r", "angle")
_SHAPE_VERTEX_COUNT = {"triangle": 3, "circle": 1}
_DIV_KW_RE = re.compile(r"(?:חלק|חילק|מנה|שווה\s+בשווה|מחלק|מחולק|מתחלק)")
_MUL_CTX_RE = re.compile(r"(?:בכל\s+(?:קופסה|שקית|שורה|קבוצה|ארגז|חבילה|סל|מגש|כיתה)|פי\s+\d)")
_BARE_REDUNDANT_DIRECTIVE_RE = re.compile(
    r"^\s*(?:חשבו|פתרו|מצאו|השוו|השלימו|בדקו)(?:\s+ו(?:חשבו|פתרו|מצאו|השוו|השלימו|בדקו))?(?:\s+את\s+(?:ערך\s+)?(?:הנעלם|המספר\s+החסר|המשוואה|התוצאה|המנה|הערך))?\s*[.:]?\s*$"
)
_INTRO_DIRECTIVE_RE = re.compile(r"(?:חשבו|פתרו|מצאו|השוו|השלימו|בדקו)")
_HEB_NUM_WORDS: tuple[tuple[str, str], ...] = (
    (r"(?<![א-ת])(?:ו?[הבכלמש]?)(?:אחד|אחת|ראשון|ראשונה)(?![א-ת])", "1"),
    (r"(?<![א-ת])(?:ו?[הבכלמש]?)(?:שניים|שתיים|שתי|שני|חצי|מחצית|כפול|זוג|שנייה|שניה)(?![א-ת])", "2"),
    (r"(?<![א-ת])(?:ו?[הבכלמש]?)(?:שלוש|שלושה|שליש|שלישית)(?![א-ת])", "3"),
    (r"(?<![א-ת])(?:ו?[הבכלמש]?)(?:ארבע|ארבעה|רבע|רביעית)(?![א-ת])", "4"),
    (r"(?<![א-ת])(?:ו?[הבכלמש]?)(?:חמש|חמישה|חמישית)(?![א-ת])", "5"),
    (r"(?<![א-ת])(?:ו?[הבכלמש]?)(?:שש|שישה|שישית)(?![א-ת])", "6"),
    (r"(?<![א-ת])(?:ו?[הבכלמש]?)(?:שבע|שבעה|שביעית)(?![א-ת])", "7"),
    (r"(?<![א-ת])(?:ו?[הבכלמש]?)(?:שמונה|שמינית)(?![א-ת])", "8"),
    (r"(?<![א-ת])(?:ו?[הבכלמש]?)(?:תשע|תשעה|תשיעית)(?![א-ת])", "9"),
    (r"(?<![א-ת])(?:ו?[הבכלמש]?)(?:עשר|עשרה|עשירית)(?![א-ת])", "10"),
)


def _canon_num_str(raw: str | int | float) -> str:
    try:
        val = float(raw)
        if val.is_integer():
            return str(int(val))
        return f"{val:g}"
    except Exception:
        return str(raw).strip()


def _canon_digits(text: str) -> set[str]:
    return {_canon_num_str(m) for m in re.findall(r"\d+(?:\.\d+)?", str(text or ""))}


def _normalize_describe_hidden(text: str) -> str:
    return re.sub(r"\(\s*לא\s+בסרטוט\s*\)", "(לא בשרטוט)", str(text or ""))


def _ensure_middle_skill_on_path() -> str:
    mid_dir = os.environ.get(
        "MIDDLE_SKILL_PATH",
        "/Users/noamdoron/agy-site/staged-reference-skills/middle-7.3.4/hebrew-math-worksheet-v5",
    )
    if mid_dir not in sys.path:
        sys.path.insert(0, mid_dir)
    return mid_dir


def _ensure_teacher_gen_on_path() -> str:
    tg_dir = str(Path(__file__).resolve().parents[2])
    if tg_dir not in sys.path:
        sys.path.insert(0, tg_dir)
    return tg_dir


def _describe_drawn_data_numbers(raw_desc: str) -> tuple[set[str], set[str], str]:
    """Extract drawn numeric values, derived halves/diffs/sums, and structural constants from a describe string."""
    _ensure_middle_skill_on_path()
    _ensure_teacher_gen_on_path()
    from describe import parse
    from general_adapters import _split_constructive_clauses

    norm_desc = _normalize_describe_hidden(raw_desc)
    base_desc, _ops, extra_nums = _split_constructive_clauses(norm_desc)
    parsed = parse(base_desc)
    drawn_vals: list[float] = [float(x) for x in extra_nums]
    for datum in parsed.data:
        if not datum.drawn or datum.value is None:
            continue
        if isinstance(datum.value, (tuple, list)):
            for part in datum.value:
                drawn_vals.append(float(part))
        else:
            drawn_vals.append(float(datum.value))
    nums: set[str] = set()
    for v in drawn_vals:
        nums.add(_canon_num_str(v))
        nums.add(_canon_num_str(v / 2.0))
    for i in range(len(drawn_vals)):
        for j in range(i + 1, len(drawn_vals)):
            nums.add(_canon_num_str(abs(drawn_vals[i] - drawn_vals[j])))
            nums.add(_canon_num_str(drawn_vals[i] + drawn_vals[j]))
    struct_consts: set[str] = {"2", "90", "180", "360"}
    if parsed.kind == "square":
        struct_consts.update({"4", "45"})
    elif parsed.kind in ("rhombus", "rectangle", "parallelogram", "kite", "trapezoid"):
        struct_consts.add("4")
    elif parsed.kind == "triangle" and parsed.variant == "equilateral":
        struct_consts.update({"3", "60"})
    elif parsed.kind == "triangle":
        struct_consts.add("3")
    return nums, struct_consts, parsed.kind


_DESCRIBE_FIRST_SHAPE_RE = re.compile(
    r"^(משולש\s+(?:ישר[־\s-]זווית|שווה[־\s-]שוקיים|שווה[־\s-]צלעות)\s+[A-Z]{3}"
    r"|משולש\s+[A-Z]{3}"
    r"|טרפז\s+(?:ישר[־\s-]זווית|שווה[־\s-]שוקיים)\s+[A-Z]{4}"
    r"|(?:טרפז|מלבן|ריבוע|מעוין|מקבילית|דלתון)\s+[A-Z]{4})\b"
)


def _disambiguate_describe_refusal(msg: str, norm_desc: str) -> str:
    """Clarify ambiguous describe.py first-clause refusals with the exact shape declaration form accepted."""
    if "המשפט הראשון חייב להכריז על הצורה" in msg:
        first_clause = norm_desc.split(";", 1)[0].strip()
        m = _DESCRIBE_FIRST_SHAPE_RE.match(first_clause)
        if m:
            head = m.group(1)
            for src, dst in (
                ("ישר זווית", "ישר־זווית"),
                ("ישר-זווית", "ישר־זווית"),
                ("שווה שוקיים", "שווה־שוקיים"),
                ("שווה-שוקיים", "שווה־שוקיים"),
                ("שווה צלעות", "שווה־צלעות"),
                ("שווה-צלעות", "שווה־צלעות"),
            ):
                head = re.sub(rf"\s*{re.escape(src)}\s*", f" {dst} ", head)
            head = " ".join(head.split())
            return f"{msg} — כתבו במשפט הראשון את הצורה והקודקודים בלבד ללא תוספת: '{head}'"
        return f"{msg} — כתבו במשפט הראשון את הצורה והקודקודים בלבד, למשל: 'משולש ישר־זווית ABC' או 'מלבן ABCD'"
    return msg


def _describe_needs_wide_for_g78(svg: str) -> bool:
    """Return True if a rendered describe SVG falls below house letter sizing or triggers G78 NARROW fallback."""
    if not svg:
        return False
    _ensure_middle_skill_on_path()
    try:
        import gate_variety as GV
    except ImportError:
        return False
    try:
        rows = GV.plane_look_report({"key": "a", "title": "", "figure_sheet": True, "questions": [{"n": 1, "fig": svg, "items": []}]})
    except Exception:
        return False
    for row in rows:
        if row.get("fallback"):
            return True
        lpt = row.get("letter_pt")
        if lpt is not None and float(lpt) < 9.25:
            return True
    return False


def _resolve_describe_figure(
    raw_desc: str, *, seed: int = 0, rotate: int = 0, placement: str = "side"
) -> tuple[bool, str | None, str]:
    """Validate and render a describe.py (or constructive extension) figure, promoting 'side' -> 'wide' if G78 NARROW/SIZE triggers."""
    _ensure_middle_skill_on_path()
    _ensure_teacher_gen_on_path()
    from describe import parse
    from general_adapters import _build_describe_svg, _split_constructive_clauses

    norm_desc = _normalize_describe_hidden(raw_desc)
    size = 230.0 if placement == "wide" else None
    try:
        base_desc, _ops, _ = _split_constructive_clauses(norm_desc)
        parse(base_desc)
        svg = _build_describe_svg(norm_desc, seed=seed, rotate=rotate, size=size)
    except Exception as exc:
        msg = f"{type(exc).__name__}: {exc}".split("\ndescribe מבין רק את אלה", 1)[0].strip()[:450]
        msg = _disambiguate_describe_refusal(msg, norm_desc)[:520]
        return False, f"DESCRIBE_REFUSED: {msg}", placement
    if placement == "side" and _describe_needs_wide_for_g78(svg):
        try:
            wide_svg = _build_describe_svg(norm_desc, seed=seed, rotate=rotate, size=230.0)
            if not _describe_needs_wide_for_g78(wide_svg):
                return True, None, "wide"
        except Exception:
            pass
    return True, None, placement


def _salvage_describe_text_and_resolve(
    raw_desc: str, *, seed: int = 0, rotate: int = 0, placement: str = "side"
) -> tuple[bool, str | None, str, str]:
    """Resolve a describe string; if refused by strict solver constraints, apply truthful geometric rewrites."""
    clean_in = raw_desc.strip()
    ok0, err0, plc0 = _resolve_describe_figure(clean_in, seed=seed, rotate=rotate, placement=placement)
    if ok0:
        return True, None, plc0, clean_in

    clauses = [c.strip() for c in _normalize_describe_hidden(clean_in).split(";") if c.strip()]
    if not clauses:
        return False, err0, placement, clean_in

    # 1. Strip any accidental second polygon declaration ("משולש ABC ומשולש DEF" or "; משולש DEF...")
    has_second_shape = bool(
        re.search(r"\s+ו(?:משולש|מלבן|ריבוע|מעוין|מקבילית|טרפז|דלתון)\b", clauses[0])
    ) or any(_DESCRIBE_FIRST_SHAPE_RE.match(c) for c in clauses[1:])
    if has_second_shape:
        head = re.split(r"\s+ו(?:משולש|מלבן|ריבוע|מעוין|מקבילית|טרפז|דלתון)\b", clauses[0], maxsplit=1)[0].strip()
        m_vtx = re.search(r"\b([A-Z]{3,4})\b", head)
        base_letters = set(m_vtx.group(1)) if m_vtx else set()
        kept_clauses: list[str] = [head]
        known_pts = set(base_letters)
        for cl in clauses[1:]:
            if _DESCRIBE_FIRST_SHAPE_RE.match(cl):
                break
            pts_in_cl = re.findall(r"\b([A-Z]{1,3})\b", cl)
            # Define newly introduced auxiliary points ("D על AB", "D אמצע AB", "M מפגש האלכסונים", "CH גובה אל AB", "המשך AB עד E", "DE מקביל...")
            if any(kw in cl for kw in ("על ", "אמצע ", "מפגש", "גובה", "תיכון", "חוצה", "המשך", "הארכת", "מקביל")):
                for tok in pts_in_cl:
                    known_pts.update(tok)
                kept_clauses.append(cl)
            elif not base_letters or all(set(tok) <= known_pts for tok in pts_in_cl):
                kept_clauses.append(cl)
    else:
        kept_clauses = list(clauses)

    # 2. Rewrite natural Thales syntax: "D על AB; E על AC; DE מקביל ל־BC" -> "D על AB; DE מקביל ל־BC עד AC"
    #    and collinear sub-segment pairs "AD = 4; DB = 8" -> "AD : DB = 4 : 8"
    point_on_side: dict[str, str] = {}
    for cl in kept_clauses[1:]:
        m_on = re.fullmatch(r"([A-Z])\s+(?:על|אמצע)\s+([A-Z]{2})", cl)
        if m_on:
            point_on_side[m_on.group(1)] = m_on.group(2)

    subseg_vals: dict[frozenset[str], tuple[str, str]] = {}
    for cl in kept_clauses[1:]:
        m_len = re.fullmatch(r"([A-Z]{2})\s*=\s*(\d+(?:\.\d+)?)", cl)
        if m_len:
            subseg_vals[frozenset(m_len.group(1))] = (m_len.group(1), m_len.group(2))

    rewritten: list[str] = [kept_clauses[0]]
    consumed_clauses: set[int] = set()
    replaced_on_pts: set[str] = set()
    for i_c, cl in enumerate(kept_clauses[1:], start=1):
        m_par = re.fullmatch(r"([A-Z])([A-Z])\s+מקביל\s+ל[־\-]?([A-Z]{2})", cl)
        if m_par:
            p1, p2, base_seg = m_par.group(1), m_par.group(2), m_par.group(3)
            if p1 in point_on_side and p2 in point_on_side:
                replaced_on_pts.add(p2)
                rewritten.append(f"{p1}{p2} מקביל ל־{base_seg} עד {point_on_side[p2]}")
                consumed_clauses.add(i_c)
                continue
        rewritten.append(cl)
    rewritten = [
        cl for cl in rewritten
        if not any(re.fullmatch(rf"{re.escape(pt)}\s+על\s+[A-Z]{{2}}", cl) for pt in replaced_on_pts)
    ]

    # Convert pairs of sub-segment lengths on a side (AD = m, DB = n where D on AB) into ratio AD : DB = m : n
    for pt, side_ab in point_on_side.items():
        a_ch, b_ch = side_ab[0], side_ab[1]
        k1, k2 = frozenset((a_ch, pt)), frozenset((pt, b_ch))
        if k1 in subseg_vals and k2 in subseg_vals:
            s1, v1 = subseg_vals[k1]
            s2, v2 = subseg_vals[k2]
            r1_s, r2_s = v1, v2
            if v1.isdigit() and v2.isdigit() and int(v1) > 0 and int(v2) > 0:
                g_val = math.gcd(int(v1), int(v2))
                r1_s, r2_s = str(int(v1) // g_val), str(int(v2) // g_val)
            rewritten = [
                cl for cl in rewritten
                if not re.fullmatch(rf"(?:{s1}|{s1[::-1]}|{s2}|{s2[::-1]})\s*=\s*\d+(?:\.\d+)?", cl)
            ]
            # Insert ratio right after "pt על side_ab"
            out_r: list[str] = []
            inserted = False
            for cl in rewritten:
                out_r.append(cl)
                if not inserted and re.fullmatch(rf"{re.escape(pt)}\s+על\s+{re.escape(side_ab)}", cl):
                    out_r.append(f"{a_ch}{pt} : {pt}{b_ch} = {r1_s} : {r2_s}")
                    inserted = True
            if not inserted:
                out_r.append(f"{a_ch}{pt} : {pt}{b_ch} = {r1_s} : {r2_s}")
            rewritten = out_r

    # 3. Promote 90-degree generic "משולש XYZ" to "משולש ישר־זווית <V90><Vlong><Vshort>"
    m_plain_tri = re.fullmatch(r"משולש\s+([A-Z]{3})", rewritten[0])
    if m_plain_tri:
        v_tri = m_plain_tri.group(1)
        side_map: dict[frozenset[str], float] = {}
        for cl in rewritten[1:]:
            m_s = re.fullmatch(r"([A-Z]{2})\s*=\s*(\d+(?:\.\d+)?)(?:\s*\(לא\s+ב[שס]רטוט\))?", cl)
            if m_s and set(m_s.group(1)) <= set(v_tri):
                side_map[frozenset(m_s.group(1))] = float(m_s.group(2))
        if len(side_map) == 3:
            items_s = sorted(side_map.items(), key=lambda kv: kv[1])
            (k_short, s_short), (k_long, s_long), (k_hyp, s_hyp) = items_s
            if abs(s_short * s_short + s_long * s_long - s_hyp * s_hyp) < 1e-4:
                v90 = next(iter(k_short & k_long))
                v_long_end = next(iter(k_long - {v90}))
                v_short_end = next(iter(k_short - {v90}))
                rewritten[0] = f"משולש ישר־זווית {v90}{v_long_end}{v_short_end}"

    # 4. Normalize right-triangle >45° acute angle ("משולש ישר־זווית XYZ; ...; ∠Z = 60°" or "∠Y = 60°")
    m_rt = re.fullmatch(r"משולש\s+ישר[־\s-]זווית\s+([A-Z])([A-Z])([A-Z])", rewritten[0])
    if m_rt:
        vx, vy, vz = m_rt.group(1), m_rt.group(2), m_rt.group(3)
        new_rt_clauses = [f"משולש ישר־זווית {vx}{vy}{vz}"]
        swapped_yz = False
        for cl in rewritten[1:]:
            m_ang = re.fullmatch(r"(?:זווית\s+|∠)([A-Z])\s*=\s*(\d+(?:\.\d+)?)°?", cl)
            if m_ang:
                av, deg = m_ang.group(1), float(m_ang.group(2))
                if av == vz and 45.0 <= deg < 90.0:
                    comp = int(round(90.0 - deg)) if float(90.0 - deg).is_integer() else round(90.0 - deg, 1)
                    new_rt_clauses.append(f"∠{vy} = {comp}°")
                    continue
                if av == vy and 45.0 < deg < 90.0 and not swapped_yz:
                    swapped_yz = True
                    new_rt_clauses[0] = f"משולש ישר־זווית {vx}{vz}{vy}"
                    comp = int(round(90.0 - deg)) if float(90.0 - deg).is_integer() else round(90.0 - deg, 1)
                    new_rt_clauses.append(f"∠{vz} = {comp}°")
                    continue
            new_rt_clauses.append(cl)
        rewritten = new_rt_clauses

    cand_str = "; ".join(rewritten)
    if cand_str != clean_in:
        ok1, err1, plc1 = _resolve_describe_figure(cand_str, seed=seed, rotate=rotate, placement=placement)
        if ok1:
            return True, None, plc1, cand_str

    # 5. Progressive overconstraint metric dropper (never drops below 2 '=' clauses so aspect ratio stays unique)
    work_clauses = list(rewritten)
    for _step in range(min(4, max(0, len(work_clauses) - 1))):
        if sum(1 for cl_m in work_clauses[1:] if "=" in cl_m) < 3:
            break
        drop_idx = None
        for idx_c in range(len(work_clauses) - 1, 0, -1):
            cl_c = work_clauses[idx_c]
            if "=" in cl_c:
                drop_idx = idx_c
                break
        if drop_idx is None:
            break
        work_clauses.pop(drop_idx)
        trial_str = "; ".join(work_clauses)
        ok_t, _err_t, plc_t = _resolve_describe_figure(trial_str, seed=seed, rotate=rotate, placement=placement)
        if ok_t:
            return True, None, plc_t, trial_str

    return False, err0, placement, clean_in


def _build_and_inspect_describe_figure(
    raw_desc: str, *, seed: int = 0, rotate: int = 0, placement: str = "side"
) -> tuple[bool, str | None]:
    """Validate and render a describe.py figure, preserving any engine refusal verbatim."""
    ok, err, _resolved = _resolve_describe_figure(raw_desc, seed=seed, rotate=rotate, placement=placement)
    return ok, err


def _wider_axis_span(span: list[int] | tuple[int, int], limit: int = 10) -> list[int]:
    """Expand an axis window by one unit per side (clamped to [-limit, limit]), matching general_adapters._wider."""
    low, high = int(span[0]) - 1, int(span[1]) + 1
    if high > limit:
        low, high = low - (high - limit), limit
    if low < -limit:
        low, high = -limit, min(limit, high + (-limit - low))
    return [low, high]


def _render_middle_coordinate_plane_with_meta(fig: dict) -> tuple[str | None, dict]:
    """Render coordinate_plane (with optional curves & dashed_segments), auto-promoting on LayoutError."""
    from figkit_plus import plane, wide

    points = {p["name"]: (p["x"], p["y"]) for p in (fig.get("points") or [])}
    segs = [(points[a], points[b]) for a, b in (fig.get("segments") or []) if a in points and b in points]
    pts_arg = [(xy, name) for name, xy in points.items()]
    curves = [
        (lambda x, a=float(c["a"]), b=float(c["b"]), cc=float(c["c"]): a * x * x + b * x + cc, (c.get("label") or None))
        for c in (fig.get("curves") or ())
    ]
    dashed = [((d[0][0], d[0][1]), (d[1][0], d[1][1])) for d in (fig.get("dashed_segments") or ())]
    limit = 12 if curves else 10

    def _draw(xr_v, yr_v, pl_v):
        fn = wide if pl_v == "wide" else plane
        kw = {"points": pts_arg, "solid": segs}
        if curves:
            kw["curves"] = curves
        if dashed:
            kw["dashed"] = dashed
        return fn(tuple(xr_v), tuple(yr_v), **kw)

    place0 = "wide" if fig.get("placement") == "wide" else "side"
    candidates = [
        (fig["xr"], fig["yr"], place0),
        (_wider_axis_span(fig["xr"], limit), _wider_axis_span(fig["yr"], limit), place0),
    ]
    if place0 != "wide":
        candidates.append((fig["xr"], fig["yr"], "wide"))
        candidates.append((_wider_axis_span(fig["xr"], limit), _wider_axis_span(fig["yr"], limit), "wide"))
    for xr_v, yr_v, pl_v in candidates:
        try:
            svg = _draw(xr_v, yr_v, pl_v)
            resolved = {**fig, "xr": [int(xr_v[0]), int(xr_v[1])], "yr": [int(yr_v[0]), int(yr_v[1])], "placement": pl_v}
            return svg, resolved
        except Exception as exc:
            if type(exc).__name__ != "LayoutError":
                return None, fig
    return None, fig


def _render_middle_figure_svg(fig: dict) -> str | None:
    """Render a compiled middle-school figure dict to SVG matching general_adapters._figure."""
    if not isinstance(fig, dict):
        return None
    _ensure_middle_skill_on_path()
    kind = fig.get("kind")
    try:
        if kind == "describe":
            _ensure_teacher_gen_on_path()
            from general_adapters import _build_describe_svg

            desc = _normalize_describe_hidden(str(fig.get("description", "")))
            size = 230.0 if fig.get("placement") == "wide" else None
            return _build_describe_svg(
                desc,
                seed=int(fig.get("seed", 0) or 0),
                rotate=int(fig.get("rotate", 0) or 0),
                size=size,
            )
        if kind == "coordinate_plane":
            svg, _ = _render_middle_coordinate_plane_with_meta(fig)
            return svg
        if kind == "shape":
            _ensure_teacher_gen_on_path()
            from general_adapters import _build_shape_svg

            return _build_shape_svg(fig)
    except Exception:
        return None
    return None


def _describe_figure_brief(fig: dict) -> str:
    """Return a concise human-readable summary of a figure for avoidFigureDescriptions."""
    if not isinstance(fig, dict):
        return ""
    kind = fig.get("kind")
    if kind == "describe":
        return _normalize_describe_hidden(str(fig.get("description", ""))).strip()
    if kind == "coordinate_plane":
        pts = ", ".join(f"{p.get('name')}({p.get('x')},{p.get('y')})" for p in (fig.get("points") or []))
        crvs = ", ".join(f"{c.get('a')}x^2+{c.get('b')}x+{c.get('c')}" for c in (fig.get("curves") or []))
        return f"coordinate_plane [{pts}]" + (f" curves[{crvs}]" if crvs else "")
    if kind == "shape":
        params = ", ".join(f"{k}={v}" for k, v in sorted((fig.get("parameters") or {}).items()) if v is not None)
        return f"shape {fig.get('shape')} ({params})"
    return str(kind or "")


def _inspect_figure_variety_for_selection(
    accepted: list[dict | None],
    *,
    grade: int,
    allow_figures: bool,
    topic_meta: dict | None = None,
    svg_cache: dict[str, str | None] | None = None,
) -> dict:
    """Evaluate render-exact G75 + G76 figure variety rules on the current accepted slots."""
    empty_result = {
        "passed": True,
        "replaceIndices": [],
        "coverIndices": [],
        "varietyIndices": [],
        "reasonCodes": [],
        "overusedDescriptions": [],
        "g75": None,
        "g76": None,
        "slotMeta": {},
    }
    if grade < 7:
        return empty_result
    has_any_fig = any(isinstance(q, dict) and isinstance(q.get("figure"), dict) for q in accepted)
    if not allow_figures and not has_any_fig:
        return empty_result

    _ensure_middle_skill_on_path()
    try:
        import emit_html as E
        import gate_variety as GV
    except ImportError:
        return empty_result

    cache = svg_cache if svg_cache is not None else {}
    level_qs: list[dict] = []
    slot_meta: dict[int, dict] = {}
    fam_groups: dict = {}

    for idx, q in enumerate(accepted):
        if not isinstance(q, dict):
            continue
        fig = q.get("figure")
        svg: str | None = None
        if isinstance(fig, dict):
            fig_key = json.dumps(fig, sort_keys=True, ensure_ascii=False)
            if fig_key not in cache:
                cache[fig_key] = _render_middle_figure_svg(fig)
            svg = cache[fig_key]
        q_row = {
            "n": idx + 1,
            "fig": svg,
            "items": [],
        }
        level_qs.append(q_row)
        if svg:
            svg_norm = E._fig_key(svg)
            fam = GV.figure_family_plus(svg)
            slot_meta[idx] = {
                "svgKey": svg_norm,
                "family": fam,
                "brief": _describe_figure_brief(fig),
            }
            fam_groups.setdefault(fam, []).append(idx)

    L = {
        "key": "a",
        "title": str((topic_meta or {}).get("title") or ""),
        "figure_sheet": bool(allow_figures),
        "questions": level_qs,
    }
    g75 = E.figure_report(L)
    g76 = GV.variety_report(L)

    cover_indices: set[int] = set()
    variety_indices: set[int] = set()
    reason_codes: list[str] = []
    overused_descs: list[str] = []

    def _add_overused_desc(slot_idx: int) -> None:
        brief = (slot_meta.get(slot_idx) or {}).get("brief", "")
        if brief and brief not in overused_descs:
            overused_descs.append(brief)

    # 1. G75 REUSE (always on, even when figure_sheet=False)
    for cnt, qns in g75.get("reuse") or []:
        if cnt > E.FIG_REUSE_MAX:
            reason_codes.append(f"G75_FIGURE_REUSE:{cnt}_cap_{E.FIG_REUSE_MAX}")
            for qn in qns[E.FIG_REUSE_MAX:]:
                s_idx = int(qn) - 1
                variety_indices.add(s_idx)
                _add_overused_desc(s_idx)

    # 2. G76 DOMINANCE (always on, even when figure_sheet=False)
    allowed_dom = int(g76.get("allowed") or GV.VAR_DOMINANCE_FLOOR)
    drawn_cnt = int(g76.get("drawn") or 0)
    for fam, idxs in fam_groups.items():
        if len(idxs) > allowed_dom:
            reason_codes.append(f"G76_DOMINANCE:{len(idxs)}_of_{drawn_cnt}_cap_{allowed_dom}")
            for s_idx in idxs[allowed_dom:]:
                variety_indices.add(s_idx)
                _add_overused_desc(s_idx)

    # 3. G75 COVER (when allow_figures=True)
    if allow_figures and g75.get("n"):
        n_total = int(g75["n"])
        with_fig = int(g75["with_fig"])
        need_figs = math.ceil(E.FIG_COVER_MIN * n_total)
        if with_fig < need_figs:
            deficit = need_figs - with_fig
            non_fig = sorted(
                [i for i, q in enumerate(accepted) if isinstance(q, dict) and "figure" not in q],
                key=lambda idx: (
                    bool(accepted[idx] and accepted[idx].get("drawingFromWords")),
                    bool(accepted[idx] and accepted[idx].get("star")),
                    idx,
                ),
            )
            for s_idx in non_fig[:deficit]:
                cover_indices.add(s_idx)
            reason_codes.append(f"G75_INSUFFICIENT_FIGURES:{with_fig}_of_{n_total}:need_{need_figs}")

    # 4. G76 SCALE & G75 FAMILIES (when allow_figures=True)
    if allow_figures and drawn_cnt > 0:
        target_objects = max(
            int(g76.get("need") or 0),
            E.FIG_FAMILIES_MIN if drawn_cnt >= E.FIG_FAMILIES_FROM else 0,
        )
        cur_objects = int(g76.get("objects") or 0)
        if cur_objects < target_objects:
            shortfall = target_objects - cur_objects
            if drawn_cnt >= E.FIG_FAMILIES_FROM and int(g75.get("families") or 0) < E.FIG_FAMILIES_MIN:
                reason_codes.append(f"G75_FAMILIES:{g75.get('families')}_of_{E.FIG_FAMILIES_MIN}")
            reason_codes.append(f"G76_SCALE:{cur_objects}_of_{target_objects}_for_{drawn_cnt}_drawn")
            redundant_marked = sum(
                len([idx for idx in idxs if idx in variety_indices])
                for idxs in fam_groups.values()
                if any(idx not in variety_indices for idx in idxs)
            )
            while redundant_marked < shortfall:
                candidates = [
                    [idx for idx in idxs if idx not in variety_indices]
                    for idxs in fam_groups.values()
                ]
                candidates = [rem for rem in candidates if len(rem) >= 2]
                if not candidates:
                    break
                candidates.sort(key=lambda rem: (-len(rem), -rem[-1]))
                pick_idx = candidates[0][-1]
                variety_indices.add(pick_idx)
                _add_overused_desc(pick_idx)
                redundant_marked += 1

    # 5. G76 PART (when allow_figures=True)
    if allow_figures:
        for part_name, qns in GV._parts(L):
            drawn_in_part = [int(qn) - 1 for qn in qns if (int(qn) - 1) in slot_meta]
            objs_in_part = {slot_meta[idx]["family"] for idx in drawn_in_part}
            if len(drawn_in_part) >= GV.VAR_PART_MIN_DRAWN and len(objs_in_part) < GV.VAR_PART_MIN_OBJECTS:
                if not any(idx in variety_indices for idx in drawn_in_part):
                    pick_idx = drawn_in_part[-1]
                    variety_indices.add(pick_idx)
                    _add_overused_desc(pick_idx)
                reason_codes.append(f"G76_PART:{len(drawn_in_part)}_drawn_{len(objs_in_part)}_object")

    replace_indices = sorted(cover_indices | variety_indices)
    return {
        "passed": len(replace_indices) == 0,
        "replaceIndices": replace_indices,
        "coverIndices": sorted(cover_indices),
        "varietyIndices": sorted(variety_indices),
        "reasonCodes": reason_codes,
        "overusedDescriptions": overused_descs,
        "g75": g75,
        "g76": g76,
        "slotMeta": slot_meta,
    }


def _check_task_givens_printed(
    *,
    idx: int,
    compiled_task: dict | None,
    intro: str,
    prompt_he: str,
    math_disp: str,
    compiled_table: dict | None,
    compiled_figure: dict | None,
    drawing_from_words: bool,
    prior_scalars: set[str] | None = None,
) -> str | None:
    """Fail-closed check ensuring shape/figure/table givens used in task exist visibly to the student."""
    if not compiled_task:
        return None
    if compiled_figure is None and not drawing_from_words:
        return None
    tkind = compiled_task.get("kind")
    if tkind == "evaluate":
        raw_exprs = [str(compiled_task.get("expression", ""))]
    elif tkind == "compare":
        raw_exprs = [str(compiled_task.get("left", "")), str(compiled_task.get("right", ""))]
    elif tkind == "solve":
        raw_exprs = [str(compiled_task.get("lhs", "")), str(compiled_task.get("rhs", ""))]
    else:
        return None
    stripped_expr = " ".join(re.sub(r"\^\s*2\b", "", s) for s in raw_exprs)
    expr_nums = _canon_digits(stripped_expr)
    if not expr_nums:
        return None

    visible_text = f"{intro} {prompt_he} {math_disp}"
    printed_nums = _canon_digits(visible_text)
    if compiled_table:
        for cell in [*compiled_table.get("head", []), *[c for row in compiled_table.get("rows", []) for c in row]]:
            printed_nums |= _canon_digits(cell)
        printed_nums.add(str(len(compiled_table.get("rows", []))))
        printed_nums.add(str(len(compiled_table.get("head", []))))

    fig_kind = compiled_figure.get("kind") if isinstance(compiled_figure, dict) else None
    if fig_kind != "shape":
        for pat, digit in _HEB_NUM_WORDS:
            if re.search(pat, f"{intro} {prompt_he}"):
                printed_nums.add(digit)

    if fig_kind == "describe" and isinstance(compiled_figure, dict):
        if prior_scalars:
            printed_nums |= set(prior_scalars)
        try:
            d_nums, struct_consts, _ = _describe_drawn_data_numbers(compiled_figure.get("description", ""))
        except Exception:
            d_nums, struct_consts = set(), {"2", "90", "180", "360"}
        printed_nums |= d_nums
        printed_nums |= struct_consts
    elif drawing_from_words:
        printed_nums |= {"2", "90", "180", "360"}
    elif fig_kind == "coordinate_plane" and isinstance(compiled_figure, dict):
        coords: list[tuple[float, float]] = []
        for pt in compiled_figure.get("points") or []:
            if isinstance(pt, dict) and "x" in pt and "y" in pt:
                coords.append((float(pt["x"]), float(pt["y"])))
            elif isinstance(pt, (list, tuple)) and len(pt) >= 3:
                coords.append((float(pt[1]), float(pt[2])))
        for cx, cy in coords:
            for v in (cx, cy, abs(cx), abs(cy)):
                printed_nums.add(_canon_num_str(v))
        for a_i in range(len(coords)):
            for b_i in range(a_i + 1, len(coords)):
                printed_nums.add(_canon_num_str(abs(coords[a_i][0] - coords[b_i][0])))
                printed_nums.add(_canon_num_str(abs(coords[a_i][1] - coords[b_i][1])))
        for c in compiled_figure.get("curves") or []:
            if isinstance(c, dict):
                for ck in ("a", "b", "c"):
                    cv = c.get(ck)
                    if isinstance(cv, (int, float)):
                        printed_nums.add(_canon_num_str(cv))
                        printed_nums.add(_canon_num_str(abs(cv)))
                        if float(cv).is_integer() and abs(cv) == 0.5:
                            printed_nums.update({"1", "2"})
                        elif cv == 0.5 or cv == -0.5:
                            printed_nums.update({"1", "2"})
        for pair in compiled_figure.get("dashed_segments") or []:
            if isinstance(pair, list) and len(pair) == 2:
                for pt in pair:
                    if isinstance(pt, list) and len(pt) == 2:
                        printed_nums.add(_canon_num_str(abs(pt[0])))
                        printed_nums.add(_canon_num_str(abs(pt[1])))
        if prior_scalars:
            printed_nums |= set(prior_scalars)
        printed_nums.add("0")
        printed_nums.add("2")
        if compiled_figure.get("curves"):
            printed_nums.add("1")
            printed_nums.add("4")

    missing = expr_nums - printed_nums
    if missing and fig_kind == "shape" and isinstance(compiled_figure, dict):
        shape_vals = {_canon_num_str(v) for v in (compiled_figure.get("parameters") or {}).values()}
        if missing == {"2"} and "2" not in shape_vals and re.search(r"(?:/\s*2\b|\*\s*2\b|\b2\s*\*)", stripped_expr) and (expr_nums & printed_nums):
            missing = set()
    elif missing and (drawing_from_words or compiled_table) and missing == {"2"} and re.search(r"(?:/\s*2\b|\*\s*2\b|\b2\s*\*)", stripped_expr):
        missing = set()

    if missing:
        return f"ITEM_{idx}_UNPRINTED_GIVEN_NUMBER"
    return None
_LOCAL_ENGINE_DIR = Path(__file__).resolve().parents[2]
_ENGINE_REPO_DIR = (
    _LOCAL_ENGINE_DIR
    if (_LOCAL_ENGINE_DIR / "general_source.py").is_file()
    else Path("/Users/noamdoron/agy-site/wt-teacher-two-tier-cloud/tools/teacher-generation")
)


def _normalize_figure_rotate(rotate) -> int | None:
    """Normalize integer figure rotation modulo 360 into [-180, 180], preserving values already in range."""
    if isinstance(rotate, bool) or not isinstance(rotate, int):
        return None
    if -180 <= rotate <= 180:
        return int(rotate)
    norm = ((rotate + 180) % 360) - 180
    return 180 if norm == -180 else norm


def _normalize_and_validate_figure(raw_fig: dict) -> tuple[dict | None, list[str]]:
    """Validate geometry figure parameters against engine SHAPES / validate_figure rules and compile to V4."""
    if not isinstance(raw_fig, dict):
        return None, ["INVALID_FIGURE_SPEC"]
    kind = raw_fig.get("kind")
    if kind == "shape":
        shape = str(raw_fig.get("shape", "")).strip()
        if shape not in _SHAPE_PARAMS:
            return None, [f"INVALID_FIGURE_SHAPE:{shape}"]
        expected = _SHAPE_PARAMS[shape]
        params: dict[str, int] = {}
        for k in _ALL_SHAPE_PARAM_KEYS:
            val = raw_fig.get(k)
            if val is not None:
                if isinstance(val, bool) or not isinstance(val, int):
                    return None, [f"INVALID_FIGURE_PARAM_TYPE:{k}"]
                lo = 0 if k == "dx" else 1
                hi = 179 if k == "angle" else 100
                if not (lo <= val <= hi):
                    return None, [f"INVALID_FIGURE_PARAM_BOUNDS:{k}={val}"]
                params[k] = int(val)
        if set(params) != expected:
            return None, [f"INVALID_FIGURE_PARAMS:shape={shape}:expected={sorted(expected)}:got={sorted(params)}"]
        if shape == "triangle":
            a, b, c = params["a"], params["b"], params["c"]
            if max(a, b, c) * 2 >= a + b + c:
                return None, ["INVALID_FIGURE_TRIANGLE_INEQUALITY"]
        names = str(raw_fig.get("names", "")).strip()
        want_n = _SHAPE_VERTEX_COUNT.get(shape, 4)
        if not re.fullmatch(r"[A-Z]{1,12}", names) or len(names) != want_n or len(set(names)) != want_n:
            return None, [f"INVALID_FIGURE_VERTEX_NAMES:expected_len={want_n}:got={names!r}"]
        raw_rotate = raw_fig.get("rotate", 0)
        rotate = _normalize_figure_rotate(raw_rotate)
        if rotate is None:
            return None, [f"INVALID_FIGURE_ROTATE:{raw_rotate!r}"]
        return {
            "kind": "shape",
            "shape": shape,
            "parameters": params,
            "names": names,
            "rotate": int(rotate),
        }, []
    if kind == "coordinate_plane":
        placement = str(raw_fig.get("placement", "wide"))
        if placement not in ("side", "wide"):
            return None, [f"INVALID_COORD_PLACEMENT:{placement}"]
        raw_curves = raw_fig.get("curves")
        has_curves = isinstance(raw_curves, list) and len(raw_curves) > 0
        axis_limit = 12 if has_curves else 10
        span_limit = 20 if has_curves else 16
        xr = raw_fig.get("xr")
        yr = raw_fig.get("yr")
        for axis_name, span in (("xr", xr), ("yr", yr)):
            if not isinstance(span, list) or len(span) != 2 or any(isinstance(v, bool) or not isinstance(v, int) or not (-axis_limit <= v <= axis_limit) for v in span):
                return None, [f"INVALID_COORD_AXIS:{axis_name}"]
            if not (span[0] <= 0 <= span[1]) or not (2 <= span[1] - span[0] <= span_limit):
                return None, [f"INVALID_COORD_WINDOW:{axis_name}"]
        pts = raw_fig.get("points")
        min_pts = 0 if has_curves else 1
        if not isinstance(pts, list) or not (min_pts <= len(pts) <= 8):
            return None, ["INVALID_COORD_POINTS_COUNT"]
        seen_names: set[str] = set()
        seen_coords: set[tuple[int, int]] = set()
        norm_pts: list[dict] = []
        for p in pts:
            if not isinstance(p, dict):
                return None, ["INVALID_COORD_POINT"]
            nm = p.get("name")
            px, py = p.get("x"), p.get("y")
            if not isinstance(nm, str) or not re.fullmatch(r"[A-Z]", nm) or nm in seen_names:
                return None, [f"INVALID_COORD_POINT_NAME:{nm!r}"]
            if isinstance(px, bool) or isinstance(py, bool) or not isinstance(px, int) or not isinstance(py, int):
                return None, ["INVALID_COORD_POINT_TYPE"]
            if not (xr[0] <= px <= xr[1]) or not (yr[0] <= py <= yr[1]):
                return None, [f"INVALID_COORD_POINT_RANGE:{nm}"]
            if (px, py) in seen_coords:
                return None, [f"INVALID_COORD_DUPLICATE_POS:{nm}"]
            seen_names.add(nm)
            seen_coords.add((px, py))
            norm_pts.append({"name": nm, "x": int(px), "y": int(py)})
        segs = raw_fig.get("segments")
        if not isinstance(segs, list) or len(segs) > 10:
            return None, ["INVALID_COORD_SEGMENTS"]
        norm_segs: list[list[str]] = []
        for pair in segs:
            if not isinstance(pair, list) or len(pair) != 2 or pair[0] == pair[1] or any(not isinstance(n, str) or n not in seen_names for n in pair):
                return None, ["INVALID_COORD_SEGMENT_REF"]
            norm_segs.append([str(pair[0]), str(pair[1])])
        norm_curves: list[dict] = []
        if raw_curves is not None:
            if not isinstance(raw_curves, list) or len(raw_curves) > 2:
                return None, ["INVALID_COORD_CURVES_COUNT"]
            x0, x1 = int(xr[0]), int(xr[1])
            y0, y1 = int(yr[0]), int(yr[1])
            for curve in raw_curves:
                if not isinstance(curve, dict):
                    return None, ["INVALID_COORD_CURVE"]
                lbl = curve.get("label")
                if lbl is not None and (not isinstance(lbl, str) or lbl not in ("", "f", "g", "h", "p", "l")):
                    return None, [f"INVALID_COORD_CURVE_LABEL:{lbl!r}"]
                coeffs: dict[str, int | float] = {}
                for k in ("a", "b", "c"):
                    cv = curve.get(k)
                    if isinstance(cv, bool) or not isinstance(cv, (int, float)) or abs(cv) > 24 or round(cv * 4) != cv * 4:
                        return None, [f"INVALID_COORD_CURVE_COEFF:{k}"]
                    coeffs[k] = int(cv) if float(cv).is_integer() else float(cv)
                ca, cb, cc = float(coeffs["a"]), float(coeffs["b"]), float(coeffs["c"])
                in_win = sum(
                    1 for step in range(41)
                    if y0 <= ca * (x0 + (x1 - x0) * step / 40.0) ** 2 + cb * (x0 + (x1 - x0) * step / 40.0) + cc <= y1
                )
                if in_win < 3:
                    return None, ["INVALID_COORD_CURVE_OUTSIDE_WINDOW"]
                c_out = dict(coeffs)
                if lbl:
                    c_out["label"] = lbl
                norm_curves.append(c_out)
            # Every marked point on a curve graph (except origin O(0,0)) must lie accurately on at least one drawn curve.
            for pt in norm_pts:
                if pt["name"] == "O" and pt["x"] == 0 and pt["y"] == 0:
                    continue
                px, py = float(pt["x"]), float(pt["y"])
                if not any(
                    abs(float(c["a"]) * px * px + float(c["b"]) * px + float(c["c"]) - py) < 1e-6
                    for c in norm_curves
                ):
                    return None, [f"INVALID_COORD_POINT_NOT_ON_CURVE:{pt['name']}"]
        norm_dashed: list[list[list[int]]] = []
        raw_dashed = raw_fig.get("dashed_segments")
        if raw_dashed is not None:
            if not isinstance(raw_dashed, list) or len(raw_dashed) > 4:
                return None, ["INVALID_COORD_DASHED"]
            for pair in raw_dashed:
                if not isinstance(pair, list) or len(pair) != 2 or pair[0] == pair[1]:
                    return None, ["INVALID_COORD_DASHED"]
                pts_pair = []
                for pt in pair:
                    if not isinstance(pt, list) or len(pt) != 2 or any(isinstance(v, bool) or not isinstance(v, int) for v in pt):
                        return None, ["INVALID_COORD_DASHED"]
                    if not (xr[0] <= pt[0] <= xr[1]) or not (yr[0] <= pt[1] <= yr[1]):
                        return None, ["INVALID_COORD_DASHED_RANGE"]
                    pts_pair.append([int(pt[0]), int(pt[1])])
                norm_dashed.append(pts_pair)
        out_cp: dict = {
            "kind": "coordinate_plane",
            "xr": [int(xr[0]), int(xr[1])],
            "yr": [int(yr[0]), int(yr[1])],
            "points": norm_pts,
            "segments": norm_segs,
            "placement": placement,
        }
        if norm_curves:
            out_cp["curves"] = norm_curves
        if norm_dashed:
            out_cp["dashed_segments"] = norm_dashed
        if norm_curves or norm_dashed:
            _ensure_middle_skill_on_path()
            svg_cp, resolved_cp = _render_middle_coordinate_plane_with_meta(out_cp)
            if not svg_cp:
                return None, ["INVALID_COORD_LAYOUT"]
            out_cp = resolved_cp
        return out_cp, []
    if kind == "describe":
        desc = raw_fig.get("description")
        if not isinstance(desc, str) or not (2 <= len(desc.strip()) <= 600):
            return None, ["INVALID_DESCRIBE_LENGTH"]
        if re.search(r"[<>$\\]|\[\[|\]\]", desc) or _NIQQUD_EXCEPT_MAQAF_RE.search(desc):
            return None, ["INVALID_DESCRIBE_TEXT"]
        raw_rotate = raw_fig.get("rotate", 0)
        rotate = _normalize_figure_rotate(raw_rotate)
        if rotate is None:
            return None, [f"INVALID_FIGURE_ROTATE:{raw_rotate!r}"]
        seed = raw_fig.get("seed", 0)
        if isinstance(seed, bool) or not isinstance(seed, int) or not (0 <= seed <= 1000):
            return None, [f"INVALID_DESCRIBE_SEED:{seed!r}"]
        placement = str(raw_fig.get("placement", "side"))
        if placement not in ("side", "wide"):
            return None, [f"INVALID_DESCRIBE_PLACEMENT:{placement}"]
        ok_desc, err_desc, resolved_placement, resolved_desc = _salvage_describe_text_and_resolve(
            desc.strip(), seed=int(seed), rotate=int(rotate), placement=placement
        )
        if not ok_desc:
            return None, [err_desc or "DESCRIBE_REFUSED"]
        out_desc: dict = {
            "kind": "describe",
            "description": resolved_desc,
            "rotate": int(rotate),
            "placement": resolved_placement,
        }
        if seed:
            out_desc["seed"] = int(seed)
        return out_desc, []
    return None, ["INVALID_FIGURE_KIND"]


def _check_topic_relevance(question: dict, items: list[dict], *, topic_meta: dict | None, has_table: bool) -> list[str]:
    if not topic_meta:
        return []
    title = str(topic_meta.get("title", ""))
    tid = str(topic_meta.get("id") or topic_meta.get("topicId") or "")
    intro = str(question.get("hebrew_intro", ""))
    combined = " ".join([intro] + [str(it.get("hebrew_prompt", "")) for it in items])
    errs: list[str] = []

    if "חילוק" in title or tid == "ג10":
        q_has_div = False
        for idx, it in enumerate(items, 1):
            t = it.get("task") or {}
            expr = str(t.get("expression", "")) + " " + str(t.get("rhs_expression") or "")
            disp = str(it.get("math_display", ""))
            pr = str(it.get("hebrew_prompt", ""))
            has_eq_missing = ("___" in disp and "=" in disp and any(op in disp for op in ("×", "*", "·", " x ", ":")))
            item_div = bool("/" in expr or ":" in expr or ":" in disp or "÷" in disp or "/" in disp or has_eq_missing or _DIV_KW_RE.search(pr))
            item_mul = bool("*" in expr or any(op in disp for op in ("×", "*", "·", " x ")) or _MUL_CTX_RE.search(pr))
            if item_div:
                q_has_div = True
            if not (item_div or item_mul):
                errs.append(f"ITEM_{idx}_OFF_TOPIC_DIVISION_REQUIRED")
        if not errs and not q_has_div:
            errs.append("OFF_TOPIC_DIVISION_REQUIRED")
        return errs

    if "ממוצע" in title or tid == "ה16":
        if has_table:
            if not ("ממוצע" in combined or any("/" in str((it.get("task") or {}).get("expression", "")) for it in items)):
                errs.append("OFF_TOPIC_AVERAGE_REQUIRED")
        else:
            for idx, it in enumerate(items, 1):
                pr = str(it.get("hebrew_prompt", ""))
                if "ממוצע" not in intro and "ממוצע" not in pr:
                    errs.append(f"ITEM_{idx}_OFF_TOPIC_AVERAGE_REQUIRED")
        return errs

    tid_l = tid.lower()
    if (
        tid in ("g7:equations", "g9m:equations")
        or ("משוואות ממעלה ראשונה" in title and "מילול" not in title)
        or (tid not in _ANALYTIC_GRAPH_TOPIC_IDS and "משוואות" in title and not any(k in title for k in ("ריבועיות", "ממעלה שנייה", "מערכות", "רציונל", "מילול", "שאלות")))
    ):
        for idx, it in enumerate(items, 1):
            if str((it.get("task") or {}).get("kind", "")) != "solve_linear":
                errs.append(f"ITEM_{idx}_OFF_TOPIC_EQUATIONS_REQUIRED")
        return errs

    return []


def _validate_compiled_question_with_engine(
    out_q: dict,
    *,
    grade: int,
    allow_figures: bool,
    topic_meta: dict | None,
) -> list[str]:
    """Run the exact downstream engine per-question expansion + validation before V2 marks a question accepted."""
    scripts_dir = str(Path(__file__).resolve().parent)
    engine_dir = str(_ENGINE_REPO_DIR)
    for p in (engine_dir, scripts_dir):
        if p not in sys.path:
            sys.path.insert(0, p)

    import compact_authoring
    from general_source import GeneralSourceError, validate_question
    from math_tasks import MathTaskError
    from notation_normalizer import normalize_wire_draft

    clean_q = deepcopy(out_q)
    for it in clean_q.get("items", []):
        it.pop("_verifiedAnswer", None)

    coord_only = _is_coordinate_plane_only_topic(topic_meta, allow_figures=allow_figures)
    raw_domain = str((topic_meta or {}).get("domain") or "")
    if coord_only:
        domain = raw_domain or "מספרי"
    else:
        domain = "geometry" if allow_figures else (raw_domain or "operations")
    if domain in ("geometry", "analytic_geometry", "גיאומטרי", "גאומטרי") and not allow_figures:
        domain = "operations"
    tid = str((topic_meta or {}).get("id") or (topic_meta or {}).get("topicId") or "probe")
    is_fractions = domain == "fractions"
    rule_txt = "כלל תרגול." if grade >= 3 else "כְּלַל תִּרְגּוּל."
    single_draft = {
        "version": 4,
        "title": "דף עבודה",
        "rule": rule_txt,
        "sections": [{"title": "חלק א", "conceptIds": [f"{tid}#1"], "questions": [clean_q]}],
    }
    single_scope = {
        "topic": {
            "gradeNumber": grade,
            "topicId": tid,
            "sourceTopicId": tid,
            "sourceTrack": "",
            "domain": domain,
            "skillId": "elementary" if grade <= 6 else "middle",
        },
        "levels": ["b"],
        "selectedConcepts": [{"id": f"{tid}#1"}],
        "curriculum": {"sha256": "v24-per-question"},
    }
    try:
        norm = normalize_wire_draft(single_draft, grade)
        expanded = compact_authoring.expand_source(norm, grade, fraction_notation=is_fractions)
        validate_question(expanded["sections"][0]["questions"][0], grade, single_scope, provider=True, qcount=1, evidence=[], pending=[])
    except GeneralSourceError as exc:
        tag = f"ENGINE_{exc.code}"
        if getattr(exc, "item", None):
            tag += f":item_{exc.item}"
        return [tag]
    except MathTaskError as exc:
        return [f"ENGINE_{exc.code}"]
    except (ValueError, TypeError, KeyError) as exc:
        return [f"ENGINE_SOURCE_SHAPE:{type(exc).__name__}"]
    return []


def _display_side_to_eval_expr(side: str) -> str:
    """Convert schoolbook juxtaposition in a display side (e.g. '2(x + 3)', '2x') to explicit '*' without touching ':'."""
    s = str(side or "").strip()
    if ":" in s:
        raise ValueError("Colon division is not valid middle-school display syntax")
    s = s.replace("−", "-").replace("–", "-").replace("×", "*").replace("·", "*")
    protected: dict[str, str] = {}

    def _prot(m: re.Match) -> str:
        k = f"__FN{len(protected)}__"
        protected[k] = m.group(0)
        return k

    s = re.sub(r"\b(?:sqrt|frac|lcm|gcd)\s*\(", _prot, s)
    s = re.sub(r"(\d+(?:\.\d+)?)\s*([a-zA-Z])(?![a-zA-Z0-9_])", r"\1*\2", s)
    s = re.sub(r"([0-9a-zA-Z)])\s*\(", r"\1*(", s)
    s = re.sub(r"\)\s*([0-9a-zA-Z])", r")*\1", s)
    for k, v in protected.items():
        s = s.replace(k, v)
    return s


def _format_compact_schoolbook_side(side: str) -> str:
    """Format an explicit task side (e.g. '2*(x + 3)', '(2*x + 4) / 2') into compact schoolbook display syntax."""
    s = str(side or "").strip().replace("−", "-").replace("–", "-").replace("×", "*").replace("·", "*").replace("÷", "/")
    s = re.sub(r"(?<=[0-9a-zA-Z)])\s*:\s*(?=[-−]?[0-9a-zA-Z(])", " / ", s)
    s = re.sub(r"(\d+(?:\.\d+)?)\s*\*\s*([a-zA-Z])(?![a-zA-Z])", r"\1\2", s)
    s = re.sub(r"(\d+(?:\.\d+)?|(?<![a-zA-Z])[a-zA-Z]|\))\s*\*\s*\(", r"\1(", s)
    s = re.sub(r"(?<=[0-9a-zA-Z)])\s*\+\s*", " + ", s)
    s = re.sub(r"(?<=[0-9a-zA-Z)])\s*-\s*", " - ", s)
    s = re.sub(r"\s*/\s*", " / ", s)
    return re.sub(r"\s{2,}", " ", s).strip()


def _parse_normalized_middle_equation_display(math_disp: str, grade: int):
    """Normalize [[math_disp]] via the engine's exact pipeline and parse as a 1-unknown equation."""
    if not math_disp:
        return None
    if str(_ENGINE_REPO_DIR) not in sys.path:
        sys.path.insert(0, str(_ENGINE_REPO_DIR))
    import compact_authoring
    import printed_tasks
    import source_normalize
    from notation_normalizer import normalize_rich_string

    try:
        norm_wire = normalize_rich_string(f"[[{math_disp}]]", grade)
        norm_rich, _ = source_normalize.normalize_rich(norm_wire, grade)
        sp_list = compact_authoring.spans(norm_rich, grade)
        if len(sp_list) != 1 or sp_list[0].get("kind") != "formula":
            return None
        notation = str(sp_list[0].get("notation") or "")
        if "___" in notation or notation.count("=") != 1:
            return None
        parsed = printed_tasks._named_equation(notation, grade)
        if not parsed:
            return None
        disp_var, left_ast, right_ast = parsed
        return notation, disp_var, left_ast, right_ast
    except Exception:
        return None


def _ast_with_symbol(node, var_name: str):
    if not isinstance(node, dict):
        return node
    if node.get("type") == "symbol":
        return {"type": "symbol", "name": var_name} if node["name"] == "x" else node
    if node.get("type") == "operation":
        return {**node, "args": [_ast_with_symbol(a, var_name) for a in node["args"]]}
    return node


def _is_already_solved_linear_sides(tl_sym, tr_sym, var_sym) -> bool:
    import sympy as sp

    ls = sp.simplify(tl_sym)
    rs = sp.simplify(tr_sym)
    return bool((ls == var_sym and rs.is_number) or (rs == var_sym and ls.is_number))


def _resolve_middle_solve_linear_item(
    math_disp: str, compiled_task: dict, solved_val, *, grade: int, eval_fn
) -> tuple[bool, str, dict]:
    """Resolve middle-school solve_linear/solve_quadratic display & task against engine normalization."""
    import sympy as sp

    if str(_ENGINE_REPO_DIR) not in sys.path:
        sys.path.insert(0, str(_ENGINE_REPO_DIR))
    import compact_authoring
    import math_tasks

    lhs = str(compiled_task.get("lhs", ""))
    rhs = str(compiled_task.get("rhs", ""))
    var_name = str(compiled_task.get("variable", "x"))
    var_sym = sp.Symbol(var_name)
    tl_sym = eval_fn(lhs)
    tr_sym = eval_fn(rhs)

    if solved_val is not None and _is_already_solved_linear_sides(tl_sym, tr_sym, var_sym):
        parsed = _parse_normalized_middle_equation_display(math_disp, grade)
        if parsed is None:
            return False, math_disp, compiled_task
        notation, disp_var, left_ast, right_ast = parsed
        try:
            solved_disp = math_tasks.validate_and_solve_task(
                {"kind": "solve", "variable": "x", "lhs": left_ast, "rhs": right_ast}
            )
            res_obj = solved_disp.get("result") or {}
            vals = res_obj.get("values") or []
            if res_obj.get("classification") != "finite" or len(vals) != 1:
                return False, math_disp, compiled_task
            disp_sol = math_tasks.Compiler().compile(vals[0]).expr
            if sp.simplify(disp_sol - solved_val) != 0:
                return False, math_disp, compiled_task
        except Exception:
            return False, math_disp, compiled_task
        task_var = disp_var if disp_var in ("x", "y", "a", "b") else "x"
        new_task = {
            "kind": "solve",
            "variable": task_var,
            "lhs": _ast_with_symbol(left_ast, task_var),
            "rhs": _ast_with_symbol(right_ast, task_var),
        }
        return True, math_disp, new_task

    parsed = _parse_normalized_middle_equation_display(math_disp, grade)
    if parsed is not None:
        _notation, disp_var, left_ast, right_ast = parsed
        if disp_var == var_name:
            try:
                comp = math_tasks.Compiler()
                dl_sym = comp.compile(left_ast).expr.subs(math_tasks.SYMBOLS["x"], var_sym)
                dr_sym = comp.compile(right_ast).expr.subs(math_tasks.SYMBOLS["x"], var_sym)
                same_dir = sp.simplify(dl_sym - tl_sym) == 0 and sp.simplify(dr_sym - tr_sym) == 0
                swap_dir = sp.simplify(dl_sym - tr_sym) == 0 and sp.simplify(dr_sym - tl_sym) == 0
                if same_dir or swap_dir:
                    return True, math_disp, compiled_task
            except Exception:
                pass

    cand = f"{_format_compact_schoolbook_side(lhs)} = {_format_compact_schoolbook_side(rhs)}"
    try:
        compact_authoring.display_parts(cand, grade)
        return True, cand, compiled_task
    except Exception:
        return True, f"{lhs} = {rhs}", compiled_task


def _resolve_middle_solve_linear_display(math_disp: str, lhs: str, rhs: str, *, grade: int, eval_fn) -> str:
    """Backward-compatible wrapper around _resolve_middle_solve_linear_item returning resolved display string."""
    import sympy as sp

    lhs_s, rhs_s = str(lhs).strip(), str(rhs).strip()
    eq_diff = eval_fn(f"({lhs_s}) - ({rhs_s})")
    vars_free = sorted(eq_diff.free_symbols, key=lambda s: s.name)
    if len(vars_free) == 1:
        sols = sp.solve(eq_diff, vars_free[0])
        if len(sols) == 1:
            ok_sl, resolved_disp, _ = _resolve_middle_solve_linear_item(
                math_disp,
                {"kind": "solve", "variable": vars_free[0].name, "lhs": lhs_s, "rhs": rhs_s},
                sols[0],
                grade=grade,
                eval_fn=eval_fn,
            )
            if ok_sl:
                return resolved_disp
            raise ValueError("ENGINE_PRINTED_TASK_MISMATCH")
    if str(_ENGINE_REPO_DIR) not in sys.path:
        sys.path.insert(0, str(_ENGINE_REPO_DIR))
    import compact_authoring

    cand = f"{_format_compact_schoolbook_side(lhs_s)} = {_format_compact_schoolbook_side(rhs_s)}"
    try:
        compact_authoring.display_parts(cand, grade)
        return cand
    except Exception:
        return f"{lhs_s} = {rhs_s}"


def validate_v2_question_and_compile_to_v4(
    question: dict,
    *,
    grade: int,
    eval_fn,
    schema_version: str = "worksheet-cloud-pdf/v2",
    allow_figures: bool = False,
    topic_meta: dict | None = None,
) -> tuple[bool, dict | None, list[str]]:
    """Validate ONE structured v2/v2.3 question independently, run per-question engine checks, and compile to V4."""
    # Section ג (V2.4): always enforce digit preference in stories regardless of model's schema_version field.
    strict_words = True
    _ = schema_version
    errors: list[str] = []
    is_analytic = bool(isinstance(topic_meta, dict) and str(topic_meta.get("topicId") or topic_meta.get("id") or "") in _ANALYTIC_GRAPH_TOPIC_IDS)
    raw_intro = _normalize_prefix_hyphen(_normalize_middle_house_spelling(str(question.get("hebrew_intro", "")).strip(), grade))
    if is_analytic:
        intro, intro_check = _prepare_analytic_prose(raw_intro, grade)
    else:
        intro, intro_check = raw_intro, raw_intro
    errors.extend(_check_prose_clean(intro_check, strict_word_numbers=strict_words))
    errors.extend(_check_middle_glossary_forbidden(intro, grade))

    items = question.get("items")
    min_items = 5 if grade <= 2 else 3
    if not isinstance(items, list) or len(items) < min_items:
        return False, None, ["TOO_FEW_ITEMS"]

    # Validate figure & drawing_from_words domain rules + exact engine parameter contract (Noam's rule + Decision A1 + א2)
    coordinate_plane_only = _is_coordinate_plane_only_topic(topic_meta, allow_figures=allow_figures)
    raw_fig = question.get("figure")
    raw_drawing_from_words = bool(question.get("drawing_from_words", False))
    compiled_figure = None
    if raw_fig is not None or raw_drawing_from_words:
        if not allow_figures:
            errors.append("FORBIDDEN_FIGURE_DOMAIN")
        elif raw_fig is not None:
            compiled_figure, fig_errs = _normalize_and_validate_figure(raw_fig)
            if fig_errs:
                errors.extend(fig_errs)
            elif coordinate_plane_only and compiled_figure.get("kind") != "coordinate_plane":
                errors.append("FORBIDDEN_NON_COORD_FIGURE")
            elif raw_drawing_from_words:
                errors.append("DRAWING_FROM_WORDS_WITH_FIGURE")

    # Validate table presence & rectangularity when referenced in prose
    tbl = question.get("table")
    combined_prose = intro + " " + " ".join(str(it.get("hebrew_prompt", "")) for it in items)
    drawing_from_words = bool(raw_drawing_from_words and _DRAWING_INSTRUCTION_RE.search(combined_prose))
    if _TABLE_REF_RE.search(combined_prose) and not isinstance(tbl, dict):
        errors.append("MISSING_REFERENCED_TABLE")
    compiled_table = None
    if isinstance(tbl, dict):
        head = tbl.get("head")
        rows = tbl.get("rows")
        if (
            not isinstance(head, list)
            or not isinstance(rows, list)
            or not (2 <= len(head) <= 6)
            or not (1 <= len(rows) <= 12)
            or any(not isinstance(r, list) or len(r) != len(head) for r in rows)
        ):
            errors.append("INVALID_TABLE_SHAPE")
        else:
            compiled_table = {
                "head": [_normalize_prefix_hyphen(_normalize_middle_house_spelling(str(c), grade)) for c in head],
                "rows": [[_normalize_prefix_hyphen(_normalize_middle_house_spelling(str(c), grade)) for c in r] for r in rows],
            }
            for cell_txt in [*compiled_table["head"], *[c for row in compiled_table["rows"] for c in row]]:
                errors.extend(_check_middle_glossary_forbidden(cell_txt, grade))

    # Question-level & per-item topic relevance gate (ב)
    topic_errs = _check_topic_relevance(question, items, topic_meta=topic_meta, has_table=(compiled_table is not None))
    if topic_errs:
        errors.extend(topic_errs)

    compiled_items = []
    q_prior_scalars: set[str] = set()
    for idx, it in enumerate(items, 1):
        raw_prompt_he = _normalize_prefix_hyphen(_normalize_middle_house_spelling(str(it.get("hebrew_prompt", "")).strip(), grade))
        if is_analytic:
            prompt_he, prompt_check = _prepare_analytic_prose(raw_prompt_he, grade)
        else:
            prompt_he, prompt_check = raw_prompt_he, raw_prompt_he
        math_disp = str(it.get("math_display", "")).strip()
        task = it.get("task") or {}
        kind = str(task.get("kind", "evaluate")).strip()
        expr = _insert_implicit_multiplication(str(task.get("expression", "")).strip())
        rhs_expr = _insert_implicit_multiplication(str(task.get("rhs_expression") or "").strip())
        fig_op = task.get("figure_operation")
        fig_pt = task.get("figure_point")
        unit = _normalize_prefix_hyphen(str(task.get("unit", "")).strip())

        prose_errs = _check_prose_clean(prompt_check, strict_word_numbers=strict_words)
        prose_errs.extend(_check_middle_glossary_forbidden(prompt_he, grade))
        if prose_errs:
            errors.extend(f"ITEM_{idx}_{c}" for c in prose_errs)
            continue
        if math_disp and re.search(r"[\u0590-\u05ff;?]", math_disp):
            errors.append(f"ITEM_{idx}_INVALID_MATH_DISPLAY")
            continue
        disp_no_fn = re.sub(r"\b(?:frac|lcm|gcd)\b", "", math_disp)
        if grade <= 6 and (
            re.search(r"[a-wyzA-Z]", disp_no_fn)
            or re.search(r"(?:^|[=+\-−*/:×·(\s])x\s*[=+\-−/:×·*]|[=+\-−/:×·*]\s*x(?:\s|$|[=+\-−*/:×·)])", disp_no_fn)
        ):
            # Forbid Latin variables (like 'x × 4 = 28' -> must use '___') in elementary math_display (preserving '6 x 4')
            errors.append(f"ITEM_{idx}_ELEMENTARY_VARIABLE_FORBIDDEN")
            continue
        if grade <= 6:
            if kind == "solve_linear":
                errors.append(f"ITEM_{idx}_ELEMENTARY_SOLVE_USE_EVALUATE")
                continue
            expr_no_fn = re.sub(r"\b(?:frac|sqrt|lcm|gcd)\b", "", expr)
            rhs_no_fn = re.sub(r"\b(?:frac|sqrt|lcm|gcd)\b", "", rhs_expr)
            if re.search(r"[A-Za-z]", expr_no_fn) or re.search(r"[A-Za-z]", rhs_no_fn):
                errors.append(f"ITEM_{idx}_ELEMENTARY_VARIABLE_IN_TASK")
                continue
        if kind != "figure_measure" and not expr:
            errors.append(f"ITEM_{idx}_EMPTY_TASK")
            continue

        # Prose-vs-task-kind alignment
        if _COMPARE_PROSE_RE.search(prompt_he) and kind != "compare":
            errors.append(f"ITEM_{idx}_PROSE_TASK_KIND_MISMATCH:expected_compare")
            continue

        solved_val = None
        compiled_task: dict | None = None
        compiled_answer: dict | None = None
        try:
            if kind == "figure_measure":
                if compiled_figure is None or not fig_op:
                    errors.append(f"ITEM_{idx}_FIGURE_MEASURE_MISSING_FIGURE")
                    continue
                if compiled_figure.get("kind") == "describe":
                    errors.append(f"ITEM_{idx}_DESCRIBE_USE_EVALUATE")
                    continue
                if (
                    compiled_figure.get("kind") == "coordinate_plane"
                    and str(fig_op) in ("x_coordinate", "y_coordinate", "coordinates", "quadrant", "distance_x_axis", "distance_y_axis")
                    and not (isinstance(fig_pt, str) and fig_pt.strip())
                ):
                    errors.append(f"ITEM_{idx}_COORD_POINT_REQUIRED")
                    continue
                from general_geometry import solve_figure_task

                pt_clean = str(fig_pt).strip() if isinstance(fig_pt, str) and fig_pt.strip() else None
                fig_res = solve_figure_task(compiled_figure, str(fig_op), pt_clean)
                res_obj = fig_res.get("result") or {}
                rtype = res_obj.get("type")
                if rtype == "coordinate_pair":
                    rx = (res_obj.get("x") or {}).get("numerator", 0)
                    ry = (res_obj.get("y") or {}).get("numerator", 0)
                    solved_val = f"({rx}, {ry})"
                elif rtype == "text":
                    solved_val = str(res_obj.get("text") or "")
                else:
                    res_val = res_obj.get("value") or {}
                    solved_val = res_val.get("numerator", 0)
                ans_obj: dict = {"kind": "figure", "operation": str(fig_op), "unit": unit}
                if pt_clean:
                    ans_obj["point"] = pt_clean
                compiled_answer = ans_obj
            elif kind == "evaluate":
                if re.fullmatch(r"[-+]?\d+(?:\.\d+)?", expr):
                    errors.append(f"ITEM_{idx}_ANSWER_LEAK_CONSTANT_EXPR")
                    continue
                solved_val = eval_fn(expr)
                if solved_val.is_number and grade <= 6 and float(solved_val.evalf()) < 0:
                    errors.append(f"ITEM_{idx}_GRADE_NEGATIVE_ANSWER_FORBIDDEN")
                    continue
                compiled_task = {"kind": "evaluate", "expression": expr}
            elif kind == "compare":
                if not rhs_expr:
                    errors.append(f"ITEM_{idx}_COMPARE_MISSING_RHS")
                    continue
                _lval = eval_fn(expr)
                _rval = eval_fn(rhs_expr)
                if math_disp:
                    l_nums = re.findall(r"\d+(?:\.\d+)?", expr)
                    r_nums = re.findall(r"\d+(?:\.\d+)?", rhs_expr)
                    d_nums = re.findall(r"\d+(?:\.\d+)?", math_disp)
                    has_sep = ("___" in math_disp) or ("לבין" in math_disp)
                    has_both_nums = bool(l_nums and r_nums and set(l_nums).issubset(set(d_nums)) and set(r_nums).issubset(set(d_nums)) and len(d_nums) >= len(l_nums) + len(r_nums))
                    if not has_sep and not has_both_nums:
                        errors.append(f"ITEM_{idx}_COMPARE_MISSING_SECOND_SIDE")
                        continue
                compiled_task = {"kind": "compare", "left": expr, "right": rhs_expr}
            elif kind == "solve_linear":
                lhs, rhs = expr, rhs_expr
                if not rhs and "=" in lhs:
                    lhs, rhs = [p.strip() for p in lhs.split("=", 1)]
                if not lhs or not rhs or "?" in lhs or "?" in rhs:
                    errors.append(f"ITEM_{idx}_SOLVE_MISSING_SIDES")
                    continue
                import sympy as sp

                eq_diff = eval_fn(f"({lhs}) - ({rhs})")
                vars_free = sorted(eq_diff.free_symbols, key=lambda s: s.name)
                if len(vars_free) != 1:
                    errors.append(f"ITEM_{idx}_SOLVE_REQUIRES_ONE_VAR")
                    continue
                if sp.degree(sp.Poly(sp.together(eq_diff).as_numer_denom()[0], vars_free[0])) != 1:
                    errors.append(f"ITEM_{idx}_SOLVE_NOT_UNIQUE_LINEAR")
                    continue
                sols = sp.solve(eq_diff, vars_free[0])
                if len(sols) != 1:
                    errors.append(f"ITEM_{idx}_SOLVE_NOT_UNIQUE_LINEAR")
                    continue
                solved_val = sols[0]
                compiled_task = {"kind": "solve", "variable": vars_free[0].name, "lhs": lhs, "rhs": rhs}
            elif kind == "solve_quadratic":
                if grade < 9:
                    errors.append(f"ITEM_{idx}_QUADRATIC_FORBIDDEN_BELOW_GRADE_9")
                    continue
                lhs, rhs = expr, rhs_expr
                if not rhs and "=" in lhs:
                    lhs, rhs = [p.strip() for p in lhs.split("=", 1)]
                if not lhs or not rhs or "?" in lhs or "?" in rhs:
                    errors.append(f"ITEM_{idx}_SOLVE_MISSING_SIDES")
                    continue
                import sympy as sp

                eq_diff = eval_fn(f"({lhs}) - ({rhs})")
                vars_free = sorted(eq_diff.free_symbols, key=lambda s: s.name)
                if len(vars_free) != 1:
                    errors.append(f"ITEM_{idx}_SOLVE_REQUIRES_ONE_VAR")
                    continue
                deg = sp.degree(sp.Poly(sp.together(eq_diff).as_numer_denom()[0], vars_free[0]))
                if deg not in (1, 2):
                    errors.append(f"ITEM_{idx}_SOLVE_NOT_QUADRATIC")
                    continue
                real_sols = [s for s in sp.solve(eq_diff, vars_free[0]) if s.is_real is True]
                if not real_sols or len(real_sols) > 2:
                    errors.append(f"ITEM_{idx}_SOLVE_NO_REAL_ROOTS")
                    continue
                solved_val = real_sols[0] if len(real_sols) == 1 else None
                compiled_task = {"kind": "solve", "variable": vars_free[0].name, "lhs": lhs, "rhs": rhs}
            else:
                errors.append(f"ITEM_{idx}_UNKNOWN_TASK_KIND:{kind}")
                continue
        except ValueError as exc:
            err_tag = str(exc)
            if "USE_SQRT_NOT_FRACTIONAL_POWER" in err_tag:
                errors.append(f"ITEM_{idx}_USE_SQRT_NOT_FRACTIONAL_POWER")
            else:
                errors.append(f"ITEM_{idx}_MATH_UNSOLVABLE")
            continue
        except Exception:
            errors.append(f"ITEM_{idx}_MATH_UNSOLVABLE")
            continue

        # Reject answer value leaked directly inside Hebrew prose
        if solved_val is not None:
            sol_str = str(solved_val).strip()
            if sol_str and re.search(rf"(?:=\s*{re.escape(sol_str)}|(?:התשובה היא|שווה ל[־ ]?)\s*{re.escape(sol_str)})\b", prompt_he):
                errors.append(f"ITEM_{idx}_ANSWER_IN_HEBREW_PROSE")
                continue

        # Fail-closed anti-answer-leak in math_display: allow math_display to mirror task.expression
        # ONLY for short bare drill directives (plural/singular, ending '.', ':', or bare; 0 digits; 0 '?')
        if kind == "evaluate" and math_disp:
            looks_contextual = not bool(_BARE_CALC_ALLOWLIST_RE.match(prompt_he))
            if looks_contextual:
                disp_norm = _norm_math_sig(math_disp)
                expr_norm = _norm_math_sig(expr)
                same_expr = disp_norm == expr_norm
                same_val = False
                if not same_expr and not re.search(r"[=<>___?;]", math_disp):
                    try:
                        same_val = eval_fn(disp_norm) == solved_val
                    except Exception:
                        same_val = False
                if same_expr or same_val:
                    # On figure / table / drawing_from_words contextual items, the prose/figure already states the
                    # problem; strip the redundant formula from math_display instead of dropping the question.
                    is_legacy_pythagoras_replay = (
                        isinstance(topic_meta, dict)
                        and str(topic_meta.get("topicId") or "").startswith("g8:pythagoras")
                        and os.environ.get("TEACHER_PARALLEL_AUTHOR") != "1"
                    )
                    if (
                        not is_legacy_pythagoras_replay
                        and (compiled_figure is not None or raw_drawing_from_words or compiled_table is not None)
                        and not re.search(r"[=<>?;]|___", math_disp)
                    ):
                        math_disp = ""
                    else:
                        errors.append(f"ITEM_{idx}_PRINTED_ANSWER_LEAK_IN_MATH_DISPLAY")
                        continue

            disp_nums = re.findall(r"\d+(?:\.\d+)?", math_disp)
            expr_nums = re.findall(r"\d+(?:\.\d+)?", expr)
            if disp_nums and expr_nums:
                prose_nums = set(re.findall(r"\d+(?:\.\d+)?", f"{intro} {prompt_he}"))
                visible_nums = set(disp_nums) | prose_nums
                missing_in_expr = set(disp_nums) - set(expr_nums)
                extra_in_expr = set(expr_nums) - visible_nums
                # Allow mean division denominator matching the list length (e.g. "4, 6" -> "(4+6)/2")
                if extra_in_expr == {str(len(disp_nums))} and set(disp_nums).issubset(set(expr_nums)):
                    extra_in_expr = set()
                if missing_in_expr or extra_in_expr:
                    errors.append(f"ITEM_{idx}_PROSE_TASK_OPERAND_MISMATCH")
                    continue

        use_describe_prior = bool(compiled_figure and compiled_figure.get("kind") == "describe")
        givens_err = _check_task_givens_printed(
            idx=idx,
            compiled_task=compiled_task,
            intro=intro,
            prompt_he=prompt_he,
            math_disp=math_disp,
            compiled_table=compiled_table,
            compiled_figure=compiled_figure,
            drawing_from_words=raw_drawing_from_words,
            prior_scalars=q_prior_scalars if use_describe_prior else None,
        )
        if givens_err:
            errors.append(givens_err)
            continue
        if solved_val is not None and getattr(solved_val, "is_number", False):
            try:
                q_prior_scalars.add(_canon_num_str(float(solved_val.evalf())))
            except Exception:
                pass

        if kind in ("solve_linear", "solve_quadratic") and grade >= 7 and math_disp and compiled_task:
            ok_sl, math_disp, compiled_task = _resolve_middle_solve_linear_item(
                math_disp, compiled_task, solved_val, grade=grade, eval_fn=eval_fn
            )
            if not ok_sl:
                if "ENGINE_PRINTED_TASK_MISMATCH" not in errors:
                    errors.append("ENGINE_PRINTED_TASK_MISMATCH")
                continue

        if math_disp and re.fullmatch(r"(?:\d+(?:\.\d+)?|___)(?:\s*,\s*(?:\d+(?:\.\d+)?|___)){1,12}", math_disp):
            rendered_disp = ", ".join(f"[[{part.strip()}]]" for part in math_disp.split(","))
            suppress_dir = bool(_BARE_REDUNDANT_DIRECTIVE_RE.match(prompt_he) and _INTRO_DIRECTIVE_RE.search(intro))
            full_prompt = rendered_disp if suppress_dir else f"{prompt_he} {rendered_disp}"
        elif math_disp:
            suppress_dir = bool(_BARE_REDUNDANT_DIRECTIVE_RE.match(prompt_he) and _INTRO_DIRECTIVE_RE.search(intro))
            full_prompt = f"[[{math_disp}]]" if suppress_dir else f"{prompt_he} [[{math_disp}]]"
        else:
            full_prompt = prompt_he
        compiled_items.append(
            {
                "prompt": full_prompt,
                "answer": compiled_answer or {"kind": "computed", "task": compiled_task, "unit": unit},
                "_verifiedAnswer": str(solved_val) if solved_val is not None else kind,
            }
        )

    if errors:
        return False, None, errors
    out_q: dict = {
        "intro": intro,
        "star": bool(question.get("is_challenge", False)),
        "items": compiled_items,
    }
    if compiled_table is not None:
        out_q["table"] = compiled_table
    if compiled_figure is not None:
        out_q["figure"] = compiled_figure
    if drawing_from_words:
        out_q["drawingFromWords"] = True
    engine_errs = _validate_compiled_question_with_engine(
        out_q, grade=grade, allow_figures=allow_figures, topic_meta=topic_meta
    )
    if engine_errs:
        return False, None, engine_errs
    return True, out_q, []


def _topic_requires_integer_answers(grade: int, topic_meta: dict | None) -> bool:
    """Return True for elementary non-fraction/decimal/remainder/pi topics whose final answers should be whole integers."""
    if grade > 6 or not isinstance(topic_meta, dict):
        return False
    tid = str(topic_meta.get("topicId") or topic_meta.get("id") or "").strip()
    if tid:
        cat_info = _topic_meta_for_lesson({"topicId": tid})
        if cat_info["domain"]:
            return not bool(cat_info["is_frac_or_dec"])
    dom = str(topic_meta.get("domain") or "").strip()
    concepts_txt = " ".join(str(c) for c in (topic_meta.get("allowedConcepts") or []))
    combined = f"{topic_meta.get('title', '')} {concepts_txt}"
    is_frac = dom in ("fractions", "decimals") or any(
        tok in combined for tok in ("שבר", "עשרונ", "אחוז", "שארית", "3.14", "פאי")
    )
    return not is_frac


def _question_non_integer_answers(comp_q: dict, eval_fn) -> list[str]:
    """Return stringified non-whole evaluated answers in a compiled V4 question."""
    non_int: list[str] = []
    for it in comp_q.get("items", []):
        ans = it.get("answer") or {}
        if ans.get("kind") != "computed":
            continue
        task = ans.get("task") or {}
        if task.get("kind") != "evaluate":
            continue
        try:
            val = eval_fn(str(task.get("expression", "")))
        except Exception:
            continue
        is_whole = isinstance(val, int) and not isinstance(val, bool)
        if not is_whole:
            if getattr(val, "is_integer", False) is True:
                is_whole = True
            elif isinstance(val, float) and val.is_integer():
                is_whole = True
            elif getattr(val, "is_Float", False) and float(val).is_integer():
                is_whole = True
        if not is_whole:
            non_int.append(str(val))
    return non_int


_FIGURE_REFUSAL_PREFIXES = (
    "DESCRIBE_REFUSED",
    "INVALID_FIGURE",
    "INVALID_DESCRIBE",
    "INVALID_COORD",
    "G75_REPAIR_STILL_MISSING_FIGURE",
    "ENGINE_SOURCE_FIGURE",
)


def _analytic_graph_bank(tid: str) -> list[dict]:
    """Verified diverse coordinate_plane + curves bank for Condition 3 safety net."""
    if tid not in _ANALYTIC_GRAPH_TOPIC_IDS:
        return []
    _ensure_middle_skill_on_path()
    is_parab_line = tid == "g9r:system_degree_2"
    is_func_props = tid == "g9r:function_properties"
    is_parab_only = tid in ("g9r:quad_func_and_eq", "g9m:quad_partial", "g9r:quad_inequalities")
    specs_pl = [
        ((-2, 6), (-2, 6), 1, -4, 3, 0, 1, -1, [(1, 0, "A"), (4, 3, "B"), (2, -1, "V")], "y = x^2 - 4x + 3", "y = x - 1", [[2, -2], [2, 6]]),
        ((-4, 4), (-5, 6), -1, 0, 4, 0, 1, 2, [(-2, 0, "A"), (1, 3, "B"), (0, 4, "V")], "y = -x^2 + 4", "y = x + 2", None),
        ((-4, 5), (-3, 7), 1, -2, -3, 0, 1, 1, [(-1, 0, "A"), (4, 5, "B"), (1, -4, "V")], "y = x^2 - 2x - 3", "y = x + 1", [[1, -3], [1, 7]]),
        ((-3, 5), (-4, 6), 1, -2, -1, 0, -1, 5, [(-2, 7, "A"), (3, 2, "B"), (1, -2, "V")], "y = x^2 - 2x - 1", "y = -x + 5", None),
        ((-5, 3), (-3, 7), -1, -2, 3, 0, -1, 1, [(-2, 3, "A"), (1, 0, "B"), (-1, 4, "V")], "y = -x^2 - 2x + 3", "y = -x + 1", None),
        ((-4, 4), (-3, 7), 1, 0, -2, 0, 1, 0, [(-1, -1, "A"), (2, 2, "B"), (0, -2, "V")], "y = x^2 - 2", "y = x", None),
        ((-2, 6), (-4, 6), -1, 4, 0, 0, 1, 0, [(0, 0, "A"), (3, 3, "B"), (2, 4, "V")], "y = -x^2 + 4x", "y = x", [[2, -4], [2, 6]]),
        ((-3, 5), (-2, 7), 1, -2, 0, 0, 2, -3, [(1, -1, "A"), (3, 3, "B")], "y = x^2 - 2x", "y = 2x - 3", None),
    ]
    specs_p = [
        ((-2, 6), (-3, 5), 1, -4, 3, [(1, 0, "A"), (3, 0, "B"), (2, -1, "V")], "y = x^2 - 4x + 3", [[2, -3], [2, 5]]),
        ((-4, 4), (-3, 6), -1, 0, 4, [(-2, 0, "A"), (2, 0, "B"), (0, 4, "V")], "y = -x^2 + 4", None),
        ((-4, 4), (-4, 5), 1, 0, -4, [(-2, 0, "A"), (2, 0, "B"), (0, -4, "V")], "y = x^2 - 4", None),
        ((-3, 5), (-5, 5), 1, -2, -3, [(-1, 0, "A"), (3, 0, "B"), (1, -4, "V")], "y = x^2 - 2x - 3", [[1, -5], [1, 5]]),
        ((-5, 3), (-3, 6), -1, -2, 3, [(-3, 0, "A"), (1, 0, "B"), (-1, 4, "V")], "y = -x^2 - 2x + 3", [[-1, -3], [-1, 6]]),
        ((-1, 7), (-3, 6), -1, 6, -5, [(1, 0, "A"), (5, 0, "B"), (3, 4, "V")], "y = -x^2 + 6x - 5", [[3, -3], [3, 6]]),
        ((-6, 2), (-3, 6), 1, 4, 0, [(-4, 0, "A"), (0, 0, "B"), (-2, -4, "V")], "y = x^2 + 4x", [[-2, -3], [-2, 6]]),
        ((-2, 6), (-2, 7), 1, -4, 0, [(0, 0, "A"), (4, 0, "B"), (2, -4, "V")], "y = x^2 - 4x", None),
    ]
    specs_l = [
        ((-4, 4), (-4, 5), 2, -2, -1, 4, [(1, 0, "A"), (4, 0, "B"), (2, 2, "P")], "y = 2x - 2", "y = -x + 4"),
        ((-4, 4), (-3, 6), 1, 1, -1, 5, [(2, 3, "P"), (0, 1, "A"), (0, 5, "B")], "y = x + 1", "y = -x + 5"),
        ((-3, 5), (-4, 5), 1, -1, -2, 5, [(2, 1, "P"), (1, 0, "A")], "y = x - 1", "y = -2x + 5"),
        ((-5, 3), (-3, 6), 1, 4, -1, 0, [(-2, 2, "P"), (0, 4, "A")], "y = x + 4", "y = -x"),
        ((-3, 5), (-3, 6), 2, -4, 1, -1, [(3, 2, "P"), (2, 0, "A"), (1, 0, "B")], "y = 2x - 4", "y = x - 1"),
        ((-4, 4), (-4, 6), 1, 2, -2, 2, [(0, 2, "P"), (-2, 0, "A"), (1, 0, "B")], "y = x + 2", "y = -2x + 2"),
    ]
    out: list[dict] = []
    if is_parab_line:
        for idx, (xr, yr, a, b, c, ma, mb, mc, pts, eq1, eq2, dseg) in enumerate(specs_pl):
            fig = {
                "kind": "coordinate_plane",
                "xr": list(xr),
                "yr": list(yr),
                "points": [{"name": nm, "x": px, "y": py} for px, py, nm in pts],
                "segments": [],
                "curves": [{"a": a, "b": b, "c": c, "label": "f"}, {"a": ma, "b": mb, "c": mc, "label": "g"}],
                "placement": "wide" if idx % 3 != 0 else "side",
            }
            if dseg:
                fig["dashed_segments"] = [dseg]
            svg, resolved_fig = _render_middle_coordinate_plane_with_meta(fig)
            if not svg:
                continue
            p0, p1 = pts[0], pts[1]
            expr1 = eq1.split("=", 1)[1].strip().replace("^", "^")
            expr2 = eq2.split("=", 1)[1].strip()
            out.append({
                "intro": f"בסרטוט מתוארים גרף הפרבולה [[{eq1}]] והישר [[{eq2}]], הנחתכים בנקודות [[{p0[2]}]] ו־[[{p1[2]}]].",
                "star": idx >= len(specs_pl) - 2,
                "figure": resolved_fig,
                "items": [
                    {"prompt": "מצאו את שיעורי ה־[[x]] של נקודות החיתוך.", "answer": {"kind": "computed", "task": {"kind": "solve", "variable": "x", "lhs": _insert_implicit_multiplication(expr1), "rhs": _insert_implicit_multiplication(expr2)}, "unit": ""}},
                    {"prompt": f"חשבו את שיעור ה־[[y]] של הנקודה [[{p0[2]}]].", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": _insert_implicit_multiplication(expr2.replace("x", f"({p0[0]})"))}, "unit": ""}},
                    {"prompt": f"חשבו את שיעור ה־[[y]] של הנקודה [[{p1[2]}]].", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": _insert_implicit_multiplication(expr2.replace("x", f"({p1[0]})"))}, "unit": ""}},
                ],
            })
    elif is_func_props:
        specs_fp = [
            ((-2, 6), (-3, 5), [{"a": 1, "b": -4, "c": 3, "label": "f"}], [(1, 0, "A"), (3, 0, "B"), (0, 3, "C"), (2, -1, "V")], [[2, -3], [2, 5]],
             "בסרטוט מתוארת הפרבולה [[f(x) = x^2 - 4x + 3]], החותכת את ציר ה־[[x]] בנקודות [[A]] ו־[[B]], את ציר ה־[[y]] בנקודה [[C]], וקדקודה הוא [[V]].",
             [
                 {"prompt": "מצאו את שיעורי ה־[[x]] של נקודות החיתוך עם ציר ה־[[x]].", "answer": {"kind": "computed", "task": {"kind": "solve", "variable": "x", "lhs": "x^2 - 4*x + 3", "rhs": "0"}, "unit": ""}},
                 {"prompt": "מהו שיעור ה־[[y]] של נקודת החיתוך [[C]] עם ציר ה־[[y]]?", "answer": {"kind": "figure", "operation": "y_coordinate", "point": "C", "unit": ""}},
                 {"prompt": "השוו בין ערכי הפונקציה: [[f(1) ___ f(2)]]", "answer": {"kind": "computed", "task": {"kind": "compare", "left": "1^2 - 4*1 + 3", "right": "2^2 - 4*2 + 3"}, "unit": ""}},
             ], False),
            ((-4, 4), (-5, 5), [{"a": 1, "b": 0, "c": -4, "label": "f"}, {"a": 1, "b": 0, "c": -1, "label": "g"}], [(0, -4, "V"), (0, -1, "W"), (2, 0, "A")], None,
             "בסרטוט מתוארת הפרבולה [[f(x) = x^2 - 4]] והפרבולה [[g(x) = x^2 - 1]] המתקבלת מהזזה אנכית של [[f]].",
             [
                 {"prompt": "מהו שיעור ה־[[y]] של קדקוד הפרבולה [[V]]?", "answer": {"kind": "figure", "operation": "y_coordinate", "point": "V", "unit": ""}},
                 {"prompt": "בכמה יחידות הוזזה הפרבולה [[f]] כלפי מעלה כדי לקבל את [[g]]?", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": "(-1) - (-4)"}, "unit": "יחידות"}},
                 {"prompt": "חשבו את [[g(2)]].", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": "2^2 - 1"}, "unit": ""}},
             ], False),
            ((-3, 5), (-2, 6), [{"a": 1, "b": 0, "c": 0, "label": "f"}, {"a": 1, "b": -4, "c": 4, "label": "g"}], [(0, 0, "V"), (2, 0, "W"), (0, 4, "C")], None,
             "בסרטוט מתוארות הפרבולה [[f(x) = x^2]] והפרבולה [[g(x) = x^2 - 4x + 4]] המתקבלת מהזזה אופקית של [[f]].",
             [
                 {"prompt": "מצאו את שיעור ה־[[x]] של קדקוד הפרבולה המוזזת [[W]].", "answer": {"kind": "figure", "operation": "x_coordinate", "point": "W", "unit": ""}},
                 {"prompt": "חשבו את [[g(3)]].", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": "3^2 - 4*3 + 4"}, "unit": ""}},
                 {"prompt": "השוו בין ערכי שתי הפונקציות: [[f(2) ___ g(2)]]", "answer": {"kind": "computed", "task": {"kind": "compare", "left": "2^2", "right": "2^2 - 4*2 + 4"}, "unit": ""}},
             ], False),
            ((-4, 4), (-5, 5), [{"a": 1, "b": 0, "c": -4, "label": "f"}, {"a": -1, "b": 0, "c": 4, "label": "g"}], [(-2, 0, "A"), (2, 0, "B"), (0, -4, "V"), (0, 4, "W")], None,
             "בסרטוט מתוארות הפרבולה [[f(x) = x^2 - 4]] והפרבולה [[g(x) = -x^2 + 4]] המתקבלת משיקוף של [[f]] ביחס לציר ה־[[x]].",
             [
                 {"prompt": "מצאו את שיעורי ה־[[x]] של נקודות החיתוך המשותפות [[A]] ו־[[B]] על ציר ה־[[x]].", "answer": {"kind": "computed", "task": {"kind": "solve", "variable": "x", "lhs": "x^2 - 4", "rhs": "0"}, "unit": ""}},
                 {"prompt": "חשבו את המרחק בין קדקוד המינימום [[V]] לקדקוד המקסימום [[W]].", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": "4 - (-4)"}, "unit": "יחידות"}},
                 {"prompt": "השוו בין ערכי הפונקציות: [[f(1) ___ g(1)]]", "answer": {"kind": "computed", "task": {"kind": "compare", "left": "1^2 - 4", "right": "-1^2 + 4"}, "unit": ""}},
             ], False),
            ((-3, 5), (-3, 7), [{"a": 1, "b": 0, "c": -1, "label": "f"}, {"a": 1, "b": -4, "c": 5, "label": "g"}], [(0, -1, "V"), (2, 1, "W"), (0, 5, "C")], None,
             "בסרטוט מתוארות הפרבולה [[f(x) = x^2 - 1]] והפרבולה [[g(x) = x^2 - 4x + 5]] המתקבלת מהזזה אופקית ואנכית של [[f]].",
             [
                 {"prompt": "מצאו את שיעורי הקדקוד [[W]] של הפרבולה [[g]].", "answer": {"kind": "figure", "operation": "coordinates", "point": "W", "unit": ""}},
                 {"prompt": "בכמה יחידות הוזז הקדקוד כלפי מעלה מ־[[V]] אל [[W]]?", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": "1 - (-1)"}, "unit": "יחידות"}},
                 {"prompt": "חשבו את [[g(3)]].", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": "3^2 - 4*3 + 5"}, "unit": ""}},
             ], False),
            ((-3, 5), (-5, 5), [{"a": 1, "b": -2, "c": -3, "label": "f"}, {"a": -1, "b": 2, "c": 3, "label": "g"}], [(-1, 0, "A"), (3, 0, "B"), (1, -4, "V"), (1, 4, "W")], [[1, -5], [1, 5]],
             "בסרטוט מתוארות הפרבולה [[f(x) = x^2 - 2x - 3]] והפרבולה [[g(x) = -x^2 + 2x + 3]] המשוקפת ביחס לציר ה־[[x]].",
             [
                 {"prompt": "מצאו את שיעורי ה־[[x]] של נקודות החיתוך [[A]] ו־[[B]] עם ציר ה־[[x]].", "answer": {"kind": "computed", "task": {"kind": "solve", "variable": "x", "lhs": "x^2 - 2*x - 3", "rhs": "0"}, "unit": ""}},
                 {"prompt": "חשבו את אורך הקטע [[AB]] בין נקודות החיתוך עם ציר ה־[[x]].", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": "3 - (-1)"}, "unit": "יחידות"}},
                 {"prompt": "חשבו את [[g(2)]].", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": "-2^2 + 2*2 + 3"}, "unit": ""}},
             ], False),
            ((-2, 6), (-5, 5), [{"a": -1, "b": 4, "c": 0, "label": "f"}, {"a": 1, "b": -4, "c": 0, "label": "g"}], [(0, 0, "A"), (4, 0, "B"), (2, 4, "V"), (2, -4, "W")], [[2, -5], [2, 5]],
             "בסרטוט מתוארות הפרבולה [[f(x) = -x^2 + 4x]] והפרבולה [[g(x) = x^2 - 4x]] המתקבלת משיקוף של [[f]] ביחס לציר ה־[[x]].",
             [
                 {"prompt": "מצאו את שיעורי ה־[[x]] של נקודות החיתוך [[A]] ו־[[B]] עם ציר ה־[[x]].", "answer": {"kind": "computed", "task": {"kind": "solve", "variable": "x", "lhs": "-x^2 + 4*x", "rhs": "0"}, "unit": ""}},
                 {"prompt": "חשבו את אורך האלכסון האנכי [[VW]] בין שני הקדקודים.", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": "4 - (-4)"}, "unit": "יחידות"}},
                 {"prompt": "חשבו את שטח המעוין [[AVBW]].", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": "(4 * (4 - (-4))) / 2"}, "unit": "יחידות שטח"}},
             ], True),
            ((-3, 6), (-5, 6), [{"a": 1, "b": -2, "c": -3, "label": "f"}, {"a": 0, "b": 1, "c": 1, "label": "g"}], [(-1, 0, "A"), (4, 5, "B"), (1, -4, "V")], [[1, -5], [1, 6]],
             "בסרטוט מתוארים גרף הפרבולה [[f(x) = x^2 - 2x - 3]] והישר [[g(x) = x + 1]], הנחתכים בנקודות [[A]] ו־[[B]]. קדקוד הפרבולה הוא [[V]].",
             [
                 {"prompt": "מצאו את שיעורי ה־[[x]] של נקודות החיתוך [[A]] ו־[[B]] בין הפרבולה לישר.", "answer": {"kind": "computed", "task": {"kind": "solve", "variable": "x", "lhs": "x^2 - 2*x - 3", "rhs": "x + 1"}, "unit": ""}},
                 {"prompt": "חשבו את שיעור ה־[[y]] של הנקודה [[B]].", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": "4 + 1"}, "unit": ""}},
                 {"prompt": "חשבו את ההפרש [[g(1) - f(1)]] בקו ציר הסימטריה.", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": "(1 + 1) - (1^2 - 2*1 - 3)"}, "unit": ""}},
             ], True),
        ]
        for idx, (xr, yr, curves, pts, dseg, intro_txt, items_spec, is_star) in enumerate(specs_fp):
            fig = {
                "kind": "coordinate_plane",
                "xr": list(xr),
                "yr": list(yr),
                "points": [{"name": nm, "x": px, "y": py} for px, py, nm in pts],
                "segments": [],
                "curves": curves,
                "placement": "wide" if idx % 3 != 0 else "side",
            }
            if dseg:
                fig["dashed_segments"] = [dseg]
            svg, resolved_fig = _render_middle_coordinate_plane_with_meta(fig)
            if not svg:
                continue
            out.append({
                "intro": intro_txt,
                "star": is_star,
                "figure": resolved_fig,
                "items": items_spec,
            })
    elif is_parab_only:
        for idx, (xr, yr, a, b, c, pts, eq1, dseg) in enumerate(specs_p):
            fig = {
                "kind": "coordinate_plane",
                "xr": list(xr),
                "yr": list(yr),
                "points": [{"name": nm, "x": px, "y": py} for px, py, nm in pts],
                "segments": [],
                "curves": [{"a": a, "b": b, "c": c, "label": "f"}],
                "placement": "wide" if idx % 3 != 0 else "side",
            }
            if dseg:
                fig["dashed_segments"] = [dseg]
            svg, resolved_fig = _render_middle_coordinate_plane_with_meta(fig)
            if not svg:
                continue
            p0, p1, pv = pts[0], pts[1], pts[2]
            expr1 = eq1.split("=", 1)[1].strip()
            xv = -b / (2 * a)
            out.append({
                "intro": f"בסרטוט מתוארת הפרבולה [[{eq1}]], החותכת את ציר ה־[[x]] בנקודות [[{p0[2]}]] ו־[[{p1[2]}]]. קדקודה הוא [[{pv[2]}]].",
                "star": idx >= len(specs_p) - 2,
                "figure": resolved_fig,
                "items": [
                    {"prompt": "מצאו את שיעורי ה־[[x]] של נקודות החיתוך עם ציר ה־[[x]].", "answer": {"kind": "computed", "task": {"kind": "solve", "variable": "x", "lhs": _insert_implicit_multiplication(expr1), "rhs": "0"}, "unit": ""}},
                    {"prompt": f"חשבו את שיעור ה־[[x]] של קדקוד הפרבולה [[{pv[2]}]].", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": f"-({b}) / (2 * ({a}))"}, "unit": ""}},
                    {"prompt": f"חשבו את שיעור ה־[[y]] של קדקוד הפרבולה [[{pv[2]}]].", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": f"({a})*({int(xv)})^2 + ({b})*({int(xv)}) + ({c})"}, "unit": ""}},
                ],
            })
    else:
        for idx, (xr, yr, m1, k1, m2, k2, pts, eq1, eq2) in enumerate(specs_l):
            fig = {
                "kind": "coordinate_plane",
                "xr": list(xr),
                "yr": list(yr),
                "points": [{"name": nm, "x": px, "y": py} for px, py, nm in pts],
                "segments": [],
                "curves": [{"a": 0, "b": m1, "c": k1, "label": "f"}, {"a": 0, "b": m2, "c": k2, "label": "g"}],
                "placement": "wide" if idx % 3 != 0 else "side",
            }
            svg, resolved_fig = _render_middle_coordinate_plane_with_meta(fig)
            if not svg:
                continue
            expr1 = eq1.split("=", 1)[1].strip()
            expr2 = eq2.split("=", 1)[1].strip()
            px = pts[0][0]
            out.append({
                "intro": f"בסרטוט מתוארים שני ישרים: [[{eq1}]] ו־[[{eq2}]], הנחתכים בנקודה [[{pts[0][2]}]].",
                "star": idx >= len(specs_l) - 2,
                "figure": resolved_fig,
                "items": [
                    {"prompt": f"מצאו את שיעור ה־[[x]] של נקודת החיתוך [[{pts[0][2]}]].", "answer": {"kind": "computed", "task": {"kind": "solve", "variable": "x", "lhs": _insert_implicit_multiplication(expr1), "rhs": _insert_implicit_multiplication(expr2)}, "unit": ""}},
                    {"prompt": f"חשבו את שיעור ה־[[y]] של נקודת החיתוך [[{pts[0][2]}]].", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": f"({m1})*({px}) + ({k1})"}, "unit": ""}},
                    {"prompt": "מהו שיעור ה־[[y]] של נקודת החיתוך של הישר הראשון עם ציר ה־[[y]]?", "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": f"({m1})*0 + ({k1})"}, "unit": ""}},
                ],
            })
    return out


def _load_verified_geometry_bank(topic_meta: dict | None, grade: int) -> list[dict]:
    """Load pre-verified V4 drawn-figure questions from the topic's structuredSource as Condition 3 safety net."""
    if grade < 7 or not isinstance(topic_meta, dict):
        return []
    tid = str(topic_meta.get("topicId") or topic_meta.get("id") or "").strip()
    if not tid:
        return []
    analytic_bank = _analytic_graph_bank(tid)
    if analytic_bank:
        return analytic_bank
    skill_root = Path(__file__).resolve().parents[1]
    src_rel = ((topic_meta.get("sourceSpec") or {}).get("structuredSource") or "").strip()
    if not src_rel:
        cat_path = skill_root / "topic_catalog.json"
        if cat_path.is_file():
            try:
                cat = json.loads(cat_path.read_text(encoding="utf-8"))
                entry = next((t for t in (cat.get("topics") or []) if t.get("topicId") == tid), None)
                if isinstance(entry, dict):
                    src_rel = ((entry.get("sourceSpec") or {}).get("structuredSource") or "").strip()
            except Exception:
                src_rel = ""
    if not src_rel:
        return []
    bank_path = Path(src_rel) if Path(src_rel).is_absolute() else (skill_root / src_rel)
    if not bank_path.is_file():
        return []
    try:
        raw_bank = json.loads(bank_path.read_text(encoding="utf-8"))
    except Exception:
        return []
    out: list[dict] = []
    for q in raw_bank.get("questions", []):
        if not isinstance(q, dict) or not isinstance(q.get("figure"), dict):
            continue
        fig = deepcopy(q["figure"])
        if fig.get("kind") == "describe":
            ok_d, _ = _build_and_inspect_describe_figure(
                str(fig.get("description", "")),
                seed=int(fig.get("seed", 0) or 0),
                rotate=int(fig.get("rotate", 0) or 0),
                placement=str(fig.get("placement", "side") or "side"),
            )
            if not ok_d:
                continue
        out.append(
            {
                "intro": _normalize_middle_house_spelling(str(q.get("intro", "")), grade),
                "star": bool(q.get("role") == "challenge" or q.get("star")),
                "figure": fig,
                "items": deepcopy(q.get("items", [])),
            }
        )
    return out


def ensure_figure_placement_variety(questions: list[dict]) -> list[int]:
    """Auto-diversify figure placement ('side' vs 'wide') before rendering so G77 never fails on uniform placement."""
    drawn_indices = [i for i, q in enumerate(questions) if isinstance(q, dict) and isinstance(q.get("figure"), dict)]
    if len(drawn_indices) < 2:
        return []

    def _effective_placement(fig: dict) -> str:
        k = fig.get("kind")
        if k in ("describe", "coordinate_plane") and fig.get("placement") == "wide":
            return "wide"
        return "side"

    placements = {_effective_placement(questions[i]["figure"]) for i in drawn_indices}
    if len(placements) >= 2:
        return []

    changed: list[int] = []
    target_mode = "wide" if placements == {"side"} else "side"
    candidates: list[tuple[int, int]] = []
    for rank, qi in enumerate(drawn_indices):
        fig = questions[qi]["figure"]
        fk = fig.get("kind")
        if fk not in ("describe", "coordinate_plane"):
            continue
        desc = str(fig.get("description", "")).strip()
        if target_mode == "wide":
            prio = 0 if fk == "coordinate_plane" else (1 if desc.startswith(("טרפז", "דלתון")) else (2 if rank % 3 == 2 else 3))
        else:
            prio = 0 if (fk == "describe" and not desc.startswith(("טרפז", "דלתון"))) else 1
        candidates.append((prio, qi))
    candidates.sort()

    max_flip = max(1, len(drawn_indices) // 3)
    for _, qi in candidates:
        fig = questions[qi]["figure"]
        if fig.get("kind") == "describe":
            ok_flip, _ = _build_and_inspect_describe_figure(
                str(fig.get("description", "")),
                seed=int(fig.get("seed", 0) or 0),
                rotate=int(fig.get("rotate", 0) or 0),
                placement=target_mode,
            )
            if not ok_flip:
                continue
        elif fig.get("kind") == "coordinate_plane" and (fig.get("curves") or fig.get("dashed_segments")):
            from figkit_plus import plane, wide
            try:
                _render_middle_skill = wide if target_mode == "wide" else plane
                pts = {p["name"]: (p["x"], p["y"]) for p in (fig.get("points") or [])}
                crvs = [(lambda x, a=float(c["a"]), b=float(c["b"]), cc=float(c["c"]): a * x * x + b * x + cc, (c.get("label") or None)) for c in (fig.get("curves") or ())]
                dsh = [((d[0][0], d[0][1]), (d[1][0], d[1][1])) for d in (fig.get("dashed_segments") or ())]
                _ensure_middle_skill_on_path()
                _render_middle_skill(tuple(fig["xr"]), tuple(fig["yr"]), points=[(xy, nm) for nm, xy in pts.items()], solid=[(pts[a], pts[b]) for a, b in (fig.get("segments") or []) if a in pts and b in pts], curves=crvs, dashed=dsh)
            except Exception:
                continue
        fig["placement"] = target_mode
        changed.append(qi + 1)
        if target_mode == "side" or len(changed) >= max_flip:
            break
    return changed


def select_with_reserves_and_repairs(
    raw_v2: dict,
    *,
    grade: int,
    requested_count: int,
    eval_fn,
    repair_slot_fn=None,
    max_calls: int = MAX_MODEL_CALLS,
    allow_figures: bool = False,
    topic_meta: dict | None = None,
) -> dict:
    """Per-question verification with reserve replacement and up to (max_calls - 1) repair rounds (<= 3 calls total)."""
    schema_version = str(raw_v2.get("schema_version", "worksheet-cloud-pdf/v2"))
    floor = GRADE_MINIMUMS.get(grade, 12)
    questions = list(raw_v2.get("questions", []))
    reserves = list(raw_v2.get("reserves", []))
    require_int = _topic_requires_integer_answers(grade, topic_meta)

    accepted: list[dict | None] = [None] * len(questions)
    refusals: list[dict] = []
    svg_cache: dict[str, str | None] = {}

    for i, q in enumerate(questions):
        ok, comp, errs = validate_v2_question_and_compile_to_v4(
            q, grade=grade, eval_fn=eval_fn, schema_version=schema_version, allow_figures=allow_figures, topic_meta=topic_meta
        )
        if ok:
            accepted[i] = comp
        else:
            refusals.append({"slot": i + 1, "codes": errs})

    valid_reserves = []
    for rq in reserves:
        ok, comp, _ = validate_v2_question_and_compile_to_v4(
            rq, grade=grade, eval_fn=eval_fn, schema_version=schema_version, allow_figures=allow_figures, topic_meta=topic_meta
        )
        if ok and comp is not None:
            if require_int and _question_non_integer_answers(comp, eval_fn):
                continue
            valid_reserves.append(comp)

    replaced_from_reserves = 0
    for i, slot in enumerate(accepted):
        if slot is not None:
            continue
        want_star = bool(questions[i].get("is_challenge", False))
        match_idx = None
        if allow_figures and grade >= 7:
            match_idx = next(
                (idx for idx, r in enumerate(valid_reserves) if r["star"] == want_star and "figure" in r),
                None,
            )
            if match_idx is None:
                match_idx = next(
                    (idx for idx, r in enumerate(valid_reserves) if r["star"] == want_star and r.get("drawingFromWords")),
                    None,
                )
        if match_idx is None:
            match_idx = next((idx for idx, r in enumerate(valid_reserves) if r["star"] == want_star), None)
        if match_idx is not None:
            accepted[i] = valid_reserves.pop(match_idx)
            replaced_from_reserves += 1

    # Stage 1b (1ב-2): swap elementary non-integer questions using eligible whole-integer reserves (no repair calls).
    integer_swaps: list[dict] = []
    integer_warnings: list[dict] = []
    if require_int:
        for i, slot in enumerate(accepted):
            if slot is None:
                continue
            bad_vals = _question_non_integer_answers(slot, eval_fn)
            if not bad_vals:
                continue
            want_star = bool(slot.get("star", False))
            want_table = "table" in slot
            current_stars = sum(1 for q in accepted if q is not None and q.get("star"))
            can_drop_star = (not want_star) or (current_stars - 1 >= 2)
            r_idx = None
            if want_table:
                r_idx = next(
                    (idx for idx, r in enumerate(valid_reserves) if bool(r.get("star")) == want_star and "table" in r),
                    None,
                )
            if r_idx is None:
                r_idx = next(
                    (idx for idx, r in enumerate(valid_reserves) if bool(r.get("star")) == want_star),
                    None,
                )
            if r_idx is None and want_star and can_drop_star:
                if want_table:
                    r_idx = next(
                        (idx for idx, r in enumerate(valid_reserves) if not r.get("star") and "table" in r),
                        None,
                    )
                if r_idx is None:
                    r_idx = next((idx for idx, r in enumerate(valid_reserves) if not r.get("star")), None)
            if r_idx is not None:
                chosen = valid_reserves.pop(r_idx)
                accepted[i] = chosen
                replaced_from_reserves += 1
                integer_swaps.append(
                    {
                        "slot": i + 1,
                        "nonIntegerAnswers": bad_vals,
                        "slotWasChallenge": want_star,
                        "reserveIsChallenge": bool(chosen.get("star")),
                        "slotHadTable": want_table,
                        "reserveHasTable": "table" in chosen,
                    }
                )
            else:
                integer_warnings.append(
                    {
                        "slot": i + 1,
                        "nonIntegerAnswers": bad_vals,
                        "slotWasChallenge": want_star,
                        "reason": "MIN_CHALLENGE_FLOOR_2" if (want_star and not can_drop_star) else "NO_ELIGIBLE_WHOLE_RESERVE",
                    }
                )

    # Zero-cost reserve swap for G75/G76 figure variety before spending any repair call.
    if grade >= 7 and valid_reserves:
        pre_variety = _inspect_figure_variety_for_selection(
            accepted,
            grade=grade,
            allow_figures=allow_figures,
            topic_meta=topic_meta,
            svg_cache=svg_cache,
        )
        if pre_variety["varietyIndices"]:
            slot_meta_now = pre_variety["slotMeta"]
            svg_counts: dict[str, int] = {}
            fam_counts: dict = {}
            for meta_row in slot_meta_now.values():
                sk = meta_row["svgKey"]
                fm = meta_row["family"]
                svg_counts[sk] = svg_counts.get(sk, 0) + 1
                fam_counts[fm] = fam_counts.get(fm, 0) + 1
            allowed_dom = int((pre_variety["g76"] or {}).get("allowed") or 2)
            for slot_i in pre_variety["varietyIndices"]:
                cur_q = accepted[slot_i]
                if not isinstance(cur_q, dict):
                    continue
                want_star = bool(cur_q.get("star"))
                best_r_idx: int | None = None
                best_score: tuple[int, int] | None = None
                best_meta: tuple[str, object] | None = None
                for r_idx, rq in enumerate(valid_reserves):
                    if bool(rq.get("star")) != want_star or "figure" not in rq:
                        continue
                    r_fig = rq["figure"]
                    r_fig_key = json.dumps(r_fig, sort_keys=True, ensure_ascii=False)
                    if r_fig_key not in svg_cache:
                        svg_cache[r_fig_key] = _render_middle_figure_svg(r_fig)
                    r_svg = svg_cache[r_fig_key]
                    if not r_svg:
                        continue
                    _ensure_middle_skill_on_path()
                    import emit_html as E
                    import gate_variety as GV

                    r_sk = E._fig_key(r_svg)
                    r_fm = GV.figure_family_plus(r_svg)
                    if svg_counts.get(r_sk, 0) >= E.FIG_REUSE_MAX:
                        continue
                    if fam_counts.get(r_fm, 0) >= allowed_dom:
                        continue
                    score = (0 if fam_counts.get(r_fm, 0) == 0 else 1, svg_counts.get(r_sk, 0))
                    if best_score is None or score < best_score:
                        best_score = score
                        best_r_idx = r_idx
                        best_meta = (r_sk, r_fm)
                if best_r_idx is not None and best_meta is not None:
                    old_meta = slot_meta_now.get(slot_i)
                    if old_meta:
                        svg_counts[old_meta["svgKey"]] = max(0, svg_counts.get(old_meta["svgKey"], 0) - 1)
                        fam_counts[old_meta["family"]] = max(0, fam_counts.get(old_meta["family"], 0) - 1)
                    chosen_r = valid_reserves.pop(best_r_idx)
                    accepted[slot_i] = chosen_r
                    replaced_from_reserves += 1
                    new_sk, new_fm = best_meta
                    svg_counts[new_sk] = svg_counts.get(new_sk, 0) + 1
                    fam_counts[new_fm] = fam_counts.get(new_fm, 0) + 1

    max_repairs = max(0, min(MAX_MODEL_CALLS, int(max_calls)) - 1)
    repair_rounds_used = 0
    while repair_rounds_used < max_repairs and callable(repair_slot_fn):
        empty_indices = [i for i, slot in enumerate(accepted) if slot is None]
        is_full_sheet_retry = len(empty_indices) >= len(questions) and len(questions) > 0
        non_empty_count = sum(1 for q in accepted if q is not None)
        g75_cover_set: set[int] = set()
        variety_replace_set: set[int] = set()
        if not is_full_sheet_retry and grade >= 7 and non_empty_count >= floor:
            variety_check = _inspect_figure_variety_for_selection(
                accepted,
                grade=grade,
                allow_figures=allow_figures,
                topic_meta=topic_meta,
                svg_cache=svg_cache,
            )
            empty_set = set(empty_indices)
            g75_cover_set = set(variety_check["coverIndices"]) if not empty_indices else set()
            variety_replace_set = set(variety_check["varietyIndices"]) - empty_set
            if g75_cover_set or variety_replace_set:
                req_fig_list = [f"Q{idx + 1}" for idx in sorted(g75_cover_set | variety_replace_set)]
                ref_codes = list(variety_check["reasonCodes"])
                if not g75_cover_set:
                    ref_codes = [c for c in ref_codes if not str(c).startswith("G75_INSUFFICIENT_FIGURES")]
                if not ref_codes and g75_cover_set:
                    ref_codes = ["G75_INSUFFICIENT_FIGURES"]
                ref_entry: dict = {
                    "slot": 0,
                    "codes": ref_codes,
                    "replaceSlots": [idx + 1 for idx in sorted(g75_cover_set | variety_replace_set)],
                    "figureRequiredSlots": req_fig_list,
                }
                if variety_check["overusedDescriptions"]:
                    ref_entry["avoidFigureDescriptions"] = variety_check["overusedDescriptions"]
                refusals.append(ref_entry)

        batch_indices = sorted(set(empty_indices) | g75_cover_set | variety_replace_set)
        if not batch_indices:
            break
        if allow_figures and grade >= 7 and not g75_cover_set and not variety_replace_set:
            non_empty = [q for idx, q in enumerate(accepted) if q is not None and idx not in empty_indices]
            total_target = max(floor, len(non_empty) + len(batch_indices))
            need_figs = math.ceil(0.60 * total_target)
            have_drawn = sum(1 for q in non_empty if "figure" in q)
            need_more = max(0, need_figs - have_drawn)
            if need_more > 0:
                req_slots = [f"Q{idx + 1}" for idx in batch_indices[:need_more]]
                if not any(isinstance(r, dict) and r.get("figureRequiredSlots") == req_slots for r in refusals):
                    refusals.append(
                        {
                            "slot": 0,
                            "codes": [f"G75_FIGURE_FLOOR_REMINDER:have_{have_drawn}_need_{need_figs}"],
                            "figureRequiredSlots": req_slots,
                        }
                    )
        repair_rounds_used += 1
        patches = repair_slot_fn(empty_slots=[i + 1 for i in batch_indices], refusals=refusals)
        for i in batch_indices:
            cand = patches.get(f"Q{i + 1}")
            if not isinstance(cand, dict):
                continue
            ok, comp, errs = validate_v2_question_and_compile_to_v4(
                cand, grade=grade, eval_fn=eval_fn, schema_version=schema_version, allow_figures=allow_figures, topic_meta=topic_meta
            )
            is_fig_replace = i in g75_cover_set or i in variety_replace_set
            if ok and comp is not None:
                if is_fig_replace and "figure" not in comp:
                    refusals.append({"slot": i + 1, "round": repair_rounds_used, "codes": ["G75_REPAIR_STILL_MISSING_FIGURE"]})
                    continue
                if is_fig_replace and isinstance(accepted[i], dict):
                    comp["star"] = bool(accepted[i].get("star", False))
                elif not is_fig_replace and not is_full_sheet_retry and i < len(questions) and bool(questions[i].get("is_challenge", False)):
                    comp["star"] = True
                accepted[i] = comp
            else:
                refusals.append({"slot": i + 1, "round": repair_rounds_used, "codes": errs})
        if is_full_sheet_retry and isinstance(patches.get("_reserves"), list) and patches["_reserves"]:
            retry_reserves = []
            for rq in patches["_reserves"]:
                ok, comp, _ = validate_v2_question_and_compile_to_v4(
                    rq, grade=grade, eval_fn=eval_fn, schema_version=schema_version, allow_figures=allow_figures, topic_meta=topic_meta
                )
                if ok and comp is not None:
                    if require_int and _question_non_integer_answers(comp, eval_fn):
                        continue
                    retry_reserves.append(comp)
            for i in batch_indices:
                if accepted[i] is not None:
                    continue
                cand_q = patches.get(f"Q{i + 1}")
                want_star = bool(cand_q.get("is_challenge", False)) if isinstance(cand_q, dict) else bool(questions[i].get("is_challenge", False))
                match_idx = None
                if allow_figures and grade >= 7:
                    match_idx = next(
                        (idx for idx, r in enumerate(retry_reserves) if r["star"] == want_star and "figure" in r),
                        None,
                    )
                    if match_idx is None:
                        match_idx = next(
                            (idx for idx, r in enumerate(retry_reserves) if r["star"] == want_star and r.get("drawingFromWords")),
                            None,
                        )
                if match_idx is None:
                    match_idx = next((idx for idx, r in enumerate(retry_reserves) if r["star"] == want_star), None)
                if match_idx is not None:
                    accepted[i] = retry_reserves.pop(match_idx)
                    replaced_from_reserves += 1

    # Condition 3 safety net (תנאי 3): after reserves + ALL paid repair rounds are exhausted, never fail a paid
    # geometry sheet because of a refused/missing figure — fill remaining figure-blocked or floor-deficit slots
    # from the topic's verified description bank.
    safety_net_fallbacks: list[dict] = []
    if allow_figures and grade >= 7 and callable(repair_slot_fn) and repair_rounds_used >= max_repairs:
        bank_pool = _load_verified_geometry_bank(topic_meta, grade)
        if bank_pool:
            used_intros = {q.get("intro", "") for q in accepted if isinstance(q, dict)}
            available_bank = [b for b in bank_pool if b.get("intro", "") not in used_intros]
            fig_blocked_slots: set[int] = set()
            for r in refusals:
                if isinstance(r, dict) and isinstance(r.get("slot"), int) and r["slot"] >= 1:
                    if any(any(str(c).startswith(pref) for pref in _FIGURE_REFUSAL_PREFIXES) for c in (r.get("codes") or [])):
                        fig_blocked_slots.add(r["slot"] - 1)

            def _pop_bank_for_slot(want_star: bool) -> dict | None:
                idx_b = next((bi for bi, b in enumerate(available_bank) if bool(b.get("star")) == want_star), None)
                if idx_b is None and available_bank:
                    idx_b = 0
                if idx_b is not None:
                    return deepcopy(available_bank.pop(idx_b))
                return None

            for i, slot in enumerate(accepted):
                if slot is None and i in fig_blocked_slots:
                    want_star = bool(i < len(questions) and questions[i].get("is_challenge", False))
                    chosen_b = _pop_bank_for_slot(want_star)
                    if chosen_b is not None:
                        chosen_b["star"] = want_star
                        accepted[i] = chosen_b
                        safety_net_fallbacks.append({"slot": i + 1, "reason": "FIGURE_REFUSED_AFTER_REPAIRS"})

            non_empty_indices = [i for i, q in enumerate(accepted) if q is not None]
            if len(non_empty_indices) >= floor and non_empty_indices:
                need_figs = math.ceil(0.60 * len(non_empty_indices))
                have_drawn = sum(1 for i in non_empty_indices if "figure" in accepted[i])
                if have_drawn < need_figs:
                    non_fig_slots = sorted(
                        [i for i in non_empty_indices if "figure" not in accepted[i]],
                        key=lambda idx: (
                            0 if idx in fig_blocked_slots else 1,
                            bool(accepted[idx] and accepted[idx].get("drawingFromWords")),
                            bool(accepted[idx] and accepted[idx].get("star")),
                            idx,
                        ),
                    )
                    for i in non_fig_slots:
                        if have_drawn >= need_figs:
                            break
                        want_star = bool(accepted[i].get("star"))
                        chosen_b = _pop_bank_for_slot(want_star)
                        if chosen_b is None:
                            break
                        chosen_b["star"] = want_star
                        accepted[i] = chosen_b
                        have_drawn += 1
                        safety_net_fallbacks.append({"slot": i + 1, "reason": "G75_FIGURE_FLOOR_AFTER_REPAIRS"})

    final_questions = [q for q in accepted if q is not None]
    missing_slots = [i + 1 for i, q in enumerate(accepted) if q is None]
    passed = len(final_questions) >= floor and len(final_questions) > 0
    if passed and allow_figures and grade >= 7:
        fig_cnt = sum(1 for q in final_questions if "figure" in q)
        if (fig_cnt / float(len(final_questions))) < 0.60 - 1e-9:
            passed = False
            refusals.append({"slot": 0, "codes": [f"G75_INSUFFICIENT_FIGURES:{fig_cnt}_of_{len(final_questions)}"]})
    failure_code: str | None = None
    if not passed:
        if not missing_slots and any(
            isinstance(r, dict) and any(str(c).startswith("G75_INSUFFICIENT_FIGURES") for c in (r.get("codes") or []))
            for r in refusals
        ):
            failure_code = "G75_INSUFFICIENT_FIGURES"
        if failure_code is None and missing_slots:
            missing_set = set(missing_slots)
            for r in reversed(refusals):
                if isinstance(r, dict) and r.get("slot") in missing_set and r.get("codes"):
                    failure_code = str(r["codes"][0]).split(":", 1)[0]
                    break
        if failure_code is None:
            for r in reversed(refusals):
                if isinstance(r, dict) and isinstance(r.get("slot"), int) and r["slot"] >= 1 and r.get("codes"):
                    failure_code = str(r["codes"][0]).split(":", 1)[0]
                    break
        if failure_code is None and any(
            isinstance(r, dict) and any(str(c).startswith("G75_INSUFFICIENT_FIGURES") for c in (r.get("codes") or []))
            for r in refusals
        ):
            failure_code = "G75_INSUFFICIENT_FIGURES"
        if failure_code is None:
            failure_code = "V2_SELECTION_FAILED"
    placement_auto_varied: list[int] = []
    if passed and allow_figures and grade >= 7:
        placement_auto_varied = ensure_figure_placement_variety(final_questions)
    final_variety = (
        _inspect_figure_variety_for_selection(
            final_questions,
            grade=grade,
            allow_figures=allow_figures,
            topic_meta=topic_meta,
            svg_cache=svg_cache,
        )
        if grade >= 7
        else None
    )
    return {
        "passed": passed,
        "requested": requested_count,
        "gradeMinimum": floor,
        "delivered": len(final_questions),
        "missingSlots": missing_slots,
        "failureCode": failure_code,
        "replacedFromReserves": replaced_from_reserves,
        "repairRoundsUsed": repair_rounds_used,
        "totalModelCalls": 1 + repair_rounds_used,
        "refusals": refusals,
        "nonIntegerSwaps": integer_swaps,
        "nonIntegerWarnings": integer_warnings,
        "placementAutoVariedSlots": placement_auto_varied,
        "safetyNetBankFallbacks": safety_net_fallbacks,
        "figureVariety": (
            {
                "passed": final_variety["passed"],
                "reasonCodes": final_variety["reasonCodes"],
                "replaceSlots": [i + 1 for i in final_variety["replaceIndices"]],
            }
            if final_variety is not None
            else None
        ),
        "questions": final_questions,
    }


def estimate_sheet_cost(
    *,
    model: str,
    prompt_tokens: int,
    output_tokens: int,
    cached_tokens: int = 0,
    usd_to_nis: float = DEFAULT_USD_TO_NIS,
    infra_usd: float = CLOUD_PDF_INFRA_USD,
) -> dict:
    """Compute exact per-sheet model + cloud PDF render cost in USD and Israeli agorot, plus plan margins."""
    rates = MODEL_PRICING_PER_1M.get(model)
    if not rates:
        raise CloudAuthorError("MODEL_UNSUPPORTED", f"Unknown model pricing: {model}")
    uncached_in = max(0, int(prompt_tokens) - int(cached_tokens))
    cached_in = max(0, min(int(cached_tokens), int(prompt_tokens)))
    out_tok = max(0, int(output_tokens))

    model_usd = (
        (uncached_in / 1_000_000.0) * rates["input"]
        + (cached_in / 1_000_000.0) * rates["cached_input"]
        + (out_tok / 1_000_000.0) * rates["output"]
    )
    total_usd = model_usd + infra_usd
    total_nis = total_usd * usd_to_nis
    total_agorot = total_nis * 100.0

    basic_max_cost_nis = round(20 * total_nis, 2)
    active_max_cost_nis = round(35 * total_nis, 2)
    return {
        "model": model,
        "promptTokens": int(prompt_tokens),
        "cachedTokens": cached_in,
        "outputTokens": out_tok,
        "modelCostUsd": round(model_usd, 6),
        "infraCostUsd": round(infra_usd, 6),
        "totalCostUsd": round(total_usd, 6),
        "totalCostNis": round(total_nis, 4),
        "totalCostAgorot": round(total_agorot, 2),
        "planMarginsAt100PctUsage": {
            "basic_18nis_20sheets": {
                "maxMonthlyCostNis": basic_max_cost_nis,
                "grossMarginPct": round(max(0.0, (18.0 - basic_max_cost_nis) / 18.0 * 100.0), 1),
            },
            "active_29nis_35sheets": {
                "maxMonthlyCostNis": active_max_cost_nis,
                "grossMarginPct": round(max(0.0, (29.0 - active_max_cost_nis) / 29.0 * 100.0), 1),
            },
        },
    }
