import type { Queue } from './contactBot';
import { answerTicket, buildOwnerMail } from './contactResponder.mjs';
import { deliverOwnerMail } from './ownerMail';

type ContactTicket = {
  ticketId: string;
  claimToken: string;
  message: string;
  allowOwnerHandoff: boolean;
};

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

// The mailbox, the request shape and the retry live in ownerMail.ts, shared
// with the teachers' area. Only the consent rule and the mail text are here.
export async function sendContactToOwner(ticket: ContactTicket, apiKey: string, request: typeof fetch = fetch) {
  if (!apiKey || !ticket.allowOwnerHandoff) return false;
  return deliverOwnerMail(mailbox => buildOwnerMail(ticket, { signature: 'הבוט של נועם 🤖', mailbox }), apiKey, request);
}
