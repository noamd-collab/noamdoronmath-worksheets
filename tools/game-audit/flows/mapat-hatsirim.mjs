// Full zero-pointer journey: native controls only; lesson state is read-only.
export default async function (page, { vp, shot, wait, log }) {
  const assert = (ok, message) => { if (!ok) throw new Error(`mapat-hatsirim: ${message}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson;
    return { idx: L.state.idx, ready: !!L.state.sceneReady, done: !!L.state.done,
      mode: L.steps[L.state.idx].mode, total: L.report().total };
  });
  const at = async (idx, mode) => {
    await page.waitForFunction((i) => window.__lesson?.state.idx === i, { timeout: 7000 }, idx);
    const s = await state();
    assert(s.mode === mode, `step ${idx} mode ${s.mode}, expected ${mode}`);
    log(`step ${idx} ${mode}: ${JSON.stringify(s)}`);
    return s;
  };
  const activate = async (selector, times = 1) => {
    await page.waitForSelector(selector, { visible: true, timeout: 7000 });
    assert(await page.$eval(selector, el => !el.disabled), `${selector} is disabled`);
    await page.focus(selector);
    for (let i = 0; i < times; i++) { await page.keyboard.press('Enter'); await wait(35); }
  };
  const next = async (idx, mode) => { await activate('#next'); await at(idx, mode); };
  const solved = async (idx, label) => {
    await page.waitForFunction(() => window.__lesson.state.sceneReady, { timeout: 5000 });
    const s = await state();
    assert(s.idx === idx && s.ready, `${label} not solved`);
    log(`ASSERT scene ${idx} ${label}: ready=true`);
    await shot(`scene-${idx}-solved`);
  };
  const quiz = async (idx) => {
    await at(idx, 'quiz');
    const k = await page.evaluate(() => {
      const L = window.__lesson;
      return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    assert(k >= 0, `quiz ${idx} missing answer`);
    await activate(`#opt${k}`);
    await page.waitForFunction(() => !!window.__lesson.state.done, { timeout: 5000 });
    log(`ASSERT quiz ${idx}: native opt${k}, done=true`);
  };
  log(`start ${vp}; no pointer, no state writes`);
  await at(0, 'intro');
  await next(1, 'scene');
  assert(!(await state()).ready, 'scene 1 initially ready');
  if (vp === 'phone') {
    await activate('#moveRight', 3);
    await activate('#moveDown', 2);
  } else {
    // Puppeteer's page.focus rejects SVGElement; native SVG focus is supported.
    await page.$eval('#mapHandle', el => el.focus());
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown']) {
      await page.keyboard.press(key); await wait(35);
    }
  }
  const pair = await page.$eval('[data-pair]', el => el.textContent.trim());
  assert(pair === '(3, −2)', `point is ${pair}`);
  await solved(1, `(3, −2), ${vp === 'phone' ? 'direction buttons' : 'arrow keys'}`);
  await next(2, 'quiz'); await quiz(2);
  await next(3, 'scene');
  assert(!(await state()).ready, 'scene 3 initially ready');
  await activate('#scale2');
  assert(await page.$eval('#scale2', el => el.getAttribute('aria-pressed') === 'true'), 'scale 2 not selected');
  await solved(3, 'minimum scale 2');
  await next(4, 'quiz'); await quiz(4);
  await next(5, 'scene');
  assert(!(await state()).ready, 'scene 5 initially ready');
  await activate('#readxMinus', 6); await activate('#readyPlus', 4);
  const values = await page.$$eval('#sceneExtra [data-value]', els => els.map(el => el.textContent.trim()));
  assert(values[0] === '−6' && values[1] === '4', `read values ${JSON.stringify(values)}`);
  assert(!(await state()).ready, 'scene 5 must await Check');
  await activate('#readCheck');
  await solved(5, 'C(−6, 4), explicitly checked');
  await next(6, 'quiz'); await quiz(6);
  await next(7, 'quiz'); await quiz(7);
  await next(8, 'finish');
  const final = await state();
  assert(final.total === 320, `final score ${final.total}, expected 320`);
  log(`ASSERT final idx=8 mode=finish total=${final.total} expected=320`);
  await page.waitForFunction(() => document.querySelector('#scoreBig')?.textContent.trim() === '320', { timeout: 7000 });
  log('ASSERT visible final scoreBig=320');
  await shot('final');
}
