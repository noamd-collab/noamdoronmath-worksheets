/**
 * One rule opens the purchase on /payment, /api/checkout and /teachers.
 * The owner (the confirmed Auth email amiramnoam@gmail.com) may always rehearse
 * it. Everyone else gets it only when a payment can be honoured: both Grow plan
 * links and the four settings that turn a payment into access are configured.
 * A purchase starts only from a signed-in Google session, and the e-mail sent
 * to Grow is that session's address.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test, type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { GET, POST } from '../src/pages/api/checkout.ts';
import {
  allowPaymentTesting,
  isPaymentTestOwnerEmail,
  purchaseCanBeHonoured,
  purchaseFlowOpen,
  purchaseLocalsFrom,
  purchaseOpenFor,
  purchaseSettingsFrom,
  type PurchaseLocals,
  type PurchaseSettings,
} from '../src/lib/paymentAccess';
import { PLANS } from '../src/lib/checkout';
import { TEACHER_ACCESS_CONFIG } from '../src/lib/teacherAccessConfig';
import { TEACHER_SESSION_COOKIE } from '../src/lib/teacherAccess';
import { listMainPagePaths, renderPagesSitemapXml } from '../src/lib/siteSitemaps';

const OWNER = 'amiramnoam@gmail.com';
const USER_ID = '80da2957-9492-4a9d-babb-28ba70dedd12';

function token(userId = USER_ID) {
  const exp = Math.floor(Date.now() / 1000) + 600;
  const iss = TEACHER_ACCESS_CONFIG.supabaseUrl + '/auth/v1';
  return Buffer.from('{"alg":"RS256","typ":"JWT"}').toString('base64url') + '.' +
    Buffer.from(JSON.stringify({ sub: userId, iss, aud: 'authenticated', exp })).toString('base64url') + '.sig';
}

function identity(email: string, id = USER_ID) {
  return {
    id,
    email,
    email_confirmed_at: '2026-01-01T00:00:00Z',
    is_anonymous: false,
    app_metadata: { provider: 'google', providers: ['google'] },
    identities: [{ provider: 'google', user_id: id }],
  };
}

function mockAuth(t: TestContext, email: string, id = USER_ID) {
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    assert.equal(url, TEACHER_ACCESS_CONFIG.supabaseUrl + '/auth/v1/user');
    return Response.json(identity(email, id));
  });
}

function authed(path: string, userId = USER_ID, emailHint?: string) {
  const url = new URL(path, 'https://www.noamdoronmath.co.il');
  if (emailHint) url.searchParams.set('email', emailHint);
  return new Request(url, { headers: { cookie: `${TEACHER_SESSION_COOKIE}=${token(userId)}` } });
}

const TEACHER_ID = '99999999-2222-4333-8444-555555555555';
const TEACHER_EMAIL = 'teacher@example.test';
// Stand-ins. Real plan links and secrets live only in the server environment.
const MONTHLY_LINK = 'https://pay.example.test/monthly';
const YEARLY_LINK = 'https://pay.example.test/yearly';
const ALL_SIX: Record<keyof PurchaseSettings, string> = {
  GROW_PAYMENT_URL_MONTHLY: MONTHLY_LINK,
  GROW_PAYMENT_URL_YEARLY: YEARLY_LINK,
  GROW_IPN_SECRET: 'test-ipn-secret',
  NOAM_TEACHER_GRANT_SECRET: 'test-grant-secret',
  SUPABASE_URL: 'https://project.example.test',
  SUPABASE_ANON_KEY: 'test-anon-key',
};
/** What middleware puts in locals when a payment can be honoured, and when it cannot. */
const READY = purchaseLocalsFrom(ALL_SIX);
const NOT_READY = purchaseLocalsFrom({ ...ALL_SIX, GROW_IPN_SECRET: '' });

const CHECKOUT_BODY = {
  plan: 'monthly',
  firstName: 'דנה',
  lastName: 'כהן',
  phone: '501234567',
  country: 'ישראל',
  terms: true,
};

/** The part of the route context the checkout route reads. */
function context(request: Request, locals?: PurchaseLocals) {
  return { request, locals } as unknown as Parameters<typeof POST>[0];
}

function checkoutPost(body: unknown, userId?: string) {
  return new Request('https://www.noamdoronmath.co.il/api/checkout', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(userId ? { cookie: `${TEACHER_SESSION_COOKIE}=${token(userId)}` } : {}),
    },
    body: JSON.stringify(body),
  });
}

function noAuthCall(t: TestContext) {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('an anonymous request must not call Auth');
  });
}

/** Run with the six settings absent from process.env, whatever the shell holds. */
async function withoutPurchaseEnv<T>(run: () => Promise<T>, overrides: Partial<Record<keyof PurchaseSettings, string>> = {}): Promise<T> {
  const names = Object.keys(ALL_SIX) as Array<keyof PurchaseSettings>;
  const saved = names.map((name) => [name, process.env[name]] as const);
  for (const name of names) delete process.env[name];
  Object.assign(process.env, overrides);
  try {
    return await run();
  } finally {
    for (const [name, value] of saved) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
}

test('only the confirmed owner address opens payment testing', () => {
  assert.equal(isPaymentTestOwnerEmail(OWNER), true);
  assert.equal(isPaymentTestOwnerEmail('AmiramNoam@Gmail.com'), true);
  assert.equal(isPaymentTestOwnerEmail(' amiramnoam@gmail.com '), true);
  assert.equal(isPaymentTestOwnerEmail('other@gmail.com'), false);
  assert.equal(isPaymentTestOwnerEmail('amiramnoam@gmail.com.evil.test'), false);
  assert.equal(isPaymentTestOwnerEmail(undefined), false);
});

test('a query param or a different confirmed Google account does not open checkout', async (t) => {
  const anonymous = new Request('https://www.noamdoronmath.co.il/payment?email=' + OWNER);
  assert.equal(await allowPaymentTesting(anonymous, {
    fetch: async () => { throw new Error('anonymous requests must not call Auth'); },
  }), false);

  const otherId = '99999999-2222-4333-8444-555555555555';
  mockAuth(t, 'teacher@example.test', otherId);
  assert.equal(await allowPaymentTesting(authed('/payment', otherId, OWNER)), false);
});

test('the signed-in owner is recognized from the Auth email, including case differences', async (t) => {
  mockAuth(t, 'AmiramNoam@Gmail.com');
  assert.equal(await allowPaymentTesting(authed('/api/checkout')), true);
});

test('the opening rule: the owner always, everyone else only when all six settings are configured', () => {
  assert.equal(purchaseCanBeHonoured(ALL_SIX), true);
  assert.equal(purchaseFlowOpen({ owner: false, ready: purchaseCanBeHonoured(ALL_SIX) }), true);

  // Each setting on its own closes the purchase when it is missing or blank.
  for (const name of Object.keys(ALL_SIX) as Array<keyof PurchaseSettings>) {
    for (const blank of ['', '   ', undefined, null]) {
      const settings = { ...ALL_SIX, [name]: blank };
      assert.equal(purchaseCanBeHonoured(settings), false, `${name} = ${JSON.stringify(blank)}`);
      assert.equal(purchaseFlowOpen({ owner: false, ready: purchaseCanBeHonoured(settings) }), false, name);
      // Rehearsal: the owner keeps the form while a setting is still missing.
      assert.equal(purchaseFlowOpen({ owner: true, ready: purchaseCanBeHonoured(settings) }), true, name);
    }
    const { [name]: _removed, ...rest } = ALL_SIX;
    assert.equal(purchaseCanBeHonoured(rest), false, `${name} absent`);
  }
  assert.equal(purchaseCanBeHonoured({}), false);
  assert.equal(purchaseFlowOpen({ owner: false, ready: false }), false);
  assert.equal(purchaseFlowOpen({ owner: true, ready: false }), true);

  // A plan link must be an https link, as the redirect builder requires.
  for (const name of ['GROW_PAYMENT_URL_MONTHLY', 'GROW_PAYMENT_URL_YEARLY'] as const) {
    for (const bad of ['http://pay.example.test/plan', 'pay.example.test/plan', 'javascript:alert(1)', '//pay.example.test/plan']) {
      assert.equal(purchaseCanBeHonoured({ ...ALL_SIX, [name]: bad }), false, `${name} = ${bad}`);
    }
    assert.equal(purchaseCanBeHonoured({ ...ALL_SIX, [name]: '  HTTPS://pay.example.test/plan  ' }), true);
  }

  // The four that turn a payment into access: links alone are not enough.
  assert.equal(purchaseCanBeHonoured({ GROW_PAYMENT_URL_MONTHLY: MONTHLY_LINK, GROW_PAYMENT_URL_YEARLY: YEARLY_LINK }), false);
});

test('locals carry the two plan links and one answer, never a secret', () => {
  assert.deepEqual(READY, { growPaymentUrls: { monthly: MONTHLY_LINK, yearly: YEARLY_LINK }, growPurchaseReady: true });
  assert.deepEqual(NOT_READY, { growPaymentUrls: { monthly: MONTHLY_LINK, yearly: YEARLY_LINK }, growPurchaseReady: false });
  for (const locals of [READY, NOT_READY]) {
    const printed = JSON.stringify(locals);
    for (const secret of [ALL_SIX.GROW_IPN_SECRET, ALL_SIX.NOAM_TEACHER_GRANT_SECRET, ALL_SIX.SUPABASE_URL, ALL_SIX.SUPABASE_ANON_KEY]) {
      assert.equal(printed.includes(secret), false);
    }
  }
  assert.deepEqual(purchaseLocalsFrom({}), { growPaymentUrls: { monthly: '', yearly: '' }, growPurchaseReady: false });

  // Middleware's answer wins over process.env; process.env is only the
  // fallback for a caller that has no locals at all.
  assert.deepEqual(purchaseSettingsFrom(NOT_READY, ALL_SIX), {
    ready: false,
    linkEnv: { GROW_PAYMENT_URL_MONTHLY: MONTHLY_LINK, GROW_PAYMENT_URL_YEARLY: YEARLY_LINK },
  });
  assert.equal(purchaseSettingsFrom(READY, {}).ready, true);
  assert.equal(purchaseSettingsFrom(undefined, ALL_SIX).ready, true);
  assert.equal(purchaseSettingsFrom({}, { ...ALL_SIX, SUPABASE_ANON_KEY: '' }).ready, false);
  assert.deepEqual(purchaseSettingsFrom(undefined, {}), {
    ready: false,
    linkEnv: { GROW_PAYMENT_URL_MONTHLY: '', GROW_PAYMENT_URL_YEARLY: '' },
  });
});

test('middleware resolves the six settings once and shares only the links and the answer', async () => {
  const exportsFor = (values: Record<string, string>) =>
    ['OTTERLY_API_KEY', 'NOAM_TEACHER_FILES_PRIVATE_KEY', ...Object.keys(ALL_SIX)]
      .map((name) => `export const ${name} = ${JSON.stringify(values[name] ?? '')};`)
      .join('\n');
  async function localsFor(values: Record<string, string>) {
    const mocks: Record<string, string> = {
      'astro:middleware': 'export const defineMiddleware = (handler) => handler;',
      'astro:env/server': exportsFor(values),
      './lib/wixMedia': 'export const redirectTargetForSiteUgdPath = () => null;',
      './lib/redirects': 'export const resolveRedirect = () => null;',
      './lib/publicHtmlShells': 'export const PUBLIC_HTML_SHELLS = {};',
    };
    const bundle = await build({
      entryPoints: [fileURLToPath(new URL('../src/middleware.ts', import.meta.url))],
      bundle: true, write: false, platform: 'node', format: 'esm',
      plugins: [{ name: 'middleware-dependencies', setup(plugin) {
        plugin.onResolve({ filter: /.*/ }, (args) =>
          args.path in mocks ? { path: args.path, namespace: 'test-mock' } : undefined);
        plugin.onLoad({ filter: /.*/, namespace: 'test-mock' }, (args) => ({ contents: mocks[args.path], loader: 'js' }));
      } }],
    });
    const { onRequest } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
    const url = new URL('https://www.noamdoronmath.co.il/payment');
    const locals: Record<string, unknown> = {};
    const response = await onRequest({ request: new Request(url), url, locals }, async () => new Response('page'));
    assert.equal(response.status, 200);
    return locals;
  }

  await withoutPurchaseEnv(async () => {
    const ready = await localsFor(ALL_SIX);
    // openTeacherFile is the paid-files opener: null here, because its key is not set.
    assert.deepEqual(ready, { ...READY, openTeacherFile: null }, 'only the two purchase values and the file opener are added');
    for (const name of Object.keys(ALL_SIX)) {
      const locals = await localsFor({ ...ALL_SIX, [name]: '' });
      assert.equal(locals.growPurchaseReady, false, `${name} missing`);
      assert.deepEqual(Object.keys(locals).sort(), ['growPaymentUrls', 'growPurchaseReady', 'openTeacherFile']);
    }
    assert.deepEqual(await localsFor({}), { growPaymentUrls: { monthly: '', yearly: '' }, growPurchaseReady: false, openTeacherFile: null });
    // With the key saved, routes get a function. The key text itself is never placed on locals.
    const key = 'v1.' + ['d', 'x', 'y'].map((part) => part.repeat(43)).join('.');
    const withKey = await localsFor({ NOAM_TEACHER_FILES_PRIVATE_KEY: key });
    assert.equal(typeof withKey.openTeacherFile, 'function');
    assert.equal(JSON.stringify(withKey).includes(key), false);
    assert.equal(Object.values(withKey).some((value) => typeof value === 'string'), false);
  });

  // Node preview and local runs have no schema values; process.env fills in.
  await withoutPurchaseEnv(async () => {
    assert.deepEqual(await localsFor({}), { ...READY, openTeacherFile: null });
  }, ALL_SIX);
});

test('while a payment cannot be honoured, checkout rejects everyone except the owner session', async (t) => {
  const body = {
    plan: 'yearly',
    firstName: 'נועם',
    lastName: 'דורון',
    phone: '507746289',
    country: 'ישראל',
    email: OWNER,
    terms: true,
  };
  for (const locals of [NOT_READY, undefined]) {
    await withoutPurchaseEnv(async () => {
      const closed = await POST(context(new Request('https://www.noamdoronmath.co.il/api/checkout?email=' + OWNER, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }), locals));
      assert.equal(closed.status, 403);
      const closedBody = await closed.json();
      assert.equal(closedBody.code, 'PAYMENT_CLOSED');
      assert.equal(closedBody.redirectUrl, undefined);
      assert.equal(JSON.stringify(closedBody).includes('grow'), false);
      assert.equal(JSON.stringify(closedBody).includes('pay.example'), false);

      const listing = await GET(context(new Request('https://www.noamdoronmath.co.il/api/checkout'), locals));
      assert.equal(listing.status, 403);
      assert.equal((await listing.json()).configured, undefined);
    });
  }

  // A signed-in teacher who is not the owner is closed out too, and no Grow
  // link is built even though one plan link already exists.
  mockAuth(t, TEACHER_EMAIL, TEACHER_ID);
  const other = await POST(context(checkoutPost(body, TEACHER_ID), NOT_READY));
  assert.equal(other.status, 403);
  assert.equal((await other.json()).code, 'PAYMENT_CLOSED');

  t.mock.restoreAll();
  mockAuth(t, OWNER);
  // No locals: a direct call without middleware falls back to process.env.
  await withoutPurchaseEnv(async () => {
    const open = await POST(context(checkoutPost(body, USER_ID)));
    assert.equal(open.status, 200);
    const openBody = await open.json();
    assert.equal(openBody.ok, true);
    assert.match(openBody.redirectUrl, /^https:\/\/pay\.grow\.business\/example\?/);

    // The owner rehearses with one link: the other plan is not configured yet.
    const missing = await POST(context(checkoutPost({ ...body, plan: 'monthly' }, USER_ID)));
    assert.equal(missing.status, 503);
    assert.equal((await missing.json()).code, 'PAYMENT_NOT_CONFIGURED');
  }, { GROW_PAYMENT_URL_YEARLY: 'https://pay.grow.business/example' });
});

test('open checkout answers an anonymous visitor 401 and builds no Grow link', async (t) => {
  noAuthCall(t);
  const response = await POST(context(checkoutPost({ ...CHECKOUT_BODY, email: 'buyer@example.test' }), READY));
  assert.equal(response.status, 401);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.equal(body.code, 'SIGN_IN_REQUIRED');
  assert.equal(body.message, 'צריך להתחבר עם Google כדי להמשיך לתשלום.');
  assert.equal(body.redirectUrl, undefined);
  assert.equal(JSON.stringify(body).includes('pay.example'), false);
});

test('open checkout uses the session e-mail and ignores the one in the request body', async (t) => {
  mockAuth(t, TEACHER_EMAIL, TEACHER_ID);
  for (const posted of ['someone-else@example.test', OWNER, '', undefined, 'not-an-address', 42]) {
    const response = await POST(context(checkoutPost({ ...CHECKOUT_BODY, email: posted }, TEACHER_ID), READY));
    assert.equal(response.status, 200, `posted e-mail ${JSON.stringify(posted)}`);
    const body = await response.json();
    assert.equal(body.ok, true);
    assert.equal(body.plan, 'monthly');
    const redirect = new URL(body.redirectUrl);
    assert.equal(redirect.origin + redirect.pathname, MONTHLY_LINK);
    assert.equal(redirect.searchParams.get('email'), TEACHER_EMAIL, 'the address of the signed-in Google account');
    assert.deepEqual(redirect.searchParams.getAll('email'), [TEACHER_EMAIL]);
    assert.equal(redirect.searchParams.get('sum'), String(PLANS.monthly.price));
    assert.equal(body.redirectUrl.includes('someone-else'), false);
  }

  const yearly = await POST(
    context(checkoutPost({ ...CHECKOUT_BODY, plan: 'yearly', email: 'someone-else@example.test' }, TEACHER_ID), READY)
  );
  const yearlyUrl = new URL((await yearly.json()).redirectUrl);
  assert.equal(yearlyUrl.origin + yearlyUrl.pathname, YEARLY_LINK);
  assert.equal(yearlyUrl.searchParams.get('email'), TEACHER_EMAIL);
  assert.equal(yearlyUrl.searchParams.get('sum'), String(PLANS.yearly.price));

  // The other customer fields are still validated on the server.
  const invalid = await POST(context(checkoutPost({ ...CHECKOUT_BODY, terms: false }, TEACHER_ID), READY));
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).code, 'TERMS_NOT_ACCEPTED');
});

test('open checkout does not sell while the account cannot be verified', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('down', { status: 500 }));
  const outage = await POST(context(checkoutPost(CHECKOUT_BODY, TEACHER_ID), READY));
  assert.equal(outage.status, 503);
  const outageBody = await outage.json();
  assert.equal(outageBody.code, 'AUTH_UNAVAILABLE');
  assert.equal(outageBody.redirectUrl, undefined);

  t.mock.restoreAll();
  // Auth rejects the session, for example after it expired.
  t.mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 401 }));
  const expired = await POST(context(checkoutPost(CHECKOUT_BODY, TEACHER_ID), READY));
  assert.equal(expired.status, 401);
  assert.equal((await expired.json()).code, 'SIGN_IN_REQUIRED');
});

test('the checkout listing follows the same rule', async (t) => {
  noAuthCall(t);
  const anonymous = () => new Request('https://www.noamdoronmath.co.il/api/checkout');
  const open = await GET(context(anonymous(), READY));
  assert.equal(open.status, 200);
  assert.deepEqual(await open.json(), { ok: true, configured: true, plans: ['monthly', 'yearly'] });

  const closed = await GET(context(anonymous(), NOT_READY));
  assert.equal(closed.status, 403);
  assert.equal((await closed.json()).code, 'PAYMENT_CLOSED');
});

test('the landing asks Auth who the visitor is only while the purchase is closed to everyone else', async (t) => {
  noAuthCall(t);
  // Open to everyone: the answer does not depend on the session, so no Auth call.
  assert.equal(await purchaseOpenFor(authed('/teachers', TEACHER_ID), READY), true);
  assert.equal(await purchaseOpenFor(new Request('https://www.noamdoronmath.co.il/teachers'), READY), true);
  assert.equal(await purchaseOpenFor(new Request('https://www.noamdoronmath.co.il/teachers?email=' + OWNER), NOT_READY), false);

  t.mock.restoreAll();
  mockAuth(t, TEACHER_EMAIL, TEACHER_ID);
  assert.equal(await purchaseOpenFor(authed('/teachers', TEACHER_ID, OWNER), NOT_READY), false);

  t.mock.restoreAll();
  mockAuth(t, OWNER);
  assert.equal(await purchaseOpenFor(authed('/teachers'), NOT_READY), true, 'the owner sees the offer to rehearse it');
});

test('the closed payment page and the closed landing note do not offer a pay link', () => {
  const closed = readFileSync(new URL('../src/components/PaymentClosed.astro', import.meta.url), 'utf8');
  assert.match(closed, /בקרוב/);
  assert.match(closed, /noindex/);
  for (const needle of ['iframe', 'pay.grow', '/api/checkout', 'GROW_PAYMENT', 'לבחירת מסלול', '18', '180', '39', '400']) {
    assert.equal(closed.includes(needle), false, needle);
  }

  const landing = readFileSync(new URL('../src/components/TeacherComingSoon.astro', import.meta.url), 'utf8');
  // The closed branch: one quiet sentence, with no price, link or button.
  const noteOpen = '<section class="teacher-access-note wrap" id="teacher-plans">';
  const noteAt = landing.indexOf(noteOpen);
  const noteEnd = landing.indexOf('</section>', noteAt);
  assert.ok(noteAt > 0 && noteEnd > noteAt);
  const note = landing.slice(noteAt + noteOpen.length, noteEnd);
  assert.equal(note.trim(), '<p>הגישה לכלי המורים היא בתשלום. הרכישה תיפתח בקרוב.</p>');
  for (const needle of ['18', '180', '39', '400', 'PLANS', 'לבחירת מסלול', '/payment', 'חודשיים מתנה', 'Grow', '30 יום', '365', 'button', '<a']) {
    assert.equal(note.includes(needle), false, needle);
  }
  // The offer is a separate branch behind the rule, with prices read from PLANS
  // and exactly one link to /payment in the whole component.
  assert.match(landing, /\{paymentOpen \? \(/);
  assert.equal(landing.split('id="teacher-plans"').length - 1, 2, 'one section per branch');
  assert.equal(landing.split('href="/payment"').length - 1, 1);
  assert.ok(landing.includes('{PLANS.monthly.price} ש״ח לחודש') && landing.includes('{PLANS.yearly.price} ש״ח לשנה'));
  for (const literal of ['39 ש״ח', '400 ש״ח', '18 ש״ח', '180 ש״ח', 'pay.grow', 'GROW_PAYMENT']) {
    assert.equal(landing.includes(literal), false, literal);
  }

  const teachers = readFileSync(new URL('../src/pages/teachers.astro', import.meta.url), 'utf8');
  assert.match(teachers, /Cache-Control', 'private, no-store'/);
  assert.match(teachers, /Vary', 'Cookie'/);
  // The landing computes the same rule as /payment and hands the answer down.
  assert.match(teachers, /const paymentOpen = await purchaseOpenFor\(Astro\.request, Astro\.locals\);/);
  assert.match(teachers, /<TeacherComingSoon trial=\{trial\} paymentOpen=\{paymentOpen\} \/>/);

  for (const slug of ['purchase-terms', 'cancellation', 'delivery']) {
    const raw = readFileSync(new URL(`../src/data/site-pages/${slug}.json`, import.meta.url), 'utf8');
    assert.equal(raw.includes('/payment'), false, slug);
    assert.equal(raw.includes('pay.grow'), false, slug);
  }
});

test('the page and the route take the rule from one place and never read the plan links themselves', () => {
  const page = readFileSync(new URL('../src/pages/payment.astro', import.meta.url), 'utf8');
  const route = readFileSync(new URL('../src/pages/api/checkout.ts', import.meta.url), 'utf8');
  for (const [name, source] of [['payment.astro', page], ['api/checkout.ts', route]] as const) {
    assert.match(source, /purchaseStateFor\((?:Astro\.)?request, (?:Astro\.)?locals\)/, name);
    // Code only: the comments explain why the settings come through locals.
    const code = source.replace(/^\s*(?:\/\/|\/?\*).*$/gm, '');
    for (const gone of ['astro:env', 'process.env', 'runtimeProcessEnv', 'GROW_IPN_SECRET', 'NOAM_TEACHER_GRANT_SECRET', 'SUPABASE_']) {
      assert.equal(code.includes(gone), false, `${name}: ${gone}`);
    }
    assert.match(source, /TODO\(after the paid-gate branch merges\)/, name);
  }
  assert.match(route, /validateCheckout\(\{ \.\.\.body, email: teacher\.email \}\)/);
  assert.match(page, /<input name="email" type="email" value=\{teacherEmail\} readonly /);
  // The browser sends no e-mail to the server: the request body is the payload,
  // and the payload has no e-mail. The address a visitor types before sign-in
  // goes only to the draft kept in the tab (lib/checkoutDraft.ts).
  const payloadStart = page.indexOf('const payload = {');
  const payload = page.slice(payloadStart, page.indexOf('};', payloadStart));
  assert.ok(payloadStart > 0 && payload.includes('firstName:'), 'the payload literal was found');
  assert.equal(/^\s*email\s*:/m.test(payload), false, 'the browser no longer sends an e-mail');
  assert.match(page, /body: JSON\.stringify\(payload\),/);
  assert.equal(page.split("data.get('email')").length - 1, 1, 'the typed address is read in one place');
  assert.match(page, /saveCheckoutDraft\(tabStorage\(\), \{ \.\.\.payload, email: String\(data\.get\('email'\) \|\| ''\) \}\);/);
  assert.equal(page.split('/teachers/login?returnTo=%2Fteachers%2Fstart').length - 1, 1);
});

test('sitemap-pages leaves /payment out', () => {
  const keys = readdirSync(fileURLToPath(new URL('../src/pages', import.meta.url)))
    .filter((name) => name.endsWith('.astro'))
    .map((name) => `./${name}`);
  assert.equal(keys.includes('./payment.astro'), true);
  const paths = listMainPagePaths(keys);
  assert.equal(paths.includes('/payment'), false);
  assert.equal(renderPagesSitemapXml(keys).includes('/payment'), false);
});
