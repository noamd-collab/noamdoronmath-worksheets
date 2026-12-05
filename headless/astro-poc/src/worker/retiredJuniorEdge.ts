/**
 * Wix's Cloudflare handler serves public HTML and /_files from ASSETS before
 * Astro middleware. Handle retired sheets and replaced downloads before ASSETS.
 */
import { correctedSiteUgdTarget } from '../lib/wixMedia';
import { retiredJuniorRequestTarget } from '../lib/retiredJuniorWorksheets';

export function retiredJuniorEdgeResponse(request: Request): Response | null {
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return null;
  }
  const retired = retiredJuniorRequestTarget(url.pathname, url.searchParams);
  const target = retired ?? correctedSiteUgdTarget(url.pathname, url.search);
  if (!target || !target.startsWith('/') || target.startsWith('//')) return null;
  return new Response(null, {
    status: 301,
    headers: {
      Location: target,
      'Cache-Control': 'no-store',
      ...(retired ? { 'X-Noam-Retired-Sheet': '1' } : {}),
    },
  });
}
