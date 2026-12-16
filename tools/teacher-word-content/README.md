# Editable teacher worksheets

Run `node headless/astro-poc/scripts/build-teacher-word-bank.mjs` from the repository root to build the compressed bank and its descriptor. Add `--check` to compare the decoded content with the committed bank. Prebuild checks the bank and seals it. Only selected questions leave the access-controlled route.

The active bank has 601 PDF IDs and 5,472 questions. The teacher catalog controls membership. Retired files in `sources/` are retained as historical proofs. The 25 other active IDs still provide 204 questions, including the ten individually approved grade 6 repairs. The junior migration does not extend Word coverage to the other elementary worksheets.

## Current grades 7–9

The 576 student editions have 5,268 whole questions and 17,904 labeled parts. The [source manifest](../../worksheet-sources/manifest.json) pins every structured worksheet, original publication receipt, PDF rebuild digest and drawing asset. [Source and verification notes](../../worksheet-sources/README.md) cover the 537 complete worksheets and 39 print packages with separate question indexes and public final answers.

The builder reads the questions, examples, tables and answers directly from these sources. It validates the grade, topic, level, edition and PDF digest against the registry and teacher sheets. Original section images and SVGs are used only as illustrations. The 39 print packages use isolated diagram crops. The build compares the full decoded bank, including every equation, with the checked-in artifact.

`junior/context.json` contains short Hebrew reminders keyed by the cited PDF and source question number. A standalone selection receives only the cited fact or method. The renderer renumbers references when their target is selected. Explicit dependencies on older sources still require selection.

## Checking output

The browser writes Hebrew text as Word paragraphs, formulas as Office Math, and tables as editable cells. Original drawings alone use image relationships. The teacher can omit the final answer section. Editing a question in Word does not recalculate the supplied answer.

From `headless/astro-poc`, run `npx tsx --test tests/teacher-word-*.test.ts tests/teacher-long-worksheet-browser.test.ts tests/teacher-sheet-output.test.ts`. These checks cover individual selections, source matching, editable document structure, image loading, optional answers and preservation of all active files in the build output.
