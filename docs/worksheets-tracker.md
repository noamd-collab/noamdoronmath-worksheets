## 2026-12-17 — Grade 9 factoring question text

Restored the shared instructions and selected task for 211 parts in the three active PDFs (G9-T41-A 70, G9-T42-A 72, G9-T43-E 69). The worksheet previews still use the original PDF crops. The question text includes the instructions for screen readers. The transcription clarifies the additive inverse in T41 question 20 and corrects grammar in T41 question 14 and T43 question 14b. The original PDFs, archived worksheets and hint records are unchanged. The hint builder checks both the reviewed transcription and the historical label against the same printed source.

## 2026-12-17 — First click on Word in the teacher wizard

The [wizard](../headless/astro-poc/src/teacher-pages/wizard.html) now places the download buttons above the expanding preview. [Browser tests](../headless/astro-poc/tests/teacher-long-worksheet-browser.test.ts) hold the mouse down as the preview loads on narrow and wide screens. All [36 local Chrome downloads](../tools/teacher-word-content/transcriptions.md#chrome-mouse-check) succeeded on the first click.

## 2026-12-17 — Editable elementary and grade 9 Word exports

The [teacher Word sources](../tools/teacher-word-content/README.md) now cover the full picker. The 507 elementary transcriptions add 10,417 questions while keeping ten approved corrections. Three factoring sheets add 60 grade 9 questions with 211 parts. Numeric explanations and table values use Office Math, including the 22 unmarked numbers in grade 6 answers. The student files and printed answer maps are unchanged. [Source limitations](../tools/teacher-word-content/transcriptions.md) remain visible for follow-up.

## 2026-12-17 — Hebrew equations in Word

The teacher exporter keeps each Hebrew verbal equality in one right-to-left run inside an editable Word equation. This preserves the reading order across equals and multiplication signs and embedded numbers. The [regression test](../headless/astro-poc/tests/teacher-word-math-coverage.test.ts) checks the seven occurrences in the junior source bank. The exporter also preserves the en dash in ranges so Word does not display subtraction after a save. The worksheet text, student PDFs, diagrams and answer maps are unchanged.

## 2026-12-16 — Editable Word math for junior worksheets

The [Word exporter](../headless/astro-poc/public/teachers/teacher-word-export.js) converts numbers and expressions from all 576 junior worksheets to Office Math. This includes numeric answers, lists, percentages, table values, verbal equations and algebra in headings. The [coverage test](../headless/astro-poc/tests/teacher-word-math-coverage.test.ts) checks the original order of the digits in every exercise and answer. The PDF files, source packages, answer maps and diagrams are unchanged.

## 2026-12-16 — Current junior worksheets in the teacher picker

[All 158 affected topics](teacher-current-sheets.md) now use 576 current student PDFs. The teacher index and print previews expose 5,268 whole questions. Their answer maps cover all 17,904 parts. The [mapping by grade, topic and level](teacher-current-sheets-mapping.csv) accounts for all 423 retired IDs. All 576 current sheets export editable Word text, formulas and tables, with optional answers. Only diagrams use image files. All 576 PDF rebuilds matched the published bytes. The [source archive and Word checks](../worksheet-sources/README.md) cover 192 editions and 4,797 pages. No student PDF was changed or removed.

## 2026-12-08 — medium audit findings, answers only (10 sheets)

This entry follows the 7 December corrections. It carries the medium-severity audit fixes that change only final answers, in 10 sheets: G7-T04 excellence 4ג (the story now fits the division shown), G7-T22 level b 10ג (the example no longer describes a candle that grows), G7-T49 level a 6ג, G8-T03 level a 9ב (when a fraction may be reduced), G8-T08 level b 12א, G8-T16 level a 4א, G8-T31 excellence 12ד (the range is 17<w<27; this sheet was already corrected on 6 December), G8-T32 excellence 8ג, G8-T45 level a 14ד and G9-T38 excellence 5ב.

As before, every sheet keeps its catalog ID and is served from `/worksheet-pdfs/corrections/<id>.pdf`. The question pages are identical to the live sheets, teacher answer crops were regenerated with the raster and ink-edge checks, and the editable-Word sources carry the new answers. Native exports, Noam AI manifests and Ramzi hint rows do not change.

The other medium fixes change question text in 270 sheets. They go out with the Ramzi rebinding.

## 2026-12-07 — more audit answer corrections and chronology rewording (7 sheets)

This entry follows the 6 December corrections. Six more audit fixes reach the site: two severe (G7-T28 level a 1ד and G9-T13 level a 5ב) and four with wrong reasoning (G7-T27 level a 5ד, G9-T23 level a 6ד and 15ד, G9-T26 level b 19ג). These sheets were held back because the chronology gate (G84) rejected terms their live versions already print. Noam chose to reword those terms. In this entry the rewording touches only answers: G7-T27 level a 18ג, G9-T26 level b 12ג, G9-T21 excellence 5א and G9-T23 excellence 10ה. Question pages are pixel-identical to the live PDF.

Every sheet keeps its catalog ID and is served from `/worksheet-pdfs/corrections/<id>.pdf`. Teacher answer crops were regenerated with the raster and ink-edge checks, and the editable-Word sources carry the new answers. Native exports, Noam AI manifests and Ramzi hint rows do not change.

Sheets where the rewording or the audit fix changes a question go out with the Ramzi rebinding: G8-T55 level a, G9-T13 excellence, G9-T21 level b, G9-T26 level a, G9-T27 excellence, and the reworded G7-T28 levels b and c, G9-T21 level a, G9-T26 excellence and G9-T27 levels a and b.

## 2026-12-06 — answer corrections from the middle-school audit (21 sheets)

A full audit of the grade 7–9 worksheets checked logic, wording, and whether each final answer fits its question and is correct. This entry corrects 24 final answers in 21 sheets, where the result or the reasoning was wrong. Four of them were severe: G8-T10 excellence 11ד, G7-T35 level b 5ב, G8-T29 level a 16ג and G8-T31 excellence 9ד. Question pages are pixel-identical to the live PDF; only answer pages changed.

Every sheet keeps its catalog ID. The corrected PDF is served from `/worksheet-pdfs/corrections/<id>.pdf`, as with the G7-T15 correction. Teacher answer crops were regenerated from the new layout, with the raster and ink-edge checks. The editable-Word sources carry the corrected answers. Ramzi hint rows, native exports and Noam AI manifests do not change, because the questions are the same.

Three more corrected sheets change a question or a figure: G7-T32 level b question 11, G8-T19 excellence question 17 and G8-T46 excellence question 8. Their native exports are pinned by Noam AI manifests, release records and Ramzi bindings, so they go out together with the Ramzi rebinding. Eight more topics (10 PDFs) wait for Noam's decision, because the chronology gate (G84) now rejects terms those live sheets already print.

## 2026-12-05 — G7-T15 special triangles, excellence, exercise 3ג

The corrected answer keeps the decision “no”. With a uniform rate, subtracting the shared side once would suffice because the perimeter sum counts it twice. The fence costs 3 shekels per metre along the 40 m outer boundary and 5 along the 10 m shared side, for a total of 170 shekels.

An independent reviewer checked question 3 and the printed answer on page 17. Comparing all 18 rendered pages to the original showed only two changed answer lines. Both lines fit the teacher's existing question 3 answer crop. The printable worksheet and the editable teacher Word answer now agree. The corrected PDF has SHA-256 `37ae19bfd3ca944a817c256db90ec72255084b77ebf247c33d1768477a620110`.

The grade 9 topic 21 review uses this G7-T15 file. The normal grade 7 topic 15 landing retains its November edition.

## 2026-11-25 — old junior-high sheets removed from the public site

Noam approved deleting old junior-high worksheets and keeping sheets created from generator/skill version 7 and up. Public lists for grades 7–9 (including the reduced grade-9 track) no longer show the pre-generator "דפים קודמים" set when a later edition exists. Editions without a recorded skill version stay. Four grade-9 topics that have no later edition keep their only sheets. Grades 1–6, the teacher area, games, and Noam AI / Ramzi stay as they were. Removed viewer and `/_files/ugd/` URLs 301 to the topic landing.

## 2026-11-22 — Grade 7 composite polygon area (092)

The three G7-T138 worksheets each have 21 reviewed Ramzi markers on the printed subsections. Each marker opens three text hints referring to the original geometry worksheet. The shared landing keeps the original worksheet links for topics 46 and 45.

## 2026-11-22 — Grade 7 introduction to probability through relative frequency (091)

The three G7-T137 student PDFs each have 20 reviewed Ramzi markers on the printed subsections. Each marker opens three text hints. The topic 28 landing also keeps the three original worksheet readers.

## 2026-11-22 — Grade 7 frequency tables, modes and dot plots (090)

Each of the three G7-T136 student PDFs has 36 reviewed Ramzi markers. Each marker is bound to its printed subsection and the three approved text hints. The grade 7 frequency landing lists these PDFs under topic 25, alongside the original downloads.

## 2026-11-26 — Ramzi B13 worksheet readers

The catalog and topic pages link 54 PDFs in 18 middle-school editions to the existing Ramzi reader. The indexes bind 1,490 printed subsections to the exact PDF, source item and three ordered hint hashes. Each marker requires a matching verified Supabase row.

## 2026-11-22 — Grade 7 common factors and introductory equations (078 and 079)

All 63 subsections in G7-T124 and 92 in G7-T125 have three reviewed text hints each. The six original PDFs are linked from their topic pages and the catalog. The Ramzi markers match the original printed positions and the anonymously verified hint text for each subsection.

## 2026-11-22 — Grade 7 number patterns (077)

The three published G7-T123 worksheets each have 18 text-only Ramzi markers. Positions were checked against the original printed subsections. The viewer matches all three reviewed hints to the exact PDF and source item before showing a marker.

## 2026-11-22 — Reviewed hints on individual middle-school exercises

The catalog and topic pages link to a partial Ramzi reader for 45 printed worksheets across 27 editions. The index covers 182 exercises with three independently reviewed hints each. Each marker requires the exact PDF and a matching verified Supabase record. The original PDF download remains available per level.

## 2026-11-22 — Grade 9 special triangles review

Grade 9 topic 21 lists the three current grade 7 topic 15 worksheets as grade 7 review. Each level opens its existing G7-T15 PDF, exercises and Supabase hints.

## 2026-11-22 — seven additional middle-school worksheet packages

| Package | Grade and catalog topic | Subject |
| --- | --- | --- |
| 092 r01 | 7 / 46 | Areas of composite polygons |
| 093 r02 | 7 / 47 | Triangular prism structure and volume |
| 095 r02 | 9 / 15 | Analytic geometry on maps and plans |
| 096 r02 | 9 / 17 | Square roots |
| 097 r02 | 9 / 24 | The Pythagorean theorem |
| 098 r01 | 9 / 25 | Applications of the Pythagorean theorem |
| 099 r02 | 9 / 26 | Area and perimeter of rectangles and squares |

Each package contains three student PDFs with final answers. These seven downloadable editions use the middle-school worksheet skill 7.3.3.

## 2026-11-22 — three grade 7 algebra packages

| Package | Catalog topic | Worksheet | Student PDF pages (A/B/excellence) |
| --- | --- | --- | --- |
| 077 r02 | 21 | Number patterns and general rules | 6 / 7 / 7 |
| 078 r02 | 30 | Common factors and a minus before parentheses | 5 / 5 / 5 |
| 079 r01 | 33 | Equations, equivalence and checking a solution | 7 / 7 / 8 |

These nine worksheets use skill 7.3.3. Each has space for working and includes a final answer key.

## 2026-11-19 — batch 13 (renewal): ten grade 8 pages get their first reviewed PDF edition (candidate)

## 2026-11-21 — middle-school packages 090, 091 and 094

- Grade 7 frequency (G7-FRQ-02), introduction to probability (G7-PRI-01), and regular-track grade 9 difference of squares (G9-DOS-01). Each topic adds a directly downloadable grade A, B and excellence PDF with final answers.
- Codex built student revision r04 for 090 and r02 for 091 and 094 with worksheet skill 7.3.3. The exact PDF hashes, review lineage and dual-host download results are in [the publication record](middle-090-091-094-pdf-20261121.json).

- Ten non-default pdf-only editions (30 PDFs, 264 pages) on ten existing grade 8 topic pages that until now had only their old worksheets: G8-PRP-01 (8/6, percent-representations-grade-8), G8-PCH-01 (8/8, percent-change-grade-8), G8-SPC-01 (8/9, successive-percent-changes-grade-8), G8-SQR-01 (8/10, square-root-grade-8; edition id `ms-20261119-g8-sqr-01-r1`, because `sqr-01` is already the grade 9 series), G8-FCN-01 (8/19, function-concept-grade-8), G8-FNT-01 (8/20, function-notation-grade-8), G8-ROC-01 (8/27, rate-of-change-grade-8), G8-SLO-01 (8/28, slope-line-through-origin-grade-8), G8-AXI-01 (8/30, axis-intercepts-grade-8) and G8-EQL-01 (8/31, equation-of-a-line-grade-8). The legacy default and the old worksheets stay in place on every page.
- Renewal task approved by Noam on 19.11.2026 (hub issue 2, comment 7006849598). Authored by the Claude production agent (skill 7.3.3); every package passed an independent Google Antigravity full review and a blind numbers review. Two media readbacks per PDF match.
- Each landing gets one short section (two paragraphs checked claim by claim against all three PDFs by two independent checkers, plus the approved note). None of the ten pages named Noam AI as the hint tool, so no legacy sentence changed; meta descriptions are unchanged.
- Fences: `tests/fixtures/batch13-pdf.ts` reverses only batch 13; the batch 12 fence calls it first, then the reviewed Ramzi activation, so every older fence keeps its pinned state. Proof: `docs/batch13-pdf-first-20261119.json`.

## 2026-11-19 — batch 12: G7-ANG-02, the last required program package (candidate)

- G7-ANG-02 (7/12, adjacent-vertical-angles-grade-7, after G7-ANG-03): angle bisector, and sum and difference of angles. Three pdf-only PDFs, non-default; the landing gets a second short PDF section, whose note starts with "גם לסדרה זו" so the page repeats no paragraph.
- Qwen Code took the package over from GitHub Copilot with Astra integration; r02 fixed both HOLD receipts of r01 (copied example content, a rounding contradiction, an ambiguous claim, an answer without the angle name). Both r02 reviews (Google Antigravity full and blind numbers) PASS. Two media readbacks per PDF match.
- With this package every required grade 7–9 program unit has a reviewed series on the site.
- Corrected on 26.11.2026: the printed final answer to 5ג in the excellence level (מצוינות) said no; a bisector of a reflex angle makes two obtuse angles, so it now says yes, and no only for angles up to 180°. The level keeps its edition, worksheet and learning ids and moves to revision 2 with a new PDF (`0246f51e…`). Pages 1–8 are identical, so all 43 Ramzi pins stay in place; the old Ramzi reader link redirects to the new PDF, and the replaced PDF stays on Wix. The batch 12 record keeps the replaced row under `corrections`. The 10 arc markers of q1, q11 and q12 are now named by their given equal-angle constraints (no PDF change), so verify_export, the Noam AI package check and the plain-math check report 0 errors; two items remain for a human look.

## 2026-11-18 — batch 11: four reviewed PDF editions; the grade 7 angle units go live (candidate)

- G9-QFR-01 (9/6, quadratic-equations-grade-9, ט׳ רגילה; the third extra edition on that topic after QAP-01 and QFM-01), G7-DGM-01 (7/26, relative-frequency-grade-7, after FRQ-01), G7-ANG-01 (7/11, angles-introduction-measurement-grade-7) and G7-ANG-04 (7/14, triangle-quadrilateral-angle-sum-grade-7): twelve pdf-only PDFs, non-default; each landing gets one short section. Every existing default and earlier edition stays in place.
- G7-DGM-01 maps to 7/26 rather than 7/24: most of the series is relative frequency and probability estimation (drafter and two independent checkers agreed). Its r05 and r06 are two small language fixes on top of the reviewed r04 ("מד־זווית" for a non-word, and the percent sign after its number); G7-ANG-04 r03 removes a page that held only "בהצלחה!". Both were checked by independent delta reviews.
- The two angle pages get their first PDF edition; their legacy sentence that named Noam AI as the hint tool now reads like the landing corrections.
- Review receipts (Google Antigravity) are cited in `docs/batch11-pdf-first-20261118.json` by project-relative path and SHA-256; registry source and native hashes are the deliver files of the same build as each published PDF; two media readbacks per PDF match.

## 2026-11-18 — batch 10: six reviewed PDF editions and reduced-track topic 9/53 in a new month group נובמבר (candidate)

- Six non-default pdf-only editions on six existing topic pages (18 PDFs): G8-DAT-03 (8/18, pie-charts-grade-8), G8-CRC-01 (8/63, circle-area-circumference-grade-8), G8-CNG-01 (8/36, triangle-congruence-grade-8), G7-DIR-01 (7/1, number-line-absolute-value-grade-7), G7-ANG-03 (7/12, adjacent-vertical-angles-grade-7) and G9-QSH-01 (9/5, quadratic-function-grade-9). Every existing default and earlier edition stays in place; each landing gets one short section.
- Noam (18.11.2026) approved G9-PCM-01 (percentages, ט׳ מצומצמת) as base topic 53 **אחוזים: חלק מהשלם, הגדלה והקטנה**, pdf-only, which opens the reduced-track month group **r9nov ('נובמבר')** between אוקטובר and ינואר, with the new landing `/percentages-grade-9`.
- Review receipts (Google Antigravity and Kimi Work) are cited in `docs/batch10-pdf-first-20261118.json` by project-relative path and SHA-256; the registry source and native hashes are the real build files of each package; two media readbacks per PDF match.
- The PCM53 fence reverses topic 53, its search terms, r9nov and its trackGroups entry; batch 10 unwinds before NEW4, the landing corrections and every older fence.
- Four of the six pages (circle-area-circumference-grade-8, triangle-congruence-grade-8, number-line-absolute-value-grade-7, adjacent-vertical-angles-grade-7) carried the legacy sentence that names Noam AI as the worksheet hint tool; now that they carry a PDF edition, it reads like the landing corrections: hints on the earlier Ramzi sheets, questions and final answers in the PDFs.

## 2026-11-18 — landing corrections after the independent landing audit (candidate)

- Google Antigravity audited the landing copy Claude wrote for the PDF editions (`reports/ANTIGRAVITY-AUDIT-claude-landings-20261117/review.json`: 38 essential and 59 minor findings). This change corrects 55 live pages with 156 exact text replacements, each checked against all three PDFs of its series.
- Fixed: per-level claims that the PDFs do not support (a level said to add what an earlier level already has), task directions given backwards, hint promises that named Noam AI or did not exclude the extra PDFs, and the FAQ question "האם קובצי ה־PDF הנוספים כוללים רמזי?" on 40 pages, now "האם בקובצי ה־PDF הנוספים יש רמזים?" with an answer that opens with "לא.".
- Findings that are not faults of the landing copy, or need more than a text replacement, are listed with reasons in `docs/landing-corrections-20261118.json`.
- The independent site review of the first version (`reports/ANTIGRAVITY-SITE-REVIEW-landing-corrections-full-20261118/review.json`, FIX_REQUIRED) found two more pages that still named Noam AI as the hint tool, two series FAQ questions with "כוללים רמזי", and test gaps. All are fixed; the sweep now also covers every page whose catalog topic has an extra PDF edition (13 more pages), and the test rejects "כוללים רמזי" on every page and "נועם AI" in the body copy of those pages.
- `tests/fixtures/landing-corrections-20261118.json` records every replacement with its count and the page hashes before and after; `beforeLandingCorrections` reverses them before every older landing fence. Titles are unchanged; the meta description changes only on two pages whose description repeated a corrected claim (trapezoid-grade-9, two-data-sources-grade-8).

## 2026-11-18 — four new PDF-only base topics with landings: 8/68, 9/50, 9/51, 9/52 (candidate)

- Noam (18.11.2026) approved a new base topic with its own landing for each of four reviewed packages that had no topic to attach to: **G8-TRF-01** as grade-8 topic 68 **טרנספורמציות איזומטריות וצורות חופפות** (group geo), **G9-PLN-01** as grade-9 topic 50 **ישרים מקבילים — זוויות מתאימות ומתחלפות** and **G9-COI-01** as topic 51 **זוויות חד־צדדיות בין ישרים מקבילים** (both in a new regular grade-9 group, `geopar` **גיאומטריה — ישרים מקבילים וזוויות**, between fun and geo, so they are not listed among the quadrilaterals) and **G9-LIT-01** as topic 52 **משימות אוריינות — מודל מתמטי בהקשר מציאותי** (stat). All four are `publicationMode: "pdf-only"`.
- Twelve PDFs, 102 pages, with final answers. Each is bound by SHA-256 to an independent review that binds the published bytes: Kimi Work for TRF-01 and PLN-01, and Google Antigravity for COI-01 and LIT-01. Two media readbacks per PDF match. Details: `docs/new-topics-four-pdf-first-20261118.json`.
- New landings: `/isometric-transformations-grade-8`, `/parallel-lines-angles-grade-9`, `/co-interior-angles-grade-9` and `/math-literacy-tasks-grade-9`, each linked once from its grade hub, with its own worked example, common mistake, self-check and calculation lesson.
- PDF-only: no Noam prefix, Ramzi, viewer manifests, teacher questions, learning identities, Word or Supabase. Every earlier topic, group, track group and PDF is unchanged; the NEW4 fence reverses exactly these four topics, their search terms and the geopar group before every older catalog fence.
- This is a source candidate, not a publication claim.

## 2026-11-18 — batch 09: six reviewed student PDF editions (candidate)

- G7-SGM-01 (7/2, signed-numbers-grade-7), G9-STR-01 (9/9, statistics-grade-9, ט׳ מצומצמת), G8-FNC-02 (8/21, function-representations-grade-8), G7-EQN-03 (7/37, equations-advanced-grade-7), G7-CRT-01 (7/20, solids-box-cube-prism-grade-7) and G7-PGA-01 (7/42, pythagorean-theorem-grade-7): 18 non-default pdf-only PDFs, 219 pages, on six existing topic pages. Every existing default and earlier edition stays in place.
- Each landing gets one short section; its last paragraph says the PDFs are for download and printing, with final answers at the end of each file, and, on topics whose earlier sheets open with Ramzi, that hints are in those earlier sheets.
- Review receipts are cited in `docs/batch09-pdf-first-20261118.json` by project-relative path and SHA-256: Google Antigravity for G7-SGM-01, G8-FNC-02 r02, G7-EQN-03 r02, G7-CRT-01 r03 and G7-PGA-01 r03 (full and blind-numbers reviews for the last two), and Kimi Work for the Antigravity-authored G9-STR-01. The registry source and native hashes are the real build files of each package.
- Older tests that read the same pages or topics unwind batch 09 first.

## 2026-11-18 — batch 08: five reviewed student PDF editions (candidate)

- G7-SOL-01 (7/20, solids-box-cube-prism-grade-7), G8-DAT-01 (8/67, statistics-data-frequency-grade-8), G8-RAT-01 (8/4, ratio-proportion-grade-8), G9-RHM-01 (9/13, rhombus-grade-9, ט׳ מצומצמת) and G9-SQM-01 (9/14, square-grade-9, ט׳ מצומצמת): 15 PDFs on five existing topic pages. Every existing default and earlier edition stays in place.
- Each landing gets one short section; the last paragraph says the PDFs are for download and printing and that hints are in the earlier sheets, which open with Ramzi.
- Review receipts (Kimi Work for the four Antigravity-authored packages, Claude for the Astra-authored G7-SOL-01) are cited in `docs/batch08-pdf-first-20261118.json` by project-relative path and SHA-256. The registry source and native hashes are the real build files of each package.
- G7-ANG-02 (reviewed) waits for a frozen build with its deliver tree.

## 2026-11-17 — batch 07: three reviewed student PDF editions (candidate)

- G9-TRP-02 (9/39, trapezoid-grade-9), G9-LNM-01 (9/34, linear-function-grade-9, ט׳ מצומצמת) and G7-ALG-05 (7/22, algebraic-expressions-grade-7): 9 PDFs on three existing topic pages. Every existing default and earlier edition stays in place.
- Each landing gets one short section that describes the PDFs; the last paragraph says the PDFs are for download and printing and that hints are in the earlier sheets, which open with Ramzi.
- Exact PDF SHA-256 values match a fresh CDN read-back (two reads per file). Review receipts (Astra and Google Antigravity) are cited in `docs/batch07-pdf-first-20261117.json` by project-relative path.
- New entries are non-default, PDF-only editions. G9-LIT-01 waits for a new topic page.

## 2026-11-17 — batch 06: eleven reviewed student PDF editions (candidate)

- G7-ALG-02, G7-ALG-04, G7-CRD-01, G8-INE-01, G9-FPR-01, G9-FSH-01, G9-GRD-01, G9-PBM-01, G9-QFM-01, G9-QVL-01 and G9-SMM-01: 33 PDFs on nine existing topic pages. Every existing default and earlier edition stays in place.
- Nine landing sections describe the PDF content; reduced-track sheets are labelled ט׳ מצומצמת in the section and edition label. G9-QFM-01 fills the missing mandatory quadratic-formula unit. Each PDF ends with final answers; no worked solutions or hints are claimed.
- Exact PDF SHA-256 values match the recorded CDN read-back. The PDFs carry Google Antigravity PASS receipts; details and relative receipt paths: `docs/batch06-pdf-first-20261117.json`.
- New entries are non-default, PDF-only editions. No native worksheet, Word file, hint, teacher, learning or database activation is added.
- This is a site candidate, not a publication claim. Build, checks and desktop/phone evidence are recorded in the PR package.

## 2026-11-17 — batch 05: eleven reviewed student PDF editions (candidate)

- G7-DAT-01, G7-WPM-01, G8-FNC-01, G8-INT-01, G8-PCT-01, G8-PYT-01, G9-DIS-01, G9-EQD-01, G9-PAR-05, G9-POW-02 and G9-WQP-01: 33 PDFs on ten existing topic pages. Every existing default and earlier edition stays in place.
- Ten landing sections describe the PDF contents; DIS and EQD share the topic 9:1 section. DIS and EQD are labelled ט׳ מצומצמת. POW is identified as enrichment. Each PDF ends with final answers; no worked solutions or hints are claimed.
- Exact PDF SHA-256 values match the recorded CDN read-back. The PDFs have primary review receipts and a Google Antigravity PASS_DELTA receipt; details and relative receipt paths: `docs/batch05-pdf-first-20261117.json`.
- New entries are non-default, PDF-only editions. No native worksheet, Word file, hint, teacher, learning or database activation is added.
- This is a site candidate, not a publication claim. Build, checks and desktop/phone evidence are recorded in the PR package.

## 2026-11-17 — EQM01: new reduced-track topic 49 and month group ינואר (candidate)

- Noam (17.11.2026) approved opening a ט׳ מצומצמת month group when the first topic of that month arrives. G9-EQM-01 opens **r9jan ('ינואר')** as base topic 49 **משוואות עם מכנה מספרי**, pdf-only, after r9oct; prisa_9B page 4 places the unit in January (6 hours).
- Three PDFs (a/b/c), 15 pages, 56 parts (19 + 19 + 18), with final answers. Bound by SHA-256 to an independent Antigravity review (PASS_STUDENT_PDF_ESSENTIALS, receipt 8a00cd8b…); nine media readbacks (three routes per PDF) match. Details: `docs/g9-eqm01-pdf-first-20261117.json`.
- New landing `/equations-numeric-denominator-grade-9`, H1 **משוואות עם מכנה מספרי לכיתה ט׳ מצומצמת**, linked from the grade-9 hub. Its worked example, self-check and calculation lesson (minus before a fraction) differ from the grade-8 page and from the sheet questions. The CTA opens the reduced track without a track parameter.
- PDF-only: no Noam prefix, Ramzi, drawing hints, viewer manifests, teacher questions, learning identities, Word or Supabase. Topic 18 and every earlier topic, group and PDF are unchanged; the learning catalog has no diff.
- This is a source candidate, not a publication claim. Tests, build and phone/desktop evidence are recorded in the PR package; the Wix payload has only a proxy estimate (+23,340 bytes against 6039c61c, about 16.90 MB) and still needs a credentialed `npm run build`; the release job's postbuild budget check stops a release over 19,500,000 bytes.

## 2026-11-17 — batch 04: four reviewed Astra-authored student PDF editions (candidate)

- KTE9:46, R30 9:37, PRS7:48 and SIM8:43: 12 PDFs, 114 pages, 342 parts. Every existing default, legacy link and the 66 preceding editions are preserved.
- Four existing landings describe the exact practice scope of the new series. Titles, H1 and CTA order are unchanged. PRS joins topic 7:48 on the landing it shares with 7:47 and 7:20; topic 8:43 keeps its four legacy levels. Both grade-9 series are regular-track. The grade-8 similarity copy names the AA theorem (ז.ז) only.
- Exact reviewed PDF bytes were read back from both media routes: 24 matching reads. Astra (Codex) authored all four sets; each passed an independent review by Claude, which is not the author, attributed by exact SHA-256 and not repeated here.
- No producer v72 report is PASS. Each non-PASS gate is covered by a per-finding waiver decided by the production manager under Noam's rule of 17.11.2026: checker false positives, accepted G94 pages, the G87 layout conflict (PRS) and the G92 registry-text error (SIM). Details and SHA-256 of the waiver files: `docs/batch04-pdf-first-20261117.json`.
- New editions open PDFs directly. No Word, native assets, teacher selection, learning activation, hints or database activation.
- This is a source candidate, not a publication claim. Build, tests and desktop/phone evidence are recorded in the PR package; the Wix payload has only a proxy estimate (+67,056 bytes, about 17.75 MB) and still needs a credentialed `npm run build`; the release job's postbuild budget check stops a release over 19,500,000 bytes.

## 2026-11-17 — grade-9 probability: three reviewed Claude-authored student PDF editions (candidate, replaces draft #500)

- PRC9:10, PRT9:10 and PRW9:10 (single-stage with relative frequency and complement; two-stage with replacement; two-stage without replacement): 9 PDFs, 47 pages, 169 parts. The legacy default, its links and the 63 preceding editions are preserved.
- The probability landing describes the exact practice scope of the three series in one appended section. Title, H1 and CTA are unchanged. All three series are regular-track.
- Exact reviewed PDF bytes were downloaded from both media routes: 18 matching reads of Codex's 16.11 uploads. Claude authored all three sets; each passed an independent review by Astra (Codex gpt-6-astra), a non-Claude agent, attributed by exact SHA-256 and not repeated here. Details: `docs/probability-nine-pdf-first-20261117.json`.
- New editions open PDFs directly. No Word, native assets, teacher selection, learning activation, hints or database activation.
- Supersedes draft PR #500 by Noam's 17.11 decision; the same edition ids and pdfIds, regenerated on the current baseline. This is a source candidate, not a publication claim. Build, tests and desktop/phone evidence are recorded in the PR package; the Wix payload has only a proxy estimate (+45,936 bytes, about 17.73 MB) and still needs a credentialed `npm run build`; the release job's postbuild budget check stops a release over 19,500,000 bytes.

## 2026-11-17 — batch 03: eight reviewed Claude-authored student PDF editions (candidate)

- ALG7:29, POW7:6, ROOT7:7, INE8:52, QAP9:6, QIN9:8, SYQ9:8 and ITP9:39: 24 PDFs, 142 pages, 588 parts. Every existing default, legacy link and the 55 preceding editions are preserved.
- Seven existing landings describe the exact practice scope of the new series; QIN and SYQ share topic 9:8 and one landing section. Titles, H1 and CTA order are unchanged. All four grade-9 series are regular-track.
- Exact reviewed PDF bytes were downloaded from both media routes: 48 matching reads. Claude authored all eight sets; each passed an independent review by Google Antigravity (Gemini 4 Carbon High), a non-Claude agent, attributed by exact SHA-256 and not repeated here. Details: `docs/batch03-pdf-first-20261117.json`.
- New editions open PDFs directly. No Word, native assets, teacher selection, learning activation, hints or database activation.
- This is a source candidate, not a publication claim. Build, tests and desktop/phone evidence are recorded in the PR package; the Wix payload has only a proxy estimate (+117,432 bytes, about 17.68 MB) and still needs a credentialed `npm run build`; the release job's postbuild budget check stops a release over 19,500,000 bytes.

## 2026-11-17 — batch 02a: sixteen reviewed student PDF editions (candidate)

- SQR9:14, RHB9:13, ISO9:4, POW9:16, MPL9:18, PYD9:35, TRI8:42, TRI8:40, WPE8:3, WPE8:46, DAT8:66, SLP8:29, PRB8:50, Q1C7:8, MUL7:3 and EQN7:37: 48 PDFs, 385 pages, 1431 parts. Every existing default, legacy link and the 39 preceding editions are preserved.
- Sixteen existing landings describe the exact practice scope of the new series. Titles, H1 and CTA order are unchanged. PYD is labelled as a reduced-track (מצומצמת) series.
- Exact reviewed PDF bytes were downloaded from both media routes: 96 matching reads. Independent PDF reviews (Claude Opus 5.5 for fifteen sets of other authors; claude007 for EQN-02) are attributed by exact SHA-256, not repeated here. Details: `docs/batch02a-pdf-first-20261117.json`.
- New editions open PDFs directly. No Word, native assets, teacher selection, learning activation, hints or database activation.
- This is a source candidate, not a publication claim. Build, tests and desktop/phone evidence are recorded in the PR package; the Wix payload has only a proxy estimate (+239,872 bytes, about 17.56 MB) and still needs a credentialed `npm run build`; the release job's postbuild budget check stops a release over 19,500,000 bytes.

## 2026-11-16 — batch 01: four reviewed student PDF editions (candidate)

- SYS-01 8:47, SYS-02 8:48, TRI-03 8:39 and P3D-01 8:54: 12 PDFs, 83 pages, 372 parts. Every existing default, legacy link and the 35 preceding editions are preserved; topic 8:54 keeps its legacy c2 level.
- Four existing landings describe the exact practice scope of the new series. Titles, H1 and CTA order are unchanged.
- Exact reviewed PDF bytes were uploaded and downloaded from both media routes: 24 matching reads. Independent PDF reviews (Astra r02 deltas; claude007 for P3D-01) are attributed by exact SHA-256, not repeated here. Details: `docs/batch01-pdf-first-20261116.json`.
- New editions open PDFs directly. No Word, native assets, teacher selection, learning activation, hints or database activation.
- This is a source candidate, not a publication claim. Build, tests and desktop/phone evidence are recorded in the PR package; the Wix payload has only a proxy estimate (+54,960 bytes, about 17.32 MB) and still needs a credentialed `npm run build`; the release job's postbuild budget check stops a release over 19,500,000 bytes.

## 2026-11-15 — seven additional student PDF editions (candidate)

- ATQ7:19, APT7:45, PYT7:42, PYA7:43, GRW7:6, CTM9:33 and Q1G7:31:21PDFs,137pages,405parts. Existing defaults,973legacy links and28preceding editions are preserved.
- Seven existing landings describe the exact practice scope. APT retains separate CTA46 then45; Q1G retains31 then21. CTM remains explicitly reduced-track; GRW is focused growth/shrink practice.
- Exact reviewed PDF bytes were frozen, uploaded and downloaded from both media routes:42matching reads. Independent PDF quality is attributed to the frozen reviews, not repeated here. Details: `docs/next21-pdf-first-20261115.json`.
- New editions open PDFs directly. No Word, native assets, teacher selection, learning activation, hints or database activation. Q1G private-key HOLD and all retained review notes remain.
- This is a source candidate, not a publication claim. Build, tests, bundle measurement, independent review and desktop/mobile evidence are recorded in the PR package.

## 2026-11-15 — TRP / SIM9 / RSC / PER: twelve additional student PDFs (candidate)

- Based on reviewed combined PR490; preserves all preceding editions, default PDFs, native/Ramzi, teacher and learning sources.
- Four nondefault PDF-only editions: TRP9:39, SIM9:19, RSC7:18, PER7:44. Twelve distinct PDFs,96pages,288parts. RSC/PER share the existing landing and preserve CTA44then18; no new slug or legacy replacement.
- Attributed independent review reports assess 72 parts and 24 pages per package; this integration rechecks exact source/PDF pins and 24 actual media downloads. No claim of repeated full visual/math review. SIM9 exportK6/D8 and all density/Word/hint holds remain.
- Three existing landing pages distinguish printable PDFs from existing Ramzi worksheets. No sourcePDF edits, new native/hint activation, database writes, model changes or publication.
- Exact sanitized binding: `docs/next12-pdf-first-20261115.json`. Focused checks are recorded externally; this draft does not claim full CI/build/UI completion.
- Preview review found consecutive worksheet groups touching on `area-rectangle-perimeter-grade-7` and `equations-both-sides-word-problems-grade-7`. Selectors limited to these two routes add 24px before each following group, including both boundaries between the three WPC topics; first CTAs, links, internal controls and PDF bytes are unchanged. Visual rechecks are recorded separately.

## 15 November 2026 — Combined EXT/SML/AFR/SAO/WPC PDF candidate

- Combine the exact reviewed additions from PR487 and PR488 over the current canonical PR485 baseline: five nondefault editions, fifteen unique PDFs,97 pages and360 subitems. Keep every old PDF, edition and default. The six existing landing routes include the SML secondary link to the same three PDFs, counted once.
- Both original source and PDF provenance records remain unchanged. Preserve their distinct visual-review scopes and unresolved native-export/density notes; this integration does not create a new full-PDF visual review or claim all-package PASS.
- Regenerate catalog, search, guide and lossless worker data from their authoritative sources. Both exact reviewed reversals apply before every historical catalog/landing fence. Teacher sources, learning, native assets, prepared hints, database, models and security settings are unchanged.
- This separate combined candidate replaces neither original draft without coordinator action and grants no merge/publication approval. Its full tests, build and preview require their own receipts; previous Node26 timeouts remain historical failures, separate from the passed original CI runs.

## 15 November 2026 — EXT01, SML01 and AFR01 PDF candidate

- Add nine nondefault PDF worksheets (55 pages, 216 subitems): extended distribution on grade9/topic1; integrated sum/difference squares and difference of squares on topic44; algebraic fraction domain, reduction, multiplication and division on topic3. Preserve every old PDF and default. Topic45 retains its original materials and links to the same topic44 addition; count the three shared SML PDFs once.
- Independent intake reviewed all216 source subitems, observed55 page layout overviews and magnified all9 final-answer pages. This is not a glyph-by-glyph visual claim. Root accepted the bounded review and exact landing copy after its own limited visual sample. Six G94 workspace notes remain REVIEW with documented reasons to keep the original writing space. All source and student PDF bytes match the accepted receipts and pinned7.3.2 runtime. See [PDF provenance](ext-sml-afr-pdf-first-20261115.json).
- Nine media files were read back through both CDN routes with exact SHA matches. Four landing pages gain precise scope and conditional wording for existing Ramzi support. EXT describes worded area comparison; SML describes algebraic practice. No geometric demonstration, whole-unit duration, Word, native, new Ramzi, teacher-question, learning or Supabase activation is promised.
- This is an isolated site candidate based on PR485; it is not publication approval. WQP/WPM revisions and SAO/WPC are outside this change.

## 15 November 2026 — SAO01 and WPC01 PDF candidate

- Add six non-default student PDFs (42 pages, 144 parts) to the existing grade 9/topic 38 side-angle landing and grade 7/topic 41 word-equation landing. Preserve every legacy link, default and the 41/40/39 CTA order.
- SAO covers side-angle order; WPC covers equation solving and checking the answer in context. The new copy distinguishes downloadable PDFs from existing viewer hints. Independent full-source reports and bounded 22-page visual review support PDF acceptance; Root separately sampled three of those same 22 pages (overlapping, not 25 unique). G94 density notes and all solution/diagram workspace are preserved.
- All six media files were read back through two URLs with exact hashes. The public evidence contains hashes only; SAO N4/K22 native-export HOLD is retained. No private source, native/teacher/Ramzi/learning/Word activation, Supabase change or publication is included. See [PDF provenance](sao-wpc-pdf-first-20261115.json).

## 15 November 2026 — EQN01, SGN01 and FAC01 PDF candidate

- Add nine exact student PDFs as three non-default editions: equation meaning and substitution (grade7/topic32), signed-number addition/subtraction (grade7/topic2), and factoring/basic quadratic equations (grade9/topic2). Preserve all legacy PDFs and existing defaults, including the equations landing’s topics23/34/32.
- 234 source subitems passed independent mathematical review (208 recomputations and26 open/conceptual checks);27 of56 PDF pages were visually sampled, plus Root’s separate7-page sample. The producer attributes a complete56-page review to another task; no separate reviewer artifact is bound. Source/PDF bytes and working areas are unchanged; one minor SGN wording note remains.
- All nine CDN responses matched the frozen PDF hashes. Public evidence contains only source hashes and sanitized review scope, not private answers or local paths. See [PDF provenance](eqn-sgn-fac-pdf-first-20261115.json).
- Existing landing pages gain precise PDF scope and the real update date15.11.2026; general hint promises distinguish legacy viewer support from the additional PDFs. No native, Ramzi, teacher-question, learning, Word or Supabase activation is included. This is a local candidate, not publication approval or a live-site claim.

## 15 November 2026 — T90 isosceles trapezoid PDF candidate

- Adds three non-default PDF worksheets on grade 9/topic 7, labelled “טרפז שווה־שוקיים: תוצאות מתכונות המקבילית · PDF”, through the existing parallelogram landing. The package has 72 subitems and 31 pages (10/10/11); original PDFs and writing space are unchanged.
- Source acceptance retains 24 automated passes and 1 CLI visual-evidence skip, with the separate documented 31-page visual review and mathematical closure. Word and native M03 projection remain separate; no Ramzi, teacher-selection or learning activation is included.
- Candidate integrates PR #478 at 6d1b68da, #480 at 9f60d1e1 and #481 at c2ba1375. Source review and tests do not represent merge or production publication. Evidence: `docs/g9-t90-pdf-first-20261115.json`.

## 2026-11-15 — Passive compatibility for 15 reviewed first567 hint corrections

- Prepare an optional, source-pinned correction evidence overlay for 15 subitems / 45 hints across five existing worksheet levels. The selected corrections passed independent semantic review and Root acceptance; the remaining 552 subitems are preserved, not newly certified as a whole.
- Preserve every v1 readiness/receipt byte, PDF, native source, manifest and learning identity. Without a correction file the generated outputs are byte-identical. Shared build/SSR checks reject out-of-scope source changes and require exact before/after hint hashes, the original approval pins and a separately verified database readback.
- Passive code only: no correction file, database write, import, activation or publication is included. Actual CAS, rollback, readback and subsequent evidence publication remain separate. See [correction evidence contract](first567-hint-correction-evidence.md).

## 2026-11-15 — Temporary pause of drawing-request buttons

- Hide the main drawing-request button and message-level request/retry controls in both viewer mirrors, including restored conversations. Preserve enlargement of existing source diagrams, original question graphics and textual hints.
- This is a CSS-only UI pause. Drawing services, JavaScript handlers, topic restrictions, model settings, reCAPTCHA, permissions and stored data remain unchanged. Removing the exact two-line CSS block restores each previous viewer byte-for-byte, including the published `46232c6d…348d2` viewer.
- The reviewed candidate requires its own publication approval. Browser checks cover desktop/phone visibility, keyboard focus, first/restored/retry controls and source-image enlargement; no database change is included.

## 2026-11-15 — Frequency-table and relative-frequency student PDFs

## 2026-11-15 — MED01, PRB01 and REC01 PDF candidate (not published)

- Add nine independently reviewed PDFs: median to the hypotenuse (grade9, new logical topic48), probability estimated from experiments (grade7, topic27) and rectangle properties/converses (grade9, topic11). Total:180 subitems,56 pages.
- MED01 uses the curriculum wording **משולש ישר זווית — התיכון ליתר** and `/median-to-hypotenuse-grade-9`; local `prisa_9A.pdf` page7 confirms the median and quadrilateral-practice scope. Topic47 and every preceding topic remain.
- PRB01 and REC01 are nondefault PDF-only editions. Preserve all existing PDF links, native viewer routes, teacher choices and learning/progress identities.
- All27 media readbacks match the frozen PDF hashes. Public integration contains no private solutions, source exports, Word files or hints; native package IDs are provenance only. REC's D12 native-export findings remain held.
- Candidate implementation is local and uncommitted. Focused checks, build and UI review are recorded in the handoff; no merge or publication is claimed.
- PR478 SEO review: retain MED's authored prerequisite/application links, add its reciprocal rectangle link, synchronize the legacy catalog spelling, and update the two expanded landings to 15.11.2026. Worked examples now use 16→8 and 11→22, distinct from the frozen PDF problems; worksheet bytes and activation remain unchanged.


- Add a non-default PDF-only edition to grade-seven topic 26: **טבלאות שכיחות ושכיחות יחסית — PDF**. Three reviewed files contain 54 subitems across 17 pages, with final answers and preserved working areas. Four minor explanation notes remain documented; the student PDFs were accepted in this limited scope.
- Keep every previous topic, PDF, routing and default, including topics 25–27. The new edition uses direct PDF links and is excluded from teacher exercise sources, learning/progress generation and viewer/hint activation. G7-T88 is a provenance binding; native exports, Word, hints and Supabase are outside this publication.
- Both existing frequency landing pages expose the three additions: the relative-frequency page uses topic 26 directly, while the frequency page retains primary topic 25 and adds a clearly labeled secondary topic 26 action. Real component rendering verifies all six new links and preserves the previous downloads.
- See [PDF provenance](g7-frq01-pdf-first-20261115.json). This remains a local review candidate until the batch receives its required release approval.

## 2026-11-15 — Rational equations: three student PDFs and a dedicated topic

- Add grade-nine topic 47, **משוואות רציונליות**, and `/rational-equations-grade-9`. The three 5-page PDFs cover domain and admissible solutions, with denominator factorization and equation solving; they do not replace the complete eight-hour unit. All old topics, links and PDFs remain, including algebraic-fraction reduction and quadratic equations.
- All 54 subitems, 45 equations and 15 pages passed independent student-PDF review. Nine readbacks across returned media, CDN and site URLs match the exact PDFs. See [PDF provenance](g9-rat01-pdf-first-20261115.json). G94 b4/c4 remains documented REVIEW with writing space preserved; this is not an all-package PASS.
- The explicit base-topic `pdf-only` mode preserves direct student downloads while excluding these files from teacher-picker sources, future teacher regeneration and future learning/progress IDs. No native prefix or fallback is activated. G9-T93/G9-RAT-01 and source hashes are provenance for later integration only; Word, hints, native exports and private solutions remain outside this publication.
- Focused regressions exercise export/source validation, direct student and Noam-guide links, unavailable teacher scopes, full teacher/learning regeneration and unchanged old rows. Full site CI and desktop/mobile preview remain with the release coordinator. This is a review candidate, not a live-publication claim.

## 2026-11-15 — Three grade-seven variable and expression-language PDFs

- Add G7-ALG-01 / G7-T87 as an additional PDF-only edition of site topic 7/22, visible on the existing algebraic-expressions landing page and worksheet catalog. Keep the old PDFs and default unchanged; this focused opening unit does not replace substitution, patterns or the whole algebra sequence.
- Three student PDFs contain 6 questions and 18 subitems per level (54 total), with final answers: 4, 4 and 5 pages. All nine downloads from the returned media, CDN and site URLs match the frozen PDF hashes. See [PDF publication evidence](middle-school-g7-alg01-pdf-20261115.json).
- Fix multi-topic landing CTAs that all pointed to the primary topic: each topic now gets one distinct download group. The algebra landing exposes topics 30, 23 and 22 with their matching levels, including the new PDFs; single-topic direct level links retain their behavior.
- Only the student PDFs are uploaded. Detailed worked solutions, source files and native JSON remain private. The new edition opens free PDFs directly; it does not enable Ramzi, Word, teacher-picker sources or database writes.
- PDF essentials passed the author/reviewer release check; the full package is not claimed as PASS. D12 native-export checks remain open, G92 records the narrower reminder and embedded guided example, and G94 flags the last question pages while preserving writing space. These do not activate or publish the unfinished native export.
- This is a publication candidate. Uploaded media alone does not mean the new catalog buttons are live; the new PR needs its own merge and publication approval.

## 2026-11-14 — Prepared Ramzi hints for the first twelve middle-school editions

- PR #461 was explicitly approved, merged at `cfe85a520af1e1a0a06526438dbd33c134cc21b1` and published through the release script. All eighteen new PDFs are live; the first twelve source-bound manifests and their native assets were published with activation disabled.
- Imported 567 verified, PDF-bound subitem rows with 1,701 reviewed hints into Supabase, and added exactly twelve edition-specific learning identities. Full readback matches every imported field and hint. All 31,761 previous hint rows and all 956 previous learning identities were preserved.
- The public Supabase API and the actual prepared-hint client returned all three expected hints for every subitem across twelve editions, after exact PDF/source binding. The remaining 346 reviewed subitems have not been imported.
- This change prepares the first twelve editions for Ramzi in the catalog, matching landing pages and learning route. Build validation requires matching publication, manifest-review, exact database-readback and learning-identity evidence; runtime checks retain the verified edition identity. Previous edition links and teacher-picker contents remain intact.
- Correct the glossary match for a right-angled trapezoid, which previously linked to the right-triangle definition. The reviewed hint text and worksheet content are unchanged.
- New activation is a separate publication candidate. Its merge and publication require specific approval; the completed PR #461 approval is not reused. Live activation and its post-publication UI check remain pending.

## 2026-11-13 — Six follow-up parallelogram PDFs, separate from PR456

- Add MS-PROD-002 (G9-PAR-02 / G9-T88: proofs and symmetry) and MS-PROD-003 (G9-PAR-03 / G9-T89: converse theorems and identification), three levels each, to the existing grade-nine parallelogram topic. Focused labels describe the actual contents; no whole-topic replacement is claimed.
- The six frozen PDFs total 69 pages and 274 subitems. Saved Wix upload receipts and 18 returned/CDN/site downloads match the exact frozen PDF SHA-256 digests; source sheet.json and native-export provenance are real. See [follow-up evidence](middle-school-followup-pdf-20261113.json).
- Previous PDFs remain the default. All six links open PDFs directly; no Word download, Noam AI activation, teacher-picker entries, native asset publication or hint/DB import is introduced by these rows.
- Included in PR #461, separate from the twelve PDFs in PR #456. Reviewed preview: https://zwqzfd-noam-math-astro-poc-amiramnoam-130a.wix-site-host.com/parallelogram-grade-9. Catalog, landing page and search were checked on phone and desktop; legacy viewer links remain unchanged. PR #461 was approved, merged and published on 14 November; see the entry above for the separate hint activation.
- PR #461 also stages twelve disabled, source-bound measured manifests and their public native assets for the first batch, and fixes the selected-question card and single feedback pair. This prepares the connection; it does not activate the new editions or import hints.
- Validation: all 2,379 unit tests, five isolated drawing tests and four live SSR checks passed; the build passed with 214,252 bytes of worker-payload headroom. Test TypeScript still has 342 existing baseline diagnostics, with zero new diagnostics. The regenerated search index includes these editions.

## 2026-11-13 — Twelve middle-school PDFs, with previous editions retained

- Add three levels each for grade 7 congruent shapes, transformations and symmetry; grade 8 cylinders; grade 8 cones; and grade 9 parallelograms. Show the additional editions in the worksheet catalog and all four matching landing pages.
- All 12 media files were uploaded to Wix and downloaded through the site's PDF URLs; their SHA-256 digests match the reviewed, frozen 7.3.2 source release. See [publication evidence](middle-school-pdf-first-20261113.json).
- Direct PDF publication does not require future measured manifests, Word integration or hint bundles. It records the actual PDF, source and native-export digests. Previous editions remain the default; the additions do not activate Noam AI, worksheet-viewer routing, the teacher picker or a database import.
- This entry is a publication candidate in PR #456. Website buttons are not live until the approved merge and release. Gemini Flash in Antigravity will author three prepared hints per subpart; Codex will review, bind and integrate them into Supabase and Ramzi.

## 2026-11-13 — Grade 8 T67 prepared-hint coverage repair

- Normalize the excellence manifest and exercise IDs to runtime E; keep catalog level c, learning IDs, PDFs, question geometry and teacher selection intact.
- Add 15 source-bound whole-question ladders after reading all 22 original question crops. Codex root independently reviewed all 45 hint texts; these are not separate ladders for each of the 76 printed subparts.
- Preserve all existing hint content. Pin source and review hashes, regenerate the seed, and require full coverage, privacy and exact-PDF runtime checks. No external model call or live database write is part of this repair.
- Candidate only: merge, seed deployment and publication are handled separately. See [source review and scope](ramzi-curated-hints-20261030.md#grade-8-t67-source-bound-repair--13-november-2026).

## 2026-11-09 — Grade 8 topic 67: question mapping, Ramzi and the teacher tool

- Whole-question manifests for the three topic 67 PDFs (5 questions each, part letters listed), built only from the printed "שאלה N" headings, the fixed header and footer and the ink between headings. Questions that continue onto the next page keep both crops. Every crop and every answer rectangle was reviewed visually on the original pages.
- The topic now has Noam prefix G8-T67: its levels open in the worksheet viewer with Noam AI help, and the learning identities (g8-t67-a/b/c) are unchanged.
- Teacher tool: the three sheets join the picker with answer maps for the final-answers page (no missing answers). The teacher catalog changed only for topic 67; the previews add exactly these three sheets.
- The temporary exceptions from the first publication (catalog audit MANIFEST_PENDING and the teacher picker skip) are removed.

## 2026-11-09 — Grade 8 statistics: collecting and reading data, frequency and relative frequency

- New grade 8 catalog topic 67, first in the data, statistics and probability group: three levels (רמה א׳, רמה ב׳, רמת מצוינות) from Noam's PDFs, each ending with a final-answers page.
- New landing page `/statistics-data-frequency-grade-8`, written from the PDFs: explanation, worked example, common mistakes, a self-check with a hidden answer, five FAQ items and FAQ/LearningResource JSON-LD. Linked from the grade 8 hub and the catalog card; listed in the pages sitemap.
- The topic has no Noam prefix yet, so its levels open the PDFs directly and Ramzi/Noam AI hints are not offered. Manifests and hints are a separate step.
- The landing card mounts the statistics film (`public/loops/statistics-frequency.html`, about 96 s). It autoplays on load with no audio and no loop. The only control is a compact pause/resume button on the picture. On a phone the film uses the page width; the text keeps its gutter. The narrated mp3 stays in the repo and is not requested. Stop Animations still pauses it. The frequency table shows stacked fractions instead of `8/20`, per the slash-fraction rule.

## 2026-11-08 — Four renewed grade 1 topics

- Prepare 12 new PDFs across patterns and sequences, the hundred chart, word problems, and length comparison, retaining every previous edition.
- Bind 96 activities and 416 subparts to measured PDF fragments, answer maps and editable RTL Word sources. All 12 remote PDFs match the reviewed local bytes.
- Keep each item's declared writing lines together in Word; preserve all 869 lines, table content, mathematics and legacy output.
- Elementary students use PDFs. No database migration, hint import or elementary Noam AI activation is included.
- Review scope and pagination limits: [grade 1 batch evidence](elementary-grade1-four-topics-20261108.md). This entry describes a candidate pending specific PR merge and publication approval.

## 2026-11-07 — Teacher workflow usability

- Place the introduction before the four-step wizard; keep navigation and unique question/subsection counts at the bottom. Choose level once in setup, with an explicit return link from selection.
- Balance default AI selections across source-position roles and disclose retained model picks versus local additions with per-question reasons. Explicit teacher instructions remain authoritative.
- Open phone question crops at readable width with local horizontal scrolling and a fit-to-width control.
- Add student output options: level labels hidden by default and optional answer appendix, consistently in composed print and editable Word. Original marked PDFs retain embedded headings.
- Validation results and preview are recorded in the pull request; no new worksheet content or Kahoot functionality.

## 2026-11-03 — Ramzi phone send focus

- A first tap on Send could blur the focused message field, move the phone composer and lose the click. The primary pointer-down now keeps textarea focus until the ordinary click; it does not submit or synthesize a click.
- Desktop pointer behavior, keyboard/Enter activation and disabled controls retain their existing behavior. Prepared Supabase hints, Flash routing and reCAPTCHA are unchanged.
- Regression tests cover a moving button after blur, one submission per click, pointer cancellation, non-primary/disabled/desktop behavior, keyboard composition and empty messages.

# Worksheet tracker

## Selected final answers in teacher printing — 2026-11-03

- Print verified whole-answer rectangles only for selected questions, retaining all printed subparts and source formulas. Do not append complete answer sections or use unreliable text overlays.
- Keep source/topic/level headings with their first answer, preserve font scale for narrow columns, and split long answers only at verified source boundaries.
- Missing original answers are explicitly identified and block incomplete output; they are not silently replaced with unrelated answers. Original worksheet PDFs and question content remain unchanged.
- Validation and content-gap limits: [teacher-selected-answers-20261103.md](teacher-selected-answers-20261103.md).

## Ramzi additional-question latency — 2026-11-03

- Additional student questions now use one protected solver request with the selected original crop when image reading is needed. The submitted attachment snapshot stays bound to that turn; changing the source or expiring the operation prevents a late request. No separate image-analysis request precedes the answer.
- The existing verified native-source route also recognizes a narrowly defined, self-contained substitution exercise whose expression and variable value are printed in the selected part. Source identity, native SHA and selected-part checks remain mandatory; other text tasks do not gain a blanket exemption from image reading.
- The companion backend change accepts a validated image only for additional questions and uses Flash for its answer. Origin checks, reCAPTCHA, source validation, spending controls and geometry-only drawing rules remain required.
- The three prepared hints continue to load from Supabase. Hint content, catalog/source mappings, final answers and PDF files are unchanged. Validation and live timings are recorded with the release artifacts; no paid model review is part of this change.

## Separate AI guidance from printed instructions — 2026-11-03

- Added two optional fields in the existing purpose step: AI guidance (400 characters, not printed) and student instructions (600 characters, printed in full). The existing `teacher-note` value retains its printed role; it is never copied into the new AI field.
- AI selection, its cache and pending-request validation use only the AI guidance. Student instructions feed the review, preview and both printed formats. Editing printed instructions invalidates the prepared output; editing AI guidance preserves the existing manually selected worksheet.
- Ordinary companion requests also send only the AI guidance, in both served and legacy clients, with no fallback to printed instructions.
- Planning minutes received from the companion prefill the AI guidance only, without overwriting existing guidance or printed instructions. Both fields persist across wizard navigation.
- The shared worksheet retains final answers; no new step, storage or server contract was introduced.

## Teacher review summary before printing — 2026-11-02

- Added Noam's approved textual summary inside the existing fourth step, above the worksheet preview: actual source grade/topic/levels, complete-question and explicit-subpart counts, section kinds, goal/style and the full note that will print.
- The summary consumes the same resolved, context-scoped saved/current questions as printing, preserving section order and excluding current questions already saved. Standalone questions count as whole questions without invented subparts; repeated source regions do not inflate subpart counts.
- Three shortcuts return to settings, purpose/note or question selection without resetting work. Leaving the result invalidates its rendering; returning rebuilds the summary. A companion goal change also invalidates the summary even when manual selections stay the same. Missing answers keep the selection summary available for editing while printing remains blocked.
- The summary is excluded from the worksheet itself. No new wizard step, note fields, source content, AI-selection rules or output copies were added; the shared worksheet retains final answers.

## Teacher topic search — 2026-11-02

- Added Noam's approved topic-name search inside the existing setup step. Typing filters the current grade's topics; the full-list button and native-list fallback remain available.
- The existing topic select stays authoritative. Typing, keyboard exploration and leaving the field do not change the topic, URL, selected questions or prepared worksheet. Only an explicit result choice invokes the existing scope-change confirmation.
- Search resets to the committed topic after cancellation, follows grade/prefill updates and closes when leaving setup. Keyboard navigation keeps focus on the named combobox, with result count and no-match feedback.
- The enhancement loads independently; if it cannot load, the native topic selector remains usable. AI selection, source PDFs, final answers and print generation are unchanged.

## Four-step teacher wizard — 2026-11-02

- Implemented Noam's approved grouping: setup (grade/topic/level), purpose (scenario/style/note), question selection/page building, and preview/print. Each screen shows its name and `שלב N מתוך 4`.
- Keyboard focus moves to the current heading, associated with the step counter. Same-step rendering keeps focus in place. The header adapts to narrow screens, and asynchronous print preparation no longer scrolls the step counter out of view.
- Back/Next preserves existing selections, saved sections, level, scenario, style and note. The same level control moves between setup and picking. Add-topic returns to setup and focuses the topic selector; existing deep links still open selection at step 3.
- This groups existing controls only. AI selection, source PDFs and print generation remain unchanged; the shared worksheet still includes final answers. Other Manus proposals remain separate decisions.

## Remove the combined-level button — 2026-11-02

- At Noam's request, removed `כל הרמות יחד` from the site and demo level selector; a, b and excellence remain. Topics without graded choices show their explanatory text without a disabled radio group.
- Existing explicit all-level links and ungraded source filtering remain compatible. No AI selection, source content or print behavior changes. The existing accessible-selector check now verifies the three actual controls.

## Teacher selection and print integrity — 2026-11-02

- Noam approved PR #357 for merge/publication after correcting the UI wording to `קטע ממבחן`. The label, help text, messages and demo are synchronized, and the affected module cache versions are refreshed.

- Catalog and topic loading now expose loading/error/retry states, preserve valid scope and saved sections, and bind controls only once across retries. Class/topic/level changes and AI replacements request confirmation before discarding selected work; invalid external handoffs leave the page intact.
- The student and teacher use the same worksheet with final answers at the end. Marked source output now appends answers and includes the source pages required by continuation rows/stems. Marks retain their original page coordinates. Missing answer coverage without verified full-page metadata blocks printing with a persistent visible message; it never fabricates an answer key.
- Print preparation renders off-screen and commits complete exercise/answer canvases together. Selection changes invalidate pending renders, and failures cannot leave a partial or stale worksheet printable. Existing full-page answer geometry, whole-question crops and question/diagram grouping remain intact.
- Server candidate descriptions come from the authoritative question index. Foreign, ambiguous, duplicate, non-anchor, malformed or empty explicit candidate lists fail before model invocation. Explicit `one` scope remains exact. Existing counts, level coverage, correction/recovery limits, CAPTCHA and telemetry privacy are preserved.
- Wizard transitions and modal closure restore keyboard focus; identical AI outcome messages no longer announce twice. Source/demo JavaScript stays synchronized. No four-stage redesign, topic search, new review screen, split note fields, spiral feature, evaluation product or drafts are included.
- Validation evidence and remaining baseline type-check failures are recorded in `docs/teacher-integrity-validation-2026-11-02.md`. No live model call, merge or production publication is part of this change.

## Shared Google SDK lifecycle — 2026-11-01

The authorized teacher verification investigation found that client cleanup could delete Google's page-global API and client registry after an installed SDK's ready or execute failure. Cleanup now retains that SDK for a later fresh verification or explicit human widget. Host fallback remains available only for a script failure before SDK installation. Ready, execute and queue waits remain bounded; expired callbacks cannot submit tokens. Verification thresholds, action/hostname checks, model selection and challenge nonce rules are unchanged.

Both SDK copies and their teacher, companion and viewer loaders use matching cache versions. Each viewer differs from baseline 41ad576e by exactly two cache query strings (SDK and companion); its content, prepared hints and visual behavior remain intact. Offline actual-loader regressions cover timeout followed by human verification, late callbacks, repeated readiness timeouts and legitimate script-load fallback. The earlier live Google exception and duplicate secondary scripts make SDK replacement a plausible contributor to the blank challenge, but do not establish its cause. This fix still needs release validation and a separately authorized human check; it does not claim a solved live CAPTCHA or new AI success.

## Teacher Google browser verification recovery — 2026-10-31

The authorized diagnostic returned HTTP 403 with `BOT_VERIFICATION_FAILED` and Google's sole `browser-error` code, without a score, hostname or action. That failed proof still cannot reach the model or open the human challenge. The client now obtains one fresh v3 token and submits it for complete server verification after this exact response. Browser-error recovery and the existing transport recovery share one automatic retry budget; a second failure is terminal. Other security responses, malformed assessments and v2 redemption never acquire this retry. Google documents browser errors as execute failures that may involve network problems; the specific cause of the observed failure remains unknown.

Teacher requests supply a current-context guard before verification and again before submission, so a changed topic or manual selection cannot trigger a stale recovery request. An aborted request likewise cannot start another token or submit a pending fresh token. A repeated browser error explains the Google communication failure in Hebrew and preserves manual choices, with no local selection presented as AI. Backend thresholds, hostname and action checks, rate limits, challenge eligibility and nonce consumption are unchanged. The shared SDK and its strict consumers receive matching cache versions; worksheet data and the URL helper remain unchanged.

Validation uses mocked network and model responses only: 139 SDK/client tests and 165 teacher, security, print and URL tests passed with zero skips. The 21 new SDK cases exercise both deployed variants and the real client/server guard path, including a denied first token, a fresh successful second token, two rate checks and one model call. Sixteen independent adversarial checks passed, covering exact eligibility, the shared two-attempt limit, stale/throwing/aborted contexts, unreadable responses, concurrent requests and terminal v2 failures. Three new teacher regressions cover the actual selection handler's context guard and unchanged manual state after a repeated error. Root SDK tests use an explicit `node --test tests/noam-bot-*.test.cjs` command alongside Astro's separate full suite. Full-suite, preview, release and any separately authorized live diagnostic results are recorded in the release evidence; this source change is not proof of a successful live recovery.

## Teacher wizard scope URL — 2026-10-31

The exhaustive teacher-page audit found that changing the selected level left `level=all` in the address. The wizard now replaces its current grade, topic and normalized level in the existing history entry, preserving the path, hash, unrelated query parameters and `history.state`. Repeated rendering does not write history again. Level-only changes retain an existing handoff pick and lesson duration; moving to another grade or topic removes the old pick so a shared source PDF cannot restore a previous context's selection. Current selections and saved sections are not serialized into the URL.

A valid scope-only link now reloads the selected grade, topic and level with an empty selection. Existing selected-question handoffs keep their identifier filtering and selection behavior. Single-source topics normalize to all, and additional excellence sources remain under public level c. URL updates run after normalization and read current state, including when older source loads finish later. An unavailable History API does not interrupt manual selection. Only the teacher module and wizard helper cache keys change; AI requests, bot SDK versions and reCAPTCHA protections remain unchanged.

Validation: 182 targeted URL, teacher selection, preview, routing and print tests passed with zero failures or skips. Fifteen new regressions exercise actual startup, prefill, level and grade handlers, history preservation, manual reconciliation, scope-only reload and reversed asynchronous load completion. Six independent offline checks passed, covering all 1,281 catalog scopes, 31 cross-grade shared PDFs and all 11 single-source topics. These are offline tests, not new live AI requests. Full-suite, build, preview and release results are recorded separately after integration.

## Teacher Google verification error visibility — 2026-10-30

Follow-up to published PR 303 (`6f7f39a6`). Noam added the separate v2 checkbox key pair, the environment was synchronized without exposing values, and the unchanged approved code was published again. Live configuration now advertises v2 while preserving v3 enforcement. One real teacher request reached the intended `BOT_STEP_UP_REQUIRED` response; the Google widget then failed before any human token or second protected request. Manual selection stayed intact. Its underlying Google configuration or loading error is not yet identified.

A provider loading failure was incorrectly labeled as a security rejection, and cleanup immediately removed Google's own error surface. The follow-up keeps that failed widget visible with an accurate Hebrew message and an explicit close action. Its model promise is already rejected; later callbacks cannot submit a token. Closing it or starting another explicit protected action disposes only the owned failed widget and releases its SDK lease. Background preparation preserves the error, and no automatic retry is added. Backend checks, key/domain validation and rate limits are unchanged.

Production data verification is complete: 933 of 933 unique sheet files match source, including all 736 resumed files at a minimum three-second start interval with no additional throttling. Offline contracts using archived live data pass all 3,843 count plans across 1,281 actual UI scopes and all 38,624 whole-question manual expansions. These are not real AI successes. The exhaustive browser audit continues separately; final tests, preview, PR, release and human-verification outcomes belong in the follow-up evidence report.

## Teacher human verification recovery — 2026-10-30

Follow-up to published PR 297 on live baseline `64933173`: preserve the teacher’s manual selection when AI verification fails, and offer an explicit human reCAPTCHA v2 checkbox step only after an otherwise valid v3 assessment is rejected solely for its low score. The existing v3 threshold, action, hostname, origin and rate checks stay enabled. A fresh v2 success must match a short-lived, signed request ticket and consume an insert-only persistent nonce before any model call; a missing configuration, expired challenge, changed selection or failed verification stays closed.

The new optional Wix secrets are `NOAM_RECAPTCHA_V2_SITE_KEY` and `NOAM_RECAPTCHA_V2_SECRET_KEY`. They require a separately registered v2 checkbox key pair. They are not configured at this source revision, so human recovery and a new live AI success are still blocked. No secret values are recorded here. Existing verified model plans for five, ten and fifteen questions remain context-bound, and cancellation never silently substitutes local choices.

The fresh production resource audit resumes the remaining 736 of 933 unique question files with one request at least every three seconds, halting on throttling or a mismatch. The catalog exposes 1,281 actual teacher UI scopes across all nine grades and 330 topics (c2 folds into c; single-level topics expose all). Source and client contract checks are recorded separately from actual live browser and model checks. Integrated the current live baseline `562ff839` (including PRs 299 and 301). Full validation on integrated code `b9da4ac3`: 1,564 tests passed, zero failures, cancellations or skips; the five drawing tests ran separately with a 2 GiB heap cap. Build and slash-fraction checks passed. Hosted Wix preview served byte-identical changed assets, rendered all 72 questions in G1-T1, preserved manual selection and fit a 390 px phone without horizontal overflow. Both required checks passed on that code revision. PR 303 and the final resource-audit/release evidence are recorded in the task report; real v2 activation remains unverified until the key pair exists. Noam has explicitly authorized this fix, tests and production publication; missing external configuration is not a request for renewed publication approval.

## Baseline validation repairs — 2026-10-30

Follow-up to published PR 295 (`90e5d372`), integrated with concurrent PR 293 on current live baseline `4e613d9a`: repair all eleven remaining test failures without changing production content, teacher selection, reCAPTCHA or the geometry-only drawing policy. The live blog checks now read the current Astro cards and canonical blog sitemap; the SEO review retains its original independently recorded 390-row scope; viewer harnesses load the actual drawing policy and retain a complete script fingerprint with reviewed commit provenance; browser fixtures find installed macOS Chrome and wait for actual UI completion.

The original 73-row loop source map is restored as a hash-checked test fixture, with the single previously approved PR 97 symbolic L14 amendment recorded separately. Its parity test now runs without a skip. Blog assertions share one live snapshot per path, and a rate-limited response is retried at most once only after valid server-provided Retry-After guidance.

Validation: full `npm test` passed 1,501 tests (1,492 unit, five isolated drawing-hint, four live SSR), with zero failures, cancellations or skips. Drawing tests use a separate process and 2 GiB heap cap; peak aggregate RSS was 655 MiB. Bot client and loader regression passed 70 tests. Build and slash-fraction guard passed. The production source and public assets are unchanged from PR 295. Noam explicitly authorized the fixes, full tests and publication in the active conversation; final preview, PR and release evidence are recorded in the release report.

## Teacher AI verified plans — 2026-10-30

Follow-up on current live baseline `b8f97327`: share and prepare the reCAPTCHA SDK once per page, without creating a token or making a model request during preparation. Each protected request still gets a fresh token; score threshold, action, hostname, origin and rate checks remain unchanged, and a rejected verification never reaches the model.

One verified teacher request asks the model for explicit independent sets of five, ten and fifteen whole questions. Only exact, complete, unique model choices are kept in page memory. The next count button uses its corresponding prepared model set. Changing grade, topic, level, lesson goal, style, note, source, available question parts or saved sections requires a fresh verified request. Manual changes made while AI is running remain intact. Invalid or locally completed plans are never represented as model plans.

Validation: the new model-plan contract covers 3,882 plans across all 1,294 actual grade/topic/level scopes, including elementary, numeric identifiers, c2 and short catalogs. Backend targeted tests: 66 passed. Frontend and print targeted tests: 101 passed. Full bounded suite: 1,452 passed, 11 failed, one skipped; the 11 failures match the prior baseline. Drawing-hint tests ran separately with a 2 GiB heap cap and passed all five. The final shared-client and cached-loader integration passed all 70 tests; teacher and companion checks passed all 242 tests. Hosted preview and real-model production verification are recorded in the release evidence. No Qwen or DeepSeek code review was run; no CAPTCHA guard was weakened.

Publication: Noam explicitly approved this fix, additional tests and production publication in the active conversation. Preview and production checks are pending at this source revision; the final release report will state their actual results.

## Teacher question picker — 2026-10-30

Scope: all 933 unique source PDFs in the current live-branch catalog, represented by 964 grade/topic/level entries across grades 1–9 and 330 topics, including 507 elementary PDFs. The teacher picker exposes 18,794 original whole questions, manual selection and AI selection of 5, 10 or 15 questions in every grade. Elementary geometry retains original cards, two-column questions, shared source context and the answer section. Numeric-only and additional-excellence identifiers are valid; all available questions reach the model; model choices and local fallback are reported separately. When fewer questions are available, the picker states the available count.

The archived kite excellence source `7adbcdb3bb5c49d1b9e3c38ea74a1285` retains its corrected physical labels: 20 questions and 71 unique subparts, including starred questions 14, 16 and 20. The newer active catalog and original PDFs are preserved. Shared source PDFs retain the requested grade/topic in links and saved print sections. No new drawing hints are introduced.

Integration: the original `38eb5a39` feature was ported by `a4225f62` in PR 283; its behavior is retained alongside the newer teacher flow. Live baseline `5ad70953` was merged into this task branch without reverting its elementary routes, updated catalog or shared-source routing.

Validation: 183 teacher tests passed, including 3,882 simulated model selections across 1,294 grade/topic/level scopes. Browser checks rendered all 348 questions in representative topics across all nine grades and verified manual selection, phone layout and shared-source print labels. The final elementary native-text audit covered 405 PDFs and 8,307 crops with no text clipping or missing content. Full suite: 1,416 passed, 11 failed, 1 skipped; all 11 failures match the previously checked baseline. The drawing-hint test ran separately with a 2 GiB heap limit and 3 GiB process-group watchdog and passed all five tests. Build and visible slash-fraction checks passed; the finalized build has 2,791 static files.

Publication status: PR 292 merged as `ff46c2697c2b7eeecf89989d1a585532eb3e3461` and was published through the approved release script on 2026-10-30. Live checks confirmed the full-question display, manual selection and grade routing. The first model selection returned five real AI choices; subsequent requests for ten and fifteen were rejected by reCAPTCHA with score 0.3 and correctly labeled as local fallback. The follow-up below addresses repeated requests without weakening the guard.

One row per grade and topic in `headless/astro-poc/src/data/catalog.v1.json` on `headless/astro-poc-baseline` (`3911160f`). That file is generated from `index.html`. Level names are the catalog labels.

Columns: grade, topic, levels present, author, reviewed, live, PR.

- Author is `unknown` for every row. No per-topic author was found in merged PR text.
- Live is `unknown` for every row. These PRs say `wix release` was not run, and this check did not verify `noamdoronmath.co.il`.
- Reviewed `yes` means the current PDF id is still the reviewed replacement from #98 (grade 9), #99 (grade 8), or #100 (grade 7).
- Reviewed `no (#104...)` means the current PDF id was written by #104, which skipped Qwen and DeepSeek review.
- #88 replaced specific grade 3 and grade 6 media ids (round 6). That PR does not say those sheets were reviewed, so those levels stay `unknown` and the PR is listed on that level only.
- #100 names three levels that failed review and were not changed: G7-T02 c, G7-T04 b, G7-T11 c. Other levels left off the replacement lists are `unknown`, not failed.
- `noamd-collab/noam-agent-hub` was not readable (repository not found with this token). Nothing from that repo is in this table.
- Topics named in the staging stub as pending (G7-T28, G7-T47, G7-T48, G8-T11, G8-T26, G8-T29, G8-T37, G8-T49, G8-T35, G9-T17, G9-T32) are filled only from the catalog and the PRs above. The stub's author and pending status were not copied.

| Grade | Topic | Levels | Author | Reviewed | Live | PR |
|---|---|---|---|---|---|---|
| כיתה א׳ | מונים בלי לפספס (id 1) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | קוראים כותבים ומייצגים עד 100 (id 2) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | סדר שכנים והשוואה (id 3) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | מרכיבים ומפרקים עד 10 (id 4) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | חיבור בתחום 10 (id 5) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | חיסור בתחום 10 (id 6) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | בונים 20 דרך 10 (id 7) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | חיבור בתחום 20 (id 8) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | חיסור בתחום 20 (id 9) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | שוויון נעלם והשוואת תרגילים (id 10) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | דפוסים וסדרות (id 11) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | חוקרים את לוח המאה (id 12) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | שרשראות ופירמידות מספרים (id 13) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | בעיות מילוליות בציור ובמספר (id 14) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | מודדים ומשווים אורך (id 15) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | קבוצות שוות וחיבור חוזר (id 16) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | מצולעים (id 17) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | ריבוע ומלבן (id 18) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | מרכיבים ומפרקים (id 19) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | שעה שלמה (id 20) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | נתונים (id 21) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | בעיות מילוליות פשוטות (id 22) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה א׳ | הרכבה ופירוק (id 23) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | חוזרים להרכבות 10 ו 20 (id 1) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | עשרות ויחידות בתחום 100 (id 2) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | סדר השוואה וישר מספרים (id 3) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | מוסיפים עשרות ומפרקים מספרים (id 4) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | חיבור דו ספרתי ללא המרה (id 5) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | חיבור דו ספרתי עם המרה (id 6) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | חיסור דו ספרתי ללא פריטה (id 7) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | חיסור דו ספרתי עם פריטה (id 8) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | אסטרטגיות חישוב אומדן ופיצוי (id 9) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | שוויון ומספר חסר (id 10) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | בעיות מילוליות וכסף (id 11) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | קוראים טבלה ודיאגרמת עמודות (id 12) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | מאות עשרות ויחידות (id 13) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | ממיינים ומשווים מספרים עד 1000 (id 14) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | מספרים עד 1000 (id 15) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | כפל קבוצות שוות ומערכים (id 16) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | חילוק להכלה (id 17) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | חילוק לחלקים שווים (id 18) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | משפחת כפל וחילוק (id 19) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | פי בקבוצות שוות (id 20) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | זוגי אי זוגי וסדרות א (id 21) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | זוגי אי זוגי וסדרות ב (id 22) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | מדידת אורך (id 23) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | בעיות מילוליות וכסף פשוט (id 24) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | שעון ומשך זמן (id 25) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | חצי ורבע (id 26) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | צורות וגופים לא אותו דבר (id 28) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | סימטרייה שיקופית אינטואיטיבית (id 29) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ב׳ | סיכום מספרים פעולות וייצוגים (id 30) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | ערך מקום (id 1) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | שכנים וישר מספרים (id 2) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | סדרות ואיתור טעות (id 3) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | אל הרבבה (id 4) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | אומדן באמצעות מספרים קרובים (id 5) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | חיבור בטור עם המרה (id 6) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | חיסור בטור עם פריטה (id 7) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | #88 (c) |
| כיתה ג׳ | בעיות מילוליות (id 8) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | #88 |
| כיתה ג׳ | כפל עובדות ומבנים (id 9) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | חילוק והקשר ההפוך לכפל (id 10) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | שברי יחידה וחלק משלם (id 11) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | זווית וסוגי זוויות (id 12) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | קווים וזוויות בצורות מוכרות (id 13) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | מצולעים צלעות וקודקודים (id 14) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | היקף מצולעים (id 15) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | מיון משולשים (id 16) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | מרובעים לפי תכונות (id 17) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | צורות על רשת בנייה ופירוק (id 18) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | מדידות זמן ומשקל (id 19) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | #88 |
| כיתה ג׳ | קוראים דיאגרמה (id 20) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | #88 |
| כיתה ג׳ | חילוק ובדיקה בכפל (id 21) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | מדידות אורך סמ ומטר (id 22) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | בונים ומפרקים צורות (id 23) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ג׳ | אוספים נתונים (id 24) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | #88 |
| כיתה ג׳ | כסף (id 25) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | מספרים עד מיליון קריאה ופירוק (id 1) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | סדר שכנים ועיגול בתחום המיליון (id 2) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | חיבור רב ספרתי בטור (id 3) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | חיסור רב ספרתי בטור (id 4) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | אומדן ובעיות חיבור וחיסור כולל כסף (id 5) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | חוקי פעולות וכפל בעשרות שלמות (id 6) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | סדר פעולות חשבון (id 7) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | חוק הפילוג ומכפלות חלקיות (id 8) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | כפל רב ספרתי (id 9) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | חילוק ארוך ושארית (id 10) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | שבר ייצוגים ושמות שקולים (id 11) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | שברים על ישר והשוואה (id 12) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | שברים שקולים ייצוגים השוואה וישר מספרים (id 13) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | התחלקות וגורמים (id 14) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | מספרים ראשוניים ופריקים (id 15) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | מקבילים ומאונכים בצורות (id 16) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | מצולעים ואלכסונים (id 17) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | מלבנים ריבועים ויחסי הכלה (id 18) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | סוגי זוויות (id 19) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | מיון משולשים (id 20) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | יחידות אורך והמרות (id 21) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | שטח והיקף של מלבן וריבוע (id 22) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | שטח והיקף של צורות מורכבות (id 23) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | זמן ומשקל המרות ויישום (id 24) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | דיאגרמות ומסקנות (id 25) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | סימטריה שיקופית וסיבובית (id 26) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | זוויות וקווים במישור (id 27) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | משולשים מיון ובנייה (id 28) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | מרובעים תכונות מיון והכלה (id 29) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ד׳ | דף סיכום אינטגרטיבי לכיתה ד (id 31) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | תובנה מספרית כפל וחילוק בעשרות ומאות (id 1) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | מספרים גדולים ערך מקום עיגול ואומדן (id 2) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | כפל רב ספרתי ובדיקת סבירות (id 3) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | חילוק מאונך ושארית (id 4) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | גורמים ראשוניים ופריקים (id 5) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | סדר פעולות תכנון ולא רק ביצוע (id 6) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | חזרה על משמעות השבר וייצוגיו (id 7) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | שברים על ישר והשוואה (id 8) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | הרחבה וצמצום שברים שקולים (id 9) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | מכנה משותף בחירה יעילה (id 10) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | חיבור וחיסור שברים במכנים שונים (id 11) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | חלק מכמות (id 12) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | שברים גדולים מ 1 ומספרים מעורבים (id 13) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | חיבור וחיסור מספרים מעורבים (id 14) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | השלמת שברים ופעולות הפוכות (id 15) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | קריאת טבלאות וחישוב נתונים (id 16) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | קריאת גרפים והשוואת נתונים (id 17) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | משפחת המרובעים ויחסי הכלה (id 18) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | תכונות ואלכסונים במרובעים (id 19) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | בניית צורות ומיון לפי תכונות (id 20) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | המרות יחידות ומדידת משקל (id 21) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | היקף יחידות וקווים מקבילים מאונכים (id 22) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | גובה במשולש חד זווית וישר זווית (id 23) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | גובה במשולש קהה ובמקבילית (id 24) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | שטח והיקף של מלבנים וריבועים (id 25) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | שטח צורה מורכבת פירוק והרכבה (id 26) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | שטח מקבילית והקשר למלבן (id 27) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | מספרים עשרוניים ערך מקום וייצוגים (id 28) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | משווים שברים ומספרים עשרוניים (id 29) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | חיבור וחיסור מספרים עשרוניים ואומדן (id 30) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | שטח משולש בסיס וגובה (id 31) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | נעלמים ומשוואות בשברים (id 32) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | ממוצע וחקר נתונים (id 33) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | שכיחות סיכוי וזמן מתוך נתונים (id 34) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ה׳ | שיקוף סיבוב והזזה (id 35) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | כפל שבר במספר שלם (id 1) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | כפל כחלק מכמות ושטח (id 2) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | כפל שבר בשבר (id 3) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | כפל מספרים מעורבים (id 4) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | כפל שברים יישום ובקרה (id 5) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | משמעות חילוק שברים (id 6) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | אלגוריתם חילוק שברים והופכי (id 7) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | כפל וחילוק שברים בחירת פעולה (id 8) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | כפל מספרים עשרוניים (id 9) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | חילוק מספרים עשרוניים (id 10) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | חקר גופים ותכונותיהם (id 11) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | תיבות ופריסות מעבר בין דו ממד לתלת ממד (id 12) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | שטח פנים של תיבה (id 13) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | נפח תיבה ומבנים (id 14) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | קיבול סמק ליטר ומק (id 15) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | מרובעים ויחסי הכלה חזרה מנומקת (id 16) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | דף סיכום מדידות גאומטריה ופתרון רב שלבי (id 17) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | שבר עשרוני ואחוז שלושה ייצוגים לאותו מספר (id 18) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | אחוז כחלק מכמות (id 19) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | מציאת השלם ויישומי אחוזים (id 20) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | יחס משמעות ייצוג ויחסים שקולים (id 21) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | #88 (c) |
| כיתה ו׳ | קנה מידה במפות ובשרטוטים (id 22) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | מספרים ופעולות סדר אומדן ובדיקת סבירות (id 23) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | #88 |
| כיתה ו׳ | אוספים ומייצגים נתונים (id 24) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | #88 |
| כיתה ו׳ | משווים קבוצות ומנסחים מסקנות זהירות (id 25) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | #88 |
| כיתה ו׳ | שינוי ממדים מה קורה להיקף לשטח ולנפח (id 26) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ו׳ | חוקיות ופתרון בעיות רב שלביות (id 27) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ז׳ | מספרים מכוונים — ישר המספרים וערך מוחלט (G7-T01) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | חיבור וחיסור מספרים מכוונים (G7-T02) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | a yes (#100); b yes (#100); c failed review, not changed (#100) | unknown | #100 |
| כיתה ז׳ | כפל מספרים מכוונים (G7-T03) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | חילוק מספרים מכוונים (G7-T04) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | a yes (#100); b failed review, not changed (#100); c yes (#100) | unknown | #100 |
| כיתה ז׳ | סדר פעולות החשבון במספרים מכוונים (G7-T05) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | חזקות עם מעריך טבעי (G7-T06) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | שורש ריבועי (G7-T07) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | מערכת צירים — היכרות וקנה מידה (G7-T08) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | הרחבת מערכת הצירים חלק 1 (G7-T09) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | הרחבת מערכת הצירים חלק 2 — יישום והעמקה (G7-T10) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | זוויות חלק 1 — היכרות, סימון ומדידה (G7-T11) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | a yes (#100); b yes (#100); c failed review, not changed (#100) | unknown | #100 |
| כיתה ז׳ | זוויות חלק 2 — יחסים ופעולות (G7-T12) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | זוויות — דף חזרה מסכם (G7-T13) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | סכום הזוויות במשולש ובמרובע (G7-T14) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | משולשים מיוחדים (G7-T15) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | משולש שווה־צלעות — העמקה ורשות (G7-T16) | העמקה ורשות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | מצולעים חופפים וטרנספורמציות (G7-T17) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | שטח מלבן וריבוע — העמקה (G7-T18) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | שטח משולש — העמקה (G7-T19) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | תיבה וקובייה (G7-T20) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | חוקיות (G7-T21) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | משתנים וביטויים אלגבריים — שפה ומידול (G7-T22) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | הצבה בביטויים אלגבריים (G7-T23) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | איסוף וקריאת מידע (G7-T24) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ז׳ | שכיחות (G7-T25) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ז׳ | שכיחות יחסית חלק 1 — היכרות (G7-T26) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ז׳ | שכיחות יחסית חלק 2 — ניסויים ויציבות (G7-T27) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ז׳ | הסתברות — היכרות (G7-T28) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ז׳ | שוויון ביטויים חלק 1 — כינוס ופילוג (G7-T29) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | שוויון ביטויים חלק 2 — גורם משותף ומינוס לפני סוגריים (G7-T30) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | a unknown; b yes (#100); c yes (#100) | unknown | #100 (b,c) |
| כיתה ז׳ | נקודות על גרף ברביע הראשון (G7-T31) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | מהו פתרון של משוואה (G7-T32) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | a yes (#100); b yes (#100); c unknown | unknown | #100 (a,b) |
| כיתה ז׳ | משוואות ופתרונן חלק 1 — מבוא (G7-T33) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | a unknown; b yes (#100); c yes (#100) | unknown | #100 (b,c) |
| כיתה ז׳ | משוואות חד־שלביות (G7-T34) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | משוואות דו־שלביות (G7-T35) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | מפשטים ואז פותרים (G7-T36) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | משוואות ופתרונן חלק 2 — סוגריים ושקילות (G7-T37) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | סוגריים וחוק הפילוג (G7-T38) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | הנעלם בשני האגפים (G7-T39) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | שלושה ייצוגים לפתרון משוואה (G7-T40) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | שאלות מילוליות באמצעות משוואות (G7-T41) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | פיתגורס חלק 1 — היכרות וחישוב (G7-T42) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | פיתגורס חלק 2 — שימושים (G7-T43) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | חישובי היקף — צורות מורכבות ואלגברה (G7-T44) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | שטחים ב׳ חלק 1 — מקבילית וטרפז (G7-T45) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | שטחים ב׳ חלק 2 — מצולעים מורכבים (G7-T46) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#100) | unknown | #100 |
| כיתה ז׳ | מנסרה משולשת חלק 1 — מבנה ונפח (G7-T47) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ז׳ | מנסרה משולשת חלק 2 — שטח פנים (G7-T48) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ז׳ | חזרה שנתית (G7-T49) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ז׳ | משימת הערכה 1 (G7-T50) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ח׳ | אבחון קדם־ידע (G8-T01) | דף יחיד — כל הרמות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ח׳ | משוואות ליניאריות (G8-T02) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | a yes (#99); b unknown; c yes (#99) | unknown | #99 (a,c) |
| כיתה ח׳ | מכנים מספריים (G8-T03) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | יחס ופרופורציה (G8-T24) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | קנה מידה (G8-T25) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99. 24.11.2026: נוסח שאלה 1ד במצוינות מבהיר שהיחס הוא ממפה למציאות. |
| כיתה ח׳ | אחוזים — ייצוגים (G8-T20) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | בעיות אחוזים (G8-T21) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | שינוי באחוזים (G8-T22) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | שינויים עוקבים (G8-T23) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | שורש ריבועי (G8-T48) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | פיתגורס (G8-T49) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ח׳ | פיתגורס מורכב (G8-T50) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | גליל — שטח פנים (G8-T52) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | גליל — נפח (G8-T53) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | חרוט (G8-T54) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | ארגון נתונים (G8-T28) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ח׳ | עמודות ופיקטוגרמות (G8-T29) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ח׳ | דיאגרמת עוגה (G8-T30) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | מושג הפונקציה (G8-T11) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ח׳ | סימון פונקציה (G8-T16) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ח׳ | מעבר בין ייצוגים (G8-T12) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ח׳ | טווח הנתונים (G8-T31) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ח׳ | הממוצע (G8-T32) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | החציון (G8-T33) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | בחירת מדד (G8-T34) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ח׳ | אוריינות וביקורת ייצוג (G8-T35) | דף יחיד — כל הרמות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ח׳ | קצב השתנות (G8-T13) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ח׳ | שיפוע וישר y=mx (G8-T14) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ח׳ | פונקציה קווית (G8-T15) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | חיתוך צירים (G8-T17) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ח׳ | משוואת ישר (G8-T18) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ח׳ | ישרים מקבילים לצירים (G8-T19) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ח׳ | תנועה (G8-T10) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ח׳ | אבחון אמצע שנה (G8-T26) | דף יחיד — כל הרמות | unknown | unknown | unknown | unknown |
| כיתה ח׳ | גישור ותיקון פערים (G8-T27) | דף יחיד — כל הרמות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ח׳ | חפיפת משולשים (G8-T38) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | a yes (#99); b yes (#99); c unknown | unknown | #99 (a,b) |
| כיתה ח׳ | משפטי חפיפה (G8-T39) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | a unknown; b yes (#99); c yes (#99) | unknown | #99 (b,c) |
| כיתה ח׳ | הוכחה גאומטרית (G8-T40) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | זווית חיצונית (G8-T41) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | a yes (#99); b yes (#99); c unknown | unknown | #99 (a,b) |
| כיתה ח׳ | משולש שווה שוקיים (G8-T42) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | הוכחה — שווה שוקיים (G8-T43) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | התיכון במשולש (G8-T44) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | דמיון משולשים (G8-T45) | רמה א׳, רמה ב׳, רמת מצוינות, מצוינות 2 | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | הוכחת דמיון (G8-T46) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | יחס שטחים (G8-T47) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | מילוליות — בחירת נעלמים (G8-T09) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | מערכות — חיתוך גרפי (G8-T06) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | מערכות — פתרון אלגברי (G8-T07) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | מערכות — מידול (G8-T08) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | הסתברות — מרחב תוצאות (G8-T36) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ח׳ | הסתברות — ניסוי והוגנות (G8-T37) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ח׳ | אי־שוויון (G8-T04) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | a unknown; b yes (#99); c yes (#99) | unknown | #99 (b,c) |
| כיתה ח׳ | אי־שוויון גרפי (G8-T05) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | פיתגורס במרחב (G8-T51) | רמה א׳, רמה ב׳, רמת מצוינות, מצוינות 2 | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | שילוב גאומטרי (G8-T55) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | העמקה — בעיות לא שגרתיות (G8-T56) | העמקה | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | העמקה — חקר והכללה (G8-T57) | העמקה | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | חזרה מסכמת (G8-T58) | דף תלמיד | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | הערכה מסכמת (G8-T59) | דף תלמיד | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | אבחון סוף שנה (G8-T60) | דף תלמיד | unknown | yes (#99) | unknown | #99 |
| כיתה ח׳ | אינטרפולציה ואקסטרפולציה (G8-T61) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ח׳ | זוויות בין ישרים מקבילים (G8-T62) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ח׳ | מעגל ועיגול — היקף ושטח (G8-T63) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ח׳ | משימת הערכה 1 (G8-T64) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ח׳ | הוכחות בחפיפת משולשים (G8-T65) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ח׳ | סטטיסטיקה: איסוף מידע, קריאת מידע, שכיחות ושכיחות יחסית (G8-T67) | רמה א׳, רמה ב׳, רמת מצוינות | Noam | yes (#422) | yes (#423) | #422 |
| כיתה ט׳ | חוק הפילוג המורחב (G9-T02) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | פירוק לגורמים (G9-T03) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | צמצום שברים אלגבריים (G9-T04) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | משולש שווה שוקיים (G9-T15) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | הפונקציה הריבועית (G9-T06) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | משוואות ריבועיות ונוסחת השורשים (G9-T31) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | המקבילית (G9-T17) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | אי־שוויונות ריבועיים ומערכות משוואות (G9-T07) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | סטטיסטיקה (G9-T10) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | הסתברות (G9-T11) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | המלבן (G9-T18) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | קדם אנליזה — מפונקציות לגרפים ובחזרה (G9-T12) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | המעוין (G9-T19) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | a yes (#98); b unknown; c yes (#98) | unknown | #98 (a,c) |
| כיתה ט׳ | הריבוע (G9-T20) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | גיאומטריה אנליטית (G9-T08) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | חוקי חזקות (G9-T01) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | שורשים (G9-T05) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | בעיות מילוליות (G9-T09) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | דמיון משולשים (G9-T32) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | מעבר לחטיבה העליונה (G9-T13) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | yes (#98) | unknown | #98 |
| כיתה ט׳ | משולש שווה־צלעות — העמקה ורשות — לכיתה ט׳ (G9-T16) | דף יחיד — כל הרמות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | מצולעים חופפים וטרנספורמציות — לכיתה ט׳ (G9-T21) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | פיתגורס חלק 1 — היכרות וחישוב — לכיתה ט׳ (G9-T22) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | פיתגורס חלק 2 — שימושים — לכיתה ט׳ (G9-T23) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | שטח מלבן וריבוע — העמקה — לכיתה ט׳ (G9-T24) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | שטח משולש — העמקה — לכיתה ט׳ (G9-T25) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | שטחים ב׳ חלק 1 — מקבילית וטרפז — לכיתה ט׳ (G9-T26) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | שטחים ב׳ חלק 2 — מצולעים מורכבים — לכיתה ט׳ (G9-T27) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | מנסרה משולשת חלק 1 — מבנה ונפח — לכיתה ט׳ (G9-T28) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | מנסרה משולשת חלק 2 — שטח פנים — לכיתה ט׳ (G9-T29) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | הרחבת מערכת הצירים חלק 2 — יישום והעמקה — לכיתה ט׳ (G9-T30) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | גיאומטריה חישובית — משולש (G9-T33) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | פונקציה קווית (G9-T34) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | משפט פיתגורס (G9-T35) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | קריאת גרפים (G9-T36) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | משולש ישר זווית 30-60-90 (G9-T37) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | יחסי צלעות וזוויות (G9-T38) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | הטרפז (G9-T39) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |
| כיתה ט׳ | דמיון משולשים — משפט ז.ז וחישובים (G9-T40) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | פירוק לגורמים 1 — הוצאת גורם משותף (G9-T41, parent 2) | גורם משותף · רמה א׳ | unknown | unknown | unknown | unknown |
| כיתה ט׳ | פירוק לגורמים 2 — נוסחאות הכפל המקוצר וטרינום (G9-T42, parent 2) | כפל מקוצר וטרינום · רמה א׳ | unknown | unknown | unknown | unknown |
| כיתה ט׳ | פירוק לגורמים 3 — פירוק מלא, משוואות ושברים אלגבריים (G9-T43, parent 2) | פירוק מלא ומשוואות · רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | דו איבר בריבוע (G9-T44) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | הפרש ריבועים (G9-T45) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | unknown | unknown | unknown |
| כיתה ט׳ | דלתון (G9-T46) | רמה א׳, רמה ב׳, רמת מצוינות | unknown | no (#104, Qwen/DeepSeek skipped) | unknown | #104 |


### 2026-10-31 — בחירת רמות מפורשת והסברים במרחב למורה

- ברירת המחדל היא הרמה הזמינה הראשונה (א׳, ב׳, מצוינות), עם אפשרות מפורשת לשלב את כל הרמות. הבורר נגיש גם לצד השאלות; הכתובת מתעדכנת ונשמרת הבחירה הידנית הרלוונטית.
- בשילוב רמות, הבחירה הראשית וכל תוכנית AI ל־5, 10 או 15 חייבות לייצג כל משפחת רמה שנותרו בה מועמדים. מקור מצוינות נוסף נחשב לאותה רמה. בחירה לא תקינה אינה מוצגת כבחירת AI מוצלחת.
- נוסף מדריך פעולות קצר וסגור כברירת מחדל, תיאורים לכפתורים והסבר מדויק על ניקוד במבחן לעומת דף חזרה. רמות חסרות ונושאים ללא חלוקת רמות מוסברים במפורש.
- שומר על שאלות המקור המלאות, דפי התשובות, ההגנה של reCAPTCHA וכללי השרטוטים. בדיקות קבלה מתועדות בחבילת הגרסה; אין בקשות AI חיות במסגרת התיקון הזה.

### 2026-10-31 — קבלת תוכנית AI תקינה לאותה כמות

- אם הבחירה הראשית אינה תקינה, אפשר לקבל רק תוכנית מפורשת ותקינה שהמודל החזיר באותה תשובה עבור אותה כמות: 5, 10 או 15. כל השאלות חייבות להיות שונות וזמינות, ובשילוב רמות נדרש ייצוג לכל רמה זמינה. אין השלמה מקומית, חיתוך תוכנית אחרת או בקשת מודל נוספת.
- כשל בחיבור למודל או בפענוח תשובתו נשאר מזוהה ככזה; הוא אינו מוצג בטעות כחוסר ברמות. הבחירה הידנית נשמרת. אבחון השרת שומר רק קטגוריות ומונים מוגבלים, ללא תוכן או סודות.
- בדיקות ממוקדות: 77 בדיקות שרת, 96 בדיקות ממשק הכוללות מסלול דרך השרת המוגן, ו־15 בדיקות גרסאות טעינה עברו. נכללו נתוני כיתה ח׳ ונושא יסודי, כמות מדויקת, רמות מצוינות נוספות, מחסור בשאלות ושינוי ידני בזמן בקשה.
- אימות מלא, תצוגה מקדימה ופרסום ייאספו בחבילת הגרסה. נועם אישר בדיקות AI חיות נוספות ל־5, 10 ו־15; תוצאותיהן ידווחו בנפרד מהבדיקות המבוקרות. הגנת reCAPTCHA נשארת ללא שינוי.

### 2026-10-31 — תיקון מודל מוגבל בזמן ואבחון חי

- הבדיקה החיה אחרי PR321 עדיין דחתה בחירת 5 שאלות מכל הרמות בכיתה ח׳. שני ניסיונות נוספים נעצרו לפני השרת בגלל פקיעת זמן האימות של Google. נשמרה הבחירה הידנית; לא נכבתה הגנה ולא הוצגה הצלחה שגויה.
- נוסף מסלול תיקון יחיד לתשובת מודל לא תקינה, עבור אותה כמות ואותו מאגר. התשובה המתוקנת נבדקת שוב לכמות מדויקת, שאלות שלמות שונות וייצוג כל רמה זמינה. אין השלמה מקומית או חיתוך בחירה מכמות אחרת.
- הבקשה הראשונה והתיקון חולקים את תקציב הזמן הקיים, כולל קריאת גוף התשובה. שגיאות אימות, הרשאות, תצורה או תקשורת אינן מפעילות תיקון מודל.
- הודעת פקיעת זמן האימות מבחינה כעת בין עיכוב בתקשורת לבין דחיית אבטחה. אבחוני הבחירה המוגבלים מועברים ל־Wix Logs, בלי טקסט המורה, תשובות המודל או סודות.
- האימות החי הבא מתועד בנפרד מהבדיקות המבוקרות; אין להציג את הפרסום או בדיקות היחידה כהוכחה שבחירת AI חיה הצליחה. אימות אנושי, אם יידרש, יושלם בידי נועם.

### 2026-10-31 — רמזים מוכנים: השלמת כל סעיפי שאלה 1

- לפי אישור נועם, הופקו פעם אחת עם `qwen3.8-flash` בלבד 1,217 שלישיות לסעיפי Q01 החסרים בכיתות ז׳–ט׳. המאגר המוצע כולל 1,760 רשומות; כל 543 הרשומות הקודמות נשמרו ללא שינוי.
- אימות טכני מול הקטלוג הנוכחי מצא אפס סעיפי Q01 חסרים. הפלט נשען על native מוצמד לגרסה או על צילום השאלה מתוך ה־PDF המקורי, עם מזהי מקור וחתימות קבועות. מקור התוצרים מתועד כהפקת Flash ובדיקות קוד אוטומטיות, ללא ביקורת תוכן נוספת של מודלים.
- מצוינות 2 מקבלת מזהי E2 נפרדים. שלושת דפי G9-T40 משתמשים במזהי T40 במקום T32, בלי שינוי בתוכן ה־PDF או בבייטים של native ובלי שאילת רמזים מדף אחר.
- כל כפתורי הרמז ממשיכים לקרוא רק מ־Supabase; Flash בזמן שימוש נשאר לשאלות נוספות. אין מעבר ל־Max, שינוי reCAPTCHA או הרחבת הרשאות הציבור.
- שאלות Q02 ואילך אינן כלולות בהשלמה זו; הפקתן מתחילה בכיתה ז׳ ולאחריה ח׳ וט׳. תוצאות פרסום ובדיקה חיה מתועדות בנפרד.

### 2026-11-01 — רמזים מוכנים: השלמת כיתה ז׳ אחרי פרסום Q01

- השלמת Q01 בכיתות ז׳–ט׳ פורסמה בריצת הפרסום [41245618717](https://github.com/noamd-collab/noamdoronmath-worksheets/actions/runs/41245618717). בדיקת הכיסוי ממשיכה לדרוש רמזים לכל 1,653 סעיפי Q01 הנוכחיים, עם חתימות המקור המדויקות.
- יובאו למאגר הקוד המועמד 11,298 שלישיות נוספות לשאלות Q02 ואילך בכיתה ז׳. כל 1,760 הרשומות הקודמות נשמרו ללא שינוי. המאגר כולל כעת 13,058 רשומות, ובתוכן כל 11,942 סעיפי כיתה ז׳ בקטלוג הנוכחי, בכל השאלות והרמות.
- 12,515 הרשומות שהופקו אוטומטית עד שלב זה מתועדות עם `qwen3.8-flash` ו־`machine_generated_flash_automatic_checks_no_model_review`. האימות הוא של מבנה ושל התאמת מזהה, PDF, גרסת native ונוסח הסעיף; לא נערכה ביקורת תוכן נוספת של מודלים, ואין בכך טענה לאימות נכונות מתמטית.
- הפקת Q02 ואילך בכיתה ח׳ מתבצעת כעת; כיתה ט׳ טרם התחילה. השלמת כיתה ז׳ אינה מוצגת כהשלמת הכיסוי בכיתות ח׳–ט׳. העלאת רשומות כיתה ז׳ ל־Supabase, פרסום ובדיקה חיה מתועדים בנפרד.
- שלושת הרמזים הסטנדרטיים ממשיכים להגיע מהמאגר המוכן; Flash בזמן שימוש נשאר לשאלות נוספות בלבד. אין שימוש ב־Max או שינוי בהגנות ובכלל השרטוטים.

### 2026-11-01 — רענון שיחות רמזים ותיקונים נקודתיים בכיתה ז׳

- כאשר טעינה חדשה של המאגר מזהה גרסת רמזים שונה, נמחקים רק סבבי הרמזים המוכנים הישנים ומונה הרמזים מתאפס. שאלות נוספות, תשובותיהן, טיוטות וקבצים מצורפים נשמרים; גרסה שלא השתנתה משאירה את השיחה כפי שהיא.
- חלונית הגדרה ליד תחתית השיחה מתהפכת כלפי מעלה ונשארת מעל כפתורי הרמזים. ההסבר המלא נותר נגיש; אין שינוי בכלל האוסר שרטוטים מחוץ לגיאומטריה ולגיאומטריה אנליטית.
- ב־`G7-T01-B-Q20ב` הוחלף הניסוח העמום על מספר הפוך בהפקת Flash ממוקדת למושג מספר נגדי. ההשוואה המפורשת למספר הופכי ב־`G7-T02-A-Q14ג` נשמרה ללא שינוי.
- שש שלישיות שבהן טקסט רמז חזר על עצמו הופקו מחדש עם `qwen3.8-flash` בלבד: `G7-T11-B-Q20א`–`G7-T11-B-Q20ה` ו־`G7-T36-B-Q04ד`. חתימות המקור נשמרו, ו־13,052 הרשומות האחרות, כולל 543 המקוריות ותיקון Q20ב, לא השתנו. לכל 12,515 השלישיות האוטומטיות יש כעת שלושה טקסטים שונים לאחר נרמול רווחים.
- התיקונים מתועדים כהפקת Flash עם בדיקות קוד אוטומטיות וללא ביקורת תוכן נוספת של מודל. בדיקות מבנה ושונות טקסט אינן טענה לאימות נכונות או התקדמות דידקטית; אין קריאות מודל מצד כלי ההחלה ואין מעבר ל־Max.

### 2026-11-01 — רמזים מוכנים: השלמת כיתה ח׳

- יובאו למאגר הקוד המועמד 12,939 שלישיות נוספות לכיתה ח׳. המאגר כולל כעת 25,997 רשומות, ובתוכן כל 13,673 סעיפי כיתה ח׳ וכל 11,942 סעיפי כיתה ז׳ בקטלוג הנוכחי, בכל השאלות והרמות. נשמר גם הכיסוי של כל 1,653 סעיפי Q01 בכיתות ז׳–ט׳.
- כל 13,058 הרשומות הקודמות נשמרו ללא שינוי, כולל תיקון המונח בסעיף Q20ב, שש השלישיות שתוקנו ו־543 הרשומות המקוריות. כל 25,454 השלישיות האוטומטיות נשארות מזוהות כהפקת `qwen3.8-flash` ללא ביקורת תוכן נוספת של מודל, עם שלושה טקסטים שונים וחתימות מקור מדויקות.
- הפקת 5,673 השלישיות החסרות בכיתה ט׳ התחילה; אין עדיין טענה להשלמת כיתה ט׳. העלאת תוספת כיתה ח׳ ל־Supabase, פרסום ובדיקה חיה מתועדים בנפרד מהשלמת המאגר בקוד.
- אין שינוי בממשק, בהגנות או בכלל השרטוטים במסגרת ההרחבה הזאת. שלושת הרמזים הסטנדרטיים מגיעים מהמאגר המוכן; Flash בזמן שימוש נשאר לשאלות נוספות בלבד, ללא Max.

### 2026-11-01 — רמזים מוכנים: השלמת כל סעיפי כיתות ז׳–ט׳

- יובאו למאגר הקוד המועמד 5,673 שלישיות נוספות לכיתה ט׳. המאגר כולל כעת 31,670 רשומות ייחודיות, המכסות את כל סעיפי הקטלוג הנוכחי בכל השאלות והרמות בכיתות ז׳–ט׳: 11,942 במזהי כיתה ז׳, 13,673 במזהי כיתה ח׳ ו־6,055 במזהי כיתה ט׳. בתצוגת כיתה ט׳ מופיעים גם 2,445 סעיפים מדפי כיתה ז׳ משותפים, המכוסים באותם מזהים וחתימות מקור; הם אינם נספרים שוב במאגר. נשמר גם הכיסוי של כל 1,653 סעיפי Q01.
- כל 25,997 הרשומות הקודמות ורישומי המקור שלהן נשמרו ללא שינוי, כולל שבעת התיקונים בכיתה ז׳ ו־543 הרשומות המקוריות. כל 31,127 השלישיות האוטומטיות מזוהות כהפקת `qwen3.8-flash` עם `machine_generated_flash_automatic_checks_no_model_review`, ושלושת הרמזים בכל שלישייה שונים לאחר נרמול רווחים.
- הבדיקות האוטומטיות מאמתות מבנה, מזהה סעיף, חתימת PDF, גרסת native כשקיימת וחתימת נוסח הסעיף. לא נערכה ביקורת תוכן עצמאית נוספת, ואין בבדיקות האלה טענה לאימות נכונות מתמטית.
- תוספת כיתה ט׳ ל־Supabase ממתינה להחלה המוגנת; פרסום ובדיקה חיה יתועדו בנפרד. שלושת הרמזים הסטנדרטיים מגיעים מהמאגר המוכן; Flash בזמן שימוש נשאר לשאלות נוספות בלבד. אין שינוי בקוד האתר, בהגנות, בכלל השרטוטים או מעבר ל־Max או למודל חלופי.

### 2026-11-01 — תיקון נוסחה ורמז דמיון לאחר מדגם חי

- ב־`G9-T04-A-Q02א`, רמז 2, הביטויים של המונה והמכנה נעטפו בתחומי נוסחה כדי שהחזקות וסימני החיסור יוצגו מתמטית ובכיוון הקריאה הנכון בתוך עברית.
- ב־`G8-T45-E2-Q02א`, רמז 1, השאלה הכללית על צורת המשולשים הוחלפה בהכוונה להתאמת הצלעות לפי סדר אורכיהן, תוך שימוש בנתון שהצלע החסרה מתאימה לצלע הארוכה במשולש האחר. רמזים 2 ו־3 נשמרו.
- המאגר נשאר עם 31,670 שלישיות. רק שני טקסטים בשתי רשומות השתנו; 31,668 הרשומות האחרות וכל חתימות המקור נשמרו. היסטוריית עריכות מפורשת נוספה לרישום המקור, עם אפס קריאות מודל ואפס ביקורות מודלים חדשות. עדכון Supabase מוגן בחתימות לפני ואחרי ובבדיקת מספר הרשומות.
- הרמזים הרגילים ממשיכים להישלף מ־Supabase. רענון הגרסה הקיים מחליף את הרמזים הישנים בשיחות שנשמרו. Flash נשאר לשאלות נוספות בלבד, ללא Max. תוצאות הפרסום והבדיקה החיה מתועדות בדוח המסירה.

## 2026-11-02 — Teacher answer print preservation

- Whole-question selections retain each complete answer crop from the source PDF, preserving fraction layout instead of repacking individual text rows.
- Answer pages without a repeated heading are included after the final-answer section begins.
- Regression case: grade 7, topic 8, excellence, questions 5, 13, 14 and 15.
- Validation: 1,842 tests passed (1,833 unit, 5 isolated drawing, 4 live SSR), production build and slash-fraction check passed. Brave desktop/mobile and four-page print PDF inspected: all four answers readable, with no overlap. Wix preview URL is recorded in the PR.

### 2026-11-03 — פעולה יזומה להוספת נושא באזור המורים

- לפי אישור נועם להצעת Manus CL4, שאלת ״האם תרצה לבחור עוד נושא״ וכפתורי כן/לא הוחלפו בכפתור קבוע ״+ הוספת נושא לדף״ בשלב 3, באתר ובדמו. הוא פעיל כשנבחרו שאלות חדשות.
- הלחיצה משתמשת בפעולה הקיימת: שומרת את הבחירה כמקטע, משאירה מקטעים קודמים וחוזרת לבחירת נושא באותה כיתה עם מיקוד בשדה החיפוש. אפשר להמשיך לתצוגה ולהדפסה בלי להוסיף נושא.
- השמירה בזיכרון הדף הקיים; אין התחברות, מסד נתונים או שינוי במנגנון ההדפסה ובתשובות הסופיות. תוצאות האימות ותצוגה מקדימה יירשמו ב־PR. מיזוג ופרסום טעונים אישור נפרד.

### 2026-11-03 — תשובות סופיות לארבעה דפים שמקורם שוחזר

- G8-T45 ו־G8-T51 במצוינות נוספת, G8-T56 ו־G8-T57 בדף ההעמקה: 325 סעיפים נבדקו ונוספו להם תשובות סופיות. 56 עמודי השאלות זהים בפיקסלים; נוסף פרק תשובות בן 11 עמודים בסך הכול.
- בקטלוג המועמד 382 מתוך 404 דפים עם תשובות. הקישורים הישנים נשמרים ומועברים לחדשים, כולל רמת c2. הדפסת מורה כוללת את פרק התשובות המלא של כל מקור נבחר.
- הקבצים הועלו ישירות ל־Wix והורדה חוזרת זהה בייט־לבייט. שילוב ופרסום טרם בוצעו; ראיות ומגבלות ב־`docs/final-answers-recovered4-20261103.md`.

### 2026-11-03 — מניין עמודים לפני ההדפסה באזור המורים

- לפי אישור נועם להצעת Manus CL5, נוסף בשלב 4 סיכום של עמודי השאלות, עמודי התשובות וסך העמודים במסמך שהוכן. הספירה מבוססת על העמודים שנוצרו בפועל ומוצגת רק לאחר סיום הכנה מוצלחת. במקור מסומן נשמר המונח ״עמודי מקור״.
- הספירה מתנקה עם עריכה, הכנה חוזרת או שגיאה; הכנה ישנה שהושלמה באיחור אינה מפרסמת ספירה. ההוראות לתלמיד מצורפות לפני הספירה, באותו מסמך עם התשובות הסופיות.
- אין שינוי בחלוקת העמודים, בתוכן, בשמירה או בהתחברות. הסיכום מופיע במסך בלבד. בדיקות ותצוגה מקדימה יירשמו ב־PR; מיזוג ופרסום טעונים אישור נפרד.


## Completion of the final-answer recovery — 2026-11-03

- Added final answers to the remaining 22 worksheets (1,735 subparts / 45 answer pages), bringing this 404-sheet republishing project to completion. The wider catalog has 426 PDFs and is not claimed fully re-audited.
- Rebuilt editable sources with skill 7.0.3-noam / engine 6.18; 292 question pages preserve their content and layout. Noam approved verified AA-only raster differences; exact rendering state and positions were independently checked.
- All final-answer pages visually checked; all selected questions retain every subpart answer through full answer-section printing. Answers to unselected questions remain in that full section.
- Uploaded directly to Wix and verified all 22 downloads byte-for-byte. Old files retained; no SQL execution, secret extraction or temporary release. Details, checks and direct routes: `docs/final-answers-remaining22-20261103.md`.

## 2026-11-04 — Selected answers and editable Word export

Completed 612 previously missing/incomplete whole-question answers: 270 across 13 middle-school PDFs, 332 elementary repairs and ten explicitly approved grade-six data additions with matching answers. Question source PDFs remain unchanged; approved data appears alongside its question in the teacher preview and compact print. The generated answer maps cover all 18,794 questions across 933 sources with no recorded missing-answer entries. Coverage validation does not replace an independent mathematical review of the entire older answer bank.

Word export uses editable RTL text, native Office Math, selected questions only, and all their subpart answers at the end. Initial source-backed coverage is 8,026 questions (404 complete middle-school PDFs plus the ten approved elementary repairs). Remaining sources fail with a visible message instead of producing a partial or image-only Word document. Original diagrams remain images. Source provenance and reproducible build: `tools/teacher-word-content/README.md`.

Checks and publication evidence: `docs/teacher-answer-word-20261104.md`.

- 2026-11-05: Word-bank build portability repair validates complete decoded source content while preserving the reviewed compressed artifact; regression coverage rejects stale answers and questions. No worksheet content changed. Elementary replacement planning follows Noam’s updated instruction.

## 2026-11-08 — מהדורה ראשונה בחידוש דפי היסודי

- הוכנה מהדורה חדשה לג׳10, חילוק והקשר ההפוך לכפל: שלוש רמות, 38 שאלות שלמות, 95 סעיפים ו־285 רמזים שנבדקו. יתר 168 הנושאים עדיין בתהליך; אין כאן טענת השלמה של כל היסודי.
- המהדורה מופיעה בתצוגת בדיקה לצד הדפים הקודמים, עם בחירה לפי מהדורה ורמה, הדפסה מה־PDF ו־Word עריך ב־RTL. כל 964 הרשומות הקודמות נשמרו, ונוספו שלוש.
- הבנייה ו־2,108 הבדיקות עברו. נבדקו גם הדפסה והורדת Word בתצוגת Wix הרשמית. בדיקת הטיפוסים עדיין נכשלת עם 335 אבחנות; השוואות מבודדות לא מצאו אבחנות חדשות מהדלתה. הראיות והגבולות מפורטים ב־[דוח המהדורה](elementary-renewal-first-edition-20261108.md).
- לא בוצעו פרסום לאתר הפעיל, מיגרציית מסד נתונים או ייבוא רמזים. אלה יבוצעו במסגרת השחרור המאושר של ה־PR.

- 2026-11-08 — PR #411 scope confirmed by Noam: publish new grade 3 division PDFs and teacher PDF/Word tools only. Elementary links open PDFs directly; saved viewer links bypass hints. No Noam AI, database migration, hint import or new account progress identities in this release. Existing materials remain.

## 2026-11-10 — קישורי דפי עבודה ומטא־נתונים בחיפוש

- בעקבות הדיווח על „מונים בלי לפספס” בכיתה א׳, כפתורים שמובילים ישירות לקובץ מסומנים „פתיחת PDF” בדפי הנושא ובקטלוג. נוסף בדפי הנושא כפתור להעתקת הכתובת הקבועה באתר, כולל חלופה ידנית אם ההעתקה חסומה בדפדפן.
- כפילויות SEO ש־Wix מוסיף מוסרות בתשובת השרת כאשר קיימת תגית מקור תואמת של האתר. הכותרת העברית, הכתובת הקנונית, הוראות האינדוקס ונתוני השיתוף נשמרים; תצוגות בדיקה נשארות noindex. בדיקת ההמשך מתועדת ב־PR ובדוח הפרסום.
- נועם אישר בשיחה לתקן ולפרסם את התיקון הזה. תוכן קובצי ה־PDF, כתובות ההורדה, רמזים ומסד הנתונים אינם משתנים במסגרת תיקון הקישורים וה־SEO. בעיות הניסוח והעימוד בתשובות שב־PDF דורשות תיקון תוכן נפרד.

## 2026-11-13 — הכנת קישור מהדורות החטיבה

- נוספה תמיכה בקישור מפורש בין נושא באתר לבין חבילת המקור של דף חדש בכיתות ז׳–ט׳, עם חתימה נפרדת לייצוא Noam AI בכל רמה. מזהה הנושא באתר אינו מזהה חבילת המקור.
- בדיקות משתמשות בנתונים סינתטיים לארבעת דפי האצווה הראשונה. מרשם הייצור, המהדורות הקודמות וברירות המחדל נשארו כפי שהם.
- השלב הזה אינו מפעיל צופה, רמזים, ייבוא למאגר המורים או מסד נתונים. השלמת המדידות והקישורים, הרמזים של נועם ואישור PR מסוים נדרשים לפני פרסום האצווה.

## 2026-11-15 — מניעת תקיעה במעבר סעיף ברמזי

- בבדיקה חיה לאחר פרסום PR #463, מעבר מסעיף א׳ לסעיף ד׳ בדף מקבילית ברמה ב׳ הפעיל לולאת עדכונים בכפתור הדיווח. הכפתור מעדכן כעת את מצב ההסתרה רק כשהמצב משתנה, ולכן המעבר יכול להסתיים והרמזים מתאפסים לסעיף החדש.
- בדיקת הרגרסיה מפעילה MutationObserver אמיתי, משחזרת את הכשל בקוד הקודם ובודקת התכנסות במעבר סעיף ושימור פעולת הדיווח. המסלול המקומי נבדק במחשב ובטלפון עם איור המקור, מיקוד הזוויות DBC/ABD והגדלה.
- השינוי אינו משנה דפי PDF, תוכן רמזים, מזהי סעיפים או מדיניות שרטוטים. פרסום התיקון והבדיקה החיה שלו דורשים אישור נפרד ל־PR ולגרסת הפרסום.


### First567 correction evidence v2 — passive packing

Moved the exact 15-row source/old/new hash proof to a required content-addressed build-only file and fixed scope module. Public record/readback and SSR retain the pinned scope digest, 15/45 counts and all baseline/review/payload/readback pins. No applied receipt or DB update is included. Focused tamper, regeneration and loader checks cover the split; final build budget is recorded in the private handoff.


### 2026-11-16 — passive generic Ramzi integration and GRW source coverage

- Ported the reviewed additional-edition contract and Noam AI guide navigation onto the published baseline. All existing PDF editions, defaults and historical first567/first15 contracts remain unchanged.
- Nine PDF levels (RAT01, FRQ01, GRW01) have exact disabled measured/native source assets; production trust remains empty, with no activation request or claimed database/server receipt.
- GRW01 adds 54 real exercise identities to fixtures and validates the same generic path, correct topic/native/edition routing, learning-ID append/withdrawal, source/tier mismatches and drawing denial. Positive receipts exist only in memory in tests.
- Database imports, enforced server profiles, accepted final manifests, live activation and publication remain separate work. No source PDF, hint text or writing space changes here.


### 2026-11-16 — actual first15 correction metadata

- Added only the three hash-verified public metadata files from Root's independently checked database correction/readback: 15 subitems and 45 hint cells. The full 567-row post-update payload was verified; the other 552 rows, legacy bank and learning rows are preserved.
- Regenerated the catalog and client snapshot with the strict existing correction contract. Historical v1 proof, PDF sources, native exports, worksheet identities, routing, learning catalog and drawing policy are unchanged.
- The generic additional-edition path remains passive. This entry records candidate metadata, not publication or new full-bank semantic approval; public deployment and live hint verification remain separate.

### 2026-11-16 — 33 additional passive source levels

- Added the exact reviewed disabled manifests and public native exports for SGN01, ALG01, PRB01, EQN01, EXT01, SML01, FAC01, AFR01, PAR02, PAR03 and PAR04: 33 PDF levels and 904 exercise identities.
- Added only the 71 original SVG files referenced by the nine PAR exports. The existing native SVG bundle includes them through its unchanged packing path. No drawing hints are enabled on nongeometry topics.
- Source hashes and public URLs are recorded in `docs/ramzi-additional-source-assets-20261116.json`. All manifests remain `publishable: false` and `reviewRequired: true`; catalog, PDF URLs, worksheet/learning identities, trust, requests and routing remain unchanged.
- This prepares source files only. It contains no hint text, full solutions, database receipt, activation or publication claim. RAT/FRQ/GRW source levels were already prepared separately.
- Regression checks now distinguish the exact applied first15 metadata from the frozen historical catalog, and inventory the 42 disabled source levels separately from the 412 legacy and 12 active measured manifests. The regenerated search index changes only the two verified payload/readback hashes on those 12 already active levels; PDF links, search text and routing stay unchanged.

- 2026-11-16: PR499 test-only follow-up fixes the protected-design catalog fence to compare each correction phase against its exact receipt; historical hashes unchanged. Full frozen run 2534/2535, drawing 8/8, SSR 4/4; repaired focused checks 41/41. Draft deferred for PDF-first work; no further full run or deployment.

## 2026-11-16 — יצירה פרטית לפי קטלוג הסקילים

- הוכנה תמיכה בטיוטות עבור 232 נושאי א׳–ט׳, כולל שני מסלולי ט׳, עם בחירת מושגים שנלמדו ומקום העצירה. יצירה חדשה נשארת לבעלים בלבד; כלי המורים הרגילים נשארים זמינים לכל חשבון Google מאומת.
- מקור מובנה של Qwen עובר אימות, חישוב מדויק והפקת PDF ו־Word דרך הסקילים הנעולים. כשל חוסם אינו מקבל קובץ להורדה. טיוטת REVIEW נשארת מסומנת לבדיקה אנושית, עם הרשאות אחסון פרטיות.
- ארבע הפקות מייצגות נבדקו: ניקוד בכיתה ב׳, שברים בד׳, משוואות ריבועיות וקריאת גרפים בט׳. זו בדיקת מנגנון ולא אישור פדגוגי לכל דף אפשרי ב־232 הנושאים. מסלול החטיבה הוא דף רחב; שערי תתי־נושאים ייעודיים מסומנים SKIP ולא PASS.
- הפרסום, תמונת Linux והמיגרציה מתואמים באותה חבילת שחרור. בזמן הכנת הרשומה טרם פורסם השינוי; הראיות והאישור המדויקים יופיעו ב־PR ובקבלת הפריסה. אין הוספת דפים ציבוריים או דפי נחיתה במסגרת הטיוטות הפרטיות.

### 2026-11-21 — elementary print worksheets for 39 topics

This candidate adds 107 individually reviewed student PDFs (1,006 printed pages, including final answers). The grade 1–6 counts are 38, 6, 45, 6, 9 and 3. Each file is linked from its grade's catalog card and its existing topic landing page. Site search selects the new PDF for each available level. The PDF hashes and grade/topic/level associations are recorded in `headless/astro-poc/src/data/elementary-print-worksheets.json`.

Five PDFs were rebuilt. The grade 1 counting and data excellence sheets have darker writing lines. Grade 1 addition to 20 (level B) and equality (excellence) have more balanced exercise pagination. The grade 3 quadrilateral-properties excellence answer key keeps the unit with the answer to 8ב. The exact final PDFs were checked against the source answer ledgers. Earlier worksheets remain available in the catalog and on the topic pages.

## Reviewed middle-school PDFs on 22 November 2026

Packages 050–054, 057–061, 071–072 and 074–076 add 45 student PDFs at levels A, B and excellence. The final answer key is at the end of each worksheet. The catalog and the corresponding Hebrew topic pages retain their earlier materials. The [publication record](middle-reviewed-packages-050-076-20261122.json) identifies each student PDF, the review of its source revision and both verified media URLs.

## Reviewed Grade 8 and Grade 9 worksheets on 22 November 2026

The [six-package publication record](middle-renewal-wave6-20261122.json) identifies the 18 student PDFs and their independent reviews. Package 067 covers probability experiments and game fairness in Grade 8. Packages 100, 101, 102 and 105 follow the reduced Grade 9 program. Package 106 uses the equilateral triangle to practice the 30-degree theorem and its converse in the regular Grade 9 program. The three levels contain 366 items altogether. These editions link to printable PDFs with final answers. Previously available editions keep their original downloads and Ramzi access.

### Grade 7 two-step equations on 22 November 2026

Package 081 adds three printable levels for two-step equations, with eight questions, 32 subitems and an answer key in each PDF. The [publication record](middle-renewal-wave7-20261122.json) lists the exact student files, their download checks and the two independent reviews of revision 06. Revision 06 is the author's corrected edition. It replaced revision 03 on 23 November 2026, and the record keeps the replaced revision and the reason.

### Grade 9 transition to high school on 22 November 2026

Package 119 adds three printable review worksheets for students preparing for four- and five-unit mathematics. The 180 subitems span the regular Grade 9 program. The [publication record](middle-renewal-wave8-20261122.json) binds each PDF to the frozen student source, its print checks and the independent mathematical review.

### Final twelve middle-school renewal packages, 23 November 2026

Packages 103, 104, 107, 108, 109 and 111–117 contribute 36 printable worksheets in three levels, with 1,647 subitems and final answers. The new Grade 9 prism and transformations pages identify prerequisite knowledge. Grade 8 assessment task 1 is labelled as practice. The renewal spans allocations 040–119. The [per-edition record](middle-renewal-final-20261123.json) binds each level to its reviewed PDF and both media readbacks. New-edition hints require a separate source-bound review.

### Grade 8 non-routine problems with Ramzi, 23 November 2026

Package 111 (G8-T157) pairs each of its three PDFs with a Ramzi reader. The 180 subsection markers were measured on the published student PDFs. Each marker binds three text hints written by ZCode to the matching edition, PDF and native subsection. At the owner's request, the intake check verifies all 540 strings against the original return and checks source identities and completeness. The six answer pages have no markers.

### Grade 8 investigation and generalization with Ramzi, 29 November 2026

Package 112 (G8-T158) uses the [corrected level A worksheet](middle-112-pdf-correction-20261129.json), with C marked beside the upper vertex in exercise 14. Ramzi binds the text hints to the printed section labels at each level. The answer pages have no markers.

### Grade 8 summary review with Ramzi, 29 November 2026

Package 113 (G8-T159) links the existing grade 8 summary review PDFs to Ramzi from the catalog and topic page. Each reader opens the printed worksheet with text hints beside the matching sections. The answer appendix stays free of hint markers.

### Grade 8 summative assessment with Ramzi, 29 November 2026

Package 114 (G8-T160) connects the grade 8 summative assessment PDFs to Ramzi at all three levels. Each reader links text hints to the corresponding printed subsection. The answer appendix starts on page 9 at every level.

### Grade 8 end-of-year diagnostic with Ramzi, 30 November 2026

Package 115 (G8-T161) links the end-of-year diagnostic PDFs to Ramzi from the grade 8 catalog and topic page. Text hints follow the printed subsection labels. The answer appendix starts on page 10 in levels A and B and on page 11 in the excellence worksheet.

### Grade 8 first assessment practice with Ramzi, 1 December 2026

Package 116 (G8-T162) pairs each published first assessment practice PDF with its text hints on the grade 8 topic page. The reader places each button beside its printed subsection. The answer appendix begins on page 10 in levels A and B and on page 11 in the excellence worksheet.
