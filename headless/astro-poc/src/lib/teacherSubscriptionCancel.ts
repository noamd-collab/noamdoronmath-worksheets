/**
 * A teacher stops the monthly renewal from the site.
 *
 * The database records it (noam_teacher_access_cancel, called with the
 * teacher's own session) and the owner is told by mail, because the standing
 * order itself can only be stopped by hand at Grow. The teacher is told
 * "cancelled" only after the database confirmed it. A mail that could not be
 * sent does not undo the cancellation: it is sent again when the teacher next
 * opens the subscription page.
 */
import business from '../data/business.json';
import { TEACHER_PRIVATE_HEADERS } from './teacherAccess';
import {
  callTeacherAccessRpc,
  readPaidStatus,
  requirePaidTeacher,
  type PaidTeacherAccess,
  type PaidTeacherOptions,
} from './teacherEntitlement';
import type { TeacherCancelNotice, TeacherCancelNoticeSender } from './teacherCancelNotice';
import { sameOriginTeacherMutation } from './teacherSession';
import { describeSubscription } from './teacherSubscription';

export type CancelDependencies = {
  /** Sends the notice to the owner. Null or absent while the mail key is not saved. */
  sendNotice?: TeacherCancelNoticeSender | null;
  /** Keeps the notice alive after the response is sent, where the host offers it. */
  waitUntil?: (job: Promise<unknown>) => void;
  /** Test seams for Auth, the database and the clock. */
  access?: PaidTeacherOptions;
};

const MAX_BODY_CHARS = 1000;
/** Cancelling by e-mail or phone always works, whatever the site can do at the moment. */
const BY_CONTACT = `ביטול בדוא״ל ${business.email} או בטלפון ${business.phone} תקף תמיד.`;

export const CANCEL_MESSAGES = {
  SIGN_IN_REQUIRED: 'צריך להתחבר מחדש עם Google כדי לבטל את המנוי.',
  NO_ACTIVE_SUBSCRIPTION: 'לחשבון הזה אין מנוי פעיל, ולכן אין מה לבטל.',
  ACCESS_UNAVAILABLE: `לא הצלחנו לבדוק את המנוי כרגע, והביטול לא נרשם. אפשר לנסות שוב בעוד כמה דקות. ${BY_CONTACT}`,
  OWNER_ACCOUNT: 'לחשבון הזה יש גישה קבועה בלי מנוי בתשלום, ולכן אין מה לבטל.',
  YEARLY_NOT_RENEWING: `המנוי השנתי אינו מתחדש אוטומטית, ולכן אין חידוש לבטל. בקשה להחזר כספי מגישים לפי מדיניות הביטול, בדוא״ל ${business.email} או בטלפון ${business.phone}.`,
  ALREADY_ENDED: `לא נמצא מנוי חודשי פעיל לביטול. לשאלות אפשר לפנות בדוא״ל ${business.email} או בטלפון ${business.phone}.`,
  INVALID_REQUEST: 'הבקשה לא התקבלה. אפשר לרענן את העמוד ולנסות שוב.',
  CANCEL_NOT_AVAILABLE: `הביטול מהאתר עדיין לא זמין, ולכן הביטול לא נרשם. ${BY_CONTACT}`,
  CANCEL_FAILED: `לא הצלחנו לרשום את הביטול כרגע. אפשר לנסות שוב בעוד כמה דקות. ${BY_CONTACT}`,
} as const;

const reply = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), {
  status, headers: { ...TEACHER_PRIVATE_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
});
const refuse = (status: number, code: string, message: string) => reply(status, { ok: false, code, message });

/** One line per event, with a fixed code and never an address, a token or an id. */
function log(code: string, reason?: string) {
  console.error(JSON.stringify({ event: 'teacher-subscription-cancel', code, ...(reason ? { reason } : {}) }));
}

/**
 * Tell the owner about one recorded cancellation, and mark it as reported
 * only when the mail service accepted the mail. Never throws.
 */
export async function notifyOwnerOfCancel(
  request: Request, notice: TeacherCancelNotice, deps: CancelDependencies = {},
): Promise<boolean> {
  let accepted = false;
  try {
    accepted = deps.sendNotice ? await deps.sendNotice(notice) === true : false;
  } catch { /* Not accepted. */ }
  if (!accepted) {
    log('OWNER_MAIL_FAILED');
    return false;
  }
  // The mark only stops the retry. If it cannot be written, the next visit
  // sends the same mail with the same idempotency key, which is not a second mail.
  const marked = await callTeacherAccessRpc(request, 'cancel_notified', deps.access);
  if (!marked.ok) log('OWNER_NOTICE_MARK_FAILED', marked.reason);
  else if (typeof marked.value.cancelNotifiedAt !== 'string') log('OWNER_NOTICE_MARK_FAILED', 'answer-shape');
  return true;
}

/** Run the notice without holding the response where the host can keep it alive. */
async function schedule(job: Promise<unknown>, waitUntil?: (job: Promise<unknown>) => void) {
  if (waitUntil) {
    try { waitUntil(job); return; } catch { /* Some adapters expose an inactive context. */ }
  }
  await job;
}

/** The notice for a paid-access result, or null when there is nothing left to report. */
function pendingNotice(access: PaidTeacherAccess): TeacherCancelNotice | null {
  if (access.entitlement !== 'paid' || access.plan !== 'monthly' || !access.paidUntil ||
      !access.cancelRequestedAt || access.cancelNotifiedAt) return null;
  return { email: access.email, paidUntil: access.paidUntil, cancelRequestedAt: access.cancelRequestedAt };
}

/**
 * The retry. The subscription page calls it on every visit: while a
 * cancellation is recorded and the owner was not yet told, the notice is
 * sent again. Does nothing in every other case, and never throws.
 */
export async function retryCancelNotice(request: Request, access: PaidTeacherAccess, deps: CancelDependencies = {}): Promise<void> {
  const notice = pendingNotice(access);
  if (!notice) return;
  try {
    await schedule(notifyOwnerOfCancel(request, notice, deps), deps.waitUntil);
  } catch { /* The page is served either way; the next visit tries again. */ }
}

/** POST /api/teacherSubscriptionCancel. */
export async function handleTeacherSubscriptionCancel(request: Request, deps: CancelDependencies = {}): Promise<Response> {
  // Same order as the other teacher mutations: the paid account first, then
  // the same-origin rule, then the JSON content type.
  const access = await requirePaidTeacher(request, deps.access);
  if (!access.ok) {
    if (access.status === 402) return refuse(402, access.code, CANCEL_MESSAGES.NO_ACTIVE_SUBSCRIPTION);
    if (access.status === 503) return refuse(503, access.code, CANCEL_MESSAGES.ACCESS_UNAVAILABLE);
    return refuse(access.status, access.code, CANCEL_MESSAGES.SIGN_IN_REQUIRED);
  }
  if (request.method !== 'POST') return refuse(405, 'METHOD_NOT_ALLOWED', CANCEL_MESSAGES.INVALID_REQUEST);
  if (!sameOriginTeacherMutation(request)) return refuse(403, 'ORIGIN_NOT_ALLOWED', CANCEL_MESSAGES.INVALID_REQUEST);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return refuse(415, 'INVALID_REQUEST', CANCEL_MESSAGES.INVALID_REQUEST);
  // The page sends this only from its confirmation step.
  let confirmed = false;
  try {
    const text = await request.text();
    if (text.length <= MAX_BODY_CHARS) confirmed = (JSON.parse(text) as { confirm?: unknown } | null)?.confirm === true;
  } catch { /* Not confirmed. */ }
  if (!confirmed) return refuse(400, 'INVALID_REQUEST', CANCEL_MESSAGES.INVALID_REQUEST);

  if (access.entitlement === 'owner') return refuse(409, 'OWNER_ACCOUNT', CANCEL_MESSAGES.OWNER_ACCOUNT);
  if (access.plan !== 'monthly') return refuse(409, 'YEARLY_NOT_RENEWING', CANCEL_MESSAGES.YEARLY_NOT_RENEWING);

  const answer = await callTeacherAccessRpc(request, 'cancel', deps.access);
  if (!answer.ok) {
    // 404 is what the REST API answers for a function that does not exist:
    // this code is live before the cancellation migration is applied.
    const missing = answer.reason === 'http-404';
    log(missing ? 'CANCEL_NOT_AVAILABLE' : 'CANCEL_FAILED', answer.reason);
    return missing
      ? refuse(503, 'CANCEL_NOT_AVAILABLE', CANCEL_MESSAGES.CANCEL_NOT_AVAILABLE)
      : refuse(503, 'CANCEL_FAILED', CANCEL_MESSAGES.CANCEL_FAILED);
  }
  const now = (deps.access?.now ?? Date.now)();
  const status = readPaidStatus(answer.value, now);
  if (answer.value.cancelled === false && status.kind !== 'unclear') {
    return refuse(409, 'ALREADY_ENDED', CANCEL_MESSAGES.ALREADY_ENDED);
  }
  // Only an explicit confirmation of a running monthly period counts.
  if (answer.value.cancelled !== true || status.kind !== 'paid' || status.plan !== 'monthly' || !status.cancelRequestedAt) {
    log('CANCEL_FAILED', 'answer-shape');
    return refuse(503, 'CANCEL_FAILED', CANCEL_MESSAGES.CANCEL_FAILED);
  }

  const view = describeSubscription({ entitlement: 'paid', plan: status.plan, paidUntil: status.paidUntil,
    periodStart: status.periodStart, cancelRequestedAt: status.cancelRequestedAt }, now);
  if (!status.cancelNotifiedAt) {
    await schedule(notifyOwnerOfCancel(request, {
      email: access.email, paidUntil: status.paidUntil, cancelRequestedAt: status.cancelRequestedAt,
    }, deps), deps.waitUntil);
  }
  return reply(200, { ok: true, cancelled: true, paidUntil: status.paidUntil, message: view?.line ?? '' });
}
