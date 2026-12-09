/** AI webinar strip, Wednesday 23 Dec 2026, 20:30 Israel. Hides at 21:15. */
export const WEBINAR_REGISTER_URL = 'https://docs.google.com/forms/d/e/1FAIpQLScRWIxicTIaUHAX70vbe3rgO374O3MBzvaWk0Q-nqFwhsymdw/viewform';
export const WEBINAR_HIDE_AFTER = '2026-12-23T21:15:00+02:00';
export const WEBINAR_HIDE_AFTER_MS = Date.parse(WEBINAR_HIDE_AFTER);
export const WEBINAR_DISMISS_KEY = 'webinar-2026-12-23-dismissed';
export const WEBINAR_DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** Layout switches below 700px. 699.98 matches the snippet media query. */
export const WEBINAR_MOBILE_MAX_PX = 699.98;

export type WebinarSurface = 'home' | 'teachers' | 'login';

/** The strip leaves the page once the session's hide instant has passed. */
export function webinarExpired(now = Date.now()): boolean {
  return Number.isFinite(WEBINAR_HIDE_AFTER_MS) && now >= WEBINAR_HIDE_AFTER_MS;
}

/** True while a stored dismiss timestamp is still inside the 7-day window. */
export function webinarDismissActive(stored: string | null | undefined, now = Date.now()): boolean {
  if (stored == null || stored === '') return false;
  const ts = Number.parseInt(stored, 10);
  if (!Number.isFinite(ts)) return false;
  return now - ts <= WEBINAR_DISMISS_TTL_MS;
}

/**
 * Server and layout rule. Dismissal is client-only (localStorage) and is applied
 * by the banner script. Mobile shows the strip only on the homepage and the login page.
 */
export function webinarVisibleOnSurface(
  surface: WebinarSurface,
  viewportWidth: number,
  now = Date.now(),
): boolean {
  if (webinarExpired(now)) return false;
  if (surface === 'teachers' && viewportWidth <= WEBINAR_MOBILE_MAX_PX) return false;
  return surface === 'home' || surface === 'teachers' || surface === 'login';
}
