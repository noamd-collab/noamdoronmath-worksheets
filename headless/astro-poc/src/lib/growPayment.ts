/**
 * Grow payment notifications (webhooks) and the entitlement writes they cause.
 *
 * Source: Grow's written contract, developers.grow.business/docs/webhooks
 * (page updated 2026-05-25). Webhooks are switched on per account by Grow
 * support. Nothing here goes beyond that page: where it is silent the
 * notification is refused (no grant) and the gap is listed below.
 *
 * AUTHENTICATION
 *   Grow documents no signature header and no timestamp header, so there is
 *   nothing to verify cryptographically. The only shared secret we can require
 *   is one the site owner puts in the notification URL configured at Grow:
 *
 *       POST /api/grow/notify?key=<GROW_IPN_SECRET>
 *
 *   The key is compared in constant time before the body is read or parsed.
 *   A replayed notification cannot grant twice: the payment id is the
 *   idempotency key of the entitlement row.
 *
 * DOCUMENTED BODIES — exactly these three shapes are recognised
 *   1. PaymentLinks wrapper ("Regular Payment Webhook Format via PaymentLinks
 *      (New system)"; what a pay.grow.link page sends):
 *        { err, status, data: { transactionId, statusCode, sum, payerEmail, ... } }
 *      All values are strings, `sum` is in shekels, there is no webhookKey.
 *      It is a paid charge only when status is "1" AND data.statusCode is "2".
 *   2. Flat charge ("Recurring Payment Webhook Format", sent for a standing
 *      order from its second charge on; the same shape with paymentType "רגיל"
 *      is documented for other regular payments):
 *        { webhookKey, transactionCode, paymentSum, paymentType, payerEmail,
 *          directDebitId, ... }
 *      `paymentSum` is a number in shekels; `directDebitId` is the standing
 *      order, not a transaction.
 *   3. Failed recurring charge ("Failed Recurring Payment Webhook Format"):
 *        { regular_payment_id, error_message, webhook_key, ... }
 *      It grants nothing and revokes nothing: the period already paid for
 *      simply runs out.
 *   Anything else is `unknown` and never a grant.
 *
 * NOT DOCUMENTED — each needs a real sample from a real payment; none of it is
 * invented here
 *   - The request content type. JSON and form-encoded bodies are both decoded
 *     into the same object; every other content type is refused with 400.
 *     Beware: Astro's own cross-site check (security.checkOrigin, on by default
 *     and not changed in astro.config.mjs) answers 403 to a form-encoded,
 *     multipart or text/plain POST without a same-origin Origin header, before
 *     the route runs. So today only a JSON notification can arrive; if a real
 *     sample turns out to be form-encoded, that setting has to change first.
 *   - The first charge of a standing-order payment link. The wrapper carries no
 *     documented recurring marker, so a wrapper charge is never flagged
 *     recurring and its standing-order id is unknown.
 *   - Retries and the response body Grow expects. A handled notification
 *     answers 200 with a small JSON body; a failed grant answers 500 so that a
 *     retry, if Grow sends one, can succeed.
 *   - Any refund or cancellation notification. None is documented, so this
 *     endpoint never revokes; see revokeGrowEntitlement.
 *
 * The amount alone identifies the plan: the price is fixed server-side and is
 * never taken from the browser. Other products are sold through the same Grow
 * account (private lessons, for example), so an amount that is not a plan
 * price is ignored, not an error.
 */
import { PLANS, type PlanId } from './checkout';

export const GROW_WEBHOOK = {
  /** Query parameter of the notification URL that carries the shared secret. */
  keyParam: 'key',
  /** A larger body is refused with 413 before it is parsed. */
  maxBodyBytes: 64 * 1024,
  /** PaymentLinks wrapper: top-level `status` of a successful notification. */
  wrapperOkStatus: '1',
  /** PaymentLinks wrapper: `data.statusCode` of a paid transaction ("שולם"). */
  wrapperPaidStatusCode: '2',
  /** Flat body: `paymentType` of a standing-order charge. */
  standingOrderPaymentType: 'הוראת קבע',
  /**
   * Every payment id is stored as `grow-` + Grow's own id, for both shapes.
   * The database requires 6–128 characters and Grow's ids can be shorter; the
   * prefix also keeps these ids apart from the unprefixed ids of the earlier
   * draft, so an old row can never be mistaken for a duplicate of a new one.
   */
  paymentIdPrefix: 'grow-',
  /** Fixed event name of every log line this module writes. */
  logEvent: 'grow-notify',
} as const;

/** A completed charge whose amount is a plan price and whose payer is known. */
export type GrowPaidCharge = {
  kind: 'paid';
  /** Which documented body carried the charge. */
  shape: 'payment_link' | 'flat';
  /** `grow-` + Grow's id: the idempotency key of the entitlement row. */
  paymentId: string;
  amountAgorot: number;
  plan: PlanId;
  days: number;
  /** Lower-cased; access is tied to this address. */
  email: string;
  /** Flat shape only: paymentType is "הוראת קבע". Always false for the wrapper. */
  recurring: boolean;
  /** Flat shape only: the standing order this charge belongs to. */
  directDebitId: string | null;
};

export type GrowNotification =
  | GrowPaidCharge
  | { kind: 'ignored'; reason: 'NOT_PAID' | 'AMOUNT_NOT_A_PLAN' }
  | { kind: 'recurring_failed'; standingOrderId: string }
  | { kind: 'unmatched'; reason: 'PAYER_EMAIL_MISSING'; paymentId: string }
  | { kind: 'unknown' };

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function text(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

/**
 * An id as text. A JSON number too large to be exact is refused: two different
 * transactions could round to the same id and the second would look like a
 * duplicate of the first.
 */
function idText(value: unknown): string {
  if (typeof value === 'number' && !Number.isSafeInteger(value)) return '';
  return text(value);
}

/** Shekels as Grow sends them (a string or a number), as integer agorot. */
export function toAgorot(value: unknown): number | null {
  const raw = text(value).replace(/^₪\s*|\s*₪$/, '');
  // Grow may pad to four decimals. Only zeros beyond the second represent whole agorot.
  const match = /^(\d+|\d{1,3}(?:,\d{3})+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:\.(\d{1,2})0{0,2})?$/.exec(raw);
  if (!match) return null;
  const shekels = Number(match[1].replace(/[,\s]/g, ''));
  const fraction = (match[2] ?? '').padEnd(2, '0');
  const agorot = shekels * 100 + Number(fraction);
  return Number.isSafeInteger(agorot) && agorot > 0 ? agorot : null;
}

/**
 * Days of access a plan grants: `grantDays` when the plan declares one as a
 * positive integer, otherwise `days`. Read through an untyped view so this
 * compiles whether or not PLANS has the property.
 */
export function grantDaysFor(
  plan: PlanId,
  plans: Record<PlanId, { days: number }> = PLANS
): number {
  const entry = plans[plan];
  const grantDays = (entry as Record<string, unknown>).grantDays;
  return typeof grantDays === 'number' && Number.isInteger(grantDays) && grantDays > 0
    ? grantDays
    : entry.days;
}

// Keep the accepted Grow amounts independent of when the new offer is displayed.
// A payment at the former price may arrive after the checkout changes.
const YEARLY_CHARGES_AGOROT = new Set([22_750, 32_500, 39_000, 39_900, 40_000]);
const INTRODUCTORY_MONTH_AGOROT = 2_730;

/** The price is the plan identity: the browser never sends an amount. */
export function planForAmount(amountAgorot: number): { plan: PlanId; days: number } | null {
  if (YEARLY_CHARGES_AGOROT.has(amountAgorot)) {
    return { plan: 'yearly', days: grantDaysFor('yearly') };
  }
  if (amountAgorot === INTRODUCTORY_MONTH_AGOROT || amountAgorot === Math.round(PLANS.monthly.price * 100)) {
    return { plan: 'monthly', days: grantDaysFor('monthly') };
  }
  return null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function payerEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && EMAIL.test(email) ? email : null;
}

function paidCharge(input: {
  shape: GrowPaidCharge['shape'];
  rawId: string;
  amount: unknown;
  email: unknown;
  recurring: boolean;
  directDebitId: string | null;
}): GrowNotification {
  // rawId is never empty here, so the prefixed id is at least 6 characters.
  const paymentId = `${GROW_WEBHOOK.paymentIdPrefix}${input.rawId}`;
  if (paymentId.length > 128) return { kind: 'unknown' };
  const amountAgorot = toAgorot(input.amount);
  const plan = amountAgorot === null ? null : planForAmount(amountAgorot);
  if (amountAgorot === null || !plan) return { kind: 'ignored', reason: 'AMOUNT_NOT_A_PLAN' };
  const email = payerEmail(input.email);
  // Access is tied to the payer's e-mail, so without one no grant is possible.
  if (!email) return { kind: 'unmatched', reason: 'PAYER_EMAIL_MISSING', paymentId };
  return {
    kind: 'paid',
    shape: input.shape,
    paymentId,
    amountAgorot,
    plan: plan.plan,
    days: plan.days,
    email,
    recurring: input.recurring,
    directDebitId: input.directDebitId,
  };
}

/**
 * Classifies a decoded notification body. Pure: no I/O, no logging.
 * A body that fits none of the three documented shapes, or more than one of
 * them, is `unknown`.
 */
export function normalizeGrowNotification(payload: unknown): GrowNotification {
  const body = asRecord(payload);
  if (!body) return { kind: 'unknown' };
  const data = asRecord(body.data);

  const wrapperId = data ? idText(data.transactionId) : '';
  const flatId = body.data === undefined && text(body.paymentSum) ? idText(body.transactionCode) : '';
  const standingOrderId = body.error_message !== undefined ? idText(body.regular_payment_id) : '';
  if ([wrapperId, flatId, standingOrderId].filter(Boolean).length !== 1) return { kind: 'unknown' };

  if (standingOrderId) return { kind: 'recurring_failed', standingOrderId };

  if (data && wrapperId) {
    const paid =
      text(body.status) === GROW_WEBHOOK.wrapperOkStatus &&
      text(data.statusCode) === GROW_WEBHOOK.wrapperPaidStatusCode;
    if (!paid) return { kind: 'ignored', reason: 'NOT_PAID' };
    return paidCharge({
      shape: 'payment_link',
      rawId: wrapperId,
      amount: data.sum,
      email: data.payerEmail,
      recurring: false,
      directDebitId: null,
    });
  }

  return paidCharge({
    shape: 'flat',
    rawId: flatId,
    amount: body.paymentSum,
    email: body.payerEmail,
    recurring: text(body.paymentType) === GROW_WEBHOOK.standingOrderPaymentType,
    directDebitId: idText(body.directDebitId) || null,
  });
}

/* ------------------------------------------------------------------ *
 * Body decoding. The content type is not documented, so JSON and
 * form-encoded bodies both become the same object shape.
 * ------------------------------------------------------------------ */

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const BRACKET_KEY = /^([^[\]]+)\[([^[\]]+)\]$/;

/**
 * Form fields as an object. PHP-style bracket keys become one nested level:
 * `data[sum]=13` is `{ data: { sum: '13' } }`. Deeper keys such as
 * `data[productData][0][name]` are dropped; nothing read here lives there.
 */
export function decodeGrowForm(raw: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [name, value] of new URLSearchParams(raw)) {
    if (!name.includes('[') && !name.includes(']')) {
      if (name && !UNSAFE_KEYS.has(name)) out[name] = value;
      continue;
    }
    const match = BRACKET_KEY.exec(name);
    if (!match) continue;
    const [, outer, inner] = match;
    if (UNSAFE_KEYS.has(outer) || UNSAFE_KEYS.has(inner)) continue;
    const nested = (Object.hasOwn(out, outer) ? asRecord(out[outer]) : null) ?? {};
    nested[inner] = value;
    out[outer] = nested;
  }
  return out;
}

export type GrowBodyResult =
  | { ok: true; payload: Record<string, unknown> }
  | { ok: false; code: 'UNSUPPORTED_CONTENT_TYPE' | 'INVALID_JSON' | 'INVALID_BODY' };

function mediaTypeOf(contentType: string | null): string {
  return (contentType ?? '').split(';')[0].trim().toLowerCase();
}

export function parseGrowBody(contentType: string | null, raw: string): GrowBodyResult {
  const mediaType = mediaTypeOf(contentType);
  if (mediaType === 'application/json') {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ok: false, code: 'INVALID_JSON' };
    }
    const payload = asRecord(parsed);
    return payload ? { ok: true, payload } : { ok: false, code: 'INVALID_BODY' };
  }
  if (mediaType === 'application/x-www-form-urlencoded') {
    const payload = decodeGrowForm(raw);
    return Object.keys(payload).length > 0 ? { ok: true, payload } : { ok: false, code: 'INVALID_BODY' };
  }
  return { ok: false, code: 'UNSUPPORTED_CONTENT_TYPE' };
}

async function readBoundedBody(
  request: Request,
  maxBytes: number
): Promise<{ ok: true; text: string } | { ok: false; code: 'BODY_TOO_LARGE' | 'BODY_UNREADABLE' }> {
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) return { ok: false, code: 'BODY_TOO_LARGE' };
  if (!request.body) return { ok: true, text: '' };
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    const reader = request.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, code: 'BODY_TOO_LARGE' };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, code: 'BODY_UNREADABLE' };
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, text: new TextDecoder().decode(bytes) };
}

/* ------------------------------------------------------------------ *
 * Logging. Field NAMES only, so the shape of a real sample can be
 * learned from the logs. Never a value, an e-mail, a name, a phone,
 * card digits, an id or the key.
 * ------------------------------------------------------------------ */

const MAX_LOGGED_NAMES = 40;
const MAX_NAME_LENGTH = 40;
const FIELD_NAME = /^[A-Za-z_][A-Za-z0-9_-]*$/;
const MASKED_NAME = '(other)';

/**
 * Sorted field names of an object, at most 40 names of at most 40 characters.
 * An undocumented encoding can put a value where a name belongs, so a key that
 * does not look like a field name (not a plain ASCII identifier, too long, or
 * carrying more than three digits) is logged as "(other)", never as itself.
 */
function fieldNames(record: Record<string, unknown>): string[] {
  const names = new Set<string>();
  for (const name of Object.keys(record)) {
    const plain =
      name.length <= MAX_NAME_LENGTH && FIELD_NAME.test(name) && name.replace(/\D/g, '').length <= 3;
    names.add(plain ? name : MASKED_NAME);
  }
  return [...names].sort().slice(0, MAX_LOGGED_NAMES);
}

/** Media types that may be named in a log line; any other is "(other)". */
const LOGGABLE_MEDIA_TYPES = new Set([
  'application/json',
  'application/x-www-form-urlencoded',
  'multipart/form-data',
  'text/plain',
  'text/json',
  'text/xml',
  'application/xml',
  'text/html',
  'application/octet-stream',
]);

function loggableMediaType(contentType: string | null): string {
  const mediaType = mediaTypeOf(contentType);
  if (!mediaType) return '(none)';
  return LOGGABLE_MEDIA_TYPES.has(mediaType) ? mediaType : MASKED_NAME;
}

/* ------------------------------------------------------------------ *
 * The notification endpoint, as a pure function of the request.
 * src/pages/api/grow/notify.ts only wires the environment into it.
 * ------------------------------------------------------------------ */

type Env = Record<string, string | undefined>;

export type GrowNotifyResponse = { status: number; body: Record<string, unknown> };

export async function handleGrowNotification(input: {
  request: Request;
  /** Defaults to the request URL. */
  url?: URL;
  env: Env;
  fetchImpl?: typeof fetch;
  /** Receives one line per logged notification. Defaults to console.error. */
  log?: (line: string) => void;
}): Promise<GrowNotifyResponse> {
  const { request, env } = input;
  const log = (entry: Record<string, unknown>) => {
    const line = JSON.stringify({ event: GROW_WEBHOOK.logEvent, ...entry });
    if (input.log) input.log(line);
    else console.error(line);
  };
  const refuse = (status: number, code: string): GrowNotifyResponse => ({ status, body: { ok: false, code } });

  if (request.method !== 'POST') return refuse(405, 'METHOD_NOT_ALLOWED');

  const secret = env.GROW_IPN_SECRET || '';
  if (!secret) return refuse(503, 'NOT_CONFIGURED');

  // Grow signs nothing, so the key in the URL is the whole authentication.
  // It is checked before the body is touched, and nothing is logged for a
  // caller who does not hold it.
  const url = input.url ?? new URL(request.url);
  const key = url.searchParams.get(GROW_WEBHOOK.keyParam) ?? '';
  if (!sameSecret(key, secret)) return refuse(401, 'BAD_KEY');

  const read = await readBoundedBody(request, GROW_WEBHOOK.maxBodyBytes);
  if (!read.ok) {
    log({ kind: 'rejected', reason: read.code });
    return refuse(read.code === 'BODY_TOO_LARGE' ? 413 : 400, read.code);
  }
  const contentType = request.headers.get('content-type');
  const parsed = parseGrowBody(contentType, read.text);
  if (!parsed.ok) {
    // The content type is undocumented: its media type (never a parameter or
    // a body value) is the one thing a refused real notification can teach us.
    log({ kind: 'rejected', reason: parsed.code, mediaType: loggableMediaType(contentType) });
    return refuse(400, parsed.code);
  }

  const notification = normalizeGrowNotification(parsed.payload);
  switch (notification.kind) {
    case 'paid': {
      const granted = await grantGrowEntitlement({ notification, env, fetchImpl: input.fetchImpl });
      if (!granted.ok) {
        // Non-2xx on purpose: the payment is real and the grant must be retried.
        log({ kind: 'grant_failed', reason: granted.code });
        return refuse(500, granted.code);
      }
      // Grow identifies an actual later collection by its recurring-run source and standing order ID.
      // The first PaymentLinks notification and older static-page events can have different shapes.
      if (!granted.alreadyGranted && notification.amountAgorot === INTRODUCTORY_MONTH_AGOROT &&
          notification.recurring && notification.directDebitId &&
          text(parsed.payload.paymentSource) === 'ריצת הוראת קבע') {
        log({ kind: 'price_mismatch', reason: 'INTRODUCTORY_AMOUNT_ON_RENEWAL' });
      }
      return { status: 200, body: { ok: true, handled: 'granted', duplicate: granted.alreadyGranted } };
    }
    case 'ignored':
      return { status: 200, body: { ok: true, handled: 'ignored', reason: notification.reason } };
    case 'recurring_failed':
      return { status: 200, body: { ok: true, handled: 'recurring_failed' } };
    case 'unmatched':
      log({ kind: 'unmatched', reason: notification.reason });
      return { status: 200, body: { ok: true, handled: 'unmatched', reason: notification.reason } };
    default: {
      const data = asRecord(parsed.payload.data);
      log({
        kind: 'unknown',
        fields: fieldNames(parsed.payload),
        ...(data ? { dataFields: fieldNames(data) } : {}),
      });
      return { status: 200, body: { ok: true, handled: 'unknown' } };
    }
  }
}

const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

/** Exact, case-sensitive, constant-time compare for a shared secret such as the
 * notification URL key. safeEqual below folds case because it compares hex
 * signatures; a secret must not lose that entropy. */
export function sameSecret(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) {
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return diff === 0;
}

/** Constant-time compare, so a wrong signature leaks no timing information. */
export function safeEqual(a: string, b: string): boolean {
  const left = a.toLowerCase();
  const right = b.toLowerCase();
  if (left.length !== right.length || left.length === 0) return false;
  let diff = 0;
  for (let index = 0; index < left.length; index += 1) {
    diff |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return diff === 0;
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return toHex(signature);
}

/* ------------------------------------------------------------------ *
 * Return token: what we append to the success URL Grow sends the buyer
 * back to. It only proves we created the link; it grants nothing.
 * ------------------------------------------------------------------ */

function base64url(value: string): string {
  const bytes = encoder.encode(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64url(value: string): string | null {
  try {
    const padded = value.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export async function createReturnToken(
  paymentId: string,
  secret: string,
  ttlSeconds = 60 * 60 * 24
): Promise<string> {
  const payload = base64url(JSON.stringify({ p: paymentId, e: Math.floor(Date.now() / 1000) + ttlSeconds }));
  const signature = await hmacHex(secret, payload);
  return `${payload}.${signature}`;
}

export async function verifyReturnToken(
  token: string,
  secret: string,
  now = Date.now()
): Promise<{ ok: true; paymentId: string } | { ok: false; code: string }> {
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return { ok: false, code: 'MALFORMED' };
  const expected = await hmacHex(secret, payload);
  if (!safeEqual(expected, signature)) return { ok: false, code: 'BAD_SIGNATURE' };
  const decoded = fromBase64url(payload);
  if (!decoded) return { ok: false, code: 'MALFORMED' };
  try {
    const parsed = JSON.parse(decoded) as { p?: unknown; e?: unknown };
    if (typeof parsed.p !== 'string' || typeof parsed.e !== 'number') return { ok: false, code: 'MALFORMED' };
    if (parsed.e * 1000 < now) return { ok: false, code: 'EXPIRED' };
    return { ok: true, paymentId: parsed.p };
  } catch {
    return { ok: false, code: 'MALFORMED' };
  }
}

/* ------------------------------------------------------------------ *
 * Server-side writes. The browser never calls these.
 * ------------------------------------------------------------------ */

export type GrantResult =
  | { ok: true; status: string; alreadyGranted: boolean }
  | { ok: false; code: string };

export function supabaseConfig(env: Env): { url: string; key: string; secret: string } | null {
  const url = (env.SUPABASE_URL || env.PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  const key = env.SUPABASE_ANON_KEY || env.PUBLIC_SUPABASE_ANON_KEY || '';
  const secret = env.NOAM_TEACHER_GRANT_SECRET || '';
  if (!url || !key || !secret) return null;
  return { url, key, secret };
}

async function callRpc(
  env: Env,
  fn: string,
  body: Record<string, unknown>,
  fetchImpl: typeof fetch
): Promise<{ ok: true; data: unknown } | { ok: false; code: string }> {
  const config = supabaseConfig(env);
  if (!config) return { ok: false, code: 'NOT_CONFIGURED' };
  try {
    const response = await fetchImpl(`${config.url}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        apikey: config.key,
        authorization: `Bearer ${config.key}`,
        'cache-control': 'no-store',
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) return { ok: false, code: `RPC_${response.status}` };
    return { ok: true, data: await response.json().catch(() => null) };
  } catch {
    return { ok: false, code: 'RPC_UNREACHABLE' };
  }
}

export async function grantGrowEntitlement(input: {
  notification: GrowPaidCharge;
  env: Env;
  fetchImpl?: typeof fetch;
}): Promise<GrantResult> {
  const { notification, env } = input;
  const fetchImpl = input.fetchImpl ?? fetch;
  const config = supabaseConfig(env);
  if (!config) return { ok: false, code: 'NOT_CONFIGURED' };
  const result = await callRpc(
    env,
    'noam_teacher_access_grant',
    {
      p_secret: config.secret,
      p_payment_id: notification.paymentId,
      p_email: notification.email,
      p_plan: notification.plan,
      p_days: notification.days,
      p_amount_agorot: notification.amountAgorot,
    },
    fetchImpl
  );
  if (!result.ok) return result;
  const data = asRecord(result.data);
  if (!data) return { ok: false, code: 'EMPTY_RPC_RESULT' };
  if (data.ok === false) return { ok: false, code: String(data.code ?? 'GRANT_REJECTED') };
  return {
    ok: true,
    status: String(data.status ?? 'active'),
    // The RPC answers {granted, duplicate, expiresAt}: a retried payment id
    // returns the existing row with granted=false, duplicate=true.
    alreadyGranted: data.duplicate === true || data.granted === false,
  };
}

/**
 * Operator use only. Grow documents no refund or cancellation notification,
 * so the notification endpoint never calls this; a refund is revoked by hand.
 * `paymentId` is the stored id, `grow-` prefix included.
 */
export async function revokeGrowEntitlement(input: {
  paymentId: string;
  reason: 'refunded' | 'cancelled';
  env: Env;
  fetchImpl?: typeof fetch;
}): Promise<{ ok: true } | { ok: false; code: string }> {
  const config = supabaseConfig(input.env);
  if (!config) return { ok: false, code: 'NOT_CONFIGURED' };
  const result = await callRpc(
    input.env,
    'noam_teacher_access_revoke',
    { p_secret: config.secret, p_payment_id: input.paymentId, p_reason: input.reason },
    input.fetchImpl ?? fetch
  );
  return result.ok ? { ok: true } : result;
}
