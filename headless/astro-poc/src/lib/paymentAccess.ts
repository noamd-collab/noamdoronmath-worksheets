import { paymentUrlFor } from './checkout';
import { runtimeProcessEnv } from './runtimeEnv';
import {
  requireGoogleTeacher,
  type TeacherAccessOptions,
  type TeacherAccessResult,
} from './teacherAccess';
import { paidAccessFor, type PaidTeacherAccess } from './teacherEntitlement';

/**
 * The owner account may always open the payment page and create a Grow
 * redirect, so the purchase can be rehearsed before it is open to teachers.
 * The address is compared to the Auth /user email, never to a query parameter,
 * form field, or client flag.
 */
export const PAYMENT_TEST_OWNER_EMAIL = 'amiramnoam@gmail.com';

export function isPaymentTestOwnerEmail(email: unknown): boolean {
  return typeof email === 'string' && email.trim().toLowerCase() === PAYMENT_TEST_OWNER_EMAIL;
}

export async function allowPaymentTesting(
  request: Request,
  options: TeacherAccessOptions = {}
): Promise<boolean> {
  const access = await requireGoogleTeacher(request, options);
  return access.ok && isPaymentTestOwnerEmail(access.email);
}

/**
 * The six server settings a purchase depends on. The names are the ones the
 * env schema declares in both Astro configs.
 */
export type PurchaseSettings = {
  GROW_PAYMENT_URL_MONTHLY?: string | null;
  GROW_PAYMENT_URL_YEARLY?: string | null;
  GROW_IPN_SECRET?: string | null;
  NOAM_TEACHER_GRANT_SECRET?: string | null;
  SUPABASE_URL?: string | null;
  SUPABASE_ANON_KEY?: string | null;
};

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/**
 * True only when a payment can be taken and then honoured: both plan links
 * exist as https links, and so do the four settings that turn a payment into
 * access. Grow reports the payment to /api/grow/notify, which checks the URL
 * key against GROW_IPN_SECRET and writes the access through Supabase with
 * SUPABASE_URL, SUPABASE_ANON_KEY and NOAM_TEACHER_GRANT_SECRET. If any one of
 * them is missing, that route answers NOT_CONFIGURED and the paid teacher stays
 * locked out. A teacher must never be able to pay while the site cannot open
 * access for that payment, so a half-configured set counts as not ready.
 */
export function purchaseCanBeHonoured(settings: PurchaseSettings): boolean {
  // The same link check the redirect uses, so the two cannot disagree.
  const links = {
    GROW_PAYMENT_URL_MONTHLY: text(settings.GROW_PAYMENT_URL_MONTHLY),
    GROW_PAYMENT_URL_YEARLY: text(settings.GROW_PAYMENT_URL_YEARLY),
  };
  return (
    paymentUrlFor('monthly', links) !== null &&
    paymentUrlFor('yearly', links) !== null &&
    text(settings.GROW_IPN_SECRET) !== '' &&
    text(settings.NOAM_TEACHER_GRANT_SECRET) !== '' &&
    text(settings.SUPABASE_URL) !== '' &&
    text(settings.SUPABASE_ANON_KEY) !== ''
  );
}

/**
 * The one opening rule for /payment, /api/checkout and the offer on /teachers.
 * The owner may always see and submit the form, to rehearse the purchase.
 * Everyone else gets the purchase flow only when purchaseCanBeHonoured() is
 * true for the site.
 */
export function purchaseFlowOpen(input: { owner: boolean; ready: boolean }): boolean {
  return input.owner === true || input.ready === true;
}

/**
 * What middleware hands to pages and routes: the two plan links and one
 * answer. The four secrets stay in middleware and never enter locals.
 */
export type PurchaseLocals = {
  growPaymentUrls?: { monthly: string; yearly: string };
  growPurchaseReady?: boolean;
};

export function purchaseLocalsFrom(settings: PurchaseSettings): Required<PurchaseLocals> {
  return {
    growPaymentUrls: {
      monthly: text(settings.GROW_PAYMENT_URL_MONTHLY),
      yearly: text(settings.GROW_PAYMENT_URL_YEARLY),
    },
    growPurchaseReady: purchaseCanBeHonoured(settings),
  };
}

type PlanLinkEnv = Record<'GROW_PAYMENT_URL_MONTHLY' | 'GROW_PAYMENT_URL_YEARLY', string>;

/**
 * Read what middleware resolved. The Wix worker has no process.env and always
 * has locals. A unit test or a local script that calls a route without
 * middleware has no locals, so process.env is the fallback there.
 */
export function purchaseSettingsFrom(
  locals: PurchaseLocals | undefined,
  env: Record<string, string | undefined> = runtimeProcessEnv()
): { ready: boolean; linkEnv: PlanLinkEnv } {
  const linkEnv: PlanLinkEnv = {
    GROW_PAYMENT_URL_MONTHLY: text(locals?.growPaymentUrls?.monthly) || text(env.GROW_PAYMENT_URL_MONTHLY),
    GROW_PAYMENT_URL_YEARLY: text(locals?.growPaymentUrls?.yearly) || text(env.GROW_PAYMENT_URL_YEARLY),
  };
  const ready =
    typeof locals?.growPurchaseReady === 'boolean'
      ? locals.growPurchaseReady
      : purchaseCanBeHonoured({ ...env, ...linkEnv });
  return { ready, linkEnv };
}

export type PurchaseRequestState = {
  /** The opening rule's answer for this visitor. */
  open: boolean;
  /** The Google identity. When ok, its email is the address the access opens for. */
  teacher: TeacherAccessResult;
  /** The two plan links, in the shape buildPaymentRedirect reads. */
  linkEnv: PlanLinkEnv;
};

/**
 * The rule and the identity for one request to /payment or /api/checkout.
 * Auth is asked once; an anonymous request never reaches Auth.
 */
export async function purchaseStateFor(
  request: Request,
  locals: PurchaseLocals | undefined,
  options: TeacherAccessOptions = {}
): Promise<PurchaseRequestState> {
  const { ready, linkEnv } = purchaseSettingsFrom(locals);
  const teacher = await requireGoogleTeacher(request, options);
  const owner = teacher.ok && isPaymentTestOwnerEmail(teacher.email);
  return { open: purchaseFlowOpen({ owner, ready }), teacher, linkEnv };
}

/** What the account already holds, as far as a new purchase is concerned. */
export type ExistingPaidPeriod =
  /** Nothing stands in the way: no session yet, no paid period, or the owner rehearsing. */
  | { state: 'none' }
  /** A paid period is running: show it, and sell nothing. */
  | { state: 'active'; access: PaidTeacherAccess }
  /** The database could not say. Nothing is sold until it can. */
  | { state: 'unknown' };

/**
 * A teacher who already pays is not sold a second plan. /payment shows the
 * running period instead of the form, and /api/checkout builds no Grow link.
 * The answer is the one the tools use (paidAccessFor), read for the identity
 * purchaseStateFor already verified, so Auth is still asked once.
 *
 * An answer that could not be read sells nothing either: a payment taken
 * while the database is unreachable could be a second charge, and could not
 * be turned into access anyway. The owner keeps the form in every case, to
 * rehearse the purchase.
 */
export async function existingPaidPeriodFor(
  request: Request,
  purchase: PurchaseRequestState,
  options: TeacherAccessOptions = {}
): Promise<ExistingPaidPeriod> {
  const teacher = purchase.teacher;
  if (!purchase.open || !teacher.ok || isPaymentTestOwnerEmail(teacher.email)) return { state: 'none' };
  const paid = await paidAccessFor(request, teacher, options);
  if (paid.ok) return paid.entitlement === 'paid' ? { state: 'active', access: paid } : { state: 'none' };
  return paid.status === 402 ? { state: 'none' } : { state: 'unknown' };
}

/**
 * The same rule for a page that needs only the answer, such as the offer on
 * /teachers. When the purchase is open to everyone the answer does not depend
 * on who is asking, so Auth is asked only while it is closed to everyone else.
 */
export async function purchaseOpenFor(
  request: Request,
  locals: PurchaseLocals | undefined,
  options: TeacherAccessOptions = {}
): Promise<boolean> {
  const { ready } = purchaseSettingsFrom(locals);
  const owner = ready ? false : await allowPaymentTesting(request, options);
  return purchaseFlowOpen({ owner, ready });
}
