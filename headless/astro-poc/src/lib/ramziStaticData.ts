import digests from '../data/ramzi-index-digests.json';
import sections from '../data/ramzi-section-index.v1.json';

// Bucket only public mapping data, never hint text. A small number of PDFs
// share each asset to stay under the deployment's 5,000 static file budget.
// The build and the browser derive the same URL from the reviewed digests.
export function bucketMembers(prefix: string): string[] {
  return Object.keys(digests).filter(id => id.startsWith(prefix)).sort();
}

export async function ramziIndexPath(pdfId: string): Promise<string> {
  if (!/^[0-9a-f]{32}$/.test(pdfId) || !Object.hasOwn(digests,pdfId)) throw new Error('Unknown worksheet');
  const members = bucketMembers(pdfId.slice(0,2)).map(id => [
    id, digests[id as keyof typeof digests], sections[id as keyof typeof sections].sha256,
  ]);
  const bytes = new TextEncoder().encode(JSON.stringify(members));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  const token = Array.from(hash,b => b.toString(16).padStart(2,'0')).join('');
  return '/_astro/ramzi-data/index-'+token+'.txt';
}

interface Mapping {
  response: Response;
  index?: unknown;
  questions?: string;
}
const loading = new Map<string,Promise<Mapping>>();

async function request(pdfId: string): Promise<Mapping> {
  const response = await fetch(await ramziIndexPath(pdfId),{
    credentials:'omit', signal:AbortSignal.timeout(12000),
  });
  if (!response.ok) return { response };
  const data = await response.json();
  const selected = data && Object.hasOwn(data,pdfId) ? data[pdfId] : null;
  return { response, index:selected?.index, questions:selected?.questions };
}

// Share just the in-flight GET. Each consumer checks its own proof before
// using anything. Only the selected hint index can enter the session cache.
export function fetchRamziMapping(pdfId: string): Promise<Mapping> {
  const existing = loading.get(pdfId);
  if (existing) return existing;
  const pending = request(pdfId).finally(() => loading.delete(pdfId));
  loading.set(pdfId,pending);
  return pending;
}
