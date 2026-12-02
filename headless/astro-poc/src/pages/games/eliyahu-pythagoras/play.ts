import type { APIRoute } from 'astro';
import { teacherGameFile } from '../../../lib/teacherGameFile';

export const prerender = false;
export const GET: APIRoute = ({ request, locals }) =>
  teacherGameFile('eliyahu-pythagoras', request, locals.openTeacherFile, import.meta.env.DEV);
