import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { parseHTML } from 'linkedom';

const source = readFileSync(new URL('../src/public-lesson/lesson.html', import.meta.url), 'utf8');
const inline = [...source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
  .filter((m) => !/\bsrc\s*=/.test(m[1])).map((m) => m[2]);
const plain = (s: string) => s.replace(/[\u2066\u2069]/g, '');

// Executes the actual lesson in a VM with a DOM, not a browser. Disable boot,
// real timers/audio/animation/layout only; retain pick/paint/drag/key handlers.
function harness() {
  const { window, document } = parseHTML(source);
  const rect = (left = 0, top = 0, width = 402, height = 322) =>
    ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top });
  window.Element.prototype.getBoundingClientRect = function () {
    if (this.hasAttribute('data-term-slot')) {
      const i = ['a2', 'ab2', 'ab1', 'b2'].indexOf(this.getAttribute('data-term-slot'));
      return rect(100 + 100 * i, 500, 50, 50);
    }
    return rect();
  };
  let focused = '';
  window.Element.prototype.focus = function () { focused = this.id; };
  const context = vm.createContext({ window, document, console,
    setTimeout: () => 1, clearTimeout() {}, cancelAnimationFrame() {}, requestAnimationFrame: () => 1,
    performance: { now: () => 0 },
    matchMedia: () => ({ addEventListener() {} }),
    MutationObserver: class { observe() {} },
  });
  document.getAnimations = () => [];
  vm.runInContext(inline[1].replace('app.boot();', 'window.__steps = STEPS; window.__skills = SK;'), context);
  const app = window.__lesson;
  for (const name of ['afterPaint', 'fitMath', 'armNudge', 'sfx', 'burst', 'floatPts', 'an', 'place']) app[name] = () => {};
  app.say = (text: string) => { app.lastSaid = text; };
  app.later = () => 1;
  app.buildSquare();
  const steps = window.__steps;
  function step(idx: number, split = 150, full = false) {
    app.goStep(idx);
    app.setState({ split, ...(full ? { demo: 'full', demoJoined: true } : {}) });
  }
  function event(el: any, type: string, props = {}) {
    const ev = new window.Event(type, { bubbles: true, cancelable: true });
    Object.assign(ev, props); el.dispatchEvent(ev);
  }
  function drag(id: string, slot: string) {
    event(document.getElementById('tile-' + id), 'pointerdown', { clientX: 20, clientY: 20 });
    const i = ['a2', 'ab2', 'ab1', 'b2'].indexOf(slot);
    event(window, 'pointermove', { clientX: 125 + 100 * i, clientY: 525 });
    event(window, 'pointerup', { clientX: 125 + 100 * i, clientY: 525 });
  }
  return { app, steps, document, window, step, event, drag, focused: () => focused };
}

test('inline JavaScript parses with node --check; original seven-step/three-skill lesson is preserved', () => {
  for (const js of inline) {
    const checked = spawnSync(process.execPath, ['--check', '--input-type=commonjs'], { input: js, encoding: 'utf8' });
    assert.equal(checked.status, 0, checked.stderr);
  }
  const h = harness();
  assert.equal(h.steps.length, 7);
  assert.equal(h.steps.filter((s: any) => s.mode === 'quiz').length, 3);
  assert.equal(h.window.__skills.length, 3);
  const mathArgs = [...source.matchAll(/\bm\(\s*(['"])(.*?)\1\s*\)/g)];
  assert.ok(mathArgs.length > 0);
  for (const [, , text] of mathArgs) assert.doesNotMatch(text, /[\u0590-\u05ff]/);
  assert.doesNotMatch(JSON.stringify(h.steps), /\d\s*\/\s*\d/);
  assert.match(source, /button:focus-visible\{outline:3px/);
  assert.match(source, /\.kb-btn\{min-width:56px;min-height:48px/);
});

test('finding 1: a=b and a=2 collisions explicitly ask for a general formula and explain exceptions', () => {
  const h = harness();
  const collisions = [
    { idx: 2, split: 125, wrong: 3, left: 5 ** 2, right: 5 ** 2, exception: 'a = b' },
    { idx: 2, split: 50, wrong: 1, left: 2 * 2, right: 2 ** 2, exception: 'a = 2' },
    { idx: 2, split: 50, wrong: 2, left: 2 + 2, right: 2 ** 2, exception: 'a = 2' },
    { idx: 3, split: 125, wrong: 2, left: 5 ** 2 + 5 ** 2, right: 2 * 5 * 5, exception: 'a = b' },
  ];
  for (const c of collisions) {
    assert.equal(c.left, c.right);
    h.step(c.idx, c.split);
    const subtitle = plain(h.document.getElementById('sub').textContent);
    assert.match(subtitle, /נוסחה נכונה לכל אורכי הצלעות החיוביים a,b/);
    h.app.pick(c.wrong);
    assert.equal(h.app.state.done, false);
    const feedback = plain(h.document.getElementById('fb').textContent);
    assert.ok(feedback.includes(c.exception));
    assert.match(feedback, /מספרית/);
    assert.match(feedback, /אינו נוסחה נכונה לכל a,b/);
    h.app.pick(0);
    assert.equal(h.app.state.done, true);
  }
});

test('finding 2: intro distinguishes positive lengths from the all-real identity, including zero and negatives', () => {
  const h = harness(); h.step(0);
  assert.match(h.document.getElementById('title').textContent, /בדרך כלל/);
  const subtitle = plain(h.document.getElementById('sub').textContent);
  assert.match(subtitle, /האורכים חיוביים/);
  assert.match(subtitle, /a = 0.*או b = 0/);
  assert.match(plain(h.steps[0].tip), /לכל a,b ממשיים/);
  assert.doesNotMatch(h.document.getElementById('heroEq').textContent, /≠/);
  for (const a of [-4, 0, 2, 5]) for (const b of [-3, 0, 5]) {
    assert.equal((a + b) ** 2, a * a + 2 * a * b + b * b);
    assert.equal((a + b) ** 2 === a * a + b * b, a === 0 || b === 0);
  }
});

test('finding 3: perimeter distractor targets one a-by-b rectangle, never the large square', () => {
  const h = harness(); h.step(3, 150);
  h.app.pick(3);
  assert.match(plain(h.app.state.fb.text), /היקף של מלבן אחד/);
  assert.equal(h.document.getElementById('perim').style.display, 'none');
  assert.equal(h.document.getElementById('fx-ab1').style.display, 'inline');
  assert.equal(h.document.getElementById('fx-ab2').style.display, 'none');
  const r = h.document.querySelector('#tile-ab1 rect');
  const w = +r.getAttribute('width') + 3, height = +r.getAttribute('height') + 3;
  assert.equal(2 * (w + height) / 25, 2 * (6 + 4));
  assert.notEqual(2 * (w + height) / 25, 4 * (6 + 4));
  h.step(4); h.app.pick(2);
  assert.match(plain(h.app.state.fb.text), /פעמיים אורך הצלע/);
  assert.equal(h.app.state.flash, null);
  assert.equal(h.document.getElementById('perim').style.display, 'none');
});

test('finding 4: actual drag events accept swapped rectangles and keep slot occupancy and source identity separate', () => {
  const h = harness(); h.step(4, 150, true);
  h.drag('ab1', 'ab2');
  assert.equal(h.app.state.placements.ab2, 'ab1');
  assert.equal(h.app.state.placements.ab1, undefined);
  assert.deepEqual(Array.from(h.app.state.revealed), ['ab1']);
  const occupied = h.document.querySelector('[data-term-slot="ab2"]');
  assert.equal(occupied.getAttribute('data-term-occupant'), 'ab1');
  assert.match(occupied.textContent, /ba24/);
  assert.ok(h.document.getElementById('tile-ab2').hasAttribute('tabindex'));
  assert.ok(!h.document.getElementById('tile-ab1').hasAttribute('tabindex'));
  h.drag('ab2', 'ab2'); // Already occupied by the other rectangle: reject without data loss.
  assert.equal(h.app.state.revealed.length, 1);
  h.drag('ab2', 'a2'); // Incompatible square: reject.
  assert.equal(h.app.state.revealed.length, 1);
  h.drag('ab2', 'ab1');
  assert.equal(h.app.state.placements.ab1, 'ab2');
  h.drag('a2', 'a2'); h.drag('b2', 'b2');
  assert.equal(h.app.state.revealed.length, 4);
  assert.equal(new Set(Object.values(h.app.state.placements)).size, 4);
  assert.equal(h.app.tapTile('ab1', 'ab1'), false);
  h.app.goStep(4);
  assert.deepEqual(Object.keys(h.app.state.placements), []);
  assert.equal(h.app.state.revealed.length, 0);
});

test('finding 4: on-screen buttons and keyboard use the same equivalent empty-slot placement', () => {
  const h = harness(); h.step(4, 125, true);
  h.document.querySelector('[data-tb="ab1"]').click();
  assert.equal(h.app.state.placements.ab2, 'ab1');
  h.event(h.document.getElementById('tile-ab2'), 'keydown', { key: 'ArrowRight' });
  assert.ok(h.focused());
  h.event(h.document.getElementById('tile-ab2'), 'keydown', { key: ' ' });
  assert.equal(h.app.state.placements.ab1, 'ab2');
  h.event(h.document.getElementById('tile-a2'), 'keydown', { key: 'Enter' });
  h.document.querySelector('[data-tb="b2"]').click();
  assert.equal(h.app.state.revealed.length, 4);
  assert.equal(h.app.tapTile('unknown'), false);
  h.app.pick(0);
  assert.equal(h.app.canNext(), true);
  assert.equal(h.app.report().total, 100);
});

test('finding 4: placement commits before animation finishes, also with motion disabled', () => {
  for (const stopped of [false, true]) {
    const h = harness();
    h.document.documentElement.classList.toggle('nd-motion-off', stopped);
    h.step(4, 150, true);
    let animations = 0;
    h.window.Element.prototype.animate = () => { animations++; return {}; };
    // No animation callback is invoked in this test.
    h.drag('ab1', 'ab2');
    assert.equal(h.app.state.placements.ab2, 'ab1');
    assert.equal(h.app.state.revealed.length, 1);
    assert.equal(animations, stopped ? 0 : 1);
    h.document.querySelector('[data-tb="ab2"]').click();
    assert.equal(h.app.state.placements.ab1, 'ab2');
    delete h.window.Element.prototype.animate;
  }
});

test('geometry: all allowed integer splits conserve area and the two exchangeable rectangles have reversed equal sides', () => {
  const h = harness();
  for (let a = 2; a <= 8; a++) {
    h.step(4, a * 25, true);
    const bounds = (id: string) => {
      const r = h.document.querySelector('#tile-' + id + ' rect');
      return { x: +r.getAttribute('x') - 1.5, y: +r.getAttribute('y') - 1.5,
        w: +r.getAttribute('width') + 3, h: +r.getAttribute('height') + 3 };
    };
    const r1 = bounds('ab1'), r2 = bounds('ab2'), a2 = bounds('a2'), b2 = bounds('b2');
    assert.equal(r1.w, r2.h); assert.equal(r1.h, r2.w);
    assert.equal(r1.x, a2.x + a2.w); assert.equal(r2.y, a2.y + a2.h);
    assert.equal(b2.x, r1.x); assert.equal(b2.y, r2.y);
    assert.equal([a2, r1, r2, b2].reduce((sum, r) => sum + r.w * r.h, 0), 250 ** 2);
    assert.equal(h.app.tapTile('ab1', 'ab2'), true);
    assert.equal(h.app.tapTile('ab2'), true);
    assert.equal(h.app.state.placements.ab1, 'ab2');
  }
});
