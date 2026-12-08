import { SITE_TOOLS_FREE } from './siteAccess';
import { TEACHER_ACCESS_CONFIG } from './teacherAccessConfig';
import {
  TEACHER_PRIVATE_HEADERS,
  requireGoogleTeacher,
  teacherSessionToken,
  type TeacherAccessFailure,
  type TeacherAccessOptions,
  type TeacherAccessResult,
} from './teacherAccess';

/** Where a signed-in teacher without paid access is sent. */
export const TEACHER_PURCHASE_PATH = '/payment';

type GoogleTeacher = Extract<TeacherAccessResult, { ok: true }>;

export type PaidTeacherAccess = GoogleTeacher & {
  /** The permanent owner account, or an active paid period. */
  entitlement: 'owner' | 'paid';
  plan: 'monthly' | 'yearly' | null;
  /** ISO time at which the paid period ends. Null for the owner. */
  paidUntil: string | null;
  /** ISO time of the charge that opened the period. Null for the owner, and
   * while the database does not report it yet. */
  periodStart: string | null;
  /** ISO time the teacher asked to stop the monthly renewal, or null. */
  cancelRequestedAt: string | null;
  /** ISO time the mail service accepted the notice of that cancellation to the owner, or null. */
  cancelNotifiedAt: string | null;
  /**
   * True while a monthly standing order of this account still renews, whichever
   * period is the one reported above (a yearly period can outlive the monthly
   * one). Null while the database does not report it.
   */
  renewing: boolean | null;
  /**
   * A recorded cancellation the owner was not told about yet, or null when
   * there is none. Undefined while the database does not report it.
   */
  pendingCancelNotice: PendingCancelNotice | null | undefined;
};
/** The end of the cancelled monthly period and when its cancellation was asked, as ISO times. */
export type PendingCancelNotice = { paidUntil: string; cancelRequestedAt: string };
export type PaidTeacherResult = PaidTeacherAccess | TeacherAccessFailure;

export interface PaidTeacherOptions extends TeacherAccessOptions {
  /** Attach a paid row that still has no account to this Google account.
   * Pages bind; APIs only read. Either call returns the same status. */
  bind?: boolean;
  /** Require an active paid period even for the site's owner. */
  requireSubscription?: boolean;
}

/** The database functions a teacher's own session may call. */
export type TeacherAccessRpc = 'status' | 'bind' | 'cancel' | 'cancel_notified';
export type TeacherAccessRpcAnswer =
  | { ok: true; value: Record<string, unknown> }
  /** `reason` is safe to log: a fixed word or an HTTP status, never a token, address or id. */
  | { ok: false; reason: string };

/** What a status answer says, once every field has been checked. */
export type PaidStatus =
  | { kind: 'unpaid' }
  | { kind: 'paid'; plan: 'monthly' | 'yearly'; paidUntil: string;
      periodStart: string | null; cancelRequestedAt: string | null; cancelNotifiedAt: string | null;
      renewing: boolean | null; pendingCancelNotice: PendingCancelNotice | null | undefined }
  | { kind: 'unclear' };

const ENTITLEMENT_TIMEOUT_MS = 5000;
const MAX_STATUS_CHARS = 2048;
/** One line per failed lookup, with a reason and never a token, address or id. */
function lookupFailed(reason: string): TeacherAccessFailure {
  console.error(JSON.stringify({ event: 'teacher-paid-access', code: 'LOOKUP_FAILED', reason }));
  return unavailable();
}
const required = (): TeacherAccessFailure => ({ ok: false, status: 401, code: 'TEACHER_SIGN_IN_REQUIRED' });
const unpaid = (): TeacherAccessFailure => ({ ok: false, status: 402, code: 'TEACHER_PAYMENT_REQUIRED' });
/** Signed in, and the tools are free: no plan, no charge, and no standing order. */
function complimentaryAccess(access: GoogleTeacher): PaidTeacherAccess {
  return {
    ...access, entitlement: 'paid', plan: null, paidUntil: null, periodStart: null,
    cancelRequestedAt: null, cancelNotifiedAt: null, renewing: false, pendingCancelNotice: null,
  };
}
const unavailable = (): TeacherAccessFailure => ({ ok: false, status: 503, code: 'TEACHER_AUTH_UNAVAILABLE' });

/**
 * One call to a noam_teacher_access_* function with the teacher's own
 * session. The request carries nothing but that session, so a browser can
 * neither claim a payment nor act on another account's rows.
 *
 * Only a JSON object read in full within the time limit is an answer. A
 * refusal, a missing function, a timeout, a network error and an oversized or
 * malformed body are all `ok: false`; the caller decides what that denies.
 */
export async function callTeacherAccessRpc(
  request: Request, rpc: TeacherAccessRpc, options: TeacherAccessOptions = {},
): Promise<TeacherAccessRpcAnswer> {
  const token = teacherSessionToken(request);
  if (!token) return { ok: false, reason: 'no-session' };
  const config = options.config ?? TEACHER_ACCESS_CONFIG;
  const timeout = Number.isFinite(options.timeoutMs)
    ? Math.max(1, Math.min(ENTITLEMENT_TIMEOUT_MS, options.timeoutMs!)) : ENTITLEMENT_TIMEOUT_MS;
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const call = async (): Promise<TeacherAccessRpcAnswer> => {
    const response = await (options.fetch ?? globalThis.fetch)(
      config.supabaseUrl + '/rest/v1/rpc/noam_teacher_access_' + rpc, {
        method: 'POST',
        headers: {
          apikey: config.supabaseAnonKey, Authorization: 'Bearer ' + token,
          Accept: 'application/json', 'Content-Type': 'application/json',
        },
        body: '{}', redirect: 'error', credentials: 'omit', cache: 'no-store', signal: controller.signal,
      });
    if (!response.ok) return { ok: false, reason: 'http-' + response.status };
    const text = await response.text();
    if (text.length > MAX_STATUS_CHARS) return { ok: false, reason: 'answer-too-long' };
    let value: unknown;
    try { value = JSON.parse(text); } catch { return { ok: false, reason: 'answer-not-json' }; }
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return { ok: false, reason: 'answer-shape' };
    return { ok: true, value: value as Record<string, unknown> };
  };
  try {
    // The race bounds the whole call, headers and body alike; aborting the
    // request alone is not guaranteed to end a stalled body read.
    return await Promise.race([
      call(),
      new Promise<TeacherAccessRpcAnswer>((resolve) => {
        timer = setTimeout(() => { controller.abort(); resolve({ ok: false, reason: 'timeout' }); }, timeout);
      }),
    ]);
  } catch {
    return { ok: false, reason: 'network' };
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    controller.abort();
  }
}

/** An optional time: absent or null is "not reported", a readable string is
 * that instant, and anything else makes the whole answer unclear. */
function optionalTime(value: unknown): string | null | undefined {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') return undefined;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : undefined;
}

/** A value of the wrong kind in an optional key: the whole answer is unclear. */
const UNCLEAR = Symbol('unclear');

/** `renewing`: absent or null is "not reported", a boolean is the answer. */
function optionalFlag(value: unknown): boolean | null | typeof UNCLEAR {
  if (value === undefined || value === null) return null;
  return typeof value === 'boolean' ? value : UNCLEAR;
}

/** `pendingCancelNotice`: absent is "not reported", null is "none", and an
 * object must carry two readable times. */
function optionalPendingNotice(value: unknown): PendingCancelNotice | null | undefined | typeof UNCLEAR {
  if (value === undefined || value === null) return value;
  if (typeof value !== 'object' || Array.isArray(value)) return UNCLEAR;
  const { expiresAt, cancelRequestedAt } = value as Record<string, unknown>;
  const paidUntil = optionalTime(expiresAt);
  const requested = optionalTime(cancelRequestedAt);
  return paidUntil && requested ? { paidUntil, cancelRequestedAt: requested } : UNCLEAR;
}

/**
 * Reads one status answer. Paid means an explicit `active: true`, a known
 * plan and an end that is still ahead of the site's own clock. startsAt,
 * cancelRequestedAt, cancelNotifiedAt, renewing and pendingCancelNotice
 * arrive only after the cancellation migration is applied, so their absence
 * is not an error; a value of the wrong kind is.
 */
export function readPaidStatus(status: Record<string, unknown>, now: number): PaidStatus {
  const { active, plan, expiresAt } = status;
  if (active === false) return { kind: 'unpaid' };
  if (active !== true || (plan !== 'monthly' && plan !== 'yearly') || typeof expiresAt !== 'string') return { kind: 'unclear' };
  const until = Date.parse(expiresAt);
  if (!Number.isFinite(until) || !Number.isFinite(now)) return { kind: 'unclear' };
  const periodStart = optionalTime(status.startsAt);
  const cancelRequestedAt = optionalTime(status.cancelRequestedAt);
  const cancelNotifiedAt = optionalTime(status.cancelNotifiedAt);
  if (periodStart === undefined || cancelRequestedAt === undefined || cancelNotifiedAt === undefined) return { kind: 'unclear' };
  const renewing = optionalFlag(status.renewing);
  const pendingCancelNotice = optionalPendingNotice(status.pendingCancelNotice);
  if (renewing === UNCLEAR || pendingCancelNotice === UNCLEAR) return { kind: 'unclear' };
  if (until <= now) return { kind: 'unpaid' };
  return { kind: 'paid', plan, paidUntil: new Date(until).toISOString(), periodStart, cancelRequestedAt, cancelNotifiedAt,
    renewing, pendingCancelNotice };
}

/**
 * The paid-access answer for a Google identity that Auth has already
 * verified. requirePaidTeacher is this after requireGoogleTeacher; the
 * purchase page calls it directly so Auth is asked once per request.
 */
export async function paidAccessFor(
  request: Request, access: GoogleTeacher, options: PaidTeacherOptions = {},
): Promise<PaidTeacherResult> {
  const config = options.config ?? TEACHER_ACCESS_CONFIG;
  if (!options.requireSubscription && access.userId === config.ownerUserId) {
    return { ...access, entitlement: 'owner', plan: null, paidUntil: null,
      periodStart: null, cancelRequestedAt: null, cancelNotifiedAt: null, renewing: false, pendingCancelNotice: null };
  }
  const answer = await callTeacherAccessRpc(request, options.bind ? 'bind' : 'status', options);
  if (!answer.ok) {
    if (answer.reason === 'no-session') return required();
    // Auth accepted this session a moment ago. If the database now refuses
    // it, sending the teacher back to sign-in would loop (sign-in succeeds,
    // the lookup refuses again), so every refusal is "unavailable".
    return lookupFailed(answer.reason);
  }
  const status = readPaidStatus(answer.value, (options.now ?? Date.now)());
  if (status.kind === 'unpaid') return SITE_TOOLS_FREE ? complimentaryAccess(access) : unpaid();
  if (status.kind === 'unclear') return lookupFailed('answer-shape');
  const { kind: _kind, ...period } = status;
  return { ...access, entitlement: 'paid', ...period };
}

/**
 * The teacher tools are paid. A verified Google account identifies the
 * teacher; the database decides whether that account holds an active paid
 * period. The answer comes from noam_teacher_access_status / _bind, called
 * with the teacher's own session, so a browser can neither claim a payment
 * nor read another account's status.
 *
 * Anything other than an explicit, unexpired `active: true` denies access:
 * a missing function, a malformed answer, a timeout and a network error all
 * fail closed. No successful answer is cached across requests.
 */
export async function requirePaidTeacher(request: Request, options: PaidTeacherOptions = {}): Promise<PaidTeacherResult> {
  const access = await requireGoogleTeacher(request, options);
  if (!access.ok) return access;
  return paidAccessFor(request, access, options);
}

/**
 * Page answer for a teacher who may not enter. Not signed in, or not a Google
 * account: back to sign-in. Signed in without paid access: the purchase page.
 * Access could not be checked: a plain 503 page and no redirect, because the
 * sign-in page would send a signed-in teacher straight back here in a loop.
 */
export function paidTeacherPageRedirect(failure: TeacherAccessFailure, loginPath: string): Response {
  if (failure.status === 503) {
    return new Response(
      '<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<meta name="robots" content="noindex"><title>אזור המורים אינו זמין כרגע</title></head>' +
      '<body style="font-family:system-ui,sans-serif;max-width:36rem;margin:3rem auto;padding:0 1rem;line-height:1.8">' +
      '<h1>אזור המורים אינו זמין כרגע</h1><p>לא הצלחנו לבדוק את הגישה שלך. אפשר לנסות שוב בעוד כמה דקות.</p>' +
      '<p><a href="/teachers">חזרה לעמוד המורים</a></p></body></html>',
      { status: 503, headers: { ...TEACHER_PRIVATE_HEADERS, 'content-type': 'text/html; charset=utf-8', 'retry-after': '120' } });
  }
  return new Response(null, {
    status: 303,
    headers: { ...TEACHER_PRIVATE_HEADERS, location: failure.status === 402 ? TEACHER_PURCHASE_PATH : loginPath },
  });
}
