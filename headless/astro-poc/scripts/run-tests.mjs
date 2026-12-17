#!/usr/bin/env node
/**
 * Split test runner: deterministic unit suite vs external live-SSR parity.
 * Never conflates the two into a single silent "all green".
 *
 * Usage:
 *   node scripts/run-tests.mjs              # both, separate summaries; exit 1 if either fails
 *   node scripts/run-tests.mjs --unit
 *   node scripts/run-tests.mjs --live-ssr
 *   node scripts/run-tests.mjs --unit --shard 1/8
 *   node scripts/run-tests.mjs --check-shards
 *   node scripts/run-tests.mjs --plan
 *
 * Unit shards. scripts/test-timings.json holds the time of each test file and
 * the number of shards. The files go to the shards from the slowest down, each
 * to the shard with the least load so far. The plan is a pure function of the
 * file list and that table, so every shard job computes the same plan from the
 * same checkout and the workflow passes only the shard number. The table
 * changes in a pull request, never from CI.
 *
 * CI profiles (run 49003826470, 2026-12-12) put three browser audits far ahead
 * of everything else, so each lands alone: landing-motion-pr-b ~575s,
 * landing-motion-pr-c ~476s, landing-motion-pr-a ~314s, then
 * measured-prefix-compat ~52s and review-gallery-focus ~25s. The critical path
 * is the slowest single file until that audit is split. More shards only
 * shorten what runs next to it, and a shard past MAX_SHARD_COUNT waits for a
 * runner instead of running: GitHub Free runs 20 hosted jobs at once for the
 * whole account, shared by every pull request.
 *
 * The in-process cap for one shard stays 45 minutes.
 */
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIMINGS_PATH = join(root, 'scripts', 'test-timings.json');
/** Shards when the timings table is missing. */
export const DEFAULT_SHARD_COUNT = 4;
/** More shards than this wait for runners instead of running (see the header). */
export const MAX_SHARD_COUNT = 8;
/** Loading a file and running its hooks, on top of its tests. */
export const PER_FILE_OVERHEAD_MS = 550;
/** Test time of a file the table does not list: about the median file. */
export const UNKNOWN_FILE_TEST_MS = 150;
const LIVE_SSR_FILES = new Set(['blog-archive-ssr-gate.test.ts', 'blog-posts-live-sitemap.test.ts']);
const DRAWING_HINT_FILE = 'drawing-hint-topic.test.ts';

export function listTestFiles() {
  return readdirSync(join(root, 'tests')).filter((file) => file.endsWith('.test.ts'));
}

/**
 * The shard count and the test time per file in ms, from
 * scripts/test-timings.json. `found` is false when the table cannot be read;
 * the count is whatever the table says, so the coverage check can reject it.
 */
export function loadTimings(path = TIMINGS_PATH) {
  const table = { shardCount: DEFAULT_SHARD_COUNT, files: {}, found: false };
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return table;
  }
  table.found = true;
  if (parsed?.shardCount !== undefined) table.shardCount = parsed.shardCount;
  for (const [file, ms] of Object.entries(parsed?.files || {})) {
    if (Number.isFinite(ms) && ms >= 0) table.files[file] = ms;
  }
  return table;
}

/** A count the plan can use even when the table's own count is broken. */
function countForPlan(table) {
  return Number.isInteger(table.shardCount) && table.shardCount >= 1 ? table.shardCount : DEFAULT_SHARD_COUNT;
}

/** What one file costs a shard: its tests from the table, plus loading it. */
export function fileCostMs(file, table) {
  return (table.files[file] ?? UNKNOWN_FILE_TEST_MS) + PER_FILE_OVERHEAD_MS;
}

/**
 * Deal the files to the shards, slowest first, each to the shard with the
 * least load so far. The name breaks ties, so the same inputs give the same
 * plan in every job. Never more shards than files.
 */
export function planShards(files, table) {
  const count = Math.max(1, Math.min(countForPlan(table), files.length));
  const shards = Array.from({ length: count }, () => ({ files: [], plannedMs: 0 }));
  const ordered = [...files].sort(
    (a, b) => fileCostMs(b, table) - fileCostMs(a, table) || (a < b ? -1 : a > b ? 1 : 0),
  );
  for (const file of ordered) {
    let target = shards[0];
    for (const shard of shards.slice(1)) {
      if (shard.plannedMs < target.plannedMs) target = shard;
    }
    target.files.push(file);
    target.plannedMs += fileCostMs(file, table);
  }
  for (const shard of shards) shard.files.sort();
  return shards;
}

/**
 * The plan for the repository, with everything a shard job or the summary
 * needs to trust it: each canonical file exactly once, no live-SSR file, no
 * empty shard, a shard count that does not queue for runners. `deal` exists
 * so a test can hand in a broken dealer.
 */
export function verifyShardCoverage(all = listTestFiles(), table = loadTimings(), deal = planShards) {
  const live = all.filter((file) => LIVE_SSR_FILES.has(file)).sort();
  const canonical = all.filter((file) => !LIVE_SSR_FILES.has(file)).sort();
  const problems = [];
  const missingLive = [...LIVE_SSR_FILES].filter((file) => !live.includes(file));
  if (missingLive.length) problems.push(`missing live-ssr files: ${missingLive.join(', ')}`);
  if (!canonical.includes(DRAWING_HINT_FILE)) problems.push(`missing ${DRAWING_HINT_FILE}`);
  if (!Number.isInteger(table.shardCount) || table.shardCount < 1) {
    problems.push(`shardCount in scripts/test-timings.json must be a whole number of 1 or more, got ${JSON.stringify(table.shardCount)}`);
  } else if (table.shardCount > MAX_SHARD_COUNT) {
    problems.push(`shardCount ${table.shardCount} in scripts/test-timings.json is above MAX_SHARD_COUNT ${MAX_SHARD_COUNT}: those shards would wait for runners`);
  }
  const plan = deal(canonical, table);
  const buckets = plan.map((shard) => [...shard.files].sort());
  const plannedMs = plan.map((shard) => shard.plannedMs);
  buckets.forEach((bucket, offset) => {
    if (!bucket.length) problems.push(`shard ${offset + 1} is empty`);
  });
  const seen = new Map();
  for (const file of buckets.flat()) seen.set(file, (seen.get(file) || 0) + 1);
  const missing = canonical.filter((file) => !seen.has(file));
  const duplicates = [...seen.entries()].filter(([, count]) => count !== 1).map(([file]) => file);
  const extra = [...seen.keys()].filter((file) => !canonical.includes(file));
  const liveLeak = [...seen.keys()].filter((file) => LIVE_SSR_FILES.has(file));
  if (missing.length) problems.push(`missing from shard union: ${missing.join(', ')}`);
  if (duplicates.length) problems.push(`duplicated across shards: ${duplicates.join(', ')}`);
  if (extra.length) problems.push(`unexpected shard files: ${extra.join(', ')}`);
  if (liveLeak.length) problems.push(`live-ssr files entered a unit shard: ${liveLeak.join(', ')}`);
  if (seen.size !== canonical.length || buckets.reduce((sum, bucket) => sum + bucket.length, 0) !== canonical.length) {
    problems.push(`union size ${seen.size} != canonical size ${canonical.length}`);
  }
  return {
    ok: problems.length === 0,
    problems,
    canonical,
    live,
    buckets,
    plannedMs,
    shardCount: buckets.length,
    foundTimings: table.found,
  };
}

function printShardCoverage(coverage, table) {
  console.log(`canonical unit files: ${coverage.canonical.length}`);
  console.log(`live-ssr excluded: ${coverage.live.length}`);
  console.log(
    table.found
      ? `timings table: ${Object.keys(table.files).length} files with a measured time`
      : `timings table: scripts/test-timings.json not found; every file is planned at ${UNKNOWN_FILE_TEST_MS + PER_FILE_OVERHEAD_MS} ms`,
  );
  coverage.buckets.forEach((bucket, offset) => {
    const slowest = bucket.length
      ? bucket.reduce((top, file) => (fileCostMs(file, table) > fileCostMs(top, table) ? file : top), bucket[0])
      : '-';
    console.log(
      `shard ${offset + 1}/${coverage.shardCount}: ${bucket.length} files, planned ${Math.round(coverage.plannedMs[offset] / 1000)} s, slowest ${slowest}`,
    );
  });
  if (!coverage.ok) {
    for (const problem of coverage.problems) console.error(`shard coverage: ${problem}`);
  } else {
    console.log('shard union equals the canonical unit list exactly once');
  }
}

/** The plan as one JSON line, and as job outputs for the workflow. */
function printPlan(coverage) {
  console.log(
    JSON.stringify({
      ok: coverage.ok,
      shardCount: coverage.shardCount,
      plannedMs: coverage.plannedMs,
      files: coverage.buckets.map((bucket) => bucket.length),
      problems: coverage.problems,
    }),
  );
  for (const problem of coverage.problems) console.error(`shard coverage: ${problem}`);
  if (coverage.ok && process.env.GITHUB_OUTPUT) {
    const indexes = coverage.buckets.map((_, offset) => offset + 1);
    appendFileSync(process.env.GITHUB_OUTPUT, `shard_count=${coverage.shardCount}\nshard_indexes=${JSON.stringify(indexes)}\n`);
  }
}

function usage() {
  console.error('Use no flag for the full suite, exactly one of --unit and --live-ssr, --unit --shard <index>/<total>, --check-shards alone, or --plan alone.');
  process.exit(2);
}

/** `1/8` is { index: 1, total: 8 }. Anything else is null. */
export function parseShardSpec(spec) {
  const match = /^([1-9]\d*)\/([1-9]\d*)$/.exec(spec || '');
  if (!match) return null;
  const index = Number(match[1]);
  const total = Number(match[2]);
  return index > total ? null : { index, total };
}

function parseArgs(argv) {
  const opts = { mode: 'all', shard: null, checkShards: false, plan: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--unit') {
      if (opts.mode === 'live') usage();
      opts.mode = 'unit';
    } else if (arg === '--live-ssr') {
      if (opts.mode === 'unit') usage();
      opts.mode = 'live';
    } else if (arg === '--check-shards') {
      opts.checkShards = true;
    } else if (arg === '--plan') {
      opts.plan = true;
    } else if (arg === '--shard' || arg.startsWith('--shard=')) {
      const value = arg === '--shard' ? argv[i + 1] : arg.slice('--shard='.length);
      if (arg === '--shard') i += 1;
      opts.shard = parseShardSpec(value);
      if (!opts.shard) usage();
    } else {
      usage();
    }
  }
  if (opts.checkShards && (opts.shard || opts.plan || opts.mode !== 'all')) usage();
  if (opts.plan && (opts.shard || opts.checkShards || opts.mode !== 'all')) usage();
  if (opts.shard && opts.mode !== 'unit') usage();
  return opts;
}

function runSuite(name, files, outDir) {
  if (!files.length) {
    return { name, ok: false, skipped: 0, tests: 0, pass: 0, fail: 0, cancelled: 0, output: 'Required suite has no test files; no passing suite is claimed' };
  }
  const patterns = files.map((file) => `tests/${file}`);
  // Keep the drawing harness isolated and cap every test process. Running the
  // full inventory at CPU-count concurrency previously exhausted host memory.
  const nodeOptions = [process.env.NODE_OPTIONS || '', '--max-old-space-size=2048'].filter(Boolean).join(' ');
  const started = Date.now();
  const result = spawnSync(process.execPath, ['--import', 'tsx', '--test', '--test-reporter=tap', '--test-concurrency=1', ...patterns], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, NODE_OPTIONS: nodeOptions },
    maxBuffer: 32 * 1024 * 1024,
    // One shard is a single ~10 minute browser audit, or a balanced share of
    // the other files (~2 minutes). The unsharded suite still needs the
    // historical 45 minute cap.
    timeout: 45 * 60 * 1000,
  });
  const output = `${result.stdout || ''}${result.stderr || ''}`;
  const logPath = join(outDir, `${name}.tap.log`);
  writeFileSync(logPath, output);
  const passMatch = output.match(/^# pass (\d+)$/m);
  const failMatch = output.match(/^# fail (\d+)$/m);
  const testsMatch = output.match(/^# tests (\d+)$/m);
  const skippedMatch = output.match(/^# skipped (\d+)$/m);
  const cancelledMatch = output.match(/^# cancelled (\d+)$/m);
  const completeSummary = Boolean(testsMatch && passMatch && failMatch && skippedMatch && cancelledMatch);
  return {
    name,
    files: patterns,
    nodeHeapLimitMiB: 2048,
    testConcurrency: 1,
    elapsedMs: Date.now() - started,
    ok: result.status === 0 && !result.error && completeSummary && Number(failMatch[1]) === 0 && Number(cancelledMatch[1]) === 0,
    exitCode: result.status,
    tests: testsMatch ? Number(testsMatch[1]) : null,
    pass: passMatch ? Number(passMatch[1]) : null,
    fail: failMatch ? Number(failMatch[1]) : null,
    skipped: skippedMatch ? Number(skippedMatch[1]) : null,
    cancelled: cancelledMatch ? Number(cancelledMatch[1]) : null,
    completeSummary,
    processError: result.error ? { name: result.error.name, code: result.error.code } : null,
    logPath,
    outputTail: output.trim().split('\n').slice(-30).join('\n'),
  };
}

function noteSummary(shard, shardCount, plannedMs, suites) {
  const label = shard ? `shard ${shard}/${shardCount}` : 'full unit suite';
  const lines = suites.map((suite) => `${suite.name} tests=${suite.tests} pass=${suite.pass} fail=${suite.fail}`).join('; ');
  const tookMs = suites.reduce((sum, suite) => sum + (suite.elapsedMs || 0), 0);
  // The plan is only as good as its table. Say so when a shard drifts, instead
  // of waiting for someone to notice the slow shard.
  if (shard && suites.length && tookMs > plannedMs * 1.5 && tookMs - plannedMs > 30_000) {
    console.log(
      `::warning::${label} took ${Math.round(tookMs / 1000)} s against a planned ${Math.round(plannedMs / 1000)} s. scripts/test-timings.json needs the new times.`,
    );
  }
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryPath) return;
  const plan = shard ? `; planned ${Math.round(plannedMs / 1000)} s, took ${Math.round(tookMs / 1000)} s` : '';
  appendFileSync(summaryPath, `\n- ${label}: ${lines}${plan}\n`);
}

function main() {
  const table = loadTimings();
  const opts = parseArgs(process.argv.slice(2));
  if (opts.checkShards || opts.plan) {
    const coverage = verifyShardCoverage(listTestFiles(), table);
    if (opts.plan) printPlan(coverage);
    else printShardCoverage(coverage, table);
    process.exit(coverage.ok ? 0 : 1);
  }

  const outDir = join(root, 'reports', 'test-suites');
  mkdirSync(outDir, { recursive: true });

  // A shard job recomputes the plan the workflow's plan job made: same checkout,
  // same file list, same table. The total it was given is the plan's shard
  // count, which is below the table's when there are fewer files than shards.
  let plan = null;
  let plannedMs = null;
  const shardIndex = opts.shard ? opts.shard.index : null;
  if (opts.shard) {
    plan = verifyShardCoverage(listTestFiles(), table);
    if (opts.shard.total !== plan.shardCount) {
      console.error(
        `--shard ${shardIndex}/${opts.shard.total}: the plan has ${plan.shardCount} shards (shardCount ${JSON.stringify(table.shardCount)} in scripts/test-timings.json, ${plan.canonical.length} unit files).`,
      );
      process.exit(2);
    }
    plannedMs = plan.plannedMs[shardIndex - 1];
  }

  const report = {
    startedAt: new Date().toISOString(),
    shard: plan ? `${shardIndex}/${plan.shardCount}` : null,
    plannedMs,
    suites: [],
    ok: true,
    note:
      'Deterministic unit suite must not be reported green when only live-SSR external checks fail, and vice versa. Live-SSR hits production network.',
  };

  if (opts.mode !== 'live') {
    const runRecorded = (title, suite) => {
      report.suites.push(suite);
      if (!suite.ok) report.ok = false;
      console.log(`\n=== ${title} ===`);
      console.log(suite.ok ? 'PASS' : 'FAIL', `tests=${suite.tests} pass=${suite.pass} fail=${suite.fail}`);
      if (!suite.ok) console.log(suite.outputTail);
    };
    if (!plan) {
      const unitFiles = listTestFiles().filter((file) => !LIVE_SSR_FILES.has(file) && file !== DRAWING_HINT_FILE);
      runRecorded('DETERMINISTIC UNIT', runSuite('deterministic-unit', unitFiles, outDir));
      runRecorded('DRAWING HINTS (ISOLATED, 2 GiB HEAP)', runSuite('drawing-hint-isolated', [DRAWING_HINT_FILE], outDir));
    } else {
      printShardCoverage(plan, table);
      if (!plan.ok) {
        report.ok = false;
        report.shardCoverage = plan.problems;
      } else {
        const selected = plan.buckets[shardIndex - 1];
        console.log(`\nrunning shard ${shardIndex}/${plan.shardCount}`);
        for (const file of selected) console.log(`  ${file}`);
        const unitFiles = selected.filter((file) => file !== DRAWING_HINT_FILE);
        const drawingFiles = selected.filter((file) => file === DRAWING_HINT_FILE);
        if (!unitFiles.length && !drawingFiles.length) {
          report.ok = false;
          console.error(`shard ${shardIndex}/${plan.shardCount} selected no files`);
        }
        if (unitFiles.length) {
          runRecorded('DETERMINISTIC UNIT', runSuite(`deterministic-unit-shard-${shardIndex}`, unitFiles, outDir));
        }
        if (drawingFiles.length) {
          runRecorded('DRAWING HINTS (ISOLATED, 2 GiB HEAP)', runSuite('drawing-hint-isolated', drawingFiles, outDir));
        }
      }
    }
    noteSummary(shardIndex, plan ? plan.shardCount : 0, plannedMs, report.suites);
  }

  if (opts.mode !== 'unit') {
    const live = runSuite('live-ssr-external', listTestFiles().filter((file) => LIVE_SSR_FILES.has(file)), outDir);
    report.suites.push({
      ...live,
      kind: 'external-network',
      dependency: 'https://www.noamdoronmath.co.il blog archive HTML',
    });
    if (!live.ok) report.ok = false;
    console.log('\n=== LIVE-SSR EXTERNAL PARITY ===');
    console.log(live.ok ? 'PASS' : 'FAIL', `tests=${live.tests} pass=${live.pass} fail=${live.fail}`);
    if (!live.ok) console.log(live.outputTail);
  }

  report.finishedAt = new Date().toISOString();
  const outPath = join(outDir, 'latest.json');
  writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n');
  console.log('\n=== SUMMARY ===');
  for (const suite of report.suites) {
    console.log(`- ${suite.name}: ${suite.ok ? 'PASS' : 'FAIL'} (pass=${suite.pass} fail=${suite.fail} skipped=${suite.skipped})`);
  }
  console.log('report:', outPath);
  process.exit(report.ok ? 0 : 1);
}

const entry = process.argv[1];
if (entry && realpathSync(entry) === realpathSync(fileURLToPath(import.meta.url))) main();
