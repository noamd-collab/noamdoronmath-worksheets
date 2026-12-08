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
  WEBINAR_MOBILE_MAX_PX,
  WEBINAR_REGISTER_URL,
  webinarCtaBlocked,
  webinarDismissActive,
  webinarExpired,
  webinarVisibleOnSurface,
} from '../src/lib/webinarBanner.ts';

const root = dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const componentFile = new URL('../src/components/WebinarBanner.astro', import.meta.url);
const source = readFileSync(componentFile, 'utf8');
const day = 24 * 60 * 60 * 1000;

let render: (now: number) => Promise<string>;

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
  render = async (now) => {
    const original = Date.now;
    Date.now = () => now;
    try {
      return await container.renderToString(component, { props: { surface: 'home' } });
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
  it('sits under the homepage hero, above the reel and the grade grid', () => {
    const index = readFileSync(join(root, 'src/pages/index.astro'), 'utf8');
    const hero = index.indexOf('<section class="exact-hero">');
    const banner = index.indexOf('<WebinarBanner surface="home" />');
    const reel = index.indexOf('<InstagramFeaturedReel />');
    const grades = index.indexOf('id="choose-grade"');
    assert.ok(hero > 0 && banner > hero && reel > banner && grades > reel);
    assert.equal((index.match(/<WebinarBanner\b/g) || []).length, 1);
    assert.equal((index.match(/<h1\b/g) || []).length, 1);
  });

  it('is at the top of the teachers area and the login page, and nowhere else', () => {
    const teachers = readFileSync(join(root, 'src/pages/teachers.astro'), 'utf8');
    const login = readFileSync(join(root, 'src/pages/teachers/login.astro'), 'utf8');
    assert.match(teachers, /<WebinarBanner surface="teachers" \/>/);
    assert.ok(teachers.indexOf('<WebinarBanner surface="teachers" />') < teachers.indexOf('<TeacherComingSoon'));
    assert.ok(teachers.indexOf('<WebinarBanner surface="teachers" />') < teachers.indexOf('<TeacherSignIn'));
    assert.match(login, /<WebinarBanner surface="login" \/>/);
    assert.ok(login.indexOf('<WebinarBanner surface="login" />') < login.indexOf('<TeacherSignIn'));
    assert.equal((login.match(/<h1\b/g) || []).length, 0);
  });
});

describe('webinar banner visibility rules', () => {
  const before = WEBINAR_HIDE_AFTER_MS - 1;
  const after = WEBINAR_HIDE_AFTER_MS;
  const wide = 1200;
  const phone = 390;

  it('shows on the homepage and login at every width, and on teachers only above 700px, until 20:15 Israel time', () => {
    assert.equal(WEBINAR_HIDE_AFTER, '2026-12-15T20:15:00+02:00');
    assert.equal(WEBINAR_DISMISS_KEY, 'webinar-2026-12-15-dismissed');
    assert.equal(webinarExpired(Date.parse('2026-12-15T20:14:59+02:00')), false);
    assert.equal(webinarExpired(Date.parse('2026-12-15T20:15:00+02:00')), true);
    assert.equal(webinarExpired(before), false);
    assert.equal(webinarExpired(after), true);
    for (const surface of ['home', 'login'] as const) {
      assert.equal(webinarVisibleOnSurface(surface, wide, before), true, surface);
      assert.equal(webinarVisibleOnSurface(surface, phone, before), true, surface + ' phone');
      assert.equal(webinarVisibleOnSurface(surface, wide, after), false, surface + ' expired');
    }
    assert.equal(webinarVisibleOnSurface('teachers', wide, before), true);
    assert.equal(webinarVisibleOnSurface('teachers', WEBINAR_MOBILE_MAX_PX + 0.02, before), true);
    assert.equal(webinarVisibleOnSurface('teachers', WEBINAR_MOBILE_MAX_PX, before), false);
    assert.equal(webinarVisibleOnSurface('teachers', phone, before), false);
    assert.equal(webinarVisibleOnSurface('teachers', wide, after), false);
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

  it('uses the Google Form and still treats a placeholder as blocked', () => {
    assert.equal(
      WEBINAR_REGISTER_URL,
      'https://docs.google.com/forms/d/e/1FAIpQLScRWIxicTIaUHAX70vbe3rgO374O3MBzvaWk0Q-nqFwhsymdw/viewform',
    );
    assert.equal(webinarCtaBlocked(WEBINAR_REGISTER_URL), false);
    assert.equal(webinarCtaBlocked('#webinar-register'), true);
    assert.equal(webinarCtaBlocked(''), true);
    assert.equal(webinarCtaBlocked('  '), true);
  });
});

describe('webinar banner markup', () => {
  it('uses the approved copy, the close control, three pulses, and the official Meet icon', () => {
    assert.match(source, /וובינר חינמי בלייב:/);
    assert.match(source, /למורים למתמטיקה — ישר מהשטח/);
    assert.match(source, /יום שלישי <bdi dir="ltr">15\.12<\/bdi>/);
    assert.doesNotMatch(source, /יום חמישי|10\.12|2026-12-10/);
    assert.match(source, /<bdi dir="ltr">20:15<\/bdi>/);
    assert.match(source, /class="meet">Google Meet<\/bdi>/);
    assert.match(source, /לשמירת מקום בחינם/);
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
    assert.match(source, /min-height:160px/);
    assert.match(source, /@media \(max-width: 699\.98px\)\{[\s\S]*min-height:240px/);
    assert.match(source, /@media \(max-width: 699\.98px\)\{[\s\S]*\.nd-webinar-slot\[data-surface="teachers"\]\{display:none!important\}/);
    assert.doesNotMatch(source, /position:\s*fixed|position:\s*sticky/);
    assert.match(source, /src="\/brand\/meet_2026_official\.svg"/);
    assert.equal(source.includes('href="#' + '"'), false);
    const svg = readFileSync(join(root, 'public/brand/meet_2026_official.svg'));
    assert.equal(createHash('md5').update(svg).digest('hex'), '5a43953b0255ff6045a45f1291d9b81f');
    assert.match(svg.toString('utf8'), /viewBox="0 0 192 192"/);
  });

  it('renders the strip before 20:15 and omits it when the webinar starts', async () => {
    const open = await render(WEBINAR_HIDE_AFTER_MS - 1);
    const { document } = parseHTML(open);
    const banner = document.querySelector('[data-webinar-banner="home"]');
    assert.ok(banner);
    assert.equal(banner.getAttribute('data-hide-after'), WEBINAR_HIDE_AFTER);
    assert.equal(banner.getAttribute('dir'), 'rtl');
    assert.equal(banner.querySelector('.dismiss')?.getAttribute('aria-label'), 'סגירת הבאנר');
    const cta = banner.querySelector('a.cta');
    assert.equal(banner.querySelectorAll('a.cta').length, 1);
    assert.equal(cta?.getAttribute('href'), WEBINAR_REGISTER_URL);
    assert.equal(cta?.getAttribute('target'), '_blank');
    assert.equal(cta?.getAttribute('rel'), 'noopener');
    assert.equal(cta?.getAttribute('data-webinar-cta'), 'ready');
    assert.equal(cta?.hasAttribute('aria-disabled'), false);
    assert.match(banner.textContent || '', /וובינר חינמי בלייב:/);
    assert.equal(document.querySelectorAll('h1').length, 0);
    const closed = await render(WEBINAR_HIDE_AFTER_MS);
    assert.equal(parseHTML(closed).document.querySelector('[data-webinar-banner]'), null);
    assert.equal(closed.includes('nd-webinar-banner'), false);
  });

  it('hides immediately when already dismissed, stores the key for a new dismiss, and leaves the form link clickable', () => {
    return render(Date.parse('2026-12-05T12:00:00+02:00')).then((html) => {
      const stored = String(Date.parse('2026-12-05T08:00:00+02:00'));
      const hidden = runScripts(html, { storage: memoryStorage({ [WEBINAR_DISMISS_KEY]: stored }) });
      assert.equal(hidden.document.documentElement.classList.contains('nd-webinar-hide'), true);
      assert.equal(hidden.document.querySelector('.nd-webinar-banner')?.getAttribute('hidden'), '');

      const fresh = runScripts(html);
      const banner = fresh.document.querySelector('.nd-webinar-banner');
      assert.equal(banner?.hasAttribute('hidden'), false);
      let prevented = false;
      const click = fresh.document.createEvent('Event');
      click.initEvent('click', true, true);
      const originalPrevent = click.preventDefault.bind(click);
      click.preventDefault = () => { prevented = true; originalPrevent(); };
      fresh.document.querySelector('a.cta')?.dispatchEvent(click);
      assert.equal(prevented, false);
      assert.equal(fresh.storage.dump()[WEBINAR_DISMISS_KEY], undefined);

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
