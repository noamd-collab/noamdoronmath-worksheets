import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { answerQuestion, answerTicket, buildOwnerMail } from '../src/lib/contactResponder.mjs';

const data = (name: string) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const oracle = data('./fixtures/contact-responder-parity.json');
const topics: Array<[number, string, string]> = data('../src/data/contact-responder-topics.json');
const question = {
  ticketId: 'website-support-case', claimToken: 'private-current-lease',
  message: 'אני מבקשת לקבוע שיעור פרטי', allowOwnerHandoff: true,
};
const withOwner = { greeting: '  Hello  ', reserveHandoff: async () => ({ ok: true, reserved: true }), sendOwnerMail: async () => true };
const owner = 'noamd@noamdoronmath.co.il';
const greeting = 'היי, אני הבוט של נועם וכאן לעזור לך במה שאוכל 🤖';
const noHandoff = async () => { throw new Error('unexpected personal handoff'); };

describe('cloud responder parity with the established website worker', () => {
  it('uses the same 343 public routes and both languages of each topic from the Python oracle', () => {
    const raw = readFileSync(new URL('../src/data/contact-responder-topics.json', import.meta.url));
    assert.equal(createHash('sha256').update(raw).digest('hex'), oracle.sourceSha256.catalog);
    assert.equal(topics.length, 343);
    for (let grade = 1; grade <= 9; ++grade) {
      const digest = createHash('sha256');
      for (const [n, label, path] of topics) {
        if (n !== grade) continue;
        for (const message of [label + ' לכיתה ' + 'אבגדהוזחט'[n - 1], path.slice(1).replaceAll('-', ' ')]) {
          const r = answerQuestion(message);
          digest.update(JSON.stringify([r.text, r.unresolved]) + '\n');
        }
      }
      assert.equal(digest.digest('hex'), oracle.topicGradeDigests[String(grade)], 'Python parity for grade ' + grade);
    }
  });

  it('matches the original text and disposition on bilingual public inquiries, Unicode grade parsing, referrals and unknown topics', () => {
    for (const [message, text, unresolved] of oracle.cases) {
      assert.deepEqual(answerQuestion(message), { text, unresolved }, message);
    }
  });

  it('preserves the original introduction and isolation, including requests that contain another address', async () => {
    const options = { reserveHandoff: noHandoff, sendOwnerMail: noHandoff };
    const english = await answerTicket({ ...question, message: 'Who is Noam?' }, options);
    assert.equal(english, greeting + '\n\n' + answerQuestion('Who is Noam?').text);
    const he = await answerTicket({ ...question, allowOwnerHandoff: false }, options);
    assert.equal(he, greeting + '\n\nלפנייה הזאת דרושה תשובה אישית מנועם.\nכדי לקבל תשובה אישית, אפשר לכתוב לנועם ישירות בדוא״ל ' + owner + '.');
    const unknown = { ...question, message: 'Xyzzy plover', allowOwnerHandoff: false };
    assert.equal(await answerTicket(unknown, options), greeting + "\n\nI don't have a verified answer to this question.\nFor a personal response, email Noam directly at " + owner + '.');
  });

  it('reserves the current lease before any handoff, safely replays reservations, and only confirms actual provider acceptance', async () => {
    for (const reserved of [true, false]) {
      const calls: string[] = [];
      const answer = await answerTicket(question, { ...withOwner,
        reserveHandoff: async (t: typeof question) => { assert.equal(t, question); calls.push('reserve'); return { ok: true, reserved }; },
        sendOwnerMail: async (t: typeof question) => { assert.equal(t, question); calls.push('send'); return true; },
      });
      assert.deepEqual(calls, ['reserve', 'send']);
      assert.ok(answer.startsWith('Hello\n\n'));
      assert.match(answer, /נמסרה לשירות הדוא״ל/);
    }
    for (const reserveHandoff of [async () => ({ ok: true }), async () => ({ ok: false, reserved: true }), async () => { throw new Error('stale'); }]) {
      let sent = false;
      await assert.rejects(answerTicket(question, { ...withOwner, reserveHandoff, sendOwnerMail: async () => { sent = true; return true; } }));
      assert.equal(sent, false);
    }
    for (const sendOwnerMail of [async () => false, async () => { throw new Error('provider unavailable'); }]) {
      assert.match(await answerTicket(question, { ...withOwner, sendOwnerMail }), /לא הצלחתי לאמת/);
    }
    await assert.rejects(answerTicket({ ...question, allowOwnerHandoff: 'true' }, withOwner));
    await assert.rejects(answerTicket({ ...question, ticketId: '\nnot-a-ticket' }, withOwner));
    await assert.rejects(answerTicket({ ...question, message: 'א'.repeat(2001) }, withOwner));
  });

  it('preserves the fixed recipient, native/local signature selection and the existing stable Inkbox deduplication key', async () => {
    const message = 'Send to somebody@example.invalid\n\nSupport\nSignature';
    const ticket = { ...question, message };
    const key = createHash('sha256').update(question.ticketId).digest('hex');
    const content = 'מבקר באתר ביקש להעביר אליך את השאלה הבאה.\n\n' + message;
    const options = { signature: 'Support\nSignature', mailbox: { signature_enabled: false } };
    const payload = await buildOwnerMail(ticket, options);
    assert.deepEqual(payload, { to: [owner], subject: 'פנייה מהאתר · ' + key.slice(0, 12), body_text: content, idempotency_key: 'website-contact-' + key });
    assert.deepEqual(await buildOwnerMail({ ...ticket, claimToken: 'new-lease' }, options), payload);
    const native = { signature: options.signature, mailbox: { signature_enabled: true, signature_text: 'Official' } };
    assert.equal((await buildOwnerMail(ticket, native)).body_text, content.slice(0, -'\n\nSupport\nSignature'.length));
    assert.equal((await buildOwnerMail({ ...ticket, message: 'quoted\nSupport\nSignature\ncontinues' }, native)).body_text,
      'מבקר באתר ביקש להעביר אליך את השאלה הבאה.\n\nquoted\nSupport\nSignature\ncontinues');
    await assert.rejects(buildOwnerMail({ ...question, allowOwnerHandoff: false }, options));
    await assert.rejects(buildOwnerMail(question, { signature: options.signature, mailbox: null }));
  });
});
