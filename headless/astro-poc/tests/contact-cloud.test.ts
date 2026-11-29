import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { it } from 'node:test';
import { handleContactBot, type ContactBotDeps, type Queue } from '../src/lib/contactBot';
import { processCloudContact, sendContactToOwner } from '../src/lib/contactCloud';

const ticket = { ticketId: randomUUID(), claimToken: 'b'.repeat(64), message: 'שלום', allowOwnerHandoff: false };
const origin = 'https://www.noamdoronmath.co.il';
const visitor = { ticketId: ticket.ticketId, readToken: 'e'.repeat(64), message: 'שלום',
  allowOwnerHandoff: false, botVerification: { provider: 'recaptcha-v3', token: 'local' } };
const request = (body: object) => new Request(origin, { method: 'POST', headers: { origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

it('wakes the hosted responder only for accepted submissions and verified private pending reads', async () => {
  let reads = 'pending', accepted = false, wakes = 0;
  const queue: Queue = async action => action === 'enqueue' ? (accepted ? { ok: true } : { error: 'rate_limited' })
    : reads === 'missing' ? { error: 'missing' } : { status: reads, answer: 'a' };
  const d: ContactBotDeps = { queue, workerToken: 'a'.repeat(64), visitorSalt: 'c'.repeat(64), siteKey: 'local', siteHost: new URL(origin).host,
    visitorIp: '192.0.2.1', verify: async t => t === 'local', processPending: async id => { assert.equal(id, ticket.ticketId); wakes++; } };
  assert.equal((await handleContactBot('ask', request(visitor), d)).status, 429);
  assert.equal((await handleContactBot('ask', request({ ...visitor, botVerification: {} }), d)).status, 403);
  reads = 'missing';
  assert.equal((await handleContactBot('read', request(visitor), d)).status, 404);
  assert.equal(wakes, 0);
  accepted = true;
  assert.equal((await handleContactBot('ask', request(visitor), d)).status, 202);
  reads = 'pending';
  await handleContactBot('read', request(visitor), d);
  reads = 'done';
  await handleContactBot('read', request(visitor), d);
  assert.equal(wakes, 2);
});

it('works through older leases and stops at the submitted ticket, with no local service', async () => {
  const earlier = { ...ticket, ticketId: randomUUID() };
  const leases = [earlier, ticket], completed: unknown[] = [];
  const queue: Queue = async (action, data) => {
    if (action === 'claim') return leases.shift() ?? null;
    assert.equal(action, 'complete');
    assert.match(String(data.answer), /^היי, אני הבוט של נועם/);
    completed.push(data.ticketId);
    return { ok: true };
  };
  await processCloudContact(queue, ticket.ticketId, async () => assert.fail('No handoff expected'));
  assert.deepEqual(completed, [earlier.ticketId, ticket.ticketId]);
});

it('replays an ambiguous send with the same bytes, provider key, and fixed sender and recipient', async () => {
  const mailTicket = { ...ticket, message: 'שאלה פרטית', allowOwnerHandoff: true };
  const mailbox = 'agent-7007d4d2-20eac2@inkboxmail.com';
  const url = 'https://inkbox.ai/api/v1/mail/mailboxes/' + encodeURIComponent(mailbox);
  const posts: string[] = [], keys: string[] = [];
  const transport: typeof fetch = async (input, init) => {
    assert.equal(init?.redirect, 'error');
    const headers = new Headers(init?.headers);
    assert.equal(headers.get('x-api-key'), 'mock');
    if (init?.method !== 'POST') {
      assert.equal(input, url);
      return Response.json({ email_address: mailbox, signature_enabled: false });
    }
    assert.equal(input, url + '/messages');
    posts.push(String(init.body));
    keys.push(String(headers.get('Idempotency-Key')));
    if (posts.length === 1) throw new Error('lost response');
    return Response.json({ id: randomUUID() });
  };
  assert.equal(await sendContactToOwner(ticket, 'mock', async () => assert.fail('No consent')), false);
  assert.equal(await sendContactToOwner(mailTicket, 'mock', transport), true);
  assert.equal(posts.length, 2);
  assert.equal(posts[0], posts[1]);
  assert.equal(keys[0], keys[1]);
  assert.match(keys[0], /^website-contact-[0-9a-f]{64}$/);
  assert.deepEqual(JSON.parse(posts[0]).recipients, { to: ['noamd@noamdoronmath.co.il'] });
  assert.match(JSON.parse(posts[0]).body_text, /הבוט של נועם 🤖$/);
});
