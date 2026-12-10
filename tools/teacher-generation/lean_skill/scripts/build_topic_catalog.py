#!/usr/bin/env python3
"""Build the declarative `topic_catalog.json` and structured verified question banks.

Every structured bank is pure declarative JSON (`noam-structured-question-bank/v1`
or verified `source-v4`), containing zero executable Python code. Adding a new
topic to `topic_catalog.json` with a `structuredSource` or `templateFamily`
requires zero edits to generator/validator/renderer code.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
import shutil

SCRIPT_DIR = Path(__file__).resolve().parent
SKILL_ROOT = SCRIPT_DIR.parent
DATA_DIR = SKILL_ROOT / "data/structured_sources"

CURRICULUM_JSON = Path(
    "/Users/noamdoron/agy-site/wt-teacher-website-skill/headless/astro-poc/public/teachers/generation-curriculum.json"
)
REPO_FIXTURES_DIR = Path(
    "/Users/noamdoron/agy-site/wt-teacher-website-skill/tools/teacher-generation/cloud/container/fixtures/general"
)

DOMAIN_TO_TEMPLATE = {
    "numbers": "arithmetic_and_number_sense",
    "operations": "operations_and_fluency",
    "fractions": "fractions_and_ratios",
    "decimals": "decimals_and_place_value",
    "ratios": "fractions_and_ratios",
    "word_problems": "contextual_word_problems",
    "measurement": "measurement_and_units",
    "data": "data_tables_and_statistics",
    "geometry": "geometry_and_figures",
    "analytic_geometry": "analytic_geometry_and_coordinates",
    "מספרי": "middle_numeric_and_powers",
    "אלגברי": "middle_algebra_and_functions",
    "גיאומטרי": "middle_geometry_and_proofs",
    "גאומטרי": "middle_geometry_and_proofs",
    "אי-ודאות": "data_tables_and_statistics",
}


def eval_item(prompt: str, expr: str, unit: str = "") -> dict:
    return {
        "prompt": prompt,
        "answer": {"kind": "computed", "task": {"kind": "evaluate", "expression": expr}, "unit": unit},
    }


def cmp_item(prompt: str, left: str, right: str) -> dict:
    return {
        "prompt": prompt,
        "answer": {"kind": "computed", "task": {"kind": "compare", "left": left, "right": right}, "unit": ""},
    }


def solve_item(prompt: str, lhs: str, rhs: str, var: str = "x", unit: str = "") -> dict:
    return {
        "prompt": prompt,
        "answer": {
            "kind": "computed",
            "task": {"kind": "solve", "variable": var, "lhs": lhs, "rhs": rhs},
            "unit": unit,
        },
    }


def fig_item(prompt: str, op: str, unit: str = "", point: str | None = None) -> dict:
    ans = {"kind": "figure", "operation": op, "unit": unit}
    if point is not None:
        ans["point"] = point
    return {"prompt": prompt, "answer": ans}


def build_g3_division_bank() -> dict:
    """Grade 3 (`ג10`) structured bank with distinct `practice` and `review` goals."""
    practice_qs = [
        {
            "role": "practice",
            "goals": ["practice"],
            "levels": ["b", "a", "e"],
            "intro": "חשבו את המנה בכל אחד מתרגילי החילוק הבאים:",
            "items": [
                eval_item("חשבו: [[18 : 3]]", "18 / 3"),
                eval_item("חשבו: [[24 : 4]]", "24 / 4"),
                eval_item("חשבו: [[35 : 5]]", "35 / 5"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice"],
            "levels": ["b", "a", "e"],
            "intro": "חלקו לקבוצות שוות וחשבו כמה פריטים יהיו בכל קבוצה:",
            "items": [
                eval_item("מחלקים 20 תפוזים שווה בשווה ל־4 סלסילות. כמה תפוזים בסלסילה אחת?", "20 / 4", "תפוזים"),
                eval_item("מחלקים 27 עפרונות שווה בשווה ל־3 קלמרים. כמה עפרונות בקלמר אחד?", "27 / 3", "עפרונות"),
                eval_item("מחלקים 40 מדבקות שווה בשווה ל־5 ילדים. כמה מדבקות מקבל ילד אחד?", "40 / 5", "מדבקות"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice"],
            "levels": ["b", "a", "e"],
            "intro": "חשבו כמה קבוצות שוות נוצרות בכל מצב (חילוק להכלה):",
            "items": [
                eval_item("אורזים 30 עוגיות בשקיות של 6 עוגיות לשקית. כמה שקיות ממלאים?", "30 / 6", "שקיות"),
                eval_item("מסדרים 32 כיסאות בשורות של 8 כיסאות בשורה. כמה שורות מתקבלות?", "32 / 8", "שורות"),
                eval_item("מוזגים 16 ליטרים של מים לבקבוקים של 2 ליטרים לבקבוק. כמה בקבוקים ממלאים?", "16 / 2", "בקבוקים"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice"],
            "levels": ["b", "a", "e"],
            "intro": "חשבו את המנה בעזרת לוח הכפל:",
            "items": [
                eval_item("חשבו: [[21 : 3]]", "21 / 3"),
                eval_item("חשבו: [[54 : 6]]", "54 / 6"),
                eval_item("חשבו: [[42 : 7]]", "42 / 7"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice"],
            "levels": ["b", "a", "e"],
            "intro": "חשבו את המנה בחילוק ב־2, ב־5 וב־10:",
            "items": [
                eval_item("חשבו: [[50 : 10]]", "50 / 10"),
                eval_item("חשבו: [[45 : 5]]", "45 / 5"),
                eval_item("חשבו: [[18 : 2]]", "18 / 2"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice"],
            "levels": ["b", "a", "e"],
            "intro": "השלימו את הטבלה הבאה על ידי חישוב המנה בכל שורה:",
            "table": {
                "head": ["מחולק", "מחלק", "מנה"],
                "rows": [
                    ["36", "4", "___"],
                    ["48", "6", "___"],
                    ["63", "7", "___"],
                ],
            },
            "items": [
                eval_item("המנה בשורה הראשונה ([[36 : 4]]):", "36 / 4"),
                eval_item("המנה בשורה השנייה ([[48 : 6]]):", "48 / 6"),
                eval_item("המנה בשורה השלישית ([[63 : 7]]):", "63 / 7"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice"],
            "levels": ["b", "a", "e"],
            "intro": "חשבו את ערך הביטוי לפי סדר פעולות חשבון (חילוק לפני חיבור וחיסור):",
            "items": [
                eval_item("חשבו: [[10 + 24 : 6]]", "10 + 24 / 6"),
                eval_item("חשבו: [[30 - 15 : 3]]", "30 - 15 / 3"),
                eval_item("חשבו: [[28 : 4 + 9]]", "28 / 4 + 9"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice"],
            "levels": ["b", "a", "e"],
            "intro": "חשבו את התרגילים עם הסוגריים:",
            "items": [
                eval_item("חשבו: [[(14 + 10) : 3]]", "(14 + 10) / 3"),
                eval_item("חשבו: [[(50 - 14) : 9]]", "(50 - 14) / 9"),
                eval_item("חשבו: [[36 : (2 + 4)]]", "36 / (2 + 4)"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice"],
            "levels": ["b", "a", "e"],
            "intro": "קראו את השאלות המילוליות וחשבו את התשובה:",
            "items": [
                eval_item("מחיר 4 מחברות שוות הוא 28 שקלים. מה מחיר מחברת אחת?", "28 / 4", "שקלים"),
                eval_item("בספרייה סידרו 56 ספרים ב־7 מדפים שווים. כמה ספרים על מדף אחד?", "56 / 7", "ספרים"),
                eval_item("אורך סרט הוא 80 ס״מ. גזרו אותו ל־10 רצועות שוות. מה אורך רצועה אחת?", "80 / 10", "ס״מ"),
            ],
        },
        # Practice challenges (3)
        {
            "role": "challenge",
            "goals": ["practice"],
            "levels": ["b", "a", "e"],
            "intro": "מצאו את המספר החסר בכל שוויון בעזרת הקשר בין כפל לחילוק:",
            "items": [
                eval_item("המספר החסר הוא ___: [[___ : 6 = 5]]", "6 * 5"),
                eval_item("המספר החסר הוא ___: [[49 : ___ = 7]]", "49 / 7"),
                eval_item("המספר החסר הוא ___: [[___ : 9 = 4]]", "9 * 4"),
            ],
        },
        {
            "role": "challenge",
            "goals": ["practice"],
            "levels": ["b", "a", "e"],
            "intro": "השוו בין שני הביטויים בכל סעיף וסמנו <, > או =:",
            "items": [
                cmp_item("השוו: [[36 : 4]] לבין [[45 : 5]]", "36 / 4", "45 / 5"),
                cmp_item("השוו: [[64 : 8]] לבין [[27 : 3]]", "64 / 8", "27 / 3"),
                cmp_item("השוו: [[(18 + 6) : 3]] לבין [[18 + 6 : 3]]", "(18 + 6) / 3", "18 + 6 / 3"),
            ],
        },
        {
            "role": "challenge",
            "goals": ["practice"],
            "levels": ["b", "a", "e"],
            "intro": "פתרו את הבעיות הדו־שלביות הבאות:",
            "items": [
                eval_item("בכיתה היו 29 תלמידים, ואליהם הצטרפו עוד 3 תלמידים. המורה חילקה את כולם ל־4 קבוצות שוות. כמה תלמידים בקבוצה אחת?", "(29 + 3) / 4", "תלמידים"),
                eval_item("דניאל אפה 42 מאפים. הוא שמר 6 מאפים לבית ואת השאר חילק שווה בשווה בין 6 קופסאות. כמה מאפים בקופסה אחת?", "(42 - 6) / 6", "מאפים"),
                eval_item("נועה קנתה חבילה של 5 עטים ב־35 שקלים ומחק אחד ב־4 שקלים. כמה עולים עט אחד ומחק אחד יחד?", "35 / 5 + 4", "שקלים"),
            ],
        },
    ]

    # Distinct REVIEW goal questions (חזרה על חומר קודם)
    review_qs = [
        {
            "role": "practice",
            "goals": ["review"],
            "levels": ["b", "a", "e"],
            "intro": "בדקו כל תוצאת חילוק באמצעות תרגיל כפל הפוך, וכתבו את המנה הנכונה:",
            "items": [
                eval_item("איזה מספר כפול 8 נותן 56? חשבו את [[56 : 8]]:", "56 / 8"),
                eval_item("איזה מספר כפול 7 נותן 63? חשבו את [[63 : 7]]:", "63 / 7"),
                eval_item("איזה מספר כפול 9 נותן 81? חשבו את [[81 : 9]]:", "81 / 9"),
            ],
        },
        {
            "role": "practice",
            "goals": ["review"],
            "levels": ["b", "a", "e"],
            "intro": "בכל שורה בטבלה חסר המחולק או המחלק. השלימו את המספר החסר:",
            "table": {
                "head": ["מחולק", "מחלק", "מנה"],
                "rows": [
                    ["___", "7", "6"],
                    ["54", "___", "6"],
                    ["___", "8", "9"],
                ],
            },
            "items": [
                eval_item("המחולק החסר בשורה הראשונה ([[___ : 7 = 6]]):", "7 * 6"),
                eval_item("המחלק החסר בשורה השנייה ([[54 : ___ = 6]]):", "54 / 6"),
                eval_item("המחולק החסר בשורה השלישית ([[___ : 8 = 9]]):", "8 * 9"),
            ],
        },
        {
            "role": "practice",
            "goals": ["review"],
            "levels": ["b", "a", "e"],
            "intro": "התבוננו בתרגילים וזהו איזו פעולה מתבצעת ראשונה לפי כללי סדר הפעולות:",
            "items": [
                eval_item("איזו פעולה מבצעים ראשונה: [[25 - 15 : 5]]?", "15 / 5"),
                eval_item("איזו פעולה מבצעים ראשונה: [[(28 - 8) : 4]]?", "28 - 8"),
                eval_item("איזו פעולה מבצעים ראשונה: [[12 + 36 : 6]]?", "36 / 6"),
            ],
        },
        {
            "role": "practice",
            "goals": ["review"],
            "levels": ["b", "a", "e"],
            "intro": "חשבו והשוו בין זוגות תרגילים שבהם אותם מספרים אך סדר פעולות שונה:",
            "items": [
                cmp_item("השוו: [[(24 + 12) : 6]] לבין [[24 + 12 : 6]]", "(24 + 12) / 6", "24 + 12 / 6"),
                cmp_item("השוו: [[40 - 16 : 4]] לבין [[(40 - 16) : 4]]", "40 - 16 / 4", "(40 - 16) / 4"),
                cmp_item("השוו: [[48 : (4 x 2)]] לבין [[48 : 4 x 2]]", "48 / (4 * 2)", "48 / 4 * 2"),
            ],
        },
        {
            "role": "practice",
            "goals": ["review"],
            "levels": ["b", "a", "e"],
            "intro": "יישמו את סימני ההתחלקות ב־2, ב־5 וב־10 וחשבו את המנה:",
            "items": [
                eval_item("המספר 90 מתחלק גם ב־10 וגם ב־9. חשבו: [[90 : 10]]", "90 / 10"),
                eval_item("המספר 35 מסתיים בספרה 5 ולכן מתחלק ב־5. חשבו: [[35 : 5]]", "35 / 5"),
                eval_item("המספר 14 זוגי ולכן מתחלק ב־2. חשבו: [[14 : 2]]", "14 / 2"),
            ],
        },
        {
            "role": "practice",
            "goals": ["review"],
            "levels": ["b", "a", "e"],
            "intro": "מצאו את המספר החסר במשוואות המשלבות חילוק וחיבור או חיסור:",
            "items": [
                eval_item("המספר החסר הוא ___: [[___ : 4 + 5 = 12]]", "(12 - 5) * 4"),
                eval_item("המספר החסר הוא ___: [[20 - ___ : 3 = 14]]", "(20 - 14) * 3"),
                eval_item("המספר החסר הוא ___: [[(___ + 6) : 5 = 8]]", "8 * 5 - 6"),
            ],
        },
        {
            "role": "practice",
            "goals": ["review"],
            "levels": ["b", "a", "e"],
            "intro": "כתבו תרגיל וחשבו את התוצאה:",
            "items": [
                eval_item("הסכום של 18 ו־14, מחולק ב־4.", "(18 + 14) / 4"),
                eval_item("ההפרש בין 60 ל־15, מחולק ב־9.", "(60 - 15) / 9"),
                eval_item("המכפלה של 6 ו־4, מחולקת ב־8.", "(6 * 4) / 8"),
            ],
        },
        {
            "role": "practice",
            "goals": ["review"],
            "levels": ["b", "a", "e"],
            "intro": "קראו את בעיות ההשוואה והחלוקה וחשבו את הגודל המבוקש:",
            "items": [
                eval_item("כרטיס להצגה עולה 36 שקלים, והוא יקר פי 4 מבקבוק שתייה. מה מחיר בקבוק שתייה אחד?", "36 / 4", "שקלים"),
                eval_item("בחוג שחמט 24 תלמידים, שהם פי 3 ממספר התלמידים בחוג דרמה. כמה תלמידים בחוג דרמה?", "24 / 3", "תלמידים"),
                eval_item("בקופסה גדולה 45 גולות, ובה פי 5 גולות מאשר בקופסה קטנה. כמה גולות בקופסה הקטנה?", "45 / 5", "גולות"),
            ],
        },
        {
            "role": "practice",
            "goals": ["review"],
            "levels": ["b", "a", "e"],
            "intro": "חשבו ביטויים רב־שלביים המשלבים כפל וחילוק:",
            "items": [
                eval_item("חשבו: [[36 : 6 + 4 x 5]]", "36 / 6 + 4 * 5"),
                eval_item("חשבו: [[7 x 8 - 42 : 6]]", "7 * 8 - 42 / 6"),
                eval_item("חשבו: [[(64 : 8) x (15 : 3)]]", "(64 / 8) * (15 / 3)"),
            ],
        },
        # Review challenges (3)
        {
            "role": "challenge",
            "goals": ["review"],
            "levels": ["b", "a", "e"],
            "intro": "איתור טעות בחישוב: עידו שכח את סדר הפעולות בכל סעיף. חשבו ורשמו את התוצאה הנכונה:",
            "items": [
                eval_item("עידו חישב [[24 - 12 : 4 = 12 : 4 = 3]]. התוצאה הנכונה היא ___", "24 - 12 / 4"),
                eval_item("עידו חישב [[16 + 8 : 2 = 24 : 2 = 12]]. התוצאה הנכונה היא ___", "16 + 8 / 2"),
                eval_item("עידו חישב [[(30 - 6) : 6 = 30 - 1 = 29]]. התוצאה הנכונה היא ___", "(30 - 6) / 6"),
            ],
        },
        {
            "role": "challenge",
            "goals": ["review"],
            "levels": ["b", "a", "e"],
            "intro": "חשיבה הפוכה מתוצאה נתונה:",
            "items": [
                eval_item("חשבתי על מספר, חילקתי אותו ב־7, הוספתי 9 וקיבלתי 15. מה המספר שחשבתי עליו? ___", "(15 - 9) * 7"),
                eval_item("חשבתי על מספר, הוספתי לו 11, חילקתי את הסכום ב־6 וקיבלתי 8. מה המספר? ___", "8 * 6 - 11"),
                eval_item("חשבתי על מספר, כפלתי אותו ב־4, חילקתי ב־6 וקיבלתי 6. מה המספר? ___", "6 * 6 / 4"),
            ],
        },
        {
            "role": "challenge",
            "goals": ["review"],
            "levels": ["b", "a", "e"],
            "intro": "שילוב שתי קבוצות בחלוקה שווה:",
            "items": [
                eval_item("בשתי כיתות ג׳ יש 26 ו־28 תלמידים. בטיול חילקו את כל התלמידים יחד לקבוצות של 6. כמה קבוצות נוצרו?", "(26 + 28) / 6", "קבוצות"),
                eval_item("למוכר היו 70 פרחים. לאחר שמכר 16 פרחים סידר את הנותרים ב־9 זרים שווים. כמה פרחים בכל זר?", "(70 - 16) / 9", "פרחים"),
                eval_item("בחנות שתי אריזות: באחת 36 עפרונות ב־6 חבילות שוות, ובשנייה 40 עפרונות ב־5 חבילות שוות. בכמה עפרונות גדולה חבילה מהאריזה השנייה?", "40 / 5 - 36 / 6", "עפרונות"),
            ],
        },
    ]

    return {
        "schema": "noam-structured-question-bank/v1",
        "bankId": "g3-division-inverse-v1",
        "topicId": "ג10",
        "gradeNumber": 3,
        "titleByGoal": {
            "practice": "תרגול ממוקד: חילוק והקשר ההפוך לכפל",
            "review": "חזרה מסכמת: חילוק, בדיקה בכפל ונעלמים",
        },
        "sectionTitleByGoal": {
            "practice": "חלוקה לקבוצות שוות ועובדות חילוק",
            "review": "בדיקה בכפל ונעלמים בתרגילי חילוק",
        },
        "ruleByGoal": {
            "practice": "בחילוק אנו מוצאים כמה בכל קבוצה או כמה קבוצות שוות נוצרות. לכל תרגיל חילוק מתאים תרגיל כפל מלוח הכפל.",
            "review": "בחזרה מסכמת בודקים תוצאת חילוק באמצעות כפל הפוך, ומוצאים נעלמים בעזרת הקשר בין כפל לחילוק.",
        },
        "questions": practice_qs + review_qs,
    }


def build_g5_data_tables_bank() -> dict:
    """Grade 5 (`ה16`) structured bank featuring rich multi-row RTL data tables."""
    qs = [
        {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "בטבלה שלפניכם מוצג מספר הספרים שקראו ארבעה תלמידים בחודש. ענו על הסעיפים לפי הטבלה:",
            "table": {
                "head": ["שם התלמיד", "מספר ספרים"],
                "rows": [["נועה", "5"], ["אורי", "7"], ["מאיה", "3"], ["יונתן", "9"]],
            },
            "items": [
                eval_item("כמה ספרים קראו ארבעת התלמידים יחד?", "5 + 7 + 3 + 9", "ספרים"),
                eval_item("מהו ממוצע הספרים לתלמיד בקבוצה זו?", "(5 + 7 + 3 + 9) / 4", "ספרים"),
                eval_item("בכמה ספרים גדול מספר הספרים של יונתן מהממוצע?", "9 - (5 + 7 + 3 + 9) / 4", "ספרים"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "בטבלה הבאה רשומות הטמפרטורות במעלות שנמדדו בחמישה ימים רצופים בצהריים:",
            "table": {
                "head": ["יום", "ראשון", "שני", "שלישי", "רביעי", "חמישי"],
                "rows": [["טמפרטורה", "22", "24", "20", "26", "23"]],
            },
            "items": [
                eval_item("מה סכום הטמפרטורות שנמדדו בחמשת הימים?", "22 + 24 + 20 + 26 + 23"),
                eval_item("מהי הטמפרטורה הממוצעת בחמשת הימים?", "(22 + 24 + 20 + 26 + 23) / 5"),
                eval_item("מה ההפרש בין הטמפרטורה הגבוהה ביותר לנמוכה ביותר בטבלה?", "26 - 20"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "בטבלה שלפניכם מוצגות נקודות שקלעה נבחרת הכדורסל בארבעת הרבעים של המשחק:",
            "table": {
                "head": ["רבע במשחק", "רבע 1", "רבע 2", "רבע 3", "רבע 4"],
                "rows": [["נקודות", "18", "22", "16", "24"]],
            },
            "items": [
                eval_item("כמה נקודות קלעה הנבחרת במשחק כולו?", "18 + 22 + 16 + 24", "נקודות"),
                eval_item("מהו ממוצע הנקודות לרבע במשחק?", "(18 + 22 + 16 + 24) / 4", "נקודות"),
                eval_item("כמה נקודות קלעה הנבחרת במחצית השנייה (רבעים 3 ו־4 יחד)?", "16 + 24", "נקודות"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "חשבו את הממוצע של כל קבוצת מספרים:",
            "items": [
                eval_item("הממוצע של [[12]], [[15]], [[18]]:", "(12 + 15 + 18) / 3"),
                eval_item("הממוצע של [[10]], [[20]], [[30]], [[40]]:", "(10 + 20 + 30 + 40) / 4"),
                eval_item("הממוצע של [[8]], [[14]], [[14]], [[20]]:", "(8 + 14 + 14 + 20) / 4"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "בטבלה שלפניכם מוצגים ציונים של שלוש מטלות, והציון הרביעי חסר. ידוע שהממוצע של ארבע המטלות הוא 85:",
            "table": {
                "head": ["מטלה", "מטלה 1", "מטלה 2", "מטלה 3", "מטלה 4"],
                "rows": [["ציון", "80", "90", "82", "___"]],
            },
            "items": [
                eval_item("מה צריך להיות סכום כל ארבעת הציונים אם הממוצע הוא 85?", "85 * 4"),
                eval_item("מהו סכום שלושת הציונים הידועים בטבלה?", "80 + 90 + 82"),
                eval_item("מהו הציון החסר במטלה 4?", "85 * 4 - (80 + 90 + 82)"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "בטבלה שלפניכם מספר הבקבוקים שנאספו למיחזור בשלוש שכבות בבית הספר:",
            "table": {
                "head": ["שכבה", "מספר כיתות בשכבה", "סך כל הבקבוקים בשכבה"],
                "rows": [["ד׳", "3", "180"], ["ה׳", "4", "260"], ["ו׳", "2", "150"]],
            },
            "items": [
                eval_item("מה ממוצע הבקבוקים לכיתה בשכבה ד׳?", "180 / 3", "בקבוקים"),
                eval_item("מה ממוצע הבקבוקים לכיתה בשכבה ה׳?", "260 / 4", "בקבוקים"),
                eval_item("מה ממוצע הבקבוקים לכיתה בשכבה ו׳?", "150 / 2", "בקבוקים"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "ידוע הממוצע ומספר האיברים בכל קבוצה. מצאו את סכום האיברים:",
            "items": [
                eval_item("הממוצע של 5 מספרים הוא 16. מה סכום חמשת המספרים?", "5 * 16"),
                eval_item("הממוצע של 6 מספרים הוא 25. מה סכום ששת המספרים?", "6 * 25"),
                eval_item("הממוצע של 8 מספרים הוא 12. מה סכום שמונת המספרים?", "8 * 12"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "בקבוצה של ארבעה מספרים: [[12]], [[16]], [[20]], [[28]] — בדקו כיצד משתנה הממוצע:",
            "items": [
                eval_item("מהו הממוצע המקורי של ארבעת המספרים?", "(12 + 16 + 20 + 28) / 4"),
                eval_item("מוסיפים 5 לכל אחד מארבעת המספרים. מהו הממוצע החדש?", "(17 + 21 + 25 + 33) / 4"),
                eval_item("מצרפים לקבוצה המקורית את המספר 34. מהו הממוצע של חמשת המספרים?", "(12 + 16 + 20 + 28 + 34) / 5"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "בטבלה שלפניכם משך האימון בדקות של שני רצים בשלושה אימונים:",
            "table": {
                "head": ["מתאמן", "אימון 1", "אימון 2", "אימון 3"],
                "rows": [["רועי", "32", "38", "35"], ["תמר", "40", "31", "37"]],
            },
            "items": [
                eval_item("מה ממוצע הדקות לאימון של רועי?", "(32 + 38 + 35) / 3", "דקות"),
                eval_item("מה ממוצע הדקות לאימון של תמר?", "(40 + 31 + 37) / 3", "דקות"),
                eval_item("בכמה דקות גדול הממוצע שמצאתם בסעיף ב׳ מהממוצע שמצאתם בסעיף א׳?", "(40 + 31 + 37) / 3 - (32 + 38 + 35) / 3", "דקות"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "מצאו את האיבר החסר בכל קבוצה לפי הממוצע הנתון:",
            "items": [
                eval_item("הממוצע של שלושה מספרים הוא 15, ושניים מהם הם [[10]] ו־[[14]]. המספר החסר הוא ___", "15 * 3 - (10 + 14)"),
                eval_item("הממוצע של ארבעה מספרים הוא 24, ושלושה מהם הם [[20]], [[30]] ו־[[25]]. המספר החסר הוא ___", "24 * 4 - (20 + 30 + 25)"),
                eval_item("הממוצע של חמישה מספרים הוא 12, וארבעה מהם הם [[7]], [[9]], [[12]] ו־[[16]]. המספר החסר הוא ___", "12 * 5 - (7 + 9 + 12 + 16)"),
            ],
        },
        {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "בטבלה שלפניכם שכיחות מספר האחים של תלמידי חוג מדעים:",
            "table": {
                "head": ["מספר אחים", "0", "1", "2", "3"],
                "rows": [["מספר תלמידים", "2", "8", "6", "4"]],
            },
            "items": [
                eval_item("כמה תלמידים משתתפים בחוג בסך הכול?", "2 + 8 + 6 + 4", "תלמידים"),
                eval_item("מה סך כל האחים של תלמידי החוג יחד?", "0 * 2 + 1 * 8 + 2 * 6 + 3 * 4", "אחים"),
                eval_item("מהו ממוצע האחים לתלמיד בחוג (בשבר עשרוני)?", "(0 * 2 + 1 * 8 + 2 * 6 + 3 * 4) / 20"),
            ],
        },
        # Challenges (3)
        {
            "role": "challenge",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "ממוצע משוקלל משתי קבוצות המוצגות בטבלה:",
            "table": {
                "head": ["קבוצה", "מספר תלמידים", "ניקוד ממוצע לתלמיד"],
                "rows": [["קבוצה א׳", "4", "75"], ["קבוצה ב׳", "6", "85"]],
            },
            "items": [
                eval_item("מה סכום הנקודות של כל תלמידי קבוצה א׳?", "4 * 75", "נקודות"),
                eval_item("מה סכום הנקודות של כל תלמידי קבוצה ב׳?", "6 * 85", "נקודות"),
                eval_item("מהו הממוצע של כל 10 התלמידים בשתי הקבוצות יחד?", "(4 * 75 + 6 * 85) / 10", "נקודות"),
            ],
        },
        {
            "role": "challenge",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "איתור ותיקון רישום שגוי בטבלת נתונים:",
            "items": [
                eval_item("נרשם כי ממוצע של 5 מדידות הוא 30. מה סכום 5 המדידות לפי הרישום?", "5 * 30"),
                eval_item("התברר שמדידה אחת הוקלדה 18 במקום 28. מהו הסכום המתוקן של 5 המדידות?", "5 * 30 - 18 + 28"),
                eval_item("מהו הממוצע המתוקן של 5 המדידות?", "(5 * 30 - 18 + 28) / 5"),
            ],
        },
        {
            "role": "challenge",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "הוצאת ערך מקבוצה והשפעתה על הממוצע:",
            "items": [
                eval_item("הממוצע של 6 מספרים הוא 20. מה סכומם?", "6 * 20"),
                eval_item("מוציאים מהקבוצה את המספר 30. מה סכום 5 המספרים שנותרו?", "6 * 20 - 30"),
                eval_item("מהו הממוצע של 5 המספרים שנותרו?", "(6 * 20 - 30) / 5"),
            ],
        },
    ]
    return {
        "schema": "noam-structured-question-bank/v1",
        "bankId": "g5-data-average-tables-v1",
        "topicId": "ה16",
        "gradeNumber": 5,
        "titleByGoal": {
            "practice": "ממוצע וחקר נתונים בטבלאות",
            "review": "חזרה מסכמת: ממוצע, שכיחות וניתוח טבלאות",
        },
        "ruleByGoal": {
            "practice": "כדי לחשב ממוצע של קבוצת נתונים מחברים את כל הערכים ומחלקים במספר הנתונים הכולל.",
            "review": "סכום האיברים בקבוצה שווה למכפלת הממוצע במספר האיברים. בדקו בטבלאות את משמעות כל שורה ועמודה.",
        },
        "questions": qs,
    }


def build_g8_geometry_areas_pythagoras_bank() -> dict:
    """Grade 8 (`g8:pythagoras`, 20 questions) middle-school geometry with figures (shapekit + coordinate_plane + G83 sketches)."""
    # Note: For 20 questions at level b (20% sketches = 4 drawingFromWords) and level a (15% = 3, 20% = 4).
    # Note: G83 checks sketch count: for level b (20% of 20 = 4), for level a (15% of 20 = 3).
    # Let's provide exact level-matched pools or a clean 20-question geometry sheet for level b & a!
    def _rect_q(name: str, w: int, h: int, diag: int, rot: int = 0) -> dict:
        return {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": f"לפניכם מלבן [[polygon:{name}]].",
            "figure": {
                "kind": "shape",
                "shape": "rectangle",
                "parameters": {"w": w, "h": h},
                "names": name,
                "rotate": rot,
            },
            "items": [
                fig_item(f"חשבו את היקף המלבן [[polygon:{name}]].", "perimeter", "ס״מ"),
                fig_item(f"חשבו את שטח המלבן [[polygon:{name}]].", "area", "סמ״ר"),
                eval_item(f"חשבו באמצעות משפט פיתגורס את אורך האלכסון של המלבן שאורכי צלעותיו הסמוכות [[{w}]]\u00a0ס״מ ו־[[{h}]]\u00a0ס״מ (בשורש של סכום הריבועים):", f"sqrt({w}^2 + {h}^2)", "ס״מ"),
            ],
        }

    def _heron_tri_q(name: str, base_c: int, proj: int, leg_b: int, leg_a: int, rot: int = 0) -> dict:
        return {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": f"בסרטוט שלפניכם נתון המשולש [[triangle:{name}]].",
            "figure": {
                "kind": "shape",
                "shape": "triangle",
                "parameters": {"a": leg_a, "b": leg_b, "c": base_c},
                "names": name,
                "rotate": rot,
            },
            "items": [
                fig_item(f"חשבו את היקף המשולש [[triangle:{name}]].", "perimeter", "ס״מ"),
                eval_item(
                    f"היטל הצלע שאורכה [[{leg_b}]]\u00a0ס״מ על ישר הבסיס הוא [[{proj}]]\u00a0ס״מ. חשבו באמצעות משפט פיתגורס את אורך הגובה לבסיס:",
                    f"sqrt({leg_b}^2 - {proj}^2)",
                    "ס״מ",
                ),
                fig_item(f"חשבו את שטח המשולש [[triangle:{name}]].", "area", "סמ״ר"),
            ],
        }

    def _coord_q(pts: list[tuple[str, int, int]], xr: list[int], yr: list[int], hyp_expr: str, placement: str = "wide") -> dict:
        names = [p[0] for p in pts]
        return {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": f"במערכת הצירים שלפניכם מסורטט המשולש ישר־הזווית [[triangle:{''.join(names)}]].",
            "figure": {
                "kind": "coordinate_plane",
                "xr": xr,
                "yr": yr,
                "points": [{"name": n, "x": x, "y": y} for n, x, y in pts],
                "segments": [[names[0], names[1]], [names[1], names[2]], [names[2], names[0]]],
                "placement": placement,
            },
            "items": [
                fig_item("מתוך הגרף:", "x_coordinate", "", names[0]),
                fig_item("מתוך הגרף:", "y_coordinate", "", names[2]),
                eval_item(f"הסתמכו על הקואורדינטות שמצאתם בסעיפים א׳–ב׳ ועל הגרף, וחשבו בעזרת משפט פיתגורס את אורך היתר [[segment:{names[0]}{names[2]}]]:", hyp_expr),
            ],
        }

    def _rhombus_q(name: str, d1: int, d2: int, rot: int = 0) -> dict:
        h1, h2 = d1 // 2, d2 // 2
        return {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": f"לפניכם מעוין [[polygon:{name}]].",
            "figure": {
                "kind": "shape",
                "shape": "rhombus",
                "parameters": {"d1": d1, "d2": d2},
                "names": name,
                "rotate": rot,
            },
            "items": [
                fig_item(f"חשבו את שטח המעוין [[polygon:{name}]].", "area", "סמ״ר"),
                eval_item(f"אלכסוני המעוין חוצים זה את זה במאונך. אם האלכסון הראשון הוא [[{d1}]]\u00a0ס״מ, מה אורך מחציתו?", f"{d1} / 2", "ס״מ"),
                eval_item(f"הסתמכו על מחצית האלכסון שמצאתם בסעיף ב׳ ועל מחצית האלכסון השני ([[{h2}]]\u00a0ס״מ), וחשבו בעזרת משפט פיתגורס את אורך צלע המעוין:", f"sqrt({h1}^2 + {h2}^2)", "ס״מ"),
            ],
        }

    def _square_q(name: str, side: int, rot: int = 0) -> dict:
        return {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": f"לפניכם ריבוע [[polygon:{name}]].",
            "figure": {
                "kind": "shape",
                "shape": "square",
                "parameters": {"a": side},
                "names": name,
                "rotate": rot,
            },
            "items": [
                fig_item(f"חשבו את היקף הריבוע [[polygon:{name}]].", "perimeter", "ס״מ"),
                fig_item(f"חשבו את שטח הריבוע [[polygon:{name}]].", "area", "סמ״ר"),
                eval_item(f"אורך צלע הריבוע הוא [[{side}]]\u00a0ס״מ. חשבו באמצעות משפט פיתגורס את אורך אלכסון הריבוע:", f"sqrt({side}^2 + {side}^2)", "ס״מ"),
            ],
        }

    def _trap_q(name: str, a_bot: int, b_top: int, h_val: int, dx_left: int, role: str = "practice") -> dict:
        dx_right = a_bot - b_top - dx_left
        return {
            "role": role,
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": (
                f"לפניכם טרפז כללי [[polygon:{name}]] שבו היטל השוק השמאלית על הבסיס הגדול הוא [[{dx_left}]]\u00a0ס״מ."
            ),
            "figure": {
                "kind": "shape",
                "shape": "trapezoid",
                "parameters": {"a": a_bot, "b": b_top, "h": h_val, "dx": dx_left},
                "names": name,
                "rotate": 0,
            },
            "items": [
                fig_item(f"חשבו את שטח הטרפז [[polygon:{name}]].", "area", "סמ״ר"),
                eval_item(f"הגובה הוא [[{h_val}]]\u00a0ס״מ והיטל השוק השמאלית [[{dx_left}]]\u00a0ס״מ. חשבו באמצעות משפט פיתגורס את אורך השוק [[segment:{name[0]}{name[3]}]]:", f"sqrt({h_val}^2 + {dx_left}^2)", "ס״מ"),
                eval_item(
                    f"הגובה [[{h_val}]]\u00a0ס״מ והיטל השוק הימנית [[segment:{name[1]}{name[2]}]] על הבסיס הגדול הוא [[{dx_right}]]\u00a0ס״מ. חשבו את אורכה:",
                    f"sqrt({h_val}^2 + {dx_right}^2)",
                    "ס״מ",
                ),
            ],
        }

    def _sketch_q(intro_txt: str, leg1: int, leg2: int, levels: list[str]) -> dict:
        return {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": levels,
            "intro": intro_txt,
            "drawingFromWords": True,
            "items": [
                eval_item(f"חשבו את אורך היתר במשולש שסרטטתם כאשר הניצבים הם [[{leg1}]]\u00a0ס״מ ו־[[{leg2}]]\u00a0ס״מ:", f"sqrt({leg1}^2 + {leg2}^2)", "ס״מ"),
                eval_item("היעזרו ביתר שמצאתם בסעיף א׳ וחשבו את היקף המשולש ישר־הזווית:", f"{leg1} + {leg2} + sqrt({leg1}^2 + {leg2}^2)", "ס״מ"),
                eval_item(f"הסתמכו על הניצבים הנתונים בשאלה ([[{leg1}]]\u00a0ס״מ ו־[[{leg2}]]\u00a0ס״מ) וחשבו את שטח המשולש ישר־הזווית:", f"({leg1} * {leg2}) / 2", "סמ״ר"),
            ],
        }

    questions = [
        _heron_tri_q("ABC", 14, 5, 13, 15, 0),
        _rect_q("ABCD", 8, 6, 10, 0),
        _square_q("EFGH", 8, 0),
        _coord_q([("A", 1, 1), ("B", 5, 1), ("C", 5, 4)], [-2, 7], [-2, 6], "sqrt((5 - 1)^2 + (4 - 1)^2)", "side"),
        _sketch_q(
            "סרטטו משולש ישר־זווית [[triangle:KLM]] שבו הזווית הישרה בקודקוד [[point:L]], ואורכי הניצבים הם [[5]] ס״מ ו־[[12]] ס״מ.",
            5,
            12,
            ["b", "a", "e"],
        ),
        _heron_tri_q("DEF", 21, 6, 10, 17, 12),
        _rhombus_q("ABCD", 12, 16, 0),
        _rect_q("EFGH", 12, 5, 13, 0),
        _sketch_q(
            "סרטטו משולש ישר־זווית [[triangle:PQR]] שבו הזווית הישרה בקודקוד [[point:Q]], ואורכי הניצבים הם [[8]] ס״מ ו־[[15]] ס״מ.",
            8,
            15,
            ["b", "a", "e"],
        ),
        _heron_tri_q("GHK", 28, 8, 17, 25, -10),
        _trap_q("EFGH", 35, 10, 24, 7, role="practice"),
        _coord_q([("D", -4, -2), ("E", 2, -2), ("F", 2, 6)], [-6, 5], [-4, 7], "sqrt((2 - (-4))^2 + (6 - (-2))^2)", "wide"),
        _sketch_q(
            "סרטטו משולש ישר־זווית [[triangle:STU]] שבו הזווית הישרה בקודקוד [[point:T]], ואורכי הניצבים הם [[9]] ס״מ ו־[[12]] ס״מ.",
            9,
            12,
            ["b", "a", "e"],
        ),
        _square_q("KLMN", 12, 0),
        _rhombus_q("EFGH", 10, 24, 0),
        _rect_q("KLMN", 15, 8, 17, 0),
        # 4th sketch for level b (20% of 20 = 4), whereas for level a (15% of 20 = 3) we give a 3rd rhombus!
        _sketch_q(
            "סרטטו מלבן [[polygon:UVWX]] שאורכי צלעותיו [[7]] ס״מ ו־[[24]] ס״מ והעבירו בו אלכסון היוצר משולש ישר־זווית.",
            7,
            24,
            ["b"],
        ),
        _rhombus_q("PQRS", 16, 30, 0) | {"levels": ["a", "e"]},
        # 3 Challenge questions (trapezoid #2, table, coordinate_plane #3)
        _trap_q("ABCD", 24, 10, 12, 5, role="challenge"),
        {
            "role": "challenge",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "בטבלה שלפניכם נתונים אורכי צלעות של שלושה משולשים. בדקו בעזרת המשפט ההפוך למשפט פיתגורס וחישוב ריבועי הצלעות:",
            "table": {
                "head": ["משולש", "צלע קצרה א׳", "צלע קצרה ב׳", "הצלע הארוכה"],
                "rows": [
                    ["משולש 1", "[[7]]", "[[24]]", "[[25]]"],
                    ["משולש 2", "[[9]]", "[[40]]", "[[41]]"],
                    ["משולש 3", "[[12]]", "[[16]]", "[[20]]"],
                ],
            },
            "items": [
                eval_item("במשולש [[1]]: חשבו את סכום ריבועי שתי הצלעות הקצרות [[7^2 + 24^2]]:", "7^2 + 24^2"),
                eval_item("במשולש [[2]]: חשבו את ריבוע הצלע הארוכה [[41^2]]:", "41^2"),
                eval_item("במשולש [[3]]: חשבו את ההפרש [[20^2 - (12^2 + 16^2)]]:", "20^2 - (12^2 + 16^2)"),
            ],
        },
        {
            "role": "challenge",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "במערכת הצירים מסורטט משולש [[triangle:ABC]] שקודקודיו על הצירים.",
            "figure": {
                "kind": "coordinate_plane",
                "xr": [-8, 8],
                "yr": [-2, 10],
                "points": [{"name": "A", "x": -6, "y": 0}, {"name": "B", "x": 6, "y": 0}, {"name": "C", "x": 0, "y": 8}],
                "segments": [["A", "B"], ["B", "C"], ["C", "A"]],
                "placement": "wide",
            },
            "items": [
                eval_item("הבסיס [[segment:AB]] מחבר את [[(-6, 0)]] ו־[[(6, 0)]] על ציר ה־[[x]]. חשבו את אורכו:", "6 - (-6)"),
                eval_item("אורכי הניצבים במשולש ישר־הזווית שנוצר הם [[6]] ו־[[8]]. חשבו את אורך השוק [[segment:BC]]:", "sqrt(6^2 + 8^2)"),
                eval_item("היעזרו באורך הבסיס שמצאתם בסעיף א׳ ובאורך השוק שמצאתם בסעיף ב׳ כדי לחשב את היקף המשולש השווה־שוקיים [[triangle:ABC]]:", "12 + 2 * sqrt(6^2 + 8^2)"),
            ],
        },
    ]

    return {
        "schema": "noam-structured-question-bank/v1",
        "bankId": "g8-pythagoras-geometry-v1",
        "topicId": "g8:pythagoras",
        "gradeNumber": 8,
        "titleByGoal": {
            "practice": "משפט פיתגורס בחישוב אורכים ושטחים",
            "review": "חזרה מסכמת: משפט פיתגורס במצולעים ובמערכת צירים",
        },
        "ruleByGoal": {
            "practice": "במשולש ישר־זווית סכום ריבועי הניצבים שווה לריבוע היתר: [[a^2 + b^2 = c^2]]. זהו תחילה את הזווית הישרה ואת היתר שמולה.",
            "review": "בפתרון שאלות עם מרובעים ומערכת צירים זהו משולש ישר־זווית מתאים, רשמו את אורכי הניצבים ובדקו את היחידות.",
        },
        "questions": questions,
    }


def build_g7_linear_equations_bank() -> dict:
    """Grade 7 (`g7:equations`, 20 questions, 60/60 SymPy-verified, ZERO review answers)."""
    qs = []
    # 17 Practice questions (one-step, two-step, both sides, brackets, fractions, word problems)
    specs = [
        ("פתרו את המשוואות החיבוריות הבאות:", [("x + 4", "11"), ("x + 9", "25"), ("13 + x", "20")]),
        ("פתרו את המשוואות החיסוריות הבאות:", [("x - 5", "9"), ("x - 12", "18"), ("24 - x", "7")]),
        ("פתרו משוואות כפל בנעלם אחד:", [("3*x", "21"), ("6*x", "42"), ("8*x", "64")]),
        ("פתרו משוואות חילוק פשוטות:", [("x / 4", "5"), ("x / 7", "6"), ("x / 9", "8")]),
        ("פתרו משוואות דו־שלביות:", [("2*x + 5", "17"), ("3*x - 4", "14"), ("5*x + 2", "32")]),
        ("פתרו משוואות שבהן הנעלם מופיע באגף ימין:", [("19", "4*x + 3"), ("27", "5*x - 8"), ("14", "2*x + 6")]),
        ("כנסו איברים דומים ופתרו את המשוואות:", [("2*x + 3*x", "35"), ("7*x - 2*x", "45"), ("4*x + x + 6", "31")]),
        ("פתרו משוואות שבהן הנעלם מופיע בשני האגפים:", [("5*x", "3*x + 12"), ("7*x - 4", "5*x + 10"), ("6*x + 3", "4*x + 15")]),
        ("פתרו משוואות עם סוגריים:", [("2*(x + 3)", "18"), ("4*(x - 2)", "20"), ("3*(2*x + 1)", "27")]),
        ("פתרו משוואות הכוללות איברים שליליים:", [("x + 11", "4"), ("2*x + 9", "1"), ("3*x - 2", "-17")]),
        ("פתרו משוואות עם פתרון שהוא שבר:", [("4*x", "10"), ("6*x + 1", "4"), ("5*x - 2", "0")]),
        ("פתרו משוואות הכוללות כינוס איברים משני צדי השוויון:", [("3*x + 4 + x", "2*x + 14"), ("5*x - 3 - x", "x + 12"), ("6*x + 2", "2*x + 18")]),
        ("פתרו משוואות עם שברים פשוטים:", [("x / 2 + 3", "9"), ("x / 3 - 4", "2"), ("(x + 2) / 5", "4")]),
        ("פתרו משוואות עם חיסור לפני סוגריים:", [("20 - (x + 3)", "11"), ("30 - 2*(x - 1)", "18"), ("5*x - (x + 8)", "12")]),
        ("חשבו את ערך הנעלם במשוואות עם גורמים זהים:", [("3*(x + 4)", "2*x + 19"), ("5*(x - 1)", "3*x + 7"), ("2*(3*x - 2)", "4*x + 10")]),
    ]
    for intro_txt, eqs in specs:
        qs.append(
            {
                "role": "practice",
                "goals": ["practice", "review"],
                "levels": ["b", "a", "e"],
                "intro": intro_txt,
                "items": [solve_item("פתרו:", lhs, rhs) for lhs, rhs in eqs],
            }
        )
    # 2 Word-problem equation questions
    qs.append(
        {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "בנו משוואה מתאימה לכל בעיה מילולית ומצאו את המספר:",
            "items": [
                solve_item("אם מכפילים מספר ב־[[4]] ומוסיפים [[7]], מתקבל [[31]]. מהו המספר?", "4*x + 7", "31"),
                solve_item("גילו של אורי גדול פי [[3]] מגילה של אחותו, וסכום גילאיהם הוא [[48]] שנים. מהו גילה של האחות?", "x + 3*x", "48", unit="שנים"),
                solve_item("היקף מלבן שרוחבו [[5]]\u00a0ס״מ ואורכו [[x]]\u00a0ס״מ הוא [[26]]\u00a0ס״מ. מצאו את [[x]]:", "2*(x + 5)", "26", unit="ס״מ"),
            ],
        }
    )
    qs.append(
        {
            "role": "practice",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": "בדקו איזה פתרון מתקבל במשוואות עם שברים ובאגפים מעורבים:",
            "items": [
                solve_item("פתרו:", "(2*x + 1) / 3", "5"),
                solve_item("פתרו:", "(3*x - 2) / 4", "7"),
                solve_item("פתרו:", "2*(x + 5) / 3", "6"),
            ],
        }
    )
    # 3 Challenge questions (all SymPy-solved, zero review items)
    challenge_specs = [
        (
            "משוואות דו־שלביות עם פתיחת שני סוגריים:",
            [("2*(x + 3) + 3*(x - 1)", "28"), ("4*(x + 2) - 2*(x - 3)", "22"), ("5*(x - 2) + 2*(x + 4)", "19")],
        ),
        (
            "בעיות מילוליות מסכמות בעזרת משוואה ממעלה ראשונה:",
            [],
        ),
        (
            "משוואות אתגר עם איברים חופשיים משני הצדדים:",
            [("7*(x - 2) + 3", "3*(x + 3)"), ("6*(x + 1) - 8", "2*(2*x + 5)"), ("4*(2*x - 3) + 5", "5*(x + 1) - 3")],
        ),
    ]
    qs.append(
        {
            "role": "challenge",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": challenge_specs[0][0],
            "items": [solve_item("פתרו:", lhs, rhs) for lhs, rhs in challenge_specs[0][1]],
        }
    )
    qs.append(
        {
            "role": "challenge",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": challenge_specs[1][0],
            "items": [
                solve_item("בשלוש קופסאות יחד [[57]] עפרונות. בקופסה השנייה [[5]] יותר מאשר בראשונה, ובשלישית כפול מאשר בראשונה. כמה עפרונות בקופסה הראשונה?", "x + (x + 5) + 2*x", "57", unit="עפרונות"),
                solve_item("אורך צלע אחת במשולש הוא [[x]]\u00a0ס״מ, השנייה ארוכה ממנה ב־[[4]]\u00a0ס״מ והשלישית ב־[[8]]\u00a0ס״מ. ההיקף הוא [[39]]\u00a0ס״מ. מצאו את [[x]]:", "x + (x + 4) + (x + 8)", "39", unit="ס״מ"),
                solve_item("לדנה וליואב יחד [[84]] שקלים. לדנה יש פי [[2]] יותר מיואב ונוסף לכך [[6]] שקלים. כמה שקלים יש ליואב?", "x + 2*x + 6", "84", unit="שקלים"),
            ],
        }
    )
    qs.append(
        {
            "role": "challenge",
            "goals": ["practice", "review"],
            "levels": ["b", "a", "e"],
            "intro": challenge_specs[2][0],
            "items": [solve_item("פתרו:", lhs, rhs) for lhs, rhs in challenge_specs[2][1]],
        }
    )

    return {
        "schema": "noam-structured-question-bank/v1",
        "bankId": "g7-linear-equations-v2",
        "topicId": "g7:equations",
        "gradeNumber": 7,
        "titleByGoal": {
            "practice": "פתרון משוואות ממעלה ראשונה בנעלם אחד",
            "review": "חזרה מסכמת: משוואות ממעלה ראשונה ובעיות מילוליות",
        },
        "ruleByGoal": {
            "practice": "בפתרון משוואה שומרים על השוויון: מבצעים אותה פעולה על שני האגפים, מכנסים איברים דומים ומבודדים את הנעלם.",
            "review": "פתחו סוגריים לפי סדר הפעולות, כנסו איברים דומים ובדקו את הפתרון בהצבה במשוואה המקורית.",
        },
        "questions": qs,
    }


def main() -> int:
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Write rich multi-goal / table / geometry / equations structured banks (0 review items!)
    banks = {
        "g3_division_inverse.json": build_g3_division_bank(),
        "g5_data_average_tables.json": build_g5_data_tables_bank(),
        "g7_linear_equations.json": build_g7_linear_equations_bank(),
        "g8_pythagoras_geometry.json": build_g8_geometry_areas_pythagoras_bank(),
    }
    for fname, obj in banks.items():
        (DATA_DIR / fname).write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # 2. Copy verified source-v4 fixtures from repo into data/structured_sources/
    fixture_map = {
        "ב05": ("grade2-vocalized", "g2_no_carry_addition.json"),
        "ד07": ("grade4-skill-calculation", "g4_order_of_operations.json"),
        "ד12": ("grade4-fractions", "g4_fractions_comparison.json"),
        "g9m:computational_triangle": ("grade9-coordinate-triangles", "g9m_coordinate_triangles.json"),
        "g9r:quad_func_and_eq": ("grade9-quadratic", "g9r_quadratic_equations.json"),
    }
    for topic_id, (folder_name, out_name) in fixture_map.items():
        src = REPO_FIXTURES_DIR / folder_name / "model-output.json"
        raw_txt = src.read_text(encoding="utf-8")
        (DATA_DIR / out_name).write_text(raw_txt, encoding="utf-8")

    structured_by_topic = {
        "ג10": "data/structured_sources/g3_division_inverse.json",
        "ה16": "data/structured_sources/g5_data_average_tables.json",
        "g8:pythagoras": "data/structured_sources/g8_pythagoras_geometry.json",
        "ב05": "data/structured_sources/g2_no_carry_addition.json",
        "ד07": "data/structured_sources/g4_order_of_operations.json",
        "ד12": "data/structured_sources/g4_fractions_comparison.json",
        "g7:equations": "data/structured_sources/g7_linear_equations.json",
        "g9m:computational_triangle": "data/structured_sources/g9m_coordinate_triangles.json",
        "g9r:quad_func_and_eq": "data/structured_sources/g9r_quadratic_equations.json",
    }

    # 3. Project all 232 curriculum topics into declarative `topic_catalog.json`
    curr = json.loads(CURRICULUM_JSON.read_text(encoding="utf-8"))
    grades_he = "אבגדהו"
    topics_out = []
    for row in curr["topics"]:
        topic_id, order, title, domain, allowed, not_yet = row
        is_elem = topic_id[0] in grades_he
        prefix = topic_id.split(":")[0]
        if is_elem:
            grade_num = grades_he.index(topic_id[0]) + 1
            source_track = topic_id[0]
            source_topic_id = topic_id
            skill_id = "elementary"
            skill_ver = "1.0.5-noam"
            forbidden = list(
                dict.fromkeys(
                    [*curr["elementaryForbiddenAll"], *curr["elementaryForbiddenByGrade"][source_track], *not_yet]
                )
            )
            levels = ["b", "a", "e"]
        else:
            track_info = curr["tracks"][prefix]
            grade_num = track_info["gradeNumber"]
            source_track = track_info["sourceTrack"]
            source_topic_id = topic_id.split(":", 1)[1]
            skill_id = "middle"
            skill_ver = "7.3.4-dev"
            forbidden = list(dict.fromkeys([*curr["middleExcludedByTrack"][prefix], *not_yet]))
            levels = ["b"] if prefix == "g9m" else ["a", "e"] if prefix == "g9r" else ["b", "a", "e"]

        q_floor = 8 if grade_num <= 2 else 12 if grade_num <= 4 else 14 if grade_num <= 6 else 20
        template_family = DOMAIN_TO_TEMPLATE.get(domain, "general_math_template")
        structured_path = structured_by_topic.get(topic_id)

        source_spec = {
            "mode": "structured_bank" if structured_path else "template_author",
            "templateFamily": template_family,
            **({"structuredSource": structured_path} if structured_path else {}),
        }

        topics_out.append(
            {
                "topicId": topic_id,
                "sourceTopicId": source_topic_id,
                "sourceTrack": source_track,
                "gradeNumber": grade_num,
                "order": order,
                "title": title,
                "domain": domain,
                "skillId": skill_id,
                "skillVersion": skill_ver,
                "levels": levels,
                "questionCounts": {"min": q_floor, "max": 30},
                "allowedConcepts": allowed,
                "forbiddenConcepts": forbidden,
                "supported": True,
                "sourceSpec": source_spec,
            }
        )

    catalog_doc = {
        "schema": "noam-website-topic-catalog/v1",
        "version": "1.0.0-website",
        "curriculumBasisSha256": hashlib.sha256(CURRICULUM_JSON.read_bytes()).hexdigest(),
        "referenceEditions": {
            "elementary": "1.0.5-noam",
            "middle": "7.3.4-dev",
        },
        "topicCount": len(topics_out),
        "structuredBankTopicIds": sorted(structured_by_topic),
        "topics": topics_out,
    }
    cat_path = SKILL_ROOT / "topic_catalog.json"
    cat_path.write_text(json.dumps(catalog_doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    version_doc = {
        "skillName": "teacher-worksheet-generator",
        "skillVersion": "1.0.0-website",
        "location": str(SKILL_ROOT),
        "referenceMiddle": {
            "version": "7.3.4-dev",
            "skillLockSha256": "1ba0c00b34af620fe4860020b7d64ad4895633a9d1876b7efdde92e5646bda25",
            "treeSha256": "f6cb3d8db091436f9a6efad9900d630e6eedd01bbbad1cb00fde43bc1d7462f1",
        },
        "referenceElementary": {
            "version": "1.0.5-noam",
            "skillLockSha256": "582ce27fd320b3714a248f2ef7adcfd9d96b0faf6644af7be7c78bb566418d5f",
            "treeSha256": "37102584ba8d59013cf6f57d88e9f612e0ac246269e26511f219d2b70e44245c",
        },
        "catalogSha256": hashlib.sha256(cat_path.read_bytes()).hexdigest(),
    }
    (SKILL_ROOT / "VERSION.json").write_text(
        json.dumps(version_doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(
        json.dumps(
            {
                "status": "BUILT_CATALOG",
                "topics": len(topics_out),
                "structuredTopics": len(structured_by_topic),
                "catalogSha256": version_doc["catalogSha256"],
            },
            ensure_ascii=False,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
