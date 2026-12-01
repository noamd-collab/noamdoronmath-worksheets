type Data = Record<string, unknown>;
type Verification = boolean | 'browser-error';
export type Queue = (action: string, data: Data) => Promise<Data | null>;
export type ContactBotDeps = {
  queue?: Queue;
  processPending?: (ticketId: string) => Promise<void>;
  workerToken: string;
  visitorSalt: string;
  siteKey: string;
  siteHost: string;
  visitorIp: string;
  verify?: (token: string) => Promise<Verification>;
};
export type ContactBotRoute = 'config' | 'ask' | 'read' | 'work';

const ticket = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const token = /^[a-f0-9]{64}$/;
const secureHeaders = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' };
const object = (v: unknown): v is Data => !!v && typeof v === 'object' && !Array.isArray(v);
const matches = (v: unknown, re: RegExp): v is string => typeof v === 'string' && re.test(v);
const utf8 = new TextEncoder();
const hex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('');
const hmacKey = (secret: string) => crypto.subtle.importKey(
  'raw', utf8.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'],
);

async function acceptsWorkerToken(configured: string, supplied: string): Promise<boolean> {
  // Verify a fixed-size authentication tag in native Web Crypto, without comparing bearer strings in JS.
  const challenge = utf8.encode('website-contact:worker-token:v1');
  const [serverKey, requestKey] = await Promise.all([hmacKey(configured), hmacKey(supplied)]);
  const suppliedTag = await crypto.subtle.sign('HMAC', requestKey, challenge);
  return crypto.subtle.verify('HMAC', serverKey, suppliedTag, challenge);
}
const reply = (body: Data | null, status = 200, headers: Record<string, string> = {}) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status, headers: { ...secureHeaders, 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
const error = (code: string, status: number, retry?: number) =>
  reply({ ok: false, code }, status, retry ? { 'Retry-After': String(retry) } : {});

// Match the one assessment for which the shared client can obtain a fresh proof.
// All other provider diagnostics stay server-side.
const browserErrorAssessment = { errorCodes: ['browser-error'], score: null, action: '', hostname: '' };
export function contactVerification(passed: boolean, assessment: Data, expectedHost: string): Verification {
  if (passed) return assessment.hostname === expectedHost;
  if (Array.isArray(assessment.errorCodes) && assessment.errorCodes.length === 1
    && assessment.errorCodes[0] === 'browser-error' && assessment.score === null
    && assessment.hostname === '' && assessment.action === '') return 'browser-error';
  return false;
}

async function parseBody(request: Request): Promise<Data | null> {
  if (!/^application\/json\b/i.test(request.headers.get('content-type') || '')) return null;
  if (Number(request.headers.get('content-length') || 0) > 24000 || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let text = '', length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 24000) { await reader.cancel(); return null; }
      text += decoder.decode(value, { stream: true });
    }
    const value = JSON.parse(text + decoder.decode());
    return object(value) ? value : null;
  } catch { return null; }
  finally { reader.releaseLock(); }
}

export async function handleContactBot(route: ContactBotRoute, request: Request, deps: ContactBotDeps) {
  const { queue, workerToken } = deps;
  if (route === 'config') {
    if (request.method !== 'GET') return error('METHOD', 405);
    if (!queue || !deps.verify || !token.test(workerToken)) return error('UNAVAILABLE', 503);
    return reply({ ok: true, active: true, mode: 'enforce', provider: 'recaptcha-v3', siteKey: deps.siteKey });
  }
  if (route === 'work') {
    if (!token.test(workerToken)) return error('UNAVAILABLE', 503);
    // Wix authenticates standard bearer credentials before routing to the website.
    const candidate = request.headers.get('X-Noam-Contact-Worker');
    if (!matches(candidate, token) || !await acceptsWorkerToken(workerToken, candidate)) return error('DENIED', 401);
  } else if (!['www.noamdoronmath.co.il', 'noamdoronmath.co.il'].includes(deps.siteHost)
             || request.headers.get('origin') !== 'https://' + deps.siteHost) {
    return error('DENIED', 403);
  }
  if (!queue) return error('UNAVAILABLE', 503);
  try {
    if (route === 'work' && request.method === 'GET') {
      const ready = await queue('ready', {});
      return ready?.ok === true ? reply({ ok: true, service: 'website-contact', version: 1 }) : error('UNAVAILABLE', 503);
    }
    if (request.method !== 'POST') return error('METHOD', 405);
    const b = await parseBody(request);
    if (!b) return error('INVALID', 400);
    if (route === 'work') {
      if (b.action === 'claim') {
        const item = await queue('claim', {});
        if (item === null) return reply(null, 204, { 'Retry-After': '4' });
        return matches(item.ticketId, ticket) && matches(item.claimToken, token) && typeof item.message === 'string'
          ? reply({ ticketId: item.ticketId, claimToken: item.claimToken, message: item.message,
              allowOwnerHandoff: item.allowOwnerHandoff === true, ownerHandoffReserved: item.ownerHandoffReserved === true })
          : error('UNAVAILABLE', 503);
      }
      if (b.action !== 'complete' && b.action !== 'reserveHandoff') return error('INVALID', 400);
      if (!matches(b.ticketId, ticket) || !matches(b.claimToken, token)) return error('INVALID', 400);
      const data: Data = { ticketId: b.ticketId, claimToken: b.claimToken };
      if (b.action === 'complete') {
        if (typeof b.answer !== 'string' || !b.answer.trim() || [...b.answer].length > 2400) return error('INVALID', 400);
        data.answer = b.answer;
      }
      const result = await queue(b.action, data);
      if (result?.error === 'stale') return error('STALE', 409);
      if (result?.ok !== true) return error('UNAVAILABLE', 503);
      return reply(b.action === 'complete' ? { ok: true } : { ok: true, reserved: result.reserved === true });
    }

    if (!matches(b.ticketId, ticket) || !matches(b.readToken, token)) return error('INVALID', 400);
    const id = { ticketId: b.ticketId, readHash: hex(await crypto.subtle.digest('SHA-256', utf8.encode(b.readToken))) };
    if (route === 'read') {
      const result = await queue('read', id);
      if (result?.error === 'missing') return error('MISSING', 404);
      if (result?.status === 'done' && typeof result.answer === 'string') return reply({ status: 'done', answer: result.answer });
      if (result?.status !== 'pending') return error('UNAVAILABLE', 503);
      await deps.processPending?.(id.ticketId);
      return reply({ status: 'pending' }, 200, { 'Retry-After': '4' });
    }
    const question = typeof b.message === 'string' ? b.message.trim() : '';
    if (!question || [...question].length > 2000 || b.company || typeof b.allowOwnerHandoff !== 'boolean') return error('INVALID', 400);
    if (!deps.verify || !token.test(workerToken)) return error('UNAVAILABLE', 503);
    const proof = b.botVerification;
    if (!object(proof) || proof.provider !== 'recaptcha-v3' || typeof proof.token !== 'string'
      || !proof.token || proof.token.length > 8192) return error('BOT_VERIFICATION_FAILED', 403);
    const verification = await deps.verify(proof.token);
    if (verification === 'browser-error') {
      return reply({ ok: false, code: 'BOT_VERIFICATION_FAILED', siteverify: browserErrorAssessment }, 403);
    }
    if (verification !== true) return error('BOT_VERIFICATION_FAILED', 403);
    const visitorHash = hex(await crypto.subtle.sign('HMAC', await hmacKey(deps.visitorSalt),
      utf8.encode('contact-bot-ip/' + (deps.visitorIp || 'unavailable'))));
    const result = await queue('enqueue', { ...id, visitorHash, message: question, allowOwnerHandoff: b.allowOwnerHandoff });
    if (result?.error === 'rate_limited') return error('RATE_LIMIT', 429, 600);
    if (result?.error === 'conflict') return error('INVALID', 409);
    if (result?.ok !== true) return error('UNAVAILABLE', 503);
    await deps.processPending?.(id.ticketId);
    return reply({ ok: true }, 202);
  } catch { return error('UNAVAILABLE', 503); }
}
