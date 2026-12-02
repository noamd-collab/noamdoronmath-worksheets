/** Read-only lesson inspection; actions use visible buttons or the real keyboard. Browser run belongs to the parent. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (condition, message) => {
    if (!condition) throw new Error(`triangle-area-grade9 flow: ${message}`);
  };
  const pause = async (ms = 350) => wait(ms);
  const state = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    maximum: window.__lesson.maxScore(),
    nextDisabled: document.querySelector('#next').disabled
  }));
  const readSlider = (id) => page.$eval(`#${id}`, (el) => ({
    value: Number(el.getAttribute('aria-valuenow')),
    text: el.getAttribute('aria-valuetext'),
    role: el.getAttribute('role'),
    tabindex: el.getAttribute('tabindex')
  }));
  const focusByTab = async (id) => {
    // Only real Tab input changes focus. evaluate never writes lesson state or DOM.
    for (let turn = 0; turn < 60; turn += 1) {
      if (await page.evaluate((target) => document.activeElement?.id === target, id)) return;
      await page.keyboard.press('Tab');
    }
    throw new Error(`triangle-area-grade9 flow: Tab could not reach ${id}`);
  };
  const expectStep = async (index, mode) => {
    const current = await state();
    expect(current.idx === index, `expected step ${index}, found ${current.idx}`);
    const actual = await page.evaluate((i) => window.__lesson.steps[i].mode, index);
    expect(actual === mode, `step ${index} should be ${mode}, found ${actual}`);
    log(`step ${index} ${mode}; score ${current.total}/${current.maximum}; viewport=${JSON.stringify(vp)}`);
    return current;
  };
  const expectLocked = async (index, message) => {
    const current = await state();
    expect(current.idx === index && !current.ready && current.nextDisabled, message);
  };
  const expectSolved = async (index) => {
    const current = await state();
    expect(current.idx === index && current.ready && !current.nextDisabled, `scene ${index} did not unlock next`);
    expect(await page.$eval('#sceneNote', (el) => el.textContent.trim().length > 0), `scene ${index} lacks feedback`);
  };
  const next = async (from) => {
    const current = await state();
    expect(current.idx === from && !current.nextDisabled, `next is locked or on the wrong step ${from}`);
    await page.click('#next'); await pause();
    expect((await state()).idx === from + 1, `next did not advance from ${from}`);
  };
  const answerQuiz = async (index, expectedTotal) => {
    await expectStep(index, 'quiz');
    const quiz = await page.evaluate((i) => {
      const live = window.__lesson.steps[i];
      return {
        answer: live.opts.findIndex((option) => option.c === true),
        correctCount: live.opts.filter((option) => option.c === true).length,
        optionCount: live.opts.length,
        hints: live.hints.length,
        labels: live.opts.map((option) => option.t)
      };
    }, index);
    expect(quiz.correctCount === 1 && quiz.optionCount === 4 && quiz.answer >= 0, `invalid live quiz ${index}`);
    expect(quiz.hints === 2, `quiz ${index} must have two hints`);
    await page.click(`#opt${quiz.answer}`); await pause();
    const result = await state();
    expect(result.idx === index && result.done && !result.nextDisabled, `correct answer was not accepted on ${index}`);
    expect(result.total === expectedTotal, `quiz ${index}: expected ${expectedTotal}, got ${result.total}`);
    expect(await page.$eval('#fb', (el) => el.textContent.trim().length > 0), `quiz ${index} lacks feedback`);
    log(`quiz ${index}: live option ${quiz.answer}, ${quiz.labels[quiz.answer]}; score=${result.total}`);
    await shot(`quiz-${index}-correct`);
    await next(index);
  };

  await expectStep(0, 'intro');
  expect((await state()).total === 0, 'a fresh run must start at zero points');
  log(await page.$eval('h1', (el) => el.textContent.trim()));
  await shot('intro'); await next(0);

  await expectStep(1, 'scene');
  await expectLocked(1, 'first scene should initially be locked');
  const footStart = await readSlider('taFoot');
  expect(footStart.role === 'slider' && footStart.tabindex === '0' && footStart.value === 2, 'invalid initial foot slider');
  expect(await page.$eval('#sceneSvg', (el) => el.getAttribute('role') === 'group'), 'SVG group must expose the slider');
  await focusByTab('taFoot');
  await page.keyboard.press('Enter'); await pause();
  await expectLocked(1, 'a nonperpendicular segment must not solve scene 1');
  for (let value = 3; value <= 6; value += 1) {
    await page.keyboard.press('ArrowRight');
    expect((await readSlider('taFoot')).value === value, `foot arrow did not reach ${value}`);
  }
  expect((await readSlider('taFoot')).text.includes('מאונך'), 'perpendicular ARIA feedback missing');
  await expectLocked(1, 'moving alone must not bypass confirmation');
  expect(await page.$eval('#taRightAngle', (el) => el.getAttribute('visibility') === 'visible'), 'right-angle mark missing');
  await page.keyboard.press('Enter'); await pause();
  await expectSolved(1); await shot('perpendicular-keyboard'); await next(1);
  await answerQuiz(2, 80);

  await expectStep(3, 'scene');
  await expectLocked(3, 'external-height scene should start locked');
  expect((await readSlider('taHeight')).value === 3, 'expected initial external height 3');
  await page.click('#taHeightCheck'); await pause();
  await expectLocked(3, 'wrong area must not unlock external-height scene');
  for (let value = 4; value <= 6; value += 1) {
    await page.click('#taHeightPlus');
    expect((await readSlider('taHeight')).value === value, `visible height button did not reach ${value}`);
  }
  const outside = await readSlider('taHeight');
  expect(outside.text.includes('27') && outside.text.includes('מחוץ'), 'external altitude/area ARIA did not update');
  await expectLocked(3, 'height changes alone must not bypass area check');
  await focusByTab('taHeightCheck');
  await page.keyboard.press('Space'); await pause();
  await expectSolved(3); await shot('external-height-buttons-space'); await next(3);
  await answerQuiz(4, 160);

  await expectStep(5, 'scene');
  await expectLocked(5, 'equal-area scene should initially be locked');
  expect((await readSlider('taApex')).value === 6, 'expected initial apex at 6');
  await page.click('#taEqualReason'); await pause();
  await expectLocked(5, 'a reason alone must not bypass the two measurements');
  await focusByTab('taApex');
  await page.keyboard.press('Enter'); await pause();
  await expectLocked(5, 'one interior measurement must not solve scene 5');
  expect(await page.$eval('[data-status]', (el) => el.textContent.includes('פנימי: נרשמה')), 'interior observation missing');
  await page.keyboard.press('Home');
  expect((await readSlider('taApex')).value === -1, 'Home did not move apex outside AB');
  expect((await readSlider('taApex')).text.includes('חיצוני'), 'external-height ARIA missing');
  await page.keyboard.press('Space'); await pause();
  await expectLocked(5, 'two measurements need the full mathematical reason');
  expect(await page.$eval('[data-status]', (el) => el.textContent.includes('חיצוני: נרשמה')), 'external observation missing');
  await page.click('#taCongruentReason'); await pause();
  await expectLocked(5, 'equal area must not be accepted as proof of congruence');
  await page.click('#taEqualReason'); await pause();
  await expectSolved(5); await shot('equal-area-internal-external'); await next(5);
  await answerQuiz(6, 240);
  await answerQuiz(7, 320);

  const finish = await expectStep(8, 'finish');
  expect(finish.total === 320 && finish.maximum === 320, `expected finish 320/320, got ${finish.total}/${finish.maximum}`);
  await pause(1800);
  const shown = await page.$eval('#scoreBig', (el) => Number(el.textContent));
  expect(shown === 320, `displayed finish score should be 320, found ${shown}`);
  expect(await page.evaluate(() => Boolean(window.__lesson.steps[8].formula)), 'closing formula missing');
  log(`finish verified: ${finish.total}/${finish.maximum}, displayed=${shown}`);
  await shot('finish-320');
}
