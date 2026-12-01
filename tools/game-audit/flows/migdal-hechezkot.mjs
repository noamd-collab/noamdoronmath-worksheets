// All state observations are read-only; every lesson action uses real keyboard controls.
export default async function (page, { vp, shot, wait, log }) {
  const expect = (ok, message) => { if (!ok) throw new Error(`migdal-hechezkot(${vp}): ${message}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson, s = L.state;
    return { idx: s.idx, mode: L.steps[s.idx].mode, ready: !!s.sceneReady, done: !!s.done, total: L.report().total };
  });
  const at = async (idx, mode) => {
    await page.waitForFunction((i) => window.__lesson.state.idx === i, { timeout: 8000 }, idx);
    const s = await state();
    expect(s.mode === mode, `step ${idx}: expected ${mode}, got ${s.mode}`);
    return s;
  };
  const activate = async (selector) => {
    await page.waitForSelector(selector, { visible: true, timeout: 8000 });
    const el = await page.$(selector);
    await el.evaluate((node) => node.scrollIntoView({ block: 'center' }));
    await el.focus();
    expect(await el.evaluate((node) => document.activeElement === node && !node.disabled), `control unavailable: ${selector}`);
    await page.keyboard.press('Enter');
    await wait(100);
  };
  const advance = async (idx, mode) => { await activate('#next'); await at(idx, mode); };
  const slider = (sel) => page.$eval(sel, (el) => Number(el.getAttribute('aria-valuenow')));
  const fresh = async (idx) => {
    const s = await at(idx, 'scene');
    expect(!s.ready, `scene ${idx} unexpectedly pre-solved`);
    expect(await page.$eval('#next', (el) => el.getAttribute('aria-disabled')) === 'true', `scene ${idx} next not gated`);
  };
  const solved = async (idx, label) => {
    await page.waitForFunction(() => window.__lesson.state.sceneReady, { timeout: 4000 });
    const s = await state();
    expect(s.idx === idx && s.ready, `scene ${idx} not solved`);
    expect(await page.$eval('#next', (el) => el.getAttribute('aria-disabled')) === 'false', `scene ${idx} next still gated`);
    log(`PASS scene ${idx}: ${label}; ${JSON.stringify(s)}`);
    await shot(`scene-${idx}-solved`);
  };
  const quiz = async (idx, nextIdx, nextMode) => {
    const s = await at(idx, 'quiz');
    expect(!s.done, `quiz ${idx} pre-answered`);
    const k = await page.evaluate(() => { const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex((o) => o.c); });
    expect(k >= 0, `quiz ${idx} has no correct option`);
    await activate(`#opt${k}`);
    await page.waitForFunction(() => window.__lesson.state.done, { timeout: 5000 });
    const after = await state();
    expect(after.total === s.total + 80, `quiz ${idx}: expected +80, got ${after.total - s.total}`);
    log(`PASS quiz ${idx}: visible opt${k}, score=${after.total}`);
    await shot(`quiz-${idx}-correct`);
    await advance(nextIdx, nextMode);
  };

  const initial = await at(0, 'intro');
  expect(initial.total === 0, 'requires a fresh lesson with score 0');
  log(`START ${vp}: full keyboard-only route, expected score 320`);
  await advance(1, 'scene');
  await fresh(1);
  expect(await slider('#sqHandle') === 3, 'square initial side must be 3');
  await page.$eval('#sqHandle', (el) => el.focus());
  for (let n = 4; n <= 7; n += 1) {
    await page.keyboard.press('ArrowRight');
    expect(await slider('#sqHandle') === n, `square side did not become ${n}`);
    if (n < 7) expect(!(await state()).ready, `square solved early at ${n}`);
  }
  expect((await page.$eval('#sqDyn', (el) => el.textContent)).includes('7² = 49'), 'square formula missing');
  await solved(1, 'n=7, 49 tiles via ArrowRight');
  await advance(2, 'quiz');
  await quiz(2, 3, 'scene');

  await fresh(3);
  expect(await slider('#bHandle') === 1, 'minus scene initial b must be 1');
  await activate('#bsPlus');
  expect(await slider('#bHandle') === 2, 'b stepper first increment failed');
  await activate('#bsPlus');
  expect(await slider('#bHandle') === 3, 'b stepper second increment failed');
  expect(!(await state()).ready, 'setting b alone must not solve comparison');
  await activate('#pickRight');
  const minusText = await page.$eval('#mnDyn', (el) => el.textContent);
  expect(minusText.includes('−9') && minusText.includes('= 9'), 'minus comparison values missing');
  await solved(3, 'b=3 through native steppers, right card selected');
  await advance(4, 'quiz');
  await quiz(4, 5, 'scene');

  await fresh(5);
  expect(await slider('#areaHandle') === 0, 'root area initial index must be 0');
  const areas = [9, 16, 25, 36, 49, 50, 64];
  for (let i = 0; i < areas.length; i += 1) {
    await activate('#arPlus');
    expect(await slider('#areaHandle') === i + 1, `root index did not become ${i + 1}`);
    expect(await page.$eval('#areaHandle', (el) => el.getAttribute('aria-valuetext')) === `שטח ${areas[i]}`, `area not ${areas[i]}`);
    if (areas[i] !== 64) expect(!(await state()).ready, `root scene solved early at area ${areas[i]}`);
  }
  expect((await page.$eval('#rtDyn', (el) => el.textContent)).includes('√64 = 8'), 'root formula missing');
  await solved(5, 'area=64, side=8 via native steppers including non-square 50');
  await advance(6, 'quiz');
  await quiz(6, 7, 'quiz');
  await quiz(7, 8, 'finish');
  const final = await state();
  expect(final.idx === 8 && final.mode === 'finish' && final.total === 320, `incomplete finish: ${JSON.stringify(final)}`);
  expect(await page.$eval('#scoreTotal', (el) => el.textContent.trim()) === '320', 'visible score not 320');
  expect(await page.$eval('#skillRows', (el) => el.querySelectorAll('[data-row]').length) === 4, 'expected four skill result rows');
  await page.waitForFunction(() => document.querySelector('#scoreBig').textContent.trim() === '320' && !window.__lesson.counting, { timeout: 8000 });
  await shot('final');
  log(`PASS FINISH ${JSON.stringify(final)} expected=320; all 3 scenes and 4 quizzes completed with real keyboard controls`);
}
