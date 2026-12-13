import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  DEFAULT_SHARD_COUNT,
  MAX_SHARD_COUNT,
  PER_FILE_OVERHEAD_MS,
  UNKNOWN_FILE_TEST_MS,
  fileCostMs,
  listTestFiles,
  loadTimings,
  parseShardSpec,
  planShards,
  verifyShardCoverage,
} from './run-tests.mjs';

const LIVE = ['blog-archive-ssr-gate.test.ts', 'blog-posts-live-sitemap.test.ts'];
const AUDITS = ['landing-motion-pr-a.test.ts', 'landing-motion-pr-b.test.ts', 'landing-motion-pr-c.test.ts'];
const base = [...LIVE, ...AUDITS, 'drawing-hint-topic.test.ts', 'extra.test.ts'];
const table = (shardCount, files = {}) => ({ shardCount, files, found: true });

test('the repository unit files partition into the shard count of the timings table', () => {
  const timings = loadTimings();
  const coverage = verifyShardCoverage(listTestFiles(), timings);
  assert.equal(coverage.ok, true, coverage.problems.join('\n'));
  assert.equal(timings.found, true);
  assert.ok(Number.isInteger(timings.shardCount) && timings.shardCount >= 2 && timings.shardCount <= MAX_SHARD_COUNT);
  assert.equal(coverage.shardCount, timings.shardCount);
  const union = coverage.buckets.flat();
  assert.deepEqual([...union].sort(), [...coverage.canonical].sort());
  assert.equal(new Set(union).size, union.length);
  for (const file of LIVE) assert.equal(union.includes(file), false);
});

test('no two browser audits share a shard on the repository plan', () => {
  const coverage = verifyShardCoverage(listTestFiles(), loadTimings());
  const owners = AUDITS.map((audit) => coverage.buckets.findIndex((bucket) => bucket.includes(audit)));
  assert.ok(owners.every((owner) => owner >= 0), String(owners));
  assert.equal(new Set(owners).size, AUDITS.length);
});

test('the slowest files go to different shards whatever order they come in', () => {
  const timings = table(4, {
    'landing-motion-pr-b.test.ts': 575000,
    'landing-motion-pr-c.test.ts': 476000,
    'landing-motion-pr-a.test.ts': 314000,
    'measured-prefix-compat.test.ts': 52000,
  });
  const files = [
    ...base.filter((file) => !LIVE.includes(file)),
    'measured-prefix-compat.test.ts',
    'one.test.ts',
    'two.test.ts',
  ];
  const plan = planShards(files, timings);
  assert.deepEqual(plan[0].files, ['landing-motion-pr-b.test.ts']);
  assert.deepEqual(plan[1].files, ['landing-motion-pr-c.test.ts']);
  assert.deepEqual(plan[2].files, ['landing-motion-pr-a.test.ts']);
  assert.deepEqual(plan[3].files, files.filter((file) => !AUDITS.includes(file)).sort());
  assert.deepEqual(planShards([...files].reverse(), timings), plan);
});

test('the plan keeps every shard within one file of the average', () => {
  // Thirty files of 10 s and one of 40 s over 4 shards: about 89 s each. A
  // first-come dealer in name order would leave about 110 s on one shard.
  const names = Array.from({ length: 30 }, (_, n) => `f${String(n).padStart(2, '0')}.test.ts`);
  const timings = table(4, { ...Object.fromEntries(names.map((name) => [name, 10000])), 'long.test.ts': 40000 });
  const plan = planShards([...names, 'long.test.ts'], timings);
  const loads = plan.map((shard) => shard.plannedMs);
  const average = loads.reduce((sum, ms) => sum + ms, 0) / loads.length;
  assert.ok(Math.max(...loads) <= average + fileCostMs(names[0], timings), String(loads));
  assert.ok(Math.min(...loads) >= average - fileCostMs(names[0], timings), String(loads));
  assert.equal(plan.reduce((sum, shard) => sum + shard.files.length, 0), 31);
});

test('a broken dealer that loses or duplicates a file fails the union check', () => {
  const drop = (files, timings) =>
    planShards(files, timings).map((shard, offset) => (offset === 0 ? { files: [], plannedMs: 0 } : shard));
  const lost = verifyShardCoverage(base, table(4), drop);
  assert.equal(lost.ok, false);
  assert.match(lost.problems.join('\n'), /missing from shard union: drawing-hint-topic\.test\.ts/);
  const twice = (files, timings) =>
    planShards(files, timings).map((shard, offset) =>
      offset === 0 ? { files: [...shard.files, 'extra.test.ts'], plannedMs: shard.plannedMs } : shard,
    );
  const duplicated = verifyShardCoverage(base, table(4), twice);
  assert.equal(duplicated.ok, false);
  assert.match(duplicated.problems.join('\n'), /duplicated across shards: extra\.test\.ts/);
});

test('a file listed twice fails the union check', () => {
  const coverage = verifyShardCoverage([...base, 'extra.test.ts']);
  assert.equal(coverage.ok, false);
  assert.match(coverage.problems.join('\n'), /duplicated across shards: extra\.test\.ts/);
});

test('a shard count above the ceiling fails instead of queueing for runners', () => {
  const coverage = verifyShardCoverage(base, table(100));
  assert.equal(coverage.ok, false);
  assert.match(coverage.problems.join('\n'), new RegExp(`shardCount 100 .*MAX_SHARD_COUNT ${MAX_SHARD_COUNT}`));
  for (const broken of ['8', 0, -1, 2.5, null]) {
    const count = verifyShardCoverage(base, table(broken));
    assert.equal(count.ok, false, String(broken));
    assert.match(count.problems.join('\n'), /shardCount .* whole number/);
  }
});

test('never more shards than files', () => {
  const coverage = verifyShardCoverage(base, table(MAX_SHARD_COUNT));
  assert.equal(coverage.ok, true, coverage.problems.join('\n'));
  assert.equal(coverage.shardCount, base.length - LIVE.length);
});

test('a missing or unreadable table falls back to the default count and keeps the plan complete', () => {
  const dir = mkdtempSync(join(tmpdir(), 'shard-timings-'));
  const cases = {
    missing: null,
    unreadable: '{ not json',
    wrongTypes: '{"shardCount":"8","files":{"extra.test.ts":"fast","one.test.ts":-4}}',
  };
  for (const [name, text] of Object.entries(cases)) {
    const path = join(dir, `${name}.json`);
    if (text !== null) writeFileSync(path, text);
    const timings = loadTimings(path);
    const coverage = verifyShardCoverage(base, timings);
    assert.deepEqual(timings.files, {}, name);
    const union = coverage.buckets.flat();
    assert.deepEqual([...union].sort(), [...coverage.canonical].sort(), name);
    if (text === cases.wrongTypes) {
      // A count that is not a whole number is reported, not guessed at.
      assert.equal(timings.found, true, name);
      assert.equal(coverage.ok, false, name);
    } else {
      assert.equal(timings.found, false, name);
      assert.equal(coverage.ok, true, coverage.problems.join('\n'));
      assert.equal(coverage.shardCount, DEFAULT_SHARD_COUNT, name);
    }
  }
});

test('--shard takes index/total from 1/N up to N/N and nothing else', () => {
  assert.deepEqual(parseShardSpec('1/8'), { index: 1, total: 8 });
  assert.deepEqual(parseShardSpec('8/8'), { index: 8, total: 8 });
  for (const bad of ['9/8', '0/8', '8/0', '1', '1/', '/8', '1/8/2', 'x/8', '-1/8', '', undefined]) {
    assert.equal(parseShardSpec(bad), null, String(bad));
  }
});

test('a file missing from the table costs the unknown time and a stale entry costs nothing', () => {
  const timings = table(2, { 'extra.test.ts': 100, 'gone.test.ts': 9000 });
  const plan = planShards(['extra.test.ts', 'new.test.ts'], timings);
  const planned = Object.fromEntries(plan.flatMap((shard) => shard.files.map((file) => [file, shard.plannedMs])));
  assert.equal(planned['extra.test.ts'], 100 + PER_FILE_OVERHEAD_MS);
  assert.equal(planned['new.test.ts'], UNKNOWN_FILE_TEST_MS + PER_FILE_OVERHEAD_MS);
});
