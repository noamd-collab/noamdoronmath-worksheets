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
import { teacherPricingOffer } from '../src/lib/teacherPricingOffer';
import { TEACHER_SAMPLE } from '../src/lib/teacherLandingContent';

const require = createRequire(import.meta.url);


// Render the real page's server branches. Authentication itself has separate
// request/token tests; this fixture substitutes only its four possible results
// and the shared site shell, so it never contacts Auth, a worker or a model.
async function compileComponent(relative: string, videoSettings: Record<string, string> = {}) {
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
      builder.onLoad({ filter: /^env$/, namespace: 'fixture' }, () => ({ contents: 'const values = ' + JSON.stringify(videoSettings) + '; export const getSecret = name => values[name];', loader: 'js' }));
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

test('the public page opens the real worksheet and the member workspace without promising generation', async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(await landing);
  const doc = parseHTML(html).document;
  assert.equal(doc.querySelector('h1')!.textContent.trim(), 'דף עבודה שמתאים לכיתה שלכם, בלי להתחיל מאפס');
  assert.equal(doc.querySelector('[data-teacher-cta="hero_pricing"]')!.getAttribute('href'), '#pricing');
  assert.equal(doc.querySelector('[data-teacher-cta="hero_sample"]')!.getAttribute('href'), TEACHER_SAMPLE.pdf);
  assert.equal(doc.querySelector('[data-teacher-cta="hero_start"]')!.getAttribute('href'), '/teachers/start');
  assert.equal(doc.querySelector('#teacher-demo img')!.getAttribute('src'), TEACHER_SAMPLE.poster);
  assert.equal(doc.querySelector('#teacher-demo a')!.getAttribute('href'), TEACHER_SAMPLE.pdf);
  assert.equal(doc.querySelector('#teacher-demo button, video, iframe, a[href^="/teachers/generate"]'), null);
  assert.match(doc.querySelector('main')!.textContent, /בפיתוח ואינו כלול במנוי/);
  assert.ok(doc.querySelector('a[href="/worksheets"]'));
});

test('a supplied recording needs Hebrew captions, uses its real worksheet poster and leaves playback to the visitor', async () => {
  const container = await AstroContainer.create();
  const renderMedia = async (url: string, captions: string) => {
    const Video = await compileComponent('../src/components/TeacherSalesVideo.astro', {
      TEACHERS_VIDEO_URL: url, TEACHERS_VIDEO_CAPTIONS: captions,
    });
    return parseHTML(await container.renderToString(Video, { request: new Request('https://example.test/teachers') })).document;
  };
  const missingCaptions = await renderMedia('/demo.mp4', '');
  assert.equal(missingCaptions.querySelector('video, iframe, button'), null);
  assert.ok(missingCaptions.querySelector('a[href="' + TEACHER_SAMPLE.pdf + '"]'));
  const supplied = await renderMedia('/demo.mp4', '/teachers/demo.he.vtt');
  const video = supplied.querySelector('video')!;
  assert.ok(video.hasAttribute('controls'));
  assert.equal(video.hasAttribute('autoplay'), false);
  assert.equal(video.getAttribute('poster'), TEACHER_SAMPLE.poster);
  assert.equal(video.querySelector('track[kind="captions"][srclang="he"][default]')!.getAttribute('src'), '/teachers/demo.he.vtt');
  const embed = await renderMedia('https://youtu.be/jNQXAC9IVRw', 'he');
  assert.equal(embed.querySelector('iframe'), null);
  const src = embed.querySelector('[data-teacher-demo]')!.getAttribute('data-src')!;
  assert.match(src, /cc_load_policy=1/);
  assert.doesNotMatch(src, /autoplay/);
});

test('the dated roadmap target disappears at midnight after December 15 in Israel', async () => {
  const container = await AstroContainer.create();
  for (const [date, expected] of [['2026-12-15T21:59:59Z', true], ['2026-12-15T22:00:00Z', false]] as const) {
    const rendered = await container.renderToString(await landing, { props: { now: Date.parse(date) } });
    const roadmap = parseHTML(rendered).document.querySelector('.sales-roadmap')!;
    assert.equal(roadmap.textContent.includes('שבוע עד שבועיים'), expected);
    assert.match(roadmap.textContent, /אליהו/);
    assert.match(roadmap.textContent, /תנאי הגישה למחולל יפורסמו כאן/);
    assert.equal(roadmap.querySelector('a')!.getAttribute('href'), 'mailto:noamd@noamdoronmath.co.il');
  }
});

test('the closed, regular and December preview plans present their correct charge and destination', async () => {
  const container = await AstroContainer.create();
  const now = Date.parse('2026-12-10T12:00:00Z');
  const regular = teacherPricingOffer(new URL('https://www.noamdoronmath.co.il/teachers'), now);
  const launch = teacherPricingOffer(new URL('http://localhost/teachers'), now);
  const content = async (offer: typeof regular, paymentOpen: boolean) => parseHTML(
    await container.renderToString(await landing, { props: { offer, paymentOpen, now } })
  ).document.querySelector('#pricing')!;
  const closed = await content(regular, false);
  assert.equal(closed.querySelector('a[href^="/payment"], button, form'), null);
  assert.match(closed.textContent, /הרכישה תיפתח בקרוב/);
  for (const offer of [regular, launch]) {
    const plans = await content(offer, !offer.launchPreview);
    assert.equal(plans.querySelectorAll('del').length, offer.launchPreview ? 2 : 0);
    for (const id of ['monthly', 'yearly'] as const) {
      const article = plans.querySelector('[aria-labelledby="teacher-plan-' + id + '"]')!;
      assert.equal(article.querySelector('.sales-price strong')!.textContent, String(offer[id].price));
      assert.equal(article.querySelector('a')!.getAttribute('href'), '/payment?plan=' + id);
      assert.equal(article.querySelector('.sales-price')!.nextElementSibling?.className, 'billing-terms');
      if (offer.launchPreview) assert.match(article.querySelector('del')!.textContent, new RegExp(String(offer[id].regularPrice)));
    }
    assert.match(plans.querySelector('.billing-terms')!.textContent, /(?:מתחדש אוטומטית|בחידוש אוטומטי)/);
    assert.match(plans.querySelector('.annual .billing-terms')!.textContent, /365 ימי גישה, ללא חידוש אוטומטי/);
    if (offer.launchPreview) {
      assert.match(plans.textContent, /לחודש הראשון בלבד/);
      assert.match(plans.textContent, /39 ₪ בכל חודש/);
    }
  }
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

test('a denied identity receives a Google sign-in prompt and no private form or scripts', async () => {
  const { response, document } = await render('403');
  assert.equal(response.status, 403);
  assert.match(document.querySelector('main')!.textContent, /חשבון Google מאומת/);
  assert.equal(document.querySelector('main a')!.getAttribute('href'), '/teachers/login?returnTo=%2Fteachers%2Fgenerate');
  assert.equal(document.querySelectorAll('form,script,#generation-jobs').length, 0);
});

for (const identity of ['owner','teacher'] as const) test(identity+' can access the generator and personal history', async () => {
  const { response, document } = await render(identity,'?view=history');
  assert.equal(response.status, 200);
  assert.equal(document.querySelector('#generation-form')!.getAttribute('data-draft-owner'), 'test-'+identity);
  assert.equal(document.querySelectorAll('#create-button').length, 1);
  assert.equal(document.querySelectorAll('script[src="/teachers/generation-v3.js"]').length, 1);
  assert.ok(document.querySelector('#generation-history')!.hasAttribute('open'));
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
