/**
 * Private-lesson CTA: one config, on every topic card and every topic landing.
 * People pay first. The card links to the checkout page on this site, and only
 * that page (customer details, terms consent) sends the customer on to the
 * payment page, as Grow's site review requires.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PrivateLessonCta } from '../src/components/PrivateLessonCta.tsx';
import { validateCustomer } from '../src/lib/customerDetails.ts';
import { privateLessonPaymentUrl } from '../src/lib/privateLessonPayment.ts';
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

const RETIRED_PAYMENT_URL =
  'https://pay.grow.link/MTA5MzAw~bffc76f350cb0213e9c97b53a04e493b-NDM3NzM1OQ';
const CHECKOUT_PATH = '/private-lesson';
const ARIA_LABEL = 'לתשלום וקביעת שיעור עם נועם, שעה שלמה.';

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
  it('keeps one checkout path and duration, and the price text for the checkout page only', () => {
    assert.equal(PRIVATE_LESSON.checkoutPath, CHECKOUT_PATH);
    assert.equal(PRIVATE_LESSON.priceIls, 200);
    assert.equal(PRIVATE_LESSON.durationLabel, 'שעה שלמה');
    assert.equal(privateLessonOfferText(), 'שעה שלמה · 200 ₪ כולל מע״מ');
    assert.equal(
      privateLessonPriceLine(),
      'שעה שלמה · 200 ₪ כולל מע״מ · מחיר שווה לכל כיס',
    );
    const source = readFileSync(join(root, 'src/lib/privateLesson.ts'), 'utf8');
    assert.ok(!source.includes('pay.grow.link'));
    assert.equal(source.split(String(PRIVATE_LESSON.priceIls)).length - 1, 1);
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
    assert.equal(privateLessonAriaLabel().includes('200'), false);
    assert.equal(privateLessonAriaLabel().includes('מע״מ'), false);
  });

  it('renders the offer once, with a same-tab link to the checkout page on this site', () => {
    const html = renderToStaticMarkup(createElement(PrivateLessonCta));
    assert.equal(html.split(PRIVATE_LESSON_HEADLINE).length - 1, 1);
    assert.equal(html.includes(privateLessonOfferText()), false, 'the card does not state the price');
    assert.equal(html.includes('200'), false);
    assert.ok(html.includes(PRIVATE_LESSON_VALUE_BADGE));
    assert.ok(html.includes('private-lesson__badge'));
    assert.ok(html.includes(PRIVATE_LESSON_PAYMENT_NOTE));
    assert.match(
      html,
      new RegExp(
        `<a class="private-lesson__button" href="${escapeRegExp(CHECKOUT_PATH)}" aria-label="${escapeRegExp(privateLessonAriaLabel())}">${escapeRegExp(PRIVATE_LESSON_BUTTON)}</a>`,
      ),
    );

    const link = renderedLink(html);
    assert.equal(link.href, CHECKOUT_PATH);
    assert.equal(link.target, undefined, 'the checkout page opens in the same tab');
    assert.equal(link['aria-label'], ARIA_LABEL);

    // The card never links straight to the payment page, or displays a price.
    assert.equal(html.includes('http'), false);
    assert.equal(html.includes('pay.grow.link'), false);
    assert.doesNotMatch(html, /(?:180|200|250)(?:\s)*(?:₪|שקלים)/);
    assert.ok(!/calendly/i.test(html));
  });

  it('is mounted on topic landings and on catalog topic cards', () => {
    const topic = readFileSync(join(root, 'src/components/TopicPage.astro'), 'utf8');
    const landing = readFileSync(join(root, 'src/components/PrivateLessonCta.astro'), 'utf8');
    const catalog = readFileSync(join(root, 'src/components/WorksheetsClient.tsx'), 'utf8');
    assert.ok(topic.includes('PrivateLessonCta'));
    assert.equal(topic.split('<PrivateLessonCta />').length - 1, 1);
    assert.equal(catalog.split('<PrivateLessonCta />').length - 1, 1);
    assert.ok(landing.includes('href={PRIVATE_LESSON.checkoutPath}'));
    assert.ok(!landing.includes('paymentUrl'), 'the landing card does not link to the payment page');
    assert.ok(!landing.includes('target="_blank"'));
    assert.ok(!landing.includes('http'));
    assert.ok(landing.includes('private-lesson__badge'));
  });

  it('only the checkout page reads the dedicated server setting', () => {
    const users = filesUnder(join(root, 'src')).filter((file) =>
      readFileSync(join(root, file), 'latin1').includes('GROW_PAYMENT_URL_PRIVATE_LESSON_200'),
    );
    assert.deepEqual(users, ['src/pages/private-lesson.astro']);
  });

  it('opens only the configured new Grow payment page and refuses the retired link', () => {
    const fixture = 'https://pay.grow.link/fixture-only';
    assert.equal(privateLessonPaymentUrl(fixture), fixture);
    for (const invalid of [undefined, '', RETIRED_PAYMENT_URL, RETIRED_PAYMENT_URL + '/',
      RETIRED_PAYMENT_URL + '?amount=200', 'https://example.test/fixture-only',
      'https://pay.grow.link.example.test/fixture-only', 'http://pay.grow.link/fixture-only']) {
      assert.equal(privateLessonPaymentUrl(invalid), null);
    }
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

describe('private lesson checkout page', () => {
  const page = readFileSync(join(root, 'src/pages/private-lesson.astro'), 'utf8');

  it('is served from the path the card links to', () => {
    assert.equal(CHECKOUT_PATH, '/private-lesson');
    assert.ok(page.includes('export const prerender = false'));
    assert.ok(page.includes('href="/checkout.css"'));
  });

  it('collects the five customer fields Grow requires, before the payment page', () => {
    for (const field of ['firstName', 'lastName', 'phone', 'country', 'email']) {
      assert.equal(page.split(`name="${field}"`).length - 1, 1, `one ${field} field`);
    }
    assert.ok(page.includes('טלפון (ללא קידומת)'), 'phone label must say without the prefix');
    assert.ok(page.includes('co-phone__prefix'), 'the leading zero is added by the page, not typed');
    assert.ok(!/name="email"[^>]*readonly/.test(page), 'the customer types the e-mail');
  });

  it('has a required terms checkbox that links to the terms and the cancellation policy', () => {
    assert.match(page, /<input type="checkbox" name="terms" value="1" required/);
    assert.ok(page.includes('אני מאשר/ת את התקנון ותנאי הרכישה ואת מדיניות הביטול'));
    for (const href of ['/purchase-terms#private-lesson', '/cancellation#private-lesson', '/terms', '/privacy']) {
      assert.ok(page.includes(`href="${href}"`), `consent links to ${href}`);
    }
    assert.ok(!page.includes('קראתי והבנתי'), 'do not use "I have read and understood"');
  });

  it('states the offer from the one config and never hard-codes the price or the payment address', () => {
    assert.ok(page.includes('PRIVATE_LESSON.priceIls'));
    assert.ok(page.includes('privateLessonOfferText()'));
    assert.ok(page.includes('data-payment-url={paymentUrl}'));
    assert.ok(page.includes('privateLessonPaymentUrl(GROW_PAYMENT_URL_PRIVATE_LESSON_200)'));
    // While ordering is closed the form is shown with its consent and terms,
    // and the button checks them, but the page has no payment address.
    assert.ok(!page.includes('{paymentUrl && ('), 'the customer form is always on the page');
    assert.ok(!page.includes('disabled={!paymentUrl}'), 'the button can be pressed to check the form');
    const script = page.slice(page.indexOf('<script>'));
    assert.ok(script.indexOf('if (!result.ok)') < script.indexOf('if (!paymentUrl)'), 'the details and consent are checked before the closed notice');
    assert.ok(!page.includes('pay.grow.link'));
    assert.ok(!/calendly/i.test(page));
    assert.ok(page.includes('Grow'));
  });

  it('moves on to the payment page only after the details and the consent pass, and adds nothing to its address', () => {
    assert.ok(page.includes("import { validateCustomer } from '../lib/customerDetails'"));
    const script = page.slice(page.indexOf('<script>'));
    const validated = script.indexOf('if (!result.ok)');
    const handoff = script.indexOf('window.location.assign(paymentUrl)');
    assert.ok(validated > 0 && handoff > validated, 'the handoff comes after the validation');
    assert.equal(script.split('window.location').length - 1, 1, 'one way out of the page');
    // No customer detail is appended to the payment address or sent anywhere.
    assert.ok(!/searchParams|\?\$\{|fetch\(|sendBeacon|localStorage|sessionStorage/.test(script));
    // Without the script a submit must not turn the details into a query string
    // of this page: method="dialog" outside a dialog submits nothing.
    assert.match(page, /<form class="co-form" method="dialog" novalidate data-lesson-form /);
    assert.equal(page.split('<form').length - 1, 1);
    assert.ok(!page.includes('action='), 'the form posts nowhere');
    assert.ok(page.includes('<noscript>'));
  });

  it('accepts complete details and refuses each missing one', () => {
    const good = {
      firstName: 'דנה',
      lastName: 'לוי',
      phone: '52-123-4567',
      country: 'ישראל',
      email: 'dana@example.test',
      terms: true,
    };
    const ok = validateCustomer(good);
    assert.equal(ok.ok, true);
    if (ok.ok) {
      assert.equal(ok.value.phone, '0521234567');
      assert.equal(ok.value.phoneNational, '521234567');
    }
    const refusals: Array<[Record<string, unknown>, string]> = [
      [{ firstName: ' ' }, 'INVALID_FIRST_NAME'],
      [{ lastName: 'ל' }, 'INVALID_LAST_NAME'],
      [{ phone: '03-1234567' }, 'INVALID_PHONE'],
      [{ country: '' }, 'INVALID_COUNTRY'],
      [{ email: 'dana@example' }, 'INVALID_EMAIL'],
      [{ terms: false }, 'TERMS_NOT_ACCEPTED'],
      [{ terms: 'true' }, 'TERMS_NOT_ACCEPTED'],
    ];
    for (const [change, code] of refusals) {
      const result = validateCustomer({ ...good, ...change });
      assert.equal(result.ok, false, code);
      if (!result.ok) assert.equal(result.code, code);
    }
  });
});
