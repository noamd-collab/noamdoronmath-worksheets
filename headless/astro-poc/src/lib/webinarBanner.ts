/** AI webinar strip. No date and no registration link until Noam sets them. */
export const WEBINAR_DISMISS_KEY = 'webinar-soon-dismissed';
export const WEBINAR_DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** Layout switches below 700px. 699.98 matches the snippet media query. */
export const WEBINAR_MOBILE_MAX_PX = 699.98;

export type WebinarSurface = 'home' | 'teachers' | 'login';

/** The strip stays up. Dismissal is the only way it leaves. */
export function webinarExpired(): boolean {
  return false;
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
): boolean {
  if (surface === 'teachers' && viewportWidth <= WEBINAR_MOBILE_MAX_PX) return false;
  return surface === 'home' || surface === 'teachers' || surface === 'login';
}
