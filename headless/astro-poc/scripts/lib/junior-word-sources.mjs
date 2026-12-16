import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const shaPattern = /^[a-f0-9]{64}$/;
function checked(path, digest) {
  const bytes = readFileSync(path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), digest, path + ': worksheet source changed');
  return bytes;
}

// In the print-only packages the catalog pins the question index. Check the
// normalized questions against that index as well as the complete source hash.
function checkPrintIndex(rows, questions) {
  if (Object.hasOwn(rows[0], 'prompt')) {
    const parts = questions.flatMap(q => q.items.map(item => ({
      id: String(q.n) + item.label, stem: q.text, prompt: item.text,
    })));
    assert.deepEqual(rows.map(({ id, stem, prompt }) => ({ id, stem, prompt })), parts);
    return;
  }
  assert.equal(rows.length, questions.length);
  for (const [index, row] of rows.entries()) {
    const question = questions[index];
    assert.equal(row.number ?? row.n, question.n);
    assert.equal(row.stem, question.text);
    assert.deepEqual(row.items.map(item => item.text ?? item), question.items.map(item => item.text));
    assert.deepEqual(row.table ?? null, question.table ?? null);
  }
}

export function loadJuniorSource(directory, entry, level) {
  assert.match(entry.editionId, /^[a-zA-Z0-9_-]+$/);
  assert.match(entry.level, /^[abc]$/);
  const folder = entry.editionId + '/' + entry.level;
  assert.equal(entry.source, folder + '/sheet.json');
  assert.equal(entry.pdfSha256, level.pdfSha256);
  assert.equal(entry.verification.rebuiltPdfSha256, level.pdfSha256, 'Unverified junior PDF rebuild');
  assert.match(entry.verification.proofSha256, shaPattern);
  const source = JSON.parse(checked(join(directory, entry.source), entry.sourceSha256));
  assert.equal(source.skill_version, '6.18-noam');
  assert.equal(source.level, level.key);
  assert.equal(source.questions.length, entry.questions);
  assert.equal(source.questions.reduce((sum, q) => sum + q.items.length, 0), entry.parts);
  if (entry.registeredSource) {
    assert.equal(entry.registeredSource, folder + '/registered.json');
    assert.equal(entry.registeredSourceSha256, level.sourceSha256);
    checkPrintIndex(JSON.parse(checked(join(directory, entry.registeredSource), level.sourceSha256)), source.questions);
    assert.equal(source.grade, String(entry.grade));
  } else {
    assert.equal(entry.sourceSha256, level.sourceSha256, 'Unverified junior source');
    assert.equal(source.curriculum.grade, String(entry.grade));
    assert.match(entry.verification.htmlSha256, shaPattern);
  }
  for (const [path, hash] of Object.entries(entry.assets || {})) {
    assert.match(path, /^(?:figures\/[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:svg|png|json)|wspec\/public_spec\.json)$/);
    checked(join(directory, folder, path), hash);
  }
  for (const figure of source.figures) {
    assert.ok(source.questions.some(q => q.id === figure.question), 'Unowned worksheet drawing');
    assert.match(entry.assets?.[figure.png ?? figure.svg], shaPattern);
  }
  return source;
}

function wordFigures(source, question, entry) {
  const figures = source.figures.filter(f => f.question === question.id);
  const section = entry.sectionImages?.[question.n];
  if (section) {
    // Some sections show several adjacent drawings in one measured PDF crop.
    assert.ok(figures.length > 0);
    assert.deepEqual(section.ids, figures.map(f => f.id));
    assert.match(section.sha256, shaPattern);
    assert.ok(section.displayWidthPx > 0);
    const { sha256, displayWidthPx } = section;
    return [{ url: '/noam-ai/section-figures/' + sha256 + '.jpg', sha256, displayWidthPx }];
  }
  return figures.map(f => {
    if (entry.registeredSource) {
      const { page, x, y, w, h } = f.box;
      assert.ok(page >= 1 && page <= entry.verification.pages);
      assert.ok(x >= 0 && y >= 0 && w > 0 && w < 1 && h > 0 && x + w <= 1 && y + h <= 1);
      const sha256 = entry.assets[f.png];
      return { url: '/teachers/word-figures/' + sha256 + '.png', sha256, displayWidthPx: Math.round(794 * w) };
    }
    const url = '/noam-ai/native/' + source.package + '/' + source.level + '/' + f.svg;
    return { url, sha256: entry.assets[f.svg], displayWidthPx: Math.round(f.view.width_px) };
  });
}

// The checked-in worksheets are the only source of prompts, examples, tables
// and answers. Only the selected question and its artwork reach the browser.
export function buildJuniorWordSheets(app, catalog) {
  const directory = join(app, '../../worksheet-sources');
  const manifest = read(join(directory, 'manifest.json'));
  assert.equal(manifest.schemaVersion, 1);
  const contexts = read(join(app, '../../tools/teacher-word-content/junior/context.json'));
  const registry = read(join(app, '../catalog/worksheet-editions.v1.json'));
  const editions = new Map(registry.editions.flatMap(e => e.levels.map(level => [level.pdfId, { edition: e, level }])));
  const result = {};
  for (const { grade, topics } of catalog.grades) {
    for (const topic of topics) for (const meta of topic.sheets.filter(s => s.juniorEdition)) {
      const { pdfId } = meta;
      const entry = manifest.sheets[pdfId];
      assert.ok(entry && !result[pdfId], pdfId + ': missing or duplicate junior source');
      const { edition, level } = editions.get(pdfId);
      const sheet = read(join(app, 'public/teachers/sheets', pdfId + '.json'));
      const key = [grade, topic.id, meta.level, meta.editionId];
      assert.deepEqual([edition.grade, edition.topicId, level.key, edition.editionId], key, pdfId);
      for (const record of [entry, sheet]) {
        assert.deepEqual([record.grade, record.topicId, record.level, record.editionId], key, pdfId);
      }
      assert.ok(sheet.juniorEdition && sheet.pdfId === pdfId);
      assert.equal(entry.verification.pages, sheet.pageCount);
      for (const hash of [meta.expectedSha256, sheet.sourceSha256, sheet.answerSourceSha256]) {
        assert.equal(hash, level.pdfSha256, pdfId + ': Word PDF or answers changed');
      }
      const source = loadJuniorSource(directory, entry, level);
      assert.equal(source.package, edition.nativePrefix);
      const numbers = source.questions.map(p => p.n);
      assert.deepEqual(numbers, sheet.questions.map(p => p.q), pdfId);
      assert.deepEqual(numbers, sheet.answerMap.questions.map(p => p.q), pdfId);
      const questions = {};
      for (const prompt of source.questions) {
        const { n: q, text, example, table, items } = prompt;
        const id = pdfId + ':' + q;
        assert.ok(text.trim() && !questions[q], id);
        const figures = wordFigures(source, prompt, entry);
        assert.equal(Boolean(prompt.figure), figures.length > 0, id + ': diagram coverage');
        const question = {
          id, q, grade, topic: topic.title, levelLabel: meta.levelLabel,
          text, ...(example && { example }), ...(table && { table: { kind: 'data', direction: 'rtl', ...table } }),
          ...(figures.length === 1 ? { figure: figures[0] } : figures.length ? { figures } : {}),
          items: items.map(({ label, text, answer }) => ({ label, text, answer })),
        };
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
  }
  assert.deepEqual(new Set(Object.keys(result)), new Set(Object.keys(manifest.sheets)), 'Inactive Word sources');
  return result;
}
