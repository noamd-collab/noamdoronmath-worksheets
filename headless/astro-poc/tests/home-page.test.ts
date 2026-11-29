/**
 * HEADLESS-MIGRATION-31 — homepage Harmony content/interaction parity gates.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { homePageJsonLd, homePageRequiredHrefs, loadHomePage } from '../src/lib/homePage.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const home = loadHomePage();

describe('homepage Harmony parity (HEADLESS-MIGRATION-31)', () => {
  it('loads source-backed home fixture with grades 1–9 and AI on 7–9 only', () => {
    assert.equal(home.grades.length, 9);
    for (let g = 1; g <= 9; g++) {
      const row = home.grades.find((x) => x.grade === g);
      assert.ok(row, `missing grade ${g}`);
      assert.equal(row.href, `/grade-${g}`);
      assert.equal(row.ai, g >= 7);
    }
  });

  it('preserves search CTA, learning/Google; no WhatsApp group; privacy links to the standalone policy', () => {
    assert.equal(home.hero.searchCta.label, 'למציאת משימת תרגול');
    assert.equal(home.hero.searchCta.href, '/worksheets');
    assert.equal(home.learning.googleHref, '/learning.html?signin=google');
    assert.equal(home.learning.learningHref, '/learning.html');
    assert.match(home.learning.learningLabel, /הלמידה שלי/);
    // Noam removed the WhatsApp group (2026-11-15).
    assert.equal((home as unknown as Record<string, unknown>).whatsapp, undefined);
    assert.equal(home.footer.email, 'noamd@noamdoronmath.co.il');

    const byLabel = Object.fromEntries(home.footer.legal.map((l) => [l.label, l]));
    assert.equal(byLabel['תקנון שימוש בדפי עבודה חינמיים'].href, '/conditionforfreeworksheets');
    assert.equal(byLabel['תנאי השימוש'].href, '/terms');
    assert.equal(byLabel['הצהרת נגישות'].href, '/accessibilityadaptation');
    // Standalone privacy policy (legal audit 2026-11-15); the accessibility page keeps an anchor that points here.
    assert.equal(byLabel['מדיניות פרטיות'].href, '/privacy');
    assert.notEqual(byLabel['מדיניות פרטיות'].knownGap, true);
    assert.match(home.footer.privacyNote, /פרטיות/);
    assert.doesNotMatch(home.footer.privacyNote, /פער ידוע|אין יעד תקף|מסומן ולא כקישור/);
  });

  it('value sections keep live Hebrew titles', () => {
    const titles = home.valueSections.items.map((i) => i.title);
    assert.deepEqual(titles, ['חטיבת ביניים', 'יסודי ומוכנות', 'אתגר והעשרה']);
  });

  it('homepage JSON-LD keeps LocalBusiness and WebSite and adds EducationalOrganization', () => {
    const blocks = homePageJsonLd();
    const types = blocks.map((b) => b['@type']);
    assert.deepEqual(types, ['LocalBusiness', 'WebSite', 'EducationalOrganization']);

    const org = blocks.find((b) => b['@type'] === 'EducationalOrganization')!;
    assert.equal(org.name, 'נועם דורון');
    assert.equal(org.url, 'https://www.noamdoronmath.co.il/');
    assert.equal(org.logo, 'https://www.noamdoronmath.co.il/brand/noam-doron-math-logo-cropped.png');
    const about = org.subjectOf as { '@type': string; url: string };
    assert.equal(about['@type'], 'AboutPage');
    assert.equal(about.url, 'https://www.noamdoronmath.co.il/aboutus');
    assert.ok(
      existsSync(join(root, 'public', 'brand', 'noam-doron-math-logo-cropped.png')),
      'logo file missing from public/brand'
    );

    const local = blocks.find((b) => b['@type'] === 'LocalBusiness')!;
    assert.equal(local.name, 'נועם דורון מתמטיקה');
    assert.equal(local.url, 'https://www.noamdoronmath.co.il');
    const site = blocks.find((b) => b['@type'] === 'WebSite')!;
    assert.equal(site.url, 'https://www.noamdoronmath.co.il');

    const index = readFileSync(join(root, 'src', 'pages', 'index.astro'), 'utf8');
    assert.ok(index.includes('homePageJsonLd'));
    assert.ok(index.includes('application/ld+json'));
    const layout = readFileSync(join(root, 'src', 'layouts', 'BaseLayout.astro'), 'utf8');
    assert.ok(!layout.includes('EducationalOrganization'));
  });

  it('index page wires fixture sections; legal links come from footer data, not hard-coded', () => {
    const index = readFileSync(join(root, 'src', 'pages', 'index.astro'), 'utf8');
    assert.ok(!index.includes('data-home-dev-notice'));
    assert.ok(!index.includes('home-notice'));
    assert.ok(index.includes('data-home-search-cta'));
    assert.ok(index.includes('data-home-grades'));
    assert.ok(index.includes('data-home-learning'));
    assert.ok(index.includes('data-home-values'));
    assert.ok(!index.includes('data-home-whatsapp'));
    assert.ok(!index.includes('chat.whatsapp.com'));
    assert.ok(!index.includes('whatsapp-group-qr'));
    assert.ok(!index.includes('SiteFooter')); // footer moved to BaseLayout (every page)
    assert.ok(!index.includes('href="/privacy"'));
  });

  it('BaseLayout renders the shared footer exactly once per page', () => {
    const layout = readFileSync(join(root, 'src', 'layouts', 'BaseLayout.astro'), 'utf8');
    assert.ok(layout.includes('SiteFooter'));
    assert.strictEqual(layout.split('<SiteFooter').length - 1, 1);
  });

  it('SiteFooter exposes verified Instagram and Facebook only (no WhatsApp group, no invented networks)', () => {
    const html = readFileSync(join(root, 'src', 'components', 'SiteFooter.astro'), 'utf8');
    assert.ok(html.includes('https://www.instagram.com/noamdoronmath/'));
    assert.ok(html.includes('https://www.facebook.com/profile.php?id=61593749281930'));
    assert.ok(!html.includes('chat.whatsapp.com'));
    assert.ok(!readFileSync(join(root, 'public', 'learning.html'), 'utf8').includes('chat.whatsapp.com'));
    assert.ok(html.includes('target="_blank"'));
    assert.ok(html.includes('rel="noopener"'));
    assert.ok(html.includes('אינסטגרם של נועם דורון מתמטיקה'));
    assert.ok(html.includes('פייסבוק של נועם דורון מתמטיקה'));
    assert.ok(html.includes("network: 'instagram'"));
    assert.ok(html.includes("network: 'facebook'"));
    assert.ok(!html.includes("network: 'whatsapp'"));
    assert.ok(html.includes('data-footer-social={item.network}'));
    assert.ok(html.includes('aria-label={item.label}'));
    assert.ok(!html.includes('tiktok.com'));
    // high-school third-party YouTube must not be treated as brand social
    assert.ok(!html.includes('youtube.com'));
  });

  it('SiteHeader exposes Harmony primary nav destinations', () => {
    const html = readFileSync(join(root, 'src', 'components', 'SiteHeader.astro'), 'utf8');
    for (const needle of [
      'href="/"',
      'href="/aboutus"',
      'href="/worksheets?level=ysodi"',
      'href="/worksheets?level=hatzava"',
      'דפי עבודה ליסודי',
      'דפי עבודה לחטיבת הביניים',
      'href="/blog"',
      'href="/math-tools"',
      'href="/high-school-math"',
      'href="/learning.html"',
      'משחקים',
      'מתמטיקה לתיכון',
      'href="/teachers"',
      'למורים',
      'aria-label="למורים, Beta"',
      '<span class="exact-nav-new" aria-hidden="true">Beta</span>',
    ]) {
      assert.ok(html.includes(needle), `missing ${needle}`);
    }
    assert.match(html, /href="\/high-school-math"[^>]*>\s*מתמטיקה לתיכון\s*(?:<span[^>]*>\s*)?(?:↗|\(חיצוני\))\s*(?:<\/span>\s*)?<\/a>/,
      'high-school destination retains its visible external indicator');
    const menu = html.match(/<nav id="primary-nav"[\s\S]*?<\/nav>/)?.[0] ?? '';
    assert.doesNotMatch(menu, /data-peek=/, 'page previews must not cover the open navigation menu');
    assert.equal(html.includes('הביינים'), false, 'must use הביניים spelling');
    assert.doesNotMatch(html, /href="\/worksheets"[^>]*>\s*דפי עבודה\s*</,
      'single worksheets nav item must be split');
    assert.match(html, /<button[^>]*aria-controls="primary-nav"[^>]*data-nav-toggle/,
      'mobile menu button is present');
    assert.match(html, /<nav id="primary-nav"[^>]*data-nav-panel/);
  });

  it('hero links teachers with the menu URL and does not add a heading', () => {
    const index = readFileSync(join(root, 'src', 'pages', 'index.astro'), 'utf8');
    const css = readFileSync(join(root, 'src', 'styles', 'exact-site.css'), 'utf8');
    assert.equal((index.match(/<h1\b/g) || []).length, 1);
    assert.match(index, /class="exact-hero-teachers"[^>]*href="\/teachers"/);
    assert.match(index, /id="for-teachers"/);
    assert.match(index, /במיוחד בשבילך!/);
    assert.match(index, /class="exact-hero-teachers__beta">בטא</);
    for (const role of ['מורה', 'מורה פרטי', 'הורה']) {
      assert.ok(index.includes(`exact-hero-teachers__role">${role}<span class="exact-hero-teachers__q">?</span></span>`), `card names ${role}?`);
    }
    // Roll call: one role per line, each marked by a highlighter stroke that
    // stays put when motion is off.
    assert.match(css, /\.exact-hero-teachers__who\s*\{[^}]*flex-direction:\s*column/);
    assert.match(css, /exact-teachers-mark/);
    assert.match(css, /html\[data-nd-motion="off"\] \.exact-hero-teachers__role/);
    assert.ok(index.indexOf('exact-hero-teachers__who') < index.indexOf('exact-hero-teachers__note">במיוחד בשבילך!'),
      'roles come first, then the handwritten note');
    assert.match(index, /בונים דף עבודה משלכם/);
    assert.match(index, /מדפיסים עם תשובות/);
    assert.match(index, /ליצירת דפי עבודה למורים/);
    assert.doesNotMatch(index, /לחצו כאן/);
    assert.doesNotMatch(index, /exact-hero-teachers[\s\S]{0,800}\d+\/\d+/);
    assert.match(css, /exact-teachers-hello/);
    assert.match(css, /\.exact-hero__panel\s*\{[^}]*align-self:\s*start/);
    assert.match(css, /\.exact-hero__panel\s*\{[^}]*--hero-panel-shift:/);
    assert.match(css, /html\.nd-motion-off \.exact-hero-teachers/);
    assert.match(css, /html\.noam-a11y-motion \.exact-hero-teachers/);
    assert.match(css, /html\[data-nd-motion="off"\] \.exact-hero-teachers/);
    assert.match(css, /html\.nd-motion-off \.exact-hero-teachers__note/);
    assert.match(css, /prefers-reduced-motion: reduce/);
    assert.match(css, /html:not\(\.nd-motion-enabled\)/);
    assert.match(css, /@media \(max-width: 980px\)/);
  });

  it('required href set is complete for gate scripts', () => {
    const hrefs = homePageRequiredHrefs(home);
    for (const g of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      assert.ok(hrefs.includes(`/grade-${g}`));
    }
    assert.ok(hrefs.includes('/math-tools'));
    assert.ok(hrefs.includes('/high-school-math'));
    assert.ok(!hrefs.includes('/high-school-math-1'), 'link the target, not the 301');
    assert.ok(hrefs.includes('/accessibilityadaptation'));
    assert.ok(hrefs.includes('/privacy'));
    assert.ok(hrefs.includes('mailto:noamd@noamdoronmath.co.il'));
  });
});
