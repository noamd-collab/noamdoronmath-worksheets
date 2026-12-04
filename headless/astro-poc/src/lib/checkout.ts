/**
 * Checkout validation for the teacher-area access plans.
 *
 * The five customer fields are the ones Grow requires on a checkout page:
 * first name, last name, phone without the leading prefix, country, email.
 * Nothing here talks to a payment provider; the redirect URL comes from the
 * server environment so no key or link is ever shipped to the browser bundle.
 */

import { isTeacherLaunchOfferActive, TEACHER_LAUNCH_END_MS } from './teacherLaunchOffer';
import { normalizePhone, validateCustomer } from './customerDetails';

export { normalizePhone };

export type PlanId = 'monthly' | 'yearly';

export type CheckoutInput = {
  plan?: unknown;
  firstName?: unknown;
  lastName?: unknown;
  phone?: unknown;
  country?: unknown;
  email?: unknown;
  terms?: unknown;
  reminder?: unknown;
  quotedPrice?: unknown;
};

export type NormalizedCheckout = {
  plan: PlanId;
  firstName: string;
  lastName: string;
  /** Local Israeli format: 0XXXXXXXXX */
  phone: string;
  /** Digits without the leading zero, as Grow stores it. */
  phoneNational: string;
  country: string;
  email: string;
  reminder: boolean;
};

export type Plan = {
  id: PlanId;
  /** Length of one paid period as shown to the customer. */
  days: number;
  /**
   * Days of access written for one successful charge. A monthly standing order
   * is charged once a calendar month (up to 31 days apart) and Grow retries a
   * failed card for a few days, so one charge covers 35 days: a paying teacher
   * is never locked out between two charges, and a cancelled or failed
   * standing order still ends within days of the paid month. Must equal the
   * value noam_teacher_access.grant() expects for the plan.
   */
  grantDays: number;
  /** Shekels, as charged by the Grow payment page of the plan. */
  price: number;
  /**
   * Shekels, shown crossed out in grey beside the price (Noam, 4 Dec 2026).
   * Never charged.
   */
  crossedOutPrice: number;
  label: string;
  /** True when Grow charges the price again every month until cancelled. */
  recurring: boolean;
};

/**
 * Teacher prices from 4 Dec 2026, when Noam cancelled the December launch
 * offer: 39 a month and 390 a year, two months free (Noam, 4 Dec 2026:
 * «המחירים הם 39 לחודש ו390 שקלים לשנה. (2 חודשים חינם!!!!)»). Each price is
 * shown beside a grey crossed-out price, 99 a month and 1,188 a year.
 * Before TEACHER_LAUNCH_END_MS the regular yearly price was
 * YEARLY_REGULAR_PRICE_DECEMBER_2026; see regularPricesAt. The provider
 * callback still recognizes the earlier amounts.
 */
export const PLANS: Record<PlanId, Plan> = {
  monthly: { id: 'monthly', days: 30, grantDays: 35, price: 39, crossedOutPrice: 99, label: 'חודשי', recurring: true },
  yearly: { id: 'yearly', days: 365, grantDays: 365, price: 390, crossedOutPrice: 1188, label: 'שנתי', recurring: false },
};

/** Months the yearly plan saves against twelve monthly charges: 2. */
export const YEARLY_FREE_MONTHS = Math.round((12 * PLANS.monthly.price - PLANS.yearly.price) / PLANS.monthly.price);

/** 1188 as "1,188". */
export function formatCrossedOutPrice(price: number): string {
  return price.toLocaleString('en-US');
}

/**
 * The regular yearly price while the December 2026 launch runs. 30% off it is
 * the launch price of 227.50, which Noam kept for December (3 Dec 2026).
 */
export const YEARLY_REGULAR_PRICE_DECEMBER_2026 = 325;

/** The regular price of each plan at a moment: 325 a year until the launch ended, then 390. */
export function regularPricesAt(now = Date.now()): Record<PlanId, number> {
  return {
    monthly: PLANS.monthly.price,
    yearly: now < TEACHER_LAUNCH_END_MS ? YEARLY_REGULAR_PRICE_DECEMBER_2026 : PLANS.yearly.price,
  };
}

/** The sale is for the first monthly charge or one full year. Renewals stay at the base rate. */
export function teacherOfferAt(now = Date.now()) {
  const promotion = isTeacherLaunchOfferActive(now);
  const regular = regularPricesAt(now);
  const price = (amount: number) => promotion ? Math.round(amount * 70) / 100 : amount;
  return { promotion, regular, prices: { monthly: price(regular.monthly), yearly: price(regular.yearly) } };
}

export function formatTeacherPrice(price: number): string {
  return Number.isInteger(price) ? String(price) : price.toFixed(2);
}

export function isPlanId(value: unknown): value is PlanId {
  return value === 'monthly' || value === 'yearly';
}

export type ValidationResult =
  | { ok: true; value: NormalizedCheckout }
  | { ok: false; code: string; message: string };

export function validateCheckout(input: CheckoutInput): ValidationResult {
  const plan = isPlanId(input.plan) ? input.plan : null;
  if (!plan) {
    return { ok: false, code: 'INVALID_PLAN', message: 'צריך לבחור מסלול תשלום.' };
  }
  const customer = validateCustomer(input);
  if (!customer.ok) return customer;
  return { ok: true, value: { plan, ...customer.value, reminder: input.reminder === true } };
}

/**
 * Grow's hosted payment page link, one per plan.
 * Set GROW_PAYMENT_URL_MONTHLY and GROW_PAYMENT_URL_YEARLY in the site
 * environment. Never hard-code a link in the repository.
 */
export function paymentUrlFor(plan: PlanId, env: Record<string, string | undefined>): string | null {
  const key = plan === 'monthly' ? 'GROW_PAYMENT_URL_MONTHLY' : 'GROW_PAYMENT_URL_YEARLY';
  const url = env[key]?.trim();
  if (!url) return null;
  if (!/^https:\/\//i.test(url)) return null;
  return url;
}

export function availableTeacherPlans(env: Record<string, string | undefined>) {
  return { monthly: Boolean(paymentUrlFor('monthly', env)), yearly: Boolean(paymentUrlFor('yearly', env)) };
}

export function buildPaymentRedirect(
  value: NormalizedCheckout,
  env: Record<string, string | undefined>,
  offer = teacherOfferAt()
): string | null {
  const base = paymentUrlFor(value.plan, env);
  if (!base) return null;
  const url = new URL(base);
  // Grow pre-fills what it can. The price is fixed on the Grow page itself;
  // the sum here only repeats it.
  url.searchParams.set('sum', formatTeacherPrice(offer.prices[value.plan]));
  url.searchParams.set('description', PLANS[value.plan].recurring
    ? 'גישה לאזור המורים — מסלול חודשי מתחדש'
    : `גישה לאזור המורים — ${PLANS[value.plan].days} יום`);
  url.searchParams.set('fullName', `${value.firstName} ${value.lastName}`);
  url.searchParams.set('phone', value.phoneNational);
  url.searchParams.set('email', value.email);
  url.searchParams.set('country', value.country);
  return url.toString();
}
