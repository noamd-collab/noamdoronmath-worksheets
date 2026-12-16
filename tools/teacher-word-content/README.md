# Editable teacher worksheets

Run `node headless/astro-poc/scripts/build-teacher-word-bank.mjs` from the repository root to build the compressed bank and its descriptor. Add `--check` to compare the decoded content with the committed bank. Prebuild checks the bank and seals it. Only selected questions leave the access-controlled route.

The active bank has 601 PDF IDs and 5,472 questions. The teacher catalog controls membership. Retired files in `sources/` are retained as historical proofs. The 25 other active IDs still provide 204 questions, including the ten individually approved grade 6 repairs. The junior migration does not extend Word coverage to the other elementary worksheets.

## Current grades 7–9

The 576 student editions have 5,268 whole questions and 17,904 labeled parts. The builder reads existing public prompts from 525 section files and 51 measured native exports. It matches each to the grade, topic, level, edition and PDF digest in the worksheet registry and the teacher sheet. The prompts and answer order must match the teacher selection and answer map exactly.

The three `junior/grade-*.json` files are reviewed supplements keyed by PDF ID. They contain only public final answers, structural information and material missing from the prompt files. No private solutions are used.

- `pdfSha256` and `sourceSha256` identify the published PDF and the matching worksheet source in the registry. `promptSha256` pins the exact prompt bytes used at build time.
- `proofSha256` records the archived build manifest for 537 editions and the freeze manifest for the other 39. This is an audit reference. The offline archives are not needed at build time. When updating a supplement, verify the new source and PDF against the registry and compare every printed answer with its labeled part before rebuilding.
- `exampleLines` counts the lines following the example title. `examples` supplies nine printed examples omitted from the public prompts. `tableRows` counts body rows after the header. The 468 data tables retain the original right-to-left column order.
- `diagrams` identifies 299 isolated drawings in full-width PDF regions. Each box uses one-based page numbers and normalized coordinates measured from the top left. The PNG hash names the asset in `public/teachers/word-figures/`. Ten text-only regions are marked null. Never use a full question or page as an illustration.
- `junior/context.json` contains short Hebrew reminders keyed by the cited PDF and source question number. A standalone selection receives only the cited fact or method. The renderer renumbers references when their target is selected. Explicit dependencies on older sources still require selection.

## Checking output

The browser writes Hebrew text as Word paragraphs, formulas as Office Math, and tables as editable cells. Original drawings alone use image relationships. The teacher can omit the final answer section. Editing a question in Word does not recalculate the supplied answer.

From `headless/astro-poc`, run `npx tsx --test tests/teacher-word-*.test.ts tests/teacher-long-worksheet-browser.test.ts tests/teacher-sheet-output.test.ts`. These checks cover individual selections, source matching, editable document structure, image loading, optional answers and preservation of all active files in the build output.
