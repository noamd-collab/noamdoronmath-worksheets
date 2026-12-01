/** Complete keyboard-only flow: משחק משוואות על מאזניים עם אליהו. */
export default async function (page, { vp, shot, log }) {
  const assert = (ok, text) => { if (!ok) throw new Error(`maznayim: ${text}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson;
    return { idx: L.state.idx, ready: !!L.state.sceneReady, busy: !!L.state.busy,
      done: !!L.state.done, mode: L.steps[L.state.idx].mode, total: L.report().total };
  });
  const text = (selector) => page.$eval(selector, el => el.textContent.trim());
  const press = async (selector) => {
    await page.waitForSelector(selector, { visible: true });
    assert(await page.$eval(selector, el => !el.disabled && el.getAttribute('aria-disabled') !== 'true'), `disabled control ${selector}`);
    await page.focus(selector);
    await page.keyboard.press('Enter');
  };
  const step = async (idx, ready = false) => {
    await page.waitForFunction((i) => window.__lesson.state.idx === i && !window.__lesson.state.busy, { timeout: 12000 }, idx);
    const s = await state();
    assert(s.idx === idx, `expected step ${idx}: ${JSON.stringify(s)}`);
    if (s.mode === 'scene') assert(s.ready === ready, `step ${idx} ready expected ${ready}: ${JSON.stringify(s)}`);
    return s;
  };
  const solved = async (idx, label) => {
    await page.waitForFunction((i) => window.__lesson.state.idx === i && window.__lesson.state.sceneReady && !window.__lesson.state.busy, { timeout: 12000 }, idx);
    log(`ASSERT ${label}: ${JSON.stringify(await step(idx, true))}; caption=${await text('#sceneCap')}`);
    await shot(label);
  };
  const next = async (idx) => {
    await page.waitForFunction(() => document.querySelector('#next').getAttribute('aria-disabled') === 'false', { timeout: 12000 });
    await press('#next');
    await step(idx);
  };
  const quiz = async (idx) => {
    const s = await step(idx);
    assert(s.mode === 'quiz' && !s.done, `quiz ${idx} not fresh`);
    const correct = await page.evaluate(() => { const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex(o => o.c); });
    assert(correct >= 0, `missing quiz answer ${idx}`);
    await press(`#opt${correct}`);
    await page.waitForFunction(() => window.__lesson.state.done && !window.__lesson.state.busy, { timeout: 12000 });
    const result = await page.evaluate((i) => window.__lesson.state.res[i], idx);
    assert(result.pts === 80 && result.tries === 1 && result.hints === 0, `quiz ${idx}: ${JSON.stringify(result)}`);
    log(`ASSERT quiz ${idx}: ${JSON.stringify(result)}`);
    await shot(`quiz-${idx}`);
  };

  await step(0);
  log(`${vp}: keyboard-only start; ${await text('#title')}`);
  await next(1);
  // Both experiments are required by the lesson, including the deliberately illegal action.
  await press('#sceneRow button:nth-child(1)');
  await page.waitForFunction(() => !window.__lesson.state.busy && document.querySelector('[data-red]').textContent.includes('החזרנו'), { timeout: 12000 });
  assert(!(await state()).ready, 'one-pan experiment alone must not unlock next');
  log(`ASSERT one-pan experiment restored balance; ready=false; ${await text('[data-red]')}`);
  await shot('scene-1-one-pan');
  await press('#sceneRow button:nth-child(2)');
  await solved(1, 'scene-1-both-pans');
  assert(/2x\s*\+\s*2\s*=\s*10/.test(await text('#sceneCap')), 'both-pan subtraction equation');
  await next(2);
  await quiz(2);
  await next(3);
  await press('#sceneRow button:nth-child(2)');
  assert(!(await state()).ready, 'guided scene must require both operations');
  assert(/3x\s*=\s*9/.test(await text('#sceneCap')), 'guided subtraction gives 3x=9');
  log(`ASSERT guided intermediate: ${await text('#sceneCap')}; ready=false`);
  await press('#sceneRow button:nth-child(1)');
  await solved(3, 'scene-3-solved');
  assert(/x\s*=\s*3/.test(await text('#sceneCap')), 'guided final x=3');
  await next(4);
  await quiz(4);
  await next(5);
  await press('#sceneRow button');
  await solved(5, 'scene-5-four-groups');
  assert(/x\s*=\s*12\s*÷\s*4\s*=\s*3/.test(await text('#sceneCap')), 'division produces x=3');
  await next(6);
  await quiz(6);
  await next(7);
  await quiz(7);
  await next(8);
  const final = await state();
  assert(final.mode === 'finish' && final.total === 320, `final ${JSON.stringify(final)}`);
  await page.waitForFunction(() => document.querySelector('#scoreBig').textContent.trim() === '320', { timeout: 12000 });
  assert(await page.$eval('#panelFinish', el => !el.hidden), 'visible finish panel');
  log(`ASSERT FINISH expected=320 actual=320 ${JSON.stringify(final)}`);
  await shot('final');
}
