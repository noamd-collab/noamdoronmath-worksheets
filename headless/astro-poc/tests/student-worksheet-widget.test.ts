import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import puppeteer, { type Browser, type Page } from 'puppeteer-core';
import { resolveTestBrowser } from './helpers/chromium';

const studentRequest = 'אפשר לקבל קישור לדף עבודה לכיתה ח׳ בנושא בעיות אחוזים, ברמה א׳?';
const directoryAnswer = 'דף התרגול המבוקש';
const worksheetHref = '/worksheets/fixture-level-a.pdf';

const directoryFixture = `
  export function lookupStudentWorksheet(message) {
    window.calls.push(['lookup', message]);
    if (message !== ${JSON.stringify(studentRequest)}) return null;
    return {answer: '${directoryAnswer}', primary: {label: 'רמה א׳', href: '${worksheetHref}'}, chips: []};
  }
`;
const sdkFixture = `
  window.calls = [];
  window.NoamBotClient = {
    version: '20261101-sdk-lifecycle',
    create(options) {
      if (!options.enabled) throw new Error('Expected the protected client');
      return {async postJson(path, body) {
        window.calls.push(['protected', path, body.message, body.page.kind]);
        return {answer: 'protected reply', chips: []};
      }};
    }
  };
`;

async function openFixture(browser: Browser, widget: string, teacher = false, directoryAvailable = true) {
  const page = await browser.newPage();
  const html = `<!doctype html><html><head><title>Fixture</title></head>
    <body${teacher ? ' data-noam-companion="teacher"' : ''}>
      <span data-noam-ai-launch-slot></span>
      <script>${sdkFixture}</script><script src="/noam-site-companion.js"></script>
    </body></html>`;
  let directoryRequests = 0;
  await page.setRequestInterception(true);
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (request.isNavigationRequest()) return void request.respond({contentType: 'text/html', body: html});
    if (path === '/noam-site-companion.js') return void request.respond({contentType: 'text/javascript', body: widget});
    if (path === '/student-worksheet-directory.js') {
      directoryRequests++;
      return void request.respond({status: directoryAvailable ? 200 : 404, contentType: 'text/javascript',
        headers: {'Access-Control-Allow-Origin': '*'}, body: directoryAvailable ? directoryFixture : ''});
    }
    void request.abort();
  });
  await page.goto('https://worksheet-fixture.test:4337/' + (teacher ? 'teachers/app' : ''));
  await page.click('#noam-site-companion-launch');
  return {page, directoryRequests: () => directoryRequests};
}

async function submit(page: Page, message: string, answer: string) {
  await page.$eval('#noam-site-companion-input', (input, text) => {
    const field = input as HTMLInputElement;
    field.value = text;
    field.form!.requestSubmit();
  }, message);
  await page.waitForFunction(expected => document.getElementById('noam-site-companion-answer')?.textContent === expected,
    {timeout: 3000, polling: 25}, answer);
}

test('student catalog lookup precedes the protected service in the shipped site and standalone forms', async () => {
  const browser = await puppeteer.launch({headless: true, executablePath: resolveTestBrowser()});
  try {
    for (const [asset, protectedPath] of [
      ['../public/noam-site-companion.js', '/api/noamSiteCompanion'],
      ['../../../noam-site-companion.js', 'https://amiramnoam.wixstudio.com/my-site-2/_functions/noamSiteCompanion'],
    ]) {
      const widget = readFileSync(new URL(asset, import.meta.url), 'utf8');
      const home = await openFixture(browser, widget);
      assert.equal(home.directoryRequests(), 0, 'no directory download before a question');
      await submit(home.page, studentRequest, directoryAnswer);
      assert.equal(await home.page.$eval('#noam-site-companion-primary', a => a.getAttribute('href')), worksheetHref);
      assert.deepEqual(await home.page.evaluate(() => (window as any).calls), [['lookup', studentRequest]]);
      const generalRequest = 'איפה המחשבון באתר?';
      await submit(home.page, generalRequest, 'protected reply');
      assert.deepEqual(await home.page.evaluate(() => (window as any).calls.at(-1)),
        ['protected', protectedPath, generalRequest, 'home']);
      await home.page.close();

      const teacher = await openFixture(browser, widget, true);
      await submit(teacher.page, studentRequest, 'protected reply');
      assert.deepEqual(await teacher.page.evaluate(() => (window as any).calls),
        [['protected', protectedPath, studentRequest, 'teachers']]);
      assert.equal(teacher.directoryRequests(), 0, 'teacher workspace keeps its intake and access checks');
      await teacher.page.close();

      const unavailable = await openFixture(browser, widget, false, false);
      await submit(unavailable.page, studentRequest, 'protected reply');
      assert.equal(unavailable.directoryRequests(), 1);
      assert.deepEqual(await unavailable.page.evaluate(() => (window as any).calls),
        [['protected', protectedPath, studentRequest, 'home']]);
      await unavailable.page.close();
    }
  } finally {
    await browser.close();
  }
});
