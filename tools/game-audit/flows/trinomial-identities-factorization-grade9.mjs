/** נושא 42: תסריט למסירת ההורה בלבד; אינו מפעיל דפדפן בעצמו. */
export default async function (page, { vp, shot, wait, log }) {
  const slug = 'trinomial-identities-factorization-grade9';
  const expect = (condition, message) => { if (!condition) throw new Error(`${slug}: ${message}`); };
  const pause = async (ms = 120) => wait(ms);
  // window.__lesson is read-only throughout: no state writes, DOM edits or engine-method calls.
  const snapshot = () => page.evaluate(() => ({
    index: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    max: window.__lesson.maxScore(),
    gate: document.querySelector('#next').getAttribute('aria-disabled')
  }));
  const at = async (index, mode) => {
    const result = await snapshot();
    expect(result.index === index && result.mode === mode, `expected ${index} ${mode}, found ${result.index} ${result.mode}`);
    return result;
  };
  const keyOn = async (selector, key = 'Enter') => {
    await page.focus(selector);
    expect(await page.$eval(selector, el => el === document.activeElement), `focus did not reach ${selector}`);
    await page.keyboard.press(key);
    await pause();
  };
  const next = async () => {
    expect((await snapshot()).gate === 'false', 'next is not unlocked');
    await keyOn('#next');
  };
  const closed = async (index) => {
    const result = await at(index, 'scene');
    expect(!result.ready && result.gate === 'true', `scene ${index} unlocked prematurely`);
    await keyOn('#next');
    expect((await snapshot()).index === index, `scene ${index} bypassed its gate`);
  };
  const solved = async (index, expectedScore, name) => {
    const result = await at(index, 'scene');
    expect(result.ready && result.gate === 'false', `scene ${index} did not unlock`);
    expect(result.total === expectedScore, `scene ${index} changed quiz points`);
    expect(await page.$eval('#sceneNote', el => Boolean(el.textContent.trim())), `scene ${index} lacks feedback`);
    log(`שלב ${index}: ${name}; המשך פתוח; ניקוד ${result.total}`);
    await shot(`scene-${index}-${name}`);
    await next();
  };
  const ariaValue = async (id, value) => {
    const aria = await page.$eval('#' + id, el => ({
      now: Number(el.getAttribute('aria-valuenow')),
      text: el.getAttribute('aria-valuetext'),
      role: el.getAttribute('role'),
      tab: el.getAttribute('tabindex')
    }));
    expect(aria.now === value && aria.role === 'slider' && aria.tab === '0' && Boolean(aria.text), `${id}: ARIA did not update to ${value}`);
  };
  const controlSizes = async () => {
    const bad = await page.evaluate(() => Array.from(document.querySelectorAll('#sceneExtra button,#sceneRow button'))
      .filter(el => !el.hidden && el.getBoundingClientRect().width > 0)
      .filter(el => el.getBoundingClientRect().width < 44 || el.getBoundingClientRect().height < 44)
      .map(el => ({ id: el.id, width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height })));
    expect(bad.length === 0, `scene buttons below 44px: ${JSON.stringify(bad)}`);
  };
  const answerQuiz = async (index, totalBefore) => {
    const before = await at(index, 'quiz');
    expect(!before.done && before.gate === 'true' && before.total === totalBefore, `quiz ${index}: incorrect opening state`);
    const quiz = await page.evaluate(i => {
      const q = window.__lesson.steps[i];
      return { correct: q.opts.findIndex(o => o.c === true), count: q.opts.length, hints: q.hints.length,
        fullFeedback: q.opts.every(o => Boolean(o.f)), correctCount: q.opts.filter(o => o.c === true).length };
    }, index);
    expect(quiz.correct >= 0 && quiz.count === 4 && quiz.correctCount === 1 && quiz.hints === 2 && quiz.fullFeedback,
      `quiz ${index}: invalid live options, feedback or hints`);
    // Engine IDs use the original option index, even after display-order shuffling.
    await keyOn(`#opt${quiz.correct}`, index === 4 ? 'Space' : 'Enter');
    const after = await at(index, 'quiz');
    expect(after.done && after.gate === 'false' && after.total === totalBefore + 80, `quiz ${index}: correct answer rejected`);
    expect(await page.$eval('#fb', el => !el.hidden && Boolean(el.textContent.trim())), `quiz ${index}: missing feedback`);
    log(`שלב ${index}: תשובה נכונה דינמית ${quiz.correct}; ניקוד ${after.total}`);
    await shot(`quiz-${index}-correct`);
    await next();
  };

  await at(0, 'intro');
  expect((await snapshot()).total === 0 && (await snapshot()).max === 320, 'intro score does not start at 0/320');
  expect(await page.$eval('#title', el => el.textContent.trim()) === 'כפל מקוצר וטרינום — מפרקים עם אליהו', 'intro title differs from the brief');
  await shot('intro');
  await next();

  await closed(1);
  await controlSizes();
  await ariaValue('squareHandle', 1);
  await keyOn('#squareHandle', 'Enter'); // A wrong parameter must not open next.
  await closed(1);
  await keyOn('#squareHandle', 'ArrowRight');
  await keyOn('#squareHandle', 'ArrowUp');
  await keyOn('#squareHandle', 'ArrowRight');
  await ariaValue('squareHandle', 4);
  expect(!(await snapshot()).ready, 'moving the square parameter alone should still require checking');
  await keyOn('#squareHandle', 'Space');
  expect(await page.$eval('#squareTermC', el => el.textContent) === '16', 'square corner is not 16');
  await solved(1, 0, 'square-keyboard');
  await answerQuiz(2, 0);

  await closed(3);
  await controlSizes();
  // Native visible buttons, activated from the keyboard, must use the same setters as drag.
  await keyOn('#routeSquare');
  await keyOn('#conjHandleCheck');
  await closed(3);
  await keyOn('#routeDifference', 'Space');
  expect(await page.$eval('#routeDifference', el => el.getAttribute('aria-pressed')) === 'true', 'route selection ARIA not updated');
  await keyOn('#conjHandlePlus');
  await keyOn('#conjHandlePlus', 'Space');
  await ariaValue('conjHandle', 3);
  expect(await page.$eval('#conjCrossP', el => el.textContent) === '6y', 'positive cross term is not 6y');
  expect(await page.$eval('#conjCrossN', el => el.textContent) === '−6y', 'negative cross term is not minus 6y');
  expect(await page.$eval('#conjConstant', el => el.textContent) === '−9', 'constant is not minus 9');
  await keyOn('#conjHandleCheck');
  await solved(3, 80, 'conjugates-buttons');
  await answerQuiz(4, 80);

  await closed(5);
  await controlSizes();
  await ariaValue('pairHandle', 0);
  await keyOn('#pairHandleCheck');
  await closed(5);
  // Exercise End/Home and both arrow directions, then verify the non-square signed pair.
  await keyOn('#pairHandle', 'End');
  await ariaValue('pairHandle', 5);
  await keyOn('#pairHandle', 'Home');
  await ariaValue('pairHandle', 0);
  await keyOn('#pairHandle', 'ArrowRight');
  await keyOn('#pairHandle', 'ArrowRight');
  await keyOn('#pairHandle', 'ArrowRight');
  await keyOn('#pairHandle', 'ArrowLeft');
  await ariaValue('pairHandle', 2);
  await keyOn('#pairHandlePlus', 'Space');
  await ariaValue('pairHandle', 3);
  expect(await page.$eval('#pairFactors', el => el.textContent) === '(x − 4)(x + 5)', 'signed factors did not update');
  expect(await page.$eval('#pairPx', el => el.textContent) === '−4x' && await page.$eval('#pairQx', el => el.textContent) === '5x', 'signed middle terms wrong');
  await keyOn('#pairHandle', 'Enter');
  await solved(5, 160, 'signed-pairs-mixed');
  await answerQuiz(6, 160);
  await answerQuiz(7, 240);

  const final = await at(8, 'finish');
  expect(final.total === 320 && final.max === 320, `finish is ${final.total}/${final.max}, not 320/320`);
  expect(await page.$eval('#finalEq', el => Boolean(el.textContent.trim())), 'finish lacks formulas');
  // This wait is only for the engine's score-display animation, never a progression condition.
  await pause(1600);
  expect(await page.$eval('#scoreBig', el => Number(el.textContent)) === 320, 'displayed score is not 320');
  await shot('finish-320');
  log(`הגעה ל־finish עם 320/320; ${vp || 'גודל תצוגה נקבע בידי ההורה'}`);
}

/** בדיקת Node: הרחבות פולינומים ומדמה מצומצם של API המנוע; לא בדיקת DOM אמיתי. */
export async function verifyLocally(specPath) {
  const { readFileSync } = await import('node:fs');
  const vm = await import('node:vm');
  const { default: assert } = await import('node:assert/strict');
  let spec;
  vm.runInNewContext(readFileSync(specPath, 'utf8'), { window: { NoamGame: {
    m: text => { assert(!/[\u0590-\u05ff]/.test(text)); return '\u2066' + text + '\u2069'; },
    palette: { ink: '#111', main: '#123', dark: '#222', line: '#777', soft: '#eee' },
    boot: value => { spec = value; }
  } } });
  assert.deepEqual(Array.from(spec.steps, s => s.mode), ['intro', 'scene', 'quiz', 'scene', 'quiz', 'scene', 'quiz', 'quiz', 'finish']);
  assert.equal(spec.skills.length, 4);
  const targets = { 2: [9, -30, 25], 4: [16, 0, -81], 6: [1, -2, -35], 7: [1, -6, 8] };
  const expansions = [];
  for (const index of [2, 4, 6, 7]) {
    const quiz = spec.steps[index];
    assert.equal(quiz.opts.length, 4); assert.equal(quiz.hints.length, 2);
    quiz.opts.forEach((option, optionIndex) => {
      const expression = option.t.match(/\u2066([^\u2069]+)\u2069/)[1];
      const js = expression.replace(/−/g, '-').replace(/√8/g, 'Math.sqrt(8)').replace(/²/g, '**2')
        .replace(/(\d)([xyzt])/g, '$1*$2').replace(/\)\(/g, ')*(');
      const evaluate = Function('x', 'y', 'z', 't', 'return (' + js + ')');
      const run = n => evaluate(n, n, n, n);
      const constant = run(0), linear = (run(1) - run(-1)) / 2;
      const quadratic = (run(1) + run(-1)) / 2 - constant;
      const coefficients = [quadratic, linear, constant];
      const correct = coefficients.every((value, i) => Math.abs(value - targets[index][i]) < 1e-8);
      assert.equal(Boolean(option.c), correct, `quiz ${index} option ${optionIndex}`);
      for (let n = -8; n <= 8; n++) assert(Math.abs(run(n) - (quadratic * n * n + linear * n + constant)) < 1e-7);
      assert(option.f);
      expansions.push({ step: index, option: optionIndex, expression, coefficients, correct });
    });
  }
  class ElementStub {
    constructor(id) { this.id = id; this.attrs = {}; this.events = {}; this.style = {}; this.textContent = ''; this.disabled = false; }
    setAttribute(key, value) { this.attrs[key] = String(value); }
    getAttribute(key) { return this.attrs[key]; }
    addEventListener(key, handler) { this.events[key] = handler; }
  }
  const scene = index => {
    const elements = new Map(), drags = new Map();
    let solveCount = 0;
    const parse = html => {
      for (const tag of html.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g)) {
        const el = new ElementStub(tag[1]);
        for (const attr of tag[0].matchAll(/([\w-]+)="([^"]*)"/g)) el.setAttribute(attr[1], attr[2]);
        elements.set(el.id, el);
      }
    };
    const get = id => { assert(elements.has(id), `missing ${id}`); return elements.get(id); };
    const context = {
      draw: parse, el: get,
      extra: html => { parse(html); return { querySelector: selector => get(selector.slice(1)) }; },
      button: (label, handler, opts) => { const el = new ElementStub(opts.id); el.events.click = handler; elements.set(el.id, el); return el; },
      register() {}, drag: (el, handlers) => drags.set(el.id, handlers), caption() {}, note() {}, say() {}, sfx() {}, burst() {},
      solved: () => { solveCount++; }
    };
    spec.steps[index].setup(context);
    return {
      get, count: () => solveCount,
      key: (id, key) => get(id).events.keydown({ key, preventDefault() {} }),
      click: id => { const el = get(id); assert(!el.disabled); el.events.click(); },
      drag: (id, x) => { assert(drags.has(id)); drags.get(id).move(x); drags.get(id).end(); }
    };
  };
  const routes = [];
  for (const method of ['keyboard', 'buttons', 'drag']) {
    for (const [index, id, start, target] of [[1, 'squareHandle', 1, 4], [3, 'conjHandle', 1, 3], [5, 'pairHandle', 0, 3]]) {
      const test = scene(index);
      assert.equal(test.count(), 0); assert.equal(test.get(id).getAttribute('tabindex'), '0');
      test.key(id, 'Enter'); assert.equal(test.count(), 0);
      if (index === 3) {
        test.click('routeSquare'); test.click(id + 'Check'); assert.equal(test.count(), 0);
        test.click('routeDifference'); assert.equal(test.get('routeDifference').getAttribute('aria-pressed'), 'true');
      }
      if (method === 'keyboard') { for (let n = start; n < target; n++) test.key(id, 'ArrowRight'); test.key(id, ' '); }
      if (method === 'buttons') { for (let n = start; n < target; n++) test.click(id + 'Plus'); test.click(id + 'Check'); }
      if (method === 'drag') { const min = index === 5 ? 0 : 1; test.drag(id, 56 + (target - min) * 290 / (5 - min)); }
      assert.equal(test.count(), 1, `scene ${index} ${method}`);
      assert.equal(Number(test.get(id).getAttribute('aria-valuenow')), target);
      test.key(id, 'Enter'); assert.equal(test.count(), 1, 'success must be idempotent');
      routes.push({ step: index, method, passed: true });
    }
  }
  for (const [index, id] of [[1, 'squareHandle'], [3, 'conjHandle'], [5, 'pairHandle']]) {
    const test = scene(index);
    test.key(id, 'End'); test.key(id, 'ArrowUp'); assert.equal(Number(test.get(id).getAttribute('aria-valuenow')), 5);
    test.key(id, 'Home'); test.key(id, 'ArrowDown'); assert.equal(Number(test.get(id).getAttribute('aria-valuenow')), index === 5 ? 0 : 1);
  }
  return { passed: true, expansions, routes, boundarySuites: 3, caveat: 'Node API stubs only; browser accessibility and actual DOM were not tested.' };
}
