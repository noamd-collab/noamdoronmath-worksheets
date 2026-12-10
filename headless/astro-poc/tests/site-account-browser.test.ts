import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import test, { type TestContext } from 'node:test';
import puppeteer, { type Page } from 'puppeteer-core';
import { resolveTestBrowser } from './helpers/chromium';

const toggle = '[data-account-toggle]';
const identity = '[data-account-identity]';
const action = (name: string) => `[data-account-action="${name}"]`;
const game = '/games/account-fixture';
const teacherName = 'נועה לוי Rosenberg-בן־דוד';
const googleLoginLabel = 'התחבר לחשבון הגוגל שלך';
const provider = readFileSync(new URL('./fixtures/site-account-provider.js', import.meta.url), 'utf8');
const publicAsset = (name: string) => readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8');
// Exercise the mount and asset tags shipped by both the Astro and standalone page.
function accountChrome(headerSource: string, assetSource = headerSource) {
  const mounts = headerSource.match(/<span\b[^>]* data-site-account[^>]*><\/span>/g) || [];
  const styles = assetSource.match(/<link\b[^>]*href="\/site-account\.css[^"]*"[^>]*>/g) || [];
  const scripts = assetSource.match(/<script\b[^>]*src="\/site-account(?:-auth)?\.js[^"]*"[^>]*><\/script>/g) || [];
  assert.equal(mounts.length, 1);
  assert.equal(styles.length, 1);
  assert.equal(scripts.length, 2);
  return styles.join('') + '<header class="exact-header">' + mounts[0] + '</header>' + scripts.join('');
}

function documentWith(body: string) {
  return '<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>' + body + '</body></html>';
}

async function fixture(t: TestContext, mobile = false) {
  const scripts = new Map([
    ['/site-account-auth.js', publicAsset('site-account-auth.js')],
    ['/site-account.js', publicAsset('site-account.js')],
    ['/teachers/auth.js', publicAsset('teachers/auth.js')],
    ['/noam-learning-config.js', 'window.NOAM_LEARNING_CONFIG = { googleEnabled: true, key: "fixture", url: location.origin };'],
    ['/vendor/supabase-2.116.0.js', provider],
  ]);
  const css = publicAsset('site-account.css');
  const siteHeader = readFileSync(new URL('../src/components/SiteHeader.astro', import.meta.url), 'utf8');
  const layout = readFileSync(new URL('../src/layouts/BaseLayout.astro', import.meta.url), 'utf8');
  const astroChrome = accountChrome(siteHeader, layout);
  const learningChrome = accountChrome(publicAsset('learning.html'));
  const errors: string[] = [];
  let origin = '';
  const calls: string[] = [];
  let identityServiceAvailable = true;

  async function serve(req: IncomingMessage, res: ServerResponse) {
    const url = new URL(req.url || '/', origin);
    const { pathname } = url;
    const cookies = new Map((req.headers.cookie || '').split('; ').map(cookie => {
      const index = cookie.indexOf('=');
      return [cookie.slice(0, index), decodeURIComponent(cookie.slice(index + 1))] as const;
    }));
    const account = cookies.get('fixture-account');
    const json = (body: object) => res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(body));
    const html = (body: string) => res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(documentWith(body));
    const cookie = (key: string, value: string) => `${key}=${encodeURIComponent(value)}; HttpOnly; Path=/; SameSite=Lax${value ? '' : '; Max-Age=0'}`;
    res.setHeader('cache-control', 'no-store');
    if (pathname === '/api/teacherSession') {
      const unavailable = () => res.writeHead(503, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: false }));
      if (req.method === 'GET' && !identityServiceAvailable) return unavailable();
      const identityOf = (selected: string) => ({
        status: 'signed-in', email: selected + '@example.test', displayName: selected === 'paid' ? teacherName : '',
      });
      if (req.method === 'GET') return json(account ? identityOf(account) : { status: 'signed-out', email: '' });
      let data = '';
      for await (const chunk of req) data += chunk;
      const body = JSON.parse(data);
      if (body.action === 'start') {
        assert.equal(body.siteAccount, true);
        calls.push('start');
        res.setHeader('set-cookie', [cookie('fixture-account', ''), cookie('fixture-return', body.returnTo)]);
        return json({ redirectTo: origin + '/teachers/login' });
      }
      if (body.action === 'expired') {
        res.setHeader('set-cookie', cookie('fixture-account', ''));
        return json({ ok: true });
      }
      if (body.action === 'logout') {
        calls.push('logout');
        res.setHeader('set-cookie', [cookie('fixture-account', ''), cookie('fixture-return', '')]);
        return json({ ok: true });
      }
      const selected = new Map([['fixture-paid', 'paid'], ['fixture-free', 'free']]).get(body.accessToken);
      if (!selected) return res.writeHead(403).end();
      if (body.action === 'identity' || body.action === 'refresh') {
        if (!identityServiceAvailable) return unavailable();
        res.setHeader('set-cookie', cookie('fixture-account', selected));
        const changed = account && account !== selected ? { identityChanged: true } : {};
        return json(body.action === 'identity' ? { ...identityOf(selected), ...changed } : { ok: true, ...changed });
      }
      calls.push('bridge:' + selected);
      res.setHeader('set-cookie', [cookie('fixture-account', selected), cookie('fixture-return', '')]);
      return json({ ok: true, returnTo: cookies.get('fixture-return') || body.returnTo, siteAccount: true });
    }
    if (pathname === '/fixture/choose') {
      assert.equal(url.searchParams.get('callback'), '/teachers/login');
      return html('<a id="paid" href="/teachers/login?code=paid">paid@example.test</a> <a id="free" href="/teachers/login?code=free">free@example.test</a> <a id="cancel" href="/teachers/login?error=access_denied">ביטול</a>');
    }
    if (pathname === '/teachers/login') {
      return html('<main data-teacher-auth="login" data-return-to="/teachers/start"><button id="teacher-google-sign-in"></button><p id="teacher-auth-status"></p></main>' +
        '<script defer src="/noam-learning-config.js"></script><script defer src="/vendor/supabase-2.116.0.js"></script><script defer src="/teachers/auth.js"></script>' + astroChrome);
    }
    if (scripts.has(pathname)) return res.writeHead(200, { 'content-type': 'application/javascript' }).end(scripts.get(pathname));
    if (pathname === '/site-account.css') return res.writeHead(200, { 'content-type': 'text/css' }).end(css);
    if (pathname === '/favicon.ico') return res.writeHead(204).end();
    if (!['/', '/learning.html', '/worksheets', '/teachers', '/teachers/start', game].includes(pathname)) throw Error('Unexpected fixture path ' + pathname);
    // Only the server-side fixture cookie decides membership. Changing a browser email
    // alone must never carry this paid marker into another account's response.
    const result = pathname === game ? `<p id="access">${account === 'paid' ? 'paid' : 'unpaid'}</p>` : '';
    return html((pathname === '/learning.html' ? learningChrome : astroChrome) + '<main><a id="learning" href="/learning.html">הלמידה שלי</a> <a id="game" href="' + game + '">משחק</a>' + result + '</main>');
  }

  const server = createServer((req, res) => {
    serve(req, res).catch(error => { errors.push(String(error)); res.writeHead(500).end(); });
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  origin = `http://127.0.0.1:${address.port}`;
  t.after(() => new Promise<void>(resolve => { server.close(() => resolve()); server.closeAllConnections(); }));
  const browser = await puppeteer.launch({ executablePath: resolveTestBrowser(), headless: true });
  t.after(() => browser.close());
  async function newPage() {
    const page = await browser.newPage();
    await page.setViewport(mobile ? { width: 360, height: 740, isMobile: true, hasTouch: true } : { width: 1280, height: 800 });
    page.setDefaultTimeout(7000);
    page.on('pageerror', error => errors.push(String(error)));
    await page.setRequestInterception(true);
    page.on('request', request => {
      if (new URL(request.url()).origin === origin) void request.continue();
      else { errors.push('Unexpected external request'); void request.abort(); }
    });
    return page;
  }
  function setIdentityServiceAvailable(value: boolean) { identityServiceAvailable = value; }
  return { page: await newPage(), newPage, origin, calls, errors, setIdentityServiceAvailable };
}

async function choose(page: Page, account: 'paid' | 'free') {
  await page.waitForSelector('#' + account, { visible: true });
  assert.equal(new URL(page.url()).searchParams.get('prompt'), 'select_account');
  await page.click('#' + account);
  await page.waitForFunction(() => location.pathname !== '/teachers/login' && !!document.querySelector('[data-account-toggle]'));
}

async function openAccount(page: Page, expectedEmail: string) {
  await page.click(toggle);
  await page.waitForSelector(identity, { visible: true });
  assert.ok((await page.$eval(identity, el => el.textContent || '')).includes(expectedEmail));
  assert.equal(await page.$eval(toggle, el => el.getAttribute('aria-expanded')), 'true');
}

function visibleText(page: Page, selector: string) {
  return page.$eval(selector, el => (el as HTMLElement).innerText.trim());
}

test('the teachers header shows the verified account without opening the menu and returns to sign-in after logout', async t => {
  const { page, origin, errors } = await fixture(t);
  await page.goto(origin + '/teachers');
  const signIn = action('login');
  await page.waitForSelector(signIn + ':not(:disabled)', { visible: true });
  assert.equal(await visibleText(page, signIn), googleLoginLabel);
  const mark = await page.$eval(signIn, (el) => {
    const label = el.querySelector('.nd-account__label');
    const person = el.querySelector('.nd-account__icon');
    const google = el.querySelector('.nd-account__google');
    const svg = google.querySelector('svg');
    const labelBox = label.getBoundingClientRect();
    const personBox = person.getBoundingClientRect();
    const googleBox = google.getBoundingClientRect();
    const svgHtml = svg.innerHTML;
    return {
      aria: el.getAttribute('aria-label'),
      label: label.textContent,
      personHidden: person.getAttribute('aria-hidden'),
      googleHidden: google.getAttribute('aria-hidden'),
      svgHidden: svg.getAttribute('aria-hidden') || '',
      svgFocusable: svg.getAttribute('focusable') || '',
      official: svgHtml.includes('M29.3987 18.1814') && svgHtml.includes('#3186FF') && svgHtml.includes('#FF4641') && svgHtml.includes('conic-gradient'),
      personLeft: personBox.left,
      labelLeft: labelBox.left,
      googleLeft: googleBox.left,
      googleWidth: googleBox.width,
      googleHeight: googleBox.height,
      textToG: labelBox.left - googleBox.right,
      nowrap: getComputedStyle(el).whiteSpace,
      aligned: Math.abs((personBox.top + personBox.height / 2) - (googleBox.top + googleBox.height / 2)),
    };
  });
  assert.equal(mark.aria, googleLoginLabel);
  assert.equal(mark.label, googleLoginLabel);
  assert.equal(mark.personHidden, 'true');
  assert.equal(mark.googleHidden, 'true');
  assert.equal(mark.svgHidden, 'true');
  assert.equal(mark.svgFocusable, 'false');
  assert.equal(mark.official, true);
  assert.ok(mark.personLeft > mark.labelLeft && mark.labelLeft > mark.googleLeft, JSON.stringify(mark));
  assert.ok(Math.abs(mark.googleWidth - 20) < 0.6 && Math.abs(mark.googleHeight - 20) < 0.6, JSON.stringify(mark));
  assert.ok(Math.abs(mark.textToG - 8) < 0.6, JSON.stringify(mark));
  assert.equal(mark.nowrap, 'nowrap');
  assert.ok(mark.aligned < 1.5, JSON.stringify(mark));
  await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true });
  const narrow = await page.$eval(signIn, (el) => {
    const rect = el.getBoundingClientRect();
    return { left: rect.left, right: rect.right, height: rect.height, whiteSpace: getComputedStyle(el).whiteSpace };
  });
  assert.ok(narrow.left >= 0 && narrow.right <= 390 && narrow.height >= 44, JSON.stringify(narrow));
  assert.equal(narrow.whiteSpace, 'nowrap');
  await page.setViewport({ width: 1280, height: 800 });
  await page.click(signIn);
  await choose(page, 'paid');
  assert.equal(page.url(), origin + '/teachers');

  for (const width of [1280, 320]) {
    await page.setViewport({ width, height: 800, isMobile: width === 320, hasTouch: width === 320 });
    await page.reload();
    await page.waitForSelector(toggle, { visible: true });
    assert.equal(await page.$eval(toggle, el => el.getAttribute('aria-expanded')), 'false');
    const nameplate = await visibleText(page, toggle);
    assert.match(nameplate, /מחובר/);
    assert.ok(nameplate.includes(teacherName), nameplate);
    const nameWidth = await page.$eval(toggle + ' bdi', el => el.getBoundingClientRect().width);
    assert.ok(nameWidth >= 44, 'room to read the start of the name even when it is ellipsized');
    assert.equal(await visibleText(page, action('logout')), 'התנתק');
    const boxes = await page.$$eval(toggle + ',' + action('logout'), controls => controls.map(el => {
      const { left, right, top, bottom, width, height } = el.getBoundingClientRect();
      return { left, right, top, bottom, width, height };
    }));
    assert.equal(boxes.length, 2);
    for (const box of boxes) assert.ok(box.left >= 0 && box.right <= width && box.width >= 44 && box.height >= 44, JSON.stringify(box));
    assert.ok(boxes[1].right <= boxes[0].left || boxes[0].right <= boxes[1].left, 'both controls must fit beside each other');
    assert.ok(Math.max(boxes[0].top, boxes[1].top) < Math.min(boxes[0].bottom, boxes[1].bottom), 'both controls on the same line');
  }
  await openAccount(page, 'paid@example.test');
  await page.keyboard.press('Escape');
  // A returning visitor may have only the verified HttpOnly session.
  await page.evaluate(() => localStorage.removeItem('noam-learning-auth-v1'));
  await page.reload();
  await page.waitForSelector(toggle, { visible: true });
  assert.ok((await visibleText(page, toggle)).includes(teacherName));
  await Promise.all([page.waitForNavigation(), page.tap(action('logout'))]);
  assert.equal(page.url(), origin + '/teachers');
  await page.waitForSelector(signIn + ':not(:disabled)', { visible: true });
  assert.equal(await visibleText(page, signIn), googleLoginLabel);
  assert.ok(!(await visibleText(page, '[data-site-account]')).includes(teacherName));
  assert.deepEqual(errors, []);
});

test('Google sign-in persists across pages; switching and logout change server-side game access', { timeout: 60000 }, async t => {
  const { page, newPage, origin, calls, errors } = await fixture(t);
  const watcher = await newPage();
  await watcher.goto(origin + game);
  await watcher.waitForSelector(action('login') + ':not(:disabled)', { visible: true });
  assert.equal(await watcher.$eval('#access', el => el.textContent), 'unpaid');
  await page.bringToFront();
  await page.goto(origin + '/worksheets?level=hatzava');
  await page.evaluate(() => sessionStorage.setItem('noam-checkout-draft-v1', 'guest-draft'));
  await page.waitForSelector(action('login') + ':not(:disabled)', { visible: true });
  await page.click(action('login'));
  await choose(page, 'paid');
  assert.equal(page.url(), origin + '/worksheets?level=hatzava');
  await watcher.waitForFunction(() => document.querySelector('#access')?.textContent === 'paid', { polling: 100 });
  await watcher.close();
  assert.equal(await page.evaluate(() => sessionStorage.getItem('noam-checkout-draft-v1')), 'guest-draft');
  await openAccount(page, 'paid@example.test');
  await page.keyboard.press('Escape');
  await Promise.all([page.waitForNavigation(), page.click('#learning')]);
  await page.waitForSelector(toggle, { visible: true });
  await openAccount(page, 'paid@example.test');
  await page.keyboard.press('Escape');
  await Promise.all([page.waitForNavigation(), page.click('#game')]);
  assert.equal(await page.$eval('#access', el => el.textContent), 'paid');

  for (const [account, access] of [['free', 'unpaid'], ['paid', 'paid']] as const) {
    const previous = account === 'free' ? 'paid' : 'free';
    await openAccount(page, previous + '@example.test');
    const draftKeys = ['teacher-generation-draft-v1', 'noam-checkout-draft-v1', 'noam-subscription-cancel-result-v1'];
    await page.evaluate(keys => keys.forEach(key => sessionStorage.setItem(key, 'previous-account')), draftKeys);
    const before = calls.length;
    await page.click(action('switch'));
    await choose(page, account);
    assert.deepEqual(calls.slice(before), ['logout', 'start', 'bridge:' + account]);
    assert.equal(page.url(), origin + game);
    assert.deepEqual(await page.evaluate(keys => keys.map(key => sessionStorage.getItem(key)), draftKeys), [null, null, null]);
    assert.equal(await page.$eval('#access', el => el.textContent), access);
    const visibleIdentity = await visibleText(page, toggle);
    assert.ok(visibleIdentity.includes(account === 'free' ? 'free@example.test' : teacherName), visibleIdentity);
    await openAccount(page, account + '@example.test');
    assert.ok(!(await page.$eval(identity, el => el.textContent || '')).includes(previous + '@example.test'));
    await page.keyboard.press('Escape');
  }

  assert.equal(await page.$eval(toggle, el => el.getAttribute('aria-expanded')), 'false');
  await page.waitForSelector(action('logout'), { visible: true });
  await page.click(action('logout'));
  await page.waitForSelector(action('login') + ':not(:disabled)', { visible: true });
  await page.goto(origin + game);
  await page.waitForSelector(action('login') + ':not(:disabled)', { visible: true });
  assert.equal(await page.$eval('#access', el => el.textContent), 'unpaid');
  assert.equal(await page.$eval(identity, el => el.textContent || ''), '');
  await page.waitForSelector(identity, { hidden: true });
  assert.deepEqual(errors, []);
});

test('mobile account controls fit, support touch and keyboard, and restore focus on Escape', { timeout: 45000 }, async t => {
  const { page, origin, errors } = await fixture(t, true);
  await page.goto(origin + '/');
  await page.waitForSelector(action('login') + ':not(:disabled)', { visible: true });
  await page.tap(action('login'));
  await choose(page, 'free');
  await page.focus(toggle);
  await page.keyboard.press('Enter');
  await page.waitForSelector(action('switch'), { visible: true });
  const bounds = await page.$$eval(toggle + ',' + action('switch') + ',' + action('logout'), els => els.map(el => {
    const { width, height, left, right } = el.getBoundingClientRect();
    return { width, height, left, right, viewport: document.documentElement.clientWidth };
  }));
  assert.equal(bounds.length, 3);
  for (const box of bounds) assert.ok(box.width >= 44 && box.height >= 44 && box.left >= 0 && box.right <= box.viewport, JSON.stringify(box));
  assert.equal(await page.$eval(action('switch'), el => el === document.activeElement), true);
  await page.keyboard.press('Tab');
  assert.equal(await page.$eval(action('logout'), el => el === document.activeElement), true);
  assert.equal(await page.$eval(toggle, el => el.getAttribute('aria-expanded')), 'false');
  assert.equal((await page.$$(action('logout'))).length, 1);
  await page.focus(toggle);
  await page.keyboard.press('Enter');
  await page.waitForSelector(action('switch'), { visible: true });
  await page.keyboard.press('Escape');
  assert.equal(await page.$eval(toggle, el => el === document.activeElement && el.getAttribute('aria-expanded') === 'false'), true);
  await page.tap(toggle);
  await page.waitForSelector(action('switch'), { visible: true });
  await Promise.all([page.waitForNavigation(), page.tap('#learning')]);
  await page.waitForSelector(toggle, { visible: true });
  assert.equal(await page.$eval(toggle, el => el.getAttribute('aria-expanded')), 'false');
  assert.deepEqual(errors, []);
});

test('cancelling the chooser clears the previous paid session in both open tabs', { timeout: 45000 }, async t => {
  const { page, newPage, origin, errors } = await fixture(t);
  await page.goto(origin + game);
  await page.waitForSelector(action('login') + ':not(:disabled)', { visible: true });
  await page.click(action('login'));
  await choose(page, 'paid');
  const other = await newPage();
  await other.goto(origin + game);
  await other.waitForSelector(toggle, { visible: true });
  assert.equal(await other.$eval('#access', el => el.textContent), 'paid');

  await page.bringToFront();
  await openAccount(page, 'paid@example.test');
  await page.click(action('switch'));
  await page.waitForSelector('#cancel', { visible: true });
  assert.equal(new URL(page.url()).searchParams.get('prompt'), 'select_account');
  await other.waitForFunction(() => document.querySelector('#access')?.textContent === 'unpaid', { polling: 100 });
  await page.click('#cancel');
  await page.waitForFunction(() => document.querySelector('#teacher-auth-status')?.textContent?.includes('לא הושלמה'));
  await page.goto(origin + game);
  for (const tab of [page, other]) {
    await tab.bringToFront();
    await tab.waitForSelector(action('login') + ':not(:disabled)', { visible: true });
    assert.equal(await tab.$eval('#access', el => el.textContent), 'unpaid');
    assert.equal(await tab.$eval(identity, el => el.textContent || ''), '');
  }
  assert.deepEqual(errors, []);
});

test('retry after an identity outage restores the verified account without opening OAuth', { timeout: 45000 }, async t => {
  const { page, origin, calls, errors, setIdentityServiceAvailable } = await fixture(t);
  const current = origin + '/worksheets?level=hatzava';
  await page.goto(current);
  await page.waitForSelector(action('login') + ':not(:disabled)', { visible: true });
  await page.click(action('login'));
  await choose(page, 'paid');
  const log = [...calls];

  setIdentityServiceAvailable(false);
  await page.reload();
  await page.waitForSelector(action('retry') + ':not(:disabled)', { visible: true });
  await page.waitForSelector(action('login'), { hidden: true });
  setIdentityServiceAvailable(true);
  await page.click(action('retry'));
  await page.waitForSelector(toggle, { visible: true });
  await openAccount(page, 'paid@example.test');
  assert.equal(page.url(), current);
  assert.deepEqual(calls, log);
  assert.deepEqual(errors, []);
});
