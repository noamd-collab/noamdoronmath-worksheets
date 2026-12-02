/** Topic 33: visible buttons / keyboard only; __lesson is read-only throughout. */
export default async function (page, { vp, shot, wait, log }) {
  const slug = 'triangle-computational-geometry-grade9';
  const expect = (condition, message) => { if (!condition) throw new Error(`${slug} flow: ${message}`); };
  const pause = async (ms = 350) => wait(ms);
  const status = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    nextDisabled: document.querySelector('#next').disabled
  }));
  const at = async (idx, mode) => {
    const s = await status();
    expect(s.idx === idx && s.mode === mode, `expected ${idx} ${mode}, got ${s.idx} ${s.mode}`);
    return s;
  };
  const next = async () => {
    const before = await status();
    expect(!before.nextDisabled, `Next locked at step ${before.idx}`);
    await page.click('#next'); await pause();
    expect((await status()).idx === before.idx + 1, `Next failed at ${before.idx}`);
  };
  const assertLocked = async (index, why) => {
    const s = await at(index, 'scene');
    expect(!s.ready && s.nextDisabled, `${why}: scene ${index} unlocked prematurely`);
  };
  const assertReady = async (index) => {
    const s = await at(index, 'scene');
    expect(s.ready && !s.nextDisabled, `scene ${index} did not unlock Next`);
    const note = await page.$eval('#sceneNote', (el) => el.textContent.trim());
    expect(note.length > 15, `scene ${index} has no meaningful feedback`);
    log(`scene ${index}: ready=${s.ready}; ${note}`);
  };
  const sliderValue = (selector) => page.$eval(selector, (el) => Number(el.getAttribute('aria-valuenow')));
  const press = async (selector, key) => {
    await page.focus(selector);
    await page.keyboard.press(key);
    await pause(100);
  };

  await at(0, 'intro');
  const title = await page.$eval('h1', (el) => el.textContent.trim());
  expect(title.includes('גיאומטריה חישובית במשולש'), `unexpected h1: ${title}`);
  log(`intro: ${title}; viewport=${JSON.stringify(vp)}`);
  await next();

  await assertLocked(1, 'initial degenerate triangle');
  expect(await sliderValue('#sideHandle') === 12, 'scene 1 must start at the degenerate upper bound');
  await press('#sideHandle', 'Enter');
  await assertLocked(1, 'equality of two sides and the third');
  for (let i = 0; i < 4; i += 1) await press('#sideHandle', 'ArrowLeft');
  expect(await sliderValue('#sideHandle') === 8, 'keyboard did not shorten BC to 8');
  await assertLocked(1, 'side adjusted but not yet checked');
  await press('#sideHandle', 'Space');
  await assertReady(1);
  await shot('closure-keyboard');
  await next();

  const quiz = async (index, expectedTotal) => {
    const before = await at(index, 'quiz');
    expect(!before.done && before.nextDisabled, `quiz ${index} should require an answer`);
    const option = await page.evaluate((i) => {
      const opts = window.__lesson.steps[i].opts;
      return { correct: opts.findIndex((o) => o.c === true), count: opts.length, correctCount: opts.filter((o) => o.c === true).length };
    }, index);
    expect(option.count === 4 && option.correctCount === 1 && option.correct >= 0, `invalid live options at ${index}`);
    await page.click(`#opt${option.correct}`); await pause();
    const after = await at(index, 'quiz');
    expect(after.done && !after.nextDisabled, `quiz ${index} did not accept its live correct answer`);
    expect(after.total === expectedTotal, `quiz ${index}: expected score ${expectedTotal}, got ${after.total}`);
    const feedback = await page.$eval('#fb', (el) => el.textContent.trim());
    expect(feedback.length > 15, `quiz ${index} feedback missing`);
    log(`quiz ${index}: dynamic correct option=${option.correct}; total=${after.total}; ${feedback}`);
    await shot(`quiz-${index}-correct`);
    await next();
  };
  await quiz(2, 80);

  await assertLocked(3, 'initial angle chain');
  expect(await sliderValue('#angleHandle') === 45, 'scene 3 must start at B = 45 degrees');
  for (let i = 0; i < 3; i += 1) await page.click('#angleHandle-plus');
  expect(await sliderValue('#angleHandle') === 60, 'visible buttons did not set B = 60 degrees');
  const angleAria = await page.$eval('#angleHandle', (el) => el.getAttribute('aria-valuetext'));
  expect(angleAria.includes('70') && angleAria.includes('110'), 'live ARIA did not update interior/exterior angles');
  await assertLocked(3, 'angle adjusted but not yet checked');
  await press('#angleHandle', 'Enter');
  await assertReady(3);
  await shot('angle-chain-buttons-and-enter');
  await next();
  await quiz(4, 160);

  await assertLocked(5, 'initial height model');
  expect(await sliderValue('#heightHandle') === 9, 'scene 5 must start at height 9');
  const allAreaDisabled = () => page.evaluate(() => ['area-full', 'area-partial', 'area-double'].every((id) => document.getElementById(id).disabled));
  expect(await allAreaDisabled(), 'area answers enabled before height verification');
  await page.click('#heightHandle-check'); await pause();
  await assertLocked(5, 'incorrect height');
  expect(await allAreaDisabled(), 'incorrect height enabled area answers');
  for (let i = 0; i < 3; i += 1) await press('#heightHandle', 'ArrowUp');
  expect(await sliderValue('#heightHandle') === 12, 'keyboard did not raise height to 12');
  await press('#heightHandle-check', 'Space');
  await assertLocked(5, 'height alone is not the complete task');
  expect(!(await allAreaDisabled()), 'verified height did not open the visible area choices');
  await page.click('#area-partial'); await pause();
  await assertLocked(5, 'partial-base area must not pass');
  await press('#area-full', 'Enter');
  await assertReady(5);
  await shot('height-base-area-keyboard');
  await next();
  await quiz(6, 240);
  await quiz(7, 320);

  const finish = await at(8, 'finish');
  const max = await page.evaluate(() => window.__lesson.maxScore());
  expect(finish.total === 320 && max === 320, `expected finish 320/320, got ${finish.total}/${max}`);
  // Waiting here observes only the engine's score display, never a scene-unlocking condition.
  let displayed = 0;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    displayed = await page.$eval('#scoreBig', (el) => Number(el.textContent));
    if (displayed === 320) break;
    await pause(250);
  }
  expect(displayed === 320, `finish display is ${displayed}, not 320`);
  log(`finish: report=${finish.total}; maximum=${max}; displayed=${displayed}`);
  await shot('finish-320');
}
