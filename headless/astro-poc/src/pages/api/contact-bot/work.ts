import type { APIRoute } from 'astro';
import { contactBotRequest } from '../../../lib/contactBotRuntime';

export const prerender = false;
export const GET: APIRoute = ({ request }) => contactBotRequest('work', request);
export const POST = GET;
