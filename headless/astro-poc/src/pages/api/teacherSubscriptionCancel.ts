import type { APIRoute } from 'astro';
import { readWaitUntil } from '../../lib/otterlyAiLogs';
import { handleTeacherSubscriptionCancel } from '../../lib/teacherSubscriptionCancel';

export const prerender = false;

/**
 * A paid teacher stops the monthly renewal. The handler checks the paid
 * account, the same-origin rule and the confirmation, records the
 * cancellation with the teacher's own session and tells the owner by mail.
 * Middleware hands this route the mail sender, never the mail key.
 */
export const POST: APIRoute = ({ request, locals }) => handleTeacherSubscriptionCancel(request, {
  sendNotice: locals?.sendTeacherCancelNotice,
  waitUntil: readWaitUntil(locals),
});
