import assert from 'node:assert/strict';
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { contactVerification, handleContactBot, type ContactBotDeps, type Queue } from '../src/lib/contactBot';

const origin = 'https://www.noamdoronmath.co.il';
const capability = () => randomBytes(32).toString('hex');
const readToken = capability(), workerToken = capability(), ticketId = randomUUID();
const deps = (queue: Queue): ContactBotDeps => ({
  queue, workerToken, visitorSalt: capability(), siteKey: 'test-public-key',
  siteHost: 'www.noamdoronmath.co.il', visitorIp: '192.0.2.1', verify: async token => token === 'proof',
});
const post = (body: Record<string, unknown>, headers: Record<string, string> = {}) =>
  new Request(origin, { method: 'POST', headers: { origin, 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
const browser = { ticketId, readToken, message: 'שאלה על האתר', allowOwnerHandoff: false, botVerification: { provider: 'recaptcha-v3', token: 'proof' } };

describe('private website contact', () => {
  it('hands only a verified question and scoped digests to the queue', async () => {
    const calls: Array<{ action: string, data: Record<string, unknown> }> = [];
    const d = deps(async (action, data) => { calls.push({ action, data }); return { ok: true }; });
    assert.equal((await handleContactBot('ask', post(browser, { origin: 'https://example.test' }), d)).status, 403);
    assert.equal((await handleContactBot('ask', post({ ...browser, botVerification: {} }), d)).status, 403);
    assert.equal((await handleContactBot('ask', post({ ...browser, message: 'x'.repeat(24000) }), d)).status, 400);
    assert.equal((await handleContactBot('ask', post({ ...browser, allowOwnerHandoff: 'true' }), d)).status, 400);
    assert.equal(calls.length, 0);
    const res = await handleContactBot('ask', post({ ...browser, personalEmail: 'ignored' }), d);
    assert.equal(res.status, 202);
    assert.match(res.headers.get('cache-control') || '', /no-store/);
    assert.equal(calls[0].action, 'enqueue');
    assert.deepEqual(Object.keys(calls[0].data).sort(), ['allowOwnerHandoff', 'message', 'readHash', 'ticketId', 'visitorHash']);
    assert.equal(calls[0].data.readHash, createHash('sha256').update(readToken).digest('hex'));
    assert.equal(calls[0].data.allowOwnerHandoff, false);
    assert.equal(calls[0].data.visitorHash, createHmac('sha256', d.visitorSalt).update('contact-bot-ip/192.0.2.1').digest('hex'));
  });
  it('offers a fresh verification only for the exact isolated Google browser error', async () => {
    const assessment = { errorCodes: ['browser-error'], score: null, hostname: '', action: '' };
    const hardFailure = { ok: false, code: 'BOT_VERIFICATION_FAILED' };
    let enqueued = 0;
    const d = deps(async () => { enqueued++; return { ok: true }; });
    const host = d.siteHost;
    d.verify = async () => contactVerification(false, { ...assessment, privateDetails: 'omit' }, host);
    const retry = await handleContactBot('ask', post(browser), d);
    assert.equal(retry.status, 403);
    assert.deepEqual(await retry.json(), { ...hardFailure, siteverify: assessment });
    for (const detail of [
      { score: 0 }, { score: 0.2 }, { hostname: host }, { action: 'ask' },
      { errorCodes: [] }, { errorCodes: ['browser-error', 'timeout-or-duplicate'] },
      { errorCodes: ['invalid-input-response'] },
    ]) {
      d.verify = async () => contactVerification(false, { ...assessment, ...detail }, host);
      const denied = await handleContactBot('ask', post(browser), d);
      assert.equal(denied.status, 403);
      assert.deepEqual(await denied.json(), hardFailure);
    }
    assert.equal(enqueued, 0);
    assert.equal(contactVerification(true, { hostname: 'other.example' }, host), false);
    d.verify = async token => contactVerification(token === 'fresh-proof', { hostname: host }, host);
    const fresh = { ...browser, botVerification: { provider: 'recaptcha-v3', token: 'fresh-proof' } };
    assert.equal((await handleContactBot('ask', post(fresh), d)).status, 202);
    assert.equal(enqueued, 1);
  });
  it('keeps a queued answer private and reports a full queue without echoing the question', async () => {
    const d = deps(async (action, data) => {
      if (action === 'enqueue') return { error: 'rate_limited' };
      return data.readHash === createHash('sha256').update(readToken).digest('hex')
        ? { status: 'done', answer: 'תשובה', privateData: 'omit' } : { error: 'missing' };
    });
    const full = await handleContactBot('ask', post(browser), d);
    assert.equal(full.status, 429);
    assert.ok(full.headers.get('retry-after'));
    assert.equal((await handleContactBot('read', post({ ticketId, readToken: capability() }), d)).status, 404);
    assert.deepEqual(await (await handleContactBot('read', post({ ticketId, readToken }), d)).json(), { status: 'done', answer: 'תשובה' });
  });
  it('authorizes the worker before reaching the queue and scopes claims, reservations and completion', async () => {
    const claimToken = capability();
    const auth = { 'X-Noam-Contact-Worker': workerToken };
    const calls: string[] = [];
    const d = deps(async (action, data) => {
      calls.push(action);
      if (action === 'ready') return { ok: true };
      if (action === 'claim') return { ticketId, claimToken, message: 'example', allowOwnerHandoff: true, ownerHandoffReserved: false, readHash: 'private' };
      if (data.claimToken !== claimToken) return { error: 'stale' };
      return { ok: true, reserved: true };
    });
    assert.equal((await handleContactBot('work', post({ action: 'claim' }), d)).status, 401);
    const differentToken = workerToken.slice(0, -1) + (workerToken.endsWith('a') ? 'b' : 'a');
    for (const headers of [
      { authorization: 'Bearer ' + workerToken },
      { 'X-Noam-Contact-Worker': 'Bearer ' + workerToken },
      { 'X-Noam-Contact-Worker': differentToken },
    ] as Array<Record<string, string>>) {
      assert.equal((await handleContactBot('work', post({ action: 'claim' }, headers), d)).status, 401);
    }
    assert.deepEqual(calls, []);
    assert.deepEqual(await (await handleContactBot('work', new Request(origin, { headers: auth }), d)).json(), { ok: true, service: 'website-contact', version: 1 });
    assert.deepEqual(await (await handleContactBot('work', post({ action: 'claim' }, auth), d)).json(),
      { ticketId, claimToken, message: 'example', allowOwnerHandoff: true, ownerHandoffReserved: false });
    assert.equal((await handleContactBot('work', post({ action: 'complete', ticketId, claimToken: capability(), answer: 'test' }, auth), d)).status, 409);
    assert.equal((await handleContactBot('work', post({ action: 'reserveHandoff', ticketId, claimToken }, auth), d)).status, 200);
    assert.equal((await handleContactBot('work', post({ action: 'complete', ticketId, claimToken, answer: 'test' }, auth), d)).status, 200);
    assert.equal((await handleContactBot('work', post({ action: 'claim' }, auth), deps(async () => null))).status, 204);
  });
  it('keeps the Wix-reserved Authorization header out of the private server handler and credentials out of browser code', () => {
    const handler = readFileSync(new URL('../src/lib/contactBot.ts', import.meta.url), 'utf8');
    assert.doesNotMatch(handler, /headers\s*\.\s*get\s*\(\s*['"]authorization['"]/i);
    assert.match(handler, /headers\.get\('X-Noam-Contact-Worker'\)/);
    for (const asset of ['../public/nd-contact-bot.js', '../src/components/ContactBot.astro']) {
      assert.doesNotMatch(readFileSync(new URL(asset, import.meta.url), 'utf8'), /X-Noam-Contact-Worker|CONTACT_BOT_WORKER_TOKEN/i);
    }
  });
});
