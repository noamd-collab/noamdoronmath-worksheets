import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { transform as compileAstro } from '@astrojs/compiler';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { build } from 'esbuild';
import { parseHTML } from 'linkedom';
import {
  WEBINAR_DISMISS_KEY,
  WEBINAR_DISMISS_TTL_MS,
  WEBINAR_HIDE_AFTER,
  WEBINAR_HIDE_AFTER_MS,
  WEBINAR_LIVE_UNTIL_MS,
  WEBINAR_MOBILE_MAX_PX,
  WEBINAR_START_MS,
  webinarCountdownParts,
  webinarCountdownPhase,
  webinarDismissActive,
  webinarExpired,
  webinarVisibleOnSurface,
} from '../src/lib/webinarBanner.ts';

const root = dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const componentFile = new URL('../src/components/WebinarBanner.astro', import.meta.url);
const markup = readFileSync(componentFile, 'utf8');
const css = readFileSync(new URL('../public/webinar-banner.css', import.meta.url), 'utf8');
const source = `${markup}\n${css}`;
const day = 24 * 60 * 60 * 1000;

let render: (now: number) => Promise<string>;

before(async () => {
  const filename = fileURLToPath(componentFile);
  const compiled = await compileAstro(markup, {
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
  render = async (now) => {
    const original = Date.now;
    Date.now = () => now;
    try {
      return await container.renderToString(component, { props: { surface: 'site' } });
    } finally {
      Date.now = original;
    }
  };
});

function scripts(html: string): string[] {
  const { document } = parseHTML(`<body>${html}</body>`);
  return [...document.querySelectorAll('script')].map(script => script.textContent || '');
}

function memoryStorage(seed: Record<string, string> = {}) {
  const data = { ...seed };
  return {
    getItem: (key: string) => (Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null),
    setItem: (key: string, value: string) => { data[key] = String(value); },
    removeItem: (key: string) => { delete data[key]; },
    dump: () => data,
  };
}

function runScripts(html: string, options: { now?: number; storage?: ReturnType<typeof memoryStorage> } = {}) {
  const storage = options.storage ?? memoryStorage();
  const { document } = parseHTML(`<html><body>${html}</body></html>`);
  const now = options.now ?? Date.parse('2026-12-05T12:00:00+02:00');
  const RealDate = Date;
  class Clock extends RealDate {
    static now() { return now; }
  }
  for (const code of scripts(html)) {
    runInNewContext(code, {
      document,
      localStorage: storage,
      Date: Clock,
      setTimeout,
      parseInt,
      Number,
    });
  }
  return { document, storage };
}

describe('webinar banner placement', () => {
  it('is the shared strip directly under the main nav, not a per-page copy', () => {
    const header = readFileSync(join(root, 'src/components/SiteHeader.astro'), 'utf8');
    const layout = readFileSync(join(root, 'src/layouts/BaseLayout.astro'), 'utf8');
    const nav = header.indexOf('id="primary-nav"');
    const close = header.indexOf('</header>');
    const banner = header.indexOf('<WebinarBanner surface="site" />');
    assert.ok(nav > 0 && close > nav && banner > close);
    assert.equal((header.match(/<WebinarBanner\b/g) || []).length, 1);
    assert.ok(layout.indexOf('<SiteHeader') < layout.indexOf('<slot />'));
    for (const file of [
      'src/pages/index.astro',
      'src/pages/teachers.astro',
      'src/pages/teachers/login.astro',
      'src/pages/webinar.astro',
    ]) {
      assert.equal(readFileSync(join(root, file), 'utf8').includes('WebinarBanner'), false, file);
    }
    const index = readFileSync(join(root, 'src/pages/index.astro'), 'utf8');
    const login = readFileSync(join(root, 'src/pages/teachers/login.astro'), 'utf8');
    assert.equal((index.match(/<h1\b/g) || []).length, 1);
    assert.equal((login.match(/<h1\b/g) || []).length, 0);
  });
});

describe('webinar banner visibility rules', () => {
  const wide = 1200;
  const phone = 390;

  it('shows on every public surface at every width until 21:15 Israel time on 23 Dec', () => {
    const before = WEBINAR_HIDE_AFTER_MS - 1;
    assert.equal(WEBINAR_HIDE_AFTER, '2026-12-23T21:15:00+02:00');
    assert.equal(WEBINAR_DISMISS_KEY, 'webinar-2026-12-23-dismissed');
    assert.equal(WEBINAR_MOBILE_MAX_PX, 1023.98);
    assert.equal(webinarExpired(Date.parse('2026-12-23T21:14:59+02:00')), false);
    assert.equal(webinarExpired(WEBINAR_HIDE_AFTER_MS), true);
    for (const surface of ['site', 'home', 'teachers', 'login'] as const) {
      assert.equal(webinarVisibleOnSurface(surface, wide, before), true, surface);
      assert.equal(webinarVisibleOnSurface(surface, phone, before), true, surface + ' phone');
      assert.equal(webinarVisibleOnSurface(surface, WEBINAR_MOBILE_MAX_PX, before), true, surface + ' breakpoint');
      assert.equal(webinarVisibleOnSurface(surface, wide, WEBINAR_HIDE_AFTER_MS), false, surface + ' expired');
    }
  });

  it('counts down to 20:15, says the session is live until 21:00, then hides the timer', () => {
    assert.equal(WEBINAR_START_MS, Date.parse('2026-12-23T18:15:00Z'));
    assert.equal(WEBINAR_LIVE_UNTIL_MS, Date.parse('2026-12-23T19:00:00Z'));
    const before = WEBINAR_START_MS - 1000;
    assert.equal(webinarCountdownPhase(before), 'count');
    assert.deepEqual(webinarCountdownParts(before), { d: 0, h: 0, m: 0, s: 1 });
    assert.equal(webinarCountdownPhase(WEBINAR_START_MS), 'live');
    assert.equal(webinarCountdownPhase(WEBINAR_LIVE_UNTIL_MS - 1), 'live');
    assert.equal(webinarCountdownPhase(WEBINAR_LIVE_UNTIL_MS), 'hidden');
    const week = WEBINAR_START_MS - (8 * 86400 + 3 * 3600 + 2 * 60 + 1) * 1000;
    assert.deepEqual(webinarCountdownParts(week), { d: 8, h: 3, m: 2, s: 1 });
  });

  it('keeps a dismiss for 7 days and then shows the banner again', () => {
    const at = Date.parse('2026-12-05T12:00:00+02:00');
    assert.equal(WEBINAR_DISMISS_TTL_MS, 7 * day);
    assert.equal(webinarDismissActive(null, at), false);
    assert.equal(webinarDismissActive(String(at), at), true);
    assert.equal(webinarDismissActive(String(at), at + WEBINAR_DISMISS_TTL_MS), true);
    assert.equal(webinarDismissActive(String(at), at + WEBINAR_DISMISS_TTL_MS + 1), false);
    assert.equal(webinarDismissActive('not-a-time', at), false);
  });
});

describe('webinar banner markup', () => {
  it('uses the approved copy, the close control, three pulses, and the official Meet icon', () => {
    assert.match(source, /וובינר חינמי בלייב:/);
    assert.match(source, /למורים למתמטיקה — ישר מהשטח/);
    assert.match(source, /יום רביעי <bdi dir="ltr">23\.12<\/bdi>/);
    assert.match(source, /<bdi dir="ltr">20:15<\/bdi>/);
    assert.match(source, /class="meet">Google Meet<\/bdi>/);
    assert.match(source, /לשמירת מקום בחינם/);
    assert.match(source, /נותרו מקומות אחרונים!/);
    assert.doesNotMatch(source, /מספר המקומות מוגבל/);
    assert.doesNotMatch(source, /נשארו\s+\d+/);
    assert.match(source, /href="\/webinar"/);
    assert.doesNotMatch(source, /target="_blank"/);
    assert.doesNotMatch(source, /rel="noopener"/);
    assert.match(source, /data-hide-after=\{WEBINAR_HIDE_AFTER\}/);
    assert.doesNotMatch(source, /15\.12|20:30|בלי פאניקה|הרשמה בקרוב|#webinar-register/);
    assert.match(source, /בס\u05F4ד/);
    assert.match(source, /aria-label="סגירת הבאנר"/);
    assert.match(source, /\.dismiss\{[^}]*width:44px;height:44px/);
    assert.match(source, /\.dismiss svg\{[^}]*width:24px;height:24px/);
    assert.match(source, /left:12px/);
    assert.match(source, /animation:meet-pulse 1\.8s ease-in-out 3 both/);
    assert.match(source, /animation:meet-ring 1\.8s ease-out 3 both/);
    assert.match(source, /@media \(prefers-reduced-motion: reduce\)/);
    assert.match(source, /html\.nd-motion-off[\s\S]*animation:none/);
    assert.match(source, /html\.noam-a11y-motion[\s\S]*animation:none/);
    assert.match(source, /class="ai-badge"/);
    assert.match(source, /class="ai-spark" aria-hidden="true"/);
    assert.match(source, /#FFC43C/);
    assert.match(source, /@keyframes ai-shimmer/);
    assert.match(source, /@media \(prefers-reduced-motion: reduce\)\{[\s\S]*\.ai-badge::after\{animation:none\}/);
    assert.match(source, /html\.nd-motion-off[\s\S]*\.ai-badge::after/);
    assert.match(source, /html\.noam-a11y-motion[\s\S]*\.ai-badge::after[\s\S]*animation:none/);
    assert.match(source, /min-height:132px/);
    assert.match(source, /@media \(max-width: 1023\.98px\)\{[\s\S]*min-height:0/);
    assert.doesNotMatch(source, /min-height:240px/);
    assert.doesNotMatch(source, /data-surface="teachers"\]\{display:none/);
    assert.doesNotMatch(source, /₪/);
    assert.match(markup, /href="\/webinar-banner\.css\?v=20261215-count"/);
    assert.match(source, /אל תאחרו את המועד!/);
    assert.match(source, /עכשיו בלייב!/);
    assert.match(source, /data-u="d"/);
    assert.match(source, /ימים/);
    assert.match(source, /שניות/);
    assert.match(source, /@keyframes count-tick/);
    assert.match(source, /font-variant-numeric:tabular-nums/);
    assert.doesNotMatch(source, /position:\s*fixed|position:\s*sticky/);
    assert.match(source, /src="\/brand\/meet_2026_official\.svg"/);
    assert.equal(source.includes('href="#' + '"'), false);
    const svg = readFileSync(join(root, 'public/brand/meet_2026_official.svg'));
    assert.equal(createHash('md5').update(svg).digest('hex'), '5a43953b0255ff6045a45f1291d9b81f');
    assert.match(svg.toString('utf8'), /viewBox="0 0 192 192"/);
  });

  it('renders the designed strip and the form link before 21:15, and omits it after', async () => {
    const open = await render(WEBINAR_HIDE_AFTER_MS - 1);
    const { document } = parseHTML(open);
    const banner = document.querySelector('[data-webinar-banner="site"]');
    assert.ok(banner);
    assert.equal(banner.getAttribute('data-hide-after'), WEBINAR_HIDE_AFTER);
    assert.equal(banner.getAttribute('dir'), 'rtl');
    assert.equal(banner.querySelector('.dismiss')?.getAttribute('aria-label'), 'סגירת הבאנר');
    const cta = banner.querySelector('a.cta');
    assert.equal(banner.querySelectorAll('a').length, 1);
    assert.equal(cta?.getAttribute('href'), '/webinar');
    assert.equal(cta?.getAttribute('target'), null);
    assert.equal(cta?.getAttribute('rel'), null);
    assert.match(banner.textContent || '', /וובינר חינמי בלייב:/);
    assert.match(banner.textContent || '', /יום רביעי/);
    assert.match(banner.textContent || '', /23\.12/);
    assert.match(banner.textContent || '', /20:15/);
    assert.match(banner.textContent || '', /Google Meet/);
    assert.match(banner.textContent || '', /נותרו מקומות אחרונים!/);
    assert.equal(banner.textContent?.includes('מספר המקומות מוגבל'), false);
    assert.ok(banner.querySelector('.ai-badge'));
    assert.equal(document.querySelectorAll('h1').length, 0);
    const closed = await render(WEBINAR_HIDE_AFTER_MS);
    assert.equal(parseHTML(closed).document.querySelector('[data-webinar-banner]'), null);
  });

  it('hides immediately when already dismissed and stores the new key', () => {
    return render(Date.parse('2026-12-05T12:00:00+02:00')).then((html) => {
      const stored = String(Date.parse('2026-12-05T08:00:00+02:00'));
      const hidden = runScripts(html, { storage: memoryStorage({ [WEBINAR_DISMISS_KEY]: stored }) });
      assert.equal(hidden.document.documentElement.classList.contains('nd-webinar-hide'), true);
      assert.equal(hidden.document.querySelector('.nd-webinar-banner')?.getAttribute('hidden'), '');

      const fresh = runScripts(html);
      const banner = fresh.document.querySelector('.nd-webinar-banner');
      assert.equal(banner?.hasAttribute('hidden'), false);
      assert.equal(fresh.storage.dump()[WEBINAR_DISMISS_KEY], undefined);

      const click = fresh.document.createEvent('Event');
      click.initEvent('click', true, true);
      fresh.document.querySelector('.dismiss')?.dispatchEvent(click);
      const saved = Number(fresh.storage.dump()[WEBINAR_DISMISS_KEY]);
      assert.equal(Number.isFinite(saved), true);
      assert.equal(banner?.classList.contains('is-dismissed'), true);

      const expiredStore = memoryStorage({ [WEBINAR_DISMISS_KEY]: String(Date.parse('2026-11-01T00:00:00+02:00')) });
      const again = runScripts(html, { storage: expiredStore });
      assert.equal(again.document.documentElement.classList.contains('nd-webinar-hide'), false);
      assert.equal(expiredStore.dump()[WEBINAR_DISMISS_KEY], undefined);

      const late = runScripts(html, { now: WEBINAR_HIDE_AFTER_MS });
      assert.equal(late.document.documentElement.classList.contains('nd-webinar-hide'), true);
      assert.equal(late.document.querySelector('.nd-webinar-banner')?.getAttribute('hidden'), '');
    });
  });
});
