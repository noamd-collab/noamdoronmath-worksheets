/**
 * What a paying teacher is told about the subscription: until when the last
 * payment covers, when the next charge is, and what a cancellation changes.
 *
 * Pure: no clock, no network. Every date is shown as D.M.YYYY on the Israeli
 * calendar, the same calendar noam_teacher_access.paid_month_end() counts the
 * paid month on, so the page and the database name the same day.
 */
import { PLANS, type PlanId } from './checkout';

export const SUBSCRIPTION_TIME_ZONE = 'Asia/Jerusalem';
export const TEACHER_SUBSCRIPTION_PATH = '/teachers/subscription';
export const TEACHER_SUBSCRIPTION_TITLE = 'המנוי שלי';

const DAY_MS = 86_400_000;

/** The part of a paid-access result the subscription text is built from. */
export type SubscriptionFacts = {
  entitlement: 'owner' | 'paid';
  plan: PlanId | null;
  /** ISO time the access ends as the database holds it. */
  paidUntil: string | null;
  /** ISO time of the charge that opened the period. Unknown until the database reports it. */
  periodStart?: string | null;
  /** ISO time the teacher asked to cancel, or null. */
  cancelRequestedAt?: string | null;
  /**
   * True when a monthly standing order of the account still renews, whichever
   * period the fields above describe. It matters when that period is not the
   * renewing one: a yearly period, or a monthly one already cancelled. Null or
   * absent until the database reports it.
   */
  renewing?: boolean | null;
};

export type SubscriptionState =
  /** Monthly, renewing: the next charge is today or ahead. */
  | 'monthly-active'
  /** Monthly, renewing, but the next charge has not arrived: inside the days of grace. */
  | 'monthly-overdue'
  | 'monthly-cancelled'
  | 'yearly';

export type SubscriptionView = {
  state: SubscriptionState;
  plan: PlanId;
  /** The sentence the teacher reads. */
  line: string;
  /** The same answer in a few words, for the link in the workspace header. */
  shortLine: string;
  /** What was bought, in words. */
  planLine: string;
  /** D.M.YYYY of the charge that opened the period, when the database reported it. */
  paidOn: string | null;
  /** D.M.YYYY the last payment covers until. */
  coveredUntil: string;
  /** D.M.YYYY of the next charge. Null when nothing more will be charged. */
  nextCharge: string | null;
  /**
   * True while a monthly standing order of the account renews: the only thing
   * there is to cancel. It can be true under a yearly period too, when the
   * account also holds a monthly one.
   */
  canCancel: boolean;
  /**
   * D.M.YYYY the access would end on if the teacher cancelled now. Known only
   * when the period shown is the renewing monthly one; null otherwise.
   */
  endsIfCancelled: string | null;
};

type CalendarTime = { year: number; month: number; day: number; hour: number; minute: number; second: number };

const partsFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: SUBSCRIPTION_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric', month: 'numeric', day: 'numeric',
  hour: 'numeric', minute: 'numeric', second: 'numeric',
});

/** The Israeli wall-clock reading of an instant. */
function calendarTime(ms: number): CalendarTime {
  const read: Record<string, number> = {};
  for (const part of partsFormat.formatToParts(new Date(ms))) {
    if (part.type !== 'literal') read[part.type] = Number(part.value);
  }
  return { year: read.year, month: read.month, day: read.day, hour: read.hour, minute: read.minute, second: read.second };
}

/** The instant of an Israeli wall-clock reading. */
function instantOf(time: CalendarTime): number {
  const wall = Date.UTC(time.year, time.month - 1, time.day, time.hour, time.minute, time.second);
  // The offset depends on the instant, so correct the first guess once more;
  // two rounds settle on either side of a clock change.
  let guess = wall;
  for (let round = 0; round < 2; round += 1) {
    const seen = calendarTime(guess);
    guess += wall - Date.UTC(seen.year, seen.month - 1, seen.day, seen.hour, seen.minute, seen.second);
  }
  return guess;
}

/** D.M.YYYY on the Israeli calendar, without leading zeros. */
export function formatSubscriptionDate(ms: number): string {
  const { day, month, year } = calendarTime(ms);
  return `${day}.${month}.${year}`;
}

/**
 * The same day and hour one calendar month later, on the Israeli calendar. A
 * day the next month does not have becomes its last day: 31.1 gives 28.2 (or
 * 29.2), as Postgres does in paid_month_end().
 */
export function addCalendarMonth(ms: number): number {
  const time = calendarTime(ms);
  const year = time.month === 12 ? time.year + 1 : time.year;
  const month = time.month === 12 ? 1 : time.month + 1;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return instantOf({ ...time, year, month, day: Math.min(time.day, lastDay) });
}

/** Whole days since the epoch of the Israeli calendar day an instant falls on. */
function calendarDay(ms: number): number {
  const { year, month, day } = calendarTime(ms);
  return Date.UTC(year, month - 1, day) / DAY_MS;
}

function parseTime(value: string | null | undefined): number | null {
  if (typeof value !== 'string') return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

/** D.M.YYYY until which a monthly charge made at `now` covers: shown on the purchase form. */
export function monthlyCoverageEnd(now: number): string {
  return formatSubscriptionDate(addCalendarMonth(now));
}

/**
 * The sentence for a cancelled monthly plan. It says until when the access
 * stays and promises nothing about charges: only the owner stopping the
 * standing order at Grow ends them.
 */
export function cancelledSubscriptionLine(untilMs: number): string {
  return `המנוי בוטל. הגישה שלך נשארת עד ${formatSubscriptionDate(untilMs)}.`;
}

const PLAN_LINES: Record<PlanId, string> = {
  monthly: `מסלול חודשי — ${PLANS.monthly.price} ש״ח לחודש, בהוראת קבע שמתחדשת כל חודש עד שמבטלים`,
  yearly: `מסלול שנתי — ${PLANS.yearly.price} ש״ח בתשלום אחד, ל־${PLANS.yearly.days} יום, בלי חידוש אוטומטי`,
};

/**
 * The text for one account at one moment. Null for the owner, who has no
 * subscription, and for anything that is not an active paid period.
 */
export function describeSubscription(facts: SubscriptionFacts, now: number): SubscriptionView | null {
  if (facts.entitlement !== 'paid' || (facts.plan !== 'monthly' && facts.plan !== 'yearly')) return null;
  const until = parseTime(facts.paidUntil);
  if (until === null || !Number.isFinite(now)) return null;
  const accessUntil = formatSubscriptionDate(until);
  const reportedStart = parseTime(facts.periodStart);
  const paidOn = reportedStart !== null && reportedStart < until ? formatSubscriptionDate(reportedStart) : null;
  const common = { plan: facts.plan, planLine: PLAN_LINES[facts.plan], paidOn };
  // The period shown below may not be the one a standing order renews: a
  // yearly period can outlive a monthly one, and a monthly charge can arrive
  // after an earlier one was cancelled. The database says so in `renewing`.
  const renewsElsewhere = facts.renewing === true;

  if (facts.plan === 'yearly') {
    return {
      ...common, state: 'yearly',
      line: `מנוי שנתי פעיל עד ${accessUntil}. לא מתחדש אוטומטית.`,
      shortLine: `${TEACHER_SUBSCRIPTION_TITLE}: שנתי, עד ${accessUntil}`,
      coveredUntil: accessUntil, nextCharge: null, canCancel: renewsElsewhere, endsIfCancelled: null,
    };
  }

  if (parseTime(facts.cancelRequestedAt) !== null) {
    // The database already moved the end to the end of the paid month. Read it
    // from there; working it out again here could name a different day.
    return {
      ...common, state: 'monthly-cancelled',
      line: cancelledSubscriptionLine(until),
      shortLine: `${TEACHER_SUBSCRIPTION_TITLE}: בוטל, גישה עד ${accessUntil}`,
      coveredUntil: accessUntil, nextCharge: null, canCancel: renewsElsewhere, endsIfCancelled: null,
    };
  }
  // From here the period shown is a monthly one with no cancellation: it is
  // itself the renewing plan, whether or not the database also says so.

  // One charge writes grantDays of access, so a start the database did not
  // report is that many days before the end.
  const start = reportedStart !== null && reportedStart < until
    ? reportedStart : until - PLANS.monthly.grantDays * DAY_MS;
  const monthEnd = addCalendarMonth(start);
  const nextCharge = formatSubscriptionDate(monthEnd);
  // What request_cancel() would write: the end of the paid month, never later
  // than the current end, and never a moment that has already passed.
  const endsIfCancelled = formatSubscriptionDate(monthEnd > now ? Math.min(until, monthEnd) : until);

  if (calendarDay(monthEnd) < calendarDay(now)) {
    return {
      ...common, state: 'monthly-overdue',
      line: `מנוי חודשי פעיל. החיוב החודשי עדיין לא התקבל, והגישה שלך פתוחה עד ${accessUntil}. אפשר לבטל בכל עת.`,
      shortLine: `${TEACHER_SUBSCRIPTION_TITLE}: חודשי, גישה עד ${accessUntil}`,
      coveredUntil: accessUntil, nextCharge: null, canCancel: true, endsIfCancelled,
    };
  }
  return {
    ...common, state: 'monthly-active',
    line: `מנוי חודשי פעיל. החיוב הבא: ${nextCharge}. אפשר לבטל בכל עת.`,
    shortLine: `${TEACHER_SUBSCRIPTION_TITLE}: חודשי, החיוב הבא ${nextCharge}`,
    coveredUntil: nextCharge, nextCharge, canCancel: true, endsIfCancelled,
  };
}
