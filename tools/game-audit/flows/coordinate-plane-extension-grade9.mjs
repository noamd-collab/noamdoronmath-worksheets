/** Coordinate-plane extension: real controls only; __lesson is read-only. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (condition, message) => {
    if (!condition) throw new Error(`coordinate-plane-extension-grade9 flow: ${message}`);
  };
  const pause = async (ms = 350) => wait(ms);
  const state = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    nextDisabled: document.querySelector('#next').getAttribute('aria-disabled')
  }));
  const at = async (index, mode) => {
    const s = await state();
    expect(s.idx === index && s.mode === mode, `expected ${index} ${mode}; found ${s.idx} ${s.mode}`);
    log(`step ${index} ${mode}; total=${s.total}; viewport=${vp}`);
    return s;
  };
  const next = async (target, mode) => {
    expect((await state()).nextDisabled === 'false', 'next is not unlocked');
    await page.focus('#next');
    await page.keyboard.press('Enter');
    await pause();
    await at(target, mode);
  };
  const key = async (selector, name, count = 1) => {
    await page.focus(selector);
    for (let i = 0; i < count; i += 1) await page.keyboard.press(name);
    await pause(50);
  };
  const assertScene = async (index, ready) => {
    const s = await at(index, 'scene');
    expect(s.ready === ready, `scene ${index}: ready=${s.ready}, expected ${ready}`);
    expect(s.nextDisabled === (ready ? 'false' : 'true'), `scene ${index}: incorrect next gate`);
    const note = await page.$eval('#sceneNote', (el) => el.textContent.trim());
    expect(note.length > 0, `scene ${index}: empty feedback`);
    log(`scene ${index}: ready=${s.ready}; ${note}`);
  };
  const answerQuiz = async (index, expectedScore, target, mode) => {
    const before = await at(index, 'quiz');
    expect(!before.done && before.nextDisabled === 'true', `quiz ${index} starts unlocked`);
    const answer = await page.evaluate((i) => {
      const opts = window.__lesson.steps[i].opts;
      const correct = opts.findIndex((o) => o.c === true);
      return { correct, count: opts.filter((o) => o.c === true).length, label: opts[correct]?.t };
    }, index);
    expect(answer.correct >= 0 && answer.count === 1, `quiz ${index}: not exactly one live correct option`);
    await key(`#opt${answer.correct}`, 'Enter');
    const after = await state();
    expect(after.done && after.nextDisabled === 'false', `quiz ${index}: correct answer did not unlock next`);
    expect(after.total === expectedScore, `quiz ${index}: score ${after.total}, expected ${expectedScore}`);
    const feedback = await page.$eval('#fb', (el) => el.textContent.trim());
    expect(feedback.length > 0, `quiz ${index}: no feedback`);
    log(`quiz ${index}: live answer ${answer.label}; ${feedback}`);
    await shot(`quiz-${index}-correct`);
    await next(target, mode);
  };

  await at(0, 'intro');
  expect((await state()).total === 0, 'fresh intro must start at zero');
  await next(1, 'scene');
  await assertScene(1, false);
  await key('#cpRectHandle', 'ArrowLeft', 3);
  await key('#cpRectHandle', 'ArrowUp', 2);
  const rectangleAria = await page.$eval('#cpRectHandle', (el) => el.getAttribute('aria-label'));
  expect(rectangleAria.includes('−4') && rectangleAria.includes('3'), 'rectangle handle does not announce target coordinates');
  await assertScene(1, false); // Location alone does not bypass the confirmation control.
  await key('#cpRectHandle', 'Enter');
  await assertScene(1, true);
  await shot('rectangle-keyboard');
  await next(2, 'quiz');
  await answerQuiz(2, 80, 3, 'scene');

  await assertScene(3, false);
  await page.click('#cpMirrorRight');
  await page.click('#cpMirrorRight');
  await page.click('#cpMirrorUp');
  await page.click('#cpMirrorCheck');
  await pause();
  await assertScene(3, false); // Both independent source-point reflections are required.
  const firstMirror = await page.$eval('#cpMirrorReadout', (el) => el.textContent);
  expect(firstMirror.includes('1 מתוך 2'), 'first reflection was not recorded');
  await shot('mirror-y-button');
  await key('#cpAxisX', 'Enter');
  expect(await page.$eval('#cpAxisX', (el) => el.getAttribute('aria-pressed')) === 'true', 'axis x selection not announced');
  await key('#cpMirrorHandle', 'ArrowLeft', 4);
  await key('#cpMirrorHandle', 'ArrowDown', 3);
  await key('#cpMirrorHandle', 'Space');
  await assertScene(3, true);
  expect((await state()).total === 80, 'scene must not add quiz points');
  await shot('mirror-x-keyboard');
  await next(4, 'quiz');
  await answerQuiz(4, 160, 5, 'scene');

  await assertScene(5, false);
  expect(await page.$eval('#cpNotchHandle', (el) => el.getAttribute('aria-valuenow')) === '1', 'notch starts at unexpected size');
  await key('#cpNotchHandle', 'ArrowLeft');
  const notch = await page.$eval('#cpNotchHandle', (el) => ({
    value: el.getAttribute('aria-valuenow'), text: el.getAttribute('aria-valuetext')
  }));
  expect(notch.value === '2' && notch.text.includes('שטח שנותר 22'), 'notch model or live ARIA does not match the area');
  await assertScene(5, false);
  await key('#cpNotchHandle', 'Enter');
  await assertScene(5, true);
  await shot('notch-keyboard');
  await next(6, 'quiz');
  await answerQuiz(6, 240, 7, 'quiz');
  await answerQuiz(7, 320, 8, 'finish');

  const final = await page.evaluate(() => ({
    total: window.__lesson.report().total,
    max: window.__lesson.maxScore(),
    rows: window.__lesson.report().rows.map((r) => ({ step: r.step, pts: r.pts, lv: r.lv })),
    formula: document.querySelector('#finalEq').textContent.trim()
  }));
  expect(final.total === 320 && final.max === 320, `expected 320/320, got ${final.total}/${final.max}`);
  expect(final.rows.length === 4 && final.rows.every((r) => r.pts === 80 && r.lv === 'strong'), 'skill report is not four first-try correct answers');
  expect(final.formula.length > 0, 'finish formula missing');
  await pause(1500);
  const displayed = await page.$eval('#scoreBig', (el) => Number(el.textContent));
  expect(displayed === 320, `finish displays ${displayed}, expected 320`);
  log(`finish: ${final.total}/${final.max}; displayed=${displayed}; four strong skills`);
  await shot('finish-320');
}

/** Optional Node-only review of a VM-captured spec; mock nodes are not browser DOM. */
export function verifyInMemorySpec(spec) {
  const check = (ok, message) => { if (!ok) throw new Error(`unit review: ${message}`); };
  const area = (points) => Math.abs(points.reduce((sum, a, i) => {
    const b = points[(i + 1) % points.length];
    return sum + a[0] * b[1] - b[0] * a[1];
  }, 0)) / 2;
  check(spec.steps.map((s) => s.mode).join(',') === 'intro,scene,quiz,scene,quiz,scene,quiz,quiz,finish', 'nine-step structure');
  check(spec.skills.map((s) => s.step).join(',') === '2,4,6,7', 'four skill positions');
  for (const i of [2, 4, 6, 7]) {
    const q = spec.steps[i];
    check(q.opts.length === 4 && q.hints.length === 2 && q.opts.filter((o) => o.c).length === 1, `quiz ${i} shape`);
  }
  check(area([[-4, -2], [3, -2], [3, 3], [-4, 3]]) === 35, 'rectangle dimensions 7 by 5');
  check(area([[-4, -1], [2, -1], [-4, 3]]) === 12, 'quiz 6 triangle area');
  check(area([[-2, -2], [4, -2], [4, 1], [2, 3], [-2, 3]]) === 28, 'quiz 7 polygon area');
  for (let t = 1; t <= 3; t += 1) {
    check(area([[-3, -2], [3, -2], [3, 2 - t], [3 - t, 2], [-3, 2]]) === 24 - t * t / 2, `notch area t=${t}`);
  }
  check(-(-4) === 4 && -(3) === -3, 'sequential reflection');
  const correctLabels = [2, 4, 6, 7].map((i) => spec.steps[i].opts.find((o) => o.c).t.replace(/[\u2066\u2069]/g, ''));
  check(correctLabels.join('|') === 'רביע שלישי|(4, −3)|12|28', 'correct quiz labels match independent mathematics');

  function harness(index) {
    const nodes = new Map(), controls = [];
    let solved = 0;
    class MockNode {
      constructor(attrs = {}) { this.attrs = { ...attrs }; this.events = {}; this.textContent = ''; }
      setAttribute(k, v) { this.attrs[k] = String(v); }
      getAttribute(k) { return this.attrs[k] ?? null; }
      addEventListener(k, fn) { this.events[k] = fn; }
      fire(k, key) {
        check(typeof this.events[k] === 'function', `missing ${k} listener`);
        this.events[k]({ key, preventDefault() {} });
      }
      querySelector(selector) { return nodes.get(selector.slice(1)); }
      querySelectorAll(selector) { return controls.filter((n) => selector === '[data-move]' && n.attrs['data-move']); }
    }
    function parse(html) {
      for (const tag of html.matchAll(/<([a-zA-Z]+)\b([^>]*)>/g)) {
        const attrs = {};
        for (const a of tag[2].matchAll(/([\w-]+)="([^"]*)"/g)) attrs[a[1]] = a[2];
        if (attrs.id) {
          const node = new MockNode(attrs);
          nodes.set(attrs.id, node);
          if (tag[1] === 'button') controls.push(node);
        }
      }
    }
    const ctx = {
      draw: parse,
      extra(html) { parse(html); return new MockNode(); },
      el(id) { check(nodes.has(id), `missing SVG node ${id}`); return nodes.get(id); },
      button(text, fn, opts) {
        const node = new MockNode({ id: opts.id });
        node.textContent = text;
        node.addEventListener('click', () => fn(node));
        nodes.set(opts.id, node);
        return node;
      },
      register() {}, caption() {}, note() {}, say() {}, sfx() {},
      solved() { solved += 1; },
      drag(node, handlers) { node.dragHandlers = handlers; }
    };
    spec.steps[index].setup(ctx);
    return {
      node: (id) => nodes.get(id),
      click: (id) => nodes.get(id).fire('click'),
      key: (id, key, count = 1) => { for (let i = 0; i < count; i += 1) nodes.get(id).fire('keydown', key); },
      ready: () => solved
    };
  }
  let h = harness(1);
  h.click('cpRectCheck'); check(h.ready() === 0, 'rectangle wrong gate');
  h.key('cpRectHandle', 'ArrowLeft', 3); h.key('cpRectHandle', 'ArrowUp', 2);
  check(h.ready() === 0, 'rectangle needs confirmation');
  h.key('cpRectHandle', 'Enter'); check(h.ready() === 1, 'rectangle keyboard');
  h.key('cpRectHandle', ' '); check(h.ready() === 1, 'rectangle completion idempotent');
  h = harness(1);
  h.node('cpRectHandle').dragHandlers.move(89, 90);
  check(h.ready() === 0, 'rectangle drag pending drop');
  h.node('cpRectHandle').dragHandlers.end(); check(h.ready() === 1, 'rectangle drag');

  h = harness(3);
  h.click('cpMirrorCheck'); check(h.ready() === 0, 'mirror wrong gate');
  h.click('cpMirrorRight'); h.click('cpMirrorRight'); h.click('cpMirrorUp'); h.click('cpMirrorCheck');
  check(h.ready() === 0 && h.node('cpMirrorReadout').textContent.includes('1 מתוך 2'), 'both mirrors needed');
  h.click('cpAxisX'); h.key('cpMirrorHandle', 'ArrowLeft', 4); h.key('cpMirrorHandle', 'ArrowDown', 3);
  h.key('cpMirrorHandle', ' '); check(h.ready() === 1, 'mirror keyboard and buttons');
  h = harness(3);
  h.node('cpMirrorHandle').dragHandlers.move(285, 118); h.node('cpMirrorHandle').dragHandlers.end();
  check(h.ready() === 0, 'first drag mirror is insufficient');
  h.click('cpAxisX'); h.node('cpMirrorHandle').dragHandlers.move(117, 230); h.node('cpMirrorHandle').dragHandlers.end();
  check(h.ready() === 1, 'mirror drag');

  h = harness(5);
  h.key('cpNotchHandle', 'Enter'); check(h.ready() === 0, 'notch wrong gate');
  h.key('cpNotchHandle', 'ArrowLeft');
  check(h.node('cpNotchHandle').getAttribute('aria-valuenow') === '2', 'notch ARIA value');
  check(h.node('cpNotchHandle').getAttribute('aria-valuetext').includes('שטח שנותר 22'), 'notch ARIA area');
  check(h.ready() === 0, 'notch needs confirmation');
  h.key('cpNotchHandle', 'Enter'); check(h.ready() === 1, 'notch keyboard');
  h = harness(5); h.click('cpCutMore'); h.click('cpNotchCheck'); check(h.ready() === 1, 'notch buttons');
  h = harness(5); h.node('cpNotchHandle').dragHandlers.move(229);
  check(h.ready() === 0, 'notch drag pending drop');
  h.node('cpNotchHandle').dragHandlers.end(); check(h.ready() === 1, 'notch drag');
  return { passed: true, scenes: [1, 3, 5], triangleArea: 12, finalPolygonArea: 28, notchAreas: [23.5, 22, 19.5] };
}
