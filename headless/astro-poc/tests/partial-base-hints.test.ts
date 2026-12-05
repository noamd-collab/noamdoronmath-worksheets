import assert from 'node:assert/strict';
import { test } from 'node:test';
import bindings from '../src/data/partial-base-hint-bindings.v1.json';
import catalog from '../src/data/catalog.v1.json';
import sources from '../src/data/ramzi-section-index.v1.json';
import type { CatalogV1 } from '../src/lib/catalog/types';
import { matchesBaseCatalog, matchesHintSource } from '../src/lib/partialBaseHints';

test('pre-edition hint bindings follow the exact catalog family and PDF source', () => {
  const measured: Record<string,{editionId:string;pdfSha256:string}> = sources;
  for (const [familyKey, family] of Object.entries(bindings)) {
    const [grade,topicId] = familyKey.split(':').map(Number);
    const topic = (catalog as unknown as CatalogV1).grades.find(group => group.grade === grade)!.topics.find(row => row.id === topicId)!;
    for (const [key, level] of Object.entries(family.levels)) {
      const printed = topic.levels.find(item => item.key === key)!;
      const hints = { ...level, level:key, editionId:family.editionId };
      const source = { ...hints, ...measured[level.pdfId] };
      assert.equal(source.editionId,'legacy');
      assert(matchesHintSource(hints,source));
      assert(!matchesHintSource({...hints,canonicalSourceSha256:'0'.repeat(64)},source));
      assert(!matchesHintSource({...hints,editionId:'ms-unrelated'},source));
      assert(!matchesHintSource({...hints,pdfId:'0'.repeat(32)},source));
      assert(matchesBaseCatalog({grade,topic},printed,hints));
      assert(!matchesBaseCatalog({grade,topic:{...topic,id:-1}},printed,hints));
      assert(!matchesBaseCatalog({grade,topic:{...topic,levels:[printed,printed,printed]}},printed,hints));
    }
  }
});
