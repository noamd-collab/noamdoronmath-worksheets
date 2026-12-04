/**
 * Grow notification endpoint, against Grow's written webhook contract
 * (developers.grow.business/docs/webhooks, page updated 2026-05-25).
 *
 * Grow signs nothing, so the key in the notification URL is the whole
 * authentication. Only the three documented bodies are recognised, the amount
 * identifies the plan, a duplicate notification must not create a second
 * entitlement, and nothing about the payer is ever logged.
 *
 * Current prices come from PLANS. Transition tests also pin the two actual annual prices.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { PLANS } from '../src/lib/checkout';
import * as growPayment from '../src/lib/growPayment';
import * as noamSecrets from '../src/lib/noamSecrets';
import * as runtimeEnv from '../src/lib/runtimeEnv';

const {
  GROW_WEBHOOK,
  createReturnToken,
  decodeGrowForm,
  grantDaysFor,
  grantGrowEntitlement,
  handleGrowNotification,
  normalizeGrowNotification,
  parseGrowBody,
  planForAmount,
  revokeGrowEntitlement,
  safeEqual,
  toAgorot,
  verifyReturnToken,
} = growPayment;
type GrowPaidCharge = growPayment.GrowPaidCharge;

const KEY = 'notify-url-key-for-tests-0123456789';
const ENV = {
  GROW_IPN_SECRET: KEY,
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_ANON_KEY: 'anon-key',
  NOAM_TEACHER_GRANT_SECRET: 'grant-secret',
};
const NOTIFY_URL = 'https://www.noamdoronmath.co.il/api/grow/notify';

const MONTHLY = PLANS.monthly.price;
const YEARLY = PLANS.yearly.price;
const agorot = (price: number) => Math.round(price * 100);
/** More than both plans together, so it can never be a plan price. */
const NOT_A_PLAN = MONTHLY + YEARLY + 1;

/* The three bodies below are Grow's documented examples, verbatim except for
 * the charged amount (a plan price) and the two arrays the page elides. */

/** "Regular Payment Webhook Format via PaymentLinks (New system)". */
function paymentLinkBody(sum: number, data: Record<string, unknown> = {}, top: Record<string, unknown> = {}) {
  return {
    err: '',
    status: '1',
    data: {
      asmachta: '12345',
      cardSuffix: '1234',
      cardType: 'Local',
      cardTypeCode: '1',
      cardBrand: 'Visa',
      cardBrandCode: '3',
      cardExp: '1127',
      firstPaymentSum: '0',
      periodicalPaymentSum: '0',
      status: 'שולם',
      statusCode: '2',
      transactionTypeId: '1',
      paymentType: '2',
      sum: String(sum),
      paymentsNum: '0',
      allPaymentsNum: '1',
      paymentDate: '02/12/24',
      description: 'תיאור עסקה',
      fullName: 'דוד דוד',
      payerPhone: '0501111111',
      payerEmail: 'test@test.com',
      transactionId: '1234567',
      transactionToken: '818bf8333e7a3f0c53ef8e7',
      paymentLinkProcessId: '1234567',
      paymentLinkProcessToken: '7ab1c9133444a8507ebf24ff2',
      productData: [],
      dynamicFields: [],
      processId: '13809798',
      processToken: '10e0f8f61fc31b9cfe4f1914762a78a9',
      ...data,
    },
    ...top,
  };
}

/** "Recurring Payment Webhook Format" (a standing order, from its second charge). */
function flatBody(paymentSum: number, overrides: Record<string, unknown> = {}) {
  return {
    webhookKey: 'ABC1234',
    transactionCode: 'ABCD1234',
    transactionType: 'אשראי',
    paymentSum,
    paymentsNum: 0,
    allPaymentNum: 1,
    firstPaymentSum: 0,
    periodicalPaymentSum: 0,
    paymentType: 'הוראת קבע',
    paymentDate: '14/10/21',
    asmachta: '123456789',
    paymentDesc: 'תיאור עסקה',
    fullName: 'Full Name',
    payerPhone: '0500000000',
    payerEmail: 'test@test.com',
    cardSuffix: '1234',
    cardBrand: 'Mastercard',
    cardType: 'Local',
    paymentSource: 'ריצת הוראת קבע',
    directDebitId: '123456',
    ...overrides,
  };
}

/** "Failed Recurring Payment Webhook Format". */
const FAILED_RECURRING = {
  regular_payment_id: '55545',
  payer_name: 'Full Name',
  phone: '0500000000',
  email: 'test@test.com',
  transaction_type: 'הוראת קבע',
  card_suffix: '4580',
  sum: '1',
  description: 'תיאור עסקה',
  business_title: 'שם העסק',
  error_message: 'פג תוקף',
  charges_attempts: '6',
  webhook_key: '123456ABCD',
};

/** Everything in the documented examples that identifies a payer or a payment. */
const PERSONAL = [
  'test@test.com',
  'דוד',
  'Full Name',
  '0501111111',
  '0500000000',
  '1234',
  '4580',
  '55545',
  'ABCD1234',
  '818bf8333e7a3f0c53ef8e7',
  KEY,
];

type Call = { url: string; body: Record<string, unknown>; headers: Record<string, string> };

const GRANTED = { granted: true, duplicate: false, expiresAt: '2026-12-30T00:00:00Z' };

function stubFetch(reply: unknown, status = 200): { fetchImpl: typeof fetch; calls: Call[] } {
  const calls: Call[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({
      url: String(input),
      body: JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>,
      headers: (init?.headers ?? {}) as Record<string, string>,
    });
    return new Response(JSON.stringify(reply), { status, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { fetchImpl, calls };
}

function notifyUrl(key: string | null = KEY): URL {
  const url = new URL(NOTIFY_URL);
  if (key !== null) url.searchParams.set(GROW_WEBHOOK.keyParam, key);
  return url;
}

function rawRequest(body: string, contentType: string | null, key: string | null = KEY): Request {
  return new Request(notifyUrl(key), {
    method: 'POST',
    headers: contentType === null ? {} : { 'content-type': contentType },
    body,
  });
}

function jsonRequest(body: unknown, key: string | null = KEY): Request {
  return rawRequest(JSON.stringify(body), 'application/json', key);
}

/** A body that records whether anything tried to read it, and fails if so. */
function unreadableRequest(key: string | null): { request: Request; wasRead: () => boolean } {
  let read = false;
  const body = new ReadableStream<Uint8Array>(
    {
      pull() {
        read = true;
        throw new Error('the body must not be read');
      },
    },
    { highWaterMark: 0 }
  );
  const request = new Request(notifyUrl(key), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
    duplex: 'half',
  } as RequestInit);
  return { request, wasRead: () => read };
}

async function notify(
  request: Request,
  options: { env?: Record<string, string | undefined>; reply?: unknown; status?: number } = {}
) {
  const { fetchImpl, calls } = stubFetch(options.reply ?? GRANTED, options.status ?? 200);
  const lines: string[] = [];
  const result = await handleGrowNotification({
    request,
    env: options.env ?? ENV,
    fetchImpl,
    log: (line) => lines.push(line),
  });
  return { ...result, calls, lines };
}

function expectedGrant(plan: 'monthly' | 'yearly', paymentId: string, paidPrice = PLANS[plan].price) {
  return {
    p_secret: 'grant-secret',
    p_payment_id: paymentId,
    p_email: 'test@test.com',
    p_plan: plan,
    p_days: grantDaysFor(plan),
    p_amount_agorot: agorot(paidPrice),
  };
}

describe('amount and plan', () => {
  it('converts shekels, as a string or a number, to integer agorot', () => {
    assert.equal(toAgorot('13'), 1300);
    assert.equal(toAgorot('13.00'), 1300);
    assert.equal(toAgorot(8), 800);
    assert.equal(toAgorot(8.5), 850);
    assert.equal(toAgorot('1,234.50'), 123450);
    assert.equal(toAgorot('₪ 13'), 1300);
    assert.equal(toAgorot('325.0000'), 32_500);
    assert.equal(toAgorot('400.00 ₪'), 40_000);
    assert.equal(toAgorot('1 234.5000'), 123_450);
  });

  it('rejects amounts that are not positive numbers', () => {
    for (const value of ['', 'abc', '0', 0, '-13', -13, '1e3', null, undefined, true, {}, Number.NaN]) {
      assert.equal(toAgorot(value), null, String(value));
    }
  });

  it('refuses fractional agorot, malformed grouping and unsafe amounts', () => {
    for (const value of [319.9999, '400.004', '32,0', '4 00', '3₪20', '9007199254740992']) {
      assert.equal(toAgorot(value), null, String(value));
    }
  });

  it('maps each plan price to its plan and nothing else to a plan', () => {
    assert.deepEqual(planForAmount(agorot(MONTHLY)), { plan: 'monthly', days: grantDaysFor('monthly') });
    assert.deepEqual(planForAmount(agorot(YEARLY)), { plan: 'yearly', days: grantDaysFor('yearly') });
    assert.equal(planForAmount(agorot(NOT_A_PLAN)), null);
    assert.equal(planForAmount(agorot(MONTHLY) + 1), null);
  });

  it('grants grantDays when a plan declares one, and days otherwise', () => {
    const plans = (monthly: Record<string, unknown>) =>
      ({ monthly: { days: 30, ...monthly }, yearly: { days: 365 } }) as Record<'monthly' | 'yearly', { days: number }>;
    assert.equal(grantDaysFor('monthly', plans({})), 30);
    assert.equal(grantDaysFor('yearly', plans({})), 365);
    assert.equal(grantDaysFor('monthly', plans({ grantDays: 31 })), 31);
    for (const grantDays of [0, -31, 30.5, '31', null, Number.NaN]) {
      assert.equal(grantDaysFor('monthly', plans({ grantDays })), 30, String(grantDays));
    }
    for (const plan of ['monthly', 'yearly'] as const) {
      const declared = (PLANS[plan] as Record<string, unknown>).grantDays;
      assert.equal(grantDaysFor(plan), typeof declared === 'number' ? declared : PLANS[plan].days);
    }
  });
});

describe('the three documented bodies', () => {
  it('reads a paid PaymentLinks notification as a plan charge', () => {
    assert.deepEqual(normalizeGrowNotification(paymentLinkBody(MONTHLY)), {
      kind: 'paid',
      shape: 'payment_link',
      paymentId: 'grow-1234567',
      amountAgorot: agorot(MONTHLY),
      plan: 'monthly',
      days: grantDaysFor('monthly'),
      email: 'test@test.com',
      recurring: false,
      directDebitId: null,
    });
    const yearly = normalizeGrowNotification(paymentLinkBody(YEARLY));
    assert.equal(yearly.kind, 'paid');
    if (yearly.kind === 'paid') {
      assert.equal(yearly.plan, 'yearly');
      assert.equal(yearly.days, grantDaysFor('yearly'));
      assert.equal(yearly.amountAgorot, agorot(YEARLY));
    }
  });

  it('accepts the two paid markers as numbers too', () => {
    const parsed = normalizeGrowNotification(paymentLinkBody(MONTHLY, { statusCode: 2 }, { status: 1 }));
    assert.equal(parsed.kind, 'paid');
  });

  it('reads a flat standing-order charge as a recurring plan charge', () => {
    assert.deepEqual(normalizeGrowNotification(flatBody(MONTHLY)), {
      kind: 'paid',
      shape: 'flat',
      paymentId: 'grow-ABCD1234',
      amountAgorot: agorot(MONTHLY),
      plan: 'monthly',
      days: grantDaysFor('monthly'),
      email: 'test@test.com',
      recurring: true,
      directDebitId: '123456',
    });
  });

  it('reads the same flat body with a regular payment type as a one-off charge', () => {
    const parsed = normalizeGrowNotification(flatBody(YEARLY, { paymentType: 'רגיל', directDebitId: undefined }));
    assert.equal(parsed.kind, 'paid');
    if (parsed.kind === 'paid') {
      assert.equal(parsed.plan, 'yearly');
      assert.equal(parsed.recurring, false);
      assert.equal(parsed.directDebitId, null);
    }
  });

  it('reads a failed recurring charge as exactly that', () => {
    assert.deepEqual(normalizeGrowNotification(FAILED_RECURRING), {
      kind: 'recurring_failed',
      standingOrderId: '55545',
    });
  });

  it('lower-cases the payer e-mail', () => {
    const parsed = normalizeGrowNotification(paymentLinkBody(MONTHLY, { payerEmail: ' Buyer@Example.COM ' }));
    assert.equal(parsed.kind, 'paid');
    if (parsed.kind === 'paid') assert.equal(parsed.email, 'buyer@example.com');
  });
});

describe('what is never a grant', () => {
  it('ignores a PaymentLinks notification that is not paid', () => {
    const notPaid = { kind: 'ignored', reason: 'NOT_PAID' };
    assert.deepEqual(normalizeGrowNotification(paymentLinkBody(MONTHLY, {}, { status: '0' })), notPaid);
    assert.deepEqual(normalizeGrowNotification(paymentLinkBody(MONTHLY, { statusCode: '1' })), notPaid);
    assert.deepEqual(normalizeGrowNotification(paymentLinkBody(MONTHLY, { statusCode: undefined })), notPaid);
    assert.deepEqual(normalizeGrowNotification(paymentLinkBody(MONTHLY, {}, { status: undefined })), notPaid);
    assert.deepEqual(normalizeGrowNotification(paymentLinkBody(MONTHLY, {}, { status: true })), notPaid);
    assert.deepEqual(normalizeGrowNotification(paymentLinkBody(MONTHLY, { statusCode: '22' })), notPaid);
  });

  it('ignores amounts near either yearly price without calling the grant RPC', async () => {
    for (const sum of [324.99, '324.9999', 325.01, 227.49, 227.51, 27.29, 27.31, 320, 399.99, '400.004', 400.01, '32,0']) {
      const result = await notify(jsonRequest(paymentLinkBody(YEARLY, { sum })));
      assert.deepEqual(result.body, { ok: true, handled: 'ignored', reason: 'AMOUNT_NOT_A_PLAN' });
      assert.equal(result.calls.length, 0);
    }
  });

  it('ignores a paid charge whose amount is not a plan price', () => {
    const notAPlan = { kind: 'ignored', reason: 'AMOUNT_NOT_A_PLAN' };
    assert.deepEqual(normalizeGrowNotification(paymentLinkBody(NOT_A_PLAN)), notAPlan);
    assert.deepEqual(normalizeGrowNotification(flatBody(NOT_A_PLAN)), notAPlan);
    assert.deepEqual(normalizeGrowNotification(paymentLinkBody(MONTHLY, { sum: 'abc' })), notAPlan);
    assert.deepEqual(normalizeGrowNotification(paymentLinkBody(MONTHLY, { sum: undefined })), notAPlan);
    assert.deepEqual(normalizeGrowNotification(flatBody(0)), notAPlan);
  });

  it('cannot match a plan charge that has no valid payer e-mail', () => {
    for (const payerEmail of [undefined, '', 'not-an-email', 'a@b', 42, `${'x'.repeat(250)}@example.com`]) {
      assert.deepEqual(
        normalizeGrowNotification(paymentLinkBody(MONTHLY, { payerEmail })),
        { kind: 'unmatched', reason: 'PAYER_EMAIL_MISSING', paymentId: 'grow-1234567' },
        String(payerEmail)
      );
    }
    assert.deepEqual(normalizeGrowNotification(flatBody(YEARLY, { payerEmail: '' })), {
      kind: 'unmatched',
      reason: 'PAYER_EMAIL_MISSING',
      paymentId: 'grow-ABCD1234',
    });
  });

  it('treats every other body as unknown', () => {
    const unknown = { kind: 'unknown' };
    for (const payload of [null, undefined, 'paid', 13, [], [paymentLinkBody(MONTHLY)], {}]) {
      assert.deepEqual(normalizeGrowNotification(payload), unknown);
    }
    // The body the earlier draft invented is not one Grow documents.
    assert.deepEqual(
      normalizeGrowNotification({
        transactionId: 'txn-123456',
        status: 'paid',
        sum: String(MONTHLY),
        currency: 'ILS',
        payerEmail: 'test@test.com',
      }),
      unknown
    );
    assert.deepEqual(normalizeGrowNotification(paymentLinkBody(MONTHLY, { transactionId: undefined })), unknown);
    assert.deepEqual(normalizeGrowNotification(paymentLinkBody(MONTHLY, { transactionId: '  ' })), unknown);
    assert.deepEqual(normalizeGrowNotification(flatBody(MONTHLY, { transactionCode: undefined })), unknown);
    assert.deepEqual(normalizeGrowNotification(flatBody(MONTHLY, { paymentSum: undefined })), unknown);
    assert.deepEqual(normalizeGrowNotification({ ...FAILED_RECURRING, error_message: undefined }), unknown);
    assert.deepEqual(normalizeGrowNotification({ ...FAILED_RECURRING, regular_payment_id: '' }), unknown);
  });

  it('treats a body that fits two documented shapes as unknown', () => {
    const unknown = { kind: 'unknown' };
    assert.deepEqual(normalizeGrowNotification(flatBody(MONTHLY, { data: 'x' })), unknown);
    assert.deepEqual(normalizeGrowNotification(flatBody(MONTHLY, { data: {} })), unknown);
    assert.deepEqual(normalizeGrowNotification({ ...flatBody(MONTHLY), ...FAILED_RECURRING }), unknown);
    assert.deepEqual(normalizeGrowNotification({ ...paymentLinkBody(MONTHLY), ...FAILED_RECURRING }), unknown);
  });
});

describe('payment id', () => {
  it('prefixes every id, so the shortest Grow id still fits the database', () => {
    assert.equal(GROW_WEBHOOK.paymentIdPrefix, 'grow-');
    const short = normalizeGrowNotification(paymentLinkBody(MONTHLY, { transactionId: '7' }));
    assert.equal(short.kind, 'paid');
    if (short.kind === 'paid') {
      assert.equal(short.paymentId, 'grow-7');
      assert.ok(short.paymentId.length >= 6);
    }
    const numeric = normalizeGrowNotification(paymentLinkBody(MONTHLY, { transactionId: 1234567 }));
    if (numeric.kind === 'paid') assert.equal(numeric.paymentId, 'grow-1234567');
    else assert.fail('a numeric id is still an id');
    const flat = normalizeGrowNotification(flatBody(MONTHLY, { transactionCode: ' AB ' }));
    if (flat.kind === 'paid') assert.equal(flat.paymentId, 'grow-AB');
    else assert.fail('the flat shape uses the same prefix');
  });

  it('accepts an id up to the database limit and refuses a longer one', () => {
    const longest = normalizeGrowNotification(paymentLinkBody(MONTHLY, { transactionId: 'a'.repeat(123) }));
    assert.equal(longest.kind, 'paid');
    if (longest.kind === 'paid') assert.equal(longest.paymentId.length, 128);
    assert.deepEqual(normalizeGrowNotification(paymentLinkBody(MONTHLY, { transactionId: 'a'.repeat(124) })), {
      kind: 'unknown',
    });
  });

  it('refuses a numeric id too large to be exact', () => {
    assert.deepEqual(normalizeGrowNotification(paymentLinkBody(MONTHLY, { transactionId: 2 ** 60 })), {
      kind: 'unknown',
    });
  });
});

describe('body decoding', () => {
  it('turns PHP-style bracket keys into one nested level', () => {
    const decoded = decodeGrowForm(
      'err=&status=1&data%5Bsum%5D=13&data[payerEmail]=test%40test.com&data[fullName]=Full+Name' +
        '&data[productData][0][name]=x&data[]=y&[sum]=z&a]b=1'
    );
    assert.deepEqual(decoded, {
      err: '',
      status: '1',
      data: { sum: '13', payerEmail: 'test@test.com', fullName: 'Full Name' },
    });
  });

  it('lets a later field replace an earlier one, as the sender would read it', () => {
    assert.deepEqual(decodeGrowForm('data=x&data[sum]=13'), { data: { sum: '13' } });
    assert.deepEqual(decodeGrowForm('data[sum]=13&data=x'), { data: 'x' });
  });

  it('never writes through to an object prototype', () => {
    const decoded = decodeGrowForm(
      '__proto__[polluted]=1&constructor[prototype]=1&data[__proto__]=1&__proto__=1&prototype[x]=1&toString[x]=1'
    );
    assert.equal(({} as Record<string, unknown>).polluted, undefined);
    assert.deepEqual(decoded, { toString: { x: '1' } });
    assert.equal(typeof {}.toString, 'function');
  });

  it('decodes JSON and form bodies and refuses everything else', () => {
    assert.deepEqual(parseGrowBody('application/json', '{"a":1}'), { ok: true, payload: { a: 1 } });
    assert.deepEqual(parseGrowBody('Application/JSON; charset=utf-8', '{"a":1}'), { ok: true, payload: { a: 1 } });
    assert.deepEqual(parseGrowBody('application/x-www-form-urlencoded;charset=UTF-8', 'a=1'), {
      ok: true,
      payload: { a: '1' },
    });
    assert.deepEqual(parseGrowBody('application/json', '{"a":'), { ok: false, code: 'INVALID_JSON' });
    assert.deepEqual(parseGrowBody('application/json', ''), { ok: false, code: 'INVALID_JSON' });
    for (const notAnObject of ['[]', '"paid"', '13', 'null']) {
      assert.deepEqual(parseGrowBody('application/json', notAnObject), { ok: false, code: 'INVALID_BODY' });
    }
    assert.deepEqual(parseGrowBody('application/x-www-form-urlencoded', ''), { ok: false, code: 'INVALID_BODY' });
    for (const contentType of [null, '', 'text/plain', 'multipart/form-data; boundary=x', 'application/xml']) {
      assert.deepEqual(parseGrowBody(contentType, '{"a":1}'), { ok: false, code: 'UNSUPPORTED_CONTENT_TYPE' });
    }
  });
});

describe('notification endpoint — the key', () => {
  it('refuses a wrong or missing key before the body is read', async () => {
    // The key is compared exactly: a copy that differs only in letter case is wrong.
    for (const key of ['wrong-key', '', null, KEY.slice(0, -1), `${KEY}x`, KEY.toUpperCase()]) {
      const { request, wasRead } = unreadableRequest(key);
      const result = await notify(request);
      assert.equal(result.status, 401, String(key));
      assert.deepEqual(result.body, { ok: false, code: 'BAD_KEY' });
      assert.equal(wasRead(), false, 'the body was read before the key was checked');
      assert.equal(request.bodyUsed, false);
      assert.equal(result.calls.length, 0);
      assert.deepEqual(result.lines, []);
    }
  });

  it('does not take the key from a header or from the body', async () => {
    const request = new Request(notifyUrl(null), {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-grow-signature': KEY, authorization: `Bearer ${KEY}`, key: KEY },
      body: JSON.stringify({ ...paymentLinkBody(MONTHLY), key: KEY }),
    });
    const result = await notify(request);
    assert.equal(result.status, 401);
    assert.equal(result.calls.length, 0);
  });

  it('answers NOT_CONFIGURED when the secret is missing, even for an empty key', async () => {
    for (const env of [{ ...ENV, GROW_IPN_SECRET: undefined }, { ...ENV, GROW_IPN_SECRET: '' }]) {
      for (const key of ['', null, KEY]) {
        const { request, wasRead } = unreadableRequest(key);
        const result = await notify(request, { env });
        assert.equal(result.status, 503);
        assert.deepEqual(result.body, { ok: false, code: 'NOT_CONFIGURED' });
        assert.equal(wasRead(), false);
        assert.equal(result.calls.length, 0);
      }
    }
  });

  it('handles POST only', async () => {
    const result = await notify(new Request(notifyUrl(), { method: 'GET' }));
    assert.equal(result.status, 405);
    assert.deepEqual(result.body, { ok: false, code: 'METHOD_NOT_ALLOWED' });
    assert.equal(result.calls.length, 0);
  });
});

describe('notification endpoint — the body', () => {
  it('refuses a body over 64 KB', async () => {
    assert.equal(GROW_WEBHOOK.maxBodyBytes, 64 * 1024);
    const tooLarge = JSON.stringify({ ...paymentLinkBody(MONTHLY), padding: 'x'.repeat(GROW_WEBHOOK.maxBodyBytes) });
    const result = await notify(rawRequest(tooLarge, 'application/json'));
    assert.equal(result.status, 413);
    assert.deepEqual(result.body, { ok: false, code: 'BODY_TOO_LARGE' });
    assert.equal(result.calls.length, 0);
  });

  it('refuses a declared length over the limit without reading the body', async () => {
    const { request, wasRead } = unreadableRequest(KEY);
    request.headers.set('content-length', String(GROW_WEBHOOK.maxBodyBytes + 1));
    const result = await notify(request);
    assert.equal(result.status, 413);
    assert.equal(wasRead(), false);
  });

  it('accepts a body of exactly 64 KB', async () => {
    const base = JSON.stringify({ ...paymentLinkBody(MONTHLY), padding: '' });
    const padding = 'x'.repeat(GROW_WEBHOOK.maxBodyBytes - Buffer.byteLength(base));
    const body = JSON.stringify({ ...paymentLinkBody(MONTHLY), padding });
    assert.equal(Buffer.byteLength(body), GROW_WEBHOOK.maxBodyBytes);
    const result = await notify(rawRequest(body, 'application/json'));
    assert.equal(result.status, 200);
    assert.equal(result.body.handled, 'granted');
  });

  it('answers 400 for a body it cannot decode', async () => {
    const cases: Array<[string, string | null, string]> = [
      ['{"err":', 'application/json', 'INVALID_JSON'],
      ['[]', 'application/json', 'INVALID_BODY'],
      ['', 'application/json', 'INVALID_JSON'],
      ['', 'application/x-www-form-urlencoded', 'INVALID_BODY'],
      [JSON.stringify(paymentLinkBody(MONTHLY)), 'text/plain', 'UNSUPPORTED_CONTENT_TYPE'],
      [JSON.stringify(paymentLinkBody(MONTHLY)), 'multipart/form-data; boundary=x', 'UNSUPPORTED_CONTENT_TYPE'],
    ];
    for (const [body, contentType, code] of cases) {
      const result = await notify(rawRequest(body, contentType));
      assert.equal(result.status, 400, code);
      assert.deepEqual(result.body, { ok: false, code });
      assert.equal(result.calls.length, 0);
    }
    const unreadable = await notify(unreadableRequest(KEY).request);
    assert.equal(unreadable.status, 400);
    assert.deepEqual(unreadable.body, { ok: false, code: 'BODY_UNREADABLE' });
  });

  it('says which media type it refused, so the undocumented one can be learned', async () => {
    const refused = await notify(rawRequest('x', 'multipart/form-data; boundary=test@test.com'));
    assert.deepEqual(refused.lines, [
      '{"event":"grow-notify","kind":"rejected","reason":"UNSUPPORTED_CONTENT_TYPE","mediaType":"multipart/form-data"}',
    ]);
    const strange = await notify(rawRequest('x', 'test@test.com/0501111111'));
    assert.deepEqual(strange.lines, [
      '{"event":"grow-notify","kind":"rejected","reason":"UNSUPPORTED_CONTENT_TYPE","mediaType":"(other)"}',
    ]);
    const request = new Request(notifyUrl(), { method: 'POST', body: new Uint8Array([120]) });
    assert.equal(request.headers.get('content-type'), null);
    const none = await notify(request);
    assert.deepEqual(none.lines, [
      '{"event":"grow-notify","kind":"rejected","reason":"UNSUPPORTED_CONTENT_TYPE","mediaType":"(none)"}',
    ]);
  });
});

describe('notification endpoint — outcomes', () => {
  it('grants 365 days for all supported annual prices and records the amount actually paid', async () => {
    for (const price of [227.50, 325, 399, 400]) {
      const wrapped = paymentLinkBody(price, { sum: price.toFixed(4) });
      const flat = flatBody(price, { paymentType: 'רגיל', directDebitId: undefined });
      for (const [payload, paymentId] of [[wrapped, 'grow-1234567'], [flat, 'grow-ABCD1234']] as const) {
        const result = await notify(jsonRequest(payload));
        assert.equal(result.status, 200);
        assert.equal(result.calls.length, 1);
        assert.deepEqual(result.calls[0].body, { ...expectedGrant('yearly', paymentId, price), p_days: 365 });
      }
    }
  });

  it('grants the discounted first monthly charge and the regular renewal', async () => {
    const first = await notify(jsonRequest(paymentLinkBody(27.30)));
    assert.equal(first.status, 200);
    assert.deepEqual(first.calls[0].body, expectedGrant('monthly', 'grow-1234567', 27.30));
    assert.deepEqual(first.lines, []);

    const renewal = await notify(jsonRequest(flatBody(39)));
    assert.equal(renewal.status, 200);
    assert.deepEqual(renewal.calls[0].body, expectedGrant('monthly', 'grow-ABCD1234', 39));
    assert.deepEqual(renewal.lines, []);
  });

  it('flags the introductory amount once on a confirmed renewal and preserves the paid month', async () => {
    const result = await notify(jsonRequest(flatBody(27.30)));
    assert.deepEqual(result.calls[0].body, expectedGrant('monthly', 'grow-ABCD1234', 27.30));
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, { ok: true, handled: 'granted', duplicate: false });
    assert.deepEqual(result.lines, ['{"event":"grow-notify","kind":"price_mismatch","reason":"INTRODUCTORY_AMOUNT_ON_RENEWAL"}']);

    const replay = await notify(jsonRequest(flatBody(27.30)), { reply: { granted: false, duplicate: true } });
    assert.deepEqual(replay.body, { ok: true, handled: 'granted', duplicate: true });
    assert.deepEqual(replay.lines, []);
  });

  it('does not identify a first or ambiguous flat charge as a renewal by price or type alone', async () => {
    for (const override of [
      { paymentSource: undefined }, { paymentSource: 'עמוד מכירה' },
      { directDebitId: undefined }, { paymentType: 'רגיל' },
    ]) {
      const result = await notify(jsonRequest(flatBody(27.30, override)));
      assert.equal(result.body.handled, 'granted');
      assert.deepEqual(result.lines, []);
    }
  });

  it('grants a paid PaymentLinks charge through the RPC', async () => {
    const result = await notify(jsonRequest(paymentLinkBody(MONTHLY)));
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, { ok: true, handled: 'granted', duplicate: false });
    assert.equal(result.calls.length, 1);
    assert.equal(result.calls[0].url, 'https://example.supabase.co/rest/v1/rpc/noam_teacher_access_grant');
    assert.deepEqual(result.calls[0].body, expectedGrant('monthly', 'grow-1234567'));
    assert.equal(result.calls[0].headers.apikey, 'anon-key');
    assert.deepEqual(result.lines, []);
  });

  it('grants the same charge sent form-encoded with bracket keys', async () => {
    const body = paymentLinkBody(YEARLY);
    const pairs = new URLSearchParams({ err: body.err, status: body.status });
    for (const [name, value] of Object.entries(body.data)) {
      if (typeof value === 'string') pairs.append(`data[${name}]`, value);
    }
    pairs.append('data[productData][0][name]', 'מוצר');
    pairs.append('data[dynamicFields][0][value]', 'x');
    const result = await notify(rawRequest(pairs.toString(), 'application/x-www-form-urlencoded; charset=UTF-8'));
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, { ok: true, handled: 'granted', duplicate: false });
    assert.deepEqual(result.calls[0].body, expectedGrant('yearly', 'grow-1234567'));
  });

  it('grants a flat standing-order charge', async () => {
    const result = await notify(jsonRequest(flatBody(MONTHLY)));
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, { ok: true, handled: 'granted', duplicate: false });
    assert.deepEqual(result.calls[0].body, expectedGrant('monthly', 'grow-ABCD1234'));
  });

  it('reports a duplicate instead of pretending a new grant was created', async () => {
    const result = await notify(jsonRequest(paymentLinkBody(MONTHLY)), {
      reply: { granted: false, duplicate: true, expiresAt: '2026-12-30T00:00:00Z' },
    });
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, { ok: true, handled: 'granted', duplicate: true });
  });

  it('answers 500 with the code when the grant fails, so a retry can succeed', async () => {
    const failed = await notify(jsonRequest(paymentLinkBody(MONTHLY)), { reply: { message: 'boom' }, status: 500 });
    assert.equal(failed.status, 500);
    assert.deepEqual(failed.body, { ok: false, code: 'RPC_500' });
    assert.deepEqual(failed.lines, ['{"event":"grow-notify","kind":"grant_failed","reason":"RPC_500"}']);

    const rejected = await notify(jsonRequest(paymentLinkBody(MONTHLY)), {
      reply: { ok: false, code: 'PLAN_TERMS_MISMATCH' },
    });
    assert.equal(rejected.status, 500);
    assert.deepEqual(rejected.body, { ok: false, code: 'PLAN_TERMS_MISMATCH' });

    const unconfigured = await notify(jsonRequest(paymentLinkBody(MONTHLY)), {
      env: { GROW_IPN_SECRET: KEY, SUPABASE_URL: 'https://example.supabase.co' },
    });
    assert.equal(unconfigured.status, 500);
    assert.deepEqual(unconfigured.body, { ok: false, code: 'NOT_CONFIGURED' });
    assert.equal(unconfigured.calls.length, 0);

    const unreachable = await handleGrowNotification({
      request: jsonRequest(paymentLinkBody(MONTHLY)),
      env: ENV,
      fetchImpl: (async () => {
        throw new Error('network down');
      }) as unknown as typeof fetch,
      log: () => undefined,
    });
    assert.equal(unreachable.status, 500);
    assert.deepEqual(unreachable.body, { ok: false, code: 'RPC_UNREACHABLE' });
  });

  it('answers 200 without a grant for a charge that is not paid or not a plan', async () => {
    const notPaid = await notify(jsonRequest(paymentLinkBody(MONTHLY, { statusCode: '1' })));
    assert.equal(notPaid.status, 200);
    assert.deepEqual(notPaid.body, { ok: true, handled: 'ignored', reason: 'NOT_PAID' });
    const lesson = await notify(jsonRequest(flatBody(NOT_A_PLAN, { paymentType: 'רגיל' })));
    assert.equal(lesson.status, 200);
    assert.deepEqual(lesson.body, { ok: true, handled: 'ignored', reason: 'AMOUNT_NOT_A_PLAN' });
    for (const result of [notPaid, lesson]) {
      assert.equal(result.calls.length, 0);
      assert.deepEqual(result.lines, []);
    }
  });

  it('answers 200 for a failed recurring charge and neither grants nor revokes', async () => {
    const result = await notify(jsonRequest(FAILED_RECURRING));
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, { ok: true, handled: 'recurring_failed' });
    assert.equal(result.calls.length, 0);
    assert.deepEqual(result.lines, []);
  });

  it('answers 200 and logs one line for a plan charge without a payer e-mail', async () => {
    const result = await notify(jsonRequest(paymentLinkBody(MONTHLY, { payerEmail: '' })));
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, { ok: true, handled: 'unmatched', reason: 'PAYER_EMAIL_MISSING' });
    assert.equal(result.calls.length, 0);
    assert.deepEqual(result.lines, ['{"event":"grow-notify","kind":"unmatched","reason":"PAYER_EMAIL_MISSING"}']);
  });

  it('answers 200 and logs only the field names of an unknown body', async () => {
    const result = await notify(
      jsonRequest({ zeta: 'test@test.com', alpha: '0501111111', data: { inner_one: 'דוד דוד', 'a b': 1 } })
    );
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, { ok: true, handled: 'unknown' });
    assert.equal(result.calls.length, 0);
    assert.deepEqual(result.lines, [
      '{"event":"grow-notify","kind":"unknown","fields":["alpha","data","zeta"],"dataFields":["(other)","inner_one"]}',
    ]);
  });

  it('never revokes: no refund notification is documented', async () => {
    for (const body of [
      { ...paymentLinkBody(MONTHLY), status: 'refunded' },
      { transactionId: 'txn-123456', status: 'refunded', sum: String(MONTHLY), payerEmail: 'test@test.com' },
      FAILED_RECURRING,
    ]) {
      const result = await notify(jsonRequest(body));
      assert.equal(result.status, 200);
      assert.equal(result.calls.filter((call) => call.url.includes('revoke')).length, 0);
      assert.equal(result.calls.length, 0);
    }
  });
});

describe('notification endpoint — logging', () => {
  it('caps the logged names at 40 names of 40 characters and masks what is not a field name', async () => {
    const many: Record<string, number> = {};
    for (let index = 0; index < 60; index += 1) many[`field_${String.fromCharCode(97 + (index % 26))}${'z'.repeat(index % 7)}_${index}`] = index;
    const capped = await notify(jsonRequest(many));
    const fields = (JSON.parse(capped.lines[0]) as { fields: string[] }).fields;
    assert.equal(fields.length, 40);
    assert.deepEqual(fields, [...fields].sort());

    const masked = await notify(
      jsonRequest({
        ok_name: 1,
        'kebab-name': 1,
        ['n'.repeat(40)]: 1,
        ['n'.repeat(41)]: 1,
        'test@test.com': 1,
        '0501111111': 1,
        card1234: 1,
        'דוד דוד': 1,
        'Full Name': 1,
        '': 1,
      })
    );
    assert.deepEqual((JSON.parse(masked.lines[0]) as { fields: string[] }).fields, [
      '(other)',
      'kebab-name',
      'n'.repeat(40),
      'ok_name',
    ]);
  });

  it('logs nothing personal, whatever arrives', async (t) => {
    const written: unknown[][] = [];
    for (const method of ['error', 'warn', 'log', 'info', 'debug'] as const) {
      t.mock.method(console, method, (...args: unknown[]) => {
        written.push(args);
      });
    }
    const json = JSON.stringify(paymentLinkBody(MONTHLY));
    const flatJson = JSON.stringify(flatBody(MONTHLY, { paymentSum: undefined }));
    const requests: Request[] = [
      jsonRequest(paymentLinkBody(MONTHLY)),
      jsonRequest(flatBody(YEARLY)),
      jsonRequest(FAILED_RECURRING),
      jsonRequest(paymentLinkBody(NOT_A_PLAN)),
      jsonRequest(paymentLinkBody(MONTHLY, { statusCode: '1' })),
      jsonRequest(paymentLinkBody(MONTHLY, { payerEmail: undefined })),
      jsonRequest(flatBody(MONTHLY, { payerEmail: 'not-an-email' })),
      jsonRequest(paymentLinkBody(MONTHLY, { transactionId: undefined })),
      jsonRequest(flatBody(MONTHLY, { paymentSum: undefined })),
      jsonRequest({ ...flatBody(MONTHLY), ...FAILED_RECURRING }),
      jsonRequest({ 'test@test.com': 1, '0501111111': 2, 'דוד דוד': 3, 'Full Name': 4, ABCD1234: 5, [KEY]: 6 }),
      // JSON sent under a form content type: the whole body becomes a field name.
      rawRequest(json, 'application/x-www-form-urlencoded'),
      rawRequest(flatJson, 'application/x-www-form-urlencoded'),
      rawRequest('test%40test.com=1&0501111111=2&data[0501111111]=3&Full+Name=4', 'application/x-www-form-urlencoded'),
      rawRequest(json, 'text/plain; charset=test@test.com'),
      rawRequest(json, 'test@test.com/0501111111'),
      rawRequest(`${json.slice(0, -1)}`, 'application/json'),
      jsonRequest(paymentLinkBody(MONTHLY), 'wrong-key'),
    ];
    const statuses: number[] = [];
    for (const request of requests) {
      const { fetchImpl } = stubFetch(GRANTED);
      statuses.push((await handleGrowNotification({ request, env: ENV, fetchImpl })).status);
    }
    const failing = stubFetch({ message: 'test@test.com 0501111111' }, 500);
    statuses.push(
      (await handleGrowNotification({ request: jsonRequest(flatBody(MONTHLY)), env: ENV, fetchImpl: failing.fetchImpl }))
        .status
    );
    assert.deepEqual(statuses, [200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 400, 200, 200, 400, 400, 400, 401, 500]);

    assert.ok(written.length >= 10, 'the unknown, unmatched and refused cases must each leave a line');
    for (const args of written) {
      assert.equal(args.length, 1);
      assert.equal(typeof args[0], 'string');
      const line = args[0] as string;
      assert.ok(line.startsWith('{"event":"grow-notify",'), line);
      for (const personal of PERSONAL) {
        assert.equal(line.includes(personal), false, `a log line contains ${personal}`);
      }
      assert.equal(/[\u0590-\u05FF]/.test(line), false, 'a log line contains Hebrew text from a body');
      assert.equal(/\d{4,}/.test(line), false, 'a log line contains a run of digits');
    }
  });
});

describe('the route file', () => {
  const source = readFileSync(new URL('../src/pages/api/grow/notify.ts', import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;

  /** The real route, with only `astro:env/server` replaced. */
  function loadRoute(schema: Record<string, string | undefined>) {
    const imports: Record<string, unknown> = {
      'astro:env/server': schema,
      '../../../lib/growPayment': growPayment,
      '../../../lib/noamSecrets': noamSecrets,
      '../../../lib/runtimeEnv': runtimeEnv,
    };
    const exported: Record<string, unknown> = {};
    runInNewContext(compiled, {
      exports: exported,
      require(name: string) {
        assert.ok(Object.hasOwn(imports, name), `Unexpected import: ${name}`);
        return imports[name];
      },
      Response,
    });
    return exported as {
      prerender: boolean;
      POST: (context: { request: Request; url: URL }) => Promise<Response>;
    };
  }

  const SCHEMA = {
    GROW_IPN_SECRET: KEY,
    NOAM_TEACHER_GRANT_SECRET: 'grant-secret',
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_ANON_KEY: 'anon-key',
  };

  const post = (route: ReturnType<typeof loadRoute>, request: Request) =>
    route.POST({ request, url: new URL(request.url) });

  it('is a server route that handles POST only and verifies no signature header', () => {
    const route = loadRoute(SCHEMA);
    assert.equal(route.prerender, false);
    assert.deepEqual(
      Object.keys(route).filter((name) => name !== '__esModule').sort(),
      ['POST', 'prerender']
    );
    for (const gone of ['x-grow-signature', 'x-grow-timestamp', 'verifyGrowSignature', 'revokeGrowEntitlement']) {
      assert.equal(source.includes(gone), false, gone);
    }
    for (const gone of ['verifyGrowSignature', 'signGrowPayload', 'GROW_CONTRACT', 'resolveStatus']) {
      assert.equal(gone in growPayment, false, `${gone} is still exported`);
    }
  });

  it('grants through the exported POST with the secrets from the Astro env schema', async (t) => {
    const calls: Call[] = [];
    t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({
        url: String(input),
        body: JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>,
        headers: (init?.headers ?? {}) as Record<string, string>,
      });
      return Response.json(GRANTED);
    });
    const response = await post(loadRoute(SCHEMA), jsonRequest(paymentLinkBody(YEARLY)));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
    assert.deepEqual(await response.json(), { ok: true, handled: 'granted', duplicate: false });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://example.supabase.co/rest/v1/rpc/noam_teacher_access_grant');
    assert.deepEqual(calls[0].body, expectedGrant('yearly', 'grow-1234567'));
  });

  it('refuses a wrong key through the exported POST without calling the RPC', async (t) => {
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
      throw new Error('a refused notification must not reach the RPC');
    });
    const { request, wasRead } = unreadableRequest('wrong-key');
    const response = await post(loadRoute(SCHEMA), request);
    assert.equal(response.status, 401);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { ok: false, code: 'BAD_KEY' });
    assert.equal(wasRead(), false);
    assert.equal(fetchMock.mock.callCount(), 0);
  });

  it('answers NOT_CONFIGURED through the exported POST when the secret is not set', async (t) => {
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
      throw new Error('an unconfigured endpoint must not reach the RPC');
    });
    const previous = process.env.GROW_IPN_SECRET;
    delete process.env.GROW_IPN_SECRET;
    try {
      const response = await post(
        loadRoute({ ...SCHEMA, GROW_IPN_SECRET: undefined }),
        jsonRequest(paymentLinkBody(MONTHLY), '')
      );
      assert.equal(response.status, 503);
      assert.deepEqual(await response.json(), { ok: false, code: 'NOT_CONFIGURED' });
      assert.equal(fetchMock.mock.callCount(), 0);
    } finally {
      if (previous !== undefined) process.env.GROW_IPN_SECRET = previous;
    }
  });
});

describe('entitlement writes', () => {
  const notification: GrowPaidCharge = {
    kind: 'paid',
    shape: 'payment_link',
    paymentId: 'grow-1234567',
    amountAgorot: agorot(MONTHLY),
    plan: 'monthly',
    days: grantDaysFor('monthly'),
    email: 'test@test.com',
    recurring: false,
    directDebitId: null,
  };

  it('calls the grant RPC with the secret and the server-side plan', async () => {
    const { fetchImpl, calls } = stubFetch(GRANTED);
    const result = await grantGrowEntitlement({ notification, env: ENV, fetchImpl });
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.alreadyGranted, false);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://example.supabase.co/rest/v1/rpc/noam_teacher_access_grant');
    assert.deepEqual(calls[0].body, expectedGrant('monthly', 'grow-1234567'));
    assert.equal(calls[0].headers.apikey, 'anon-key');
  });

  it('reports a duplicate from the RPC answer', async () => {
    const { fetchImpl } = stubFetch({ granted: false, duplicate: true, expiresAt: '2026-12-30T00:00:00Z' });
    const result = await grantGrowEntitlement({ notification, env: ENV, fetchImpl });
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.alreadyGranted, true);
  });

  it('surfaces a rejection from the RPC', async () => {
    const { fetchImpl } = stubFetch({ ok: false, code: 'AMOUNT_MISMATCH' });
    const result = await grantGrowEntitlement({ notification, env: ENV, fetchImpl });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, 'AMOUNT_MISMATCH');
  });

  it('fails loudly when the environment is incomplete', async () => {
    const { fetchImpl, calls } = stubFetch({ ok: true });
    const result = await grantGrowEntitlement({ notification, env: { SUPABASE_URL: 'https://x.supabase.co' }, fetchImpl });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, 'NOT_CONFIGURED');
    assert.equal(calls.length, 0);
  });

  it('turns a provider error into a retryable code', async () => {
    const { fetchImpl } = stubFetch({ message: 'boom' }, 500);
    const result = await grantGrowEntitlement({ notification, env: ENV, fetchImpl });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, 'RPC_500');
  });

  it('keeps the operator revoke, with the refund reason and never a free-text one', async () => {
    const { fetchImpl, calls } = stubFetch({ ok: true });
    const result = await revokeGrowEntitlement({
      paymentId: 'grow-1234567',
      reason: 'refunded',
      env: ENV,
      fetchImpl,
    });
    assert.equal(result.ok, true);
    assert.equal(calls[0].url, 'https://example.supabase.co/rest/v1/rpc/noam_teacher_access_revoke');
    assert.deepEqual(calls[0].body, {
      p_secret: 'grant-secret',
      p_payment_id: 'grow-1234567',
      p_reason: 'refunded',
    });
  });
});

describe('constant-time compare', () => {
  it('accepts an equal value and no prefix, extension or empty value', () => {
    assert.equal(safeEqual('abcdef', 'abcdef'), true);
    assert.equal(safeEqual('abcdef', 'abcde'), false);
    assert.equal(safeEqual('abcde', 'abcdef'), false);
    assert.equal(safeEqual('abcdef', 'abcdeg'), false);
    assert.equal(safeEqual('', ''), false);
  });
});

describe('return token', () => {
  it('round-trips a payment id', async () => {
    const token = await createReturnToken('grow-txn-123456', 'ipn-secret');
    const verified = await verifyReturnToken(token, 'ipn-secret');
    assert.equal(verified.ok, true);
    if (verified.ok) assert.equal(verified.paymentId, 'grow-txn-123456');
  });

  it('rejects a token signed with another secret', async () => {
    const token = await createReturnToken('grow-txn-123456', 'other-secret');
    const verified = await verifyReturnToken(token, 'ipn-secret');
    assert.equal(verified.ok, false);
  });

  it('rejects an expired token', async () => {
    const token = await createReturnToken('grow-txn-123456', 'ipn-secret', 60);
    const later = Date.now() + 120_000;
    const verified = await verifyReturnToken(token, 'ipn-secret', later);
    assert.equal(verified.ok, false);
    if (!verified.ok) assert.equal(verified.code, 'EXPIRED');
  });
});
