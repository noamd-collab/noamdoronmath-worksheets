import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { parseHTML } from 'linkedom';

const source = readFileSync(new URL('../src/games/specs/bonim-minsara.js', import.meta.url), 'utf8');
function load() {
  let spec: any;
  vm.runInNewContext(source, { window: { NoamGame: {
    m(value: unknown) {
      assert.doesNotMatch(String(value), /[\u0590-\u05ff]/, 'אין עברית בתוך בידוד מתמטי');
      return '<bdi dir="ltr">' + value + '</bdi>';
    },
    palette: { ink: '#123', dark: '#234', line: '#345', soft: '#456', warmSoft: '#567', goodSoft: '#678' },
    boot(value: any) { spec = value; }
  } } }, { timeout: 1000 });
  return spec;
}
function scene(step: number) {
  const spec = load();
  const { document, window } = parseHTML('<html><body><svg id="drawing"></svg><div id="extra"></div><div id="buttons"></div></body></html>');
  const state = { solved: 0, note: '', caption: '' };
  const drags = new Map<string, any>();
  const el = (id: string): any => {
    const node = document.getElementById(id);
    assert.ok(node, 'נדרש רכיב ' + id);
    return node;
  };
  const ctx = {
    el, draw(html: string) { el('drawing').innerHTML = html; },
    extra(html: string) { el('extra').innerHTML = html; return el('extra'); },
    register() {},
    drag(node: any, callbacks: any) { drags.set(node.id, callbacks); },
    button(label: string, callback: () => void, options: any) {
      const button = document.createElement('button');
      button.id = options.id; button.textContent = label;
      button.addEventListener('click', callback); el('buttons').appendChild(button);
      return button;
    },
    caption(value: string) { state.caption = value; },
    note(value: string) { state.note = value; },
    solved() { state.solved++; }, sfx() {}
  };
  spec.steps[step].setup(ctx);
  function key(id: string, value: string) {
    const event = new window.Event('keydown', { cancelable: true });
    Object.defineProperty(event, 'key', { value });
    el(id).dispatchEvent(event);
    assert.equal(event.defaultPrevented, true);
  }
  const click = (id: string) => el(id).click();
  const text = (selector: string) => document.querySelector(selector)!.textContent;
  return { spec, document, el, key, click, text, state, drags };
}
const halfText = (value: number) => value % 2 ? value + ' ÷ 2' : String(value / 2);

test('ממצא 1: חצי התיבה מוגבל לבנייה המוצגת; גובה המשולש נבדל מגובה המנסרה', () => {
  const spec = load();
  const tip = spec.steps[3].tip;
  assert.doesNotMatch(tip, /כל מנסרה משולשת היא חצי/);
  assert.match(tip, /המנסרה הישרה שבנינו.*משולש ישר־זווית.*חצי מהתיבה הזאת/);
  assert.match(tip, /בבסיס משולש כללי.*צלע בגובה המאונך לה.*מחלקים בשתיים/);
  assert.match(tip, /לא כופלים שתי צלעות שרירותיות/);
  assert.match(tip, /גובה המנסרה.*המרחק המאונך בין מישורי הבסיסים.*ולא גובה המשולש/);
  // Run the actual scene over all 175 allowed combinations, not copied source formulas alone.
  for (let p = 2; p <= 6; p++) for (let q = 2; q <= 6; q++) for (let H = 2; H <= 8; H++) {
    const s = scene(3);
    for (let n = 2; n < p; n++) s.click('cutpPlus');
    for (let n = 3; n < q; n++) s.click('cutqPlus');
    if (q === 2) s.click('cutqMinus');
    s.key('cutHandle', 'Home');
    for (let n = 2; n < H; n++) s.key('cutHandle', 'ArrowUp');
    assert.equal(s.text('[data-base]'), `S = ${p} · ${q} ÷ 2 = ${halfText(p * q)}`);
    const base = p * q % 2 ? '(' + halfText(p * q) + ')' : String(p * q / 2);
    assert.equal(s.text('[data-volume]'), `V = S · H = ${base} · ${H} = ${halfText(p * q * H)}`);
    assert.equal(s.state.solved, 0, 'אין הצלחה לפני חציית התיבה');
    s.click('cutBtn');
    assert.equal(s.state.solved, p * q * H === 60 ? 1 : 0);
  }
});

test('ממצא 2: שני המשולשים מתאימים לרצועת 3,4,5 ושומרים על שטח בכל גובה', () => {
  const s = scene(5);
  s.click('unfoldBtn');
  s.key('netHandle', 'Home');
  const distance = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const area = (points: number[][]) => Math.abs(points.reduce((sum, p, i) => {
    const q = points[(i + 1) % points.length];
    return sum + p[0] * q[1] - q[0] * p[1];
  }, 0)) / 2;
  for (let H = 2; H <= 9; H++) {
    if (H > 2) s.key('netHandle', 'ArrowUp');
    const rectangles = [0, 1, 2].map(i => s.el('netFace' + i).querySelectorAll('rect')[1]);
    const widths = rectangles.map(r => Number(r.getAttribute('width')));
    assert.deepEqual(widths, [60, 80, 100]);
    let x = 48;
    rectangles.forEach((r, i) => {
      assert.equal(Number(r.getAttribute('x')), x);
      assert.equal(Number(r.getAttribute('height')), H * 20);
      x += widths[i];
    });
    const triangles = [3, 4].map(i => s.el('netFace' + i).querySelector('polygon').getAttribute('points')
      .split(' ').map((pair: string) => pair.split(',').map(Number)));
    triangles.forEach((points: number[][], i: number) => {
      const [A, B, C] = points;
      const y = 94 + (i === 0 ? 0 : H * 20);
      assert.deepEqual(A, [48, y]); assert.deepEqual(B, [108, y]);
      assert.equal(C[0], B[0], 'צלע 4 יוצאת מקצה B הסמוך למלבן 4');
      assert.equal(C[1], y + (i === 0 ? -80 : 80));
      assert.equal(distance(A, B), widths[0]);
      assert.equal(distance(B, C), widths[1]);
      assert.equal(distance(C, A), widths[2], 'צלע 5 נסגרת עם המלבן האחרון');
      assert.equal(area(points) / 400, 6);
      assert.equal((B[0] - A[0]) * (C[0] - B[0]) + (B[1] - A[1]) * (C[1] - B[1]), 0);
      const label = s.el('netFace' + (i + 3)).querySelector('text');
      const P = [Number(label.getAttribute('x')), Number(label.getAttribute('y'))];
      assert.equal(area([A, B, P]) + area([B, C, P]) + area([C, A, P]), area(points), 'התווית בתוך המשולש המשוקף');
    });
    const totalArea = widths.reduce((sum, w) => sum + w * H * 20, 0) + triangles.reduce((sum, t) => sum + area(t), 0);
    assert.equal(totalArea / 400, 12 * H + 12);
    for (let i = 0; i < 5; i++) s.key('netFace' + i, 'Enter');
    assert.equal(s.text('[data-counted]'), String(totalArea / 400));
    assert.equal(s.text('[data-total]'), `12 · ${H} + 12 = ${12 * H + 12}`);
    assert.equal(s.state.solved, H >= 5 ? 1 : 0);
    for (let i = 0; i < 5; i++) s.click('face' + i);
    assert.equal(s.text('[data-counted]'), '0');
  }
});

test('נשמרים תשעה שלבים, ארבעה שאלונים וארבע מיומנויות ובקרות גובה', () => {
  const spec = load();
  assert.equal(spec.steps.length, 9);
  assert.equal(spec.steps.filter((s: any) => s.mode === 'quiz').length, 4);
  assert.equal(spec.skills.length, 4);
  for (const [step, prefix, handle, initial] of [[1, 'layers', 'layersHandle', 2], [3, 'cut', 'cutHandle', 5], [5, 'net', 'netHandle', 4]] as const) {
    const s = scene(step);
    s.click(prefix + 'HPlus'); assert.equal(s.el(handle).getAttribute('aria-valuenow'), String(initial + 1));
    s.key(handle, 'ArrowDown'); assert.equal(s.el(handle).getAttribute('aria-valuenow'), String(initial));
    s.drags.get(handle).start(0, 100); s.drags.get(handle).move(0, 80);
    assert.equal(s.el(handle).getAttribute('aria-valuenow'), String(initial + 1));
    assert.match(spec.steps[step].sub, /כפתורים/); assert.match(spec.steps[step].sub, /חיצים/);
  }
});
