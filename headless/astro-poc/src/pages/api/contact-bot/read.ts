import type { APIRoute } from 'astro';
import { contactBotRequest } from '../../../lib/contactBotRuntime';

export const prerender = false;
export const POST: APIRoute = ({ request }) => contactBotRequest('read', request);
