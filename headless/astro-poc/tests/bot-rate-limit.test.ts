import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it, beforeEach } from 'node:test';
import allowlist from '../src/data/crawler-ip-allowlist.json';
import {
  PAGE_RATE_DEFAULT_PER_MINUTE,
  PAGE_RATE_LIMIT_MARKER,
  cidrContains,
  clientIpFromHeaders,
  ipInAllowlist,
  isCountedPageRequest,
  isSkippedPagePath,
  limitPageRequest,
  pageRateMode,
  pageRatePerMinute,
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
    assert.equal(cidrContains('10.0.0.0/', '10.0.0.1'), false);
    assert.equal(cidrContains('10.0.0.0/abc', '10.0.0.1'), false);
    assert.equal(cidrContains('2001:db8::/', '2001:db8::1'), false);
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
      'googlebot',       'google-special-crawlers', 'google-user-triggered-fetchers',
      'google-user-triggered-fetchers-google', 'bingbot', 'openai-gptbot',
      'openai-searchbot', 'openai-chatgpt-user', 'anthropic', 'perplexitybot',
      'perplexity-user', 'applebot',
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
    assert.equal(counted('/grade-9', { 'sec-fetch-dest': 'iframe', accept: 'text/html' }), false);
    assert.equal(counted('/grade-9', { 'sec-fetch-dest': 'frame' }), false);
    assert.equal(counted('/worksheet-pdfs/sheet.pdf', { 'sec-fetch-dest': 'iframe', accept: 'application/pdf' }), false);
    assert.equal(counted('/hero-loops/triangle', { accept: 'text/html' }), false);
    assert.equal(counted('/loops/triangle-angle-sum-vertex-descent.html', { accept: 'text/html', 'sec-fetch-dest': 'iframe' }), false);
    assert.equal(counted('/loops/triangle-angle-sum-vertex-descent.html', { accept: 'text/html', 'sec-fetch-dest': 'document' }), false);
    assert.equal(counted('/_wix/pages.json', { accept: 'application/json' }), false);
    assert.equal(counted('/.well-known/security.txt'), false);
    assert.equal(counted('/blog-feed.xml', { accept: 'text/html' }), false);
    assert.equal(counted('/BingSiteAuth.xml'), false);
    assert.equal(counted('/0123456789abcdef0123456789abcdef.txt'), false);
    assert.equal(counted('/google1234abcd.html', { 'sec-fetch-dest': 'document', accept: 'text/html' }), false);
    assert.equal(counted('/grade-9', { 'sec-fetch-dest': 'document', accept: 'text/html', 'sec-purpose': 'prefetch' }), false);
    assert.equal(counted('/grade-9', { 'sec-fetch-dest': 'document', purpose: 'prefetch' }), false);
    assert.equal(counted('/grade-9', { 'sec-fetch-dest': 'image' }), false);
    assert.equal(counted('/grade-9', {}, 'POST'), false);
    assert.equal(counted('/grade-9', {}, 'HEAD'), false);
    assert.equal(isSkippedPagePath('/api/sheet.pdf'), true);
  });

  it('reads true-client-ip only and ignores a spoofed cf-connecting-ip', () => {
    assert.equal(clientIpFromHeaders(new Headers({
      'true-client-ip': VISITOR,
      'cf-connecting-ip': '198.51.100.9',
    })), VISITOR);
    assert.equal(clientIpFromHeaders(new Headers({ 'cf-connecting-ip': '198.51.100.9' })), '');
    assert.equal(clientIpFromHeaders(new Headers({ 'true-client-ip': '203.0.113.1, 198.51.100.2', 'cf-connecting-ip': '198.51.100.9' })), '');
    assert.equal(clientIpFromHeaders(new Headers({ 'x-forwarded-for': '203.0.113.8' })), '');
    assert.equal(clientIpFromHeaders(new Headers()), '');
    assert.equal(clientIpFromHeaders(new Headers({ 'cf-connecting-ip': '2001:db8::1' })), '');
  });
});

describe('threshold window', () => {
  it('blocks the request after the configured per-minute limit and then lets the window slide', async () => {
    let now = 1_700_000_000_000;
    const env = { PAGE_RATE_LIMIT_MODE: 'enforce', PAGE_RATE_LIMIT_PER_MINUTE: '3' };
    const deps = { now: () => now };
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

  it('accepts a numeric per-minute setting and keeps the school-safe default', () => {
    assert.equal(PAGE_RATE_DEFAULT_PER_MINUTE, 800);
    assert.equal(pageRatePerMinute({}), 800);
    assert.equal(pageRatePerMinute({ PAGE_RATE_LIMIT_PER_MINUTE: 300 }), 300);
    assert.equal(pageRatePerMinute({ PAGE_RATE_LIMIT_PER_MINUTE: '450' }), 450);
  });

  it('keeps separate windows per IP and does not trust the user-agent', async () => {
    const env = { PAGE_RATE_LIMIT_MODE: 'enforce', PAGE_RATE_LIMIT_PER_MINUTE: '1' };
    const deps = {};
    const google = page('/grade-9', { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' });
    assert.equal(await limitPageRequest(google, env, deps), null);
    assert.equal((await limitPageRequest(google, env, deps))?.status, 429);
    const other = page('/grade-9', { 'true-client-ip': '203.0.113.51' });
    assert.equal(await limitPageRequest(other, env, deps), null);
  });

  it('ignores a spoofed cf-connecting-ip even across a thousand requests', async () => {
    const env = { PAGE_RATE_LIMIT_MODE: 'enforce', PAGE_RATE_LIMIT_PER_MINUTE: '1' };
    const spoofed = request('/grade-9', {
      'cf-connecting-ip': '198.51.100.9',
      'sec-fetch-dest': 'document',
      accept: 'text/html',
    });
    for (let i = 0; i < 1000; i += 1) assert.equal(await limitPageRequest(spoofed, env), null);
    const real = page('/grade-9', { 'true-client-ip': VISITOR, 'cf-connecting-ip': '198.51.100.9' });
    assert.equal(await limitPageRequest(real, env), null);
    assert.equal((await limitPageRequest(real, env))?.status, 429);
  });
});

describe('fail open and modes', () => {
  it('logs a would-be 429 and does not block in the default log mode', async () => {
    const logs: Array<Record<string, unknown>> = [];
    const saved = process.env.PAGE_RATE_LIMIT_MODE;
    const savedLimit = process.env.PAGE_RATE_LIMIT_PER_MINUTE;
    delete process.env.PAGE_RATE_LIMIT_MODE;
    delete process.env.PAGE_RATE_LIMIT_PER_MINUTE;
    try {
      assert.equal(pageRateMode({}), 'log');
      assert.equal(pageRateMode({ PAGE_RATE_LIMIT_MODE: 'nope' }), 'log');
      const env = { PAGE_RATE_LIMIT_PER_MINUTE: '2' };
      const deps = { log: (entry: Record<string, unknown>) => logs.push(entry) };
      assert.equal(await limitPageRequest(page(), env, deps), null);
      assert.equal(await limitPageRequest(page(), env, deps), null);
      const response = await limitPageRequest(page('/grade-8'), env, deps);
      assert.equal(response, null);
      assert.equal(await limitPageRequest(page('/grade-8'), env, deps), null);
      assert.equal(logs.length, 1);
      assert.equal(logs[0].decision, 'would-block');
      assert.equal(logs[0].count, 3);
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
    const off = { PAGE_RATE_LIMIT_MODE: 'off', PAGE_RATE_LIMIT_PER_MINUTE: '1' };
    for (let i = 0; i < 5; i += 1) assert.equal(await limitPageRequest(page(), off), null);
    const anon = request('/grade-9', { 'sec-fetch-dest': 'document', accept: 'text/html' });
    for (let i = 0; i < 5; i += 1) {
      assert.equal(await limitPageRequest(anon, { PAGE_RATE_LIMIT_MODE: 'enforce', PAGE_RATE_LIMIT_PER_MINUTE: '1' }), null);
    }
    const sample = allowlist.prefixes.find((prefix) => prefix.includes('.')) as string;
    const network = sample.slice(0, sample.indexOf('/'));
    const bot = page('/grade-9', { 'true-client-ip': network, 'user-agent': 'not-a-crawler' });
    for (let i = 0; i < 5; i += 1) {
      assert.equal(await limitPageRequest(bot, { PAGE_RATE_LIMIT_MODE: 'enforce', PAGE_RATE_LIMIT_PER_MINUTE: '1' }), null);
    }
    for (let i = 0; i < 30; i += 1) {
      assert.equal(await limitPageRequest(request('/robots.txt', { 'true-client-ip': VISITOR, accept: 'text/html' }), { PAGE_RATE_LIMIT_MODE: 'enforce', PAGE_RATE_LIMIT_PER_MINUTE: '1' }), null);
    }
    const limiter = readFileSync(new URL('../src/lib/pageRateLimit.ts', import.meta.url), 'utf8');
    assert.equal(limiter.includes('noamRateStore'), false);
    assert.equal(limiter.includes('createWixRateBackend'), false);
  });
});

describe('school safety and scrapers', () => {
  const SCHOOL = '203.0.113.40';
  const pages = ['/', '/grade-7', '/fractions-grade-7', '/worksheet-pdfs/class.pdf', '/games/eliyahu'];

  function schoolRequest(pathname: string, headers: Record<string, string> = {}): Request {
    return request(pathname, {
      'true-client-ip': SCHOOL,
      'sec-fetch-dest': 'document',
      accept: 'text/html',
      ...headers,
    });
  }

  it('lets a whole class browse in enforce mode', async () => {
    const env = { PAGE_RATE_LIMIT_MODE: 'enforce' };
    let blocked = 0;
    const students = 40;
    const teacher = 1;
    for (let person = 0; person < students + teacher; person += 1) {
      for (const pathname of pages) {
        const response = await limitPageRequest(schoolRequest(pathname), env);
        if (response?.status === 429) blocked += 1;
      }
      const side = [
        schoolRequest('/games/eliyahu/board', { 'sec-fetch-dest': 'iframe' }),
        schoolRequest('/loops/triangle-angle-sum-vertex-descent.html', { 'sec-fetch-dest': 'iframe', accept: 'text/html' }),
        schoolRequest('/hero-loops/triangle', { accept: 'text/html', 'sec-fetch-dest': '' }),
        schoolRequest('/grade-8', { 'sec-purpose': 'prefetch' }),
      ];
      for (const extra of side) {
        const response = await limitPageRequest(extra, env);
        if (response?.status === 429) blocked += 1;
      }
    }
    assert.equal(blocked, 0);
  });

  it('limits a thousand real navigations a minute in enforce mode and only logs them in log mode', async () => {
    const bot = page('/grade-9');
    let blocked = 0;
    const enforce = { PAGE_RATE_LIMIT_MODE: 'enforce' };
    for (let i = 0; i < 1000; i += 1) {
      const response = await limitPageRequest(bot, enforce);
      if (response?.status === 429) blocked += 1;
    }
    assert.equal(blocked, 1000 - PAGE_RATE_DEFAULT_PER_MINUTE);
    resetPageRateMemoryForTests();
    const logs: Array<Record<string, unknown>> = [];
    const logMode = { PAGE_RATE_LIMIT_MODE: 'log' };
    let leaked = 0;
    for (let i = 0; i < 1000; i += 1) {
      const response = await limitPageRequest(bot, logMode, { log: (entry) => logs.push(entry) });
      if (response) leaked += 1;
    }
    assert.equal(leaked, 0);
    assert.equal(logs.length, 1);
    assert.equal(logs[0].decision, 'would-block');
    assert.equal(logs[0].count, PAGE_RATE_DEFAULT_PER_MINUTE + 1);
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
    assert.match(edge, /typeof value === 'number'/);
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
