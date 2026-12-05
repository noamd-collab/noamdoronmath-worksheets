/**
 * /payment and the offer on /teachers, rendered through their real server
 * branches. Only four things are substituted: the site shell, the Google
 * identity (one of the results requireGoogleTeacher can return), the paid
 * period the database reports for that identity, and the trial lookup.
 * Nothing here contacts Auth, Grow or a database.
 *
 * The harness follows tests/teacher-generation-page.test.ts and adds nested
 * .astro imports, because both pages render a component.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { transform as compileAstro } from '@astrojs/compiler';
import { build } from 'esbuild';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { parseHTML } from 'linkedom';
import { PLANS, YEARLY_SAVING_LABEL, formatTeacherPrice, teacherOfferAt } from '../src/lib/checkout';
import { TEACHER_FAQ } from '../src/lib/teacherLandingContent';
import { PAYMENT_TEST_OWNER_EMAIL } from '../src/lib/paymentAccess';
import { monthlyCoverageEnd } from '../src/lib/teacherSubscription';
import business from '../src/data/business.json';

const require = createRequire(import.meta.url);
// resolvePath is async here: the compiler awaits it for the page's own <script>.
// compact: true is what the production build does (Astro's compressHTML is on by
// default). It drops whitespace the uncompacted compile keeps.
const compileOptions = { internalURL: 'astro/compiler-runtime', resultScopedSlot: true,
  renderScript: true, compact: true, resolvePath: async (specifier: string) => specifier };

async function compilePage(relative: string) {
  const file = fileURLToPath(new URL(relative, import.meta.url));
  const compiled = await compileAstro(readFileSync(file, 'utf8'), { ...compileOptions, filename: file });
  // The shell prints the props a page passes, so the noindex choice is visible.
  const shell = await compileAstro(
    `<!doctype html><html lang="he" dir="rtl"><head><title>{Astro.props.title}</title><meta name="description" content={Astro.props.description} />{Astro.props.noindex && <meta name="robots" content="noindex, nofollow">}</head><body><slot /></body></html>`,
    compileOptions
  );
  const bundled = await build({
    stdin: { contents: compiled.code, loader: 'ts', resolveDir: dirname(file) },
    bundle: true, write: false, format: 'esm', platform: 'node',
    plugins: [{ name: 'payment-page-test', setup(builder) {
      // Local renderer has no Wix runtime binding for the optional demonstration video.
      builder.onResolve({ filter: /^astro:env\/server$/ }, () => ({ path: 'env', namespace: 'fixture' }));
      builder.onLoad({ filter: /^env$/, namespace: 'fixture' }, () => ({ contents: 'export const getSecret = () => undefined; export const GROW_PAYMENT_URL_PRIVATE_LESSON_200 = "https://pay.grow.link/synthetic-200";', loader: 'js' }));
      builder.onResolve({ filter: /BaseLayout\.astro$/ }, () => ({ path: 'shell', namespace: 'fixture' }));
      builder.onResolve({ filter: /\/teacherAccess$/ }, () => ({ path: 'access', namespace: 'fixture' }));
      builder.onResolve({ filter: /\/teacherEntitlement$/ }, () => ({ path: 'paid', namespace: 'fixture' }));
      builder.onResolve({ filter: /\/teacherGenerationStore$/ }, () => ({ path: 'trial', namespace: 'fixture' }));
      builder.onLoad({ filter: /^shell$/, namespace: 'fixture' }, () => ({ contents: shell.code, loader: 'ts' }));
      // 'anonymous' is a request with no session. 'google:<address>' is a
      // confirmed Google account. '503' is an Auth outage.
      builder.onLoad({ filter: /^access$/, namespace: 'fixture' }, () => ({ loader: 'js', resolveDir: dirname(file), contents: `
        export * from ${JSON.stringify(fileURLToPath(new URL('../src/lib/teacherAccess.ts', import.meta.url)))};
        export async function requireGoogleTeacher(request) {
          const result = request.headers.get('x-test-access') || '';
          if (result === 'anonymous') return { ok: false, status: 401, code: 'TEACHER_SIGN_IN_REQUIRED' };
          if (result === 'non-google') return { ok: false, status: 403, code: 'TEACHER_ACCESS_DENIED' };
          if (result === '503') return { ok: false, status: 503, code: 'TEACHER_AUTH_UNAVAILABLE' };
          if (result.startsWith('google:')) return { ok: true, userId: 'test-user', expiresAt: 9999999999, email: result.slice(7) };
          throw new Error('Missing access fixture');
        }
      ` }));
      // What the database reports for the signed-in identity. No header is an
      // account that never paid; '503' is a lookup that failed; otherwise the
      // header is the paid period as JSON.
      builder.onLoad({ filter: /^paid$/, namespace: 'fixture' }, () => ({ loader: 'js', resolveDir: dirname(file), contents: `
        export { paidTeacherPageRedirect } from ${JSON.stringify(fileURLToPath(new URL('../src/lib/teacherEntitlement.ts', import.meta.url)))};
        import { requireGoogleTeacher } from '../lib/teacherAccess';
        export async function requirePaidTeacher(request) {
          const identity = await requireGoogleTeacher(request);
          return identity.ok ? paidAccessFor(request, identity) : identity;
        }
        export async function paidAccessFor(request, access) {
          const paid = request.headers.get('x-test-paid') || '';
          if (!paid) return { ok: false, status: 402, code: 'TEACHER_PAYMENT_REQUIRED' };
          if (paid === '503') return { ok: false, status: 503, code: 'TEACHER_AUTH_UNAVAILABLE' };
          return { ...access, entitlement: 'paid', periodStart: null, cancelRequestedAt: null, cancelNotifiedAt: null,
            ...JSON.parse(decodeURIComponent(paid)) };
        }
      ` }));
      builder.onLoad({ filter: /^trial$/, namespace: 'fixture' }, () => ({ loader: 'js', contents: `
        export async function readPublicGenerationTrial() {
          return { active: false, startsAt: '2026-11-22T15:00:00Z', endsAt: '2026-11-25T15:00:00Z' };
        }
      ` }));
      builder.onLoad({ filter: /\.astro$/ }, async (args) => ({
        contents: (await compileAstro(readFileSync(args.path, 'utf8'), { ...compileOptions, filename: args.path })).code,
        loader: 'ts', resolveDir: dirname(args.path),
      }));
      builder.onResolve({ filter: /\.css$|\?astro&type=style/ }, (args) => ({ path: args.path, namespace: 'style' }));
      builder.onLoad({ filter: /.*/, namespace: 'style' }, () => ({ contents: '', loader: 'js' }));
      builder.onResolve({ filter: /^astro\/(compiler-runtime|runtime\/)/ }, (args) => ({ path: pathToFileURL(require.resolve(args.path)).href, external: true }));
    } }],
  });
  return (await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`)).default;
}

const paymentPage = compilePage('../src/pages/payment.astro');
const teachersPage = compilePage('../src/pages/teachers.astro');

const MONTHLY_LINK = 'https://pay.example.test/monthly';
const YEARLY_LINK = 'https://pay.example.test/yearly';
const READY = { growNewPurchasesOpen: true, growPaymentUrls: { monthly: MONTHLY_LINK, yearly: YEARLY_LINK, yearly390: YEARLY_LINK, decemberMonthly: MONTHLY_LINK, decemberYearly: YEARLY_LINK }, growPurchaseReady: true };
const NOT_READY = { growNewPurchasesOpen: true, growPaymentUrls: { monthly: MONTHLY_LINK, yearly: '' }, growPurchaseReady: false };
const SIGN_IN_HREF = '/teachers/login?returnTo=%2Fpayment%3Fplan%3Dmonthly';

async function render(page: Promise<unknown>, path: string, access: string, locals: Record<string, unknown>, paid?: Record<string, unknown> | '503') {
  const container = await AstroContainer.create();
  const headers: Record<string, string> = { 'x-test-access': access };
  if (paid) headers['x-test-paid'] = paid === '503' ? paid : encodeURIComponent(JSON.stringify(paid));
  const response = await container.renderToResponse((await page) as Parameters<typeof container.renderToResponse>[0], {
    request: new Request('https://www.noamdoronmath.co.il' + path, { headers }),
    locals,
  });
  const html = await response.text();
  return { response, html, document: parseHTML(html).document };
}

function assertPrivate(response: Response) {
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.equal(response.headers.get('vary'), 'Cookie');
}

test('/payment stays closed to a visitor and to a signed-in teacher while a payment cannot be honoured', async () => {
  for (const access of ['anonymous', 'google:teacher@example.test', '503']) {
    const { response, html, document } = await render(paymentPage, '/payment', access, NOT_READY);
    assert.equal(response.status, 200, access);
    assertPrivate(response);
    assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow', access);
    assert.ok(document.querySelector('meta[name="robots"][content="noindex, nofollow"]'), access);
    assert.equal(document.querySelector('h1')!.textContent, 'בקרוב', access);
    assert.equal(document.querySelectorAll('form, input, button, [data-checkout]').length, 0, access);
    for (const gone of [MONTHLY_LINK, 'pay.example', '/api/checkout', '/teachers/login', `${PLANS.monthly.price} ש״ח`, `${PLANS.yearly.price} ש״ח`]) {
      assert.equal(html.includes(gone), false, `${access}: ${gone}`);
    }
  }
});

test('/payment, open, shows a visitor the whole checkout form before sign-in, and hands off only after it', async () => {
  for (const access of ['anonymous', '503']) {
    const rendered = Date.now();
    const { response, html, document } = await render(paymentPage, '/payment', access, READY);
    assert.equal(response.status, 200);
    assertPrivate(response);
    assert.equal(response.headers.has('x-robots-tag'), false, 'the open page keeps the indexing it had for the owner view');
    const main = document.querySelector('main#checkout-main')!;

    // Grow's site review reads the page as a visitor: the five customer fields
    // and the terms consent must be there without signing in.
    const form = main.querySelector('form[data-checkout-form]')!;
    assert.ok(form, 'the form is rendered for a visitor');
    assert.equal(form.getAttribute('data-signed-in'), '0');
    assert.equal(form.hasAttribute('data-requested-plan'), false);
    assert.equal(form.getAttribute('method'), 'dialog', 'without the page script a visitor\'s submit posts nothing');
    assert.match(form.querySelector('noscript')!.textContent, /JavaScript/);
    for (const name of ['firstName', 'lastName', 'phone', 'country', 'email']) {
      const field = form.querySelector(`input[name="${name}"]`)!;
      assert.ok(field, name);
      assert.equal(field.hasAttribute('required'), true, name);
      assert.equal(field.hasAttribute('readonly'), false, name);
    }
    const email = form.querySelector('input[name="email"]')!;
    assert.equal(email.hasAttribute('value'), false, 'no address is known before sign-in');
    assert.match(document.getElementById(email.getAttribute('aria-describedby')!)!.textContent.replace(/\s+/g, ' '),
      /נפתחת לחשבון Google שאיתו מתחברים בשלב הבא/);

    const consent = form.querySelector('.co-check')!;
    assert.equal(consent.querySelectorAll('input[type="checkbox"][name="terms"][required]').length, 1);
    assert.match(consent.textContent.replace(/\s+/g, ' '), /אני מאשר\/ת את התקנון ותנאי הרכישה ואת מדיניות הביטול/);
    for (const href of ['/purchase-terms', '/cancellation', '/terms', '/privacy']) {
      assert.ok(consent.querySelector(`a[href="${href}"]`), `the consent links to ${href}`);
    }

    const buttons = [...form.querySelectorAll('button[type="submit"]')];
    assert.equal(buttons.length, 1, 'exactly one primary action');
    assert.equal(buttons[0].textContent.trim(), 'המשך להתחברות עם Google');
    const signIn = [...main.querySelectorAll(`a[href="${SIGN_IN_HREF}"]`)];
    assert.equal(signIn.length, 1, 'one plain sign-in link, for a teacher who already has an account');
    assert.match(form.textContent.replace(/\s+/g, ' '), /לאחר החזרה מאשרים שוב את תנאי הרכישה וממשיכים ל־Grow/);

    const plans = [...form.querySelectorAll('.co-plans .co-plan')].map((plan) => plan.textContent.replace(/\s+/g, ' ').trim());
    assert.equal(plans.length, 2);
    const promotion = teacherOfferAt().promotion;
    assert.equal(form.querySelector('.co-plans s, .co-plans del'), null);
    assert.match(plans[0], new RegExp(`^חודשי — ${formatTeacherPrice(teacherOfferAt().prices.monthly)} ש״ח לחודש`));
    assert.match(plans[0], /הוראת קבע/);
    // Until when one charge covers, and what a cancellation leaves in place.
    const covers = plans[0].match(/כל חיוב מכסה חודש אחד: חיוב היום מכסה עד (\d{1,2}\.\d{1,2}\.\d{4})\./)?.[1];
    // One calendar month from the moment the page was rendered (either side of midnight).
    assert.ok(covers && [monthlyCoverageEnd(rendered), monthlyCoverageEnd(Date.now())].includes(covers), plans[0]);
    assert.ok(plans[0].includes('אפשר לבטל בכל עת. החיובים הבאים נעצרים בתוך שלושה ימי עסקים ממסירת הודעת הביטול. הגישה נשמרת עד סוף החודש ששולם.'), plans[0]);
    assert.equal(plans[0].includes('לא יהיה חיוב נוסף'), false, 'the form does not promise what only the owner can make true');
    assert.match(plans[1], new RegExp(`^שנתי — ${formatTeacherPrice(teacherOfferAt().prices.yearly)} ש״ח לשנה`));
    if (!promotion) {
      assert.equal((plans[1].match(/חיסכון של/g) || []).length, 1);
      assert.ok(plans[1].includes(YEARLY_SAVING_LABEL), plans[1]);
      assert.equal(plans[1].includes('78 ₪'), false);
      assert.equal(plans[1].includes('חודשים חינם'), false);
      assert.equal(plans.join(' ').includes('99'), false);
      assert.equal(plans.join(' ').includes('1,188'), false);
    }
    assert.match(plans[1], /תשלום אחד\. לא מתחדש אוטומטית\./);
    assert.deepEqual([...form.querySelectorAll('input[name="plan"]')].map((input) => input.getAttribute('value')), ['monthly', 'yearly']);

    for (const href of ['/purchase-terms', '/cancellation', '/terms', '/privacy', '/delivery']) {
      assert.ok(main.querySelector(`a[href="${href}"]`), `legal link ${href}`);
    }
    // The plan links stay on the server: the page never prints them.
    assert.equal(html.includes('pay.example'), false);
  }
});

test('the requested offer renders the selected plan, total and consent before scripts or sign-in', async () => {
  for (const [query, plan] of [['monthly', 'monthly'], ['yearly', 'yearly'], ['unknown', 'monthly']] as const) {
    const { document } = await render(paymentPage, '/payment?plan=' + query, 'anonymous', READY);
    const form = document.querySelector('form[data-checkout-form]')!;
    assert.equal(form.getAttribute('data-requested-plan'), query === 'unknown' ? null : query);
    assert.equal(form.querySelector('input[name="plan"][checked]')!.getAttribute('value'), plan);
    assert.equal(form.querySelector('[data-plan-total]')!.textContent, formatTeacherPrice(teacherOfferAt().prices[plan]));
    const displayedVat = plan === 'yearly';
    assert.equal(form.querySelector('.co-summary')!.textContent.includes('כולל מע״מ'), displayedVat);
    assert.equal(form.querySelector('[data-plan-consent]:not([hidden])')!.textContent.includes('כולל מע״מ'), displayedVat);
    const single = form.querySelector('[data-wallets-single]')!;
    const recurring = form.querySelector('[data-wallets-recurring]')!;
    assert.equal(form.querySelector('#checkout-security-title')!.textContent, 'משלמים בבטחה, בלי למסור לנו את פרטי האשראי');
    assert.equal(single.hasAttribute('hidden'), false, 'annual payment options are visible on every plan');
    const methods = single.textContent.replace(/\s+/g, ' ');
    for (const label of ['במסלול השנתי', 'כרטיס אשראי', 'ביט', 'פייבוקס', 'Apple Pay', 'Google Pay']) {
      assert.ok(methods.includes(label), label);
    }
    assert.equal(recurring.hasAttribute('hidden'), plan !== 'monthly', 'the recurring option describes the monthly payment');
    assert.equal(recurring.textContent.trim(), 'במסלול החודשי אפשר לשלם בכרטיס אשראי או בפייבוקס. החיוב מתחדש מדי חודש.');
    const planChooser = form.querySelector('.co-plans')!;
    const customerName = form.querySelector('input[name="firstName"]')!;
    const inReadingOrder = [...form.querySelectorAll('[data-wallets-single], [data-wallets-recurring], .co-plans, input[name="firstName"]')];
    assert.deepEqual(inReadingOrder.slice(2), [planChooser, customerName], 'payment information appears before plan choices and contact details');
    assert.deepEqual([...form.querySelectorAll('[data-plan-consent]:not([hidden])')].map(el => el.getAttribute('data-plan-consent')), [plan]);
    assert.equal(form.querySelector('input[name="terms"]')!.hasAttribute('checked'), false);
    assert.equal(form.querySelector('[data-checkout-login]')!.getAttribute('href'),
      '/teachers/login?returnTo=' + encodeURIComponent('/payment?plan=' + plan));
  }
});

test('/payment keeps a visitor\'s details in the tab only, and sends nothing before sign-in', () => {
  const source = readFileSync(fileURLToPath(new URL('../src/pages/payment.astro', import.meta.url)), 'utf8');
  const script = source.slice(source.indexOf('<script>'));
  const guard = script.indexOf('if (!signedIn) {');
  const send = script.indexOf("fetch('/api/checkout'");
  assert.ok(guard > 0 && send > guard, 'the sign-in branch comes before the checkout request');
  const branch = script.slice(guard, send);
  assert.match(branch, /saveCheckoutDraft\(tabStorage\(\), customer\)/);
  assert.match(branch, /window\.location\.assign\(checkoutSignInPath\(payload\.plan\)\)/);
  assert.match(branch, /window\.location\.assign\([^\n]*\n\s*return;\n\s*\}/, 'the branch returns: nothing after it runs');
  // The storage rules live in lib/checkoutDraft.ts (tests/checkout-draft.test.ts);
  // the page touches the tab storage only through that module.
  assert.match(script, /import \{[^}]*saveCheckoutDraft[^}]*takeCheckoutDraft[^}]*\} from '\.\.\/lib\/checkoutDraft';/);
  assert.equal(script.split('sessionStorage').length - 1, 1, 'one guarded read of window.sessionStorage');
  assert.equal(script.includes('localStorage'), false);
  assert.match(script, /takeCheckoutDraft\(tabStorage\(\), \{ remove: signedIn \}\)/, 'the signed-in form removes the draft');
  assert.match(script, /!field\.readOnly/, 'the Google account address is never overwritten by a typed one');
  assert.match(script, /draftEmailDiffers\(draft\.email, accountEmail\)/, 'a different typed address is pointed out after sign-in');
  // The privacy policy names the same key and every kept field.
  const privacy = readFileSync(fileURLToPath(new URL('../src/data/site-pages/privacy.json', import.meta.url)), 'utf8');
  assert.match(privacy, /noam-checkout-draft-v1: [^"]*מסלול, שם פרטי, שם משפחה, טלפון, מדינה ודוא״ל/);
});

test('/payment, open and signed in, shows the form with the Google address read-only', async () => {
  const { response, html, document } = await render(paymentPage, '/payment', 'google:Dana.Teacher@example.test', READY);
  assert.equal(response.status, 200);
  assertPrivate(response);
  assert.equal(response.headers.has('x-robots-tag'), false);
  const form = document.querySelector('form[data-checkout-form]')!;
  assert.ok(form);
  assert.equal(form.getAttribute('action'), '/api/checkout');
  assert.equal(form.getAttribute('data-signed-in'), '1');
  assert.equal(form.getAttribute('method'), 'post');
  assert.equal(form.querySelector('button[type="submit"]')!.textContent.trim(), 'מעבר לתשלום ב־Grow');
  assert.ok(form.querySelector('[data-wallets-recurring]:not([hidden])'), 'signed-in teachers receive the same security information');
  assert.equal(document.querySelectorAll(`a[href="${SIGN_IN_HREF}"]`).length, 0, 'a signed-in teacher is not asked to sign in');

  const email = form.querySelector('input[name="email"]')!;
  assert.equal(email.getAttribute('value'), 'Dana.Teacher@example.test', 'the address comes from the session');
  assert.equal(email.hasAttribute('readonly'), true);
  const hint = document.getElementById(email.getAttribute('aria-describedby')!)!.textContent.replace(/\s+/g, ' ');
  assert.match(hint, /חשבון Google שאיתו התחברתם/);
  assert.match(hint, /הגישה לאזור המורים נפתחת לכתובת הזו/);
  assert.match(hint, /בדף התשלום של Grow יש להזין את אותה כתובת בדיוק/);

  for (const name of ['firstName', 'lastName', 'phone', 'country']) {
    const field = form.querySelector(`input[name="${name}"]`)!;
    assert.equal(field.hasAttribute('readonly'), false, name);
  }
  assert.deepEqual([...form.querySelectorAll('input[name="plan"]')].map((input) => input.getAttribute('value')), ['monthly', 'yearly']);
  assert.equal(form.querySelectorAll('input[name="terms"][required]').length, 1);
  assert.equal(form.querySelectorAll('button[type="submit"]').length, 1);
  assert.equal(html.includes('pay.example'), false);
});

test('the owner can rehearse the form on /payment while it is closed to everyone else', async () => {
  const rehearsalShop = { ...NOT_READY, growPaymentUrls: { ...NOT_READY.growPaymentUrls, decemberMonthly: MONTHLY_LINK } };
  const { response, document } = await render(paymentPage, '/payment', 'google:' + PAYMENT_TEST_OWNER_EMAIL, rehearsalShop);
  assert.equal(response.status, 200);
  assert.equal(response.headers.has('x-robots-tag'), false);
  assert.equal(document.querySelector('form[data-checkout-form] input[name="email"]')!.getAttribute('value'), PAYMENT_TEST_OWNER_EMAIL);
  // The rehearsal does not depend on what the database holds for the owner's address.
  for (const paid of [{ plan: 'yearly', paidUntil: '2027-12-01T08:00:00.000Z' }, '503'] as const) {
    for (const locals of [READY, rehearsalShop]) {
      const rehearsal = await render(paymentPage, '/payment', 'google:' + PAYMENT_TEST_OWNER_EMAIL, locals, paid);
      assert.ok(rehearsal.document.querySelector('form[data-checkout-form]'), JSON.stringify(paid));
      assert.equal(rehearsal.document.querySelector('[data-existing-subscription]'), null);
    }
  }
});

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const iso = (ms: number) => new Date(ms).toISOString();

test('/payment shows a teacher who already pays the running period instead of the form', async () => {
  const now = Date.now();
  const periods = [
    { name: 'monthly, renewing', paid: { plan: 'monthly', paidUntil: iso(now + 34 * DAY), periodStart: iso(now - DAY) },
      line: /^מנוי חודשי פעיל\. החיוב הבא: \d{1,2}\.\d{1,2}\.\d{4}\. אפשר לבטל בכל עת\.$/ },
    { name: 'monthly, before the cancellation migration', paid: { plan: 'monthly', paidUntil: iso(now + 34 * DAY) },
      line: /^מנוי חודשי פעיל\. החיוב הבא: \d{1,2}\.\d{1,2}\.\d{4}\. אפשר לבטל בכל עת\.$/ },
    { name: 'monthly, cancelled', paid: { plan: 'monthly', paidUntil: iso(now + 20 * DAY), periodStart: iso(now - 10 * DAY), cancelRequestedAt: iso(now - DAY) },
      line: /^המנוי בוטל\. הגישה שלך נשארת עד \d{1,2}\.\d{1,2}\.\d{4}\.$/ },
    { name: 'yearly', paid: { plan: 'yearly', paidUntil: iso(now + 300 * DAY), periodStart: iso(now - 65 * DAY) },
      line: /^מנוי שנתי פעיל עד \d{1,2}\.\d{1,2}\.\d{4}\. לא מתחדש אוטומטית\.$/ },
  ];
  for (const { name, paid, line } of periods) {
    const { response, html, document } = await render(paymentPage, '/payment', 'google:teacher@example.test', READY, paid);
    assert.equal(response.status, 200, name);
    assertPrivate(response);
    assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow', name);
    assert.ok(document.querySelector('meta[name="robots"][content="noindex, nofollow"]'), name);
    const main = document.querySelector('main#checkout-main[data-existing-subscription="active"]')!;
    assert.ok(main, name);
    assert.equal(document.querySelectorAll('form, input, button, [data-checkout-form]').length, 0, name + ': nothing to fill in or submit');
    assert.equal(main.querySelector('h1')!.textContent, 'כבר יש לך מנוי לאזור המורים', name);
    assert.match(main.querySelector('[data-subscription-line]')!.textContent.trim(), line, name);
    const text = main.textContent.replace(/\s+/g, ' ');
    assert.match(text, /אין צורך לשלם שוב, ולא נפתח תשלום נוסף\./, name);
    const link = main.querySelector('a[href="/teachers/subscription"]')!;
    assert.equal(link.textContent.trim(), 'לעמוד „המנוי שלי”', name);
    assert.ok(main.querySelector('a[href="/teachers/start"]'), name);
    assert.equal(text.includes('מנוי חדש אפשר לרכוש אחרי שהגישה מסתיימת.'), name === 'monthly, cancelled', name);
    // The purchase terms allow extending a yearly plan before it ends; the form is closed, so the page says how.
    assert.equal(text.includes('כדי להאריך את המנוי השנתי לפני שהוא מסתיים, אפשר לפנות בדוא״ל'), name === 'yearly', name);
    for (const gone of ['pay.example', '/api/checkout', 'בחירת מסלול', 'teacher@example.test']) {
      assert.equal(html.includes(gone), false, `${name}: ${gone}`);
    }
    assert.ok(text.includes(business.phone) && text.includes(business.email), name + ': help details');
  }
});

test('/payment keeps the form closed while the paid period cannot be checked, and opens it for a teacher who never paid', async () => {
  const unknown = await render(paymentPage, '/payment', 'google:teacher@example.test', READY, '503');
  assert.equal(unknown.response.status, 200);
  assertPrivate(unknown.response);
  assert.equal(unknown.response.headers.get('x-robots-tag'), 'noindex, nofollow');
  const main = unknown.document.querySelector('main#checkout-main[data-existing-subscription="unknown"]')!;
  assert.ok(main);
  assert.equal(unknown.document.querySelectorAll('form, input, button').length, 0);
  assert.equal(main.querySelector('h1')!.textContent, 'לא הצלחנו לבדוק את המנוי שלך');
  assert.match(main.textContent.replace(/\s+/g, ' '), /התשלום לא נפתח ולא בוצע חיוב\. אפשר לנסות שוב בעוד כמה דקות\./);
  assert.equal(main.querySelector('[data-subscription-line]'), null);
  assert.equal(unknown.html.includes('/api/checkout'), false);

  // No paid period: the form, exactly as before.
  const unpaid = await render(paymentPage, '/payment', 'google:teacher@example.test', READY);
  assert.ok(unpaid.document.querySelector('form[data-checkout-form]'));
  assert.equal(unpaid.document.querySelector('[data-existing-subscription]'), null);
  assert.equal(unpaid.response.headers.has('x-robots-tag'), false);

  // While the purchase is closed, the closed page is shown and nothing is looked up.
  const closed = await render(paymentPage, '/payment', 'google:teacher@example.test', NOT_READY, '503');
  assert.equal(closed.document.querySelector('h1')!.textContent, 'בקרוב');
});

function renderSubscriberLanding(locals: Record<string, unknown>, email = 'teacher@example.test') {
  return render(teachersPage, '/teachers', 'google:' + email, locals, { entitlement: 'paid' });
}

function plansSection(document: Document) {
  const sections = document.querySelectorAll('#pricing');
  assert.equal(sections.length, 1);
  return sections[0];
}

test('/teachers shows Google sign-in before showing any offer or tool', async () => {
  for (const access of ['anonymous', 'non-google']) {
    for (const locals of [READY, NOT_READY]) {
      const { response, document } = await render(teachersPage, '/teachers', access, locals);
      assert.equal(response.status, 200);
      assertPrivate(response);
      assert.equal(response.headers.get('location'), null);
      assert.equal(response.headers.get('x-robots-tag'), null);
      assert.equal(document.querySelector('meta[name="robots"][content*="noindex"]'), null);
      assert.equal(document.title, 'נועם דורון מתמטיקה למורים: אזור המורים לכיתות א׳ עד ט׳');
      assert.equal(document.querySelector('meta[name="description"]')?.getAttribute('content'), 'נועם דורון מתמטיקה למורים: בוחרים שאלות לפי כיתה, נושא ורמה, ומדפיסים דף עם תשובות או מייצאים ל-Word. מסלול חודשי מ-39 ש״ח.');
      const login = document.querySelector('main[data-teacher-auth="login"]');
      assert.equal(login?.getAttribute('data-return-to'), '/teachers');
      assert.equal(login?.querySelector('button#teacher-google-sign-in')?.textContent, 'התחברות עם Google');
      assert.ok(document.querySelector('script[src="/teachers/auth.js?v=20261204-site-account-2"]'));
      assert.equal(document.querySelector('#pricing, .sales-choices, [data-checkout-form], script[type="application/ld+json"]'), null);
    }
  }
});

test('/teachers sends only a verified unpaid account to payment and fails closed on access errors', async () => {
  for (const locals of [READY, NOT_READY]) {
    const unpaid = await render(teachersPage, '/teachers', 'google:teacher@example.test', locals);
    assert.equal(unpaid.response.status, 303);
    assert.equal(unpaid.response.headers.get('location'), '/payment');
    assertPrivate(unpaid.response);
    assert.equal(unpaid.document.querySelector('#teacher-start'), null);
    for (const [access, paid] of [['503', undefined], ['google:teacher@example.test', '503']] as const) {
      const outage = await render(teachersPage, '/teachers', access, locals, paid);
      assert.equal(outage.response.status, 503);
      assertPrivate(outage.response);
      assert.equal(outage.response.headers.get('location'), null);
      assert.equal(outage.document.querySelector('#teacher-start, #pricing'), null);
    }
  }
});

test('old teacher selection links keep the whole selection when sent to the gated tool', async () => {
  const query = '?grade=8&topic=linear&minutes=20&pick=1%2C2';
  const { response } = await render(teachersPage, '/teachers' + query, 'anonymous', READY);
  assert.equal(response.status, 307);
  assert.equal(response.headers.get('location'), '/teachers/app' + query);
});

test('/teachers offers the purchase only when the rule is open for a member', async () => {
  const open = await renderSubscriberLanding(READY);
  assertPrivate(open.response);
  const offer = plansSection(open.document);
  const planLinks = [...offer.querySelectorAll('a[data-teacher-cta^="plan_"]')];
  assert.deepEqual(planLinks.map((link) => [link.textContent.trim(), link.getAttribute('href')]), [
    ['לבחירת המסלול החודשי', '/payment?plan=monthly'],
    ['לבחירת המסלול השנתי', '/payment?plan=yearly'],
  ]);
  assert.match(offer.textContent, new RegExp(`${PLANS.monthly.price}\\s*ש״ח לחודש`));
  assert.match(offer.textContent, new RegExp(`${teacherOfferAt().regular.yearly}\\s*ש״ח לשנה`));
  assert.equal(offer.querySelector('s, del'), null);
  if (!teacherOfferAt().promotion) {
    assert.equal((offer.textContent.match(/חיסכון של/g) || []).length, 1);
    assert.ok(offer.textContent.includes(YEARLY_SAVING_LABEL));
    assert.equal(offer.textContent.includes('78 ₪'), false);
    assert.equal(offer.textContent.includes('חודשים חינם'), false);
    assert.equal(offer.textContent.includes('1,188'), false);
  }
  assert.ok(offer.querySelector('.sales-plan.annual .sales-price')!.textContent.includes('כולל מע״מ'));
  assert.equal(offer.querySelector('.sales-plan:not(.annual) .sales-price')!.textContent.includes('כולל מע״מ'), false);

  const closed = await renderSubscriberLanding(NOT_READY);
  assertPrivate(closed.response);
  const note = plansSection(closed.document);
  assert.match(note.textContent, /הרכישה במסלול הזה תיפתח בקרוב/);
  assert.equal(note.querySelector('a[href^="/payment"], button, form'), null);
  assert.equal(closed.html.includes('href="/payment'), false);

  // Rehearsal: the owner sees the offer before it is open to everyone else.
  const owner = await renderSubscriberLanding(NOT_READY, PAYMENT_TEST_OWNER_EMAIL);
  assert.equal(plansSection(owner.document).querySelectorAll('a[href^="/payment"]').length, teacherOfferAt().promotion ? 0 : 1);
});

test('/teachers no longer promises the tools to anyone with a Google account, in either state', async () => {
  for (const locals of [READY, NOT_READY]) {
    const { html, document } = await renderSubscriberLanding(locals);
    const text = document.querySelector('main')!.textContent.replace(/\s+/g, ' ');
    for (const gone of ['נכנסים עם Google ומתחילים', 'דפים להדפסה בחינם', 'רק חשבון Google']) {
      assert.equal(html.includes(gone), false, gone);
    }
    assert.match(text, /חשבון Google וגישה בתשלום לאזור המורים\. אחרי ההתחברות והרכישה אפשר/);
    assert.match(html, /"text":"חשבון Google וגישה בתשלום לאזור המורים\./, 'the FAQ structured data carries the same answer');
    assert.equal(document.querySelector('main a[href="/teachers/start"] .sales-go')!.textContent.trim().replace(/\s+/g, ' '), 'לבחירת שאלות');
  }
});

test('a member sees the existing teacher page, its sales metadata, one H1 and matching FAQ structured data', async () => {
  const { response, document } = await renderSubscriberLanding(READY);
  assert.equal(response.status, 200);
  assertPrivate(response);
  assert.equal(document.title, 'נועם דורון מתמטיקה למורים: אזור המורים לכיתות א׳ עד ט׳');
  assert.equal(document.querySelector('meta[name="description"]')!.getAttribute('content'), 'נועם דורון מתמטיקה למורים: בוחרים שאלות לפי כיתה, נושא ורמה, ומדפיסים דף עם תשובות או מייצאים ל-Word. מסלול חודשי מ-39 ש״ח.');
  const opening = document.querySelector('#teacher-start h1 + p');
  assert.equal(opening?.textContent, 'כלי בתשלום למורים, למורים פרטיים ולהורים: דפי עבודה במתמטיקה לכיתות א׳ עד ט׳, מוכנים לשיעור תוך כמה דקות.');
  assert.equal(opening?.nextElementSibling?.textContent, 'נעים מאוד, אני נועם. אני מלמד מתמטיקה מעל 10 שנים, עם ניסיון רחב בהוראה בחטיבת הביניים ובתיכון, בשיעורים פרטיים ובכיתות.');
  assert.equal(document.querySelectorAll('main h1').length, 1);
  assert.ok(document.getElementById('teacher-start'), 'the existing skip target is in the new landing');
  assert.ok(document.getElementById('teacher-plans'), 'old links to the plan section still resolve');
  const schemas = [...document.querySelectorAll('script[type="application/ld+json"]')].map(tag => JSON.parse(tag.textContent));
  const faqs = schemas.filter(schema => schema['@type'] === 'FAQPage');
  assert.equal(faqs.length, 1);
  assert.equal(faqs[0].mainEntity.length, TEACHER_FAQ.length);
  const questions = [...document.querySelectorAll('main .sales-questions details')];
  assert.equal(questions.length, TEACHER_FAQ.length);
  questions.forEach((details, i) => {
    assert.equal(details.hasAttribute('open'), false, 'the short page opens nothing before a click');
    const entry = faqs[0].mainEntity[i];
    assert.equal(details.querySelector('summary')!.textContent.trim(), entry.name);
    assert.equal(details.querySelector('p')!.textContent.trim(), entry.acceptedAnswer.text);
  });
  assert.ok(questions.at(-1)!.querySelector('a[href="/cancellation"]'));
});

test('during a sales pause the whole checkout is visible, the terms must be accepted, and nothing can be paid', async () => {
  for (const locals of [{ ...READY, growNewPurchasesOpen: false }, {}]) {
    for (const access of ['anonymous', 'google:' + PAYMENT_TEST_OWNER_EMAIL, 'google:teacher@example.test']) {
      const { document } = await render(paymentPage, '/payment', access, locals);
      assert.equal(document.querySelector('[data-checkout-paused]'), null, 'the pause no longer hides the checkout');
      const form = document.querySelector('[data-checkout-form]')!;
      assert.ok(form, 'the payment provider\'s site review sees the checkout page');
      assert.equal(form.getAttribute('data-purchase-closed'), '1');
      assert.match(form.textContent, /חודשי.*שנתי/s);
      for (const name of ['firstName', 'lastName', 'phone', 'country', 'email']) {
        const field = form.querySelector(`[name="${name}"]`)!;
        assert.ok(field, `${name} is on the page`);
        // A signed-in teacher sees the account e-mail filled in and read-only.
        assert.ok(field.hasAttribute('required') || field.hasAttribute('readonly'), `${name} is required`);
      }
      const terms = form.querySelector<HTMLInputElement>('input[name="terms"]')!;
      assert.equal(terms.type, 'checkbox');
      assert.ok(terms.hasAttribute('required'));
      assert.equal(terms.hasAttribute('checked'), false, 'the terms box is never ticked in advance');
      assert.ok(terms.closest('label')!.querySelector('a[href="/purchase-terms"]'), 'the terms link sits by the consent');
      for (const plan of form.querySelectorAll<HTMLInputElement>('input[name="plan"]')) {
        assert.equal(plan.getAttribute('data-plan-available'), '0');
      }
      assert.equal(form.querySelector('button.co-submit')!.hasAttribute('disabled'), false, 'the button can be pressed to check the form');
      assert.match(form.querySelector('[data-purchase-closed-note]')!.textContent, /לא נשלחים ולא נשמרים/);
      assert.equal(document.querySelector('[data-checkout-login]'), null, 'no sign-in hand-off while closed');
      assert.ok(document.querySelector('a[href="/teachers/subscription"]'));

      const notice = form.querySelector('[data-privacy-notice]')!;
      assert.ok(notice, 'the privacy notice sits where the details are collected');
      for (const needed of [/אין חובה חוקית/, /Grow/, /בעל השליטה במאגר/, /noamd@noamdoronmath\.co\.il/, /סעיפים 13 ו־14/]) {
        assert.match(notice.textContent, needed);
      }
      assert.ok(notice.querySelector('a[href="/privacy"]'));
      const delivery = form.querySelector('[data-delivery-note]')!;
      assert.match(delivery.textContent, /24 שעות/);
      assert.ok(delivery.querySelector('a[href="/delivery"]'));
    }
    const { document } = await renderSubscriberLanding(locals);
    assert.ok(document.querySelector('#pricing'));
    const previews = [...document.querySelectorAll('a[data-teacher-checkout-preview]')];
    assert.deepEqual(previews.map((a) => a.getAttribute('href')), ['/payment?plan=monthly', '/payment?plan=yearly']);
    assert.equal(document.querySelector('a[data-teacher-cta^="plan_"]'), null, 'no plan is offered for purchase');
  }
});

test('the lesson keeps the public price and exposes the new Grow URL only after the separate release', async () => {
  const lesson = compilePage('../src/pages/private-lesson.astro');
  for (const open of [false, true]) {
    const { document } = await render(lesson, '/private-lesson', 'anonymous', { growNewPurchasesOpen: open });
    assert.match(document.querySelector('.co-lede')!.textContent, /200 ₪/);
    assert.equal(document.querySelector('[data-payment-url]')?.getAttribute('data-payment-url') ?? null,
      open ? 'https://pay.grow.link/synthetic-200' : null);
    for (const name of ['firstName', 'lastName', 'phone', 'country', 'email']) {
      assert.ok(document.querySelector(`[name="${name}"][required]`), `${name} is on the lesson checkout`);
    }
    const terms = document.querySelector('input[name="terms"]')!;
    assert.ok(terms.hasAttribute('required'));
    assert.ok(terms.closest('label')!.querySelector('a[href="/purchase-terms#private-lesson"]'));
    assert.equal(document.querySelector('button.co-submit')!.hasAttribute('disabled'), false, 'the button can always be pressed');
    assert.equal(document.querySelector('[data-purchase-closed-note]') !== null, !open);
    assert.match(document.querySelector('[data-privacy-notice]')!.textContent, /לא נשלחים לאתר ולא נשמרים בו/);
    assert.ok(document.querySelector('[data-privacy-notice] a[href="/privacy"]'));
    assert.ok(document.querySelector('[data-delivery-note] a[href="/delivery"]'));
  }
});

test('while closed the button checks the details and the consent before saying purchase is not open', () => {
  const source = readFileSync(fileURLToPath(new URL('../src/pages/payment.astro', import.meta.url)), 'utf8');
  const script = source.slice(source.indexOf('<script>'));
  const handler = script.slice(script.indexOf("addEventListener('submit'"));
  const validity = handler.indexOf('form.reportValidity()');
  const customer = handler.indexOf('validateCustomer(customer)');
  const closed = handler.indexOf("dataset.planAvailable !== '1'");
  const signIn = handler.indexOf('window.location.assign(checkoutSignInPath');
  const send = handler.indexOf("fetch('/api/checkout'");
  for (const index of [validity, customer, closed, signIn, send]) assert.ok(index > 0);
  assert.ok(validity < closed && customer < closed, 'the fields and the terms box are checked first');
  assert.ok(closed < signIn && closed < send, 'a closed plan is never handed to the sign-in or sent');
  assert.ok(!/disabled=\{!availability/.test(source), 'the button is not disabled while closed');
});
