/** Flow בדיקה ללא פעולות עכבר; כל חידון נענה לפי ה־spec החי. */
export default async function (page, { vp, shot, wait, log }) {
  const read = (sel) => page.$eval(sel, (el) => (el.textContent || '').trim()).catch(() => null);
  const expect = (ok, message) => { if (!ok) throw new Error(`flow: ${message}`); };
  const state = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    score: window.__lesson.report().total,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode
  }));
  const click = async (selector) => {
    await page.click(selector);
    await wait(700);
    log(`click ${selector}; step=${(await state()).idx}; ${await read('#sceneNote') || await read('#fb') || await read('#cue') || ''}`);
  };
  const press = async (key, count = 1) => {
    for (let i = 0; i < count; i += 1) {
      await page.keyboard.press(key);
      await wait(140);
    }
    await wait(400);
    log(`key ${key}×${count}; step=${(await state()).idx}; ${await read('#sceneNote') || await read('#fb') || await read('#cue') || ''}`);
  };
  const next = async (expectedIndex) => {
    await click('#next');
    const s = await state();
    expect(s.idx === expectedIndex, `expected step ${expectedIndex}, reached ${s.idx}`);
  };
  const answer = async (idx) => {
    const optionInfo = await page.evaluate((step) => {
      const lesson = window.__lesson;
      const answerIndex = lesson.steps[step].opts.findIndex((o) => o.c);
      if (answerIndex < 0) throw new Error(`no correct option at ${step}`);
      return { answerIndex, label: String(lesson.steps[step].opts[answerIndex].t) };
    }, idx);
    await click(`#opt${optionInfo.answerIndex}`);
    const s = await state();
    expect(s.idx === idx && s.done, `quiz ${idx} did not resolve`);
    log(`correct option from spec at ${idx}: ${optionInfo.label}`);
  };

  log(`start ${vp}: ${await read('h1')}`);
  await next(1);

  // Scene 1: use only arrow keys to move along the function graph.
  await page.evaluate(() => document.querySelector('#functionHandle').focus());
  await press('ArrowRight', 2);
  expect((await state()).ready, 'function-graph scene not solved by keyboard');
  await shot('function-graph-arrows');
  await next(2);

  await answer(2);
  await next(3);

  // Table: arrow keys move between input rows and adjust output values.
  await page.evaluate(() => document.querySelector('#tableHandle').focus());
  await press('ArrowLeft');
  await press('ArrowDown');
  await press('ArrowLeft');
  await press('ArrowDown');
  await press('ArrowRight');
  expect((await state()).ready, 'input-output table did not match all three function values');
  await shot('table-complete');
  await next(4);

  await answer(4);
  await next(5);

  // Select the proper rule from the graph using arrows and Enter.
  await page.evaluate(() => document.querySelector('#ruleHandle').focus());
  await press('ArrowLeft');
  await press('Enter');
  expect((await state()).ready, 'rule-from-graph scene not solved by keyboard');
  await shot('rule-from-graph-keyboard');
  await next(6);

  await answer(6);
  await next(7);
  await answer(7);
  await next(8);

  const total = await page.evaluate(() => window.__lesson.report().total);
  log(`finish: score=${total}; formula=${await read('#finalEq')}`);
  expect(total === 320, `expected 320 points, got ${total}`);
  await shot('finished-320');

  // Check the optional function machine if its toggle is present.
  const bonusVisible = await page.$eval('#bonusToggle', (el) => !el.hidden).catch(() => false);
  if (bonusVisible) {
    await click('#bonusToggle');
    expect(await read('#bonus .bTitle') === 'מכונת פונקציות', 'bonus machine did not open');
    const before = await read('#bonus [data-calc]');
    await click('#bonus [data-x="1"]');
    const after = await read('#bonus [data-calc]');
    expect(before !== after, 'bonus input button did not update the output calculation');
    log(`bonus verified: ${before} -> ${after}`);
  } else {
    log('bonus toggle unavailable on finish screen');
  }
}
