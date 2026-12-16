import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer, type ServerResponse } from 'node:http';
import puppeteer from 'puppeteer-core';
import { resolveTestBrowser } from './helpers/chromium';
import { parseHTML } from 'linkedom';

// Noam, 4 Dec 2026: with many items the Word download took a long time and one fixed
// line did not show whether it was still working. These tests pin the progress view.
const printer = readFileSync(new URL('../public/teachers/teacher-factoring-print.js', import.meta.url), 'utf8');
const wizard = readFileSync(new URL('../src/teacher-pages/wizard.html', import.meta.url), 'utf8');

function progressHelpers() {
  const start = printer.indexOf('function wordFigureCount');
  const end = printer.indexOf('let wordPending');
  assert.ok(start > 0 && end > start, 'the progress helpers sit right before the Word download');
  const { document } = parseHTML('<!doctype html><html><body><p data-word-status role="status" aria-live="polite" hidden></p></body></html>');
  const helpers = new Function('document', `${printer.slice(start, end)}
    return { wordFigureCount, wordElapsedLabel, paintWordProgress };`)(document);
  return { ...helpers, el: document.querySelector('[data-word-status]') };
}

test('counts one image per figure per question, as the Word export does', () => {
  const { wordFigureCount } = progressHelpers();
  const fig = (figureId: string, url = '/teachers/word-figures/' + figureId + '.png') => ({ url, binding: { figureId } });
  assert.equal(wordFigureCount([
    { figure: fig('a'), items: [{ figure: fig('a') }, { figure: fig('b') }, { text: 'no figure' }] },
    { items: [{ figure: { url: '/noam-ai/native/x/a/y.svg' } }, { figure: { url: '/noam-ai/native/x/a/y.svg' } }] },
    { items: [{ text: 'none' }] },
  ]), 3);
  const diagram = { url: '/noam-ai/section-figures/' + 'a'.repeat(64) + '.jpg' };
  assert.equal(wordFigureCount([
    { figure: fig('a'), figures: [fig('b'), diagram], items: [{ figure: diagram }, { figures: [fig('b'), fig('c')] }] },
    { figures: [diagram, diagram] },
  ]), 5, 'multiple diagrams are counted once per question across both source formats');
  assert.equal(wordFigureCount([]), 0);
});

test('shows the time so far only once it is worth showing, in seconds and then minutes', () => {
  const { wordElapsedLabel } = progressHelpers();
  assert.equal(wordElapsedLabel(0), '');
  assert.equal(wordElapsedLabel(1), '');
  assert.equal(wordElapsedLabel(12), '12 שניות');
  assert.equal(wordElapsedLabel(75), '1:15 דקות');
});

test('paints the title, step, time, bar and hint, and updates them in place', () => {
  const { paintWordProgress, el } = progressHelpers();
  paintWordProgress(el, { title: 'מכינים קובץ Word', step: 'אוספים את השאלות שנבחרו (40)…', percent: 12, seconds: 0 });
  assert.equal(el.hidden, false);
  assert.equal(el.getAttribute('role'), 'status');
  assert.ok(el.classList.contains('word-working'));
  const part = (name: string) => el.querySelector('.word-progress-' + name);
  assert.equal(part('title').textContent, 'מכינים קובץ Word');
  assert.equal(part('step').textContent, 'אוספים את השאלות שנבחרו (40)…');
  assert.equal(part('time').textContent, '');
  assert.equal(part('hint').textContent, '');
  // The running time and the bar change every second; screen readers hear only the step.
  assert.equal(part('time').getAttribute('aria-hidden'), 'true');
  assert.equal(part('bar').getAttribute('aria-hidden'), 'true');
  assert.equal(part('bar').firstElementChild.style.width, '12%');

  const title = part('title');
  paintWordProgress(el, { title: 'מכינים קובץ Word', step: 'מכינים את השרטוטים: 3 מתוך 9', percent: 50, seconds: 9 });
  assert.equal(part('title'), title, 'a repaint keeps the same nodes');
  assert.equal(el.children.length, 5);
  assert.equal(part('step').textContent, 'מכינים את השרטוטים: 3 מתוך 9');
  assert.equal(part('time').textContent, '9 שניות');
  assert.match(part('hint').textContent, /אין צורך ללחוץ שוב/);
  assert.equal(part('bar').firstElementChild.style.width, '50%');

  paintWordProgress(el, { title: 'מכינים קובץ Word', step: 'בונים את קובץ ה־Word…', percent: 140, seconds: 10 });
  assert.equal(part('bar').firstElementChild.style.width, '100%');
  paintWordProgress(el, { title: 'מכינים קובץ Word', step: 'בונים את קובץ ה־Word…', percent: 0, seconds: 10 });
  assert.equal(part('bar').firstElementChild.style.width, '4%');
});

// Use a real browser for object URLs, native download links, Worker packaging and the
// two independently clickable output actions. Keep PDF rendering out of this fixture:
// the teacher already has a prepared print area when starting their Word export.
test('printing retains the Word file, and a timed-out request can be retried', async (t) => {
  const section = (start: string, end: string) => {
    const from = printer.indexOf(start), to = printer.indexOf(end, from);
    assert.ok(from !== -1 && to > from);
    return printer.slice(from, to);
  };
  const docx = readFileSync(new URL('../public/teachers/teacher-word-export.js', import.meta.url));
  const html = `<!doctype html><meta charset="utf-8">
    <button data-word-download>Word</button><p data-word-status role="status"></p>
    <button id="print">Print</button><button id="expire">Expire timer</button><textarea id="teacher-note"></textarea>
    <div id="print-area" data-print-generation="1" data-print-mode="short"><canvas></canvas></div>
    <script type="module">
    const $ = id => document.getElementById(id);
    const question = { source: { pdfId: 'math', sourceSha256: '0'.repeat(64) }, q: 1 };
    const state = { grade: 9, topic: 2, level: 'a', blocks: [], selected: ['math:1'] };
    const pageBlocks = () => [];
    const orderPrintQuestions = questions => questions;
    const resolveChosen = () => [question];
    const byPdf = new Map(), worksheetTitle = () => 'משולשים';
    const printGeneration = 1, printMode = 'short';
    let printRequested = false, prints = 0;
    const announce = message => { document.body.dataset.announcement = message; };
    window.print = () => { document.body.dataset.prints = String(++prints); };

    // A blocked automatic click must leave a usable real link on screen.
    document.addEventListener('click', event => {
      if (!event.isTrusted && event.target.closest('a[download]')) {
        event.preventDefault();
        document.body.dataset.blocked = 'yes';
      }
    });
    // Let the test expire the actual overall timer while a request is stalled.
    const realTimeout = window.setTimeout.bind(window);
    window.setTimeout = (callback, ms, ...args) => {
      if (ms === 90000) $('expire').onclick = callback;
      return realTimeout(callback, ms, ...args);
    };

    ${section('function wordFigureCount', 'function paintTeacherReview')}
    ${section('async function printTeacherPage', 'function bind()')}
    document.querySelector('[data-word-download]').addEventListener('click', downloadTeacherWord);
    $('teacher-note').addEventListener('input', checkWordSelection);
    $('print').addEventListener('click', printTeacherPage);
    </script>`;
  const content = JSON.stringify({ questions: [{
    id: 'math:1', q: 1, topic: 'משולשים', text: 'שאלה אחת', items: [{ text: 'פתרו', answer: '7' }],
  }] });
  let received: (res: ServerResponse) => void = () => {};
  const request = () => new Promise<ServerResponse>(resolve => { received = resolve; });
  let requests = 0;
  let held = true;
  const server = createServer((req, res) => {
    if (req.url === '/') return res.writeHead(200, { 'content-type': 'text/html;charset=utf-8' }).end(html);
    if (req.url?.startsWith('/teacher-word-export.js')) return res.writeHead(200, { 'content-type': 'text/javascript' }).end(docx);
    if (req.url === '/api/teacherWordQuestions' && req.method === 'POST') {
      requests++;
      res.setHeader('content-type', 'application/json');
      received(res);
      if (held) return;
      return res.end(content);
    }
    res.writeHead(404).end();
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const browser = await puppeteer.launch({ executablePath: resolveTestBrowser(), headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const url = `http://127.0.0.1:${address.port}`;
  await page.goto(url);
  const start = request();
  await page.click('[data-word-download]');
  const outgoing = await start;
  await page.waitForSelector('[data-word-download][aria-busy="true"]');
  assert.match(await page.$eval('[data-word-status]', el => el.textContent), /אוספים את השאלות/);
  await page.click('#print');
  await page.click('#print');
  assert.match(await page.$eval('body', el => el.dataset.announcement || ''), /בסיום/);
  assert.equal(await page.$eval('body', el => el.dataset.prints), undefined);
  outgoing.end(content);
  await page.waitForSelector('body[data-prints="1"]');
  const save = '[data-word-status] a[download]';
  await page.waitForSelector(save, { visible: true });
  assert.equal(await page.$eval('body', el => el.dataset.blocked), 'yes');
  const firstUrl = await page.$eval(save, el => (el as HTMLAnchorElement).href);
  assert.match(await page.$eval(save, el => (el as HTMLAnchorElement).download), /\.docx$/);
  await page.click('#print');
  assert.equal(await page.$eval(save, el => (el as HTMLAnchorElement).href), firstUrl);
  const signature = await page.evaluate(async href => {
    const data = new Uint8Array(await (await fetch(href)).arrayBuffer());
    return Array.from(data.subarray(0, 4));
  }, firstUrl);
  assert.deepEqual(signature, [0x50, 0x4b, 3, 4]);

  // A finished file covers only its original content. A failed replacement
  // must leave the teacher's selection intact and re-enable both ways to retry.
  await page.type('#teacher-note', 'הערה');
  assert.equal(await page.$(save), null);
  const stalled = request();
  await page.click('[data-word-download]');
  await stalled;
  await page.click('#expire');
  await page.waitForSelector('[data-word-status][role="alert"] [data-word-retry]', { visible: true });
  assert.match(await page.$eval('[data-word-status]', el => el.textContent), /90 שניות.*לשני קבצים/);
  assert.equal(await page.$eval('[data-word-download]', el => (el as HTMLButtonElement).disabled), false);
  assert.equal(await page.$eval('#teacher-note', el => (el as HTMLTextAreaElement).value), 'הערה');
  held = false;
  await page.click('[data-word-retry]');
  await page.waitForSelector(save);
  assert.notEqual(await page.$eval(save, el => (el as HTMLAnchorElement).href), firstUrl);
  assert.equal(requests, 3);
});

test('the page styles the progress view, marks the busy button and respects reduced motion', () => {
  assert.match(wizard, /\.text-btn\[data-word-download\]\[aria-busy="true"\]\{cursor:progress;opacity:\.6\}/);
  assert.match(wizard, /\[data-word-status\]\.word-working\{display:block;/);
  assert.match(wizard, /\.word-progress-bar\{[^}]*animation:word-progress-shine/);
  assert.match(wizard, /@media\(prefers-reduced-motion:reduce\)\{\.word-progress-bar\{animation:none\}/);
});
