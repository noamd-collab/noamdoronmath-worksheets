// Genuine no-pointer traversal: native button activation and SVG handle keys only.
export default async function (page, { vp, shot, wait, log }) {
  const assert = (ok, text) => { if (!ok) throw new Error(`schum-hazaviyot (${vp}): ${text}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson;
    return { idx: L.state.idx, mode: L.steps[L.state.idx].mode, ready: !!L.state.sceneReady, done: !!L.state.done, total: L.report().total };
  });
  const text = (s) => page.$eval(s, (e) => e.textContent.trim());
  const activate = async (selector, count = 1) => {
    await page.waitForSelector(selector, { visible: true, timeout: 10000 });
    assert(await page.$eval(selector, (e) => !e.disabled), `${selector} disabled`);
    await page.focus(selector);
    for (let i = 0; i < count; i++) await page.keyboard.press('Enter');
  };
  const at = async (idx, mode) => {
    await page.waitForFunction((i) => window.__lesson.state.idx === i, { timeout: 10000 }, idx);
    await page.waitForFunction(() => !window.__lesson.state.busy, { timeout: 10000 });
    const s = await state();
    assert(s.mode === mode, `step ${idx}: expected ${mode}, got ${s.mode}`);
    return s;
  };
  const next = async (idx, mode) => { await activate('#next'); await at(idx, mode); };
  const ready = async (idx, label) => {
    await page.waitForFunction(() => window.__lesson.state.sceneReady, { timeout: 10000 });
    const s = await state();
    assert(s.idx === idx && s.ready, `${label} not solved`);
    log(`${label}: ${JSON.stringify(s)}`);
    await shot(`scene-${idx}-solved`);
  };
  const quiz = async (idx) => {
    const before = await at(idx, 'quiz');
    assert(!before.done, `quiz ${idx} already answered`);
    const key = await page.evaluate(() => {
      const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex((o) => o.c);
    });
    assert(key >= 0, `quiz ${idx} has no correct option`);
    await activate(`#opt${key}`);
    await page.waitForFunction(() => window.__lesson.state.done, { timeout: 10000 });
    log(`quiz ${idx}: opt${key}, ${JSON.stringify(await state())}`);
    await next(idx + 1, idx === 7 ? 'finish' : idx === 6 ? 'quiz' : 'scene');
  };
  log(`start viewport=${vp}`);
  await at(0, 'intro');
  await next(1, 'scene');
  assert(!(await state()).ready, 'scene 1 unexpectedly ready before interaction');
  // The opening triangle is deliberately not sufficient. Change a=60 to 65.
  await page.$eval('#hA', (e) => e.focus());
  await page.keyboard.press('PageUp');
  assert(await text('[data-value="a"]') === '65°', 'scene 1 keyboard did not change a to 65');
  assert(await text('[data-v="c"]') === '45°', 'scene 1 third angle must be 45');
  assert(!(await state()).ready, 'scene 1 must require joining the corners');
  await activate('#joinBtn');
  await ready(1, 'triangle corners joined (65+70+45=180)');
  assert(await text('#jSum') === '180°', 'joined sum not displayed');
  await next(2, 'quiz');
  await quiz(2);
  assert(!(await state()).ready, 'scene 3 unexpectedly ready');
  // Native stepper buttons: a=50 -> 80, b=40, exterior=120.
  await activate('#sceneExtra [data-key="a"][data-delta="5"]', 6);
  assert(await text('[data-value="a"]') === '80°', 'scene 3 a must be 80');
  assert(await text('[data-v="r1"]') === '80° + 40° = 120°', 'exterior sum incorrect');
  assert(await text('[data-v="r2"]') === '120° + 60° = 180°', 'straight-line relation incorrect');
  await ready(3, 'exterior angle 120 degrees via buttons');
  await next(4, 'quiz');
  await quiz(4);
  assert(!(await state()).ready, 'scene 5 unexpectedly ready');
  await page.$eval('#hD', (e) => e.focus());
  for (let i = 0; i < 3; i++) await page.keyboard.press('PageUp');
  assert(await text('[data-value="d"]') === '75°', 'scene 5 fourth angle must be 75');
  assert(!(await state()).ready, 'scene 5 must also require diagonal');
  await activate('#diagBtn');
  await ready(5, 'quadrilateral 75 degrees and diagonal');
  assert(await text('[data-v="sum"]') === '80° + 95° + 110° + 75° = 360°', 'quadrilateral sum incorrect');
  assert(await text('[data-v="tri"]') === '180° + 180° = 360°', 'two-triangle explanation missing');
  await next(6, 'quiz');
  await quiz(6);
  await quiz(7);
  const final = await state();
  assert(final.mode === 'finish' && final.idx === 8, 'finish screen not reached');
  assert(final.total === 320, `final score ${final.total}; expected 320`);
  await page.waitForFunction(() => window.__lesson.counting === false && document.querySelector('#scoreBig')?.textContent.trim() === '320', { timeout: 10000 });
  await wait(400);
  await shot('final');
  log(`FINAL ${JSON.stringify(final)} expectedScore=320`);
}
