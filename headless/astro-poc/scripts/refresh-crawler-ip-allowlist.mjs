#!/usr/bin/env node
/**
 * Refresh the bundled crawler IP allowlist from the publishers' JSON files.
 * Snapshot date is written into src/data/crawler-ip-allowlist.json (snapshotDate).
 * User-Agent strings are not part of this list and are never trusted.
 *
 *   node scripts/refresh-crawler-ip-allowlist.mjs
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCES = [
  { id: 'googlebot', url: 'https://developers.google.com/static/search/apis/ipranges/googlebot.json' },
  { id: 'google-special-crawlers', url: 'https://developers.google.com/static/search/apis/ipranges/special-crawlers.json' },
  { id: 'google-user-triggered-fetchers', url: 'https://developers.google.com/static/search/apis/ipranges/user-triggered-fetchers.json' },
  { id: 'google-user-triggered-fetchers-google', url: 'https://developers.google.com/static/search/apis/ipranges/user-triggered-fetchers-google.json' },
  { id: 'bingbot', url: 'https://www.bing.com/toolbox/bingbot.json' },
  { id: 'openai-gptbot', url: 'https://openai.com/gptbot.json' },
  { id: 'openai-searchbot', url: 'https://openai.com/searchbot.json' },
  { id: 'openai-chatgpt-user', url: 'https://openai.com/chatgpt-user.json' },
  { id: 'anthropic', url: 'https://claude.com/crawling/bots.json' },
  { id: 'perplexitybot', url: 'https://www.perplexity.ai/perplexitybot.json' },
  { id: 'perplexity-user', url: 'https://www.perplexity.ai/perplexity-user.json' },
  { id: 'applebot', url: 'https://search.developer.apple.com/applebot.json' },
];

const CIDR = /^(?:(?:\d{1,3}\.){3}\d{1,3}|[0-9a-fA-F:]+)\/\d{1,3}$/;

function prefixesFrom(body) {
  const rows = Array.isArray(body?.prefixes) ? body.prefixes : [];
  const found = [];
  for (const row of rows) {
    if (typeof row === 'string' && CIDR.test(row)) found.push(row);
    else if (row && typeof row === 'object') {
      for (const key of ['ipv4Prefix', 'ipv6Prefix']) {
        if (typeof row[key] === 'string' && CIDR.test(row[key])) found.push(row[key]);
      }
    }
  }
  return found;
}

async function main() {
  const fetchedAt = new Date().toISOString();
  const sources = [];
  const all = new Set();
  for (const source of SOURCES) {
    const response = await fetch(source.url, {
      headers: { 'user-agent': 'NoamDoronMath-crawler-allowlist/1.0', accept: 'application/json' },
    });
    if (!response.ok) throw new Error(`${source.id} answered ${response.status}`);
    const body = await response.json();
    const prefixes = prefixesFrom(body);
    if (!prefixes.length) throw new Error(`${source.id} published no prefixes`);
    for (const prefix of prefixes) all.add(prefix);
    sources.push({
      id: source.id,
      url: source.url,
      creationTime: typeof body.creationTime === 'string' ? body.creationTime : '',
      prefixCount: prefixes.length,
    });
    console.log(`${source.id}: ${prefixes.length} prefixes (${body.creationTime || 'no creationTime'})`);
  }
  const prefixes = [...all].sort((a, b) => {
    const a6 = a.includes(':') ? 1 : 0;
    const b6 = b.includes(':') ? 1 : 0;
    if (a6 !== b6) return a6 - b6;
    return a < b ? -1 : a > b ? 1 : 0;
  });
  const snapshot = {
    snapshotDate: fetchedAt.slice(0, 10),
    fetchedAt,
    note: 'Official published crawler ranges. Matched by IP only. Refresh with node scripts/refresh-crawler-ip-allowlist.mjs',
    sources,
    prefixes,
  };
  const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/data/crawler-ip-allowlist.json');
  await writeFile(out, JSON.stringify(snapshot, null, 2) + '\n');
  console.log(`wrote ${prefixes.length} prefixes, snapshot ${snapshot.snapshotDate}, to ${out}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
