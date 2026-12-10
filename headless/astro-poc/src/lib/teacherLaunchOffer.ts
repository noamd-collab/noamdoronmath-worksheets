// The December 2026 launch offer, in Israeli civil dates. Noam cancelled it on
// 4 Dec 2026 («תבטל את מבצע דצמבר»), so it ends at the start of that day.
const TEACHER_LAUNCH_START_MS = Date.parse('2026-12-01T00:00:00+02:00');
export const TEACHER_LAUNCH_END_MS = Date.parse('2026-12-04T00:00:00+02:00');

export function isTeacherLaunchOfferActive(now = Date.now()): boolean {
  return now >= TEACHER_LAUNCH_START_MS && now < TEACHER_LAUNCH_END_MS;
}
