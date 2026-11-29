/**
 * Private-lesson offer. Change the Calendly URL, price, or duration here only.
 * The Calendly slug may move from the 30-minute event to a 60-minute event.
 */
export const PRIVATE_LESSON = {
  bookingUrl: 'https://calendly.com/noamd-noamdoronmath/30min',
  /** Shekels, VAT included. */
  priceIls: 180,
  /** Shown length of the lesson. Independent of the Calendly event slug. */
  durationLabel: 'שעה שלמה',
} as const;

export const PRIVATE_LESSON_HEADLINE =
  'לא מסתדרים? קבעו שיעור עם נועם בעלות שווה לכל כיס';

export const PRIVATE_LESSON_BUTTON = 'קבעו שיעור';

export const PRIVATE_LESSON_PAYMENT_NOTE =
  'התשלום בביט או בגרואו אחרי קביעת השיעור';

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

/** Names the action, the offer, and that the booking opens in a new tab. */
export function privateLessonAriaLabel(offer: typeof PRIVATE_LESSON = PRIVATE_LESSON): string {
  return `${PRIVATE_LESSON_BUTTON} עם נועם, ${offer.durationLabel}, ${offer.priceIls} שקלים כולל מע״מ. נפתח בלשונית חדשה.`;
}
