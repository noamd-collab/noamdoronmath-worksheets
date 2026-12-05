import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { catalogForWorksheetsClient } from '../src/lib/catalog/clientCatalog.ts';
import { loadCatalog } from '../src/lib/catalog/loadCatalog.ts';
import { topicWorksheetEditionLinks } from '../src/lib/topicWorksheetEditions.ts';

describe('catalog sent to the worksheets page', () => {
  it('keeps the elementary family on grade 1 and drops the middle-school payload', () => {
    const full = loadCatalog();
    const slim = catalogForWorksheetsClient(full, 1);
    assert.deepEqual(slim.grades.map((g) => g.grade), [1, 2, 3, 4, 5, 6]);
    assert.equal(slim.ramziActivation, undefined);
    assert.equal(slim.ramziHintCorrection, undefined);
    assert.equal(slim.reviewedRamziActivations, undefined);
    assert.ok((slim.elementaryPrintTopics ?? []).every((row) => row.grade <= 6));
    const fullBytes = Buffer.byteLength(JSON.stringify(full));
    const slimBytes = Buffer.byteLength(JSON.stringify(slim));
    assert.ok(slimBytes < fullBytes / 2, `slim ${slimBytes} is not under half of ${fullBytes}`);
  });

  it('keeps the same grade-1 worksheet links', () => {
    const full = loadCatalog();
    const slim = catalogForWorksheetsClient(full, 1);
    const topic = full.grades.find((g) => g.grade === 1)!.topics.find((t) => t.parent === undefined)!;
    const back = '/worksheets?grade=1';
    assert.deepEqual(
      topicWorksheetEditionLinks(slim, 1, topic.id, back),
      topicWorksheetEditionLinks(full, 1, topic.id, back),
    );
  });
});
