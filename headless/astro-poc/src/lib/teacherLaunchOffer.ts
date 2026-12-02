// December 2026, using Israeli civil dates for the promotion.
const TEACHER_LAUNCH_START_MS = Date.parse('2026-12-01T00:00:00+02:00');
export const TEACHER_LAUNCH_END_MS = Date.parse('2027-01-01T00:00:00+02:00');

export function isTeacherLaunchOfferActive(now = Date.now()): boolean {
  return now >= TEACHER_LAUNCH_START_MS && now < TEACHER_LAUNCH_END_MS;
}
