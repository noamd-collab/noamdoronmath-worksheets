/**
 * Grow merchant review: the site must publish the dealer identity, the age
 * limit, cancellation, delivery and warranty terms, and a checkout page with
 * the five customer fields and a terms checkbox that links to the terms.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import business from '../src/data/business.json';
import { loadSitePage } from '../src/lib/sitePages';
import { PRIVATE_LESSON } from '../src/lib/privateLesson';
import {
  PLANS, YEARLY_SAVING_LABEL, formatTeacherPrice, teacherOfferAt,
  buildPaymentRedirect,
  normalizePhone,
  validateCheckout,
} from '../src/lib/checkout';

function pageText(slug: string): string {
  const page = loadSitePage(slug);
  return page.blocks
    .map((block) => {
      if (block.type === 'ul' || block.type === 'ol') return block.items.map((i) => i.text).join('\n');
      return 'text' in block ? block.text : '';
    })
    .join('\n');
}

describe('Grow readiness — dealer identity', () => {
  it('publishes the business name, dealer number, address, phone and email', () => {
    assert.ok(business.name.length > 2, 'business name');
    assert.match(business.businessId, /^\d{9}$/, 'dealer number must be 9 digits');
    assert.ok(business.phone.replace(/\D/g, '').length >= 9, 'phone');
    assert.match(business.email, /^[^@\s]+@[^@\s]+\.[^@\s]+$/, 'email');
    assert.ok(
      business.address.trim().length > 5,
      'business.address is empty: Grow rejects a site without a dealer address, and a placeholder must never be published'
    );
  });

  it('renders the identity in the footer on every page', () => {
    const footer = readFileSync('src/components/SiteFooter.astro', 'utf8');
    assert.ok(footer.includes('data-business-identity'));
    assert.ok(footer.includes('business.businessId'));
    assert.ok(footer.includes('business.address'));
    assert.ok(footer.includes('business.phone'));
  });

  it('shows the address and phone in the terms and in the purchase terms', () => {
    for (const slug of ['terms', 'purchase-terms', 'delivery']) {
      const text = pageText(slug);
      assert.ok(text.includes(business.businessId), `${slug}: dealer number`);
      assert.ok(text.includes(business.phone), `${slug}: phone`);
      assert.ok(text.includes(business.address), `${slug}: address`);
    }
  });
});

describe('Grow readiness — required legal sections', () => {
  it('terms include age limit, cancellation, delivery and warranty', () => {
    const text = pageText('terms');
    for (const needle of [
      '18',
      'גיל הרשאה לרכישה',
      'ביטול עסקה והחזר',
      'מסירת השירות ואספקה',
      'אחריות',
      'מספר עוסק',
      '14 יום',
      '14 ימים ממועד קבלת הודעת הביטול',
      'לא מתחדש אוטומטית',
      // The monthly plan is a renewing standing order and must be stated as one.
      'הוראת קבע',
      'מתחדש אוטומטית כל חודש עד לביטול',
      'שלושה ימי עסקים',
      `${PLANS.monthly.price} ש״ח לחודש`,
      `${PLANS.yearly.price} ש״ח`,
    ]) {
      assert.ok(text.includes(needle), `terms missing: ${needle}`);
    }
  });

  it('the terms state the liability for damage from a purchased product or service', () => {
    // Grow's review item "אחריות המוצר": what the seller answers for when the
    // customer is harmed by using what was bought on the site.
    const html = readFileSync('src/data/site-pages/authoritative/terms-legal.html', 'utf8');
    for (const [slug, text] of [['terms', pageText('terms')], ['purchase-terms', pageText('purchase-terms')], ['terms-legal.html', html]]) {
      assert.ok(text.includes('אחריות למוצר ולשירות'), `${slug}: heading`);
      for (const needle of [
        'אחריות לנזקים משימוש במוצר או בשירות שנרכש באתר',
        'נזק עקיף, תוצאתי או מיוחד',
        'לנזק ישיר',
        'בהתאם לדין',
        'חוק הגנת הצרכן',
      ]) assert.ok(text.includes(needle), `${slug} missing: ${needle}`);
      // One rule per document: indirect damage is excluded once, with the same exception.
      assert.equal(text.split('נזק עקיף').length - 1, slug === 'purchase-terms' ? 1 : 2, `${slug}: indirect-damage sentences`);
      assert.equal(text.split('נזק עקיף').length - 1, text.split('ברשלנות חמורה').length - 1, `${slug}: every exclusion carries the gross-negligence exception`);
    }
  });

  it('the private lesson has its own terms: pay first, cancellation and refund, and no published price', () => {
    const purchase = loadSitePage('purchase-terms');
    const lesson = purchase.blocks.find((block) => block.type === 'h2' && block.id === 'private-lesson');
    assert.ok(lesson, 'the checkout consent links to /purchase-terms#private-lesson');
    const cancel = loadSitePage('cancellation').blocks.find((block) => block.type === 'h2' && block.id === 'private-lesson');
    assert.ok(cancel, 'the checkout consent links to /cancellation#private-lesson');
    const price = `${PRIVATE_LESSON.priceIls} ש״ח`;
    const legalHtml = readFileSync('src/data/site-pages/authoritative/terms-legal.html', 'utf8');
    for (const [slug, text] of [
      ['terms', pageText('terms')],
      ['purchase-terms', pageText('purchase-terms')],
      ['cancellation', pageText('cancellation')],
      ['terms-legal.html', legalHtml],
    ] as const) {
      assert.equal(text.includes(price), false, `${slug}: the lesson price stays on the payment page`);
    }
    for (const slug of ['terms', 'purchase-terms']) {
      assert.ok(pageText(slug).includes('משלמים מראש'), `${slug}: pay first`);
    }
    for (const slug of ['purchase-terms', 'cancellation']) {
      const text = pageText(slug);
      for (const needle of ['שעות לפני מועד השיעור', 'בתוך 14 יום ממועד ההזמנה אפשר לבטל שיעור', 'לפחות שני ימים שאינם ימי מנוחה לפני מועד השיעור', 'אחרי 14 יום ממועד ההזמנה אין החזר', 'החזר מלא בלי דמי ביטול', '14 ימים ממועד קבלת הודעת הביטול', 'חוק הגנת הצרכן']) {
        assert.ok(text.includes(needle), `${slug} missing: ${needle}`);
      }
    }
    assert.ok(pageText('delivery').includes('שיעור פרטי'), 'delivery: when the lesson is given');
    // One cancellation window, stated the same way on both pages.
    const windows = ['purchase-terms', 'cancellation'].map((slug) => pageText(slug).match(/עד (\d+) שעות לפני מועד השיעור/)?.[1]);
    assert.ok(windows[0] && windows[0] === windows[1], `one cancellation window: ${windows}`);
  });

  it('no legal page still sells a one-time purchase or denies the standing order', () => {
    const html = readFileSync('src/data/site-pages/authoritative/terms-legal.html', 'utf8');
    const pages = ['terms', 'purchase-terms', 'cancellation', 'delivery'].map((slug) => [slug, pageText(slug)]);
    for (const [slug, text] of [...pages, ['terms-legal.html', html]]) {
      for (const gone of ['18 ש״ח', '180 ש״ח', 'אין הוראת קבע', 'אין חיוב חוזר, ', 'חודשיים מתנה', 'ל־30 יום', 'איננו שומרים אמצעי תשלום']) {
        assert.ok(!text.includes(gone), `${slug} still says: ${gone}`);
      }
    }
    const purchase = pageText('purchase-terms');
    for (const needle of [
      `מסלול חודשי — ${PLANS.monthly.price} ש״ח לחודש, בהוראת קבע שמתחדשת אוטומטית כל חודש עד לביטול`,
      `מסלול שנתי — ${PLANS.yearly.price} ש״ח בתשלום אחד`,
      `${PLANS.monthly.price * 12 - PLANS.yearly.price} ש״ח`,
      'שלושה ימי עסקים',
      'זהה לכתובת שמסרת בתשלום',
    ]) assert.ok(purchase.includes(needle), `purchase-terms missing: ${needle}`);
  });

  it('refund examples follow the published formula and the current prices', () => {
    const agorot = (n: number) => (Math.round(n * 100) / 100).toFixed(2);
    const fee = (price: number) => Math.min(price * 0.05, 100);
    // After 14 days the used days of the yearly plan cost the regular monthly price.
    const monthlyYear = PLANS.monthly.price * 12;
    for (const slug of ['purchase-terms', 'cancellation']) {
      const text = pageText(slug);
      for (const used of [30, 100, 180, 270, 300]) {
        const refund = agorot(Math.max(0, PLANS.yearly.price - (used * monthlyYear) / PLANS.yearly.days));
        assert.ok(text.includes(`אחרי ${used} יום — ${refund} ש״ח`), `${slug}: yearly refund after ${used} days should be ${refund}`);
      }
      const zeroFrom = Math.ceil((PLANS.yearly.price * PLANS.yearly.days) / monthlyYear);
      assert.ok(text.includes(`מ־${zeroFrom} יום ואילך`), `${slug}: no yearly refund from day ${zeroFrom}`);
      // Inside the 14 days: the paid price, less the used part and the statutory fee.
      const inside = agorot(PLANS.yearly.price - (PLANS.yearly.price * 10) / PLANS.yearly.days - fee(PLANS.yearly.price));
      assert.ok(text.includes(`${inside} ש״ח`), `${slug}: yearly refund 10 days in should be ${inside}`);
      // Monthly plan: a paid month is not refunded. The one refund is the
      // statutory cancellation inside the first 14 days, for the unused part, less the fee.
      const used = 10;
      assert.ok(used < 14);
      assert.ok(text.includes(`${used} ימים אחרי התשלום`), `${slug}: the monthly example is inside the 14 days`);
      const monthly = agorot((PLANS.monthly.price * (PLANS.monthly.days - used)) / PLANS.monthly.days - fee(PLANS.monthly.price));
      assert.ok(text.includes(`${monthly} ש״ח`), `${slug}: monthly refund ${used} days after the first purchase should be ${monthly}`);
      assert.ok(text.includes('אחרי 14 יום אין החזר על חודש ששולם'), `${slug}: no refund for a paid month after the 14 days`);
      for (const gone of ['15 יום אחרי החיוב האחרון', '— 19.50 ש״ח, ולא יבוצעו חיובים נוספים', 'מזכה ב־19.50 ש״ח']) {
        assert.ok(!text.includes(gone), `${slug}: the old pro-rata monthly example is gone (${gone})`);
      }
      assert.ok(!text.includes('366.21'), `${slug}: the old yearly pro-rata example is gone`);
    }
  });

  it('a paid month is not refunded, except the statutory cancellation in the first 14 days', () => {
    const html = readFileSync('src/data/site-pages/authoritative/terms-legal.html', 'utf8');
    for (const [slug, text] of [['terms', pageText('terms')], ['purchase-terms', pageText('purchase-terms')], ['terms-legal.html', html]]) {
      for (const needle of [
        'בתוך 14 יום ממועד העסקה או ממועד קבלת מסמך פרטי העסקה, לפי המאוחר',
        'בניכוי החלק היחסי של תקופת השימוש ובניכוי דמי ביטול של 5% מהמחיר ששולם או 100 ש״ח, לפי הנמוך',
        'במסלול החודשי, אחרי 14 יום: הביטול עוצר את החידוש, הגישה נשארת עד סוף החודש ששולם, ועל חודש ששולם אין החזר',
        // The yearly plan: after 14 days the used days cost the regular monthly price.
        'ההחזר = הסכום ששולם − (ימי השימוש × 468 ÷ 365), ולא פחות מאפס',
      ]) assert.ok(text.includes(needle), `${slug} missing: ${needle}`);
      for (const gone of ['ההחזר היחסי מחושב על החודש האחרון ששולם', 'אין דמי ביטול על גישה לאזור המורים', 'המחיר ששולם × הימים שנותרו ÷ 365', '7 ימי עסקים']) {
        assert.ok(!text.includes(gone), `${slug} still says: ${gone}`);
      }
    }
    const cancellation = pageText('cancellation');
    for (const needle of [
      'אחרי 14 יום אין החזר על חודש ששולם',
      'חודש ששולם במסלול החודשי: אחרי 14 הימים הראשונים מהרכישה אין החזר על חודש ששולם',
      '14 הימים נספרים מהרכישה הראשונה; חיוב חודשי מתחדש אינו רכישה חדשה',
      'המדיניות הזו אינה גורעת מזכויות שהחוק מקנה',
      'הוראות החוק חלות גם אם נקבע בתנאים אחרת',
      'והרכישה כללה שיחה איתנו',
    ]) assert.ok(cancellation.includes(needle), `cancellation missing: ${needle}`);
    for (const gone of ['איננו גובים דמי ביטול כלל', 'איננו מחשבים מחדש', 'בתוך יום עסקים אחד', '7 ימי עסקים']) {
      assert.ok(!cancellation.includes(gone), `cancellation still says: ${gone}`);
    }
  });

  it('cancellation page explains how to cancel, the 14-day rule and the pro-rata formula', () => {
    const text = pageText('cancellation');
    for (const needle of ['איך מבטלים', '14 יום', 'החלק היחסי', 'דמי ביטול', '14 ימים ממועד קבלת הודעת הביטול', 'הוראת קבע', 'שלושה ימי עסקים', 'לא יבוצע חיוב נוסף']) {
      assert.ok(text.includes(needle), `cancellation missing: ${needle}`);
    }
  });

  it('the legal pages name the cancel button the teachers\' area really has, and say what it does', () => {
    const html = readFileSync('src/data/site-pages/authoritative/terms-legal.html', 'utf8');
    const page = readFileSync('src/pages/teachers/subscription.astro', 'utf8');
    // The button and the page exist under the names the legal text uses.
    assert.ok(page.includes('data-cancel-open aria-expanded="false" aria-controls="subscription-cancel-confirm">ביטול המנוי</button>'));
    assert.ok(readFileSync('src/lib/teacherSubscription.ts', 'utf8').includes("export const TEACHER_SUBSCRIPTION_TITLE = 'המנוי שלי';"));
    const does = 'הכפתור עוצר את החידוש של המסלול החודשי, והגישה נשארת עד סוף החודש ששולם; החזר כספי מבקשים';
    for (const [slug, text] of [['terms', pageText('terms')], ['terms-legal.html', html], ['cancellation', pageText('cancellation')]]) {
      assert.ok(!text.includes('„ביטול והחזר”'), `${slug} still promises a button that does not exist`);
      assert.equal(text.split('„ביטול המנוי”').length - 1, 1, `${slug}: the button, once`);
      assert.equal(text.split('„המנוי שלי”').length - 1, 1, `${slug}: the page it is on`);
      assert.equal(text.split(does).length - 1, 1, `${slug}: what the button does`);
    }
    assert.ok(pageText('terms').includes('בכפתור „ביטול המנוי” שבעמוד „המנוי שלי” באזור המורים.'));
    assert.ok(pageText('cancellation').includes('כפתור „ביטול המנוי” בעמוד „המנוי שלי” שבאזור המורים.'));
    // Every other way to cancel is still listed.
    for (const way of [`דוא״ל: ${business.email}`, `טלפון: ${business.phone}`, 'קישור „ביטול עסקה” בתחתית כל עמוד באתר', `דואר רשום: ${business.address}`]) {
      assert.ok(pageText('cancellation').includes(way), way);
    }
    // The privacy page says what the cancellation notice carries and through which mail service.
    const purchase = loadSitePage('privacy').blocks.find((block) => block.type === 'p' && block.text.startsWith('נאספים שם פרטי, שם משפחה, מספר טלפון'));
    assert.ok(purchase && purchase.type === 'p');
    assert.ok(purchase.text.endsWith('כשמבטלים מנוי בכפתור שבאזור המורים, נשמר מועד הביטול, והודעה על הביטול — כתובת הדוא״ל של החשבון, המסלול ומועד סיום הגישה — נשלחת לנועם באמצעות שירות הדוא״ל Inkbox.'));
    // Terms and privacy also reflect the switch to stored hints on 14 Dec.
    for (const slug of ['purchase-terms', 'cancellation']) {
      assert.ok(pageText(slug).includes('עודכן לאחרונה: 4 בדצמבר 2026'), slug);
    }
    for (const text of [html, pageText('terms'), pageText('privacy')]) {
      assert.ok(text.includes('עודכן לאחרונה: 14 בדצמבר 2026'));
      assert.match(text, /רמזים שמורים/);
      assert.doesNotMatch(text, /רמזי(?!ם)/);
    }
  });

  it('delivery page explains that the service is digital and when access opens', () => {
    const text = pageText('delivery');
    for (const needle of ['שירות דיגיטלי', '24 שעות', 'אין משלוח', 'מסמך מס']) {
      assert.ok(text.includes(needle), `delivery missing: ${needle}`);
    }
  });

  it('privacy covers payment data, Grow and the seven-year retention', () => {
    const text = pageText('privacy');
    for (const needle of ['Grow', 'רכישה בתשלום', '7 שנים', 'אינם נשמרים אצלנו']) {
      assert.ok(text.includes(needle), `privacy missing: ${needle}`);
    }
  });

  it('the new pages are registered, routed and linked from the footer', () => {
    const home = readFileSync('src/data/home-page.json', 'utf8');
    for (const slug of ['purchase-terms', 'cancellation', 'delivery']) {
      assert.ok(existsSync(`src/pages/${slug}.astro`), `${slug}.astro`);
      assert.ok(existsSync(`src/data/site-pages/${slug}.json`), `${slug}.json`);
      assert.ok(home.includes(`"/${slug}"`), `footer link /${slug}`);
      const page = loadSitePage(slug);
      assert.ok(page.title.length > 5);
      assert.ok(page.blocks.length > 3);
    }
  });

  it('no legal page ships an unresolved placeholder', () => {
    const placeholders = ['[[', 'TODO', 'XXX', 'PLACEHOLDER', 'תושלם', 'להשלים'];
    const html = readFileSync('src/data/site-pages/authoritative/terms-legal.html', 'utf8');
    for (const slug of ['terms', 'privacy', 'purchase-terms', 'cancellation', 'delivery']) {
      const raw = readFileSync(`src/data/site-pages/${slug}.json`, 'utf8');
      for (const token of placeholders) {
        assert.ok(!raw.includes(token), `${slug} contains ${token}`);
        assert.ok(!html.includes(token), `terms-legal.html contains ${token}`);
      }
    }
  });
});

describe('Grow readiness — checkout page', () => {
  const page = readFileSync('src/pages/payment.astro', 'utf8');

  it('is served from /payment, because a Wix page owns /checkout on the live domain', () => {
    assert.ok(existsSync('src/pages/payment.astro'), 'the payment page must live at src/pages/payment.astro');
    assert.ok(
      !existsSync('src/pages/checkout.astro'),
      'noamdoronmath.co.il answers /checkout with a Wix page, so the form must not live there'
    );
  });

  it('collects the five fields Grow requires', () => {
    for (const field of ['firstName', 'lastName', 'phone', 'country', 'email']) {
      assert.ok(page.includes(`name="${field}"`), `checkout missing field: ${field}`);
    }
    assert.ok(page.includes('טלפון (ללא קידומת)'), 'phone label must say without the prefix');
    assert.ok(page.includes('co-phone__prefix'), 'the leading zero is added by the page, not typed');
  });

  it('shows the form to a visitor: no part of it waits for sign-in', () => {
    // Grow's reviewer reads /payment without an account. The fields and the
    // consent sit outside any signed-in branch; only the e-mail input differs.
    const form = page.slice(page.indexOf('<form'), page.indexOf('</form>'));
    for (const field of ['firstName', 'lastName', 'phone', 'country', 'email', 'terms']) {
      assert.ok(form.includes(`name="${field}"`), `form missing field: ${field}`);
    }
    assert.ok(!/\{signedIn \? \(\s*<form/.test(page), 'the form is not rendered only for a signed-in teacher');
    assert.ok(!page.includes('co-signin'), 'the sign-in-only view is gone');
  });

  it('has a required terms checkbox that links to the terms and the cancellation policy', () => {
    assert.ok(page.includes('name="terms"'));
    assert.ok(page.includes('required'));
    assert.ok(page.includes('אני מאשר/ת את התקנון ותנאי הרכישה ואת מדיניות הביטול'), 'the consent names the terms (תקנון)');
    assert.ok(page.includes('href="/purchase-terms"'));
    assert.ok(page.includes('href="/cancellation"'));
    assert.ok(page.includes('href="/privacy"'));
    assert.ok(!page.includes('קראתי והבנתי'), 'do not use "I have read and understood"');
  });

  it('states the renewing monthly plan, the one-time yearly plan and takes prices from PLANS', () => {
    assert.ok(page.includes('לא מתחדש אוטומטית'), 'yearly: one payment, no renewal');
    assert.ok(page.includes('מתחדש אוטומטית כל חודש'), 'monthly: renews every month');
    assert.ok(page.includes('הוראת קבע'));
    assert.ok(page.includes('PLANS.monthly.price') && page.includes('offer.regular.yearly'), 'prices are read from PLANS and the dated offer');
    assert.ok(!/\b(18|180)\b/.test(page), 'the old one-time prices are gone');
    assert.ok(!page.includes('אין הוראת קבע') && !page.includes('ללא חיוב חוזר'));
    assert.ok(page.includes('data-plan-consent="monthly"') && page.includes('data-plan-consent="yearly"'),
      'the consent sentence states the terms of the chosen plan');
    assert.ok(page.includes('חשבון Google'), 'the buyer is told which e-mail opens the access');
    assert.ok(!page.includes('גישה מלאה'), 'the page lists what is included instead of promising everything');
    assert.ok(
      page.includes('הגישה כוללת את כלי המורים: בחירת שאלות מהמאגר, הרכבת דף עם תשובות, הדפסה, ייצוא ל־Word ויצירת דפים חדשים עם AI.') &&
      !page.includes('אינה חלק מהגישה'),
      'what the access includes, matching the approved checkout line');
    assert.ok(!page.includes('name="reminder"'), 'no reminder is promised: nothing on the site sends one');
    // The monthly plan says until when one charge covers and what a cancellation leaves in place.
    assert.ok(page.includes('כל חיוב מכסה חודש אחד: חיוב היום מכסה עד ${monthlyCoverageEnd(now)}.'));
    assert.ok(page.includes('אפשר לבטל בכל עת. החיובים הבאים נעצרים בתוך שלושה ימי עסקים ממסירת הודעת הביטול. הגישה נשמרת עד סוף החודש ששולם.'));
    // Only the owner stopping the standing order ends the charges, so the purchase page does not promise that.
    assert.ok(!page.includes('לא יהיה חיוב נוסף'));
    assert.ok(page.includes('Grow'));
  });

  it('the plans are what the Grow pages charge', () => {
    assert.deepEqual(PLANS.monthly, { id: 'monthly', days: 30, grantDays: 35, price: 39, label: 'חודשי', recurring: true });
    assert.deepEqual(PLANS.yearly, { id: 'yearly', days: 365, grantDays: 365, price: 390, label: 'שנתי', recurring: false });
    assert.equal(YEARLY_SAVING_LABEL, 'חיסכון של כ-16%');
    // The December launch offer ran until Noam cancelled it on 4 Dec 2026; from then 39 a month and 390 a year.
    assert.deepEqual(teacherOfferAt(Date.parse('2026-12-03T23:59:59+02:00')), { promotion: true, regular: { monthly: 39, yearly: 325 }, prices: { monthly: 27.3, yearly: 227.5 } });
    assert.deepEqual(teacherOfferAt(Date.parse('2026-12-04T00:00:00+02:00')), { promotion: false, regular: { monthly: 39, yearly: 390 }, prices: { monthly: 39, yearly: 390 } });
    assert.deepEqual(teacherOfferAt(Date.parse('2027-01-01T00:00:00+02:00')), { promotion: false, regular: { monthly: 39, yearly: 390 }, prices: { monthly: 39, yearly: 390 } });
    const migration = readFileSync('../../supabase/migrations/20261204010000_teacher_entitlements_yearly_390.sql', 'utf8')
      .replace(/\s+/g, ' ');
    for (const plan of Object.values(PLANS)) {
      const amounts = plan.id === 'yearly' ? [22750, 32500, plan.price * 100, 39900, 40000] : [2730, plan.price * 100];
      const expected = `p_plan = '${plan.id}' then expected_days := ${plan.grantDays}; allowed_amounts := array[${amounts.join(', ')}];`;
      assert.ok(migration.includes(expected), `the grant function must accept the supported ${plan.id} charges`);
    }
  });
});

describe('Grow readiness — checkout validation', () => {
  const valid = {
    plan: 'yearly',
    firstName: 'נועם',
    lastName: 'דורון',
    phone: '507746289',
    country: 'ישראל',
    email: 'noamd@noamdoronmath.co.il',
    terms: true,
  };

  it('accepts a phone without the prefix and stores it both ways', () => {
    const result = validateCheckout(valid);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.value.phoneNational, '507746289');
      assert.equal(result.value.phone, '0507746289');
      assert.equal(result.value.plan, 'yearly');
      assert.equal(PLANS.yearly.price, 390);
    }
  });

  it('accepts a phone typed with the leading zero', () => {
    const result = validateCheckout({ ...valid, phone: '050-774-6289' });
    assert.equal(result.ok, true);
  });

  it('rejects a short phone, a landline and a missing prefix', () => {
    assert.equal(normalizePhone('12345').ok, false);
    assert.equal(normalizePhone('02-1234567').ok, false);
    assert.equal(normalizePhone('').ok, false);
  });

  it('rejects a missing terms consent', () => {
    const result = validateCheckout({ ...valid, terms: false });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, 'TERMS_NOT_ACCEPTED');
  });

  it('rejects an invalid email and an unknown plan', () => {
    assert.equal(validateCheckout({ ...valid, email: 'noam@' }).ok, false);
    assert.equal(validateCheckout({ ...valid, plan: 'weekly' }).ok, false);
  });

  it('builds a Grow redirect only when the link is configured', () => {
    assert.equal(buildPaymentRedirect(validateCheckout(valid).ok ? (validateCheckout(valid) as any).value : null, {}), null);
    const url = buildPaymentRedirect(
      (validateCheckout(valid) as any).value,
      { GROW_PAYMENT_URL_YEARLY: 'https://pay.grow.business/example' }
    );
    assert.ok(url?.startsWith('https://pay.grow.business/example?'));
    assert.equal(new URL(url!).searchParams.get('sum'), formatTeacherPrice(teacherOfferAt().prices.yearly));
    assert.ok(url?.includes('phone=507746289'));
  });
});
