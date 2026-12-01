/**
 * A teacher stops the monthly renewal from the site: the route, the notice to
 * the owner and its retry. Auth, the database and the mail service are
 * isolated; nothing here contacts a provider.
 *
 * The teacher is told "cancelled" only after the database confirmed it, and a
 * mail that could not be sent never undoes a recorded cancellation.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test, type TestContext } from 'node:test';
import business from '../src/data/business.json';
import { buildOwnerMail } from '../src/lib/contactResponder.mjs';
import { TEACHER_PRIVATE_HEADERS, TEACHER_SESSION_COOKIE } from '../src/lib/teacherAccess';
import {
  buildTeacherCancelMail,
  createTeacherCancelNoticeSender,
  type TeacherCancelNotice,
} from '../src/lib/teacherCancelNotice';
import type { PaidTeacherAccess } from '../src/lib/teacherEntitlement';
import {
  CANCEL_MESSAGES,
  handleTeacherSubscriptionCancel,
  notifyOwnerOfCancel,
  retryCancelNotice,
} from '../src/lib/teacherSubscriptionCancel';

const config = {
  supabaseUrl: 'https://testproject.supabase.co',
  supabaseAnonKey: 'synthetic-public-key-for-offline-tests',
  ownerUserId: '11111111-2222-4333-8444-555555555555',
};
const TEACHER = '99999999-2222-4333-8444-555555555555';
const TEACHER_EMAIL = 'dana.teacher@example.test';
const ORIGIN = 'https://www.noamdoronmath.co.il';
// Paid at 10:00 in Israel on 1.11.2026; cancelled the next day.
const NOW = Date.parse('2026-11-02T09:00:00Z');
const STARTS = '2026-11-01T08:00:00+00:00';
const RUNNING = { active: true, plan: 'monthly', expiresAt: '2026-12-06T08:00:00+00:00', startsAt: STARTS, cancelRequestedAt: null, cancelNotifiedAt: null };
/** What noam_teacher_access_cancel answers: the end moved to the end of the paid month. */
const CANCELLED = { active: true, plan: 'monthly', expiresAt: '2026-12-01T08:00:00+00:00', startsAt: STARTS,
  cancelRequestedAt: '2026-11-02T09:00:00+00:00', cancelNotifiedAt: null, cancelled: true };
const CANCELLED_LINE = 'המנוי בוטל. הגישה שלך נשארת עד 1.12.2026, ולא יהיה חיוב נוסף.';

function token(userId: string) {
  return 'header.' + Buffer.from(JSON.stringify({
    sub: userId, iss: config.supabaseUrl + '/auth/v1', aud: 'authenticated', exp: Math.floor(NOW / 1000) + 600,
  })).toString('base64url') + '.synthetic-signature';
}

type Answer = unknown | (() => Response | Promise<Response>);
type Rpc = 'status' | 'bind' | 'cancel' | 'cancel_notified';

/** Isolated Auth and database. Each function answers what the test gives it; a call to one it did not give fails. */
function backend(userId: string, answers: Partial<Record<Rpc, Answer>>) {
  const calls: string[] = [];
  const fetcher = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    assert.equal(headers.get('authorization'), 'Bearer ' + token(userId), 'every call carries the teacher\'s own session');
    assert.equal(headers.get('apikey'), config.supabaseAnonKey);
    if (url === config.supabaseUrl + '/auth/v1/user') {
      calls.push('auth');
      return Response.json({ id: userId, email: 'primary@example.test', email_confirmed_at: '2026-01-01T00:00:00Z',
        app_metadata: { provider: 'google' },
        identities: [{ provider: 'google', user_id: userId, identity_data: { email: TEACHER_EMAIL } }] });
    }
    const rpc = /^https:\/\/testproject\.supabase\.co\/rest\/v1\/rpc\/noam_teacher_access_(status|bind|cancel|cancel_notified)$/.exec(url)?.[1] as Rpc | undefined;
    assert.ok(rpc, 'unexpected request ' + url);
    assert.equal(init?.method, 'POST');
    assert.equal(init?.body, '{}', 'the request names no account, no row and no date');
    assert.equal(init?.redirect, 'error');
    calls.push(rpc);
    assert.ok(rpc in answers, rpc + ' must not be called here');
    const answer = answers[rpc];
    return typeof answer === 'function' ? (answer as () => Response)() : Response.json(answer);
  };
  return { calls, access: { config, fetch: fetcher as typeof fetch, now: () => NOW } };
}

function cancelPost(userId: string | null, init: { origin?: string | null; contentType?: string | null; body?: string; method?: string } = {}) {
  const headers: Record<string, string> = {};
  if (userId) headers.cookie = `${TEACHER_SESSION_COOKIE}=${token(userId)}`;
  if (init.origin !== null) headers.origin = init.origin ?? ORIGIN;
  if (init.contentType !== null) headers['content-type'] = init.contentType ?? 'application/json';
  const method = init.method ?? 'POST';
  return new Request(ORIGIN + '/api/teacherSubscriptionCancel', {
    method, headers, body: method === 'GET' ? undefined : init.body ?? '{"confirm":true}',
  });
}

/** A mail sender that records what it was asked to send. */
function mail(result: boolean | (() => never) = true) {
  const sent: TeacherCancelNotice[] = [];
  const sendNotice = async (notice: TeacherCancelNotice) => {
    sent.push(notice);
    if (typeof result === 'function') result();
    return result as boolean;
  };
  return { sent, sendNotice };
}

function logs(t: TestContext) {
  const lines: string[] = [];
  t.mock.method(console, 'error', (line: string) => lines.push(line));
  return lines;
}

async function refusal(response: Response, status: number, code: string) {
  assert.equal(response.status, status, code);
  for (const [key, value] of Object.entries(TEACHER_PRIVATE_HEADERS)) assert.equal(response.headers.get(key), value, key);
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.equal(body.code, code);
  assert.equal(body.cancelled, undefined);
  assert.match(body.message, /[א-ת]/, 'a refusal always says why, in Hebrew');
  return body.message as string;
}

test('a monthly cancellation is recorded, reported to the owner and answered with the day the access ends', async () => {
  const { calls, access } = backend(TEACHER, { status: RUNNING, cancel: CANCELLED,
    cancel_notified: { ...CANCELLED, cancelled: undefined, cancelNotifiedAt: '2026-11-02T09:00:01+00:00' } });
  const { sent, sendNotice } = mail(true);
  const response = await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access, sendNotice });
  assert.equal(response.status, 200);
  for (const [key, value] of Object.entries(TEACHER_PRIVATE_HEADERS)) assert.equal(response.headers.get(key), value, key);
  assert.deepEqual(await response.json(), { ok: true, cancelled: true, paidUntil: '2026-12-01T08:00:00.000Z', message: CANCELLED_LINE });
  // Paid access first (read only), then the cancellation, then the mark, in that order.
  assert.deepEqual(calls, ['auth', 'status', 'cancel', 'cancel_notified']);
  assert.deepEqual(sent, [{ email: TEACHER_EMAIL, paidUntil: '2026-12-01T08:00:00.000Z', cancelRequestedAt: '2026-11-02T09:00:00.000Z' }]);
});

test('a mail that could not be sent leaves the cancellation in place and is logged without an address', async (t) => {
  const failures: Array<{ name: string; sendNotice: unknown }> = [
    { name: 'the mail service refused', sendNotice: mail(false).sendNotice },
    { name: 'the sender threw', sendNotice: mail(() => { throw new Error('mail down ' + TEACHER_EMAIL); }).sendNotice },
    { name: 'the mail key is not saved', sendNotice: null },
    { name: 'no sender at all', sendNotice: undefined },
  ];
  for (const { name, sendNotice } of failures) {
    const lines = logs(t);
    const { calls, access } = backend(TEACHER, { status: RUNNING, cancel: CANCELLED });
    const response = await handleTeacherSubscriptionCancel(cancelPost(TEACHER),
      { access, sendNotice: sendNotice as Parameters<typeof handleTeacherSubscriptionCancel>[1]['sendNotice'] });
    assert.equal(response.status, 200, name);
    assert.deepEqual(await response.json(), { ok: true, cancelled: true, paidUntil: '2026-12-01T08:00:00.000Z', message: CANCELLED_LINE }, name);
    assert.deepEqual(calls, ['auth', 'status', 'cancel'], name + ': the mark is written only after the mail was accepted');
    assert.deepEqual(lines.map((line) => JSON.parse(line)), [{ event: 'teacher-subscription-cancel', code: 'OWNER_MAIL_FAILED' }], name);
    for (const line of lines) assert.doesNotMatch(line, /@|dana|synthetic|99999999|header\./, name);
    t.mock.restoreAll();
  }
});

test('the mail is accepted but the mark cannot be written: still a success, and the next visit sends it again', async (t) => {
  for (const [marked, reason] of [
    [() => new Response('{}', { status: 500 }), 'http-500'],
    [() => new Response('{"code":"PGRST202"}', { status: 404 }), 'http-404'],
    [{ active: true, plan: 'monthly', expiresAt: CANCELLED.expiresAt }, 'answer-shape'],
  ] as const) {
    const lines = logs(t);
    const { calls, access } = backend(TEACHER, { status: RUNNING, cancel: CANCELLED, cancel_notified: marked });
    const { sent, sendNotice } = mail(true);
    const response = await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access, sendNotice });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).cancelled, true);
    assert.equal(sent.length, 1);
    assert.deepEqual(calls, ['auth', 'status', 'cancel', 'cancel_notified']);
    assert.deepEqual(lines.map((line) => JSON.parse(line)), [{ event: 'teacher-subscription-cancel', code: 'OWNER_NOTICE_MARK_FAILED', reason }]);
    t.mock.restoreAll();
  }
});

test('before the migration is applied the route answers 503 and says that e-mail or phone always works', async (t) => {
  const lines = logs(t);
  const { calls, access } = backend(TEACHER, { status: { active: true, plan: 'monthly', expiresAt: RUNNING.expiresAt },
    cancel: () => new Response('{"code":"PGRST202","message":"Could not find the function public.noam_teacher_access_cancel"}', { status: 404 }) });
  const { sent, sendNotice } = mail(true);
  const message = await refusal(await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access, sendNotice }), 503, 'CANCEL_NOT_AVAILABLE');
  assert.equal(message, CANCEL_MESSAGES.CANCEL_NOT_AVAILABLE);
  assert.equal(message, `הביטול מהאתר עדיין לא זמין, ולכן הביטול לא נרשם. ביטול בדוא״ל ${business.email} או בטלפון ${business.phone} תקף תמיד.`);
  assert.deepEqual(calls, ['auth', 'status', 'cancel']);
  assert.equal(sent.length, 0, 'the owner is told only about a recorded cancellation');
  assert.deepEqual(lines.map((line) => JSON.parse(line)), [{ event: 'teacher-subscription-cancel', code: 'CANCEL_NOT_AVAILABLE', reason: 'http-404' }]);
});

test('an answer that does not confirm the cancellation is never reported as cancelled', async (t) => {
  t.mock.method(console, 'error', () => {});
  const unclear: Answer[] = [
    null, [], 'cancelled', {},
    { cancelled: true },
    { ...CANCELLED, cancelled: 'true' },
    { ...CANCELLED, cancelled: 1 },
    { ...CANCELLED, cancelled: undefined },
    { ...CANCELLED, active: 'true' },
    { ...CANCELLED, expiresAt: 'soon' },
    // Confirmed, but the row carries no request time: not a recorded cancellation.
    { ...CANCELLED, cancelRequestedAt: null },
    { ...CANCELLED, cancelRequestedAt: 'yes' },
    { ...CANCELLED, plan: 'yearly' },
    // The period ended between the two calls.
    { ...CANCELLED, expiresAt: '2026-11-02T08:59:59+00:00' },
    () => new Response('not json'),
    () => new Response('{"cancelled":true,"pad":"' + 'x'.repeat(3000) + '"}'),
    () => new Response('{}', { status: 401 }),
    () => new Response('{}', { status: 403 }),
    () => new Response('{}', { status: 500 }),
    () => { throw new Error('network down'); },
  ];
  for (const cancel of unclear) {
    const { access } = backend(TEACHER, { status: RUNNING, cancel });
    const { sent, sendNotice } = mail(true);
    const label = typeof cancel === 'function' ? String(cancel) : JSON.stringify(cancel);
    const message = await refusal(await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access, sendNotice }), 503, 'CANCEL_FAILED');
    assert.equal(message, CANCEL_MESSAGES.CANCEL_FAILED, label);
    assert.ok(message.includes(business.email) && message.includes(business.phone) && message.includes('תקף תמיד'), label);
    assert.equal(sent.length, 0, label);
  }
});

test('a cancellation call that never answers is abandoned on time', async (t) => {
  t.mock.method(console, 'error', () => {});
  const { access } = backend(TEACHER, { status: RUNNING, cancel: () => new Promise<Response>(() => {}) });
  const started = Date.now();
  await refusal(await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: { ...access, timeoutMs: 25 } }), 503, 'CANCEL_FAILED');
  assert.ok(Date.now() - started < 2000);
});

test('the database found no running monthly plan to cancel', async () => {
  for (const cancel of [{ active: false, plan: null, expiresAt: null, cancelled: false }, { ...RUNNING, plan: 'yearly', cancelled: false }]) {
    const { access } = backend(TEACHER, { status: RUNNING, cancel });
    const { sent, sendNotice } = mail(true);
    const message = await refusal(await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access, sendNotice }), 409, 'ALREADY_ENDED');
    assert.equal(message, CANCEL_MESSAGES.ALREADY_ENDED);
    assert.equal(sent.length, 0);
  }
});

test('the owner account and a yearly plan have nothing to cancel, and the database is not asked to', async () => {
  const owner = backend(config.ownerUserId, {});
  const ownerMail = mail(true);
  const ownerMessage = await refusal(await handleTeacherSubscriptionCancel(cancelPost(config.ownerUserId), { access: owner.access, sendNotice: ownerMail.sendNotice }), 409, 'OWNER_ACCOUNT');
  assert.equal(ownerMessage, 'לחשבון הזה יש גישה קבועה בלי מנוי בתשלום, ולכן אין מה לבטל.');
  assert.deepEqual(owner.calls, ['auth']);

  const yearly = backend(TEACHER, { status: { active: true, plan: 'yearly', expiresAt: '2027-11-01T08:00:00+00:00', startsAt: STARTS } });
  const yearlyMail = mail(true);
  const yearlyMessage = await refusal(await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: yearly.access, sendNotice: yearlyMail.sendNotice }), 409, 'YEARLY_NOT_RENEWING');
  assert.equal(yearlyMessage, `המנוי השנתי אינו מתחדש אוטומטית, ולכן אין חידוש לבטל. בקשה להחזר כספי מגישים לפי מדיניות הביטול, בדוא״ל ${business.email} או בטלפון ${business.phone}.`);
  assert.deepEqual(yearly.calls, ['auth', 'status']);
  assert.equal(ownerMail.sent.length + yearlyMail.sent.length, 0);
});

test('only a signed-in teacher with a running paid period reaches the cancellation', async (t) => {
  t.mock.method(console, 'error', () => {});
  let fetches = 0;
  const anonymous = await handleTeacherSubscriptionCancel(cancelPost(null), {
    access: { config, fetch: (async () => { fetches++; throw new Error('unexpected'); }) as typeof fetch } });
  assert.equal(await refusal(anonymous, 401, 'TEACHER_SIGN_IN_REQUIRED'), 'צריך להתחבר מחדש עם Google כדי לבטל את המנוי.');
  assert.equal(fetches, 0, 'an anonymous request contacts neither Auth nor the database');

  const unpaid = backend(TEACHER, { status: { active: false, plan: null, expiresAt: null } });
  assert.equal(await refusal(await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: unpaid.access }), 402, 'TEACHER_PAYMENT_REQUIRED'),
    'לחשבון הזה אין מנוי פעיל, ולכן אין מה לבטל.');
  assert.deepEqual(unpaid.calls, ['auth', 'status']);

  const down = backend(TEACHER, { status: () => new Response('{}', { status: 500 }) });
  const downMessage = await refusal(await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: down.access }), 503, 'TEACHER_AUTH_UNAVAILABLE');
  assert.ok(downMessage.startsWith('לא הצלחנו לבדוק את המנוי כרגע, והביטול לא נרשם.'));
  assert.ok(downMessage.includes(business.email) && downMessage.includes(business.phone));
  assert.deepEqual(down.calls, ['auth', 'status']);
});

test('the POST is accepted only from the site itself, as JSON, with the confirmation of the page', async () => {
  const refused: Array<[string, Parameters<typeof cancelPost>[1], number, string]> = [
    ['another site', { origin: 'https://evil.example.test' }, 403, 'ORIGIN_NOT_ALLOWED'],
    ['no Origin header', { origin: null }, 403, 'ORIGIN_NOT_ALLOWED'],
    ['a look-alike host', { origin: 'https://www.noamdoronmath.co.il.evil.example.test' }, 403, 'ORIGIN_NOT_ALLOWED'],
    ['a form post', { contentType: 'application/x-www-form-urlencoded', body: 'confirm=true' }, 415, 'INVALID_REQUEST'],
    ['plain text', { contentType: 'text/plain' }, 415, 'INVALID_REQUEST'],
    ['no content type', { contentType: null }, 415, 'INVALID_REQUEST'],
    ['no confirmation', { body: '{}' }, 400, 'INVALID_REQUEST'],
    ['a confirmation that is not true', { body: '{"confirm":"true"}' }, 400, 'INVALID_REQUEST'],
    ['not JSON', { body: 'confirm' }, 400, 'INVALID_REQUEST'],
    ['null', { body: 'null' }, 400, 'INVALID_REQUEST'],
    ['an oversized body', { body: JSON.stringify({ confirm: true, pad: 'x'.repeat(2000) }) }, 400, 'INVALID_REQUEST'],
    ['a GET', { method: 'GET' }, 405, 'METHOD_NOT_ALLOWED'],
  ];
  for (const [name, init, status, code] of refused) {
    const { calls, access } = backend(TEACHER, { status: RUNNING });
    const { sent, sendNotice } = mail(true);
    await refusal(await handleTeacherSubscriptionCancel(cancelPost(TEACHER, init), { access, sendNotice }), status, code);
    assert.deepEqual(calls, ['auth', 'status'], name + ': the cancellation function is never called');
    assert.equal(sent.length, 0, name);
  }
});

test('cancelling twice is harmless: the same answer, and no second mail once the owner was told', async () => {
  const told = { ...CANCELLED, cancelNotifiedAt: '2026-11-02T09:00:01+00:00' };
  const { cancelled: _cancelled, ...toldStatus } = told;
  const again = backend(TEACHER, { status: toldStatus, cancel: told });
  const quiet = mail(true);
  const second = await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: again.access, sendNotice: quiet.sendNotice });
  assert.deepEqual(await second.json(), { ok: true, cancelled: true, paidUntil: '2026-12-01T08:00:00.000Z', message: CANCELLED_LINE });
  assert.deepEqual(again.calls, ['auth', 'status', 'cancel']);
  assert.equal(quiet.sent.length, 0);

  // Cancelled before, but the owner was never told: this request tells him.
  const { cancelled: _again, ...pendingStatus } = CANCELLED;
  const pending = backend(TEACHER, { status: pendingStatus, cancel: CANCELLED, cancel_notified: told });
  const retry = mail(true);
  const third = await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: pending.access, sendNotice: retry.sendNotice });
  assert.equal((await third.json()).message, CANCELLED_LINE);
  assert.equal(retry.sent.length, 1);
  assert.deepEqual(pending.calls, ['auth', 'status', 'cancel', 'cancel_notified']);
});

test('where the host can keep work alive, the answer does not wait for the mail', async () => {
  const { calls, access } = backend(TEACHER, { status: RUNNING, cancel: CANCELLED, cancel_notified: { ...CANCELLED, cancelNotifiedAt: '2026-11-02T09:00:01+00:00' } });
  let release!: (accepted: boolean) => void;
  const sendNotice = () => new Promise<boolean>((resolve) => { release = resolve; });
  const jobs: Promise<unknown>[] = [];
  const response = await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access, sendNotice, waitUntil: (job) => { jobs.push(job); } });
  assert.equal(response.status, 200);
  assert.equal(jobs.length, 1);
  assert.deepEqual(calls, ['auth', 'status', 'cancel'], 'answered while the mail is still on its way');
  release(true);
  await jobs[0];
  assert.deepEqual(calls, ['auth', 'status', 'cancel', 'cancel_notified']);

  // A host whose waitUntil refuses: the notice is sent before the answer instead of being lost.
  const strict = backend(TEACHER, { status: RUNNING, cancel: CANCELLED, cancel_notified: { ...CANCELLED, cancelNotifiedAt: '2026-11-02T09:00:01+00:00' } });
  const inline = mail(true);
  await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: strict.access, sendNotice: inline.sendNotice,
    waitUntil: () => { throw new Error('inactive context'); } });
  assert.equal(inline.sent.length, 1);
  assert.deepEqual(strict.calls, ['auth', 'status', 'cancel', 'cancel_notified']);
});

const paidAccess = (extra: Partial<PaidTeacherAccess>): PaidTeacherAccess => ({
  ok: true, userId: TEACHER, expiresAt: Math.floor(NOW / 1000) + 600, email: TEACHER_EMAIL,
  entitlement: 'paid', plan: 'monthly', paidUntil: '2026-12-01T08:00:00.000Z', periodStart: '2026-11-01T08:00:00.000Z',
  cancelRequestedAt: null, cancelNotifiedAt: null, ...extra,
});

test('the retry sends the notice only for a recorded cancellation the owner was not told about', async (t) => {
  const request = new Request(ORIGIN + '/teachers/subscription', { headers: { cookie: `${TEACHER_SESSION_COOKIE}=${token(TEACHER)}` } });
  const quiet: Array<[string, PaidTeacherAccess]> = [
    ['not cancelled', paidAccess({})],
    ['already reported', paidAccess({ cancelRequestedAt: '2026-11-02T09:00:00.000Z', cancelNotifiedAt: '2026-11-02T09:00:01.000Z' })],
    ['yearly', paidAccess({ plan: 'yearly', cancelRequestedAt: '2026-11-02T09:00:00.000Z' })],
    ['the owner', paidAccess({ entitlement: 'owner', plan: null, paidUntil: null, periodStart: null })],
  ];
  for (const [name, access] of quiet) {
    const { calls, access: options } = backend(TEACHER, {});
    const { sent, sendNotice } = mail(true);
    await retryCancelNotice(request, access, { sendNotice, access: options });
    assert.equal(sent.length, 0, name);
    assert.deepEqual(calls, [], name);
  }

  const pendingAccess = paidAccess({ cancelRequestedAt: '2026-11-02T09:00:00.000Z' });
  const ok = backend(TEACHER, { cancel_notified: { ...CANCELLED, cancelNotifiedAt: '2026-11-02T09:00:01+00:00' } });
  const sentMail = mail(true);
  await retryCancelNotice(request, pendingAccess, { sendNotice: sentMail.sendNotice, access: ok.access });
  assert.deepEqual(sentMail.sent, [{ email: TEACHER_EMAIL, paidUntil: '2026-12-01T08:00:00.000Z', cancelRequestedAt: '2026-11-02T09:00:00.000Z' }]);
  assert.deepEqual(ok.calls, ['cancel_notified']);

  // Still failing: one log line, no mark, and the page is served.
  const lines = logs(t);
  for (const sendNotice of [mail(false).sendNotice, mail(() => { throw new Error('down'); }).sendNotice, null]) {
    const failing = backend(TEACHER, {});
    await retryCancelNotice(request, pendingAccess, { sendNotice, access: failing.access });
    assert.deepEqual(failing.calls, []);
  }
  assert.deepEqual(lines.map((line) => JSON.parse(line)), Array(3).fill({ event: 'teacher-subscription-cancel', code: 'OWNER_MAIL_FAILED' }));
  // Handed to the host when it can keep the work alive.
  const jobs: Promise<unknown>[] = [];
  const background = backend(TEACHER, { cancel_notified: { ...CANCELLED, cancelNotifiedAt: '2026-11-02T09:00:01+00:00' } });
  await retryCancelNotice(request, pendingAccess, { sendNotice: mail(true).sendNotice, access: background.access, waitUntil: (job) => { jobs.push(job); } });
  assert.equal(jobs.length, 1);
  assert.equal(await jobs[0], true);
  assert.equal(await notifyOwnerOfCancel(request, sentMail.sent[0], { sendNotice: mail(false).sendNotice, access: background.access }), false);
});

const NOTICE: TeacherCancelNotice = { email: TEACHER_EMAIL, paidUntil: '2026-12-01T08:00:00.000Z', cancelRequestedAt: '2026-11-02T09:00:00.000Z' };

test('the notice tells the owner who cancelled, the plan, when the access ends and that Grow has to be stopped', async () => {
  const built = await buildTeacherCancelMail(NOTICE);
  assert.ok(built);
  assert.deepEqual(built.to, [business.email]);
  assert.equal(built.body_text, [
    'מורה ביטל/ה את המנוי החודשי לאזור המורים.',
    '',
    'חשבון: dana.teacher@example.test',
    'מסלול: חודשי, 39 ש״ח לחודש',
    'הביטול נרשם: 2.11.2026',
    'הגישה נשארת עד: 1.12.2026',
    '',
    'צריך לעצור ב־Grow את הוראת הקבע של החשבון הזה, כדי שלא יהיה חיוב נוסף.',
  ].join('\n'));
  assert.match(built.subject, /^ביטול מנוי חודשי באזור המורים · [0-9a-f]{12}$/);
  assert.match(built.idempotency_key, /^teacher-cancel-[0-9a-f]{64}$/);
  assert.equal(built.subject.includes('@'), false, 'the address is in the body only');
  assert.equal(built.idempotency_key.includes('dana'), false);

  // The same cancellation is the same mail, byte for byte; another one is not.
  assert.deepEqual(await buildTeacherCancelMail({ ...NOTICE }), built);
  const other = await buildTeacherCancelMail({ ...NOTICE, cancelRequestedAt: '2026-12-02T09:00:00.000Z', paidUntil: '2027-01-01T08:00:00.000Z' });
  assert.notEqual(other!.idempotency_key, built.idempotency_key);

  // The same recipient the contact bot mails.
  const contact = await buildOwnerMail({ ticketId: 'ticket-1', claimToken: 'claim-1', message: 'שאלה', allowOwnerHandoff: true }, { mailbox: {} });
  assert.deepEqual(built.to, contact.to);

  // Nothing that could add a line or a second recipient is mailed.
  for (const email of ['dana@example.test\nBcc: other@example.test', 'dana@example.test\r\nx', 'dana example.test', '', 'a@b@c', 'x'.repeat(250) + '@example.test']) {
    assert.equal(await buildTeacherCancelMail({ ...NOTICE, email }), null, JSON.stringify(email));
  }
  assert.equal(await buildTeacherCancelMail({ ...NOTICE, paidUntil: 'soon' }), null);
  assert.equal(await buildTeacherCancelMail({ ...NOTICE, cancelRequestedAt: '' }), null);
});

test('the sender goes through the site mailbox, and exists only while the mail key is saved', async () => {
  assert.equal(createTeacherCancelNoticeSender(''), null);
  assert.equal(createTeacherCancelNoticeSender('   '), null);
  assert.equal(createTeacherCancelNoticeSender(undefined as unknown as string), null);

  const mailbox = 'agent-7007d4d2-20eac2@inkboxmail.com';
  const url = 'https://inkbox.ai/api/v1/mail/mailboxes/' + encodeURIComponent(mailbox);
  const posts: Array<{ body: string; key: string | null }> = [];
  const transport: typeof fetch = async (input, init) => {
    const headers = new Headers(init?.headers);
    assert.equal(headers.get('x-api-key'), 'synthetic-mail-key');
    assert.equal(init?.redirect, 'error');
    // The teacher's address travels in the body of the POST and nowhere else.
    assert.equal(String(input).includes('dana'), false);
    assert.equal(JSON.stringify([...headers]).includes('dana'), false);
    if (init?.method !== 'POST') {
      assert.equal(input, url);
      return Response.json({ email_address: mailbox });
    }
    assert.equal(input, url + '/messages');
    posts.push({ body: String(init.body), key: headers.get('idempotency-key') });
    return Response.json({ id: randomUUID() });
  };
  const send = createTeacherCancelNoticeSender(' synthetic-mail-key ', transport);
  assert.ok(send);
  assert.equal(await send(NOTICE), true);
  assert.equal(await send(NOTICE), true);
  assert.equal(posts.length, 2);
  assert.deepEqual(posts[0], posts[1], 'a retry sends the same bytes under the same key, so it is not a second mail');
  const built = (await buildTeacherCancelMail(NOTICE))!;
  assert.equal(posts[0].key, built.idempotency_key);
  assert.deepEqual(JSON.parse(posts[0].body), { recipients: { to: [business.email] }, subject: built.subject, body_text: built.body_text });

  // Accepted means a receipt from the mail service; everything else is false, and nothing throws.
  const failing: Array<typeof fetch> = [
    async () => { throw new Error('network down'); },
    async () => new Response('{}', { status: 401 }),
    async () => Response.json({ email_address: 'someone-else@inkboxmail.com' }),
    async (_input, init) => init?.method === 'POST' ? new Response('{}', { status: 422 }) : Response.json({ email_address: mailbox }),
    async (_input, init) => init?.method === 'POST' ? Response.json({ id: 'not-a-receipt' }) : Response.json({ email_address: mailbox }),
    async (_input, init) => init?.method === 'POST' ? new Response('{}', { status: 503 }) : Response.json({ email_address: mailbox }),
  ];
  for (const request of failing) assert.equal(await createTeacherCancelNoticeSender('synthetic-mail-key', request)!(NOTICE), false);
  // A notice that cannot be mailed is not sent at all.
  let posted = 0;
  const counting: typeof fetch = async (_input, init) => { if (init?.method === 'POST') posted++; return Response.json({ email_address: mailbox }); };
  assert.equal(await createTeacherCancelNoticeSender('synthetic-mail-key', counting)!({ ...NOTICE, email: 'a\nb@example.test' }), false);
  assert.equal(posted, 0);
});

test('the mail key stays in middleware: the route and the page receive a function, and nothing logs an address', () => {
  const read = (path: string) => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
  const route = read('pages/api/teacherSubscriptionCancel.ts');
  const page = read('pages/teachers/subscription.astro');
  const handler = read('lib/teacherSubscriptionCancel.ts');
  const notice = read('lib/teacherCancelNotice.ts');
  const transport = read('lib/ownerMail.ts');
  for (const [name, source] of [['route', route], ['page', page], ['handler', handler], ['notice', notice], ['transport', transport]] as const) {
    for (const gone of ['astro:env', 'process.env', 'CONTACT_BOT_INKBOX_KEY', 'secretFromEnv', 'runtimeProcessEnv']) {
      assert.equal(source.includes(gone), false, `${name}: ${gone}`);
    }
  }
  assert.match(route, /sendNotice: locals\?\.sendTeacherCancelNotice,/);
  assert.match(page, /sendNotice: Astro\.locals\?\.sendTeacherCancelNotice,/);
  assert.deepEqual(Object.keys(route.match(/export const (\w+)/g)!.reduce((seen, name) => ({ ...seen, [name]: true }), {})).sort(),
    ['export const POST', 'export const prerender']);
  const middleware = read('middleware.ts');
  assert.match(middleware, /context\.locals\.sendTeacherCancelNotice = createTeacherCancelNoticeSender\(\s*secretFromEnv\('CONTACT_BOT_INKBOX_KEY', CONTACT_BOT_INKBOX_KEY\)\s*\);/);
  // The key is already declared in both Astro configs, for the contact bot.
  for (const file of ['../astro.config.mjs', '../astro.config.preview.mjs']) {
    assert.ok(readFileSync(new URL(file, import.meta.url), 'utf8').includes("CONTACT_BOT_INKBOX_KEY: envField.string({ context: 'server', access: 'secret', optional: true })"), file);
  }
  // Log lines are built in one place, from a fixed code and a reason that is a fixed word or an HTTP status.
  assert.equal(handler.split('console.').length - 1, 1);
  assert.match(handler, /console\.error\(JSON\.stringify\(\{ event: 'teacher-subscription-cancel', code, \.\.\.\(reason \? \{ reason \} : \{\}\) \}\)\);/);
  const logCalls = [...handler.matchAll(/(?<!function )\blog\(([^)]*)\)/g)];
  assert.ok(logCalls.length >= 4);
  for (const call of logCalls) {
    assert.match(call[1], /^(?:'[A-Z_]+'|missing \? 'CANCEL_NOT_AVAILABLE' : 'CANCEL_FAILED')(?:, (?:'answer-shape'|answer\.reason|marked\.reason))?$/, call[0]);
  }
  assert.equal(notice.includes('console.'), false);
  assert.equal(transport.includes('console.'), false);
  // The page asks before it sends, on the page itself.
  assert.equal(/\b(?:confirm|alert|prompt)\(/.test(page.replace(/JSON\.stringify\(\{ confirm: true \}\)/, '')), false, 'no browser dialog');
  assert.match(page, /fetch\('\/api\/teacherSubscriptionCancel', \{\s*method: 'POST',\s*credentials: 'same-origin',\s*cache: 'no-store',\s*headers: \{ 'Content-Type': 'application\/json' \},\s*body: JSON\.stringify\(\{ confirm: true \}\),/);
});
