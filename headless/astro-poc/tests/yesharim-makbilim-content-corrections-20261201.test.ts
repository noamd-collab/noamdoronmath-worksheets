import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { parseHTML } from 'linkedom';

const source = readFileSync(new URL('../src/games/specs/yesharim-makbilim.js', import.meta.url), 'utf8');

function load() {
  let spec: any;
  const mathCalls: string[] = [];
  vm.runInNewContext(source, { window: { NoamGame: {
    m: (v: string) => { mathCalls.push(String(v)); return `\u2066${v}\u2069`; },
    palette: { ink: '#123', main: '#456', dark: '#234', line: '#aaa', good: '#080' },
    boot: (v: any) => { spec = v; },
  } } }, { timeout: 1000 });
  return { spec, mathCalls };
}

function scene(index: number) {
  const { spec, mathCalls } = load();
  const { document, window } = parseHTML('<html><body><svg id="pic"></svg><div id="extra"></div><div id="actions"></div></body></html>');
  const notes: string[] = [];
  const drags = new Map<string, any>();
  let solved = 0;
  const el = (id: string) => document.getElementById(id)!;
  const ctx = {
    el,
    draw: (html: string) => { el('pic').innerHTML = html; },
    extra: (html: string) => { el('extra').innerHTML = html; return el('extra'); },
    register() {}, sfx() {}, burst() {},
    solved: () => { solved++; },
    note: (text: string) => notes.push(text),
    drag: (target: any, options: any) => drags.set(target.id, options),
    button: (text: string, fn: any, options: any) => {
      const b = document.createElement('button'); b.id = options.id; b.textContent = text;
      b.addEventListener('click', () => fn(b)); el('actions').append(b); return b;
    },
  };
  spec.steps[index].setup(ctx);
  const click = (selector: string, times = 1) => {
    const target = document.querySelector(selector);
    assert.ok(target, selector);
    for (let i = 0; i < times; i++) target.dispatchEvent(new window.Event('click'));
  };
  const key = (id: string, value: string, times = 1) => {
    for (let i = 0; i < times; i++) {
      const e = new window.Event('keydown', { cancelable: true });
      Object.defineProperty(e, 'key', { value }); el(id).dispatchEvent(e);
      assert.equal(e.defaultPrevented, true);
    }
  };
  const pick = (a: number, b: number) => { click(`[data-i="${a}"]`); click(`[data-i="${b}"]`); };
  const guess122 = () => { click('[data-g="10"]', 3); click('[data-g="1"]', 2); };
  return { spec, mathCalls, el, click, key, pick, guess122, drags,
    note: () => notes.at(-1)!, solved: () => solved,
    text: (selector: string) => document.querySelector(selector)!.textContent!,
  };
}

const plain = (s: string) => s.replace(/[\u2066\u2069]/g, '');

test('ממצא 1: משוב במצב 65° והטיה 12° מציג ערכים בפועל ותנאי מקבילות', () => {
  for (const [a, b, name, x, y] of [
    [1, 5, 'מתאימות', 65, 53], [3, 5, 'מתחלפות', 65, 53],
    [1, 8, 'חד־צדדיות', 65, 127], [1, 6, 'ללא שם מיוחד', 65, 127],
  ] as const) {
    const h = scene(5); h.click('#tiltBtn'); h.pick(a, b);
    const note = plain(h.note());
    assert.ok(note.includes(name)); assert.ok(note.includes('הישרים אינם מקבילים'));
    assert.ok(note.includes(`${x}°`)); assert.ok(note.includes(`${y}°`));
    assert.ok(note.includes('מובטחים כשהישרים מקבילים'));
    assert.equal(h.text(`[data-bv="${a}"]`), `${x}°`);
    assert.equal(h.text(`[data-bv="${b}"]`), `${y}°`);
  }
  for (const [a, b, expected] of [[1, 3, 'שוות תמיד'], [1, 2, 'סמוכות']] as const) {
    const h = scene(5); h.click('#tiltBtn'); h.pick(a, b); assert.ok(h.note().includes(expected));
  }
});

test('ממצא 2: חד־צדדיות ב־90° בין מקבילים עשויות להיות שוות', () => {
  const h = scene(5); h.pick(3, 6); h.key('hT', 'PageUp', 5);
  assert.equal(h.el('hT').getAttribute('aria-valuenow'), '90');
  assert.equal(h.text('[data-v="sum"]'), '90° + 90° = 180°');
  assert.ok(h.note().includes('במקרה שוות')); assert.ok(!h.note().includes('הזוג לא שווה'));
  // Re-select at 90° to exercise the pick branch independently.
  h.click('[data-i="6"]', 2); assert.ok(h.note().includes('במקרה שוות'));
  for (const value of [h.spec.steps[5].tip, h.spec.steps[6].tip, h.spec.steps[6].hints[0]]) {
    assert.ok(value.includes('אינן בהכרח שוות'));
  }
});

test('ממצא 2: ב־96° והטיה 12° החד־צדדיות שוות אך סכומן 192°', () => {
  const h = scene(5); h.click('#tiltBtn'); h.key('hT', 'PageUp', 6); h.key('hT', 'ArrowRight');
  h.pick(3, 6);
  assert.equal(h.text('[data-v="sum"]'), '96° + 96° = 192°');
  assert.ok(h.note().includes('במקרה שוות')); assert.ok(h.note().includes('הישרים אינם מקבילים'));
  h.key('hT', 'ArrowLeft'); h.key('hT', 'ArrowRight');
  assert.ok(h.note().includes('במקרה שוות'));
});

test('ממצא 3: אישור 122 ואז שינוי ל־90 ובחירת זוג אינו משלים', () => {
  const h = scene(3); h.guess122(); h.click('#chk'); assert.equal(h.solved(), 0);
  h.key('hG', 'ArrowLeft', 32); h.pick(3, 5);
  assert.equal(h.text('[data-gv]'), '90°'); assert.equal(h.solved(), 0);
  h.click('#chk'); assert.equal(h.solved(), 0);
  h.guess122(); assert.equal(h.solved(), 0); // A changed answer must be checked again.
  h.click('#chk'); assert.equal(h.solved(), 1);
});

test('ממצא 3: זוג נכון שהוחלף לזוג שגוי או חלקי אינו משלים בבדיקת 122', () => {
  for (const next of [1, 3]) {
    const h = scene(3); h.pick(3, 5); h.click(`[data-i="${next}"]`); h.guess122(); h.click('#chk');
    assert.equal(h.solved(), 0);
  }
  const h = scene(3); h.guess122(); h.click('#chk'); h.pick(4, 6);
  assert.equal(h.solved(), 1); h.click('#chk'); assert.equal(h.solved(), 1);
});

test('ממצא 4: הנחיית גודל מתייחסת לניחוש ולא ליחס בין מתחלפות', () => {
  for (const [delta, expected] of [[10, 'קטן מדי'], [40, 'גדול מדי']] as const) {
    const h = scene(3); h.click('[data-g="10"]', delta / 10); h.click('#chk');
    const note = plain(h.note());
    assert.ok(note.includes('זווית 6 שווה לזווית 4')); assert.ok(note.includes('122°'));
    assert.ok(note.includes(`הניחוש שלך ${expected}`));
    assert.ok(!/ולכן (גדולה|קטנה) יותר/.test(note)); assert.equal(h.solved(), 0);
  }
});

test('ממצא 5: מסיח 245 מוסבר באמצעות משפט חד־צדדיות בשני קודקודים', () => {
  const h = scene(6);
  const feedback = h.spec.steps[6].opts.find((o: any) => plain(o.t) === '245°').f;
  assert.ok(feedback.includes('בין שני ישרים מקבילים ובאותו צד של החותך'));
  assert.ok(feedback.includes('משפט החד־צדדיות')); assert.ok(!feedback.includes('אותו קו ישר'));
  const origin = (id: string) => h.el(id).getAttribute('d')!.match(/^M([\d.]+) ([\d.]+)/)!.slice(1).map(Number);
  assert.notDeepEqual(origin('qW3'), origin('qW6'));
  assert.equal(h.el('qN3').textContent, '115°'); assert.equal(h.el('qN6').textContent, '?');
  assert.equal(180 - 115, Number(plain(h.spec.steps[6].opts.find((o: any) => o.c).t).replace('°', '')));
});

test('שימור גיאומטריה: מרכזי הזוויות על הישרים והחותך; ההטיה תואמת ל־12°', () => {
  for (const [theta, tilt] of [[65, true], [90, false], [96, true]] as const) {
    const h = scene(5); h.key('hT', 'ArrowRight', theta - 65); if (tilt) h.click('#tiltBtn');
    const line = (id: string) => ['x1', 'y1', 'x2', 'y2'].map(k => Number(h.el(id).getAttribute(k)));
    const distance = ([x, y]: number[], [x1, y1, x2, y2]: number[]) => Math.abs((x2-x1)*(y1-y)-(x1-x)*(y2-y1))/Math.hypot(x2-x1,y2-y1);
    for (const [wedge, base] of [['fW1', 'fL1'], ['fW5', 'fL2']]) {
      const point = h.el(wedge).getAttribute('d')!.match(/^M([\d.]+) ([\d.]+)/)!.slice(1).map(Number);
      assert.ok(distance(point, line(base)) < 0.15); assert.ok(distance(point, line('fT')) < 0.15);
    }
    const [x1,y1,x2,y2] = line('fL2');
    assert.ok(Math.abs(Math.atan2(y1-y2,x2-x1)*180/Math.PI-(tilt ? 12 : 0)) < 0.03);
    assert.equal(h.text('[data-bv="5"]'), `${theta-(tilt ? 12 : 0)}°`);
  }
});

test('שימור חוזה: תשעה שלבים, ארבע שאלות וארבע מיומנויות; כפתורים, מקלדת וגרירה', () => {
  const h = scene(1); assert.equal(h.spec.steps.length, 9);
  assert.equal(h.spec.steps.filter((s: any) => s.mode === 'quiz').length, 4); assert.equal(h.spec.skills.length, 4);
  assert.ok(h.mathCalls.every(t => !/[\u0590-\u05ff]/.test(t)));
  h.pick(1, 5); h.click('[data-d="1"]'); h.key('hT', 'ArrowRight'); assert.equal(h.solved(), 1);
  const rad = 80 * Math.PI / 180;
  h.drags.get('hT').move(201 + 100*Math.cos(rad), 155 - 100*Math.sin(rad));
  assert.equal(h.el('hT').getAttribute('aria-valuenow'), '80');
  assert.ok(h.el('extra').querySelector('[data-i]')!.getAttribute('style')!.includes('min-height:44px;min-width:44px'));
  const co = scene(5); co.pick(3,6); co.click('[data-d="1"]',2); co.click('#tiltBtn'); assert.equal(co.solved(),1);
});
