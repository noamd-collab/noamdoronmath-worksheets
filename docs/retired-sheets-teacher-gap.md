# Retired sheets: teacher-tool gap

Noam, 16 Dec 2026: where a topic has no full new teacher replacement, keep the old teacher sheets. This report does not switch any topic. Student catalogs stay without the 423 retired PDF ids. The teacher landing picker lists these 158 topics again from the old teacher catalog.

## Counts

| Class | Topics | Meaning |
| --- | ---: | --- |
| A | 0 | New sheets fully replace the old teacher assets. None are ready. |
| B | 158 | A current student PDF exists. The teacher tool still has only the old sheets. |
| C | 0 | No current student sheet. |

Class A is empty, so nothing is ready to switch. Do not switch any of these topics in this PR.

## What the new student sheets already cover

For all 158 topics the published edition has a current student PDF (576 level links).

| Asset | Topics covered by the new sheets | Topics missing it |
| --- | ---: | ---: |
| Student PDF | 158 | 0 |
| Same difficulty levels as the old teacher sheets | 145 | 13 |
| Teacher sheet file (`public/teachers/sheets/<new pdf>.json`) | 0 | 158 |
| Answer map (`teacher-answer-maps.json`) | 0 | 158 |
| Pick-index entry (`teacher-pick-index.json`) | 0 | 158 |
| Teacher question count | 0 | 158 |

The old teacher sheets are unchanged: each one still has a sheet file, an answer map, a pick-index entry, and a question bank. Those files stay.

## Level shape (13 topics)

145 topics keep a, b, and c on the new edition. These 13 do not match the old teacher levels:

| Grade | Topic | Title | Old levels | New levels |
| --- | ---: | --- | --- | --- |
| 7 | 16 | משולש שווה־צלעות — העמקה ורשות | one | a,b,c |
| 8 | 1 | אבחון קדם־ידע | one | a,b,c |
| 8 | 26 | אוריינות וביקורת ייצוג | one | a,b,c |
| 8 | 34 | אבחון אמצע שנה | one | a,b,c |
| 8 | 35 | גישור ותיקון פערים | one | a,b,c |
| 8 | 43 | דמיון משולשים | a,b,c,c2 | a,b,c |
| 8 | 54 | פיתגורס במרחב | a,b,c,c2 | a,b,c |
| 8 | 56 | העמקה — בעיות לא שגרתיות | one | a,b,c |
| 8 | 57 | העמקה — חקר והכללה | one | a,b,c |
| 8 | 58 | חזרה מסכמת | one | a,b,c |
| 8 | 59 | הערכה מסכמת | one | a,b,c |
| 8 | 60 | אבחון סוף שנה | one | a,b,c |
| 9 | 22 | משולש שווה־צלעות — העמקה ורשות — לכיתה ט׳ | one | a,b,c |

Eleven of these were one shared sheet (`one`) in the teacher tool. The new edition is three levels, a, b, and c. Two grade-8 topics also had an extra `c2` sheet. The new edition has a, b, and c only, so `c2` is missing.

## Student manifests

12 of the new PDFs have a student manifest (an exercise list). They still have no teacher sheet, answer map, or pick-index entry.

| Grade | Topic | Title | Manifest exercises |
| --- | ---: | --- | --- |
| 7 | 17 | מצולעים חופפים וטרנספורמציות | a:53;b:57;c:58 |
| 8 | 14 | גליל — נפח | a:52;b:54;c:61 |
| 8 | 15 | חרוט | a:32;b:32;c:32 |
| 9 | 7 | המקבילית | a:46;b:44;c:46 |

## Every topic

Old question counts are the number of numbered questions on the old teacher sheet. Old parts are the pick-index rows (א/ב/ג). The new teacher question count is 0 for every new PDF. Full PDF ids are in `docs/retired-sheets-teacher-gap.csv`.

| Grade | Topic | Title | Class | Old levels | New levels | Old questions | Missing |
| --- | ---: | ---: | --- | --- | --- | --- | --- |
| 7 | 8 | מערכת צירים — היכרות וקנה מידה | B | a,b,c | a,b,c | a:18;b:16;c:15 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 1 | מספרים מכוונים — ישר המספרים וערך מוחלט | B | a,b,c | a,b,c | a:40;b:40;c:40 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 11 | זוויות חלק 1 — היכרות, סימון ומדידה | B | a,b,c | a,b,c | a:27;b:26;c:27 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 2 | חיבור וחיסור מספרים מכוונים | B | a,b,c | a,b,c,a,b,c | a:37;b:33;c:35 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 9 | הרחבת מערכת הצירים חלק 1 | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 12 | זוויות חלק 2 — יחסים ופעולות | B | a,b,c | a,b,c,a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 13 | זוויות — דף חזרה מסכם | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 10 | הרחבת מערכת הצירים חלק 2 — יישום והעמקה | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 3 | כפל מספרים מכוונים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 4 | חילוק מספרים מכוונים | B | a,b,c | a,b,c | a:23;b:23;c:21 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 5 | סדר פעולות החשבון במספרים מכוונים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 14 | סכום הזוויות במשולש ובמרובע | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 17 | מצולעים חופפים וטרנספורמציות | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 6 | חזקות עם מעריך טבעי | B | a,b,c | a,b,c,a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 7 | שורש ריבועי | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 18 | שטח מלבן וריבוע — העמקה | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 19 | שטח משולש — העמקה | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 22 | משתנים וביטויים אלגבריים — שפה ומידול | B | a,b,c | a,b,c,a,b,c | a:22;b:22;c:21 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 23 | הצבה בביטויים אלגבריים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 21 | חוקיות | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 29 | שוויון ביטויים חלק 1 — כינוס ופילוג | B | a,b,c | a,b,c,a,b,c,a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 20 | תיבה וקובייה | B | a,b,c | a,b,c,a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 24 | איסוף וקריאת מידע | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 25 | שכיחות | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 26 | שכיחות יחסית חלק 1 — היכרות | B | a,b,c | a,b,c,a,b,c | a:20;b:21;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 27 | שכיחות יחסית חלק 2 — ניסויים ויציבות | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 28 | הסתברות — היכרות | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 30 | שוויון ביטויים חלק 2 — גורם משותף ומינוס לפני סוגריים | B | a,b,c | a,b,c | a:23;b:23;c:23 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 33 | משוואות ופתרונן חלק 1 — מבוא | B | a,b,c | a,b,c | a:21;b:22;c:22 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 32 | מהו פתרון של משוואה | B | a,b,c | a,b,c | a:19;b:19;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 34 | משוואות חד־שלביות | B | a,b,c | a,b,c | a:19;b:19;c:19 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 35 | משוואות דו־שלביות | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 36 | מפשטים ואז פותרים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 37 | משוואות ופתרונן חלק 2 — סוגריים ושקילות | B | a,b,c | a,b,c,a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 38 | סוגריים וחוק הפילוג | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 39 | הנעלם בשני האגפים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 40 | שלושה ייצוגים לפתרון משוואה | B | a,b,c | a,b,c | a:19;b:18;c:18 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 42 | פיתגורס חלק 1 — היכרות וחישוב | B | a,b,c | a,b,c,a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 43 | פיתגורס חלק 2 — שימושים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 41 | שאלות מילוליות באמצעות משוואות | B | a,b,c | a,b,c,a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 45 | שטחים ב׳ חלק 1 — מקבילית וטרפז | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 46 | שטחים ב׳ חלק 2 — מצולעים מורכבים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 31 | נקודות על גרף ברביע הראשון | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 44 | חישובי היקף — צורות מורכבות ואלגברה | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 47 | מנסרה משולשת חלק 1 — מבנה ונפח | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 48 | מנסרה משולשת חלק 2 — שטח פנים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 16 | משולש שווה־צלעות — העמקה ורשות | B | one | a,b,c | one:14 | level shape: old one; new a,b,c; teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 49 | חזרה שנתית | B | a,b,c | a,b,c | a:14;b:15;c:14 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 7 | 50 | משימת הערכה 1 | B | a,b,c | a,b,c | a:14;b:14;c:14 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 1 | אבחון קדם־ידע | B | one | a,b,c | one:20 | level shape: old one; new a,b,c; teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 2 | משוואות ליניאריות | B | a,b,c | a,b,c | a:18;b:18;c:19 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 3 | מכנים מספריים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 4 | יחס ופרופורציה | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 5 | קנה מידה | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 6 | אחוזים — ייצוגים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 7 | בעיות אחוזים | B | a,b,c | a,b,c | a:19;b:19;c:17 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 8 | שינוי באחוזים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 9 | שינויים עוקבים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 10 | שורש ריבועי | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 11 | פיתגורס | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 12 | פיתגורס מורכב | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 13 | גליל — שטח פנים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 14 | גליל — נפח | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 15 | חרוט | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 67 | סטטיסטיקה: איסוף מידע, קריאת מידע, שכיחות ושכיחות יחסית | B | a,b,c | a,b,c | a:5;b:5;c:5 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 16 | ארגון נתונים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 17 | עמודות ופיקטוגרמות | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 18 | דיאגרמת עוגה | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 19 | מושג הפונקציה | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 20 | סימון פונקציה | B | a,b,c | a,b,c | a:20;b:21;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 21 | מעבר בין ייצוגים | B | a,b,c | a,b,c,a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 22 | טווח הנתונים | B | a,b,c | a,b,c | a:20;b:20;c:21 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 23 | הממוצע | B | a,b,c | a,b,c | a:20;b:21;c:21 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 24 | החציון | B | a,b,c | a,b,c | a:20;b:20;c:21 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 25 | בחירת מדד | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 26 | אוריינות וביקורת ייצוג | B | one | a,b,c | one:20 | level shape: old one; new a,b,c; teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 27 | קצב השתנות | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 28 | שיפוע וישר y=mx | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 29 | פונקציה קווית | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 30 | חיתוך צירים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 31 | משוואת ישר | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 32 | ישרים מקבילים לצירים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 33 | תנועה | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 34 | אבחון אמצע שנה | B | one | a,b,c | one:16 | level shape: old one; new a,b,c; teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 35 | גישור ותיקון פערים | B | one | a,b,c | one:20 | level shape: old one; new a,b,c; teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 36 | חפיפת משולשים | B | a,b,c | a,b,c | a:16;b:16;c:16 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 37 | משפטי חפיפה | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 38 | הוכחה גאומטרית | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 65 | הוכחות בחפיפת משולשים | B | a,b,c | a,b,c | a:14;b:14;c:14 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 39 | זווית חיצונית | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 40 | משולש שווה־שוקיים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 41 | הוכחה — שווה־שוקיים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 42 | התיכון במשולש | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 43 | דמיון משולשים | B | a,b,c,c2 | a,b,c | a:20;b:20;c:20;c2:20 | level shape: old a,b,c,c2; new a,b,c; teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 44 | הוכחת דמיון | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 45 | יחס שטחים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 46 | מילוליות — בחירת נעלמים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 47 | מערכות — חיתוך גרפי | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 48 | מערכות — פתרון אלגברי | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 49 | מערכות — מידול | B | a,b,c | a,b,c | a:18;b:17;c:16 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 50 | הסתברות — מרחב תוצאות | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 51 | הסתברות — ניסוי והוגנות | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 52 | אי־שוויון | B | a,b,c | a,b,c,a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 53 | אי־שוויון גרפי | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 54 | פיתגורס במרחב | B | a,b,c,c2 | a,b,c | a:20;b:20;c:20;c2:20 | level shape: old a,b,c,c2; new a,b,c; teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 55 | שילוב גאומטרי | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 56 | העמקה — בעיות לא שגרתיות | B | one | a,b,c | one:20 | level shape: old one; new a,b,c; teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 57 | העמקה — חקר והכללה | B | one | a,b,c | one:20 | level shape: old one; new a,b,c; teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 58 | חזרה מסכמת | B | one | a,b,c | one:20 | level shape: old one; new a,b,c; teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 59 | הערכה מסכמת | B | one | a,b,c | one:12 | level shape: old one; new a,b,c; teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 60 | אבחון סוף שנה | B | one | a,b,c | one:16 | level shape: old one; new a,b,c; teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 61 | אינטרפולציה ואקסטרפולציה | B | a,b,c | a,b,c | a:14;b:14;c:14 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 62 | זוויות בין ישרים מקבילים | B | a,b,c | a,b,c | a:14;b:15;c:14 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 63 | מעגל ועיגול — היקף ושטח | B | a,b,c | a,b,c | a:14;b:14;c:14 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 64 | משימת הערכה 1 | B | a,b,c | a,b,c | a:14;b:14;c:14 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 8 | 66 | שני מקורות מידע | B | a,b,c | a,b,c | a:14;b:14;c:14 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 1 | חוק הפילוג המורחב | B | a,b,c | a,b,c,a,b,c,a,b,c | a:22;b:22;c:22 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 44 | דו־איבר בריבוע | B | a,b,c | a,b,c | a:8;b:7;c:8 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 45 | הפרש ריבועים | B | a,b,c | a,b,c | a:8;b:8;c:8 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 2 | פירוק לגורמים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 3 | צמצום שברים אלגבריים | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 4 | משולש שווה־שוקיים | B | a,b,c | a,b,c | a:23;b:22;c:25 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 5 | הפונקציה הריבועית | B | a,b,c | a,b,c,a,b,c | a:24;b:24;c:24 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 6 | משוואות ריבועיות ונוסחת השורשים | B | a,b,c | a,b,c,a,b,c,a,b,c | a:22;b:22;c:22 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 46 | דלתון | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 7 | המקבילית | B | a,b,c | a,b,c,a,b,c,a,b,c,a,b,c,a,b,c | a:18;b:16;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 8 | אי־שוויונות ריבועיים ומערכות משוואות | B | a,b,c | a,b,c,a,b,c | a:26;b:26;c:26 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 9 | סטטיסטיקה | B | a,b,c | a,b,c | a:23;b:23;c:23 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 10 | הסתברות | B | a,b,c | a,b,c,a,b,c,a,b,c,a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 11 | המלבן | B | a,b,c | a,b,c | a:16;b:15;c:16 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 12 | קדם אנליזה — מפונקציות לגרפים ובחזרה | B | a,b,c | a,b,c,a,b,c | a:28;b:28;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 13 | המעוין | B | a,b,c | a,b,c,a,b,c | a:18;b:18;c:18 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 14 | הריבוע | B | a,b,c | a,b,c,a,b,c | a:15;b:15;c:16 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 39 | הטרפז | B | a,b,c | a,b,c,a,b,c,a,b,c | a:14;b:14;c:14 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 15 | גיאומטריה אנליטית | B | a,b,c | a,b,c | a:31;b:31;c:36 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 16 | חוקי חזקות | B | a,b,c | a,b,c,a,b,c | a:22;b:21;c:22 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 17 | שורשים | B | a,b,c | a,b,c | a:23;b:23;c:23 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 18 | בעיות מילוליות | B | a,b,c | a,b,c,a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 40 | דמיון משולשים — משפט ז.ז וחישובים | B | a,b,c | a,b,c | a:16;b:15;c:16 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 19 | דמיון משולשים | B | a,b,c | a,b,c | a:25;b:25;c:26 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 20 | מעבר לחטיבה העליונה | B | a,b,c | a,b,c | a:22;b:22;c:22 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 22 | משולש שווה־צלעות — העמקה ורשות — לכיתה ט׳ | B | one | a,b,c | one:14 | level shape: old one; new a,b,c; teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 23 | מצולעים חופפים וטרנספורמציות — לכיתה ט׳ | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 24 | פיתגורס חלק 1 — היכרות וחישוב — לכיתה ט׳ | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 25 | פיתגורס חלק 2 — שימושים — לכיתה ט׳ | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 26 | שטח מלבן וריבוע — העמקה — לכיתה ט׳ | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 27 | שטח משולש — העמקה — לכיתה ט׳ | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 28 | שטחים ב׳ חלק 1 — מקבילית וטרפז — לכיתה ט׳ | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 29 | שטחים ב׳ חלק 2 — מצולעים מורכבים — לכיתה ט׳ | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 30 | מנסרה משולשת חלק 1 — מבנה ונפח — לכיתה ט׳ | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 31 | מנסרה משולשת חלק 2 — שטח פנים — לכיתה ט׳ | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 32 | הרחבת מערכת הצירים חלק 2 — יישום והעמקה — לכיתה ט׳ | B | a,b,c | a,b,c | a:20;b:20;c:20 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 33 | גיאומטריה חישובית — משולש | B | a,b,c | a,b,c | a:14;b:14;c:15 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 34 | פונקציה קווית | B | a,b,c | a,b,c | a:14;b:14;c:14 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 35 | משפט פיתגורס | B | a,b,c | a,b,c | a:15;b:14;c:14 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 36 | קריאת גרפים | B | a,b,c | a,b,c,a,b,c | a:14;b:14;c:14 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 37 | משולש ישר־זווית 30–60–90 | B | a,b,c | a,b,c | a:15;b:15;c:14 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |
| 9 | 38 | יחסי צלעות וזוויות | B | a,b,c | a,b,c | a:15;b:15;c:14 | teacher sheet json for every new PDF; answer map for every new PDF; pick-index entry for every new PDF; teacher question count (no question bank on the new PDFs) |

## Not done

- No topic was switched to a new teacher sheet.
- Teacher catalog, pick index, answer maps, and `public/teachers/sheets/` were not deleted or rewritten.
- Ramzi hint files were not edited.
- Nothing was merged or published.
