import manifest from '../data/teacher-game-files.json';
import { resolveNativeSvgPublicOrigin } from './nativeSvgResponse';
import { TEACHER_PRIVATE_HEADERS } from './teacherAccess';
import { SEALED_OVERHEAD_BYTES, sealedPath, type TeacherFileOpener } from './teacherSealedFiles';

const files: Record<string, { sha256: string; size: number }> = manifest;

export function hasGameScript(slug: string): boolean {
  return slug !== 'eliyahu-pythagoras' && Object.hasOwn(files, slug);
}

export function gameScriptSlugs(): string[] {
  return Object.keys(files).filter(hasGameScript).sort();
}

/** Called only downstream of the paid-games middleware. The worker fetches a
 * fixed same-site encrypted file; no session or opening key reaches the CDN. */
export async function teacherGameFile(
  slug: string, request: Request, open: TeacherFileOpener | null | undefined,
  development = false, fetchAsset: typeof fetch = fetch,
): Promise<Response> {
  if (!Object.hasOwn(files, slug)) return new Response(null, { status: 404, headers: TEACHER_PRIVATE_HEADERS });
  const { sha256, size } = files[slug];
  const unavailable = () => new Response('המשחק אינו זמין כרגע. אפשר לנסות שוב בעוד כמה דקות.', {
    status: 503, headers: { ...TEACHER_PRIVATE_HEADERS, 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '120' },
  });
  if (!open) return unavailable();
  // A browser opening /play directly belongs on the site's game page.
  // Its iframe and non-navigation readers receive the original game without account scripts.
  if (request.headers.get('Sec-Fetch-Dest') === 'document') {
    return new Response(null, { status: 307, headers: {
      ...TEACHER_PRIVATE_HEADERS, Location: '/games/' + slug,
    } });
  }
  let origin = resolveNativeSvgPublicOrigin(request.url, request.headers.get('x-wix-forwarded-url'));
  if (!origin && development) {
    const url = new URL(request.url);
    if (url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) && !url.username && !url.password) origin = url.origin;
  }
  if (!origin) return unavailable();
  try {
    const response = await fetchAsset(new URL(sealedPath(sha256), origin), {
      redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) return unavailable();
    const sealed = await response.arrayBuffer();
    if (sealed.byteLength !== size + SEALED_OVERHEAD_BYTES) return unavailable();
    const bytes = await open('game', sha256, sealed);
    return new Response(bytes as BodyInit, { headers: {
      ...TEACHER_PRIVATE_HEADERS,
      'Content-Type': slug === 'eliyahu-pythagoras' ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8',
    } });
  } catch {
    return unavailable();
  }
}
