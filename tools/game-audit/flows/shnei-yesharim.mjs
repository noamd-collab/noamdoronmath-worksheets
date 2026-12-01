/** Full zero-pointer flow: intersection, all three cases, substitution, four quizzes. */
export default async function (page, { vp, shot, log }) {
  const expect = (ok, message) => { if (!ok) throw new Error(`shnei-yesharim: ${message}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson;
    return { idx: L.state.idx, mode: L.steps[L.state.idx].mode, ready: L.state.sceneReady, done: L.state.done, total: L.report().total };
  });
  const activate = async (selector, times = 1) => {
    for (let n = 0; n < times; n++) {
      await page.waitForSelector(selector, { visible: true, timeout: 10000 });
      expect(await page.$eval(selector, el => !el.disabled), `${selector} disabled`);
      await page.focus(selector);
      await page.keyboard.press('Enter');
    }
  };
  const at = async (idx, mode) => {
    await page.waitForFunction((i) => window.__lesson?.state.idx === i, { timeout: 10000 }, idx);
    const s = await state();
    expect(s.mode === mode, `step ${idx}: expected ${mode}, got ${s.mode}`);
    log(`${vp}: entered step ${idx} (${mode}) score=${s.total}`);
    return s;
  };
  const next = async (idx, mode) => { await activate('#next'); return at(idx, mode); };
  const solved = async (idx) => {
    const s = await state();
    expect(s.idx === idx && s.ready, `scene ${idx} not ready: ${JSON.stringify(s)}`);
    log(`scene ${idx}: ready after actual controls; ${JSON.stringify(s)}`);
    await shot(`scene-${idx}-solved`);
  };
  const quiz = async (idx) => {
    await at(idx, 'quiz');
    const correct = await page.evaluate(() => {
      const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    expect(correct >= 0, `quiz ${idx} missing answer`);
    await activate(`#opt${correct}`);
    await page.waitForFunction(() => window.__lesson.state.done, { timeout: 10000 });
    const s = await state();
    const earned = await page.evaluate(i => window.__lesson.state.res[i], idx);
    expect(earned.pts === 80 && earned.tries === 1 && earned.hints === 0, `quiz ${idx} not full score`);
    log(`quiz ${idx}: ${JSON.stringify(earned)} total=${s.total}`);
  };

  await at(0, 'intro');
  await next(1, 'scene');
  expect(!(await state()).ready, 'intersection prematurely solved');
  await activate('#bValPlus', 2);
  await page.$eval('#bHandle', el => el.focus());
  await page.keyboard.press('ArrowUp');
  expect(await page.$eval('#bHandle', el => el.getAttribute('aria-valuenow')) === '5', 'b must equal 5');
  expect(await page.$eval('[data-meet]', el => el.textContent) === '(2, 3)', 'intersection must be (2, 3)');
  await solved(1);

  await next(2, 'quiz'); await quiz(2);
  await next(3, 'scene');
  expect(!(await state()).ready, 'classification prematurely solved');
  await activate('#verdictOne');
  await activate('#m2Plus', 2); // m1=m2=1; b1=0, b2=2: parallel.
  expect(await page.$eval('[data-value="m2"]', el => el.textContent) === '1', 'second slope must equal 1');
  await activate('#verdictNone');
  expect(!(await state()).ready, 'classification completed before infinite case');
  await activate('#b2Minus', 2); // Identical lines.
  expect(await page.$eval('[data-value="b2"]', el => el.textContent) === '0', 'second intercept must equal 0');
  await activate('#verdictInf');
  const cases = await page.$$eval('[data-list] li', els => els.map(el => el.textContent));
  expect(cases.length === 3 && cases.every(t => t.startsWith('✓')), `missing case: ${cases}`);
  log(`scene 3 all classifications: ${JSON.stringify(cases)}`);
  await solved(3);

  await next(4, 'quiz'); await quiz(4);
  await next(5, 'scene');
  expect(!(await state()).ready, 'substitution prematurely solved');
  const counts = [1, 3, 4, 6];
  for (let k = 1; k <= 4; k++) {
    await activate(`#subStep${k}`);
    const lines = await page.$$eval('[data-paper] bdi', els => els.map(el => el.textContent));
    expect(lines.length === counts[k - 1], `substitution stage ${k} wrong line count: ${lines}`);
    expect((await state()).ready === (k === 4), `substitution stage ${k} readiness wrong`);
    log(`substitution stage ${k}: ${JSON.stringify(lines)}`);
  }
  expect(await page.$eval('#subPoint', el => el.getAttribute('visibility')) === 'visible', 'solution point not shown');
  await solved(5);
  await next(6, 'quiz'); await quiz(6);
  await next(7, 'quiz'); await quiz(7);
  await next(8, 'finish');
  const final = await state();
  expect(final.total === 320, `expected 320, got ${final.total}`);
  const rows = await page.evaluate(() => window.__lesson.report().rows);
  expect(rows.length === 4 && rows.every(r => r.pts === 80 && r.lv === 'strong'), 'report not four strong skills');
  log(`COMPLETE ${JSON.stringify(final)}; report=${JSON.stringify(rows)}`);
  await page.waitForFunction(() => document.querySelector('#scoreBig')?.textContent === '320', { timeout: 10000 });
  await shot('final');
}
