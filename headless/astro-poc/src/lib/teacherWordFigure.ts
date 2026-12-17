import { resolveNativeSvgPublicOrigin } from './nativeSvgResponse';

type Descriptor = Record<string, { sha256: string; bytes: number }>;
type Pack = { bytes: ArrayBuffer; start: number; entries: Record<string, [number, number]> };

async function digest(bytes: ArrayBuffer) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b => b.toString(16).padStart(2, '0')).join('');
}

// The original digest remains the identity checked by the browser. The server
// verifies both the static pack and the individual PNG before caching a response.
export function createWordFigureResponder(descriptor: Descriptor, fetchPack: typeof fetch = (...args) => fetch(...args)) {
  const cache = new Map<string, Promise<Pack>>();
  async function load(origin: string, shard: Descriptor[string]): Promise<Pack> {
    if (!/^[a-f0-9]{64}$/.test(shard.sha256) || !Number.isSafeInteger(shard.bytes)
      || shard.bytes < 6 || shard.bytes > 2 * 1024 * 1024) throw new Error('Invalid Word pack');
    const response = await fetchPack(origin + '/teachers/word-packs/' + shard.sha256 + '.bin', {
      redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('Word pack unavailable');
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength !== shard.bytes || await digest(bytes) !== shard.sha256) throw new Error('Word pack changed');
    const size = new DataView(bytes).getUint32(0);
    if (size < 2 || size + 4 >= bytes.byteLength) throw new Error('Invalid Word pack index');
    const entries = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, size)));
    return { bytes, start: size + 4, entries };
  }
  return async (asset: string | undefined, request: Request) => {
    const id = asset && /^(?:(?:elementary|factoring)\/)?([a-f0-9]{64})\.png$/.exec(asset)?.[1];
    if (!asset || !id) return new Response(null, { status: 404 });
    const shard = descriptor[parseInt(id.slice(0, 2), 16) >>> 2];
    if (!shard) return new Response(null, { status: 404 });
    const origin = resolveNativeSvgPublicOrigin(request.url, request.headers.get('x-wix-forwarded-url'));
    if (!origin) return new Response(null, { status: 503 });
    let pending = cache.get(shard.sha256);
    if (!pending) {
      if (cache.size === 8) cache.delete(cache.keys().next().value!);
      pending = load(origin, shard);
      cache.set(shard.sha256, pending);
    }
    try {
      const pack = await pending;
      if (!Object.hasOwn(pack.entries, asset)) return new Response(null, { status: 404 });
      const [offset, length] = pack.entries[asset];
      const start = pack.start + offset;
      if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(length)
        || length < 8 || start + length > pack.bytes.byteLength) throw new Error('Invalid Word figure offset');
      const body = pack.bytes.slice(start, start + length);
      if (await digest(body) !== id) throw new Error('Word figure changed');
      return new Response(body, { headers: {
        'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff', ETag: '"' + id + '"',
      } });
    } catch {
      if (cache.get(shard.sha256) === pending) cache.delete(shard.sha256);
      return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
  };
}
