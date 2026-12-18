import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import wording from '../src/data/topic-wording-5787.json';
import { presentPracticeCopy } from '../src/lib/topicPracticeCopy';
import practice from '../src/data/topic-practice-copy.json';
import { presentTopicWording } from '../src/lib/topicWording';
import type { TopicPageContent } from '../src/lib/topicPages';

const routes = new URL('../src/pages/', import.meta.url);
const captures = new URL('../src/data/topic-pages/', import.meta.url);
const plain = (text: string) => text.replace(/[\u2066-\u2069]/gu, '');
const read = (slug: string): TopicPageContent =>
  JSON.parse(readFileSync(new URL(slug + '.json', captures), 'utf8'));

test('each routed topic has one reviewed source or a documented exception', () => {
  const routeFiles = new Set(readdirSync(routes));
  const active = readdirSync(captures)
    .filter(file => file.endsWith('.json'))
    .map(file => file.slice(0, -5))
    .filter(slug => routeFiles.has(slug + '.astro'));
  const reviewed = [...Object.keys(wording.topics), ...Object.keys(wording.unmatched)];
  assert.deepEqual(reviewed.sort(), active.sort());
  for (const [slug, reason] of Object.entries(wording.unmatched)) {
    assert.ok(reason, slug);
    const page = read(slug);
    assert.equal(presentTopicWording(page), page);
  }
});

test('use the exact grade-specific phrase and preserve every destination and entity', () => {
  const titles = new Set<string>();
  const headings = new Set<string>();
  for (const [slug, row] of Object.entries(wording.topics)) {
    const page = read(slug);
    const original = structuredClone(page);
    const result = presentTopicWording(page);
    assert.deepEqual(page, original, slug);
    const source = wording.sources[row.source as keyof typeof wording.sources];
    assert.ok(source.url.startsWith('https://meyda.education.gov.il/'), slug);
    assert.ok(row.page >= 1 && row.page <= source.pages, slug);
    assert.equal(row.source[0], page.grade < 7 ? 'e' : String(page.grade), slug);
    const escaped = row.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const term = new RegExp('(?<![\\p{L}\\p{N}])' + escaped + '(?![\\p{L}\\p{N}])', 'u');
    for (const value of [result.h1, result.title, result.description]) {
      assert.match(plain(value), term, slug);
      assert.doesNotMatch(value, /[⟨¦⟩]/u, slug);
    }
    assert.ok(!titles.has(result.title), slug);
    assert.ok(!headings.has(plain(result.h1)), slug);
    titles.add(result.title);
    headings.add(plain(result.h1));
    const before = structuredClone(original);
    before.h1 = result.h1;
    before.title = result.title;
    before.description = result.description;
    for (const node of before.jsonLd['@graph'] as Record<string, unknown>[]) {
      if (!['WebPage', 'LearningResource'].includes(String(node['@type']))) continue;
      node.name = node['@type'] === 'WebPage' ? result.title : plain(result.h1);
      node.description = result.description;
    }
    assert.deepEqual(result, before, slug);
  }
  for (const slug of Object.keys(wording.unmatched)) {
    const page = read(slug);
    assert.ok(!titles.has(page.title) && !headings.has(plain(page.h1)), slug);
  }
});

test('keep the Ministry spelling, repeated nouns, separate routes and track scope', () => {
  const show = (slug: string) => presentTopicWording(presentPracticeCopy(read(slug)));
  assert.equal(show('adjacent-vertical-angles-grade-7').h1, 'זוויות צמודות וזוויות קודקודיות, חוצה זווית לכיתה ז׳');
  assert.match(show('combining-like-terms-grade-7').title, /כינוס איברים דומים וחוק הפילוג/);
  assert.match(show('linear-function-grade-8').title, /פונקציה ליניארית/);
  assert.match(show('linear-function-grade-9').title, /פונקציה קווית/);
  assert.match(show('equations-numeric-denominator-grade-9').title, /פתרון משוואות ממעלה ראשונה עם מכנה מספרי לכיתה ט׳ מצומצמת/);
  assert.match(show('probability-experiments-fairness-grade-8').h1, /הסתברות א - בסיס/);
  assert.match(show('probability-sample-space-grade-8').h1, /הסתברות ב/);
  assert.notEqual(show('coordinate-plane-four-quadrants-grade-7').h1, show('coordinate-plane-quadrants-grade-7').h1);
  assert.notEqual(show('factoring-grade-9').h1, show('complete-factoring-grade-9').h1);
});

test('describe the exercises behind each destination, including shared sets', () => {
  const show = (slug: string) => presentTopicWording(presentPracticeCopy(read(slug)));
  const shape = show('compose-decompose-grade-1');
  const otherShape = show('shapes-compose-decompose-grade-1');
  assert.match(shape.title, /חיתוך מלבן והרכבת צורות גאומטריות/);
  assert.doesNotMatch(shape.title + shape.intro + JSON.stringify(shape.sections), /פירוק של מספרים|לפרק מספר|5 \+ 3/);
  assert.equal(shape.catalogCta.catalogTopicId, 19);
  assert.equal(otherShape.catalogCta.catalogTopicId, 23);
  assert.notEqual(shape.title, otherShape.title);
  assert.doesNotMatch(show('numbers-operations-review-grade-2').title, /100/);
  assert.doesNotMatch(show('clock-duration-grade-2').title, /רבע/);
  assert.match(show('divide-decimals-grade-6').intro, /מחלקים מספרים עשרוניים/);
  const basics = show('equations-basics-grade-7');
  assert.deepEqual(basics.catalogCtas.map(c => c.catalogTopicId), [23, 34, 32]);
  assert.doesNotMatch(basics.title, /דו־שלב/);
  assert.match(basics.intro, /חזרה על הצבה/);
  assert.match(show('equations-advanced-grade-7').intro, /מיועדת לחזרה/);
  assert.match(show('equation-representations-grade-7').title, /מאזניים, טבלה ומשוואה/);
  const statistics = show('statistics-grade-8');
  assert.match(statistics.title, /שכיחות יחסית/);
  assert.doesNotMatch(statistics.title + statistics.intro + JSON.stringify(statistics.sections), /חציון|ממוצע/);
  assert.match(show('word-problems-choosing-unknowns-grade-8').title, /הגדרת הנעלם נתונה/);
  const coords = show('coordinate-plane-grade-8');
  assert.match(coords.description, /בשאלות 5 ו־7/);
  assert.equal(coords.catalogCta.catalogTopicId, 55);
  assert.notEqual(coords.title, show('integrated-geometry-grade-8').title);
  const circle = show('circle-area-circumference-grade-8');
  assert.doesNotMatch(circle.title + circle.description, /שטח עיגול/);
  assert.match(circle.title, /מיתרים ופריסת גליל/);
  assert.match(show('cylinder-volume-grade-8').title, /שטח עיגול/);
  assert.doesNotMatch(JSON.stringify(show('triangle-calculations-grade-9').sections[0]), /פיתגורס/);
  assert.doesNotMatch(show('pythagorean-theorem-grade-9').intro, /לבדיקה אם/);
  assert.doesNotMatch(show('triangle-sides-angles-grade-9').intro, /אי־שוויון/);
});

test('every practice edit still applies to a visible sentence and preserves the original navigation', () => {
  for (const [slug, edits] of Object.entries(practice)) {
    const page = read(slug);
    const original = structuredClone(page);
    const revised = presentPracticeCopy(page);
    assert.deepEqual(page, original, slug);
    assert.deepEqual(revised.catalogCta, page.catalogCta, slug);
    assert.deepEqual(revised.catalogCtas, page.catalogCtas, slug);
    assert.deepEqual(revised.relatedTopics, page.relatedTopics, slug);
    const ctas = (p: TopicPageContent) => p.bodyFlow?.filter(b => b.type === 'cta');
    assert.deepEqual(ctas(revised), ctas(original), slug);
    const sentences = (p: TopicPageContent) => plain(JSON.stringify([p.intro, p.bodyFlow ?? p.sections, p.faqGroups]));
    for (const [from, to] of edits) {
      assert.ok(sentences(page).includes(from), slug + ' missing source phrase ' + from);
      assert.ok(sentences(revised).includes(to), slug + ' missing replacement ' + to);
    }
  }
});
