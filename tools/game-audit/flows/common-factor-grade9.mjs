/** גורם משותף: read-only lesson inspection, visible controls and real keyboard input. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (condition, message) => { if (!condition) throw new Error(`common-factor-grade9 flow: ${message}`); };
  const pause = async (ms = 250) => wait(ms);
  const snapshot = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    nextDisabled: document.querySelector('#next').disabled
  }));
  const expectStep = async (index, mode) => {
    const state = await snapshot();
    expect(state.idx === index && state.mode === mode, `expected ${mode} ${index}, found ${state.mode} ${state.idx}`);
    return state;
  };
  const next = async (index, mode) => {
    expect(!(await snapshot()).nextDisabled, 'forward control should be unlocked');
    await page.click('#next');
    await pause();
    await expectStep(index, mode);
  };
  const sliderValue = (id) => page.$eval('#' + id, (node) => ({
    value: Number(node.getAttribute('aria-valuenow')),
    text: node.getAttribute('aria-valuetext'),
    role: node.getAttribute('role'),
    tab: node.getAttribute('tabindex')
  }));
  const checkSlider = async (id, value, word) => {
    const state = await sliderValue(id);
    expect(state.value === value && state.text.includes(word), `${id} ARIA not updated: ${JSON.stringify(state)}`);
    expect(state.role === 'slider' && state.tab === '0', `${id} is not a focusable slider`);
  };
  const sceneLocked = async (index) => {
    const state = await expectStep(index, 'scene');
    expect(!state.ready && state.nextDisabled, `scene ${index} unlocked before completing its model`);
  };
  const sceneSolved = async (index) => {
    const state = await expectStep(index, 'scene');
    expect(state.ready && !state.nextDisabled, `scene ${index} did not unlock after the controls solved it`);
    const note = await page.$eval('#sceneNote', (node) => node.textContent.trim());
    expect(note.length > 20, `scene ${index} has no mathematical feedback`);
    log(`step ${index}: ready=${state.ready}; ${note}`);
  };
  const quiz = async (index, total) => {
    await expectStep(index, 'quiz');
    const option = await page.evaluate((i) => {
      const task = window.__lesson.steps[i];
      const correct = task.opts.findIndex((item) => item.c === true);
      return { correct, count: task.opts.length, hints: task.hints.length, correctCount: task.opts.filter((item) => item.c === true).length };
    }, index);
    expect(option.count === 4 && option.hints === 2 && option.correctCount === 1 && option.correct >= 0, `quiz ${index} has an invalid answer structure`);
    await page.click(`#opt${option.correct}`);
    await pause();
    const state = await expectStep(index, 'quiz');
    expect(state.done && !state.nextDisabled, `quiz ${index} did not accept its live correct option`);
    expect(state.total === total, `quiz ${index} score is ${state.total}, expected ${total}`);
    const feedback = await page.$eval('#fb', (node) => node.textContent.trim());
    expect(feedback.length > 20, `quiz ${index} has no full feedback`);
    log(`quiz ${index}: correct option ${option.correct}; ${state.total} points; ${feedback}`);
    await shot(`quiz-${index}-correct`);
  };

  await expectStep(0, 'intro');
  const title = await page.$eval('h1', (node) => node.textContent.trim());
  expect(title.includes('גורם משותף'), `unexpected title: ${title}`);
  expect((await snapshot()).total === 0, 'intro should have zero score');
  log(`viewport=${JSON.stringify(vp)}; step 0: ${title}`);
  await next(1, 'scene');

  // Numeric grouping: keyboard-only route, including a mathematically equivalent
  // but non-greatest candidate, without a pointer drag or internal-state write.
  await sceneLocked(1);
  await checkSlider('cfGroups', 0, '1');
  await page.focus('#cfGroups');
  await page.keyboard.press('Enter');
  await pause();
  await sceneLocked(1);
  await page.keyboard.press('End');
  await checkSlider('cfGroups', 3, '6');
  await sceneLocked(1);
  await page.keyboard.press('Space');
  await pause();
  await sceneSolved(1);
  expect((await snapshot()).total === 0, 'scenes should not award quiz points');
  await shot('numeric-groups-keyboard');
  await next(2, 'quiz');
  await quiz(2, 80);
  await next(3, 'scene');

  // Multiplicative rows: an over-large exponent is rejected; real visible
  // stepper buttons then supply the coefficient and minimum powers.
  await sceneLocked(3);
  await page.focus('#cfX');
  await page.keyboard.press('End');
  await checkSlider('cfX', 3, '3');
  await page.keyboard.press('Enter');
  await pause();
  await sceneLocked(3);
  const rejected = await page.$eval('#sceneNote', (node) => node.textContent.trim());
  expect(rejected.includes('אינה משותפת'), 'over-large exponent did not produce a reasoned rejection');
  await page.click('#cfX-minus');
  for (let k = 0; k < 3; k += 1) await page.click('#cfNumber-plus');
  for (let k = 0; k < 2; k += 1) await page.click('#cfY-plus');
  await checkSlider('cfNumber', 3, '6');
  await checkSlider('cfX', 2, '2');
  await checkSlider('cfY', 2, '2');
  await sceneLocked(3);
  await page.click('#cfMonomialCheck');
  await pause();
  await sceneSolved(3);
  const monomialCaption = await page.$eval('#sceneCap', (node) => node.textContent.trim());
  expect(monomialCaption.includes('6x²y²(2x − 3y + 1)'), 'monomial model did not show the verified factorization');
  expect((await snapshot()).total === 80, 'scene 3 should preserve the quiz score');
  await shot('common-monomial-buttons');
  await next(4, 'quiz');
  await quiz(4, 160);
  await next(5, 'scene');

  // Signed fan-out: repair the unit through keyboard, then inspect every branch.
  await sceneLocked(5);
  expect(await page.$eval('#cfOpenBranch', (node) => node.disabled), 'branch inspection should be gated by the unit repair');
  await page.focus('#cfUnit');
  await page.keyboard.press('Enter');
  await pause();
  await sceneLocked(5);
  await page.keyboard.press('ArrowRight');
  await checkSlider('cfUnit', 1, '1');
  await page.keyboard.press('Enter');
  await pause();
  await sceneLocked(5);
  expect(!(await page.$eval('#cfOpenBranch', (node) => node.disabled)), 'repair did not unlock the branch button');
  await page.focus('#cfOpenBranch');
  await page.keyboard.press('Enter');
  await pause();
  await sceneLocked(5);
  expect((await page.$eval('#cfBranches', (node) => node.textContent)).includes('−8x³'), 'first branch product missing');
  await page.keyboard.press('Space');
  await pause();
  await sceneLocked(5);
  expect((await page.$eval('#cfBranches', (node) => node.textContent)).includes('12x²'), 'second branch product missing');
  await page.click('#cfOpenBranch');
  await pause();
  await sceneSolved(5);
  const signedCaption = await page.$eval('#sceneCap', (node) => node.textContent.trim());
  expect(signedCaption.includes('−4x(2x² − 3x + 1)') && signedCaption.includes('−8x³ + 12x² − 4x'), 'signed fan-out failed to restore every original term');
  expect((await snapshot()).total === 160, 'scene 5 should preserve the quiz score');
  await shot('signed-distribution-all-branches');
  await next(6, 'quiz');
  await quiz(6, 240);
  await next(7, 'quiz');
  await quiz(7, 320);
  await next(8, 'finish');

  const final = await page.evaluate(() => ({
    total: window.__lesson.report().total,
    max: window.__lesson.maxScore(),
    formula: window.__lesson.steps[8].formula
  }));
  expect(final.total === 320 && final.max === 320, `expected 320/320, got ${final.total}/${final.max}`);
  expect(final.formula.includes('G(A + B + C)'), 'finish rule is missing');
  // Only the displayed score uses animation; forward gating never waits on it.
  await pause(1600);
  const displayed = await page.$eval('#scoreBig', (node) => Number(node.textContent));
  expect(displayed === 320, `finish displays ${displayed}, not 320`);
  log(`step 8 finish: ${final.total}/${final.max}; displayed=${displayed}`);
  await shot('finish-320');
}
