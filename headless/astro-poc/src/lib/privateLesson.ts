/**
 * Private-lesson offer. Change the payment URL, price, or duration here only.
 * People pay first and choose the lesson time after the payment.
 */
export const PRIVATE_LESSON = {
  paymentUrl: 'https://pay.grow.link/MTA5MzAw~bffc76f350cb0213e9c97b53a04e493b-NDM3NzM1OQ',
  /** Shekels per full hour, VAT included. */
  priceIls: 250,
  /** Shown length of the lesson. */
  durationLabel: 'שעה שלמה',
} as const;

export const PRIVATE_LESSON_HEADLINE =
  'לא מסתדרים? קבעו שיעור עם נועם בעלות שווה לכל כיס';

export const PRIVATE_LESSON_BUTTON = 'לתשלום וקביעת שיעור';

export const PRIVATE_LESSON_PAYMENT_NOTE = 'משלמים, ואז קובעים מועד לשיעור';

export const PRIVATE_LESSON_VALUE_BADGE = 'מחיר שווה לכל כיס';

type Offer = Pick<typeof PRIVATE_LESSON, 'durationLabel' | 'priceIls'>;

/** Duration and price, before the value badge. */
export function privateLessonOfferText(offer: Offer = PRIVATE_LESSON): string {
  return `${offer.durationLabel} · ${offer.priceIls} ₪ כולל מע״מ`;
}

/** Full price line, including the highlighted badge phrase. */
export function privateLessonPriceLine(offer: Offer = PRIVATE_LESSON): string {
  return `${privateLessonOfferText(offer)} · ${PRIVATE_LESSON_VALUE_BADGE}`;
}

/** Names the action, the offer, and that the payment page opens in a new tab. */
export function privateLessonAriaLabel(offer: typeof PRIVATE_LESSON = PRIVATE_LESSON): string {
  return `${PRIVATE_LESSON_BUTTON} עם נועם, ${offer.durationLabel}, ${offer.priceIls} שקלים כולל מע״מ. נפתח בלשונית חדשה.`;
}
