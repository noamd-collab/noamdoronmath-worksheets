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

export type PaidTeacherAccess = Extract<TeacherAccessResult, { ok: true }> & {
  /** The permanent owner account, or an active paid period. */
  entitlement: 'owner' | 'paid';
  plan: 'monthly' | 'yearly' | null;
  /** ISO time at which the paid period ends. Null for the owner. */
  paidUntil: string | null;
};
export type PaidTeacherResult = PaidTeacherAccess | TeacherAccessFailure;

export interface PaidTeacherOptions extends TeacherAccessOptions {
  /** Attach a paid row that still has no account to this Google account.
   * Pages bind; APIs only read. Either call returns the same status. */
  bind?: boolean;
}

const ENTITLEMENT_TIMEOUT_MS = 5000;
const MAX_STATUS_CHARS = 2048;
/** One line per failed lookup, with a reason and never a token, address or id. */
function lookupFailed(reason: string): TeacherAccessFailure {
  console.error(JSON.stringify({ event: 'teacher-paid-access', code: 'LOOKUP_FAILED', reason }));
  return unavailable();
}
const required = (): TeacherAccessFailure => ({ ok: false, status: 401, code: 'TEACHER_SIGN_IN_REQUIRED' });
const unpaid = (): TeacherAccessFailure => ({ ok: false, status: 402, code: 'TEACHER_PAYMENT_REQUIRED' });
const unavailable = (): TeacherAccessFailure => ({ ok: false, status: 503, code: 'TEACHER_AUTH_UNAVAILABLE' });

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
  const config = options.config ?? TEACHER_ACCESS_CONFIG;
  if (access.userId === config.ownerUserId) {
    return { ...access, entitlement: 'owner', plan: null, paidUntil: null };
  }
  const token = teacherSessionToken(request);
  if (!token) return required();
  const timeout = Number.isFinite(options.timeoutMs)
    ? Math.max(1, Math.min(ENTITLEMENT_TIMEOUT_MS, options.timeoutMs!)) : ENTITLEMENT_TIMEOUT_MS;
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const lookup = async (): Promise<PaidTeacherResult> => {
    const response = await (options.fetch ?? globalThis.fetch)(
      config.supabaseUrl + '/rest/v1/rpc/' + (options.bind ? 'noam_teacher_access_bind' : 'noam_teacher_access_status'), {
        method: 'POST',
        headers: {
          apikey: config.supabaseAnonKey, Authorization: 'Bearer ' + token,
          Accept: 'application/json', 'Content-Type': 'application/json',
        },
        body: '{}', redirect: 'error', credentials: 'omit', cache: 'no-store', signal: controller.signal,
      });
    // Auth accepted this session a moment ago. If the database now refuses
    // it, sending the teacher back to sign-in would loop (sign-in succeeds,
    // the lookup refuses again), so every refusal is "unavailable".
    if (!response.ok) return lookupFailed('http-' + response.status);
    const text = await response.text();
    if (text.length > MAX_STATUS_CHARS) return lookupFailed('answer-too-long');
    let status: unknown;
    try { status = JSON.parse(text); } catch { return lookupFailed('answer-not-json'); }
    if (status === null || typeof status !== 'object' || Array.isArray(status)) return lookupFailed('answer-shape');
    const { active, plan, expiresAt } = status as Record<string, unknown>;
    if (active === false) return unpaid();
    if (active !== true || (plan !== 'monthly' && plan !== 'yearly') || typeof expiresAt !== 'string') return lookupFailed('answer-shape');
    const until = Date.parse(expiresAt);
    const now = (options.now ?? Date.now)();
    if (!Number.isFinite(until) || !Number.isFinite(now)) return lookupFailed('answer-shape');
    if (until <= now) return unpaid();
    return { ...access, entitlement: 'paid', plan, paidUntil: new Date(until).toISOString() };
  };
  try {
    // The race bounds the whole lookup, headers and body alike; aborting the
    // request alone is not guaranteed to end a stalled body read.
    return await Promise.race([
      lookup(),
      new Promise<TeacherAccessFailure>((resolve) => {
        timer = setTimeout(() => { controller.abort(); resolve(lookupFailed('timeout')); }, timeout);
      }),
    ]);
  } catch {
    return lookupFailed('network');
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    controller.abort();
  }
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
