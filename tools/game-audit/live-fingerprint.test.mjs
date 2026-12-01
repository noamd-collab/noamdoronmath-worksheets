// Tests for the fingerprint that lets live-games-audit skip the browser audit.
// A wrong "unchanged" here silently skips an audit, so every input must move the hash.
//   node --test tools/game-audit/live-fingerprint.test.mjs
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import {
  crawl, fingerprint, harnessEntries, measure, refsFromCss, refsFromHtml, refsFromJs, sameOriginUrl,
} from './live-fingerprint.mjs';

const ORIGIN = 'https://games.example';

const PAGE = `<!DOCTYPE html><html><head>
<link rel="preload" href="/fonts/a.woff2" as="font">
<link rel="stylesheet" href="/_astro/engine.css">
<style>@font-face { src: url('/_astro/math.woff2') format('woff2'); }</style>
</head><body style="background:url(/img/bg.png)">
<a href="/games/">back to the corner</a>
<img src="/img/hero.png" srcset="/img/hero-2x.png 2x">
<script type="module" src="/_astro/entry.js"></script>
<script src="https://cdn.example/other.js"></script>
</body></html>`;

function site(overrides = {}) {
  const files = {
    '/games/one/play': { type: 'text/html; charset=utf-8', body: PAGE },
    '/fonts/a.woff2': { type: 'font/woff2', body: 'font-a' },
    '/_astro/engine.css': { type: 'text/css', body: '.a{background:url("./sprite.png")} @import "/_astro/extra.css";' },
    '/_astro/extra.css': { type: 'text/css', body: '.b{color:red}' },
    '/_astro/sprite.png': { type: 'image/png', body: 'sprite' },
    '/_astro/math.woff2': { type: 'font/woff2', body: 'font-math' },
    '/img/bg.png': { type: 'image/png', body: 'bg' },
    '/img/hero.png': { type: 'image/png', body: 'hero' },
    '/img/hero-2x.png': { type: 'image/png', body: 'hero-2x' },
    '/_astro/entry.js': {
      type: 'text/javascript',
      body: 'import{a}from"./chunk.js";import React from"react";const lazy=()=>import("./lazy.js");'
        + 'new Audio("/sounds/win.mp3");',
    },
    '/sounds/win.mp3': { type: 'audio/mpeg', body: 'win' },
    '/_astro/chunk.js': { type: 'text/javascript', body: 'export const a=1;' },
    '/_astro/lazy.js': { type: 'text/javascript', body: 'export default 2;' },
    ...overrides,
  };
  const requested = [];
  const fetchImpl = async (url) => {
    const { pathname } = new URL(url);
    requested.push(pathname);
    const file = files[pathname];
    if (!file) return new Response('not found', { status: 404, headers: { 'content-type': 'text/plain' } });
    return new Response(file.body, { status: file.status ?? 200, headers: { 'content-type': file.type, ...file.headers } });
  };
  return { fetchImpl, requested };
}

const read = (overrides) => {
  const { fetchImpl, requested } = site(overrides);
  return crawl({ base: ORIGIN, slugs: ['one'], fetchImpl, retryDelayMs: 0 }).then((result) => ({ ...result, requested }));
};

const hashOf = async (overrides, extra = ['steps=9']) => {
  const { pages, assets } = await read(overrides);
  return fingerprint({ pages, assets, harness: [{ path: 'live_audit.sh', sha256: 'h1' }], extra });
};

test('a document lists what the browser fetches and leaves out links to other pages', () => {
  const refs = refsFromHtml(PAGE);
  assert.deepEqual(refs.sort(), [
    '/_astro/engine.css', '/_astro/entry.js', '/_astro/math.woff2', '/fonts/a.woff2',
    '/img/bg.png', '/img/hero-2x.png', '/img/hero.png', 'https://cdn.example/other.js',
  ].sort());
  assert.ok(!refs.includes('/games/'));
});

test('an inline module script contributes its imports', () => {
  assert.deepEqual(refsFromHtml('<script type="module">import "/_astro/boot.js";</script>'), ['/_astro/boot.js']);
});

test('a script lists its static and dynamic imports and ignores bare package names', () => {
  const js = 'import{a as b}from"./x.js";export*from\'../y.js\';import("/z.js");'
    + 'new URL("./w.wasm",import.meta.url);import k from "react";'
    + 'fetch("/data/levels.json");img.src=`/img/a.png`;const label="/games/one/play";const cdn="//cdn.example/x.js";';
  assert.deepEqual(refsFromJs(js).sort(), [
    '../y.js', './w.wasm', './x.js', '//cdn.example/x.js', '/data/levels.json', '/img/a.png', '/z.js',
  ]);
});

test('a stylesheet lists url() and @import', () => {
  assert.deepEqual(refsFromCss('a{b:url( "x.png" )}c{d:url(y.svg)}@import \'z.css\';').sort(), ['x.png', 'y.svg', 'z.css']);
});

test('only files the live origin serves are followed', () => {
  assert.equal(sameOriginUrl('./a.js', `${ORIGIN}/_astro/entry.js`, ORIGIN), `${ORIGIN}/_astro/a.js`);
  assert.equal(sameOriginUrl('/a.js#frag', `${ORIGIN}/x`, ORIGIN), `${ORIGIN}/a.js`);
  assert.equal(sameOriginUrl('https://cdn.example/a.js', `${ORIGIN}/x`, ORIGIN), null);
  assert.equal(sameOriginUrl('data:image/png;base64,AAAA', `${ORIGIN}/x`, ORIGIN), null);
  assert.equal(sameOriginUrl('#top', `${ORIGIN}/x`, ORIGIN), null);
});

test('the crawl follows page, stylesheet and module references to the end, once each', async () => {
  const { pages, assets, requested } = await read();
  assert.equal(pages.length, 1);
  assert.deepEqual(assets.map((asset) => asset.path), [
    '/_astro/chunk.js', '/_astro/engine.css', '/_astro/entry.js', '/_astro/extra.css', '/_astro/lazy.js',
    '/_astro/math.woff2', '/_astro/sprite.png', '/fonts/a.woff2', '/img/bg.png', '/img/hero-2x.png', '/img/hero.png',
    '/sounds/win.mp3',
  ]);
  assert.equal(new Set(requested).size, requested.length);
  assert.ok(!requested.includes('/games/'));
});

test('the same site gives the same fingerprint', async () => {
  assert.equal(await hashOf(), await hashOf());
});

test('every input moves the fingerprint', async () => {
  const baseline = await hashOf();
  const changed = {
    'page bytes': await hashOf({ '/games/one/play': { type: 'text/html; charset=utf-8', body: `${PAGE}<!-- new -->` } }),
    'a module two levels down': await hashOf({ '/_astro/chunk.js': { type: 'text/javascript', body: 'export const a=2;' } }),
    'a lazily loaded module': await hashOf({ '/_astro/lazy.js': { type: 'text/javascript', body: 'export default 3;' } }),
    'an imported stylesheet': await hashOf({ '/_astro/extra.css': { type: 'text/css', body: '.b{color:blue}' } }),
    'a font': await hashOf({ '/fonts/a.woff2': { type: 'font/woff2', body: 'font-b' } }),
    'a file a script names by its path': await hashOf({ '/sounds/win.mp3': { type: 'audio/mpeg', body: 'lose' } }),
    'a file that disappeared': await hashOf({ '/img/hero.png': undefined }),
    'the page policy header': await hashOf({
      '/games/one/play': {
        type: 'text/html; charset=utf-8', body: PAGE, headers: { 'content-security-policy': "script-src 'none'" },
      },
    }),
    'the caller input': await hashOf({}, ['steps=10']),
  };
  for (const [what, value] of Object.entries(changed)) assert.notEqual(value, baseline, what);
  assert.equal(new Set(Object.values(changed)).size, Object.keys(changed).length);
});

test('a harness change moves the fingerprint', async () => {
  const { pages, assets } = await read();
  const one = fingerprint({ pages, assets, harness: [{ path: 'flows/one.mjs', sha256: 'a' }] });
  const two = fingerprint({ pages, assets, harness: [{ path: 'flows/one.mjs', sha256: 'b' }] });
  assert.notEqual(one, two);
});

test('a missing file is recorded, a failing server is an error', async () => {
  const missing = await read({ '/img/hero.png': undefined });
  assert.equal(missing.assets.find((asset) => asset.path === '/img/hero.png').status, 404);
  await assert.rejects(read({ '/_astro/chunk.js': { type: 'text/javascript', body: 'x', status: 503 } }), /chunk\.js/);
  await assert.rejects(read({ '/_astro/chunk.js': { type: 'text/javascript', body: 'x', status: 403 } }), /HTTP 403/);
});

test('a game page that does not answer 200 is an error', async () => {
  await assert.rejects(read({ '/games/one/play': undefined }), /HTTP 404/);
});

test('a runaway crawl stops instead of guessing', async () => {
  const { fetchImpl } = site();
  await assert.rejects(crawl({ base: ORIGIN, slugs: ['one'], fetchImpl, retryDelayMs: 0, maxRequests: 3 }), /more than 3 requests/);
});

test('harness files are hashed without the audit output', () => {
  const dir = mkdtempSync(join(tmpdir(), 'live-fingerprint-'));
  try {
    mkdirSync(join(dir, 'flows'));
    mkdirSync(join(dir, 'shots-live', 'one'), { recursive: true });
    mkdirSync(join(dir, 'verify-live'));
    mkdirSync(join(dir, 'pages'));
    writeFileSync(join(dir, 'pages', 'one.html'), '<html>saved copy</html>');
    writeFileSync(join(dir, 'live_audit.sh'), 'echo audit');
    writeFileSync(join(dir, 'flows', 'one.mjs'), 'export default 1;');
    writeFileSync(join(dir, 'shots-live', 'one', 'summary.json'), '{}');
    writeFileSync(join(dir, 'verify-live', 'one.shots.txt'), 'total 320');
    const before = harnessEntries(dir);
    assert.deepEqual(before.map((file) => file.path), ['flows/one.mjs', 'live_audit.sh']);
    writeFileSync(join(dir, 'shots-live', 'one', 'summary.json'), '{"changed":true}');
    assert.deepEqual(harnessEntries(dir), before);
    writeFileSync(join(dir, 'flows', 'one.mjs'), 'export default 2;');
    assert.notDeepEqual(harnessEntries(dir), before);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a recheck after the audit is not moved by what the audit wrote into the harness directory', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'live-fingerprint-'));
  try {
    writeFileSync(join(dir, 'live_audit.sh'), 'echo audit');
    const inputs = { base: ORIGIN, slugs: ['one'], play: '/games/%s/play', extra: ['browser=1'], retryDelayMs: 0 };
    const before = await measure({ ...inputs, tools: dir, fetchImpl: site().fetchImpl });
    // The audit leaves files behind, in the known output folders and possibly elsewhere.
    mkdirSync(join(dir, 'pages'));
    writeFileSync(join(dir, 'pages', 'one.html'), PAGE);
    writeFileSync(join(dir, 'unexpected.log'), 'left behind');
    const same = await measure({ ...inputs, harness: before.harness, fetchImpl: site().fetchImpl });
    assert.equal(same.fingerprint, before.fingerprint);
    const published = site({ '/_astro/chunk.js': { type: 'text/javascript', body: 'export const a=2;' } });
    const moved = await measure({ ...inputs, harness: before.harness, fetchImpl: published.fetchImpl });
    assert.notEqual(moved.fingerprint, before.fingerprint);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
