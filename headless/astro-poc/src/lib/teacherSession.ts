import type { AstroCookies } from 'astro';
import { TEACHER_SESSION_COOKIE, TEACHER_PRIVATE_HEADERS, TEACHER_SESSION_COOKIE_OPTIONS, sanitizeSiteAccountReturnTo, sanitizeTeacherReturnTo, teacherAccessFailure, teacherSessionToken, verifyGoogleTeacherToken, type TeacherAccessResult } from './teacherAccess';
import { resolveNativeSvgPublicOrigin } from './nativeSvgResponse';

export const TEACHER_RETURN_COOKIE = '__Host-noam_teacher_return';

export function signedInAccount(access: Extract<TeacherAccessResult, { ok: true }>) {
  return { status: 'signed-in', email: access.email, displayName: access.displayName ?? access.email };
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...TEACHER_PRIVATE_HEADERS, 'content-type': 'application/json; charset=utf-8' },
});

function teacherMutationOrigin(request: Request, development: boolean): string | undefined {
  const origin = request.headers.get('origin');
  const site = request.headers.get('sec-fetch-site');
  if (!origin || (site && site !== 'same-origin')) return;

  if (development) {
    const direct = new URL(request.url);
    if (['localhost', '127.0.0.1', '[::1]'].includes(direct.hostname)) {
      // The local callback must use the browser's direct loopback port.
      const forwarded = Array.from(request.headers.keys()).some(name =>
        name === 'forwarded' || /^x-(?:wix-)?forwarded(?:-|$)/.test(name));
      if (forwarded || request.headers.get('host') !== direct.host ||
          (direct.protocol !== 'http:' && direct.protocol !== 'https:') || direct.username || direct.password) return;
      return origin === direct.origin ? direct.origin : undefined;
    }
  }

  const publicOrigin = resolveNativeSvgPublicOrigin(request.url, request.headers.get('x-wix-forwarded-url'));
  return origin === publicOrigin ? publicOrigin : undefined;
}

/** A cross-origin site may neither establish nor replace this browser's session. */
export function sameOriginTeacherMutation(request: Request, development = false): boolean {
  return teacherMutationOrigin(request, development) !== undefined;
}

export function clearTeacherSession(cookies: AstroCookies): void {
  cookies.delete(TEACHER_SESSION_COOKIE, TEACHER_SESSION_COOKIE_OPTIONS);
  cookies.delete(TEACHER_RETURN_COOKIE, TEACHER_SESSION_COOKIE_OPTIONS);
}

// Compare credentials only for cookie cleanup and refreshing existing HTML.
// A subject decoded here never grants access. Only Auth verifies a token.
function sessionSubject(token: string | null): string | undefined {
  if (!token) return;
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.sub === 'string' ? payload.sub : undefined;
  } catch { return; }
}

export async function createTeacherSession(request: Request, cookies: AstroCookies, development = false): Promise<Response> {
  const origin = teacherMutationOrigin(request, development);
  if (!origin) return json({ code: 'ORIGIN_NOT_ALLOWED' }, 403);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return json({ code: 'INVALID_REQUEST' }, 415);
  if (Number(request.headers.get('content-length') || 0) > 16000) return json({ code: 'INVALID_REQUEST' }, 413);
  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 16000) return json({ code: 'INVALID_REQUEST' }, 413);
    body = JSON.parse(text);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ code: 'INVALID_REQUEST' }, 400);
  } catch { return json({ code: 'INVALID_REQUEST' }, 400); }
  // Wix rejects DELETE before the route runs. Keep logout on its supported
  // JSON POST path, under the same origin and request validation as sign-in.
  if (body.action === 'logout') {
    clearTeacherSession(cookies);
    return json({ ok: true });
  }
  if (body.action === 'expired') {
    // A cross-tab SDK sign-out must not discard a new chooser's return path.
    cookies.delete(TEACHER_SESSION_COOKIE, TEACHER_SESSION_COOKIE_OPTIONS);
    return json({ ok: true });
  }
  if (body.action === 'start') {
    clearTeacherSession(cookies);
    const destination = body.siteAccount === true ? 'site:' + sanitizeSiteAccountReturnTo(body.returnTo) : sanitizeTeacherReturnTo(body.returnTo);
    cookies.set(TEACHER_RETURN_COOKIE, destination, {
      ...TEACHER_SESSION_COOKIE_OPTIONS, maxAge: 600,
    });
    // A dedicated SSR route avoids static learning.html shadowing the callback.
    return json({ redirectTo: new URL('/teachers/login', origin).href });
  }
  const token = typeof body.accessToken === 'string' ? body.accessToken : '';
  const previousToken = teacherSessionToken(request);
  const access = await verifyGoogleTeacherToken(token);
  if (!access.ok) {
    if (body.action === 'identity' || body.action === 'refresh') {
      // An Auth outage is not a sign-out. Keep an existing account's cookie,
      // including when its own freshly rotated token could not be verified.
      // Never leave a different browser identity attached to the old cookie.
      const sameIdentity = previousToken === token || (!!sessionSubject(token) && sessionSubject(token) === sessionSubject(previousToken));
      if (access.status !== 503 || !sameIdentity) cookies.delete(TEACHER_SESSION_COOKIE, TEACHER_SESSION_COOKIE_OPTIONS);
    } else clearTeacherSession(cookies);
    return teacherAccessFailure(access);
  }
  const identityChanged = !!previousToken && previousToken !== token && sessionSubject(previousToken) !== access.userId;
  const changed = identityChanged ? { identityChanged: true } : {};
  const stored = cookies.get(TEACHER_RETURN_COOKIE)?.value;
  const siteAccount = stored?.startsWith('site:') === true;
  const returnTo = siteAccount ? sanitizeSiteAccountReturnTo(stored!.slice(5)) : sanitizeTeacherReturnTo(stored || body.returnTo);
  cookies.set(TEACHER_SESSION_COOKIE, token, {
    ...TEACHER_SESSION_COOKIE_OPTIONS,
    expires: new Date(access.expiresAt * 1000),
    maxAge: Math.max(0, Math.floor(access.expiresAt - Date.now() / 1000)),
  });
  // A header read must never consume the OAuth checkout/game destination.
  if (body.action === 'refresh') return json({ ok: true, ...changed });
  if (body.action === 'identity') return json({ ...signedInAccount(access), ...changed });
  cookies.delete(TEACHER_RETURN_COOKIE, TEACHER_SESSION_COOKIE_OPTIONS);
  return json({ ok: true, returnTo, ...changed, ...(siteAccount ? { siteAccount: true } : {}) });
}
