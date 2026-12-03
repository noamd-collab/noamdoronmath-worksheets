// Complete zero-pointer journey. Lesson state is observed, never modified.
export default async function (page, { vp, shot, wait, log }) {
  const assert = (ok, message) => { if (!ok) throw new Error(`shipua-kavi: ${message}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson;
    return { idx: L.state.idx, mode: L.steps[L.state.idx].mode,
      ready: !!L.state.sceneReady, done: !!L.state.done, total: L.report().total };
  });
  const at = async (idx, mode) => {
    await page.waitForFunction(i => window.__lesson?.state.idx === i, { timeout: 10000 }, idx);
    const s = await state();
    assert(s.mode === mode, `step ${idx}: expected ${mode}, found ${s.mode}`);
    log(`step ${idx}: ${JSON.stringify(s)}`);
  };
  const activate = async (selector, times = 1) => {
    await page.waitForSelector(selector, { visible: true, timeout: 8000 });
    assert(await page.$eval(selector, el => !el.disabled), `${selector} disabled`);
    await page.focus(selector);
    for (let k = 0; k < times; k++) { await page.keyboard.press('Enter'); await wait(45); }
  };
  const next = async (idx, mode) => { await activate('#next'); await at(idx, mode); };
  const solved = async (idx, label) => {
    await page.waitForFunction(() => window.__lesson.state.sceneReady, { timeout: 6000 });
    const s = await state();
    assert(s.idx === idx && s.ready, `scene ${idx} not ready`);
    log(`ASSERT scene ${idx}: ${label}; ready=true`);
    await shot(`scene-${idx}-solved`);
  };
  const quiz = async idx => {
    await at(idx, 'quiz');
    const answer = await page.evaluate(() => {
      const L = window.__lesson;
      return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    assert(answer >= 0, `quiz ${idx} has no correct answer`);
    await activate(`#opt${answer}`);
    await page.waitForFunction(() => window.__lesson.state.done, { timeout: 6000 });
    log(`ASSERT quiz ${idx}: visible opt${answer} activated by Enter; done=true`);
  };
  log(`start ${vp}: zero-pointer full journey`);
  await at(0, 'intro');
  await next(1, 'scene');
  assert(!(await state()).ready, 'scene 1 must start unsolved');
  if (vp === 'phone') {
    await activate('[data-sel="1"]');
    assert(await page.$eval('[data-sel="1"]', el => el.getAttribute('aria-pressed') === 'true'), 'point B not selected');
    await activate('[data-mv="0,1"]', 2);
    assert(!(await state()).ready, 'scene 1 prematurely solved');
    await activate('[data-sel="0"]');
    await activate('[data-mv="1,0"]');
  } else {
    await page.$eval('#pB', el => el.focus());
    await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp');
    assert(!(await state()).ready, 'scene 1 prematurely solved');
    await page.$eval('#pA', el => el.focus());
    await page.keyboard.press('ArrowRight');
  }
  const strip = await page.$$eval('#sceneExtra [data-v]', els => Object.fromEntries(els.map(el => [el.dataset.v, el.textContent.trim()])));
  assert(strip.run === '2' && strip.rise === '4' && strip.slope === '2', `stairs mismatch: ${JSON.stringify(strip)}`);
  await solved(1, `A(-1,-1), B(1,3), rise=4, run=2, slope=2; ${vp === 'phone' ? 'direction buttons' : 'SVG arrow keys'}`);
  await next(2, 'quiz'); await quiz(2);
  await next(3, 'scene');
  assert(!(await state()).ready, 'scene 3 must start unsolved');
  for (const [key, value, presses] of [['m', '3', 3], ['b', '-2', 1]]) {
    const selector = `input[data-s="${key}"]`;
    await page.focus(selector);
    await page.keyboard.press('Home');
    for (let k = 0; k < presses; k++) await page.keyboard.press('ArrowRight');
    assert(await page.$eval(selector, el => el.value) === value, `slider ${key} did not reach ${value}`);
    if (key === 'm') assert(!(await state()).ready, 'matching slope alone must not solve scene 3');
  }
  const linesMatch = await page.evaluate(() => ['y1', 'y2'].every(attr => document.querySelector('#mine').getAttribute(attr) === document.querySelector('#target').getAttribute(attr)));
  assert(linesMatch, 'matched line geometry differs from target');
  await solved(3, 'native range Home/ArrowRight: m=3, b=-2; target line geometry matches');
  await next(4, 'quiz'); await quiz(4);
  await next(5, 'scene');
  assert(!(await state()).ready, 'scene 5 must start unsolved');
  for (let k = 1; k <= 4; k++) {
    await activate('#sceneRow button');
    await page.waitForFunction(n => document.querySelectorAll('#trail line').length === n * 2 && !window.__lesson.state.busy,
      { timeout: 10000 }, k);
    const pos = await page.$eval('#walker', el => [Number(el.getAttribute('cx')), Number(el.getAttribute('cy'))]);
    assert(pos[0] === 201 + 28 * (k - 1) && pos[1] === 150 - 28 * (4 - 2 * k), `walk ${k} position ${pos}`);
    assert((await state()).ready === (k >= 3), `walk ${k} readiness mismatch`);
    log(`ASSERT walk ${k}: position=${pos}, trail lines=${2 * k}, ready=${k >= 3}`);
  }
  assert(await page.$eval('#sceneRow button', el => el.disabled), 'walk button not disabled after fourth step');
  await solved(5, 'four real walk activations, 8 staircase legs, negative slope -2');
  await next(6, 'quiz'); await quiz(6);
  await next(7, 'quiz'); await quiz(7);
  await next(8, 'finish');
  const final = await state();
  assert(final.total === 320, `score ${final.total}, expected 320`);
  await page.waitForFunction(() => document.querySelector('#scoreBig')?.textContent.trim() === '320', { timeout: 8000 });
  log(`ASSERT final: idx=8 mode=finish total=${final.total} expected=320; visible scoreBig=320`);
  await shot('final');
}
