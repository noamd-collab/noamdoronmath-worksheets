import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { createContext } from 'astro/middleware';
import { GET, POST } from '../src/pages/api/teacherSession';
import { TEACHER_RETURN_COOKIE } from '../src/lib/teacherSession';
import { TEACHER_SESSION_COOKIE, sanitizeSiteAccountReturnTo } from '../src/lib/teacherAccess';
import { TEACHER_ACCESS_CONFIG } from '../src/lib/teacherAccessConfig';

// These Requests are passed directly to the production Astro routes, never sent over the network.
const origin = 'https://www.noamdoronmath.co.il';
const endpoint = origin + '/api/teacherSession';

function browserCookies() {
  const values = new Map<string, string>();
  async function request(body?: Record<string, unknown>) {
    const cookie = [...values].map(([name, value]) => name + '=' + encodeURIComponent(value)).join('; ');
    const request = new Request(endpoint, body === undefined ? { headers: { cookie } } : {
      method: 'POST', headers: { origin, cookie, 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    const context = createContext({ request, locals: {}, defaultLocale: 'he' });
    const response = await (body === undefined ? GET : POST)(context);
    for (const key of [TEACHER_RETURN_COOKIE, TEACHER_SESSION_COOKIE]) {
      const value = context.cookies.get(key)?.value;
      if (value === undefined) values.delete(key);
      else values.set(key, value);
    }
    assert.match(response.headers.get('cache-control') || '', /private, no-store/);
    assert.equal(response.headers.get('vary'), 'Cookie');
    return { status: response.status, data: await response.json() };
  }
  return { values, request };
}

function localProvider(t: TestContext) {
  type GoogleProfile = { full_name?: string; name?: string };
  const identities = new Map<string, { id: string; email: string; profile: GoogleProfile }>();
  let reads = 0;
  let available = true;
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    assert.equal(url, TEACHER_ACCESS_CONFIG.supabaseUrl + '/auth/v1/user');
    assert.equal(options.method, 'GET');
    if (!available) return new Response(null, { status: 503 });
    const bearer = new Headers(options.headers).get('authorization');
    const user = bearer?.startsWith('Bearer ') && identities.get(bearer.slice(7));
    if (!user) return new Response(null, { status: 401 });
    reads++;
    return Response.json({
      id: user.id, email: 'primary@example.test', email_confirmed_at: '2026-01-01T12:00:00Z',
      app_metadata: { provider: 'google' },
      user_metadata: { full_name: 'Editable profile name' },
      identities: [
        { provider: 'email', user_id: user.id, identity_data: { name: 'Other identity' } },
        { provider: 'google', user_id: 'unrelated', identity_data: { name: 'Other user' } },
        { provider: 'google', user_id: user.id, identity_data: { email: user.email, ...user.profile } },
      ],
    });
  });
  function session(identity: string, revision = 1, profile: GoogleProfile = {}) {
    const claims = { sub: identity, iss: TEACHER_ACCESS_CONFIG.supabaseUrl + '/auth/v1',
      aud: 'authenticated', jti: identity + '-' + revision, exp: Math.floor(Date.now() / 1000) + 300 };
    const token = 'fixture.' + Buffer.from(JSON.stringify(claims)).toString('base64url') + '.fixture';
    identities.set(token, { id: identity, email: identity + '@example.test', profile });
    return token;
  }
  function setAvailable(value: boolean) { available = value; }
  return { session, readCount: () => reads, setAvailable };
}

test('site OAuth start records the page; identity GET, POST and refresh preserve it until the callback', async t => {
  const provider = localProvider(t);
  const first = provider.session('first', 1, { full_name: ' נועם דורון ', name: 'Noam' });
  const second = provider.session('second', 1, { full_name: ' ', name: ' קורל ' });
  const { request, values } = browserCookies();
  assert.deepEqual(await request(), { status: 200, data: { status: 'signed-out', email: '' } });
  assert.equal(provider.readCount(), 0);
  await request({ accessToken: first });

  const destination = '/worksheets?level=hatzava&grade=8';
  const start = await request({ action: 'start', siteAccount: true, returnTo: destination + '&campaign=example' });
  assert.deepEqual(start, { status: 200, data: { redirectTo: origin + '/teachers/login' } });
  assert.equal(values.has(TEACHER_SESSION_COOKIE), false);
  assert.equal(values.get(TEACHER_RETURN_COOKIE), 'site:' + destination);
  assert.deepEqual((await request()).data, { status: 'signed-out', email: '' });
  const before = provider.readCount();
  for (const body of [{ action: 'identity', accessToken: first, displayName: 'Client input' }, undefined]) {
    assert.deepEqual(await request(body), { status: 200, data: { status: 'signed-in', email: 'first@example.test', displayName: 'נועם דורון' } });
    assert.equal(values.get(TEACHER_RETURN_COOKIE), 'site:' + destination);
  }
  assert.equal(provider.readCount(), before + 2);
  assert.deepEqual((await request({ action: 'refresh', accessToken: second })).data, { ok: true, identityChanged: true });
  assert.equal(values.get(TEACHER_SESSION_COOKIE), second);
  assert.equal(values.get(TEACHER_RETURN_COOKIE), 'site:' + destination);
  assert.deepEqual((await request({ action: 'identity', accessToken: second })).data,
    { status: 'signed-in', email: 'second@example.test', displayName: 'קורל' });

  const callback = await request({ accessToken: second, returnTo: '/different-page' });
  assert.deepEqual(callback, { status: 200, data: { ok: true, returnTo: destination, siteAccount: true } });
  assert.equal(values.has(TEACHER_RETURN_COOKIE), false);
  assert.deepEqual((await request({ accessToken: second, returnTo: '/aboutus', siteAccount: true })).data,
    { ok: true, returnTo: '/teachers/start' }, 'a callback cannot recreate the consumed site-wide destination');
});

test('teacher checkout remains on its original return policy; an expired session preserves a pending checkout', async t => {
  const token = localProvider(t).session('new-account');
  const { request, values } = browserCookies();
  const checkout = '/payment?plan=yearly';
  await request({ action: 'start', returnTo: checkout });
  await request({ action: 'identity', accessToken: token });
  assert.equal(values.get(TEACHER_RETURN_COOKIE), checkout);
  assert.deepEqual((await request({ action: 'expired' })).data, { ok: true });
  assert.equal(values.has(TEACHER_SESSION_COOKIE), false);
  assert.equal(values.get(TEACHER_RETURN_COOKIE), checkout);
  assert.deepEqual((await request({ accessToken: token })).data, { ok: true, returnTo: checkout });

  await request({ action: 'start', siteAccount: true, returnTo: '/learning.html' });
  await request({ action: 'identity', accessToken: token });
  const rejected = await request({ action: 'identity', accessToken: 'fixture.expired.session' });
  assert.equal(rejected.status, 401);
  assert.equal(values.has(TEACHER_SESSION_COOKIE), false);
  assert.equal(values.get(TEACHER_RETURN_COOKIE), 'site:/learning.html');
  await request({ action: 'logout' });
  assert.equal(values.size, 0);
});

test('temporary provider outage preserves a previously verified session and its pending site return', async t => {
  const provider = localProvider(t);
  const token = provider.session('returning');
  const rotated = provider.session('returning', 2);
  const other = provider.session('different');
  const { request, values } = browserCookies();
  const destination = '/teachers/generate?view=history';
  await request({ action: 'start', siteAccount: true, returnTo: destination });
  assert.equal((await request({ action: 'identity', accessToken: token })).data.email, 'returning@example.test');

  provider.setAvailable(false);
  for (const body of [
    undefined,
    { action: 'identity', accessToken: token },
    { action: 'refresh', accessToken: rotated },
  ]) {
    const failed = await request(body);
    assert.equal(failed.status, 503);
    assert.equal(failed.data.ok, false);
    assert.equal(values.get(TEACHER_SESSION_COOKIE), token);
    assert.equal(values.get(TEACHER_RETURN_COOKIE), 'site:' + destination);
  }

  provider.setAvailable(true);
  assert.deepEqual((await request()).data,
    { status: 'signed-in', email: 'returning@example.test', displayName: 'returning@example.test' });
  provider.setAvailable(false);
  assert.equal((await request({ action: 'identity', accessToken: other })).status, 503);
  assert.equal(values.has(TEACHER_SESSION_COOKIE), false);
  assert.equal(values.get(TEACHER_RETURN_COOKIE), 'site:' + destination);
  provider.setAvailable(true);
  assert.deepEqual((await request()).data, { status: 'signed-out', email: '' });
  assert.deepEqual((await request({ accessToken: other })).data, { ok: true, returnTo: destination, siteAccount: true });
});

test('site return destinations keep only permitted local paths and their relevant navigation fields', async t => {
  const token = localProvider(t).session('selected');
  const search = new URLSearchParams({ q: 'משוואה ריבועית', grade: '9' }).toString();
  const catalog = new URLSearchParams({
    grade: '9', q: 'משוואות', group: 'algebra', cross: '1', track: 'red', level: 'hatzava', topic: '12',
  }).toString();
  const selection = new URLSearchParams({
    grade: '8', topic: '19', minutes: '35',
    pick: Array.from({ length: 12 }, (_, i) => 'ex:0123456789abcdef0123456789abcdef:' + (i + 1)).join(','),
  }).toString();
  const cases = [
    ['/search?' + search + '&utm_source=example', '/search?' + search],
    ['/search/?grade=0&q=angles', '/search/?q=angles'],
    ['/search?q=' + 'x'.repeat(201), '/search?q=' + 'x'.repeat(200)],
    ['/worksheets?' + catalog + '&utm_source=example', '/worksheets?' + catalog],
    ['/worksheets?grade=7&track=red&cross=1', '/worksheets?grade=7&cross=1'],
    ['/teachers/generate?view=history&utm_source=example', '/teachers/generate?view=history'],
    ['/teachers/generate?view=other', '/teachers/generate'],
    ['/teachers', '/teachers'],
    // Teacher wizard bookmarks can carry more than one page of selected exercises.
    ['/teachers/app?' + selection + '&utm_source=example', '/teachers/app?' + selection],
    ['/learning.html?worksheet=angles&campaign=example', '/learning.html?worksheet=angles'],
    ['/payment?plan=monthly', '/payment?plan=monthly'],
    ['/payment?plan=unexpected', '/payment'],
    ['/games/achuzim', '/games/achuzim'],
    ['/post/' + encodeURIComponent('שברים'), '/post/' + encodeURIComponent('שברים')],
    ['https://external.example.test/worksheet', '/'],
    ['/api/teacherSession', '/'],
    ['/teachers/login', '/'],
  ];
  for (const [requested, expected] of cases) {
    assert.equal(sanitizeSiteAccountReturnTo(requested), expected, requested);
    const { request } = browserCookies();
    await request({ action: 'start', siteAccount: true, returnTo: requested });
    assert.deepEqual((await request({ accessToken: token })).data, { ok: true, returnTo: expected, siteAccount: true });
  }
});
