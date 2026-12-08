import type { APIRoute } from 'astro';
import { buildPaymentRedirect, paymentUrlFor, validateCheckout, type CheckoutInput } from '../../lib/checkout';
import { SITE_TOOLS_FREE } from '../../lib/siteAccess';
import { existingPaidPeriodFor, newPurchasesOpen, purchaseStateFor } from '../../lib/paymentAccess';
import { describeSubscription, TEACHER_SUBSCRIPTION_PATH, TEACHER_SUBSCRIPTION_TITLE } from '../../lib/teacherSubscription';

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

const toolsFree = () =>
  json(
    { ok: false, code: 'TOOLS_FREE', message: 'אזור המורים בחינם. לא נפתח תשלום ולא בוצע חיוב.' },
    403
  );

export const POST: APIRoute = async ({ request, locals }) => {
  if (SITE_TOOLS_FREE) return toolsFree();
  if (!newPurchasesOpen(locals)) return closed();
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

  // An account that already holds a paid period gets no Grow link, so the
  // same teacher is not charged twice. If the database cannot say whether it
  // does, nothing is sold either.
  const existing = await existingPaidPeriodFor(request, purchase);
  if (existing.state === 'active') {
    const view = describeSubscription(existing.access, Date.now());
    return json(
      {
        ok: false,
        code: 'ALREADY_SUBSCRIBED',
        message: `כבר יש לך מנוי לאזור המורים, ולכן לא נפתח תשלום נוסף ולא בוצע חיוב. ${view ? view.line + ' ' : ''}הפרטים בעמוד „${TEACHER_SUBSCRIPTION_TITLE}”.`,
        subscriptionUrl: TEACHER_SUBSCRIPTION_PATH,
      },
      409
    );
  }
  if (existing.state === 'unknown') {
    return json(
      {
        ok: false,
        code: 'SUBSCRIPTION_CHECK_UNAVAILABLE',
        message: 'לא הצלחנו לבדוק אם כבר יש לך מנוי פעיל, ולכן התשלום לא נפתח ולא בוצע חיוב. אפשר לנסות שוב בעוד כמה דקות.',
      },
      503
    );
  }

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

  // If the offer changed while the form was open, ask for fresh consent
  // before handing off to a hosted page with a different fixed charge.
  if (body.quotedPrice !== purchase.offer.prices[result.value.plan]) {
    return json({ ok: false, code: 'PRICE_CHANGED', message: 'המחיר עודכן. יש לרענן את העמוד ולבדוק את הסכום לפני המשך לתשלום.' }, 409);
  }
  const redirectUrl = buildPaymentRedirect(result.value, purchase.linkEnv, purchase.offer);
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
  if (SITE_TOOLS_FREE) return toolsFree();
  if (!newPurchasesOpen(locals)) return closed();
  const { open, linkEnv } = await purchaseStateFor(request, locals);
  if (!open) return closed();
  return json({
    ok: true,
    configured: Boolean(paymentUrlFor('monthly', linkEnv) && paymentUrlFor('yearly', linkEnv)),
    plans: ['monthly', 'yearly'],
  });
};
