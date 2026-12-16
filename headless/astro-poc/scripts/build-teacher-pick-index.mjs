/**
 * Compact teacher catalog for the Noam AI classifier.
 * Question ids only — no crop geometry — so the server bundle stays small.
 * Source of truth: public/teachers/teacher-catalog.json and public/teachers/sheets/.
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const catalog = JSON.parse(readFileSync(join(root, 'public/teachers/teacher-catalog.json'), 'utf8'));
const sheetDir = join(root, 'public/teachers/sheets');
const have = new Set(readdirSync(sheetDir).map((name) => name.replace(/\.json$/, '')));

const sheets = [];
for (const grade of catalog.grades || []) {
  for (const topic of grade.topics || []) {
    for (const sheet of topic.sheets || []) {
      const pdfId = String(sheet.pdfId || '');
      if (!/^[0-9a-f]{32}$/i.test(pdfId)) continue;
      // Every published grade uses the same mapped whole-question source.
      // Missing sources must stop a build instead of silently disabling AI.
      if (sheet.mode !== 'exercise' || !have.has(pdfId)) {
        throw new Error('Missing teacher question source for ' + pdfId);
      }
      const questions = [];
      const source = JSON.parse(readFileSync(join(sheetDir, pdfId + '.json'), 'utf8'));
      const seen = new Set();
      for (const question of source.questions || []) {
        const id = String(question.id || '').replace(/\s+/g, '');
        if (!id || id.length > 12 || seen.has(id)) continue;
        seen.add(id);
        questions.push(id);
      }
      if (!questions.length) throw new Error('Empty teacher question source for ' + pdfId);
      if (sheet.juniorEdition) {
        if (source.pdfId !== pdfId || source.grade !== grade.grade || source.topicId !== topic.id ||
            source.level !== sheet.level || source.editionId !== sheet.editionId ||
            source.sourceSha256 !== sheet.expectedSha256 || source.answerSourceSha256 !== sheet.expectedSha256 ||
            source.questionCount !== questions.length || source.questions.length !== questions.length ||
            source.answerMap.questions.length !== questions.length ||
            source.answerMap.questions.some((answer, i) => String(answer.q) !== questions[i] ||
              !answer.parts.length || answer.unavailableReason || !answer.crops?.length)) {
          throw new Error('Incomplete junior teacher source for ' + pdfId);
        }
      }
      sheets.push({
        pdfId,
        ...(sheet.editionId ? { editionId: sheet.editionId, editionLabel: sheet.editionLabel } : {}),
        grade: Number(grade.grade),
        gradeLabel: String(grade.label || ''),
        band: grade.band === 'elementary' ? 'elementary' : 'middle',
        topicId: String(topic.id),
        topic: String(topic.title || ''),
        level: String(sheet.level || ''),
        levelLabel: String(sheet.levelLabel || ''),
        title: String(sheet.title || topic.title || ''),
        mode: sheet.mode === 'exercise' ? 'exercise' : 'sheet',
        pdfUrl: String(sheet.pdfUrl || ''),
        ...(sheet.juniorEdition ? {
          questionCount: questions.length,
          partCounts: source.answerMap.questions.map(answer => answer.parts.length),
        } : {}),
        questions,
      });
    }
  }
}

const out = join(root, 'src/data/teacher-pick-index.json');
const output = JSON.stringify(sheets);
if (process.argv.includes('--check')) {
  if (readFileSync(out, 'utf8') !== output) throw new Error('Teacher AI question index is stale');
} else {
  writeFileSync(out, output);
}
const bytes = Buffer.byteLength(JSON.stringify(sheets));
console.log(`sheets=${sheets.length} bytes=${bytes}`);
