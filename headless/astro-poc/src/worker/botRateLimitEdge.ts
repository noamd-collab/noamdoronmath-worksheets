/**
 * First hook in the Wix worker fetch, before retired-sheet redirects and ASSETS.
 * Covers SSR HTML, public HTML, and /worksheet-pdfs/*.pdf.
 * Any unexpected error allows the request.
 */
import { PAGE_RATE_LIMIT_MODE, PAGE_RATE_LIMIT_PER_MINUTE } from 'astro:env/server';
import { limitPageRequest } from '../lib/pageRateLimit';

function text(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return typeof value === 'string' ? value : '';
}

export async function botRateLimitEdge(
  request: Request,
  env: { PAGE_RATE_LIMIT_MODE?: unknown; PAGE_RATE_LIMIT_PER_MINUTE?: unknown } | null = null,
  _ctx?: unknown,
): Promise<Response | null> {
  try {
    return await limitPageRequest(request, {
      PAGE_RATE_LIMIT_MODE: text(env?.PAGE_RATE_LIMIT_MODE) || text(PAGE_RATE_LIMIT_MODE),
      PAGE_RATE_LIMIT_PER_MINUTE: text(env?.PAGE_RATE_LIMIT_PER_MINUTE) || text(PAGE_RATE_LIMIT_PER_MINUTE),
    });
  } catch {
    return null;
  }
}
