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

  it('retains a direct rainbow games link on desktop and inside the compact menu', () => {
    const sharedCss = readFileSync(join(pub, 'noam-header-menu.css'), 'utf8');
    for (const shell of [join(pub, 'learning.html'), join(src, 'teacher-pages', 'wizard.html')]) {
      const html = readFileSync(shell, 'utf8');
      const header = html.match(/<header\b[\s\S]*?<\/header>/)?.[0] ?? '';
      const links = [...header.matchAll(/<a\b([^>]*\bhref="\/games"[^>]*)>([\s\S]*?)<\/a>/g)];
      assert.equal(links.length, 2, shell);
      assert.match(links[0][1], /data-header-shortcut/);
      assert.match(links[1][1], /data-menu-shortcut/);
      for (const [, attrs, label] of links) {
        assert.match(attrs, /aria-label="משחקים"/);
        assert.ok(!attrs.includes('aria-haspopup'));
        assert.equal(label.match(/<span>.<\/span>/gu)?.join('').replace(/<[^>]+>/g, ''), 'משחקים');
      }
      assert.match(header, /href="(?:https:\/\/www\.noamdoronmath\.co\.il)?\/math-tools">מחשבון מדעי</);
      assert.match(header, /href="(?:https:\/\/www\.noamdoronmath\.co\.il)?\/math-tools#practice-tools">כלי תרגול</);
      assert.ok(!header.includes('data-tools-toggle'));
      assert.match(html, /href="\/noam-header-menu\.css"/);
    }
    for (const color of ['#c92f55', '#b85513', '#3f7f2a', '#2a60a7']) {
      assert.ok(sharedCss.includes(color));
    }
  });
});
