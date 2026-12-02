/**
 * What a paying teacher is told about the subscription, and the migration
 * that records a cancellation. The text is computed by a pure function, so
 * every date here is fixed; nothing contacts Auth, a database or Grow.
 *
 * The owner's own example is the first test: paid on 1.11, cancelled on 2.11,
 * the subscription ends on 1.12.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PLANS } from '../src/lib/checkout';
import {
  SUBSCRIPTION_TIME_ZONE,
  TEACHER_SUBSCRIPTION_PATH,
  addCalendarMonth,
  cancelledSubscriptionLine,
  describeSubscription,
  formatSubscriptionDate,
  monthlyCoverageEnd,
  type SubscriptionFacts,
} from '../src/lib/teacherSubscription';

const at = (iso: string) => Date.parse(iso);
const DAY = 86_400_000;
/** What one monthly charge writes: the start, and grantDays of access. */
function monthlyCharge(start: string): SubscriptionFacts {
  return { entitlement: 'paid', plan: 'monthly', periodStart: new Date(at(start)).toISOString(),
    paidUntil: new Date(at(start) + PLANS.monthly.grantDays * DAY).toISOString(), cancelRequestedAt: null };
}
// 10:00 in Israel on 1.11.2026 (winter time, two hours ahead of UTC).
const PAID_1_11 = '2026-11-01T08:00:00Z';

test('a monthly plan says when the next charge is and that it can always be cancelled', () => {
  const view = describeSubscription(monthlyCharge(PAID_1_11), at('2026-11-02T10:00:00Z'));
  assert.ok(view);
  assert.equal(view.state, 'monthly-active');
  assert.equal(view.line, 'מנוי חודשי פעיל. החיוב הבא: 1.12.2026. אפשר לבטל בכל עת.');
  assert.equal(view.shortLine, 'המנוי שלי: חודשי, החיוב הבא 1.12.2026');
  assert.equal(view.planLine, 'מסלול חודשי — מחיר החידוש הוא 39 ש״ח לחודש, בהוראת קבע שמתחדשת כל חודש עד שמבטלים');
  assert.equal(view.paidOn, '1.11.2026');
  assert.equal(view.coveredUntil, '1.12.2026', 'one charge covers one calendar month, not the days of grace');
  assert.equal(view.nextCharge, '1.12.2026');
  assert.equal(view.canCancel, true);
  assert.equal(view.endsIfCancelled, '1.12.2026', 'paid on 1.11 and cancelled on 2.11: the subscription ends on 1.12');
});

test('a cancelled monthly plan says until when the access stays, and promises nothing about charges', () => {
  // What request_cancel() leaves: the end moved to the end of the paid month.
  const cancelled: SubscriptionFacts = { ...monthlyCharge(PAID_1_11), paidUntil: '2026-12-01T08:00:00.000Z',
    cancelRequestedAt: '2026-11-02T09:00:00.000Z' };
  const view = describeSubscription(cancelled, at('2026-11-02T10:00:00Z'));
  assert.ok(view);
  assert.equal(view.state, 'monthly-cancelled');
  assert.equal(view.line, 'המנוי בוטל. הגישה שלך נשארת עד 1.12.2026.');
  // Only the owner stopping the standing order at Grow ends the charges, so no sentence promises that.
  assert.equal(view.line.includes('חיוב'), false);
  assert.equal(view.line, cancelledSubscriptionLine(at('2026-12-01T08:00:00Z')), 'the route answers with the same sentence');
  assert.equal(view.shortLine, 'המנוי שלי: בוטל, גישה עד 1.12.2026');
  assert.equal(view.coveredUntil, '1.12.2026');
  assert.equal(view.nextCharge, null);
  assert.equal(view.canCancel, false, 'there is nothing left to cancel');
  assert.equal(view.endsIfCancelled, null);

  // Cancelling twice changes nothing: the database keeps the first request and
  // the same end, and the same facts give the same text on every later day.
  for (const now of ['2026-11-02T10:00:01Z', '2026-11-20T10:00:00Z', '2026-12-01T07:59:59Z']) {
    assert.deepEqual(describeSubscription({ ...cancelled }, at(now)), view, now);
  }
});

test('a cancelled plan shows the end the database holds, never one worked out again', () => {
  // Cancelled inside the days of grace: the paid month had already ended, so
  // the database kept the end where it was (6.12), not 1.12.
  const lateCancel: SubscriptionFacts = { ...monthlyCharge(PAID_1_11), cancelRequestedAt: '2026-12-03T09:00:00.000Z' };
  assert.equal(describeSubscription(lateCancel, at('2026-12-03T10:00:00Z'))!.line,
    'המנוי בוטל. הגישה שלך נשארת עד 6.12.2026.');
  // The start is not reported at all: the end is still the one that was sent.
  assert.equal(describeSubscription({ entitlement: 'paid', plan: 'monthly', paidUntil: '2026-12-01T08:00:00Z',
    cancelRequestedAt: '2026-11-02T09:00:00Z' }, at('2026-11-05T10:00:00Z'))!.line,
    'המנוי בוטל. הגישה שלך נשארת עד 1.12.2026.');
});

test('the cancel button follows the standing order, not the period that happens to be shown', () => {
  const now = at('2026-11-02T10:00:00Z');
  const yearly: SubscriptionFacts = { entitlement: 'paid', plan: 'yearly', paidUntil: '2027-10-01T08:00:00Z', periodStart: '2026-10-01T08:00:00Z' };
  // A yearly period that outlives a monthly one the account also holds: the
  // headline is the yearly plan, and the standing order can still be cancelled.
  const both = describeSubscription({ ...yearly, renewing: true }, now)!;
  assert.equal(both.state, 'yearly');
  assert.equal(both.line, 'מנוי שנתי פעיל עד 1.10.2027. לא מתחדש אוטומטית.');
  assert.equal(both.canCancel, true);
  assert.equal(both.endsIfCancelled, null, 'the monthly row\'s own dates are not known from a yearly headline');
  for (const renewing of [false, null, undefined]) {
    assert.equal(describeSubscription({ ...yearly, renewing }, now)!.canCancel, false, String(renewing));
  }

  // A monthly period with no cancellation is the renewing plan, whatever the key says or whether it is there.
  for (const renewing of [true, null, undefined, false]) {
    const view = describeSubscription({ ...monthlyCharge(PAID_1_11), renewing }, now)!;
    assert.equal(view.canCancel, true, String(renewing));
    assert.equal(view.endsIfCancelled, '1.12.2026', String(renewing));
  }

  // A cancelled month, and a later charge that renews again: the button is back.
  const cancelled: SubscriptionFacts = { ...monthlyCharge(PAID_1_11), paidUntil: '2026-12-01T08:00:00.000Z', cancelRequestedAt: '2026-11-02T09:00:00.000Z' };
  const again = describeSubscription({ ...cancelled, renewing: true }, now)!;
  assert.equal(again.state, 'monthly-cancelled');
  assert.equal(again.canCancel, true);
  assert.equal(again.endsIfCancelled, null);
  for (const renewing of [false, null, undefined]) {
    assert.equal(describeSubscription({ ...cancelled, renewing }, now)!.canCancel, false, String(renewing));
  }
});

test('a yearly plan says until when it runs and that it does not renew', () => {
  const view = describeSubscription({ entitlement: 'paid', plan: 'yearly', paidUntil: '2027-12-01T08:00:00Z',
    periodStart: '2026-12-01T08:00:00Z' }, at('2026-12-01T09:00:00Z'));
  assert.ok(view);
  assert.equal(view.state, 'yearly');
  assert.equal(view.line, 'מנוי שנתי פעיל עד 1.12.2027. לא מתחדש אוטומטית.');
  assert.equal(view.shortLine, 'המנוי שלי: שנתי, עד 1.12.2027');
  assert.equal(view.planLine, 'מסלול שנתי — תשלום אחד ל־365 יום, בלי חידוש אוטומטי');
  assert.equal(view.paidOn, '1.12.2026');
  assert.equal(view.coveredUntil, '1.12.2027');
  assert.equal(view.nextCharge, null);
  assert.equal(view.canCancel, false, 'nothing renews, so there is no renewal to cancel');
  // A cancellation mark can only belong to a monthly row; it never changes the yearly text.
  assert.equal(describeSubscription({ entitlement: 'paid', plan: 'yearly', paidUntil: '2027-12-01T08:00:00Z',
    cancelRequestedAt: '2026-12-02T08:00:00Z' }, at('2026-12-03T09:00:00Z'))!.line, view.line);
});

test('the owner, and anything that is not a readable paid period, shows nothing', () => {
  const now = at('2026-12-01T10:00:00Z');
  assert.equal(describeSubscription({ entitlement: 'owner', plan: null, paidUntil: null }, now), null);
  // An owner result never turns into a subscription, whatever else it carries.
  assert.equal(describeSubscription({ entitlement: 'owner', plan: 'monthly', paidUntil: '2026-12-20T10:00:00Z' }, now), null);
  for (const facts of [
    { entitlement: 'paid', plan: null, paidUntil: '2026-12-20T10:00:00Z' },
    { entitlement: 'paid', plan: 'monthly', paidUntil: null },
    { entitlement: 'paid', plan: 'monthly', paidUntil: 'soon' },
    { entitlement: 'paid', plan: 'lifetime', paidUntil: '2026-12-20T10:00:00Z' },
    {},
  ]) assert.equal(describeSubscription(facts as SubscriptionFacts, now), null, JSON.stringify(facts));
  assert.equal(describeSubscription(monthlyCharge(PAID_1_11), Number.NaN), null);
});

test('one calendar month from the last day of a month ends on the last day of the next one', () => {
  for (const [start, next] of [
    ['2027-01-31T08:00:00Z', '28.2.2027'],
    ['2028-01-31T08:00:00Z', '29.2.2028'], // a leap year
    ['2027-01-29T08:00:00Z', '28.2.2027'],
    ['2027-03-31T07:00:00Z', '30.4.2027'],
    ['2027-08-31T07:00:00Z', '30.9.2027'],
    ['2026-12-31T08:00:00Z', '31.1.2027'], // into the next year
    ['2026-11-30T08:00:00Z', '30.12.2026'],
    ['2027-02-28T08:00:00Z', '28.3.2027'], // the day is kept, not pushed to the end of the month
  ]) {
    const view = describeSubscription(monthlyCharge(start), at(start) + DAY);
    assert.equal(view!.nextCharge, next, start);
    assert.equal(view!.endsIfCancelled, next, start);
    assert.equal(view!.line, `מנוי חודשי פעיל. החיוב הבא: ${next}. אפשר לבטל בכל עת.`);
  }
});

test('dates are days in Israel, not in UTC', () => {
  // The Israeli day starts at 22:00 UTC in winter and at 21:00 UTC in summer.
  assert.equal(formatSubscriptionDate(at('2026-11-30T21:59:59Z')), '30.11.2026');
  assert.equal(formatSubscriptionDate(at('2026-11-30T22:00:00Z')), '1.12.2026');
  assert.equal(formatSubscriptionDate(at('2027-06-30T20:59:59Z')), '30.6.2027');
  assert.equal(formatSubscriptionDate(at('2027-06-30T21:00:00Z')), '1.7.2027');
  assert.equal(SUBSCRIPTION_TIME_ZONE, 'Asia/Jerusalem');

  // Paid half an hour after midnight in Israel on 1.11: still 31.10 in UTC.
  const afterMidnight = describeSubscription(monthlyCharge('2026-10-31T22:30:00Z'), at('2026-11-02T10:00:00Z'))!;
  assert.equal(afterMidnight.paidOn, '1.11.2026');
  assert.equal(afterMidnight.nextCharge, '1.12.2026');
  // 31.1 in Israel is still 30.1 in UTC. A month counted in UTC would end on
  // 28.2 at 22:30 UTC, which is already 1.3 in Israel; the paid month ends on 28.2.
  const lastDay = describeSubscription(monthlyCharge('2027-01-30T22:30:00Z'), at('2027-02-02T10:00:00Z'))!;
  assert.equal(lastDay.paidOn, '31.1.2027');
  assert.equal(lastDay.nextCharge, '28.2.2027');
  assert.equal(new Date(addCalendarMonth(at('2027-01-30T22:30:00Z'))).toISOString(), '2027-02-27T22:30:00.000Z');
});

test('a month keeps the hour on the Israeli clock across a clock change', () => {
  // 10:00 on 10.3 is winter time; 10:00 on 10.4 is summer time, an hour earlier in UTC.
  assert.equal(new Date(addCalendarMonth(at('2027-03-10T08:00:00Z'))).toISOString(), '2027-04-10T07:00:00.000Z');
  // And back: 10:00 on 10.10 (summer) to 10:00 on 10.11 (winter).
  assert.equal(new Date(addCalendarMonth(at('2027-10-10T07:00:00Z'))).toISOString(), '2027-11-10T08:00:00.000Z');
  assert.equal(new Date(addCalendarMonth(at(PAID_1_11))).toISOString(), '2026-12-01T08:00:00.000Z');
});

test('a start the database did not report is worked out from the end and the days one charge grants', () => {
  assert.equal(PLANS.monthly.grantDays, 35);
  const { periodStart: _unknown, ...withoutStart } = monthlyCharge(PAID_1_11);
  const now = at('2026-11-02T10:00:00Z');
  for (const facts of [withoutStart, { ...withoutStart, periodStart: null }, { ...withoutStart, periodStart: 'unknown' },
    // A start that is not before the end is not a start.
    { ...withoutStart, periodStart: '2026-12-07T08:00:00Z' }]) {
    const view = describeSubscription(facts, now)!;
    assert.equal(view.line, 'מנוי חודשי פעיל. החיוב הבא: 1.12.2026. אפשר לבטל בכל עת.', JSON.stringify(facts));
    assert.equal(view.endsIfCancelled, '1.12.2026');
    assert.equal(view.paidOn, null, 'a worked-out start is not shown as the day of the payment');
  }
  // The derived start follows the constant, not a number written here.
  const end = at('2027-05-20T09:00:00Z');
  assert.equal(describeSubscription({ entitlement: 'paid', plan: 'monthly', paidUntil: new Date(end).toISOString() },
    end - 34 * DAY)!.nextCharge, formatSubscriptionDate(addCalendarMonth(end - PLANS.monthly.grantDays * DAY)));
});

test('a cancellation never promises more than the period the database holds, and never a day that has passed', () => {
  // A row written under the first version of the plan: 30 days, shorter than
  // the calendar month that follows 1.12.
  const shortRow: SubscriptionFacts = { entitlement: 'paid', plan: 'monthly',
    periodStart: '2026-12-01T08:00:00Z', paidUntil: '2026-12-31T08:00:00Z' };
  const short = describeSubscription(shortRow, at('2026-12-05T10:00:00Z'))!;
  assert.equal(short.nextCharge, '1.1.2027');
  assert.equal(short.endsIfCancelled, '31.12.2026');

  // The charge day itself, after the hour of the charge: the paid month has
  // ended, so a cancellation keeps the end where it is.
  const chargeDay = describeSubscription(monthlyCharge(PAID_1_11), at('2026-12-01T13:00:00Z'))!;
  assert.equal(chargeDay.state, 'monthly-active');
  assert.equal(chargeDay.line, 'מנוי חודשי פעיל. החיוב הבא: 1.12.2026. אפשר לבטל בכל עת.');
  assert.equal(chargeDay.endsIfCancelled, '6.12.2026');
});

test('a monthly plan whose next charge did not arrive says so instead of naming a day that has passed', () => {
  const view = describeSubscription(monthlyCharge(PAID_1_11), at('2026-12-03T10:00:00Z'))!;
  assert.equal(view.state, 'monthly-overdue');
  assert.equal(view.line, 'מנוי חודשי פעיל. החיוב החודשי עדיין לא התקבל, והגישה שלך פתוחה עד 6.12.2026. אפשר לבטל בכל עת.');
  assert.equal(view.shortLine, 'המנוי שלי: חודשי, גישה עד 6.12.2026');
  assert.equal(view.nextCharge, null);
  assert.equal(view.coveredUntil, '6.12.2026');
  assert.equal(view.canCancel, true);
  assert.equal(view.endsIfCancelled, '6.12.2026');
  // The first moment of the day after the charge day, in Israel.
  assert.equal(describeSubscription(monthlyCharge(PAID_1_11), at('2026-12-01T21:59:59Z'))!.state, 'monthly-active');
  assert.equal(describeSubscription(monthlyCharge(PAID_1_11), at('2026-12-01T22:00:00Z'))!.state, 'monthly-overdue');
});

test('the purchase form names the day one charge made today covers until', () => {
  assert.equal(monthlyCoverageEnd(at('2026-12-01T10:00:00Z')), '1.1.2027');
  assert.equal(monthlyCoverageEnd(at('2027-01-31T10:00:00Z')), '28.2.2027');
  assert.equal(monthlyCoverageEnd(at('2026-12-31T22:30:00Z')), '1.2.2027', 'already 1.1 in Israel');
});

test('no text shown to a teacher writes a date or a fraction with a slash', () => {
  const now = at('2026-11-02T10:00:00Z');
  const views = [
    describeSubscription(monthlyCharge(PAID_1_11), now),
    describeSubscription(monthlyCharge(PAID_1_11), at('2026-12-03T10:00:00Z')),
    describeSubscription({ ...monthlyCharge(PAID_1_11), cancelRequestedAt: '2026-11-02T09:00:00Z' }, now),
    describeSubscription({ entitlement: 'paid', plan: 'yearly', paidUntil: '2027-12-01T08:00:00Z' }, now),
  ];
  for (const view of views) {
    assert.ok(view);
    for (const text of [view.line, view.shortLine, view.planLine, view.coveredUntil, view.paidOn ?? '', view.nextCharge ?? '', view.endsIfCancelled ?? '']) {
      assert.equal(text.includes('/'), false, text);
    }
    assert.match(view.coveredUntil, /^\d{1,2}\.\d{1,2}\.\d{4}$/);
  }
  assert.equal(TEACHER_SUBSCRIPTION_PATH, '/teachers/subscription');
});

// ---------------------------------------------------------------------------
// The migration. It is applied later by the reviewed migration tool; these
// assertions pin the properties the site relies on, read from the file itself.
// ---------------------------------------------------------------------------
const migration = readFileSync(new URL('../../../supabase/migrations/20261201120000_teacher_entitlements_cancel.sql', import.meta.url), 'utf8');
const earlier = readFileSync(new URL('../../../supabase/migrations/20261130120000_teacher_entitlements_grow_plans.sql', import.meta.url), 'utf8');
/** Statements only: comment lines explain, and must not satisfy an assertion. */
const sql = migration.split('\n').filter((line) => !line.trimStart().startsWith('--')).join('\n');
/** From `create function <name>(` to the end of its body. */
function definition(source: string, name: string): string {
  const start = source.search(new RegExp(`create (?:or replace )?function ${name.replace('.', '\\.')}\\(`));
  assert.ok(start >= 0, name + ' is defined');
  const end = source.indexOf('$$;', start);
  assert.ok(end > start, name + ' has a body');
  return source.slice(start, end);
}
const FUNCTIONS = [
  'noam_teacher_access.paid_month_end',
  'noam_teacher_access.self_status',
  'noam_teacher_access.request_cancel',
  'noam_teacher_access.mark_cancel_notified',
  'public.noam_teacher_access_cancel',
  'public.noam_teacher_access_cancel_notified',
];

test('the cancellation migration is one transaction that only adds: two columns and the functions around them', () => {
  assert.match(sql.trim(), /^begin;[\s\S]*\ncommit;$/);
  assert.equal(sql.split(/^begin;$/m).length - 1, 1);
  assert.equal(sql.split(/^commit;$/m).length - 1, 1);
  assert.match(sql, /alter table noam_teacher_access\.entitlements\s+add column cancel_requested_at timestamptz,\s+add column cancel_notified_at timestamptz,/);
  assert.match(sql, /check \(cancel_notified_at is null or cancel_requested_at is not null\)/);
  for (const gone of [/\bdrop\b/i, /\bdelete\s+from\b/i, /\btruncate\b/i, /\binsert\s+into\b/i, /\bcreate\s+policy\b/i, /\bdisable row level security\b/i,
    /\bgrant\b[^;]*\bon\s+(?:table|all tables|schema)\b/i]) {
    assert.doesNotMatch(sql, gone);
  }
  const defined = [...sql.matchAll(/create (?:or replace )?function ([a-z_.]+)\(/g)].map((match) => match[1]);
  assert.deepEqual(defined, FUNCTIONS, 'exactly these functions, and nothing that grants or revokes a payment');
  // Only the status function existed before; everything else is new and fails loudly if applied twice.
  assert.deepEqual([...sql.matchAll(/create or replace function ([a-z_.]+)\(/g)].map((match) => match[1]), ['noam_teacher_access.self_status']);
  // No client role can read or write the table, the new columns included.
  assert.match(sql, /revoke all on all tables in schema noam_teacher_access from public, anon, authenticated, service_role;/);
});

test('every function in the migration pins its search path, and only a signed-in teacher can call the new ones', () => {
  for (const name of FUNCTIONS) {
    const body = definition(sql, name);
    assert.match(body, /security (?:definer|invoker) set search_path = '' as \$\$/, name);
    const signature = name === 'noam_teacher_access.paid_month_end' ? `${name}(timestamptz)` : `${name}()`;
    assert.ok(sql.includes(`revoke all on function ${signature} from public, anon, authenticated, service_role;`), name + ' is revoked from every client role first');
    const grants = [...sql.matchAll(/grant execute on function ([a-z_.]+)\([a-z]*\) to ([a-z_, ]+);/g)].filter((match) => match[1] === name).map((match) => match[2]);
    if (name === 'noam_teacher_access.paid_month_end') assert.deepEqual(grants, [], 'the helper is called only from inside');
    else if (name === 'noam_teacher_access.self_status') assert.deepEqual(grants, ['authenticated, service_role'], 'unchanged from the earlier migration');
    else assert.deepEqual(grants, ['authenticated'], name + ' is granted to signed-in accounts only');
  }
  assert.doesNotMatch(sql, /grant execute[^;]*\banon\b/);
  // The functions that touch the table run as their owner; the public wrappers and the date helper do not.
  for (const name of ['noam_teacher_access.self_status', 'noam_teacher_access.request_cancel', 'noam_teacher_access.mark_cancel_notified']) {
    assert.match(definition(sql, name), /security definer/, name);
  }
  for (const name of ['public.noam_teacher_access_cancel', 'public.noam_teacher_access_cancel_notified', 'noam_teacher_access.paid_month_end']) {
    assert.match(definition(sql, name), /security invoker/, name);
  }
  assert.match(definition(sql, 'public.noam_teacher_access_cancel'), /select noam_teacher_access\.request_cancel\(\)\s*$/);
  assert.match(definition(sql, 'public.noam_teacher_access_cancel_notified'), /select noam_teacher_access\.mark_cancel_notified\(\)\s*$/);
});

/** The rows of the calling account: bound to it, or unbound and paid with the address Google vouches for. */
const OWN_ROWS = "(e.user_id = actor or (e.user_id is null and mail is not null and lower(e.email) = mail))";
const GOOGLE_ONLY = `if actor is null
     or coalesce(auth.jwt() ->> 'is_anonymous', 'false') <> 'false'
     or auth.jwt() -> 'app_metadata' ->> 'provider' is distinct from 'google' then
    raise exception using errcode = '42501', message = 'SIGN_IN_REQUIRED';`;

test('the status keeps its three keys and adds the start and the cancellation of the same row', () => {
  const status = definition(sql, 'noam_teacher_access.self_status');
  assert.match(status, /returns jsonb\s+language plpgsql stable security definer/);
  assert.match(status, /actor uuid := auth\.uid\(\);/);
  assert.match(status, /select e\.plan, e\.starts_at, e\.expires_at, e\.cancel_requested_at, e\.cancel_notified_at into chosen/);
  assert.ok(status.includes(OWN_ROWS));
  assert.match(status, /return jsonb_build_object\(\s*'active', chosen\.expires_at is not null,\s*'plan', chosen\.plan,\s*'expiresAt', chosen\.expires_at,\s*'startsAt', chosen\.starts_at,\s*'cancelRequestedAt', chosen\.cancel_requested_at,\s*'cancelNotifiedAt', chosen\.cancel_notified_at,\s*'renewing', renewing,\s*'pendingCancelNotice', pending\);/);
  // The row choice is the one the earlier migration made: active, unexpired, the latest end.
  const before = definition(earlier, 'noam_teacher_access.self_status');
  for (const rule of ["where e.status = 'active'", 'and e.expires_at > statement_timestamp()', OWN_ROWS, 'order by e.expires_at desc', 'limit 1;']) {
    assert.ok(before.includes(rule) && status.includes(rule), rule);
  }
  // The chosen row's own rule has no plan in it: it may be a yearly period.
  const chosenRule = status.slice(status.indexOf('into chosen'), status.indexOf('limit 1;'));
  assert.equal(chosenRule.includes("e.plan = "), false);
  // Binding answers with the status, so it has the same shape without being redefined.
  assert.match(definition(earlier, 'noam_teacher_access.bind_self'), /return noam_teacher_access\.self_status\(\);/);
  assert.doesNotMatch(sql, /function noam_teacher_access\.bind_self/);
  assert.doesNotMatch(sql, /function noam_teacher_access\.(?:grant|revoke|secret_ok|google_email)\(/, 'the payment functions are not touched');
});

test('the status says whether a standing order still renews and which cancellation the owner was not told about, whatever row it chose', () => {
  const status = definition(sql, 'noam_teacher_access.self_status');
  const MONTHLY_RUNNING = /where e\.plan = 'monthly'\s+and e\.status = 'active'\s+and e\.expires_at > statement_timestamp\(\)\s+/.source;
  const own = OWN_ROWS.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // renewing: a running monthly row with no cancellation asked.
  assert.match(status, new RegExp(`select exists \\(\\s*select 1\\s+from noam_teacher_access\\.entitlements e\\s+${MONTHLY_RUNNING}and e\\.cancel_requested_at is null\\s+and ${own}\\s*\\) into renewing;`));
  // pendingCancelNotice: the end and the request time of a running monthly row, cancelled and not reported; null when there is none.
  assert.match(status, new RegExp(`select jsonb_build_object\\('expiresAt', e\\.expires_at, 'cancelRequestedAt', e\\.cancel_requested_at\\) into pending\\s+from noam_teacher_access\\.entitlements e\\s+${MONTHLY_RUNNING}and e\\.cancel_requested_at is not null\\s+and e\\.cancel_notified_at is null\\s+and ${own}\\s+order by e\\.expires_at desc\\s+limit 1;`));
  assert.match(status, /renewing boolean;\s+pending jsonb;/);
  // Three reads, each of the caller's own rows only, and nothing written.
  assert.equal(status.split(OWN_ROWS).length - 1, 3);
  assert.equal(/\b(?:update|insert|delete)\b/.test(status), false);
  // The site reads exactly these keys.
  const reader = readFileSync(new URL('../src/lib/teacherEntitlement.ts', import.meta.url), 'utf8');
  for (const key of ['status.renewing', 'status.pendingCancelNotice', 'status.startsAt', 'status.cancelRequestedAt', 'status.cancelNotifiedAt']) {
    assert.ok(reader.includes(key), key);
  }
  assert.match(reader, /const \{ expiresAt, cancelRequestedAt \} = value as Record<string, unknown>;/);
});

test('a cancellation touches only the caller\'s running monthly rows, keeps the first request and never lengthens a period', () => {
  const cancel = definition(sql, 'noam_teacher_access.request_cancel');
  assert.match(cancel, /returns jsonb\s+language plpgsql volatile security definer/);
  assert.match(cancel, /actor uuid := auth\.uid\(\);/);
  assert.ok(cancel.includes(GOOGLE_ONLY), 'the same identity rule bind_self applies before it writes');
  assert.ok(definition(earlier, 'noam_teacher_access.bind_self').includes(GOOGLE_ONLY));
  assert.match(cancel, /mail := noam_teacher_access\.google_email\(actor\);/);
  assert.equal(cancel.split(/\bupdate\b/).length - 1, 1, 'one statement writes');
  const update = cancel.slice(cancel.indexOf('update noam_teacher_access.entitlements e'), cancel.indexOf('returning '));
  assert.match(update, /where e\.plan = 'monthly'\s+and e\.status = 'active'\s+and e\.expires_at > statement_timestamp\(\)\s+and /);
  assert.ok(update.trimEnd().endsWith(OWN_ROWS), 'no row of another account, and no parameter that could name one');
  assert.doesNotMatch(update, /yearly/);
  const set = update.slice(update.indexOf('set '), update.indexOf('where e.plan'));
  assert.match(set, /cancel_requested_at = coalesce\(e\.cancel_requested_at, statement_timestamp\(\)\)/, 'a second request keeps the first time');
  assert.match(set, /user_id = coalesce\(e\.user_id, actor\)/);
  assert.match(set, /expires_at = case\s+when noam_teacher_access\.paid_month_end\(e\.starts_at\) > statement_timestamp\(\)\s+then least\(e\.expires_at, noam_teacher_access\.paid_month_end\(e\.starts_at\)\)\s+else e\.expires_at\s+end/,
    'the end of the paid month, never later than the current end and never a moment that has passed');
  assert.deepEqual([...set.matchAll(/^\s*(?:set )?([a-z_]+) = /gm)].map((match) => match[1]), ['cancel_requested_at', 'user_id', 'expires_at'],
    'the status, the plan, the price and the start are never written');
  assert.match(sql, /create function noam_teacher_access\.request_cancel\(\) returns jsonb/, 'no argument: the session alone says whose plan it is');

  // What the call did is read from the rows the UPDATE itself returned, the
  // latest end first, and never from the row the status chooses.
  assert.match(cancel, /with changed as \(\s+update noam_teacher_access\.entitlements e/);
  assert.match(cancel, /returning e\.expires_at, e\.cancel_requested_at, e\.cancel_notified_at\s+\)\s+select c\.expires_at, c\.cancel_requested_at, c\.cancel_notified_at into last_row\s+from changed c\s+order by c\.expires_at desc\s+limit 1;/);
  assert.match(cancel, /return noam_teacher_access\.self_status\(\) \|\| jsonb_build_object\(\s*'cancelled', last_row\.expires_at is not null,\s*'cancelledUntil', last_row\.expires_at,\s*'cancelledAt', last_row\.cancel_requested_at,\s*'cancelledNotifiedAt', last_row\.cancel_notified_at\);/);
  // None of the four keys is a key of the status, so the status part of the answer is not overwritten.
  const statusKeys = [...definition(sql, 'noam_teacher_access.self_status').matchAll(/^\s+'([A-Za-z]+)', /gm)].map((match) => match[1]);
  assert.deepEqual(statusKeys, ['active', 'plan', 'expiresAt', 'startsAt', 'cancelRequestedAt', 'cancelNotifiedAt', 'renewing', 'pendingCancelNotice']);
  for (const key of ['cancelled', 'cancelledUntil', 'cancelledAt', 'cancelledNotifiedAt']) assert.equal(statusKeys.includes(key), false, key);
  // The route reads the same four.
  const route = readFileSync(new URL('../src/lib/teacherSubscriptionCancel.ts', import.meta.url), 'utf8');
  for (const read of ['const { cancelled } = answer.value;', 'factTime(answer.value.cancelledUntil)', 'factTime(answer.value.cancelledAt)', 'factTime(answer.value.cancelledNotifiedAt)']) {
    assert.ok(route.includes(read), read);
  }

  // The paid month is counted on the calendar the site shows dates in.
  const month = definition(sql, 'noam_teacher_access.paid_month_end');
  assert.ok(month.includes(`((p_start at time zone '${SUBSCRIPTION_TIME_ZONE}') + interval '1 month') at time zone '${SUBSCRIPTION_TIME_ZONE}'`));
});

test('the owner-notified mark is written only on the caller\'s own cancelled rows', () => {
  const mark = definition(sql, 'noam_teacher_access.mark_cancel_notified');
  assert.ok(mark.includes(GOOGLE_ONLY));
  assert.match(sql, /create function noam_teacher_access\.mark_cancel_notified\(\) returns jsonb/);
  const update = mark.slice(mark.indexOf('update noam_teacher_access.entitlements e'), mark.indexOf('return noam_teacher_access.self_status();'));
  assert.match(update, /set cancel_notified_at = statement_timestamp\(\)\s+where e\.cancel_requested_at is not null\s+and e\.cancel_notified_at is null\s+and e\.status = 'active'\s+and e\.expires_at > statement_timestamp\(\)\s+and /);
  assert.ok(update.trimEnd().endsWith(OWN_ROWS + ';'));
  assert.equal(update.slice(update.indexOf('set '), update.indexOf('where ')).trim(), 'set cancel_notified_at = statement_timestamp()',
    'the mark is the only column written: no end, no status, no request time');
  assert.equal(mark.split(/\bupdate\b/).length - 1, 1);
  // The file explains why the mark is trusted to the teacher's own session.
  assert.match(migration, /-- Why the teacher's session and not a server secret:/);
});

test('the site calls the functions the migration publishes, with the names it publishes them under', () => {
  const entitlement = readFileSync(new URL('../src/lib/teacherEntitlement.ts', import.meta.url), 'utf8');
  assert.match(entitlement, /export type TeacherAccessRpc = 'status' \| 'bind' \| 'cancel' \| 'cancel_notified';/);
  assert.match(entitlement, /'\/rest\/v1\/rpc\/noam_teacher_access_' \+ rpc/);
  for (const rpc of ['cancel', 'cancel_notified']) assert.ok(sql.includes(`create function public.noam_teacher_access_${rpc}() returns jsonb`), rpc);
  for (const rpc of ['status', 'bind']) {
    const first = readFileSync(new URL('../../../supabase/migrations/20261126020000_teacher_entitlements.sql', import.meta.url), 'utf8');
    assert.ok(first.includes(`create function public.noam_teacher_access_${rpc}() returns jsonb`), rpc);
  }
});
