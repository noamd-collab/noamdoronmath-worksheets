/**
 * The cross-site form check moved from Astro's security.checkOrigin into
 * src/middleware.ts (src/lib/originCheck.ts), so that Grow's payment
 * notification can arrive form-encoded. Every other route must keep Astro's rule.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { pathToFileURL } from 'node:url';
import { CROSS_SITE_POST_PATHS, crossSiteFormRefusal } from '../src/lib/originCheck';

// Astro's own check, to compare against. The package does not export this file,
// so it is loaded by path. An Astro upgrade that moves it fails the import here;
// then re-read the new implementation before updating src/lib/originCheck.ts.
const { createOriginCheckMiddleware } = await import(
  pathToFileURL(resolve('node_modules/astro/dist/core/app/middlewares.js')).href
);

const SITE = 'https://www.noamdoronmath.co.il';

function request(method: string, path: string, headers: Record<string, string> = {}) {
  const url = new URL(path, SITE);
  const body = method === 'GET' || method === 'HEAD' ? undefined : 'a=b';
  return { request: new Request(url, { method, headers, body }), url };
}

async function astroAnswer(input: { request: Request; url: URL; isPrerendered?: boolean }) {
  const check = createOriginCheckMiddleware() as unknown as (
    context: { request: Request; url: URL; isPrerendered: boolean },
    next: () => Promise<Response>
  ) => Response | Promise<Response>;
  const passed = new Response('passed');
  const answer = await check({ ...input, isPrerendered: input.isPrerendered === true }, async () => passed);
  return answer === passed ? null : answer;
}

const FORM = { 'content-type': 'application/x-www-form-urlencoded' };
const CASES: Array<[string, string, Record<string, string>, boolean?]> = [
  ['GET', '/payment', {}],
  ['HEAD', '/payment', {}],
  ['OPTIONS', '/api/checkout', FORM],
  ['POST', '/api/checkout', FORM],
  ['POST', '/api/checkout', { ...FORM, origin: SITE }],
  ['POST', '/api/checkout', { ...FORM, origin: 'https://evil.example' }],
  ['POST', '/api/checkout', { 'content-type': 'multipart/form-data; boundary=x' }],
  ['POST', '/api/checkout', { 'content-type': 'Text/Plain;charset=UTF-8' }],
  ['POST', '/api/checkout', { 'content-type': 'application/json' }],
  ['POST', '/api/checkout', {}],
  ['POST', '/api/checkout', { origin: SITE }],
  ['PUT', '/api/teacher', FORM],
  ['DELETE', '/api/teacher', FORM],
  ['PATCH', '/api/teacher', { ...FORM, origin: SITE }],
  ['POST', '/api/checkout', FORM, true],
];

describe('cross-site form check', () => {
  it('answers every non-exempt request exactly as Astro 5 does', async () => {
    for (const [method, path, headers, isPrerendered] of CASES) {
      const ours = crossSiteFormRefusal({ ...request(method, path, headers), isPrerendered });
      const astros = await astroAnswer({ ...request(method, path, headers), isPrerendered });
      const label = `${method} ${path} ${JSON.stringify(headers)} prerendered=${isPrerendered === true}`;
      assert.equal(ours?.status ?? null, astros?.status ?? null, label);
      assert.equal(ours ? await ours.text() : null, astros ? await astros.text() : null, label);
    }
  });

  it('refuses a cross-site form POST to the site routes', async () => {
    const refused = crossSiteFormRefusal(request('POST', '/api/checkout', FORM));
    assert.equal(refused?.status, 403);
    assert.equal(await refused?.text(), 'Cross-site POST form submissions are forbidden');
  });

  it('lets Grow post a form, JSON or an empty body to the notification path', () => {
    for (const headers of [FORM, { 'content-type': 'multipart/form-data; boundary=x' }, { 'content-type': 'application/json' }, {}]) {
      assert.equal(crossSiteFormRefusal(request('POST', '/api/grow/notify?key=k', headers)), null);
      assert.equal(crossSiteFormRefusal(request('POST', '/api/grow/notify/?key=k', headers)), null);
    }
  });

  it('exempts only POST, and only that exact path', () => {
    assert.equal(crossSiteFormRefusal(request('PUT', '/api/grow/notify', FORM))?.status, 403);
    assert.equal(crossSiteFormRefusal(request('DELETE', '/api/grow/notify', FORM))?.status, 403);
    for (const path of ['/api/grow/notify-x', '/api/grow/notifyx', '/api/grow/notify/x', '/API/grow/notify', '/api/grow/confirm', '/api/checkout']) {
      assert.equal(crossSiteFormRefusal(request('POST', path, FORM))?.status, 403, path);
    }
    assert.deepEqual([...CROSS_SITE_POST_PATHS].sort(), ['/api/grow/notify', '/api/grow/notify/']);
  });

  it('is switched off in Astro and run first by the middleware in both configs', () => {
    for (const file of ['astro.config.mjs', 'astro.config.preview.mjs']) {
      assert.match(readFileSync(file, 'utf8'), /security:\s*\{\s*checkOrigin:\s*false\s*\}/, file);
    }
    const mw = readFileSync('src/middleware.ts', 'utf8');
    const body = mw.slice(mw.indexOf('export const onRequest'));
    const check = body.indexOf('crossSiteFormRefusal(');
    assert.ok(check > 0, 'middleware calls crossSiteFormRefusal');
    assert.match(body, /if \(crossSite\) return crossSite;/);
    for (const later of ['Object.assign(', 'await next(', 'next()']) {
      const at = body.indexOf(later);
      if (at >= 0) assert.ok(check < at, `the check runs before ${later}`);
    }
  });
});
