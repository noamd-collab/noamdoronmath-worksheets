/**
 * Subscriber lesson. Access is checked by the paid game middleware.
 * Markup is the shared lesson.html file, with public title, description, and OG.
 */
import type { APIRoute } from 'astro';
import lessonHtml from '../../../public-lesson/lesson.html?raw';
import { TEACHER_PRIVATE_HEADERS } from '../../../lib/teacherAccess';
import { renderPublicLesson } from '../../../lib/publicLesson';

export const prerender = false;

export const GET: APIRoute = ({ url }) => {
  const html = renderPublicLesson(lessonHtml, url.hostname);
  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      ...TEACHER_PRIVATE_HEADERS,
    },
  });
};
