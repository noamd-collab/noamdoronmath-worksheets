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
            }
            export function worksheetGeneratorEntryOpen(access) {
              if (worksheetGeneratorAllowed(access)) return true;
              return PAID_GENERATION_OPEN === true && access?.entitlement === 'paid' && access?.plan === 'yearly';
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
function network(t: TestContext, userId: string, paid: unknown | (() => Response), marked?: unknown, email?: string) {
  const calls: string[] = [];
  t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url === live.supabaseUrl + '/auth/v1/user') {
      calls.push('auth');
      const googleEmail = email ?? (userId === live.ownerUserId ? 'amiramnoam@gmail.com' : TEACHER_EMAIL);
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
    'המסלול': `מסלול חודשי — מחיר החידוש הוא ${PLANS.monthly.price} ש״ח לחודש, בהוראת קבע שמתחדשת כל חודש עד שמבטלים`,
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
    'החידוש החודשי נעצר: הוראת הקבע מבוטלת בתוך שלושה ימי עסקים.',
    `בקשה להחזר כספי מגישים לפי מדיניות הביטול, בדוא״ל ${business.email} או בטלפון ${business.phone}.`,
  ]);
  // Only the owner stopping the standing order at Grow ends the charges: no sentence on the page promises that.
  assert.equal(clean(main.textContent).includes('לא יהיה חיוב נוסף'), false);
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
  // Nothing about a cancelled state is on the page before a cancellation: after one, the page is loaded again.
  assert.equal(main.querySelector('[data-cancelled-note], [data-standing-order-note], [data-also-monthly]'), null);
  // The place where the result of a cancellation is announced after that load: empty and hidden until then.
  const result = main.querySelector('[data-cancel-result]')!;
  assert.deepEqual([result.getAttribute('role'), result.getAttribute('aria-live'), result.getAttribute('tabindex'), result.hasAttribute('hidden'), clean(result.textContent)],
    ['status', 'polite', '-1', true, '']);

  assert.equal(document.querySelectorAll('form').length, 0, 'nothing on the page submits by itself');
  assert.ok(document.querySelector('[data-teacher-auth="workspace"] [data-teacher-logout]'));
  assert.ok(document.querySelector('a[href="/teachers/start"]'));
  assert.equal(html.includes('/payment'), false, 'a paying teacher is not sent to buy again');
  assert.equal(/\d\s*\/\s*\d/.test(clean(main.textContent)), false, 'no date or fraction is written with a slash');
});

/**
 * Run the page's own script against a rendered page. The script is plain
 * browser code with no imports, so it is taken from the page file as written.
 * `tab` is the tab's session storage, shared between two loads of the page.
 */
function runPageScript(html: string, fetcher: (url: string, init: RequestInit) => Promise<Response>, tab = new Map<string, string>(),
  scrollRestoration = 'auto') {
  const source = readFileSync(new URL('../src/pages/teachers/subscription.astro', import.meta.url), 'utf8');
  const script = source.slice(source.indexOf('<script>') + '<script>'.length, source.indexOf('</script>'));
  assert.ok(script.includes('data-cancel-confirm') && !/^\s*import /m.test(script));
  const dom = parseHTML(html);
  const requests: Array<{ url: string; init: RequestInit }> = [];
  const focused: Element[] = [];
  for (const element of dom.document.querySelectorAll('[tabindex], button')) {
    (element as unknown as { focus: () => void }).focus = () => { focused.push(element); };
  }
  let reloads = 0;
  const listeners: Record<string, Array<() => void>> = {};
  const window = {
    sessionStorage: {
      getItem: (key: string) => tab.get(key) ?? null,
      setItem: (key: string, value: string) => { tab.set(key, value); },
      removeItem: (key: string) => { tab.delete(key); },
    },
    location: { reload: () => { reloads++; } },
    history: { scrollRestoration },
    addEventListener: (type: string, listener: () => void) => { (listeners[type] ??= []).push(listener); },
  };
  new Function('document', 'fetch', 'HTMLElement', 'HTMLButtonElement', 'window', script)(
    dom.document,
    (url: string, init: RequestInit) => { requests.push({ url, init }); return fetcher(url, init); },
    dom.HTMLElement, dom.HTMLButtonElement, window);
  const find = (selector: string) => dom.document.querySelector(selector)!;
  const click = (selector: string) => find(selector).dispatchEvent(new dom.Event('click'));
  return { document: dom.document, requests, focused, find, click, tab, reloads: () => reloads, history: window.history,
    leave: () => { for (const listener of listeners.pagehide ?? []) listener(); },
    settle: () => new Promise((resolve) => setTimeout(resolve, 5)) };
}
const RESULT_KEY = 'noam-subscription-cancel-result-v1';
const noFetch = async () => { throw new Error('a page that was only loaded sends nothing'); };

test('the confirmation is a step on the page: the first button sends nothing, the second sends one request', async (t) => {
  const start = Date.now() - 2 * DAY;
  network(t, TEACHER, { active: true, plan: 'monthly', expiresAt: iso(start + PLANS.monthly.grantDays * DAY), startsAt: iso(start) });
  const { html, document } = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER));
  t.mock.restoreAll();
  const before = clean(document.querySelector('main#subscription')!.textContent);
  const cancelledLine = 'המנוי בוטל. הגישה שלך נשארת עד 1.12.2026.';

  const page = runPageScript(html, async () => Response.json({ ok: true, cancelled: true, cancelledUntil: '2026-12-01T08:00:00.000Z', message: cancelledLine }));
  const panel = page.find('[data-cancel-panel]');
  const open = page.find('[data-cancel-open]');
  assert.equal(panel.hasAttribute('hidden'), true);
  assert.equal(page.focused.length, 0, 'an ordinary load announces nothing and moves no focus');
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

  // Recorded: the page is loaded again instead of being patched, so no date on it can be stale.
  assert.equal(page.reloads(), 1);
  assert.equal(page.history.scrollRestoration, 'manual', 'loaded from the top, where the answer is, not from the button');
  assert.equal(page.tab.get(RESULT_KEY), cancelledLine, 'the server\'s sentence waits in the tab for that one load');
  assert.equal(clean(page.find('[data-cancel-status]').textContent), cancelledLine);
  assert.equal(page.find('[data-cancel-status]').hasAttribute('data-state'), false);
  assert.equal(page.find('[data-cancel-confirm]').hasAttribute('disabled'), true, 'no second request while the page loads again');
  // Apart from that one status sentence, nothing on the old page was rewritten.
  page.find('[data-cancel-status]').textContent = 'רושמים את הביטול…';
  assert.equal(clean(page.find('main#subscription').textContent).replace('רושמים את הביטול…', '').replace(/\s+/g, ' ').trim(), before);
  assert.equal(page.find('main#subscription').getAttribute('data-subscription-state'), 'monthly-active');
});

test('after the reload the server\'s own page is shown, and the result is announced once and takes the focus', async (t) => {
  // The page as the server renders it once the cancellation is recorded.
  const start = Date.now() - 10 * DAY;
  const end = addCalendarMonth(start);
  network(t, TEACHER, { active: true, plan: 'monthly', expiresAt: iso(end), startsAt: iso(start), cancelRequestedAt: iso(Date.now()),
    cancelNotifiedAt: iso(Date.now()), renewing: false, pendingCancelNotice: null });
  const cancelled = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER));
  t.mock.restoreAll();
  const line = `המנוי בוטל. הגישה שלך נשארת עד ${formatSubscriptionDate(end)}.`;
  assert.equal(clean(cancelled.document.querySelector('[data-subscription-line]')!.textContent), line);

  // The sentence the route answered is the one the page now shows: it is not written twice, and the line takes the focus.
  const same = runPageScript(cancelled.html, noFetch, new Map([[RESULT_KEY, line]]), 'manual');
  // The browser is kept from jumping back to the button for as long as this page is shown.
  assert.equal(same.history.scrollRestoration, 'manual');
  same.leave();
  assert.equal(same.history.scrollRestoration, 'auto', 'ordinary scroll restoring is back once the page is left');
  assert.equal(same.find('[data-cancel-result]').hasAttribute('hidden'), true);
  assert.equal(clean(same.find('[data-cancel-result]').textContent), '');
  assert.deepEqual(same.focused, [same.find('[data-subscription-line]')]);
  assert.equal(same.tab.has(RESULT_KEY), false, 'read once and removed');
  assert.equal(same.reloads(), 0);

  // A later load of the same page, or an ordinary visit: nothing is announced and no focus moves.
  const later = runPageScript(cancelled.html, noFetch, same.tab);
  assert.deepEqual(later.focused, []);
  assert.equal(later.history.scrollRestoration, 'auto');
  assert.equal(later.find('[data-cancel-result]').hasAttribute('hidden'), true);

  // Under a yearly headline the status line is about the yearly plan, so the result is shown in its own place.
  const yearEnd = Date.now() + 300 * DAY;
  network(t, TEACHER, { active: true, plan: 'yearly', expiresAt: iso(yearEnd), startsAt: iso(Date.now() - 65 * DAY), cancelRequestedAt: null,
    cancelNotifiedAt: null, renewing: false, pendingCancelNotice: null });
  const yearly = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER));
  t.mock.restoreAll();
  const beside = 'המנוי החודשי בוטל. המנוי השנתי שלך נשאר בתוקף.';
  const announced = runPageScript(yearly.html, noFetch, new Map([[RESULT_KEY, beside]]));
  const result = announced.find('[data-cancel-result]');
  assert.equal(result.hasAttribute('hidden'), false);
  assert.equal(clean(result.textContent), beside);
  assert.equal(result.getAttribute('role'), 'status');
  assert.deepEqual(announced.focused, [result]);
  assert.equal(announced.tab.has(RESULT_KEY), false);
  assert.equal(clean(announced.find('[data-subscription-line]').textContent), `מנוי שנתי פעיל עד ${formatSubscriptionDate(yearEnd)}. לא מתחדש אוטומטית.`);
  // The text is written as text: markup in it is never parsed.
  const markup = runPageScript(yearly.html, noFetch, new Map([[RESULT_KEY, '<b data-x>x</b>']]));
  assert.equal(markup.find('[data-cancel-result]').textContent, '<b data-x>x</b>');
  assert.equal(markup.document.querySelector('[data-x]'), null);
});

test('a tab that cannot store anything still loads the page again after a cancellation', async (t) => {
  const start = Date.now() - 2 * DAY;
  network(t, TEACHER, { active: true, plan: 'monthly', expiresAt: iso(start + PLANS.monthly.grantDays * DAY), startsAt: iso(start) });
  const { html } = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER));
  t.mock.restoreAll();
  const source = readFileSync(new URL('../src/pages/teachers/subscription.astro', import.meta.url), 'utf8');
  const script = source.slice(source.indexOf('<script>') + '<script>'.length, source.indexOf('</script>'));
  for (const storage of ['throws on access', 'throws on write'] as const) {
    const dom = parseHTML(html);
    let reloads = 0;
    const window = { location: { reload: () => { reloads++; } } } as Record<string, unknown>;
    Object.defineProperty(window, 'sessionStorage', { get() {
      if (storage === 'throws on access') throw new Error('blocked');
      return { getItem: () => null, removeItem: () => {}, setItem: () => { throw new Error('quota'); } };
    } });
    new Function('document', 'fetch', 'HTMLElement', 'HTMLButtonElement', 'window', script)(dom.document,
      async () => Response.json({ ok: true, cancelled: true, message: 'המנוי החודשי בוטל.' }), dom.HTMLElement, dom.HTMLButtonElement, window);
    dom.document.querySelector('[data-cancel-open]')!.dispatchEvent(new dom.Event('click'));
    dom.document.querySelector('[data-cancel-confirm]')!.dispatchEvent(new dom.Event('click'));
    await new Promise((resolve) => setTimeout(resolve, 5));
    assert.equal(reloads, 1, storage + ': the facts on the page come from the server either way');
  }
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
    assert.equal(page.find('main#subscription').getAttribute('data-subscription-state'), 'monthly-active', name);
    assert.equal(page.find('[data-cancel-confirm]').hasAttribute('disabled'), false, name + ': the teacher can try again');
    assert.equal(page.requests.length, 1, name);
    assert.equal(page.reloads(), 0, name + ': the page is loaded again only for a recorded cancellation');
    assert.equal(page.tab.size, 0, name + ': nothing waits to be announced');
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
    `המנוי בוטל. הגישה שלך נשארת עד ${formatSubscriptionDate(end)}.`);
  // Right under it: when the standing order stops, and what to do about a charge that still arrives.
  const standingOrder = main.querySelector('[data-subscription-line] + [data-standing-order-note]')!;
  assert.equal(clean(standingOrder.textContent),
    `הוראת הקבע נעצרת בתוך שלושה ימי עסקים ממועד הביטול. אם חויבת אחרי הביטול, אפשר לפנות בדוא״ל ${business.email} או בטלפון ${business.phone}, והחיוב יוחזר.`);
  assert.ok(standingOrder.querySelector(`a[href="mailto:${business.email}"]`) && standingOrder.querySelector(`a[href="tel:${business.phoneHref}"]`));
  assert.equal(clean(main.textContent).includes('לא יהיה חיוב נוסף'), false, 'the page does not promise what only the owner can make true');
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
  assert.equal(facts['המסלול'], `מסלול שנתי — תשלום אחד ל־${PLANS.yearly.days} יום, בלי חידוש אוטומטי`);
  assert.equal(facts['הגישה בתוקף עד'], formatSubscriptionDate(end));
});

test('a yearly period beside a monthly standing order: the headline is yearly, and the standing order can still be cancelled', async (t) => {
  const start = Date.now() - 40 * DAY;
  const end = start + PLANS.yearly.grantDays * DAY;
  const yearly = { active: true, plan: 'yearly', expiresAt: iso(end), startsAt: iso(start), cancelRequestedAt: null, cancelNotifiedAt: null,
    renewing: true, pendingCancelNotice: null };
  network(t, TEACHER, yearly);
  const { document } = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER));
  const main = document.querySelector('main#subscription')!;
  assert.equal(main.getAttribute('data-subscription-state'), 'yearly');
  const line = main.querySelector('[data-subscription-line]')!;
  assert.equal(clean(line.textContent), `מנוי שנתי פעיל עד ${formatSubscriptionDate(end)}. לא מתחדש אוטומטית.`);
  // One extra sentence under the headline, and the cancel section the page would otherwise hide.
  assert.equal(clean(main.querySelector('[data-subscription-line] + [data-also-monthly]')!.textContent), 'בנוסף פעיל בחשבון הזה מנוי חודשי בהוראת קבע.');
  const section = main.querySelector('section[data-cancel]')!;
  assert.equal(clean(section.querySelector('button[data-cancel-open]')!.textContent), 'ביטול המנוי');
  const panel = section.querySelector('[data-cancel-panel]')!;
  assert.equal(panel.hasAttribute('hidden'), true);
  assert.equal(clean(panel.querySelector('h3')!.textContent), 'לבטל את המנוי החודשי?');
  // The month's own dates are not known under a yearly headline, so no end date is promised for it.
  assert.deepEqual([...panel.querySelectorAll('li')].map((item) => clean(item.textContent)), [
    `הביטול חל על המנוי החודשי בלבד. המנוי השנתי נשאר בתוקף עד ${formatSubscriptionDate(end)}.`,
    'החידוש החודשי נעצר: הוראת הקבע מבוטלת בתוך שלושה ימי עסקים.',
    `בקשה להחזר כספי מגישים לפי מדיניות הביטול, בדוא״ל ${business.email} או בטלפון ${business.phone}.`,
  ]);
  assert.deepEqual([...panel.querySelectorAll('button')].map((button) => clean(button.textContent)), ['כן, לבטל את המנוי', 'להשאיר את המנוי']);
  // While a standing order still charges the account, the page does not say that nothing more will be charged.
  assert.equal(clean(main.textContent).includes('לא יהיה חיוב נוסף'), false);
  assert.equal(clean(main.querySelector('.subscription-note')!.textContent),
    `המנוי השנתי אינו מתחדש אוטומטית. לביטול העסקה ולהחזר כספי פונים לפי מדיניות הביטול, בדוא״ל ${business.email} או בטלפון ${business.phone}.`);
  t.mock.restoreAll();

  // The same account once the month is cancelled: no button, no extra sentence.
  for (const after of [{ ...yearly, renewing: false }, { ...yearly, renewing: false, pendingCancelNotice: { expiresAt: iso(Date.now() + 20 * DAY), cancelRequestedAt: iso(Date.now()) } }]) {
    network(t, TEACHER, after, { ...after, pendingCancelNotice: null });
    const cancelled = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER), { sendTeacherCancelNotice: async () => true });
    const page = cancelled.document.querySelector('main#subscription')!;
    assert.equal(page.querySelector('[data-cancel], [data-also-monthly], button'), null);
    assert.equal(page.getAttribute('data-subscription-state'), 'yearly');
    t.mock.restoreAll();
  }
});

test('a later monthly charge after a cancelled month brings the cancel button back', async (t) => {
  // The status happens to report the cancelled month; a newer charge of the same account renews.
  const start = Date.now() - 10 * DAY;
  const end = addCalendarMonth(start);
  network(t, TEACHER, { active: true, plan: 'monthly', expiresAt: iso(end), startsAt: iso(start), cancelRequestedAt: iso(Date.now() - DAY),
    cancelNotifiedAt: iso(Date.now() - DAY), renewing: true, pendingCancelNotice: null });
  const { document } = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER));
  const main = document.querySelector('main#subscription')!;
  assert.equal(main.getAttribute('data-subscription-state'), 'monthly-cancelled');
  assert.ok(main.querySelector('[data-standing-order-note]'));
  assert.ok(main.querySelector('section[data-cancel] button[data-cancel-open]'));
  assert.deepEqual([...main.querySelectorAll('[data-cancel-panel] li')].map((item) => clean(item.textContent)), [
    'החידוש החודשי נעצר: הוראת הקבע מבוטלת בתוך שלושה ימי עסקים.',
    `בקשה להחזר כספי מגישים לפי מדיניות הביטול, בדוא״ל ${business.email} או בטלפון ${business.phone}.`,
  ]);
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

test('the owner account sees the free tools and no subscription to manage', async (t) => {
  const calls = network(t, live.ownerUserId, () => { throw new Error('the owner is not looked up'); });
  const { response, html, document } = await render(subscriptionPage, '/teachers/subscription', sessionCookie(live.ownerUserId));
  assert.equal(response.status, 200);
  assertPrivate(response);
  assert.deepEqual(calls, ['auth']);
  const main = document.querySelector('main#subscription')!;
  assert.equal(main.hasAttribute('data-tools-free'), true);
  assert.equal(main.querySelector('[data-cancel], [data-subscription-line], .subscription-facts'), null);
  const text = clean(document.body.textContent);
  for (const gone of ['מנוי', 'תשלום', 'מחיר', 'ש״ח']) assert.equal(text.includes(gone), false, gone);
  assert.equal(html.includes('/payment'), false);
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

    // Signed in without a paid period: the tools are free, so the page opens with no plan.
    network(t, TEACHER, unpaidAnswer);
    const unpaid = await render(page, '/teachers/subscription', sessionCookie(TEACHER));
    assert.equal(unpaid.response.status, 200);
    assert.equal(unpaid.response.headers.get('location'), null);
    assertPrivate(unpaid.response);
    assert.equal(unpaid.html.replaceAll('למנויים בלבד', '').includes('מנוי'), false);
    assert.equal(unpaid.html.includes('תשלום'), false);
    assert.equal(unpaid.html.includes('data-cancel'), false);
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
  assert.equal(first.document.querySelector('main#subscription')!.getAttribute('data-subscription-state'), 'monthly-cancelled');
  t.mock.restoreAll();

  // Under a yearly headline the status row carries no cancellation at all; the owed notice is still found and sent.
  const yearEnd = iso(Date.now() + 300 * DAY);
  const yearly = { active: true, plan: 'yearly', expiresAt: yearEnd, startsAt: iso(Date.now() - 65 * DAY), cancelRequestedAt: null, cancelNotifiedAt: null,
    renewing: false, pendingCancelNotice: owed };
  calls = network(t, TEACHER, yearly, { ...yearly, pendingCancelNotice: null });
  const beside = sender(true);
  const besidePage = await render(subscriptionPage, '/teachers/subscription', sessionCookie(TEACHER), { sendTeacherCancelNotice: beside.sendTeacherCancelNotice });
  assert.equal(besidePage.document.querySelector('main#subscription')!.getAttribute('data-subscription-state'), 'yearly');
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
    assert.match(clean(page.document.querySelector('[data-subscription-line]')!.textContent), /^המנוי בוטל\. הגישה שלך נשארת עד \d{1,2}\.\d{1,2}\.\d{4}\.$/);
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
  assert.ok(kept.document.querySelector('[data-standing-order-note]'));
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
  assert.equal(clean(bounded.document.querySelector('[data-subscription-line]')!.textContent), `המנוי בוטל. הגישה שלך נשארת עד ${formatSubscriptionDate(Date.parse(end))}.`);
  assert.deepEqual(calls, ['auth', 'bind']);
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
  // Noam, 3 Dec 2026: «כרגע תנעל את איזור המחולל». While PAID_GENERATION_OPEN is false a paid teacher has no way into the generator.
  assert.equal(monthly.document.querySelector('nav.teacher-tiles a[href^="/teachers/generate"]'), null, 'a paid teacher sees no generator link while it is closed');
  assert.equal(monthly.document.querySelector('nav.teacher-tiles button.generator-locked')?.textContent?.includes('למנויים בלבד'), true);
  assert.equal(monthly.html.includes('אפשר להכין דפים בכל נושאי הקטלוג.'), false, 'paid subscribers do not see the full-catalog sentence');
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

test('/teachers/start includes the game library, and the generator is a link only when it opens for the visitor', async (t) => {
  network(t, TEACHER, { active: true, plan: 'yearly', expiresAt: iso(Date.now() + 200 * DAY) });
  const paidOpen = await render(compilePage('../src/pages/teachers/start.astro', false, true), '/teachers/start', sessionCookie(TEACHER));
  const openTiles = paidOpen.document.querySelector('nav.teacher-tiles')!;
  assert.equal(clean(openTiles.querySelector('#teacher-tiles-title')!.textContent), 'מה מכינים היום?');
  assert.equal(openTiles.querySelector('a.teacher-tile[href="/teachers/generate"]') !== null, true, 'an active yearly plan can open the generator once paid generation is on');
  assert.equal(openTiles.querySelector('button.generator-locked'), null);
  assert.ok(openTiles.querySelector('a.teacher-tile[href="/teachers/games"]'));
  assert.ok(openTiles.querySelector('a.teacher-tile.featured[href="#teacher-start"]'));
  t.mock.restoreAll();

  network(t, TEACHER, { active: true, plan: 'yearly', expiresAt: iso(Date.now() + 200 * DAY) });
  // The page as it is built today: the generator is closed to subscribers (Noam, 3 Dec 2026).
  const paidClosed = await render(startPage, '/teachers/start', sessionCookie(TEACHER));
  const tiles = paidClosed.document.querySelector('nav.teacher-tiles')!;
  assert.equal(clean(tiles.querySelector('#teacher-tiles-title')!.textContent), 'מה מכינים היום?');
  assert.equal(tiles.querySelectorAll('.teacher-tile').length, 3);
  assert.equal(tiles.querySelector('button.generator-locked[disabled]')?.getAttribute('aria-disabled'), 'true');
  assert.equal(tiles.querySelector('button.generator-locked')?.textContent?.includes('למנויים בלבד'), true);
  assert.deepEqual([...tiles.querySelectorAll('a.teacher-tile')].map(tile => tile.getAttribute('href')), ['#teacher-start', '/teachers/games']);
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
  const ownerTiles = owner.document.querySelector('nav.teacher-tiles')!;
  assert.equal(ownerTiles.querySelector('a.teacher-tile[href="/teachers/generate"]') !== null, true, 'the owner opens the generator from the workspace');
  assert.equal(ownerTiles.querySelector('button.generator-locked'), null);
  assert.equal(owner.html.includes('יוצרים שיעור עם'), false);
  assert.equal(owner.html.includes('כניסה למחולל'), false);
  assert.equal(owner.html.includes('הדפים שלי'), false);
  assert.deepEqual([...ownerTiles.querySelectorAll('a.teacher-tile')].map(tile => tile.getAttribute('href')), ['#teacher-start', '/teachers/generate', '/teachers/games']);
  assert.equal(owner.document.querySelector('.teacher-tile.soon'), null);
  assert.ok(owner.document.querySelector('a.teacher-tile.featured[href="#teacher-start"]'), 'page assembly stays the main choice');
  t.mock.restoreAll();

  const noamDoron = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
  network(t, noamDoron, { active: false }, undefined, 'amiramnoamerhpyu@gmail.com');
  const named = await render(startPage, '/teachers/start', sessionCookie(noamDoron));
  const namedTiles = named.document.querySelector('nav.teacher-tiles')!;
  assert.equal(namedTiles.querySelector('a.teacher-tile[href="/teachers/generate"]') !== null, true, 'a signed-in owner address opens the generator');
  assert.deepEqual([...namedTiles.querySelectorAll('a.teacher-tile')].map(tile => tile.getAttribute('href')), ['#teacher-start', '/teachers/generate', '/teachers/games']);
  t.mock.restoreAll();

  network(t, TEACHER, { active: true, plan: 'yearly', expiresAt: iso(Date.now() + 200 * DAY) });
  const trial = await render(compilePage('../src/pages/teachers/start.astro', true, false), '/teachers/start', sessionCookie(TEACHER));
  assert.equal(trial.document.querySelector('a[href^="/teachers/generate"]'), null, 'a trial does not open the generator');
  assert.equal(trial.document.querySelector('button.generator-locked')?.textContent?.includes('למנויים בלבד'), true);
  assert.ok(trial.document.querySelector('a.teacher-tile[href="/teachers/games"]'));
  assert.ok(trial.document.querySelector('a.teacher-tile[href="#teacher-start"]'));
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
