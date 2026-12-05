import assert from 'node:assert/strict';
import test from 'node:test';
import { shardIndexFor, verifyShardCoverage } from './run-tests.mjs';

const LIVE = ['blog-archive-ssr-gate.test.ts', 'blog-posts-live-sitemap.test.ts'];
const base = [
  ...LIVE,
  'landing-motion-pr-a.test.ts',
  'landing-motion-pr-b.test.ts',
  'landing-motion-pr-c.test.ts',
  'drawing-hint-topic.test.ts',
  'extra.test.ts',
];

test('the repository unit files partition into 4 shards', () => {
  const coverage = verifyShardCoverage();
  assert.equal(coverage.ok, true, coverage.problems.join('\n'));
  const union = coverage.buckets.flat();
  assert.deepEqual([...union].sort(), [...coverage.canonical].sort());
  assert.equal(new Set(union).size, union.length);
  assert.deepEqual(coverage.buckets[0], ['landing-motion-pr-b.test.ts']);
  assert.deepEqual(coverage.buckets[1], ['landing-motion-pr-c.test.ts']);
  assert.deepEqual(coverage.buckets[2], ['landing-motion-pr-a.test.ts']);
  assert.equal(coverage.buckets[3].includes('drawing-hint-topic.test.ts'), true);
  for (const file of LIVE) assert.equal(union.includes(file), false);
});

test('a file left out of every shard fails the union check', () => {
  const coverage = verifyShardCoverage(base, (file) => (file === 'extra.test.ts' ? 0 : shardIndexFor(file)));
  assert.equal(coverage.ok, false);
  assert.match(coverage.problems.join('\n'), /extra\.test\.ts/);
});

test('a duplicated file fails the union check', () => {
  const coverage = verifyShardCoverage([...base, 'extra.test.ts']);
  assert.equal(coverage.ok, false);
  assert.match(coverage.problems.join('\n'), /duplicated across shards: extra\.test\.ts/);
});

test('a missing pinned audit fails the union check', () => {
  const coverage = verifyShardCoverage(base.filter((file) => file !== 'landing-motion-pr-b.test.ts'));
  assert.equal(coverage.ok, false);
  assert.match(coverage.problems.join('\n'), /landing-motion-pr-b\.test\.ts/);
});
