import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const shaPattern = /^[a-f0-9]{64}$/;

function sectionFigure(question, supplement) {
  if (!question.figureSha256) return [];
  // A full-width crop includes prose and equations. Only reuse a tightly
  // measured diagram, or a reviewed subregion of the matching PDF page.
  const crop = question.figureCrops[0];
  if (crop.w < 1) {
    assert.ok(question.figureIds.length && crop.w > 0);
    const sha256 = question.figureSha256;
    assert.match(sha256, shaPattern);
    return [{ url: '/noam-ai/section-figures/' + sha256 + '.jpg', sha256, displayWidthPx: Math.round(794 * crop.w) }];
  }
  const isolated = supplement.diagrams?.[question.q];
  if (isolated === null) return []; // reviewed text-only region
  assert.ok(isolated, 'Missing isolated Word diagram');
  const { box, sha256 } = isolated;
  assert.match(sha256, shaPattern);
  assert.ok(box.w > 0 && box.w < 1 && box.h > 0 && box.x >= 0 && box.x + box.w <= 1);
  // Allow one pixel of padding on the A4 page at 96 dpi.
  assert.ok(question.figureCrops.some(c => c.page === box.page && box.y >= c.y - .001 && box.y + box.h <= c.y + c.h + .001));
  return [{ url: '/teachers/word-figures/' + sha256 + '.png', sha256, displayWidthPx: Math.round(794 * box.w) }];
}

function sectionPrompt(question, supplement) {
  const { q, stem } = question;
  const lines = stem.split('\n');
  const count = supplement.exampleLines?.[q];
  const example = count ? { title: lines.shift(), lines: lines.splice(0, count) } : supplement.examples?.[q];
  const text = lines.shift();
  assert.ok(text?.trim());
  const rows = supplement.tableRows?.[q];
  assert.equal(lines.length, rows ? rows + 1 : 0, 'Unexpected Word stem structure');
  const table = rows ? { head: lines.shift().split(' | '), rows: lines.map(line => line.split(' | ')) } : undefined;
  return { text, example, table, figures: sectionFigure(question, supplement) };
}

function nativePrompt(question, source, folder, publicDir) {
  const { text, example, table } = question;
  const figures = (source.figures || []).filter(f => f.question === question.id).map(f => {
    assert.match(f.svg, /^figures\/[A-Za-z0-9_-]+\.svg$/);
    const url = folder + '/' + f.svg;
    return { url, sha256: sha(readFileSync(join(publicDir, url))), displayWidthPx: Math.round(f.view.width_px) };
  });
  return { text, example, table, figures };
}

function loadPrompts(publicDir, sheet, level, supplement) {
  const { pdfId, editionId, grade, topicId } = sheet;
  const section = join(publicDir, 'noam-ai/section-chat', pdfId + '.json');
  const isSection = existsSync(section);
  const identity = read(isSection ? section : join(publicDir, 'noam-ai/manifests', pdfId + '.json'));
  assert.deepEqual([identity.grade, identity.topicId, identity.level, identity.editionId], [grade, topicId, level.key, editionId], pdfId);
  if (isSection) {
    assert.equal(identity.pdfId, pdfId);
    assert.equal(identity.pdfSha256, level.pdfSha256);
    assert.equal(identity.sourceSha256, level.sourceSha256);
  } else {
    assert.equal(identity.pdfHash, pdfId);
    assert.equal(identity.sourceSha256, level.pdfSha256);
    assert.equal(identity.sourceNativeExportSha256, level.nativeExportSha256);
    assert.equal(identity.nativeExportSha256, supplement.promptSha256);
    assert.match(identity.nativeExportUrl, /^\/noam-ai\/native\/[A-Za-z0-9_-]+\/[abc]\/noam-ai\.json$/);
  }
  const bytes = readFileSync(isSection ? section : join(publicDir, identity.nativeExportUrl));
  assert.equal(sha(bytes), supplement.promptSha256, pdfId + ': Word prompts changed');
  const source = isSection ? identity : JSON.parse(bytes);
  return source.questions.map(question => ({
    q: question.q ?? question.label, items: question.items,
    ...(isSection ? sectionPrompt(question, supplement) : nativePrompt(question, source, dirname(identity.nativeExportUrl), publicDir)),
  }));
}

// Reuse the published questions. The reviewed supplements contain the printed
// answers, layout boundaries and only what the public prompt files omit.
export function buildJuniorWordSheets(app, catalog) {
  const directory = join(app, '../../tools/teacher-word-content/junior');
  const publicDir = join(app, 'public');
  const contexts = read(join(directory, 'context.json'));
  const registry = read(join(app, '../catalog/worksheet-editions.v1.json'));
  const editions = new Map(registry.editions.flatMap(e => e.levels.map(level => [level.pdfId, { edition: e, level }])));
  const result = {};
  for (const { grade, topics } of catalog.grades.filter(g => [7, 8, 9].includes(g.grade))) {
    const supplements = read(join(directory, 'grade-' + grade + '.json'));
    for (const topic of topics) for (const meta of topic.sheets.filter(s => s.juniorEdition)) {
      const { pdfId } = meta;
      const supplement = supplements[pdfId];
      assert.ok(supplement && !result[pdfId], pdfId + ': missing or duplicate junior source');
      delete supplements[pdfId];
      const { edition, level } = editions.get(pdfId);
      const sheet = read(join(publicDir, 'teachers/sheets', pdfId + '.json'));
      const key = [grade, topic.id, meta.level, meta.editionId];
      assert.deepEqual([edition.grade, edition.topicId, level.key, edition.editionId], key, pdfId);
      assert.deepEqual([sheet.grade, sheet.topicId, sheet.level, sheet.editionId], key, pdfId);
      assert.ok(sheet.juniorEdition && sheet.pdfId === pdfId);
      assert.match(supplement.proofSha256, shaPattern);
      assert.equal(supplement.sourceSha256, level.sourceSha256);
      for (const hash of [meta.expectedSha256, sheet.sourceSha256, sheet.answerSourceSha256, supplement.pdfSha256]) {
        assert.equal(hash, level.pdfSha256, pdfId + ': Word PDF or answers changed');
      }
      const prompts = loadPrompts(publicDir, sheet, level, supplement);
      const numbers = prompts.map(p => p.q);
      assert.deepEqual(numbers, Object.keys(supplement.answers).map(Number), pdfId);
      assert.deepEqual(numbers, sheet.questions.map(p => p.q), pdfId);
      assert.deepEqual(numbers, sheet.answerMap.questions.map(p => p.q), pdfId);
      const questions = {};
      for (const { q, text, example, table, figures, items } of prompts) {
        const id = pdfId + ':' + q;
        const answers = supplement.answers[q];
        assert.deepEqual(items.map(p => p.part ?? p.label), Object.keys(answers), id);
        const question = {
          id, q, grade, topic: topic.title, levelLabel: meta.levelLabel,
          text, ...(example && { example }), ...(table && { table: { kind: 'data', direction: 'rtl', ...table } }),
          ...(figures.length === 1 ? { figure: figures[0] } : figures.length ? { figures } : {}),
          items: items.map(p => {
            const label = p.part ?? p.label;
            return { label, text: p.text, answer: answers[label] };
          }),
        };
        // Standalone selections need only the cited result, never an extra exercise.
        const prose = [text, ...items.map(p => p.text), ...(table?.rows.flat() || [])].join('\n');
        for (const match of prose.matchAll(/שאלה\s+(\d+)/g)) {
          const n = Number(match[1]);
          if (n === q) continue;
          const note = contexts[pdfId]?.[n];
          assert.ok(numbers.includes(n) && note?.trim(), id + ': unresolved cross-reference ' + n);
          (question.referenceNotes ??= {})[n] = note;
        }
        questions[q] = question;
      }
      result[pdfId] = { sourceSha256: level.pdfSha256, answerSourceSha256: level.pdfSha256, questions };
    }
    assert.deepEqual(Object.keys(supplements), [], 'Inactive Word supplements');
  }
  return result;
}
