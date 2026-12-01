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
import business from '../src/data/business.json';
import { PLANS } from '../src/lib/checkout';
import { TEACHER_PRIVATE_HEADERS, TEACHER_SESSION_COOKIE } from '../src/lib/teacherAccess';
import { TEACHER_ACCESS_CONFIG as live } from '../src/lib/teacherAccessConfig';
import type { TeacherCancelNotice } from '../src/lib/teacherCancelNotice';
import { addCalendarMonth, formatSubscriptionDate } from '../src/lib/teacherSubscription';

const require = createRequire(import.meta.url);
const compileOptions = { internalURL: 'astro/compiler-runtime', resultScopedSlot: true,
  renderScript: true, resolvePath: async (specifier: string) => specifier };

async function compilePage(relative: string) {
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
        contents: 'export async function readPublicGenerationTrial() { return { active: false }; }' }));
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
      return Response.json({ id: userId, email: 'primary@example.test', email_confirmed_at: '2026-01-01T00:00:00Z',
        app_metadata: { provider: 'google' },
        identities: [{ provider: 'google', user_id: userId, identity_data: { email: TEACHER_EMAIL } }] });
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

test('«המנוי שלי» shows a renewing monthly plan, what was bought, and a cancel button with a confirmation step on the page', async (t) => {
  const start = Date.now() - 2 * DAY;
  const calls = network(t, TEACHER, { active: true, plan: 'monthly', expiresAt: iso(start + PLANS.monthly.grantDays * DAY),
    startsAt: iso(start), cancelRequestedAt: null, cancelNotifiedAt: null });
  const { response, html, document } = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER));
  assert.equal(response.status, 200);
  assertPrivate(response);
  assert.deepEqual(calls, ['auth', 'bind'], 'the page binds a paid row on entry, like the tools');
  assert.equal(document.title, 'המנוי שלי | אזור המורים');
  assert.ok(document.querySelector('meta[name="robots"][content="noindex, nofollow"]'));
  const main = document.querySelector('main#subscription')!;
  assert.equal(main.getAttribute('data-subscription-state'), 'monthly-active');
  assert.equal(main.querySelector('h1')!.textContent, 'המנוי שלי');
  assert.equal(document.querySelectorAll('h1').length, 1);

  const nextCharge = formatSubscriptionDate(addCalendarMonth(start));
  const line = main.querySelector('[data-subscription-line]')!;
  assert.equal(clean(line.textContent), `מנוי חודשי פעיל. החיוב הבא: ${nextCharge}. אפשר לבטל בכל עת.`);
  assert.equal(line.getAttribute('tabindex'), '-1', 'the sentence can take focus after a cancellation');

  const facts = Object.fromEntries([...main.querySelectorAll('.subscription-facts > div')].map((row) =>
    [clean(row.querySelector('dt')!.textContent), clean(row.querySelector('dd')!.textContent)]));
  assert.deepEqual(facts, {
    'המסלול': `מסלול חודשי — ${PLANS.monthly.price} ש״ח לחודש, בהוראת קבע שמתחדשת כל חודש עד שמבטלים`,
    'החשבון': TEACHER_EMAIL,
    'התשלום האחרון': formatSubscriptionDate(start),
    'התשלום האחרון מכסה עד': nextCharge,
  });

  // The first button only opens the confirmation; nothing is sent before the second.
  const section = main.querySelector('section[data-cancel]')!;
  assert.equal(clean(section.querySelector('h2')!.textContent), 'ביטול המנוי');
  assert.match(clean(section.textContent), /אפשר לבטל בכל עת, בלי לנמק ובלי דמי ביטול\. הביטול עוצר את החידוש החודשי, והגישה נשארת עד סוף החודש ששולם\./);
  const open = section.querySelector('button[data-cancel-open]')!;
  assert.equal(clean(open.textContent), 'ביטול המנוי');
  assert.equal(open.getAttribute('type'), 'button');
  assert.equal(open.getAttribute('aria-expanded'), 'false');
  const panel = section.querySelector('[data-cancel-panel]')!;
  assert.equal(open.getAttribute('aria-controls'), panel.getAttribute('id'));
  assert.equal(panel.hasAttribute('hidden'), true, 'the confirmation is closed until the teacher asks to cancel');
  assert.equal(clean(panel.querySelector('h3')!.textContent), 'לבטל את המנוי החודשי?');
  const statements = [...panel.querySelectorAll('li')].map((item) => clean(item.textContent));
  assert.deepEqual(statements, [
    `המנוי יסתיים ב־${nextCharge}. עד אז הגישה שלך לאזור המורים נשארת פתוחה.`,
    'לא יהיה חיוב נוסף.',
    `בקשה להחזר כספי מגישים לפי מדיניות הביטול, בדוא״ל ${business.email} או בטלפון ${business.phone}.`,
  ]);
  assert.ok(panel.querySelector('a[href="/cancellation"]'));
  assert.ok(panel.querySelector(`a[href="mailto:${business.email}"]`));
  assert.ok(panel.querySelector(`a[href="tel:${business.phoneHref}"]`));
  assert.deepEqual([...panel.querySelectorAll('button')].map((button) => [clean(button.textContent), button.getAttribute('type')]),
    [['כן, לבטל את המנוי', 'button'], ['להשאיר את המנוי', 'button']]);
  assert.equal(section.getAttribute('data-cancel-fallback'),
    `לא הצלחנו לרשום את הביטול כרגע. אפשר לנסות שוב בעוד כמה דקות. ביטול בדוא״ל ${business.email} או בטלפון ${business.phone} תקף תמיד.`);
  const status = section.querySelector('[data-cancel-status]')!;
  assert.equal(status.getAttribute('role'), 'status');
  assert.equal(status.getAttribute('aria-live'), 'polite');
  assert.match(clean(section.querySelector('noscript')!.textContent), /אפשר לבטל גם בדוא״ל .* או בטלפון/);
  // What the page shows once the cancellation is recorded is already there, hidden.
  const after = main.querySelector('[data-cancelled-note]')!;
  assert.equal(after.hasAttribute('hidden'), true);
  assert.match(clean(after.textContent), /בקשה להחזר כספי מגישים לפי מדיניות הביטול/);

  assert.equal(document.querySelectorAll('form').length, 0, 'nothing on the page submits by itself');
  assert.ok(document.querySelector('[data-teacher-auth="workspace"] [data-teacher-logout]'));
  assert.ok(document.querySelector('a[href="/teachers/start"]'));
  assert.equal(html.includes('/payment'), false, 'a paying teacher is not sent to buy again');
  assert.equal(/\d\s*\/\s*\d/.test(clean(main.textContent)), false, 'no date or fraction is written with a slash');
});

/**
 * Run the page's own script against the rendered page. The script is plain
 * browser code with no imports, so it is taken from the page file as written.
 */
function runPageScript(html: string, fetcher: (url: string, init: RequestInit) => Promise<Response>) {
  const source = readFileSync(new URL('../src/pages/teachers/subscription.astro', import.meta.url), 'utf8');
  const script = source.slice(source.indexOf('<script>') + '<script>'.length, source.indexOf('</script>'));
  assert.ok(script.includes('data-cancel-confirm') && !/^\s*import /m.test(script));
  const dom = parseHTML(html);
  const requests: Array<{ url: string; init: RequestInit }> = [];
  const focused: Element[] = [];
  for (const element of dom.document.querySelectorAll('[tabindex], button')) {
    (element as unknown as { focus: () => void }).focus = () => { focused.push(element); };
  }
  new Function('document', 'fetch', 'HTMLElement', 'HTMLButtonElement', script)(
    dom.document,
    (url: string, init: RequestInit) => { requests.push({ url, init }); return fetcher(url, init); },
    dom.HTMLElement, dom.HTMLButtonElement);
  const find = (selector: string) => dom.document.querySelector(selector)!;
  const click = (selector: string) => find(selector).dispatchEvent(new dom.Event('click'));
  return { document: dom.document, requests, focused, find, click, settle: () => new Promise((resolve) => setTimeout(resolve, 5)) };
}

test('the confirmation is a step on the page: the first button sends nothing, the second sends one request', async (t) => {
  const start = Date.now() - 2 * DAY;
  network(t, TEACHER, { active: true, plan: 'monthly', expiresAt: iso(start + PLANS.monthly.grantDays * DAY), startsAt: iso(start) });
  const { html } = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER));
  t.mock.restoreAll();
  const cancelledLine = 'המנוי בוטל. הגישה שלך נשארת עד 1.12.2026, ולא יהיה חיוב נוסף.';

  const page = runPageScript(html, async () => Response.json({ ok: true, cancelled: true, paidUntil: '2026-12-01T08:00:00.000Z', message: cancelledLine }));
  const panel = page.find('[data-cancel-panel]');
  const open = page.find('[data-cancel-open]');
  assert.equal(panel.hasAttribute('hidden'), true);
  page.click('[data-cancel-open]');
  assert.equal(panel.hasAttribute('hidden'), false, 'the first button opens the confirmation');
  assert.equal(open.getAttribute('aria-expanded'), 'true');
  assert.equal(page.focused.at(-1), page.find('[data-cancel-heading]'), 'focus moves to the question');
  assert.equal(page.requests.length, 0, 'nothing is sent by the first button');
  // Changing one's mind closes the step and still sends nothing.
  page.click('[data-cancel-keep]');
  assert.equal(panel.hasAttribute('hidden'), true);
  assert.equal(open.getAttribute('aria-expanded'), 'false');
  assert.equal(page.focused.at(-1), open);
  assert.equal(page.requests.length, 0);

  page.click('[data-cancel-open]');
  page.click('[data-cancel-confirm]');
  assert.equal(clean(page.find('[data-cancel-status]').textContent), 'רושמים את הביטול…');
  assert.equal(page.find('[data-cancel-confirm]').hasAttribute('disabled'), true, 'a second click cannot send a second request');
  await page.settle();
  assert.equal(page.requests.length, 1);
  assert.equal(page.requests[0].url, '/api/teacherSubscriptionCancel');
  assert.deepEqual({ ...page.requests[0].init, headers: { ...(page.requests[0].init.headers as Record<string, string>) } },
    { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: '{"confirm":true}' });
  // The page now shows what the server said, built from what the database recorded.
  assert.equal(clean(page.find('[data-subscription-line]').textContent), cancelledLine);
  assert.equal(page.find('[data-cancel]').hasAttribute('hidden'), true, 'the cancel button is gone');
  assert.equal(page.find('[data-cancelled-note]').hasAttribute('hidden'), false);
  assert.equal(page.find('main#subscription').getAttribute('data-subscription-state'), 'monthly-cancelled');
  assert.equal(page.focused.at(-1), page.find('[data-subscription-line]'));
});

test('a cancellation the server did not confirm is never shown as cancelled', async (t) => {
  const start = Date.now() - 2 * DAY;
  network(t, TEACHER, { active: true, plan: 'monthly', expiresAt: iso(start + PLANS.monthly.grantDays * DAY), startsAt: iso(start) });
  const { html, document } = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER));
  t.mock.restoreAll();
  const before = clean(document.querySelector('[data-subscription-line]')!.textContent);
  const fallback = `לא הצלחנו לרשום את הביטול כרגע. אפשר לנסות שוב בעוד כמה דקות. ביטול בדוא״ל ${business.email} או בטלפון ${business.phone} תקף תמיד.`;
  const refusal = 'הביטול מהאתר עדיין לא זמין, ולכן הביטול לא נרשם.';
  const answers: Array<[string, () => Promise<Response>, string]> = [
    ['the route refuses and says why', async () => Response.json({ ok: false, code: 'CANCEL_NOT_AVAILABLE', message: refusal }, { status: 503 }), refusal],
    ['a failure with no message', async () => new Response('{}', { status: 500 }), fallback],
    ['not JSON', async () => new Response('<html>', { status: 502 }), fallback],
    ['the network is down', async () => { throw new Error('offline'); }, fallback],
    ['200 without the confirmation', async () => Response.json({ ok: true, message: 'x' }), 'x'],
    ['200 that says cancelled but carries no sentence', async () => Response.json({ ok: true, cancelled: true }), fallback],
  ];
  for (const [name, answer, shown] of answers) {
    const page = runPageScript(html, answer);
    page.click('[data-cancel-open]');
    page.click('[data-cancel-confirm]');
    await page.settle();
    const status = page.find('[data-cancel-status]');
    assert.equal(clean(status.textContent), shown, name);
    assert.equal(status.getAttribute('data-state'), 'error', name);
    assert.equal(clean(page.find('[data-subscription-line]').textContent), before, name + ': the status line is unchanged');
    assert.equal(page.find('[data-cancel]').hasAttribute('hidden'), false, name);
    assert.equal(page.find('[data-cancelled-note]').hasAttribute('hidden'), true, name);
    assert.equal(page.find('main#subscription').getAttribute('data-subscription-state'), 'monthly-active', name);
    assert.equal(page.find('[data-cancel-confirm]').hasAttribute('disabled'), false, name + ': the teacher can try again');
    assert.equal(page.requests.length, 1, name);
  }
});

test('a cancelled monthly plan shows until when the access stays, and no cancel button', async (t) => {
  const start = Date.now() - 10 * DAY;
  const end = addCalendarMonth(start);
  network(t, TEACHER, { active: true, plan: 'monthly', expiresAt: iso(end), startsAt: iso(start),
    cancelRequestedAt: iso(Date.now() - DAY), cancelNotifiedAt: iso(Date.now() - DAY) });
  const { response, document } = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER));
  assert.equal(response.status, 200);
  assertPrivate(response);
  const main = document.querySelector('main#subscription')!;
  assert.equal(main.getAttribute('data-subscription-state'), 'monthly-cancelled');
  assert.equal(clean(main.querySelector('[data-subscription-line]')!.textContent),
    `המנוי בוטל. הגישה שלך נשארת עד ${formatSubscriptionDate(end)}, ולא יהיה חיוב נוסף.`);
  assert.equal(main.querySelector('[data-cancel]'), null);
  assert.equal(main.querySelectorAll('button').length, 0, 'there is nothing left to cancel');
  const note = main.querySelector('[data-cancelled-note]')!;
  assert.equal(note.hasAttribute('hidden'), false);
  assert.equal(clean(note.textContent),
    `בקשה להחזר כספי מגישים לפי מדיניות הביטול, בדוא״ל ${business.email} או בטלפון ${business.phone}. מנוי חדש אפשר לרכוש אחרי שהגישה מסתיימת.`);
  assert.ok(note.querySelector('a[href="/cancellation"]'));
  const labels = [...main.querySelectorAll('.subscription-facts dt')].map((label) => clean(label.textContent));
  assert.deepEqual(labels, ['המסלול', 'החשבון', 'התשלום האחרון', 'הגישה נשארת עד']);
});

test('a yearly plan shows its end, says once that it does not renew, and offers no cancel button', async (t) => {
  const start = Date.now() - 40 * DAY;
  const end = start + PLANS.yearly.grantDays * DAY;
  network(t, TEACHER, { active: true, plan: 'yearly', expiresAt: iso(end), startsAt: iso(start), cancelRequestedAt: null, cancelNotifiedAt: null });
  const { document } = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER));
  const main = document.querySelector('main#subscription')!;
  assert.equal(main.getAttribute('data-subscription-state'), 'yearly');
  assert.equal(clean(main.querySelector('[data-subscription-line]')!.textContent),
    `מנוי שנתי פעיל עד ${formatSubscriptionDate(end)}. לא מתחדש אוטומטית.`);
  assert.equal(main.querySelector('[data-cancel]'), null);
  assert.equal(main.querySelector('[data-cancelled-note]'), null);
  assert.equal(main.querySelectorAll('button').length, 0);
  const note = main.querySelector('.subscription-note')!;
  assert.equal(clean(note.textContent),
    `המנוי השנתי אינו מתחדש אוטומטית, ולא יהיה חיוב נוסף. לביטול העסקה ולהחזר כספי פונים לפי מדיניות הביטול, בדוא״ל ${business.email} או בטלפון ${business.phone}.`);
  assert.ok(note.querySelector('a[href="/cancellation"]'));
  const facts = Object.fromEntries([...main.querySelectorAll('.subscription-facts > div')].map((row) =>
    [clean(row.querySelector('dt')!.textContent), clean(row.querySelector('dd')!.textContent)]));
  assert.equal(facts['המסלול'], `מסלול שנתי — ${PLANS.yearly.price} ש״ח בתשלום אחד, ל־${PLANS.yearly.days} יום, בלי חידוש אוטומטי`);
  assert.equal(facts['הגישה בתוקף עד'], formatSubscriptionDate(end));
});

test('a database that was not migrated yet still gives the page a full answer', async (t) => {
  const end = Date.now() + 33 * DAY;
  network(t, TEACHER, { active: true, plan: 'monthly', expiresAt: iso(end) });
  const { response, document } = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER));
  assert.equal(response.status, 200);
  const main = document.querySelector('main#subscription')!;
  const nextCharge = formatSubscriptionDate(addCalendarMonth(end - PLANS.monthly.grantDays * DAY));
  assert.equal(clean(main.querySelector('[data-subscription-line]')!.textContent), `מנוי חודשי פעיל. החיוב הבא: ${nextCharge}. אפשר לבטל בכל עת.`);
  assert.deepEqual([...main.querySelectorAll('.subscription-facts dt')].map((label) => clean(label.textContent)),
    ['המסלול', 'החשבון', 'התשלום האחרון מכסה עד'], 'a start that was worked out is not shown as the day of the payment');
  assert.ok(main.querySelector('button[data-cancel-open]'));
});

test('the owner account sees that there is no subscription to manage', async (t) => {
  const calls = network(t, live.ownerUserId, () => { throw new Error('the owner is not looked up'); });
  const { response, document } = await render(subscriptionPage, '/teachers/subscription', sessionCookie(live.ownerUserId));
  assert.equal(response.status, 200);
  assertPrivate(response);
  assert.deepEqual(calls, ['auth']);
  const main = document.querySelector('main#subscription')!;
  assert.equal(main.getAttribute('data-subscription-state'), 'owner');
  assert.equal(clean(main.querySelector('[data-subscription-line]')!.textContent), 'לחשבון הזה יש גישה קבועה לאזור המורים. אין מנוי בתשלום ואין חיוב.');
  assert.equal(main.querySelector('.subscription-facts'), null);
  assert.equal(main.querySelectorAll('button, [data-cancel], [data-cancelled-note]').length, 0);
});

test('a visitor who may not enter is redirected exactly as /teachers/start does', async (t) => {
  t.mock.method(console, 'error', () => {});
  const unpaidAnswer = { active: false, plan: null, expiresAt: null };
  for (const page of [subscriptionPage, startPage]) {
    // Not signed in: to sign-in, with a return path the sign-in page accepts.
    t.mock.method(globalThis, 'fetch', async () => { throw new Error('an anonymous request contacts nothing'); });
    const anonymous = await render(page, '/teachers/subscription', null);
    assert.equal(anonymous.response.status, 303);
    assert.equal(anonymous.response.headers.get('location'), '/teachers/login?returnTo=%2Fteachers%2Fstart');
    assertPrivate(anonymous.response);
    assert.equal(anonymous.html, '');
    t.mock.restoreAll();
    t.mock.method(console, 'error', () => {});

    // Signed in without a paid period: to the purchase page.
    network(t, TEACHER, unpaidAnswer);
    const unpaid = await render(page, '/teachers/subscription', sessionCookie(TEACHER));
    assert.equal(unpaid.response.status, 303);
    assert.equal(unpaid.response.headers.get('location'), '/payment');
    assertPrivate(unpaid.response);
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
  const pending = { active: true, plan: 'monthly', expiresAt: end, startsAt: iso(start), cancelRequestedAt: requested, cancelNotifiedAt: null };
  const sender = (accepted: boolean) => {
    const sent: TeacherCancelNotice[] = [];
    return { sent, sendTeacherCancelNotice: async (notice: TeacherCancelNotice) => { sent.push(notice); return accepted; } };
  };

  // The mail is accepted now: the mark is written with the teacher's session.
  let calls = network(t, TEACHER, pending, { ...pending, cancelNotifiedAt: iso(Date.now()) });
  const accepted = sender(true);
  const first = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER), { sendTeacherCancelNotice: accepted.sendTeacherCancelNotice });
  assert.equal(first.response.status, 200);
  assert.deepEqual(accepted.sent, [{ email: TEACHER_EMAIL, paidUntil: end, cancelRequestedAt: requested }]);
  assert.deepEqual(calls, ['auth', 'bind', 'cancel_notified']);
  assert.equal(first.document.querySelector('main#subscription')!.getAttribute('data-subscription-state'), 'monthly-cancelled');
  t.mock.restoreAll();

  // Still failing, or no mail key: the page is served, one line is logged, nothing is marked.
  for (const locals of [{ sendTeacherCancelNotice: sender(false).sendTeacherCancelNotice }, { sendTeacherCancelNotice: null }, {}]) {
    const lines: string[] = [];
    t.mock.method(console, 'error', (line: string) => lines.push(line));
    calls = network(t, TEACHER, pending);
    const page = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER), locals);
    assert.equal(page.response.status, 200);
    assert.match(clean(page.document.querySelector('[data-subscription-line]')!.textContent), /^המנוי בוטל\. הגישה שלך נשארת עד /);
    assert.deepEqual(calls, ['auth', 'bind']);
    assert.deepEqual(lines.map((line) => JSON.parse(line)), [{ event: 'teacher-subscription-cancel', code: 'OWNER_MAIL_FAILED' }]);
    for (const line of lines) assert.doesNotMatch(line, /@|Dana|header\./);
    t.mock.restoreAll();
  }

  // Already reported, or never cancelled: no mail on a visit.
  for (const paid of [{ ...pending, cancelNotifiedAt: requested }, { ...pending, cancelRequestedAt: null }]) {
    calls = network(t, TEACHER, paid);
    const quiet = sender(true);
    await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER), { sendTeacherCancelNotice: quiet.sendTeacherCancelNotice });
    assert.equal(quiet.sent.length, 0);
    assert.deepEqual(calls, ['auth', 'bind']);
    t.mock.restoreAll();
  }
});

test('the workspace header of /teachers/start carries a short subscription line that links to the page', async (t) => {
  const start = Date.now() - 2 * DAY;
  network(t, TEACHER, { active: true, plan: 'monthly', expiresAt: iso(start + PLANS.monthly.grantDays * DAY), startsAt: iso(start) });
  const monthly = await render(startPage, '/teachers/start', sessionCookie(TEACHER));
  assert.equal(monthly.response.status, 200);
  assertPrivate(monthly.response);
  const header = monthly.document.querySelector('.teacher-private-access[data-teacher-auth="workspace"]')!;
  const links = [...header.querySelectorAll('a[data-subscription-link]')];
  assert.equal(links.length, 1);
  assert.equal(links[0].getAttribute('href'), '/teachers/subscription');
  assert.equal(clean(links[0].textContent), `המנוי שלי: חודשי, החיוב הבא ${formatSubscriptionDate(addCalendarMonth(start))}`);
  assert.ok(header.querySelector('[data-teacher-logout]'), 'the header keeps its other controls');
  t.mock.restoreAll();

  const end = addCalendarMonth(start);
  network(t, TEACHER, { active: true, plan: 'monthly', expiresAt: iso(end), startsAt: iso(start), cancelRequestedAt: iso(Date.now() - DAY), cancelNotifiedAt: null });
  const cancelled = await render(startPage, '/teachers/start', sessionCookie(TEACHER), { sendTeacherCancelNotice: async () => { throw new Error('only the subscription page retries the notice'); } });
  assert.equal(clean(cancelled.document.querySelector('a[data-subscription-link]')!.textContent), `המנוי שלי: בוטל, גישה עד ${formatSubscriptionDate(end)}`);
  t.mock.restoreAll();

  const yearEnd = Date.now() + 200 * DAY;
  network(t, TEACHER, { active: true, plan: 'yearly', expiresAt: iso(yearEnd) });
  const yearly = await render(startPage, '/teachers/start', sessionCookie(TEACHER));
  assert.equal(clean(yearly.document.querySelector('a[data-subscription-link]')!.textContent), `המנוי שלי: שנתי, עד ${formatSubscriptionDate(yearEnd)}`);
  t.mock.restoreAll();

  // The owner has no subscription, so no line.
  network(t, live.ownerUserId, () => { throw new Error('the owner is not looked up'); });
  const owner = await render(startPage, '/teachers/start', sessionCookie(live.ownerUserId));
  assert.equal(owner.response.status, 200);
  assert.equal(owner.document.querySelector('a[data-subscription-link]'), null);
  assert.equal(owner.html.includes('/teachers/subscription'), false);
});

test('the generator and the wizard carry the same line, from the same paid-access answer', () => {
  const read = (path: string) => readFileSync(new URL('../src/pages/teachers/' + path, import.meta.url), 'utf8');
  const generate = read('generate.astro');
  assert.match(generate, /const subscription = access\.ok \? describeSubscription\(access, Date\.now\(\)\) : null;/);
  assert.match(generate, /<nav class="generation-top" data-teacher-auth="workspace">[^\n]*\{subscription && <a href=\{TEACHER_SUBSCRIPTION_PATH\} data-subscription-link>\{subscription\.shortLine\}<\/a>\}<button type="button" data-teacher-logout>/);
  const app = read('app.ts');
  assert.match(app, /teacherChrome\(describeSubscription\(access, Date\.now\(\)\)\?\.shortLine \?\? null\)/);
  assert.match(app, /`<a href="\$\{TEACHER_SUBSCRIPTION_PATH\}" data-subscription-link>\$\{escapeHtml\(subscriptionLine\)\}<\/a>`/);
  // Each page reads the paid period once; none of them asks the database a second time for the line.
  for (const source of [generate, app, read('start.astro'), read('subscription.astro')]) {
    assert.equal(source.split('requirePaidTeacher(').length - 1, 1);
  }
});
