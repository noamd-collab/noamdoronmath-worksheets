import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { transform as compileAstro } from '@astrojs/compiler';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { build, transform } from 'esbuild';
import { parseHTML } from 'linkedom';

const componentFile = new URL('../src/components/TeachersAdvertisement.astro', import.meta.url);
const source = readFileSync(componentFile, 'utf8');
const start = Date.parse('2026-12-01T00:00:00+02:00');
// Noam cancelled the December offer on 4 Dec 2026, so it ends at the start of that day.
const end = Date.parse('2026-12-04T00:00:00+02:00');
let render: () => Promise<string>;
let client: string;

before(async () => {
  const filename = fileURLToPath(componentFile);
  const compiled = await compileAstro(source, {
    filename, internalURL: import.meta.resolve('astro/compiler-runtime'), resolvePath: async path => path,
  });
  const bundle = await build({
    stdin: { contents: compiled.code, loader: 'ts', resolveDir: dirname(filename) },
    bundle: true, write: false, format: 'esm', platform: 'node', external: ['file://*'],
    plugins: [{ name: 'omit-test-css', setup(builder) {
      builder.onResolve({ filter: /\?astro&type=style/ }, () => ({ path: 'data:text/javascript,', external: true }));
    } }],
  });
  const component = (await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`)).default;
  const container = await AstroContainer.create();
  render = () => container.renderToString(component);
  assert.equal(compiled.scripts[0]?.type, 'inline');
  client = (await transform(compiled.scripts[0].code.replace(/^\s*import [^;]+;/m, ''), { loader: 'ts' })).code;
});

function mountBrowser(document: Document) {
  const window = Object.assign(new EventTarget(), {
    setTimeout, clearTimeout, matchMedia: () => Object.assign(new EventTarget(), { matches: false }),
  });
  class Observer { observe() {} disconnect() {} }
  runInNewContext(client, { document, window, Date, sitePrefersReducedMotion: () => false, MutationObserver: Observer, IntersectionObserver: Observer });
  return window;
}

describe('teacher launch banner', () => {
  it('appears once on the homepage above the seasonal greeting and headline', () => {
    const index = readFileSync(new URL('../src/pages/index.astro', import.meta.url), 'utf8');
    const layout = readFileSync(new URL('../src/layouts/BaseLayout.astro', import.meta.url), 'utf8');
    assert.equal((index.match(/<TeachersAdvertisement\b/g) || []).length, 1);
    assert.match(index, /<TeachersAdvertisement\b[\s\S]*?<KislevGreeting\b[\s\S]*?<h1\b/);
    assert.equal((index.match(/<h1\b/g) || []).length, 1);
    assert.doesNotMatch(layout, /TeachersAdvertisement/);
    assert.match(source, /sitePrefersReducedMotion/);
    assert.match(source, /data-nd-motion/);
  });

  it('renders one teacher link all year and the exact offer throughout December 2026 in Israel', async (t) => {
    let now = start;
    t.mock.method(Date, 'now', () => now);
    for (const [instant, active] of [[start - 1, false], [start, true], [Date.parse('2026-12-02T12:00:00+02:00'), true], [end - 1, true], [end, false]] as const) {
      now = instant;
      const { document } = parseHTML(await render());
      const banner = document.querySelector('[data-teacher-launch]');
      assert.ok(banner);
      assert.deepEqual([...banner.querySelectorAll('a')].map(a => a.getAttribute('href')), ['/teachers#pricing']);
      assert.ok(banner.querySelector('[data-teacher-launch-dismiss]')?.getAttribute('aria-label'));
      const heading = document.getElementById(banner.getAttribute('aria-labelledby')!);
      assert.match(heading?.textContent || '', /דף עבודה.*לכיתה שלכם/);
      assert.equal(banner.querySelector('h1'), null);
      const offer = banner.querySelector('[data-teacher-launch-offer]');
      assert.equal(Boolean(offer), active, new Date(instant).toISOString());
      if (active) {
        assert.ok(offer);
        const copy = offer.textContent.replace(/\s+/g, ' ');
        assert.ok([...offer.querySelectorAll('bdi')].some(b => b.textContent === '30%'));
        for (const part of ['הנחת השקה', '30%', 'למצטרפים בדצמבר 2026', 'הנחה כזו לא תחזור!']) {
          assert.ok(copy.includes(part), part);
        }
        assert.match(copy, /27\.30\s*₪ לחודש הראשון, אחריו 39\s*₪ לחודש/);
        assert.match(copy, /מנוי שנתי בתשלום אחד של 227\.50\s*₪ במקום 325\s*₪/);
        assert.match(copy, /כולל(?:ים)?\s+מע[״"]מ/);
        assert.match(copy, /עד סוף\s+3\.12\.2026\s*\(שעון ישראל\)/);
        const clock = offer.querySelector('[data-teacher-countdown]');
        assert.ok(clock);
        const clockLabel = document.getElementById(clock.getAttribute('aria-labelledby')!);
        assert.match(clockLabel?.textContent || '', /סיום הנחת ההשקה/);
        assert.equal(clock.getAttribute('role'), 'timer');
        assert.equal(clock.getAttribute('aria-live'), 'off');
        assert.ok(clock.hasAttribute('hidden'), 'the fixed deadline remains available without JavaScript');
        assert.equal(clock.closest('[aria-live="polite"],[aria-live="assertive"],[role="alert"],[role="status"]'), null);
      } else {
        assert.equal(banner.querySelector('[data-teacher-countdown]'), null);
        assert.doesNotMatch(banner.textContent, /30%|27\.30|הנחת השקה|הנחה כזו לא תחזור/);
        if (instant >= end) {
          // After the offer: 39 a month and 390 a year, with the 78 shekel saving once.
          const prices = banner.querySelector('[data-teacher-prices]');
          assert.ok(prices);
          assert.equal(prices.querySelector('s, del'), null);
          const text = prices.textContent.replace(/\s+/g, ' ');
          assert.match(text, /39 ₪ לחודש/);
          assert.match(text, /390 ₪ לשנה · חיסכון של כ-16%/);
          assert.equal(text.includes('78 ₪'), false);
          assert.equal((text.match(/חיסכון של/g) || []).length, 1);
          assert.equal(text.includes('99'), false);
          assert.equal(text.includes('1,188'), false);
          assert.equal(text.includes('חודשים חינם'), false);
        }
      }
    }
  });

  it('ticks across midnight and recomputes elapsed wall time when the page is restored', async (t) => {
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: Date.parse('2026-12-02T23:59:59+02:00') });
    const { document } = parseHTML(await render());
    const window = mountBrowser(document);
    const clock = document.querySelector('[data-teacher-countdown]');
    assert.ok(clock);
    assert.equal(clock.hasAttribute('hidden'), false);
    const units = ['days', 'hours', 'minutes', 'seconds'];
    const digits = () => units.map(unit => clock.querySelector(`[data-unit="${unit}"]`)?.textContent?.trim());
    assert.deepEqual(digits(), ['01', '00', '00', '01']);
    t.mock.timers.tick(1000);
    assert.deepEqual(digits(), ['01', '00', '00', '00']);
    t.mock.timers.tick(1000);
    assert.deepEqual(digits(), ['00', '23', '59', '59']);
    t.mock.timers.setTime(Date.parse('2026-12-03T22:57:56+02:00'));
    window.dispatchEvent(new Event('pageshow'));
    assert.deepEqual(digits(), ['00', '01', '02', '04']);
    assert.equal(clock.getAttribute('aria-live'), 'off');
  });

  for (const wake of ['scheduled timer', 'back-forward cache restore'] as const) {
    it(`removes an expired offer on ${wake} and keeps the teacher link until dismissal`, async (t) => {
      t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: end - 10 });
      const { document } = parseHTML(await render());
      const window = mountBrowser(document);
      t.mock.timers.tick(9);
      assert.ok(document.querySelector('[data-teacher-launch-offer]'));
      if (wake === 'scheduled timer') {
        t.mock.timers.tick(1);
      } else {
        t.mock.timers.setTime(end + 60_000);
        window.dispatchEvent(new Event('pageshow'));
      }
      assert.equal(document.querySelector('[data-teacher-launch-offer]'), null);
      assert.ok(document.querySelector('[data-teacher-launch] a[href="/teachers#pricing"]'));
      document.querySelector<HTMLElement>('[data-teacher-launch-dismiss]')!.click();
      assert.equal(document.querySelector('[data-teacher-launch]'), null);
    });
  }
});
