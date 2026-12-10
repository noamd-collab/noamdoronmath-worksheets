#!/usr/bin/env node
/**
 * Split test runner: deterministic unit suite vs external live-SSR parity.
 * Never conflates the two into a single silent "all green".
 *
 * Usage:
 *   node scripts/run-tests.mjs              # both, separate summaries; exit 1 if either fails
 *   node scripts/run-tests.mjs --unit
 *   node scripts/run-tests.mjs --live-ssr
 *   node scripts/run-tests.mjs --unit --shard 1/4
 *   node scripts/run-tests.mjs --check-shards
 *
 * CI profiles (run 47487982240, 2026-12-05) put ~29 minutes inside this process
 * at --test-concurrency=1. Three browser audits dominate:
 *   landing-motion-pr-b.test.ts ~549s, landing-motion-pr-c.test.ts ~480s,
 *   landing-motion-pr-a.test.ts ~306s. Each is pinned to its own shard so the
 *   critical path is one audit. Every other canonical file, including the
 *   isolated drawing harness, stays on shard 4 (~401s on that run). Re-profile
 *   if shard 4 becomes slower than shard 1.
 */
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SHARD_COUNT = 4;
const LIVE_SSR_FILES = new Set(['blog-archive-ssr-gate.test.ts', 'blog-posts-live-sitemap.test.ts']);
const DRAWING_HINT_FILE = 'drawing-hint-topic.test.ts';
const PINNED_SHARD = new Map([
  ['landing-motion-pr-b.test.ts', 1],
  ['landing-motion-pr-c.test.ts', 2],
  ['landing-motion-pr-a.test.ts', 3],
]);

export function listTestFiles() {
  return readdirSync(join(root, 'tests')).filter((file) => file.endsWith('.test.ts'));
}

export function shardIndexFor(file) {
  return PINNED_SHARD.get(file) ?? SHARD_COUNT;
}

export function filesForShard(files, index, shardOf = shardIndexFor) {
  return files.filter((file) => shardOf(file) === index).sort();
}

export function verifyShardCoverage(all = listTestFiles(), shardOf = shardIndexFor) {
  const live = all.filter((file) => LIVE_SSR_FILES.has(file)).sort();
  const canonical = all.filter((file) => !LIVE_SSR_FILES.has(file)).sort();
  const problems = [];
  const missingLive = [...LIVE_SSR_FILES].filter((file) => !live.includes(file));
  if (missingLive.length) problems.push(`missing live-ssr files: ${missingLive.join(', ')}`);
  if (!canonical.includes(DRAWING_HINT_FILE)) problems.push(`missing ${DRAWING_HINT_FILE}`);
  for (const [file, index] of PINNED_SHARD) {
    if (!canonical.includes(file)) problems.push(`pinned file missing: ${file}`);
    if (index < 1 || index >= SHARD_COUNT) problems.push(`pin ${file} must use a dedicated shard 1..${SHARD_COUNT - 1}`);
  }
  const buckets = Array.from({ length: SHARD_COUNT }, (_, offset) => filesForShard(canonical, offset + 1, shardOf));
  for (const [file, index] of PINNED_SHARD) {
    const bucket = buckets[index - 1];
    if (bucket.length !== 1 || bucket[0] !== file) {
      problems.push(`shard ${index} must be exactly ${file}, got ${bucket.join(', ') || '(empty)'}`);
    }
  }
  const seen = new Map();
  for (const file of buckets.flat()) seen.set(file, (seen.get(file) || 0) + 1);
  const missing = canonical.filter((file) => !seen.has(file));
  const duplicates = [...seen.entries()].filter(([, count]) => count !== 1).map(([file]) => file);
  const extra = [...seen.keys()].filter((file) => !canonical.includes(file));
  const liveLeak = buckets.flat().filter((file) => LIVE_SSR_FILES.has(file));
  if (missing.length) problems.push(`missing from shard union: ${missing.join(', ')}`);
  if (duplicates.length) problems.push(`duplicated across shards: ${duplicates.join(', ')}`);
  if (extra.length) problems.push(`unexpected shard files: ${extra.join(', ')}`);
  if (liveLeak.length) problems.push(`live-ssr files entered a unit shard: ${liveLeak.join(', ')}`);
  if (buckets[SHARD_COUNT - 1].length === 0) problems.push('shard 4 is empty');
  if (seen.size !== canonical.length || buckets.flat().length !== canonical.length) {
    problems.push(`union size ${seen.size} != canonical size ${canonical.length}`);
  }
  return {
    ok: problems.length === 0,
    problems,
    canonical,
    live,
    buckets,
    shardCount: SHARD_COUNT,
  };
}

function printShardCoverage(coverage) {
  console.log(`canonical unit files: ${coverage.canonical.length}`);
  console.log(`live-ssr excluded: ${coverage.live.length}`);
  coverage.buckets.forEach((bucket, offset) => {
    const pinned = [...PINNED_SHARD.entries()].find(([, index]) => index === offset + 1);
    const detail = pinned ? pinned[0] : `${bucket.length} files`;
    console.log(`shard ${offset + 1}/${coverage.shardCount}: ${bucket.length} (${detail})`);
  });
  if (!coverage.ok) {
    for (const problem of coverage.problems) console.error(`shard coverage: ${problem}`);
  } else {
    console.log('shard union equals the canonical unit list exactly once');
  }
}

function usage() {
  console.error('Use no flag for the full suite, exactly one of --unit and --live-ssr, --unit --shard <index>/4, or --check-shards alone.');
  process.exit(2);
}

function parseShardSpec(spec) {
  const match = /^([1-9]\d*)\/([1-9]\d*)$/.exec(spec || '');
  if (!match) usage();
  const index = Number(match[1]);
  const total = Number(match[2]);
  if (total !== SHARD_COUNT || index > total) {
    console.error(`--shard must be from 1/${SHARD_COUNT} through ${SHARD_COUNT}/${SHARD_COUNT}.`);
    process.exit(2);
  }
  return index;
}

function parseArgs(argv) {
  const opts = { mode: 'all', shard: null, checkShards: false };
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
    } else if (arg === '--shard') {
      opts.shard = parseShardSpec(argv[i + 1]);
      i += 1;
    } else if (arg.startsWith('--shard=')) {
      opts.shard = parseShardSpec(arg.slice('--shard='.length));
    } else {
      usage();
    }
  }
  if (opts.checkShards && (opts.shard || opts.mode !== 'all')) usage();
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
    // One shard is one browser audit (~9 minutes) or the residual files (~7 minutes).
    // The unsharded suite still needs the historical 45 minute cap.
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

function noteSummary(shard, suites) {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryPath) return;
  const label = shard ? `shard ${shard}/${SHARD_COUNT}` : 'full unit suite';
  const lines = suites.map((suite) => `${suite.name} tests=${suite.tests} pass=${suite.pass} fail=${suite.fail}`).join('; ');
  appendFileSync(summaryPath, `\n- ${label}: ${lines}\n`);
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.checkShards) {
    const coverage = verifyShardCoverage();
    printShardCoverage(coverage);
    process.exit(coverage.ok ? 0 : 1);
  }

  const outDir = join(root, 'reports', 'test-suites');
  mkdirSync(outDir, { recursive: true });

  const report = {
    startedAt: new Date().toISOString(),
    shard: opts.shard ? `${opts.shard}/${SHARD_COUNT}` : null,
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
    if (!opts.shard) {
      const unitFiles = listTestFiles().filter((file) => !LIVE_SSR_FILES.has(file) && file !== DRAWING_HINT_FILE);
      runRecorded('DETERMINISTIC UNIT', runSuite('deterministic-unit', unitFiles, outDir));
      runRecorded('DRAWING HINTS (ISOLATED, 2 GiB HEAP)', runSuite('drawing-hint-isolated', [DRAWING_HINT_FILE], outDir));
    } else {
      const coverage = verifyShardCoverage();
      printShardCoverage(coverage);
      if (!coverage.ok) {
        report.ok = false;
        report.shardCoverage = coverage.problems;
      } else {
        const selected = coverage.buckets[opts.shard - 1];
        console.log(`\nrunning shard ${opts.shard}/${SHARD_COUNT}`);
        for (const file of selected) console.log(`  ${file}`);
        const unitFiles = selected.filter((file) => file !== DRAWING_HINT_FILE);
        const drawingFiles = selected.filter((file) => file === DRAWING_HINT_FILE);
        if (!unitFiles.length && !drawingFiles.length) {
          report.ok = false;
          console.error(`shard ${opts.shard}/${SHARD_COUNT} selected no files`);
        }
        if (unitFiles.length) {
          runRecorded('DETERMINISTIC UNIT', runSuite(`deterministic-unit-shard-${opts.shard}`, unitFiles, outDir));
        }
        if (drawingFiles.length) {
          runRecorded('DRAWING HINTS (ISOLATED, 2 GiB HEAP)', runSuite('drawing-hint-isolated', drawingFiles, outDir));
        }
      }
    }
    noteSummary(opts.shard, report.suites);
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
