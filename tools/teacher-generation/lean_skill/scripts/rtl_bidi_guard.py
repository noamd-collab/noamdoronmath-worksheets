"""WeasyPrint IR-level RTL/LTR directional isolation guard for Hebrew math PDFs.

Ensures every mathematical token, percentage ("30%"), polynomial ("ax²+bx+c"),
list numbering ("1."), negative number ("-5"), parenthesized expression ("(x - 3)(x + 2)"),
and power ("7²") is strictly isolated with `<bdi dir="ltr">` or `<span class="m|ltr">`
inside RTL Hebrew text so Pango/WeasyPrint never reorders signs or punctuation.
"""
from __future__ import annotations

import html
from html.parser import HTMLParser
import re

BIDI_ISOLATE_CSS = (
    "bdi.math-iso, span.math-iso { direction: ltr; unicode-bidi: isolate; display: inline; }\n"
    "span.q-num-iso { direction: ltr; unicode-bidi: isolate; display: inline-block; }\n"
)

# Superscript conversion for display polish when rendering structured expressions
_SUP_MAP = str.maketrans("0123456789+-", "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻")

_SKIP_TAGS = {"style", "script", "svg", "head", "title"}
_ISOLATED_CLASSES = {"m", "ltr", "math-iso", "q-num-iso"}

# Detect unisolated risky math tokens in raw Hebrew prose (outside existing LTR isolation)
_RISKY_BARE_PATTERNS = [
    ("PERCENT", re.compile(r"(?<![A-Za-z0-9])\d+(?:\.\d+)?%")),
    ("NEGATIVE", re.compile(r"(?<![A-Za-z0-9])[−\-]\d+(?:\.\d+)?")),
    ("POWER", re.compile(r"[A-Za-z0-9)][²³⁴⁵⁶⁷⁸⁹]|\b[A-Za-z0-9]+\^[0-9]+")),
    ("POLY_OR_EXPR", re.compile(r"[A-Za-z]\s*[+\-−=<>≤≥]\s*[A-Za-z0-9]")),
    # Require at least one variable letter or operator inside parentheses so plain "(1)" / "(10)" are never flagged
    ("PAREN_MATH", re.compile(r"\((?=[^)]*[A-Za-z+\-−*/=<>])[A-Za-z0-9+\-−*/=<>²³\s]+\)")),
    # Bare list markers like "1. חשבו" without LTR isolation (ignore decimals like 3.5)
    ("LIST_MARKER", re.compile(r"(?:^|[\s])\d{1,2}\.(?=\s+[א-ת])")),
    # Bare arithmetic / relational digit expressions inside RTL prose (e.g., "24 : 6", "10 - 3"),
    # without false-flagging unspaced times/ratios/dates/ranges like "10:30", "2:3", "26/11", "1-20".
    ("ARITH_OP", re.compile(r"(?<![A-Za-z0-9])\d+(?:\.\d+)?(?:\s+[+\-−*/:×·=<>≤≥]\s+|\s*[+×·=<>≤≥]\s*)\d+(?:\.\d+)?")),
]


def format_math_html(expr: str) -> str:
    """Format a structured math expression into an isolated LTR `<bdi>` span for WeasyPrint."""
    s = str(expr).strip()
    s = s.replace("-", "−").replace("*", "·")
    # Render simple integer exponents like x^2 or 7^2 as superscripts
    s = re.sub(r"\^([0-9]+)", lambda m: m.group(1).translate(_SUP_MAP), s)
    return f'<bdi dir="ltr" class="math-iso">{html.escape(s)}</bdi>'


def isolate_percent_html(value: str | int | float) -> str:
    raw = str(value).strip()
    if not raw.endswith("%"):
        raw = f"{raw}%"
    return f'<bdi dir="ltr" class="math-iso">{html.escape(raw)}</bdi>'


def isolate_question_number_html(num: int) -> str:
    return f'<span dir="ltr" class="q-num-iso">{int(num)}.</span>'


def render_structured_segment_to_html(hebrew_prefix: str, math_display: str | None = None, hebrew_suffix: str = "") -> str:
    """Build WeasyPrint-safe RTL HTML from clean separated Hebrew + structured math fields (zero [[...]])."""
    parts = []
    if hebrew_prefix:
        parts.append(html.escape(hebrew_prefix))
    if math_display is not None and str(math_display).strip():
        raw = str(math_display).strip()
        if raw.endswith("%") and re.fullmatch(r"\d+(?:\.\d+)?%", raw):
            parts.append(isolate_percent_html(raw))
        else:
            parts.append(format_math_html(raw))
    if hebrew_suffix:
        parts.append(html.escape(hebrew_suffix))
    return " ".join(p for p in parts if p)


class _IsolatedProseExtractor(HTMLParser):
    """Nesting-aware HTML parser that skips isolated LTR math spans/bdi blocks and head/style/svg."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self._stack: list[tuple[str, bool, bool]] = []  # (tag, is_skip, is_iso)
        self._skip_depth = 0
        self._iso_depth = 0
        self.chunks: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        attr_map = {k.lower(): (v or "") for k, v in attrs}
        classes = set(attr_map.get("class", "").split())
        is_skip = t in _SKIP_TAGS
        is_iso = attr_map.get("dir", "").strip().lower() == "ltr" or bool(classes & _ISOLATED_CLASSES)
        self._stack.append((t, is_skip, is_iso))
        if is_skip:
            self._skip_depth += 1
        if is_iso:
            self._iso_depth += 1

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        # Pop matching frame safely even on slightly malformed HTML
        for idx in range(len(self._stack) - 1, -1, -1):
            st_tag, is_skip, is_iso = self._stack[idx]
            if st_tag == t:
                for popped_tag, p_skip, p_iso in self._stack[idx:]:
                    if p_skip:
                        self._skip_depth = max(0, self._skip_depth - 1)
                    if p_iso:
                        self._iso_depth = max(0, self._iso_depth - 1)
                del self._stack[idx:]
                break

    def handle_data(self, data: str) -> None:
        if self._skip_depth == 0 and self._iso_depth == 0 and data:
            self.chunks.append(data)


def strip_isolated_spans(html_str: str) -> str:
    """Remove isolated LTR `<bdi>` / `<span class="m|ltr|math-iso|q-num-iso">` blocks with nesting awareness."""
    parser = _IsolatedProseExtractor()
    parser.feed(html_str or "")
    parser.close()
    return " ".join(parser.chunks)


def verify_rtl_isolation(html_str: str, *, max_findings: int | None = None) -> list[dict]:
    """Fail-closed check: report any bare risky math/percentage/negative/power/list token outside LTR isolation."""
    prose = strip_isolated_spans(html_str)
    findings = []
    for kind, pat in _RISKY_BARE_PATTERNS:
        for m in pat.finditer(prose):
            snippet = prose[max(0, m.start() - 12) : min(len(prose), m.end() + 12)].strip()
            findings.append({"code": f"UNISOLATED_{kind}", "token": m.group(0).strip(), "snippet": snippet})
            if max_findings is not None and len(findings) >= max_findings:
                return findings
    return findings
