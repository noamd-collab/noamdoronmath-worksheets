/** תסריט למסירה להורה בלבד; לא הופעל בדפדפן בעת הכתיבה.
 * כל קריאות __lesson הן קריאה בלבד. המעבר נעשה בכפתורים ובמקלדת.
 */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (ok, message) => { if (!ok) throw new Error(`square-properties-grade9: ${message}`); };
  const pause = async (ms = 180) => wait(ms);
  const snapshot = () => page.evaluate(() => ({
    index: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    canNext: window.__lesson.canNext(),
    total: window.__lesson.report().total
  }));
  const at = async (index, mode) => {
    const state = await snapshot();
    expect(state.index === index && state.mode === mode, `expected ${mode} ${index}, got ${state.mode} ${state.index}`);
    return state;
  };
  const next = async (from) => {
    const before = await snapshot();
    expect(before.index === from && before.canNext, `next must be unlocked at ${from}`);
    await page.click('#next');
    await pause();
    expect((await snapshot()).index === from + 1, `did not advance from ${from}`);
  };
  const sceneReady = async (index, name) => {
    const state = await at(index, 'scene');
    expect(state.ready && state.canNext, `${name}: scene is not solved/unlocked`);
    const note = await page.$eval('#sceneNote', (el) => el.textContent.trim());
    expect(note.length > 25, `${name}: missing explanatory feedback`);
    log(`step ${index}, ${name}, ready=${state.ready}: ${note}`);
    await shot(`${name}-solved`);
  };
  const blocked = async (index) => {
    const state = await at(index, 'scene');
    expect(!state.ready && !state.canNext, `scene ${index} incorrectly unlocked`);
  };
  const quiz = async (index, expectedTotal) => {
    const before = await at(index, 'quiz');
    expect(!before.done && !before.canNext, `quiz ${index} is already complete`);
    const option = await page.evaluate((i) => {
      const q = window.__lesson.steps[i];
      const correct = q.opts.findIndex((o) => o.c === true);
      return { correct, count: q.opts.length, correctCount: q.opts.filter((o) => o.c).length,
        feedbackComplete: q.opts.every((o) => typeof o.f === 'string' && o.f.length > 0),
        hints: q.hints.length, label: correct < 0 ? '' : q.opts[correct].t };
    }, index);
    expect(option.correct >= 0 && option.count === 4 && option.correctCount === 1, `quiz ${index} malformed choices`);
    expect(option.feedbackComplete && option.hints === 2, `quiz ${index} incomplete feedback/hints`);
    await page.click(`#opt${option.correct}`);
    await pause();
    const state = await at(index, 'quiz');
    expect(state.done && state.canNext, `quiz ${index} did not accept live opts[i].c`);
    expect(state.total === expectedTotal, `quiz ${index}: score ${state.total}, expected ${expectedTotal}`);
    const feedback = await page.$eval('#fb', (el) => el.textContent.trim());
    expect(feedback.length > 15, `quiz ${index}: missing feedback`);
    log(`quiz ${index}: ${option.label}; total=${state.total}; ${feedback}`);
    await shot(`quiz-${index}-correct`);
    await next(index);
  };
  const read = (selector) => page.$eval(selector, (el) => el.textContent.trim());

  await at(0, 'intro');
  expect(await page.evaluate(() => window.__lesson.steps.length) === 9, 'must have exactly nine steps');
  expect(await page.evaluate(() => window.__lesson.skills.length) === 4, 'must have four skills');
  const title = await read('h1');
  expect(title.includes('הריבוע') && title.includes('מחברים תכונות'), `unexpected h1: ${title}`);
  log(`intro at ${vp && vp.width ? vp.width : 'current'} viewport: ${title}`);
  await shot('intro');
  await next(0);

  // Scene 1: deliberately visit each non-square family, then combine them.
  await blocked(1);
  await page.click('#sq-angle-plus');
  await page.click('#sq-angle-plus');
  expect((await read('[data-square-status]')).includes('מלבן שאינו ריבוע'), 'expected rectangle-only model');
  expect((await read('[data-value="side"]')) === 'b = 6', 'rectangle side changed unexpectedly');
  await page.click('#sq-build-check');
  await blocked(1);
  await page.click('#sq-angle-minus');
  await page.click('#sq-angle-minus');
  await page.click('#sq-side-minus');
  await page.click('#sq-side-minus');
  expect((await read('[data-square-status]')).includes('מעוין שאינו ריבוע'), 'expected rhombus-only model');
  expect((await read('[data-square-visits]')).split('הושלם').length === 3, 'both required visits were not recorded');
  await blocked(1);
  await page.focus('#sqBuildHandle');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  expect((await read('[data-square-status]')).startsWith('ריבוע:'), 'expected intersection model to be square');
  const buildAria = await page.$eval('#sqBuildHandle', (el) => el.getAttribute('aria-label'));
  expect(buildAria.includes('באורך 4') && buildAria.includes('90 מעלות'), 'build ARIA did not update');
  await blocked(1);
  await page.keyboard.press('Enter');
  await sceneReady(1, 'rectangle-rhombus-intersection');
  await next(1);
  await quiz(2, 80);

  // Scene 3: keyboard rotates the geometric ray; Enter verifies equal angles.
  await blocked(3);
  expect((await read('[data-value="ray"]')) === 'θ = 30°', 'ray initial value is not 30');
  await page.focus('#sqRayHandle');
  await page.keyboard.press('ArrowRight');
  const rayAria = await page.$eval('#sqRayHandle', (el) => ({ now: el.getAttribute('aria-valuenow'), text: el.getAttribute('aria-valuetext') }));
  expect(rayAria.now === '45' && rayAria.text.includes('45 מעלות'), 'ray angle/ARIA did not update');
  expect((await read('[data-ray-read]')).includes('הקרן מגיעה ל־C'), '45 degree ray must meet C');
  await blocked(3);
  await page.keyboard.press('Enter');
  await sceneReady(3, 'square-diagonal-angle-bisector');
  await next(3);
  await quiz(4, 160);

  // Scene 5: verify a counterexample first, then repair mutual bisection.
  await blocked(5);
  expect((await read('[data-value="meet"]')) === 'AO = 3', 'counterexample initial value is not 3');
  await page.click('#sq-meet-check');
  await blocked(5);
  expect((await read('[data-counter-read]')).includes('הדוגמה הנגדית נבדקה'), 'counterexample was not examined');
  expect((await read('#sceneNote')).includes('אינו ריבוע'), 'counterexample feedback missing');
  await shot('equal-perpendicular-not-square');
  await page.click('#sq-meet-plus');
  expect((await read('[data-value="meet"]')) === 'AO = 4', 'visible plus button did not move O');
  await page.focus('#sqMeetHandle');
  await page.keyboard.press('ArrowRight');
  const meetAria = await page.$eval('#sqMeetHandle', (el) => ({ now: el.getAttribute('aria-valuenow'), text: el.getAttribute('aria-valuetext') }));
  expect(meetAria.now === '5' && meetAria.text.includes('שני האלכסונים נחצים'), 'mutual bisection ARIA missing');
  await blocked(5);
  await page.keyboard.press('Space');
  await sceneReady(5, 'missing-mutual-bisection');
  await next(5);
  await quiz(6, 240);
  await quiz(7, 320);

  const final = await at(8, 'finish');
  const max = await page.evaluate(() => window.__lesson.maxScore());
  expect(final.total === 320 && max === 320, `finish has ${final.total}/${max}, expected 320/320`);
  // Waiting here checks the engine's displayed score, never unlocks a scene.
  await pause(1600);
  const displayed = Number(await read('#scoreBig'));
  expect(displayed === 320, `finish display has ${displayed}`);
  expect((await read('#finalEq')).includes('חוצים זה את זה'), 'finish omitted necessary condition');
  log(`finish: report=${final.total}, displayed=${displayed}, max=${max}`);
  await shot('finish-320');
}

/** Optional offline model test: pass the spec captured with a NoamGame VM stub.
 * This separate export never runs inside the browser flow and never touches __lesson.
 */
export function verifyOffline(spec) {
  const expect = (ok, message) => { if (!ok) throw new Error('square offline: ' + message); };
  const near = (a, b) => expect(Math.abs(a - b) < 0.0000001, String(a) + ' != ' + b);
  const findings = [];
  class NodeStub {
    constructor(attributes = {}) { this.a = attributes; this.textContent = ''; this.style = {}; this.ev = {}; this.disabled = false; }
    setAttribute(key, value) { this.a[key] = String(value); }
    getAttribute(key) { return this.a[key]; }
    addEventListener(key, fn) { this.ev[key] = fn; }
  }
  function parse(markup) {
    const nodes = [];
    for (const tag of markup.matchAll(/<([a-zA-Z]+)\b([^>]*?)>/g)) {
      const attributes = {};
      for (const pair of tag[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) attributes[pair[1]] = pair[2] || '';
      if (attributes.id || Object.keys(attributes).some((key) => key.startsWith('data-'))) nodes.push(new NodeStub(attributes));
    }
    return nodes;
  }
  function context(index) {
    let nodes = [], extras = [];
    const ctx = {
      svg: new NodeStub(), ready: false, solveCount: 0, noteText: '',
      el: (id) => {
        const n = nodes.find((node) => node.a.id === id);
        expect(n, 'missing id ' + id); return n;
      },
      draw: (html) => { nodes = parse(html); },
      extra: (html) => {
        extras = parse(html);
        const matchNodes = (selector) => {
          if (selector.startsWith('#')) return extras.filter((n) => n.a.id === selector.slice(1));
          const match = selector.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/);
          expect(match, 'unsupported selector ' + selector);
          return extras.filter((n) => match[2] === undefined ? match[1] in n.a : n.a[match[1]] === match[2]);
        };
        ctx.controls = {
          querySelector: (selector) => { const n = matchNodes(selector)[0]; expect(n, 'missing ' + selector); return n; },
          querySelectorAll: matchNodes
        };
        return ctx.controls;
      },
      button: (text, fn, opts) => {
        const n = new NodeStub({ id: opts.id }); n.textContent = text; n.addEventListener('click', fn); extras.push(n); return n;
      },
      note: (text) => { ctx.noteText = text; }, caption: (text) => { ctx.captionText = text; },
      register: () => {}, sfx: () => {}, say: () => {},
      solved: () => { ctx.ready = true; ctx.solveCount += 1; },
      drag: (node, handlers) => { node.drag = handlers; }
    };
    spec.steps[index].setup(ctx); return ctx;
  }
  const click = (ctx, id) => {
    const node = ctx.controls.querySelector('#' + id); expect(!node.disabled, 'disabled ' + id); node.ev.click();
  };
  const key = (ctx, id, value) => ctx.el(id).ev.keydown({ key: value, preventDefault() {}, stopPropagation() {} });
  const drag = (ctx, id, x, y) => {
    const node = ctx.el(id); if (node.drag.start) node.drag.start(x, y);
    node.drag.move(x, y); if (node.drag.end) node.drag.end();
  };
  const vertices = (ctx, id) => ctx.el(id).a.points.split(' ').map((p) => p.split(',').map(Number));
  const distance = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  expect(spec.steps.length === 9, 'nine steps');
  expect(Array.from(spec.steps, (s) => s.mode).join(',') === 'intro,scene,quiz,scene,quiz,scene,quiz,quiz,finish', 'step order');
  expect(Array.from(spec.skills, (s) => s.step).join(',') === '2,4,6,7', 'skill mapping');
  for (const i of [2, 4, 6, 7]) {
    const q = spec.steps[i]; expect(q.opts.length === 4 && q.opts.filter((o) => o.c).length === 1 && q.hints.length === 2, 'quiz structure ' + i);
  }
  for (const mode of ['buttons', 'keyboard', 'drag']) {
    const ctx = context(1); expect(ctx.svg.a.role === 'group' && !ctx.ready, 'scene1 initial');
    if (mode === 'buttons') {
      click(ctx, 'sq-angle-plus'); click(ctx, 'sq-angle-plus'); click(ctx, 'sq-build-check'); expect(!ctx.ready, 'rectangle alone');
      click(ctx, 'sq-angle-minus'); click(ctx, 'sq-angle-minus'); click(ctx, 'sq-side-minus'); click(ctx, 'sq-side-minus');
      click(ctx, 'sq-angle-plus'); click(ctx, 'sq-angle-plus'); click(ctx, 'sq-build-check');
    } else if (mode === 'keyboard') {
      key(ctx, 'sqBuildHandle', 'ArrowUp'); key(ctx, 'sqBuildHandle', 'ArrowUp'); key(ctx, 'sqBuildHandle', 'Enter'); expect(!ctx.ready, 'rectangle keyboard');
      key(ctx, 'sqBuildHandle', 'ArrowDown'); key(ctx, 'sqBuildHandle', 'ArrowDown'); key(ctx, 'sqBuildHandle', 'ArrowLeft'); key(ctx, 'sqBuildHandle', 'ArrowLeft');
      key(ctx, 'sqBuildHandle', 'ArrowUp'); key(ctx, 'sqBuildHandle', 'ArrowUp'); key(ctx, 'sqBuildHandle', ' ');
    } else {
      drag(ctx, 'sqBuildHandle', 110, 90); expect(!ctx.ready, 'rectangle drag');
      drag(ctx, 'sqBuildHandle', 170, 270 - 120 * Math.sin(Math.PI / 3)); expect(!ctx.ready, 'rhombus drag');
      drag(ctx, 'sqBuildHandle', 110, 150);
    }
    expect(ctx.ready && ctx.solveCount === 1, 'scene1 ' + mode);
    const p = vertices(ctx, 'sqPara');
    for (let i = 0; i < 4; i += 1) near(distance(p[i], p[(i + 1) % 4]), 120);
    findings.push('scene1 ' + mode + ': required visits and four equal sides');
  }
  for (const mode of ['buttons', 'keyboard', 'drag']) {
    const ctx = context(3); click(ctx, 'sq-ray-check'); expect(!ctx.ready, '30 degrees is not a bisector');
    if (mode === 'buttons') { click(ctx, 'sq-ray-plus'); click(ctx, 'sq-ray-check'); }
    else if (mode === 'keyboard') { key(ctx, 'sqRayHandle', 'ArrowRight'); expect(!ctx.ready, 'must check ray'); key(ctx, 'sqRayHandle', 'Enter'); }
    else drag(ctx, 'sqRayHandle', 290, 70);
    expect(ctx.ready && ctx.solveCount === 1, 'scene3 ' + mode);
    near(Number(ctx.el('sqRay').a.x2), 290); near(Number(ctx.el('sqRay').a.y2), 70);
    expect(ctx.el('sqRayHandle').a['aria-valuenow'] === '45', 'ray ARIA');
    findings.push('scene3 ' + mode + ': 45 degree ray reaches C');
  }
  for (const mode of ['buttons', 'keyboard', 'drag']) {
    const ctx = context(5); click(ctx, 'sq-meet-check'); expect(!ctx.ready && ctx.noteText.includes('אינו ריבוע'), 'counterexample first');
    if (mode === 'buttons') { click(ctx, 'sq-meet-plus'); click(ctx, 'sq-meet-plus'); click(ctx, 'sq-meet-check'); }
    else if (mode === 'keyboard') { key(ctx, 'sqMeetHandle', 'ArrowRight'); key(ctx, 'sqMeetHandle', 'ArrowRight'); key(ctx, 'sqMeetHandle', ' '); }
    else drag(ctx, 'sqMeetHandle', 201, 180);
    expect(ctx.ready && ctx.solveCount === 1, 'scene5 ' + mode);
    const p = vertices(ctx, 'sqCounterQuad'); near(distance(p[0], p[2]), 240); near(distance(p[1], p[3]), 240);
    for (let i = 0; i < 4; i += 1) near(distance(p[i], p[(i + 1) % 4]), 120 * Math.sqrt(2));
    findings.push('scene5 ' + mode + ': counterexample repaired; equal perpendicular bisected diagonals');
  }
  const guard = context(5);
  key(guard, 'sqMeetHandle', 'ArrowRight'); key(guard, 'sqMeetHandle', 'ArrowRight'); key(guard, 'sqMeetHandle', 'Enter');
  expect(!guard.ready, 'cannot bypass counterexample');
  for (const x of [42.5, 40, 20, 10]) expect((2 * x + 5 === 45) === (x === 20), 'angle distractor ' + x);
  for (const x of [2, 4, 8]) expect((3 * x + 1 === 5 * x - 7) === (x === 4), 'length distractor ' + x);
  near(2 * (3 * 4 + 1), 26);
  findings.push('guards, angle equation and diagonal-length equation passed; no real-browser claim');
  return findings;
}
