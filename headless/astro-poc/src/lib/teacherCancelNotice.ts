/**
 * The notice the owner gets when a teacher cancels the monthly plan on the
 * site. Grow has no cancellation interface for the site, so the standing
 * order is stopped by the owner by hand; this mail is how the owner learns
 * that it has to be.
 *
 * It goes through the same mailbox the contact bot uses (ownerMail.ts). The
 * mail key never reaches a route: middleware makes the sender below and puts
 * only that function on locals.
 */
import business from '../data/business.json';
import { PLANS } from './checkout';
import { deliverOwnerMail, type OwnerMail } from './ownerMail';
import { formatSubscriptionDate } from './teacherSubscription';

export type TeacherCancelNotice = {
  /** The Google account the access belongs to. It appears in the mail body and nowhere else. */
  email: string;
  /** ISO time the access ends. */
  paidUntil: string;
  /** ISO time the database recorded the cancellation. */
  cancelRequestedAt: string;
};

/** Resolves true only when the mail service accepted the mail. Never throws. */
export type TeacherCancelNoticeSender = (notice: TeacherCancelNotice) => Promise<boolean>;

/**
 * The mail for one cancellation. The same cancellation always gives the same
 * bytes and the same idempotency key, so a later retry is not a second mail.
 * Null when the notice is not one that can be mailed as it stands.
 */
export async function buildTeacherCancelMail(notice: TeacherCancelNotice): Promise<OwnerMail | null> {
  const until = Date.parse(notice.paidUntil);
  const requested = Date.parse(notice.cancelRequestedAt);
  // One address on one line: nothing in it may start a new line of the mail.
  if (typeof notice.email !== 'string' || notice.email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(notice.email) ||
      !Number.isFinite(until) || !Number.isFinite(requested)) return null;
  const body = [
    'מורה ביטל/ה את המנוי החודשי לאזור המורים.',
    '',
    `חשבון: ${notice.email}`,
    `מסלול: ${PLANS.monthly.label}, ${PLANS.monthly.price} ש״ח לחודש`,
    `הביטול נרשם: ${formatSubscriptionDate(requested)}`,
    `הגישה נשארת עד: ${formatSubscriptionDate(until)}`,
    '',
    'צריך לעצור ב־Grow את הוראת הקבע של החשבון הזה, כדי שלא יהיה חיוב נוסף.',
  ].join('\n');
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body));
  const digest = Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
  return {
    to: [business.email],
    subject: 'ביטול מנוי חודשי באזור המורים · ' + digest.slice(0, 12),
    body_text: body,
    idempotency_key: 'teacher-cancel-' + digest,
  };
}

/** The sender middleware hands to routes, or null while the mail key is not saved. */
export function createTeacherCancelNoticeSender(apiKey: string, request: typeof fetch = fetch): TeacherCancelNoticeSender | null {
  const key = typeof apiKey === 'string' ? apiKey.trim() : '';
  if (!key) return null;
  return async (notice) => {
    try {
      return await deliverOwnerMail(() => buildTeacherCancelMail(notice), key, request) === true;
    } catch {
      return false;
    }
  };
}
