/** Full no-pointer flow: משחק חוק הסימנים עם אליהו. Observations are read-only. */
export default async function (page, { vp, shot, log }) {
  const assert = (ok, text) => { if (!ok) throw new Error(`chok-hasimanim: ${text}`); };
  const observe = () => page.evaluate(() => {
    const L = window.__lesson;
    return { idx: L.state.idx, mode: L.steps[L.state.idx].mode, ready: L.state.sceneReady,
      done: L.state.done, score: L.report().total };
  });
  const text = (selector) => page.$eval(selector, el => el.textContent.trim());
  const press = async (selector, key = 'Enter', times = 1) => {
    await page.waitForSelector(selector, { visible: true });
    await page.$eval(selector, el => { el.scrollIntoView({ block: 'center' }); el.focus(); });
    for (let i = 0; i < times; i++) await page.keyboard.press(key);
  };
  const at = async (idx, mode) => {
    await page.waitForFunction((i) => window.__lesson.state.idx === i, { timeout: 8000 }, idx);
    const s = await observe();
    assert(s.mode === mode, `step ${idx}: expected ${mode}, got ${s.mode}`);
    log(`${vp} step ${idx} entered ${mode}: ${JSON.stringify(s)}`);
    return s;
  };
  const next = async (idx) => {
    const disabled = await page.$eval('#next', el => el.getAttribute('aria-disabled'));
    assert(disabled === 'false', `step ${idx}: next is locked`);
    await press('#next');
    await page.waitForFunction(i => window.__lesson.state.idx === i + 1, { timeout: 8000 }, idx);
  };
  const solved = async (idx) => {
    const s = await observe();
    assert(s.idx === idx && s.ready, `scene ${idx} did not unlock from controls`);
    log(`scene ${idx} solved: ${JSON.stringify(s)}; ${await text('#sceneNote')}`);
    await shot(`scene-${idx}-solved`);
  };
  const quiz = async (idx, expected) => {
    await at(idx, 'quiz');
    const key = await page.evaluate(() => {
      const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    assert(key >= 0, `quiz ${idx} has no answer`);
    await press(`#opt${key}`);
    const s = await observe();
    assert(s.done && s.score === expected, `quiz ${idx}: ${JSON.stringify(s)} expected ${expected}`);
    log(`quiz ${idx} correct first try; score ${s.score}`);
    await next(idx);
  };
  await at(0, 'intro');
  await next(0);
  assert(!(await at(1, 'scene')).ready, 'machine starts already solved');
  // Buttons skip zero: a=3 -> 2 -> 1 -> -1; b=2 -> 1 -> -1.
  await press('#aMinus', 'Enter', 3);
  assert(!(await observe()).ready, 'one negative factor incorrectly solves machine');
  await press('#bMinus', 'Space', 2);
  const factors = await page.evaluate(() => ['hA', 'hB'].map(id => Number(document.getElementById(id).getAttribute('aria-valuenow'))));
  assert(factors.every(v => v === -1), `negative factors mismatch ${factors}`);
  await solved(1); await next(1);
  await quiz(2, 80);
  assert(!(await at(3, 'scene')).ready, 'parity scene starts solved');
  for (const i of [0, 1, 2]) await press(`[data-chip="${i}"]`);
  assert(await text('[data-count]') === '3', 'expected three minus factors');
  assert(!(await observe()).ready, 'parity solved before check button');
  await press('#checkSign');
  assert((await text('#cExpr')).includes('−30'), 'three negative factors should give -30');
  await solved(3); await next(3);
  await quiz(4, 160);
  assert(!(await at(5, 'scene')).ready, 'division scene starts solved');
  await press('#hD', 'ArrowLeft', 4);
  assert(await page.$eval('#hD', el => el.getAttribute('aria-valuetext')) === '−6', 'divisor must be -6');
  assert((await text('#dExpr')).includes('= 4'), 'quotient must be 4');
  await solved(5); await next(5);
  await quiz(6, 240);
  await quiz(7, 320);
  const final = await at(8, 'finish');
  assert(final.score === 320, `final score ${final.score} !== 320`);
  await page.waitForFunction(() => !window.__lesson.counting && document.getElementById('scoreBig').textContent.trim() === '320', { timeout: 10000 });
  await page.$eval('#scoreBig', el => el.scrollIntoView({ block: 'center' }));
  await shot('final-320');
  log(`FINISHED ${JSON.stringify(final)}; visible score 320; all 3 scenes and 4 quizzes through native controls`);
}
