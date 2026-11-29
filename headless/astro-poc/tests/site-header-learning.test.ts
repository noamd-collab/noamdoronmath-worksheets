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
    }
  });

  it('learning.html uses the same per-letter משחקים link as SiteHeader', () => {
    const html = readFileSync(join(pub, 'learning.html'), 'utf8');
    const css = readFileSync(join(pub, 'noam-learning.css'), 'utf8');
    const games = html.match(/<a\b([^>]*\bclass="exact-nav-games"[^>]*)>([\s\S]*?)<\/a>/);
    assert.ok(games, 'learning games control is a direct link');
    assert.match(games[1], /href="\/games"/);
    assert.match(games[1], /aria-label="משחקים"/);
    assert.equal(games[1].includes('aria-haspopup'), false);
    assert.match(games[2], /<span class="exact-nav-rainbow" aria-hidden="true"><span>מ<\/span><span>ש<\/span><span>ח<\/span><span>ק<\/span><span>י<\/span><span>ם<\/span><\/span>/);
    assert.match(html, /<a href="\/math-tools">כלים<\/a>/);
    assert.equal(html.includes('data-tools-toggle'), false);
    assert.equal(html.includes('aria-haspopup'), false);
    assert.equal(html.includes('addons-menu'), false);
    assert.equal(html.includes('פינת המשחקים של אליהו'), false);
    assert.equal(html.includes('משחקים וכלים'), false);
    assert.equal(html.includes('/games/kefel-mekutsar-2'), false);
    assert.equal(html.includes('/games/eliyahu-pythagoras'), false);
    assert.equal(html.includes('>משחקים</button>'), false);
    for (const rule of ['#c92f55', '#b85513', '#3f7f2a', '#2a60a7', 'exact-nav-games .exact-nav-rainbow']) {
      assert.ok(css.includes(rule), rule);
    }
  });

  it('teacher workspace nav uses the same per-letter משחקים label', () => {
    const html = readFileSync(join(src, 'teacher-pages', 'wizard.html'), 'utf8');
    assert.match(
      html,
      /class="exact-nav-games" href="https:\/\/www\.noamdoronmath\.co\.il\/games" aria-label="משחקים"><span class="exact-nav-rainbow" aria-hidden="true"><span>מ<\/span><span>ש<\/span><span>ח<\/span><span>ק<\/span><span>י<\/span><span>ם<\/span><\/span><\/a>/
    );
    assert.match(
      html,
      /href="https:\/\/www\.noamdoronmath\.co\.il\/math-tools">כלים</
    );
    assert.match(html, /\.exact-nav-rainbow>span:nth-child\(4n\+1\)\{color:#c92f55\}/);
  });
});
