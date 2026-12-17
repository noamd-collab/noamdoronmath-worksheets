/**
 * HEADLESS-MIGRATION-13 — same-origin static manifest sync gates.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { loadCatalog } from '../src/lib/catalog/loadCatalog';
import { studentFacingEditions } from '../src/lib/catalog/editions';
import { partialHintCount } from '../src/lib/catalog/partialHints';
import retired from '../src/data/retired-junior-worksheet-redirects.json';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
const provenancePath = join(pub, 'noam-ai', 'sync-provenance.json');

describe('same-origin static manifests (HEADLESS-MIGRATION-13)', () => {
  it('viewer prefers local manifests with easy GitHub rollback flag', () => {
    const html = readFileSync(join(pub, 'worksheet-viewer-noam.html'), 'utf8');
    assert.ok(html.includes('HEADLESS_USE_LOCAL_MANIFESTS = true'));
    assert.ok(html.includes('"./noam-ai/manifests/"'));
    assert.ok(html.includes('HEADLESS_LEGACY_INDEX'));
    assert.ok(html.includes('"./legacy-github/index.html"'));
  });

  it('audits every student PDF independently of the legacy mirror inventory', () => {
    const summary = execFileSync(process.execPath, [join(root, 'scripts/sync-github-static.mjs'), 'check'], {
      encoding: 'utf8',
    });
    const { selection, files, retainedLegacy } = JSON.parse(readFileSync(provenancePath, 'utf8'));
    const frozen = Object.keys(retired);
    assert.equal(selection.archivedCount, frozen.length);
    assert.equal(Object.keys(files).length, selection.count + frozen.length);
    for (const id of frozen) assert.ok(files[id] && !retainedLegacy[id], id);

    const seen = new Set<string>();
    const counts = { mirrored: 0, reviewed: 0, partial: 0, sections: 0 };
    for (const { grade, topics } of loadCatalog().grades) {
      if (grade < 7 || grade > 9) continue;
      for (const topic of topics) for (const edition of studentFacingEditions(topic, grade)) {
        for (const level of edition.levels) {
          const id = level.pdfId;
          assert.ok(!Object.hasOwn(retired, id), id);
          if (seen.has(id)) continue;
          seen.add(id);
          const n = partialHintCount(edition, level, {grade, topic});
          if (n) {
            counts.partial++;
            counts.sections += n;
          } else {
            assert.ok(edition.routing.usesViewer && edition.routing.aiHintShown, id);
            assert.notEqual(!!files[id], !!retainedLegacy[id], id);
            counts[files[id] ? 'mirrored' : 'reviewed']++;
            const bytes = readFileSync(join(pub, 'noam-ai/manifests', id + '.json'), 'utf8');
            counts.sections += JSON.parse(bytes).exercises.length;
          }
        }
      }
    }
    const { sha256, ...actual } = selection.junior;
    assert.match(sha256, /^[0-9a-f]{64}$/);
    assert.deepEqual(actual, { ...counts, sheets: seen.size });
    assert.ok(summary.includes('Junior: ' + seen.size + ' PDFs'));
    assert.ok(existsSync(join(pub, 'legacy-github/index.html')));
  });
});
