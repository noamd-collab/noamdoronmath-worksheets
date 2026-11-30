import type { APIRoute } from 'astro';
import { buildPaymentRedirect, paymentUrlFor, validateCheckout, type CheckoutInput } from '../../lib/checkout';
import { purchaseStateFor } from '../../lib/paymentAccess';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

/**
 * Checkout handoff. Validates the customer details server-side and returns the
 * Grow hosted-payment URL. No card data ever reaches this endpoint, and no
 * personal details are written to logs.
 *
 * The plan links and the opening answer arrive through locals, set by
 * middleware from astro:env/server: the worker has no process.env, and a route
 * that imports astro:env cannot be imported by the unit tests.
 */
const closed = () =>
  json(
    { ok: false, code: 'PAYMENT_CLOSED', message: 'התשלום עדיין לא נפתח.' },
    403
  );

export const POST: APIRoute = async ({ request, locals }) => {
  const purchase = await purchaseStateFor(request, locals);
  if (!purchase.open) return closed();

  // The access opens for the Google account that pays, so a purchase starts
  // only from a signed-in session.
  const teacher = purchase.teacher;
  if (!teacher.ok) {
    if (teacher.status === 503) {
      return json(
        {
          ok: false,
          code: 'AUTH_UNAVAILABLE',
          message: 'לא הצלחנו לאמת את החשבון כרגע. אפשר לנסות שוב בעוד רגע.',
        },
        503
      );
    }
    return json(
      { ok: false, code: 'SIGN_IN_REQUIRED', message: 'צריך להתחבר עם Google כדי להמשיך לתשלום.' },
      401
    );
  }

  // TODO(after the paid-gate branch merges): if this account already has paid
  // access (src/lib/teacherEntitlement.ts), answer without a Grow link so the
  // same teacher is not charged twice by accident.

  let body: CheckoutInput = {};
  try {
    body = (await request.json()) as CheckoutInput;
  } catch {
    return json({ ok: false, code: 'INVALID_JSON', message: 'הבקשה לא תקינה.' }, 400);
  }

  // The e-mail is the confirmed address of the session's Google account, never
  // the one in the request body: Grow reports the payer's e-mail, and the
  // database opens access for the Google account with that same address.
  const result = validateCheckout({ ...body, email: teacher.email });
  if (!result.ok) {
    return json({ ok: false, code: result.code, message: result.message }, 400);
  }

  const redirectUrl = buildPaymentRedirect(result.value, purchase.linkEnv);
  if (!redirectUrl) {
    return json(
      {
        ok: false,
        code: 'PAYMENT_NOT_CONFIGURED',
        message:
          'דף התשלום טרם חובר. אפשר לפנות בדוא״ל ונעדכן כשהוא ייפתח — בינתיים לא בוצע שום חיוב.',
      },
      503
    );
  }

  return json({ ok: true, plan: result.value.plan, redirectUrl });
};

export const GET: APIRoute = async ({ request, locals }) => {
  const { open, linkEnv } = await purchaseStateFor(request, locals);
  if (!open) return closed();
  return json({
    ok: true,
    configured: Boolean(paymentUrlFor('monthly', linkEnv) && paymentUrlFor('yearly', linkEnv)),
    plans: ['monthly', 'yearly'],
  });
};
