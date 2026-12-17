// Bundle the same GET-only policy as the standalone worksheet viewer.
// No extra HTTP request for the recovery code on a cold classroom load.
import '../../../../noam-curated-hints.js';

type Wait = (ms: number) => void;
interface Recovery {
  retryHintGet(request: () => Promise<Response>, onWait?: Wait): Promise<Response>;
  readHintJson<T>(
    key: string, request: () => Promise<Response>,
    validate: (value: unknown) => Promise<T | null> | T | null,
    onWait?: Wait, canCache?: (value: T) => boolean,
  ): Promise<T | null>;
}
const recovery = (globalThis as typeof globalThis & {NoamCuratedHints: Recovery}).NoamCuratedHints;
export const { readHintJson, retryHintGet } = recovery;
