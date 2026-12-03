// Full zero-pointer play-through; only native controls and keyboard events.
export default async function (page, { vp, shot, log }) {
  const assert = (ok, message) => { if (!ok) throw new Error(`${vp}: ${message}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson;
    return { idx: L.state.idx, mode: L.steps[L.state.idx].mode,
      ready: !!L.state.sceneReady, done: !!L.state.done, total: L.report().total };
  });
  const activate = async (selector, times = 1) => {
    await page.waitForSelector(selector, { visible: true });
    for (let i = 0; i < times; i++) {
      assert(await page.$eval(selector, el => !el.disabled), `disabled control ${selector}`);
      await page.focus(selector);
      await page.keyboard.press('Enter');
    }
  };
  const at = async (idx, mode) => {
    await page.waitForFunction((i) => window.__lesson.state.idx === i, { timeout: 8000 }, idx);
    const s = await state();
    assert(s.mode === mode, `step ${idx}: expected ${mode}, got ${s.mode}`);
    return s;
  };
  const next = async (idx, mode) => { await activate('#next'); return at(idx, mode); };
  const scene = async (idx, label) => {
    const s = await state();
    assert(s.idx === idx && s.ready, `${label}: not solved: ${JSON.stringify(s)}`);
    log(`${label} PASS ${JSON.stringify(s)}`);
    await shot(label);
  };
  const quiz = async idx => {
    await at(idx, 'quiz');
    const k = await page.evaluate(() => {
      const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    assert(k >= 0, `quiz ${idx}: missing answer`);
    await activate(`#opt${k}`);
    const s = await state();
    assert(s.done, `quiz ${idx}: answer did not complete quiz`);
    log(`quiz${idx} PASS opt${k} ${JSON.stringify(s)}`);
  };
  await at(0, 'intro');
  log(`start ${vp}: native Enter buttons, no pointer or state writes`);
  let s = await next(1, 'scene');
  assert(!s.ready, 'scene1 unexpectedly solved before controls');
  await activate('#cPlus', 3);
  assert(await page.$eval('#hC', el => el.getAttribute('aria-valuenow') === '6'), 'scene1 c != 6');
  assert(await page.$eval('[data-v="z"]', el => el.textContent === '2, 3'), 'scene1 roots != 2,3');
  await scene(1, 'scene1-roots-2-3');
  await next(2, 'quiz'); await quiz(2);
  s = await next(3, 'scene');
  assert(!s.ready, 'scene3 unexpectedly solved before controls');
  // a=1, b=-2, c=-3 -> c=1 gives delta=4-4=0.
  await activate('#cPlus', 4);
  const values = await page.evaluate(() => ['hA', 'hB', 'hC'].map(id => Number(document.getElementById(id).getAttribute('aria-valuenow'))));
  assert(values[1] * values[1] - 4 * values[0] * values[2] === 0, 'scene3 discriminant is not zero');
  assert(await page.$eval('[data-verdict]', el => el.textContent.includes('אחד')), 'scene3 missing one-root verdict');
  await scene(3, 'scene3-delta-zero');
  await next(4, 'quiz'); await quiz(4);
  s = await next(5, 'scene');
  assert(!s.ready, 'scene5 unexpectedly solved before controls');
  for (const [slot, value] of [[0, 7], [1, 5], [2, 4]]) {
    await activate(`button[data-slot="${slot}"][data-val="${value}"]`);
    assert(await page.$$eval(`button[data-slot="${slot}"]`, els => els.every(el => el.disabled)), `formula slot ${slot} not accepted`);
  }
  assert(!(await state()).ready, 'scene5 solved before calculation');
  await activate('#calc');
  assert(await page.$eval('#sceneNote', el => el.textContent.includes('חצי')), 'scene5 missing half-root explanation');
  await scene(5, 'scene5-formula-calculated');
  await next(6, 'quiz'); await quiz(6);
  await next(7, 'quiz'); await quiz(7);
  s = await next(8, 'finish');
  assert(s.total === 320, `final score ${s.total}, expected 320`);
  assert(await page.$eval('#scoreTotal', el => el.textContent === '320'), 'visible final score != 320');
  await page.waitForFunction(() => document.getElementById('scoreBig').textContent === '320', { timeout: 8000 });
  await shot('final');
  log(`FINAL PASS ${JSON.stringify(s)} expectedScore=320`);
}
