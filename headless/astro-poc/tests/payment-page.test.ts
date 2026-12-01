/**
 * /payment and the offer on /teachers, rendered through their real server
 * branches. Only three things are substituted: the site shell, the Google
 * identity (one of the results requireGoogleTeacher can return) and the trial
 * lookup. Nothing here contacts Auth, Grow or a database.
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
import { PLANS } from '../src/lib/checkout';
import { TEACHER_FAQ } from '../src/lib/teacherLandingContent';
import { PAYMENT_TEST_OWNER_EMAIL } from '../src/lib/paymentAccess';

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
const SIGN_IN_HREF = '/teachers/login?returnTo=%2Fteachers%2Fstart';

async function render(page: Promise<unknown>, path: string, access: string, locals: Record<string, unknown>) {
  const container = await AstroContainer.create();
  const response = await container.renderToResponse((await page) as Parameters<typeof container.renderToResponse>[0], {
    request: new Request('https://www.noamdoronmath.co.il' + path, { headers: { 'x-test-access': access } }),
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

    const plans = [...form.querySelectorAll('.co-plans .co-plan')].map((plan) => plan.textContent.replace(/\s+/g, ' ').trim());
    assert.equal(plans.length, 2);
    assert.match(plans[0], new RegExp(`^חודשי — ${PLANS.monthly.price} ש״ח לחודש`));
    assert.match(plans[0], /הוראת קבע/);
    assert.match(plans[1], new RegExp(`^שנתי — ${PLANS.yearly.price} ש״ח לשנה`));
    assert.match(plans[1], /תשלום אחד\. לא מתחדש אוטומטית\./);
    assert.deepEqual([...form.querySelectorAll('input[name="plan"]')].map((input) => input.getAttribute('value')), ['monthly', 'yearly']);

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
  assert.deepEqual([...form.querySelectorAll('input[name="plan"]')].map((input) => input.getAttribute('value')), ['monthly', 'yearly']);
  assert.equal(form.querySelectorAll('input[name="terms"][required]').length, 1);
  assert.equal(form.querySelectorAll('button[type="submit"]').length, 1);
  assert.equal(html.includes('pay.example'), false);
});

test('the owner can rehearse the form on /payment while it is closed to everyone else', async () => {
  const { response, document } = await render(paymentPage, '/payment', 'google:' + PAYMENT_TEST_OWNER_EMAIL, NOT_READY);
  assert.equal(response.status, 200);
  assert.equal(response.headers.has('x-robots-tag'), false);
  assert.equal(document.querySelector('form[data-checkout-form] input[name="email"]')!.getAttribute('value'), PAYMENT_TEST_OWNER_EMAIL);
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
  assert.deepEqual([...offer.querySelectorAll('a[href="/payment"]')].map((link) => link.textContent.trim()), ['לבחירת המסלול החודשי', 'לבחירת המסלול השנתי']);
  assert.match(offer.textContent, new RegExp(`${PLANS.monthly.price}\\s*ש״ח לחודש`));
  assert.match(offer.textContent, new RegExp(`${PLANS.yearly.price}\\s*ש״ח לשנה`));

  for (const access of ['anonymous', 'google:teacher@example.test']) {
    const closed = await render(teachersPage, '/teachers', access, NOT_READY);
    assertPrivate(closed.response);
    const note = plansSection(closed.document);
    assert.match(note.textContent, /הגישה לכלי המורים היא בתשלום. הרכישה תיפתח בקרוב./, access);
    assert.equal(note.querySelector('a[href="/payment"], button, form'), null, access);
    assert.equal(closed.html.includes('href="/payment"'), false, access);
  }

  // Rehearsal: the owner sees the offer before it is open to everyone else.
  const owner = await render(teachersPage, '/teachers', 'google:' + PAYMENT_TEST_OWNER_EMAIL, NOT_READY);
  assert.equal(plansSection(owner.document).querySelectorAll('a[href="/payment"]').length, 2);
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
    assert.equal(document.querySelector('main a[href="/teachers/start"]')!.textContent.trim().replace(/\s+/g, ' '), 'להתחיל להכין דפים');
  }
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
