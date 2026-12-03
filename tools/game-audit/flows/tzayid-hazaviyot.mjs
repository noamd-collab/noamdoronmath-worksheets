export default async function(page, { vp, shot, wait, log }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson;
    return { idx: L.state.idx, ready: L.state.sceneReady, done: L.state.done, score: L.report().total, mode: L.steps[L.state.idx].mode };
  });
  const activate = async (selector) => {
    await page.waitForSelector(selector, { visible: true, timeout: 10000 });
    await page.$eval(selector, el => { el.scrollIntoView({ block: 'center' }); el.focus(); });
    assert(await page.$eval(selector, el => document.activeElement === el && !el.disabled), `Cannot focus enabled control ${selector}`);
    await page.keyboard.press('Enter');
  };
  const at = async (idx) => {
    await page.waitForFunction(i => window.__lesson.state.idx === i, { timeout: 8000 }, idx);
    log(`step ${idx}: ${JSON.stringify(await state())}`);
  };
  const next = async (idx) => { await activate('#next'); await at(idx); };
  const solved = async (idx, name) => {
    const s = await state();
    assert(s.idx === idx && s.ready, `${name}: scene not solved ${JSON.stringify(s)}`);
    log(`ASSERT ${name} sceneReady=true`);
    await shot(`${idx}-${name}`);
    await next(idx + 1);
  };
  const quiz = async (idx, expectedScore) => {
    await at(idx);
    const k = await page.evaluate(() => { const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex(o => o.c); });
    assert(k >= 0, `Missing correct option step ${idx}`);
    await activate(`#opt${k}`);
    const s = await state();
    assert(s.done && s.score === expectedScore, `Quiz ${idx}: ${JSON.stringify(s)}`);
    log(`ASSERT quiz ${idx} answered through #opt${k}; total=${s.score}`);
    await next(idx + 1);
  };
  log(`start ${vp}: zero-pointer full flow`);
  await at(0);
  await next(1);
  assert(!(await state()).ready, 'Rotation scene unexpectedly unlocked');
  // Button rotation, followed by the accessible SVG slider keyboard route.
  for (let i = 0; i < 8; i++) await activate('#rotMinus');
  assert(await page.$eval('#knobG', e => +e.getAttribute('aria-valuenow')) === 75, 'Expected angle 75 after eight button activations');
  assert(!(await state()).ready, 'Angle 75 must not solve scene');
  await page.$eval('#knobG', el => el.focus());
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
  assert(await page.$eval('#knobG', e => +e.getAttribute('aria-valuenow')) === 70, 'Keyboard rotation did not reach 70');
  await solved(1, 'crossing-lines');
  await quiz(2, 80);
  assert(!(await state()).ready, 'Chain unexpectedly unlocked');
  await activate('#pickLeft');
  assert(!(await state()).ready, 'One known angle must not solve chain');
  await activate('#pickRight');
  assert(!(await state()).ready, 'Known angles alone must not reveal answer');
  await activate('#pickMid');
  assert(await page.$eval('#l1', e => e.textContent) === '50°', 'Missing angle should be 50 degrees');
  await solved(3, 'angle-chain');
  await quiz(4, 160);
  assert(!(await state()).ready, 'Parallel scene unexpectedly unlocked');
  await activate('#ang02');
  assert(!(await state()).ready, 'One target must not solve parallel scene');
  await activate('#ang10');
  assert(!(await state()).ready, 'Two targets must not solve parallel scene');
  await activate('#ang12');
  for (const id of ['t02', 't10', 't12']) assert(await page.$eval(`#${id}`, e => e.textContent) === '60°', `${id} not revealed`);
  await solved(5, 'parallel-lines');
  await quiz(6, 240);
  await quiz(7, 320);
  const s = await state();
  assert(s.idx === 8 && s.mode === 'finish' && s.score === 320, `Not complete ${JSON.stringify(s)}`);
  await page.waitForFunction(() => window.__lesson.counting === false && document.querySelector('#scoreBig').textContent.trim() === '320', { timeout: 10000 });
  await page.$eval('#scoreBig', el => el.scrollIntoView({ block: 'center' }));
  await wait(300);
  log(`ASSERT finish idx=8 score=320 expected=320; all 3 scenes and 4 quizzes complete`);
  await shot('final');
}
