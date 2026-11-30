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
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await (options.fetch ?? globalThis.fetch)(
      config.supabaseUrl + '/rest/v1/rpc/' + (options.bind ? 'noam_teacher_access_bind' : 'noam_teacher_access_status'), {
        method: 'POST',
        headers: {
          apikey: config.supabaseAnonKey, Authorization: 'Bearer ' + token,
          Accept: 'application/json', 'Content-Type': 'application/json',
        },
        body: '{}', redirect: 'error', credentials: 'omit', cache: 'no-store', signal: controller.signal,
      });
    if (response.status === 401) return required();
    if (!response.ok) return unavailable();
    const text = await response.text();
    if (text.length > MAX_STATUS_CHARS) return unavailable();
    const status: unknown = JSON.parse(text);
    if (status === null || typeof status !== 'object' || Array.isArray(status)) return unavailable();
    const { active, plan, expiresAt } = status as Record<string, unknown>;
    if (active === false) return unpaid();
    if (active !== true || (plan !== 'monthly' && plan !== 'yearly') || typeof expiresAt !== 'string') return unavailable();
    const until = Date.parse(expiresAt);
    const now = (options.now ?? Date.now)();
    if (!Number.isFinite(until) || !Number.isFinite(now)) return unavailable();
    if (until <= now) return unpaid();
    return { ...access, entitlement: 'paid', plan, paidUntil: new Date(until).toISOString() };
  } catch {
    return unavailable();
  } finally {
    clearTimeout(timer);
  }
}

/** Page redirect: a signed-in teacher without paid access goes to the purchase
 * page; every other failure keeps the earlier behaviour and returns to sign-in. */
export function paidTeacherPageRedirect(failure: TeacherAccessFailure, loginPath: string): Response {
  return new Response(null, {
    status: 303,
    headers: { ...TEACHER_PRIVATE_HEADERS, location: failure.status === 402 ? TEACHER_PURCHASE_PATH : loginPath },
  });
}
