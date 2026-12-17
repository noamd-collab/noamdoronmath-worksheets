/**
 * Paid access to the teacher tools. A verified Google account identifies the
 * teacher; only an active paid period (or the owner account) opens the tools.
 * Every unclear answer from the database must deny access.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test, type TestContext } from 'node:test';
import { TEACHER_PRIVATE_HEADERS, TEACHER_SESSION_COOKIE } from '../src/lib/teacherAccess';
import {
  TEACHER_PURCHASE_PATH,
  paidAccessFor,
  paidTeacherPageRedirect,
  requirePaidTeacher,
} from '../src/lib/teacherEntitlement';

const config = {
  supabaseUrl: 'https://testproject.supabase.co',
  supabaseAnonKey: 'synthetic-public-key-for-offline-tests',
  ownerUserId: '11111111-2222-4333-8444-555555555555',
};
const TEACHER = '99999999-2222-4333-8444-555555555555';
const NOW = Date.parse('2026-12-01T10:00:00Z');
const FUTURE = '2026-12-20T10:00:00.000Z';

function token(userId: string) {
  return 'header.' + Buffer.from(JSON.stringify({
    sub: userId, iss: config.supabaseUrl + '/auth/v1', aud: 'authenticated', exp: Math.floor(NOW / 1000) + 600,
  })).toString('base64url') + '.synthetic-signature';
}

function signedIn(userId: string) {
  return new Request('https://www.noamdoronmath.co.il/teachers/start', {
    headers: { cookie: `${TEACHER_SESSION_COOKIE}=${token(userId)}` },
  });
}

/** Isolated Auth and database. `status` is what the paid-access function answers. */
function backend(userId: string, status: (() => Response | Promise<Response>) | unknown) {
  const calls: string[] = [];
  const fetcher = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    assert.equal(headers.get('authorization'), 'Bearer ' + token(userId));
    assert.equal(headers.get('apikey'), config.supabaseAnonKey);
    if (url === config.supabaseUrl + '/auth/v1/user') {
      calls.push('auth');
      return Response.json({ id: userId, email: 'teacher@example.test', email_confirmed_at: '2026-01-01T00:00:00Z',
        app_metadata: { provider: 'google' }, identities: [{ provider: 'google', user_id: userId }] });
    }
    assert.match(url, /^https:\/\/testproject\.supabase\.co\/rest\/v1\/rpc\/noam_teacher_access_(status|bind)$/);
    assert.equal(init?.method, 'POST');
    assert.equal(init?.body, '{}', 'The browser sends nothing that could claim a payment');
    assert.equal(init?.redirect, 'error');
    calls.push(url.endsWith('_bind') ? 'bind' : 'status');
    return typeof status === 'function' ? (status as () => Response)() : Response.json(status);
  };
  return { calls, options: { config, fetch: fetcher as typeof fetch, now: () => NOW } };
}

test('an anonymous request is refused without contacting Auth or the database', async () => {
  let fetches = 0;
  const result = await requirePaidTeacher(new Request('https://www.noamdoronmath.co.il/teachers/start'), {
    config, fetch: (async () => { fetches++; throw new Error('unexpected'); }) as typeof fetch,
  });
  assert.deepEqual(result, { ok: false, status: 401, code: 'TEACHER_SIGN_IN_REQUIRED' });
  assert.equal(fetches, 0);
});

test('the owner account enters without a paid-access lookup', async () => {
  const { calls, options } = backend(config.ownerUserId, () => { throw new Error('owner must not be looked up'); });
  const result = await requirePaidTeacher(signedIn(config.ownerUserId), options);
  assert.equal(result.ok, true);
  assert.ok(result.ok);
  assert.equal(result.entitlement, 'owner');
  assert.equal(result.paidUntil, null);
  assert.deepEqual([result.plan, result.periodStart, result.cancelRequestedAt, result.cancelNotifiedAt], [null, null, null, null]);
  assert.deepEqual([result.renewing, result.pendingCancelNotice], [false, null], 'the owner has no standing order and no notice');
  assert.deepEqual(calls, ['auth']);
});

test('an active paid period opens the tools and reports its plan and end', async () => {
  for (const plan of ['monthly', 'yearly'] as const) {
    const { calls, options } = backend(TEACHER, { active: true, plan, expiresAt: FUTURE });
    const result = await requirePaidTeacher(signedIn(TEACHER), options);
    assert.ok(result.ok);
    assert.equal(result.userId, TEACHER);
    assert.equal(result.entitlement, 'paid');
    assert.equal(result.plan, plan);
    assert.equal(result.paidUntil, FUTURE);
    // The database that has not been migrated yet reports no start and no cancellation.
    assert.deepEqual([result.periodStart, result.cancelRequestedAt, result.cancelNotifiedAt], [null, null, null]);
    // "Not reported" is told apart from "reported: none", so the fallback applies only to the first.
    assert.equal(result.renewing, null);
    assert.equal(result.pendingCancelNotice, undefined);
    assert.equal('pendingCancelNotice' in result, true);
    assert.deepEqual(calls, ['auth', 'status']);
  }
});

test('the period start and the cancellation are reported when the database sends them, and may be null', async () => {
  const sent = { active: true, plan: 'monthly', expiresAt: '2026-12-06T08:00:00+00:00',
    startsAt: '2026-11-01T08:00:00.123456+00:00', cancelRequestedAt: '2026-11-02T09:30:00+00:00', cancelNotifiedAt: '2026-11-02T09:30:02Z' };
  const full = await requirePaidTeacher(signedIn(TEACHER), backend(TEACHER, sent).options);
  assert.ok(full.ok);
  assert.equal(full.paidUntil, '2026-12-06T08:00:00.000Z');
  assert.equal(full.periodStart, '2026-11-01T08:00:00.123Z');
  assert.equal(full.cancelRequestedAt, '2026-11-02T09:30:00.000Z');
  assert.equal(full.cancelNotifiedAt, '2026-11-02T09:30:02.000Z');

  // After the migration, a plan that was not cancelled sends explicit nulls.
  const running = await requirePaidTeacher(signedIn(TEACHER),
    backend(TEACHER, { ...sent, cancelRequestedAt: null, cancelNotifiedAt: null }).options);
  assert.ok(running.ok);
  assert.equal(running.periodStart, '2026-11-01T08:00:00.123Z');
  assert.deepEqual([running.cancelRequestedAt, running.cancelNotifiedAt], [null, null]);

  const bare = await requirePaidTeacher(signedIn(TEACHER),
    backend(TEACHER, { ...sent, startsAt: null, cancelRequestedAt: undefined, cancelNotifiedAt: null }).options);
  assert.ok(bare.ok);
  assert.deepEqual([bare.periodStart, bare.cancelRequestedAt, bare.cancelNotifiedAt], [null, null, null]);
});

test('the standing order and the unreported cancellation are read apart from the period the status chose', async () => {
  // A yearly period that outlives a cancelled monthly one whose notice is still owed.
  const yearly = { active: true, plan: 'yearly', expiresAt: '2027-10-01T08:00:00+00:00', startsAt: '2026-10-01T08:00:00+00:00',
    cancelRequestedAt: null, cancelNotifiedAt: null, renewing: false,
    pendingCancelNotice: { expiresAt: '2026-12-01T08:00:00+00:00', cancelRequestedAt: '2026-11-02T09:00:00.5+00:00' } };
  const owed = await requirePaidTeacher(signedIn(TEACHER), backend(TEACHER, yearly).options);
  assert.ok(owed.ok);
  assert.equal(owed.plan, 'yearly');
  assert.equal(owed.cancelRequestedAt, null, 'the chosen yearly row carries no cancellation');
  assert.equal(owed.renewing, false);
  assert.deepEqual(owed.pendingCancelNotice, { paidUntil: '2026-12-01T08:00:00.000Z', cancelRequestedAt: '2026-11-02T09:00:00.500Z' });

  // The same account before it cancelled: the monthly standing order still renews under the yearly headline.
  const renewing = await requirePaidTeacher(signedIn(TEACHER), backend(TEACHER, { ...yearly, renewing: true, pendingCancelNotice: null }).options);
  assert.ok(renewing.ok);
  assert.equal(renewing.renewing, true);
  assert.equal(renewing.pendingCancelNotice, null, 'reported: nothing is owed');

  // A wrong kind in either key makes the whole answer unclear, like the other optional keys.
  const lines: string[] = [];
  const original = console.error;
  console.error = (line: string) => { lines.push(line); };
  try {
    for (const wrong of [
      { renewing: 'true' }, { renewing: 1 }, { renewing: {} },
      { pendingCancelNotice: true }, { pendingCancelNotice: 'soon' }, { pendingCancelNotice: [] }, { pendingCancelNotice: {} },
      { pendingCancelNotice: { expiresAt: '2026-12-01T08:00:00Z' } },
      { pendingCancelNotice: { expiresAt: '2026-12-01T08:00:00Z', cancelRequestedAt: null } },
      { pendingCancelNotice: { expiresAt: 'soon', cancelRequestedAt: '2026-11-02T09:00:00Z' } },
      { pendingCancelNotice: { expiresAt: 1796112000, cancelRequestedAt: '2026-11-02T09:00:00Z' } },
    ]) {
      assert.deepEqual(await requirePaidTeacher(signedIn(TEACHER), backend(TEACHER, { ...yearly, renewing: true, pendingCancelNotice: null, ...wrong }).options),
        { ok: false, status: 503, code: 'TEACHER_AUTH_UNAVAILABLE' }, JSON.stringify(wrong));
    }
  } finally {
    console.error = original;
  }
  assert.equal(lines.length, 11);
  for (const line of lines) assert.deepEqual(JSON.parse(line), { event: 'teacher-paid-access', code: 'LOOKUP_FAILED', reason: 'answer-shape' });
});

test('the paid lookup for an identity Auth already verified asks the database only', async () => {
  const identity = { ok: true as const, userId: TEACHER, expiresAt: Math.floor(NOW / 1000) + 600, email: 'teacher@example.test' };
  const paid = backend(TEACHER, { active: true, plan: 'yearly', expiresAt: FUTURE });
  const result = await paidAccessFor(signedIn(TEACHER), identity, paid.options);
  assert.ok(result.ok);
  assert.deepEqual([result.entitlement, result.plan, result.email], ['paid', 'yearly', 'teacher@example.test']);
  assert.deepEqual(paid.calls, ['status'], 'Auth is not asked a second time');

  const unpaid = backend(TEACHER, { active: false });
  const unpaidResult = await paidAccessFor(signedIn(TEACHER), identity, unpaid.options);
  assert.ok(unpaidResult.ok);
  assert.equal(unpaidResult.entitlement, 'paid');
  assert.equal(unpaidResult.plan, null);

  const owner = backend(config.ownerUserId, () => { throw new Error('owner must not be looked up'); });
  const ownerResult = await paidAccessFor(signedIn(config.ownerUserId), { ...identity, userId: config.ownerUserId }, owner.options);
  assert.ok(ownerResult.ok);
  assert.equal(ownerResult.entitlement, 'owner');
  assert.deepEqual(owner.calls, []);
});

test('pages bind an unbound paid row to the account, APIs only read', async () => {
  const page = backend(TEACHER, { active: true, plan: 'yearly', expiresAt: FUTURE });
  assert.equal((await requirePaidTeacher(signedIn(TEACHER), { ...page.options, bind: true })).ok, true);
  assert.deepEqual(page.calls, ['auth', 'bind']);
  const api = backend(TEACHER, { active: true, plan: 'yearly', expiresAt: FUTURE });
  assert.equal((await requirePaidTeacher(signedIn(TEACHER), api.options)).ok, true);
  assert.deepEqual(api.calls, ['auth', 'status']);
});

test('a signed-in Google account without an active paid period gets the free tools, not a payment demand', async () => {
  for (const status of [
    { active: false, plan: null, expiresAt: null },
    { active: false },
    // The database says active but the period already ended: the site clock is a second fence.
    { active: true, plan: 'monthly', expiresAt: '2026-12-01T09:59:59Z' },
    { active: true, plan: 'yearly', expiresAt: new Date(NOW).toISOString() },
  ]) {
    const { options } = backend(TEACHER, status);
    const result = await requirePaidTeacher(signedIn(TEACHER), options);
    assert.ok(result.ok, JSON.stringify(status));
    assert.equal(result.plan, null);
    assert.equal(result.paidUntil, null);
  }
});

test('every unclear database answer fails closed', async (t) => {
  t.mock.method(console, 'error', () => {});
  const unclear: Array<unknown | (() => Response | Promise<Response>)> = [
    null, [], 'active', 1, {},
    { active: 'true', plan: 'yearly', expiresAt: FUTURE },
    { active: 1, plan: 'yearly', expiresAt: FUTURE },
    { active: true, plan: 'lifetime', expiresAt: FUTURE },
    { active: true, plan: 'yearly' },
    { active: true, plan: 'yearly', expiresAt: 'soon' },
    { active: true, plan: 'yearly', expiresAt: 4102444800 },
    // The optional times may be absent or null, never a value of another kind.
    { active: true, plan: 'monthly', expiresAt: FUTURE, startsAt: 1793520000 },
    { active: true, plan: 'monthly', expiresAt: FUTURE, startsAt: 'last month' },
    { active: true, plan: 'monthly', expiresAt: FUTURE, cancelRequestedAt: true },
    { active: true, plan: 'monthly', expiresAt: FUTURE, cancelRequestedAt: 'yes' },
    { active: true, plan: 'monthly', expiresAt: FUTURE, cancelNotifiedAt: {} },
    () => new Response('not json', { status: 200 }),
    () => new Response('{"active":true,"plan":"yearly","expiresAt":"' + FUTURE + '","pad":"' + 'x'.repeat(3000) + '"}'),
    () => new Response('{"code":"PGRST202"}', { status: 404 }),
    () => new Response('{}', { status: 403 }),
    () => new Response('{}', { status: 500 }),
    () => { throw new Error('network down'); },
  ];
  for (const status of unclear) {
    const { options } = backend(TEACHER, status);
    const result = await requirePaidTeacher(signedIn(TEACHER), options);
    assert.deepEqual(result, { ok: false, status: 503, code: 'TEACHER_AUTH_UNAVAILABLE' },
      typeof status === 'function' ? String(status) : JSON.stringify(status));
  }
});

test('a session the database refuses is "unavailable", never "sign in again" (no redirect loop)', async (t) => {
  const lines: string[] = [];
  t.mock.method(console, 'error', (line: string) => lines.push(line));
  for (const code of [401, 403]) {
    const { options } = backend(TEACHER, () => new Response('{"secret":"x"}', { status: code }));
    assert.deepEqual(await requirePaidTeacher(signedIn(TEACHER), options),
      { ok: false, status: 503, code: 'TEACHER_AUTH_UNAVAILABLE' });
  }
  assert.deepEqual(lines.map((line) => JSON.parse(line)), [
    { event: 'teacher-paid-access', code: 'LOOKUP_FAILED', reason: 'http-401' },
    { event: 'teacher-paid-access', code: 'LOOKUP_FAILED', reason: 'http-403' },
  ]);
  for (const line of lines) assert.doesNotMatch(line, /synthetic|teacher@|99999999/);
});

function hangingLookup(t: TestContext, stall: 'headers' | 'body') {
  t.mock.method(console, 'error', () => {});
  const { options } = backend(TEACHER, null);
  const fetcher: typeof fetch = (input, init) => {
    if (!String(input).includes('/rest/v1/rpc/')) return options.fetch(input, init);
    if (stall === 'headers') return new Promise<Response>(() => {});
    // Headers arrive at once; the body never ends and ignores the abort signal.
    return Promise.resolve(new Response(new ReadableStream({ start(controller) {
      controller.enqueue(new TextEncoder().encode('{"active":true,'));
    } }), { status: 200 }));
  };
  return { ...options, fetch: fetcher, timeoutMs: 25 };
}

test('a lookup whose headers never arrive is abandoned and denies access', async (t) => {
  const started = Date.now();
  const result = await requirePaidTeacher(signedIn(TEACHER), hangingLookup(t, 'headers'));
  assert.deepEqual(result, { ok: false, status: 503, code: 'TEACHER_AUTH_UNAVAILABLE' });
  assert.ok(Date.now() - started < 2000);
});

test('a lookup whose body stalls is abandoned on time and denies access', async (t) => {
  const started = Date.now();
  const result = await requirePaidTeacher(signedIn(TEACHER), hangingLookup(t, 'body'));
  assert.deepEqual(result, { ok: false, status: 503, code: 'TEACHER_AUTH_UNAVAILABLE' });
  assert.ok(Date.now() - started < 2000, 'the timeout covers the body read too');
});

test('page answers: unpaid goes to the purchase page, unavailable is a page with no redirect, the rest to sign-in', async () => {
  const login = '/teachers/login?returnTo=%2Fteachers%2Fapp';
  const unpaid = paidTeacherPageRedirect({ ok: false, status: 402, code: 'TEACHER_PAYMENT_REQUIRED' }, login);
  assert.equal(unpaid.status, 303);
  assert.equal(unpaid.headers.get('location'), TEACHER_PURCHASE_PATH);
  assert.equal(TEACHER_PURCHASE_PATH, '/payment');
  const down = paidTeacherPageRedirect({ ok: false, status: 503, code: 'TEACHER_AUTH_UNAVAILABLE' }, login);
  assert.equal(down.status, 503);
  assert.equal(down.headers.has('location'), false, 'no redirect: sign-in would send the teacher straight back');
  assert.match(await down.text(), /אזור המורים אינו זמין כרגע/);
  for (const [key, value] of Object.entries(TEACHER_PRIVATE_HEADERS)) assert.equal(down.headers.get(key), value);
  for (const failure of [
    { ok: false, status: 401, code: 'TEACHER_SIGN_IN_REQUIRED' },
    { ok: false, status: 403, code: 'TEACHER_ACCESS_DENIED' },
  ] as const) {
    const response = paidTeacherPageRedirect(failure, login);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('location'), login);
  }
  for (const [key, value] of Object.entries(TEACHER_PRIVATE_HEADERS)) assert.equal(unpaid.headers.get(key), value);
});

test('every teacher tool route asks for paid access; none opens on a Google account alone', () => {
  const read = (path: string) => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
  const tools = [
    'pages/teachers/start.astro',
    'pages/teachers/app.ts',
    'pages/teachers/generate.astro',
    'pages/teachers/subscription.astro',
    'pages/api/teacherQuestionManifest.ts',
    'pages/api/teacherWordQuestions.ts',
    'pages/api/teacherAnswerDocument.ts',
    'pages/api/noamSiteCompanion.ts',
    'lib/teacherGeneration.ts',
    'lib/teacherSubscriptionCancel.ts',
  ];
  for (const file of tools) {
    const source = read(file);
    assert.match(source, /requirePaidTeacher/, file + ' must check paid access');
    assert.doesNotMatch(source, /requireGoogleTeacher/, file + ' must not open on a Google account alone');
  }
  for (const file of ['pages/teachers/start.astro', 'pages/teachers/app.ts', 'pages/teachers/generate.astro', 'pages/teachers/subscription.astro']) {
    assert.match(read(file), /requirePaidTeacher\([^)]*\{ bind: true \}\)/, file + ' binds the paid row on entry');
  }
  // A new route under these folders must be classified here before it ships.
  assert.match(read('middleware.ts'), /if \(gameEntry\) return withPaidGameAccess\(/);
  // These public, digest-addressed PNGs previously came directly from public/.
  // Only the existing image path can use the pack responder. Further routes in
  // this directory must be classified explicitly, like any other teacher tool.
  const figures = 'pages/teachers/word-figures';
  assert.deepEqual(readdirSync(new URL('../src/' + figures, import.meta.url)), ['[...asset].ts']);
  const imageRoute = read(figures + '/[...asset].ts');
  assert.match(imageRoute, /createWordFigureResponder\(packs\)/);
  assert.match(imageRoute, /export const GET: APIRoute = .*respond\(params\.asset, request\)/);
  assert.doesNotMatch(imageRoute, /teacherWordQuestions|teacher-word-content|openTeacherFile|export const (?:POST|ALL)/);
  const known = new Set([...tools, figures, 'pages/teachers/games.astro', 'pages/teachers/login.astro', 'pages/teachers/index.html.ts',
    'pages/api/teacherSession.ts', 'pages/api/teacherGeneration.ts', 'pages/api/teacherSubscriptionCancel.ts']);
  const found = [
    ...readdirSync(new URL('../src/pages/teachers', import.meta.url)).map((name) => 'pages/teachers/' + name),
    ...readdirSync(new URL('../src/pages/api', import.meta.url)).filter((name) => /^teacher/i.test(name)).map((name) => 'pages/api/' + name),
  ];
  for (const file of found) assert.ok(known.has(file), file + ' is a new teacher route: decide whether it is paid and list it here');
  // The thin generation route delegates to the handler checked above and passes no authorize override.
  assert.match(read('pages/api/teacherGeneration.ts'), /handleTeacherGeneration\(request, \{/);
  assert.doesNotMatch(read('pages/api/teacherGeneration.ts'), /authorize/);
  // The thin cancel route delegates to the handler checked above, which asks for paid access before anything else.
  assert.match(read('pages/api/teacherSubscriptionCancel.ts'), /handleTeacherSubscriptionCancel\(request, \{/);
  const cancelHandler = read('lib/teacherSubscriptionCancel.ts');
  const handlerStart = cancelHandler.indexOf('export async function handleTeacherSubscriptionCancel');
  assert.ok(handlerStart > 0);
  assert.match(cancelHandler.slice(handlerStart).split('\n').slice(1, 6).join('\n'), /const access = await requirePaidTeacher\(request, deps\.access\);/);
  // The two public entries never serve tool content.
  assert.doesNotMatch(read('pages/teachers/login.astro'), /wizard|generation-form/);
  assert.match(read('pages/teachers/index.html.ts'), /status: 307/);
});

/** Real page and handler code, with Auth and the database isolated on globalThis.fetch. */
function unpaidNetwork(t: TestContext, paid: unknown, onOther?: (url: string) => void) {
  const { TEACHER_ACCESS_CONFIG: live } = configModule;
  const sessionToken = 'header.' + Buffer.from(JSON.stringify({ sub: TEACHER, iss: live.supabaseUrl + '/auth/v1',
    aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 600 })).toString('base64url') + '.synthetic-signature';
  t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === live.supabaseUrl + '/auth/v1/user') return Response.json({ id: TEACHER, email: 'teacher@example.test',
      email_confirmed_at: '2026-01-01T00:00:00Z', app_metadata: { provider: 'google' },
      identities: [{ provider: 'google', user_id: TEACHER, identity_data: { email: 'Teacher.Google@example.test' } }] });
    if (url.startsWith(live.supabaseUrl + '/rest/v1/rpc/noam_teacher_access_')) return Response.json(paid);
    onOther?.(url);
    throw new Error('unexpected request ' + url);
  });
  return { cookie: `${TEACHER_SESSION_COOKIE}=${sessionToken}` };
}
const configModule = await import('../src/lib/teacherAccessConfig');
const UNPAID = { active: false, plan: null, expiresAt: null };

test('the real /teachers/app route serves the wizard to a signed-in teacher without a subscription', async (t) => {
  // app.ts imports the wizard page with Vite's ?raw suffix; bundle the real
  // route with a stub page so plain Node can run it.
  const { build } = await import('esbuild');
  const entry = new URL('../src/pages/teachers/app.ts', import.meta.url);
  const bundled = await build({
    entryPoints: [entry.pathname], bundle: true, write: false, format: 'esm', platform: 'node',
    plugins: [{ name: 'raw-page', setup(builder) {
      builder.onResolve({ filter: /\.html\?raw$/ }, (args) => ({ path: args.path, namespace: 'raw' }));
      builder.onLoad({ filter: /.*/, namespace: 'raw' }, () => ({ loader: 'js',
        contents: 'export default "<html><body>PRIVATE_WIZARD</body></html>";' }));
    } }],
  });
  const { GET } = await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`) as
    { GET: (context: { request: Request; url: URL }) => Promise<Response> };
  const { cookie } = unpaidNetwork(t, UNPAID);
  const url = new URL('https://www.noamdoronmath.co.il/teachers/app?grade=7');
  const response = await GET({ request: new Request(url, { headers: { cookie } }), url });
  assert.equal(response.status, 200);
  assert.match(await response.text(), /PRIVATE_WIZARD/);
  assert.equal(response.headers.get('location'), null);
  // The same route serves the wizard once the database reports a paid period.
  t.mock.restoreAll();
  const paid = unpaidNetwork(t, { active: true, plan: 'monthly', expiresAt: new Date(Date.now() + 86400000).toISOString() });
  const open = await GET({ request: new Request(url, { headers: { cookie: paid.cookie } }), url });
  assert.equal(open.status, 200);
  const wizard = await open.text();
  assert.match(wizard, /PRIVATE_WIZARD/);
  // A paying teacher still gets the link to cancel. A free account does not.
  assert.match(wizard, /<a href="\/teachers\/subscription" data-subscription-link>המנוי שלי: חודשי, [^<]*\d{1,2}\.\d{1,2}\.\d{4}<\/a><button type="button" data-teacher-logout>/);
});

test('an unpaid teacher is not charged, and the generator stays closed before any worker work', async (t) => {
  const { handleTeacherGeneration } = await import('../src/lib/teacherGeneration');
  const touched: string[] = [];
  const { cookie } = unpaidNetwork(t, UNPAID, (url) => touched.push(url));
  const deps = {
    loadCurriculum: async () => { touched.push('curriculum'); throw new Error('must not load'); },
    verifyBot: async () => { touched.push('bot'); return true; },
    enqueueKey: 'synthetic-service-key',
    wake: async () => { touched.push('wake'); return 'accepted' as const; },
  };
  const request = new Request('https://www.noamdoronmath.co.il/api/teacherGeneration', {
    method: 'POST', headers: { 'content-type': 'application/json', cookie, origin: 'https://www.noamdoronmath.co.il' }, body: '{}',
  });
  const response = await handleTeacherGeneration(request, deps as Parameters<typeof handleTeacherGeneration>[1]);
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { ok: false, code: 'GENERATION_COMING_SOON' });
  assert.deepEqual(touched.filter((item) => item === 'curriculum' || item === 'bot' || item === 'wake'), []);
});

test('the access result carries the Google identity address that payments are matched by', async () => {
  const { options } = backend(TEACHER, null);
  const fetcher: typeof fetch = async (input, init) => String(input).endsWith('/auth/v1/user')
    ? Response.json({ id: TEACHER, email: 'primary@example.test', email_confirmed_at: '2026-01-01T00:00:00Z',
        app_metadata: { provider: 'google' },
        identities: [{ provider: 'google', user_id: TEACHER, identity_data: { email: 'Teacher.Google@example.test' } }] })
    : options.fetch(input, init);
  const { requireGoogleTeacher } = await import('../src/lib/teacherAccess');
  const result = await requireGoogleTeacher(signedIn(TEACHER), { ...options, fetch: fetcher });
  assert.ok(result.ok);
  assert.equal(result.email, 'Teacher.Google@example.test');
});

test('game links, iframe documents and old bookmarks open only after a current paid entitlement', async () => {
  const { gameEntryFor, withPaidGameAccess } = await import('../src/lib/teacherGameAccess');
  const { ALL_GAMES } = await import('../src/lib/eliyahuGames');
  assert.equal(gameEntryFor('/teachers'), undefined);
  assert.equal(gameEntryFor('/math-tools'), undefined);
  assert.equal(gameEntryFor('/teachers/games'), '/teachers/games');
  assert.equal(gameEntryFor('/games/eliyahu-pythagoras.html'), '/games/eliyahu-pythagoras');
  assert.equal(gameEntryFor('/g%61mes/achuzim/play'), '/games/achuzim');
  assert.equal(gameEntryFor('/unexpected', '/games/[slug]/play'), '/teachers/games');
  for (const game of ALL_GAMES) {
    assert.equal(gameEntryFor(game.playPath), '/games/' + game.slug);
    assert.equal(gameEntryFor('/games/' + game.slug), '/games/' + game.slug);
  }

  const document = 'private game body';
  for (const { who, status, http, target } of [
    { who: '', status: {}, http: 303, target: '/teachers/login?returnTo=%2Fgames%2Fachuzim' },
    { who: TEACHER, status: { active: false }, http: 200, target: null },
    { who: TEACHER, status: { active: true, plan: 'monthly', expiresAt: new Date(NOW - 1000).toISOString() }, http: 200, target: null },
    { who: TEACHER, status: () => new Response(null, { status: 503 }), http: 503, target: null },
    { who: TEACHER, status: { active: true, plan: 'monthly', expiresAt: FUTURE }, http: 200, target: null },
    { who: TEACHER, status: { active: true, plan: 'yearly', expiresAt: FUTURE }, http: 200, target: null },
    { who: config.ownerUserId, status: { active: false }, http: 200, target: null },
    { who: config.ownerUserId, status: { active: true, plan: 'yearly', expiresAt: FUTURE }, http: 200, target: null },
  ]) {
    const request = who ? signedIn(who) : new Request('https://www.noamdoronmath.co.il/games/achuzim/play');
    const { options } = backend(who, status);
    let serves = 0;
    const response = await withPaidGameAccess(request, '/games/achuzim', async () => {
      serves++;
      return new Response(document, { headers: { 'cache-control': 'public' } });
    }, (req, opts) => requirePaidTeacher(req, { ...options, ...opts }));
    assert.equal(response.status, http);
    assert.equal(response.headers.get('location'), target);
    assert.equal(serves, http === 200 ? 1 : 0);
    assert.equal((await response.text()).includes(document), http === 200);
    for (const [name, value] of Object.entries(TEACHER_PRIVATE_HEADERS)) assert.equal(response.headers.get(name), value);
  }
});
