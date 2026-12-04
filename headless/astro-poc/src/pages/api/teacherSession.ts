import type { APIRoute } from 'astro';
import { createTeacherSession, clearTeacherSession, sameOriginTeacherMutation } from '../../lib/teacherSession';
import { TEACHER_PRIVATE_HEADERS, requireGoogleTeacher, teacherAccessFailure } from '../../lib/teacherAccess';
export const prerender = false;
export const GET: APIRoute = async ({ request }) => {
  const access = await requireGoogleTeacher(request);
  if (!access.ok && access.status !== 401) return teacherAccessFailure(access);
  return Response.json(access.ok ? { status: 'signed-in', email: access.email } : { status: 'signed-out', email: '' },
    { headers: TEACHER_PRIVATE_HEADERS });
};
export const POST: APIRoute = ({ request, cookies }) => createTeacherSession(request, cookies, import.meta.env?.DEV);
export const DELETE: APIRoute = ({ request, cookies }) => {
  if (!sameOriginTeacherMutation(request, import.meta.env?.DEV)) return new Response(null, { status: 403, headers: TEACHER_PRIVATE_HEADERS });
  clearTeacherSession(cookies);
  return new Response(null, { status: 204, headers: TEACHER_PRIVATE_HEADERS });
};
