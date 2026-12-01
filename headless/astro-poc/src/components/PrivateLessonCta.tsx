import { useId } from 'react';
import {
  PRIVATE_LESSON,
  PRIVATE_LESSON_BUTTON,
  PRIVATE_LESSON_HEADLINE,
  PRIVATE_LESSON_PAYMENT_NOTE,
  PRIVATE_LESSON_VALUE_BADGE,
  privateLessonAriaLabel,
  privateLessonOfferText,
} from '../lib/privateLesson';

/**
 * One private-lesson offer. Topic landings and catalog topic cards share it
 * so the checkout path, price and duration stay in privateLesson.ts. The card
 * links to the checkout page on this site, never straight to the payment page.
 */
export function PrivateLessonCta() {
  const headingId = useId();
  return (
    <aside className="private-lesson" aria-labelledby={headingId}>
      <p className="private-lesson__title" id={headingId}>
        {PRIVATE_LESSON_HEADLINE}
      </p>
      <p className="private-lesson__price">
        <span className="private-lesson__offer">{privateLessonOfferText()}</span>
        <span className="private-lesson__badge">{PRIVATE_LESSON_VALUE_BADGE}</span>
      </p>
      <a
        className="private-lesson__button"
        href={PRIVATE_LESSON.checkoutPath}
        aria-label={privateLessonAriaLabel()}
      >
        {PRIVATE_LESSON_BUTTON}
      </a>
      <p className="private-lesson__note">{PRIVATE_LESSON_PAYMENT_NOTE}</p>
    </aside>
  );
}
