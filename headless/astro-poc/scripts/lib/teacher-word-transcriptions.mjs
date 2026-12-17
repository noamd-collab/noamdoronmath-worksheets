import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const read = path => JSON.parse(readFileSync(path, 'utf8'));

// A Word transcription and its printed PDF have different hashes. Check the
// pinned transcription before reading questions or resolving any diagram URL.
export function loadWordTranscription(directory, pdfId, record, original) {
  assert.match(pdfId, /^[a-f0-9]{32}$/);
  assert.equal(record.source, pdfId + '.json');
  assert.equal(record.pdfSha256, original.sourceSha256, pdfId + ': PDF changed');
  assert.equal(record.pdfUrl, original.pdfUrl);
  assert.equal(original.answerMap.sourceSha256, record.pdfSha256);
  const bytes = readFileSync(join(directory, record.source));
  assert.equal(digest(bytes), record.sourceSha256, pdfId + ': transcription changed');
  const sheet = JSON.parse(bytes);
  assert.equal(sheet.sourceSha256, record.pdfSha256);
  assert.equal(sheet.answerSourceSha256, original.answerSourceSha256, pdfId + ': answers changed');
  const numbers = [...new Set(original.questions.map(q => q.q))];
  assert.deepEqual(Object.keys(sheet.questions), numbers.map(String), pdfId + ': whole-question coverage');
  assert.deepEqual(original.answerMap.questions.map(a => a.q), numbers, pdfId + ': answer coverage');
  assert.equal(record.questionCount, numbers.length);
  assert.equal(record.partCount, Object.values(sheet.questions).reduce((sum, q) => sum + q.items.length, 0));
  if (original.grade <= 6) {
    assert.equal(record.grade, original.grade);
    // The answer map also pins supplemental answer documents used in print.
    assert.equal(record.answerMapSha256, digest(JSON.stringify(original.answerMap)), pdfId + ': answer map changed');
  }
  for (const [index, n] of numbers.entries()) {
    const q = sheet.questions[n], answer = original.answerMap.questions[index];
    assert.equal(q.q, n);
    assert.equal(q.grade, original.grade);
    assert.equal(q.topic, original.topic);
    assert.equal(q.levelLabel, original.levelLabel);
    assert.ok(answer.crops?.length && !answer.unavailableReason, q.id + ': missing print answer');
    const parts = original.questions.filter(p => p.q === n);
    const labels = parts.map(p => p.part).filter(Boolean);
    // Some elementary questions are picked as a whole but their separate
    // answer document names each part. Retain its order if items are split.
    const expected = labels.length ? labels : q.items.length === 1 && !q.items[0].label ? [''] : answer.parts;
    assert.deepEqual(q.items.map(item => item.label || ''), expected, q.id + ': item order');
    assert.ok(q.items.length && [q, ...q.items].some(p => p.text?.trim() || p.table), q.id + ': empty exercise');
    if (original.grade === 9) {
      assert.deepEqual(labels, answer.parts);
      assert.deepEqual(record.questions[n], {
        parts: labels, pages: [...new Set(parts.map(p => p.page))], answerPage: answer.crops[0].page,
      }, q.id + ': factoring PDF references changed');
    }
  }
  return sheet;
}

export function buildTranscribedWordSheets(app, catalog) {
  const active = new Map();
  for (const { grade, topics } of catalog.grades) for (const topic of topics) {
    for (const entry of topic.sheets) active.set(entry.pdfId, { grade, topicId: topic.id, level: entry.level });
  }
  const result = {};
  for (const scope of ['elementary', 'factoring']) {
    const directory = join(app, '../../tools/teacher-word-content', scope);
    const manifest = read(join(directory, 'manifest.json'));
    assert.equal(manifest.schemaVersion, 1);
    for (const [pdfId, record] of Object.entries(manifest.sheets)) {
      assert.ok(active.has(pdfId) && !result[pdfId], pdfId + ': inactive or duplicate transcription');
      const original = read(join(app, 'public/teachers/sheets', pdfId + '.json'));
      const { grade, topicId, level } = original;
      assert.equal(original.pdfId, pdfId);
      assert.ok(scope === 'elementary' ? grade >= 1 && grade <= 6 : grade === 9 && !original.juniorEdition);
      assert.deepEqual({ grade, topicId, level }, active.get(pdfId), pdfId + ': catalog mismatch');
      assert.deepEqual([record.topicId, record.level], [topicId, level]);
      result[pdfId] = loadWordTranscription(directory, pdfId, record, original);
    }
  }
  return result;
}

export function validateTranscribedFigure(figure, grade, bytes, approved = false) {
  const { sha256, displayWidthPx } = figure;
  // The two grade 6 crops predate the scoped directories. Keep the exact approved URLs.
  const scope = approved ? '' : grade <= 6 ? 'elementary/' : 'factoring/';
  assert.match(sha256, /^[a-f0-9]{64}$/);
  assert.equal(figure.url, '/teachers/word-figures/' + scope + sha256 + '.png');
  assert.ok(bytes.length >= 33 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])), 'Expected PNG');
  const w = bytes.readUInt32BE(16), h = bytes.readUInt32BE(20);
  assert.ok(Number.isFinite(displayWidthPx) && displayWidthPx > 0);
  // Match the browser rasterizer's size limits so a bad crop fails the build.
  assert.ok(w > 0 && h > 0 && w * h <= 4000000 && Math.min(w, displayWidthPx, 480) * h / w < 700,
    figure.url + ': invalid Word figure size');
}
