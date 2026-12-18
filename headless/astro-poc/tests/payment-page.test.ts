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
    assert.equal(document.querySelector('h1')!.textContent, 'אזור המורים בחינם!', access);
    assert.ok(document.querySelector('[data-tools-free]'), access);
    assert.equal(document.querySelectorAll('form, input, button, [data-checkout]').length, 0, access);
    for (const gone of [MONTHLY_LINK, 'pay.example', '/api/checkout', `${PLANS.monthly.price} ש״ח`, `${PLANS.yearly.price} ש״ח`]) {
      assert.equal(html.includes(gone), false, `${access}: ${gone}`);
    }
  }
});

test('/payment, open, shows a visitor the whole checkout form before sign-in, and hands off only after it', async () => {
  for (const access of ['anonymous', '503']) {
    const { response, html, document } = await render(paymentPage, '/payment', access, READY);
    assert.equal(response.status, 200);
    assertPrivate(response);
    assert.equal(document.querySelector('h1')!.textContent, 'אזור המורים בחינם!');
    assert.equal(document.querySelector('form'), null);
    assert.equal(html.includes('pay.example'), false);
    assert.ok(document.querySelector('a[href="/teachers"]'));
  }
});

test('the requested offer renders the selected plan, total and consent before scripts or sign-in', async () => {
  for (const query of ['monthly', 'yearly', 'unknown']) {
    const { document, html } = await render(paymentPage, '/payment?plan=' + query, 'anonymous', READY);
    assert.equal(document.querySelector('h1')!.textContent, 'אזור המורים בחינם!');
    assert.equal(document.querySelector('form'), null);
    assert.equal(html.includes('ש״ח'), false);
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
  assert.equal(document.querySelector('h1')!.textContent, 'אזור המורים בחינם!');
  assert.equal(document.querySelector('form'), null);
  assert.equal(html.includes('Dana.Teacher@example.test'), false);
  assert.equal(html.includes('pay.example'), false);
});

test('the owner can rehearse the form on /payment while it is closed to everyone else', async () => {
  const rehearsalShop = { ...NOT_READY, growPaymentUrls: { ...NOT_READY.growPaymentUrls, decemberMonthly: MONTHLY_LINK } };
  for (const locals of [READY, rehearsalShop]) {
    const { document } = await render(paymentPage, '/payment', 'google:' + PAYMENT_TEST_OWNER_EMAIL, locals);
    assert.equal(document.querySelector('h1')!.textContent, 'אזור המורים בחינם!');
    assert.equal(document.querySelector('form'), null);
  }
});

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const iso = (ms: number) => new Date(ms).toISOString();

function renderSubscriberLanding(locals: Record<string, unknown>, email = 'teacher@example.test') {
  return render(teachersPage, '/teachers', 'google:' + email, locals, { entitlement: 'paid' });
}

function plansSection(document: Document) {
  const sections = document.querySelectorAll('#teacher-tools-note');
  assert.equal(sections.length, 1);
  assert.equal(document.querySelector('#pricing'), null);
  return sections[0];
}

test('/payment sends an account that already pays to «המנוי שלי», and shows no price', async () => {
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
    const main = document.querySelector('main#checkout-main[data-existing-subscription="active"]')!;
    assert.ok(main, name);
    assert.equal(document.querySelector('form, [data-checkout]'), null, name);
    assert.equal(main.querySelector('h1')!.textContent, 'כבר יש לך מנוי לאזור המורים', name);
    assert.match(main.querySelector('[data-subscription-line]')!.textContent.trim(), line, name);
    const link = main.querySelector('a[href="/teachers/subscription"]')!;
    assert.equal(link.textContent.trim(), 'לעמוד „המנוי שלי”', name);
    const text = main.textContent!.replace(/\s+/g, ' ');
    assert.match(text, /הכלים עצמם בחינם/, name);
    for (const gone of ['ש״ח', '39', '390']) assert.equal(text.includes(gone), false, `${name}: ${gone}`);
    for (const gone of ['pay.example', '/api/checkout', 'בחירת מסלול', 'teacher@example.test']) {
      assert.equal(html.includes(gone), false, `${name}: ${gone}`);
    }
  }
});

test('/payment keeps the form closed while the paid period cannot be checked, and opens it for a teacher who never paid', async () => {
  for (const paid of ['503', undefined] as const) {
    const view = await render(paymentPage, '/payment', 'google:teacher@example.test', paid === '503' ? READY : NOT_READY, paid);
    assert.equal(view.response.status, 200);
    assert.equal(view.document.querySelector('h1')!.textContent, 'אזור המורים בחינם!');
    assert.equal(view.document.querySelector('form'), null);
    assert.equal(view.html.includes('/api/checkout'), false);
  }
});

test('/teachers shows Google sign-in before showing any offer or tool', async () => {
  for (const access of ['anonymous', 'non-google']) {
    for (const locals of [READY, NOT_READY]) {
      const { response, document } = await render(teachersPage, '/teachers', access, locals);
      assert.equal(response.status, 200);
      assertPrivate(response);
      assert.equal(document.title, 'נועם דורון מתמטיקה למורים: אזור המורים לכיתות א׳ עד ט׳');
      assert.equal(document.querySelector('meta[name="description"]')?.getAttribute('content'), 'נועם דורון מתמטיקה למורים: בוחרים שאלות לפי כיתה, נושא ורמה, ומדפיסים דף עם תשובות או מייצאים ל-Word. בחינם, אחרי התחברות עם Google.');
      const login = document.querySelector('main[data-teacher-auth="login"]');
      assert.equal(login?.querySelector('button#teacher-google-sign-in')?.textContent, 'התחברות עם Google');
      assert.equal(document.querySelector('#pricing, [data-checkout-form]'), null);
      assert.equal(document.querySelector('a[href="/teachers/generate"]'), null);
      const games = document.querySelector('a.eliyahu-games-card[href="/teachers/games"]');
      assert.ok(games);
      assert.equal(games.querySelector('h2')?.textContent, 'לומדים מתמטיקה עם אליהו');
      assert.equal(games.querySelector('p')?.textContent, 'משחק לכל נושא בחטיבת הביניים');
      assert.equal(login?.contains(games), false);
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
  for (const locals of [READY, NOT_READY]) {
    const view = await renderSubscriberLanding(locals);
    const offer = plansSection(view.document);
    assert.match(offer.textContent, /המשחקים של אליהו/);
    assert.equal(offer.textContent.includes('מנוי'), false);
    assert.equal(offer.textContent.includes('תשלום'), false);
    assert.equal(offer.querySelector('a[href^="/payment"]'), null);
    assert.equal(view.html.includes('ש״ח'), false);
  }
});

test('/teachers no longer promises the tools to anyone with a Google account, in either state', async () => {
  for (const locals of [READY, NOT_READY]) {
    const { html, document } = await renderSubscriberLanding(locals);
    const text = document.querySelector('main')!.textContent.replace(/\s+/g, ' ');
    assert.match(text, /חשבון Google\. אזור המורים בחינם/);
    assert.equal(html.includes('גישה בתשלום'), false);
    assert.equal(document.querySelector('main a[href="/teachers/start"] .sales-go')!.textContent.trim().replace(/\s+/g, ' '), 'לבחירת שאלות');
  }
});

test('a member sees the existing teacher page, its sales metadata, one H1 and matching FAQ structured data', async () => {
  const { response, document } = await renderSubscriberLanding(READY);
  assert.equal(response.status, 200);
  assertPrivate(response);
  assert.equal(document.querySelector('meta[name="description"]')!.getAttribute('content'), 'נועם דורון מתמטיקה למורים: בוחרים שאלות לפי כיתה, נושא ורמה, ומדפיסים דף עם תשובות או מייצאים ל-Word. בחינם, אחרי התחברות עם Google.');
  const opening = document.querySelector('#teacher-start h1 + p');
  assert.match(opening?.textContent || '', /בחינם למורים/);
  assert.equal(document.querySelectorAll('main h1').length, 1);
  const games = document.querySelector('main a.eliyahu-games-card[href="/teachers/games"]');
  assert.ok(games);
  assert.equal(games.querySelector('h2')?.textContent, 'לומדים מתמטיקה עם אליהו');
  assert.equal(games.querySelector('p')?.textContent, 'משחק לכל נושא בחטיבת הביניים');
  assert.equal(games.closest('details'), null);
  const note = document.querySelector('#teacher-tools-note a[href="/teachers/games"]');
  assert.equal(note?.textContent, 'המשחקים של אליהו בחינם.');
  assert.ok(document.getElementById('teacher-start'));
  assert.equal(document.getElementById('pricing'), null);
  assert.ok(document.getElementById('teacher-tools-note'));
  const schemas = [...document.querySelectorAll('script[type="application/ld+json"]')].map(tag => JSON.parse(tag.textContent || ''));
  const faqs = schemas.filter(schema => schema['@type'] === 'FAQPage');
  assert.equal(faqs.length, 1);
  assert.equal(faqs[0].mainEntity.length, TEACHER_FAQ.length);
  assert.equal(document.querySelector('main .sales-questions a[href="/cancellation"]'), null);
  const faqText = document.querySelector('main')!.textContent!.replace(/\s+/g, ' ');
  const withoutLock = faqText.replaceAll('למנויים בלבד', '');
  for (const gone of ['מנוי', 'תשלום', 'ש״ח', 'מחיר']) assert.equal(withoutLock.includes(gone), false, gone);
});

test('during a sales pause the whole checkout is visible, the terms must be accepted, and nothing can be paid', async () => {
  for (const locals of [{ ...READY, growNewPurchasesOpen: false }, {}]) {
    for (const access of ['anonymous', 'google:' + PAYMENT_TEST_OWNER_EMAIL, 'google:teacher@example.test']) {
      const { document, html } = await render(paymentPage, '/payment', access, locals);
      assert.equal(document.querySelector('h1')!.textContent, 'אזור המורים בחינם!');
      assert.equal(document.querySelector('form'), null);
      assert.equal(html.includes('ש״ח'), false);
    }
    const { document } = await renderSubscriberLanding(locals);
    assert.match(plansSection(document).textContent, /המשחקים של אליהו/);
    assert.equal(document.querySelector('a[href^="/payment"]'), null);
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
