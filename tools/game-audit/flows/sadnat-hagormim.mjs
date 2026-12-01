// Full keyboard-only play-through. Evaluation only observes state or focuses real controls.
export default async function (page, { vp, shot, log }) {
  const assert = (ok, message) => { if (!ok) throw new Error(`sadnat-hagormim(${vp}): ${message}`); };
  const until = (fn, ...args) => page.waitForFunction(fn, { timeout: 10000 }, ...args);
  const text = selector => page.$eval(selector, el => el.textContent.trim());
  const state = () => page.evaluate(() => ({ idx: __lesson.state.idx, ready: __lesson.state.sceneReady, busy: __lesson.state.busy }));
  const activate = async (selector, key = 'Enter') => {
    await page.waitForSelector(selector, { visible: true, timeout: 10000 });
    await until(s => { const el = document.querySelector(s); return el && !el.disabled && el.getAttribute('aria-disabled') !== 'true'; }, selector);
    await page.$eval(selector, el => { el.scrollIntoView({ block: 'center' }); el.focus(); });
    await page.keyboard.press(key);
  };
  const at = async idx => {
    await until(i => __lesson.state.idx === i && !__lesson.state.trans && !__lesson.state.busy, idx);
    assert((await state()).idx === idx, `expected step ${idx}`);
  };
  const next = async idx => { await activate('#next'); await at(idx); };
  const ready = async (idx, name) => {
    await until(() => __lesson.state.sceneReady && !__lesson.state.busy);
    const s = await state();
    assert(s.idx === idx && s.ready, `scene ${idx} not solved`);
    log(`PASS scene ${idx} ${name}: ${JSON.stringify(s)}`);
    await shot(`scene-${idx}-${name}`);
  };
  const quiz = async idx => {
    await at(idx);
    const key = await page.evaluate(() => __lesson.steps[__lesson.state.idx].opts.findIndex(o => o.c));
    assert(key >= 0, `quiz ${idx}: missing key`);
    await activate(`#opt${key}`);
    await until(() => __lesson.state.done);
    const result = await page.evaluate(i => __lesson.state.res[i], idx);
    assert(result?.pts === 80 && result.tries === 1 && result.hints === 0, `quiz ${idx}: ${JSON.stringify(result)}`);
    log(`PASS quiz ${idx} visible opt${key} Enter: ${JSON.stringify(result)}`);
    await next(idx + 1);
  };

  await at(0);
  log(`START ${vp}: ${await text('#title')}; native keyboard controls only`);
  await next(1);
  assert(!(await state()).ready, 'common factor initially solved');
  assert(await page.$eval('#factor-open', el => el.disabled), 'expansion must initially be disabled');
  await activate('#factor-1', 'Space');
  assert(await page.$eval('#factor-1', el => el.disabled), 'factor selection not locked');
  assert((await text('#sceneCap')).includes('2(x² + 5x + 6)'), 'factorization caption missing');
  await activate('#factor-open');
  assert((await text('#sceneSvg')).includes('2·x² + 2·5x + 2·6'), 'reverse expansion missing');
  assert(await page.$eval('#factor-open', el => el.disabled), 'reverse expansion not complete');
  await ready(1, 'common-factor-and-expansion');
  await next(2);
  await quiz(2);

  assert(!(await state()).ready, 'rectangle initially solved');
  assert(await text('#split-value') === '1', 'rectangle initial split not 1');
  assert((await text('#split-product')).includes('≠ 6'), 'initial product mismatch missing');
  await activate('#split-plus');
  assert(await text('#split-value') === '2', 'stepper did not increment to 2');
  assert(await text('#split-product') === '2 · 3 = 6', 'rectangle product incorrect');
  assert(await page.$eval('#split-plus', el => el.disabled), 'closed rectangle not locked');
  await activate('#rectangle-open');
  assert((await text('#sceneCap')).includes('x² + 2x + 3x + 6 = x² + 5x + 6'), 'rectangle expansion missing');
  await ready(3, 'rectangle-and-expansion');
  await next(4);
  await quiz(4);

  assert(!(await state()).ready, 'rational equation initially solved');
  await activate('#domain-0');
  await activate('#domain-1', 'Space');
  for (const i of [0, 1]) assert(await page.$eval(`#domain-${i}`, el => el.getAttribute('aria-pressed')) === 'true', `domain ${i} not selected`);
  for (const i of [2, 3]) assert(await page.$eval(`#domain-${i}`, el => el.getAttribute('aria-pressed')) === 'false', `unexpected domain ${i}`);
  await activate('#domain-confirm');
  assert(!(await state()).ready, 'domain alone must not solve equation');
  await activate('#rational-factor');
  assert((await text('#sceneSvg')).includes('(x − 3)(x + 3)'), 'denominator not factorized');
  await activate('#rational-cancel');
  assert((await text('#sceneSvg')).includes('x ≠ 3,  x ≠ −3'), 'cancellation lost original domain');
  assert(!(await state()).ready, 'cancellation alone must not solve equation');
  await activate('#rational-solve');
  assert((await text('#sceneSvg')).includes('16 = 2x'), 'linear solution equation missing');
  await activate('#solution-0');
  assert((await text('#sceneCap')).includes('x = 8'), 'final allowed root missing');
  assert((await text('#sceneNote')).includes('220 ÷ 55 = 4'), 'original equation verification missing');
  await ready(5, 'domain-factor-cancel-solve-check');
  await next(6);
  await quiz(6);
  await quiz(7);

  await at(8);
  const report = await page.evaluate(() => __lesson.report());
  assert(report.total === 320 && report.rows.length === 4 && report.rows.every(r => r.pts === 80), `expected 320: ${JSON.stringify(report)}`);
  assert((await text('#title')) === 'סיימת את סדנת הגורמים', 'visible finish title missing');
  await until(() => document.querySelector('#scoreBig').textContent.trim() === '320');
  log(`PASS FINISH idx=8 score=${report.total}/320; all 3 scenes and 4 quizzes keyboard-only`);

  // Bonus also uses only visible native controls; solve the displayed random trinomial.
  await activate('#bonusToggle');
  const solveBonus = async () => {
    const trinomial = await text('[data-trinomial]');
    const match = trinomial.match(/x² \+ (\d+)x \+ (\d+)/);
    assert(match, `unexpected trinomial: ${trinomial}`);
    let pair;
    for (let a = 0; a <= 6; a++) for (let b = 0; b <= 6; b++) if (a + b === Number(match[1]) && a * b === Number(match[2])) pair = [a, b];
    assert(pair, `unsolvable bonus: ${trinomial}`);
    for (let k = 0; k < 2; k++) for (let n = 0; n < pair[k]; n++) await activate(`[data-key="${k ? 'b' : 'a'}"][data-delta="1"]`);
    await activate('[data-bonus-check]');
    assert((await text('[data-bonus-note]')).includes('נכון.'), 'bonus solution not accepted');
    log(`PASS bonus ${trinomial}: (${pair.join(', ')})`);
  };
  await solveBonus();
  await shot('bonus-solved');
  await activate('[data-bonus-roll]');
  assert(await text('[data-guess-a]') === '0' && await text('[data-guess-b]') === '0', 'new bonus did not reset guesses');
  await solveBonus();
  await activate('#bonusToggle');
  assert(await page.$eval('#bonus', el => el.hidden), 'bonus did not close');
  assert(await page.evaluate(() => __lesson.report().total) === 320, 'bonus altered full score');
  await page.$eval('#panelFinish', el => el.scrollIntoView({ block: 'start' }));
  await shot('final-320');
}
