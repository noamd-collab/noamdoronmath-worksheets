#!/usr/bin/env node
// Fingerprint of everything the live browser audit looks at.
//
// live_audit.sh needs about 40 minutes for the default suite. Its verdict depends on the
// bytes the live site serves for each game page, on this harness and on the browser. This
// script reduces those inputs to one hash. The workflow remembers the hash of the last
// audit that passed, and a publish that leaves the hash unchanged skips the browser audit.
//
//   node live-fingerprint.mjs --base <origin> --tools <dir> [--play '/games/%s/play']
//        [--extra <text>]... [--json <file>] <slug> [<slug> ...]
//   node live-fingerprint.mjs --recheck <file written by --json>
//
// It prints the fingerprint on stdout and never writes to the repository. It exits 1 when
// a page or an asset cannot be read, so the caller falls back to running the audit.
// --recheck reads the live pages again and exits 3 when they no longer give the
// fingerprint in the file. It reuses the harness hashes recorded there: by then the audit
// has written its output into the harness directory.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

// Output of the audit itself, including the copy of each page that shots-live.mjs saves
// under pages/. Everything else under the harness directory is an input.
export const GENERATED_DIRS = ['shots-live', 'audit-live', 'verify-live', 'contact', 'pages', 'node_modules'];
// A page that changes its policy can break its scripts without changing a byte of HTML.
const PAGE_HEADERS = ['content-type', 'content-security-policy', 'content-security-policy-report-only'];
const MAX_REQUESTS = 800;

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const unique = (list) => [...new Set(list)];

const attribute = (tag, name) => {
  const hit = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(tag);
  return hit ? (hit[1] ?? hit[2] ?? hit[3] ?? '').trim() : '';
};

const srcsetUrls = (value) => value.split(',').map((part) => part.trim().split(/\s+/)[0]).filter(Boolean);

/** References in a stylesheet: url(...) and @import "...". */
export function refsFromCss(css) {
  const refs = [];
  for (const hit of css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]+))\s*\)/gi)) {
    refs.push(hit[1] ?? hit[2] ?? hit[3] ?? '');
  }
  for (const hit of css.matchAll(/@import\s+(?:"([^"]+)"|'([^']+)')/gi)) refs.push(hit[1] ?? hit[2]);
  return unique(refs.map((ref) => ref.trim()).filter(Boolean));
}

const FILE_PATH_LITERAL = /["'`](\/[\w./%-]+\.(?:png|jpe?g|webp|avif|svg|gif|ico|mp3|ogg|wav|m4a|mp4|webm|json|woff2?|ttf|css|m?js|wasm))["'`]/g;

/**
 * What a script loads: static and dynamic imports, re-exports, new URL(..., import.meta.url),
 * and plain root-relative file paths, the way a script hands them to fetch(), Image or Audio.
 */
export function refsFromJs(js) {
  const refs = [];
  for (const hit of js.matchAll(FILE_PATH_LITERAL)) refs.push(hit[1]);
  for (const hit of js.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*(?:"([^"\n]+)"|'([^'\n]+)')/g)) {
    refs.push(hit[1] ?? hit[2]);
  }
  for (const hit of js.matchAll(/new\s+URL\(\s*(?:"([^"\n]+)"|'([^'\n]+)')\s*,\s*import\.meta\.url/g)) {
    refs.push(hit[1] ?? hit[2]);
  }
  // A bare specifier such as "react" is not a URL the browser fetches.
  return unique(refs.filter((ref) => /^(\.{0,2}\/|https?:\/\/)/.test(ref)));
}

/**
 * Everything a document makes the browser fetch. Links the visitor may click (<a href>) are
 * left out on purpose: they lead to other pages, which change with every publish.
 */
export function refsFromHtml(html) {
  const refs = [];
  for (const [tag, name] of html.matchAll(/<(script|link|img|source|video|audio|iframe|embed|object|input|track)\b[^>]*>/gi)) {
    const element = name.toLowerCase();
    if (element === 'link') refs.push(attribute(tag, 'href'), ...srcsetUrls(attribute(tag, 'imagesrcset')));
    else if (element === 'object') refs.push(attribute(tag, 'data'));
    else refs.push(attribute(tag, 'src'), attribute(tag, 'poster'), ...srcsetUrls(attribute(tag, 'srcset')));
  }
  for (const [, css] of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) refs.push(...refsFromCss(css));
  for (const [, , double, single] of html.matchAll(/\sstyle\s*=\s*("([^"]*)"|'([^']*)')/gi)) {
    refs.push(...refsFromCss(double ?? single ?? ''));
  }
  for (const [, js] of html.matchAll(/<script\b(?![^>]*\ssrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi)) refs.push(...refsFromJs(js));
  return unique(refs.map((ref) => ref.trim()).filter(Boolean));
}

/** Absolute URL of a reference when the live origin serves it, otherwise null. */
export function sameOriginUrl(ref, from, origin) {
  if (!ref || ref.startsWith('#') || /^(data|blob|javascript|mailto|tel|about):/i.test(ref)) return null;
  let url;
  try {
    url = new URL(ref, from);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol) || url.origin !== origin) return null;
  url.hash = '';
  return url.href;
}

/** Hash of every harness file except the audit's own output. */
export function harnessEntries(toolsDir) {
  const root = resolve(toolsDir);
  const entries = [];
  const walk = (dir) => {
    for (const item of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const path = join(dir, item.name);
      if (item.isDirectory()) {
        if (dir === root && GENERATED_DIRS.includes(item.name)) continue;
        walk(path);
      } else if (item.isFile()) {
        entries.push({ path: relative(root, path).split(sep).join('/'), sha256: sha256(readFileSync(path)) });
      }
    }
  };
  walk(root);
  return entries;
}

async function read(url, fetchImpl, retryDelayMs) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetchImpl(url, { redirect: 'follow', signal: AbortSignal.timeout(30_000) });
      if (response.status >= 500 || response.status === 429) throw new Error(`HTTP ${response.status}`);
      return { response, body: Buffer.from(await response.arrayBuffer()) };
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise((done) => setTimeout(done, attempt * retryDelayMs));
    }
  }
  throw new Error(`cannot read ${url}: ${lastError?.message ?? lastError}`);
}

const pathOf = (href) => {
  const url = new URL(href);
  return url.pathname + url.search;
};

/** Reads every game page and, level by level, every same-origin file those pages load. */
export async function crawl({
  base, slugs, play = '/games/%s/play', fetchImpl = fetch, maxRequests = MAX_REQUESTS, retryDelayMs = 2_000,
}) {
  const origin = new URL(base).origin;
  const pages = [];
  const assets = new Map();
  const queue = [];
  let requests = 0;
  const spend = () => {
    requests += 1;
    if (requests > maxRequests) throw new Error(`more than ${maxRequests} requests; refusing to guess what was left out`);
  };
  const enqueue = (refs, from) => {
    for (const ref of refs) {
      const href = sameOriginUrl(ref, from, origin);
      if (href && !assets.has(href)) {
        assets.set(href, null);
        queue.push(href);
      }
    }
  };

  for (const slug of slugs) {
    const url = origin + play.replace('%s', slug);
    spend();
    const { response, body } = await read(url, fetchImpl, retryDelayMs);
    if (response.status !== 200) throw new Error(`${url} answered HTTP ${response.status}`);
    const final = response.url || url;
    pages.push({
      slug,
      path: pathOf(final),
      status: response.status,
      headers: PAGE_HEADERS.map((name) => `${name}=${response.headers.get(name) ?? ''}`),
      bytes: body.length,
      sha256: sha256(body),
    });
    enqueue(refsFromHtml(body.toString('utf8')), final);
  }

  while (queue.length) {
    const batch = queue.splice(0, 8);
    await Promise.all(batch.map(async (href) => {
      spend();
      const { response, body } = await read(href, fetchImpl, retryDelayMs);
      const type = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
      // A file that is not there is a stable fact about the page; anything else is a failed read.
      if (![200, 404, 410].includes(response.status)) throw new Error(`${href} answered HTTP ${response.status}`);
      assets.set(href, { path: pathOf(href), status: response.status, type, bytes: body.length, sha256: sha256(body) });
      if (response.status !== 200) return;
      const final = response.url || href;
      if (type === 'text/css') enqueue(refsFromCss(body.toString('utf8')), final);
      else if (/javascript|ecmascript/.test(type)) enqueue(refsFromJs(body.toString('utf8')), final);
    }));
  }

  const byPath = (a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  return { pages, assets: [...assets.values()].sort(byPath), requests };
}

/** One hash over the pages, their files, the harness and the caller's extra inputs. */
export function fingerprint({ pages, assets, harness, extra = [] }) {
  const lines = [
    'live-games-audit fingerprint v1',
    ...pages.map((page) => ['page', page.slug, page.path, page.status, ...page.headers, page.sha256].join('\t')),
    ...assets.map((asset) => ['asset', asset.path, asset.status, asset.sha256].join('\t')),
    ...harness.map((file) => ['harness', file.path, file.sha256].join('\t')),
    ...extra.map((text) => ['extra', text].join('\t')),
  ];
  return sha256(lines.join('\n'));
}

function parseArgs(argv) {
  const options = { extra: [], slugs: [], play: '/games/%s/play' };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const value = () => {
      index += 1;
      if (index >= argv.length) throw new Error(`${arg} needs a value`);
      return argv[index];
    };
    if (arg === '--base') options.base = value();
    else if (arg === '--tools') options.tools = value();
    else if (arg === '--play') options.play = value();
    else if (arg === '--json') options.json = value();
    else if (arg === '--recheck') options.recheck = value();
    else if (arg === '--extra') options.extra.push(value());
    else if (arg.startsWith('--')) throw new Error(`unknown option ${arg}`);
    else options.slugs.push(arg);
  }
  if (options.recheck) {
    if (options.tools || options.base || options.slugs.length || options.extra.length) {
      throw new Error('usage: live-fingerprint.mjs --recheck <file>');
    }
  } else if (!options.base || !options.tools || options.slugs.length === 0) {
    throw new Error('usage: live-fingerprint.mjs --base <origin> --tools <dir> [--extra <text>]... [--json <file>] <slug>...');
  }
  return options;
}

/** The fingerprint and everything it was computed from, for one set of inputs. */
export async function measure({ base, slugs, play, extra, tools, harness: recorded, fetchImpl = fetch, retryDelayMs = 2_000 }) {
  const origin = new URL(base).origin;
  const { pages, assets, requests } = await crawl({ base: origin, slugs, play, fetchImpl, retryDelayMs });
  const harness = recorded ?? harnessEntries(tools);
  // The origin and the path pattern are inputs too: the same bytes elsewhere are another audit.
  const value = fingerprint({ pages, assets, harness, extra: [`base=${origin}`, `play=${play}`, ...extra] });
  return { fingerprint: value, base: origin, play, slugs, extra, requests, pages, assets, harness };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  let expected = null;
  let inputs = options;
  if (options.recheck) {
    const recorded = JSON.parse(readFileSync(options.recheck, 'utf8'));
    expected = recorded.fingerprint;
    inputs = {
      base: recorded.base, slugs: recorded.slugs, play: recorded.play, extra: recorded.extra, harness: recorded.harness,
    };
  }
  const result = await measure({ ...inputs, tools: options.tools });
  if (options.json) writeFileSync(options.json, `${JSON.stringify(result, null, 2)}\n`);
  console.error(
    `fingerprint ${result.fingerprint}: ${result.pages.length} pages, ${result.assets.length} files, `
    + `${result.harness.length} harness files`,
  );
  console.log(result.fingerprint);
  if (expected !== null && result.fingerprint !== expected) {
    console.error(`live-fingerprint: changed since ${options.recheck} (was ${expected})`);
    process.exit(3);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(`live-fingerprint: ${error.message}`);
    process.exit(1);
  });
}
