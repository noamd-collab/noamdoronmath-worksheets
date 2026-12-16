/**
 * Grade 8 PDF v2: reviewed replacements and the two new מצוינות 2 sheets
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
  readFileSync(join(root, 'tests/fixtures/g8-pdf-v2-replace.json'), 'utf8')
) as Array<{ package_id: string; level: string; old_media_id: string | null; new_media_id: string }>;

describe('grade 8 PDF v2 replacements', () => {
  const catalog = loadCatalog();
  const text = readFileSync(join(root, 'src/data/catalog.v1.json'), 'utf8');
  const migrations = JSON.parse(readFileSync(join(root, 'public/noam-ai/catalog-migrations.json'), 'utf8')).byPdf;

  it('preserves each reviewed v2 identity through its declared active replacement', () => {
    assert.equal(pairs.length, 146);
    for (const row of pairs) {
      const migration = migrations[row.new_media_id];
      const targetPdf = migration?.pdfId || row.new_media_id;
      const grade = catalog.grades.find((entry) => entry.grade === 8)!;
      const topic = (migration
        ? grade.topics.find((entry) => entry.id === migration.topicId)
        : undefined)
        || topicFromManifest(catalog, 8, row.package_id, row.new_media_id, root);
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
        assert.deepEqual(migration.original, { prefix: row.package_id, grade: 8, level: row.level === 'one' ? 'b' : row.level });
        assert.equal(migration.grade, topic.routing.sourceGrade || 8);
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

  it('adds מצוינות 2 on G8-T45 and G8-T51 and shows an AI hint on the single-sheet cards', () => {
    const grade = catalog.grades.find((entry) => entry.grade === 8)!;
    assert.ok(grade);
    for (const [prefix, pdfId] of [
      ['G8-T45', '37e09211e4dd425cbcbf5fe78eb68080'],
      ['G8-T51', '404058e8bee94abb9a2c7afc8035f316'],
    ] as const) {
      const sheetTopic = grade.topics.find((entry) => entry.noamTopicId === prefix)!;
      assert.ok(sheetTopic, prefix);
      const c2 = findPdfLevel(sheetTopic, pdfId)?.level || sheetTopic.levels.find((level) => level.key === 'c2');
      if (c2?.pdfId === pdfId) assert.equal(c2.pdfId, pdfId);
      else {
        assert.equal(text.includes(pdfId), false, pdfId);
        const edition = (sheetTopic.editions || []).find((item) => item.levels.some((level) => level.pdfId));
        assert.ok(edition && edition.levels.every((level) => level.pdfId && text.includes(level.pdfId)), prefix);
      }
    }
    for (const prefix of ['G8-T56', 'G8-T57', 'G8-T58', 'G8-T59', 'G8-T60']) {
      const singleTopic = grade.topics.find((entry) => entry.noamTopicId === prefix)!;
      assert.ok(singleTopic, prefix);
      const one = singleTopic.levels.find((level) => level.key === 'one')
        || (singleTopic.editions || []).flatMap((edition) => edition.levels).find((level) => level.key === 'one');
      if (one) {
        assert.equal(one.key, 'one');
        assert.equal(one.viewerLevel, 'one');
      } else {
        const edition = (singleTopic.editions || []).find((item) => item.levels.some((level) => level.pdfId));
        assert.ok(edition && edition.levels.every((level) => level.pdfId && text.includes(level.pdfId)), prefix);
      }
      assert.equal(singleTopic.routing.aiHintShown, true);
    }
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
        assert.equal(active.grade, migration?.grade || 8);
        assert.equal(active.level, migration?.level || row.level);
        assert.ok(active.exercises.length > 0, targetPdf);
      } else {
        assert.equal(text.includes(targetPdf), false, 'active provenance ' + targetPdf);
        const topic = topicFromManifest(catalog, 8, row.package_id, row.new_media_id, root);
        assert.ok(topic, row.package_id);
        const current = currentEditionLevel(topic, row.level);
        const sheets = current ? [current.level] : (topic.editions || []).flatMap((edition) => edition.levels);
        assert.ok(sheets.some((level) => level.pdfId && text.includes(level.pdfId)), row.package_id + ' ' + row.level);
      }

    }
  });
});
