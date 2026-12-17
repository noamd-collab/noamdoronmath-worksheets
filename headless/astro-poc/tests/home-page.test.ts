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

  it('footer nav columns keep each heading above its links', () => {
    const css = readFileSync(join(root, 'src', 'styles', 'exact-site.css'), 'utf8');
    assert.match(
      css,
      /\.exact-footer nav\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;[^}]*align-items:\s*stretch;[^}]*gap:\s*0;/,
    );
    assert.match(css, /\.exact-footer nav > h3\s*\{\s*white-space:\s*nowrap;\s*\}/);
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
      'מתמטיקה לתיכון',
      'href="/teachers"',
      'למורים',
      'aria-label="למורים"',
      'data-peek="teachers"',
      '<span class="exact-nav-teachers__mark" aria-hidden="true">🧑‍🏫</span>למורים</a>',
    ]) {
      assert.ok(html.includes(needle), `missing ${needle}`);
    }
    assert.match(html, /href="\/high-school-math"[^>]*>\s*מתמטיקה לתיכון\s*(?:<span[^>]*>\s*)?(?:↗|\(חיצוני\))\s*(?:<\/span>\s*)?<\/a>/,
      'high-school destination retains its visible external indicator');
    assert.equal(html.includes('הביינים'), false, 'must use הביניים spelling');
    assert.doesNotMatch(html, /href="\/worksheets"[^>]*>\s*דפי עבודה\s*</,
      'single worksheets nav item must be split');
    assert.match(html, /<button[^>]*aria-controls="primary-nav"[^>]*data-nav-toggle/,
      'mobile menu button is present');
    assert.match(html, /<nav id="primary-nav"[^>]*data-nav-panel/);
    assert.equal(html.includes('>Beta<'), false);
  });

  it('explains the teachers area, editable exams and Word layout in the homepage hero', () => {
    const index = readFileSync(join(root, 'src', 'pages', 'index.astro'), 'utf8');
    const card = readFileSync(join(root, 'src', 'components', 'HomeTeachersCard.astro'), 'utf8');
    const css = readFileSync(join(root, 'src', 'styles', 'exact-site.css'), 'utf8');
    assert.equal((index.match(/<h1\b/g) || []).length, 1);
    assert.match(index, /class="exact-hero__lede"[\s\S]*?<HomeTeachersCard \/>[\s\S]*?data-home-search-cta/);
    assert.match(index, /class="home-noam-ai"[\s\S]*?<bdi dir="ltr" lang="en">Noam AI<\/bdi>[\s\S]*?data-home-search-cta/);
    assert.match(card, /id="for-teachers"/);
    assert.match(card, /<h2 id="teachers-card-label">אזור המורים<\/h2>/);
    assert.match(card, /כיתות א׳–ט׳/);
    assert.match(card, /מבחנים ודפי עבודה/);
    assert.match(card, /מגוון נושאים במתמטיקה/);
    assert.match(card, /הורדה ועריכה ב־Word/);
    assert.match(card, /הוסיפו או הסירו סעיפים/);
    assert.match(card, /<strong>ב־Word העמוד בנוי אחרת מאשר ב־PDF[.]<\/strong>/);
    assert.match(card, /מסודרים היטב וקלים לקריאה/);
    assert.match(card, /<a[^>]+href="\/teachers"[^>]*data-peek="teachers"[^>]*>\s*<span>לכניסה לאזור המורים<\/span>/);
    assert.equal(card.includes('בטא'), false);
    assert.match(card, /לתלונות ולהצעות/);
    assert.ok(card.includes('href={`mailto:${business.email}`} dir="ltr">{business.email}'));
    assert.equal(JSON.parse(readFileSync(join(root, 'src', 'data', 'business.json'), 'utf8')).email, home.footer.email);
    assert.match(css, /\.exact-hero__panel\s*\{[^}]*align-self:\s*start/);
    assert.match(css, /\.exact-hero__panel\s*\{[^}]*--hero-panel-shift:/);
    assert.match(css, /\.exact-hero-teachers\s*\{[^}]*inset-block-start:\s*0;/);
    assert.doesNotMatch(index, /data-doodle="kite"[^>]*\bleft:\s*47%/);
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
