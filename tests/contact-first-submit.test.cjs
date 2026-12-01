'use strict';

const { strict: assert } = require('node:assert');
const { webcrypto } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const asset = name => readFileSync(join(__dirname, '../headless/astro-poc/public', name), 'utf8');
const shared = asset('noam-bot-client.js');
const contact = asset('nd-contact-bot.js');
const flush = () => new Promise(resolve => setImmediate(resolve));
const ok = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body });
const accepted = () => ok(202, { ok: true });
const denied = (code, extra = {}) => ok(403, { ok: false, code, ...extra });

// Each virtual timer runs after previously resolved promise callbacks, as in a browser.
// Date follows the same clock as the shared client's two independent deadline timers.
function browserClock() {
  let now = 10_000, nextId = 0;
  const timers = new Map();
  class ClockDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  function schedule(callback, delay = 0) {
    const id = ++nextId;
    timers.set(id, { at: now + Math.max(0, delay), callback });
    return id;
  }
  async function finish(promise) {
    let done = false, failure;
    promise.then(() => { done = true; }, error => { failure = error; done = true; });
    for (let step = 0; step < 500; step++) {
      await flush();
      if (done) {
        if (failure) throw failure;
        return;
      }
      const next = [...timers.entries()].sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
      assert.ok(next, 'Expected a scheduled browser callback');
      const [id, timer] = next;
      timers.delete(id);
      now = timer.at;
      timer.callback();
    }
    assert.fail('Contact form failed to settle within its bounded deadlines');
  }
  return { Date: ClockDate, setTimeout: schedule, clearTimeout: id => timers.delete(id), finish };
}

// Runs the distributed scripts with Google and the two website routes replaced locally.
function page({ readyDelay = 0, onAsk, missingReads = 0 } = {}) {
  const clock = browserClock();
  const tickets = new Map(), storage = new Map(), asks = [], reads = [], tokens = [], requests = [];
  const node = () => ({ value: '', checked: false, textContent: '', children: [],
    replaceChildren() { this.children = []; }, append(...parts) { this.children.push(...parts); }, focus() {} });
  const message = node(), consent = node(), button = node(), status = node(), answer = node();
  let submit;
  const form = { querySelector: s => s === 'textarea' ? message : s === 'button' ? button : consent,
    addEventListener(event, cb) { if (event === 'submit') submit = cb; } };
  const root = { querySelector: s => s === 'form' ? form : s === '[data-bot-status]' ? status : answer };
  let sdkLoads = 0;
  const win = { AbortController, console: { warn() {} } };
  const document = { querySelector: () => root, createTextNode: text => text, createElement: node,
    head: { appendChild(script) {
      sdkLoads++;
      script.parentNode = this;
      const readyAt = clock.Date.now() + readyDelay;
      win.grecaptcha = {
        ready(cb) { clock.setTimeout(cb, Math.max(0, readyAt - clock.Date.now())); },
        execute(key, { action }) {
          assert.equal(action, 'noam_website_contact');
          const proof = 'test-proof-' + (tokens.length + 1);
          tokens.push(proof);
          return Promise.resolve(proof);
        },
      };
      queueMicrotask(() => script.onload());
    }, removeChild(script) { script.parentNode = null; } } };
  async function fetch(url, options) {
    const route = url.split('/').pop();
    requests.push(route);
    if (route === 'noamBotConfig') {
      return ok(200, { ok: true, mode: 'enforce', provider: 'recaptcha-v3', siteKey: 'synthetic-public-key' });
    }
    const body = JSON.parse(options.body);
    if (route === 'ask') {
      assert.equal(body.botVerification.provider, 'recaptcha-v3');
      assert.ok(tokens.includes(body.botVerification.token));
      asks.push(body);
      const commit = () => tickets.set(body.ticketId, body.readToken);
      if (onAsk) return onAsk({ body, count: asks.length, commit });
      commit();
      return accepted();
    }
    assert.equal(route, 'read', 'Only the authenticated question and private read routes are expected');
    reads.push(body);
    assert.deepEqual(Object.keys(body).sort(), ['readToken', 'ticketId']);
    if (reads.length <= missingReads || tickets.get(body.ticketId) !== body.readToken) {
      return ok(404, { ok: false, code: 'MISSING' });
    }
    return ok(200, { status: 'done', answer: 'תשובת בדיקה' });
  }
  const sessionStorage = { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key) };
  const env = { window: win, document, crypto: webcrypto, fetch, AbortSignal: { timeout: () => undefined },
    sessionStorage, Date: clock.Date, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout };
  Object.assign(win, env);
  const context = vm.createContext(env);
  vm.runInContext(shared, context, { filename: 'noam-bot-client.js' });
  vm.runInContext(contact, context, { filename: 'nd-contact-bot.js' });
  function click(text = 'האם דפי העבודה זמינים בחינם?', allow = false) {
    message.value = text;
    consent.checked = allow;
    return submit({ preventDefault() {} });
  }
  return { clock, asks, reads, requests, tokens, tickets, status, answer, click, get sdkLoads() { return sdkLoads; } };
}

function answered(p) {
  assert.equal(p.answer.hidden, false);
  assert.ok(p.answer.children.includes('תשובת בדיקה'));
}
function sameCapability(p) {
  for (const read of p.reads) {
    assert.equal(read.ticketId, p.asks[0].ticketId);
    assert.equal(read.readToken, p.asks[0].readToken);
  }
}

test('the first click survives a secondary Google SDK cold start past 15 seconds', async () => {
  const p = page({ readyDelay: 15_350 });
  await flush();
  assert.ok(p.requests.includes('noamBotConfig'), 'Prepare configuration when the contact form opens');
  assert.equal(p.tokens.length, 0, 'Preparation cannot issue a token');
  await p.clock.finish(p.click());
  answered(p);
  assert.equal(p.sdkLoads, 1);
  assert.equal(p.tokens.length, 1);
  assert.equal(p.asks.length, 1);
});

test('Google browser-error is retried with one new proof for the original action', async () => {
  const p = page({ onAsk: ({ count, commit }) => {
    if (count === 1) return denied('BOT_VERIFICATION_FAILED', {
      siteverify: { errorCodes: ['browser-error'], score: null, hostname: '', action: '' },
    });
    commit();
    return accepted();
  } });
  await p.clock.finish(p.click());
  answered(p);
  assert.equal(p.asks.length, 2);
  assert.equal(new Set(p.tokens).size, 2);
  assert.equal(p.asks[0].ticketId, p.asks[1].ticketId);
  assert.equal(p.tickets.size, 1);
});

for (const [name, response] of [
  ['protection denial', () => denied('BOT_VERIFICATION_FAILED')],
  ['low score', () => denied('BOT_VERIFICATION_FAILED', { siteverify: { score: 0.1 } })],
  ['authorization denial', () => denied('DENIED')],
  ['uncompleted challenge', () => denied('BOT_STEP_UP_REQUIRED')],
  ['rate limit', () => ok(429, { ok: false, code: 'RATE_LIMIT' })],
]) test(name + ' stops the request without a replay or a private receipt read', async () => {
  const p = page({ onAsk: response });
  await p.clock.finish(p.click());
  assert.equal(p.asks.length, 1);
  assert.equal(p.reads.length, 0);
  assert.equal(p.tokens.length, 1);
  assert.equal(p.tickets.size, 0);
});

test('a committed question with a lost acknowledgement recovers only its private answer', async () => {
  const p = page({ onAsk: ({ commit }) => { commit(); return ok(503, { ok: false, code: 'UNAVAILABLE' }); } });
  await p.clock.finish(p.click());
  answered(p);
  assert.equal(p.asks.length, 1);
  assert.ok(p.reads.length > 0);
  sameCapability(p);
});

test('a lost network response followed by one temporarily missing read never repeats an accepted question', async () => {
  const p = page({ missingReads: 1, onAsk: ({ commit }) => {
    commit();
    throw new TypeError('Load failed');
  } });
  await p.clock.finish(p.click());
  answered(p);
  assert.equal(p.asks.length, 1);
  assert.equal(p.reads.length, 2);
  sameCapability(p);
});

test('missing reads permit one verified resend of the identical ticket, consent and message', async () => {
  const p = page({ onAsk: ({ count, commit }) => {
    if (count === 1) return ok(503, { ok: false, code: 'UNAVAILABLE' });
    commit();
    return accepted();
  } });
  await p.clock.finish(p.click('שאלת בדיקה', true));
  answered(p);
  assert.equal(p.asks.length, 2);
  assert.equal(new Set(p.tokens).size, 2);
  const [first, second] = p.asks.map(({ botVerification, ...fields }) => fields);
  assert.deepEqual(first, second);
  assert.equal(second.allowOwnerHandoff, true);
  assert.ok(p.requests.slice(p.requests.indexOf('ask') + 1, p.requests.lastIndexOf('ask')).filter(r => r === 'read').length >= 2);
  sameCapability(p);
});

test('double clicking owns one ticket; a later independent question gets a separate receipt', async () => {
  const p = page();
  await p.clock.finish(Promise.all([p.click(), p.click()]));
  assert.equal(p.asks.length, 1);
  await p.clock.finish(p.click('שאלה אחרת', true));
  answered(p);
  assert.equal(p.asks.length, 2);
  assert.notEqual(p.asks[0].ticketId, p.asks[1].ticketId);
  assert.notEqual(p.asks[0].readToken, p.asks[1].readToken);
  assert.equal(new Set(p.tokens).size, 2);
});

test('manual retry reuses the private receipt only for the same question and consent', async t => {
  const original = 'שאלה מקורית';
  for (const [label, nextText, nextConsent, reuse] of [
    ['identical', original, true, true],
    ['edited question', 'שאלה אחרת', true, false],
    ['changed consent', original, false, false],
  ]) await t.test(label, async () => {
    const p = page({ onAsk: ({ count, commit }) => {
      if (count <= 2) return ok(503, { ok: false, code: 'UNAVAILABLE' });
      commit();
      return accepted();
    } });
    await p.clock.finish(p.click(original, true));
    assert.equal(p.asks.length, 2);
    assert.equal(p.tickets.size, 0);
    assert.equal(p.asks[0].ticketId, p.asks[1].ticketId);
    await p.clock.finish(p.click(nextText, nextConsent));
    answered(p);
    assert.equal(p.asks.length, 3);
    assert.equal(p.asks[0].ticketId === p.asks[2].ticketId, reuse);
    assert.equal(p.asks[0].readToken === p.asks[2].readToken, reuse);
    assert.equal(p.asks[2].message, nextText);
    assert.equal(p.asks[2].allowOwnerHandoff, nextConsent);
    assert.equal(new Set(p.tokens).size, 3);
  });
});
