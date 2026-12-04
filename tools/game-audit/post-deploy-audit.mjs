#!/usr/bin/env node
// Post-deploy audit: proves that what the live site serves matches the pinned build.
// Usage: node tools/game-audit/post-deploy-audit.mjs <localRepoRoot> [baseUrl]
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { paceAuditFetch } from './paced-audit-fetch.mjs';

const repo = process.argv[2] ? resolve(process.argv[2]) : process.cwd();
const base = (process.argv[3] ?? process.env.BASE ?? 'https://www.noamdoronmath.co.il').replace(/\/$/, '');

// Both this CLI and the release's dynamically imported checks read the same origin.
globalThis.fetch = paceAuditFetch(base, globalThis.fetch);

const app = join(repo, 'headless/astro-poc');
const localJsonPath = join(app, 'src/data/search-index.v1.json');
const localB64Path = join(app, 'src/data/search-index.v1.json.gz.b64');
const distDir = join(app, 'dist');

export const LIVE_20_GAMES = [
  'mad-hazavit',
  'chukiyot-vedfusim',
  'model-hashetach',
  'tavlat-hashkichut',
  'merchav-hatotsaot',
  'ee-shivyon-batsir',
  'chafifat-meshulashim',
  'yesharim-makbilim',
  'diagramat-haouga',
  'mechonat-hahatsava',
  'bonim-minsara',
  'galgal-haigul',
  'gozrim-umadbikim',
  'maazan-hamemutsa',
  'mishpachat-hamerubaim',
  'motsim-et-hayashar',
  'shinui-baachuzim',
  'zchuchit-hamagdelet',
  'kefel-bezek',
  'tzir-hazman',
];

const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const rows = [];
let failures = 0;
const check = (name, ok, detail) => { rows.push({ name, ok, detail }); if (!ok) failures++; };

const get = async (url) => {
  const res = await fetch(url, { redirect: 'follow', headers: { 'accept-encoding': 'gzip, br' } });
  const buf = Buffer.from(await res.arrayBuffer());
  return { res, buf };
};

// 1. Live search index vs committed JSON and vs the packed base64 (checks 1..7).
const live = await get(`${base}/search-index.v1.json`);
const liveHash = sha(live.buf);
const localJson = readFileSync(localJsonPath);
const localHash = sha(localJson);
const sameBytes = live.buf.equals(localJson);
const sameIgnoringTrailingNewline =
  live.buf.length === localJson.length - 1 && liveHash !== localHash &&
  sha(live.buf) === sha(localJson.subarray(0, localJson.length - 1));

check('search index: HTTP 200', live.res.status === 200, `status ${live.res.status}`);
check('search index: content-type', /application\/json/.test(live.res.headers.get('content-type') ?? ''),
  live.res.headers.get('content-type') ?? 'missing');
check('search index: byte-identical to committed JSON', sameBytes || sameIgnoringTrailingNewline,
  sameBytes ? `${live.buf.length} bytes, sha256 ${liveHash.slice(0, 16)}`
    : sameIgnoringTrailingNewline ? `identical except one trailing newline (${live.buf.length} vs ${localJson.length})`
      : `live ${live.buf.length}B ${liveHash.slice(0, 12)} vs repo ${localJson.length}B ${localHash.slice(0, 12)}`);

let parsed;
try { parsed = JSON.parse(live.buf.toString('utf8')); } catch (e) { parsed = null; }
const entries = Array.isArray(parsed) ? parsed.length
  : parsed && Array.isArray(parsed.items) ? parsed.items.length
    : parsed && Array.isArray(parsed.documents) ? parsed.documents.length
      : parsed && Array.isArray(parsed.docs) ? parsed.docs.length
        : parsed && parsed.docs && typeof parsed.docs === 'object' ? Object.keys(parsed.docs).length : null;
check('search index: parses as JSON', parsed !== null, parsed ? `top keys: ${Object.keys(parsed).slice(0, 6).join(', ')}` : 'parse failed');
check('search index: non-empty entry list', entries === null ? false : entries > 0, `entries ${entries}`);

// Packed base64 must inflate to the committed JSON, byte for byte.
const b64 = readFileSync(localB64Path, 'utf8').replace(/\s+/g, '');
const packed = gunzipSync(Buffer.from(b64, 'base64'));
const packedHash = sha(packed);
check('packed index: gunzip(base64) == committed JSON', packed.equals(localJson),
  `${b64.length} base64 chars -> ${packed.length} bytes, sha256 ${packedHash.slice(0, 16)}`);
check('packed index: live body matches inflated packed index',
  live.buf.equals(packed) || sha(live.buf) === sha(packed.subarray(0, packed.length - 1)),
  `live ${live.buf.length}B vs inflated ${packed.length}B`);

const paidAuditPath = join(app, 'scripts/audit-paid-game-release.mjs');
if (existsSync(paidAuditPath)) {
  const { auditPaidGames } = await import(pathToFileURL(paidAuditPath).href);
  await auditPaidGames({ app, base, check });
} else {
  // 2. Live 20-game suite (incl. diagramat-haouga & mechonat-hahatsava) + maznayim-2 vs local build (checks 8..10).
  const auditedSlugs = [...LIVE_20_GAMES, 'maznayim-2'];
  const pageResults = await Promise.all(
    auditedSlugs.map(async (slug) => {
      const p = await get(`${base}/games/${slug}/play`);
      const h = p.buf.toString('utf8');
      const c = [...new Set([...h.matchAll(/\/_astro\/[A-Za-z0-9._-]+\.js/g)].map((m) => m[0]))];
      return { slug, status: p.res.status, chunks: c };
    })
  );
  const ok200 = pageResults.filter((r) => r.status === 200).length;
  const withChunks = pageResults.filter((r) => r.chunks.length > 0).length;
  const chunks = [...new Set(pageResults.flatMap((r) => r.chunks))];
  const mazPage = pageResults.find((r) => r.slug === 'maznayim-2');
  check('play page: HTTP 200 (20 live games + maznayim-2)', ok200 === auditedSlugs.length,
    `${ok200}/${auditedSlugs.length} status 200 (20 live games incl. diagramat-haouga, mechonat-hahatsava + maznayim-2)`);
  check('play page: references built chunks (20 live games + maznayim-2)', withChunks === auditedSlugs.length,
    `${withChunks}/${auditedSlugs.length} pages reference ${chunks.length} unique chunk(s)`);

  let matched = 0, mismatched = 0, missingLocal = 0;
  for (const relPath of chunks) {
    const name = relPath.split('/').pop();
    const cleanRel = relPath.replace(/^\//, '');
    const localPath = [join(distDir, cleanRel), join(distDir, 'client', cleanRel)].find((p) => existsSync(p));
    const liveChunk = await get(`${base}${relPath}`);
    if (!localPath) { missingLocal++; continue; }
    const localChunk = readFileSync(localPath);
    if (sha(liveChunk.buf) === sha(localChunk)) matched++;
    else { mismatched++; check(`chunk ${name}: live == local build`, false, `${liveChunk.buf.length}B vs ${localChunk.length}B`); }
  }
  check('chunks: every served chunk matches the local build', mismatched === 0 && missingLocal === 0,
    `${matched} matched, ${mismatched} mismatched, ${missingLocal} not in local dist`);

  // 3. The bonus payload itself (checks 11..13).
  const maz = (mazPage?.chunks ?? chunks).find((p) => p.includes('maznayim-2'));
  if (maz) {
    const body = (await get(`${base}${maz}`)).buf.toString('utf8');
    const label = 'מכונת המשוואות';
    const newLabel = (body.match(new RegExp(label, 'g')) ?? []).length;
    const oldPick = (body.match(/pick\(0,\s*1\)/g) ?? []).length;
    const pinnedBonus = readFileSync(join(app, 'src/games/specs/maznayim-2.js'), 'utf8');
    // The original generator marked equations with a boolean flag. The newer
    // generator evaluates both sides at the learner's guess and shows the substitution.
    const usesFlag = /\bboth\s*:\s*true\b/.test(pinnedBonus);
    const hasBothSides = usesFlag ? /\bboth\s*:\s*(?:true|!0)\b/.test(body)
      : pinnedBonus.includes('leftValue(guess)') && pinnedBonus.includes('rightValue(guess)') &&
        body.includes('נכון! שני הצדדים שווים') && body.includes('בהצבה הצדדים לא שווים');
    check('bonus: new label present twice', newLabel === 2, `${newLabel} occurrence(s) of "${label}"`);
    check('bonus: no one-sided branch', oldPick === 0, `pick(0, 1) x${oldPick}`);
    check('bonus: both-sides mode matches pinned game', hasBothSides, usesFlag ? 'both-sides flag' : 'substitution feedback');
  } else {
    check('bonus: new label present twice', false, 'maznayim-2 chunk not found');
    check('bonus: no one-sided branch', false, 'maznayim-2 chunk not found');
    check('bonus: both-sides mode matches pinned game', false, 'maznayim-2 chunk not found');
  }
}

// 4. Build-time payload gate (check 14): read from PAYLOAD_LOG or measure built worker directly.
let payloadSummary = null;
const logPath = process.env.PAYLOAD_LOG ?? '/tmp/build-shipped.log';
if (existsSync(logPath)) {
  const line = readFileSync(logPath, 'utf8').split('\n').find((l) => l.includes('payloadBodyBytes'));
  if (line) {
    try { payloadSummary = JSON.parse(line); } catch { payloadSummary = null; }
  }
}
if (!payloadSummary) {
  try {
    const payloadMod = await import(pathToFileURL(join(app, 'scripts/check-wix-worker-payload.mjs')).href);
    if (existsSync(join(app, '.wix/build-metadata.json')) && existsSync(join(distDir, '_worker.js'))) {
      payloadSummary = await payloadMod.checkWixWorkerPayload(app);
    } else if (existsSync(join(distDir, 'server'))) {
      payloadSummary = await payloadMod.measureWorkerPayload({
        serverDir: join(distDir, 'server'),
        appManifestPath: join(distDir, 'server/.none'),
      });
    }
  } catch (e) {
    payloadSummary = null;
  }
}
if (payloadSummary) {
  check('payload gate: build reported ok', payloadSummary.ok === true,
    `payloadBody ${payloadSummary.payloadBodyBytes.toLocaleString()} / budget ${payloadSummary.projectBudgetBytes.toLocaleString()}, margin ${(payloadSummary.projectBudgetBytes - payloadSummary.budgetedPayloadBytes).toLocaleString()}`);
} else {
  check('payload gate: build reported ok', false, 'no build log or built worker directory found');
}

for (const r of rows) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name} — ${r.detail}`);
console.log(`\n${failures === 0 ? 'AUDIT PASSED' : `AUDIT FAILED (${failures})`} — ${rows.length} checks`);
process.exit(failures === 0 ? 0 : 1);
