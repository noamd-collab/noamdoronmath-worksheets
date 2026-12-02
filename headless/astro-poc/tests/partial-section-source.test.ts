import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parseSectionIndex } from '../src/lib/partialRamziSource.ts';
import { availableSections } from '../src/scripts/partialWorksheetReader.ts';
import type { PartialHintIndex, VerifiedHints } from '../src/lib/partialWorksheetHints.ts';
import registry from '../src/data/ramzi-section-index.v1.json';

const id = 'a4530cc5013a48ddace0448e2006bc15';
const sourceBase = new URL('../public/noam-ai/section-chat/',import.meta.url);

test('every allowlisted PDF has a byte-pinned, valid source map of the registered length', () => {
  const sheets = Object.entries(registry);
  assert.ok(sheets.length);
  for (const [pdfId,binding] of sheets) {
    const bytes = readFileSync(new URL(pdfId+'.json',sourceBase));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),binding.sha256,pdfId);
    assert.ok(parseSectionIndex(JSON.parse(bytes.toString('utf8')),pdfId,binding),pdfId);
  }
});

test('sections remain available with an empty hint bank and use existing printed pin positions when present', () => {
  const binding = registry[id];
  const raw = JSON.parse(readFileSync(new URL(id+'.json',sourceBase),'utf8'));
  const source = parseSectionIndex(raw,id,binding)!;
  assert.ok(source);
  const old = JSON.parse(readFileSync(new URL('../public/noam-ai/partial-hints/'+id+'.json',import.meta.url),'utf8')) as PartialHintIndex;
  const sections = availableSections(old,new Map(),source);
  assert.equal(sections.length,binding.sections);
  assert.ok(sections.every(s=>s.source && !s.hints));
  const pin = old.items[0];
  const shifted = {...pin, pin:{...pin.pin, y:0.1234}};
  const hints: VerifiedHints = ['ראשון','שני','שלישי'];
  const withHints = availableSections({...old,items:[shifted]},new Map([[pin.exerciseId,hints]]),source);
  const exact = withHints.find(s=>s.exerciseId===pin.exerciseId)!;
  assert.equal(exact.pin.y,shifted.pin.y);
  assert.deepEqual(exact.hints,hints);
  assert.deepEqual(availableSections(old,new Map(),null),[]);
  assert.equal(availableSections(old,new Map([[pin.exerciseId,hints]]),null).length,1);
  assert.equal(parseSectionIndex({...raw,pdfSha256:'0'.repeat(64)},id,binding),null);
  const changed=structuredClone(raw);
  changed.questions[0].items[0].id = changed.questions[1].items[0].id;
  assert.equal(parseSectionIndex(changed,id,binding),null);
});
