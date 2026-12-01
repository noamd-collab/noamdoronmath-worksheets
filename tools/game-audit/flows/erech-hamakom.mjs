/** Complete zero-pointer flow: native buttons and the SVG keyboard handle. */
export default async function (page, { vp, shot = async () => {}, wait, log = () => {} }) {
  const expect = (ok, m) => { if (!ok) throw new Error(`erech-hamakom (${vp}): ${m}`); };
  const text = (s) => page.$eval(s, (e) => e.textContent.trim());
  const state = () => page.evaluate(() => ({ idx: window.__lesson.state.idx, ready: window.__lesson.state.sceneReady, done: window.__lesson.state.done }));
  const press = async (s, n = 1) => {
    for (let i = 0; i < n; i++) {
      await page.waitForFunction((sel) => { const e = document.querySelector(sel); return e && !e.disabled && e.getClientRects().length; }, { timeout: 10000 }, s);
      await page.focus(s); await page.keyboard.press('Enter');
    }
  };
  const at = (i) => page.waitForFunction((idx) => window.__lesson.state.idx === idx && !window.__lesson.state.busy, { timeout: 10000 }, i);
  const next = async (i) => { await press('#next'); await at(i); };
  const solved = async (i, mode) => {
    await page.waitForFunction((m) => m === 'scene' ? window.__lesson.state.sceneReady : window.__lesson.state.done, { timeout: 10000 }, mode);
    const s = await state(); expect(s.idx === i && (mode === 'scene' ? s.ready : s.done), `step ${i} incomplete`);
    log(`step ${i}: ${mode} ready=${s.ready} done=${s.done}`); await shot(`step-${i}-solved`);
  };
  const quiz = async (i) => {
    await at(i);
    const a = await page.evaluate(() => { const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex((o) => o.c); });
    expect(a >= 0, `step ${i} has no correct option`); await press(`#opt${a}`); await solved(i, 'quiz');
  };
  await at(0); log('step 0 intro; focused controls and trusted keyboard events only'); await next(1);
  expect(!(await state()).ready, 'board initially solved');
  await press('#divBtn');
  await page.waitForFunction(() => !window.__lesson.state.busy && document.querySelector('#divBtn').disabled, { timeout: 10000 });
  expect((await text('#sceneNote')).includes('0.47') && !(await state()).ready, 'division must show 0.47, not solve');
  await press('#mulBtn');
  await page.waitForFunction(() => !window.__lesson.state.busy && document.querySelector('#d4').getAttribute('x') === '184', { timeout: 10000 });
  await press('#mulBtn');
  await page.waitForFunction(() => !window.__lesson.state.busy && document.querySelector('#d4').getAttribute('x') === '122', { timeout: 10000 });
  expect(!(await state()).ready, '47 must not solve target 470');
  await press('#mulBtn'); await solved(1, 'scene');
  expect(await page.$eval('#d4', (e) => e.getAttribute('x') === '60'), '4 not in hundreds');
  expect(await page.$eval('#d7', (e) => e.getAttribute('x') === '122'), '7 not in tens');
  expect(await page.$eval('#z0', (e) => e.getAttribute('opacity') === '1'), 'placeholder zero missing');
  log('board: 4.7 -> 0.47 -> 4.7 -> 47 -> 470 verified');
  await next(2); await quiz(2); await next(3);
  expect((await text('[data-n]')) === '0', 'grid not empty');
  await press('#stripPlus', 3); await press('#sqPlus', 4);
  expect((await text('[data-n]')) === '0.34' && !(await state()).ready, '0.34 must stay unsolved');
  await press('#sqPlus'); await solved(3, 'scene');
  expect((await text('[data-s]')) === '3' && (await text('[data-l]')) === '5' && (await text('[data-n]')) === '0.35', '3 tenths plus 5 hundredths not rendered');
  log('grid: 3 strips + 5 squares = 0.35 verified');
  await next(4); await quiz(4); await next(5);
  await press('#AP10', 3);
  expect((await text('#rA')) === '0.5' && !(await state()).ready, 'A alone must not solve');
  await page.$eval('#dB', (el) => el.focus());
  for (let i = 0; i < 3; i++) await page.keyboard.press('PageDown');
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowLeft');
  await solved(5, 'scene');
  expect((await text('#rB')) === '0.45', 'B not at 0.45');
  expect(await page.$eval('#lB', (e) => e.getAttribute('opacity') === '1'), 'magnified B not visible');
  log('number line: A=0.5, B=0.45; buttons and SVG keyboard verified');
  await next(6); await quiz(6); await next(7); await quiz(7); await next(8);
  const f = await page.evaluate(() => ({ idx: window.__lesson.state.idx, mode: window.__lesson.steps[window.__lesson.state.idx].mode, report: window.__lesson.report() }));
  expect(f.idx === 8 && f.mode === 'finish', 'finish not reached');
  expect(f.report.total === 320, `score ${f.report.total}, expected 320`);
  expect(f.report.rows.length === 4 && f.report.rows.every((r) => r.pts === 80 && r.lv === 'strong'), 'report must show four first-attempt full scores');
  log(`finish step 8 total=${f.report.total}/320; four first-attempt quizzes`);
  await page.waitForFunction(() => document.querySelector('#scoreBig')?.textContent.trim() === '320', { timeout: 10000 });
  await wait(150); await shot('finish-320');
}
