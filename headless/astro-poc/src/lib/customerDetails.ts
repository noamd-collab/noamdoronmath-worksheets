/**
 * The customer details a checkout page collects before the payment page:
 * first name, last name, phone without the leading prefix, country, e-mail,
 * and the terms consent. Grow's site review requires exactly these on a
 * checkout page.
 *
 * Shared by the teacher-area checkout (validated on the server) and the
 * private-lesson checkout (validated in the browser, which hands off to the
 * payment page without sending the details anywhere). Nothing here talks to a
 * payment provider and nothing here is secret.
 */

export type CustomerInput = {
  firstName?: unknown;
  lastName?: unknown;
  phone?: unknown;
  country?: unknown;
  email?: unknown;
  terms?: unknown;
};

export type NormalizedCustomer = {
  firstName: string;
  lastName: string;
  /** Local Israeli format: 0XXXXXXXXX */
  phone: string;
  /** Digits without the leading zero, as Grow stores it. */
  phoneNational: string;
  country: string;
  email: string;
};

export type CustomerValidation =
  | { ok: true; value: NormalizedCustomer }
  | { ok: false; code: string; message: string };

export const TERMS_NOT_ACCEPTED_MESSAGE = 'צריך לאשר את התקנון ומדיניות הביטול כדי להמשיך.';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Accepts 9 digits, or 10 digits that start with 0, with optional dashes/spaces. */
export function normalizePhone(value: unknown): { ok: true; national: string; local: string } | { ok: false } {
  const digits = text(value).replace(/[^\d]/g, '');
  if (!digits) return { ok: false };
  const withoutPrefix = digits.startsWith('0') ? digits.slice(1) : digits;
  if (withoutPrefix.length !== 9) return { ok: false };
  if (!withoutPrefix.startsWith('5')) return { ok: false };
  return { ok: true, national: withoutPrefix, local: `0${withoutPrefix}` };
}

export function validateCustomer(input: CustomerInput): CustomerValidation {
  const firstName = text(input.firstName);
  if (firstName.length < 2) {
    return { ok: false, code: 'INVALID_FIRST_NAME', message: 'צריך למלא שם פרטי.' };
  }
  const lastName = text(input.lastName);
  if (lastName.length < 2) {
    return { ok: false, code: 'INVALID_LAST_NAME', message: 'צריך למלא שם משפחה.' };
  }
  const phone = normalizePhone(input.phone);
  if (!phone.ok) {
    return {
      ok: false,
      code: 'INVALID_PHONE',
      message: 'מספר הטלפון לא תקין. צריך 9 ספרות בלי הקידומת, למשל 5X-XXX-XXXX.',
    };
  }
  const country = text(input.country);
  if (country.length < 2) {
    return { ok: false, code: 'INVALID_COUNTRY', message: 'צריך למלא מדינה.' };
  }
  const email = text(input.email);
  if (!EMAIL.test(email)) {
    return { ok: false, code: 'INVALID_EMAIL', message: 'כתובת הדוא״ל לא תקינה.' };
  }
  if (input.terms !== true) {
    return { ok: false, code: 'TERMS_NOT_ACCEPTED', message: TERMS_NOT_ACCEPTED_MESSAGE };
  }
  return {
    ok: true,
    value: { firstName, lastName, phone: phone.local, phoneNational: phone.national, country, email },
  };
}
