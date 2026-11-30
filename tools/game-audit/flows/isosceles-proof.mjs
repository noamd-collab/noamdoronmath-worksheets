/** Zero-pointer-gesture completion flow for isosceles-proof. */
export default async function (page, { vp, shot, wait, log }) {
  const read = (sel) => page.$eval(sel, (el) => (el.textContent || '').trim()).catch(() => null);
  const expect = (ok, message) => { if (!ok) throw new Error(`flow: ${message}`); };
  const state = () => page.evaluate(() => ({
    step: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    angle: document.querySelector('#apexHandle')?.getAttribute('aria-valuenow') || null,
    solved: window.__lesson.state.sceneReady,
    total: window.__lesson.report().total
  }));
  const click = async (selector, label) => {
    await page.click(selector);
    await wait(550);
    log(`${label}: ${JSON.stringify(await state())}`);
  };
  const advance = async (label) => click('#next', label);
  const quiz = async (label) => {
    const current = await page.evaluate(() => {
      const s = window.__lesson.steps[window.__lesson.state.idx];
      return { index: window.__lesson.state.idx, answer: s.opts.findIndex((o) => o.c) };
    });
    expect(current.answer >= 0, `no correct option at quiz step ${current.index}`);
    await click(`#opt${current.answer}`, `${label}: selected page-marked correct option ${current.answer}`);
    expect((await page.evaluate(() => window.__lesson.state.done)) === true, `${label} did not accept the correct option`);
    await shot(`${vp}-${label}`);
    await advance(`${label}: continue`);
  };

  log(`start: ${await read('h1')}; ${JSON.stringify(await state())}`);
  await advance('intro to angle scene');

  // Scene 1: focus the SVG slider without pointer input and use only arrow keys.
  await page.evaluate(() => document.querySelector('#apexHandle').focus());
  const before = await page.$eval('#apexHandle', (el) => el.getAttribute('aria-valuenow'));
  for (let i = 0; i < 10; i += 1) {
    await page.keyboard.press('ArrowLeft');
    await wait(120);
    log(`keyboard ArrowLeft ${i + 1}/10: A=${await page.$eval('#apexHandle', (el) => el.getAttribute('aria-valuenow'))}`);
  }
  await wait(450);
  const after = await page.$eval('#apexHandle', (el) => el.getAttribute('aria-valuenow'));
  expect(before === '60' && after === '40', `keyboard did not set apex angle to 40° (${before} -> ${after})`);
  expect((await state()).solved === true, 'angle scene did not unlock after the correct calculation');
  log(`angle scene solved with keyboard: ${before}° -> ${after}°; ${await read('#sceneCap')}`);
  await shot(`${vp}-angle-keyboard`);
  await advance('angle scene to 36-degree quiz');

  await quiz('quiz-36');

  // Scene 3: choose the direct isosceles base-angle theorem.
  await click('#proofCorrect', 'proof scene: select direct theorem');
  expect((await state()).solved === true, 'proof scene did not unlock after valid reason');
  await shot(`${vp}-proof-reason`);
  await advance('proof scene to converse quiz');

  await quiz('quiz-converse');

  // Scene 5: a bisector gives equal angle parts only.
  await click('#bisectorCorrect', 'bisector scene: select valid angle-only conclusion');
  expect((await state()).solved === true, 'bisector scene did not unlock after valid conclusion');
  await shot(`${vp}-bisector-valid-only`);
  await advance('bisector scene to 65-degree quiz');

  await quiz('quiz-apex-50');
  await quiz('quiz-bisector-only');

  const finish = await state();
  const score = await page.evaluate(() => ({
    total: window.__lesson.report().total,
    maximum: window.__lesson.maxScore(),
    index: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    big: document.querySelector('#scoreBig')?.textContent
  }));
  expect(finish.step === 8 && finish.mode === 'finish', `did not reach finish (step ${finish.step}, ${finish.mode})`);
  expect(score.total === 320 && score.maximum === 320, `expected 320/320, received ${score.total}/${score.maximum}`);
  await wait(1600);
  log(`finished: score=${score.total}/${score.maximum}; finish display=${await read('#scoreBig')}`);
  await shot(`${vp}-finish-320`);
}
