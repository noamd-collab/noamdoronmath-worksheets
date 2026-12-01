import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import puppeteer, { type Browser, type HTTPRequest, type Page } from 'puppeteer-core';
import { resolveTestBrowser } from './helpers/chromium.ts';

const pub = join(dirname(fileURLToPath(import.meta.url)), '../public');
const pdf = '3f9546987fea4b9aa4294249ea017278';
const manifest = readFileSync(join(pub, 'noam-ai/manifests', pdf + '.json'), 'utf8');
const viewer = readFileSync(join(pub, 'worksheet-viewer-noam.html'), 'utf8');
const url = 'http://worksheet.test/worksheet-viewer-noam.html?g=9&x=G9-T41&lv=a&pdf=' + pdf;
const choices = '#panel:not(.hidden) button[data-exact-choice^="q:"]';

async function fixture(browser: Browser, width: number, worksheetUrl = url) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 844, hasTouch: width < 500, isMobile: width < 500 });
  page.setDefaultTimeout(7000);
  await page.setRequestInterception(true);
  let receiveRequest!: (request: HTTPRequest) => void;
  function waitForMapRequest() {
    return new Promise<HTTPRequest>(resolve => { receiveRequest = resolve; });
  }
  let mapRequest = waitForMapRequest();
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (request.url() === worksheetUrl) {
      void request.respond({ status: 200, contentType: 'text/html', body: viewer });
    } else if (path === '/noam-ai/manifests/' + pdf + '.json') {
      receiveRequest(request);
    } else {
      // The picker uses the local question map, so neither Wix, Google nor the tutor API is needed.
      void request.abort();
    }
  });
  await page.goto(worksheetUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#exactHelpTab');
  // Model one painted PDF page; the released renderer creates the actual pins and their click handlers.
  await page.$eval('#pdfPages', container => {
    container.innerHTML = '<div class="pdf-page" data-page="1" style="height:840px;width:590px"></div>';
  });
  async function releaseMap(status = 200) {
    const request = await mapRequest;
    mapRequest = waitForMapRequest();
    await request.respond({ status, contentType: 'application/json', body: status === 200 ? manifest : '{}' });
    await page.waitForNetworkIdle({ idleTime: 50 });
  }
  return { page, releaseMap };
}

async function pressEntry(page: Page) {
  if (page.viewport()?.hasTouch) await page.tap('#noamAiToggle');
  else await page.click('#noamAiToggle');
}

describe('opening the worksheet tutor', { timeout: 30_000 }, () => {
  let browser: Browser;
  before(async () => {
    browser = await puppeteer.launch({
      executablePath: resolveTestBrowser(), headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
  });
  after(async () => { await browser.close(); });

  for (const width of [1440, 600, 390, 320]) {
    it(`opens the actual question picker with one press at ${width}px`, async () => {
      const { page, releaseMap } = await fixture(browser, width);
      try {
        await releaseMap();
        const entry = await page.$eval('#noamAiToggle', button => {
          const description = document.getElementById(button.getAttribute('aria-describedby') ?? '');
          const printable = document.querySelector<HTMLAnchorElement>('#pdfOpenFull')!;
          const visible = [button, description, printable].every(element => {
            if (!element?.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false;
            const { top, left, right, bottom, height, width } = element.getBoundingClientRect();
            return height > 0 && width > 0 && top >= 0 && left >= 0 && right <= innerWidth && bottom <= innerHeight;
          });
          const aiBox = button.getBoundingClientRect();
          const pdfBox = printable.getBoundingClientRect();
          const moreBox = document.querySelector('#phoneTools > summary')!.getBoundingClientRect();
          const helpBox = description?.getBoundingClientRect();
          return {
            label: button.textContent?.trim(), description: description?.textContent?.trim(),
            visible,
            height: aiBox.height,
            toolbarRowOverlap: Math.min(aiBox.bottom, pdfBox.bottom, moreBox.bottom) - Math.max(aiBox.top, pdfBox.top, moreBox.top),
            helpBelowControls: !!helpBox && helpBox.top >= Math.max(aiBox.bottom, pdfBox.bottom, moreBox.bottom),
            buttonColor: getComputedStyle(button).backgroundColor,
            printColor: getComputedStyle(printable).backgroundColor,
            pdf: printable.href,
          };
        });
        assert.equal(entry.label, 'פתרו באמצעות Noam AI');
        assert.equal(entry.description, 'נתקעתם בתרגיל בבית? רמזי, העוזר האישי שלכם, יעזור לכם למצוא את הצעד הבא.');
        assert.ok(entry.visible, 'AI entry, its explanation and PDF are all visible before scrolling');
        assert.notEqual(entry.buttonColor, entry.printColor, 'AI and PDF actions remain visually distinct');
        if (width < 500) {
          assert.ok(entry.height >= 44, 'phone tap target');
          assert.ok(entry.toolbarRowOverlap >= 40, 'AI, PDF, and More share the first toolbar row');
        }
        if (width <= 600) assert.ok(entry.helpBelowControls, 'help wraps onto its own row below the actions');
        assert.ok(entry.pdf.endsWith(pdf + '.pdf'));
        assert.equal(await page.$eval('#panel', el => el.classList.contains('hidden')), true);
        await pressEntry(page);
        await page.waitForSelector(choices, { visible: true });
        assert.equal(await page.$eval('#noamAiToggle', el => el.getAttribute('aria-pressed')), 'true');
        if (width < 500) assert.equal(await page.$eval('#exactHelpTab', el => el.getAttribute('aria-selected')), 'true');
        // The site companion can also click the native opener after switching AI mode on.
        const samePicker = await page.evaluate(() => {
          const picker = document.querySelector('#panelBody .noam-question-list');
          document.getElementById('fab')!.click();
          return picker !== null && picker === document.querySelector('#panelBody .noam-question-list');
        });
        assert.equal(samePicker, true, 'an already-open question picker is preserved');
        await page.emulateMediaType('print');
        await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
        assert.equal(await page.$eval('#noamAiEntry', element => element.checkVisibility()), false);
      } finally {
        await page.close();
      }
    });
  }

  it('keeps the PDF available without offering middle-school AI on an ineligible worksheet link', async () => {
    const otherGrade = new URL(url);
    otherGrade.searchParams.set('g', '10');
    otherGrade.searchParams.set('x', 'G10-T41');
    const { page } = await fixture(browser, 390, otherGrade.href);
    try {
      const state = await page.$eval('#noamAiToggle', button => {
        const description = document.getElementById('noamAiHelp');
        const printable = document.querySelector<HTMLAnchorElement>('#pdfOpenFull')!;
        return { ai: button.checkVisibility(), description: description?.checkVisibility(), pdf: printable.href };
      });
      assert.equal(state.ai, false);
      assert.ok(!state.description);
      assert.ok(state.pdf.endsWith(pdf + '.pdf'));
    } finally {
      await page.close();
    }
  });

  it('opens during loading, and replaces the loading state with selectable exercises', async () => {
    const { page, releaseMap } = await fixture(browser, 390);
    try {
      await pressEntry(page);
      await page.waitForSelector('#panel:not(.hidden) [role="status"]', { visible: true });
      await releaseMap();
      await page.waitForSelector(choices, { visible: true });
    } finally {
      await page.close();
    }
  });

  it('keeps a cancelled request closed when the map arrives and supports reopening', async () => {
    const { page, releaseMap } = await fixture(browser, 1440);
    try {
      await pressEntry(page);
      await page.waitForSelector('#panel:not(.hidden)', { visible: true });
      await pressEntry(page);
      await releaseMap();
      assert.equal(await page.$eval('#noamAiToggle', el => el.getAttribute('aria-pressed')), 'false');
      assert.equal(await page.$eval('#panel', el => el.classList.contains('hidden')), true);
      await pressEntry(page);
      await page.waitForSelector(choices, { visible: true });
    } finally {
      await page.close();
    }
  });

  it('retries a failed map in the open panel', async () => {
    const { page, releaseMap } = await fixture(browser, 390);
    try {
      await pressEntry(page);
      await releaseMap(404);
      await page.waitForSelector('#panel:not(.hidden) #noamRetryQuestions', { visible: true });
      await page.tap('#noamRetryQuestions');
      await page.waitForSelector('#panel:not(.hidden) [role="status"]', { visible: true });
      await releaseMap();
      await page.waitForSelector(choices, { visible: true });
    } finally {
      await page.close();
    }
  });

  it('keeps a direct question-pin selection in the chat without replacing it with the picker', async () => {
    const { page, releaseMap } = await fixture(browser, 1440);
    try {
      await releaseMap();
      const pin = await page.waitForSelector('.noam-exercise-pin');
      assert.ok(pin);
      // The test page supplies no PDF artwork; invoke the real generated pin's click event.
      await pin.evaluate(el => (el as HTMLButtonElement).click());
      await page.waitForSelector('#panel:not(.hidden) #panelBody.is-chat', { visible: true });
      assert.equal(await page.$eval('#noamAiToggle', el => el.getAttribute('aria-pressed')), 'true');
      assert.equal(await page.$('#panelBody .noam-question-list'), null);
    } finally {
      await page.close();
    }
  });
});
