/** נושא 37: זרימה למסירה למתזמר; לא הופעלה בדפדפן בידי מחבר המפרט. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (condition, message) => {
    if (!condition) throw new Error(`triangle-30-60-90-grade9: ${message}`);
  };
  const pause = async (ms = 650) => wait(ms);
  // All lesson accesses below are read-only. No state or DOM edits unlock a step.
  const state = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    max: window.__lesson.maxScore(),
    nextDisabled: document.querySelector('#next').disabled
  }));
  const at = async (index, mode) => {
    const s = await state();
    expect(s.idx === index && s.mode === mode, `expected ${index} ${mode}, got ${s.idx} ${s.mode}`);
    return s;
  };
  const next = async () => {
    expect(!(await state()).nextDisabled, 'next remains disabled');
    await page.click('#next');
    await pause();
  };
  const handle = () => page.$eval('#t3090Handle', (el) => ({
    value: Number(el.getAttribute('aria-valuenow')),
    text: el.getAttribute('aria-valuetext'),
    tab: el.getAttribute('tabindex'),
    role: el.getAttribute('role')
  }));
  const ready = async (index, expected, why) => {
    const s = await at(index, 'scene');
    expect(s.ready === expected, `scene ${index}: ${why}`);
    expect(s.nextDisabled === !expected, `scene ${index}: next lock does not match readiness`);
    log(`scene ${index}: ready=${s.ready}; ${await page.$eval('#sceneNote', el => el.textContent.trim())}`);
  };
  const quiz = async (index, total) => {
    const initial = await at(index, 'quiz');
    expect(!initial.done && initial.nextDisabled, `quiz ${index} was already done or unlocked`);
    const option = await page.evaluate((i) => {
      const opts = window.__lesson.steps[i].opts;
      return {
        count: opts.length,
        marked: opts.filter(o => o.c === true).length,
        correct: opts.findIndex(o => o.c === true)
      };
    }, index);
    expect(option.count === 4 && option.marked === 1 && option.correct >= 0, `quiz ${index}: invalid options`);
    await page.click(`#opt${option.correct}`);
    await pause();
    const s = await at(index, 'quiz');
    expect(s.done && !s.nextDisabled, `quiz ${index} not solved by its live correct answer`);
    expect(s.total === total, `quiz ${index}: score ${s.total}, expected ${total}`);
    const feedback = await page.$eval('#fb', el => el.textContent.trim());
    expect(feedback.length > 15, `quiz ${index}: missing explanation`);
    log(`quiz ${index}: live option ${option.correct}; score=${s.total}; ${feedback}`);
    await shot(`quiz-${index}-correct`);
    await next();
  };

  const intro = await at(0, 'intro');
  expect(intro.total === 0 && intro.max === 320, 'unexpected initial score or maximum');
  log(`intro (${vp}): ${await page.$eval('h1', el => el.textContent.trim())}`);
  await next();

  // Scene 1: negative condition probe, then keyboard-only solve with Space.
  await at(1, 'scene');
  await ready(1, false, 'scene must start locked');
  expect((await handle()).value === 20, 'angle model did not start at twenty degrees');
  expect((await handle()).tab === '0' && (await handle()).role === 'slider', 'handle is not keyboard reachable');
  await page.focus('#t3090Handle');
  await page.keyboard.press('ArrowRight');
  expect((await handle()).value === 25, 'angle arrow did not add five degrees');
  await page.keyboard.press('Enter');
  await pause();
  await ready(1, false, 'twenty-five degrees must not satisfy the special-angle condition');
  await page.keyboard.press('ArrowRight');
  expect((await handle()).value === 30, 'angle arrow did not reach thirty degrees');
  await ready(1, false, 'changing a value alone must not bypass confirmation');
  await page.keyboard.press('Space');
  await pause();
  expect((await handle()).text.includes('6 ס״מ'), 'angle model must expose opposite side six in ARIA');
  await ready(1, true, 'Space did not solve the thirty-degree angle');
  await shot('angle-gate-keyboard');
  await next();
  await quiz(2, 80);

  // Scene 3: scale the actual drawing using visible buttons, not drag or state edits.
  await at(3, 'scene');
  await ready(3, false, 'scale scene must start locked');
  expect((await handle()).value === 2, 'scale model has the wrong initial short side');
  for (let n = 0; n < 3; n += 1) await page.click('[data-shift="1"]');
  expect((await handle()).value === 5, 'scale buttons did not reach short side five');
  expect((await handle()).text.includes('10 ס״מ'), 'scale ARIA must expose hypotenuse ten');
  expect(await page.$eval('#hypText', el => el.textContent) === '10', 'drawing does not show hypotenuse ten');
  await ready(3, false, 'scaling must still require confirmation');
  await page.click('[data-check]');
  await pause();
  await ready(3, true, 'visible check button did not solve scale model');
  await shot('side-ratio-buttons');
  await next();
  await quiz(4, 160);

  // Scene 5: inverse fixed-long-side model; up/down keys operate its vertical handle.
  await at(5, 'scene');
  await ready(5, false, 'inverse scene must start locked');
  expect((await handle()).value === 4, 'inverse model did not start at four');
  await page.click('[data-check]');
  await pause();
  await ready(5, false, 'incorrect candidate four must not unlock the inverse scene');
  await page.focus('#t3090Handle');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  expect((await handle()).value === 6, 'vertical handle arrows did not reach six');
  expect(await page.$eval('#longText', el => el.textContent) === '6√3', 'fixed long side changed');
  expect(await page.$eval('#angleC', el => el.textContent) === '30°', 'candidate does not satisfy the thirty-degree condition');
  await page.keyboard.press('Enter');
  await pause();
  await ready(5, true, 'Enter did not solve inverse model');
  expect(await page.$eval('#hypText', el => el.textContent) === '12', 'inverse model must produce hypotenuse twelve');
  await shot('inverse-ratio-keyboard');
  await next();
  await quiz(6, 240);
  await quiz(7, 320);

  const finish = await at(8, 'finish');
  expect(finish.total === 320 && finish.max === 320, `finish report ${finish.total}/${finish.max}, expected 320/320`);
  // Only the displayed counter is animated; mathematical progression never waits on animation.
  await pause(1500);
  const displayed = await page.$eval('#scoreBig', el => Number(el.textContent));
  expect(displayed === 320, `finish counter shows ${displayed} instead of 320`);
  log(`finish: report ${finish.total}/${finish.max}; display ${displayed}`);
  await shot('finish-320');
}
