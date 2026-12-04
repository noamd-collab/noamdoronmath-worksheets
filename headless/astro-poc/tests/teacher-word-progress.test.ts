import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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

test('the Word download reports each step, counts figures as they load and stops its timer', () => {
  const body = printer.slice(printer.indexOf('async function downloadTeacherWord'), printer.indexOf('function paintTeacherReview'));
  assert.match(body, /const ticker = window\.setInterval\(paint, 1000\);/);
  assert.match(body, /finally \{\s*window\.clearInterval\(ticker\);/);
  assert.match(body, /step\(`אוספים את השאלות שנבחרו \(\$\{selection\.length\}\)…`/);
  assert.match(body, /const image = await loadWordFigure\(figure\);\s*figuresReady \+= 1;/);
  assert.match(body, /await createTeacherDocx\(\{ questions, [^\n]*\.\.\.options \}, loadFigure\);/);
  // A final or error message replaces the progress view entirely.
  assert.match(body, /progress = null;\s*messages\.forEach\(\(el\) => \{\s*el\.classList\.remove\('word-working'\);/);
});

test('the page styles the progress view, marks the busy button and respects reduced motion', () => {
  assert.match(wizard, /\.text-btn\[data-word-download\]\[aria-busy="true"\]\{cursor:progress;opacity:\.6\}/);
  assert.match(wizard, /\[data-word-status\]\.word-working\{display:block;/);
  assert.match(wizard, /\.word-progress-bar\{[^}]*animation:word-progress-shine/);
  assert.match(wizard, /@media\(prefers-reduced-motion:reduce\)\{\.word-progress-bar\{animation:none\}/);
});
