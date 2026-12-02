/** נושא 25: תסריט למסירת אימות להורה. לא הופעל בדפדפן בידי הכותב. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (condition, message) => {
    if (!condition) throw new Error(`pythagoras-applications-grade9 flow: ${message}`);
  };
  const pause = async (ms = 180) => wait(ms);
  const state = () => page.evaluate(() => ({
    index: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    max: window.__lesson.maxScore()
  }));
  const assertStep = async (index, mode) => {
    const current = await state();
    expect(current.index === index && current.mode === mode,
      `expected ${index}/${mode}, found ${current.index}/${current.mode}`);
    return current;
  };
  const next = async () => {
    expect(await page.$eval('#next', (node) => !node.disabled), 'next should be enabled');
    await page.click('#next');
    await pause(400);
  };
  // Focusing the real control is an input preparation, not a lesson or DOM-state mutation.
  const focusHandle = async (selector) => {
    await page.$eval(selector, (node) => node.focus());
    expect(await page.$eval(selector, (node) => document.activeElement === node), `focus missing on ${selector}`);
    expect(await page.$eval(selector, (node) => node.getAttribute('role') === 'slider' && node.getAttribute('tabindex') === '0'),
      `missing slider semantics on ${selector}`);
  };
  const assertValue = async (selector, value) => {
    const aria = await page.$eval(selector, (node) => ({ now: Number(node.getAttribute('aria-valuenow')), text: node.getAttribute('aria-valuetext') }));
    expect(aria.now === value && Boolean(aria.text), `expected accessible value ${value}, found ${JSON.stringify(aria)}`);
  };
  const sceneLocked = async (index) => {
    const current = await assertStep(index, 'scene');
    expect(!current.ready, `scene ${index} should not be solved initially`);
    expect(await page.$eval('#next', (node) => node.disabled), `scene ${index} next should be locked`);
  };
  const sceneSolved = async (index, name) => {
    const current = await assertStep(index, 'scene');
    expect(current.ready, `scene ${index} did not accept the constructed model`);
    expect(await page.$eval('#next', (node) => !node.disabled), `scene ${index} next stayed locked`);
    const note = await page.$eval('#sceneNote', (node) => node.textContent.trim());
    expect(note.length > 25, `scene ${index} missing mathematical explanation`);
    log(`scene ${index}, ${name}: ready=${current.ready}; ${note}`);
    await shot(`${name}-solved`);
    await next();
  };
  const answerQuiz = async (index, expectedTotal) => {
    await assertStep(index, 'quiz');
    const option = await page.evaluate((i) => {
      const opts = window.__lesson.steps[i].opts;
      const correct = opts.findIndex((item) => item.c === true);
      return { correct, count: opts.length, correctCount: opts.filter((item) => item.c === true).length,
        feedback: correct < 0 ? '' : opts[correct].f };
    }, index);
    expect(option.count === 4 && option.correctCount === 1 && option.correct >= 0, `quiz ${index} invalid live options`);
    await page.click(`#opt${option.correct}`);
    await pause(350);
    const current = await state();
    expect(current.done, `quiz ${index} correct option not accepted`);
    expect(current.total === expectedTotal, `quiz ${index} expected total ${expectedTotal}, got ${current.total}`);
    const feedback = await page.$eval('#fb', (node) => node.textContent.trim());
    expect(feedback.length > 15, `quiz ${index} feedback missing`);
    log(`quiz ${index}: live correct option ${option.correct}; total=${current.total}; ${feedback}`);
    await shot(`quiz-${index}-correct`);
    await next();
  };

  await assertStep(0, 'intro');
  expect(await page.$eval('h1', (node) => node.textContent.includes('פיתגורס — שימושים במציאות עם אליהו')), 'incorrect assigned h1');
  log(`viewport: ${JSON.stringify(vp)}; intro verified`);
  await next();

  await sceneLocked(1);
  // Verify that a premature visible check cannot unlock the scene.
  await page.click('#modelCheck');
  expect(!(await state()).ready, 'incomplete courtyard diagonal was accepted');
  await focusHandle('#courtHandle');
  await assertValue('#courtHandle', 6);
  for (let i = 0; i < 6; i += 1) await page.keyboard.press('ArrowRight');
  await assertValue('#courtHandle', 12);
  expect(!(await state()).ready, 'moving alone should not replace the explicit model check');
  await page.keyboard.press('Enter');
  await sceneSolved(1, 'courtyard-keyboard');
  await answerQuiz(2, 80);

  await sceneLocked(3);
  await assertValue('#ladderHandle', 3);
  for (let i = 0; i < 3; i += 1) await page.click('#modelPlus');
  await assertValue('#ladderHandle', 6);
  expect(!(await state()).ready, 'ladder should require confirmation');
  await focusHandle('#ladderHandle');
  await page.keyboard.press('Space');
  await sceneSolved(3, 'ladder-buttons-space');
  await answerQuiz(4, 160);

  await sceneLocked(5);
  await focusHandle('#cableHandle');
  await assertValue('#cableHandle', 2);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowDown');
  await assertValue('#cableHandle', 2);
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowUp');
  await assertValue('#cableHandle', 5);
  expect(await page.$eval('#helperAngle', (node) => node.getAttribute('display') === 'inline'), 'right-angle mark should appear only on horizontal helper');
  expect(!(await state()).ready, 'cable should require confirmation');
  await page.click('#modelCheck');
  await sceneSolved(5, 'cable-hidden-triangle');
  await answerQuiz(6, 240);
  await answerQuiz(7, 320);

  const finish = await assertStep(8, 'finish');
  expect(finish.total === 320 && finish.max === 320, `expected 320/320, found ${finish.total}/${finish.max}`);
  // This wait concerns the engine's displayed score only; no scene unlock uses animation.
  for (let i = 0; i < 30; i += 1) {
    if (await page.$eval('#scoreBig', (node) => Number(node.textContent)) === 320) break;
    await pause(100);
  }
  expect(await page.$eval('#scoreBig', (node) => Number(node.textContent)) === 320, 'finish displayed score is not 320');
  log(`finish ${finish.total}/${finish.max}; all nine steps completed using real controls`);
  await shot('finish-320');
}
