import type { APIRoute } from 'astro';
import packs from '../../../generated/teacher-word-figure-packs.json';
import { createWordFigureResponder } from '../../../lib/teacherWordFigure';

export const prerender = false;
const respond = createWordFigureResponder(packs);
export const GET: APIRoute = ({ params, request }) => respond(params.asset, request);
