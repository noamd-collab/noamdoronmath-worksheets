/**
 * Per-IP limit for top-level HTML navigations and PDFs.
 * Counting stays in this isolate. There is no shared store: the worker
 * fetch hook has no Wix auth context, and a school NAT address must not
 * pay for a data call or share a counter that could block a class.
 * Allowlisted crawler IPs skip the limit. Ranges: crawler-ip-allowlist.json.
 *
 * 800/minute is the default so one school Wi-Fi address stays safe.
 * Forty students and a teacher opening a handful of real pages is a few
 * hundred counted navigations. Iframes, loops and prefetches are not counted.
 * A scraper doing about 1000 real navigations a minute still crosses 800.
 */
import allowlistFile from '../data/crawler-ip-allowlist.json';

export const PAGE_RATE_LIMIT_MARKER = 'X-Noam-Page-Rate-Limit';
export const PAGE_RATE_WINDOW_MS = 60_000;
export const PAGE_RATE_DEFAULT_PER_MINUTE = 800;
const MAX_TRACKED_IPS = 4096;
const MAX_HITS_PER_IP = 4096;
const HASH_PREFIX = 'noam-page-v1:';

const SUBRESOURCE_DEST = new Set([
  'script', 'style', 'image', 'font', 'audio', 'video', 'manifest',
  'worker', 'serviceworker', 'sharedworker', 'object', 'embed', 'track',
  'iframe', 'frame',
]);

const STATIC_EXT = new Set([
  'js', 'mjs', 'css', 'map', 'woff', 'woff2', 'ttf', 'otf', 'eot',
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif', 'ico', 'bmp',
  'mp4', 'webm', 'mp3', 'wasm', 'xml', 'json', 'txt',
]);

type Interval = { start: bigint; end: bigint };
type CompiledAllowlist = { v4: Interval[]; v6: Interval[] };

export type PageRateMode = 'off' | 'log' | 'enforce';
export type PageRateLog = {
  event: 'noam-page-rate-limit';
  mode: PageRateMode;
  decision: 'would-block' | 'block';
  ipHash: string;
  count: number;
  path: string;
  ua: string;
};

type LimitDeps = {
  now?: () => number;
  log?: (entry: PageRateLog) => void;
};

const hitsByIp = new Map<string, number[]>();
const lastLogAt = new Map<string, number>();
let compiled: CompiledAllowlist | null = null;

const RATE_PAGE = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<title>יותר מדי בקשות</title>
</head>
<body style="font-family:Assistant,Heebo,Arial,sans-serif;background:#fbfaf5;color:#22305a;margin:2rem">
<p>בס״ד</p>
<p>יותר מדי בקשות בזמן קצר. נסו שוב בעוד דקה.</p>
</body>
</html>
`;

export function resetPageRateMemoryForTests(): void {
  hitsByIp.clear();
  lastLogAt.clear();
}

export function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    if (part.length > 1 && part.startsWith('0')) return null;
    const octet = Number(part);
    if (octet > 255) return null;
    value = value * 256 + octet;
  }
  return value >>> 0;
}

export function parseIpv6(input: string): bigint | null {
  let text = input.trim().toLowerCase();
  if (text.startsWith('[') && text.endsWith(']')) text = text.slice(1, -1);
  const zone = text.indexOf('%');
  if (zone >= 0) text = text.slice(0, zone);
  if (!text.includes(':')) return null;
  const v4 = text.match(/(.*:)(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) {
    const mapped = ipv4ToInt(v4[2]);
    if (mapped == null) return null;
    const hi = (mapped >>> 16).toString(16);
    const lo = (mapped & 0xffff).toString(16);
    text = `${v4[1]}${hi}:${lo}`;
  }
  const halves = text.split('::');
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  if (halves.length === 1 && head.length !== 8) return null;
  const missing = 8 - head.length - tail.length;
  if (missing < 0) return null;
  const groups = halves.length === 2 ? [...head, ...Array(missing).fill('0'), ...tail] : head;
  if (groups.length !== 8) return null;
  let value = 0n;
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
    value = (value << 16n) + BigInt(parseInt(group, 16));
  }
  return value;
}

function prefixInterval(cidr: string): { start: bigint; end: bigint; v6: boolean } | null {
  const slash = cidr.lastIndexOf('/');
  if (slash <= 0) return null;
  const addr = cidr.slice(0, slash).trim();
  const bitsText = cidr.slice(slash + 1);
  if (!/^\d{1,3}$/.test(bitsText)) return null;
  const bits = Number(bitsText);
  const v6 = addr.includes(':');
  const width = v6 ? 128 : 32;
  if (!Number.isInteger(bits) || bits < 0 || bits > width) return null;
  const base = v6 ? parseIpv6(addr) : (ipv4ToInt(addr) == null ? null : BigInt(ipv4ToInt(addr) as number));
  if (base == null) return null;
  const hostBits = BigInt(width - bits);
  const mask = hostBits === BigInt(width) ? 0n : ((1n << BigInt(bits)) - 1n) << hostBits;
  const start = base & mask;
  const end = start + (1n << hostBits) - 1n;
  return { start, end, v6 };
}

function mergeIntervals(rows: Interval[]): Interval[] {
  if (!rows.length) return [];
  const sorted = [...rows].sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
  const merged: Interval[] = [];
  let current = { ...sorted[0] };
  for (const row of sorted.slice(1)) {
    if (row.start <= current.end + 1n) {
      if (row.end > current.end) current.end = row.end;
    } else {
      merged.push(current);
      current = { ...row };
    }
  }
  merged.push(current);
  return merged;
}

function allowlist(): CompiledAllowlist {
  if (compiled) return compiled;
  const v4: Interval[] = [];
  const v6: Interval[] = [];
  for (const prefix of allowlistFile.prefixes) {
    const interval = prefixInterval(prefix);
    if (!interval) continue;
    (interval.v6 ? v6 : v4).push(interval);
  }
  compiled = { v4: mergeIntervals(v4), v6: mergeIntervals(v6) };
  return compiled;
}

function contains(intervals: Interval[], ip: bigint): boolean {
  let lo = 0;
  let hi = intervals.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const row = intervals[mid];
    if (ip < row.start) hi = mid - 1;
    else if (ip > row.end) lo = mid + 1;
    else return true;
  }
  return false;
}

function ipv4Mapped(ip: string): string {
  const match = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip.trim());
  return match ? match[1] : '';
}

/** IPv4, or an IPv4-mapped IPv6 address in dotted or hex form. */
function ipv4Address(ip: string): number | null {
  const dotted = ipv4Mapped(ip);
  if (dotted) return ipv4ToInt(dotted);
  if (!ip.includes(':')) return ipv4ToInt(ip);
  const v6 = parseIpv6(ip);
  if (v6 == null || (v6 >> 48n) !== 0n || (v6 >> 32n) !== 0xffffn) return null;
  return Number(v6 & 0xffffffffn);
}

export function cidrContains(cidr: string, ip: string): boolean {
  const interval = prefixInterval(cidr);
  if (!interval) return false;
  if (!interval.v6) {
    const v4 = ipv4Address(ip);
    if (v4 == null) return false;
    const value = BigInt(v4);
    return value >= interval.start && value <= interval.end;
  }
  const v6 = parseIpv6(ip);
  if (v6 == null) return false;
  return v6 >= interval.start && v6 <= interval.end;
}

export function ipInAllowlist(ip: string): boolean {
  const ranges = allowlist();
  const v4 = ipv4Address(ip);
  if (v4 != null && contains(ranges.v4, BigInt(v4))) return true;
  if (!ip.includes(':')) return false;
  const v6 = parseIpv6(ip);
  if (v6 == null) return false;
  return contains(ranges.v6, v6);
}

export function clientIpFromHeaders(headers: Headers): string {
  // Wix writes true-client-ip and replaces a spoofed value. cf-connecting-ip
  // is client-supplied on this host, so it is never a key.
  const trueClient = headers.get('true-client-ip');
  if (trueClient == null || trueClient.trim() === '') return '';
  return oneIp(trueClient);
}

function oneIp(value: string): string {
  const ip = value.trim();
  if (!ip || ip.length > 64 || /[\s,]/.test(ip) || ip === 'null') return '';
  if (ipv4ToInt(ip) != null) return ip;
  if (parseIpv6(ip) != null) return ip;
  return '';
}

function extensionOf(pathname: string): string {
  const base = pathname.slice(pathname.lastIndexOf('/') + 1).toLowerCase();
  const dot = base.lastIndexOf('.');
  if (dot <= 0) return '';
  return base.slice(dot + 1);
}

export function isSkippedPagePath(pathname: string): boolean {
  const path = pathname.toLowerCase();
  if (path === '/_astro' || path.startsWith('/_astro/')) return true;
  if (path === '/robots.txt' || path.endsWith('/robots.txt')) return true;
  if (path === '/llms.txt' || path === '/llms-full.txt' || path.endsWith('/llms.txt') || path.endsWith('/llms-full.txt')) return true;
  if (path.includes('sitemap')) return true;
  if (path === '/api' || path.startsWith('/api/')) return true;
  if (path === '/hero-loops' || path.startsWith('/hero-loops/')) return true;
  if (path === '/loops' || path.startsWith('/loops/')) return true;
  if (path === '/_wix' || path.startsWith('/_wix/')) return true;
  if (path === '/.well-known' || path.startsWith('/.well-known/')) return true;
  if (path === '/blog-feed.xml' || path.endsWith('/blog-feed.xml')) return true;
  if (path === '/bingsiteauth.xml' || path.endsWith('/bingsiteauth.xml')) return true;
  if (/^\/[0-9a-f]{32}\.txt$/.test(path)) return true;
  if (/^\/google[0-9a-f]+\.html$/.test(path)) return true;
  if (path.includes('favicon')) return true;
  if (path === '/manifest.json' || path.endsWith('/manifest.json') || path.endsWith('.webmanifest')) return true;
  if (path.includes('/fonts/') || path.includes('/font/')) return true;
  return STATIC_EXT.has(extensionOf(path));
}

function isPrefetch(headers: Headers): boolean {
  const purpose = `${headers.get('sec-purpose') || ''} ${headers.get('purpose') || ''}`;
  return purpose.toLowerCase().includes('prefetch');
}

export function isCountedPageRequest(url: URL, request: Pick<Request, 'method' | 'headers'>): boolean {
  if (request.method.toUpperCase() !== 'GET') return false;
  if (isPrefetch(request.headers)) return false;
  if (isSkippedPagePath(url.pathname)) return false;
  const dest = (request.headers.get('sec-fetch-dest') || '').trim().toLowerCase();
  if (SUBRESOURCE_DEST.has(dest)) return false;
  if (url.pathname.toLowerCase().endsWith('.pdf')) return true;
  if (dest === 'document') return true;
  const accept = (request.headers.get('accept') || '').toLowerCase();
  if (accept.includes('text/html') || accept.includes('application/xhtml') || accept.includes('application/pdf')) return true;
  // Non-browser clients often send no fetch metadata and Accept */*.
  const firstAccept = accept.split(',')[0]?.trim() || '';
  if (!dest && (firstAccept === '' || firstAccept === '*/*') && !STATIC_EXT.has(extensionOf(url.pathname))) return true;
  return false;
}

export async function hashVisitorIp(ip: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(HASH_PREFIX + ip));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

function setting(env: unknown, name: string): string | null {
  if (env && typeof env === 'object' && Object.prototype.hasOwnProperty.call(env, name)) {
    const value = (env as Record<string, unknown>)[name];
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
    return typeof value === 'string' ? value.trim() : '';
  }
  try {
    const fromProcess = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.[name];
    if (typeof fromProcess === 'string') return fromProcess.trim();
  } catch {
    // Cloudflare workers have no process.
  }
  return null;
}

export function pageRateMode(env: unknown): PageRateMode {
  const raw = (setting(env, 'PAGE_RATE_LIMIT_MODE') || '').toLowerCase();
  if (raw === 'off' || raw === 'log' || raw === 'enforce') return raw;
  return 'log';
}

export function pageRatePerMinute(env: unknown): number {
  const raw = setting(env, 'PAGE_RATE_LIMIT_PER_MINUTE');
  if (raw == null || raw === '') return PAGE_RATE_DEFAULT_PER_MINUTE;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 100_000) return PAGE_RATE_DEFAULT_PER_MINUTE;
  return value;
}

function noteHit(ipHash: string, now: number): number {
  const cutoff = now - PAGE_RATE_WINDOW_MS;
  let hits = hitsByIp.get(ipHash);
  if (hits) hitsByIp.delete(ipHash);
  else if (hitsByIp.size >= MAX_TRACKED_IPS) {
    const oldest = hitsByIp.keys().next().value;
    if (oldest) hitsByIp.delete(oldest);
  }
  if (!hits) hits = [];
  let drop = 0;
  while (drop < hits.length && hits[drop] < cutoff) drop += 1;
  if (drop) hits.splice(0, drop);
  if (hits.length >= MAX_HITS_PER_IP) hits.shift();
  hits.push(now);
  hitsByIp.set(ipHash, hits);
  return hits.length;
}

function shouldLog(ipHash: string, now: number): boolean {
  const previous = lastLogAt.get(ipHash);
  if (previous != null && now - previous < PAGE_RATE_WINDOW_MS) return false;
  if (previous == null && lastLogAt.size >= MAX_TRACKED_IPS) {
    const oldest = lastLogAt.keys().next().value;
    if (oldest) lastLogAt.delete(oldest);
  } else if (previous != null) lastLogAt.delete(ipHash);
  lastLogAt.set(ipHash, now);
  return true;
}

function tooManyResponse(): Response {
  return new Response(RATE_PAGE, {
    status: 429,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'retry-after': '60',
      'cache-control': 'private, no-store',
      'x-robots-tag': 'noindex',
      [PAGE_RATE_LIMIT_MARKER]: '1',
    },
  });
}

export async function limitPageRequest(request: Request, env?: unknown, deps: LimitDeps = {}): Promise<Response | null> {
  const mode = pageRateMode(env);
  if (mode === 'off') return null;
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return null;
  }
  if (!isCountedPageRequest(url, request)) return null;
  const ip = clientIpFromHeaders(request.headers);
  if (!ip || ipInAllowlist(ip)) return null;
  const now = deps.now ? deps.now() : Date.now();
  const ipHash = await hashVisitorIp(ip);
  const count = noteHit(ipHash, now);
  const limit = pageRatePerMinute(env);
  if (count <= limit) return null;
  if (shouldLog(ipHash, now)) {
    const entry: PageRateLog = {
      event: 'noam-page-rate-limit',
      mode,
      decision: mode === 'enforce' ? 'block' : 'would-block',
      ipHash,
      count,
      path: url.pathname.slice(0, 200),
      ua: (request.headers.get('user-agent') || '').slice(0, 180),
    };
    if (deps.log) deps.log(entry);
    else console.error(JSON.stringify(entry));
  }
  if (mode !== 'enforce') return null;
  return tooManyResponse();
}
