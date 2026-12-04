/**
 * The cross-site form check that Astro runs when `security.checkOrigin` is on,
 * moved into src/middleware.ts so that one route can be exempt from it.
 *
 * Why: Grow's payment notification (POST /api/grow/notify) is a server-to-server
 * request without an Origin header, and Grow does not document its content type.
 * With Astro's own check on, a form-encoded notification is answered 403 before
 * the route runs, so such a payment cannot open access. On 4 December 2026 a real
 * 39 ₪ payment made after the Grow webhook was saved left no entitlement row,
 * while a JSON request with the right key was accepted and a form-encoded one got
 * exactly this 403.
 *
 * The exempt route still authenticates every caller by the secret key in its URL
 * (src/lib/growPayment.ts) before it reads the body. Every other route keeps the
 * rule below, which copies Astro 5.18.2 (astro/dist/core/app/middlewares.js,
 * createOriginCheckMiddleware) line for line, including the response text.
 */

const FORM_CONTENT_TYPES = ['application/x-www-form-urlencoded', 'multipart/form-data', 'text/plain'];
const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

/** Paths that take a cross-site POST. Each must authenticate the caller itself. */
export const CROSS_SITE_POST_PATHS: ReadonlySet<string> = new Set(['/api/grow/notify', '/api/grow/notify/']);

function hasFormLikeHeader(contentType: string | null): boolean {
  if (contentType) {
    for (const formContentType of FORM_CONTENT_TYPES) {
      if (contentType.toLowerCase().includes(formContentType)) return true;
    }
  }
  return false;
}

/**
 * The 403 answer for a cross-site form submission, or null to let the request
 * through. Same decisions as Astro's check, plus the POST exemption above.
 */
export function crossSiteFormRefusal(input: {
  request: Request;
  url: URL;
  isPrerendered?: boolean;
}): Response | null {
  const { request, url } = input;
  if (input.isPrerendered) return null;
  if (SAFE_METHODS.includes(request.method)) return null;
  if (request.method === 'POST' && CROSS_SITE_POST_PATHS.has(url.pathname)) return null;
  const isSameOrigin = request.headers.get('origin') === url.origin;
  if (request.headers.has('content-type')) {
    if (hasFormLikeHeader(request.headers.get('content-type')) && !isSameOrigin) {
      return new Response(`Cross-site ${request.method} form submissions are forbidden`, { status: 403 });
    }
  } else if (!isSameOrigin) {
    return new Response(`Cross-site ${request.method} form submissions are forbidden`, { status: 403 });
  }
  return null;
}
