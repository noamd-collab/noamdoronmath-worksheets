/** Play-through rational-equations-grade9 using visible controls and keyboard only. */
export default async function (page, { vp, shot, wait, log }) {
  const read = (sel) => page.$eval(sel, (el) => (el.textContent || '').trim()).catch(() => null);
  const expect = (ok, message) => { if (!ok) throw new Error(`rational-equations flow: ${message}`); };
  const click = async (sel, count = 1) => {
    for (let i = 0; i < count; i += 1) {
      await page.click(sel);
      await wait(120);
    }
    await wait(450);
    log(`click ${sel} ×${count}: step=${await page.evaluate(() => window.__lesson.state.idx)}, cue=${await read('#cue')}`);
  };
  const press = async (key) => {
    await page.keyboard.press(key);
    await wait(450);
    log(`key ${key}: cue=${await read('#cue')}, note=${await read('#sceneNote')}`);
  };
  const takeQuiz = async (idx) => {
    const answerIndex = await page.evaluate((stepIndex) =>
      window.__lesson.steps[stepIndex].opts.findIndex(o => o.c), idx);
    expect(answerIndex >= 0, `step ${idx} has no live correct option`);
    await click(`#opt${answerIndex}`);
    const feedback = await read('#fb');
    expect(feedback && !feedback.startsWith('נסה שוב'), `step ${idx} did not accept its live correct answer`);
    log(`quiz ${idx}: answer from __lesson.steps[${idx}].opts.findIndex(o => o.c)=${answerIndex}; ${feedback}`);
    await shot(`quiz-${idx}-answered`);
    await click('#next');
  };

  const start = await read('h1');
  expect(start && start.includes('משוואות רציונליות'), 'intro title is missing');
  log(`start (${vp}): ${start}; ${await read('#heroEq')}`);
  await shot('intro');
  await click('#next');
  expect(await page.evaluate(() => window.__lesson.state.idx) === 1, 'intro did not advance to domain scene');

  // Scene 1 is solved entirely by keyboard arrows and Enter.
  await page.evaluate(() => document.querySelector('#choiceKeys').focus());
  await press('ArrowLeft');
  await press('Enter');
  const domainReady = await page.evaluate(() => window.__lesson.state.sceneReady);
  expect(domainReady, 'arrow-selected domain answer did not solve scene 1');
  log(`scene 1 solved by keyboard: ${await read('#sceneNote')}`);
  await shot('domain-keyboard-solved');
  await click('#next');

  await takeQuiz(2);

  expect(await page.evaluate(() => window.__lesson.state.idx) === 3, 'did not reach equivalent-equation scene');
  await click('#choiceBtn0');
  expect(await page.evaluate(() => window.__lesson.state.sceneReady), 'equivalent equation scene was not solved');
  log(`scene 3: ${await read('#sceneNote')}`);
  await shot('equivalent-equation-solved');
  await click('#next');

  await takeQuiz(4);

  expect(await page.evaluate(() => window.__lesson.state.idx) === 5, 'did not reach substitution scene');
  await click('#choiceBtn0');
  expect(await page.evaluate(() => window.__lesson.state.sceneReady), 'substitution scene was not solved');
  log(`scene 5: ${await read('#sceneNote')}`);
  await shot('substitution-solved');
  await click('#next');

  await takeQuiz(6);
  await takeQuiz(7);

  const finalState = await page.evaluate(() => ({
    index: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    total: window.__lesson.report().total,
    max: window.__lesson.maxScore()
  }));
  expect(finalState.index === 8 && finalState.mode === 'finish', 'game did not reach step 8 finish');
  expect(finalState.total === 320 && finalState.max === 320, `expected 320/320, got ${finalState.total}/${finalState.max}`);
  log(`finished: ${finalState.total}/${finalState.max}; ${await read('#finalEq')}`);
  await shot('finish-320');

  // The practice machine starts with a known equation whose valid answer is 5.
  await click('#bonusToggle');
  const bonusVisible = await page.$eval('#bonus', (el) => !el.hidden).catch(() => false);
  expect(bonusVisible, 'practice bonus did not open');
  await click('#bonusPlus', 10);
  expect((await read('#bonusGuess')) === '5', 'bonus stepper did not reach the initial answer 5');
  await click('#bonusCheck');
  const bonusResult = await read('#bonusResult');
  expect(bonusResult && bonusResult.includes('נכון'), `bonus check did not accept answer 5: ${bonusResult}`);
  log(`bonus checked: ${bonusResult}; total remains ${await page.evaluate(() => window.__lesson.report().total)}`);
  await shot('bonus-checked');
}
