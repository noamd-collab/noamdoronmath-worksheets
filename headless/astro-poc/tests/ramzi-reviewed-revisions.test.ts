import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import revisions from '../src/data/ramzi-reviewed-revisions.json';
import { matchesHintDigests, parsePartialHintIndex } from '../src/lib/partialWorksheetHints.ts';

const otherHash = 'f'.repeat(64);

test('each reviewed correction keeps the old hints visible and is bound to its printed source', async () => {
  assert.equal(Object.keys(revisions).length, 180);
  const boundSources = new Set<string>();
  for (const [id, revision] of Object.entries(revisions)) {
    const path = new URL('../public/noam-ai/partial-hints/' + revision.pdfId + '.json', import.meta.url);
    const index = parsePartialHintIndex(JSON.parse(readFileSync(path, 'utf8')), revision.pdfId);
    assert.ok(index, id);
    const item = index.items.find(entry => entry.exerciseId === id);
    assert.ok(item, id);
    assert.match(revision.bindingSha256, /^[a-f0-9]{64}$/, id);
    assert.ok(!boundSources.has(revision.bindingSha256), id);
    boundSources.add(revision.bindingSha256);
    const before = item.hintSha256;
    const after = revision.hintSha256;
    assert.equal(after.length, 3);
    assert.equal(new Set(after).size, 3);
    for (const hash of after) assert.match(hash, /^[a-f0-9]{64}$/);
    assert.notDeepEqual(before, after, id);
    assert.ok(await matchesHintDigests(index, item, before), id);
    assert.ok(await matchesHintDigests(index, item, after), id);
    for (let mask = 1; mask < 7; mask++) {
      const mixed = before.map((hash, n) => mask & (1 << n) ? hash : after[n]);
      const unchanged = [before, after].some(row => row.every((hash, n) => hash === mixed[n]));
      assert.equal(await matchesHintDigests(index, item, mixed), unchanged, id);
    }
    for (let n = 0; n < 3; n++) {
      const edited = after.slice();
      edited[n] = otherHash;
      assert.equal(await matchesHintDigests(index, item, edited), false, id);
    }
    for (const field of ['pdfId', 'pdfSha256', 'canonicalSourceSha256', 'editionId']) {
      assert.equal(await matchesHintDigests({ ...index, [field]: otherHash }, item, after), false, id);
    }
    for (const field of ['exerciseId', 'canonicalItemId', 'canonicalQuestionSha256', 'sourceExerciseSha256']) {
      assert.equal(await matchesHintDigests(index, { ...item, [field]: otherHash }, after), false, id);
    }
    assert.equal(await matchesHintDigests(index, { ...item, hintSha256: [otherHash, before[1], before[2]] }, after), false, id);
    assert.equal(await matchesHintDigests(index, item, []), false);
    assert.equal(await matchesHintDigests(index, item, after.slice(0, 2)), false);
    assert.equal(await matchesHintDigests(index, item, after.slice().reverse()), false);
  }
});
