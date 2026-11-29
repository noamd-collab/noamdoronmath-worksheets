/**
 * Private-lesson CTA: one config, on every topic card and every topic landing.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PrivateLessonCta } from '../src/components/PrivateLessonCta.tsx';
import {
  PRIVATE_LESSON,
  PRIVATE_LESSON_BUTTON,
  PRIVATE_LESSON_HEADLINE,
  PRIVATE_LESSON_PAYMENT_NOTE,
  PRIVATE_LESSON_VALUE_BADGE,
  privateLessonAriaLabel,
  privateLessonPriceLine,
} from '../src/lib/privateLesson.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('private lesson offer', () => {
  it('keeps the booking URL, price and duration in one config', () => {
    assert.equal(PRIVATE_LESSON.bookingUrl, 'https://calendly.com/noamd-noamdoronmath/shiur');
    assert.equal(PRIVATE_LESSON.priceIls, 180);
    assert.equal(PRIVATE_LESSON.durationLabel, 'שעה שלמה');
    assert.equal(
      privateLessonPriceLine(),
      'שעה שלמה · 180 ₪ כולל מע״מ · מחיר שווה לכל כיס',
    );
    const source = readFileSync(join(root, 'src/lib/privateLesson.ts'), 'utf8');
    assert.equal(source.split('calendly.com').length - 1, 1);
    assert.equal(source.split('180').length - 1, 1);
  });

  it('renders the offer once, with a new-tab booking link', () => {
    const html = renderToStaticMarkup(createElement(PrivateLessonCta));
    assert.equal(html.split(PRIVATE_LESSON_HEADLINE).length - 1, 1);
    assert.ok(html.includes(PRIVATE_LESSON_VALUE_BADGE));
    assert.ok(html.includes('private-lesson__badge'));
    assert.ok(html.includes(PRIVATE_LESSON_PAYMENT_NOTE));
    assert.match(
      html,
      new RegExp(
        `<a class="private-lesson__button" href="${PRIVATE_LESSON.bookingUrl}" target="_blank" rel="noopener" aria-label="${privateLessonAriaLabel()}">${PRIVATE_LESSON_BUTTON}</a>`,
      ),
    );
    assert.equal(html.split('calendly.com').length - 1, 1);
  });

  it('is mounted on topic landings and on catalog topic cards', () => {
    const topic = readFileSync(join(root, 'src/components/TopicPage.astro'), 'utf8');
    const landing = readFileSync(join(root, 'src/components/PrivateLessonCta.astro'), 'utf8');
    const catalog = readFileSync(join(root, 'src/components/WorksheetsClient.tsx'), 'utf8');
    assert.ok(topic.includes('PrivateLessonCta'));
    assert.equal(topic.split('<PrivateLessonCta />').length - 1, 1);
    assert.equal(catalog.split('<PrivateLessonCta />').length - 1, 1);
    assert.match(landing, /target="_blank"/);
    assert.match(landing, /rel="noopener"/);
    assert.ok(landing.includes('PRIVATE_LESSON.bookingUrl'));
    assert.ok(landing.includes('private-lesson__badge'));
  });
});
