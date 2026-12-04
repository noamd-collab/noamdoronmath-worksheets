import type { APIRoute } from 'astro';
import { findEngineGame } from '../../../lib/eliyahuGames';
import { hasSpec, renderGameDocument } from '../../../lib/eliyahuGameDocument';
import { teacherGameFile } from '../../../lib/teacherGameFile';
import { TEACHER_PRIVATE_HEADERS } from '../../../lib/teacherAccess';

export const prerender = false;
export const GET: APIRoute = async ({ params, request, locals }) => {
  const game = params.slug ? findEngineGame(params.slug) : undefined;
  if (!game || !hasSpec(game.slug)) return new Response('Not found', { status: 404 });
  const script = await teacherGameFile(game.slug, request, locals.openTeacherFile, import.meta.env.DEV);
  if (!script.ok) return script;
  return new Response(renderGameDocument(game, await script.text()), {
    headers: { ...TEACHER_PRIVATE_HEADERS, 'Content-Type': 'text/html; charset=utf-8' },
  });
};
