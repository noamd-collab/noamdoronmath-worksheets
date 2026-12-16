// Rebuild just the reviewed junior replacements. TEACHER_PDF_CACHE can point
// at a directory of <pdfId>.pdf files. No student or tutor files are written.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { catalogSheets, ensureWorksheetPdf, publishedTeacherCatalog, sheetFromManifest } from './build-teacher-catalog.mjs';
import { validateMeasuredManifest } from './lib/measured-worksheet.mjs';
import { validateAnswerMap } from './apply-teacher-answer-maps.mjs';

const file = path => new URL('../' + path, import.meta.url);
const read = path => JSON.parse(readFileSync(file(path), 'utf8'));
const write = (path, data) => writeFileSync(file(path), JSON.stringify(data));

export function questionSource(meta) {
  const section = 'public/noam-ai/section-chat/' + meta.pdfId + '.json';
  const measured = !existsSync(file(section));
  const data = read(measured ? 'public/noam-ai/manifests/' + meta.pdfId + '.json' : section);
  for (const field of ['grade', 'topicId', 'editionId', 'level']) assert.equal(data[field], meta[field], meta.pdfId + ': ' + field);
  assert.equal(measured ? data.pdfHash : data.pdfId, meta.pdfId);
  assert.equal(measured ? data.sourceSha256 : data.pdfSha256, meta.expectedSha256);
  if (measured) validateMeasuredManifest(data);
  const rows = measured ? data.measured.wholeQuestions : data.questions;
  assert.ok(rows.length);
  const questions = rows.map(({ q, crops, items }, index) => {
    assert.equal(q, index + 1);
    const parts = (measured ? data.exercises.filter(item => item.q === q) : items).map(item => item.part);
    assert.ok(parts.length && parts.every(Boolean) && new Set(parts).size === parts.length);
    // Full-width bands preserve figures, the number column and all parts.
    // Preserve distinct bands. A shared heading can be separated from
    // this question by other questions on the same page.
    assert.ok(crops.length);
    return { q, parts, crops: crops.map(({ page, y, h }) => {
      assert.ok(Number.isInteger(page) && page > 0 && y >= 0 && h > 0 && y + h <= 1);
      // Two superscripts and a radical extend above the layout box in
      // these PDF revisions. Restore the measured 1.5 pt of white margin
      // at the top without moving the bottom into the next exercise.
      const pad = (meta.pdfId === 'ca40e8fe96a44b01b47668a32b656d1c' && q === 10 && page === 8) ||
        (meta.pdfId === '1f19c56dde9748f588a47aca92615f60' && q === 7 && page === 5) ? 0.0018 : 0;
      return { page, x: 0, y: y - pad, w: 1, h: h + pad };
    }) };
  });
  return { questions, existing: measured ? data.measured.sheet.answerMap : undefined };
}

async function build() {
  const catalog = publishedTeacherCatalog();
  const placements = catalogSheets(catalog);
  const junior = placements.filter(sheet => sheet.juniorEdition);
  assert.deepEqual(junior.map(sheet => sheet.pdfId).sort(), read('src/data/teacher-junior-pdfs.json').sort());
  const bundle = read('src/data/teacher-answer-maps.json');
  const generated = new Map();
  for (let start = 0; start < junior.length; start += 12) {
    const batch = junior.slice(start, start + 12);
    const inputs = batch.map(questionSource);
    const jobs = await Promise.all(batch.map(async (meta, i) => ({
      path: await ensureWorksheetPdf(meta.pdfId), sha256: meta.expectedSha256, questions: inputs[i].questions,
    })));
    const result = spawnSync('python3', ['-B', fileURLToPath(new URL('measure-junior-teacher-sheets.py', import.meta.url))],
      { input: JSON.stringify(jobs), encoding: 'utf8' });
    if (result.status !== 0) throw new Error(result.stderr || result.error?.message);
    JSON.parse(result.stdout).forEach(({ pageCount, answerStartPage, pins, answers }, i) => {
      const { questions, existing } = inputs[i];
      const meta = batch[i];
      const source = sheetFromManifest(meta, {
        sourceSha256: meta.expectedSha256, pageCount, exercisePageCount: answerStartPage - 1, answerStartPage,
        wholeQuestionGeometry: true,
        exercises: questions.map(({ q, crops }, k) => ({ q, crops, pin: pins[k] })),
      });
      const map = existing || { version: 1, sourceSha256: meta.expectedSha256, questions: answers };
      assert.equal(map.sourceSha256, meta.expectedSha256);
      assert.deepEqual(map.questions.map(({ q, parts }) => [q, parts]), answers.map(({ q, parts }) => [q, parts]));
      validateAnswerMap(source, map);
      bundle.maps[meta.pdfId] = map;
      generated.set(meta.pdfId, { ...source, juniorEdition: true, editionId: meta.editionId,
        editionLabel: meta.editionLabel, expectedSha256: meta.expectedSha256, questionCount: questions.length,
        answerGeometry: 'question-crops', answerSourceSha256: meta.expectedSha256, answerMap: map });
    });
  }
  const ids = [...new Set(placements.map(sheet => sheet.pdfId))].sort();
  assert.ok(ids.every(id => bundle.maps[id]));
  bundle.maps = Object.fromEntries(ids.map(id => [id, bundle.maps[id]]));
  for (const [id, source] of generated) write('public/teachers/sheets/' + id + '.json', source);
  write('src/data/teacher-answer-maps.json', bundle);
  write('public/teachers/teacher-catalog.json', catalog);
  console.log({ juniorSheets: generated.size, activeSheets: ids.length });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await build();
