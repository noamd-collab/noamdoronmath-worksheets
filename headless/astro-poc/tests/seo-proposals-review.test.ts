import { finalRenew, seven, sixthRenew } from './fixtures/middle-090-091-094';
import { reviewedNext12 } from './fixtures/next12-pdf';
import { reviewedNext21 } from './fixtures/next21-pdf';
import { reviewedBatch01 } from './fixtures/batch01-pdf';
import { reviewedBatch02a } from './fixtures/batch02a-pdf';
import { reviewedBatch03 } from './fixtures/batch03-pdf';
import { reviewedProbabilityNine } from './fixtures/probability-nine-pdf';
import { reviewedBatch04 } from './fixtures/batch04-pdf';
import { reviewedBatch05 } from './fixtures/batch05-pdf';
import { reviewedBatch06 } from './fixtures/batch06-pdf';
import { reviewedSaoWpc } from './fixtures/sao-wpc-pdf';
import { reviewedExtSmlAfr } from './fixtures/ext-sml-afr-pdf';
/**
 * Regression tests for the PR 46 content review of the SEO proposals (390 rows).
 * Each block maps to a review finding or one of the seven review criteria.
 */
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import {
  buildProposals,
  buildProposalsFromSources,
  readJsonDir,
  clipSentences,
  isValidLiveTitle,
  loadProposalSources,
  normalizeHebrew,
  normalizePostCopy,
  titleKey,
  withBrand,
  withGrade,
} from '../scripts/lib/seo-copy.mjs';
import { EXACT, KEEP_CURRENT, NEEDS_DECISION } from '../scripts/lib/seo-overrides.mjs';
import { PDF_ONLY_TOPIC_COPY } from './fixtures/pdf-only-topic-copy';
import { reviewedEqnSgnFac } from './fixtures/eqn-sgn-fac-pdf';
import { afterLandingCorrections, reviewedLandingCorrections } from './fixtures/landing-corrections-20261118';
import { retiredLegacyRow } from './helpers/retiredLegacyLevels';

type Item = {
  path: string;
  kind: string;
  grade: number | null;
  catalogTopicId: number | null;
  title: string;
  description: string;
  currentTitle: string;
  currentDescription: string;
  approved: boolean;
  source: string;
  needsDecision?: string;
};

const root = fileURLToPath(new URL('..', import.meta.url));
const committed = JSON.parse(readFileSync(new URL('../src/data/seo-proposals.json', import.meta.url), 'utf8'))
  .items as Item[];
const len = (s: string) => [...s].length;
const byPath = (path: string) => {
  const row = committed.find((item) => decodeURIComponent(item.path) === path);
  assert.ok(row, path);
  return row!;
};
const catalog = JSON.parse(readFileSync(new URL('../src/data/catalog.v1.json', import.meta.url), 'utf8'));
const gradeLabel = new Map<number, string>(catalog.grades.map((g: { grade: number; label: string }) => [g.grade, g.label]));
const copy = (item: Item) => `${item.title} ${item.description}`;

describe('seo proposals – generator and coverage', () => {
  it('the generator preserves the historical proposal batch plus the exact PDF-only copy updates', () => {
    const { proposals, errors } = buildProposals(root);
    assert.deepEqual(errors, []);
    const expected = structuredClone(committed);
    for (const [slug, copy] of Object.entries(PDF_ONLY_TOPIC_COPY)) {
      const row = expected.find(item => item.path === '/' + slug)!;
      assert.equal(row.currentDescription, copy.beforeDescription);
      row.currentDescription = copy.description;
      if (slug === 'cylinder-volume-grade-8') {
        // The new precise description fits the existing generator's current-copy
        // rule; the longer historical description previously fell back to intro.
        assert.equal(row.description, 'מחשבים נפח גליל באמצעות שטח הבסיס והגובה ומקפידים על יחידות נפח. דפי עבודה ברמות א׳, ב׳ ומצוינות, בחינם וללא הרשמה.');
        assert.equal(row.source, 'title:current|description:page-intro');
        row.description = copy.description;
        row.source = 'title:current|description:current';
      }
    }
    // The factoring PDF addition changes only these two current-copy fields.
    const factoringCopy = reviewedEqnSgnFac.landingDeltas.find(d => d.slug === 'factoring-grade-9')!
      .fields.find(d => d.path.length === 1 && d.path[0] === 'description')!;
    const factoringRow = expected.find(item => item.path === '/factoring-grade-9')!;
    assert.equal(factoringRow.currentDescription, factoringCopy.before);
    assert.equal(factoringRow.description, factoringCopy.before);
    factoringRow.currentDescription = factoringCopy.after;
    factoringRow.description = factoringCopy.after;
    for (const delta of reviewedExtSmlAfr.landingDeltas) {
      const copy = delta.fields.find(d => d.path.length === 1 && d.path[0] === 'description')!;
      const row = expected.find(item => item.path === '/' + delta.slug)!;
      assert.equal(row.currentDescription, copy.before);
      row.currentDescription = copy.after as string;
      // The pre-existing SML review override remains authoritative; the other
      // three rows use current copy, with their complete old value asserted.
      if (delta.slug !== 'binomial-square-grade-9') {
        assert.equal(row.description, copy.before);
        row.description = copy.after as string;
      }
    }
    const saoCopy = reviewedSaoWpc.landingDeltas.find(d => d.slug === 'triangle-sides-angles-grade-9')!
      .fields.find(d => d.path.length === 1 && d.path[0] === 'description')!;
    const saoRow = expected.find(item => item.path === '/triangle-sides-angles-grade-9')!;
    assert.equal(saoRow.currentDescription, saoCopy.before);
    assert.equal(saoRow.description, 'לומדים להשוות בין צלעות לזוויות שמולן ולהשתמש באי־שוויון המשולש. שלוש רמות תרגול, בחינם וללא הרשמה.');
    assert.equal(saoRow.source, 'title:current|description:page-intro');
    saoRow.currentDescription = String(saoCopy.after);
    saoRow.description = String(saoCopy.after);
    saoRow.source = 'title:current|description:current';
    for (const delta of reviewedNext12.landingDeltas) {
      const copy = delta.fields.find(d => d.path[0] === 'description')!;
      const row = expected.find(item => item.path === '/' + delta.slug)!;
      assert.equal(row.currentDescription, copy.before);
      row.currentDescription = String(copy.after);
      if (delta.slug === 'similar-triangles-grade-9') {
        const intro = delta.fields.find(d => d.path[0] === 'intro')!;
        assert.equal(row.description, intro.before);
        assert.equal(row.source, 'title:current|description:page-intro');
        row.source = 'title:current|description:current';
      } else {
        assert.equal(row.description, copy.before);
        assert.equal(row.source, 'title:current|description:current');
      }
      row.description = String(copy.after);
    }
    for (const delta of reviewedNext21.landingDeltas) {
      const copy = delta.fields.find(d => d.path.length === 1 && d.path[0] === 'description')!;
      const row = expected.find(item => item.path === '/' + delta.slug)!;
      assert.equal(row.currentDescription, copy.before, `${delta.slug}: historical current description`);
      row.currentDescription = String(copy.after);
      if (delta.slug === 'powers-grade-7') {
        // The independently reviewed powers override stays authoritative.
        assert.equal(row.source, 'title:current|description:review-fix');
        assert.equal(row.description, 'חזקות לכיתה ז׳: כפל חוזר, בסיס ומעריך וחישוב ביטויים פשוטים. דפי עבודה ברמות א׳, ב׳ ומצוינות, בחינם וללא הרשמה.');
      } else {
        if (delta.slug === 'triangle-area-grade-7') {
          assert.equal(row.source, 'title:current|description:page-intro');
          assert.equal(row.description, 'לומדים לחשב שטח משולש לפי בסיס וגובה, ולזהות את הגובה המאונך גם בשרטוטים שונים. דפי התרגול זמינים ברמות א׳, ב׳ ומצוינות, בחינם וללא הרשמה.');
          row.source = 'title:current|description:current';
        } else {
          assert.equal(row.source, 'title:current|description:current');
          assert.equal(row.description, copy.before);
        }
        row.description = String(copy.after);
      }
    }
    for (const delta of reviewedBatch01.landingDeltas) {
      const copy = delta.fields.find(d => d.path.length === 1 && d.path[0] === 'description')!;
      const row = expected.find(item => item.path === '/' + delta.slug);
      // The newer algebraic-systems landing is outside the frozen historical batch.
      if (delta.slug === 'systems-algebraic-solution-grade-8') { assert.equal(row, undefined); continue; }
      assert.ok(row, delta.slug);
      assert.equal(row.currentDescription, copy.before, `${delta.slug}: historical current description`);
      row.currentDescription = String(copy.after);
      if (delta.slug === 'exterior-angle-triangle-grade-8') {
        // The longer historical description fell back to the page intro; the new one fits.
        assert.equal(row.source, 'title:current|description:page-intro');
        assert.equal(row.description, 'משתמשים במשפט הזווית החיצונית במשולש ומבחינים בינה לבין הזווית הפנימית הצמודה לה. דפי עבודה ברמות א׳, ב׳ ומצוינות, בחינם וללא הרשמה.');
        row.source = 'title:current|description:current';
      } else {
        assert.match(row.source, /\|description:current$/);
        assert.equal(row.description, copy.before);
      }
      row.description = String(copy.after);
    }
    // Batch 02a: four newer grade-8 landings are outside the frozen historical scope.
    const batch02aOutOfScope = ['equations-with-fractions-grade-8', 'word-problems-choosing-unknowns-grade-8',
      'two-data-sources-grade-8', 'probability-sample-space-grade-8'];
    const batch02aPageIntro: Record<string, string> = {
      'triangle-median-grade-8': 'מזהים תיכון במשולש ומשתמשים בהגדרתו כדי לחשב אורכים ולנמק שוויון קטעים. דפי עבודה ברמות א׳, ב׳ ומצוינות, בחינם וללא הרשמה.',
      'linear-function-grade-8': 'מקשרים בין נוסחה, טבלה וגרף ומבינים שיפוע וחיתוך עם הצירים. דפי העבודה זמינים בשלוש רמות — א׳, ב׳ ומצוינות — בחינם וללא הרשמה.',
    };
    for (const delta of reviewedBatch02a.landingDeltas) {
      const copy = delta.fields.find(d => d.path.length === 1 && d.path[0] === 'description')!;
      const row = expected.find(item => item.path === '/' + delta.slug);
      if (batch02aOutOfScope.includes(delta.slug)) { assert.equal(row, undefined, delta.slug); continue; }
      assert.ok(row, delta.slug);
      assert.equal(row.currentDescription, copy.before, `${delta.slug}: historical current description`);
      row.currentDescription = String(copy.after);
      if (/\|description:review-fix$/.test(row.source)) {
        // The independently reviewed override stays authoritative (word problems 9, isosceles 8, signed numbers 7).
        assert.ok(['word-problems-grade-9', 'isosceles-triangle-properties-grade-8', 'multiplying-signed-numbers-grade-7'].includes(delta.slug), delta.slug);
        continue;
      }
      if (Object.hasOwn(batch02aPageIntro, delta.slug)) {
        // The longer historical description fell back to the page intro; the new one fits.
        assert.match(row.source, /\|description:page-intro$/);
        assert.equal(row.description, batch02aPageIntro[delta.slug]);
        row.source = row.source.replace('description:page-intro', 'description:current');
      } else {
        assert.match(row.source, /\|description:current$/);
        assert.equal(row.description, copy.before);
      }
      row.description = String(copy.after);
    }
    // Batch 03: the reviewed overrides for powers 7 and quadratic equations 9 stay authoritative.
    const batch03PageIntro: Record<string, string> = {
      'combining-like-terms-grade-7': 'לומדים לזהות איברים דומים, לכנס אותם ולהשתמש נכון בחוק הפילוג. דפי התרגול זמינים ברמות א׳, ב׳ ומצוינות, בחינם וללא הרשמה.',
    };
    for (const delta of reviewedBatch03.landingDeltas) {
      const copy = delta.fields.find(d => d.path.length === 1 && d.path[0] === 'description')!;
      const row = expected.find(item => item.path === '/' + delta.slug);
      assert.ok(row, delta.slug);
      assert.equal(row.currentDescription, copy.before, `${delta.slug}: current description before batch 03`);
      row.currentDescription = String(copy.after);
      if (/\|description:review-fix$/.test(row.source)) {
        assert.ok(['powers-grade-7', 'quadratic-equations-grade-9'].includes(delta.slug), delta.slug);
        continue;
      }
      if (Object.hasOwn(batch03PageIntro, delta.slug)) {
        // The longer historical description fell back to the page intro; the new one fits.
        assert.match(row.source, /\|description:page-intro$/);
        assert.equal(row.description, batch03PageIntro[delta.slug]);
        row.source = row.source.replace('description:page-intro', 'description:current');
      } else {
        assert.match(row.source, /\|description:current$/);
        assert.equal(row.description, copy.before);
      }
      row.description = String(copy.after);
    }
    // Grade-9 probability (replaces draft #500): apply only the reviewed description delta.
    assert.equal(reviewedProbabilityNine.landingDeltas.length, 1);
    for (const delta of reviewedProbabilityNine.landingDeltas) {
      const copy = delta.fields.find(d => d.path.length === 1 && d.path[0] === 'description')!;
      const row = expected.find(item => item.path === '/' + delta.slug);
      assert.ok(row, delta.slug);
      assert.equal(row.currentDescription, copy.before, `${delta.slug}: historical current description`);
      assert.equal(row.source, 'title:current|description:current');
      assert.equal(row.description, copy.before);
      row.currentDescription = String(copy.after);
      row.description = String(copy.after);
    }
    // Batch 04: kite-grade-9 (authored 12.10.2026) is outside the frozen historical scope; the other
    // three rows use current copy, with their complete old value asserted.
    for (const delta of reviewedBatch04.landingDeltas) {
      const copy = delta.fields.find(d => d.path.length === 1 && d.path[0] === 'description')!;
      const row = expected.find(item => item.path === '/' + delta.slug);
      if (delta.slug === 'kite-grade-9') { assert.equal(row, undefined, delta.slug); continue; }
      assert.ok(row, delta.slug);
      assert.equal(row.currentDescription, copy.before, `${delta.slug}: current description before batch 04`);
      row.currentDescription = String(copy.after);
      assert.match(row.source, /\|description:current$/);
      assert.equal(row.description, copy.before);
      row.description = String(copy.after);
    }
    // Batches 05 and 06 add visible sections without rewriting the existing metadata descriptions.
    for (const delta of [...reviewedBatch05.landingDeltas, ...reviewedBatch06.landingDeltas]) {
      assert.equal(delta.fields.some(d => d.path.length === 1 && d.path[0] === 'description'), false,
        `${delta.slug}: PDF addition preserves the existing description`);
    }
    // The 18 Nov landing corrections rewrite two current descriptions that repeated a corrected
    // claim (trapezoid-grade-9: the series count; two-data-sources-grade-8: the task scope).
    for (const entry of reviewedLandingCorrections.pages) {
      const row = expected.find(item => item.path === '/' + entry.slug);
      if (!row) continue;
      const corrected = afterLandingCorrections(entry.slug, row.currentDescription);
      if (corrected === row.currentDescription) continue;
      assert.ok(['trapezoid-grade-9', 'two-data-sources-grade-8'].includes(entry.slug), entry.slug);
      if (row.description === row.currentDescription) row.description = corrected;
      row.currentDescription = corrected;
    }
    // The reviewed grade-nine descriptions now distinguish downloadable PDFs from older hint-enabled sheets.
    for (const item of seven.packages) {
      const edit = item.priorCopyEdits.find(e => e.path.length === 1 && e.path[0] === 'description');
      if (!edit) continue;
      const row = expected.find(entry => entry.path === '/' + item.slug)!;
      assert.equal(row.currentDescription, edit.before);
      if (row.description === row.currentDescription) row.description = edit.after;
      row.currentDescription = edit.after;
    }
    const editedTopics = [];
    for (const item of sixthRenew.packages) {
      const edit = item.priorCopyEdits?.find(e => e.path.length === 1 && e.path[0] === 'description');
      if (!edit) continue;
      const row = expected.find(entry => entry.path === '/' + item.slug);
      assert.ok(row, item.slug);
      assert.equal(row.source, 'title:current|description:current');
      assert.equal(row.description, edit.before);
      assert.equal(row.currentDescription, edit.before);
      row.description = edit.after;
      row.currentDescription = edit.after;
      editedTopics.push(item.number);
    }
    assert.deepEqual(editedTopics, [100, 101, 102, 105]);
    const finalSeoRows = [];
    for (const pack of finalRenew.packages) {
      const row = expected.find(item => item.path === '/' + pack.slug);
      if (!row) continue;
      finalSeoRows.push(pack.number);
      const edit = pack.priorCopyEdits.find(e => e.path.length === 1 && e.path[0] === 'description')!;
      assert.ok(edit, pack.slug);
      assert.equal(row.currentDescription, edit.before);
      if (pack.number === 107) {
        assert.equal(row.source, 'title:review-fix|description:page-intro');
        assert.equal(row.description, 'מתרגלים הזזה, שיקוף וסיבוב, ומזהים צורות חופפות ששומרות על אורכים וזוויות, בשלוש רמות: א׳, ב׳ ומצוינות, בחינם וללא הרשמה.');
        row.source = 'title:review-fix|description:current';
      } else {
        assert.equal(row.source, 'title:current|description:current');
        assert.equal(row.description, edit.before);
      }
      row.currentDescription = edit.after;
      row.description = edit.after;
    }
    assert.deepEqual(finalSeoRows, [103, 104, 107]);
    for (const row of expected) {
      if (row.kind !== 'catalog-topic' || row.grade == null || row.catalogTopicId == null) continue;
      if (!retiredLegacyRow(row.grade, row.catalogTopicId)) continue;
      const live = catalog.grades.find((grade: { grade: number }) => grade.grade === row.grade)
        ?.topics.find((topic: { id: number; levels: unknown[] }) => topic.id === row.catalogTopicId);
      if (!live || live.levels.length === 3 || !row.title.includes('בחירת רמה')) continue;
      const actual = proposals.find((item) => item.path === row.path);
      if (!actual) continue;
      const title = withBrand(row.title.replace(/ \| נועם דורון$/, '').replace('בחירת רמה', 'דף העמקה ורשות'));
      const matched = row.description.match(/^דפי עבודה במתמטיקה בנושא (.+), ברמה א׳, רמה ב׳ ומצוינות\. בחינם וללא הרשמה\.$/);
      const description = matched
        ? `דף העמקה ורשות במתמטיקה בנושא ${matched[1]} – דף אחד לכל הרמות. בחינם וללא הרשמה.`
        : row.description;
      if (title === actual.title && description === actual.description) {
        row.title = title;
        row.description = description;
      }
    }
    assert.deepEqual(proposals, expected);
  });

  it('the historical review scope has explicit provenance and unique input identities', () => {
    const scope = JSON.parse(readFileSync(new URL('../scripts/lib/seo-review-scope.json', import.meta.url), 'utf8'));
    assert.equal(scope.reviewedSource.commit, '39ce59e6');
    assert.equal(scope.reviewedSource.path, 'headless/astro-poc/src/data/seo-proposals.json');
    for (const [key, count] of [['catalogTopics', 328], ['topicPages', 95], ['blogPosts', 60]] as const) {
      assert.equal(scope[key].length, count, key);
      assert.equal(new Set(scope[key]).size, count, `${key} duplicates`);
    }
  });

  it('new catalog topics, landing pages and posts do not silently enter the historical review batch', () => {
    const sources = loadProposalSources(root);
    const original = buildProposalsFromSources(sources);
    const changed = structuredClone(sources);
    changed.catalog.grades[0].topics.push({ id: 999, title: 'נושא בדיקה חדש', levels: [] });
    changed.topicPages.push({
      path: '/new-test-page', grade: 1, catalogCta: { catalogTopicId: 1 },
      title: 'עמוד בדיקה לכיתה א׳', description: 'תיאור בדיקה בלבד.',
    });
    changed.posts.push({ path: '/post/new-test-post', title: 'פוסט בדיקה חדש', description: 'תיאור בדיקה בלבד.' });
    assert.deepEqual(buildProposalsFromSources(changed), original);
    assert.equal(changed.catalog.grades[0].topics.length, sources.catalog.grades[0].topics.length + 1);
    assert.equal(changed.topicPages.length, sources.topicPages.length + 1);
    assert.equal(changed.posts.length, sources.posts.length + 1);
  });

  it('reviewed copy still comes from independent current sources, never the generated proposal file', () => {
    const sources = loadProposalSources(root);
    const page = sources.topicPages.find((item) => item.path === '/triangle-area-grade-7')!;
    page.description = 'תיאור בדיקה בלבד למקור המעודכן.';
    const { proposals, errors } = buildProposalsFromSources(sources);
    assert.deepEqual(errors, []);
    const row = proposals.find((item) => item.path === page.path)!;
    assert.equal(row.currentDescription, page.description);
    assert.equal(row.description, page.description);
    assert.equal(row.approved, false);
  });

  it('missing reviewed input records fail explicitly instead of shrinking the batch', () => {
    const sources = loadProposalSources(root);
    sources.catalog.grades[0].topics = sources.catalog.grades[0].topics.filter((topic: { id: number }) => topic.id !== 1);
    sources.topicPages = sources.topicPages.filter((page) => page.path !== '/triangle-area-grade-7');
    const post = sources.posts.find((item) => decodeURIComponent(item.path) === '/post/common-factor-and-minus-parentheses-grade-7')!;
    sources.posts = sources.posts.filter((item) => item !== post);
    const { errors } = buildProposalsFromSources(sources);
    for (const error of [
      '1:1: reviewed catalog topic source is missing',
      '/triangle-area-grade-7: reviewed topic page source is missing',
      `${post.path}: reviewed blog post source is missing`,
    ]) assert.ok(errors.includes(error), error);
  });

  it('later elementary landing pages and G8-T66 do not rewrite the frozen review batch', () => {
    const { proposals, errors } = buildProposals(root);
    assert.deepEqual(errors, []);
    const authored = readJsonDir(join(root, 'src/data/topic-pages')).filter((page) => page.grade <= 6);
    assert.ok(authored.some((page) => page.path === '/addition-to-10-grade-1'));
    for (const page of authored) {
      assert.ok(!proposals.some((row) => row.path === page.path), page.path);
      assert.ok(proposals.some((row) => row.path === `/worksheets?grade=${page.grade}&topic=${page.catalogCta.catalogTopicId}`), page.path);
    }
    assert.ok(!proposals.some((row) => row.path === '/worksheets?grade=8&topic=66'));
  });

  it('an unused review override still fails instead of silently dropping a decision', () => {
    const path = '/not-in-the-reviewed-source-batch';
    const overrides = EXACT as Record<string, { title?: string; description?: string }>;
    assert.equal(overrides[path], undefined);
    overrides[path] = { title: 'כותרת בדיקה' };
    try {
      const { errors } = buildProposals(root);
      assert.ok(errors.includes(`${path}: override for a path that is not generated`));
    } finally {
      delete overrides[path];
    }
  });

  it('JSON source loading ignores scripts but rejects malformed JSON content', () => {
    const dir = mkdtempSync(join(tmpdir(), 'noam-seo-json-sources-'));
    try {
      writeFileSync(join(dir, 'a.json'), JSON.stringify({ path: '/source-a', description: 'משפט שלם.' }));
      writeFileSync(join(dir, 'synced-index.ts'), '/** Generated index. */\nthrow new Error("must not execute");');
      assert.deepEqual(readJsonDir(dir), [{ path: '/source-a', description: 'משפט שלם.' }]);
      writeFileSync(join(dir, 'broken.json'), '{ invalid');
      assert.throws(() => readJsonDir(dir), SyntaxError);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('all 390 rows exist once: 235 catalog topics, 95 topic pages, 60 posts; none approved', () => {
    assert.equal(committed.length, 390);
    const count = (kind: string) => committed.filter((item) => item.kind === kind).length;
    assert.equal(count('catalog-topic'), 235);
    assert.equal(count('topic-page'), 95);
    assert.equal(count('blog-post'), 60);
    assert.equal(new Set(committed.map((item) => item.path)).size, 390);
    assert.equal(committed.filter((item) => item.approved !== false).length, 0);
  });

  it('CSV has one line per row and the decision column', () => {
    const csv = readFileSync(new URL('../seo-review.csv', import.meta.url), 'utf8');
    assert.match(csv, /^נתיב,סוג,כותרת נוכחית,כותרת מוצעת,תיאור נוכחי,תיאור מוצע,מאושר,מקור,החלטה נדרשת\n/);
    assert.equal(csv.trim().split('\n').length, 391);
  });
});

describe('seo proposals – helpers never clip', () => {
  it('withBrand adds the brand only when it fits and never cuts a headline', () => {
    assert.equal(withBrand('חזקות לכיתה ז׳'), 'חזקות לכיתה ז׳ | נועם דורון');
    const sixty = 'משוואות ופתרונן חלק 2 — סוגריים ושקילות לכיתה ז׳ — דפי עבודה';
    assert.equal(len(sixty), 60);
    assert.equal(withBrand(sixty), sixty);
    assert.equal(withBrand(`${sixty} נוסף`), null);
    assert.equal(withBrand('מדריך לתרגול בטוח.'), 'מדריך לתרגול בטוח | נועם דורון');
  });

  it('clipSentences keeps whole sentences only and drops a dangling hint question', () => {
    const intro =
      'מתרגלים פתיחת סוגריים, כינוס איברים ובידוד הנעלם במשוואות ליניאריות. דפי התרגול זמינים ברמות א׳, ב׳ ומצוינות, בחינם וללא הרשמה. זקוקים לרמז? פתחו את דף העבודה והיעזרו בנועם AI.';
    const out = clipSentences(intro)!;
    assert.ok(len(out) <= 155);
    assert.match(out, /\.$/);
    assert.ok(intro.startsWith(out));
    assert.equal(clipSentences('א'.repeat(200)), null);
  });

  it('withGrade never repeats the grade', () => {
    assert.equal(withGrade('דף סיכום אינטגרטיבי לכיתה ד', 'כיתה ד׳'), 'דף סיכום אינטגרטיבי לכיתה ד׳');
    assert.equal(withGrade('משולש שווה־צלעות — העמקה ורשות — לכיתה ט׳', 'כיתה ט׳'), 'משולש שווה־צלעות — העמקה ורשות לכיתה ט׳');
    assert.equal(withGrade('חיבור בתחום 10', 'כיתה א׳'), 'חיבור בתחום 10 לכיתה א׳');
  });

  it('normalizeHebrew restores units and maqaf as whole words only', () => {
    assert.equal(normalizeHebrew('מדידות אורך סמ ומטר'), 'מדידות אורך ס״מ ומטר');
    assert.equal(normalizeHebrew('קיבול סמק ליטר ומק'), 'קיבול סמ״ק ליטר ומ״ק');
    assert.equal(normalizeHebrew('חוזרים להרכבות 10 ו 20'), 'חוזרים להרכבות 10 ו־20');
    assert.equal(normalizeHebrew('שברים גדולים מ 1'), 'שברים גדולים מ־1');
    assert.equal(normalizeHebrew('גובה במשולש חד זווית וישר זווית'), 'גובה במשולש חד־זווית וישר־זווית');
    assert.equal(normalizeHebrew('חיבור דו ספרתי, כפל רב ספרתי, אי זוגי'), 'חיבור דו־ספרתי, כפל רב־ספרתי, אי־זוגי');
    assert.equal(normalizeHebrew('מספרים ממיינים מקבילים'), 'מספרים ממיינים מקבילים');
  });

  it('normalizePostCopy fixes spaced hyphens and maqaf before digits', () => {
    assert.equal(normalizePostCopy('פונקציות - להבין'), 'פונקציות – להבין');
    assert.equal(normalizePostCopy('לכיתה ה׳ ב-7 ימים'), 'לכיתה ה׳ ב־7 ימים');
  });

  it('live titles that are stuffed or miss the geresh are not reused', () => {
    assert.equal(isValidLiveTitle('שורשים לכיתה ט׳ | נועם דורון - מתמטיקה דפי מתמטיקה בחינם'), false);
    assert.equal(isValidLiveTitle('מפשטים ואז פותרים לכיתה ז – שטח משולש | נועם דורון'), false);
    assert.equal(isValidLiveTitle('חזקות לכיתה ז׳ | דפי עבודה במתמטיקה – נועם דורון'), true);
  });
});

describe('seo proposals – review criteria on all 390 rows', () => {
  it('criterion 3: title ≤ 60 and description ≤ 155 (code points)', () => {
    for (const item of committed) {
      assert.ok(item.title && len(item.title) <= 60, `${item.path} title ${len(item.title)}`);
      assert.ok(item.description && len(item.description) <= 155, `${item.path} description ${len(item.description)}`);
    }
  });

  it('no description is cut mid-word or mid-sentence', () => {
    const sources = new Map<string, string[]>();
    const { topicPages, posts } = loadProposalSources(root);
    for (const page of topicPages) {
      sources.set(page.path, [page.intro, page.description].filter(Boolean));
    }
    for (const post of posts) {
      sources.set(post.path, [post.description].filter(Boolean));
    }
    for (const item of committed) {
      for (const source of (sources.get(item.path) || []).map((s) => s.replace(/\s+/g, ' ').trim())) {
        if (source === item.description || !source.startsWith(item.description)) continue;
        const rest = source.slice(item.description.length);
        const sentenceEnd = /[.!?]$/.test(item.description) && /^\s/.test(rest);
        assert.ok(sentenceEnd || rest === '.', `${item.path} cut before "${rest.slice(0, 20)}"`);
      }
    }
    for (const path of [
      '/number-line-absolute-value-grade-7',
      '/dividing-signed-numbers-grade-7',
      '/coordinate-plane-four-quadrants-grade-7',
      '/post/בינה-חינוכית-שמקדמת-כל-תלמיד-במתמטיקה',
      '/post/three-representations-equation-solution-grade-7',
    ]) {
      assert.match(byPath(path).description, /[.!?]$/, path);
    }
  });

  it('criteria 1–2: topic and catalog titles name their own grade, and only once', () => {
    for (const item of committed.filter((row) => row.kind !== 'blog-post')) {
      const own = `ל${gradeLabel.get(item.grade!)}`;
      assert.ok(item.title.includes(own), `${item.path}: ${item.title}`);
      assert.equal(item.title.split(own).length - 1, 1, `${item.path} repeats the grade`);
      for (const [grade, label] of gradeLabel) {
        if (grade !== item.grade) assert.ok(!item.title.includes(`ל${label}`), `${item.path} names another grade`);
      }
    }
    assert.match(byPath('/worksheets?grade=9&topic=43').title, /לכיתה ט׳/);
    assert.match(byPath('/post/common-factor-and-minus-parentheses-grade-7').title, /לכיתה ז׳/);
  });

  it('criterion 6: Hebrew spelling, punctuation and school math notation', () => {
    const he = 'א-ת';
    for (const item of committed) {
      const text = copy(item);
      assert.doesNotMatch(text, new RegExp(`לכיתה [${he}](?!׳)(?![${he}])`, 'u'), `${item.path} grade without geresh`);
      assert.doesNotMatch(text, new RegExp(`לכיתה [${he}]׳?\\s+לכיתה`, 'u'), `${item.path} duplicate grade`);
      assert.doesNotMatch(text, new RegExp(`(?<![${he}])(סמ|סמק|מק)(?![${he}״])`, 'u'), `${item.path} unit without gershayim`);
      assert.doesNotMatch(
        text,
        new RegExp(`(?<![${he}])[ובהלמשכ]?(דו ספרתי|רב ספרתי|רב שלבי|חד זווית|ישר זווית|אי זוגי|דו ממד|תלת ממד)`, 'u'),
        `${item.path} missing maqaf`
      );
      assert.doesNotMatch(text, /\d ו \d/u, `${item.path} "10 ו 20"`);
      assert.doesNotMatch(text, new RegExp(`(?<![${he}])מ \\d`, 'u'), `${item.path} "מ 1"`);
      assert.doesNotMatch(text, new RegExp(`[${he}]-[${he}\\d]| - `, 'u'), `${item.path} ASCII hyphen`);
      assert.doesNotMatch(text, /[÷/*]/u, `${item.path} division slash or ÷`);
      assert.doesNotMatch(item.title, /\.\s*\|/u, `${item.path} period before brand`);
    }
    assert.match(byPath('/worksheets?grade=3&topic=22').title, /ס״מ/);
    assert.match(byPath('/worksheets?grade=6&topic=15').title, /סמ״ק, ליטר ומ״ק/);
    assert.match(byPath('/worksheets?grade=2&topic=1').title, /10 ו־20/);
    assert.match(byPath('/worksheets?grade=4&topic=31').title, /^דף סיכום אינטגרטיבי לכיתה ד׳/);
    assert.match(byPath('/worksheets?grade=9&topic=22').title, /^משולש שווה־צלעות — העמקה ורשות לכיתה ט׳/);
  });

  it('criterion 5: no identical or near-identical titles or descriptions', () => {
    const titles = new Map<string, string>();
    const descriptions = new Map<string, string>();
    for (const item of committed) {
      const key = titleKey(item.title);
      assert.ok(!titles.has(key), `title ${item.path} ≈ ${titles.get(key)}`);
      titles.set(key, item.path);
      assert.ok(!descriptions.has(item.description), `description ${item.path} = ${descriptions.get(item.description)}`);
      descriptions.set(item.description, item.path);
    }
    assert.notEqual(byPath('/angles-grade-7').title, byPath('/adjacent-vertical-angles-grade-7').title);
    assert.notEqual(
      titleKey(byPath('/coordinate-plane-quadrants-grade-7').title),
      titleKey(byPath('/coordinate-plane-four-quadrants-grade-7').title)
    );
    assert.match(byPath('/isosceles-triangle-properties-grade-8').title, /^תכונות משולש שווה־שוקיים/);
    assert.match(byPath('/worksheets?grade=7&topic=20').title, /– בחירת רמה/);
  });

  it('criterion 4: catalog copy uses real search terms, not internal labels', () => {
    for (const item of committed.filter((row) => row.kind === 'catalog-topic')) {
      assert.match(item.description, /דפי עבודה|דף /u, item.path);
    }
    for (const item of committed) {
      assert.doesNotMatch(item.title, /שטחים ב׳ חלק/u, `${item.path} internal unit label in title`);
    }
    assert.match(byPath('/worksheets?grade=1&topic=1').title, /^ספירה ומנייה/);
    assert.match(byPath('/worksheets?grade=8&topic=33').title, /^בעיות תנועה/);
  });

  it('criterion 7: rows reviewed as "keep current" carry the live meta unchanged', () => {
    assert.equal(KEEP_CURRENT.length, 55);
    for (const path of KEEP_CURRENT) {
      const row = byPath(path);
      assert.equal(row.title, row.currentTitle.replace(/\s+/g, ' ').trim(), path);
      assert.equal(row.description, row.currentDescription.replace(/\s+/g, ' ').trim(), path);
    }
    const triangle = byPath('/triangle-area-grade-7');
    assert.equal(triangle.currentTitle, 'שטח משולש לכיתה ז׳ | דפי עבודה חינם');
    assert.equal(triangle.title, triangle.currentTitle);
  });

  it('open questions stay with Noam: grade 1 topics 4, 19, 23 are flagged, unchanged and unapproved', () => {
    const flagged = committed.filter((item) => item.needsDecision).map((item) => item.path).sort();
    assert.deepEqual(flagged, Object.keys(NEEDS_DECISION).sort());
    assert.deepEqual(flagged, ['/worksheets?grade=1&topic=19', '/worksheets?grade=1&topic=23', '/worksheets?grade=1&topic=4']);
    assert.equal(byPath('/worksheets?grade=1&topic=19').title, 'מרכיבים ומפרקים לכיתה א׳ | נועם דורון');
    assert.equal(byPath('/worksheets?grade=1&topic=23').title, 'הרכבה ופירוק לכיתה א׳ | נועם דורון');
    for (const path of flagged) assert.equal(byPath(path).approved, false);
  });
});
