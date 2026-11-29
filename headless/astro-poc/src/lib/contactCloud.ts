import type { Queue } from './contactBot';
import { answerTicket, buildOwnerMail } from './contactResponder.mjs';

type ContactTicket = {
  ticketId: string;
  claimToken: string;
  message: string;
  allowOwnerHandoff: boolean;
};

const mailboxAddress = 'agent-7007d4d2-20eac2@inkboxmail.com';
const mailboxUrl = 'https://inkbox.ai/api/v1/mail/mailboxes/' + encodeURIComponent(mailboxAddress);
const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;

// A lease is private to this invocation. Only the visitor's separate read capability can retrieve the result.
async function completeNext(queue: Queue, sendOwnerMail: (ticket: ContactTicket) => Promise<boolean>) {
  const item = await queue('claim', {});
  if (item === null) return null;
  const { ticketId, claimToken, message, allowOwnerHandoff } = item;
  if (typeof ticketId !== 'string' || !uuid.test(ticketId) || typeof claimToken !== 'string' ||
      !/^[a-f0-9]{64}$/.test(claimToken) || typeof allowOwnerHandoff !== 'boolean' ||
      typeof message !== 'string' || !message.trim() || [...message].length > 2000) {
    throw new Error('Invalid contact lease');
  }
  const lease = { ticketId, claimToken };
  const answer = await answerTicket({ ...lease, message, allowOwnerHandoff }, {
    reserveHandoff: () => queue('reserveHandoff', lease),
    sendOwnerMail,
  });
  if ((await queue('complete', { ...lease, answer }))?.ok !== true) throw new Error('Contact completion deferred');
  return ticketId;
}

export async function processCloudContact(queue: Queue, targetId: string, sendOwnerMail: (ticket: ContactTicket) => Promise<boolean>) {
  // Prioritize older recoverable tickets within a bounded Cloudflare invocation.
  for (let i = 0; i < 3; i++) {
    const id = await completeNext(queue, sendOwnerMail);
    if (id === null || id === targetId) return;
  }
}

export async function sendContactToOwner(ticket: ContactTicket, apiKey: string, request: typeof fetch = fetch) {
  if (!apiKey || !ticket.allowOwnerHandoff) return false;
  const headers = { 'X-API-Key': apiKey, Accept: 'application/json' };
  const options = { cache: 'no-store', redirect: 'error' } as const;
  const box = await request(mailboxUrl, { ...options, headers, signal: AbortSignal.timeout(4000) });
  if (!box.ok) return false;
  const mailbox = await box.json();
  if (mailbox?.email_address !== mailboxAddress) return false;
  const mail = await buildOwnerMail(ticket, { signature: 'הבוט של נועם 🤖', mailbox });
  if (!mail) return false;
  const body = JSON.stringify({ recipients: { to: mail.to }, subject: mail.subject, body_text: mail.body_text });
  const sendHeaders = {
    ...headers, 'Content-Type': 'application/json', 'Idempotency-Key': mail.idempotency_key, Prefer: 'idempotency-replay',
  };
  // An ambiguous delivery can be retried with the same provider key and identical bytes.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await request(mailboxUrl + '/messages', {
        ...options, method: 'POST', headers: sendHeaders, body, signal: AbortSignal.timeout(3500),
      });
      if (response.ok) {
        const receipt = await response.json();
        return typeof receipt?.id === 'string' && uuid.test(receipt.id);
      }
      if (![502, 503, 504].includes(response.status)) return false;
    } catch {
      if (attempt === 1) return false;
    }
  }
  return false;
}
