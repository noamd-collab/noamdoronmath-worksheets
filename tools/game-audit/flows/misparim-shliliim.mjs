export default async function (page, { vp, shot, log }) {
  const expect = (ok, msg) => { if (!ok) throw new Error(`misparim-shliliim: ${msg}`); };
  const state = () => page.evaluate(() => { const L = window.__lesson; return { idx: L.state.idx, ready: L.state.sceneReady, busy: L.state.busy, done: L.state.done, mode: L.steps[L.state.idx].mode }; });
  const at = async (idx, mode) => {
    await page.waitForFunction((i) => window.__lesson?.state.idx === i, { timeout: 6000 }, idx);
    const s = await state(); expect(s.mode === mode, `step ${idx} expected ${mode}: ${JSON.stringify(s)}`);
    log(`step ${idx} ${mode} reached via controls`);
  };
  const activate = async (selector) => {
    await page.waitForSelector(selector, { visible: true, timeout: 6000 });
    await page.waitForFunction((s) => !document.querySelector(s)?.disabled, { timeout: 6000 }, selector);
    await page.focus(selector);
    await page.keyboard.press('Enter');
  };
  const next = async (idx, mode) => { await activate('#next'); await at(idx, mode); };
  const solved = async (idx) => {
    await page.waitForFunction((i) => window.__lesson.state.idx === i && window.__lesson.state.sceneReady && !window.__lesson.state.busy, { timeout: 8000 }, idx);
    expect(await page.$eval('#next', (b) => !b.disabled), `scene ${idx} next locked after solving`);
    log(`scene ${idx} ready=true busy=false; next unlocked`);
    await shot(`scene-${idx}-solved`);
  };
  const quiz = async (idx) => {
    await at(idx, 'quiz');
    const answer = await page.evaluate(() => { const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex((o) => o.c); });
    expect(answer >= 0, `quiz ${idx} has no answer key`);
    await activate(`#opt${answer}`);
    await page.waitForFunction(() => window.__lesson.state.done, { timeout: 6000 });
    const s = await state(); expect(s.idx === idx && s.done, `quiz ${idx} not done`);
    log(`quiz ${idx} correct via native option Enter`);
  };
  await at(0, 'intro');
  log(`${vp}: משחק מספרים שליליים עם אליהו; zero pointer flow`);
  await next(1, 'scene');
  expect(!(await state()).ready, 'elevator prematurely solved');
  expect((await page.$eval('#cabT', (e) => e.textContent)) === '−3', 'initial elevator floor');
  await activate('#sceneRow button:nth-child(1)'); // +5 from -3 to 2
  await solved(1);
  expect((await page.$eval('#cabT', (e) => e.textContent)) === '2', 'elevator did not reach 2');
  log('scene 1 elevator -3 + 5 = 2 verified');
  await next(2, 'quiz'); await quiz(2);
  await next(3, 'scene');
  expect(!(await state()).ready, 'distance prematurely solved');
  // Exercise both on-screen steppers and the keyboard handle without a pointer.
  await activate('#sceneRow button:nth-child(2)'); // blue -1 -> 0
  await page.$eval('#pA', (e) => e.focus());
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowUp');
  expect((await page.$eval('#pA', (e) => e.getAttribute('aria-valuenow'))) === '2', 'blue endpoint not 2');
  await activate('#sceneRow button:nth-child(3)'); // orange 3 -> 2
  await page.$eval('#pB', (e) => e.focus());
  for (let n = 0; n < 7; n++) await page.keyboard.press('ArrowLeft');
  await solved(3);
  expect((await page.$eval('#pB', (e) => e.getAttribute('aria-valuenow'))) === '-5', 'orange endpoint not -5');
  expect((await page.$eval('#dist', (e) => e.textContent)) === '+7', 'distance not +7');
  log('scene 3 blue=2 orange=-5 difference=+7 verified; buttons and arrow keys');
  await next(4, 'quiz'); await quiz(4);
  await next(5, 'scene');
  expect(!(await state()).ready, 'flip prematurely solved');
  expect(await page.$eval('#sceneRow button:nth-child(2)', (b) => b.disabled), 'drive enabled before flip');
  await activate('#sceneRow button:nth-child(1)');
  await page.waitForFunction(() => !document.querySelector('#sceneRow button:nth-child(2)').disabled, { timeout: 6000 });
  expect(!(await state()).ready, 'flip alone must not solve scene');
  expect(await page.$eval('#say1', (e) => e.textContent.includes('ימינה')), 'flip direction not right');
  await activate('#sceneRow button:nth-child(2)');
  await solved(5);
  expect((await page.$eval('#dotT', (e) => e.textContent)) === '2', 'drive did not reach 2');
  log('scene 5 flip-then-drive guards and -4 - (-6) = 2 verified');
  await next(6, 'quiz'); await quiz(6);
  await next(7, 'quiz'); await quiz(7);
  await next(8, 'finish');
  const report = await page.evaluate(() => window.__lesson.report());
  expect(report.total === 320, `score ${report.total}, expected 320`);
  log(`FINAL idx=8 mode=finish score=${report.total}/320; report=${JSON.stringify(report)}`);
  // Finish entrance starts asynchronously; wait past its 1300ms counter and star entrance.
  await new Promise((resolve) => setTimeout(resolve, 2000));
  await page.waitForFunction(() => !window.__lesson.counting && document.querySelector('#scoreBig')?.textContent === '320', { timeout: 6000 });
  await shot('final');
}
