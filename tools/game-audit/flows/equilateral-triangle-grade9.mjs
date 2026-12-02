/** Topic 22: visible controls and keyboard only; lesson state is read-only. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (ok, message) => { if (!ok) throw new Error(`equilateral-triangle-grade9 flow: ${message}`); };
  const pause = async () => wait(120);
  const read = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    canNext: window.__lesson.canNext(),
    total: window.__lesson.report().total,
    max: window.__lesson.maxScore()
  }));
  const at = async (index, mode, ready) => {
    const state = await read();
    expect(state.idx === index && state.mode === mode, `expected ${index} ${mode}, got ${state.idx} ${state.mode}`);
    if (ready !== undefined) expect(state.canNext === ready, `step ${index} next readiness expected ${ready}, got ${state.canNext}`);
    return state;
  };
  const next = async () => {
    expect((await read()).canNext, 'attempted to advance before genuine completion');
    expect(await page.$eval('#next', (el) => !el.disabled), 'visible next button is disabled');
    await page.click('#next'); await pause();
  };
  const key = async (selector, value) => {
    await page.focus(selector);
    await page.keyboard.press(value);
    await pause();
  };
  const value = (selector) => page.$eval(selector, (el) => Number(el.getAttribute('aria-valuenow')));
  const solved = async (index, name) => {
    const state = await at(index, 'scene', true);
    expect(state.ready, `scene ${index} did not unlock through normal controls`);
    log(`scene ${index} ${name}; ready=${state.ready}; viewport=${vp}`);
    await shot(`scene-${index}-${name}`);
    await next();
  };
  const quiz = async (index, expectedTotal) => {
    await at(index, 'quiz', false);
    const answer = await page.evaluate((i) => {
      const opts = window.__lesson.steps[i].opts;
      const correct = opts.findIndex((option) => option.c === true);
      return { count: opts.length, marked: opts.filter((option) => option.c === true).length, correct, text: correct < 0 ? '' : opts[correct].t };
    }, index);
    expect(answer.count === 4 && answer.marked === 1 && answer.correct >= 0, `invalid live quiz ${index}`);
    await page.click(`#opt${answer.correct}`); await pause();
    const state = await at(index, 'quiz', true);
    expect(state.done, `quiz ${index} did not accept its live correct option`);
    expect(state.total === expectedTotal, `quiz ${index}: score ${state.total}, expected ${expectedTotal}`);
    expect(await page.$eval('#fb', (el) => el.textContent.trim().length > 0), `quiz ${index} missing feedback`);
    log(`quiz ${index}: live option ${answer.correct}, ${answer.text}; score=${state.total}`);
    await shot(`quiz-${index}-correct`);
    await next();
  };

  const intro = await at(0, 'intro', true);
  expect(intro.total === 0 && intro.max === 320, 'intro score must be 0/320');
  expect(await page.$eval('h1', (el) => el.textContent.trim() === 'משולש שווה־צלעות עם אליהו'), 'unexpected intro title');
  await next();

  await at(1, 'scene', false);
  expect(await value('#eq-angle-probe') === 0, 'probe must begin at A');
  await page.click('#eq-angle-A'); await pause();
  await at(1, 'scene', false);
  expect(await page.$eval('#eq-angle-A', (el) => el.getAttribute('aria-pressed') === 'true'), 'A was not inspected');
  await key('#eq-angle-probe', 'ArrowRight');
  expect(await value('#eq-angle-probe') === 1, 'right arrow did not select B');
  await at(1, 'scene', false);
  await key('#eq-angle-probe', 'Space');
  expect(await page.$eval('#eq-angle-label-1', (el) => el.textContent === '60°'), 'Space did not inspect B');
  await at(1, 'scene', false);
  await key('#eq-angle-probe', 'ArrowRight');
  expect(await value('#eq-angle-probe') === 2, 'right arrow did not select C');
  await key('#eq-angle-probe', 'Enter');
  expect(await page.$eval('#eq-angle-probe', (el) => el.getAttribute('aria-valuetext').includes('60')), 'probe ARIA was not updated');
  expect(await page.$$eval('[id^="eq-angle-label-"]', (els) => els.length === 3 && els.every((el) => el.textContent === '60°')), 'not all three angles were revealed');
  await solved(1, 'three-angles');
  await quiz(2, 80);

  await at(3, 'scene', false);
  expect(await value('#eq-foot-handle') === 3, 'D must start at BD=3');
  await page.click('#eq-foot-check'); await pause();
  await at(3, 'scene', false);
  await page.click('#eq-foot-right'); await page.click('#eq-foot-right'); await pause();
  expect(await value('#eq-foot-handle') === 5, 'visible shifts did not move D to BD=5');
  await key('#eq-foot-handle', 'ArrowRight');
  expect(await value('#eq-foot-handle') === 6, 'keyboard did not put D at the midpoint');
  await at(3, 'scene', false);
  expect(await page.$eval('#eq-right-angle', (el) => el.getAttribute('display') === 'inline'), 'midpoint did not reveal perpendicularity');
  expect(await page.$eval('#eq-bd-label', (el) => el.textContent === 'BD = 6'), 'incorrect left half');
  expect(await page.$eval('#eq-dc-label', (el) => el.textContent === 'DC = 6'), 'incorrect right half');
  await key('#eq-foot-check', 'Space');
  expect(await page.$eval('#sceneNote', (el) => el.textContent.includes('צלע־צלע־צלע')), 'missing full congruence reasoning');
  await solved(3, 'one-segment-three-roles');
  await quiz(4, 160);

  await at(5, 'scene', false);
  expect(await value('#eq-side-handle') === 4, 'size must start at side=4');
  await key('#eq-side-handle', 'Enter');
  await at(5, 'scene', false);
  await page.click('#eq-side-more'); await pause();
  expect(await value('#eq-side-handle') === 6, 'visible size button did not increase all three sides');
  await key('#eq-side-handle', 'ArrowRight');
  expect(await value('#eq-side-handle') === 8, 'right arrow did not increase side to 8');
  await key('#eq-side-handle', 'ArrowUp');
  expect(await value('#eq-side-handle') === 10, 'up arrow did not increase side to 10');
  await key('#eq-side-handle', 'ArrowRight');
  expect(await value('#eq-side-handle') === 12, 'size did not reach side=12');
  await at(5, 'scene', false);
  expect(await page.$eval('[data-eq-side-values]', (el) => el.textContent.includes('h² = 108') && el.textContent.includes('S = 36√3')), 'height/area model is not correct at side=12');
  expect(await page.$eval('#eq-side-handle', (el) => el.getAttribute('aria-valuetext').includes('36')), 'area ARIA did not update');
  await key('#eq-side-handle', 'Enter');
  await solved(5, 'height-and-area');
  await quiz(6, 240);
  await quiz(7, 320);

  const finish = await at(8, 'finish', true);
  expect(finish.total === 320 && finish.max === 320, `expected finish 320/320, got ${finish.total}/${finish.max}`);
  const rows = await page.evaluate(() => window.__lesson.report().rows.map((row) => ({ step: row.step, pts: row.pts })));
  expect(rows.length === 4 && rows.every((row) => row.pts === 80), 'four skills must each earn 80');
  // Only the displayed score may animate; no scene completion depends on waiting.
  await wait(1600);
  expect(await page.$eval('#scoreBig', (el) => Number(el.textContent) === 320), 'displayed final score is not 320');
  log('finish reached through controls only; all four quizzes answered dynamically; 320/320');
  await shot('finish-320');
}
