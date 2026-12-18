import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import wording from '../src/data/topic-wording-5787.json';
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
  const show = (slug: string) => presentTopicWording(read(slug));
  assert.equal(show('adjacent-vertical-angles-grade-7').h1, 'זוויות צמודות וזוויות קודקודיות לכיתה ז׳');
  assert.match(show('combining-like-terms-grade-7').title, /כינוס איברים דומים וחוק הפילוג/);
  assert.match(show('linear-function-grade-8').title, /פונקציה ליניארית/);
  assert.match(show('linear-function-grade-9').title, /פונקציה קווית/);
  assert.match(show('equations-numeric-denominator-grade-9').title, /פתרון משוואות ממעלה ראשונה עם מכנה מספרי לכיתה ט׳ מצומצמת/);
  assert.match(show('probability-experiments-fairness-grade-8').h1, /הסתברות א - בסיס/);
  assert.match(show('probability-sample-space-grade-8').h1, /הסתברות ב/);
  assert.notEqual(show('coordinate-plane-four-quadrants-grade-7').h1, show('coordinate-plane-quadrants-grade-7').h1);
  assert.notEqual(show('factoring-grade-9').h1, show('complete-factoring-grade-9').h1);
});
