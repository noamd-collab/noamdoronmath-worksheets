/**
 * A teacher stops the monthly renewal from the site: the route, the notice to
 * the owner and its retry. Auth, the database and the mail service are
 * isolated; nothing here contacts a provider.
 *
 * The teacher is told "cancelled" only after the database confirmed it, and
 * what is then said and mailed comes from the rows the cancellation itself
 * returned, never from the period the status happens to report: an account can
 * hold a yearly period that outlives its monthly one. A mail that could not be
 * sent never undoes a recorded cancellation, and no response waits on the mail.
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
import { requirePaidTeacher, type PaidTeacherAccess } from '../src/lib/teacherEntitlement';
import {
  CANCEL_MESSAGES,
  NOTICE_LIMIT_MS,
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
const MONTH_END = '2026-12-01T08:00:00+00:00';
const ASKED = '2026-11-02T09:00:00+00:00';
/** The status of a renewing monthly plan, as the migrated database reports it. */
const RUNNING = { active: true, plan: 'monthly', expiresAt: '2026-12-06T08:00:00+00:00', startsAt: STARTS,
  cancelRequestedAt: null, cancelNotifiedAt: null, renewing: true, pendingCancelNotice: null };
/** The status of the same plan once it is cancelled and the owner was not yet told. */
const CANCELLED_STATUS = { active: true, plan: 'monthly', expiresAt: MONTH_END, startsAt: STARTS,
  cancelRequestedAt: ASKED, cancelNotifiedAt: null, renewing: false,
  pendingCancelNotice: { expiresAt: MONTH_END, cancelRequestedAt: ASKED } };
/** What the cancellation itself returns about the rows it changed. */
const FACTS = { cancelled: true, cancelledUntil: MONTH_END, cancelledAt: ASKED, cancelledNotifiedAt: null };
/** What noam_teacher_access_cancel answers: the status keys, and the facts. */
const CANCELLED = { ...CANCELLED_STATUS, ...FACTS };
/** What noam_teacher_access_cancel_notified answers: nothing is owed any more. */
const MARKED = { ...CANCELLED_STATUS, cancelNotifiedAt: '2026-11-02T09:00:01+00:00', pendingCancelNotice: null };
const CANCELLED_LINE = 'המנוי בוטל. הגישה שלך נשארת עד 1.12.2026.';
const CANCELLED_REPLY = { ok: true, cancelled: true, cancelledUntil: '2026-12-01T08:00:00.000Z', message: CANCELLED_LINE };
const NOTICE: TeacherCancelNotice = { email: TEACHER_EMAIL, paidUntil: '2026-12-01T08:00:00.000Z', cancelRequestedAt: '2026-11-02T09:00:00.000Z' };

// A yearly period of the same account that outlives the monthly one: the
// status reports the yearly row, and says apart from it that a monthly
// standing order still renews.
const YEAR_END = '2027-10-01T08:00:00+00:00';
const YEARLY_AND_RENEWING = { active: true, plan: 'yearly', expiresAt: YEAR_END, startsAt: '2026-10-01T08:00:00+00:00',
  cancelRequestedAt: null, cancelNotifiedAt: null, renewing: true, pendingCancelNotice: null };
const YEARLY_AFTER_CANCEL = { ...YEARLY_AND_RENEWING, renewing: false, pendingCancelNotice: { expiresAt: MONTH_END, cancelRequestedAt: ASKED } };
const BESIDE_YEARLY_LINE = 'המנוי החודשי בוטל. המנוי השנתי שלך נשאר בתוקף.';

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

type PostInit = { origin?: string | null; contentType?: string | null; contentLength?: string; body?: BodyInit; method?: string };
function cancelPost(userId: string | null, init: PostInit = {}) {
  const headers: Record<string, string> = {};
  if (userId) headers.cookie = `${TEACHER_SESSION_COOKIE}=${token(userId)}`;
  if (init.origin !== null) headers.origin = init.origin ?? ORIGIN;
  if (init.contentType !== null) headers['content-type'] = init.contentType ?? 'application/json';
  if (init.contentLength) headers['content-length'] = init.contentLength;
  const method = init.method ?? 'POST';
  return new Request(ORIGIN + '/api/teacherSubscriptionCancel', {
    method, headers, body: method === 'GET' ? undefined : init.body ?? '{"confirm":true}',
    ...(init.body instanceof ReadableStream ? { duplex: 'half' } : {}),
  } as RequestInit);
}
function pageVisit(userId: string) {
  return new Request(ORIGIN + '/teachers/subscription', { headers: { cookie: `${TEACHER_SESSION_COOKIE}=${token(userId)}` } });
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
  const { calls, access } = backend(TEACHER, { status: RUNNING, cancel: CANCELLED, cancel_notified: MARKED });
  const { sent, sendNotice } = mail(true);
  const response = await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access, sendNotice });
  assert.equal(response.status, 200);
  for (const [key, value] of Object.entries(TEACHER_PRIVATE_HEADERS)) assert.equal(response.headers.get(key), value, key);
  const body = await response.json();
  assert.deepEqual(body, CANCELLED_REPLY);
  // The sentence promises nothing about charges: only the owner stopping the standing order ends them.
  assert.equal(body.message.includes('חיוב'), false);
  // Paid access first (read only), then the cancellation, then the mark, in that order.
  assert.deepEqual(calls, ['auth', 'status', 'cancel', 'cancel_notified']);
  assert.deepEqual(sent, [NOTICE]);
});

test('a yearly period that outlives the monthly one: the standing order is still cancelled and the owner is told about the month', async (t) => {
  const lines = logs(t);
  // Before the cancellation the status reports the yearly row. It says nothing of a cancellation afterwards either.
  const { calls, access } = backend(TEACHER, { status: YEARLY_AND_RENEWING,
    cancel: { ...YEARLY_AFTER_CANCEL, ...FACTS },
    // The yearly row the status chooses carries no mark: the mark is read from pendingCancelNotice alone.
    cancel_notified: { ...YEARLY_AFTER_CANCEL, pendingCancelNotice: null } });
  const { sent, sendNotice } = mail(true);
  const response = await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access, sendNotice });
  assert.equal(response.status, 200, 'a yearly headline is no reason to refuse or to answer "not recorded"');
  assert.deepEqual(await response.json(), { ok: true, cancelled: true, cancelledUntil: '2026-12-01T08:00:00.000Z', message: BESIDE_YEARLY_LINE });
  assert.deepEqual(calls, ['auth', 'status', 'cancel', 'cancel_notified'], 'the database is asked whatever plan the status reports');
  // The notice is about the cancelled month, not about the yearly period.
  assert.deepEqual(sent, [NOTICE]);
  assert.equal(sent[0].paidUntil.startsWith('2027'), false);
  assert.deepEqual(lines, [], 'nothing failed: the mark is confirmed although the chosen row is the yearly one');
});

test('the monthly row was the longest until the cancellation shortened it: the answer does not follow the row the status now chooses', async (t) => {
  const lines = logs(t);
  // Monthly ends 6.12 with its days of grace; a yearly period ends 3.12. Cancelled, the month ends 1.12 and the yearly row is the longest.
  const yearlyNow = { active: true, plan: 'yearly', expiresAt: '2026-12-03T08:00:00+00:00', startsAt: '2025-12-03T08:00:00+00:00',
    cancelRequestedAt: null, cancelNotifiedAt: null, renewing: false, pendingCancelNotice: { expiresAt: MONTH_END, cancelRequestedAt: ASKED } };
  const { calls, access } = backend(TEACHER, { status: RUNNING, cancel: { ...yearlyNow, ...FACTS },
    cancel_notified: { ...yearlyNow, pendingCancelNotice: null } });
  const { sent, sendNotice } = mail(true);
  const response = await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access, sendNotice });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.cancelled, true);
  assert.equal(body.cancelledUntil, '2026-12-01T08:00:00.000Z');
  assert.equal(body.message, BESIDE_YEARLY_LINE);
  assert.deepEqual(sent, [NOTICE]);
  assert.deepEqual(calls, ['auth', 'status', 'cancel', 'cancel_notified']);
  assert.deepEqual(lines, []);
});

test('a confirmed cancellation is a success whatever the status part of the answer looks like', async (t) => {
  t.mock.method(console, 'error', () => {});
  // The facts are readable and say "cancelled"; only the status keys around them are broken.
  for (const statusPart of [
    {}, { active: 'true' }, { active: false, plan: null, expiresAt: null }, { ...CANCELLED_STATUS, expiresAt: 'soon' },
    { ...CANCELLED_STATUS, plan: 'lifetime' }, { ...CANCELLED_STATUS, pendingCancelNotice: 'yes' },
    // The period ended between the two calls.
    { ...CANCELLED_STATUS, expiresAt: '2026-11-02T08:59:59+00:00' },
  ]) {
    const { access } = backend(TEACHER, { status: RUNNING, cancel: { ...statusPart, ...FACTS }, cancel_notified: MARKED });
    const { sent, sendNotice } = mail(true);
    const response = await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access, sendNotice });
    assert.equal(response.status, 200, JSON.stringify(statusPart));
    assert.deepEqual(await response.json(), CANCELLED_REPLY, JSON.stringify(statusPart));
    assert.deepEqual(sent, [NOTICE], JSON.stringify(statusPart));
  }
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
    assert.deepEqual(await response.json(), CANCELLED_REPLY, name);
    assert.deepEqual(calls, ['auth', 'status', 'cancel'], name + ': the mark is written only after the mail was accepted');
    assert.deepEqual(lines.map((line) => JSON.parse(line)), [{ event: 'teacher-subscription-cancel', code: 'OWNER_MAIL_FAILED' }], name);
    for (const line of lines) assert.doesNotMatch(line, /@|dana|synthetic|99999999|header\./, name);
    t.mock.restoreAll();
  }
});

test('the first mail fails under a yearly headline, and the next visit finds the notice still owed and sends it', async (t) => {
  const lines = logs(t);
  // The cancellation: recorded, the mail refused.
  const first = backend(TEACHER, { status: YEARLY_AND_RENEWING, cancel: { ...YEARLY_AFTER_CANCEL, ...FACTS } });
  const refused = await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: first.access, sendNotice: mail(false).sendNotice });
  assert.equal(refused.status, 200);
  assert.equal((await refused.json()).message, BESIDE_YEARLY_LINE);
  assert.deepEqual(first.calls, ['auth', 'status', 'cancel']);
  assert.deepEqual(lines.map((line) => JSON.parse(line)), [{ event: 'teacher-subscription-cancel', code: 'OWNER_MAIL_FAILED' }]);

  // The next visit. The status reports the yearly row (no cancellation on it)
  // and, apart from it, the notice that is still owed.
  const visit = backend(TEACHER, { bind: YEARLY_AFTER_CANCEL, cancel_notified: { ...YEARLY_AFTER_CANCEL, pendingCancelNotice: null } });
  const access = await requirePaidTeacher(pageVisit(TEACHER), { ...visit.access, bind: true });
  assert.ok(access.ok);
  assert.deepEqual([access.plan, access.cancelRequestedAt], ['yearly', null]);
  const retry = mail(true);
  await retryCancelNotice(pageVisit(TEACHER), access, { sendNotice: retry.sendNotice, access: visit.access });
  assert.deepEqual(retry.sent, [NOTICE], 'the same notice the cancellation would have sent, so the same mail');
  assert.deepEqual(visit.calls, ['auth', 'bind', 'cancel_notified']);
  assert.equal(lines.length, 1, 'the retry logged nothing');

  // Reported: the visit after that sends nothing.
  const later = backend(TEACHER, { bind: { ...YEARLY_AFTER_CANCEL, pendingCancelNotice: null } });
  const settled = await requirePaidTeacher(pageVisit(TEACHER), { ...later.access, bind: true });
  assert.ok(settled.ok);
  const quiet = mail(true);
  await retryCancelNotice(pageVisit(TEACHER), settled, { sendNotice: quiet.sendNotice, access: later.access });
  assert.equal(quiet.sent.length, 0);
  assert.deepEqual(later.calls, ['auth', 'bind']);
});

test('the mail is accepted but the mark cannot be written: still a success, and the next visit sends it again', async (t) => {
  for (const [marked, reason] of [
    [() => new Response('{}', { status: 500 }), 'http-500'],
    [() => new Response('{"code":"PGRST202"}', { status: 404 }), 'http-404'],
    // The status still reports the notice as owed, or does not report it at all.
    [CANCELLED_STATUS, 'answer-shape'],
    [{ active: true, plan: 'monthly', expiresAt: MONTH_END, cancelNotifiedAt: '2026-11-02T09:00:01+00:00' }, 'answer-shape'],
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

test('an answer in which the database does not say "cancelled" is never reported as cancelled', async (t) => {
  t.mock.method(console, 'error', () => {});
  const unclear: Answer[] = [
    null, [], 'cancelled', {},
    CANCELLED_STATUS,
    { ...CANCELLED, cancelled: 'true' },
    { ...CANCELLED, cancelled: 1 },
    { ...CANCELLED, cancelled: null },
    { ...CANCELLED, cancelled: undefined },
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

test('a confirmed cancellation whose dates cannot be read is still a success, without a date; the notice waits for the next visit', async (t) => {
  for (const facts of [
    { cancelled: true },
    { ...FACTS, cancelledUntil: 'soon' },
    { ...FACTS, cancelledUntil: null },
    { ...FACTS, cancelledAt: null },
    { ...FACTS, cancelledAt: 1793520000 },
  ]) {
    const lines = logs(t);
    const { calls, access } = backend(TEACHER, { status: RUNNING, cancel: { ...CANCELLED_STATUS, ...facts } });
    const { sent, sendNotice } = mail(true);
    const response = await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access, sendNotice });
    assert.equal(response.status, 200, JSON.stringify(facts));
    assert.deepEqual(await response.json(), { ok: true, cancelled: true, cancelledUntil: null, message: 'המנוי החודשי בוטל.' }, JSON.stringify(facts));
    assert.equal(sent.length, 0, 'a notice with no dates is not mailed');
    assert.deepEqual(calls, ['auth', 'status', 'cancel']);
    assert.deepEqual(lines.map((line) => JSON.parse(line)), [{ event: 'teacher-subscription-cancel', code: 'CANCEL_FACTS_UNREADABLE' }]);
    t.mock.restoreAll();
  }
});

test('a cancellation call that never answers is abandoned on time', async (t) => {
  t.mock.method(console, 'error', () => {});
  const { access } = backend(TEACHER, { status: RUNNING, cancel: () => new Promise<Response>(() => {}) });
  const started = Date.now();
  await refusal(await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: { ...access, timeoutMs: 25 } }), 503, 'CANCEL_FAILED');
  assert.ok(Date.now() - started < 2000);
});

test('nothing was renewing: a yearly account is told so, any other account that its monthly plan has ended', async () => {
  const nothing = { cancelled: false, cancelledUntil: null, cancelledAt: null, cancelledNotifiedAt: null };
  // A yearly plan alone. The database is asked, and finds no monthly row.
  const yearlyOnly = { ...YEARLY_AND_RENEWING, renewing: false };
  const yearly = backend(TEACHER, { status: yearlyOnly, cancel: { ...yearlyOnly, ...nothing } });
  const yearlyMail = mail(true);
  const yearlyMessage = await refusal(await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: yearly.access, sendNotice: yearlyMail.sendNotice }), 409, 'YEARLY_NOT_RENEWING');
  assert.equal(yearlyMessage, `המנוי השנתי אינו מתחדש אוטומטית, ולכן אין חידוש לבטל. בקשה להחזר כספי מגישים לפי מדיניות הביטול, בדוא״ל ${business.email} או בטלפון ${business.phone}.`);
  assert.deepEqual(yearly.calls, ['auth', 'status', 'cancel'], 'the plan in the status is not a reason to skip the database');

  // A monthly account whose period ended, or was already gone, between the two calls.
  for (const cancel of [{ active: false, plan: null, expiresAt: null, ...nothing }, { ...RUNNING, ...nothing }, { cancelled: false }]) {
    const { calls, access } = backend(TEACHER, { status: RUNNING, cancel });
    const { sent, sendNotice } = mail(true);
    const message = await refusal(await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access, sendNotice }), 409, 'ALREADY_ENDED');
    assert.equal(message, CANCEL_MESSAGES.ALREADY_ENDED);
    assert.equal(sent.length, 0);
    assert.deepEqual(calls, ['auth', 'status', 'cancel']);
  }
  assert.equal(yearlyMail.sent.length, 0);
});

test('the owner account has nothing to cancel, and the database is not asked', async () => {
  const owner = backend(config.ownerUserId, {});
  const ownerMail = mail(true);
  const ownerMessage = await refusal(await handleTeacherSubscriptionCancel(cancelPost(config.ownerUserId), { access: owner.access, sendNotice: ownerMail.sendNotice }), 409, 'OWNER_ACCOUNT');
  assert.equal(ownerMessage, 'לחשבון הזה יש גישה קבועה בלי מנוי בתשלום, ולכן אין מה לבטל.');
  assert.deepEqual(owner.calls, ['auth']);
  assert.equal(ownerMail.sent.length, 0);
});

test('only a signed-in teacher with a running paid period reaches the cancellation', async (t) => {
  t.mock.method(console, 'error', () => {});
  let fetches = 0;
  const anonymous = await handleTeacherSubscriptionCancel(cancelPost(null), {
    access: { config, fetch: (async () => { fetches++; throw new Error('unexpected'); }) as typeof fetch } });
  assert.equal(await refusal(anonymous, 401, 'TEACHER_SIGN_IN_REQUIRED'), 'צריך להתחבר מחדש עם Google כדי לבטל את המנוי.');
  assert.equal(fetches, 0, 'an anonymous request contacts neither Auth nor the database');

  const unpaid = backend(TEACHER, { status: { active: false, plan: null, expiresAt: null } });
  assert.equal(await refusal(await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: unpaid.access }), 409, 'NO_ACTIVE_SUBSCRIPTION'),
    'לחשבון הזה אין מנוי פעיל, ולכן אין מה לבטל.');
  assert.deepEqual(unpaid.calls, ['auth', 'status']);

  const down = backend(TEACHER, { status: () => new Response('{}', { status: 500 }) });
  const downMessage = await refusal(await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: down.access }), 503, 'TEACHER_AUTH_UNAVAILABLE');
  assert.ok(downMessage.startsWith('לא הצלחנו לבדוק את המנוי כרגע, והביטול לא נרשם.'));
  assert.ok(downMessage.includes(business.email) && downMessage.includes(business.phone));
  assert.deepEqual(down.calls, ['auth', 'status']);
});

test('the POST is accepted only from the site itself, as JSON, with the confirmation of the page', async () => {
  const refused: Array<[string, PostInit, number, string]> = [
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

test('a body that declares more than the cap is refused before it is read, and one that hides its size after', async () => {
  // Declared too large. The stream below is never pulled: nothing is read.
  let pulled = 0;
  const unread = new ReadableStream<Uint8Array>({ pull(controller) {
    pulled++;
    controller.enqueue(new TextEncoder().encode('{"confirm":true}'));
    controller.close();
  } }, { highWaterMark: 0 });
  const declared = backend(TEACHER, { status: RUNNING });
  const large = cancelPost(TEACHER, { contentLength: '1001', body: unread });
  await refusal(await handleTeacherSubscriptionCancel(large, { access: declared.access, sendNotice: mail(true).sendNotice }), 413, 'INVALID_REQUEST');
  assert.equal(pulled, 0, 'refused on the declared size alone');
  assert.equal(large.bodyUsed, false);
  assert.deepEqual(declared.calls, ['auth', 'status']);

  // No size declared, or a smaller one than was sent: measured after reading. Even a confirmation is not accepted in it.
  const oversized = JSON.stringify({ confirm: true, pad: 'x'.repeat(2000) });
  for (const init of [{ body: oversized }, { body: oversized, contentLength: '16' }] as PostInit[]) {
    const hidden = backend(TEACHER, { status: RUNNING });
    await refusal(await handleTeacherSubscriptionCancel(cancelPost(TEACHER, init), { access: hidden.access, sendNotice: mail(true).sendNotice }), 413, 'INVALID_REQUEST');
    assert.deepEqual(hidden.calls, ['auth', 'status']);
  }

  // At the cap and honestly declared, the request goes through.
  const atCap = JSON.stringify({ confirm: true, pad: 'x'.repeat(1000 - '{"confirm":true,"pad":""}'.length) });
  assert.equal(atCap.length, 1000);
  const fits = backend(TEACHER, { status: RUNNING, cancel: CANCELLED, cancel_notified: MARKED });
  const accepted = await handleTeacherSubscriptionCancel(cancelPost(TEACHER, { body: atCap, contentLength: '1000' }), { access: fits.access, sendNotice: mail(true).sendNotice });
  assert.equal(accepted.status, 200);
});

test('cancelling twice is harmless: the same answer, and no second mail once the owner was told', async () => {
  const told = { ...MARKED, ...FACTS, cancelledNotifiedAt: '2026-11-02T09:00:01+00:00' };
  const again = backend(TEACHER, { status: MARKED, cancel: told });
  const quiet = mail(true);
  const second = await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: again.access, sendNotice: quiet.sendNotice });
  assert.deepEqual(await second.json(), CANCELLED_REPLY);
  assert.deepEqual(again.calls, ['auth', 'status', 'cancel']);
  assert.equal(quiet.sent.length, 0);

  // Cancelled before, but the owner was never told: this request tells him.
  const pending = backend(TEACHER, { status: CANCELLED_STATUS, cancel: CANCELLED, cancel_notified: MARKED });
  const retry = mail(true);
  const third = await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: pending.access, sendNotice: retry.sendNotice });
  assert.equal((await third.json()).message, CANCELLED_LINE);
  assert.deepEqual(retry.sent, [NOTICE]);
  assert.deepEqual(pending.calls, ['auth', 'status', 'cancel', 'cancel_notified']);
});

test('no response waits on the mail: the host keeps the notice alive, or the wait is cut short', async (t) => {
  assert.deepEqual(NOTICE_LIMIT_MS, { cancel: 7000, pageVisit: 2500 });

  // A host with waitUntil: the answer goes out while the mail is still on its way.
  const kept = backend(TEACHER, { status: RUNNING, cancel: CANCELLED, cancel_notified: MARKED });
  let release!: (accepted: boolean) => void;
  const slowMail = () => new Promise<boolean>((resolve) => { release = resolve; });
  const jobs: Promise<unknown>[] = [];
  const response = await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: kept.access, sendNotice: slowMail, waitUntil: (job) => { jobs.push(job); } });
  assert.equal(response.status, 200);
  assert.equal(jobs.length, 1);
  assert.deepEqual(kept.calls, ['auth', 'status', 'cancel'], 'answered while the mail is still on its way');
  release(true);
  await jobs[0];
  assert.deepEqual(kept.calls, ['auth', 'status', 'cancel', 'cancel_notified']);

  // No waitUntil and a mail service that never answers: the cancellation is still answered, after the bounded wait.
  const stalled = backend(TEACHER, { status: RUNNING, cancel: CANCELLED });
  const never = () => new Promise<boolean>(() => {});
  let started = Date.now();
  const bounded = await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: stalled.access, sendNotice: never, noticeLimitMs: 30 });
  assert.equal(bounded.status, 200);
  assert.deepEqual(await bounded.json(), CANCELLED_REPLY);
  assert.ok(Date.now() - started < 1500, 'the answer did not wait for the mail');
  assert.deepEqual(stalled.calls, ['auth', 'status', 'cancel'], 'nothing is marked for a mail that was not accepted');

  // The limit can be shortened, never extended: asking for longer than the built-in one changes nothing.
  // (Checked on the source, so the test does not sit through seven seconds.)
  const handler = readFileSync(new URL('../src/lib/teacherSubscriptionCancel.ts', import.meta.url), 'utf8');
  assert.match(handler, /const limit = Number\.isFinite\(deps\.noticeLimitMs\) \? Math\.max\(1, Math\.min\(limitMs, deps\.noticeLimitMs!\)\) : limitMs;/);
  assert.match(handler, /deps, NOTICE_LIMIT_MS\.cancel\);/);
  assert.match(handler, /deps, NOTICE_LIMIT_MS\.pageVisit\);/);

  // A host whose waitUntil refuses is a host without one: the same bounded wait, and a mail that answers in time is marked.
  const strict = backend(TEACHER, { status: RUNNING, cancel: CANCELLED, cancel_notified: MARKED });
  const inline = mail(true);
  await handleTeacherSubscriptionCancel(cancelPost(TEACHER), { access: strict.access, sendNotice: inline.sendNotice,
    waitUntil: () => { throw new Error('inactive context'); } });
  assert.equal(inline.sent.length, 1);
  assert.deepEqual(strict.calls, ['auth', 'status', 'cancel', 'cancel_notified']);

  // The page visit: with waitUntil the retry is handed over and not awaited at all.
  const visitJobs: Promise<unknown>[] = [];
  const visit = backend(TEACHER, { cancel_notified: MARKED });
  let releaseVisit!: (accepted: boolean) => void;
  const pending = paidAccess({ pendingCancelNotice: { paidUntil: NOTICE.paidUntil, cancelRequestedAt: NOTICE.cancelRequestedAt } });
  await retryCancelNotice(pageVisit(TEACHER), pending, { access: visit.access, waitUntil: (job) => { visitJobs.push(job); },
    sendNotice: () => new Promise<boolean>((resolve) => { releaseVisit = resolve; }) });
  assert.equal(visitJobs.length, 1);
  assert.deepEqual(visit.calls, [], 'the page went on before the mail answered');
  releaseVisit(true);
  await visitJobs[0];
  assert.deepEqual(visit.calls, ['cancel_notified']);

  // Without waitUntil the page waits a short moment at most, then is served.
  t.mock.method(console, 'error', () => {});
  const slowVisit = backend(TEACHER, {});
  started = Date.now();
  await retryCancelNotice(pageVisit(TEACHER), pending, { access: slowVisit.access, sendNotice: never, noticeLimitMs: 30 });
  assert.ok(Date.now() - started < 1500, 'the page did not wait for the mail');
  assert.deepEqual(slowVisit.calls, []);
});

function paidAccess(extra: Partial<PaidTeacherAccess>): PaidTeacherAccess {
  return {
    ok: true, userId: TEACHER, expiresAt: Math.floor(NOW / 1000) + 600, email: TEACHER_EMAIL,
    entitlement: 'paid', plan: 'monthly', paidUntil: '2026-12-01T08:00:00.000Z', periodStart: '2026-11-01T08:00:00.000Z',
    cancelRequestedAt: null, cancelNotifiedAt: null, renewing: false, pendingCancelNotice: null, ...extra,
  };
}

test('the retry follows the notice the database says is owed, whatever period the status reports', async (t) => {
  const owed = { paidUntil: NOTICE.paidUntil, cancelRequestedAt: NOTICE.cancelRequestedAt };
  const send: Array<[string, PaidTeacherAccess]> = [
    ['a cancelled monthly period', paidAccess({ cancelRequestedAt: NOTICE.cancelRequestedAt, pendingCancelNotice: owed })],
    ['a yearly period beside the cancelled month', paidAccess({ plan: 'yearly', paidUntil: '2027-10-01T08:00:00.000Z', pendingCancelNotice: owed })],
    ['a newer monthly charge beside the cancelled month', paidAccess({ paidUntil: '2027-01-05T08:00:00.000Z', renewing: true, pendingCancelNotice: owed })],
  ];
  for (const [name, access] of send) {
    const { calls, access: options } = backend(TEACHER, { cancel_notified: MARKED });
    const { sent, sendNotice } = mail(true);
    await retryCancelNotice(pageVisit(TEACHER), access, { sendNotice, access: options });
    assert.deepEqual(sent, [NOTICE], name + ': the dates are the cancelled month\'s, not the reported period\'s');
    assert.deepEqual(calls, ['cancel_notified'], name);
  }

  const quiet: Array<[string, PaidTeacherAccess]> = [
    ['reported: nothing is owed', paidAccess({})],
    // The chosen row looks cancelled and unreported, but the database says nothing is owed: its word is final.
    ['nothing owed, though the chosen row carries a cancellation', paidAccess({ cancelRequestedAt: NOTICE.cancelRequestedAt, pendingCancelNotice: null })],
    ['a yearly period with nothing owed', paidAccess({ plan: 'yearly', pendingCancelNotice: null })],
    ['the owner', paidAccess({ entitlement: 'owner', plan: null, paidUntil: null, periodStart: null, pendingCancelNotice: owed })],
  ];
  for (const [name, access] of quiet) {
    const { calls, access: options } = backend(TEACHER, {});
    const { sent, sendNotice } = mail(true);
    await retryCancelNotice(pageVisit(TEACHER), access, { sendNotice, access: options });
    assert.equal(sent.length, 0, name);
    assert.deepEqual(calls, [], name);
  }

  // Still failing: one log line, no mark, and the page is served.
  const lines = logs(t);
  for (const sendNotice of [mail(false).sendNotice, mail(() => { throw new Error('down'); }).sendNotice, null]) {
    const failing = backend(TEACHER, {});
    await retryCancelNotice(pageVisit(TEACHER), send[0][1], { sendNotice, access: failing.access });
    assert.deepEqual(failing.calls, []);
  }
  assert.deepEqual(lines.map((line) => JSON.parse(line)), Array(3).fill({ event: 'teacher-subscription-cancel', code: 'OWNER_MAIL_FAILED' }));
  const other = backend(TEACHER, {});
  assert.equal(await notifyOwnerOfCancel(pageVisit(TEACHER), NOTICE, { sendNotice: mail(false).sendNotice, access: other.access }), false);
});

test('a database that does not report the owed notice falls back to the period it did report', async () => {
  // The key is absent, not null: only then does the chosen row decide.
  const unreported = (extra: Partial<PaidTeacherAccess>) => paidAccess({ pendingCancelNotice: undefined, renewing: null, ...extra });
  const { calls, access: options } = backend(TEACHER, { cancel_notified: MARKED });
  const { sent, sendNotice } = mail(true);
  await retryCancelNotice(pageVisit(TEACHER), unreported({ cancelRequestedAt: NOTICE.cancelRequestedAt }), { sendNotice, access: options });
  assert.deepEqual(sent, [NOTICE]);
  assert.deepEqual(calls, ['cancel_notified']);

  for (const [name, access] of [
    ['not cancelled', unreported({})],
    ['already reported', unreported({ cancelRequestedAt: NOTICE.cancelRequestedAt, cancelNotifiedAt: '2026-11-02T09:00:01.000Z' })],
    ['yearly', unreported({ plan: 'yearly', cancelRequestedAt: NOTICE.cancelRequestedAt })],
  ] as Array<[string, PaidTeacherAccess]>) {
    const none = backend(TEACHER, {});
    const quiet = mail(true);
    await retryCancelNotice(pageVisit(TEACHER), access, { sendNotice: quiet.sendNotice, access: none.access });
    assert.equal(quiet.sent.length, 0, name);
    assert.deepEqual(none.calls, [], name);
  }
});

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
  assert.ok(logCalls.length >= 5);
  for (const call of logCalls) {
    assert.match(call[1], /^(?:'[A-Z_]+'|missing \? 'CANCEL_NOT_AVAILABLE' : 'CANCEL_FAILED')(?:, (?:'answer-shape'|answer\.reason|marked\.reason))?$/, call[0]);
  }
  assert.equal(notice.includes('console.'), false);
  assert.equal(transport.includes('console.'), false);
  // The route never decides from the plan the status reports before it asks the database.
  const body = handler.slice(handler.indexOf('export async function handleTeacherSubscriptionCancel'));
  const beforeCancel = body.slice(0, body.indexOf("callTeacherAccessRpc(request, 'cancel'"));
  assert.equal(beforeCancel.includes("access.plan === 'yearly'"), false);
  assert.match(beforeCancel, /access\.plan == null/);
  // The page asks before it sends, on the page itself.
  assert.equal(/\b(?:confirm|alert|prompt)\(/.test(page.replace(/JSON\.stringify\(\{ confirm: true \}\)/, '')), false, 'no browser dialog');
  assert.match(page, /fetch\('\/api\/teacherSubscriptionCancel', \{\s*method: 'POST',\s*credentials: 'same-origin',\s*cache: 'no-store',\s*headers: \{ 'Content-Type': 'application\/json' \},\s*body: JSON\.stringify\(\{ confirm: true \}\),/);
});
