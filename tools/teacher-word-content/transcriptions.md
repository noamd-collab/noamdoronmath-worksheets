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
