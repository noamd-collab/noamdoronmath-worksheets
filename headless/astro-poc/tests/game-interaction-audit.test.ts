/** Browser regressions for the audited game scenes, served by a disposable local Astro preview. */
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import type { Browser, KeyInput, Page, Viewport } from 'puppeteer-core';
import { launchBrowser, startReviewServer, type ReviewServer } from './helpers/landingMotion.ts';

type GameWindow = typeof window & {
  __lesson: {
    state: { idx: number; busy: boolean; typing: boolean };
    steps: { cue: string; cueDone: string }[];
    goStep(index: number): void;
  };
};

let server: ReviewServer;
let browser: Browser;
before(async () => {
  server = await startReviewServer('/games/achuzim/play');
  browser = await launchBrowser();
});
after(async () => {
  try { await browser?.close(); } finally { server?.stop(); }
});

const devices: Record<string, Viewport> = {
  desktop: { width: 1280, height: 900 },
  phone: { width: 390, height: 844, isMobile: true, hasTouch: true }
};

for (const [device, viewport] of Object.entries(devices)) {
  describe(device, () => {
    let page: Page;
    before(async () => {
      page = await browser.newPage();
      await page.setViewport(viewport);
    });
    after(async () => { await page?.close(); });

    async function click(selector: string, times = 1) {
      for (let i = 0; i < times; i++) {
        if (viewport.hasTouch) await page.tap(selector);
        else await page.click(selector);
      }
    }
    async function open(slug: string) {
      const res = await page.goto(new URL('/games/' + slug + '/play', server.origin).href, { waitUntil: 'domcontentloaded' });
      assert.equal(res?.status(), 200);
      await page.waitForSelector('#next');
      await click('#next');
      await page.waitForFunction(() => (window as GameWindow).__lesson.state.idx === 1);
    }
    // Go directly to the next audited scene, bypassing unrelated quiz questions.
    async function stage(n: number) {
      await page.evaluate((n) => (window as GameWindow).__lesson.goStep(n - 1), n);
    }
    const text = (selector: string) => page.$eval(selector, el => el.textContent?.trim() ?? '');
    const disabled = (selector: string) => page.$eval(selector, el => (el as HTMLButtonElement).disabled);
    const note = () => text('#sceneNote[role="status"][aria-live="polite"]');
    async function bubble() {
      await page.waitForFunction(() => !(window as GameWindow).__lesson.state.typing);
      return page.$eval('#bubbleText[aria-live="polite"]', el => (el as HTMLElement).innerText.replace(/\s+/g, ' ').trim());
    }

    it('locks equivalent fractions again after editing a solved bar or resetting either scene', async () => {
      await open('shivrim-shkulim');
      async function press(label: string) {
        const buttons = await page.$$('#sceneRow button');
        for (const button of buttons) {
          if ((await button.evaluate(el => el.textContent ?? '')).includes(label)) {
            await button.focus();
            await page.keyboard.press('Enter');
            await page.waitForFunction(() => !(window as GameWindow).__lesson.state.busy);
            return;
          }
        }
        assert.fail('No scene control for ' + label);
      }
      async function expectReady(ready: boolean) {
        assert.equal(await page.$eval('#next', el => el.getAttribute('aria-disabled')), String(!ready));
        const expectedCue = await page.evaluate(ready => {
          const game = (window as GameWindow).__lesson;
          const step = game.steps[game.state.idx];
          return ready ? step.cueDone : step.cue;
        }, ready);
        assert.equal(await text('#cue'), expectedCue);
      }

      await press('חתוך'); await press('חתוך');
      await expectReady(true);
      await press('התחל מחדש'); await expectReady(false);

      await stage(4);
      for (let i = 0; i < 4; i++) await press('עוד חתיכה');
      await expectReady(true);
      await press('פחות חתיכה'); await expectReady(false);
      await click('#next');
      assert.equal(await page.evaluate(() => (window as GameWindow).__lesson.state.idx), 3);
      await press('עוד חתיכה'); await expectReady(true);
      await press('עוד חתיכה'); await expectReady(false);
      await press('פחות חתיכה'); await expectReady(true);

      await stage(6);
      await press('חלק ב־2'); await press('חלק ב־2'); await press('חלק ב־3');
      await expectReady(true);
      await press('התחל מחדש'); await expectReady(false);
    });

    it('recomputes all three percentage scenes after completing each target', async () => {
      await open('achuzim');
      await click('[data-d="10"]', 2);
      await click('[data-d="1"]', 5);
      assert.equal(await disabled('#next'), false);
      await click('[data-d="1"]');
      assert.match(await note(), /26.*52/u);
      await stage(4);
      await click('[data-d="5"]', 4);
      assert.equal(await disabled('#next'), false);
      await click('[data-d="5"]');
      assert.match(await note(), /25%.*37\.5.*112\.5/u);
      await stage(6);
      await click('[data-d="5"]', 5);
      assert.equal(await disabled('#next'), false);
      await click('[data-d="5"]');
      assert.match(await note(), /18.*60.*30%/u);
      const classExplanation = await bubble();
      assert.match(classExplanation, /אחוז אחד/u);
      assert.doesNotMatch(classExplanation, /25%|רבע/u);
      assert.equal(await page.$eval('#next', el => el.getAttribute('aria-disabled')), 'false');
    });

    it('shows the last operation and direction when revisiting 47 and 470', async () => {
      await open('erech-hamakom');
      async function move(selector: string, expected: string) {
        await click(selector);
        await page.waitForFunction((value) => document.querySelector('#sceneCap')?.textContent?.trim() === value, {}, expected);
      }
      await move('#mulBtn', '4.7 × 10 = 47');
      await move('#mulBtn', '47 × 10 = 470');
      await move('#divBtn', '470 ÷ 10 = 47');
      assert.match(await note(), /ימינה.*4.*עשרות/u);
      await move('#mulBtn', '47 × 10 = 470');
      assert.match(await note(), /שמאלה.*4.*מאות/u);
    });

    it('adds exactly ten hundredths in either order and near capacity', async () => {
      await open('erech-hamakom');
      await stage(4);
      await click('#sqPlus', 5);
      await click('#stripPlus');
      assert.equal(await text('[data-n]'), '0.15');
      await click('#stripPlus', 2);
      assert.equal(await text('[data-n]'), '0.35');
      await stage(4);
      await click('#stripPlus', 3);
      await click('#sqPlus', 5);
      assert.equal(await text('[data-n]'), '0.35');
      await click('#stripPlus', 6);
      assert.equal(await text('[data-n]'), '0.95');
      assert.equal(await disabled('#stripPlus'), true);
      await click('#sqPlus', 5);
      assert.equal(await text('[data-n]'), '1');
      assert.equal(await disabled('#sqPlus'), true);
    });

    it('makes tenth steps atomic on both sides of the number line and keeps Home/End navigation', async () => {
      await open('erech-hamakom');
      await stage(6);
      async function key(dot: string, name: KeyInput) {
        await page.$eval(dot, el => (el as SVGElement).focus());
        await page.keyboard.press(name);
      }
      await key('#dA', 'Home');
      await click('#AP1', 5);
      assert.equal(await disabled('#AM10'), true);
      await key('#dA', 'PageDown');
      assert.equal(await text('[data-v="A"]'), '0.05');
      await key('#dB', 'End');
      await click('#BM1', 5);
      assert.equal(await disabled('#BP10'), true);
      await key('#dB', 'PageUp');
      assert.equal(await text('[data-v="B"]'), '0.95');
      await click('#BM10');
      assert.equal(await text('[data-v="B"]'), '0.85');
    });

    it('tracks the current slope and clears checked feedback after the guess changes', async () => {
      await open('shipua-kavi');
      await click('[data-mv="1,0"]', 2);
      assert.equal(await disabled('#next'), false);
      await click('[data-mv="0,1"]');
      assert.equal(await text('[data-v="slope"]'), '1');
      assert.match(await note(), /1/u);
      assert.doesNotMatch(await note(), /2/u);
      const slopeExplanation = await bubble();
      assert.match(slopeExplanation, /הגובה משתנה/u);
      assert.doesNotMatch(slopeExplanation, /2|שניים/u);
      assert.equal(await page.$eval('#next', el => el.getAttribute('aria-disabled')), 'false');
      await stage(4);
      async function setRange(key: string, value: number) {
        await page.$eval('[data-s="' + key + '"]', (el, v) => {
          (el as HTMLInputElement).value = String(v);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }, value);
      }
      await setRange('m', 3);
      await setRange('b', -2);
      assert.match(await note(), /בדיוק/u);
      await setRange('m', 4);
      assert.doesNotMatch(await note(), /בדיוק/u);
      assert.match(await text('#sceneCap'), /4x/u);
      const lineExplanation = await bubble();
      assert.match(lineExplanation, /התלילות/u);
      assert.doesNotMatch(lineExplanation, /בדיוק|חופפים|התאמה מושלמת/u);
      await stage(9);
      await click('#bonusToggle');
      const coordinates = (await text('#bonus [data-ex]')).replaceAll('−', '-').match(/-?\d+/g);
      assert.ok(coordinates && coordinates.length === 4);
      const [x1, y1, x2, y2] = coordinates.map(Number);
      const slope = (y2 - y1) / (x2 - x1);
      await click('#bonus [data-d="' + Math.sign(slope) + '"]', Math.abs(slope));
      await click('#bonus [data-check]');
      assert.equal(await page.$eval('[data-ok]', el => (el as HTMLElement).hidden), false);
      await click('#bonus [data-d="1"]');
      assert.equal(await page.$eval('[data-ok]', el => (el as HTMLElement).hidden), true);
      assert.equal(await page.$eval('[data-sol]', el => (el as HTMLElement).hidden), true);
    });
  });
}
