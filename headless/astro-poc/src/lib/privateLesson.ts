/**
 * Private-lesson offer. The amount is shown only on the checkout page.
 * Topic cards keep the heading, the value badge, the button and the note,
 * and do not state the price. People pay first and choose the lesson time
 * after the payment.
 *
 * The offer card links to the checkout page on this site. Only that page
 * sends the customer on to the payment page, after the customer details are
 * filled in and the terms are accepted.
 */
export const PRIVATE_LESSON = {
  /** The checkout page on this site: details, terms consent, then payment. */
  checkoutPath: '/private-lesson',
  /** Shekels per full hour, VAT included. */
  priceIls: 200,
  /** Shown length of the lesson. */
  durationLabel: 'שעה שלמה',
} as const;

export const PRIVATE_LESSON_HEADLINE =
  'לא מסתדרים? קבעו שיעור עם נועם בעלות שווה לכל כיס';

export const PRIVATE_LESSON_BUTTON = 'לתשלום וקביעת שיעור';

export const PRIVATE_LESSON_PAYMENT_NOTE = 'משלמים, ואז קובעים מועד לשיעור';

export const PRIVATE_LESSON_VALUE_BADGE = 'מחיר שווה לכל כיס';

type Offer = Pick<typeof PRIVATE_LESSON, 'durationLabel' | 'priceIls'>;

/** Duration and price. Render this only on the checkout page. */
export function privateLessonOfferText(offer: Offer = PRIVATE_LESSON): string {
  return `${offer.durationLabel} · ${offer.priceIls} ₪ כולל מע״מ`;
}

/** Checkout price line, including the highlighted badge phrase. Not for topic cards. */
export function privateLessonPriceLine(offer: Offer = PRIVATE_LESSON): string {
  return `${privateLessonOfferText(offer)} · ${PRIVATE_LESSON_VALUE_BADGE}`;
}

/** Names the action. The amount stays off this label; the checkout page states it. */
export function privateLessonAriaLabel(
  offer: Pick<typeof PRIVATE_LESSON, 'durationLabel'> = PRIVATE_LESSON,
): string {
  return `${PRIVATE_LESSON_BUTTON} עם נועם, ${offer.durationLabel}.`;
}
