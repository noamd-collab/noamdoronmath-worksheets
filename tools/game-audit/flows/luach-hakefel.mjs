// סוד לוח הכפל — real native controls only, no pointer or lesson mutations.
export default async function (page, { vp, shot, wait, log }) {
  const assert = (ok, msg) => { if (!ok) throw new Error(`luach-hakefel(${vp}): ${msg}`); };
  const snapshot = () => page.evaluate(() => {
    const L = window.__lesson, s = L.state;
    return { idx: s.idx, mode: L.steps[s.idx].mode, ready: !!s.sceneReady, done: !!s.done, total: L.report().total };
  });
  const activate = async (selector) => {
    await page.waitForSelector(selector, { visible: true });
    assert(await page.$eval(selector, e => !e.disabled && e.getAttribute('aria-disabled') !== 'true'), `disabled ${selector}`);
    await page.focus(selector);
    await page.keyboard.press('Enter');
  };
  const expectStep = async (idx, mode) => {
    await page.waitForFunction((i) => window.__lesson.state.idx === i, { timeout: 10000 }, idx);
    const s = await snapshot();
    assert(s.mode === mode, `step ${idx}: expected ${mode}, got ${s.mode}`);
    log(`step ${idx}: ${JSON.stringify(s)}`);
  };
  const next = async (idx, mode) => {
    await activate('#next');
    await expectStep(idx, mode);
  };
  const solved = async (idx, detail) => {
    await page.waitForFunction(() => window.__lesson.state.sceneReady, { timeout: 10000 });
    const s = await snapshot();
    assert(s.idx === idx && s.ready, `scene ${idx} not solved`);
    log(`scene ${idx} PASS: ${detail}; ${JSON.stringify(s)}`);
    await shot(`scene-${idx}-solved`);
  };
  const quiz = async (idx, total) => {
    await expectStep(idx, 'quiz');
    const answer = await page.evaluate(() => {
      const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    assert(answer >= 0, `quiz ${idx}: missing answer`);
    await activate(`#opt${answer}`);
    await page.waitForFunction(() => window.__lesson.state.done, { timeout: 5000 });
    const s = await snapshot();
    assert(s.done && s.total === total, `quiz ${idx}: expected ${total}, got ${JSON.stringify(s)}`);
    log(`quiz ${idx} PASS: native opt${answer}, total=${s.total}`);
    await shot(`quiz-${idx}-answered`);
  };

  await expectStep(0, 'intro');
  await next(1, 'scene');
  assert(!(await snapshot()).ready, 'build scene prematurely solved');
  // 2 rows x 3 columns -> 4 x 6 = 24.
  for (let n = 0; n < 2; n++) await activate('[data-k="rows"][data-d="1"]');
  for (let n = 0; n < 3; n++) await activate('[data-k="cols"][data-d="1"]');
  const dimensions = await page.evaluate(() => [...document.querySelectorAll('[data-v]')].map(e => e.textContent));
  assert(dimensions[0] === '4' && dimensions[1] === '6', `rectangle dimensions ${dimensions}`);
  await solved(1, '4 rows × 6 columns = 24, Enter on stepper controls');
  await next(2, 'quiz');
  await quiz(2, 80);
  await next(3, 'scene');
  assert(!(await snapshot()).ready, 'turn scene prematurely solved');
  await activate('#sceneRow button');
  await solved(3, 'quarter-turn animation completed after native rotation button');
  assert(await page.$eval('#gTurn', e => e.getAttribute('transform').startsWith('rotate(90 ')), 'rectangle did not rotate 90 degrees');
  await next(4, 'quiz');
  await quiz(4, 160);
  await next(5, 'scene');
  assert(!(await snapshot()).ready, 'cut scene prematurely solved');
  // Prove both visible nudge controls and the slider keyboard route.
  await activate('#cutRight');
  assert(await page.$eval('#cut', e => e.getAttribute('aria-valuenow') === '2'), 'right nudge not applied');
  await activate('#cutLeft');
  assert(await page.$eval('#cut', e => e.getAttribute('aria-valuenow') === '1'), 'left nudge not applied');
  await page.$eval('#cut', e => e.focus());
  for (let k = 2; k <= 5; k++) {
    await page.keyboard.press('ArrowRight');
    assert(await page.$eval('#cut', (e, v) => Number(e.getAttribute('aria-valuenow')) === v, k), `cut expected column ${k}`);
    if (k < 5) assert(!(await snapshot()).ready, `cut solved early at ${k}`);
  }
  await solved(5, 'cut at 5 columns, 7×5 + 7×3 = 56; buttons and arrow keys');
  await next(6, 'quiz');
  await quiz(6, 240);
  await next(7, 'quiz');
  await quiz(7, 320);
  await next(8, 'finish');
  const report = await page.evaluate(() => window.__lesson.report());
  assert(report.total === 320 && report.rows.length === 4 && report.rows.every(r => r.pts === 80 && r.lv === 'strong'), `incomplete final report ${JSON.stringify(report)}`);
  await page.waitForFunction(() => document.querySelector('#scoreBig').textContent.trim() === '320', { timeout: 10000 });
  await wait(200);
  await shot('final');
  log(`PASS finish: score 320/320, all 9 steps via real keyboard controls; ${JSON.stringify(report)}`);
}
