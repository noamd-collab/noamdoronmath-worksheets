import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const viewer = readFileSync(new URL('../public/worksheet-viewer-noam.html', import.meta.url), 'utf8');
const pages = readFileSync(new URL('../public/noam-retired-sheet-pages.js', import.meta.url), 'utf8');
const notice = viewer.match(/<script id="noam-retired-sheet-notice">([\s\S]*?)<\/script>/);
const retired = 'b6b9bf5985484191b71c0c864fd04c31';
const current = '2f071c99ad174ee3920a91913fd434cf';

function run(pdf: string) {
  assert.ok(notice, 'retired notice script');
  const written: string[] = [];
  let opened = false;
  let closed = false;
  const sandbox = {
    window: {
      location: { search: pdf ? `?pdf=${encodeURIComponent(pdf)}&g=7&lv=a` : '' },
    },
    document: {
      open() { opened = true; },
      write(html: string) { written.push(html); },
      close() { closed = true; },
    },
    URLSearchParams,
  };
  sandbox.window.NOAM_RETIRED_SHEET_PAGES = undefined;
  vm.runInNewContext(pages, sandbox);
  vm.runInNewContext(notice![1], sandbox);
  return { opened, closed, html: written.join(''), pages: sandbox.window.NOAM_RETIRED_SHEET_PAGES };
}

test('a retired viewer id shows the replacement notice and does not continue', () => {
  assert.match(viewer, /<script src="\/noam-retired-sheet-pages\.js"><\/script>\s*<script id="noam-retired-sheet-notice">/);
  assert.ok(viewer.indexOf('noam-retired-sheet-notice') < viewer.indexOf('noam-preview-viewer-redirect'));
  assert.ok(viewer.indexOf('noam-retired-sheet-notice') < viewer.indexOf('noam-catalog-migration.js'));
  const result = run(retired);
  assert.equal(result.opened, true);
  assert.equal(result.closed, true);
  assert.match(result.html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(result.html, /הדף הוחלף בדף חדש ומעודכן/);
  assert.match(result.html, /href="\/coordinate-plane-scale-grade-7"/);
  assert.doesNotMatch(result.html, /pdfjs|worksheet-pdf|static\.wixstatic/);
});

test('a prefixed retired pdf name uses the same topic link', () => {
  const result = run(`d8e7ad_${retired}.pdf`);
  assert.equal(result.opened, true);
  assert.match(result.html, /href="\/coordinate-plane-scale-grade-7"/);
});

test('a current worksheet id leaves the viewer path unchanged', () => {
  const result = run(current);
  assert.equal(result.opened, false);
  assert.equal(result.closed, false);
  assert.equal(result.html, '');
  assert.equal(result.pages[current], undefined);
  assert.equal(result.pages[retired], '/coordinate-plane-scale-grade-7');
  const after = viewer.slice(viewer.indexOf('<script id="noam-preview-viewer-redirect">'));
  assert.match(after, /NOAM_ELEMENTARY_PDF_ONLY/);
  assert.match(after, /var pdf =\s+\(\s+q\.get\("pdf"\)/);
});
