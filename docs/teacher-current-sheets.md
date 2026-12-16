# Teacher worksheet migration · 16 December 2026

All 158 affected topics switched to current student editions. Every topic needed a teacher question source and pick entries, so each appears once as **gap filled**. None was ready to switch unchanged. No topic needed to keep the old sheets.

| Grade | Topics | Old placements | Current PDFs | Whole questions | Parts |
| --- | ---: | ---: | ---: | ---: | ---: |
| 7 | 49 | 145 | 180 | 1,605 | 5,232 |
| 8 | 67 | 185 | 207 | 2,106 | 7,588 |
| 9 | 42 | 124 | 189 | 1,557 | 5,084 |
| **Total** | **158** | **454** | **576** | **5,268** | **17,904** |

The [ID mapping](teacher-current-sheets-mapping.csv) records every retired ID by grade, topic and level. The 454 placements used 423 distinct old IDs because 31 also appeared in another grade. Each placement maps to the same grade and topic. Eleven unlevelled sheets map to all three current levels. Two second excellence sheets map to the current excellence level. Multiple editions produce multiple mapping rows. Count distinct new IDs for totals.

## What teachers can select

All 332 original teacher topics remain available. The picker offers 1,107 sheet placements, 1,104 distinct PDFs and 1,598 grade, topic, edition and level combinations. Each new sheet provides one selectable entry per whole question with all printed parts. The teacher can select up to the available count. All 576 replacement sheets support editable Word export. Questions and optional answers use Hebrew text and native Office Math. The 468 tables use editable Word cells. Only original illustrations remain images. The retired sources remain archived outside the active bank.

For the 51 PDFs with measured manifests, the existing answer maps were reused. The other 525 maps were measured from the matching student PDFs. The generator checks the catalog SHA-256, printed question labels, answer rows and Hebrew part labels. It retains the original diagrams and continuations. Student and hint files are unchanged.

## Editable Word coverage

The [576 worksheet sources](../worksheet-sources/README.md) are indexed by [PDF ID and SHA-256](../worksheet-sources/manifest.json). All 576 rebuilt PDFs matched their publication hashes. The [Word source notes](../tools/teacher-word-content/README.md) describe the verified source files and the separate print indexes. The browser check exported all 576 sheets across the 158 topics. The exporter preserves all 71,462 explicitly marked expressions. It also converts the remaining mathematical content in questions, examples, tables, answers and topic headings. Full exports with answers contain 76,010 Office Math objects, including 3,633 fractions, 3,193 powers and 878 radicals. Hebrew prose, automatic question numbering and teacher notes stay editable as normal text. Diagrams retain their original images. All 5,268 questions can also be selected individually. When the chosen exercise cites an unselected prerequisite, a short statement of the cited result or method supplies the context. When both are selected, the reference follows the new numbering.

## Reproduction

In `headless/astro-poc`, install the dependencies from `scripts/requirements-ci.txt` and run `node scripts/build-junior-teacher-sheets.mjs`. Set `TEACHER_PDF_CACHE` to a directory of files named `<pdfId>.pdf` to use local copies. Missing files are read from their public worksheet URLs. The measured ID list in `src/data/teacher-junior-pdfs.json` gates the teacher projection. A newly published PDF alone cannot replace a working source. Rebuild the active editable bank with `node scripts/build-teacher-word-bank.mjs` if its membership changes, then run `npm run prebuild` and `npm run check:answer-maps`.

## Coordination with [PR #1029](https://github.com/noamd-collab/noamdoronmath-worksheets/pull/1029)

At `2974da96` that PR restores the old IDs for the picker after removing them from the student catalog. Keep its student cleanup and 404 handling, use this PR’s measured source selector in `teacherLandingCatalog.ts`, and omit the retired-level fallback. Regenerate `companion-worker-data.json` from the cleaned site guide and the new teacher index. Both branches change these two files.

## Results by topic

A, B and excellence count whole questions across all current editions. The last two columns count answer maps.

| Grade | ID | Topic | Status | Old | New | A | B | Excellence | Questions | Parts | Reused | Measured |
| ---: | ---: | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 7 | 1 | מספרים מכוונים — ישר המספרים וערך מוחלט | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 77 | 0 | 3 |
| 7 | 2 | חיבור וחיסור מספרים מכוונים | gap filled | 3 | 6 | 29 | 29 | 29 | 87 | 270 | 3 | 3 |
| 7 | 3 | כפל מספרים מכוונים | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 72 | 0 | 3 |
| 7 | 4 | חילוק מספרים מכוונים | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 7 | 5 | סדר פעולות החשבון במספרים מכוונים | gap filled | 3 | 3 | 10 | 10 | 10 | 30 | 109 | 0 | 3 |
| 7 | 6 | חזקות עם מעריך טבעי | gap filled | 3 | 6 | 19 | 19 | 19 | 57 | 171 | 3 | 3 |
| 7 | 7 | שורש ריבועי | gap filled | 3 | 3 | 10 | 10 | 10 | 30 | 90 | 0 | 3 |
| 7 | 8 | מערכת צירים — היכרות וקנה מידה | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 72 | 0 | 3 |
| 7 | 9 | הרחבת מערכת הצירים חלק 1 | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 72 | 0 | 3 |
| 7 | 10 | הרחבת מערכת הצירים חלק 2 — יישום והעמקה | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 7 | 11 | זוויות חלק 1 — היכרות, סימון ומדידה | gap filled | 3 | 3 | 17 | 17 | 17 | 51 | 179 | 0 | 3 |
| 7 | 12 | זוויות חלק 2 — יחסים ופעולות | gap filled | 3 | 6 | 26 | 26 | 26 | 78 | 249 | 0 | 6 |
| 7 | 13 | זוויות — דף חזרה מסכם | gap filled | 3 | 3 | 9 | 9 | 9 | 27 | 81 | 0 | 3 |
| 7 | 14 | סכום הזוויות במשולש ובמרובע | gap filled | 3 | 3 | 16 | 16 | 16 | 48 | 151 | 0 | 3 |
| 7 | 16 | משולש שווה־צלעות — העמקה ורשות | gap filled | 1 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 7 | 17 | מצולעים חופפים וטרנספורמציות | gap filled | 3 | 3 | 13 | 13 | 13 | 39 | 168 | 3 | 0 |
| 7 | 18 | שטח מלבן וריבוע — העמקה | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 72 | 0 | 3 |
| 7 | 19 | שטח משולש — העמקה | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 56 | 0 | 3 |
| 7 | 20 | תיבה וקובייה | gap filled | 3 | 6 | 22 | 22 | 22 | 66 | 205 | 0 | 6 |
| 7 | 21 | חוקיות | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 7 | 22 | משתנים וביטויים אלגבריים — שפה ומידול | gap filled | 3 | 6 | 18 | 18 | 18 | 54 | 187 | 3 | 3 |
| 7 | 23 | הצבה בביטויים אלגבריים | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 7 | 24 | איסוף וקריאת מידע | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 7 | 25 | שכיחות | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 108 | 0 | 3 |
| 7 | 26 | שכיחות יחסית חלק 1 — היכרות | gap filled | 3 | 6 | 24 | 24 | 24 | 72 | 227 | 3 | 3 |
| 7 | 27 | שכיחות יחסית חלק 2 — ניסויים ויציבות | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 3 | 0 |
| 7 | 28 | הסתברות — היכרות | gap filled | 3 | 3 | 5 | 5 | 5 | 15 | 60 | 0 | 3 |
| 7 | 29 | שוויון ביטויים חלק 1 — כינוס ופילוג | gap filled | 3 | 9 | 18 | 18 | 18 | 54 | 216 | 0 | 9 |
| 7 | 30 | שוויון ביטויים חלק 2 — גורם משותף ומינוס לפני סוגריים | gap filled | 3 | 3 | 7 | 7 | 7 | 21 | 63 | 0 | 3 |
| 7 | 31 | נקודות על גרף ברביע הראשון | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 61 | 0 | 3 |
| 7 | 32 | מהו פתרון של משוואה | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 3 | 0 |
| 7 | 33 | משוואות ופתרונן חלק 1 — מבוא | gap filled | 3 | 3 | 10 | 10 | 10 | 30 | 92 | 0 | 3 |
| 7 | 34 | משוואות חד־שלביות | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 72 | 0 | 3 |
| 7 | 35 | משוואות דו־שלביות | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 7 | 36 | מפשטים ואז פותרים | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 7 | 37 | משוואות ופתרונן חלק 2 — סוגריים ושקילות | gap filled | 3 | 6 | 19 | 19 | 19 | 57 | 202 | 0 | 6 |
| 7 | 38 | סוגריים וחוק הפילוג | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 7 | 39 | הנעלם בשני האגפים | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 7 | 40 | שלושה ייצוגים לפתרון משוואה | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 7 | 41 | שאלות מילוליות באמצעות משוואות | gap filled | 3 | 6 | 16 | 16 | 16 | 48 | 144 | 0 | 6 |
| 7 | 42 | פיתגורס חלק 1 — היכרות וחישוב | gap filled | 3 | 6 | 21 | 21 | 21 | 63 | 194 | 0 | 6 |
| 7 | 43 | פיתגורס חלק 2 — שימושים | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 7 | 44 | חישובי היקף — צורות מורכבות ואלגברה | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 72 | 0 | 3 |
| 7 | 45 | שטחים ב׳ חלק 1 — מקבילית וטרפז | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 7 | 46 | שטחים ב׳ חלק 2 — מצולעים מורכבים | gap filled | 3 | 3 | 7 | 7 | 7 | 21 | 63 | 0 | 3 |
| 7 | 47 | מנסרה משולשת חלק 1 — מבנה ונפח | gap filled | 3 | 3 | 7 | 7 | 7 | 21 | 63 | 0 | 3 |
| 7 | 48 | מנסרה משולשת חלק 2 — שטח פנים | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 72 | 0 | 3 |
| 7 | 49 | חזרה שנתית | gap filled | 3 | 3 | 20 | 20 | 20 | 60 | 180 | 0 | 3 |
| 7 | 50 | משימת הערכה 1 | gap filled | 3 | 3 | 14 | 14 | 14 | 42 | 126 | 0 | 3 |
| 8 | 1 | אבחון קדם־ידע | gap filled | 1 | 3 | 20 | 20 | 20 | 60 | 180 | 0 | 3 |
| 8 | 2 | משוואות ליניאריות | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 8 | 3 | מכנים מספריים | gap filled | 3 | 3 | 7 | 7 | 7 | 21 | 63 | 0 | 3 |
| 8 | 4 | יחס ופרופורציה | gap filled | 3 | 3 | 15 | 15 | 15 | 45 | 145 | 0 | 3 |
| 8 | 5 | קנה מידה | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 8 | 6 | אחוזים — ייצוגים | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 94 | 0 | 3 |
| 8 | 7 | בעיות אחוזים | gap filled | 3 | 3 | 12 | 12 | 12 | 36 | 108 | 0 | 3 |
| 8 | 8 | שינוי באחוזים | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 97 | 0 | 3 |
| 8 | 9 | שינויים עוקבים | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 95 | 0 | 3 |
| 8 | 10 | שורש ריבועי | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 89 | 0 | 3 |
| 8 | 11 | פיתגורס | gap filled | 3 | 3 | 12 | 12 | 12 | 36 | 144 | 0 | 3 |
| 8 | 12 | פיתגורס מורכב | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 95 | 0 | 3 |
| 8 | 13 | גליל — שטח פנים | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 8 | 14 | גליל — נפח | gap filled | 3 | 3 | 12 | 12 | 12 | 36 | 167 | 3 | 0 |
| 8 | 15 | חרוט | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 96 | 3 | 0 |
| 8 | 16 | ארגון נתונים | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 8 | 17 | עמודות ופיקטוגרמות | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 8 | 18 | דיאגרמת עוגה | gap filled | 3 | 3 | 14 | 14 | 14 | 42 | 142 | 0 | 3 |
| 8 | 19 | מושג הפונקציה | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 100 | 0 | 3 |
| 8 | 20 | סימון פונקציה | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 86 | 0 | 3 |
| 8 | 21 | מעבר בין ייצוגים | gap filled | 3 | 6 | 20 | 20 | 20 | 60 | 246 | 0 | 6 |
| 8 | 22 | טווח הנתונים | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 88 | 0 | 3 |
| 8 | 23 | הממוצע | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 95 | 0 | 3 |
| 8 | 24 | החציון | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 97 | 0 | 3 |
| 8 | 25 | בחירת מדד | gap filled | 3 | 3 | 12 | 12 | 12 | 36 | 118 | 0 | 3 |
| 8 | 26 | אוריינות וביקורת ייצוג | gap filled | 1 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 8 | 27 | קצב השתנות | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 90 | 0 | 3 |
| 8 | 28 | שיפוע וישר y=mx | gap filled | 3 | 3 | 12 | 12 | 12 | 36 | 118 | 0 | 3 |
| 8 | 29 | פונקציה קווית | gap filled | 3 | 3 | 12 | 12 | 12 | 36 | 144 | 0 | 3 |
| 8 | 30 | חיתוך צירים | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 92 | 0 | 3 |
| 8 | 31 | משוואת ישר | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 90 | 0 | 3 |
| 8 | 32 | ישרים מקבילים לצירים | gap filled | 3 | 3 | 12 | 12 | 12 | 36 | 123 | 0 | 3 |
| 8 | 33 | תנועה | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 8 | 34 | אבחון אמצע שנה | gap filled | 1 | 3 | 20 | 20 | 20 | 60 | 180 | 0 | 3 |
| 8 | 35 | גישור ותיקון פערים | gap filled | 1 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 8 | 36 | חפיפת משולשים | gap filled | 3 | 3 | 12 | 12 | 12 | 36 | 144 | 0 | 3 |
| 8 | 37 | משפטי חפיפה | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 98 | 0 | 3 |
| 8 | 38 | הוכחה גאומטרית | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 106 | 0 | 3 |
| 8 | 39 | זווית חיצונית | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 8 | 40 | משולש שווה־שוקיים | gap filled | 3 | 3 | 12 | 12 | 12 | 36 | 108 | 0 | 3 |
| 8 | 41 | הוכחה — שווה־שוקיים | gap filled | 3 | 3 | 12 | 12 | 12 | 36 | 144 | 0 | 3 |
| 8 | 42 | התיכון במשולש | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 72 | 0 | 3 |
| 8 | 43 | דמיון משולשים | gap filled | 4 | 3 | 12 | 12 | 12 | 36 | 108 | 0 | 3 |
| 8 | 44 | הוכחת דמיון | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 8 | 45 | יחס שטחים | gap filled | 3 | 3 | 12 | 12 | 12 | 36 | 146 | 0 | 3 |
| 8 | 46 | מילוליות — בחירת נעלמים | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 8 | 47 | מערכות — חיתוך גרפי | gap filled | 3 | 3 | 7 | 7 | 7 | 21 | 84 | 0 | 3 |
| 8 | 48 | מערכות — פתרון אלגברי | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 8 | 49 | מערכות — מידול | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 8 | 50 | הסתברות — מרחב תוצאות | gap filled | 3 | 3 | 12 | 12 | 12 | 36 | 108 | 0 | 3 |
| 8 | 51 | הסתברות — ניסוי והוגנות | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 8 | 52 | אי־שוויון | gap filled | 3 | 6 | 12 | 12 | 12 | 36 | 125 | 0 | 6 |
| 8 | 53 | אי־שוויון גרפי | gap filled | 3 | 3 | 10 | 10 | 10 | 30 | 113 | 0 | 3 |
| 8 | 54 | פיתגורס במרחב | gap filled | 4 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 8 | 55 | שילוב גאומטרי | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 96 | 0 | 3 |
| 8 | 56 | העמקה — בעיות לא שגרתיות | gap filled | 1 | 3 | 20 | 20 | 20 | 60 | 180 | 0 | 3 |
| 8 | 57 | העמקה — חקר והכללה | gap filled | 1 | 3 | 20 | 20 | 20 | 60 | 180 | 0 | 3 |
| 8 | 58 | חזרה מסכמת | gap filled | 1 | 3 | 20 | 20 | 20 | 60 | 180 | 0 | 3 |
| 8 | 59 | הערכה מסכמת | gap filled | 1 | 3 | 14 | 14 | 14 | 42 | 126 | 0 | 3 |
| 8 | 60 | אבחון סוף שנה | gap filled | 1 | 3 | 14 | 14 | 14 | 42 | 126 | 0 | 3 |
| 8 | 61 | אינטרפולציה ואקסטרפולציה | gap filled | 3 | 3 | 7 | 7 | 7 | 21 | 84 | 0 | 3 |
| 8 | 62 | זוויות בין ישרים מקבילים | gap filled | 3 | 3 | 7 | 7 | 7 | 21 | 82 | 0 | 3 |
| 8 | 63 | מעגל ועיגול — היקף ושטח | gap filled | 3 | 3 | 12 | 12 | 12 | 36 | 119 | 0 | 3 |
| 8 | 64 | משימת הערכה 1 | gap filled | 3 | 3 | 14 | 14 | 14 | 42 | 126 | 0 | 3 |
| 8 | 65 | הוכחות בחפיפת משולשים | gap filled | 3 | 3 | 13 | 13 | 13 | 39 | 155 | 0 | 3 |
| 8 | 66 | שני מקורות מידע | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 8 | 67 | סטטיסטיקה: איסוף מידע, קריאת מידע, שכיחות ושכיחות יחסית | gap filled | 3 | 3 | 12 | 12 | 12 | 36 | 144 | 0 | 3 |
| 9 | 1 | חוק הפילוג המורחב | gap filled | 3 | 9 | 20 | 20 | 20 | 60 | 202 | 3 | 6 |
| 9 | 2 | פירוק לגורמים | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 72 | 3 | 0 |
| 9 | 3 | צמצום שברים אלגבריים | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 72 | 3 | 0 |
| 9 | 4 | משולש שווה־שוקיים | gap filled | 3 | 3 | 7 | 7 | 7 | 21 | 63 | 0 | 3 |
| 9 | 5 | הפונקציה הריבועית | gap filled | 3 | 6 | 12 | 12 | 12 | 36 | 129 | 0 | 6 |
| 9 | 6 | משוואות ריבועיות ונוסחת השורשים | gap filled | 3 | 9 | 22 | 22 | 22 | 66 | 260 | 0 | 9 |
| 9 | 7 | המקבילית | gap filled | 3 | 15 | 47 | 47 | 47 | 141 | 578 | 12 | 3 |
| 9 | 8 | אי־שוויונות ריבועיים ומערכות משוואות | gap filled | 3 | 6 | 12 | 12 | 12 | 36 | 108 | 0 | 6 |
| 9 | 9 | סטטיסטיקה | gap filled | 3 | 3 | 14 | 14 | 14 | 42 | 127 | 0 | 3 |
| 9 | 10 | הסתברות | gap filled | 3 | 12 | 30 | 30 | 30 | 90 | 279 | 0 | 12 |
| 9 | 11 | המלבן | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 72 | 0 | 3 |
| 9 | 12 | קדם אנליזה — מפונקציות לגרפים ובחזרה | gap filled | 3 | 6 | 12 | 12 | 12 | 36 | 110 | 0 | 6 |
| 9 | 13 | המעוין | gap filled | 3 | 6 | 16 | 16 | 16 | 48 | 168 | 0 | 6 |
| 9 | 14 | הריבוע | gap filled | 3 | 6 | 15 | 15 | 15 | 45 | 159 | 0 | 6 |
| 9 | 15 | גיאומטריה אנליטית | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 9 | 16 | חוקי חזקות | gap filled | 3 | 6 | 32 | 32 | 32 | 96 | 306 | 0 | 6 |
| 9 | 17 | שורשים | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 9 | 18 | בעיות מילוליות | gap filled | 3 | 6 | 16 | 16 | 16 | 48 | 144 | 0 | 6 |
| 9 | 19 | דמיון משולשים | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 72 | 0 | 3 |
| 9 | 20 | מעבר לחטיבה העליונה | gap filled | 3 | 3 | 20 | 20 | 20 | 60 | 180 | 0 | 3 |
| 9 | 22 | משולש שווה־צלעות — העמקה ורשות — לכיתה ט׳ | gap filled | 1 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 9 | 23 | מצולעים חופפים וטרנספורמציות — לכיתה ט׳ | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 72 | 0 | 3 |
| 9 | 24 | פיתגורס חלק 1 — היכרות וחישוב — לכיתה ט׳ | gap filled | 3 | 3 | 7 | 7 | 7 | 21 | 63 | 0 | 3 |
| 9 | 25 | פיתגורס חלק 2 — שימושים — לכיתה ט׳ | gap filled | 3 | 3 | 7 | 7 | 7 | 21 | 63 | 0 | 3 |
| 9 | 26 | שטח מלבן וריבוע — העמקה — לכיתה ט׳ | gap filled | 3 | 3 | 7 | 7 | 7 | 21 | 63 | 0 | 3 |
| 9 | 27 | שטח משולש — העמקה — לכיתה ט׳ | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 9 | 28 | שטחים ב׳ חלק 1 — מקבילית וטרפז — לכיתה ט׳ | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 9 | 29 | שטחים ב׳ חלק 2 — מצולעים מורכבים — לכיתה ט׳ | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 9 | 30 | מנסרה משולשת חלק 1 — מבנה ונפח — לכיתה ט׳ | gap filled | 3 | 3 | 7 | 7 | 7 | 21 | 63 | 0 | 3 |
| 9 | 31 | מנסרה משולשת חלק 2 — שטח פנים — לכיתה ט׳ | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 9 | 32 | הרחבת מערכת הצירים חלק 2 — יישום והעמקה — לכיתה ט׳ | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 9 | 33 | גיאומטריה חישובית — משולש | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 72 | 0 | 3 |
| 9 | 34 | פונקציה קווית | gap filled | 3 | 3 | 12 | 12 | 12 | 36 | 108 | 0 | 3 |
| 9 | 35 | משפט פיתגורס | gap filled | 3 | 3 | 12 | 12 | 12 | 36 | 108 | 0 | 3 |
| 9 | 36 | קריאת גרפים | gap filled | 3 | 6 | 24 | 24 | 24 | 72 | 220 | 0 | 6 |
| 9 | 37 | משולש ישר־זווית 30–60–90 | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 72 | 0 | 3 |
| 9 | 38 | יחסי צלעות וזוויות | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 72 | 0 | 3 |
| 9 | 39 | הטרפז | gap filled | 3 | 9 | 22 | 22 | 22 | 66 | 239 | 0 | 9 |
| 9 | 40 | דמיון משולשים — משפט ז.ז וחישובים | gap filled | 3 | 3 | 10 | 10 | 10 | 30 | 120 | 0 | 3 |
| 9 | 44 | דו־איבר בריבוע | gap filled | 3 | 3 | 8 | 8 | 8 | 24 | 72 | 3 | 0 |
| 9 | 45 | הפרש ריבועים | gap filled | 3 | 3 | 6 | 6 | 6 | 18 | 54 | 0 | 3 |
| 9 | 46 | דלתון | gap filled | 3 | 3 | 10 | 10 | 10 | 30 | 90 | 0 | 3 |
