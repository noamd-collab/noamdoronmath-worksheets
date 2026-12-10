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
import { cancelledSubscriptionLine } from './teacherSubscription';

export type CancelDependencies = {
  /** Sends the notice to the owner. Null or absent while the mail key is not saved. */
  sendNotice?: TeacherCancelNoticeSender | null;
  /** Keeps the notice alive after the response is sent, where the host offers it. */
  waitUntil?: (job: Promise<unknown>) => void;
  /** May shorten, never extend, how long a response waits for the notice on a host without waitUntil. */
  noticeLimitMs?: number;
  /** Test seams for Auth, the database and the clock. */
  access?: PaidTeacherOptions;
};

const MAX_BODY_CHARS = 1000;
/**
 * No response is held on the mail. Where the host can keep work alive after
 * the response, the notice runs there. Where it cannot, the response waits at
 * most this long and then goes out; a notice that did not finish is sent again
 * on the teacher's next visit to the subscription page.
 */
export const NOTICE_LIMIT_MS = { cancel: 7000, pageVisit: 2500 } as const;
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
  /** The monthly plan was cancelled and a yearly period of the same account goes on. */
  CANCELLED_BESIDE_YEARLY: 'המנוי החודשי בוטל. המנוי השנתי שלך נשאר בתוקף.',
  /** The database confirmed the cancellation but its dates could not be read. */
  CANCELLED: 'המנוי החודשי בוטל.',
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
  // sends the same mail with the same idempotency key, which is not a second
  // mail. It is written when the status no longer reports a pending notice;
  // the row the status happens to choose says nothing about it.
  const marked = await callTeacherAccessRpc(request, 'cancel_notified', deps.access);
  if (!marked.ok) log('OWNER_NOTICE_MARK_FAILED', marked.reason);
  else if (marked.value.pendingCancelNotice !== null) log('OWNER_NOTICE_MARK_FAILED', 'answer-shape');
  return true;
}

/**
 * Run the notice without holding the response on it. A host that can keep
 * work alive takes the job and nothing waits. Otherwise the caller waits at
 * most `limitMs`, and the job is left to finish or be dropped by the host.
 */
async function runNotice(job: Promise<unknown>, deps: CancelDependencies, limitMs: number): Promise<void> {
  const settled = job.catch(() => { /* The notice never fails a response. */ });
  if (deps.waitUntil) {
    try { deps.waitUntil(settled); return; } catch { /* Some adapters expose an inactive context. */ }
  }
  const limit = Number.isFinite(deps.noticeLimitMs) ? Math.max(1, Math.min(limitMs, deps.noticeLimitMs!)) : limitMs;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([settled, new Promise<void>((resolve) => { timer = setTimeout(resolve, limit); })]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/** The notice still owed for a paid-access result, or null when there is none. */
function pendingNotice(access: PaidTeacherAccess): TeacherCancelNotice | null {
  if (access.entitlement !== 'paid') return null;
  // The database names the cancelled monthly row itself, whichever period it
  // reports as the account's current one.
  if (access.pendingCancelNotice !== undefined) {
    const pending = access.pendingCancelNotice;
    return pending ? { email: access.email, paidUntil: pending.paidUntil, cancelRequestedAt: pending.cancelRequestedAt } : null;
  }
  // A database that was not migrated reports no such key; all there is to go
  // by is the period it did report.
  if (access.plan !== 'monthly' || !access.paidUntil || !access.cancelRequestedAt || access.cancelNotifiedAt) return null;
  return { email: access.email, paidUntil: access.paidUntil, cancelRequestedAt: access.cancelRequestedAt };
}

/**
 * The retry. The subscription page calls it on every visit: while a
 * cancellation is recorded and the owner was not yet told, the notice is
 * sent again. It does nothing in every other case, never throws, and never
 * holds the page: see NOTICE_LIMIT_MS.
 */
export async function retryCancelNotice(request: Request, access: PaidTeacherAccess, deps: CancelDependencies = {}): Promise<void> {
  const notice = pendingNotice(access);
  if (!notice) return;
  try {
    await runNotice(notifyOwnerOfCancel(request, notice, deps), deps, NOTICE_LIMIT_MS.pageVisit);
  } catch { /* The page is served either way; the next visit tries again. */ }
}

/** An ISO time from the cancellation answer, or null when it is not a readable time. */
function factTime(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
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
  // A declared size above the cap is refused before a byte is read; a body
  // that declared nothing, or less than it sent, is measured after reading.
  if (Number(request.headers.get('content-length') || 0) > MAX_BODY_CHARS) return refuse(413, 'INVALID_REQUEST', CANCEL_MESSAGES.INVALID_REQUEST);
  // The page sends this only from its confirmation step.
  let confirmed = false;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_CHARS) return refuse(413, 'INVALID_REQUEST', CANCEL_MESSAGES.INVALID_REQUEST);
    confirmed = (JSON.parse(text) as { confirm?: unknown } | null)?.confirm === true;
  } catch { /* Not confirmed. */ }
  if (!confirmed) return refuse(400, 'INVALID_REQUEST', CANCEL_MESSAGES.INVALID_REQUEST);

  if (access.entitlement === 'owner') return refuse(409, 'OWNER_ACCOUNT', CANCEL_MESSAGES.OWNER_ACCOUNT);
  // A complimentary account has no plan and no standing order. A yearly plan still
  // asks the database: a monthly order of the same account can outlive it.
  if (access.plan == null) return refuse(409, 'NO_ACTIVE_SUBSCRIPTION', CANCEL_MESSAGES.NO_ACTIVE_SUBSCRIPTION);

  // Every paid account is asked, whatever plan its current period is: the
  // period the status reports can be a yearly one while a monthly standing
  // order of the same account still renews. The database knows which rows
  // there are to cancel, and says what it did.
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
  const { cancelled } = answer.value;
  if (cancelled === false) {
    // Nothing was renewing. A yearly plan never does; any other account's monthly period has ended.
    return access.plan === 'yearly'
      ? refuse(409, 'YEARLY_NOT_RENEWING', CANCEL_MESSAGES.YEARLY_NOT_RENEWING)
      : refuse(409, 'ALREADY_ENDED', CANCEL_MESSAGES.ALREADY_ENDED);
  }
  // Only the database's own explicit word counts as a cancellation.
  if (cancelled !== true) {
    log('CANCEL_FAILED', 'answer-shape');
    return refuse(503, 'CANCEL_FAILED', CANCEL_MESSAGES.CANCEL_FAILED);
  }

  // It is recorded. What is said and mailed from here comes from the rows the
  // cancellation itself returned, never from the period the status chooses.
  const cancelledUntil = factTime(answer.value.cancelledUntil);
  const cancelledAt = factTime(answer.value.cancelledAt);
  if (!cancelledUntil || !cancelledAt) {
    // Recorded, but its dates cannot be read: say so without a date. The
    // status reports the notice as pending, so the next page visit mails it.
    log('CANCEL_FACTS_UNREADABLE');
    return reply(200, { ok: true, cancelled: true, cancelledUntil: null, message: CANCEL_MESSAGES.CANCELLED });
  }
  if (!factTime(answer.value.cancelledNotifiedAt)) {
    await runNotice(notifyOwnerOfCancel(request, { email: access.email, paidUntil: cancelledUntil, cancelRequestedAt: cancelledAt }, deps),
      deps, NOTICE_LIMIT_MS.cancel);
  }
  // The status keys of the same answer only choose the wording: when the
  // account's period is now a yearly one, the access does not end with the
  // cancelled month.
  const status = readPaidStatus(answer.value, (deps.access?.now ?? Date.now)());
  const message = status.kind === 'paid' && status.plan === 'yearly'
    ? CANCEL_MESSAGES.CANCELLED_BESIDE_YEARLY
    : cancelledSubscriptionLine(Date.parse(cancelledUntil));
  return reply(200, { ok: true, cancelled: true, cancelledUntil, message });
}
