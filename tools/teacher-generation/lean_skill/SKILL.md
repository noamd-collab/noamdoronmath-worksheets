---
name: teacher-worksheet-generator
description: >-
  Short, fast runtime skill for the private teacher worksheet generator on
  noamdoronmath.co.il. Reads only topic-relevant rules from Noam's updated
  reference skills (7.3.4-dev for middle school, 1.0.5-noam for elementary),
  resolves topics from a data-driven catalog preferring verified structured
  sources, enforces five short fail-closed gates with at most one targeted
  repair, and renders matching print-ready PDF and editable Word (.docx)
  without running the local package-production harness or generating full
  solutions.
metadata:
  skill-version: "2.8.17-cloud-pdf-docx"
  default-output-mode: "pdf_and_docx"
  default-cloud-model: "openai:gpt-6.1-terra"
  reference-middle-edition: "7.3.4-dev"
  reference-middle-lock-sha256: "1ba0c00b34af620fe4860020b7d64ad4895633a9d1876b7efdde92e5646bda25"
  reference-elementary-edition: "1.0.5-noam"
  reference-elementary-lock-sha256: "582ce27fd320b3714a248f2ef7adcfd9d96b0faf6644af7be7c78bb566418d5f"
  target: "noamdoronmath.co.il/teachers/generate"
---

# סקיל מחולל דפי העבודה למורים באתר (`teacher-worksheet-generator`)

סקיל ייעודי וקצר עבור מחולל דפי העבודה הפרטי למורים באתר `noamdoronmath.co.il`.
הסקיל מפריד באופן מלא בין **סקילי הייחוס המלאים של נועם** (המשמשים לבניית חבילות האתר הציבוריות, קטלוג, דפי נחיתה ורמזי) לבין **זרימת היצירה המהירה למורה באתר**.

## 1. עקרונות ליבה

1. **הפרדה מסקיל הייחוס המלא:**
   - הסקיל שואב באמצעות `scripts/rule_extractor.py` **רק את הכללים הרלוונטיים** לכיתה, למסלול, לנושא, לרמה ולמטרת השיעור שנבחרו מתוך מהדורת הייחוס המעודכנת (`7.3.4-dev` בחטיבת הביניים, `1.0.5-noam` ביסודי) — כ־2–5 KB של כללים ממוקדים במקום ~200 KB של מסמכי ייצור חבילות.
   - **אין להריץ את שרשרת ייצור החבילות המקומית (`build_v72.py`) בכל בקשת מורה:** לא מריצים `catalog_build.py`, `landing_build.py`, `selfcheck_noam_package.py`, `verify_export.py`, `engine LOCK` או OCR רסטרי מלא על כל עמוד.
2. **עדיפות למקור מובנה ומבדוק + רישום מבוסס נתונים (`topic_catalog.json`):**
   - כל נושא נרשם בקטלוג נתונים הצהרתי (`topic_catalog.json`) עם כיתה, רמות מותרות, מושגים מותרים/אסורים ומפרט מקור (`sourceSpec`: מקור מובנה בדוק `structured_bank` או תבנית מבוקרת `template_author`).
   - הוספת נושא תקין לקטלוג עם מקור מובנה או תבנית מתאימה פועלת מיד **ללא שום שינוי קוד פרטני לנושא**.
   - בנושא שטרם נתמך או שחסר בו מקור/נתון — מוחזרת שגיאה מפורשת המפרטת **בדיוק איזה נתון או מקור חסר** (`missingFields`), בלי להמציא דף, בלי לעבור בשקט למסלול לא בדוק ובלי למסור קובץ Word חלקי.
3. **תשובות סופיות בלבד — ללא פתרונות מלאים וללא רמזים:**
   - בדף למורה מופקים תרגילים לתלמיד ועמוד **תשובות סופיות תמציתיות בלבד**.
   - חל איסור על הפקת פתרונות מלאים שלב־אחר־שלב (`NO_FULL_SOLUTIONS`) או רמזי `didactic.hints`.
4. **רינדור ישיר ותואם ל־PDF ול־Word עריך:**
   - שימוש במנועי הרינדור הקיימים של סקילי הייחוס (`emit_plus` + `emit_html` + WeasyPrint ו־`emit_docx` בחטיבה; `ws_html` + `build_pdf` + `build_docx` ביסודי) מתוך **אותו ייצוג מקור קנוני יחיד**, כך שהתרגילים, הנתונים, הטבלאות והשרטוטים זהים לחלוטין בין ה־PDF ל־DOCX.
5. **5 בדיקות אוטומטיות קצרות ו־Fail-Closed + תיקון ממוקד יחיד לכל היותר:**
   - `G1_SCOPE_LEVEL_GOAL`: התאמה לכיתה, לנושא, לרמה, לכרונולוגיה (`7.3.4` / `1.0.5`) ולמטרת השיעור (`practice` מול `review`).
   - `G2_MATH_AND_FINAL_ANSWERS`: עקביות מתמטית מלאה (פתרון עצמאי ב־SymPy/גאומטריה) ואכיפת היעדר פתרונות מלאים.
   - `G3_HEBREW_AND_RTL`: עברית תקינה, ניקוד בא׳–ב׳ והיעדר ניקוד בג׳–ט׳, תקן סימנים לפי כיתה (`signs.py` / `check_plain_math`), ו־RTL + `m:oMath` תקין ב־DOCX (`G90`).
   - `G4_TABLES_AND_FIGURES`: אכיפת כלל נועם לשרטוטים (גיאומטריה וגיאומטריה אנליטית בלבד, או קריאת תרשים כשהיא המיומנות הנבדקת לפי `7.3.4`), שלמות טבלאות ושלמות שרטוטים.
   - `G5_PDF_DOCX_PARITY`: בדיקת תקינות פתיחה ומבנה של שני הקבצים והתאמה מלאה (100% Parity) של שאלות, סעיפים, נתונים, טבלאות, שרטוטים ותשובות סופיות בין PDF ל־DOCX.
   - במקרה של כשל ממוקד במקור — מותר **תיקון ממוקד אחד לכל היותר (`max_repairs = 1`)**. אם בדיקה מהותית כלשהי נכשלת — הסטטוס הוא `failed` ואפס קבצים נמסרים להורדה.
6. **מקביליות ומדידת זמנים מופרדת:**
   - כל בקשה רצה בתיקיית עבודה מבודדת (`<owner_id>_<job_id>`) ובתהליך רינדור מבודד, כך ששתי בקשות של שני מורים מתקדמות במקביל ללא חסימה הדדית וללא ערבוב תוצרים או הרשאות.
   - תקרת זמן מקצה לקצה: 10 דקות (`600s`); זמן ריצה רגיל ממקור מובנה/מוכן: שניות בודדות.
   - בכל ריצה מתועדים בנפרד: `waitMs` (המתנה בתור), `generationMs` (יצירה ותיקון ממוקד אם הופעל), `validationMs` (בדיקות), ו־`renderMs` (`pdfRenderMs` + `docxRenderMs`).

## 2. מבנה הקבצים בסקיל

- `SKILL.md` — מפרט הסקיל הקצר לאתר.
- `VERSION.json` — גרסת הסקיל וחתימות סקילי הייחוס (`7.3.4-dev` ו־`1.0.5-noam`).
- `topic_catalog.json` — קטלוג הנושאים מבוסס הנתונים (232 נושאי תוכנית הלימודים + קישור למקורות מובנים ותבניות).
- `data/structured_sources/` — מקורות מובנים ומבדוקים (JSON טהור ללא קוד פר־נושא) לתרגול בסיסי לפי מטרות שונות, טבלאות וגאומטריה עם שרטוטים.
- `scripts/rule_extractor.py` — שליפת הכללים הרלוונטיים בלבד מסקיל הייחוס המעודכן.
- `scripts/notation_normalizer.py` — נרמול סימון מתמטי תקין ללא מחיקת עברית או סימנים מתמטיים חוקיים, ואיתור מיקום מדויק לתיקון ממוקד יחיד.
- `scripts/catalog_registry.py` — טעינת קטלוג הנושאים, בנייה ממקור מובנה, והחזרת שגיאות חוסר מפורשות לנושא שאינו נתמך.
- `scripts/direct_renderer.py` — רינדור ישיר ל־PDF ול־Word עריך כברירת מחדל (`output_mode="pdf_and_docx"`), עם תמיכה אופציונלית ב־`pdf_only` במנועים הקיימים ללא `build_v72.py`.
- `scripts/rtl_bidi_guard.py` — בידוד כיוון RTL/LTR ברמת ה־IR ל־WeasyPrint (`<bdi dir="ltr">`, `unicode-bidi: isolate`) למקרי קצה (`30%`, `ax²+bx+c`, `1.`, שליליים, סוגריים, `7²`).
- `scripts/cloud_author_adapter.py` — מתאם ענן אגנוסטי ל־`OpenAI gpt-6.1-terra` (`reasoning_effort` מבוקר, סכמת `worksheet-cloud-pdf/v2` ללא `[[...]]`, רזרבות + עד 2 תיקונים, חסימת Token Plan ב־backend, ומחשבון עלות מדויק באגורות לדף).
- `scripts/fast_gates.py` — חמש הבדיקות האוטומטיות הקצרות (`G1`–`G5`, תומכות `pdf_only` ו־`pdf_and_docx`).
- `scripts/teacher_generator.py` — מתזמר מקצה לקצה עם תיעוד זמנים מופרד ותיקון ממוקד.
- `scripts/concurrent_queue_harness.py` — מנוע תור מקבילי ובדיקת בידוד חשבונות ומכסות ללא חיוב כפול.
- `tests/test_website_skill.py` — חבילת הבדיקות האוטומטיות וההוכחות בסביבת בדיקה (ללא קריאות בתשלום).
- `CLOUD-20-TEACHERS-PROOF.json` — דוח הוכחה אוטומטי ל־20 מורים במקביל (`PDF + Word (.docx) עריך`, שני מסלולי מנוי 18 ₪ / 29 ₪, `WeasyPrint Semaphore` וחישוב עלות `gpt-6.1-terra`).
