import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ALL_GAMES } from '../src/lib/eliyahuGames.ts';
import { loadCatalog } from '../src/lib/catalog/loadCatalog.ts';
import { catalogLandingCoverage } from '../src/lib/catalogLandingCoverage.ts';
const plan = JSON.parse(readFileSync(new URL('../../../docs/games/grade9-one-game-per-topic-plan.json', import.meta.url), 'utf8'));
const catalog = loadCatalog().grades.find(g => g.grade === 9)!;
const byTopic = new Map(catalogLandingCoverage(9).map(r => [r.topicId, r.slugs]));
test('grade 9 has one unique primary game assignment for each real catalog topic', () => {
  assert.equal(plan.grade, 9);
  assert.equal(plan.topics.length, catalog.topics.length);
  assert.equal(new Set(plan.topics.map((r: any) => r.topic)).size, catalog.topics.length);
  assert.equal(new Set(plan.topics.map((r: any) => r.primary)).size, catalog.topics.length);
  for (const row of plan.topics) {
    const topic = catalog.topics.find(t => t.id === row.topic);
    assert.ok(topic, `unknown topic ${row.topic}`);
    assert.equal(row.title, topic.title);
    assert.ok(byTopic.get(row.topic)?.includes(row.href.replace(/^\//, '')), `wrong landing for ${row.topic}`);
  }
});
test('prepared/existing primary games really teach the assigned topic; planned games are not counted as ready', () => {
  let planned = 0;
  for (const row of plan.topics) {
    if (row.status.startsWith('משחק ייעודי חדש')) {
      planned += 1;
      assert.equal(ALL_GAMES.some(g => g.slug === row.primary), false, `planned ${row.primary} is wrongly registered before authoring`);
      continue;
    }
    const game = ALL_GAMES.find(g => g.slug === row.primary);
    assert.ok(game, `missing ready ${row.primary}`);
    assert.ok(game.topics.some(t => t.grade === 9 && t.topic === row.topic), `unearned topic assignment ${row.topic}`);
  }
  assert.equal(planned, 25);
});
test('overbroad curriculum-unit games are not included in the dedicated game branch', () => {
  for (const slug of ['quadratics-parabola-powers-grade9', 'quadrilaterals-circles-geometry-grade9']) {
    assert.equal(ALL_GAMES.some(g => g.slug === slug), false);
  }
});
