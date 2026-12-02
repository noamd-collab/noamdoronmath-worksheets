"""Data-driven topic catalog and structured-source resolver.

Zero topic-specific code branches:
- Adding a valid topic entry to `topic_catalog.json` (with gradeNumber, levels,
  allowedConcepts, and a declarative `sourceSpec`) enables full generation,
  validation, and PDF/DOCX rendering without modifying any Python code.
- Prefers verified structured sources (`structuredSource`) whenever present.
- Returns explicit, human-readable Hebrew + machine-readable diagnostics (`missingFields`)
  when a topic is unsupported or lacks required catalog/source data — never inventing
  a worksheet, silently switching to an untested route, or producing partial outputs.
"""
from __future__ import annotations

from copy import deepcopy
import hashlib
import json
from pathlib import Path

TEMPLATE_FAMILIES = {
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


class CatalogResolutionError(ValueError):
    """Explicit fail-closed error naming the exact missing data or source."""

    def __init__(self, code: str, message_he: str, *, missing_fields: list[str] | None = None, topic_id: str | None = None):
        self.code = code
        self.message_he = message_he
        self.missing_fields = list(missing_fields or [])
        self.topic_id = topic_id
        super().__init__(f"[{code}] {message_he} (missing={self.missing_fields})")

    def to_dict(self) -> dict:
        return {
            "ok": False,
            "code": self.code,
            "topicId": self.topic_id,
            "missingFields": self.missing_fields,
            "messageHe": self.message_he,
        }


def load_topic_catalog(catalog_path: Path) -> dict:
    if not catalog_path.is_file():
        raise CatalogResolutionError(
            "CATALOG_FILE_MISSING",
            f"קובץ קטלוג הנושאים לא נמצא בנתיב: {catalog_path}",
            missing_fields=["catalogFile"],
        )
    raw = catalog_path.read_bytes()
    data = json.loads(raw.decode("utf-8"))
    if not isinstance(data, dict) or data.get("schema") != "noam-website-topic-catalog/v1" or not isinstance(data.get("topics"), list):
        raise CatalogResolutionError(
            "CATALOG_SCHEMA_INVALID",
            "מבנה קטלוג הנושאים אינו תקין (נדרש schema='noam-website-topic-catalog/v1' ורשימת topics).",
            missing_fields=["schema", "topics"],
        )
    by_id = {}
    for entry in data["topics"]:
        tid = entry.get("topicId")
        if not isinstance(tid, str) or not tid or tid in by_id:
            raise CatalogResolutionError(
                "CATALOG_DUPLICATE_OR_INVALID_TOPIC_ID",
                f"מזהה נושא כפול או חסר בקטלוג: {tid!r}",
                missing_fields=["topicId"],
            )
        by_id[tid] = entry
    return {
        "sha256": hashlib.sha256(raw).hexdigest(),
        "raw": data,
        "byId": by_id,
        "baseDir": catalog_path.parent,
    }


def resolve_topic_entry(catalog: dict, *, grade_number: int, topic_id: str, level: str, question_count: int, explicit_short_sheet: bool = False) -> dict:
    """Validate topic registration and check all required fields for the requested grade/level/count."""
    entry = catalog["byId"].get(topic_id)
    if entry is None:
        raise CatalogResolutionError(
            "UNKNOWN_TOPIC",
            f"הנושא '{topic_id}' אינו קיים בקטלוג הנושאים של המחולל.",
            missing_fields=["topicEntry"],
            topic_id=topic_id,
        )

    missing = []
    for req_key in ("gradeNumber", "title", "domain", "skillId", "sourceTrack", "sourceTopicId", "levels", "allowedConcepts", "sourceSpec"):
        val = entry.get(req_key)
        if val is None or (isinstance(val, (list, dict, str)) and len(val) == 0):
            missing.append(req_key)
    if missing:
        raise CatalogResolutionError(
            "TOPIC_CATALOG_INCOMPLETE",
            f"רישום הנושא '{entry.get('title', topic_id)}' ({topic_id}) בקטלוג חסר שדות חובה: {', '.join(missing)}.",
            missing_fields=missing,
            topic_id=topic_id,
        )

    if entry.get("supported") is False:
        declared_missing = entry.get("missingRequirements") or ["structuredSource", "templateFamily"]
        reason = entry.get("unsupportedReasonHe") or (
            f"הנושא '{entry['title']}' ({topic_id}) טרם נתמך במחולל: חסרים {', '.join(declared_missing)}."
        )
        raise CatalogResolutionError(
            "TOPIC_NOT_SUPPORTED",
            reason,
            missing_fields=declared_missing,
            topic_id=topic_id,
        )

    if entry["gradeNumber"] != grade_number:
        raise CatalogResolutionError(
            "GRADE_TOPIC_MISMATCH",
            f"הנושא '{entry['title']}' ({topic_id}) שייך לכיתה {entry['gradeNumber']}, אך התבקשה כיתה {grade_number}.",
            missing_fields=[f"gradeNumber:{grade_number}"],
            topic_id=topic_id,
        )

    if level not in entry["levels"]:
        raise CatalogResolutionError(
            "TOPIC_LEVEL_UNSUPPORTED",
            f"הרמה '{level}' אינה נתמכת בנושא '{entry['title']}' ({topic_id}). הרמות הזמינות בקטלוג: {', '.join(entry['levels'])}.",
            missing_fields=[f"level:{level}"],
            topic_id=topic_id,
        )

    q_bounds = entry.get("questionCounts") or {}
    q_min = 4 if explicit_short_sheet else int(q_bounds.get("min", 8 if grade_number <= 2 else 12 if grade_number <= 4 else 14 if grade_number <= 6 else 20))
    q_max = int(q_bounds.get("max", 30))
    if not (q_min <= question_count <= q_max):
        raise CatalogResolutionError(
            "QUESTION_COUNT_UNSUPPORTED",
            f"מספר השאלות המבוקש ({question_count}) מחוץ לטווח הנתמך לנושא '{entry['title']}' ({q_min}–{q_max}).",
            missing_fields=[f"questionCount:{q_min}..{q_max}"],
            topic_id=topic_id,
        )

    spec = entry["sourceSpec"]
    if not isinstance(spec, dict) or (not spec.get("structuredSource") and not spec.get("templateFamily")):
        raise CatalogResolutionError(
            "TOPIC_SOURCE_MISSING",
            f"לנושא '{entry['title']}' ({topic_id}) לא הוגדר בקטלוג לא מקור מובנה (structuredSource) ולא תבנית יצירה (templateFamily).",
            missing_fields=["sourceSpec.structuredSource", "sourceSpec.templateFamily"],
            topic_id=topic_id,
        )

    return entry


def build_scope_from_entry(catalog: dict, entry: dict, selected_concept_ids: list[str] | None = None) -> dict:
    """Build the normalized curriculum scope dict expected by validators and compilers."""
    all_concepts = [
        {"id": f"{entry['topicId']}#{idx}", "text": text}
        for idx, text in enumerate(entry["allowedConcepts"])
    ]
    known_ids = {c["id"] for c in all_concepts}
    if selected_concept_ids:
        unknown = [cid for cid in selected_concept_ids if cid not in known_ids]
        if unknown:
            raise CatalogResolutionError(
                "UNKNOWN_CONCEPT",
                f"נבחרו מזהי תת־נושאים שאינם רשומים בנושא '{entry['topicId']}': {', '.join(unknown)}.",
                missing_fields=[f"concept:{u}" for u in unknown],
                topic_id=entry["topicId"],
            )
        chosen_set = set(selected_concept_ids)
        selected = [c for c in all_concepts if c["id"] in chosen_set]
        excluded = [c for c in all_concepts if c["id"] not in chosen_set]
    else:
        selected = list(all_concepts)
        excluded = []

    return {
        "boundary": {
            "version": 1,
            "kind": "curriculum_scope",
            "curriculumSha256": catalog["sha256"],
            "conceptIds": [c["id"] for c in selected],
        },
        "topic": {
            "topicId": entry["topicId"],
            "sourceTopicId": entry["sourceTopicId"],
            "sourceTrack": entry["sourceTrack"],
            "gradeNumber": entry["gradeNumber"],
            "order": entry.get("order", 1),
            "title": entry["title"],
            "domain": entry["domain"],
            "skillId": entry["skillId"],
            "skillVersion": entry.get("skillVersion", "1.0.5-noam" if entry["skillId"] == "elementary" else "7.3.4-dev"),
        },
        "selectedConcepts": selected,
        "excludedConcepts": excluded,
        "forbiddenConcepts": list(entry.get("forbiddenConcepts", [])),
        "levels": list(entry["levels"]),
        "curriculum": {
            "sha256": catalog["sha256"],
            "officialCalendarVerified": False,
        },
    }


def _assemble_from_structured_bank(bank: dict, *, lesson: dict, entry: dict, scope: dict) -> tuple[dict, dict]:
    """Assemble a complete wire draft from a declarative `noam-structured-question-bank/v1` JSON file."""
    goal = lesson.get("lessonGoal", "practice")
    level = lesson["level"]
    q_count = lesson["questionCount"]
    need_challenges = min(3, max(2, q_count // 5)) if q_count < 8 else 3
    need_practice = q_count - need_challenges

    titles_by_goal = bank.get("titleByGoal") or {}
    rules_by_goal = bank.get("ruleByGoal") or {}
    title = titles_by_goal.get(goal) or bank.get("title") or entry["title"]
    rule = rules_by_goal.get(goal) or bank.get("rule")
    if not title or not rule:
        raise CatalogResolutionError(
            "STRUCTURED_SOURCE_INCOMPLETE",
            f"מקור השאלות המובנה של הנושא '{entry['title']}' חסר כותרת (title) או כלל מנחה (rule) עבור המטרה '{goal}'.",
            missing_fields=["title", "rule"],
            topic_id=entry["topicId"],
        )

    pool = bank.get("questions") or []
    # Prefer exact goal match first, then shared questions supporting multiple goals
    def _matches_level(q: dict) -> bool:
        levels = q.get("levels") or ["b", "a", "e"]
        return level in levels

    exact_practice = [q for q in pool if q.get("role", "practice") == "practice" and _matches_level(q) and q.get("goals") == [goal]]
    shared_practice = [q for q in pool if q.get("role", "practice") == "practice" and _matches_level(q) and goal in (q.get("goals") or ["practice", "review"]) and q.get("goals") != [goal]]
    practice_candidates = exact_practice + shared_practice

    exact_chal = [q for q in pool if q.get("role") == "challenge" and _matches_level(q) and q.get("goals") == [goal]]
    shared_chal = [q for q in pool if q.get("role") == "challenge" and _matches_level(q) and goal in (q.get("goals") or ["practice", "review"]) and q.get("goals") != [goal]]
    challenge_candidates = exact_chal + shared_chal

    if len(practice_candidates) < need_practice or len(challenge_candidates) < need_challenges:
        raise CatalogResolutionError(
            "STRUCTURED_BANK_INSUFFICIENT_QUESTIONS",
            (
                f"במקור המובנה של הנושא '{entry['title']}' ({entry['topicId']}) עבור רמה '{level}' ומטרה '{goal}' "
                f"נמצאו {len(practice_candidates)} שאלות תרגול ו־{len(challenge_candidates)} שאלות אתגר, "
                f"אך נדרשות {need_practice} שאלות תרגול ו־{need_challenges} שאלות אתגר."
            ),
            missing_fields=[
                f"practiceQuestions:{len(practice_candidates)}/{need_practice}",
                f"challengeQuestions:{len(challenge_candidates)}/{need_challenges}",
            ],
            topic_id=entry["topicId"],
        )

    chosen_practice = deepcopy(practice_candidates[:need_practice])
    chosen_challenges = deepcopy(challenge_candidates[:need_challenges])

    def _clean_question(q: dict, star: bool) -> dict:
        out = {
            "intro": q["intro"],
            "star": star,
            "items": deepcopy(q["items"]),
        }
        if "table" in q:
            out["table"] = deepcopy(q["table"])
        if "figure" in q:
            out["figure"] = deepcopy(q["figure"])
        if "drawingFromWords" in q:
            out["drawingFromWords"] = bool(q["drawingFromWords"])
        return out

    assembled_questions = [_clean_question(q, False) for q in chosen_practice] + [
        _clean_question(q, True) for q in chosen_challenges
    ]

    draft = {
        "version": 4,
        "title": title,
        "rule": rule,
        "sections": [
            {
                "title": section_title(bank, goal, title),
                "conceptIds": [c["id"] for c in scope["selectedConcepts"]],
                "questions": assembled_questions,
            }
        ],
    }
    provenance = {
        "sourceMode": "structured_bank",
        "bankId": bank.get("bankId", entry["topicId"]),
        "goalSelected": goal,
        "levelSelected": level,
        "exactGoalQuestionsUsed": min(len(exact_practice), need_practice) + min(len(exact_chal), need_challenges),
        "providerCalled": False,
    }
    return draft, provenance


def section_title(bank: dict, goal: str, fallback: str) -> str:
    sec_by_goal = bank.get("sectionTitleByGoal") or {}
    return sec_by_goal.get(goal) or bank.get("sectionTitle") or fallback


def resolve_worksheet_source(
    catalog: dict,
    lesson: dict,
    *,
    rules: dict,
    author_fn=None,
) -> tuple[dict, dict, dict]:
    """Resolve (draft, scope, provenance) for `lesson` purely from catalog data."""
    grade = lesson["gradeNumber"]
    topic_id = lesson["topicId"]
    level = lesson["level"]
    q_count = lesson["questionCount"]
    boundary = lesson.get("lessonBoundary") or {}
    selected_ids = boundary.get("conceptIds") if boundary.get("kind") == "curriculum_scope" else None

    entry = resolve_topic_entry(
        catalog,
        grade_number=grade,
        topic_id=topic_id,
        level=level,
        question_count=q_count,
        explicit_short_sheet=bool(lesson.get("explicitShortSheet")),
    )
    scope = build_scope_from_entry(catalog, entry, selected_ids)
    spec = entry["sourceSpec"]

    # 1. Prefer verified structured source whenever configured and compatible (unless author_fn is explicitly supplied)
    structured_rel = spec.get("structuredSource")
    if structured_rel and author_fn is None:
        src_path = Path(structured_rel) if Path(structured_rel).is_absolute() else (catalog["baseDir"] / structured_rel)
        if not src_path.is_file():
            raise CatalogResolutionError(
                "TOPIC_SOURCE_FILE_MISSING",
                f"קובץ המקור המובנה הרשום לנושא '{entry['title']}' ({topic_id}) חסר בנתיב: {structured_rel}.",
                missing_fields=[f"structuredSourceFile:{structured_rel}"],
                topic_id=topic_id,
            )
        raw_bytes = src_path.read_bytes()
        src_sha = hashlib.sha256(raw_bytes).hexdigest()
        bank_data = json.loads(raw_bytes.decode("utf-8"))
        if bank_data.get("schema") == "noam-structured-question-bank/v1":
            draft, prov = _assemble_from_structured_bank(bank_data, lesson=lesson, entry=entry, scope=scope)
            prov["structuredSourcePath"] = str(structured_rel)
            prov["structuredSourceSha256"] = src_sha
            return draft, scope, prov
        elif bank_data.get("version") == 4 or {"title", "rule", "practice", "challenges"} <= set(bank_data):
            # Direct verified source-v4 or wire draft fixture
            draft = deepcopy(bank_data)
            if "sections" in draft and isinstance(draft["sections"], list) and len(draft["sections"]) == 1:
                draft["sections"][0]["conceptIds"] = [c["id"] for c in scope["selectedConcepts"]]
            q_actual = (
                sum(len(s.get("questions", [])) for s in draft.get("sections", []))
                if "sections" in draft
                else len(draft.get("practice", [])) + len(draft.get("challenges", []))
            )
            if q_actual == q_count:
                return draft, scope, {
                    "sourceMode": "structured_fixture",
                    "structuredSourcePath": str(structured_rel),
                    "structuredSourceSha256": src_sha,
                    "providerCalled": False,
                }
            # If fixture has a fixed questionCount different from requested, fall through to template_author only if configured
            if not spec.get("templateFamily") or author_fn is None:
                raise CatalogResolutionError(
                    "STRUCTURED_FIXTURE_COUNT_MISMATCH",
                    f"המקור המובנה של הנושא '{entry['title']}' מכיל {q_actual} שאלות, אך התבקשו {q_count} שאלות ואין מחבר תבנית פעיל.",
                    missing_fields=[f"questionCount:{q_actual}->{q_count}", "authorAdapter"],
                    topic_id=topic_id,
                )

    # 2. Data-driven template authoring when author_fn is provided
    template_family = spec.get("templateFamily")
    if template_family and callable(author_fn):
        draft = author_fn(lesson=lesson, entry=entry, scope=scope, rules=rules, template_family=template_family)
        return draft, scope, {
            "sourceMode": "template_author",
            "templateFamily": template_family,
            "providerCalled": True,
        }

    # 3. Fail closed with explicit missing-source report — never invent or silently degrade
    missing = []
    if not structured_rel:
        missing.append("structuredSource")
    if not callable(author_fn):
        missing.append("authorAdapter")
    raise CatalogResolutionError(
        "TOPIC_SOURCE_MISSING",
        (
            f"הנושא '{entry['title']}' ({topic_id}, כיתה {grade}) רשום בקטלוג תחת תבנית "
            f"'{template_family or 'ללא'}', אך חסר עבורו מקור מובנה בדוק (structuredSource) "
            f"ולא סופק חיבור מחבר פעיל ({', '.join(missing)}). לא נוצר דף חלקי או לא בדוק."
        ),
        missing_fields=missing,
        topic_id=topic_id,
    )
