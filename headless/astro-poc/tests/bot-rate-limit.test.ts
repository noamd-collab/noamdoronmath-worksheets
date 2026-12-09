import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it, beforeEach } from 'node:test';
import allowlist from '../src/data/crawler-ip-allowlist.json';
import {
  PAGE_RATE_LIMIT_MARKER,
  PAGE_RATE_MEMORY_GATE,
  cidrContains,
  clientIpFromHeaders,
  hashVisitorIp,
  ipInAllowlist,
  isCountedPageRequest,
  isSkippedPagePath,
  limitPageRequest,
  pageRateMode,
  parseIpv6,
  resetPageRateMemoryForTests,
} from '../src/lib/pageRateLimit';
import { injectBotRateLimitEdge, injectRetiredJuniorEdge } from '../scripts/retired-junior-worker-plugin.mjs';
import { workerBundleHasPageRateLimit, workerBundleHasRetiredSheetGuard } from '../scripts/check-retired-junior-worker.mjs';

const HOST = 'https://www.noamdoronmath.co.il';
const VISITOR = '203.0.113.50';

function request(pathname: string, headers: Record<string, string> = {}, method = 'GET'): Request {
  return new Request(HOST + pathname, { method, headers });
}

function page(pathname = '/grade-9', extra: Record<string, string> = {}): Request {
  return request(pathname, {
    'true-client-ip': VISITOR,
    'sec-fetch-dest': 'document',
    accept: 'text/html',
    'user-agent': 'homework-scraper/1.0',
    ...extra,
  });
}

beforeEach(() => {
  resetPageRateMemoryForTests();
});

describe('crawler CIDR and allowlist', () => {
  it('matches IPv4 ranges, including the network and broadcast addresses', () => {
    assert.equal(cidrContains('10.1.2.0/24', '10.1.2.0'), true);
    assert.equal(cidrContains('10.1.2.0/24', '10.1.2.255'), true);
    assert.equal(cidrContains('10.1.2.0/24', '10.1.3.0'), false);
    assert.equal(cidrContains('10.1.2.0/24', '10.1.1.255'), false);
    assert.equal(cidrContains('10.1.2.5/32', '10.1.2.5'), true);
    assert.equal(cidrContains('10.1.2.5/32', '10.1.2.4'), false);
    assert.equal(cidrContains('10.0.0.0/8', '10.255.255.255'), true);
    assert.equal(cidrContains('10.0.0.0/8', '11.0.0.0'), false);
    assert.equal(cidrContains('10.1.2.0/24', '::ffff:10.1.2.9'), true);
    assert.equal(cidrContains('10.0.0.0/33', '10.0.0.1'), false);
    assert.equal(cidrContains('not-a-cidr', '10.0.0.1'), false);
    assert.equal(cidrContains('1.2.3.4/32', '1.2.3.40'), false);
  });

  it('matches compressed and mapped IPv6', () => {
    assert.equal(parseIpv6('2001:db8::1'), parseIpv6('2001:0db8:0000:0000:0000:0000:0000:0001'));
    assert.equal(cidrContains('2001:db8::/32', '2001:db8::1'), true);
    assert.equal(cidrContains('2001:db8::/32', '2001:db9::1'), false);
    assert.equal(cidrContains('2001:db8::1/128', '2001:db8::1'), true);
    assert.equal(cidrContains('2001:db8::1/128', '2001:db8::2'), false);
    assert.equal(cidrContains('192.0.2.0/24', '::ffff:192.0.2.10'), true);
    assert.equal(cidrContains('192.0.2.0/24', '::ffff:c000:20a'), true);
    assert.equal(cidrContains('192.0.2.0/24', '::ffff:192.0.3.10'), false);
    assert.equal(cidrContains('::ffff:192.0.2.1/128', '::ffff:192.0.2.1'), true);
    assert.equal(cidrContains('::ffff:192.0.2.1/128', '::ffff:192.0.2.2'), false);
    assert.equal(ipInAllowlist('::ffff:203.0.113.9'), false);
  });

  it('uses the published snapshot and ignores a browser user-agent', () => {
    assert.equal(allowlist.snapshotDate, '2026-12-09');
    const ids = allowlist.sources.map((source) => source.id);
    for (const id of [
      'googlebot', 'google-special-crawlers', 'google-user-triggered-fetchers',
      'google-user-triggered-fetchers-google', 'bingbot', 'openai-gptbot',
      'openai-searchbot', 'openai-chatgpt-user', 'anthropic', 'perplexitybot',
    ]) {
      assert.ok(ids.includes(id), id);
      const source = allowlist.sources.find((item) => item.id === id);
      assert.ok(source && source.prefixCount > 0 && source.creationTime, id);
    }
    assert.ok(allowlist.prefixes.length > 1000);
    const sample = allowlist.prefixes.find((prefix) => prefix.includes('.'));
    assert.ok(sample);
    const network = sample.slice(0, sample.indexOf('/'));
    assert.equal(ipInAllowlist(network), true);
    assert.equal(cidrContains(sample, network), true);
    assert.equal(ipInAllowlist(VISITOR), false);
    assert.equal(ipInAllowlist('Googlebot'), false);
  });
});

describe('what the limit counts', () => {
  it('counts HTML documents and PDFs, and skips assets, SEO files and APIs', () => {
    const counted = (pathname: string, headers: Record<string, string> = { 'sec-fetch-dest': 'document', accept: 'text/html' }, method = 'GET') =>
      isCountedPageRequest(new URL(HOST + pathname), request(pathname, headers, method));
    assert.equal(counted('/grade-9'), true);
    assert.equal(counted('/worksheet-viewer-noam.html'), true);
    assert.equal(counted('/grade-9', { accept: 'text/html,application/xhtml+xml' }), true);
    assert.equal(counted('/grade-9', { accept: '*/*' }), true);
    assert.equal(counted('/grade-9', {}), true);
    assert.equal(counted('/worksheet-pdfs/sheet.pdf', { accept: '*/*' }), true);
    assert.equal(counted('/worksheet-pdfs/sheet.pdf', { accept: 'application/pdf' }), true);
    assert.equal(counted('/_astro/app.js'), false);
    assert.equal(counted('/fonts/assistant.woff2'), false);
    assert.equal(counted('/design-exact/assets/logo.webp'), false);
    assert.equal(counted('/photo.png', { 'sec-fetch-dest': 'document', accept: 'text/html' }), false);
    assert.equal(counted('/robots.txt'), false);
    assert.equal(counted('/sitemap.xml'), false);
    assert.equal(counted('/sitemap-index.xml'), false);
    assert.equal(counted('/pages-sitemap.xml'), false);
    assert.equal(counted('/llms.txt'), false);
    assert.equal(counted('/llms-full.txt'), false);
    assert.equal(counted('/api/noamBotConfig', { accept: 'application/json' }), false);
    assert.equal(counted('/favicon.ico'), false);
    assert.equal(counted('/site.webmanifest'), false);
    assert.equal(counted('/manifest.json'), false);
    assert.equal(counted('/grade-9', { 'sec-fetch-dest': 'script', accept: 'text/html' }), false);
    assert.equal(counted('/grade-9', { 'sec-fetch-dest': 'image' }), false);
    assert.equal(counted('/grade-9', {}, 'POST'), false);
    assert.equal(counted('/grade-9', {}, 'HEAD'), false);
    assert.equal(isSkippedPagePath('/api/sheet.pdf'), true);
  });

  it('reads true-client-ip and falls back to cf-connecting-ip only when it is absent', () => {
    assert.equal(clientIpFromHeaders(new Headers({
      'true-client-ip': VISITOR,
      'cf-connecting-ip': '198.51.100.9',
    })), VISITOR);
    assert.equal(clientIpFromHeaders(new Headers({ 'cf-connecting-ip': '198.51.100.9' })), '198.51.100.9');
    assert.equal(clientIpFromHeaders(new Headers({ 'true-client-ip': '203.0.113.1, 198.51.100.2', 'cf-connecting-ip': '198.51.100.9' })), '');
    assert.equal(clientIpFromHeaders(new Headers({ 'x-forwarded-for': '203.0.113.8' })), '');
    assert.equal(clientIpFromHeaders(new Headers()), '');
    assert.equal(clientIpFromHeaders(new Headers({ 'cf-connecting-ip': '2001:db8::1' })), '2001:db8::1');
  });
});

describe('threshold window', () => {
  it('blocks the request after the configured per-minute limit and then lets the window slide', async () => {
    let now = 1_700_000_000_000;
    const env = { PAGE_RATE_LIMIT_MODE: 'enforce', PAGE_RATE_LIMIT_PER_MINUTE: '3' };
    const deps = { now: () => now, take: async () => ({ ok: true }) };
    assert.equal(await limitPageRequest(page(), env, deps), null);
    assert.equal(await limitPageRequest(page('/grade-8'), env, deps), null);
    assert.equal(await limitPageRequest(page('/worksheet-pdfs/a.pdf', { accept: 'application/pdf', 'sec-fetch-dest': '' }), env, deps), null);
    const blocked = await limitPageRequest(page(), env, deps);
    assert.equal(blocked?.status, 429);
    assert.equal(blocked?.headers.get('retry-after'), '60');
    assert.equal(blocked?.headers.get(PAGE_RATE_LIMIT_MARKER), '1');
    assert.equal(blocked?.headers.get('cache-control'), 'private, no-store');
    assert.equal(blocked?.headers.get('x-robots-tag'), 'noindex');
    const body = await blocked?.text();
    assert.match(body || '', /בס״ד/);
    assert.match(body || '', /נסו שוב בעוד דקה/);
    assert.equal((body || '').includes(VISITOR), false);
    now += 60_001;
    assert.equal(await limitPageRequest(page(), env, deps), null);
  });

  it('consults the shared store only after the memory gate, under a separate hashed key', async () => {
    const keys: string[] = [];
    let calls = 0;
    const take = async (key: string) => {
      calls += 1;
      keys.push(key);
      return { ok: true };
    };
    const env = { PAGE_RATE_LIMIT_MODE: 'enforce' };
    for (let i = 0; i < PAGE_RATE_MEMORY_GATE - 1; i += 1) {
      assert.equal(await limitPageRequest(page(), env, { take }), null);
    }
    assert.equal(calls, 0);
    assert.equal(await limitPageRequest(page(), env, { take }), null);
    assert.equal(calls, 1);
    assert.match(keys[0], /^page:[0-9a-f]{32}$/);
    assert.equal(keys[0].includes(VISITOR), false);
    assert.equal(keys[0].slice('page:'.length), await hashVisitorIp(VISITOR));
  });

  it('blocks from the shared store before the local window is full', async () => {
    const env = { PAGE_RATE_LIMIT_MODE: 'enforce', PAGE_RATE_LIMIT_PER_MINUTE: '60' };
    const take = async () => ({ ok: false });
    for (let i = 0; i < PAGE_RATE_MEMORY_GATE - 1; i += 1) {
      assert.equal(await limitPageRequest(page(), env, { take }), null);
    }
    const blocked = await limitPageRequest(page(), env, { take });
    assert.equal(blocked?.status, 429);
  });

  it('keeps separate windows per IP and does not trust the user-agent', async () => {
    const env = { PAGE_RATE_LIMIT_MODE: 'enforce', PAGE_RATE_LIMIT_PER_MINUTE: '1' };
    const deps = { take: async () => ({ ok: true }) };
    const google = page('/grade-9', { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' });
    assert.equal(await limitPageRequest(google, env, deps), null);
    assert.equal((await limitPageRequest(google, env, deps))?.status, 429);
    const other = page('/grade-9', { 'true-client-ip': '203.0.113.51' });
    assert.equal(await limitPageRequest(other, env, deps), null);
  });

  it('uses true-client-ip ahead of cf-connecting-ip', async () => {
    const env = { PAGE_RATE_LIMIT_MODE: 'enforce', PAGE_RATE_LIMIT_PER_MINUTE: '1' };
    const deps = { take: async () => ({ ok: true }) };
    const mixed = page('/grade-9', { 'true-client-ip': VISITOR, 'cf-connecting-ip': '198.51.100.9' });
    assert.equal(await limitPageRequest(mixed, env, deps), null);
    assert.equal((await limitPageRequest(mixed, env, deps))?.status, 429);
    const forwarded = page('/grade-9', { 'true-client-ip': '', 'cf-connecting-ip': '198.51.100.9' });
    assert.equal(await limitPageRequest(forwarded, env, deps), null);
  });
});

describe('fail open and modes', () => {
  it('allows the request when the shared store throws, until the local window is full', async () => {
    const env = { PAGE_RATE_LIMIT_MODE: 'enforce' };
    const take = async () => { throw new Error('wix data down'); };
    for (let i = 0; i < PAGE_RATE_MEMORY_GATE; i += 1) {
      assert.equal(await limitPageRequest(page(), env, { take }), null);
    }
    for (let i = PAGE_RATE_MEMORY_GATE; i < 60; i += 1) {
      assert.equal(await limitPageRequest(page(), env, { take }), null);
    }
    assert.equal((await limitPageRequest(page(), env, { take }))?.status, 429);
  });

  it('logs a would-be 429 and does not block in the default log mode', async () => {
    const logs: Array<Record<string, unknown>> = [];
    const saved = process.env.PAGE_RATE_LIMIT_MODE;
    const savedLimit = process.env.PAGE_RATE_LIMIT_PER_MINUTE;
    delete process.env.PAGE_RATE_LIMIT_MODE;
    delete process.env.PAGE_RATE_LIMIT_PER_MINUTE;
    try {
      assert.equal(pageRateMode({}), 'log');
      assert.equal(pageRateMode({ PAGE_RATE_LIMIT_MODE: 'nope' }), 'log');
      const deps = { take: async () => ({ ok: true }), log: (entry: Record<string, unknown>) => logs.push(entry) };
      for (let i = 0; i < 60; i += 1) {
        assert.equal(await limitPageRequest(page(), {}, deps), null);
      }
      assert.equal(logs.length, 0);
      const response = await limitPageRequest(page('/grade-8'), {}, deps);
      assert.equal(response, null);
      assert.equal(logs.length, 1);
      assert.equal(logs[0].decision, 'would-block');
      assert.equal(logs[0].count, 61);
      assert.equal(logs[0].path, '/grade-8');
      assert.equal(logs[0].ua, 'homework-scraper/1.0');
      assert.equal(String(logs[0].ipHash).includes(VISITOR), false);
      assert.match(String(logs[0].ipHash), /^[0-9a-f]{32}$/);
    } finally {
      if (saved === undefined) delete process.env.PAGE_RATE_LIMIT_MODE;
      else process.env.PAGE_RATE_LIMIT_MODE = saved;
      if (savedLimit === undefined) delete process.env.PAGE_RATE_LIMIT_PER_MINUTE;
      else process.env.PAGE_RATE_LIMIT_PER_MINUTE = savedLimit;
    }
  });

  it('does nothing in off mode, with no IP, or for an allowlisted crawler', async () => {
    const calls: string[] = [];
    const take = async (key: string) => {
      calls.push(key);
      return { ok: false };
    };
    const off = { PAGE_RATE_LIMIT_MODE: 'off', PAGE_RATE_LIMIT_PER_MINUTE: '1' };
    for (let i = 0; i < 5; i += 1) assert.equal(await limitPageRequest(page(), off, { take }), null);
    const anon = request('/grade-9', { 'sec-fetch-dest': 'document', accept: 'text/html' });
    for (let i = 0; i < 5; i += 1) {
      assert.equal(await limitPageRequest(anon, { PAGE_RATE_LIMIT_MODE: 'enforce', PAGE_RATE_LIMIT_PER_MINUTE: '1' }, { take }), null);
    }
    const sample = allowlist.prefixes.find((prefix) => prefix.includes('.')) as string;
    const network = sample.slice(0, sample.indexOf('/'));
    const bot = page('/grade-9', { 'true-client-ip': network, 'user-agent': 'not-a-crawler' });
    for (let i = 0; i < 5; i += 1) {
      assert.equal(await limitPageRequest(bot, { PAGE_RATE_LIMIT_MODE: 'enforce', PAGE_RATE_LIMIT_PER_MINUTE: '1' }, { take }), null);
    }
    assert.equal(calls.length, 0);
    for (let i = 0; i < 30; i += 1) {
      assert.equal(await limitPageRequest(request('/robots.txt', { 'true-client-ip': VISITOR, accept: 'text/html' }), { PAGE_RATE_LIMIT_MODE: 'enforce', PAGE_RATE_LIMIT_PER_MINUTE: '1' }, { take }), null);
    }
  });
});

describe('worker fetch hook', () => {
  const source = [
    'import { App } from "astro/app";',
    'function createExports(manifest) {',
    '\tconst fetch = async (request, env = {}, context) => {',
    '\t\tif (typeof env.ASSETS?.fetch === "function") {',
    '\t\t\treturn await handle(manifest, app, request, env, context);',
    '\t\t}',
    '\t\treturn await app.render(request);',
    '\t};',
    '}',
  ].join('\n');

  it('runs the rate limit before the retired-sheet redirect and the asset handler', () => {
    const withRetired = injectRetiredJuniorEdge(source);
    const next = injectBotRateLimitEdge(withRetired);
    assert.ok(next);
    const bot = next.indexOf('botRateLimitEdge(request, env, context)');
    const retired = next.indexOf('retiredJuniorEdgeResponse(request)');
    const assets = next.indexOf('env.ASSETS');
    assert.ok(bot > 0 && bot < retired && retired < assets);
    assert.match(next, /await botRateLimitEdge/);
    assert.equal(injectBotRateLimitEdge(next), next);
    assert.equal(injectBotRateLimitEdge('no fetch here'), null);
    const edge = readFileSync(new URL('../src/worker/botRateLimitEdge.ts', import.meta.url), 'utf8');
    assert.match(edge, /PAGE_RATE_LIMIT_MODE/);
    assert.match(edge, /limitPageRequest/);
    assert.match(edge, /catch/);
    const plugin = readFileSync(new URL('../scripts/retired-junior-worker-plugin.mjs', import.meta.url), 'utf8');
    assert.match(plugin, /injectBotRateLimitEdge\(withRetired\)/);
  });

  it('confirms the rate-limit marker can be found in a worker bundle', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'noam-rate-'));
    try {
      await mkdir(path.join(root, 'chunks'));
      await writeFile(path.join(root, 'chunks/entry.mjs'), `headers["${PAGE_RATE_LIMIT_MARKER}"]="1";`);
      assert.equal(await workerBundleHasPageRateLimit(root), true);
      assert.equal(await workerBundleHasRetiredSheetGuard(root), false);
      await writeFile(path.join(root, 'chunks/entry.mjs'), 'no marker here');
      assert.equal(await workerBundleHasPageRateLimit(root), false);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
