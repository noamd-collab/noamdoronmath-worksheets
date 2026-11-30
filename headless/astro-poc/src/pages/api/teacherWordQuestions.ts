import type { APIRoute } from 'astro';
import bundle from '../../data/teacher-word-descriptor.json';
import { createWordBankLoader, WordBankUnavailable } from '../../lib/teacherWordBank';
import { selectWordQuestions } from '../../lib/teacherWordSelection';
import { teacherAccessFailure, TEACHER_PRIVATE_HEADERS } from '../../lib/teacherAccess';
import { requirePaidTeacher } from '../../lib/teacherEntitlement';

export const prerender = false;
// fetch is looked up per call: a reference captured at module load is detached
// from the runtime on the worker and cannot be isolated in tests.
const loadBank = createWordBankLoader(bundle, (...args) => fetch(...args), import.meta.env?.DEV);
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), {
  status, headers: { ...TEACHER_PRIVATE_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
});

export const POST: APIRoute = async ({ request, locals }) => {
  const access = await requirePaidTeacher(request);
  if (!access.ok) return teacherAccessFailure(access);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return json({ error: 'INVALID_REQUEST' }, 415);
  if (Number(request.headers.get('content-length') || 0) > 24000) return json({ error: 'INVALID_REQUEST' }, 413);
  try {
    const text = await request.text();
    if (text.length > 24000) return json({ error: 'INVALID_REQUEST' }, 413);
    const body = JSON.parse(text);
    let bank;
    try { bank = await loadBank(request.url, request.headers.get('x-wix-forwarded-url'), locals?.openTeacherFile); }
    catch (error) {
      // A reason code only: never the key, the address or any content.
      console.warn(JSON.stringify({ event: 'teacher-word-bank', code: 'UNAVAILABLE',
        reason: error instanceof WordBankUnavailable ? error.reason : 'UNKNOWN' }));
      return json({ error: 'WORD_CONTENT_UNAVAILABLE_TEMPORARILY' }, 503);
    }
    const result = selectWordQuestions(bank, body.selection);
    if (result.missing.length) return json({ error: 'WORD_CONTENT_UNAVAILABLE', missing: result.missing }, 422);
    if (result.required.length) return json({ error: 'WORD_CONTEXT_REQUIRED', required: result.required }, 409);
    return json(result);
  } catch {
    return json({ error: 'INVALID_SELECTION' }, 400);
  }
};
