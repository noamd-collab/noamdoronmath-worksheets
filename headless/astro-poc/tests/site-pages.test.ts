import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  SITE_PAGE_M24_SLUGS,
  SITE_PAGE_M24_REDIRECTS,
  SITE_PAGE_POLICY_SLUGS,
  loadSitePage,
  localizeSiteHref,
} from '../src/lib/sitePages';

describe('M24 site / policy pages', () => {
  it('manifest has 10 migrated exact pages (incl. /privacy and the three payment pages) + 2 redirects', () => {
    assert.equal(SITE_PAGE_M24_SLUGS.length, 10);
    assert.equal(SITE_PAGE_M24_REDIRECTS.length, 2);
    assert.deepEqual(
      SITE_PAGE_M24_REDIRECTS.map((r) => r.from).sort(),
      ['high-school-math-1', 'page'].sort()
    );
  });

  it('conditionforfreeworksheets is classified as policy (not topic SEO)', () => {
    assert.ok((SITE_PAGE_POLICY_SLUGS as readonly string[]).includes('conditionforfreeworksheets'));
    assert.ok((SITE_PAGE_M24_SLUGS as readonly string[]).includes('conditionforfreeworksheets'));
  });

  it('each migrated slug has Astro route + JSON with title/h1/blocks', () => {
    for (const slug of SITE_PAGE_M24_SLUGS) {
      assert.ok(existsSync(`src/pages/${slug}.astro`), slug);
      assert.ok(existsSync(`src/data/site-pages/${slug}.json`), slug);
      const page = loadSitePage(slug);
      assert.ok(page.title.length > 5, slug);
      assert.ok(page.description.length > 10, slug);
      assert.ok(page.h1.length > 2, slug);
      assert.ok(page.blocks.length >= 1, slug);
    }
  });

  it('aboutus offers a private bot and shows the personal Wix form only when ready', () => {
    const page = loadSitePage('aboutus');
    assert.equal(page.formSkipped, false);
    const bio = page.blocks.find((b) => b.type === 'p' && b.text.includes('שמי נועם דורון'));
    assert.ok(bio);
    const contact = page.blocks.find((b) => b.type === 'contact');
    assert.ok(contact && contact.type === 'contact');
    if (contact && contact.type === 'contact') {
      assert.equal(contact.mailto, 'mailto:noamd@noamdoronmath.co.il');
      assert.ok(contact.fieldsShownAsLabels.includes('שם פרטי'));
      assert.equal(contact.wixForm?.submitMode, 'dry-run');
      assert.equal(contact.wixForm?.formId, 'b8f7e551-c9bd-44a1-8371-45c115344b8f');
      assert.equal(contact.wixForm?.componentId, 'comp-mrxgdvcl');
    }
    const tpl = readFileSync('src/components/SitePage.astro', 'utf8');
    assert.ok(tpl.includes('data-contact-form'));
    assert.ok(tpl.includes('nd-contact-form.js'));
    assert.ok(existsSync('public/nd-contact-form.js'));
    // Client POSTs to /api/contact-form (server dry-run); copy must not claim "no server send".
    assert.ok(tpl.includes('<ContactBot />'));
    assert.ok(tpl.includes('liveHumanForm && <details>'));
    assert.ok(!tpl.includes('אינו שולח הודעה לשרת'));
    const client = readFileSync('public/nd-contact-form.js', 'utf8');
    assert.ok(client.includes("fetch('/api/contact-form'"));
    assert.ok(client.includes('ההודעה לא נמסרה לבעל האתר'));
  });

  it('site entry gate uses production copy with combined privacy href', () => {
    assert.ok(existsSync('public/nd-site-gate.js'));
    const gate = readFileSync('public/nd-site-gate.js', 'utf8');
    assert.ok(gate.includes("STORAGE_KEY = 'nd_gate_accepted_v1'"));
    assert.ok(gate.includes('הבהרה'));
    assert.ok(gate.includes('אישור וכניסה לאתר'));
    assert.ok(gate.includes('/accessibilityadaptation#privacy-policy'));
    assert.ok(gate.includes('/terms'));
    assert.ok(!gate.includes("PRIVACY_URL = '/privacy'"));
    // The exact-design port (0027b8c, PR #31) replaced the blocking gate in the layout
    // with SiteDevelopmentNotice; design-exact-controls-notice.test.ts asserts the same.
    const layout = readFileSync('src/layouts/BaseLayout.astro', 'utf8');
    assert.ok(!/<script\b[^>]*src=['"]\/nd-site-gate\.js['"]/.test(layout));
    assert.ok(layout.includes('<SiteDevelopmentNotice />'));
  });

  it('terms serves code-owned legal body from authoritative HTML (no filesusr iframe)', () => {
    const page = loadSitePage('terms');
    // Provenance retained, but rendered body must not depend on iframe
    assert.ok(page.legalIframeSrc?.includes('filesusr.com'));
    assert.ok((page.legalBlocks?.length || 0) >= 10);
    assert.ok(!page.blocks.some((b) => b.type === 'iframe'));
    const service = page.blocks.find(
      (b) => (b.type === 'h2' || b.type === 'h3') && 'text' in b && /1\.\s*השירות/.test(b.text)
    );
    assert.ok(service);
    const privacy = page.blocks.find(
      (b) => b.type === 'p' && b.segments?.some((s) => s.type === 'a' && s.href.endsWith('/privacy'))
    );
    assert.ok(privacy);
    assert.ok(
      privacy?.type === 'p' && privacy.segments?.some((s) => s.type === 'a' && s.href.includes('accessibilityadaptation')),
      'section 7 links both the privacy policy and the accessibility statement'
    );
    const contact = page.blocks.find(
      (b) => b.type === 'p' && b.segments?.some((s) => s.type === 'a' && s.href.startsWith('mailto:'))
    );
    assert.ok(contact);
    const html = readFileSync('src/data/site-pages/authoritative/terms-legal.html', 'utf8');
    assert.ok(html.includes('1. השירות'));
    assert.ok(html.includes('noamd@noamdoronmath.co.il'));
  });

  it('accessibilityadaptation is the accessibility statement; privacy lives on /privacy (legal audit 2026-11-15)', () => {
    const page = loadSitePage('accessibilityadaptation');
    assert.equal(page.h1, 'הצהרת נגישות');
    const text = page.blocks.map((b) => ('text' in b ? b.text : '')).join('\n');
    assert.ok(text.includes('ת"י 5568'));
    assert.ok(text.includes('AA'));
    assert.ok(page.blocks.some((b) => b.type === 'h3' && b.text === 'חלקים שעדיין לא נגישים במלואם'));
    assert.ok(page.blocks.some((b) => b.type === 'h3' && b.text === 'יצירת קשר בנושא נגישות'));
    assert.ok(text.includes('noamd@noamdoronmath.co.il'));
    // The old combined privacy text is gone, so it cannot contradict /privacy.
    assert.ok(!page.blocks.some((b) => b.type === 'h3' && b.text === 'איזה מידע נאסף באתר?'));
    // Old #privacy-policy links still land on a heading that points to /privacy.
    const privacyH2 = page.blocks.findIndex((b) => b.type === 'h2' && b.text === 'מדיניות פרטיות');
    assert.ok(privacyH2 >= 0);
    const pointer = page.blocks[privacyH2 + 1];
    assert.ok(pointer?.type === 'p' && pointer.segments?.some((s) => s.type === 'a' && s.href === '/privacy'));
    const sitePage = readFileSync('src/components/SitePage.astro', 'utf8');
    assert.ok(sitePage.includes("id = block.id ?? (block.text === 'מדיניות פרטיות' ? 'privacy-policy' : undefined)"));
  });


  it('conditionforfreeworksheets preserves full תקנון wording as separate paragraphs', () => {
    const page = loadSitePage('conditionforfreeworksheets');
    const paras = page.blocks.filter((b) => b.type === 'p');
    assert.ok(paras.length >= 7);
    const texts = paras.map((b) => (b.type === 'p' ? b.text : ''));
    const joined = texts.join('\n');
    assert.ok(joined.includes('נועם דורון - מתמטיקה'));
    assert.ok(joined.includes('שימוש מסחרי'));
    assert.ok(joined.length > 400);
    for (const text of texts) {
      assert.equal(/[א-ת]\.[א-ת]/.test(text), false, text.slice(0, 40));
    }
    assert.deepEqual(page.intro, texts);
    const terms = loadSitePage('terms');
    const termTexts = terms.blocks.map((b) => ('text' in b ? b.text : '')).filter(Boolean);
    assert.ok(terms.blocks.some((b) => b.type === 'h2'));
    for (const text of termTexts) {
      assert.equal(/[א-ת]\.[א-ת]/.test(text), false, text.slice(0, 40));
    }
  });

  it('math-tools preserves calculator iframes and inline archive links', () => {
    const page = loadSitePage('math-tools');
    const iframes = page.blocks.filter((b) => b.type === 'iframe');
    assert.ok(iframes.length >= 1);
    const archive = page.blocks.find(
      (b) => b.type === 'p' && b.text.includes('ארכיון דפי העבודה')
    );
    assert.ok(archive && archive.type === 'p' && archive.segments?.some((s) => s.type === 'a'));
    const preview = page.blocks.filter((b) => b.region === 'calculator-preview');
    assert.ok(preview.length >= 1);
    assert.ok(preview.some((b) => b.type === 'iframe'));
    assert.equal(
      page.blocks.some((b) => b.type === 'p' && b.text.trim() === '3/4'),
      false
    );
    assert.ok(page.source.removedOrphans?.some((item) => item.text === '3/4'));
    const formula = page.blocks.find((b) => b.type === 'p' && b.text.includes('√72'));
    assert.ok(formula && formula.type === 'p');
    if (formula && formula.type === 'p') {
      assert.equal(formula.text, '√72 = 6√2');
      assert.equal(formula.dir, 'ltr');
    }
  });

  it('high-school-math has ordered H2 sections without duplicate bagrut heading', () => {
    const page = loadSitePage('high-school-math');
    const h2s = page.blocks.filter((b) => b.type === 'h2').map((b) => (b.type === 'h2' ? b.text : ''));
    assert.ok(h2s.includes('בוחרים רמת לימוד'));
    assert.ok(h2s.includes('בגרויות משנים קודמות — לפי שאלון'));
    assert.equal(h2s.filter((t) => t.includes('בגרויות משנים')).length, 1);
  });

  it('localizeSiteHref maps production site URLs to local paths', () => {
    assert.equal(
      localizeSiteHref('https://www.noamdoronmath.co.il/aboutus'),
      '/aboutus'
    );
    assert.equal(
      localizeSiteHref('https://www.noamdoronmath.co.il/conditionforfreeworksheets'),
      '/conditionforfreeworksheets'
    );
    assert.equal(localizeSiteHref('mailto:noamd@noamdoronmath.co.il'), 'mailto:noamd@noamdoronmath.co.il');
    assert.ok(localizeSiteHref('https://www.geekhero.co.il/x').startsWith('https://'));
  });

  it('SitePage template exists; old paths are middleware redirects, not pages (OPEN-15)', () => {
    const tpl = readFileSync('src/components/SitePage.astro', 'utf8');
    assert.ok(tpl.includes('data-site-body'));
    const bot = readFileSync('src/components/ContactBot.astro', 'utf8');
    assert.ok(bot.includes('data-contact-fallback'));
    assert.ok(bot.includes('mailto:noamd@noamdoronmath.co.il'));
    // A page file would put the old path into Wix's page registry and sitemap.
    assert.ok(!existsSync('src/pages/high-school-math-1.astro'));
    assert.ok(!existsSync('src/pages/page.astro'));
    const map = JSON.parse(readFileSync('src/data/redirects.json', 'utf8')).rules as Array<{ from: string; to: string }>;
    assert.ok(map.some((r) => r.from === '/high-school-math-1' && r.to === '/high-school-math'));
    assert.ok(map.some((r) => r.from === '/page' && r.to === '/terms'));
  });

  it('audit classifier treats conditionforfreeworksheets as policy before worksheet keyword', () => {
    const src = readFileSync('scripts/audit-production-routes.mjs', 'utf8');
    assert.ok(src.includes('POLICY_PATHS'));
    assert.ok(src.includes('hasExactSitePageRoute'));
    assert.ok(src.includes("'/conditionforfreeworksheets'"));
    // policy check appears before worksheet topic-seo branch
    const policyIdx = src.indexOf('POLICY_PATHS.has(pathname)');
    const worksheetIdx = src.indexOf("pathname.includes('worksheet')");
    assert.ok(policyIdx > 0 && worksheetIdx > policyIdx);
  });
});
