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
import { runInNewContext } from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { transform as compileAstro } from '@astrojs/compiler';
import { build } from 'esbuild';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { parseHTML } from 'linkedom';
import { PLANS } from '../src/lib/checkout';
import { CHECKOUT_DRAFT_KEY, saveCheckoutDraft } from '../src/lib/checkoutDraft';
import { TEACHER_FAQ } from '../src/lib/teacherLandingContent';
import { PAYMENT_TEST_OWNER_EMAIL } from '../src/lib/paymentAccess';
import { monthlyCoverageEnd } from '../src/lib/teacherSubscription';
import business from '../src/data/business.json';

const require = createRequire(import.meta.url);
// resolvePath is async here: the compiler awaits it for the page's own <script>.
const compileOptions = { internalURL: 'astro/compiler-runtime', resultScopedSlot: true,
  renderScript: true, resolvePath: async (specifier: string) => specifier };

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
      builder.onLoad({ filter: /^env$/, namespace: 'fixture' }, () => ({ contents: 'export const getSecret = () => undefined;', loader: 'js' }));
      builder.onResolve({ filter: /BaseLayout\.astro$/ }, () => ({ path: 'shell', namespace: 'fixture' }));
      builder.onResolve({ filter: /\/teacherAccess$/ }, () => ({ path: 'access', namespace: 'fixture' }));
      builder.onResolve({ filter: /\/teacherEntitlement$/ }, () => ({ path: 'paid', namespace: 'fixture' }));
      builder.onResolve({ filter: /\/teacherGenerationStore$/ }, () => ({ path: 'trial', namespace: 'fixture' }));
      builder.onLoad({ filter: /^shell$/, namespace: 'fixture' }, () => ({ contents: shell.code, loader: 'ts' }));
      // 'anonymous' is a request with no session. 'google:<address>' is a
      // confirmed Google account. '503' is an Auth outage.
      builder.onLoad({ filter: /^access$/, namespace: 'fixture' }, () => ({ loader: 'js', contents: `
        export async function requireGoogleTeacher(request) {
          const result = request.headers.get('x-test-access') || '';
          if (result === 'anonymous') return { ok: false, status: 401, code: 'TEACHER_SIGN_IN_REQUIRED' };
          if (result === '503') return { ok: false, status: 503, code: 'TEACHER_AUTH_UNAVAILABLE' };
          if (result.startsWith('google:')) return { ok: true, userId: 'test-user', expiresAt: 9999999999, email: result.slice(7) };
          throw new Error('Missing access fixture');
        }
      ` }));
      // What the database reports for the signed-in identity. No header is an
      // account that never paid; '503' is a lookup that failed; otherwise the
      // header is the paid period as JSON.
      builder.onLoad({ filter: /^paid$/, namespace: 'fixture' }, () => ({ loader: 'js', contents: `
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
const READY = { growPaymentUrls: { monthly: MONTHLY_LINK, yearly: YEARLY_LINK }, growPurchaseReady: true };
const NOT_READY = { growPaymentUrls: { monthly: MONTHLY_LINK, yearly: '' }, growPurchaseReady: false };
const SIGN_IN_HREF = '/teachers/login?returnTo=%2Fpayment%3Fplan%3Dmonthly';

async function render(page: Promise<unknown>, path: string, access: string, locals: Record<string, unknown>, paid?: Record<string, unknown> | '503') {
  const container = await AstroContainer.create();
  const headers: Record<string, string> = { 'x-test-access': access };
  if (paid) headers['x-test-paid'] = paid === '503' ? paid : encodeURIComponent(JSON.stringify(paid));
  const response = await container.renderToResponse((await page) as Parameters<typeof container.renderToResponse>[0], {
    request: new Request(new URL(path, 'https://www.noamdoronmath.co.il'), { headers }),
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
    assert.equal(form.getAttribute('data-sign-in-href'), SIGN_IN_HREF);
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
    assert.equal(buttons[0].textContent.trim(), 'המשך לתשלום מאובטח');
    const signIn = [...main.querySelectorAll(`a[href="${SIGN_IN_HREF}"]`)];
    assert.equal(signIn.length, 1, 'one plain sign-in link, for a teacher who already has an account');
    assert.match(form.textContent.replace(/\s+/g, ' '), /בשלב הבא מתחברים עם Google, ואז עוברים לדף התשלום/);

    const selected = form.querySelector('[data-selected-plan="monthly"]')!.textContent.replace(/\s+/g, ' ').trim();
    assert.match(selected, new RegExp(`${PLANS.monthly.price} ש״ח לחודש`));
    assert.match(selected, /הוראת קבע/);
    const covers = selected.match(/כל חיוב מכסה חודש אחד: חיוב היום מכסה עד (\d{1,2}\.\d{1,2}\.\d{4})\./)?.[1];
    assert.ok(covers && [monthlyCoverageEnd(rendered), monthlyCoverageEnd(Date.now())].includes(covers), selected);
    assert.ok(selected.includes('אפשר לבטל בכל עת, בלי דמי ביטול.'));
    assert.ok(selected.includes('מרגע שהביטול נכנס לתוקף לפי התנאים, לא יבוצעו חיובים נוספים.'));
    assert.deepEqual([...form.querySelectorAll('input[name="plan"]')].map(input => input.getAttribute('value')), ['monthly']);
    assert.ok(!form.textContent.includes('השנתי'));

    for (const href of ['/purchase-terms', '/cancellation', '/terms', '/privacy', '/delivery']) {
      assert.ok(main.querySelector(`a[href="${href}"]`), `legal link ${href}`);
    }
    // The plan links stay on the server: the page never prints them.
    assert.equal(html.includes('pay.example'), false);
  }
});

test('/payment keeps a visitor\'s details in the tab only, and sends nothing before sign-in', () => {
  const source = readFileSync(fileURLToPath(new URL('../src/pages/payment.astro', import.meta.url)), 'utf8');
  const script = source.slice(source.indexOf('<script>'));
  const guard = script.indexOf('if (!signedIn) {');
  const send = script.indexOf("fetch('/api/checkout'");
  assert.ok(guard > 0 && send > guard, 'the sign-in branch comes before the checkout request');
  const branch = script.slice(guard, send);
  assert.match(branch, /saveCheckoutDraft\(tabStorage\(\), \{ \.\.\.payload, email: /);
  assert.match(branch, /window\.location\.assign\(form\.getAttribute\('data-sign-in-href'\)/);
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
  assert.equal(form.querySelector('button[type="submit"]')!.textContent.trim(), 'מעבר לתשלום מאובטח');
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
  assert.deepEqual([...form.querySelectorAll('input[name="plan"]')].map((input) => input.getAttribute('value')), ['monthly']);
  assert.equal(form.querySelectorAll('input[name="terms"][required]').length, 1);
  assert.equal(form.querySelectorAll('button[type="submit"]').length, 1);
  assert.equal(html.includes('pay.example'), false);
});

test('each selected launch checkout has its own price, renewal, consent and same-plan Google return', async t => {
  t.mock.method(Date, 'now', () => Date.parse('2026-12-15T10:00:00Z'));
  const preview = 'https://abc123-noam-math-astro-poc-amiramnoam-130a.wix-site-host.com';
  for (const [plan, regular, first] of [['monthly', '39', '30'], ['yearly', '400', '300']]) {
    const { document, response } = await render(paymentPage, preview + '/payment?plan=' + plan, 'anonymous', NOT_READY);
    assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
    const form = document.querySelector('form[data-checkout-form]')!;
    assert.equal(form.hasAttribute('action'), false);
    assert.equal(form.getAttribute('data-preview'), '1');
    assert.match(form.querySelector('.co-pay')!.textContent.replace(/\s+/g, ' '), /Grow.*איננו שומרים את פרטי הכרטיס.*אינו נפתח ולא מתבצע חיוב/);
    assert.match(form.querySelector('noscript')!.textContent, /להמשיך להדגמה עם Google/);
    assert.equal(form.querySelector('input[name="plan"]')!.getAttribute('value'), plan);
    assert.equal(form.querySelector('del')!.textContent, regular + ' ש״ח');
    assert.equal(form.querySelector('[data-plan-summary] strong')!.textContent, first + ' ש״ח');
    const expected = plan === 'monthly' ? /30 ₪ לחודש הראשון בלבד.*הנחה חד־פעמית.*39 ₪ בכל חודש בחידוש אוטומטי.*עד לביטול/ : /300 ש״ח בתשלום אחד עבור 365 יום.*אינו מתחדש/;
    assert.match(form.querySelector('[data-plan-summary]')!.textContent, expected);
    assert.match(form.querySelector('[data-plan-consent]')!.textContent, expected);
    assert.equal(form.querySelector('button[type="submit"]')!.getAttribute('aria-describedby'), 'co-current-charge');
    assert.equal(form.querySelector('input[name="terms"]')!.hasAttribute('checked'), false);
    assert.equal(new URL(form.getAttribute('data-sign-in-href')!, preview).searchParams.get('returnTo'), '/payment?plan=' + plan);
  }
  const canonical = (await render(paymentPage, '/payment?plan=yearly', 'google:teacher@example.test', READY)).document;
  assert.equal(canonical.querySelector('[data-selected-plan]')!.getAttribute('data-selected-plan'), 'yearly');
  assert.match(canonical.querySelector('[data-plan-summary]')!.textContent, /400 ש״ח/);
  assert.equal(canonical.querySelector('del, [data-preview-note]'), null);

  const active = (await render(paymentPage, preview + '/payment?plan=monthly', 'google:teacher@example.test',
    NOT_READY, { plan: 'yearly', paidUntil: '2027-12-01T08:00:00.000Z' })).document;
  assert.equal(active.querySelector('[data-existing-subscription]')!.getAttribute('data-existing-subscription'), 'active');
  assert.equal(active.querySelector('form, del'), null);
});

test('the signed-in checkout restores the tab draft, resets consent and keeps the chosen price on each return', async t => {
  t.mock.method(Date, 'now', () => Date.parse('2026-12-15T10:00:00Z'));
  const file = fileURLToPath(new URL('../src/pages/payment.astro', import.meta.url));
  const script = readFileSync(file, 'utf8').match(/<script>([\s\S]*?)<\/script>/)![1];
  const { outputFiles } = await build({
    stdin: { contents: script, loader: 'ts', resolveDir: dirname(file) },
    bundle: true, write: false, platform: 'browser', format: 'iife',
  });

  for (const [plan, price] of [['monthly', '30'], ['yearly', '300']]) {
    const url = 'https://abc123-noam-math-astro-poc-amiramnoam-130a.wix-site-host.com/payment?plan=' + plan;
    const { document } = await render(paymentPage, url, 'google:teacher@example.test', NOT_READY);
    const form = document.querySelector('form[data-checkout-form]')!;
    const field = (name: string) => form.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
    // linkedom does not reflect readOnly or checked as browser input properties.
    const email = field('email');
    Object.defineProperty(email, 'readOnly', { get: () => email.hasAttribute('readonly') });
    field('terms').checked = true;
    const values = new Map<string, string>();
    const sessionStorage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    };
    const entered = { firstName: 'דנה', lastName: 'כהן', phone: '501234567', country: 'ישראל' };
    assert.ok(saveCheckoutDraft(sessionStorage, {
      ...entered, email: 'typed@example.test', terms: true, plan: plan === 'monthly' ? 'yearly' : 'monthly',
    }));
    assert.equal('terms' in JSON.parse(values.get(CHECKOUT_DRAFT_KEY)!), false);
    const noNavigation = () => assert.fail('the preview must not navigate or contact Grow');
    const consent = field('terms');
    Object.defineProperty(form, 'reportValidity', { value: () => consent.checked });
    class PreviewFormData {
      get(name: string) {
        return name === 'terms' && !consent.checked ? null : field(name).value;
      }
    }
    runInNewContext(outputFiles[0].text, {
      document, window: { sessionStorage, location: { assign: noNavigation, replace: noNavigation } },
      HTMLInputElement: document.defaultView.HTMLInputElement, fetch: noNavigation, FormData: PreviewFormData,
    });
    for (const [name, value] of Object.entries(entered)) assert.equal(field(name).value, value);
    assert.equal(email.value, 'teacher@example.test');
    assert.equal(field('terms').checked, false);
    assert.equal(field('plan').value, plan);
    assert.equal(form.querySelector('[data-plan-summary] strong')!.textContent, price + ' ש״ח');
    assert.equal(form.querySelector('[data-plan-consent]')!.getAttribute('data-plan-consent'), plan);
    assert.match(form.querySelector('[data-checkout-status]')!.textContent, /teacher@example.test.*לאשר את התנאים ולסיים את ההדגמה/);
    assert.equal(sessionStorage.getItem(CHECKOUT_DRAFT_KEY), null);
    form.dispatchEvent(new document.defaultView.Event('submit', { cancelable: true }));
    assert.doesNotMatch(form.querySelector('[data-checkout-status]')!.textContent, /ההדגמה הסתיימה/);
    consent.checked = true;
    form.dispatchEvent(new document.defaultView.Event('submit', { cancelable: true }));
    assert.match(form.querySelector('[data-checkout-status]')!.textContent, /ההדגמה הסתיימה.*לא בוצע חיוב/);
  }
});

test('an ambiguous or unknown plan returns to the public comparison before opening a checkout', async () => {
  for (const query of ['plan=', 'plan=other', 'plan=monthly&plan=yearly']) {
    const { response, document } = await render(paymentPage, '/payment?' + query, 'anonymous', READY);
    assert.equal(response.status, 302);
    assert.equal(new URL(response.headers.get('location')!, 'https://www.noamdoronmath.co.il').href,
      'https://www.noamdoronmath.co.il/teachers#pricing');
    assert.equal(document.querySelector('[data-checkout-form]'), null);
  }
});

test('the owner can rehearse the form on /payment while it is closed to everyone else', async () => {
  const { response, document } = await render(paymentPage, '/payment', 'google:' + PAYMENT_TEST_OWNER_EMAIL, NOT_READY);
  assert.equal(response.status, 200);
  assert.equal(response.headers.has('x-robots-tag'), false);
  assert.equal(document.querySelector('form[data-checkout-form] input[name="email"]')!.getAttribute('value'), PAYMENT_TEST_OWNER_EMAIL);
  // The rehearsal does not depend on what the database holds for the owner's address.
  for (const paid of [{ plan: 'yearly', paidUntil: '2027-12-01T08:00:00.000Z' }, '503'] as const) {
    for (const locals of [READY, NOT_READY]) {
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

function plansSection(document: Document) {
  const sections = document.querySelectorAll('#pricing');
  assert.equal(sections.length, 1);
  return sections[0];
}

test('/teachers offers the purchase only when the rule is open for the visitor', async () => {
  const open = await render(teachersPage, '/teachers', 'anonymous', READY);
  assertPrivate(open.response);
  const offer = plansSection(open.document);
  assert.deepEqual([...offer.querySelectorAll('a[href^="/payment?plan="]')].map((link) => link.textContent.trim()), ['לבחירת המסלול החודשי', 'לבחירת המסלול השנתי']);
  assert.match(offer.textContent, new RegExp(`${PLANS.monthly.price}\\s*₪ לחודש`));
  assert.match(offer.textContent, new RegExp(`${PLANS.yearly.price}\\s*₪ לשנה`));

  for (const access of ['anonymous', 'google:teacher@example.test']) {
    const closed = await render(teachersPage, '/teachers', access, NOT_READY);
    assertPrivate(closed.response);
    const note = plansSection(closed.document);
    assert.match(note.textContent, /הגישה לכלי המורים היא בתשלום. הרכישה תיפתח בקרוב./, access);
    assert.equal(note.querySelector('a[href^="/payment?plan="], button, form'), null, access);
    assert.equal(closed.html.includes('href="/payment?plan='), false, access);
  }

  // Rehearsal: the owner sees the offer before it is open to everyone else.
  const owner = await render(teachersPage, '/teachers', 'google:' + PAYMENT_TEST_OWNER_EMAIL, NOT_READY);
  assert.equal(plansSection(owner.document).querySelectorAll('a[href^="/payment?plan="]').length, 2);
});

test('/teachers no longer promises the tools to anyone with a Google account, in either state', async () => {
  for (const locals of [READY, NOT_READY]) {
    const { html, document } = await render(teachersPage, '/teachers', 'anonymous', locals);
    const text = document.querySelector('main')!.textContent.replace(/\s+/g, ' ');
    for (const gone of ['נכנסים עם Google ומתחילים', 'דפים להדפסה בחינם', 'רק חשבון Google']) {
      assert.equal(html.includes(gone), false, gone);
    }
    assert.match(text, /חשבון Google וגישה בתשלום לאזור המורים\. אחרי ההתחברות והרכישה אפשר/);
    assert.match(html, /"text":"חשבון Google וגישה בתשלום לאזור המורים\./, 'the FAQ structured data carries the same answer');
    assert.equal(document.querySelector('main a[href="/teachers/start"]')!.textContent.trim().replace(/\s+/g, ' '), 'כבר יש לי גישה');
  }
});

test('only the preview teacher landing is marked noindex in its response', async () => {
  const preview = await render(teachersPage, 'http://localhost:4321/teachers', 'anonymous', NOT_READY);
  const production = await render(teachersPage, '/teachers', 'anonymous', READY);
  assert.equal(preview.response.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.ok(preview.document.querySelector('meta[name="robots"][content="noindex, nofollow"]'));
  assert.equal(production.response.headers.has('x-robots-tag'), false);
  assert.equal(production.document.querySelector('meta[name="robots"][content="noindex, nofollow"]'), null);
});

test('the public teacher page exposes its sales metadata, one H1 and matching FAQ structured data', async () => {
  const { document } = await render(teachersPage, '/teachers', 'anonymous', READY);
  assert.equal(document.title, 'אזור המורים – דפי עבודה במתמטיקה לכיתות א׳–ט׳ בכמה רגעים');
  assert.match(document.querySelector('meta[name="description"]')!.getAttribute('content')!, /כלי|כיתה/);
  assert.equal(document.querySelectorAll('main h1').length, 1);
  assert.ok(document.getElementById('teacher-start'), 'the existing skip target is in the new landing');
  assert.ok(document.getElementById('teacher-plans'), 'old links to the plan section still resolve');
  const schemas = [...document.querySelectorAll('script[type="application/ld+json"]')].map(tag => JSON.parse(tag.textContent));
  const faqs = schemas.filter(schema => schema['@type'] === 'FAQPage');
  assert.equal(faqs.length, 1);
  assert.equal(faqs[0].mainEntity.length, TEACHER_FAQ.length);
  const questions = [...document.querySelectorAll('main details')];
  assert.equal(questions.length, TEACHER_FAQ.length);
  questions.forEach((details, i) => {
    assert.equal(details.hasAttribute('open'), i === 0);
    const entry = faqs[0].mainEntity[i];
    assert.equal(details.querySelector('summary')!.textContent.trim(), entry.name);
    assert.equal(details.querySelector('p')!.textContent.trim(), entry.acceptedAnswer.text);
  });
  assert.ok(questions.at(-1)!.querySelector('a[href="/cancellation"]'));
});

test('the rendered cards, summary and consent return to regular prices together at Israeli midnight', async t => {
  const offerEnd = Date.parse('2027-01-01T00:00:00+02:00');
  let now = offerEnd - 1;
  t.mock.method(Date, 'now', () => now);
  const preview = 'https://abc123-noam-math-astro-poc-amiramnoam-130a.wix-site-host.com';
  for (const expired of [false, true]) {
    now = expired ? offerEnd : offerEnd - 1;
    const landing = (await render(teachersPage, preview + '/teachers', 'anonymous', NOT_READY)).document;
    for (const [plan, amount] of [['monthly', expired ? 39 : 30], ['yearly', expired ? 400 : 300]] as const) {
      const card = landing.querySelector(`a[href="/payment?plan=${plan}"]`)!.closest('article')!;
      assert.equal(Number(card.querySelector('.sales-price strong')!.textContent), amount);
      assert.equal(!!card.querySelector('del'), !expired);
      const checkout = (await render(paymentPage, preview + '/payment?plan=' + plan, 'anonymous', NOT_READY)).document;
      const form = checkout.querySelector('form[data-checkout-form]')!;
      assert.equal(form.getAttribute('data-preview'), '1');
      assert.equal(form.hasAttribute('action'), false);
      for (const selector of ['[data-plan-summary]', '[data-plan-consent]']) {
        const text = form.querySelector(selector)!.textContent;
        assert.match(text, new RegExp('\\b' + amount + '\\b'));
        if (expired) assert.doesNotMatch(text, /\b(?:30|300)\b|לחודש הראשון בלבד/);
      }
    }
  }
});
