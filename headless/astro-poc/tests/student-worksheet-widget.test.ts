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
        if (window.holdResponse) {
          window.calls.push(body.page.grade);
          return new Promise(resolve => { window.finish = resolve; });
        }
        window.calls.push(['protected', path, body.message, body.page.kind]);
        return {answer: 'protected reply', chips: []};
      }};
    }
  };
`;

async function openFixture(browser: Browser, widget: string, teacher = false, directoryAvailable = true) {
  const page = await browser.newPage();
  const html = `<!doctype html><html><head><title>Fixture</title></head>
    <body data-noam-ai-grade="8"${teacher ? ' data-noam-companion="teacher"' : ''}>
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
  await page.goto('https://worksheet-fixture.test:4337/' + (teacher ? 'teachers/app' : 'grade-8'));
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
      const gradePage = await openFixture(browser, widget);
      assert.equal(gradePage.directoryRequests(), 0, 'no directory download before a question');
      await submit(gradePage.page, studentRequest, directoryAnswer);
      assert.equal(await gradePage.page.$eval('#noam-site-companion-primary', a => a.getAttribute('href')), worksheetHref);
      assert.deepEqual(await gradePage.page.evaluate(() => (window as any).calls), [['lookup', studentRequest]]);
      const generalRequest = 'איפה המחשבון באתר?';
      await submit(gradePage.page, generalRequest, 'protected reply');
      assert.deepEqual(await gradePage.page.evaluate(() => (window as any).calls.at(-1)),
        ['protected', protectedPath, generalRequest, 'topic']);
      await gradePage.page.close();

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
        [['protected', protectedPath, studentRequest, 'topic']]);
      await unavailable.page.close();
    }
  } finally {
    await browser.close();
  }
});

test('the launcher is in the public menu, and still follows a middle grade on the viewer and teacher app', async () => {
  const browser = await puppeteer.launch({headless: true, executablePath: resolveTestBrowser()});
  try {
    for (const asset of ['../public/noam-site-companion.js', '../../../noam-site-companion.js']) {
      const widget = readFileSync(new URL(asset, import.meta.url), 'utf8');
      const page = await browser.newPage();
      await page.setViewport({width: 390, height: 844, isMobile: true, hasTouch: true});
      let attributes = '';
      const catalog = [{pdf: 'middle.pdf', g: 8}, {pdf: 'elementary.pdf', g: 4}];
      await page.setRequestInterception(true);
      page.on('request', request => {
        if (request.isNavigationRequest()) {
          const body = `<!doctype html><meta charset="utf-8"><body ${attributes}><button id="ramzi-fixture">רמזי</button><span data-noam-ai-launch-slot></span>
            <script>window.NOAM_LEARNING_CATALOG=${JSON.stringify(catalog)};${sdkFixture}</script>
            <script src="/noam-site-companion.js"></script></body>`;
          return void request.respond({contentType: 'text/html', body});
        }
        if (new URL(request.url()).pathname === '/noam-site-companion.js') {
          return void request.respond({contentType: 'text/javascript', body: widget});
        }
        void request.abort();
      });
      const goto = async (path: string, attrs = '') => {
        attributes = attrs;
        await page.goto('https://worksheet-fixture.test:4337' + path);
      };
      const launcher = '#noam-site-companion-launch';
      // Viewer stays grade-gated (Ramzi's page). Public pages, including the
      // homepage, keep the same Noam AI menu entry (Noam, 10 Dec 2026).
      for (const [path, attrs] of [
        ['/worksheet-viewer-noam.html?pdf=unregistered.pdf&g=8', ''],
        ['/worksheet-viewer-noam.html?pdf=middle.pdf&g=7', ''],
        ['/worksheet-viewer-noam.html?pdf=elementary.pdf&g=8', ''],
      ]) {
        await goto(path, attrs);
        assert.equal(await page.$(launcher), null, asset + path);
        assert.equal(await page.$eval('#ramzi-fixture', button => button.textContent), 'רמזי');
      }
      for (const [path, attrs] of [
        ['/', ''], ['/?grade=9', ''], ['/games', ''], ['/unknown-grade-8', ''],
        ['/grade-6', 'data-noam-ai-grade="6"'], ['/grade-10', 'data-noam-ai-grade="10"'],
        ['/worksheets', 'data-noam-ai-grade="7"'], ['/worksheets?grade=6', 'data-noam-ai-grade="7"'],
        ['/grade-7', 'data-noam-ai-grade="7"'], ['/grade-8', 'data-noam-ai-grade="8"'],
        ['/grade-9', 'data-noam-ai-grade="9"'], ['/worksheets?level=hatzava', 'data-noam-ai-grade="7"'],
        ['/worksheets?grade=8', 'data-noam-ai-grade="8"'], ['/worksheet-viewer-noam.html?pdf=middle.pdf', ''],
      ]) {
        await goto(path, attrs);
        assert.ok(await page.$(launcher), asset + path);
      }

      await goto('/worksheet-viewer-noam.html?edition=new-r1&pdf=reviewed.pdf&g=8');
      assert.equal(await page.$(launcher), null);
      await page.evaluate(() => {
        document.body.dataset.noamCompanionEditionSearch = location.search;
        document.body.dataset.noamAiGrade = '8';
        document.dispatchEvent(new Event('noam-companion-gradechange'));
      });
      assert.ok(await page.$(launcher), 'the live viewer can establish a newly bound edition');
      await page.click(launcher);
      assert.equal(await page.$('#noam-site-companion-ramzi'), null);
      await submit(page, 'אפשר רמז?', 'בדף העבודה אפשר לקרוא רמז שמור ליד סעיף שמסומן בכפתור רמז. נועם AI עוזר למצוא דפים באתר.');
      assert.deepEqual(await page.evaluate(() => (window as any).calls), [], 'hint requests stay local');
      assert.equal(await page.$('#noam-site-companion-ramzi'), null);
      await goto('/teachers/app', 'data-noam-companion="teacher"');
      assert.equal(await page.$(launcher), null);
      const changeGrade = async (value: string) => page.evaluate(grade => {
        document.body.dataset.noamAiGrade = grade;
        document.dispatchEvent(new Event('noam-companion-gradechange'));
      }, value);
      await changeGrade('8');
      await page.click(launcher);
      await page.evaluate(() => {
        (window as any).holdResponse = true;
        const input = document.querySelector<HTMLInputElement>('#noam-site-companion-input')!;
        input.value = 'איפה מוצאים דפי עבודה?';
        input.form!.requestSubmit();
      });
      await page.waitForFunction(() => typeof (window as any).finish === 'function', {timeout: 3000});
      assert.deepEqual(await page.evaluate(() => (window as any).calls), [8]);
      await changeGrade('6');
      assert.equal(await page.$eval('[data-noam-ai-launch-slot]', el => (el as HTMLElement).hidden), true);
      await page.evaluate(() => {
        (window as any).finish({answer: 'stale response', chips: []});
        const input = document.querySelector<HTMLInputElement>('#noam-site-companion-input')!;
        input.value = 'אסור להגיש';
        input.form!.requestSubmit();
      });
      await changeGrade('9');
      await page.click(launcher);
      assert.equal(await page.$eval('#noam-site-companion-input', el => (el as HTMLInputElement).value), '');
      assert.doesNotMatch(await page.$eval('#noam-site-companion-answer', el => el.textContent || ''), /stale response/);
      assert.deepEqual(await page.evaluate(() => (window as any).calls), [8]);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});
