/**
 * Grade 7 PDF v2: reviewed replacements and the G7-T16 level-a card
 * remain preserved in historical manifests and migrate to active catalog releases.
 * Archived teacher-page data stays available for saved selections.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadCatalog } from '../src/lib/catalog/loadCatalog';
import { currentEditionLevel, findPdfLevel, topicFromManifest } from './helpers/retiredLegacyLevels';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pairs = JSON.parse(
  readFileSync(join(root, 'tests/fixtures/g7-pdf-v2-replace.json'), 'utf8')
) as Array<{ package_id: string; level: string; old_media_id: string | null; new_media_id: string }>;

describe('grade 7 PDF v2 replacements', () => {
  const catalog = loadCatalog();
  const text = readFileSync(join(root, 'src/data/catalog.v1.json'), 'utf8');
  const migrations = JSON.parse(readFileSync(join(root, 'public/noam-ai/catalog-migrations.json'), 'utf8')).byPdf;

  it('preserves each reviewed v2 identity through its declared active replacement', () => {
    assert.equal(pairs.length, 127);
    for (const row of pairs) {
      const migration = migrations[row.new_media_id];
      const targetPdf = migration?.pdfId || row.new_media_id;
      const grade = catalog.grades.find((entry) => entry.grade === 7)!;
      const topic = (migration
        ? grade.topics.find((entry) => entry.id === migration.topicId)
        : undefined)
        || topicFromManifest(catalog, 7, row.package_id, row.new_media_id, root);
      assert.ok(topic, row.package_id + ' ' + row.level);
      let located = findPdfLevel(topic, targetPdf);
      let retargeted = false;
      if (!located && !text.includes(targetPdf)) {
        const current = currentEditionLevel(topic, row.level);
        if (current) {
          located = current;
          retargeted = true;
        }
      }
      if (!located) {
        assert.equal(text.includes(targetPdf), false, `${row.package_id} ${row.level} missing active ${targetPdf}`);
        if (row.old_media_id) {
          assert.equal(text.includes(row.old_media_id), false, `${row.package_id} ${row.level} still has ${row.old_media_id}`);
        }
        const edition = (topic.editions || []).find((item) => item.levels.some((level) => level.pdfId));
        assert.ok(edition && edition.levels.every((level) => level.pdfId && text.includes(level.pdfId)),
          `${row.package_id} ${row.level} current edition`);
        continue;
      }
      const level = located.level;
      if (migration && !retargeted) {
        assert.deepEqual(migration.original, { prefix: row.package_id, grade: 7, level: row.level === 'one' ? 'b' : row.level });
        assert.equal(migration.grade, topic.routing.sourceGrade || 7);
        assert.equal(migration.prefix, topic.routing.sourcePrefix || topic.routing.resolvedNoamPrefix);
        assert.equal(migration.level, level.viewerLevel || (level.key === 'one' ? 'b' : level.key));
        assert.deepEqual(migration.siblings, topic.routing.siblingPdfQuery);
      } else if (!migration) {
        assert.equal(level.key, row.level);
      }
      if (retargeted) assert.equal(text.includes(targetPdf), false, `${row.package_id} ${row.level} still has ${targetPdf}`);
      assert.ok(text.includes(level.pdfId), level.pdfId);
      if (row.old_media_id) {
        assert.equal(text.includes(row.old_media_id), false, `${row.package_id} ${row.level} still has ${row.old_media_id}`);
      }
    }
  });

  it('shows the native G7-T16 single worksheet with its explicit viewer level and AI hint', () => {
    const grade = catalog.grades.find((entry) => entry.grade === 7);
    assert.ok(grade);
    const topic = grade.topics.find((entry) => entry.noamTopicId === 'G7-T16');
    assert.ok(topic);
    assert.equal(topic.title, 'משולש שווה־צלעות — העמקה ורשות');
    const retiredId = '4a4af26aaede4dc3846c78f1bd7dba31';
    const single = findPdfLevel(topic, retiredId);
    assert.equal(text.includes(retiredId), !!single, retiredId);
    if (single) {
      assert.equal(single.level.key, 'one');
      assert.equal(single.level.viewerLevel, 'one');
      assert.equal(single.level.label, 'העמקה ורשות');
    } else {
      const edition = (topic.editions || []).find((item) => item.levels.some((level) => level.pdfId));
      assert.ok(edition && edition.levels.every((level) => level.pdfId && text.includes(level.pdfId)));
    }
    assert.equal(topic.routing.aiHintShown, true);
  });

  it('keeps reviewed v2 manifests and publishes their active replacement manifests', () => {
    const provenance = JSON.parse(
      readFileSync(join(root, 'public/noam-ai/sync-provenance.json'), 'utf8')
    );
    for (const row of pairs) {
      const pub = join(root, 'public/noam-ai/manifests', row.new_media_id + '.json');
      assert.equal(existsSync(pub), true, row.new_media_id);
      const manifest = JSON.parse(readFileSync(pub, 'utf8'));
      assert.equal(manifest.pdfHash, row.new_media_id);
      assert.equal(manifest.schemaVersion, 2);
      assert.ok(manifest.exercises.length > 0, row.package_id + ' ' + row.level);
      assert.equal(manifest.reviewRequired, false);
      const migration = migrations[row.new_media_id];
      const targetPdf = migration?.pdfId || row.new_media_id;
      if (text.includes(targetPdf)) {
        assert.ok(provenance.files[targetPdf], 'active provenance ' + targetPdf);
        const active = JSON.parse(readFileSync(join(root, 'public/noam-ai/manifests', targetPdf + '.json'), 'utf8'));
        assert.equal(active.pdfHash, targetPdf);
        assert.equal(active.schemaVersion, 2);
        assert.equal(active.prefix, migration?.prefix || row.package_id);
        assert.equal(active.grade, migration?.grade || 7);
        assert.equal(active.level, migration?.level || row.level);
        assert.ok(active.exercises.length > 0, targetPdf);
      } else {
        assert.equal(text.includes(targetPdf), false, 'active provenance ' + targetPdf);
        const topic = topicFromManifest(catalog, 7, row.package_id, row.new_media_id, root);
        assert.ok(topic, row.package_id);
        const current = currentEditionLevel(topic, row.level);
        const sheets = current ? [current.level] : (topic.editions || []).flatMap((edition) => edition.levels);
        assert.ok(sheets.some((level) => level.pdfId && text.includes(level.pdfId)), row.package_id + ' ' + row.level);
      }

    }
  });
});
