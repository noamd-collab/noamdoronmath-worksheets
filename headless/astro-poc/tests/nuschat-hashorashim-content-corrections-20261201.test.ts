import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { parseHTML } from 'linkedom';

const source = readFileSync(new URL('../src/games/specs/nuschat-hashorashim.js', import.meta.url), 'utf8');
function load() {
  let spec: any;
  vm.runInNewContext(source, { window: { NoamGame: {
    m: (text: string) => {
      assert.doesNotMatch(text, /[\u0590-\u05ff]/, 'Hebrew must stay outside math isolation');
      return `<bdi dir="ltr">${text}</bdi>`;
    },
    palette: { ink: '#123', main: '#234', dark: '#345', soft: '#def', line: '#abc', good: '#080', goodSoft: '#efe', warm: '#a60', warmSoft: '#ffc' },
    shuffle: (a: any[]) => a.slice(), boot: (value: any) => { spec = value; }
  } } }, { timeout: 2000 });
  assert.ok(spec);
  return spec;
}
function scene() {
  const spec = load();
  const { document, window } = parseHTML('<html><body><div id="drawing"></div><div id="extra"></div></body></html>');
  const drawing = document.querySelector('#drawing')!;
  const box = document.querySelector('#extra')!;
  let note = '', solved = 0;
  let calculate: () => void = () => { throw new Error('missing calculation button'); };
  spec.steps[5].setup({
    draw: (html: string) => { drawing.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">${html}</svg>`; },
    extra: (html: string) => { box.innerHTML = html; return box; },
    register() {}, sfx() {}, burst() {},
    note: (html: string) => { note = html; },
    solved: () => { solved++; },
    button: (_label: string, callback: () => void) => { calculate = callback; }
  });
  const click = (slot: number, value: number) => {
    const button = box.querySelector(`[data-slot="${slot}"][data-val="${value}"]`)!;
    assert.ok(button);
    button.dispatchEvent(new window.Event('click'));
  };
  const textAt = (x: number, y: number) => drawing.querySelector(`text[x="${x}"][y="${y}"]`)?.textContent;
  return { drawing, box, click, textAt, calculate: () => calculate(), note: () => note, solved: () => solved };
}

test('finding 1: filled square-root value is 5 without another radical, and both computed branches solve the equation', () => {
  const s = scene();
  s.calculate();
  assert.equal(s.solved(), 0, 'cannot finish before filling slots');
  assert.equal(s.textAt(255, 142), '?');
  s.click(1, 25);
  assert.equal(s.textAt(255, 142), '?', 'the discriminant itself is rejected');
  assert.match(s.note(), /השורש/);
  s.click(0, 7); s.click(1, 5); s.click(2, 4);
  const numeratorA = Number(s.textAt(151, 142));
  const sqrtDiscriminant = Number(s.textAt(255, 142));
  const denominator = Number(s.textAt(204, 200));
  assert.equal(numeratorA, 7);
  assert.equal(sqrtDiscriminant, Math.sqrt((-7) ** 2 - 4 * 2 * 3));
  assert.equal(denominator, 2 * 2);
  assert.equal(s.textAt(190, 143), '±');
  assert.equal(s.drawing.querySelectorAll('path').length, 0, 'no radical path may wrap the already evaluated square root');
  assert.ok([...s.drawing.querySelectorAll('line')].some((line: any) => line.getAttribute('x1') === '118' && line.getAttribute('x2') === '290' && line.getAttribute('y1') === '164'), 'horizontal fraction bar retained');
  const roots = [1, -1].map(sign => (numeratorA + sign * sqrtDiscriminant) / denominator);
  assert.deepEqual(roots, [3, 0.5]);
  roots.forEach(x => assert.equal(2 * x * x - 7 * x + 3, 0));
  assert.equal(s.solved(), 0);
  s.calculate();
  assert.equal(s.solved(), 1);
  assert.equal(s.textAt(262, 268), String(roots[0]));
  assert.equal(Number(s.textAt(272, 316)) / Number(s.textAt(272, 343)), roots[1]);
  s.calculate();
  assert.equal(s.solved(), 1, 'completion remains idempotent');
});

test('finding 2: distractor feedback agrees with actual substitution x=1', () => {
  const feedback = load().steps[2].opts[2].f;
  const { document } = parseHTML(`<html><body>${feedback}</body></html>`);
  const expression = [...document.querySelectorAll('bdi')].map(el => el.textContent).find(text => text.includes('≠'))!;
  assert.ok(expression, 'feedback shows the full substitution, including nonzero result');
  const [lhs, rhs] = expression.split(' = ');
  const [result, zero] = rhs.split(' ≠ ').map(Number);
  const x = 1;
  assert.equal(lhs, `${x * x} − ${5 * x} + 6`);
  assert.equal(result, x * x - 5 * x + 6);
  assert.equal(result, 2);
  assert.equal(zero, 0);
  assert.notEqual(result, zero);
});

test('finding 3: clicking 3 for minus b teaches additive opposite, not reciprocal', () => {
  const s = scene();
  s.click(0, 3);
  assert.match(s.note(), /המספר הנגדי/);
  assert.doesNotMatch(s.note(), /ההופכי/);
  assert.equal(s.textAt(151, 142), '?');
  s.click(0, 7);
  const opposite = Number(s.textAt(151, 142));
  assert.equal(-7 + opposite, 0);
  assert.notEqual(-7 * opposite, 1);
  assert.ok([...s.box.querySelectorAll('[data-slot="0"]')].every((b: any) => b.disabled));
});

test('preserves nine steps, four quizzes, four skills and native 44px answer buttons', () => {
  const spec = load();
  assert.equal(spec.steps.length, 9);
  assert.equal(spec.steps.filter((s: any) => s.mode === 'quiz').length, 4);
  assert.equal(spec.skills.length, 4);
  const s = scene();
  for (const b of s.box.querySelectorAll('button')) {
    assert.equal(b.getAttribute('type'), 'button');
    assert.match(b.getAttribute('style')!, /min-height:44px/);
    assert.match(b.getAttribute('style')!, /min-width:44px/);
  }
});
