/** תסריט להפעלת ההורה; אינו משנה מצב שיעור או DOM לצורך פתרון. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (ok, message) => { if (!ok) throw new Error(`bridge-to-highschool-grade9: ${message}`); };
  const pause = async (ms = 250) => wait(ms);
  const snapshot = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    max: window.__lesson.maxScore()
  }));
  const assertStep = async (idx, mode) => {
    const s = await snapshot();
    expect(s.idx === idx && s.mode === mode, `expected ${idx} ${mode}, found ${s.idx} ${s.mode}`);
    return s;
  };
  const assertGate = async (ready, message) => {
    const s = await snapshot();
    const disabled = await page.$eval('#next', (el) => el.disabled);
    expect(s.ready === ready && disabled === !ready, message);
  };
  const next = async (idx, mode) => {
    expect(await page.$eval('#next', (el) => !el.disabled), 'next unexpectedly disabled');
    await page.click('#next'); await pause(); await assertStep(idx, mode);
  };
  const answerQuiz = async (idx, expectedTotal, nextMode) => {
    await assertStep(idx, 'quiz');
    const option = await page.evaluate((i) => {
      const opts = window.__lesson.steps[i].opts;
      return { count: opts.length, correctCount: opts.filter((o) => o.c === true).length,
        index: opts.findIndex((o) => o.c === true), label: opts.find((o) => o.c === true)?.t };
    }, idx);
    expect(option.count === 4 && option.correctCount === 1 && option.index >= 0, `invalid live quiz ${idx}`);
    await page.click(`#opt${option.index}`); await pause();
    const s = await snapshot();
    const feedback = await page.$eval('#fb', (el) => el.textContent.trim());
    expect(s.done && s.total === expectedTotal && feedback.length > 0, `quiz ${idx} not accepted or score incorrect`);
    log(`quiz ${idx}: live correct=${option.index}, total=${s.total}; ${feedback}`);
    await shot(`quiz-${idx}-correct`);
    await next(idx + 1, nextMode);
  };

  const intro = await assertStep(0, 'intro');
  expect(intro.total === 0 && intro.max === 320, 'initial score or maximum incorrect');
  log(`viewport ${vp?.width || 'unknown'}; intro ready`);
  await next(1, 'scene');

  // Keyboard input reaches the forbidden input first; no forced sceneReady.
  await assertGate(false, 'scene 1 must start locked');
  await page.focus('#domainHandle');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  expect(await page.$eval('#domainHandle', (el) => el.getAttribute('aria-valuenow')) === '2', 'domain ARIA did not update');
  await page.keyboard.press('Enter'); await pause();
  await assertGate(false, 'checking forbidden input alone must not unlock scene 1');
  expect(await page.$eval('#sceneNote', (el) => el.textContent.includes('אסור')), 'forbidden input feedback missing');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space'); await pause();
  await assertGate(true, 'keyboard did not complete the forbidden/allowed comparison');
  expect(await page.$eval('#domainHandle', (el) => el.getAttribute('aria-valuenow')) === '3', 'expected legal input 3');
  await shot('domain-keyboard'); await next(2, 'quiz');
  await answerQuiz(2, 80, 'scene');

  await assertStep(3, 'scene'); await assertGate(false, 'scene 3 must start locked');
  await page.click('#factorCheck'); await pause();
  await assertGate(false, 'incorrect product must not solve scene 3');
  await page.click('#factorPlus'); await page.click('#factorCheck'); await pause();
  expect(await page.$eval('#factorCheck', (el) => el.getAttribute('aria-pressed')) === 'true', 'factor route not verified');
  await assertGate(false, 'factorization alone must not unlock two-method scene');
  await page.focus('#squareHandle'); await page.keyboard.press('ArrowRight');
  expect(await page.$eval('#squareHandle', (el) => el.getAttribute('aria-valuenow')) === '1', 'square parameter ARIA incorrect');
  await page.keyboard.press('Enter'); await pause();
  expect(await page.$eval('#squareCheck', (el) => el.getAttribute('aria-pressed')) === 'true', 'square route not verified');
  await assertGate(true, 'two matching methods did not unlock scene 3');
  expect(await page.$eval('#sceneNote', (el) => el.textContent.includes('−1') && el.textContent.includes('3')), 'two roots missing');
  await shot('two-methods-buttons-keyboard'); await next(4, 'quiz');
  await answerQuiz(4, 160, 'scene');

  await assertStep(5, 'scene'); await assertGate(false, 'scene 5 must start locked');
  await page.click('#graphPlus'); await page.click('#graphCheck'); await pause();
  expect(await page.$eval('#graphHandle', (el) => el.getAttribute('aria-valuenow')) === '4', 'expected height 4');
  expect(await page.$eval('#candidateDot', (el) => el.getAttribute('display')) === 'none', 'hole incorrectly rendered as legal intersection');
  await assertGate(false, 'hole comparison must not unlock without legal intersection');
  expect(await page.$eval('#sceneNote', (el) => el.textContent.includes('ללא פתרון')), 'hole verdict missing');
  await page.focus('#graphHandle'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('Space'); await pause();
  expect(await page.$eval('#graphHandle', (el) => el.getAttribute('aria-valuenow')) === '5', 'expected height 5');
  expect(await page.$eval('#candidateDot', (el) => el.getAttribute('display')) === 'inline', 'legal intersection missing');
  await assertGate(true, 'legal intersection after hole did not unlock scene 5');
  await shot('graph-hole-and-legal-intersection'); await next(6, 'quiz');
  await answerQuiz(6, 240, 'quiz');
  await answerQuiz(7, 320, 'finish');

  const final = await assertStep(8, 'finish');
  expect(final.total === 320 && final.max === 320, `expected 320/320, got ${final.total}/${final.max}`);
  await pause(1500); // Only the displayed score animation; never a scene unlock condition.
  expect(await page.$eval('#scoreBig', (el) => Number(el.textContent)) === 320, 'displayed finish score is not 320');
  log('finish: 320/320; all three scene gates and all four quizzes verified');
  await shot('finish-320');
}

/** בדיקת לוגיקה ללא דפדפן. ה־mock אינו הוכחת נגישות או רינדור אמיתי. */
export async function verifyStatic(specPath) {
  const fs = await import('node:fs');
  const vm = await import('node:vm');
  const { default: assert } = await import('node:assert/strict');
  const source = fs.readFileSync(specPath, 'utf8');
  let spec;
  vm.runInNewContext(source, { window: { NoamGame: {
    m(t) { assert(!/[\u0590-\u05ff]/.test(t)); return '\u2066' + t + '\u2069'; },
    palette: { ink: '#123', main: '#246', dark: '#135', soft: '#eef', line: '#ccd' },
    boot(s) { spec = s; }
  } } });
  assert.equal(spec.steps.length, 9); assert.equal(spec.skills.length, 4);
  assert.deepEqual(Array.from(spec.steps, (s) => s.mode), ['intro', 'scene', 'quiz', 'scene', 'quiz', 'scene', 'quiz', 'quiz', 'finish']);
  assert(Buffer.byteLength(source) <= 35000);
  assert(!/\b(fetch|XMLHttpRequest|require|import|export)\b/.test(source));
  for (const i of [2, 4, 6, 7]) {
    assert.equal(spec.steps[i].opts.length, 4);
    assert.equal(spec.steps[i].opts.filter((o) => o.c).length, 1);
    assert.equal(spec.steps[i].hints.length, 2);
  }
  function makeScene(index) {
    const nodes = new Map(), drags = {};
    let solvedCount = 0;
    class MockNode {
      constructor(id) { this.id = id; this.attrs = {}; this.listeners = {}; this.style = {}; this.textContent = ''; }
      setAttribute(k, v) { this.attrs[k] = String(v); }
      getAttribute(k) { return this.attrs[k]; }
      addEventListener(k, fn) { (this.listeners[k] ??= []).push(fn); }
      querySelector(sel) { const node = nodes.get(sel.slice(1)); assert(node, 'missing ' + sel); return node; }
      fire(type, key) { for (const fn of this.listeners[type] || []) fn({ key, preventDefault() {} }); }
    }
    const root = new MockNode('root');
    function parse(html) {
      for (const match of html.matchAll(/<([a-z]+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)) {
        const el = new MockNode(match[3]);
        for (const attr of match[2].matchAll(/([\w-]+)="([^"]*)"/g)) el.setAttribute(attr[1], attr[2]);
        nodes.set(el.id, el);
      }
    }
    const ctx = {
      extra(html) { parse(html); return root; }, draw: parse,
      svg: root,
      el(id) { assert(nodes.has(id), 'missing ' + id); return nodes.get(id); },
      drag(el, handlers) { drags[el.id] = handlers; }, register() {}, caption() {}, note() {}, sfx() {},
      solved() { solvedCount++; }
    };
    spec.steps[index].setup(ctx);
    assert.equal(root.getAttribute('role'), 'group');
    return {
      node: (id) => nodes.get(id), click: (id) => nodes.get(id).fire('click'),
      key: (id, key) => nodes.get(id).fire('keydown', key),
      drag: (id, x, y) => { drags[id].move(x, y); drags[id].end(); },
      ready: () => solvedCount
    };
  }
  let s = makeScene(1);
  assert.equal(s.ready(), 0); s.click('domainCheck'); assert.equal(s.ready(), 0);
  s.key('domainHandle', 'ArrowRight'); s.key('domainHandle', 'ArrowRight');
  assert.equal(s.node('domainHandle').getAttribute('aria-valuenow'), '2');
  s.key('domainHandle', 'Enter'); assert.equal(s.ready(), 0);
  s.key('domainHandle', 'ArrowRight'); s.key('domainHandle', ' '); assert.equal(s.ready(), 1);
  s = makeScene(1); s.drag('domainHandle', 250, 266); assert.equal(s.ready(), 0);
  s.drag('domainHandle', 299, 266); assert.equal(s.ready(), 1);
  s = makeScene(3); s.click('factorCheck'); assert.equal(s.ready(), 0);
  s.click('factorPlus'); s.click('factorCheck'); assert.equal(s.ready(), 0);
  assert.equal(s.node('factorCheck').getAttribute('aria-pressed'), 'true');
  s.key('squareHandle', 'ArrowRight'); s.key('squareHandle', 'Enter'); assert.equal(s.ready(), 1);
  s = makeScene(3); s.drag('squareHandle', 157, 356); assert.equal(s.ready(), 0);
  s.drag('factorHandle', 69, 172); assert.equal(s.ready(), 1); // גם p שווה מינוס שלוש תקף.
  s = makeScene(3); s.click('factorPlus'); s.click('factorCheck'); s.click('factorPlus');
  assert.equal(s.node('factorCheck').getAttribute('aria-pressed'), 'false');
  s.click('squarePlus'); s.click('squareCheck'); assert.equal(s.ready(), 0);
  s = makeScene(5); s.click('graphCheck'); assert.equal(s.ready(), 0);
  s.click('graphPlus'); s.click('graphCheck'); assert.equal(s.ready(), 0);
  assert.equal(s.node('candidateDot').getAttribute('display'), 'none');
  s.key('graphHandle', 'ArrowUp'); s.key('graphHandle', ' '); assert.equal(s.ready(), 1);
  assert.equal(s.node('candidateDot').getAttribute('display'), 'inline');
  s = makeScene(5); s.drag('graphHandle', 355, 164); assert.equal(s.ready(), 0);
  s.drag('graphHandle', 355, 130); assert.equal(s.ready(), 1);

  // חישוב עצמאי; אין קריאה של תשובת התוכן לצורך קביעת התוצאה.
  const g = (x) => x === 2 ? undefined : (x * x - 4) / (x - 2);
  assert.equal(g(2), undefined); assert.equal(g(3), 5); assert.equal(g(4), 6); assert.equal(g(-1), 1);
  for (let x = -6; x <= 6; x++) if (x !== 3) assert((x * x - 9) / (x - 3) === x + 3);
  const roots = (b, c) => [(-b - Math.sqrt(b * b - 4 * c)) / 2, (-b + Math.sqrt(b * b - 4 * c)) / 2];
  assert.deepEqual(roots(-2, -3), [-1, 3]); assert.deepEqual(roots(-4, -5), [-1, 5]);
  assert.deepEqual(roots(-1, -2), [-1, 2]);
  for (let p = -3; p <= 3; p++) if (p * (-2 - p) === -3) assert(p === 1 || p === -3);
  for (const x of [-1, 3]) { assert(x * x - 2 * x - 3 === 0); assert.equal((x - 1) ** 2, 4); }
  for (const x of [-1, 5]) { assert(x * x - 4 * x - 5 === 0); assert.equal((x - 2) ** 2, 9); }
  for (const pair of [[1, 5], [-5, 1], [-2, 6]]) assert(pair.some((x) => x * x - 4 * x - 5 !== 0));
  assert.deepEqual(roots(-1, -2).filter((x) => g(x) !== undefined && g(x) === x * x), [-1]);
  assert.equal([1, 2, 3, 4].filter((x) => g(x) === 4).length, 0);
  return {
    passed: true, specBytes: Buffer.byteLength(source),
    checked: 'shape, pure math, size, scene gates, button/key/drag callback logic, ARIA attributes, domains, roots and distractors',
    notChecked: 'real browser, layout, actual focus visibility, mobile targets, pointer capture, end-to-end 320-point flow'
  };
}
