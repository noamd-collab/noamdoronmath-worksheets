# Verification notes for teacher Word sources

The [elementary](elementary/manifest.json) and [factoring](factoring/manifest.json) inventories refer to the PDF and question numbers in `headless/astro-poc/public/teachers/sheets/`. A transcription is an editable representation of the available content. A matching digest establishes the identity of a reviewed file. It cannot establish that the original exercise has enough information for a unique solution.

## How the sources were recovered

- All 507 elementary PDFs matched the SHA-256 in the teacher sheet. The extraction used printed cards, positioned characters, outlined glyphs and accessible text, with separate checks of stacked fractions, operator order, number lines and table grids. The original answer maps supplied the answer crops and links to 100 distinct supplemental documents.
- The three grade 9 factoring sources were transcribed from the actual worksheets and their final answers. The manifest records the graph regions. All 211 part labels follow picker order.
- The grade 3 recovery covered 46 clipped answer entries. Fifteen numerical endings follow directly from the printed operations in topics 6C, 7A, 10B and 10C. Fifteen polygon entries in 14C use the printed sides and vertices. Sixteen entries in 18C use the original square grid and shared edges to recover perimeters.
- Where a question needs earlier data, the source carries the available diagram or context with the selected exercise. Text and numbers within a diagram may remain part of that illustration. The editable tables include vertical calculations, frequencies, place values and the grade 6 solids answer table.

## Limitations in the original print files

These references use grade, topic, level and question number. They describe known examples and are separate from Word export coverage.

| Grade | Topic and level | Questions | Printed content |
| --- | --- | --- | --- |
| 1 | 14A, 14B, 14C | A 6 and 14, B 8 and 15, C 7 and 15 | Some words are clipped in the original. |
| 1 | 21 A–C | 13 and 19 | The picker supplies earlier charts as context. |
| 2 | 11 A–C | A and B 13–19, C 13–18 | Missing drawings. The available accessible descriptions are retained. |
| 2 | 13 and 30 | 30 A and B 13–16 and 19, C 13–16 | Some diagrams are missing or clipped. Place-value descriptions are taken from the PDF where available. |
| 4 | 27C | 12 | The source repeats a premise about A and C. |
| 5 | 16A, 17A | 13–15, also 17A 18 | The question does not identify a unique data series. |
| 5 | 32 A–C | 8, 9, 13, 14 | The sample answers refer to numerical givens not repeated in the prompt. |
| 5 | 33 A–C | 3, 4, 6, 11–13 | Some source tables or series are missing or do not agree with the linked chart. |
| 5 | 34 A–C | 1, 7–11, 13–14 | Some questions refer to data absent from the source page. |
| 6 | 3 and 10 | Examples include 3C 5 and 10A 9 | Some cards request a calculation without printing all operands. Only the ten approved repairs override the source. |
| 6 | 6–8 A–C | 9 | The printed expression and wording disagree on the missing operand. The supplemental explanation is retained. |

For the existing picker rules see [source audit](../../headless/astro-poc/scripts/data/elementary-source-audit.md). No new mathematical givens were supplied for underspecified cards.

## Microsoft Word check on 17 December 2026

The local teacher wizard used the catalog, question selection logic, local selection endpoint and PDF bytes for 18 saved selections. Each selection produced one student and one answer-key document in each browser. The check used Chrome and Safari on macOS. Two automated Chrome mouse actions did not send an export request. Keyboard activation completed the check. The run establishes document coverage and editability, without a claim that every first mouse action succeeded.

Word for Mac 16.115 edited both question prompts and all equation objects in each file, saved a copy, then reopened it. The check compared the edited Word text and equation structures, mapped the equations back to their paragraphs and cells, and compared Hebrew letter order with the final pages rendered by Word. The original 72 downloads were independently compared with the final selected source records. The sample contains 120 fractions, 22 powers and 22 radicals. The answer and table columns below count subsets of the equations.

| Grade | Files passed | Equations | In answers | In tables | Rendered pages |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 8 | 324 | 84 | 0 | 20 |
| 2 | 8 | 24 | 8 | 0 | 12 |
| 3 | 8 | 204 | 88 | 48 | 12 |
| 4 | 8 | 40 | 8 | 8 | 12 |
| 5 | 8 | 48 | 8 | 32 | 12 |
| 6 | 8 | 70 | 50 | 0 | 12 |
| 7 | 8 | 160 | 72 | 12 | 16 |
| 8 | 8 | 216 | 44 | 0 | 12 |
| 9 | 8 | 136 | 44 | 0 | 12 |
| **All** | **72** | **1,222** | **406** | **100** | **120** |

The grade 9 selection repeated the previous powers and word-problem sample. The separate three factoring sources went through the same automated two-mode export checks as the 507 elementary sources. These are local checks of the proposed change. They do not describe the live site.

## Chrome mouse check

The original two misses were the grade 3 division and grade 4 order-of-operations selections with answers. Neither sent a Word request. The original logs lack pointer coordinates, so the cause of those specific misses remains uncertain.

We reproduced a lost click by completing the PDF preview between mouse down and mouse up. At viewport widths of 1280 and 390 pixels, the Word button moved down by 357 and 198 pixels respectively. Placing the controls above the summary and preview kept the button still at both widths. The [regression test](../../headless/astro-poc/tests/teacher-long-worksheet-browser.test.ts) checks that the button stays under the pointer and that a single request produces a download link.

After the fix we repeated the same 18 selections in Chrome using the local wizard, once with answers and once without. All 36 exports recorded one trusted left mouse click, one successful selection request and one downloaded DOCX. No keyboard activation or second click was needed. All 36 SHA-256 hashes matched the original Chrome downloads tested in Word, including both previously affected selections. This rerun checked downloads and file identity. The Word editing results above are from the earlier run.
