/**
 * M36 cutover helpers — redirect legacy site PDF paths to Wix Media CDN.
 * OPEN-15: then old classic-site paths and trailing slashes (lib/redirects.ts).
 * Astro treats `pages/_…` as private (not routed), so this lives in middleware.
 *
 * On Wix Headless hosting the Cloudflare asset handler serves `/_files` and
 * public HTML before Astro (301 → site filesusr, or the static viewer).
 * Retired junior sheets are therefore answered in src/worker/retiredJuniorEdge.ts
 * at the start of the worker fetch. This middleware still applies when Astro
 * sees the path (local/node, or if the asset handler passes through).
 * A retired sheet answers 404. It is not redirected.
 *
 * Astra / Wix quirk: public `*.html` assets 404 for document navigations that
 * include a query string. `context.rewrite(pathname)` still 404s on Wix — return
 * the bundled HTML body instead so the browser URL (and location.search) stay.
 */
import { defineMiddleware } from 'astro:middleware';
import { gameEntryFor, withPaidGameAccess } from './lib/teacherGameAccess';
import { deduplicateSeoResponse } from './lib/serverSeo';
import {
  CONTACT_BOT_INKBOX_KEY,
  GROW_IPN_SECRET,
  GROW_PAYMENT_URL_MONTHLY,
  GROW_PAYMENT_URL_YEARLY,
  GROW_PAYMENT_URL_YEARLY_390,
  GROW_NEW_PURCHASES_OPEN,
  GROW_PAYMENT_URL_DEC2026_MONTHLY,
  GROW_PAYMENT_URL_DEC2026_YEARLY,
  NOAM_TEACHER_FILES_PRIVATE_KEY,
  NOAM_TEACHER_GRANT_SECRET,
  OTTERLY_API_KEY,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
} from 'astro:env/server';
import { redirectTargetForSiteUgdPath } from './lib/wixMedia';
import { retiredJuniorRequestTarget } from './lib/retiredJuniorWorksheets';
import { replacedPartialHintTarget } from './lib/replacedPartialHints';
import { resolveRedirect } from './lib/redirects';
import { PUBLIC_HTML_SHELLS } from './lib/publicHtmlShells';
import { secretFromEnv } from './lib/noamSecrets';
import { OTTERLY_API_KEY_NAME, scheduleOtterlyPageLog } from './lib/otterlyAiLogs';
import { purchaseLocalsFrom } from './lib/paymentAccess';
import { createTeacherFileOpener, TEACHER_FILES_KEY_NAME, type TeacherFileOpener } from './lib/teacherSealedFiles';
import { createTeacherCancelNoticeSender } from './lib/teacherCancelNotice';
import { crossSiteFormRefusal } from './lib/originCheck';
import { relaxHomepageHtml } from './lib/homeDelivery';

// One opener per worker instance, remade only if the secret value changes, so
// the private key is imported once and not on every request.
let teacherFiles: { secret: string; open: TeacherFileOpener | null } | undefined;
function teacherFileOpener(secret: string): TeacherFileOpener | null {
  if (teacherFiles?.secret !== secret) teacherFiles = { secret, open: createTeacherFileOpener(secret) };
  return teacherFiles.open;
}

export const onRequest = defineMiddleware(async (context, next) => {
  // Astro's own cross-site form check is off in astro.config.mjs and runs here
  // instead, first, so that Grow's payment notification can be exempt from it.
  // See src/lib/originCheck.ts.
  const crossSite = crossSiteFormRefusal({
    request: context.request,
    url: context.url,
    isPrerendered: context.isPrerendered,
  });
  if (crossSite) return crossSite;

  // The worker has no process.env, and a route that imports astro:env/server
  // cannot be imported by the unit tests in plain Node. So the purchase settings
  // are resolved once here, where astro:env already lives. Pages and the
  // checkout route receive only the two plan links and one answer: whether a
  // payment can be honoured. The four secrets are read here and go no further.
  Object.assign(
    context.locals,
    purchaseLocalsFrom({
      GROW_PAYMENT_URL_MONTHLY: secretFromEnv('GROW_PAYMENT_URL_MONTHLY', GROW_PAYMENT_URL_MONTHLY),
      GROW_PAYMENT_URL_YEARLY: secretFromEnv('GROW_PAYMENT_URL_YEARLY', GROW_PAYMENT_URL_YEARLY),
      GROW_PAYMENT_URL_YEARLY_390: secretFromEnv('GROW_PAYMENT_URL_YEARLY_390', GROW_PAYMENT_URL_YEARLY_390),
      GROW_NEW_PURCHASES_OPEN: secretFromEnv('GROW_NEW_PURCHASES_OPEN', GROW_NEW_PURCHASES_OPEN),
      GROW_PAYMENT_URL_DEC2026_MONTHLY: secretFromEnv('GROW_PAYMENT_URL_DEC2026_MONTHLY', GROW_PAYMENT_URL_DEC2026_MONTHLY),
      GROW_PAYMENT_URL_DEC2026_YEARLY: secretFromEnv('GROW_PAYMENT_URL_DEC2026_YEARLY', GROW_PAYMENT_URL_DEC2026_YEARLY),
      GROW_IPN_SECRET: secretFromEnv('GROW_IPN_SECRET', GROW_IPN_SECRET),
      NOAM_TEACHER_GRANT_SECRET: secretFromEnv('NOAM_TEACHER_GRANT_SECRET', NOAM_TEACHER_GRANT_SECRET),
      SUPABASE_URL: secretFromEnv('SUPABASE_URL', SUPABASE_URL),
      SUPABASE_ANON_KEY: secretFromEnv('SUPABASE_ANON_KEY', SUPABASE_ANON_KEY),
    })
  );
  // The paid teacher files are published only sealed. The private key is read
  // here and goes no further: the two teacher routes receive a function that
  // opens one sealed file, or null while the secret is not saved.
  context.locals.openTeacherFile = teacherFileOpener(
    secretFromEnv(TEACHER_FILES_KEY_NAME, NOAM_TEACHER_FILES_PRIVATE_KEY)
  );
  // A cancelled subscription is reported to the owner by mail, through the
  // mailbox the contact bot uses. The mail key is read here and goes no
  // further: the cancel route and the subscription page receive a function
  // that sends one notice, or null while the secret is not saved.
  context.locals.sendTeacherCancelNotice = createTeacherCancelNoticeSender(
    secretFromEnv('CONTACT_BOT_INKBOX_KEY', CONTACT_BOT_INKBOX_KEY)
  );
  // AI-crawler log only. waitUntil on Cloudflare, otherwise a detached promise.
  // A secret or logging failure must not change the page response.
  try {
    scheduleOtterlyPageLog({
      method: context.request.method,
      pathname: context.url.pathname,
      search: context.url.search,
      requestUrl: context.request.url,
      forwardedUrl: context.request.headers.get('x-wix-forwarded-url'),
      userAgent: context.request.headers.get('user-agent'),
      referer: context.request.headers.get('referer'),
      clientIp: context.request.headers.get('true-client-ip'),
      secFetchDest: context.request.headers.get('sec-fetch-dest'),
      apiKey: secretFromEnv(OTTERLY_API_KEY_NAME, OTTERLY_API_KEY),
      locals: context.locals,
    });
  } catch {
    console.error('Otterly AI log skipped');
  }
  const path = context.url.pathname;
  const gameEntry = gameEntryFor(path, context.routePattern);
  if (gameEntry) return withPaidGameAccess(context.request, gameEntry, async () => deduplicateSeoResponse(await next()));
  if (retiredJuniorRequestTarget(path, context.url.searchParams)) {
    context.locals.retiredSheetGone = true;
    return context.rewrite('/404');
  }
  const replacedPartial = replacedPartialHintTarget(path, context.url.searchParams);
  if (replacedPartial) {
    return context.redirect(replacedPartial, 301);
  }
  const target = redirectTargetForSiteUgdPath(path, context.url.search);
  if (target) {
    return context.redirect(target, 301);
  }
  // OPEN-15: old classic-site paths and trailing slashes (src/data/redirects.json).
  const moved = resolveRedirect(path, context.url.search);
  if (moved) {
    return context.redirect(moved, 301);
  }
  const shell = context.url.search ? PUBLIC_HTML_SHELLS[path] : undefined;
  if (shell) {
    return new Response(shell, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=0, must-revalidate',
      },
    });
  }
  let response = await next();
  if (path === '/' && response.ok && /^text\/html(?:\s*;|$)/i.test(response.headers.get('content-type') || '')) {
    const html = await response.text();
    const headers = new Headers(response.headers);
    headers.delete('content-length');
    headers.delete('etag');
    response = new Response(relaxHomepageHtml(html), {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
  // Hashed Astro bundles and self-hosted font files. Wix may serve public
  // files at the edge before this middleware; the header still applies when
  // Astro handles the request (local preview and any pass-through).
  const versionedFont = /^\/fonts\/[^/]+\.[a-f0-9]{8}\.woff2$/.test(path);
  const versionedPublic =
    /^\/(?:site-account(?:-auth)?\.(?:css|js)|site-account\.js|noam-site-companion\.js)$/.test(path) &&
    /(?:^|[?&])v=[\w.-]+/.test(context.url.search);
  const staticImage =
    /^\/(?:design-exact\/assets|films)\//.test(path) &&
    /\.(?:webp|svg|png|jpe?g|avif|gif)$/i.test(path);
  if (response.ok && (path.startsWith('/_astro/') || versionedFont || versionedPublic)) {
    response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (response.ok && staticImage) {
    response.headers.set('Cache-Control', 'public, max-age=2592000');
  }
  // @wix/astro HTML embeds run as post middleware. At this point their tags
  // are in the response stream, so crawlers receive one authored metadata set.
  // Do not gzip here: Wix injects into the uncompressed stream, and the edge
  // already compresses responses. Encoding them again would corrupt the page.
  return deduplicateSeoResponse(response);
});
