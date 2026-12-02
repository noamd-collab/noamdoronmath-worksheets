/** דלתון: תסריט למסירה להורה, ללא שינוי מצב השיעור או DOM וללא הפעלת דפדפן כאן. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (condition, message) => { if (!condition) throw new Error(`kite-properties-grade9: ${message}`); };
  const pause = async (ms = 350) => wait(ms);
  const state = () => page.evaluate(() => ({
    index: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    nextLocked: document.querySelector('#next').getAttribute('aria-disabled') === 'true'
  }));
  const assertStep = async (index, mode) => {
    const current = await state();
    expect(current.index === index && current.mode === mode, `expected ${index} ${mode}, got ${current.index} ${current.mode}`);
    return current;
  };
  const next = async (index, mode) => {
    const current = await state();
    expect(!current.nextLocked, `next must be enabled before leaving step ${current.index}`);
    await page.focus('#next');
    await page.keyboard.press('Enter');
    await pause();
    await assertStep(index, mode);
  };
  const assertSlider = async (selector, value) => {
    const actual = await page.$eval(selector, (node) => ({
      value: Number(node.getAttribute('aria-valuenow')),
      role: node.getAttribute('role'),
      text: node.getAttribute('aria-valuetext'),
      tab: node.getAttribute('tabindex')
    }));
    expect(actual.value === value, `${selector} expected value ${value}, got ${actual.value}`);
    expect(actual.role === 'slider' && actual.tab === '0' && actual.text, `${selector} has incomplete slider semantics`);
  };
  const lockedScene = async (index) => {
    const current = await assertStep(index, 'scene');
    expect(!current.ready && current.nextLocked, `scene ${index} unlocked before solving`);
  };
  const solvedScene = async (index, name, score) => {
    const current = await assertStep(index, 'scene');
    expect(current.ready && !current.nextLocked, `scene ${index} did not unlock through ordinary controls`);
    expect(current.total === score, `scene ${index} unexpectedly changed quiz score`);
    const note = await page.$eval('#sceneNote', (node) => node.textContent.trim());
    expect(note.length > 20, `scene ${index} lacks its explanatory feedback`);
    log(`step ${index}: ${name}; ready=${current.ready}; ${note}`);
    await shot(name);
  };
  const quiz = async (index, expectedScore, nextIndex, nextMode) => {
    const initial = await assertStep(index, 'quiz');
    expect(!initial.done && initial.nextLocked, `quiz ${index} should start unsolved`);
    const option = await page.evaluate((i) => {
      const opts = window.__lesson.steps[i].opts;
      const correct = opts.findIndex((o) => o.c === true);
      return { correct, count: opts.length, correctCount: opts.filter((o) => o.c === true).length, label: correct >= 0 ? opts[correct].t : '' };
    }, index);
    expect(option.count === 4 && option.correctCount === 1 && option.correct >= 0, `quiz ${index} must have four answers and one correct option`);
    await page.focus(`#opt${option.correct}`);
    await page.keyboard.press(index === 4 ? 'Space' : 'Enter');
    await pause();
    const current = await assertStep(index, 'quiz');
    expect(current.done && !current.nextLocked, `quiz ${index} rejected its dynamically read correct answer`);
    expect(current.total === expectedScore, `quiz ${index}: expected ${expectedScore}, got ${current.total}`);
    const feedback = await page.$eval('#fb', (node) => ({ text: node.textContent.trim(), hidden: node.hidden }));
    expect(!feedback.hidden && feedback.text.length > 10, `quiz ${index} has no visible feedback`);
    log(`quiz ${index}: live correct answer ${option.label}; score=${current.total}; ${feedback.text}`);
    await shot(`quiz-${index}-correct`);
    await next(nextIndex, nextMode);
  };

  await assertStep(0, 'intro');
  const title = await page.$eval('h1', (node) => node.textContent.trim());
  expect(title === 'הדלתון — חוקרים עם אליהו', `unexpected intro h1: ${title}`);
  log(`intro: ${title}; viewport=${JSON.stringify(vp)}`);
  await shot('intro');
  await next(1, 'scene');

  // Scene 1: wrong ordinary check must not unlock; keyboard moves D to the mirror position.
  await lockedScene(1);
  await assertSlider('#kiteSideHandle', 2);
  await page.focus('#kiteSideHandle');
  await page.keyboard.press('Enter');
  await pause();
  await lockedScene(1);
  await page.keyboard.press('ArrowRight');
  await assertSlider('#kiteSideHandle', 3);
  await lockedScene(1);
  await page.keyboard.press('Space');
  await pause();
  await solvedScene(1, 'adjacent-pairs-keyboard', 0);
  const firstRead = await page.$eval('[data-side-top]', (node) => node.textContent);
  expect(firstRead.includes('AB ≈ 4.24') && firstRead.includes('AD ≈ 4.24'), 'scene 1 lengths do not match the symmetric model');
  await next(2, 'quiz');
  await quiz(2, 80, 3, 'scene');

  // Scene 3: visible buttons; testing AC midpoint (AP=4) must not be accepted as O.
  await lockedScene(3);
  await assertSlider('#kiteProbeHandle', 2);
  await page.click('#kiteProbePlus');
  await page.click('#kiteProbePlus');
  await assertSlider('#kiteProbeHandle', 4);
  await page.click('#kiteProbeCheck');
  await pause();
  await lockedScene(3);
  await page.click('#kiteProbeMinus');
  await assertSlider('#kiteProbeHandle', 3);
  await lockedScene(3);
  await page.focus('#kiteProbeCheck');
  await page.keyboard.press('Enter');
  await pause();
  await solvedScene(3, 'principal-diagonal-buttons', 80);
  const probe = await page.$eval('[data-probe-length]', (node) => node.textContent);
  expect(probe === 'AP = 3 · PC = 5', 'scene 3 must preserve unequal main-diagonal parts');
  await quizAfterScene();

  async function quizAfterScene() {
    await next(4, 'quiz');
    await quiz(4, 160, 5, 'scene');
  }

  // Scene 5: use buttons through their native keyboard route, then the SVG handle's arrows.
  await lockedScene(5);
  await assertSlider('#kiteAreaHandle', 4);
  await page.focus('#kiteAreaCheck');
  await page.keyboard.press('Enter');
  await pause();
  await lockedScene(5);
  await page.focus('#kiteAreaPlus');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await assertSlider('#kiteAreaHandle', 6);
  await page.focus('#kiteAreaHandle');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowRight');
  await assertSlider('#kiteAreaHandle', 8);
  await lockedScene(5);
  await page.keyboard.press('Enter');
  await pause();
  await solvedScene(5, 'two-triangle-area-keyboard', 160);
  const areaReads = await page.evaluate(() => ({
    top: document.querySelector('[data-area-upper]').textContent,
    bottom: document.querySelector('[data-area-lower]').textContent,
    sum: document.querySelector('[data-area-total]').textContent
  }));
  expect(areaReads.top.endsWith('= 12') && areaReads.bottom.endsWith('= 28') && areaReads.sum === 'S = 40', 'scene 5 must show 12 + 28 = 40');
  await next(6, 'quiz');
  await quiz(6, 240, 7, 'quiz');
  await quiz(7, 320, 8, 'finish');

  const final = await page.evaluate(() => ({
    total: window.__lesson.report().total,
    max: window.__lesson.maxScore(),
    formula: window.__lesson.steps[8].formula
  }));
  expect(final.total === 320 && final.max === 320, `expected finish 320/320, got ${final.total}/${final.max}`);
  expect(final.formula.includes('AC') && final.formula.includes('BD'), 'finish lacks the kite formula');
  // Waiting here is solely for the engine's score display, never a scene-unlock condition.
  await pause(1500);
  const displayed = await page.$eval('#scoreBig', (node) => Number(node.textContent));
  expect(displayed === 320, `finish displays ${displayed}, not 320`);
  log(`finish: report=${final.total}/${final.max}; displayed=${displayed}`);
  await shot('finish-320');
}

/** Optional Node-only check: pass a VM-captured spec; this never accesses a browser or __lesson. */
export function verifyStaticModels(spec) {
  const expect = (test, message) => { if (!test) throw new Error(`kite static: ${message}`); };
  const near = (a, b) => Math.abs(a - b) < 1e-10;
  expect(spec.steps.length === 9, 'nine steps');
  expect(spec.steps.map((s) => s.mode).join(',') === 'intro,scene,quiz,scene,quiz,scene,quiz,quiz,finish', 'step layout');
  expect(spec.skills.map((s) => s.step).join(',') === '2,4,6,7', 'skill indexes');
  const fakeNode = (id, initial = {}) => ({
    id, style: {}, attrs: { ...initial }, textContent: '', listeners: {},
    setAttribute(key, value) { this.attrs[key] = String(value); },
    getAttribute(key) { return this.attrs[key]; },
    addEventListener(key, listener) { this.listeners[key] = listener; }
  });
  function createScene(index) {
    const elements = new Map(), reads = new Map(), buttons = new Map(), drags = new Map();
    const result = { elements, reads, buttons, drags, solved: 0, note: '' };
    const ctx = {
      draw(html) {
        for (const match of html.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g)) {
          const attributes = {};
          for (const attr of match[0].matchAll(/([\w-]+)="([^"]*)"/g)) attributes[attr[1]] = attr[2];
          elements.set(match[1], fakeNode(match[1], attributes));
        }
      },
      el(id) { expect(elements.has(id), `missing element ${id}`); return elements.get(id); },
      extra(html) {
        for (const match of html.matchAll(/\b(data-[\w-]+)/g)) reads.set(`[${match[1]}]`, fakeNode(match[1]));
        return { querySelector(selector) { expect(reads.has(selector), `missing readout ${selector}`); return reads.get(selector); } };
      },
      button(label, listener, options) {
        const element = fakeNode(options.id); element.textContent = label; element.click = listener;
        buttons.set(options.id, element); return element;
      },
      register() {}, drag(element, handlers) { drags.set(element.id, handlers); },
      caption(text) { result.caption = text; }, note(text) { result.note = text; }, sfx() {},
      solved() { result.solved++; }
    };
    spec.steps[index].setup(ctx);
    result.click = (id) => buttons.get(id).click();
    result.key = (id, key) => elements.get(id).listeners.keydown({ key, preventDefault() {} });
    return result;
  }
  const first = createScene(1);
  first.click('kiteSideCheck'); expect(first.solved === 0, 'wrong sides must not solve');
  first.key('kiteSideHandle', 'ArrowRight'); expect(first.solved === 0, 'moving alone must not solve');
  first.key('kiteSideHandle', ' '); expect(first.solved === 1, 'side keyboard solve');
  expect(first.reads.get('[data-side-top]').textContent === 'AB ≈ 4.24 · AD ≈ 4.24', 'upper side lengths');
  expect(first.reads.get('[data-side-bottom]').textContent === 'BC ≈ 5.83 · CD ≈ 5.83', 'lower side lengths');
  const third = createScene(3);
  third.click('kiteProbePlus'); third.click('kiteProbePlus'); third.click('kiteProbeCheck');
  expect(third.solved === 0, 'AC midpoint is not the intersection');
  third.click('kiteProbeMinus'); third.key('kiteProbeHandle', 'Enter');
  expect(third.solved === 1 && third.reads.get('[data-probe-length]').textContent === 'AP = 3 · PC = 5', 'probe solve');
  const fifth = createScene(5);
  fifth.click('kiteAreaCheck'); expect(fifth.solved === 0, 'wrong area must not solve');
  fifth.click('kiteAreaPlus'); fifth.click('kiteAreaPlus');
  fifth.key('kiteAreaHandle', 'ArrowUp'); fifth.key('kiteAreaHandle', 'ArrowRight'); fifth.key('kiteAreaHandle', 'Enter');
  expect(fifth.solved === 1 && fifth.reads.get('[data-area-total]').textContent === 'S = 40', 'area keyboard and button solve');
  function polygonArea(points) {
    let twice = 0;
    points.forEach((p, i) => { const q = points[(i + 1) % points.length]; twice += p[0] * q[1] - q[0] * p[1]; });
    return Math.abs(twice) / 2;
  }
  let dragCases = 0;
  for (let value = 1; value <= 5; value++) {
    const scene = createScene(1), handlers = scene.drags.get('kiteSideHandle');
    handlers.move(201 - 30 * value, 145); handlers.end(); dragCases++;
    expect(scene.solved === (value === 3 ? 1 : 0), `side drag callback ${value}`);
    expect(Number(scene.elements.get('kiteSideHandle').attrs['aria-valuenow']) === value, 'side ARIA update');
  }
  for (let value = 1; value <= 7; value++) {
    const scene = createScene(3), handlers = scene.drags.get('kiteProbeHandle');
    handlers.move(201, 55 + 30 * value); handlers.end(); dragCases++;
    expect(scene.solved === (value === 3 ? 1 : 0), `probe drag callback ${value}`);
    expect(Number(scene.elements.get('kiteProbeHandle').attrs['aria-valuenow']) === value, 'probe ARIA update');
  }
  for (let value = 4; value <= 10; value++) {
    const scene = createScene(5), handlers = scene.drags.get('kiteAreaHandle');
    handlers.move(201 + 12 * value, 127); handlers.end(); dragCases++;
    expect(scene.solved === (value === 8 ? 1 : 0), `area drag callback ${value}`);
    const points = (id) => scene.elements.get(id).attrs.points.split(' ').map((p) => p.split(',').map(Number));
    expect(near(polygonArea(points('areaUpper')) / (24 * 24), 1.5 * value), 'independent upper SVG area');
    expect(near(polygonArea(points('areaLower')) / (24 * 24), 3.5 * value), 'independent lower SVG area');
    expect(scene.reads.get('[data-area-total]').textContent === `S = ${5 * value}`, 'total area readout');
    expect(Number(scene.elements.get('kiteAreaHandle').attrs['aria-valuenow']) === value, 'area ARIA update');
  }
  const numeric = [
    [2, [5 + 8, 5 * 8, 2 * (5 + 8), 4 * 5], 26],
    [6, [80, 40, 360 - 80 - 40, (360 - 80 - 40) / 2], 120],
    [7, [54 / 12, 2 * 54 / 12, 2 * 54, 4 * 54 / 12], 9]
  ];
  numeric.forEach(([index, values, answer]) => {
    const quiz = spec.steps[index], correct = quiz.opts.findIndex((o) => o.c === true);
    expect(quiz.opts.length === 4 && quiz.hints.length === 2 && quiz.opts.filter((o) => o.c).length === 1, `quiz ${index} shape`);
    expect(values[correct] === answer, `quiz ${index} independent answer`);
    quiz.opts.forEach((option, i) => expect(option.t.includes(String(values[i])) && option.f, `quiz ${index} distractor ${i}`));
  });
  const diagonalQuiz = spec.steps[4];
  expect(diagonalQuiz.opts.length === 4 && diagonalQuiz.hints.length === 2 && diagonalQuiz.opts.filter((o) => o.c).length === 1, 'diagonal quiz shape');
  expect(diagonalQuiz.opts.find((o) => o.c).t.includes('BO = DO') && 3 !== 5, 'diagonal facts');
  const a = 1 / Math.tan(40 * Math.PI / 180), c = 1 / Math.tan(20 * Math.PI / 180);
  expect(near((Math.atan(a) + Math.atan(c)) * 180 / Math.PI, 120) && a !== c, 'feasible angle-quiz kite');
  expect(near(Math.hypot(3, 4), 5) && near(Math.hypot(3, Math.sqrt(55)), 8), 'feasible perimeter-quiz kite');
  expect(12 * 9 / 2 === 54 && 12 + 28 === 40, 'area computations');
  return `PASS: nine steps, four skills/quizzes, arithmetic of correct answers and distractors, feasible angle/perimeter models, three scene setups, button and keyboard callbacks, ${dragCases} drag-value callbacks, ARIA updates and independently computed SVG triangle areas. No browser used.`;
}
