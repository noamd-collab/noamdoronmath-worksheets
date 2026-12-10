"""Extract ONLY the relevant reference-skill rules for a teacher worksheet request.

Reads from Noam's updated reference editions (7.3.4-dev for middle school,
1.0.5-noam for elementary) without loading 200 KB of package-production docs,
CLI instructions, landing-page builders, or Ramzi hint guides.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
import re

GRADES_HE = "אבגדהו"

GOAL_PROFILES = {
    "practice": {
        "goalId": "practice",
        "labelHe": "תרגול החומר שנלמד",
        "titlePrefixHe": "דף תרגול",
        "pedagogicalFocusHe": (
            "ביסוס ישיר ומדורג של המיומנות שנלמדה בשיעור האחרון: פתיחה בתרגילים ישירים וברורים, "
            "מעבר הדרגתי לווריאציות קרובות ויישום ממוקד, ושמירה קפדנית על נקודת העצירה."
        ),
        "structureWeights": {"direct": 0.55, "application": 0.30, "challenge": 0.15},
    },
    "review": {
        "goalId": "review",
        "labelHe": "חזרה על חומר קודם",
        "titlePrefixHe": "דף חזרה מסכמת",
        "pedagogicalFocusHe": (
            "חזרה אינטגרטיבית המקשרת בין ייצוגים שונים של הנושא: שילוב תרגילי הפיכה ונעלם חסר, "
            "השוואה בין מקרים, איתור טעות נפוצה ובדיקת תוצאות."
        ),
        "structureWeights": {"direct": 0.30, "inverse_and_compare": 0.50, "challenge": 0.20},
    },
    "introduce": {
        "goalId": "introduce",
        "labelHe": "הקנייה והיכרות עם חומר חדש",
        "titlePrefixHe": "דף פתיחה והקנייה",
        "pedagogicalFocusHe": (
            "פתיחה מודרכת ומדורגת בשאלות הכניסה הראשונות, מבלי לדרוש קפיצה קוגניטיבית מוקדמת, "
            "ושמירה קפדנית על גבולות הכרונולוגיה של הנושא החדש."
        ),
        "structureWeights": {"guided_entry": 0.30, "direct": 0.55, "challenge": 0.15},
    },
}

LEVEL_PROFILES = {
    "b": {
        "levelCode": "b",
        "labelHe": "רמה ב׳ · בסיסית",
        "middleKey": "b",
        "elementaryLabel": "ב",
        "guidanceHe": "מספרים נוחים לחישוב, שלבים מפורקים וברורים, ללא העמסת שברים/שליליים שאינם לב הנושא.",
    },
    "a": {
        "levelCode": "a",
        "labelHe": "רמה א׳ · מתקדמת",
        "middleKey": "a",
        "elementaryLabel": "א",
        "guidanceHe": "שילוב תרגילים דו־שלביים, ייצוגים מגוונים וניסוחים הדורשים זיהוי הפעולה המתאימה.",
    },
    "e": {
        "levelCode": "e",
        "labelHe": "מצוינות",
        "middleKey": "c",
        "elementaryLabel": "מצוינות",
        "guidanceHe": "דגש על חשיבה הפוכה, הכללה זהירה, אומדן ובקרה ומקרי קצה בתוך גבולות החומר שנלמד.",
    },
}


def _sha256_bytes(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def _read_json_with_hash(path: Path) -> tuple[dict, str]:
    raw = path.read_bytes()
    return json.loads(raw.decode("utf-8")), _sha256_bytes(raw)


def _extract_skill_frontmatter_version(skill_md_path: Path) -> tuple[str, str, bool]:
    raw = skill_md_path.read_bytes()
    text = raw.decode("utf-8")
    m = re.search(r'skill-version:\s*"([^"]+)"', text)
    version = m.group(1) if m else "unknown"
    # Verify 7.3.4 updated Noam chart-reading & text-only non-geometry rule presence
    has_734_chart_rule = "כאשר קריאת תרשים היא המיומנות הנבדקת" in text
    return version, _sha256_bytes(raw), has_734_chart_rule


COORDINATE_PLANE_TOPIC_IDS = frozenset({
    "g7:coordinate_system",
    "g7:points_on_graph",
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


def extract_relevant_rules(
    *,
    grade_number: int,
    topic_entry: dict,
    level: str,
    lesson_goal: str,
    elementary_skill_dir: Path,
    middle_skill_dir: Path,
) -> dict:
    """Return a compact (<8 KB) dictionary of reference rules for this exact request."""
    if lesson_goal not in GOAL_PROFILES:
        raise ValueError(f"Unsupported lessonGoal: {lesson_goal}")
    if level not in LEVEL_PROFILES:
        raise ValueError(f"Unsupported level: {level}")

    domain = topic_entry["domain"]
    is_geometry = domain in ("geometry", "analytic_geometry", "גיאומטרי", "גאומטרי")
    is_coordinate_system = topic_entry.get("topicId") in COORDINATE_PLANE_TOPIC_IDS
    is_chart_reading = domain in ("data", "אי-ודאות") and any(
        kw in topic_entry["title"] for kw in ("דיאגרמ", "תרשים", "קריאת מידע", "ייצוג")
    )

    if grade_number <= 6:
        grade_he = GRADES_HE[grade_number - 1]
        ec, ec_sha = _read_json_with_hash(elementary_skill_dir / "curriculum_elementary.json")
        et, et_sha = _read_json_with_hash(elementary_skill_dir / "curriculum_tools_elementary.json")
        dp, dp_sha = _read_json_with_hash(elementary_skill_dir / "didactic_principles_elementary.json")
        skill_raw = (elementary_skill_dir / "SKILL.md").read_bytes()

        topic_principles = [
            {"id": p.get("id"), "title": p.get("title_he") or p.get("name_he"), "rule": p.get("rule_he") or p.get("summary_he")}
            for p in dp.get("principles", [])
            if topic_entry["sourceTopicId"] in p.get("topic_ids", [])
        ][:4]

        grade_tools = et.get("grade_tools", {}).get(grade_he, {})
        mult_sign = "אסור בכיתה א׳" if grade_number == 1 else ("× בלבד" if grade_number == 2 else "x בלבד (לעולם לא · או *)")
        div_sign = "אסור בכיתה א׳" if grade_number == 1 else "נקודתיים עם רווחים `25 : 5` בלבד (÷ ו־/ אסורים)"

        rules = {
            "schema": "noam-short-skill-rules/v1",
            "band": "elementary",
            "referenceEdition": ec.get("skill_version", "1.0.5-noam"),
            "referenceFiles": {
                "SKILL.md": _sha256_bytes(skill_raw),
                "curriculum_elementary.json": ec_sha,
                "curriculum_tools_elementary.json": et_sha,
                "didactic_principles_elementary.json": dp_sha,
            },
            "gradeNumber": grade_number,
            "gradeHe": grade_he,
            "topicId": topic_entry["topicId"],
            "title": topic_entry["title"],
            "domain": domain,
            "levelProfile": LEVEL_PROFILES[level],
            "goalProfile": GOAL_PROFILES[lesson_goal],
            "typographyAndSigns": {
                "niqqudRequired": grade_number <= 2,
                "minusSign": "U+2212 (−)",
                "multiplicationSign": mult_sign,
                "divisionSign": div_sign,
                "thousandsCommaAllowed": grade_number >= 3 and topic_entry.get("order", 99) >= 51,
                "percentAllowed": grade_number == 6,
                "forbiddenSymbols": ["÷", "*", "·", "∠", "∡", "\\frac", "$"],
            },
            "chronology": {
                "allowedConcepts": list(topic_entry.get("allowedConcepts", [])),
                "forbiddenConcepts": list(topic_entry.get("forbiddenConcepts", []))[:35],
                "gradeToolsSummary": grade_tools.get("allowed", [])[:15] if isinstance(grade_tools, dict) else [],
            },
            "figurePolicy": {
                "geometryFiguresAllowed": is_geometry,
                "tablesAllowed": True,
                "hintsGenerated": False,
                "noamRuleHe": "שרטוטים גאומטריים בגוף השאלה מותרים בגיאומטריה בלבד; אין לייצר רמזים או פתרונות מלאים בדף המורה.",
            },
            "answerPolicy": {
                "finalAnswersOnly": True,
                "forbidFullSolutions": True,
                "forbidHints": True,
            },
            "topicDidacticPrinciples": topic_principles,
        }
    else:
        mc, mc_sha = _read_json_with_hash(middle_skill_dir / "curriculum_tashpaz.json")
        mt, mt_sha = _read_json_with_hash(middle_skill_dir / "curriculum_tools.json")
        gl, gl_sha = _read_json_with_hash(middle_skill_dir / "glossary_he.json")
        ver, skill_sha, has_734_chart_rule = _extract_skill_frontmatter_version(middle_skill_dir / "SKILL.md")

        track = topic_entry["sourceTrack"]
        source_id = topic_entry["sourceTopicId"]
        seq = mt["sequences"][track]
        pos_list = [i for i, r in enumerate(seq) if r["track"] == track and r["topic"] == source_id]
        pos = pos_list[0] if pos_list else len(seq) - 1

        excluded_rules = mt.get("excluded", {}).get(track, [])
        excluded_tool_ids = {tid for r in excluded_rules for tid in r.get("tools", [])}
        # 7.3.4 rule from broad_chronology.py: Grade 8 similarity is AA only
        if grade_number == 8:
            excluded_tool_ids |= {"thm.similarity_sas", "thm.similarity_sss"}

        locations = {(r["track"], r["topic"]): idx for idx, r in enumerate(seq)}
        not_yet_tools = []
        for tool in mt.get("tools", []):
            firsts = [locations[(u["track"], u["topic"])] for u in tool.get("units", []) if (u["track"], u["topic"]) in locations]
            if tool["id"] in excluded_tool_ids or not firsts or min(firsts) > pos:
                not_yet_tools.append(tool["name_he"])

        forbidden_terms = [
            {"pattern": r["pattern"], "useInstead": r.get("use_instead", "")}
            for r in gl.get("forbidden", [])
            if str(grade_number) in r.get("scope", {}).get("grades", [])
        ]

        coord_only = bool(is_coordinate_system and not is_geometry)
        fig_policy = {
            "geometryFiguresAllowed": bool(is_geometry or is_coordinate_system),
            "chartReadingAllowedWhenTestedSkill": bool(is_chart_reading and has_734_chart_rule),
            "tablesAllowed": True,
            "hintsGenerated": False,
            "noamRuleHe": (
                "לפי כלל נועם (7.3.4): שרטוטים מותרים אך ורק בגיאומטריה ובגיאומטריה אנליטית "
                "(לרבות מערכת צירים מסוג coordinate_plane ומשימות סרטוט מילולי בנושאי מערכת צירים, ללא צורות אוקלידיות) "
                "(או תרשים בשאלה כאשר קריאת תרשים היא המיומנות הנבדקת). ביתר הנושאים אין שרטוטים כלל."
                if coord_only
                else
                "לפי כלל נועם (7.3.4): שרטוטים מותרים אך ורק בגיאומטריה ובגיאומטריה אנליטית "
                "(או תרשים בשאלה כאשר קריאת תרשים היא המיומנות הנבדקת). ביתר הנושאים אין שרטוטים כלל."
            ),
        }
        if coord_only:
            fig_policy["coordinatePlaneOnly"] = True

        rules = {
            "schema": "noam-short-skill-rules/v1",
            "band": "middle",
            "referenceEdition": ver,
            "has734UpdatedRules": has_734_chart_rule,
            "referenceFiles": {
                "SKILL.md": skill_sha,
                "curriculum_tashpaz.json": mc_sha,
                "curriculum_tools.json": mt_sha,
                "glossary_he.json": gl_sha,
            },
            "gradeNumber": grade_number,
            "track": track,
            "topicId": topic_entry["topicId"],
            "title": topic_entry["title"],
            "domain": domain,
            "levelProfile": LEVEL_PROFILES[level],
            "goalProfile": GOAL_PROFILES[lesson_goal],
            "typographyAndSigns": {
                "niqqudRequired": False,
                "mathIsolation": "כל מספר, משתנה, משוואה או שם גאומטרי בעברית חייב לשבת בתיבת מתמטיקה מבודדת ($...$ / [[...]])",
                "minusSign": "U+2212 (−)",
                "houseSpelling": gl.get("house_spelling", {}).get("preferred_forms", [])[:12],
            },
            "chronology": {
                "allowedConcepts": list(topic_entry.get("allowedConcepts", [])),
                "forbiddenConcepts": list(topic_entry.get("forbiddenConcepts", []))[:25],
                "notYetAllowedTools": not_yet_tools[:25],
                "grade8SimilarityRule": "זווית-זווית (ז.ז) בלבד" if grade_number == 8 else None,
                "forbiddenTerms": forbidden_terms[:12],
            },
            "figurePolicy": fig_policy,
            "answerPolicy": {
                "finalAnswersOnly": True,
                "forbidFullSolutions": True,
                "forbidHints": True,
            },
        }

    rules["utf8Bytes"] = len(json.dumps(rules, ensure_ascii=False).encode("utf-8"))
    return rules
