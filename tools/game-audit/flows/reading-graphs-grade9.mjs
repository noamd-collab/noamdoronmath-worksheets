/** Zero-pointer completion flow for reading-graphs-grade9. */
export default async function (page, { vp, shot, wait, log }) {
  const read = (selector) => page.$eval(selector, (el) => (el.textContent || '').trim()).catch(() => null);
  const expect = (ok, message) => { if (!ok) throw new Error(`flow: ${message}`); };
  const click = async (selector, times = 1) => {
    for (let i = 0; i < times; i += 1) { await page.click(selector); await wait(180); }
    await wait(450);
  };
  const press = async (key, times = 1) => {
    for (let i = 0; i < times; i += 1) { await page.keyboard.press(key); await wait(100); }
    await wait(450);
  };
  const index = () => page.evaluate(() => window.__lesson.state.idx);
  const advance = async (to) => {
    await click('#next');
    expect(await index() === to, `expected step ${to}, got ${await index()}`);
    log(`step ${to}: ${await read('h1')}`);
  };
  const answerQuiz = async (step) => {
    const answer = await page.evaluate((expectedStep) => {
      const lesson = window.__lesson;
      if (!lesson || lesson.state.idx !== expectedStep) return null;
      return lesson.steps[expectedStep].opts.findIndex((o) => o.c === true);
    }, step);
    expect(Number.isInteger(answer) && answer >= 0, `no page-provided correct answer for step ${step}`);
    const label = await read(`#opt${answer}`);
    await click(`#opt${answer}`);
    expect(await page.evaluate(() => window.__lesson.state.done), `quiz at step ${step} did not complete`);
    log(`step ${step}: selected page-provided correct answer “${label}”`);
    await shot(`quiz-${step}`);
  };
  const bonusAnswerIndex = async () => page.evaluate(() => {
    const points = document.querySelector('#bonus [data-bgraph] polyline')?.getAttribute('points');
    if (!points) return null;
    const ys = points.trim().split(/\s+/).map((p) => Number(p.split(',')[1]));
    if (ys.length !== 3 || ys.some((n) => !Number.isFinite(n))) return null;
    return ys[0] > ys[2] ? 0 : ys[0] === ys[2] ? 1 : 2;
  });
  const checkBonusGraph = async (label) => {
    const state = await page.evaluate(() => {
      const box = document.querySelector('#bonus');
      const scale = Number(box?.querySelector('[data-scale-readout]')?.textContent);
      const graph = box?.querySelector('[data-bgraph] svg');
      const points = graph?.querySelector('polyline')?.getAttribute('points');
      const ys = points ? points.trim().split(/\s+/).map((p) => Number(p.split(',')[1])) : [];
      const choices = [...(box?.querySelectorAll('[data-choice]') || [])].map((b) => Number(b.getAttribute('data-choice')));
      return { scale, ys, choices, note: box?.querySelector('[data-bscale]')?.textContent || '' };
    });
    expect(state.scale >= 1 && state.scale <= 3, `${label}: bonus scale is outside 1–3 (${state.scale})`);
    expect(state.ys.length === 3 && state.ys.every(Number.isFinite), `${label}: graph does not show three plotted points`);
    expect(state.note.includes(String(state.scale)), `${label}: explicit scale text is missing`);
    const answer = await bonusAnswerIndex();
    expect(answer !== null && state.choices.includes(answer), `${label}: trend question or matching answer is missing`);
    await click(`#bonus [data-choice="${answer}"]`);
    const feedback = await read('#bonus [data-feedback]');
    expect(feedback?.startsWith('נכון.'), `${label}: correct trend answer was not accepted (${feedback})`);
    log(`${label}: scale ${state.scale}; plotted trend classified correctly as ${['עולה', 'קבוע', 'יורד'][answer]}`);
  };

  log(`start (${vp}): ${await read('h1')}`);
  expect(await index() === 0, 'did not start at introduction');
  expect((await read('#heroNote'))?.includes('ציר'), 'intro does not explain axes and units');
  await shot('intro');

  await advance(1);
  await page.$eval('#pointHandle', (el) => el.focus());
  await press('ArrowRight', 2);
  await press('ArrowUp', 4);
  const point1 = await read('#pointReadout');
  expect(await page.evaluate(() => window.__lesson.state.sceneReady), 'keyboard did not solve temperature-point scene');
  expect(point1?.includes('(2, 18)'), `temperature graph readout is not (2, 18): ${point1}`);
  log(`step 1: keyboard positioned the point at ${point1}`);
  await shot('temperature-point-keyboard');

  await advance(2);
  await answerQuiz(2);
  await advance(3);
  for (let i = 0; i < 3; i += 1) {
    await click(`#segment-select-${i}`);
    await click(`#trend-${i}`);
  }
  expect(await page.evaluate(() => window.__lesson.state.sceneReady), 'button classifications did not solve trend scene');
  expect((await read('#trendReadout'))?.includes('עולה · קבוע · יורד'), 'trend classifications are not all reflected');
  log('step 3: visible buttons classified the rising, constant, and falling segments');
  await shot('trends-buttons');

  await advance(4);
  await answerQuiz(4);
  await advance(5);
  await click('#point-x-inc', 2);
  await click('#point-y-inc', 4);
  const point5 = await read('#pointReadout');
  expect(await page.evaluate(() => window.__lesson.state.sceneReady), 'visible buttons did not solve scaled-point scene');
  expect(point5?.includes('(4, 8)'), `scaled graph readout is not (4, 8): ${point5}`);
  log(`step 5: visible buttons positioned the point at ${point5}, with scale 2 per grid line`);
  await shot('scaled-point-buttons');

  await advance(6);
  await answerQuiz(6);
  await advance(7);
  await answerQuiz(7);
  await advance(8);
  await wait(1800);
  const total = await page.evaluate(() => window.__lesson.report().total);
  const displayed = await read('[data-score]');
  expect(total === 320, `expected perfect score 320, got ${total}`);
  expect(displayed === '320', `finish display is not 320: ${displayed}`);
  expect((await read('#finalEq'))?.includes('יחידות'), 'finish summary does not state a reading rule');
  log(`finish: score ${total}/320`);
  await shot('finish-320');

  await wait(5400);
  const isBonusHidden = await page.$eval('#bonus', (el) => el.hidden);
  if (isBonusHidden) await click('#bonusToggle');
  expect(!(await page.$eval('#bonus', (el) => el.hidden)), 'bonus did not open');
  await checkBonusGraph('bonus initial roll');
  await shot('bonus-initial');
  await click('#bonus [data-roll]');
  await checkBonusGraph('bonus new roll');
  expect(await page.evaluate(() => window.__lesson.report().total) === 320, 'bonus altered lesson score');
  await shot('bonus-new-roll');
  log('bonus: checked two randomized graph rolls, each with a stated 1–3 scale; score unchanged');
}
