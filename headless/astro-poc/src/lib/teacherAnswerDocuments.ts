import { resolveNativeSvgPublicOrigin } from './nativeSvgResponse';
import { TEACHER_PRIVATE_HEADERS } from './teacherAccess';
import { SEALED_OVERHEAD_BYTES, sealedPath, type TeacherFileOpener } from './teacherSealedFiles';

/** Largest answer PDF the route will open. The largest one today is about 311 KB. */
const MAX_ANSWER_PDF_BYTES = 2_000_000;

type Log = (line: string) => void;

export type AnswerDocumentRequest = {
  sha256: string | null;
  requestUrl: string;
  forwardedUrl?: string | null;
  /** From middleware. Null or absent when the Wix secret is not saved. */
  open: TeacherFileOpener | null | undefined;
  fetchImpl?: typeof fetch;
  development?: boolean;
  log?: Log;
};

const plain = (body: string, status: number, extra: Record<string, string> = {}) =>
  new Response(body, { status, headers: { ...TEACHER_PRIVATE_HEADERS, 'Content-Type': 'text/plain; charset=utf-8', ...extra } });

/**
 * One teacher answer PDF, for a caller the route has already checked for paid
 * access. The only address ever fetched is this site's own sealed copy of the
 * requested id; the bytes returned are exactly the ones whose SHA-256 is the id.
 * Every failure after the id check answers "temporarily unavailable" and logs a
 * reason code only.
 */
export async function answerDocumentResponse(input: AnswerDocumentRequest): Promise<Response> {
  const log = input.log ?? ((line: string) => console.warn(line));
  const unavailable = (reason: string) => {
    log(JSON.stringify({ event: 'teacher-answer-document', code: 'UNAVAILABLE', reason }));
    return plain('Answer document temporarily unavailable', 503, { 'Retry-After': '120' });
  };
  const sha256 = input.sha256 ?? '';
  if (!/^[a-f0-9]{64}$/.test(sha256)) return plain('Invalid answer document', 400);
  if (!input.open) return unavailable('NOT_CONFIGURED');
  let origin = resolveNativeSvgPublicOrigin(input.requestUrl, input.forwardedUrl);
  if (!origin && input.development) {
    const url = new URL(input.requestUrl);
    if (url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
      && !url.username && !url.password) origin = url.origin;
  }
  if (!origin) return unavailable('NO_ORIGIN');
  let sealed: ArrayBuffer;
  try {
    const response = await (input.fetchImpl ?? fetch)(new URL(sealedPath(sha256), origin), {
      redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(15000),
    });
    if (response.status === 404) return plain('Answer document not found', 404);
    if (!response.ok) return unavailable('FETCH_STATUS');
    sealed = await response.arrayBuffer();
  } catch { return unavailable('FETCH_FAILED'); }
  if (sealed.byteLength <= SEALED_OVERHEAD_BYTES || sealed.byteLength > MAX_ANSWER_PDF_BYTES + SEALED_OVERHEAD_BYTES) {
    return unavailable('SIZE');
  }
  let pdf: Uint8Array;
  try { pdf = await input.open('answer-pdf', sha256, sealed); }
  catch { return unavailable('OPEN_FAILED'); }
  return new Response(pdf as unknown as BodyInit, {
    status: 200,
    headers: {
      ...TEACHER_PRIVATE_HEADERS,
      'Content-Type': 'application/pdf',
      'Content-Length': String(pdf.byteLength),
      'Content-Disposition': 'inline',
    },
  });
}
