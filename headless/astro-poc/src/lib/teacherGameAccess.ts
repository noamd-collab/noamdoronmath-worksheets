import { TEACHER_PRIVATE_HEADERS } from './teacherAccess';
import { requirePaidTeacher, paidTeacherPageRedirect } from './teacherEntitlement';

const catalog = '/teachers/games';
const gamesPrefix = /^\/(?:teachers\/)?games(?:\/|$)/;

/** Select by both the request and the route Astro actually matched (including
 * normalized paths). A login from an iframe returns to its full game page. */
export function gameEntryFor(pathname: string, routePattern = ''): string | undefined {
  let path = pathname;
  try { path = decodeURIComponent(path); } catch { /* Fall back to the matched route below. */ }
  if (!gamesPrefix.test(path) && !gamesPrefix.test(routePattern)) return;
  if (path === '/games/eliyahu-pythagoras.html') return '/games/eliyahu-pythagoras';
  const match = /^\/games\/([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/play)?\/?$/.exec(path);
  return match ? '/games/' + match[1] : catalog;
}

export async function withPaidGameAccess(
  request: Request, entry: string, serve: () => Promise<Response>, check = requirePaidTeacher,
): Promise<Response> {
  const access = await check(request, { bind: true, requireSubscription: true });
  if (!access.ok) return paidTeacherPageRedirect(access, '/teachers/login?returnTo=' + encodeURIComponent(entry));
  const response = await serve();
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(TEACHER_PRIVATE_HEADERS)) headers.set(name, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
