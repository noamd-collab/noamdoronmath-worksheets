import type { APIRoute } from 'astro';
import { teacherAccessFailure } from '../../lib/teacherAccess';
import { answerDocumentResponse } from '../../lib/teacherAnswerDocuments';
import { requirePaidTeacher } from '../../lib/teacherEntitlement';

export const prerender = false;

/**
 * A teacher answer PDF, for paid accounts and the owner only. The files are
 * published only sealed; middleware hands this route the opener, never the key.
 */
export const GET: APIRoute = async ({ request, url, locals }) => {
  const access = await requirePaidTeacher(request);
  if (!access.ok) return teacherAccessFailure(access);
  return answerDocumentResponse({
    sha256: url.searchParams.get('sha256'),
    requestUrl: request.url,
    forwardedUrl: request.headers.get('x-wix-forwarded-url'),
    open: locals?.openTeacherFile,
    development: import.meta.env?.DEV,
  });
};
