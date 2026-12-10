import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { parseHTML } from 'linkedom';

const source = readFileSync(new URL('../src/games/specs/mishpachat-hamerubaim.js', import.meta.url), 'utf8');
let spec: any;
vm.runInNewContext(source, { window: { NoamGame: {
  m: (text: string) => { assert.doesNotMatch(String(text), /[\u0590-\u05ff]/); return `\u2066${text}\u2069`; },
  palette: { ink: '#123', soft: '#eef', main: '#24f', dark: '#126', warmSoft: '#ffa', line: '#aaa', good: '#070' },
  boot: (value: any) => { spec = value; }
} } }, { timeout: 5000 });

type Point = { x: number; y: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const vector = (a: Point, b: Point) => ({ x: b.x - a.x, y: b.y - a.y });
const cross = (a: Point, b: Point) => a.x * b.y - a.y * b.x;
const close = (a: number, b: number, label = '') => assert.ok(Math.abs(a - b) < 1e-7, `${label}: ${a} != ${b}`);
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
function scene(index: number) {
  const { document, window } = parseHTML('<html><body><svg id="drawing"></svg><div id="extra"></div></body></html>');
  const drags = new Map<string, any>();
  let solved = 0, note = '';
  const el = (id: string) => { const node = document.getElementById(id); assert.ok(node, id); return node; };
  const ctx = {
    draw: (html: string) => { el('drawing').innerHTML = html; },
    extra: (html: string) => { el('extra').innerHTML = html; return el('extra'); },
    el, register: () => {}, caption: () => {}, sfx: () => {},
    note: (text: string) => { note = text; }, solved: () => { solved++; },
    drag: (node: any, handlers: any) => { drags.set(node.id, handlers); }
  };
  spec.steps[index].setup(ctx);
  return {
    el, document, drags, ctx,
    solved: () => solved, note: () => note,
    click(id: string, times = 1) { for (let i = 0; i < times; i++) { const node = el(id); assert.ok(!node.hasAttribute('disabled'), `${id} disabled`); node.dispatchEvent(new window.Event('click')); } },
    key(id: string, key: string) { const event = new window.Event('keydown', { cancelable: true }); Object.defineProperty(event, 'key', { value: key }); el(id).dispatchEvent(event); assert.ok(event.defaultPrevented); },
    polygon(id: string): Point[] { return el(id).getAttribute('points')!.split(' ').map(pair => { const [x, y] = pair.split(',').map(Number); return { x, y }; }); }
  };
}
function verifyParallelogram(p: Point[]) {
  const [a, b, c, d] = p;
  close(cross(vector(a, b), vector(d, c)), 0, 'AB parallel CD');
  close(cross(vector(a, d), vector(b, c)), 0, 'AD parallel BC');
  close(distance(a, b), distance(c, d), 'opposite sides');
  close(distance(b, c), distance(d, a), 'opposite sides');
  close(midpoint(a, c).x, midpoint(b, d).x, 'diagonal midpoints x');
  close(midpoint(a, c).y, midpoint(b, d).y, 'diagonal midpoints y');
}
function verifyGeneral(p: Point[]) {
  verifyParallelogram(p);
  const [a, b, c, d] = p, u = vector(a, b), v = vector(a, d);
  assert.ok(Math.abs(u.x * v.x + u.y * v.y) > 1e-4, 'not a rectangle');
  assert.ok(Math.abs(distance(a, b) - distance(b, c)) > 1e-4, 'not a rhombus');
}

test('היקף ההתאמה: תשעה שלבים, שלוש סצנות, ארבע שאלות וארבע מיומנויות; רשות נפרדת', () => {
  assert.equal(spec.slug, 'mishpachat-hamerubaim');
  assert.equal(spec.steps.length, 9);
  assert.equal(spec.steps.filter((s: any) => s.mode === 'scene').length, 3);
  assert.equal(spec.steps.filter((s: any) => s.mode === 'quiz').length, 4);
  assert.equal(spec.skills.length, 4);
  assert.match(spec.bonus.label, /רשות/);
  for (const index of [1, 3, 5]) {
    assert.match(spec.steps[index].sub, /כפתורים/);
    assert.match(spec.steps[index].sub, /חיצים/);
  }
  assert.doesNotMatch(JSON.stringify(spec.steps), /\d\s*\/\s*\d/);
  assert.doesNotMatch(source, /requestAnimationFrame|setTimeout|setInterval/);
});

test('הגדרה: זוג מקביל אחד ונימוק נכון לפני הבנייה אינם פותרים; הכפתורים בונים מקבילית כללית', () => {
  const s = scene(1);
  s.click('onePair'); s.click('bothPairs'); assert.equal(s.solved(), 0);
  const initial = s.polygon('definitionQuad');
  close(cross(vector(initial[0], initial[1]), vector(initial[3], initial[2])), 0);
  assert.notEqual(cross(vector(initial[0], initial[3]), vector(initial[1], initial[2])), 0);
  s.click('topPlus', 2); verifyGeneral(s.polygon('definitionQuad'));
  s.click('onePair'); assert.equal(s.solved(), 0);
  s.click('bothPairs'); assert.equal(s.solved(), 1);
  s.click('topMinus'); s.click('bothPairs'); assert.equal(s.solved(), 1, 'current state must be checked');
});

test('הגדרה: גרירה וחיצים שקולים לכפתורים והמקבילות נובעת מקואורדינטות', () => {
  const s = scene(1);
  for (let length = 120; length <= 240; length += 20) {
    s.drags.get('definitionHandle').move(105 + length, 90);
    const p = s.polygon('definitionQuad');
    close(distance(p[0], p[1]), 200);
    close(distance(p[3], p[2]), length);
    const secondPair = cross(vector(p[0], p[3]), vector(p[1], p[2]));
    assert.equal(Math.abs(secondPair) < 1e-7, length === 200);
  }
  s.drags.get('definitionHandle').move(265, 90);
  s.key('definitionHandle', 'ArrowRight'); s.key('definitionHandle', 'ArrowUp');
  verifyGeneral(s.polygon('definitionQuad')); s.click('bothPairs'); assert.equal(s.solved(), 1);
});

test('זוויות וצלעות: מסלול הכפתורים מסתיים במקבילית לא מיוחדת והיקף עשרים', () => {
  const s = scene(3);
  assert.equal(s.solved(), 0);
  s.click('aPlus', 2); s.click('bMinus'); s.click('alphaMinus', 2);
  assert.equal(s.solved(), 1); verifyGeneral(s.polygon('para'));
  assert.match(s.document.querySelector('[data-perimeter]')!.textContent, /P = 2\(6 \+ 4\) = 20/);
  assert.equal([0, 1, 2, 3].map(i => s.el('angleL' + i).textContent).join(','), '60°,120°,60°,120°');
  const p = s.polygon('para'); close(distance(p[0], p[1]) / distance(p[1], p[2]), 6 / 4);
});

test('גיאומטריית הזוויות והצלעות נשמרת בחיצים ובגרירה לאורך טווח הזוויות', () => {
  const s = scene(3);
  s.click('aPlus', 2); s.key('angleHandle', 'ArrowLeft');
  for (let angle = 30; angle <= 150; angle += 15) {
    s.key('angleHandle', 'Home');
    for (let i = 30; i < angle; i += 15) s.key('angleHandle', 'ArrowUp');
    const p = s.polygon('para'); verifyParallelogram(p);
    const u = vector(p[0], p[1]), v = vector(p[0], p[3]);
    const actual = Math.acos((u.x * v.x + u.y * v.y) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y))) * 180 / Math.PI;
    close(actual, angle); close(distance(p[0], p[1]) / distance(p[1], p[2]), 6 / 4);
    const labels = [0, 1, 2, 3].map(i => Number(s.el('angleL' + i).textContent.replace('°', '')));
    assert.equal(labels.reduce((a, b) => a + b, 0), 360); assert.equal(labels[0] + labels[1], 180);
    // Drawing resizes to fit; recover its current scale for a deterministic drag to b=4, alpha=60.
    const scale = distance(p[0], p[1]) / 6;
    const drag = s.drags.get('angleHandle'); drag.start();
    drag.move(p[0].x + 4 * scale * Math.cos(Math.PI / 3), p[0].y - 4 * scale * Math.sin(Math.PI / 3));
    verifyGeneral(s.polygon('para')); assert.equal(s.el('angleL0').textContent, '60°');
  }
});

test('אלכסונים: חצייה של אחד בלבד או נימוק שגוי אינם פותרים; חצייה הדדית והוכחה כן', () => {
  const s = scene(5);
  s.click('proveSAS'); assert.equal(s.solved(), 0);
  s.click('chooseC'); s.click('distancePlus'); s.click('proveSAS'); assert.equal(s.solved(), 0);
  s.click('chooseD'); s.click('distancePlus');
  s.click('proveEqual'); assert.equal(s.solved(), 0);
  const p = s.polygon('quad'); verifyGeneral(p);
  s.click('proveSAS'); assert.equal(s.solved(), 1);
  assert.match(s.note(), /שני זוגות צלעות נגדיות שוות/);
  s.key('hD', 'ArrowDown'); s.click('proveSAS'); assert.equal(s.solved(), 1, 'no stale proof');
});

test('הוכחת החפיפה: אלכסונים בחיצים ובגרירה יוצרים שני זוגות משולשים תואמים, ללא דרישת שוויון או מאונכות', () => {
  const s = scene(5);
  s.key('hC', 'ArrowRight');
  const ray = Math.PI / 3;
  s.drags.get('hD').move(201 - 2 * 25 * Math.cos(ray), 175 + 2 * 25 * Math.sin(ray));
  const [a, b, c, d] = s.polygon('quad'), o = { x: 201, y: 175 };
  verifyGeneral([a, b, c, d]);
  close(distance(a, o), distance(c, o)); close(distance(b, o), distance(d, o));
  // Correspondence AOB <-> COD and AOD <-> COB, including the resulting opposite sides.
  close(distance(a, b), distance(c, d)); close(distance(a, d), distance(c, b));
  close(Math.abs(cross(vector(o, a), vector(o, b))) / 2, Math.abs(cross(vector(o, c), vector(o, d))) / 2);
  assert.notEqual(distance(a, c), distance(b, d));
  const diagonalAC = vector(a, c), diagonalBD = vector(b, d);
  assert.ok(Math.abs(diagonalAC.x * diagonalBD.x + diagonalAC.y * diagonalBD.y) > 1e-7, 'diagonals are not perpendicular');
  s.click('proveSAS'); assert.equal(s.solved(), 1);
  for (const theta of [30, 45, 60, 75, 90]) {
    while (Number(s.document.querySelector('[data-value="theta"]')!.textContent.replace('°', '')) > theta) s.click('thetaMinus');
    while (Number(s.document.querySelector('[data-value="theta"]')!.textContent.replace('°', '')) < theta) s.click('thetaPlus');
    verifyParallelogram(s.polygon('quad'));
  }
});

test('תנאי מספיק ומסיחים: דוגמה נגדית מחושבת לזוג צלעות שוות בלבד; ארבע תשובות חובה נכונות', () => {
  const trapezoid = [{ x: 0, y: 0 }, { x: 8, y: 0 }, { x: 6, y: 3 }, { x: 2, y: 3 }];
  close(distance(trapezoid[0], trapezoid[3]), distance(trapezoid[1], trapezoid[2]));
  assert.notEqual(cross(vector(trapezoid[0], trapezoid[3]), vector(trapezoid[1], trapezoid[2])), 0);
  const quizzes = [2, 4, 6, 7].map(index => spec.steps[index]);
  for (const quiz of quizzes) assert.equal(quiz.opts.filter((o: any) => o.c).length, 1);
  assert.match(quizzes[0].opts.find((o: any) => o.c).t, /שני זוגות/);
  const correctAngles = quizzes[1].opts.find((o: any) => o.c).t.match(/\d+/g).map(Number);
  assert.equal(correctAngles.join(','), [180 - 70, 70, 180 - 70].join(','));
  assert.equal(Number(quizzes[2].opts.find((o: any) => o.c).t.replace(/[\u2066\u2069]/g, '')), 2 * (7 + 4));
  assert.match(quizzes[3].opts.find((o: any) => o.c).t, /צלע־זווית־צלע/);
});

test('נגישות מבנית: לכל גרירה ידית ממוקדת וכפתורים בגודל מפורש; פוקוס קיים במנוע ללא שינוי', () => {
  for (const index of [1, 3, 5]) {
    const s = scene(index);
    for (const id of s.drags.keys()) { assert.equal(s.el(id).getAttribute('tabindex'), '0'); assert.ok(s.el(id).getAttribute('aria-label')); }
    for (const button of s.document.querySelectorAll('button')) {
      assert.match(button.getAttribute('style') || '', /min-width:44px/);
      assert.match(button.getAttribute('style') || '', /min-height:44px/);
    }
  }
  const css = readFileSync(new URL('../src/games/engine/engine.css', import.meta.url), 'utf8');
  assert.match(css, /button:focus-visible/); assert.match(css, /svg \[tabindex\]:focus-visible/);
});
