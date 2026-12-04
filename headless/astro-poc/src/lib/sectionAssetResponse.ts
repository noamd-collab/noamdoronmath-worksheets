import { resolveNativeSvgPublicOrigin } from './nativeSvgResponse';
import { sha256Hex } from './partialWorksheetHints';

type Descriptor = Record<string, { sha256: string; bytes: number }>;
type Pack = { bytes: ArrayBuffer; start: number; entries: Record<string,[number,number]> };

export function createSectionAssetResponder(descriptor: Descriptor, fetchPack: typeof fetch = (...args) => fetch(...args)) {
  // Bound per-isolate memory even when visitors request worksheets from every shard.
  const cache = new Map<string, Promise<Pack>>();
  async function load(origin: string, shard: Descriptor[string]): Promise<Pack> {
    if (!/^[a-f0-9]{64}$/.test(shard.sha256) || !Number.isInteger(shard.bytes) || shard.bytes < 6 || shard.bytes > 2 * 1024 * 1024) {
      throw new Error('Invalid section asset descriptor');
    }
    const url = origin + '/noam-ai/section-packs/' + shard.sha256 + '.bin';
    const upstream = await fetchPack(url, { credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(8000) });
    if (!upstream.ok) throw new Error('Unavailable section asset pack');
    const bytes = await upstream.arrayBuffer();
    if (bytes.byteLength !== shard.bytes || await sha256Hex(bytes) !== shard.sha256) throw new Error('Section asset integrity mismatch');
    const tableLength = new DataView(bytes).getUint32(0);
    if (tableLength < 2 || tableLength + 4 >= bytes.byteLength) throw new Error('Invalid section asset table');
    const entries = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,tableLength)));
    return { bytes, entries, start: tableLength + 4 };
  }
  return async (kind: 'json' | 'jpg', asset: string | undefined, request: Request) => {
    const pattern = kind === 'json' ? /^[a-f0-9]{32}\.json$/ : /^[a-f0-9]{64}\.jpg$/;
    if (!asset || !pattern.test(asset)) return new Response(null,{status:404});
    const shard = descriptor[asset.slice(0,2)];
    if (!shard) return new Response(null,{status:404});
    const origin = resolveNativeSvgPublicOrigin(request.url, request.headers.get('x-wix-forwarded-url'));
    if (!origin) return new Response(null,{status:503});
    let pending = cache.get(shard.sha256);
    if (!pending) {
      if (cache.size === 8) cache.delete(cache.keys().next().value!);
      pending = load(origin, shard);
      cache.set(shard.sha256, pending);
    }
    try {
      const pack = await pending;
      if (!Object.hasOwn(pack.entries,asset)) return new Response(null,{status:404});
      const [offset, size] = pack.entries[asset];
      if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(size) || size <= 0 ||
          pack.start + offset + size > pack.bytes.byteLength) throw new Error('Invalid section asset slice');
      const start = pack.start + offset;
      const body = pack.bytes.slice(start,start + size);
      return new Response(body, { headers: {
        'Content-Type': kind === 'json' ? 'application/json; charset=utf-8' : 'image/jpeg',
        'Cache-Control': kind === 'jpg' ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate',
        'X-Content-Type-Options': 'nosniff',
        ETag: '"' + (kind === 'jpg' ? asset.slice(0,64) : shard.sha256 + '-' + offset) + '"',
      } });
    } catch {
      if (cache.get(shard.sha256) === pending) cache.delete(shard.sha256);
      return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}});
    }
  };
}
