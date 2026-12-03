// Full control-driven curriculum play-through; no lesson-state writes or pointer events.
export default async function (page, { vp, shot, wait, log }) {
  const assert = (ok, message) => { if (!ok) throw new Error(`bituyim-shkulim(${vp}): ${message}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson;
    return { idx: L.state.idx, ready: L.state.sceneReady, done: L.state.done, scene: L.state.scene, busy: L.state.busy };
  });
  const text = (selector) => page.$eval(selector, el => el.textContent.trim());
  const until = (fn, ...args) => page.waitForFunction(fn, { timeout: 10000 }, ...args);
  const activate = async (selector, key = 'Enter') => {
    await page.waitForSelector(selector, { visible: true });
    await until(s => { const el = document.querySelector(s); return el && !el.disabled && el.getAttribute('aria-disabled') !== 'true'; }, selector);
    // Puppeteer's HTMLElement-only focus helper rejects focusable SVG groups.
    await page.$eval(selector, el => { el.scrollIntoView({ block: 'center' }); el.focus(); });
    await page.keyboard.press(key);
  };
  const at = async (idx) => {
    await until(i => window.__lesson.state.idx === i && !window.__lesson.state.trans, idx);
    assert((await state()).idx === idx, `expected step ${idx}`);
  };
  const next = async (idx) => { await activate('#next'); await at(idx); };
  const scene = async (idx, label) => {
    const s = await state();
    assert(s.idx === idx && s.ready && !s.busy, `${label} not ready: ${JSON.stringify(s)}`);
    log(`PASS scene ${idx} ${label}: ${JSON.stringify(s)}`);
    await shot(label);
    await next(idx + 1);
  };
  const quiz = async (idx) => {
    await at(idx);
    const key = await page.evaluate(() => {
      const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    assert(key >= 0, `quiz ${idx} has no correct answer`);
    await activate(`#opt${key}`);
    await until(() => window.__lesson.state.done);
    const result = await page.evaluate(i => window.__lesson.state.res[i], idx);
    assert(result && result.pts === 80 && result.tries === 1 && result.hints === 0, `quiz ${idx} not full score: ${JSON.stringify(result)}`);
    log(`PASS quiz ${idx}: actual visible opt${key} activated with Enter, ${JSON.stringify(result)}`);
    await next(idx + 1);
  };

  await at(0);
  log(`START ${vp}: ${await text('#title')}; keyboard-only controls`);
  await next(1);
  assert(!(await state()).ready, 'bundle scene prematurely ready');
  for (let n = 1; n <= 3; n++) {
    await activate('#openBundle', n === 2 ? 'Space' : 'Enter');
    await until(count => window.__lesson.state.scene.opened === count && !window.__lesson.state.busy, n);
    assert(await text(`#bundleState${n - 1}`) === 'פתוחה', `bundle ${n} did not open`);
    assert((await state()).ready === (n === 3), `bundle readiness incorrect after ${n}`);
    log(`PASS bundle ${n}/3 opened through native button`);
  }
  await scene(1, 'scene1-bundles');
  await quiz(2);

  assert(!(await state()).ready, 'sort scene prematurely ready');
  for (let k = 0; k < 4; k++) {
    await activate(`#term${k}`, k % 2 ? 'Space' : 'Enter');
    assert(await page.$eval(`#term${k}`, el => el.getAttribute('aria-pressed')) === 'true', `term${k} not selected`);
    await activate(k % 2 ? '#sortN' : '#sortX');
    await until(count => window.__lesson.state.scene.sorted === count && !window.__lesson.state.busy, k + 1);
    assert(await page.$eval(`#term${k}`, el => el.getAttribute('aria-disabled')) === 'true', `term${k} not sorted`);
    assert((await state()).ready === (k === 3), `sort readiness incorrect after ${k + 1}`);
    log(`PASS sorted term${k} to ${k % 2 ? 'constants' : 'x'} tray using keyboard`);
  }
  assert(await text('#sumX') === '3x + 2x = 5x', 'wrong x sum');
  assert(await text('#sumN') === '6 − 1 = 5', 'wrong constant sum');
  await scene(3, 'scene3-sorted');
  await quiz(4);

  assert(await text('#chosenX') === '1', 'equivalence initial x must be 1');
  assert(await text('#valueA') === '10' && await text('#valueB') === '10', 'initial equal values missing');
  await activate('#checkX');
  assert(!(await state()).ready, 'one equal substitution must not solve equivalence scene');
  log('PASS x=1 equality correctly does not establish equivalence');
  await activate('#xMore');
  assert(await text('#chosenX') === '2', 'xMore did not increment x');
  assert(await text('#valueA') === '15' && await text('#valueB') === '13', 'counterexample arithmetic incorrect');
  assert(!(await state()).ready, 'must explicitly check the counterexample');
  await activate('#checkX');
  await until(() => window.__lesson.state.sceneReady);
  assert((await state()).scene.counterexample === 2, 'counterexample not registered');
  assert(await page.$eval('#lawProof', el => !el.hidden), 'distributive law proof not shown');
  assert(await page.$$eval('#comparisonRows tr', rows => rows.length) === 2, 'comparison table should retain both substitutions');
  await scene(5, 'scene5-counterexample');
  await quiz(6);
  await quiz(7);

  await at(8);
  const report = await page.evaluate(() => window.__lesson.report());
  assert(report.total === 320 && report.rows.length === 4 && report.rows.every(r => r.pts === 80), `expected 320: ${JSON.stringify(report)}`);
  assert((await text('#title')).includes('סיימת'), 'visible completion title missing');
  log(`PASS FINISH idx=8 score=${report.total}/320; 3 scenes and 4 quizzes, all keyboard-only`);
  await until(() => document.querySelector('#scoreBig')?.textContent.trim() === '320');
  log('PASS visible final score animation settled at 320');
  await shot('final-320');
}
