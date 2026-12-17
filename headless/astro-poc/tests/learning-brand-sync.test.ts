/**
 * Headless learning logo survives a viewer-asset sync, without running it.
 * The fixture is the upstream shell before injection. The transform must be
 * idempotent and must not duplicate בס״ד or the logo.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { addHeadlessSiteAccount, ensureHeadlessLearningChrome } from '../scripts/sync-viewer-assets.mjs';

const upstream = `<!doctype html>
<html lang="he" dir="rtl">
<head><meta charset="utf-8"><title>הלמידה שלי</title></head>
<body class="nl-page"><div class="nl-shell"><header class="nl-header"><a class="nl-brand" href="/">נועם דורון מתמטיקה</a><a href="/worksheets">לכל דפי העבודה — ללא כניסה</a></header>
<main><div id="learning-app"></div></main></div></body></html>`;

function count(html: string, needle: string) {
  return html.split(needle).length - 1;
}

describe('learning brand sync transform', () => {
  it('injects בס״ד and one logo, then stays unchanged on a second run', () => {
    const once = ensureHeadlessLearningChrome(upstream);
    const twice = ensureHeadlessLearningChrome(once);
    assert.equal(twice, once);
    assert.equal(count(once, 'data-basad'), 1);
    assert.equal(count(once, 'id="nl-basad-headless"'), 1);
    assert.equal(count(once, '<img class="nl-brand__logo"'), 1);
    assert.ok(once.includes('src="/brand/noam-doron-math-logo-cropped.png"'));
    assert.ok(once.includes('right:12px'));
    assert.ok(once.includes('.nl-brand__logo{'));
    assert.ok(!once.includes('נועם דורון מתמטיקה</a>'));
    assert.ok(once.includes('href="/worksheets"'));
  });

  it('does not add a second logo when the shell already has one', () => {
    const once = ensureHeadlessLearningChrome(upstream);
    const twice = ensureHeadlessLearningChrome(once);
    const thrice = ensureHeadlessLearningChrome(twice);
    assert.equal(count(thrice, '<img class="nl-brand__logo"'), 1);
    assert.equal(count(thrice, 'id="nl-basad-headless"'), 1);
    assert.equal(count(thrice, '<div class="nl-basad"'), 1);
  });
});


describe('site account assets during viewer sync', () => {
  const slot = '  <span data-site-account></span>\n';
  const stylesheet = '<link rel="stylesheet" href="/site-account.css?v=20261205-g1">\n';
  const auth = '<script src="/site-account-auth.js?v=20261204-2" defer></script>\n';
  const menu = '<script src="/site-account.js?v=20261205-g1" defer></script>\n';

  for (const name of ['learning.html', 'worksheet-viewer-noam.html']) {
    it(`recreates the site-hosted account header in ${name} and keeps the standalone copy independent`, () => {
      const published = readFileSync(new URL('../public/' + name, import.meta.url), 'utf8');
      const standalone = readFileSync(new URL('../../../' + name, import.meta.url), 'utf8');
      assert.doesNotMatch(standalone, /data-site-account|site-account(?:-auth)?\.(?:css|js)/);
      const noticeMark = '<script src="/noam-retired-sheet-pages.js"></script>\n<script id="noam-retired-sheet-notice">';
      const previewScript = '<script id="noam-preview-viewer-redirect">';
      let comparable = published;
      if (name === 'worksheet-viewer-noam.html') {
        const start = published.indexOf(noticeMark);
        const end = published.indexOf(previewScript);
        assert.ok(start > 0 && end > start, 'one retired notice before the preview redirect');
        assert.equal(published.indexOf(noticeMark, start + 1), -1);
        comparable = published.slice(0, start) + published.slice(end);
        assert.equal(comparable.slice(0, start) + published.slice(start, end) + comparable.slice(start), published);
      }
      const head = comparable.slice(0, comparable.indexOf('</head>'));
      assert.ok(head.includes(stylesheet + auth), 'the account session bridge loads in the head');
      assert.ok(comparable.includes(menu + '</body>'), 'the menu loads after the page');
      let withoutAccount = comparable;
      for (const fragment of [slot, stylesheet, auth, menu]) {
        assert.equal(count(comparable, fragment), 1, fragment);
        withoutAccount = withoutAccount.replace(fragment, '');
      }
      const currentBoot = 'noam-learning-boot.js?v=20261204-site-account-1';
      assert.equal(count(withoutAccount, currentBoot), 1);
      const upstreamBoot = withoutAccount.replace(currentBoot, 'noam-learning-boot.js?v=20261114-edition-learning1');
      assert.equal(addHeadlessSiteAccount(upstreamBoot), comparable);
      assert.equal(addHeadlessSiteAccount(comparable), comparable);
    });
  }
});
