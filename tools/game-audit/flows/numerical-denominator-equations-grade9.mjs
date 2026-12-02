/** Read-only lesson inspection; progression uses visible controls and real keyboard events. */
export default async function (page, { vp, shot, wait, log }) {
  const slug = 'numerical-denominator-equations-grade9';
  const expect = (ok, message) => { if (!ok) throw new Error(`${slug} flow: ${message}`); };
  const pause = async () => wait(350);
  const snapshot = () => page.evaluate(() => ({
    index: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    nextDisabled: document.querySelector('#next').getAttribute('aria-disabled') === 'true'
  }));
  const at = async (index, mode) => {
    const state = await snapshot();
    expect(state.index === index && state.mode === mode, `expected ${index} ${mode}, got ${state.index} ${state.mode}`);
    return state;
  };
  const next = async (index, mode) => {
    const state = await snapshot();
    expect(!state.nextDisabled, `next locked at step ${state.index}`);
    await page.click('#next');
    await pause();
    await at(index, mode);
  };
  const focus = async (selector) => {
    // Focus is a normal input action, not a lesson or DOM-state bypass.
    await page.focus(selector);
    expect(await page.$eval(selector, (el) => document.activeElement === el), `focus failed: ${selector}`);
  };
  const slider = async (selector, value) => {
    const result = await page.$eval(selector, (el) => ({
      value: Number(el.getAttribute('aria-valuenow')),
      text: el.getAttribute('aria-valuetext'),
      role: el.getAttribute('role'),
      tab: el.getAttribute('tabindex'),
      hitRadius: Number(el.querySelector('circle').getAttribute('r'))
    }));
    expect(result.value === value && result.text && result.role === 'slider' && result.tab === '0', `bad slider ARIA at ${selector}: ${JSON.stringify(result)}`);
    expect(result.hitRadius >= 40, `small SVG hit target at ${selector}`);
  };
  const controls = async () => {
    const buttons = await page.$$eval('#sceneExtra button, #sceneRow button', (nodes) => nodes.map((el) => {
      const rect = el.getBoundingClientRect();
      return { width: rect.width, height: rect.height, label: el.getAttribute('aria-label') || el.textContent.trim() };
    }));
    expect(buttons.length === 3, `expected minus, plus and check buttons; got ${buttons.length}`);
    expect(buttons.every((b) => b.width >= 44 && b.height >= 44 && b.label), `small or unlabeled controls at viewport ${JSON.stringify(vp)}: ${JSON.stringify(buttons)}`);
  };
  const sceneSolved = async (index, image) => {
    const state = await at(index, 'scene');
    expect(state.ready && !state.nextDisabled, `scene ${index} not solved/unlocked`);
    const note = await page.$eval('#sceneNote', (el) => el.textContent.trim());
    expect(note.length > 25, `scene ${index} lacks mathematical feedback`);
    log(`scene ${index}: ${note}`);
    await shot(image);
  };
  const quiz = async (index, expectedTotal, followingMode) => {
    const before = await at(index, 'quiz');
    expect(!before.done && before.nextDisabled, `quiz ${index} unlocked before answer`);
    const answer = await page.evaluate((i) => {
      const opts = window.__lesson.steps[i].opts;
      const count = opts.filter((o) => o.c === true).length;
      const correct = opts.findIndex((o) => o.c === true);
      return { count, correct, label: correct >= 0 ? opts[correct].t : null, options: opts.length };
    }, index);
    expect(answer.count === 1 && answer.options === 4 && answer.correct >= 0, `invalid live quiz ${index}`);
    await focus(`#opt${answer.correct}`);
    await page.keyboard.press('Enter');
    await pause();
    const after = await at(index, 'quiz');
    expect(after.done && !after.nextDisabled && after.total === expectedTotal, `quiz ${index} score/state mismatch: ${JSON.stringify(after)}`);
    const feedback = await page.$eval('#fb', (el) => el.textContent.trim());
    expect(feedback.length > 25, `quiz ${index} lacks feedback`);
    log(`quiz ${index}: live option ${answer.correct}, ${answer.label}; score=${after.total}; ${feedback}`);
    await shot(`quiz-${index}`);
    await next(index + 1, followingMode);
  };

  await at(0, 'intro');
  expect(await page.evaluate(() => window.__lesson.steps.length === 9 && window.__lesson.maxScore() === 320), 'invalid lesson structure');
  await shot('intro');
  await next(1, 'scene');
  await controls();
  await slider('#commonHandle', 1);
  expect(!(await snapshot()).ready && (await snapshot()).nextDisabled, 'scene 1 already solved');
  await focus('#commonHandle');
  await page.keyboard.press('Enter'); // 1 is not a common multiple.
  expect(!(await snapshot()).ready, 'incorrect common multiple unlocked scene 1');
  await page.keyboard.press('End');
  await slider('#commonHandle', 12);
  expect(!(await snapshot()).ready, 'selection alone bypassed the check');
  await page.keyboard.press('Enter');
  await sceneSolved(1, 'common-multiple-keyboard');
  await next(2, 'quiz');
  await quiz(2, 80, 'scene');

  await controls();
  await slider('#signHandle', 3);
  expect(!(await snapshot()).ready, 'scene 3 already solved');
  await page.click('#signHandleCheck'); // Positive 3 loses the minus.
  expect(!(await snapshot()).ready && (await snapshot()).nextDisabled, 'wrong sign unlocked scene 3');
  for (let i = 0; i < 6; i += 1) await page.click('#sceneExtra [data-shift="-1"]');
  await slider('#signHandle', -3);
  expect(await page.$eval('#signExpansion', (el) => el.textContent.trim()) === '−3x + 12', 'negative multiplier did not distribute to both terms');
  expect(!(await snapshot()).ready, 'scene 3 solved without check');
  await focus('#signHandleCheck');
  await page.keyboard.press('Space');
  await sceneSolved(3, 'signed-distribution-buttons');
  await next(4, 'quiz');
  await quiz(4, 160, 'scene');

  await controls();
  await slider('#substituteHandle', 0);
  expect(!(await snapshot()).ready, 'scene 5 already solved');
  await focus('#substituteHandle');
  for (let i = 0; i < 9; i += 1) await page.keyboard.press('ArrowRight');
  await slider('#substituteHandle', 9);
  await page.keyboard.press('Enter');
  expect(!(await snapshot()).ready && (await snapshot()).nextDisabled, 'x=9 incorrectly accepted');
  await page.keyboard.press('ArrowRight');
  await slider('#substituteHandle', 10);
  expect(await page.$eval('#checkATop', (el) => el.textContent.trim()) === '8', 'first numerator did not update');
  expect(await page.$eval('#checkBTop', (el) => el.textContent.trim()) === '12', 'second numerator did not update');
  expect(await page.$eval('#checkScaled', (el) => el.textContent.trim()) === '48 = 48', 'substitution rail mismatch');
  await page.keyboard.press('Space');
  await sceneSolved(5, 'substitution-keyboard');
  await next(6, 'quiz');
  await quiz(6, 240, 'quiz');
  await quiz(7, 320, 'finish');

  const finish = await at(8, 'finish');
  const maximum = await page.evaluate(() => window.__lesson.maxScore());
  expect(finish.total === 320 && maximum === 320, `finish score ${finish.total}/${maximum}, expected 320/320`);
  // Wait only for the decorative score display; progression never waits on animation.
  let displayed = 0;
  for (let attempt = 0; attempt < 15; attempt += 1) {
    displayed = await page.$eval('#scoreBig', (el) => Number(el.textContent));
    if (displayed === 320) break;
    await wait(200);
  }
  expect(displayed === 320, `finish displays ${displayed}, expected 320`);
  expect(await page.$eval('#finalEq', (el) => el.textContent.includes('⇔')), 'finish formula absent');
  log(`finish: ${finish.total}/${maximum}; display=${displayed}. No lesson state or DOM mutation was used.`);
  await shot('finish-320');
}
