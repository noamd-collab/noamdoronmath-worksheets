# Editable teacher worksheets

Run `node headless/astro-poc/scripts/build-teacher-word-bank.mjs` from the repository root to build the compressed bank and its descriptor. Add `--check` to compare the decoded content with the committed bank. Prebuild checks the bank and seals it. Only selected questions leave the access-controlled route.

The catalog lists 1,104 distinct PDF IDs with 15,949 selectable questions. The builder checks the active set against the catalog and the tests exercise the picker. Retired entries in `sources/` remain available for historical verification.

## Elementary and grade 9 transcriptions

The [elementary manifest](elementary/manifest.json) covers 507 existing PDFs and 10,427 questions in grades 1–6. This includes ten previously approved grade 6 repairs, which the compiler compares against the approved records verbatim. Together with the 15 existing elementary editions, these sources cover all 10,561 elementary questions. The [factoring manifest](factoring/manifest.json) covers three grade 9 PDFs, 60 questions and 211 parts.

Each source is keyed by PDF ID and then the printed question number. Its digest covers the Hebrew prompts, table cells, expressions, figure references and answers. For elementary sources the manifest also pins the complete answer map, including references to supplementary answer PDFs. Use the teacher sheet's question rows, answer crops and linked supplements to verify an edit. Inspect the displayed order alongside PDF text coordinates, particularly for division, comparisons, place values and stacked fractions. See [transcription notes](transcriptions.md).

The browser emits editable Word tables and Office Math in questions and solutions. Images contain the illustrations and any integral diagram labels. Prebuild groups the PNGs in 64 checked binary packs. The production build validates the matching route and the pack bytes before omitting duplicate individual PNGs from the local deployment output. The server verifies the pack and the selected PNG before returning the original URL's bytes.

## Current grades 7–9

The 576 student editions have 5,268 whole questions and 17,904 labeled parts. The [source manifest](../../worksheet-sources/manifest.json) pins every structured worksheet, original publication receipt, PDF rebuild digest and drawing asset. [Source and verification notes](../../worksheet-sources/README.md) cover the 537 complete worksheets and 39 print packages with separate question indexes and public final answers.

The builder reads the questions, examples, tables and answers directly from these sources. It validates the grade, topic, level, edition and PDF digest against the registry and teacher sheets. Original section images and SVGs are used only as illustrations. The 39 print packages use isolated diagram crops. The build compares the full decoded bank, including every equation, with the checked-in artifact.

`junior/context.json` contains short Hebrew reminders keyed by the cited PDF and source question number. A standalone selection receives only the cited fact or method. The renderer renumbers references when their target is selected. Explicit dependencies on older sources still require selection.

## Checking output

The browser writes Hebrew text as Word paragraphs, formulas as Office Math, and tables as editable cells. Original drawings alone use image relationships. The teacher can omit the final answer section. Editing a question in Word does not recalculate the supplied answer.

From `headless/astro-poc`, run `npx tsx --test tests/teacher-word-*.test.ts tests/teacher-long-worksheet-browser.test.ts tests/teacher-sheet-output.test.ts`. These checks cover individual selections, source matching, editable document structure, image loading, optional answers and preservation of all active files in the build output.
