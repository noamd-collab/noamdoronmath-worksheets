export default async function (page, { vp, shot, log }) {
  const expect = (ok, message) => { if (!ok) throw new Error(`sadnat-hayachasim(${vp}): ${message}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson;
    return { idx: L.state.idx, ready: !!L.state.sceneReady, done: !!L.state.done, mode: L.steps[L.state.idx].mode };
  });
  const at = async (idx, mode) => {
    await page.waitForFunction((i) => window.__lesson.state.idx === i, { timeout: 5000 }, idx);
    const s = await state();
    expect(s.mode === mode, `step ${idx}: expected ${mode}, got ${s.mode}`);
    log(`step ${idx} ${mode} reached`);
  };
  const activate = async (selector, times = 1) => {
    for (let i = 0; i < times; i++) {
      await page.waitForSelector(selector, { visible: true, timeout: 5000 });
      const el = await page.$(selector);
      expect(await el.evaluate(e => e.tagName === 'BUTTON' && !e.disabled), `${selector} is not an enabled native button`);
      await el.evaluate(e => e.scrollIntoView({ block: 'center' }));
      await el.focus();
      await page.keyboard.press('Enter');
      await el.dispose();
    }
  };
  const values = async (expected) => {
    for (const [key, value] of Object.entries(expected)) {
      const actual = await page.$eval(`[data-v="${key}"]`, e => e.textContent.trim());
      expect(actual === String(value), `${key}: ${actual}, expected ${value}`);
    }
    log(`readouts ${JSON.stringify(expected)}`);
  };
  const solved = async (idx) => {
    const s = await state();
    expect(s.idx === idx && s.ready, `scene ${idx} not ready after actual controls`);
    log(`scene ${idx} ready=true via keyboard`);
    await shot(`scene-${idx}-solved`);
    await activate('#next');
  };
  const quiz = async (idx) => {
    await at(idx, 'quiz');
    const correct = await page.evaluate(() => {
      const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    expect(correct >= 0, `quiz ${idx} missing correct option`);
    await activate(`#opt${correct}`);
    expect((await state()).done, `quiz ${idx} not accepted`);
    log(`quiz ${idx} correct opt${correct}, done=true`);
    await activate('#next');
  };
  log(`start ${vp}; keyboard native button activation only; no drag or state writes`);
  await at(0, 'intro');
  await activate('#next');
  await at(1, 'scene');
  expect(!(await state()).ready, 'bundle scene unexpectedly pre-solved');
  await values({ bundles: 1, red: 2, blue: 3, total: 5 });
  await activate('#ratio-add', 7);
  await values({ bundles: 8, red: 16, blue: 24, total: 40 });
  await solved(1);
  await quiz(2);
  await at(3, 'scene');
  expect(!(await state()).ready, 'direct scene unexpectedly pre-solved');
  await values({ 'known-count': 3, 'known-price': 12, 'target-count': 7, guess: 12 });
  await activate('#direct-add', 4);
  await values({ guess: 28 });
  expect(!(await state()).ready, 'direct scene solved before checking');
  await activate('#direct-check');
  await solved(3);
  await quiz(4);
  await at(5, 'scene');
  expect(!(await state()).ready, 'inverse scene unexpectedly pre-solved');
  await values({ workers: 4, hours: 6, work: 24 });
  await activate('#inverse-add', 4);
  await values({ workers: 8, hours: 3, work: 24 });
  expect(!(await state()).ready, 'inverse scene solved before checking');
  await activate('#inverse-check');
  await solved(5);
  await quiz(6);
  await quiz(7);
  await at(8, 'finish');
  const total = await page.evaluate(() => window.__lesson.report().total);
  expect(total === 320, `final score ${total}, expected 320`);
  await page.waitForFunction(() => document.body.innerText.includes('סיימת את סדנת היחסים'), { timeout: 5000 });
  await shot('final');
  log(`PASS final idx=8 mode=finish total=${total} expected=320`);
}
