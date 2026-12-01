#!/usr/bin/env node
// Post-deploy audit: proves that what the live site serves matches the pinned build.
// Usage: node tools/game-audit/post-deploy-audit.mjs <localRepoRoot> [baseUrl]
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { games } from './catalog.mjs';

const repo = process.argv[2] ? resolve(process.argv[2]) : process.cwd();
const base = (process.argv[3] ?? process.env.BASE ?? 'https://www.noamdoronmath.co.il').replace(/\/$/, '');

const app = join(repo, 'headless/astro-poc');
const localJsonPath = join(app, 'src/data/search-index.v1.json');
const localB64Path = join(app, 'src/data/search-index.v1.json.gz.b64');
const distDir = join(app, 'dist');

const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const rows = [];
let failures = 0;
const check = (name, ok, detail) => { rows.push({ name, ok, detail }); if (!ok) failures++; };

const get = async (url) => {
  const res = await fetch(url, { redirect: 'follow', headers: { 'accept-encoding': 'gzip, br' }, signal: AbortSignal.timeout(30000) });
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

// 2. All catalog play pages; legacy games intentionally have no Astro game chunk.
const pageResults = [];
for (const game of games) {
  const p = await get(`${base}${game.playPath}`);
  const html = p.buf.toString('utf8');
  const chunks = [...new Set([...html.matchAll(/\/_astro\/[A-Za-z0-9._-]+\.js/g)].map(m=>m[0]))];
  pageResults.push({slug:game.slug,engine:game.engine,status:p.res.status,chunks,html});
  await new Promise(r=>setTimeout(r,250));
}
const engines = pageResults.filter(r=>r.engine==='engine');
const ok200 = pageResults.filter(r=>r.status===200).length;
const withChunks = engines.filter(r=>r.chunks.length>0).length;
const chunks = [...new Set(pageResults.flatMap(r=>r.chunks))];
const mazPage = pageResults.find(r=>r.slug==='maznayim-2');
check('play pages: HTTP 200 (entire catalog)', ok200===games.length, `${ok200}/${games.length}`);
check('engine pages: reference built chunks', withChunks===engines.length, `${withChunks}/${engines.length} engine pages; ${chunks.length} unique chunks`);
const executableScripts = html => [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(m=>!(/\bsrc\s*=/.test(m[1])) && !(/type\s*=\s*["']application\/ld\+json/.test(m[1])) && m[2].trim())
  .map(m=>sha(Buffer.from(m[2])));
for (const [slug,source] of [['eliyahu-pythagoras','src/games/eliyahu-pythagoras.html'],['kefel-mekutsar-2','src/public-lesson/lesson.html']]) {
  const localScripts=executableScripts(readFileSync(join(app,source),'utf8'));
  const served=executableScripts(pageResults.find(r=>r.slug===slug)?.html||'');
  check(`legacy inline scripts: ${slug} byte-identical`,localScripts.length>0 && JSON.stringify(localScripts)===JSON.stringify(served),
    `${served.length} live / ${localScripts.length} source script(s), SHA256 comparison; excludes external CDN and JSON-LD`);
}

let matched = 0, mismatched = 0, missingLocal = 0;
for (const relPath of chunks) {
  const name = relPath.split('/').pop();
  const cleanRel = relPath.replace(/^\//, '');
  const localPath = [join(distDir, cleanRel), join(distDir, 'client', cleanRel)].find((p) => existsSync(p));
  const liveChunk = await get(`${base}${relPath}`);
  if (!localPath) { missingLocal++; continue; }
  const localChunk = readFileSync(localPath);
  if (liveChunk.res.status === 200 && sha(liveChunk.buf) === sha(localChunk)) matched++;
  else { mismatched++; check(`chunk ${name}: live == local build`, false, `${liveChunk.buf.length}B vs ${localChunk.length}B`); }
}
check('chunks: every served chunk matches the local build', chunks.length > 0 && mismatched === 0 && missingLocal === 0,
  `${matched} matched, ${mismatched} mismatched, ${missingLocal} not in local dist`);

// 3. The bonus payload itself (bonus regression checks).
const maz = (mazPage?.chunks ?? chunks).find((p) => p.includes('maznayim-2'));
if (maz) {
  const body = (await get(`${base}${maz}`)).buf.toString('utf8');
  const label = 'מכונת המשוואות';
  const newLabel = (body.match(new RegExp(label, 'g')) ?? []).length;
  const oldPick = (body.match(/pick\(0,\s*1\)/g) ?? []).length;
  const both = (body.match(/both:\s*!?0?\s*true/g) ?? []).length;
  check('bonus: new label present twice', newLabel === 2, `${newLabel} occurrence(s) of "${label}"`);
  check('bonus: no one-sided branch', oldPick === 0, `pick(0, 1) x${oldPick}`);
  check('bonus: both-sides flag present', both >= 1, `both: true x${both}`);
} else {
  check('bonus: new label present twice', false, 'maznayim-2 chunk not found');
  check('bonus: no one-sided branch', false, 'maznayim-2 chunk not found');
  check('bonus: both-sides flag present', false, 'maznayim-2 chunk not found');
}

// 4. Build-time payload gate (payload check): read from PAYLOAD_LOG or measure built worker directly.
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
