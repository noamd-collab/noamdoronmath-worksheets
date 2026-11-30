/**
 * Private-lesson CTA: one config, on every topic card and every topic landing.
 * People pay first, so the card links to the payment page only.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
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
  privateLessonOfferText,
  privateLessonPriceLine,
} from '../src/lib/privateLesson.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const PAYMENT_URL =
  'https://pay.grow.link/MTA5MzAw~bffc76f350cb0213e9c97b53a04e493b-NDM3NzM1OQ';
const ARIA_LABEL =
  'לתשלום וקביעת שיעור עם נועם, שעה שלמה, 250 שקלים כולל מע״מ. נפתח בלשונית חדשה.';

/** Literal text for use inside a RegExp. */
function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Every file under a directory, as paths relative to the package root. */
function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return filesUnder(path);
    return entry.isFile() ? [relative(root, path)] : [];
  });
}

/** Attributes of the one link the rendered card holds. */
function renderedLink(html: string): Record<string, string> {
  const tags = html.match(/<a\b[^>]*>/g) ?? [];
  assert.equal(tags.length, 1, 'the card holds exactly one link');
  return Object.fromEntries(
    [...tags[0].matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]),
  );
}

describe('private lesson offer', () => {
  it('keeps the payment URL, price and duration in one config', () => {
    assert.equal(PRIVATE_LESSON.paymentUrl, PAYMENT_URL);
    assert.equal(PRIVATE_LESSON.priceIls, 250);
    assert.equal(PRIVATE_LESSON.durationLabel, 'שעה שלמה');
    assert.equal(privateLessonOfferText(), 'שעה שלמה · 250 ₪ כולל מע״מ');
    assert.equal(
      privateLessonPriceLine(),
      'שעה שלמה · 250 ₪ כולל מע״מ · מחיר שווה לכל כיס',
    );
    const source = readFileSync(join(root, 'src/lib/privateLesson.ts'), 'utf8');
    assert.equal(source.split('https://').length - 1, 1);
    assert.equal(source.split('pay.grow.link').length - 1, 1);
    assert.equal(source.split('250').length - 1, 1);
    assert.ok(!source.includes('180'));
  });

  it('uses the exact Hebrew wording', () => {
    assert.equal(
      PRIVATE_LESSON_HEADLINE,
      'לא מסתדרים? קבעו שיעור עם נועם בעלות שווה לכל כיס',
    );
    assert.equal(PRIVATE_LESSON_VALUE_BADGE, 'מחיר שווה לכל כיס');
    assert.equal(PRIVATE_LESSON_BUTTON, 'לתשלום וקביעת שיעור');
    assert.equal(PRIVATE_LESSON_PAYMENT_NOTE, 'משלמים, ואז קובעים מועד לשיעור');
    assert.equal(privateLessonAriaLabel(), ARIA_LABEL);
    // מע״מ is written with gershayim (U+05F4), never an ASCII quote.
    assert.ok(privateLessonOfferText().includes('מע״מ'));
    assert.ok(privateLessonAriaLabel().includes('מע״מ'));
  });

  it('renders the offer once, with a new-tab link to the payment page', () => {
    const html = renderToStaticMarkup(createElement(PrivateLessonCta));
    assert.equal(html.split(PRIVATE_LESSON_HEADLINE).length - 1, 1);
    assert.ok(html.includes(privateLessonOfferText()));
    assert.ok(html.includes(PRIVATE_LESSON_VALUE_BADGE));
    assert.ok(html.includes('private-lesson__badge'));
    assert.ok(html.includes(PRIVATE_LESSON_PAYMENT_NOTE));
    assert.match(
      html,
      new RegExp(
        `<a class="private-lesson__button" href="${escapeRegExp(PRIVATE_LESSON.paymentUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeRegExp(privateLessonAriaLabel())}">${escapeRegExp(PRIVATE_LESSON_BUTTON)}</a>`,
      ),
    );

    const link = renderedLink(html);
    assert.equal(link.href, PAYMENT_URL);
    assert.equal(new URL(link.href).protocol, 'https:');
    assert.equal(new URL(link.href).host, 'pay.grow.link');
    assert.equal(link.target, '_blank');
    const rel = link.rel.split(/\s+/);
    assert.ok(rel.includes('noreferrer'));
    assert.ok(rel.includes('noopener'));
    assert.equal(link['aria-label'], ARIA_LABEL);

    // The payment page is the only address on the card, and the price is 250.
    assert.equal(html.split('http').length - 1, 1);
    assert.ok(!html.includes('180'));
    assert.ok(!/calendly/i.test(html));
  });

  it('is mounted on topic landings and on catalog topic cards', () => {
    const topic = readFileSync(join(root, 'src/components/TopicPage.astro'), 'utf8');
    const landing = readFileSync(join(root, 'src/components/PrivateLessonCta.astro'), 'utf8');
    const catalog = readFileSync(join(root, 'src/components/WorksheetsClient.tsx'), 'utf8');
    assert.ok(topic.includes('PrivateLessonCta'));
    assert.equal(topic.split('<PrivateLessonCta />').length - 1, 1);
    assert.equal(catalog.split('<PrivateLessonCta />').length - 1, 1);
    assert.match(landing, /target="_blank"/);
    assert.match(landing, /rel="noopener noreferrer"/);
    assert.ok(landing.includes('href={PRIVATE_LESSON.paymentUrl}'));
    assert.ok(!landing.includes('http'));
    assert.ok(landing.includes('private-lesson__badge'));
  });

  it('keeps the booking address out of the site source', () => {
    const files = filesUnder(join(root, 'src'));
    assert.ok(files.length > 100, 'the source tree was read');
    const hits = files.filter(
      (file) =>
        /calendly/i.test(file) || /calendly/i.test(readFileSync(join(root, file), 'latin1')),
    );
    assert.deepEqual(hits, []);
  });
});
