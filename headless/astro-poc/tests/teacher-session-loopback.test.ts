import assert from 'node:assert/strict';
import test from 'node:test';
import { TEACHER_RETURN_COOKIE, sameOriginTeacherMutation } from '../src/lib/teacherSession';
import { launchBrowser, startReviewServer } from './helpers/landingMotion';

function requestAt(origin: string, headers: Record<string, string> = {}) {
  return new Request(origin + '/api/teacherSession', {
    method: 'POST', headers: { origin, host: new URL(origin).host, 'sec-fetch-site': 'same-origin', ...headers },
  });
}

test('only direct matching loopback origins use the teacher-session development callback', () => {
  for (const origin of ['http://127.0.0.1:4379', 'http://localhost:4000', 'https://[::1]:4443']) {
    const request = requestAt(origin);
    assert.equal(sameOriginTeacherMutation(request, true), true);
    assert.equal(sameOriginTeacherMutation(request), false);
    assert.equal(sameOriginTeacherMutation(request, false), false);
  }

  const origin = 'http://127.0.0.1:4379';
  const disallowed: Array<Record<string, string>> = [
    { origin: 'http://localhost:4379' }, { origin: 'http://127.0.0.1:4380' },
    { origin: 'https://127.0.0.1:4379' }, { host: '127.0.0.1:4380' }, { host: '' },
    { 'sec-fetch-site': 'cross-site' }, { forwarded: 'proto=http' },
    { 'x-forwarded-host': '127.0.0.1:4379' }, { 'x-forwarded-proto': 'http' },
    { 'x-wix-forwarded-url': origin + '/api/teacherSession' },
  ];
  for (const headers of disallowed) {
    assert.equal(sameOriginTeacherMutation(requestAt(origin, headers), true), false, JSON.stringify(headers));
  }
  assert.equal(sameOriginTeacherMutation(requestAt('http://example.test:4379'), true), false);
});

test('Astro dev starts Google on the same loopback port and Chromium stores and clears its secure return cookie', { timeout: 150000 }, async t => {
  const server = await startReviewServer('/privacy');
  t.after(() => server.stop());
  const browser = await launchBrowser();
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', req => {
    if (new URL(req.url()).origin === server.origin) void req.continue();
    else void req.abort();
  });
  await page.goto(server.origin + '/privacy', { waitUntil: 'domcontentloaded' });

  const post = (body: Record<string, unknown>) => page.evaluate(async (data) => {
    const response = await fetch('/api/teacherSession', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data),
    });
    return { status: response.status, body: await response.json() };
  }, body);
  const start = { action: 'start', siteAccount: true, returnTo: '/worksheets?grade=8' };
  assert.deepEqual(await post(start), {
    status: 200, body: { redirectTo: server.origin + '/teachers/login' },
  });
  const pending = (await browser.cookies()).find(cookie => cookie.name === TEACHER_RETURN_COOKIE);
  assert.ok(pending, 'Chromium accepted the __Host- cookie on HTTP loopback');
  assert.equal(decodeURIComponent(pending.value), 'site:' + start.returnTo);
  assert.equal(pending.httpOnly, true);
  assert.equal(pending.secure, true);
  assert.equal(pending.sameSite, 'Lax');
  assert.deepEqual(await post({ action: 'logout' }), { status: 200, body: { ok: true } });
  assert.ok(!(await browser.cookies()).some(cookie => cookie.name === TEACHER_RETURN_COOKIE));

  assert.equal((await post(start)).status, 200);
  assert.equal(await page.evaluate(async () => (await fetch('/api/teacherSession', { method: 'DELETE' })).status), 204);
  assert.ok(!(await browser.cookies()).some(cookie => cookie.name === TEACHER_RETURN_COOKIE));
});
