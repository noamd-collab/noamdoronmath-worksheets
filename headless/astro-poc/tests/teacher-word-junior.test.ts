import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadJuniorSource } from '../scripts/lib/junior-word-sources.mjs';
import { createTeacherDocx } from '../public/teachers/teacher-word-export.js';

const root = new URL('../../../', import.meta.url);
const directory = new URL('worksheet-sources/', root);
const read = (name: string) => JSON.parse(readFileSync(new URL(name, root), 'utf8'));
const manifest = read('worksheet-sources/manifest.json');
const entries = Object.entries(manifest.sheets) as [string, any][];
const raw = read('headless/astro-poc/src/data/teacher-word-content.json');
const bank = JSON.parse(gunzipSync(Buffer.from(raw.gzipBase64, 'base64')).toString());

test('all junior PDFs have a source and an identical rebuild, with independently recorded source and PDF digests', () => {
  const receipts = new Map<string, string>();
  function receipt(path: string) {
    assert.match(path, /^docs\/[a-zA-Z0-9._-]+\.json$/);
    if (!receipts.has(path)) receipts.set(path, readFileSync(new URL(path, root), 'utf8'));
    return receipts.get(path)!;
  }
  const topics = new Set<string>();
  const totals = { pages: 0, questions: 0, parts: 0, print: 0 };
  assert.equal(entries.length, 576);
  assert.deepEqual(manifest.imageOnly, []);
  for (const [pdfId, record] of entries) {
    const { sourceReceipt, pdfReceipt, pages, rebuiltPdfSha256 } = record.verification;
    assert.equal(rebuiltPdfSha256, record.pdfSha256, pdfId);
    assert.equal(bank.sheets[pdfId].sourceSha256, record.pdfSha256);
    assert.ok(receipt(sourceReceipt).includes(record.registeredSourceSha256 ?? record.sourceSha256), pdfId);
    assert.ok(receipt(pdfReceipt).includes(record.pdfSha256), pdfId);
    topics.add(record.grade + '/' + record.topicId);
    totals.pages += pages;
    totals.questions += record.questions;
    totals.parts += record.parts;
    totals.print += Number(Boolean(record.registeredSource));
  }
  assert.equal(topics.size, 158);
  assert.deepEqual(totals, { pages: 4797, questions: 5268, parts: 17904, print: 39 });
});

test('an unverified rebuild, changed original, changed normalized sheet or diagram cannot enter Word', () => {
  const dir = fileURLToPath(directory);
  const bad = '0'.repeat(64);
  for (const print of [true, false]) {
    const [, record] = entries.find(([, r]) => Boolean(r.registeredSource) === print && r.assets)!;
    const level = { key: record.level, sourceSha256: record.registeredSourceSha256 ?? record.sourceSha256, pdfSha256: record.pdfSha256 };
    assert.doesNotThrow(() => loadJuniorSource(dir, record, level));
    const verification = { ...record.verification, rebuiltPdfSha256: bad };
    assert.throws(() => loadJuniorSource(dir, { ...record, verification }, level), /Unverified junior PDF/);
    assert.throws(() => loadJuniorSource(dir, { ...record, sourceSha256: bad }, level), /source changed/);
    assert.throws(() => loadJuniorSource(dir, record, { ...level, sourceSha256: bad }));
    const assets = { ...record.assets, [Object.keys(record.assets)[0]]: bad };
    assert.throws(() => loadJuniorSource(dir, { ...record, assets }, level), /source changed/);
  }
});

// Files opened and inspected in Microsoft Word for Mac. Recheck the exact
// exported bytes, including the answer key, whenever the source bank changes.
const samples = [
  ['כיתה ז׳ — חזקות ושורשים', ['513043959765491587c1142fd5df11c0:2', 'f83235f7496948fdb9c010dcffd2df7c:2', 'f83235f7496948fdb9c010dcffd2df7c:9']],
  ['כיתה ח׳ — משוואות ושורשים', ['073071967146416e8db6fd2da0368279:5', '3ea6f3dc9fc341f68c73a66d15998195:3']],
  ['כיתה ט׳ — חוקי חזקות', ['5e3746f315124a4eab2a8625c4f56d98:2', '5e3746f315124a4eab2a8625c4f56d98:23', '71679d07b2424f9f8acea50fca7f5a13:26']],
] as const;
for (const [index, [title, ids]] of samples.entries()) {
  const grade = index + 7;
  test('the grade ' + grade + ' Word sample reproduces exactly with native formulas', async () => {
    const questions = ids.map(id => {
      const [pdfId, number] = id.split(':');
      const question = bank.sheets[pdfId].questions[number];
      assert.equal(question.grade, grade);
      return question;
    });
    const bytes = Buffer.from(await createTeacherDocx({ questions, title, includeAnswers: true, showLevel: true }));
    assert.ok(bytes.equals(readFileSync(new URL('docs/teacher-word-samples/grade-' + grade + '.docx', root))));
    const xml = bytes.toString();
    assert.equal((xml.match(/<m:oMath>/g) || []).length, [25, 22, 22][index]);
    for (const element of ['<m:f>', '<m:rad>', '<m:sSup>', '<w:bidi/>', 'תשובות סופיות']) assert.ok(xml.includes(element));
    assert.doesNotMatch(xml, /word\/media|documentProtection|altChunk/);
  });
}
