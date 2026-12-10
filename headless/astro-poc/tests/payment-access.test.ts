/**
 * One rule opens the purchase on /payment, /api/checkout and /teachers.
 * The owner (the confirmed Auth email amiramnoam@gmail.com) may always rehearse
 * it. Everyone else gets it only when a payment can be honoured: both Grow plan
 * links and the four settings that turn a payment into access are configured.
 * A purchase starts only from a signed-in Google session, and the e-mail sent
 * to Grow is that session's address. An account that already holds a paid
 * period is sold nothing, and neither is one whose paid status cannot be read.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test, type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { GET, POST } from '../src/pages/api/checkout.ts';
import {
  allowPaymentTesting,
  existingPaidPeriodFor,
  isPaymentTestOwnerEmail,
  purchaseCanBeHonoured,
  purchaseFlowOpen,
  purchaseLocalsFrom,
  purchaseOpenFor,
  purchaseSettingsFrom,
  purchaseStateFor,
  type PurchaseLocals,
  type PurchaseSettings,
} from '../src/lib/paymentAccess';
import { formatTeacherPrice, teacherOfferAt, PLANS } from '../src/lib/checkout';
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

const STATUS_RPC = TEACHER_ACCESS_CONFIG.supabaseUrl + '/rest/v1/rpc/noam_teacher_access_status';
const UNPAID = { active: false, plan: null, expiresAt: null };

/**
 * Auth, and the paid-status function the purchase asks before it sells.
 * `paid` is what that function answers; the calls it received are returned.
 */
function mockAuth(t: TestContext, email: string, id = USER_ID, paid: unknown | (() => Response) = UNPAID) {
  const statusCalls: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string, init?: RequestInit) => {
    if (url === STATUS_RPC) {
      // The teacher's own session and an empty body: nothing that could claim a payment.
      assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer ' + token(id));
      assert.equal(init?.body, '{}');
      statusCalls.push(url);
      return typeof paid === 'function' ? (paid as () => Response)() : Response.json(paid);
    }
    assert.equal(url, TEACHER_ACCESS_CONFIG.supabaseUrl + '/auth/v1/user');
    return Response.json(identity(email, id));
  });
  return statusCalls;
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
const ALL_SIX = {
  GROW_PAYMENT_URL_MONTHLY: MONTHLY_LINK,
  GROW_PAYMENT_URL_YEARLY: YEARLY_LINK,
  GROW_IPN_SECRET: 'test-ipn-secret',
  NOAM_TEACHER_GRANT_SECRET: 'test-grant-secret',
  SUPABASE_URL: 'https://project.example.test',
  SUPABASE_ANON_KEY: 'test-anon-key',
};
const CURRENT_LINKS = {
  GROW_PAYMENT_URL_YEARLY_390: YEARLY_LINK,
  GROW_PAYMENT_URL_DEC2026_MONTHLY: MONTHLY_LINK,
  GROW_PAYMENT_URL_DEC2026_YEARLY: YEARLY_LINK,
};
const ALL_SETTINGS = { ...ALL_SIX, ...CURRENT_LINKS, GROW_NEW_PURCHASES_OPEN: 'true' };
/** What middleware puts in locals when a payment can be honoured, and when it cannot. */
const READY = purchaseLocalsFrom(ALL_SETTINGS);
const NOT_READY = purchaseLocalsFrom({ ...ALL_SETTINGS, GROW_IPN_SECRET: '' });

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
    body: JSON.stringify(body && typeof body === 'object' && 'plan' in body
      ? { quotedPrice: teacherOfferAt().prices[body.plan === 'yearly' ? 'yearly' : 'monthly'], ...body }
      : body),
  });
}

function noAuthCall(t: TestContext) {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('an anonymous request must not call Auth');
  });
}

/** Run with the six settings absent from process.env, whatever the shell holds. */
async function withoutPurchaseEnv<T>(run: () => Promise<T>, overrides: Partial<Record<keyof PurchaseSettings, string>> = {}): Promise<T> {
  const names = Object.keys(ALL_SETTINGS) as Array<keyof typeof ALL_SETTINGS>;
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
  const december = teacherOfferAt(Date.parse('2026-12-02T09:00:00Z'));
  assert.equal(purchaseCanBeHonoured(ALL_SIX, december), true);
  assert.equal(purchaseFlowOpen({ owner: false, ready: purchaseCanBeHonoured(ALL_SIX) }), true);

  // Each setting on its own closes the purchase when it is missing or blank.
  for (const name of Object.keys(ALL_SIX) as Array<keyof typeof ALL_SIX>) {
    for (const blank of ['', '   ', undefined, null]) {
      const settings = { ...ALL_SIX, [name]: blank };
      assert.equal(purchaseCanBeHonoured(settings, december), false, `${name} = ${JSON.stringify(blank)}`);
      assert.equal(purchaseFlowOpen({ owner: false, ready: purchaseCanBeHonoured(settings, december) }), false, name);
      // Rehearsal: the owner keeps the form while a setting is still missing.
      assert.equal(purchaseFlowOpen({ owner: true, ready: purchaseCanBeHonoured(settings, december) }), true, name);
    }
    const { [name]: _removed, ...rest } = ALL_SIX;
    assert.equal(purchaseCanBeHonoured(rest, december), false, `${name} absent`);
  }
  assert.equal(purchaseCanBeHonoured({}), false);
  assert.equal(purchaseFlowOpen({ owner: false, ready: false }), false);
  assert.equal(purchaseFlowOpen({ owner: true, ready: false }), true);

  // A plan link must be an https link, as the redirect builder requires.
  for (const name of ['GROW_PAYMENT_URL_MONTHLY', 'GROW_PAYMENT_URL_YEARLY'] as const) {
    for (const bad of ['http://pay.example.test/plan', 'pay.example.test/plan', 'javascript:alert(1)', '//pay.example.test/plan']) {
      assert.equal(purchaseCanBeHonoured({ ...ALL_SIX, [name]: bad }, december), false, `${name} = ${bad}`);
    }
    assert.equal(purchaseCanBeHonoured({ ...ALL_SIX, [name]: '  HTTPS://pay.example.test/plan  ' }), true);
  }

  // The four that turn a payment into access: links alone are not enough.
  assert.equal(purchaseCanBeHonoured({ GROW_PAYMENT_URL_MONTHLY: MONTHLY_LINK, GROW_PAYMENT_URL_YEARLY: YEARLY_LINK }), false);
});

test('December charges only the intended verified products, then switches to regular prices on Jerusalem midnight', () => {
  const first = Date.parse('2026-12-01T00:00:00+02:00');
  // Noam cancelled the December offer on 4 Dec 2026, so it ends at the start of that day.
  const end = Date.parse('2026-12-04T00:00:00+02:00');
  const seasonal = { monthly: 27.3, yearly: 227.5 };
  // Regular prices: 325 a year while the launch ran, 390 from its end (Noam, 4 Dec 2026).
  const regularAt = (at: number) => ({ monthly: 39, yearly: at < end ? 325 : 390 });
  const settings = {
    ...ALL_SIX, GROW_NEW_PURCHASES_OPEN: 'true', GROW_PAYMENT_URL_YEARLY: '', GROW_PAYMENT_URL_YEARLY_390: 'https://pay.example.test/standard-390',
    GROW_PAYMENT_URL_DEC2026_MONTHLY: 'https://pay.example.test/first-2730',
    GROW_PAYMENT_URL_DEC2026_YEARLY: 'https://pay.example.test/launch-22750',
  };
  for (const [at, promotion] of [[first - 1, false], [first, true], [end - 1, true], [end, false]] as const) {
    const offer = teacherOfferAt(at);
    assert.deepEqual(offer, { promotion, regular: regularAt(at), prices: promotion ? seasonal : regularAt(at) });
    assert.deepEqual(purchaseSettingsFrom(undefined, settings, offer), {
      ready: true,
      linkEnv: {
        GROW_PAYMENT_URL_MONTHLY: promotion ? settings.GROW_PAYMENT_URL_DEC2026_MONTHLY : settings.GROW_PAYMENT_URL_MONTHLY,
        GROW_PAYMENT_URL_YEARLY: promotion ? settings.GROW_PAYMENT_URL_DEC2026_YEARLY : settings.GROW_PAYMENT_URL_YEARLY_390,
      },
    });
  }
  const during = teacherOfferAt(first);
  const single = { ...settings, GROW_PAYMENT_URL_DEC2026_YEARLY: '', GROW_PAYMENT_URL_MONTHLY: '', GROW_PAYMENT_URL_YEARLY_390: '' };
  assert.equal(purchaseCanBeHonoured(single, during), true);
  assert.equal(purchaseCanBeHonoured({ ...single, GROW_IPN_SECRET: '' }, during), false);
  assert.equal(purchaseSettingsFrom(undefined, single, during).linkEnv.GROW_PAYMENT_URL_YEARLY, '');
  assert.deepEqual(purchaseSettingsFrom(undefined, ALL_SIX, during).linkEnv, { GROW_PAYMENT_URL_MONTHLY: '', GROW_PAYMENT_URL_YEARLY: '' });
  assert.equal(purchaseSettingsFrom(undefined, ALL_SIX, teacherOfferAt(end)).linkEnv.GROW_PAYMENT_URL_YEARLY, '');
});

test('locals carry the two plan links and one answer, never a secret', () => {
  assert.deepEqual(READY, { growNewPurchasesOpen: true, growPaymentUrls: { monthly: MONTHLY_LINK, yearly: YEARLY_LINK, yearly390: YEARLY_LINK, decemberMonthly: MONTHLY_LINK, decemberYearly: YEARLY_LINK }, growPurchaseReady: true });
  assert.deepEqual(NOT_READY, { growNewPurchasesOpen: true, growPaymentUrls: { monthly: MONTHLY_LINK, yearly: YEARLY_LINK, yearly390: YEARLY_LINK, decemberMonthly: MONTHLY_LINK, decemberYearly: YEARLY_LINK }, growPurchaseReady: false });
  for (const locals of [READY, NOT_READY]) {
    const printed = JSON.stringify(locals);
    for (const secret of [ALL_SIX.GROW_IPN_SECRET, ALL_SIX.NOAM_TEACHER_GRANT_SECRET, ALL_SIX.SUPABASE_URL, ALL_SIX.SUPABASE_ANON_KEY]) {
      assert.equal(printed.includes(secret), false);
    }
  }
  assert.deepEqual(purchaseLocalsFrom({}), { growNewPurchasesOpen: false, growPaymentUrls: { monthly: '', yearly: '', yearly390: '', decemberMonthly: '', decemberYearly: '' }, growPurchaseReady: false });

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
    ['OTTERLY_API_KEY', 'NOAM_TEACHER_FILES_PRIVATE_KEY', 'CONTACT_BOT_INKBOX_KEY', ...Object.keys(ALL_SETTINGS)]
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
    const ready = await localsFor(ALL_SETTINGS);
    // openTeacherFile is the paid-files opener and sendTeacherCancelNotice the
    // mail to the owner about a cancelled subscription: null here, because
    // their keys are not set.
    assert.deepEqual(ready, { ...READY, openTeacherFile: null, sendTeacherCancelNotice: null },
      'only the two purchase values, the file opener and the notice sender are added');
    for (const name of Object.keys(ALL_SIX)) {
      const locals = await localsFor({ ...ALL_SIX, [name]: '' });
      const onlyLegacyAnnualMissing = name === 'GROW_PAYMENT_URL_YEARLY' && !teacherOfferAt().promotion;
      assert.equal(locals.growPurchaseReady, onlyLegacyAnnualMissing, `${name} missing`);
      assert.deepEqual(Object.keys(locals).sort(), ['growNewPurchasesOpen', 'growPaymentUrls', 'growPurchaseReady', 'openTeacherFile', 'sendTeacherCancelNotice']);
    }
    assert.deepEqual(await localsFor({}), { growNewPurchasesOpen: false, growPaymentUrls: { monthly: '', yearly: '', yearly390: '', decemberMonthly: '', decemberYearly: '' }, growPurchaseReady: false,
      openTeacherFile: null, sendTeacherCancelNotice: null });
    // With the key saved, routes get a function. The key text itself is never placed on locals.
    const key = 'v1.' + ['d', 'x', 'y'].map((part) => part.repeat(43)).join('.');
    const withKey = await localsFor({ NOAM_TEACHER_FILES_PRIVATE_KEY: key });
    assert.equal(typeof withKey.openTeacherFile, 'function');
    assert.equal(JSON.stringify(withKey).includes(key), false);
    assert.equal(Object.values(withKey).some((value) => typeof value === 'string'), false);
    // The same for the mail key: a sender function, never the key.
    const mailKey = 'synthetic-mail-key-for-offline-tests';
    const withMail = await localsFor({ CONTACT_BOT_INKBOX_KEY: mailKey });
    assert.equal(typeof withMail.sendTeacherCancelNotice, 'function');
    assert.equal(withMail.openTeacherFile, null);
    assert.equal(JSON.stringify(withMail).includes(mailKey), false);
    assert.equal(Object.values(withMail).some((value) => typeof value === 'string'), false);
  });

  // Node preview and local runs have no schema values; process.env fills in.
  await withoutPurchaseEnv(async () => {
    assert.deepEqual(await localsFor({}), { ...READY, openTeacherFile: null, sendTeacherCancelNotice: null });
  }, ALL_SETTINGS);
});

test('while the teacher tools are free, checkout never opens a Grow charge', async () => {
  for (const locals of [READY, NOT_READY, undefined]) {
    for (const userId of [undefined, USER_ID, TEACHER_ID]) {
      const response = await POST(context(checkoutPost({ ...CHECKOUT_BODY, email: 'buyer@example.test' }, userId), locals));
      assert.equal(response.status, 403);
      const body = await response.json();
      assert.equal(body.code, 'TOOLS_FREE');
      assert.equal(body.ok, false);
      assert.equal(body.redirectUrl, undefined);
      assert.equal(JSON.stringify(body).includes('grow'), false);
      assert.equal(JSON.stringify(body).includes('pay.'), false);
    }
    const listing = await GET(context(new Request('https://www.noamdoronmath.co.il/api/checkout'), locals));
    assert.equal(listing.status, 403);
    assert.equal((await listing.json()).code, 'TOOLS_FREE');
  }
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

test('the closed payment page has no pay link and the landing uses the checkout prices', () => {
  const closed = readFileSync(new URL('../src/components/PaymentClosed.astro', import.meta.url), 'utf8');
  assert.match(closed, /בקרוב/);
  assert.match(closed, /noindex/);
  for (const needle of ['iframe', 'pay.grow', '/api/checkout', 'GROW_PAYMENT', 'לבחירת מסלול', '18', '180', '39', '325', '400']) {
    assert.equal(closed.includes(needle), false, needle);
  }

  const landing = readFileSync(new URL('../src/components/TeacherComingSoon.astro', import.meta.url), 'utf8');
  // The real closed/open output and both plan links are exercised in payment-page.test.ts.
  // The displayed prices use the same server-owned plans as checkout.
  assert.match(landing, /PLANS\.monthly\.price/);
  assert.match(landing, /offer\.regular\.yearly/);
  for (const literal of ['39 ש״ח', '325 ש״ח', '400 ש״ח', '18 ש״ח', '180 ש״ח', 'pay.grow', 'GROW_PAYMENT']) {
    assert.equal(landing.includes(literal), false, literal);
  }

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
    // The already-paid check is in both, right after the opening rule, and
    // no reminder to add it later is left behind.
    assert.match(source, /const existing = await existingPaidPeriodFor\((?:Astro\.)?request, purchase\);/, name);
    assert.doesNotMatch(source, /TODO/, name);
  }
  // The route refuses before it reads the body or builds a link.
  assert.ok(route.indexOf('existingPaidPeriodFor(request, purchase)') < route.indexOf('await request.json()'));
  assert.ok(route.indexOf("code: 'ALREADY_SUBSCRIBED'") < route.indexOf('buildPaymentRedirect(result.value'));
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
  assert.match(page, /const customer = \{ \.\.\.payload, email: String\(data\.get\('email'\) \|\| ''\) \};/);
  assert.match(page, /saveCheckoutDraft\(tabStorage\(\), customer\);/);
  assert.match(page, /window\.location\.assign\(checkoutSignInPath\(payload\.plan\)\);/);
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

test('configured Grow products stay closed by default for guests, teachers and the owner across the new year', async (t) => {
  for (const date of ['2026-12-31T23:59:59+02:00', '2027-01-27T12:00:00+02:00']) {
    t.mock.method(Date, 'now', () => Date.parse(date));
    const configured = { ...ALL_SETTINGS, GROW_NEW_PURCHASES_OPEN: '' };
    await withoutPurchaseEnv(async () => {
      for (const locals of [purchaseLocalsFrom(configured), undefined]) {
        assert.deepEqual(purchaseSettingsFrom(locals).linkEnv, { GROW_PAYMENT_URL_MONTHLY: '', GROW_PAYMENT_URL_YEARLY: '' });
        for (const id of [undefined, USER_ID, TEACHER_ID]) {
          for (const plan of ['monthly', 'yearly']) {
            const response = await POST(context(checkoutPost({ ...CHECKOUT_BODY, plan }, id), locals));
            assert.equal(response.status, 403);
            const body = await response.json();
            assert.equal(body.code, 'TOOLS_FREE');
            assert.equal(body.redirectUrl, undefined);
          }
        }
      }
    }, configured);
    t.mock.restoreAll();
  }
});
