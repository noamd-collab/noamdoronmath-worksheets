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
import { TEACHER_PRIVATE_HEADERS } from '../src/lib/teacherAccess';
import { PLANS, formatTeacherPrice, teacherOfferAt } from '../src/lib/checkout';

const require = createRequire(import.meta.url);


// Render the real page's server branches. Authentication itself has separate
// request/token tests; this fixture substitutes only its four possible results
// and the shared site shell, so it never contacts Auth, a worker or a model.
async function compileComponent(relative: string) {
  const file = new URL(relative,import.meta.url);
  const options = { internalURL: 'astro/compiler-runtime', resultScopedSlot: true,
    renderScript: true, resolvePath: async (specifier: string) => specifier };
  const compiled = await compileAstro(readFileSync(file, 'utf8'), {
    ...options, filename: fileURLToPath(file),
  });
  const shell = await compileAstro(`<!doctype html><html lang="he" dir="rtl"><head><title>{Astro.props.title}</title></head><body><slot /></body></html>`, options);
  const bundled = await build({
    stdin: { contents: compiled.code, loader: 'ts', resolveDir: dirname(fileURLToPath(file)) },
    bundle: true, write: false, format: 'esm', platform: 'node',
    plugins: [{ name: 'teacher-page-test', setup(builder) {
      // Local renderer has no Wix runtime binding for the optional demonstration video.
      builder.onResolve({ filter: /^astro:env\/server$/ }, () => ({ path: 'env', namespace: 'fixture' }));
      builder.onLoad({ filter: /^env$/, namespace: 'fixture' }, () => ({ contents: 'export const getSecret = () => undefined;', loader: 'js' }));
      builder.onResolve({ filter: /BaseLayout\.astro$/ }, () => ({ path: 'shell', namespace: 'fixture' }));
      builder.onResolve({ filter: /\/teacherAccess$/ }, () => ({ path: 'access', namespace: 'fixture' }));
      builder.onResolve({ filter: /\/teacherEntitlement$/ }, () => ({ path: 'access', namespace: 'fixture' }));
      builder.onLoad({ filter: /^shell$/, namespace: 'fixture' }, () => ({ contents: shell.code, loader: 'ts' }));
      builder.onLoad({ filter: /^access$/, namespace: 'fixture' }, () => ({ loader: 'js', contents: `
        export const TEACHER_PRIVATE_HEADERS = ${JSON.stringify(TEACHER_PRIVATE_HEADERS)};
        export const TEACHER_PURCHASE_PATH = '/payment';
        // 'teacher' is a paid account; 402 is a signed-in account that has not paid.
        export async function requirePaidTeacher(request, options) {
          if (!options || options.bind !== true) throw new Error('The page must bind a paid row to the account');
          const result = request.headers.get('x-test-access');
          if (result === 'owner' || result === 'teacher') return {ok:true,userId:'test-'+result,expiresAt:9999999999,
            entitlement: result === 'owner' ? 'owner' : 'paid'};
          const status = Number(result);
          if (![401,402,403,503].includes(status)) throw new Error('Missing access fixture');
          return {ok:false,status};
        }
      ` }));
      builder.onLoad({ filter: /\.astro$/ }, async (args) => ({
        contents: (await compileAstro(readFileSync(args.path, 'utf8'), { ...options, filename: args.path })).code,
        loader: 'ts', resolveDir: dirname(args.path),
      }));
      builder.onResolve({ filter: /\.css$|\?astro&type=style/ }, args => ({ path: args.path, namespace: 'style' }));
      builder.onLoad({ filter: /.*/, namespace: 'style' }, () => ({ contents: '', loader: 'js' }));
      builder.onResolve({ filter: /^astro\/(compiler-runtime|runtime\/)/ }, args => ({ path: pathToFileURL(require.resolve(args.path)).href, external: true }));
    } }],
  });
  return (await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`)).default;
}
const component = compileComponent('../src/pages/teachers/generate.astro');
const landing = compileComponent('../src/components/TeacherComingSoon.astro');

test('the verified public trial is offered only in its window alongside the normal start link', async () => {
  const container = await AstroContainer.create();
  for (const active of [true, false]) {
    const html = await container.renderToString(await landing, {
      props: { trial: { active, startsAt: '2026-11-22T15:00:00Z', endsAt: '2026-11-25T15:00:00Z' }, paidGeneration: false },
    });
    const document = parseHTML(html).document;
    assert.ok(document.querySelector('a[href="/teachers/start"]'));
    const freeTrial = document.querySelector('a[href="/teachers/generate"]');
    assert.equal(Boolean(freeTrial), active);
    if (active) {
      assert.match(freeTrial!.textContent, /ליצירת דף עבודה בחינם/);
      assert.match(document.querySelector('main')!.textContent, /5 דפים בסך הכול לכל חשבון Google/);
      assert.match(document.querySelector('time')!.textContent, /17:00/);
    }
  }
});

// The visible word budget includes the paid-tool description and Noam's introduction.
test('the public landing keeps both choices visible and the remaining details folded', async () => {
  const container = await AstroContainer.create();
  const Landing = await landing;
  const dates = { startsAt: '2026-11-22T15:00:00Z', endsAt: '2026-11-25T15:00:00Z' };
  const words = (root: { textContent: string | null }) => (root.textContent ?? '').trim().split(/\s+/).filter(Boolean).length;
  const visibleWordLimit = 108;

  for (const paymentOpen of [true, false]) {
    const document = parseHTML(await container.renderToString(Landing, { props: { trial: { active: false, ...dates }, paymentOpen, paidGeneration: false } })).document;
    const main = document.querySelector('main')!;
    const folded = [...main.querySelectorAll('details.sales-fold')];
    const unfolded = words(main) - folded.reduce((sum, fold) => sum + words(fold), 0);
    const titles = folded.reduce((sum, fold) => sum + words(fold.querySelector('summary')!), 0);
    assert.ok(unfolded + titles <= visibleWordLimit, `${unfolded + titles} words are visible before any click`);
    assert.equal(main.querySelectorAll('section').length, 2);
    assert.equal(folded.some(fold => fold.hasAttribute('open')), false, 'nothing is open before a click');
    assert.equal(main.querySelectorAll('.sales-choice').length, 2);
    assert.equal(main.querySelectorAll('.sales-choice.featured').length, 1, 'one main choice');

    const soon = main.querySelector('.sales-choice.soon')!;
    assert.equal(soon.tagName, 'A');
    assert.equal(main.querySelector('.sales-choices')!.firstElementChild?.getAttribute('data-teacher-cta'), 'choice_bank');
    assert.match(soon.textContent!, /יוצרים שיעור עם AI/);
    assert.match(soon.textContent!, /גרסת בטא/);
    assert.match(soon.textContent!, /מערך שיעור מלא עדיין בתכנון/);
    assert.equal(soon.querySelector('.sales-go')!.textContent!.trim(), 'לאזור המורים');
    assert.equal(main.querySelector('a[href^="/teachers/generate"]'), null);
    const bank = main.querySelector('a.sales-choice.featured[href="/teachers/start"]')!;
    assert.equal(soon.getAttribute('href'), bank.getAttribute('href'));
    assert.match(bank.textContent!, /בונים דף מותאם אישית/);

    const pricing = document.querySelector('#pricing')!;
    assert.equal(pricing.tagName, 'DETAILS', 'prices are available to read even when payment is closed');
    assert.ok(pricing.querySelector('summary')!.textContent!.includes(formatTeacherPrice(teacherOfferAt().prices.yearly)));
    const faq = folded.at(-1)!;
    assert.match(faq.querySelector('summary')!.textContent!, /שאלות נפוצות/);
    assert.ok(faq.querySelectorAll('details').length >= 4, 'the questions stay on the page for readers and for search');
    // No demo video is configured in this fixture, so no empty player is offered.
    assert.equal(main.querySelector('[data-teacher-demo]'), null);
    for (const gone of ['כאן תופיע פסקת ההיכרות שלי', 'מספיק עם גזור-הדבק']) assert.equal(main.textContent!.includes(gone), false, gone);
  }

  // Inside a trial (with paidGeneration false) the generator is the main choice and the bank the second one.
  const trial = parseHTML(await container.renderToString(Landing, { props: { trial: { active: true, ...dates }, paymentOpen: true, paidGeneration: false } })).document;
  const generate = trial.querySelector('a.sales-choice.featured[href="/teachers/generate"]')!;
  assert.match(generate.textContent!, /יוצרים שיעור עם AI/);
  assert.equal(trial.querySelector('.sales-choices')!.firstElementChild, generate);
  assert.equal(trial.querySelector('.sales-choice.soon'), null);
  assert.equal(trial.querySelector('a.sales-choice[href="/teachers/start"]')!.classList.contains('featured'), false);

  // Noam, 2 Dec 2026: «המנוי כולל יצירה ב-AI»; on 3 Dec 2026 he closed it again: «כרגע תנעל את
  // איזור המחולל ותרשום ״בקרוב!!!״». The default rendering is the closed one; paidGeneration: true
  // is the page as it will be when the generator opens again.
  const text = (html: string) => parseHTML(html).document.querySelector('main')!.textContent!.replace(/\s+/g, ' ');
  const beforeOpen = text(await container.renderToString(Landing, { props: { trial: { active: false, ...dates }, paymentOpen: true, paidGeneration: false } }));
  assert.match(beforeOpen, /יצירת דפים חדשים עם AI: בקרוב!!!/);
  assert.equal(text(await container.renderToString(Landing, { props: { trial: { active: false, ...dates }, paymentOpen: true } })), beforeOpen, 'closed by default');
  assert.equal(beforeOpen.includes('אינה כלולה במנוי'), false);
  assert.equal(beforeOpen.includes('המנוי כולל'), false, 'no promise before the generator opens for a subscription');
  const included = await container.renderToString(Landing, { props: { trial: { active: false, ...dates }, paymentOpen: true, paidGeneration: true } });
  assert.match(text(included), /המנוי כולל יצירת דפים חדשים עם AI\./);
  const paid = parseHTML(included).document;
  const paidMain = paid.querySelector('main')!;
  const paidFolded = [...paidMain.querySelectorAll('details.sales-fold')];
  const paidVisibleWords = words(paidMain) - paidFolded.reduce((sum, fold) => sum + words(fold), 0) + paidFolded.reduce((sum, fold) => sum + words(fold.querySelector('summary')!), 0);
  assert.ok(paidVisibleWords <= visibleWordLimit, `${paidVisibleWords} words are visible before any click`);
  const open = paid.querySelector('a.sales-choice.featured[href="/teachers/generate"]')!;
  assert.match(open.querySelector('.sales-go')!.textContent!, /כניסה למחולל/);
  assert.equal(open.textContent!.includes('בחינם'), false);
  assert.equal(paid.querySelector('.sales-choice.soon'), null);
  assert.match(paid.querySelector('#pricing .sales-plan ul')!.textContent!, /יצירת דפים חדשים עם AI/);
});

test('the public landing always shows prices and links only to available plans', async () => {
  const container = await AstroContainer.create();
  const Landing = await landing;
  const trial = { active: false, startsAt: '2026-11-22T15:00:00Z', endsAt: '2026-11-25T15:00:00Z' };
  const section = (html: string) => parseHTML(html).document.querySelector('#pricing')!;
  const closed = await container.renderToString(Landing, { props: { trial } });
  assert.equal(section(closed).outerHTML, section(await container.renderToString(Landing, { props: { trial, paymentOpen: false } })).outerHTML);
  assert.equal(section(closed).querySelector('a[href^="/payment"], button, form'), null);
  assert.match(section(closed).textContent, /הרכישה במסלול הזה תיפתח בקרוב/);
  assert.ok(section(closed).textContent.includes(formatTeacherPrice(teacherOfferAt().prices.yearly)));

  const open = await container.renderToString(Landing, { props: { trial, paymentOpen: true } });
  const offer = section(open);
  const text = offer.textContent.replace(/\s+/g, ' ');
  assert.equal(offer.querySelectorAll('a[href^="/payment"]').length, 2);
  assert.equal(offer.querySelector('button, input, form'), null);
  assert.match(text, new RegExp(`${PLANS.monthly.price}\\s*ש״ח לחודש`));
  assert.match(text, new RegExp(`${teacherOfferAt().regular.yearly}\\s*ש״ח לשנה`));
  assert.ok(text.includes('הוראת קבע שמתחדשת כל חודש, עד שמבטלים'));
  assert.match(text, /נשארים בחינם/);
  assert.equal(text.includes('/'), false, 'no price or fraction is written with a slash');
  assert.equal(/Grow|pay\.grow/.test(offer.outerHTML), false, 'the plan provider URLs never reach the landing');
});

async function render(access: 'owner' | 'teacher' | '401' | '402' | '403' | '503', search = '') {
  const container = await AstroContainer.create();
  const response = await container.renderToResponse(await component, {
    request: new Request('https://teachers.test/teachers/generate'+search, { headers: { 'x-test-access': access } }),
  });
  for (const [key, value] of Object.entries(TEACHER_PRIVATE_HEADERS)) assert.equal(response.headers.get(key), value);
  const html = await response.text();
  return { response, html, document: parseHTML(html).document };
}

// Noam, 3 Dec 2026: «כרגע תנעל את איזור המחולל ותרשום ״בקרוב!!!״». A paying teacher sees only that.
for (const search of ['', '?view=history']) test('while the generator is closed, a paying teacher sees only «בקרוב!!!» at /teachers/generate'+search, async () => {
  const { response, document } = await render('teacher', search);
  assert.equal(response.status, 200);
  const main = document.querySelector('main[data-generator-locked]')!;
  assert.equal(main.querySelector('.coming-soon-big')!.textContent!.trim(), 'בקרוב!!!');
  assert.deepEqual([...main.querySelectorAll('a')].map(a => a.getAttribute('href')), ['/teachers/start']);
  assert.equal(document.querySelectorAll('form,#create-button,#generation-jobs,#generation-history,script[src^="/teachers/generation-v3.js"],script[src^="/teachers/personal-drive"]').length, 0);
});

test('a denied identity receives a Google sign-in prompt and no private form or scripts', async () => {
  const { response, document } = await render('403');
  assert.equal(response.status, 403);
  assert.match(document.querySelector('main')!.textContent, /חשבון Google מאומת/);
  assert.equal(document.querySelector('main a')!.getAttribute('href'), '/teachers/login?returnTo=%2Fteachers%2Fgenerate');
  assert.equal(document.querySelectorAll('form,script,#generation-jobs').length, 0);
});

for (const identity of ['owner'] as const) test(identity+' can access the generator and personal history', async () => {
  const { response, document } = await render(identity,'?view=history');
  assert.equal(response.status, 200);
  assert.equal(document.querySelector('#generation-form')!.getAttribute('data-draft-owner'), 'test-'+identity);
  assert.equal(document.querySelectorAll('#create-button').length, 1);
  const scripts = [...document.querySelectorAll('script[defer][src^="/teachers/"]')].map(script => script.getAttribute('src')!.split('?')[0]);
  assert.deepEqual(scripts.slice(-4), ['/teachers/personal-drive.js', '/teachers/personal-drive-ui.js', '/teachers/generation-delivery.js', '/teachers/generation-v3.js']);
  assert.ok(document.querySelector('#generation-history')!.hasAttribute('open'));
  assert.equal(
    document.querySelector('#generation-beta-notice')!.textContent.trim(),
    'המחולל נמצא כעת בשלבי פיתוח והרצה — מומלץ לעבור על הדף לפני הדפסה, ועדיין אין לצפות לתוצאות מושלמות בכל הנושאים',
  );
});

test('anonymous history link retains the requested view through sign-in', async()=>{
  const { response }=await render('401','?view=history');
  assert.equal(response.headers.get('location'),'/teachers/login?returnTo=%2Fteachers%2Fgenerate%3Fview%3Dhistory');
});

test('anonymous visitors retain the login redirect and exact generator return path', async () => {
  const { response, html } = await render('401');
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), '/teachers/login?returnTo=%2Fteachers%2Fgenerate');
  assert.equal(html, '');
});

test('a signed-in teacher who has not paid is sent to the purchase page and receives no generator', async () => {
  for (const search of ['', '?view=history']) {
    const { response, html } = await render('402', search);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('location'), '/payment');
    assert.equal(html, '');
  }
});

test('an auth outage remains 503 rather than a false coming-soon or owner page', async () => {
  const { response, html } = await render('503');
  assert.equal(response.status, 503);
  assert.equal(response.headers.has('location'), false);
  assert.equal(html, '');
});
