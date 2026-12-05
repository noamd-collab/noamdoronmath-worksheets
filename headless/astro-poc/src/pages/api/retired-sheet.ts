/**
 * Where a retired junior-high sheet now lives.
 *
 * Wix serves the static worksheet viewer before the worker, so the 301 in
 * src/worker/retiredJuniorEdge.ts never runs for /worksheet-viewer-noam.html
 * (checked live on 1 Dec 2026: an old grade-7 link still opened the old sheet).
 * The viewer asks here instead (public/noam-catalog-migration.js) and moves to
 * the topic page. Same map as the server redirect; public data only.
 */
import type { APIRoute } from 'astro';
import { retiredJuniorWorksheetTarget } from '../../lib/retiredJuniorWorksheets';

export const prerender = false;

export const GET: APIRoute = ({ url }) => {
  const target = retiredJuniorWorksheetTarget(url.searchParams.get('pdf')) ?? null;
  return new Response(JSON.stringify({ target }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
};
