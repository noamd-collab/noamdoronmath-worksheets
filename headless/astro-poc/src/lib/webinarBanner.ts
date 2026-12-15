/** AI webinar strip, Wednesday 23 Dec 2026, 20:15 Israel. Hides at 21:15. */
export const WEBINAR_REGISTER_URL = 'https://docs.google.com/forms/d/e/1FAIpQLScRWIxicTIaUHAX70vbe3rgO374O3MBzvaWk0Q-nqFwhsymdw/viewform';
/** Wednesday 23 Dec 2026, 20:15 Israel (UTC+2) = 18:15Z. */
export const WEBINAR_START = '2026-12-23T20:15:00+02:00';
export const WEBINAR_START_MS = Date.parse(WEBINAR_START);
/** «עכשיו בלייב!» until 21:00 Israel, then the timer leaves. The strip itself stays until 21:15. */
export const WEBINAR_LIVE_UNTIL = '2026-12-23T21:00:00+02:00';
export const WEBINAR_LIVE_UNTIL_MS = Date.parse(WEBINAR_LIVE_UNTIL);
export const WEBINAR_HIDE_AFTER = '2026-12-23T21:15:00+02:00';
export const WEBINAR_HIDE_AFTER_MS = Date.parse(WEBINAR_HIDE_AFTER);
export const WEBINAR_DISMISS_KEY = 'webinar-2026-12-23-dismissed';
export const WEBINAR_DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** Stacked strip below the header's hamburger breakpoint. Width does not hide the strip. */
export const WEBINAR_MOBILE_MAX_PX = 1023.98;

export type WebinarSurface = 'site' | 'home' | 'teachers' | 'login';

/** The strip leaves the page once the session's hide instant has passed. */
export function webinarExpired(now = Date.now()): boolean {
  return Number.isFinite(WEBINAR_HIDE_AFTER_MS) && now >= WEBINAR_HIDE_AFTER_MS;
}

export type WebinarCountdownPhase = 'count' | 'live' | 'hidden';

/** count until 20:15, «עכשיו בלייב!» until 21:00, then the timer is gone. */
export function webinarCountdownPhase(now = Date.now()): WebinarCountdownPhase {
  if (!Number.isFinite(WEBINAR_START_MS) || !Number.isFinite(WEBINAR_LIVE_UNTIL_MS)) return 'hidden';
  if (now >= WEBINAR_LIVE_UNTIL_MS) return 'hidden';
  if (now >= WEBINAR_START_MS) return 'live';
  return 'count';
}

export function webinarCountdownParts(now = Date.now()): { d: number; h: number; m: number; s: number } {
  const remain = Math.max(0, (Number.isFinite(WEBINAR_START_MS) ? WEBINAR_START_MS : now) - now);
  const total = Math.floor(remain / 1000);
  return {
    d: Math.floor(total / 86400),
    h: Math.floor((total % 86400) / 3600),
    m: Math.floor((total % 3600) / 60),
    s: total % 60,
  };
}

/** True while a stored dismiss timestamp is still inside the 7-day window. */
export function webinarDismissActive(stored: string | null | undefined, now = Date.now()): boolean {
  if (stored == null || stored === '') return false;
  const ts = Number.parseInt(stored, 10);
  if (!Number.isFinite(ts)) return false;
  return now - ts <= WEBINAR_DISMISS_TTL_MS;
}

/**
 * The strip sits under the main nav on every public page until the hide instant.
 * Dismissal is client-only (localStorage, 7 days) and is applied by the banner script.
 * Viewport width never hides it.
 */
export function webinarVisibleOnSurface(
  surface: WebinarSurface,
  _viewportWidth: number,
  now = Date.now(),
): boolean {
  if (webinarExpired(now)) return false;
  return surface === 'site' || surface === 'home' || surface === 'teachers' || surface === 'login';
}
