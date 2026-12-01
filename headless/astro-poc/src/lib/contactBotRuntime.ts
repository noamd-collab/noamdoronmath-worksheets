import { CONTACT_BOT_INKBOX_KEY, CONTACT_BOT_QUEUE_KEY, CONTACT_BOT_WORKER_TOKEN, NOAM_RECAPTCHA_SECRET_KEY, SUPABASE_URL, SUPABASE_ANON_KEY } from 'astro:env/server';
import { secretFromEnv } from './noamSecrets';
import { TEACHER_ACCESS_CONFIG } from './teacherAccessConfig';
import { publicRequestHost, verifyRecaptcha } from '../../../../noam-ai/site-companion/bot-guard.js';
import { PUBLIC_RECAPTCHA_SITE_KEY, visitorIpFrom } from '../../../../noam-ai/site-companion/endpoint.js';
import { contactVerification, handleContactBot, type ContactBotRoute, type Queue } from './contactBot';

import { processCloudContact, sendContactToOwner } from './contactCloud';
import { readWaitUntil } from './otterlyAiLogs';

export function contactBotRequest(route: ContactBotRoute, request: Request, locals?: unknown) {
  const queueKey = secretFromEnv('CONTACT_BOT_QUEUE_KEY', CONTACT_BOT_QUEUE_KEY);
  const workerToken = secretFromEnv('CONTACT_BOT_WORKER_TOKEN', CONTACT_BOT_WORKER_TOKEN);
  const captchaSecret = secretFromEnv('NOAM_RECAPTCHA_SECRET_KEY', NOAM_RECAPTCHA_SECRET_KEY);
  const base = secretFromEnv('SUPABASE_URL', SUPABASE_URL) || TEACHER_ACCESS_CONFIG.supabaseUrl;
  const anon = secretFromEnv('SUPABASE_ANON_KEY', SUPABASE_ANON_KEY) || TEACHER_ACCESS_CONFIG.supabaseAnonKey;
  const siteHost = publicRequestHost(request.url, request.headers.get('x-forwarded-host'), request.headers.get('host'));
  let queue: Queue | undefined;
  if (/^[a-f0-9]{64}$/.test(queueKey) && base.replace(/\/$/, '') === TEACHER_ACCESS_CONFIG.supabaseUrl) {
    queue = async (action, data) => {
      const res = await fetch(TEACHER_ACCESS_CONFIG.supabaseUrl + '/rest/v1/rpc/contact_bot_queue', {
        method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(6000),
        headers: { apikey: anon, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_key: queueKey, p_action: action, p_data: data }),
      });
      if (!res.ok) throw new Error('Queue unavailable');
      const payload = await res.text();
      if (!payload && action === 'claim') return null;
      return JSON.parse(payload);
    };
  }
  const workQueue = queue;
  const waitUntil = readWaitUntil(locals);
  return handleContactBot(route, request, {
    processPending: workQueue ? async ticketId => {
      const job = processCloudContact(workQueue, ticketId, ticket => sendContactToOwner(
        ticket, secretFromEnv('CONTACT_BOT_INKBOX_KEY', CONTACT_BOT_INKBOX_KEY),
      )).catch(() => { console.warn('Website contact processing deferred until the next private poll'); });
      if (waitUntil) {
        try { waitUntil(job); return; } catch { /* Some Astro adapters expose an inactive context. */ }
      }
      await job;
    } : undefined,
    queue, workerToken, visitorSalt: queueKey, siteKey: PUBLIC_RECAPTCHA_SITE_KEY, siteHost, visitorIp: visitorIpFrom(request.headers),
    verify: captchaSecret ? async token => {
      const result = await verifyRecaptcha({ token, secret: captchaSecret, fetch, action: 'noam_website_contact', timeoutMs: 5500 });
      return contactVerification(result.passed, result.siteverify, siteHost);
    } : undefined,
  });
}
