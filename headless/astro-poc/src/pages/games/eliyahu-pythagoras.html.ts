import type { APIRoute } from 'astro';
import { PYTHAGORAS_GAME_PLAY_PATH } from '../../lib/pythagorasGame';
import { TEACHER_PRIVATE_HEADERS } from '../../lib/teacherAccess';

export const prerender = false;
export const GET: APIRoute = () => new Response(null, {
  status: 307, headers: { ...TEACHER_PRIVATE_HEADERS, Location: PYTHAGORAS_GAME_PLAY_PATH },
});
