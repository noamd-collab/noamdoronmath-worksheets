/**
 * HEADLESS-MIGRATION-15 — header learning link present on code-managed shell.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const src = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const pub = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

describe('site header learning link (HEADLESS-MIGRATION-15)', () => {
  it('SiteHeader exposes same-origin הלמידה שלי → /learning.html', () => {
    const html = readFileSync(join(src, 'components', 'SiteHeader.astro'), 'utf8');
    assert.ok(html.includes('href="/learning.html"'));
    assert.ok(html.includes('הלמידה שלי'));
    // Test the destination, accessible active state and label, not an old skin's
    // CSS class/helper name. Active-state expressions are exercised in active-nav.
    const learning = html.match(/<a\b([^>]*\bhref="\/learning\.html"[^>]*)>([\s\S]*?)<\/a>/);
    assert.ok(learning, 'learning CTA is an anchor to the existing destination');
    assert.match(learning[1], /aria-current=\{[^}]*active\s*===\s*'learning'[^}]*\}/);
    assert.ok(learning[2].includes('הלמידה שלי'));
  });

  it('SiteHeader retains worksheets + expanded Harmony nav targets', () => {
    const html = readFileSync(join(src, 'components', 'SiteHeader.astro'), 'utf8');
    assert.ok(html.includes('href="/worksheets?level=ysodi"'));
    assert.ok(html.includes('href="/worksheets?level=hatzava"'));
    assert.ok(html.includes('דפי עבודה ליסודי'));
    assert.ok(html.includes('דפי עבודה לחטיבת הביניים'));
    assert.equal(html.includes('הביינים'), false);
    assert.ok(html.includes('href="/blog"'));
    assert.ok(html.includes('href="/math-tools"'));
  });

  it('gives the site, learning and teacher menus exactly one adjacent Noam AI launcher slot', () => {
    const shells = [
      join(src, 'components', 'SiteHeader.astro'),
      join(pub, 'learning.html'),
      join(src, 'teacher-pages', 'wizard.html'),
    ];
    for (const shell of shells) {
      const header = readFileSync(shell, 'utf8').match(/<header\b[\s\S]*?<\/header>/)?.[0] ?? '';
      assert.equal(header.match(/data-noam-ai-launch-slot/g)?.length, 1, shell);
      assert.match(header, /<\/button>\s*<span data-noam-ai-launch-slot><\/span>\s*<nav\b/, shell);
      if (!shell.endsWith('wizard.html')) {
        assert.match(header, /class="exact-nav-noam-ai"[^>]*data-noam-ai-open[\s\S]*<bdi dir="ltr" lang="en">Noam AI<\/bdi>/, shell);
      }
    }
  });

  it('keeps games in the teachers area and tools in the public learning menu', () => {
    const html = readFileSync(join(pub, 'learning.html'), 'utf8');
    assert.equal(html.includes('exact-nav-games'), false);
    assert.ok(html.includes('href="/teachers"'));
    assert.match(html, /<a href="\/math-tools">כלים<\/a>/);
  });

  it('teacher workspace nav links to the member catalog', () => {
    const html = readFileSync(join(src, 'teacher-pages', 'wizard.html'), 'utf8');
    assert.match(
      html,
      /class="exact-nav-games" href="\/teachers\/games" aria-label="משחקים"><span class="exact-nav-rainbow" aria-hidden="true"><span>מ<\/span><span>ש<\/span><span>ח<\/span><span>ק<\/span><span>י<\/span><span>ם<\/span><\/span><\/a>/
    );
    assert.match(
      html,
      /href="https:\/\/www\.noamdoronmath\.co\.il\/math-tools">כלים</
    );
    assert.match(html, /\.exact-nav-rainbow>span:nth-child\(4n\+1\)\{color:#c92f55\}/);
  });
});

const STOPS = ['#1e4f96', '#1a6984', '#16624e', '#173f78', '#14566e', '#125443'];

function channel(hex: string, shift: number) {
  const value = ((parseInt(hex.slice(1), 16) >> shift) & 255) / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function contrast(foreground: string, background: string) {
  const luminance = (hex: string) =>
    0.2126 * channel(hex, 16) + 0.7152 * channel(hex, 8) + 0.0722 * channel(hex, 0);
  const [hi, lo] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

describe('teachers nav pill', () => {
  const header = readFileSync(join(src, 'components', 'SiteHeader.astro'), 'utf8');
  const siteCss = readFileSync(join(src, 'styles', 'exact-site.css'), 'utf8');
  const learning = readFileSync(join(pub, 'learning.html'), 'utf8');
  const learningCss = readFileSync(join(pub, 'noam-learning.css'), 'utf8');
  const wizard = readFileSync(join(src, 'teacher-pages', 'wizard.html'), 'utf8');
  const mark = '<span class="exact-nav-teachers__mark" aria-hidden="true">🧑‍🏫</span>למורים';

  it('puts a bold teacher mark on the public, learning and teacher menus', () => {
    assert.match(header, new RegExp(`class="exact-nav-teachers"[^>]*>${mark}`));
    assert.equal(header.includes('exact-nav-teachers" data-exact-hover'), false);
    assert.match(header, /data-exact-hover="exact-hover-15">דפי עבודה ליסודי/);
    assert.match(learning, new RegExp(`class="exact-nav-teachers"[^>]*>${mark}`));
    assert.match(wizard, new RegExp(`class="nav-teachers"[^>]*>${mark}`));
    for (const css of [siteCss, learningCss, wizard]) {
      assert.match(css, /font-weight:800/);
      assert.match(css, /translateY\(-2px\)/);
      assert.match(css, /outline:3px solid #22305a/);
      assert.match(css, /justify-content:center/);
    }
  });

  it('places למורים immediately after אודותינו on desktop and in the mobile menu', () => {
    assert.match(header, /אודותינו<\/a>\s*<a class="exact-nav-teachers"[\s\S]*?<\/a>\s*<a[^>]*>דפי עבודה ליסודי/);
    assert.match(learning, /אודותינו<\/a>\s*<a class="exact-nav-teachers"[\s\S]*?<\/a>\s*<a href="\/worksheets\?level=ysodi">/);
    assert.match(wizard, /אודותינו<\/a>\s*<a class="nav-teachers"[\s\S]*?<\/a>\s*<a href="https:\/\/www\.noamdoronmath\.co\.il\/worksheets\?level=ysodi">/);
    assert.match(wizard, /class="exact-nav-games" href="\/teachers\/games"/);
    assert.equal(header.match(/class="exact-nav-teachers"/g)?.length, 1);
    assert.equal(learning.match(/class="exact-nav-teachers"/g)?.length, 1);
    assert.equal(wizard.match(/class="nav-teachers"/g)?.length, 1);
  });

  it('keeps the games rainbow and gives the teachers pill AA contrast', () => {
    for (const css of [siteCss, learningCss, wizard]) {
      assert.match(css, /#c92f55/);
      assert.match(css, /#b85513/);
      assert.match(css, /#3f7f2a/);
      assert.match(css, /#2a60a7/);
      for (const stop of STOPS) assert.ok(css.includes(stop), stop);
    }
    for (const stop of STOPS) assert.ok(contrast('#ffffff', stop) >= 4.5, stop);
    assert.ok(contrast('#1f6462', '#e8f4f3') >= 4.5);
    assert.ok(contrast('#22305a', '#fbfaf5') >= 3);
  });
});
