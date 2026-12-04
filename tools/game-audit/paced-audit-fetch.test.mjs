import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paceAuditFetch } from './paced-audit-fetch.mjs';

const base = 'https://game-audit.invalid';
function fakeClock() {
  let time = 0;
  return { now: () => time, wait: async ms => { time += ms; } };
}

test('serializes concurrent same-origin reads, preserving the requests and responses', async () => {
  const clock = fakeClock();
  const calls = [];
  const signal = AbortSignal.timeout(15000);
  const init = { signal, redirect: 'manual', headers: { 'x-audit': 'test' } };
  const inputs = [base + '/one', new URL('/two', base), new Request(base + '/three', {method: 'HEAD'})];
  const reply = new Response(null, {status: 303, headers: {location: '/teachers/login'}});
  let active = 0;
  const fetch = paceAuditFetch(base, async (input, opts) => {
    assert.equal(++active, 1);
    calls.push([input, opts, clock.now()]);
    await Promise.resolve();
    active--;
    return reply;
  }, clock);
  const result = await Promise.all(inputs.map(input => fetch(input, init)));
  assert.deepEqual(calls.map(call => call[2]), [0, 1500, 3000]);
  inputs.forEach((input, i) => {
    assert.equal(calls[i][0], input);
    assert.equal(calls[i][1], init);
    assert.equal(result[i], reply);
  });
});

test('first 429 closes its body and stops every queued and future request', async () => {
  let calls = 0, cancelled = false;
  const fetch = paceAuditFetch(base, async () => {
    calls++;
    const body = new ReadableStream({ cancel() { cancelled = true; } });
    return new Response(body, {status: 429, headers: {'retry-after': '20'}});
  }, fakeClock());
  const batch = [1,2,3,4].map(id => fetch(base + '/' + id));
  for (const failure of await Promise.allSettled(batch)) {
    assert.equal(failure.status, 'rejected');
    assert.match(failure.reason.message, /HTTP 429.*incomplete.*20s/);
  }
  await assert.rejects(fetch(base + '/five'), /HTTP 429/);
  assert.equal(calls, 1);
  assert.equal(cancelled, true);
});

test('honors the original timeout while waiting and keeps non-429 results visible', async () => {
  const controller = new AbortController();
  let calls = 0;
  const fetch = paceAuditFetch(base, async () => {calls++; return new Response(null, {status: 503});}, {
    now: () => 0, wait: async (ms, _, {signal}) => {
      assert.equal(ms, 1500);
      assert.equal(signal, controller.signal);
      controller.abort(new Error('original request deadline'));
    }
  });
  assert.equal((await fetch(base+'/one')).status, 503);
  await assert.rejects(fetch(base+'/two', {signal: controller.signal}), /original request deadline/);
  assert.equal(calls, 1);
});

test('other origins and non-read methods are passed through unchanged', async () => {
  const clock = fakeClock();
  const calls = [];
  const fetch = paceAuditFetch(base, async (input, init) => {
    calls.push([input, init, clock.now()]);
    return new Response(null, {status: 200});
  }, clock);
  await fetch(base);
  const request = new Request('https://elsewhere.invalid/', {method: 'GET'});
  await fetch(request);
  const init = {method: 'POST'};
  await fetch(base, init);
  assert.deepEqual(calls, [[base, undefined, 0], [request, undefined, 0], [base, init, 0]]);
});
