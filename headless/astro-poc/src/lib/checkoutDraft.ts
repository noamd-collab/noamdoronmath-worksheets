/**
 * The teacher-area checkout form can be filled in before signing in. The
 * details then wait in the tab's sessionStorage while the visitor signs in
 * with Google, and the signed-in form takes them back.
 *
 * Kept here, away from the page script, so the rules can be tested: the draft
 * never leaves the browser, is removed as soon as a signed-in form reads it,
 * and a blocked or corrupt storage only means the form is filled in again.
 */

export const CHECKOUT_DRAFT_KEY = 'noam-checkout-draft-v1';

/** The typed fields that are kept. The terms consent is never kept. */
export const CHECKOUT_DRAFT_FIELDS = ['firstName', 'lastName', 'phone', 'country', 'email'] as const;

export type CheckoutDraftField = (typeof CHECKOUT_DRAFT_FIELDS)[number];

export type CheckoutDraft = { plan: 'monthly' | 'yearly' } & Record<CheckoutDraftField, string>;

export function checkoutSignInPath(plan: CheckoutDraft['plan']): string {
  return '/teachers/login?returnTo=' + encodeURIComponent('/payment?plan=' + plan);
}

type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const MAX_FIELD_LENGTH = 120;

function clean(value: unknown): string {
  return typeof value === 'string' ? value.trim().slice(0, MAX_FIELD_LENGTH) : '';
}

function normalize(input: Record<string, unknown>): CheckoutDraft {
  const draft = { plan: input.plan === 'yearly' ? 'yearly' : 'monthly' } as CheckoutDraft;
  for (const field of CHECKOUT_DRAFT_FIELDS) draft[field] = clean(input[field]);
  return draft;
}

/** Returns false when the browser refuses to store: the caller carries on. */
export function saveCheckoutDraft(storage: DraftStorage | null, input: Record<string, unknown>): boolean {
  if (!storage) return false;
  try {
    storage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify(normalize(input)));
    return true;
  } catch {
    return false;
  }
}

/**
 * Reads the draft. With `remove`, the stored copy is deleted before it is
 * parsed, so a corrupt value cannot stay behind.
 */
export function takeCheckoutDraft(storage: DraftStorage | null, options: { remove: boolean }): CheckoutDraft | null {
  if (!storage) return null;
  let raw: string | null = null;
  try {
    raw = storage.getItem(CHECKOUT_DRAFT_KEY);
    if (options.remove) storage.removeItem(CHECKOUT_DRAFT_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return normalize(parsed as Record<string, unknown>);
  } catch {
    return null;
  }
}

/** True when both addresses are given and are not the same account address. */
export function draftEmailDiffers(typed: string, account: string): boolean {
  const a = typed.trim().toLowerCase();
  const b = account.trim().toLowerCase();
  return Boolean(a && b && a !== b);
}
