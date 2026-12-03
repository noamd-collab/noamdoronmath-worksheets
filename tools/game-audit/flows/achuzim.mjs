// משחק אחוזים בחיים עם אליהו — full no-pointer flow; no lesson state writes.
export default async function (page, { vp, shot, log }) {
  const expect = (ok, text) => { if (!ok) throw new Error(`achuzim(${vp}): ${text}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson;
    return { idx: L.state.idx, mode: L.steps[L.state.idx].mode,
      ready: L.state.sceneReady, done: L.state.done, total: L.report().total };
  });
  const text = (sel) => page.$eval(sel, e => e.textContent.trim());
  const value = () => page.$eval('#grab', e => Number(e.getAttribute('aria-valuenow')));
  const activate = async (selector, times = 1) => {
    await page.waitForSelector(selector, { visible: true, timeout: 10000 });
    await page.focus(selector);
    for (let i = 0; i < times; i++) await page.keyboard.press('Enter');
  };
  const step = async (idx, mode) => {
    await page.waitForFunction((n) => window.__lesson.state.idx === n, { timeout: 10000 }, idx);
    const s = await state();
    expect(s.mode === mode, `step ${idx} mode ${s.mode}, expected ${mode}`);
    log(`step ${idx} ${mode}: ${JSON.stringify(s)}`);
  };
  const next = async (idx, mode) => { await activate('#next'); await step(idx, mode); };
  const unsolved = async () => {
    expect(!(await state()).ready, 'scene unexpectedly ready before target');
    expect(await page.$eval('#next', e => e.getAttribute('aria-disabled')) === 'true', 'next not gated');
  };
  const solved = async (idx, target, readings) => {
    expect(await value() === target, `step ${idx} slider did not reach ${target}`);
    expect((await state()).ready, `step ${idx} target did not unlock scene`);
    expect(await page.$eval('#next', e => e.getAttribute('aria-disabled')) === 'false', 'next remained gated');
    for (const [sel, expected] of Object.entries(readings)) {
      expect(await text(sel) === expected, `${sel}: expected ${expected}, got ${await text(sel)}`);
    }
    log(`scene ${idx} PASS: value=${target}; sceneReady=true; ${JSON.stringify(readings)}`);
    await shot(`scene-${idx}-solved`);
  };
  const quiz = async (idx) => {
    await step(idx, 'quiz');
    const correct = await page.evaluate(() => {
      const L = window.__lesson;
      return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    expect(correct >= 0, `quiz ${idx} has no answer key`);
    await activate(`#opt${correct}`);
    expect((await state()).done, `quiz ${idx} did not accept actual visible option`);
    log(`quiz ${idx} PASS: correct option ${correct}; total=${(await state()).total}`);
    await shot(`quiz-${idx}-correct`);
  };

  await step(0, 'intro');
  log(`title=${await text('#title')}`);
  await next(1, 'scene');
  await unsolved();
  expect(await value() === 0, 'grid initial value not zero');
  await page.$eval('#grab', e => e.focus());
  await page.keyboard.press('PageUp');
  await page.keyboard.press('PageUp');
  expect(await value() === 20, 'grid PageUp increments failed');
  await unsolved();
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
  await solved(1, 25, { '[data-v="n"]': '25', '[data-v="p"]': '25%', '[data-v="a"]': '50 ₪' });
  await next(2, 'quiz');
  await quiz(2);
  await next(3, 'scene');
  await unsolved();
  await activate('#sceneExtra [data-d="5"]', 3);
  expect(await value() === 15, 'price stepper did not reach 15');
  await unsolved();
  await activate('#sceneExtra [data-d="5"]');
  await solved(3, 20, { '[data-v="p"]': '20%', '[data-v="s"]': '30 ₪', '[data-v="a"]': '120 ₪', '#payTxt': '120 ₪' });
  await next(4, 'quiz');
  await quiz(4);
  await next(5, 'scene');
  await unsolved();
  await activate('#sceneExtra [data-d="5"]', 4);
  expect(await value() === 20, 'reverse stepper did not reach 20');
  await unsolved();
  await page.$eval('#grab', e => e.focus());
  await page.keyboard.press('ArrowUp');
  await solved(5, 25, { '[data-v="p"]': '25%', '[data-v="s"]': '15', '[data-v="t"]': '60' });
  await next(6, 'quiz');
  await quiz(6);
  await next(7, 'quiz');
  await quiz(7);
  await next(8, 'finish');
  expect((await state()).total === 320, `final score ${(await state()).total}, expected 320`);
  // renderFinish briefly writes 320 before finishFx starts its count-up.
  // Also require count-up and finite entrance animations to have completed.
  await page.waitForFunction(() => {
    const L = window.__lesson;
    const pending = document.querySelector('#card').getAnimations({ subtree: true })
      .some(a => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity);
    return L.counting === false && !pending
      && document.querySelector('#scoreBig').textContent.trim() === '320';
  }, { timeout: 15000 });
  await page.waitForSelector('#panelFinish', { visible: true });
  expect((await text('#title')).includes('סיימת את אחוזים בחיים'), 'completion heading missing');
  log('FINISH PASS: step=8; score=320; expected=320; four quizzes correct; three scenes solved by real controls');
  await shot('final');
}
