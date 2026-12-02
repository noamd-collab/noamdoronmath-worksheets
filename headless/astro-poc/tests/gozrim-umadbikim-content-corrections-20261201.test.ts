import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const { parseHTML } = require('linkedom');
const source = readFileSync(new URL('../src/games/specs/gozrim-umadbikim.js', import.meta.url), 'utf8');

function loadSpec() {
  let spec: any;
  vm.runInNewContext(source, { window: { NoamGame: {
    m(value: string) {
      assert.doesNotMatch(value, /[\u0590-\u05ff]/, 'אין עברית בתוך נוסחת LTR');
      return '\u2066' + value + '\u2069';
    },
    palette: { ink: '#123', dark: '#123', main: '#246', soft: '#def', line: '#abc', warm: '#c80', warmSoft: '#fea', good: '#080', goodSoft: '#afa' },
    boot(value: any) { spec = value; }
  } } }, { timeout: 5000 });
  return spec;
}

function scene() {
  const { document, window } = parseHTML('<html><body><svg id="drawing"></svg><div id="extra"></div></body></html>');
  const callbacks = new Map<string, () => void>();
  const drags = new Map<string, any>();
  let solved = 0;
  let note = '';
  const el = (id: string) => {
    const node = document.getElementById(id);
    assert.ok(node, id);
    return node;
  };
  loadSpec().steps[3].setup({
    draw(markup: string) { el('drawing').innerHTML = markup; },
    extra(markup: string) { el('extra').innerHTML = markup; return el('extra'); },
    el,
    register() {},
    caption() {},
    note(value: string) { note = value; },
    sfx() {},
    solved() { solved++; },
    button(_label: string, callback: () => void, options: any) { callbacks.set(options.id, callback); },
    drag(node: any, handlers: any) { drags.set(node.id, handlers); }
  });
  const click = (id: string) => el(id).dispatchEvent(new window.Event('click'));
  const key = (id: string, value: string) => {
    const event = new window.Event('keydown', { cancelable: true });
    Object.defineProperty(event, 'key', { value });
    el(id).dispatchEvent(event);
    assert.equal(event.defaultPrevented, true);
  };
  const set = (name: string, target: number) => {
    let current = Number(el('extra').querySelector('[data-value="' + name + '"]').textContent);
    while (current !== target) {
      click('trap' + name + (current < target ? 'Plus' : 'Minus'));
      current += current < target ? 1 : -1;
    }
  };
  return { el, click, key, set, drags, join: () => callbacks.get('trapJoin')!(), solved: () => solved, note: () => note };
}

type Point = [number, number];
function points(node: any): Point[] {
  return node.getAttribute('points').trim().split(/\s+/).map((pair: string) => pair.split(',').map(Number));
}
function area(p: Point[]) {
  return Math.abs(p.reduce((sum, point, i) => {
    const next = p[(i + 1) % p.length];
    return sum + point[0] * next[1] - next[0] * point[1];
  }, 0)) / 2;
}

test('הממצא היחיד: כינויי עליון ותחתון תואמים לצלעות בכל 360 מצבי הבקרות', () => {
  const s = scene();
  for (const name of ['a', 'b']) {
    for (const suffix of ['Minus', 'Plus']) {
      assert.match(s.el('trap' + name + suffix).getAttribute('aria-label'), name === 'a' ? /הבסיס העליון/ : /הבסיס התחתון/);
    }
  }
  assert.match(s.el('trapAHandle').getAttribute('aria-label'), /חצים משנים את הבסיס העליון/);
  assert.doesNotMatch(s.el('extra').outerHTML + s.el('trapAHandle').outerHTML, /הבסיס הקצר|הבסיס הארוך/);
  for (let a = 1; a <= 8; a++) for (let b = 2; b <= 10; b++) for (let h = 2; h <= 6; h++) {
    s.set('a', a); s.set('b', b); s.set('h', h);
    const original = points(s.el('trapOriginal'));
    const copy = points(s.el('trapCopy'));
    assert.equal(original[2][0] - original[3][0], a * 17, 'a הוא הבסיס העליון');
    assert.equal(original[1][0] - original[0][0], b * 17, 'b הוא הבסיס התחתון');
    assert.equal(original[0][1] - original[3][1], h * 17);
    assert.equal(area(original), (a + b) * h * 17 * 17 / 2);
    assert.equal(area(copy), area(original), 'עותק שווה שטח');
    // חצי סיבוב סביב אמצע הצלע המשותפת: כל קודקוד מופיע בעותק.
    const sumX = original[1][0] + original[2][0];
    const sumY = original[1][1] + original[2][1];
    for (const [x, y] of original) assert.ok(copy.some(([u, v]) => u === sumX - x && v === sumY - y));
    assert.deepEqual(copy[0], original[1]);
    assert.deepEqual(copy[3], original[2]);
    assert.equal(s.el('trapA').textContent, 'a = ' + a);
    assert.equal(s.el('trapB').textContent, 'b = ' + b);
  }
});

test('פתרון a=8,b=2,h=4 מתקבל בכפתורים גם כשהעליון ארוך יותר', () => {
  const s = scene();
  s.set('a', 8); s.set('b', 2); s.set('h', 4);
  assert.equal(s.solved(), 0);
  s.join();
  assert.equal(s.solved(), 1);
  assert.equal(s.el('trapCopy').getAttribute('opacity'), '1');
  assert.match(s.el('extra').querySelector('[data-single]').textContent, /40 ÷ 2 = 20/);
  assert.match(s.note(), /כל טרפז הוא חצי/);
  s.join();
  assert.equal(s.solved(), 1, 'השלמה אינה נספרת פעמיים');
});

test('המקלדת והגרירה עדיין מאפשרות בסיס עליון ארוך ופתרון תקין', () => {
  for (const route of ['keyboard', 'drag']) {
    const s = scene();
    s.set('b', 2);
    if (route === 'keyboard') {
      s.key('trapAHandle', 'End');
      s.key('trapHHandle', 'ArrowUp');
      s.key('trapHHandle', 'ArrowUp');
    } else {
      s.drags.get('trapAHandle').move(35 + 17 * 9);
      s.drags.get('trapHHandle').move(52, 215 - 17 * 4);
    }
    s.join();
    assert.equal(s.solved(), 1, route);
    assert.equal(s.el('trapAHandle').getAttribute('aria-valuenow'), '8');
    assert.equal(s.el('trapHHandle').getAttribute('aria-valuenow'), '4');
  }
});

test('נשמרים תשעה שלבים, ארבעה חידונים, ארבע מיומנויות והנחיות לכל דרכי ההפעלה', () => {
  const spec = loadSpec();
  assert.equal(spec.steps.length, 9);
  assert.equal(spec.steps.filter((step: any) => step.mode === 'quiz').length, 4);
  assert.equal(spec.skills.length, 4);
  for (const step of spec.steps.filter((step: any) => step.mode === 'scene')) {
    assert.match(step.sub, /גרירה/);
    assert.match(step.sub, /כפתורים/);
    assert.match(step.sub, /חיצים/);
  }
});
