/**
 * Paid access to the teacher tools. A verified Google account identifies the
 * teacher; only an active paid period (or the owner account) opens the tools.
 * Every unclear answer from the database must deny access.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { TEACHER_PRIVATE_HEADERS, TEACHER_SESSION_COOKIE } from '../src/lib/teacherAccess';
import {
  TEACHER_PURCHASE_PATH,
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
    assert.deepEqual(calls, ['auth', 'status']);
  }
});

test('pages bind an unbound paid row to the account, APIs only read', async () => {
  const page = backend(TEACHER, { active: true, plan: 'yearly', expiresAt: FUTURE });
  assert.equal((await requirePaidTeacher(signedIn(TEACHER), { ...page.options, bind: true })).ok, true);
  assert.deepEqual(page.calls, ['auth', 'bind']);
  const api = backend(TEACHER, { active: true, plan: 'yearly', expiresAt: FUTURE });
  assert.equal((await requirePaidTeacher(signedIn(TEACHER), api.options)).ok, true);
  assert.deepEqual(api.calls, ['auth', 'status']);
});

test('a signed-in Google account without an active paid period gets 402', async () => {
  for (const status of [
    { active: false, plan: null, expiresAt: null },
    { active: false },
    // The database says active but the period already ended: the site clock is a second fence.
    { active: true, plan: 'monthly', expiresAt: '2026-12-01T09:59:59Z' },
    { active: true, plan: 'yearly', expiresAt: new Date(NOW).toISOString() },
  ]) {
    const { options } = backend(TEACHER, status);
    assert.deepEqual(await requirePaidTeacher(signedIn(TEACHER), options),
      { ok: false, status: 402, code: 'TEACHER_PAYMENT_REQUIRED' }, JSON.stringify(status));
  }
});

test('every unclear database answer fails closed', async () => {
  const unclear: Array<unknown | (() => Response | Promise<Response>)> = [
    null, [], 'active', 1, {},
    { active: 'true', plan: 'yearly', expiresAt: FUTURE },
    { active: 1, plan: 'yearly', expiresAt: FUTURE },
    { active: true, plan: 'lifetime', expiresAt: FUTURE },
    { active: true, plan: 'yearly' },
    { active: true, plan: 'yearly', expiresAt: 'soon' },
    { active: true, plan: 'yearly', expiresAt: 4102444800 },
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

test('a session the database no longer accepts returns to sign-in', async () => {
  const { options } = backend(TEACHER, () => new Response('{}', { status: 401 }));
  assert.deepEqual(await requirePaidTeacher(signedIn(TEACHER), options),
    { ok: false, status: 401, code: 'TEACHER_SIGN_IN_REQUIRED' });
});

test('a paid-access lookup that hangs is abandoned and denies access', async () => {
  const { options } = backend(TEACHER, () => new Promise<Response>(() => {}));
  const hanging: typeof fetch = (input, init) => String(input).includes('/rest/v1/rpc/')
    ? new Promise<Response>((_, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))))
    : options.fetch(input, init);
  const result = await requirePaidTeacher(signedIn(TEACHER), { ...options, fetch: hanging, timeoutMs: 20 });
  assert.deepEqual(result, { ok: false, status: 503, code: 'TEACHER_AUTH_UNAVAILABLE' });
});

test('page redirects: unpaid goes to the purchase page, everything else back to sign-in', () => {
  const login = '/teachers/login?returnTo=%2Fteachers%2Fapp';
  const unpaid = paidTeacherPageRedirect({ ok: false, status: 402, code: 'TEACHER_PAYMENT_REQUIRED' }, login);
  assert.equal(unpaid.status, 303);
  assert.equal(unpaid.headers.get('location'), TEACHER_PURCHASE_PATH);
  assert.equal(TEACHER_PURCHASE_PATH, '/payment');
  for (const failure of [
    { ok: false, status: 401, code: 'TEACHER_SIGN_IN_REQUIRED' },
    { ok: false, status: 403, code: 'TEACHER_ACCESS_DENIED' },
    { ok: false, status: 503, code: 'TEACHER_AUTH_UNAVAILABLE' },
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
    'pages/api/teacherQuestionManifest.ts',
    'pages/api/teacherWordQuestions.ts',
    'pages/api/noamSiteCompanion.ts',
    'lib/teacherGeneration.ts',
  ];
  for (const file of tools) {
    const source = read(file);
    assert.match(source, /requirePaidTeacher/, file + ' must check paid access');
    assert.doesNotMatch(source, /requireGoogleTeacher/, file + ' must not open on a Google account alone');
  }
  for (const file of ['pages/teachers/start.astro', 'pages/teachers/app.ts', 'pages/teachers/generate.astro']) {
    assert.match(read(file), /requirePaidTeacher\([^)]*\{ bind: true \}\)/, file + ' binds the paid row on entry');
  }
  // A new route under these folders must be classified here before it ships.
  const known = new Set([...tools, 'pages/teachers/login.astro', 'pages/teachers/index.html.ts',
    'pages/api/teacherSession.ts', 'pages/api/teacherGeneration.ts']);
  const found = [
    ...readdirSync(new URL('../src/pages/teachers', import.meta.url)).map((name) => 'pages/teachers/' + name),
    ...readdirSync(new URL('../src/pages/api', import.meta.url)).filter((name) => /^teacher/i.test(name)).map((name) => 'pages/api/' + name),
  ];
  for (const file of found) assert.ok(known.has(file), file + ' is a new teacher route: decide whether it is paid and list it here');
  // The thin generation route delegates to the handler checked above and passes no authorize override.
  assert.match(read('pages/api/teacherGeneration.ts'), /handleTeacherGeneration\(request, \{/);
  assert.doesNotMatch(read('pages/api/teacherGeneration.ts'), /authorize/);
  // The two public entries never serve tool content.
  assert.doesNotMatch(read('pages/teachers/login.astro'), /wizard|generation-form/);
  assert.match(read('pages/teachers/index.html.ts'), /status: 307/);
});
