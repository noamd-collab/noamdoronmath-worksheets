import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/games/legacy/eliyahu-pythagoras.html', import.meta.url), 'utf8');
const script = [...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');

class ElementStub {
  attrs: Record<string, string> = {};
  style: Record<string, any> = {};
  dataset: Record<string, string> = {};
  children: any[] = [];
  listeners: Record<string, Function> = {};
  innerHTML = '';
  hidden = false;
  disabled = false;
  value = '';
  textContent = '';
  parts = new Map<string, ElementStub>();
  setAttribute(k: string, v: any) { this.attrs[k] = String(v); }
  getAttribute(k: string) { return this.attrs[k]; }
  addEventListener(k: string, f: Function) { this.listeners[k] = f; }
  insertAdjacentElement() {}
  querySelector(k: string) {
    if (!this.parts.has(k)) this.parts.set(k, new ElementStub());
    return this.parts.get(k)!;
  }
  replaceChildren(...nodes: any[]) { this.children = []; this.textContent = ''; this.append(...nodes); }
  append(...nodes: any[]) {
    this.children.push(...nodes);
    this.textContent += nodes.map(n => typeof n === 'string' ? n : n.textContent).join('');
  }
}

function load() {
  const nodes = new Map<string, ElementStub>();
  const el = (id: string) => {
    if (!nodes.has(id)) nodes.set(id, new ElementStub());
    return nodes.get(id)!;
  };
  const context: any = {
    window: {}, console, clearTimeout() {},
    document: { getElementById: el, createElement: () => new ElementStub() },
  };
  assert.equal((script.match(/app\.boot\(\);/g) || []).length, 1);
  vm.runInNewContext(script.replace('app.boot();', 'window.__test = { STEPS, SK };'), context);
  const app = context.window.__lesson;
  app.paint = app.afterPaint = app.sfx = app.say = app.goHome = app.armNudge = app.an = app.burst = app.floatPts = () => {};
  app.later = (f: Function) => f();
  app.tween = (_duration: number, f: Function) => { f(1); return Promise.resolve(); };
  return { app, el, ...context.window.__test };
}

function near(actual: number, expected: number, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);
}
function transform(e: ElementStub) {
  const m = e.getAttribute('transform').match(/translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)\) scale\(([-\d.]+)(?: ([-\d.]+))?\)/)!;
  assert.ok(m, 'SVG transform must be present');
  return { x: +m[1], y: +m[2], theta: +m[3], w: +m[4], h: +(m[5] || m[4]) };
}

test('ממצא 1: לכל 49 זוגות ניצבים רשת יחידה ושארית מדויקת, ללא חפיפה ושינוי שטח', () => {
  const { app, el } = load();
  app.buildCheck();
  const markup = el('checkSvg').innerHTML;
  for (const prefix of ['ckSlot', 'ckTile', 'ckSliv']) {
    const rect = markup.match(new RegExp(`<rect id="${prefix}0"[^>]+>`))![0];
    assert.match(rect, /x="-\.5" y="-\.5" width="1" height="1"/);
    assert.doesNotMatch(rect, /rx=/);
  }
  for (let a = 2; a <= 8; a++) for (let b = 2; b <= 8; b++) {
    Object.assign(app.state, { a, b });
    app.renderCheck();
    const N = app._chkN, c = Math.hypot(a, b), n = Math.floor(c), left = a*a + b*b - n*n;
    assert.equal(N.stepC, 1);
    near(N.f, c - n);
    near(N.ux * N.vx + N.uy * N.vy, 0);
    near(Math.hypot(N.ux, N.uy), 1);
    near(Math.hypot(N.vx, N.vy), 1);
    // The displayed hypotenuse square has side c and the stated area.
    const pts = el('ckSqC').getAttribute('points').split(' ').map(p => p.split(',').map(Number));
    let area = 0;
    pts.forEach((p, i) => {
      const q = pts[(i+1)%4]; near(Math.hypot(p[0]-q[0], p[1]-q[1]), c);
      area += p[0]*q[1] - q[0]*p[1];
    });
    near(Math.abs(area)/2, a*a+b*b);
    const rects: any[] = [];
    for (let i = 0; i < n*n; i++) {
      const dst = app.chkDst(i), shown = transform(el('ckSlot'+i));
      near(shown.x, dst.x, 1e-6); near(shown.y, dst.y, 1e-6);
      assert.equal(shown.w, 1); assert.equal(shown.h, 1);
      near(shown.theta, N.theta, 1e-6);
      rects.push({ cu: i%n+.5, cv: Math.floor(i/n)+.5, w: 1, h: 1 });
    }
    const slivers = app.chkSlivers(a, N, left);
    assert.ok(slivers.length <= 64);
    const perTile = Array(left).fill(0);
    slivers.forEach((s: any) => {
      assert.ok(s.w > 0 && s.h > 0 && s.w <= 1 && s.h <= 1);
      assert.ok(s.t >= 0 && s.t < left);
      perTile[s.t] += s.w*s.h;
      near(s.x, a+s.cu*N.ux+s.cv*N.vx); near(s.y, s.cu*N.uy+s.cv*N.vy);
      rects.push(s);
    });
    perTile.forEach(area => near(area, 1));
    near(slivers.reduce((sum: number, s: any) => sum+s.w*s.h, 0), left);
    near(rects.reduce((sum, s) => sum+s.w*s.h, 0), c*c);
    rects.forEach((r, i) => {
      assert.ok(r.cu-r.w/2 >= -1e-8 && r.cv-r.h/2 >= -1e-8);
      assert.ok(r.cu+r.w/2 <= c+1e-8 && r.cv+r.h/2 <= c+1e-8);
      rects.slice(i+1).forEach(q => {
        const overlapU = Math.min(r.cu+r.w/2,q.cu+q.w/2)-Math.max(r.cu-r.w/2,q.cu-q.w/2);
        const overlapV = Math.min(r.cv+r.h/2,q.cv+q.h/2)-Math.max(r.cv-r.h/2,q.cv-q.h/2);
        assert.ok(overlapU <= 1e-8 || overlapV <= 1e-8, 'pieces may meet but not overlap');
      });
    });
    app._tilePos = [];
    for (let t = 0; t < left; t++) {
      const list = slivers.map((_: any, q: number) => q).filter((q: number) => slivers[q].t === t);
      app.chkShatter(n*n+t, '#000', app.chkShardDst(slivers, list), list, slivers, 1, 0, () => true);
    }
    slivers.forEach((s: any, q: number) => {
      const actual = transform(el('ckSliv'+q));
      near(actual.w,s.w,1e-6); near(actual.h,s.h,1e-6);
      near(actual.x,s.x,1e-6); near(actual.y,s.y,1e-6);
      assert.equal(el('ckSliv'+q).getAttribute('opacity'), '1');
    });
    if (a === 5 && b === 5) { assert.equal(n*n,49); assert.equal(left,1); near(N.f,Math.sqrt(50)-7); }
  }
});

test('ממצא 2: בחירת גובה מחזירה משוב מדויק, והיתר נשאר התשובה הנכונה', () => {
  const { app, STEPS } = load();
  app.state.idx = 3;
  const height = STEPS[3].opts.findIndex((o: any) => o.t === 'גובה');
  app.pick(height);
  assert.equal(app.state.fb.ok, false);
  const feedback = app.state.fb.text;
  assert.match(feedback, /הצלע שמול הזווית הישרה, ולכן היא היתר/);
  assert.match(feedback, /מקודקוד המאונך לישר המכיל את הצלע שמולו/);
  assert.match(feedback, /לא בהכרח פנימי/);
  assert.doesNotMatch(feedback, /גובה הוא קו פנימי/);
  app.pick(STEPS[3].opts.findIndex((o: any) => o.c));
  assert.equal(app.state.done, true);
  assert.equal(app.state.fb.ok, true);
});

test('ממצא 3: מסך פרמה מציג מעריך שלם גדול מ־2 ומספרים שלמים חיוביים', async () => {
  const { app, el } = load();
  Object.assign(app.state, { idx: 7, tBeat: 2 });
  await app.startTriples();
  assert.equal(el('tpFermat').hidden, false);
  assert.equal(app.state.triplesSeen, true);
  assert.equal(app.state.tBeat, 3);
  const text = el('tpFermat').textContent;
  assert.match(text, /לכל מעריך שלם k > 2/);
  assert.match(text, /אין שלושה מספרים שלמים חיוביים a, b, c/);
  assert.match(text, /aᵏ \+ bᵏ = cᵏ/);
  el('tpFermat').children.filter((n: any) => typeof n !== 'string').forEach((n: any) => {
    assert.equal(n.dir, 'ltr'); assert.doesNotMatch(n.textContent, /[א-ת]/);
  });
  // Zero is deliberately excluded: it would otherwise be an immediate counterexample.
  assert.equal(0**3+1**3, 1**3);
});

test('שימור תשעת השלבים, בקרות כפתורים וחיצים ומצב התחלה לאחר שינוי', () => {
  const { app, el, STEPS } = load();
  assert.equal(STEPS.length,9);
  // This standalone legacy HTML has three quizzes; four-quiz spec games are not edited here.
  assert.equal(STEPS.filter((s: any) => s.mode === 'quiz').length,3);
  assert.match(STEPS[6].tip, /בגרירה, בכפתורים או בחיצים/);
  Object.assign(app.state,{idx:6,a:5,b:5,checkOn:true,checkDone:true});
  app.kbKey({key:'ArrowRight',preventDefault(){}},'a','chk');
  assert.equal(app.state.a,6); assert.equal(app.state.checkOn,false); assert.equal(app.state.checkDone,false);
  app.kbSet('b',8,'chk'); assert.equal(app.state.b,8);
  app.kbSync('k','ckHA','ckHB',6,8);
  assert.equal(el('ckHB').getAttribute('aria-valuenow'),'8');
  assert.equal(el('kBup').disabled,true);
  app.chkDrag={which:'a',x:0,y:0,moved:false};
  const root: any=el('chkRoot'); root.getScreenCTM=()=>({inverse:()=>({})});
  const svg: any=el('checkSvg'); svg.createSVGPoint=()=>({x:0,y:0,matrixTransform(){return{x:3,y:4};}});
  app.gazeAt=()=>{};
  app.chkMove({clientX:3,clientY:4}); assert.equal(app.state.a,3);
  assert.match(source, /\.mStep button\{width:44px;height:44px/);
  assert.match(source, /button:focus-visible\{outline:3px/);
});
