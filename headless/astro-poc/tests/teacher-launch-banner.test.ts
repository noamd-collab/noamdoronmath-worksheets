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

const componentFile = new URL('../src/components/TeachersLaunchPromo.astro', import.meta.url);
const source = readFileSync(componentFile, 'utf8');
const start = Date.parse('2026-12-01T00:00:00+02:00');
const end = Date.parse('2027-01-01T00:00:00+02:00');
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
  render = () => container.renderToString(component, { slots: { default: '<div id="teachers-launch-promo" data-teachers-ad></div>' } });
  const scripts = [...source.matchAll(/<script is:inline>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  client = (await transform(scripts[0][1], { loader: 'js' })).code;
});

function mountBrowser(document: Document, store = new Map<string, string>()) {
  const window = Object.assign(new EventTarget(), {
    setTimeout, clearTimeout, matchMedia: () => Object.assign(new EventTarget(), { matches: true }),
  });
  class Observer { observe() {} disconnect() {} }
  const localStorage = { getItem: (key: string) => store.get(key), setItem: (key: string, value: string) => store.set(key, value) };
  const getComputedStyle = () => ({ display: 'none' });
  runInNewContext(client, { document, window, Date, localStorage, getComputedStyle, MutationObserver: Observer, IntersectionObserver: Observer });
  return window;
}

describe('teacher launch banner', () => {
  it('appears once on the homepage above the seasonal greeting and headline', () => {
    const index = readFileSync(new URL('../src/pages/index.astro', import.meta.url), 'utf8');
    const layout = readFileSync(new URL('../src/layouts/BaseLayout.astro', import.meta.url), 'utf8');
    assert.equal((index.match(/<TeachersLaunchPromo\b/g) || []).length, 1);
    assert.match(index, /<TeachersLaunchPromo\b[\s\S]*?<KislevGreeting\b[\s\S]*?<h1\b/);
    assert.equal((index.match(/<h1\b/g) || []).length, 1);
    assert.doesNotMatch(layout, /TeachersLaunchPromo/);
    assert.match(index, /<TeachersLaunchPromo>\s*<TeachersAdvertisement \/>\s*<\/TeachersLaunchPromo>/);
  });

  it('renders both exact offers only during December 2026 in Israel', async (t) => {
    let now = start;
    t.mock.method(Date, 'now', () => now);
    for (const [instant, active] of [[start - 1, false], [start, true], [end - 1, true], [end, false]] as const) {
      now = instant;
      const { document } = parseHTML(`<html><body>${await render()}</body></html>`);
      const banner = document.querySelector('#teachers-launch-promo[data-end]');
      assert.equal(Boolean(banner), active, new Date(instant).toISOString());
      assert.equal(Boolean(document.querySelector('[data-teachers-ad]')), !active);
      assert.equal(document.querySelectorAll('#teachers-launch-promo').length, 1);
      if (!banner) {
        mountBrowser(document, new Map([['tlp-dismissed-2026-12', '1']]));
        assert.ok(document.querySelector('[data-teachers-ad]'), 'the seasonal countdown and dismissal leave the evergreen ad in place');
        continue;
      }
      assert.deepEqual([...banner.querySelectorAll('a')].map(a => a.getAttribute('href')), ['/teachers#pricing']);
      assert.ok(banner.querySelector('.tlp__close')?.getAttribute('aria-label'));
      const heading = document.getElementById(banner.getAttribute('aria-labelledby')!);
      assert.match(heading?.textContent || '', /אזור המורים.*30% הנחה/);
      assert.equal(banner.querySelector('h1'), null);
      const copy = banner.textContent.replace(/\s+/g, ' ');
      assert.match(copy, /27\.30\s*₪ לחודש הראשון, אחריו 39\s*₪ לחודש/);
      assert.match(copy, /227\.50\s*₪ לשנה בתשלום אחד\s*במקום 325\s*₪/);
      assert.match(copy, /המחירים כוללים מע״מ/);
      assert.match(copy, /עד סוף 31\.12\.2026 \(שעון ישראל\)/);
      const clock = banner.querySelector('[role="timer"]')!;
      assert.equal(clock.getAttribute('aria-live'), 'off');
      assert.ok(clock.hasAttribute('hidden'), 'the static deadline remains available without JavaScript');
      assert.ok(document.getElementById(clock.getAttribute('aria-labelledby')!)?.textContent);
      assert.equal(clock.closest('[aria-live="polite"],[aria-live="assertive"],[role="alert"],[role="status"]'), null);
    }
  });

  it('keeps the educational SVG animated under system reduction until the site requests a stop', async (t) => {
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: start });
    const { document } = parseHTML(`<html><body>${await render()}</body></html>`);
    mountBrowser(document);
    assert.ok(document.querySelector('#teachers-launch-promo svg animate'));
  });

  it('remembers dismissal and shows the still illustration for the site motion preference', async (t) => {
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: start });
    const markup = await render();
    const store = new Map<string, string>();
    const { document } = parseHTML(`<html class="noam-a11y-motion"><body>${markup}</body></html>`);
    const banner = document.getElementById('teachers-launch-promo')!;
    assert.ok(banner.querySelector('animate'));
    mountBrowser(document, store);
    assert.equal(banner.querySelector('animate, animateTransform'), null);
    banner.querySelector<HTMLElement>('.tlp__close')!.click();
    assert.equal(document.getElementById('teachers-launch-promo'), null);
    const reload = parseHTML(`<html><body>${markup}</body></html>`).document;
    mountBrowser(reload, store);
    assert.equal(reload.getElementById('teachers-launch-promo'), null);
  });

  it('ticks across midnight and recomputes elapsed wall time when the page is restored', async (t) => {
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: Date.parse('2026-12-30T23:59:59+02:00') });
    const { document } = parseHTML(`<html><body>${await render()}</body></html>`);
    const window = mountBrowser(document);
    const clock = document.querySelector('[role="timer"]');
    assert.ok(clock);
    assert.equal(clock.hasAttribute('hidden'), false);
    const units = ['d', 'h', 'm', 's'];
    const digits = () => units.map(unit => clock.querySelector(`[data-t="${unit}"]`)?.textContent?.trim());
    assert.deepEqual(digits(), ['01', '00', '00', '01']);
    t.mock.timers.tick(1000);
    assert.deepEqual(digits(), ['01', '00', '00', '00']);
    t.mock.timers.tick(1000);
    assert.deepEqual(digits(), ['00', '23', '59', '59']);
    t.mock.timers.setTime(Date.parse('2026-12-31T22:57:56+02:00'));
    window.dispatchEvent(new Event('pageshow'));
    assert.deepEqual(digits(), ['00', '01', '02', '04']);
    assert.equal(clock.getAttribute('aria-live'), 'off');
  });

  for (const wake of ['scheduled timer', 'back-forward cache restore'] as const) {
    it(`removes an expired offer on ${wake} including prices and CTA`, async (t) => {
      t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: end - 10 });
      const { document } = parseHTML(`<html><body>${await render()}</body></html>`);
      const window = mountBrowser(document);
      t.mock.timers.tick(9);
      assert.ok(document.getElementById('teachers-launch-promo'));
      assert.equal(document.querySelector('[data-t="s"]')?.textContent, '01');
      if (wake === 'scheduled timer') {
        t.mock.timers.tick(1);
      } else {
        t.mock.timers.setTime(end + 60_000);
        window.dispatchEvent(new Event('pageshow'));
      }
      assert.equal(document.getElementById('teachers-launch-promo'), null);
    });
  }
});
