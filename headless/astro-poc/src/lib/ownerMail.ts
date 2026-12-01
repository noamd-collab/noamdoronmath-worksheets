/**
 * The one way the site mails its owner: the site mailbox at the mail service
 * (Inkbox). The contact bot uses it for a question a visitor asked to pass on,
 * and the teachers' area for the notice that a subscription was cancelled.
 * Nothing here reads a secret: the caller hands the key in.
 */

/** The fields of one mail, as the mail service's SDK names them. */
export type OwnerMail = { to: string[]; subject: string; body_text: string; idempotency_key: string };

const mailboxAddress = 'agent-7007d4d2-20eac2@inkboxmail.com';
const mailboxUrl = 'https://inkbox.ai/api/v1/mail/mailboxes/' + encodeURIComponent(mailboxAddress);
const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;

/**
 * Send one mail and report whether the mail service accepted it. The mail is
 * built only after the mailbox answered as the expected one. An unreachable
 * mailbox throws; callers treat a throw as "not accepted". The same
 * idempotency key with the same bytes can be sent again later and is not a
 * second mail.
 */
export async function deliverOwnerMail(
  build: (mailbox: Record<string, unknown>) => Promise<OwnerMail | null> | OwnerMail | null,
  apiKey: string, request: typeof fetch = fetch,
): Promise<boolean> {
  if (!apiKey) return false;
  const headers = { 'X-API-Key': apiKey, Accept: 'application/json' };
  const options = { cache: 'no-store', redirect: 'error' } as const;
  const box = await request(mailboxUrl, { ...options, headers, signal: AbortSignal.timeout(4000) });
  if (!box.ok) return false;
  const mailbox = await box.json();
  if (mailbox?.email_address !== mailboxAddress) return false;
  const mail = await build(mailbox);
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
