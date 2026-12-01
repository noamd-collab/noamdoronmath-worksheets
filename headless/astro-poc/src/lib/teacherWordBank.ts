import { resolveNativeSvgPublicOrigin } from './nativeSvgResponse';
import { SEALED_OVERHEAD_BYTES, sealedPath, type TeacherFileOpener } from './teacherSealedFiles';
import type { WordBank } from './teacherWordSelection';

type Descriptor = { bundlePath: string; bundleSha256: string; bundleBytes: number };

/** Why the bank could not be loaded. Never carries key material or content. */
export class WordBankUnavailable extends Error {
  constructor(readonly reason: 'NOT_CONFIGURED' | 'NO_ORIGIN' | 'FETCH_FAILED' | 'OPEN_FAILED' | 'INVALID_BANK') {
    super('Word bank unavailable: ' + reason);
  }
}

/**
 * Load the Word question bank. It is paid content and too large for the worker
 * upload, so it is published only sealed (lib/teacherSealedFiles.ts) and opened
 * here, behind the route's paid-access check. The opener verifies the SHA-256 of
 * the plain bytes; a transient failure never poisons the cached bank.
 * bundleSha256 and bundleBytes describe the plain bytes.
 */
export function createWordBankLoader(descriptor: Descriptor, fetchBundle: typeof fetch = fetch, development = false) {
  if (!/^[a-f0-9]{64}$/.test(descriptor.bundleSha256)
    || descriptor.bundlePath !== sealedPath(descriptor.bundleSha256)
    || !Number.isSafeInteger(descriptor.bundleBytes) || descriptor.bundleBytes < 1 || descriptor.bundleBytes > 8_000_000) {
    throw new Error('Invalid Word bundle descriptor');
  }
  let loading: Promise<WordBank> | undefined;
  return async (requestUrl: string, forwardedUrl: string | null | undefined, open: TeacherFileOpener | null | undefined): Promise<WordBank> => {
    if (!open) throw new WordBankUnavailable('NOT_CONFIGURED');
    let origin = resolveNativeSvgPublicOrigin(requestUrl, forwardedUrl);
    if (!origin && development) {
      const url = new URL(requestUrl);
      if (url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
        && !url.username && !url.password) origin = url.origin;
    }
    if (!origin) throw new WordBankUnavailable('NO_ORIGIN');
    loading ??= (async () => {
      let sealed: ArrayBuffer;
      try {
        const response = await fetchBundle(new URL(descriptor.bundlePath, origin), {
          redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(20000),
        });
        if (!response.ok) throw new Error('status');
        sealed = await response.arrayBuffer();
      } catch { throw new WordBankUnavailable('FETCH_FAILED'); }
      if (sealed.byteLength !== descriptor.bundleBytes + SEALED_OVERHEAD_BYTES) throw new WordBankUnavailable('OPEN_FAILED');
      let bytes: Uint8Array;
      try { bytes = await open('word-bank', descriptor.bundleSha256, sealed); }
      catch { throw new WordBankUnavailable('OPEN_FAILED'); }
      try {
        const encoded = JSON.parse(new TextDecoder().decode(bytes));
        const compressed = Uint8Array.from(atob(encoded.gzipBase64), c => c.charCodeAt(0));
        const bank = await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
        if (bank.version !== 1 || !bank.sheets || typeof bank.sheets !== 'object') throw new Error('shape');
        return bank as WordBank;
      } catch { throw new WordBankUnavailable('INVALID_BANK'); }
    })().catch(error => { loading = undefined; throw error; });
    return loading;
  };
}
