/**
 * /teachers/subscription («המנוי שלי») and the subscription line in the
 * workspace headers, rendered through the real page code with the real
 * access modules. Only the site shell and the two things a page cannot reach
 * offline are substituted: Auth and the database (on globalThis.fetch), and
 * for /teachers/start the trial lookup and the landing body.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { test, type TestContext } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { transform as compileAstro } from '@astrojs/compiler';
import { build } from 'esbuild';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { parseHTML } from 'linkedom';
import { PLANS } from '../src/lib/checkout';
import { TEACHER_PRIVATE_HEADERS, TEACHER_SESSION_COOKIE } from '../src/lib/teacherAccess';
import { TEACHER_ACCESS_CONFIG as live } from '../src/lib/teacherAccessConfig';
import type { TeacherCancelNotice } from '../src/lib/teacherCancelNotice';
import { addCalendarMonth } from '../src/lib/teacherSubscription';
import { NOTICE_LIMIT_MS } from '../src/lib/teacherSubscriptionCancel';

const require = createRequire(import.meta.url);
const compileOptions = { internalURL: 'astro/compiler-runtime', resultScopedSlot: true,
  renderScript: true, resolvePath: async (specifier: string) => specifier };

async function compilePage(relative: string, trialActive = false, paidGenerationOpen?: boolean) {
  const file = fileURLToPath(new URL(relative, import.meta.url));
  const compiled = await compileAstro(readFileSync(file, 'utf8'), { ...compileOptions, filename: file });
  // The shell prints the props a page passes, so the title and the noindex choice are visible.
  const shell = await compileAstro(
    `<!doctype html><html lang="he" dir="rtl"><head><title>{Astro.props.title}</title><meta name="description" content={Astro.props.description} />{Astro.props.noindex && <meta name="robots" content="noindex, nofollow">}<slot name="seo-tags" /></head><body><slot /></body></html>`,
    compileOptions
  );
  const landing = await compileAstro('<section data-landing-stub></section>', compileOptions);
  const bundled = await build({
    stdin: { contents: compiled.code, loader: 'ts', resolveDir: dirname(file) },
    bundle: true, write: false, format: 'esm', platform: 'node',
    plugins: [{ name: 'subscription-page-test', setup(builder) {
      builder.onResolve({ filter: /BaseLayout\.astro$/ }, () => ({ path: 'shell', namespace: 'fixture' }));
      builder.onLoad({ filter: /^shell$/, namespace: 'fixture' }, () => ({ contents: shell.code, loader: 'ts' }));
      // /teachers/start only: its landing body and the trial lookup are not what is tested here.
      builder.onResolve({ filter: /TeacherLanding\.astro$/ }, () => ({ path: 'landing', namespace: 'fixture' }));
      builder.onLoad({ filter: /^landing$/, namespace: 'fixture' }, () => ({ contents: landing.code, loader: 'ts' }));
      builder.onResolve({ filter: /\/teacherGenerationStore$/ }, () => ({ path: 'trial', namespace: 'fixture' }));
      builder.onLoad({ filter: /^trial$/, namespace: 'fixture' }, () => ({ loader: 'js',
        contents: `export async function readPublicGenerationTrial() { return { active: ${trialActive} }; }` }));
      if (paidGenerationOpen !== undefined) {
        builder.onResolve({ filter: /\/teacherLandingContent$/ }, () => ({ path: 'landingContent', namespace: 'fixture' }));
        builder.onLoad({ filter: /^landingContent$/, namespace: 'fixture' }, () => ({ loader: 'js',
          contents: `export const PAID_GENERATION_OPEN = ${paidGenerationOpen};
            export function worksheetGeneratorAllowed(access) {
              return typeof access?.email === 'string' && access.email.trim().toLowerCase() === 'amiramnoam@gmail.com';
            }` }));
      }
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

const subscriptionPage = compilePage('../src/pages/teachers/subscription.astro');
const startPage = compilePage('../src/pages/teachers/start.astro');

const TEACHER = '99999999-2222-4333-8444-555555555555';
const TEACHER_EMAIL = 'Dana.Teacher@example.test';
const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString();

function sessionCookie(userId: string) {
  const token = 'header.' + Buffer.from(JSON.stringify({ sub: userId, iss: live.supabaseUrl + '/auth/v1',
    aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 600 })).toString('base64url') + '.synthetic-signature';
  return `${TEACHER_SESSION_COOKIE}=${token}`;
}

/** Auth and the database for one account. `paid` is what the status functions answer. */
function network(t: TestContext, userId: string, paid: unknown | (() => Response), marked?: unknown) {
  const calls: string[] = [];
  t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url === live.supabaseUrl + '/auth/v1/user') {
      calls.push('auth');
      const googleEmail = userId === live.ownerUserId ? 'amiramnoam@gmail.com' : TEACHER_EMAIL;
      return Response.json({ id: userId, email: 'primary@example.test', email_confirmed_at: '2026-01-01T00:00:00Z',
        app_metadata: { provider: 'google' },
        identities: [{ provider: 'google', user_id: userId, identity_data: { email: googleEmail } }] });
    }
    const rpc = url.startsWith(live.supabaseUrl + '/rest/v1/rpc/noam_teacher_access_') ? url.split('noam_teacher_access_')[1] : null;
    if (!rpc) throw new Error('unexpected request ' + url);
    assert.equal(init?.body, '{}');
    calls.push(rpc);
    if (rpc === 'cancel_notified') return Response.json(marked ?? {});
    assert.ok(rpc === 'bind' || rpc === 'status', rpc + ' is not called by a page view');
    return typeof paid === 'function' ? (paid as () => Response)() : Response.json(paid);
  });
  return calls;
}

async function render(page: Promise<unknown>, path: string, cookie: string | null, locals: Record<string, unknown> = {}) {
  const container = await AstroContainer.create();
  const response = await container.renderToResponse((await page) as Parameters<typeof container.renderToResponse>[0], {
    request: new Request('https://www.noamdoronmath.co.il' + path, { headers: cookie ? { cookie } : {} }),
    locals,
  });
  const html = await response.text();
  return { response, html, document: parseHTML(html).document };
}

function assertPrivate(response: Response) {
  for (const [key, value] of Object.entries(TEACHER_PRIVATE_HEADERS)) assert.equal(response.headers.get(key), value, key);
}
const clean = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();

function assertToolsFreePage(document: Document, html: string) {
  assert.equal(document.title, 'אזור המורים');
  const description = document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
  const main = document.querySelector('main#subscription')!;
  assert.equal(main.hasAttribute('data-tools-free'), true);
  assert.equal(clean(main.querySelector('h1')!.textContent), 'אזור המורים');
  const text = clean(document.body.textContent) + ' ' + description;
  for (const gone of ['מנוי', 'תשלום', 'מחיר', 'ש״ח', '39', '390']) assert.equal(text.includes(gone), false, gone);
  assert.equal(main.querySelector('[data-cancel], [data-subscription-line], .subscription-facts'), null);
  assert.ok(document.querySelector('[data-teacher-auth="workspace"] [data-teacher-logout]'));
  assert.ok(document.querySelector('a[href="/teachers/start"]'));
  assert.ok(document.querySelector('a[href="/teachers/games"]'));
  assert.equal(html.includes('/payment'), false);
}

test('the subscription address shows the free teacher tools and no plan', async (t) => {
  const start = Date.now() - 2 * DAY;
  const calls = network(t, TEACHER, { active: true, plan: 'monthly', expiresAt: iso(start + PLANS.monthly.grantDays * DAY),
    startsAt: iso(start), cancelRequestedAt: null, cancelNotifiedAt: null });
  const { response, html, document } = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER));
  assert.equal(response.status, 200);
  assertPrivate(response);
  assert.deepEqual(calls, ['auth', 'bind'], 'the page binds a paid row on entry, like the tools');
  assertToolsFreePage(document, html);
  assert.equal(document.title, 'אזור המורים');
  assert.ok(document.querySelector('meta[name="robots"][content="noindex, nofollow"]'));
});

test('the paid-plan page stays in the source and is not what a teacher sees', async (t) => {
  const source = readFileSync(new URL('../src/pages/teachers/subscription.astro', import.meta.url), 'utf8');
  assert.match(source, /data-cancel-confirm/);
  assert.match(source, /SITE_TOOLS_FREE/);
  const start = Date.now() - 2 * DAY;
  network(t, TEACHER, { active: true, plan: 'monthly', expiresAt: iso(start + PLANS.monthly.grantDays * DAY), startsAt: iso(start) });
  const { html, document } = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER));
  assertToolsFreePage(document, html);
  assert.equal(html.includes('data-cancel'), false);
});

test('a visitor who may not enter is redirected exactly as /teachers/start does', async (t) => {
  t.mock.method(console, 'error', () => {});
  const unpaidAnswer = { active: false, plan: null, expiresAt: null };
  for (const page of [subscriptionPage, startPage]) {
    // Not signed in: to sign-in, with a return path the sign-in page accepts,
    // back to the page that was asked for (QA 2.12.2026: not to the tools).
    t.mock.method(globalThis, 'fetch', async () => { throw new Error('an anonymous request contacts nothing'); });
    const anonymous = await render(page, '/teachers/subscription', null);
    assert.equal(anonymous.response.status, 303);
    assert.equal(anonymous.response.headers.get('location'), '/teachers/login?returnTo=%2Fteachers%2Fsubscription');
    assertPrivate(anonymous.response);
    assert.equal(anonymous.html, '');
    t.mock.restoreAll();
    t.mock.method(console, 'error', () => {});

    // Signed in without a paid period: the tools are free, so the page opens.
    network(t, TEACHER, unpaidAnswer);
    const unpaid = await render(page, '/teachers/subscription', sessionCookie(TEACHER));
    assert.equal(unpaid.response.status, 200);
    assert.equal(unpaid.response.headers.get('location'), null);
    assertPrivate(unpaid.response);
    assert.equal(unpaid.html.includes('מנוי'), false);
    assert.equal(unpaid.html.includes('תשלום'), false);
    t.mock.restoreAll();
    t.mock.method(console, 'error', () => {});

    // The paid period cannot be checked: a plain page and no redirect.
    network(t, TEACHER, () => new Response('{}', { status: 500 }));
    const down = await render(page, '/teachers/subscription', sessionCookie(TEACHER));
    assert.equal(down.response.status, 503);
    assert.equal(down.response.headers.has('location'), false);
    assert.match(down.html, /אזור המורים אינו זמין כרגע/);
    assert.equal(down.html.includes('המנוי שלי'), false);
    t.mock.restoreAll();
    t.mock.method(console, 'error', () => {});
  }
});

test('a cancellation the owner was not told about is reported again when the teacher opens the page', async (t) => {
  const start = Date.now() - 10 * DAY;
  const end = iso(addCalendarMonth(start));
  const requested = iso(Date.now() - DAY);
  const owed = { expiresAt: end, cancelRequestedAt: requested };
  const pending = { active: true, plan: 'monthly', expiresAt: end, startsAt: iso(start), cancelRequestedAt: requested, cancelNotifiedAt: null,
    renewing: false, pendingCancelNotice: owed };
  const sender = (accepted: boolean) => {
    const sent: TeacherCancelNotice[] = [];
    return { sent, sendTeacherCancelNotice: async (notice: TeacherCancelNotice) => { sent.push(notice); return accepted; } };
  };

  // The mail is accepted now: the mark is written with the teacher's session.
  let calls = network(t, TEACHER, pending, { ...pending, cancelNotifiedAt: iso(Date.now()), pendingCancelNotice: null });
  const accepted = sender(true);
  const first = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER), { sendTeacherCancelNotice: accepted.sendTeacherCancelNotice });
  assert.equal(first.response.status, 200);
  assert.deepEqual(accepted.sent, [{ email: TEACHER_EMAIL, paidUntil: end, cancelRequestedAt: requested }]);
  assert.deepEqual(calls, ['auth', 'bind', 'cancel_notified']);
  assertToolsFreePage(first.document, first.html);
  t.mock.restoreAll();

  // Under a yearly headline the status row carries no cancellation at all; the owed notice is still found and sent.
  const yearEnd = iso(Date.now() + 300 * DAY);
  const yearly = { active: true, plan: 'yearly', expiresAt: yearEnd, startsAt: iso(Date.now() - 65 * DAY), cancelRequestedAt: null, cancelNotifiedAt: null,
    renewing: false, pendingCancelNotice: owed };
  calls = network(t, TEACHER, yearly, { ...yearly, pendingCancelNotice: null });
  const beside = sender(true);
  const besidePage = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER), { sendTeacherCancelNotice: beside.sendTeacherCancelNotice });
  assertToolsFreePage(besidePage.document, besidePage.html);
  assert.deepEqual(beside.sent, [{ email: TEACHER_EMAIL, paidUntil: end, cancelRequestedAt: requested }], 'the cancelled month, not the yearly period');
  assert.deepEqual(calls, ['auth', 'bind', 'cancel_notified']);
  t.mock.restoreAll();

  // Still failing, or no mail key: the page is served, one line is logged, nothing is marked.
  for (const locals of [{ sendTeacherCancelNotice: sender(false).sendTeacherCancelNotice }, { sendTeacherCancelNotice: null }, {}]) {
    const lines: string[] = [];
    t.mock.method(console, 'error', (line: string) => lines.push(line));
    calls = network(t, TEACHER, pending);
    const page = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER), locals);
    assert.equal(page.response.status, 200);
    assertToolsFreePage(page.document, page.html);
    assert.deepEqual(calls, ['auth', 'bind']);
    assert.deepEqual(lines.map((line) => JSON.parse(line)), [{ event: 'teacher-subscription-cancel', code: 'OWNER_MAIL_FAILED' }]);
    for (const line of lines) assert.doesNotMatch(line, /@|Dana|header\./);
    t.mock.restoreAll();
  }

  // Reported, or never cancelled: no mail on a visit. The database's "nothing is owed" is final, whatever the row it chose carries.
  for (const paid of [{ ...pending, cancelNotifiedAt: requested, pendingCancelNotice: null }, { ...pending, pendingCancelNotice: null },
    { ...pending, cancelRequestedAt: null, renewing: true, pendingCancelNotice: null }]) {
    calls = network(t, TEACHER, paid);
    const quiet = sender(true);
    await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER), { sendTeacherCancelNotice: quiet.sendTeacherCancelNotice });
    assert.equal(quiet.sent.length, 0);
    assert.deepEqual(calls, ['auth', 'bind']);
    t.mock.restoreAll();
  }
});

test('the page is never held on the mail', async (t) => {
  const start = Date.now() - 10 * DAY;
  const end = iso(addCalendarMonth(start));
  const requested = iso(Date.now() - DAY);
  const pending = { active: true, plan: 'monthly', expiresAt: end, startsAt: iso(start), cancelRequestedAt: requested, cancelNotifiedAt: null,
    renewing: false, pendingCancelNotice: { expiresAt: end, cancelRequestedAt: requested } };

  // Where the host keeps work alive after the response, the notice is handed to it and the page does not wait at all.
  let calls = network(t, TEACHER, pending, { ...pending, pendingCancelNotice: null });
  let release!: (accepted: boolean) => void;
  const jobs: Promise<unknown>[] = [];
  let started = Date.now();
  const kept = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER), {
    sendTeacherCancelNotice: () => new Promise<boolean>((resolve) => { release = resolve; }),
    runtime: { ctx: { waitUntil(job: Promise<unknown>) { jobs.push(job); } } },
  });
  assert.equal(kept.response.status, 200);
  assert.ok(Date.now() - started < 1500, 'served while the mail service has not answered');
  assert.equal(jobs.length, 1);
  assert.deepEqual(calls, ['auth', 'bind'], 'nothing is marked before the mail is accepted');
  assertToolsFreePage(kept.document, kept.html);
  release(true);
  await jobs[0];
  assert.deepEqual(calls, ['auth', 'bind', 'cancel_notified']);
  t.mock.restoreAll();

  // A host with no such thing, and a mail service that never answers: the page waits a short moment and is served.
  t.mock.method(console, 'error', () => {});
  calls = network(t, TEACHER, pending);
  started = Date.now();
  const bounded = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER), {
    sendTeacherCancelNotice: () => new Promise<boolean>(() => {}),
  });
  const waited = Date.now() - started;
  assert.equal(bounded.response.status, 200);
  assert.ok(waited >= NOTICE_LIMIT_MS.pageVisit - 200 && waited < NOTICE_LIMIT_MS.pageVisit + 2000, `waited ${waited} ms`);
  assert.equal(NOTICE_LIMIT_MS.pageVisit, 2500);
  assertToolsFreePage(bounded.document, bounded.html);
  assert.deepEqual(calls, ['auth', 'bind']);
});

test('the workspace header of /teachers/start does not mention a plan', async (t) => {
  const start = Date.now() - 2 * DAY;
  network(t, TEACHER, { active: true, plan: 'monthly', expiresAt: iso(start + PLANS.monthly.grantDays * DAY), startsAt: iso(start) });
  const monthly = await render(startPage, '/teachers/start', sessionCookie(TEACHER));
  assert.equal(monthly.response.status, 200);
  assertPrivate(monthly.response);
  const header = monthly.document.querySelector('.teacher-private-access[data-teacher-auth="workspace"]')!;
  assert.equal(header.querySelector('a[data-subscription-link]'), null);
  assert.equal(clean(header.textContent).includes('מנוי'), false);
  assert.equal(clean(header.textContent).includes('תשלום'), false);
  assert.ok(header.querySelector('[data-teacher-logout]'), 'the header keeps its other controls');
  // Noam, 3 Dec 2026: «כרגע תנעל את איזור המחולל». While PAID_GENERATION_OPEN is false a paid teacher has no way into the generator.
  assert.equal(monthly.document.querySelector('nav.teacher-tiles a[href^="/teachers/generate"]'), null, 'a paid teacher sees no generator link while it is closed');
  assert.equal(monthly.html.includes('אפשר להכין דפים בכל נושאי הקטלוג.'), false, 'paid subscribers do not see the full-catalog sentence');
  t.mock.restoreAll();

  const end = addCalendarMonth(start);
  network(t, TEACHER, { active: true, plan: 'monthly', expiresAt: iso(end), startsAt: iso(start), cancelRequestedAt: iso(Date.now() - DAY), cancelNotifiedAt: null });
  const cancelled = await render(startPage, '/teachers/start', sessionCookie(TEACHER), { sendTeacherCancelNotice: async () => { throw new Error('only the subscription page retries the notice'); } });
  assert.equal(cancelled.document.querySelector('a[data-subscription-link]'), null);
  t.mock.restoreAll();

  const yearEnd = Date.now() + 200 * DAY;
  network(t, TEACHER, { active: true, plan: 'yearly', expiresAt: iso(yearEnd) });
  const yearly = await render(startPage, '/teachers/start', sessionCookie(TEACHER));
  assert.equal(yearly.document.querySelector('a[data-subscription-link]'), null);
  t.mock.restoreAll();

  // The owner has no subscription, so no line.
  network(t, live.ownerUserId, () => { throw new Error('the owner is not looked up'); });
  const owner = await render(startPage, '/teachers/start', sessionCookie(live.ownerUserId));
  assert.equal(owner.response.status, 200);
  assert.equal(owner.document.querySelector('a[data-subscription-link]'), null);
  assert.equal(owner.html.includes('/teachers/subscription'), false);
});

test('/teachers/start includes the game library, and the generator is a link only when it opens for the visitor', async (t) => {
  network(t, TEACHER, { active: true, plan: 'yearly', expiresAt: iso(Date.now() + 200 * DAY) });
  const paidOpen = await render(compilePage('../src/pages/teachers/start.astro', false, true), '/teachers/start', sessionCookie(TEACHER));
  const openTiles = paidOpen.document.querySelector('nav.teacher-tiles')!;
  assert.equal(clean(openTiles.querySelector('#teacher-tiles-title')!.textContent), 'מה מכינים היום?');
  assert.equal(openTiles.querySelector('a[href^="/teachers/generate"]'), null, 'the old open flag does not show the generator to a paying teacher');
  assert.ok(openTiles.querySelector('a.teacher-tile[href="/teachers/games"]'));
  assert.ok(openTiles.querySelector('a.teacher-tile.featured[href="#teacher-start"]'));
  t.mock.restoreAll();

  network(t, TEACHER, { active: true, plan: 'yearly', expiresAt: iso(Date.now() + 200 * DAY) });
  // The page as it is built today: the generator is closed to subscribers (Noam, 3 Dec 2026).
  const paidClosed = await render(startPage, '/teachers/start', sessionCookie(TEACHER));
  const tiles = paidClosed.document.querySelector('nav.teacher-tiles')!;
  assert.equal(clean(tiles.querySelector('#teacher-tiles-title')!.textContent), 'מה מכינים היום?');
  assert.equal(tiles.querySelectorAll('.teacher-tile').length, 2);
  // The generator card is hidden. Page assembly and Eliyahu's games stay.
  assert.deepEqual([...tiles.querySelectorAll('.teacher-tile')].map(tile => tile.getAttribute('href')), ['#teacher-start', '/teachers/games']);
  assert.equal(tiles.querySelector('a[href^="/teachers/generate"]'), null);
  assert.equal(tiles.querySelector('.teacher-tile.soon'), null);
  assert.ok(tiles.querySelector('a.teacher-tile.featured[href="#teacher-start"]'), 'the bank is the main choice');
  // The picker (stubbed in this file) carries the target of that choice, and folds its explanations behind one line.
  const picker = readFileSync(new URL('../src/components/TeacherLanding.astro', import.meta.url), 'utf8');
  assert.match(picker, /<form id="teacher-start"[^>]*tabindex="-1"[^>]*aria-labelledby="picker-title"/);
  assert.match(picker, /<details class="landing-more">\s*<summary>[^<]+<\/summary>\s*<section id="how"[\s\S]*class="faqs"[\s\S]*<\/details>\s*<dialog/);
  t.mock.restoreAll();

  network(t, live.ownerUserId, () => { throw new Error('the owner is not looked up'); });
  const owner = await render(startPage, '/teachers/start', sessionCookie(live.ownerUserId));
  const generate = owner.document.querySelector('nav.teacher-tiles a.teacher-tile.featured[href="/teachers/generate"]')!;
  assert.equal(clean(generate.querySelector('strong')!.textContent), 'יוצרים שיעור עם AI');
  assert.equal(clean(generate.querySelector('.tile-badge')!.textContent), 'גרסת בטא');
  assert.match(clean(generate.textContent), /טיוטת דף עבודה.*מערך שיעור מלא עדיין בתכנון/);
  assert.equal(generate.querySelector('.trial-limit'), null);
  assert.equal(owner.document.querySelector('.teacher-tile.soon'), null);
  assert.equal(owner.document.querySelector('a.teacher-tile[href="#teacher-start"]')!.classList.contains('featured'), false);
  t.mock.restoreAll();

  network(t, TEACHER, { active: true, plan: 'yearly', expiresAt: iso(Date.now() + 200 * DAY) });
  const trial = await render(compilePage('../src/pages/teachers/start.astro', true, false), '/teachers/start', sessionCookie(TEACHER));
  assert.equal(trial.document.querySelector('a[href^="/teachers/generate"]'), null, 'a trial does not open the generator');
  assert.ok(trial.document.querySelector('a.teacher-tile[href="/teachers/games"]'));
  assert.ok(trial.document.querySelector('a.teacher-tile[href="#teacher-start"]'));
});

test('the generator and the wizard carry the same line, from the same paid-access answer', () => {
  const read = (path: string) => readFileSync(new URL('../src/pages/teachers/' + path, import.meta.url), 'utf8');
  const generate = read('generate.astro');
  assert.match(generate, /const subscription = !SITE_TOOLS_FREE && access\.ok \? describeSubscription\(access, Date\.now\(\)\) : null;/);
  assert.match(generate, /<nav class="generation-top" data-teacher-auth="workspace">[^\n]*\{subscription && <a href=\{TEACHER_SUBSCRIPTION_PATH\} data-subscription-link>\{subscription\.shortLine\}<\/a>\}<button type="button" data-teacher-logout>/);
  const app = read('app.ts');
  assert.match(app, /teacherChrome\(SITE_TOOLS_FREE \? null : describeSubscription\(access, Date\.now\(\)\)\?\.shortLine \?\? null\)/);
  assert.match(app, /`<a href="\$\{TEACHER_SUBSCRIPTION_PATH\}" data-subscription-link>\$\{escapeHtml\(subscriptionLine\)\}<\/a>`/);
  // Each page reads the paid period once; none of them asks the database a second time for the line.
  for (const source of [generate, app, read('start.astro'), read('subscription.astro')]) {
    assert.equal(source.split('requirePaidTeacher(').length - 1, 1);
  }
});
