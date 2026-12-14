import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import registry from '../src/data/ramzi-section-index.v1.json';
import { loadCatalog } from '../src/lib/catalog/loadCatalog';
import { studentFacingEditions } from '../src/lib/catalog/editions';
import { parseSectionIndex } from '../src/lib/partialRamziSource';
import { topicWorksheetEditionLinks } from '../src/lib/topicWorksheetEditions';

const publicAssets = new URL('../public/noam-ai/', import.meta.url);
const bindings: Record<string, { sections: number; editionId: string; pdfSha256: string; sha256: string }> = registry;

test('junior PDFs keep their full viewer or a stored-hint link without exposing section chat', () => {
  const catalog = loadCatalog();
  const panelPdfs = new Set<string>();
  const checkedFigures = new Set<string>();
  for (const grade of catalog.grades.filter(g => g.grade >= 7 && g.grade <= 9)) {
    for (const topic of grade.topics) {
      const links = topicWorksheetEditionLinks(catalog, grade.grade, topic.id, '/worksheets');
      for (const edition of studentFacingEditions(topic, grade.grade)) {
        const group = links.find(link => link.editionId === edition.editionId)!;
        for (const level of edition.levels) {
          const id = level.pdfId;
          const link = group.levels.find(link => link.key === level.key)!;
          if (edition.routing.usesViewer) {
            const url = new URL(link.href, 'https://example.test');
            assert.equal(url.searchParams.get('pdf'), id);
            const manifest = JSON.parse(readFileSync(new URL('manifests/' + id + '.json', publicAssets), 'utf8'));
            assert(manifest.exercises.length > 0, 'missing full-viewer exercises for ' + id);
            continue;
          }
          assert.equal(link.href, catalog.config.pdfBase + id + '.pdf');
          assert.equal('sectionChat' in link, false);
          assert.equal(link.partialHints?.href, '/ramzi-partial?pdf=' + id);
          assert.equal(link.partialHints?.label, 'רמזים');
          const binding = bindings[id];
          assert(binding, 'no tutor source for ' + id);
          assert.equal(binding.editionId, edition.editionId);
          if ('pdfSha256' in level) assert.equal(binding.pdfSha256, level.pdfSha256);
          panelPdfs.add(id);

          const bytes = readFileSync(new URL('section-chat/' + id + '.json', publicAssets));
          assert.equal(createHash('sha256').update(bytes).digest('hex'), binding.sha256);
          const body = JSON.parse(bytes.toString('utf8'));
          const source = parseSectionIndex(body, id, binding);
          assert(source, 'invalid question identities or coordinates for ' + id);
          const items = new Map(source.questions.flatMap(q => q.items.map(i => [i.id, i] as const)));
          if (link.partialHints) {
            const old = JSON.parse(readFileSync(new URL('partial-hints/' + id + '.json', publicAssets), 'utf8'));
            for (const pin of old.items) {
              assert.equal(items.get(pin.exerciseId)?.part, pin.part, 'saved hint must select the same section');
            }
          }
          for (const q of body.questions) for (const section of [q, ...q.items]) {
            const sha = section.figureSha256;
            if (!sha || checkedFigures.has(sha)) continue;
            assert.match(sha, /^[0-9a-f]{64}$/);
            const jpeg = readFileSync(new URL('section-figures/' + sha + '.jpg', publicAssets));
            assert(jpeg.length > 0 && jpeg.length <= 220000);
            assert.equal(createHash('sha256').update(jpeg).digest('hex'), sha);
            checkedFigures.add(sha);
          }
        }
      }
    }
  }
  assert.deepEqual(panelPdfs, new Set(Object.keys(bindings)));
});
