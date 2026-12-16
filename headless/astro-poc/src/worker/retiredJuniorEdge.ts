/**
 * Wix's Cloudflare handler serves public HTML and /_files from ASSETS before
 * Astro middleware. Retired sheets are answered here, before ASSETS, with the
 * site's not-found page. Corrected downloads still redirect to their new file.
 */
import { correctedSiteUgdTarget } from '../lib/wixMedia';
import { retiredJuniorRequestTarget } from '../lib/retiredJuniorWorksheets';

/** Request Astro should render when this URL is a retired junior-high sheet. */
export function retiredJuniorGoneRequest(request: Request): Request | null {
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return null;
  }
  if (!retiredJuniorRequestTarget(url.pathname, url.searchParams)) return null;
  const headers = new Headers();
  headers.set('x-noam-retired-sheet', '1');
  headers.set('accept', 'text/html');
  return new Request(new URL('/404', url.origin), { method: 'GET', headers });
}

export function retiredJuniorEdgeResponse(request: Request): Response | null {
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return null;
  }
  if (retiredJuniorRequestTarget(url.pathname, url.searchParams)) return null;
  const target = correctedSiteUgdTarget(url.pathname, url.search);
  if (!target || !target.startsWith('/') || target.startsWith('//')) return null;
  return new Response(null, {
    status: 301,
    headers: {
      Location: target,
      'Cache-Control': 'no-store',
    },
  });
}
