import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { loadWordTranscription, validateTranscribedFigure } from '../scripts/lib/teacher-word-transcriptions.mjs';
import { selectWordQuestions } from '../src/lib/teacherWordSelection.ts';
import { createTeacherDocx } from '../public/teachers/teacher-word-export.js';
import { unzipStored } from './helpers/teacherWordZip.ts';

const app = new URL('../', import.meta.url);
const read = (path: string) => JSON.parse(readFileSync(new URL(path, app), 'utf8'));
const bundle = read('src/data/teacher-word-content.json');
const bank = JSON.parse(gunzipSync(Buffer.from(bundle.gzipBase64, 'base64')).toString());
const directory = '../../tools/teacher-word-content/';

test('every distinct picker question is selectable from its original PDF, including the three cross-listed PDFs', () => {
  const picked: { pdfId: string; questions: string[] }[] = read('src/data/teacher-pick-index.json');
  const ids = new Set(picked.map(row => row.pdfId));
  assert.deepEqual(new Set(Object.keys(bank.sheets)), ids);
  assert.equal(ids.size, 1104);
  const seen = new Set<string>();
  for (const { pdfId, questions } of picked) {
    const source = read('public/teachers/sheets/' + pdfId + '.json');
    assert.deepEqual(source.questions.map((p: { id: string }) => p.id), questions, pdfId);
    const numbers = [...new Set<number>(source.questions.map((p: { q: number }) => p.q))];
    const selection = numbers.map(q => ({ pdfId, q, sourceSha256: source.sourceSha256 }));
    const expected = numbers.map(q => pdfId + ':' + q);
    const selected = selectWordQuestions(bank, selection);
    assert.deepEqual(selected.questions.map(q => q.id), expected, pdfId);
    for (const id of expected) seen.add(id);
  }
  assert.equal(seen.size, 15949);
  assert.equal(bundle.questions, seen.size);
});

test('all 507 elementary and three factoring transcriptions export in both answer modes', async () => {
  for (const [scope, expectedSheets, expectedQuestions] of [['elementary', 507, 10427], ['factoring', 3, 60]] as const) {
    const ids = Object.keys(read(directory + scope + '/manifest.json').sheets);
    assert.equal(ids.length, expectedSheets);
    let count = 0;
    for (const pdfId of ids) {
      const questions = Object.values(bank.sheets[pdfId].questions);
      count += questions.length;
      for (const includeAnswers of [false, true]) {
        // Reuse the checked diagram crops directly, without a browser canvas.
        const bytes = await createTeacherDocx({ questions, includeAnswers }, async (figure: { url: string; displayWidthPx: number }) => {
          const bytes = readFileSync(new URL('public' + figure.url, app));
          const w = bytes.readUInt32BE(16), h = bytes.readUInt32BE(20);
          const width = Math.min(480, w, figure.displayWidthPx);
          return { bytes, width, height: h * width / w };
        });
        const xml = unzipStored(bytes)['word/document.xml'];
        assert.equal(xml.includes('תשובות סופיות'), includeAnswers, pdfId);
        assert.equal((xml.match(/<w:pStyle w:val="Heading1"/g) || []).length,
          questions.length * (includeAnswers ? 2 : 1), pdfId);
        for (const [p] of xml.matchAll(/<w:p>[\s\S]*?<\/w:p>/g)) {
          if (!p.includes('<w:pStyle ')) assert.doesNotMatch(p, /<w:t\b[^>]*>[^<]*\d/, pdfId);
        }
      }
    }
    assert.equal(count, expectedQuestions);
  }
});

test('a changed PDF, source, answer map or diagram path cannot enter a transcription', () => {
  const path = directory + 'elementary/';
  const records = read(path + 'manifest.json').sheets;
  const id = Object.keys(records)[0];
  const original = read('public/teachers/sheets/' + id + '.json');
  const load = (change: object) => loadWordTranscription(fileURLToPath(new URL(path, app)), id, { ...records[id], ...change }, original);
  assert.doesNotThrow(() => load({}));
  const stale = '0'.repeat(64);
  assert.throws(() => load({ pdfSha256: stale }), /PDF changed/);
  assert.throws(() => load({ sourceSha256: stale }), /transcription changed/);
  assert.throws(() => load({ answerMapSha256: stale }), /answer map changed/);
  assert.throws(() => load({ source: '../' + id + '.json' }));
  const figure = { sha256: stale, displayWidthPx: 240, url: '/teachers/word-figures/factoring/' + stale + '.png' };
  assert.throws(() => validateTranscribedFigure(figure, 2, Buffer.alloc(0)), /elementary/);
});

test('the grade 6 solids solution has an editable table only in the answer section', async () => {
  const question = bank.sheets.a9e9bcfb23534a17aee0c47ff808a22d.questions[10];
  for (const includeAnswers of [false, true]) {
    const doc = await createTeacherDocx({ questions: [question], includeAnswers });
    const xml = unzipStored(doc)['word/document.xml'];
    assert.equal(xml.includes('<w:tbl>'), includeAnswers);
    if (!includeAnswers) continue;
    const table = xml.split('<w:tbl>')[1].split('</w:tbl>')[0];
    assert.equal((table.match(/<w:tr>/g) || []).length, 6);
    assert.equal((table.match(/<m:oMath>/g) || []).length, 15);
    assert.doesNotMatch(table, /<w:t\b[^>]*>[^<]*\d/);
  }
});
