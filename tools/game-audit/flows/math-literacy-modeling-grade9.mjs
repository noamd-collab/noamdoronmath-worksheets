export default async function (page, { vp, shot, wait, log }) {
  const read = (selector) => page.$eval(selector, (el) => (el.textContent || '').trim()).catch(() => null);
  const click = async (selector) => { await page.click(selector); await wait(250); };
  const press = async (key, times = 1) => {
    for (let i = 0; i < times; i += 1) { await page.keyboard.press(key); await wait(130); }
  };
  const expect = (condition, message) => { if (!condition) throw new Error(`math-literacy flow: ${message}`); };
  const step = async (index) => page.evaluate((i) => window.__lesson.goStep(i), index);
  const answer = async (index) => {
    const correct = await page.evaluate((i) => {
      const q = window.__lesson.steps[i];
      return q.opts.findIndex((o) => o.c);
    }, index);
    expect(correct >= 0, `quiz ${index} has no correct option`);
    await click(`#opt${correct}`);
    const done = await page.evaluate(() => window.__lesson.state.done);
    expect(done, `quiz ${index} was not marked done`);
    log(`quiz ${index}: selected spec-derived correct option ${correct}; ${await read('#fb')}`);
  };

  expect(await page.evaluate(() => window.__lesson.steps.length) === 9, 'expected exactly nine steps');
  log(`${vp}: start — ${await read('h1')}`);

  // Step 0: intro.
  await click('#next');
  log(`step 1: ${await read('h1')}`);

  // Step 1: choose hours and shekels using the visible controls.
  await click('#hHours');
  await click('#cShekels');
  await click('#checkVariables');
  expect(await page.evaluate(() => window.__lesson.state.sceneReady), 'unit scene did not solve');
  log(`scene 1 solved: ${await read('#sceneNote')}`);
  await shot('units-solved');
  await click('#next');

  // Step 2: correct answer is derived from the lesson data, not a hard-coded index.
  await answer(2);
  await click('#next');

  // Step 3: use keyboard arrows for the hourly rate and buttons for the initial fee.
  await page.evaluate(() => document.querySelector('#rateRead').focus());
  await press('ArrowRight');
  await click('#basePlus');
  await click('#basePlus');
  log(`model tuning: base=${await page.$eval('#baseRead', (el) => el.getAttribute('aria-valuenow'))}, rate=${await page.$eval('#rateRead', (el) => el.getAttribute('aria-valuenow'))}`);
  await click('#fitModel');
  expect(await page.evaluate(() => window.__lesson.state.sceneReady), 'model scene did not solve after button and arrow input');
  log(`scene 3 solved: ${await read('#sceneNote')}`);
  await shot('model-keyboard');
  await click('#next');

  // Step 4.
  await answer(4);
  await click('#next');

  // Step 5: 4 hours gives A=32 and B=31, so B is cheaper.
  await click('#chooseB');
  expect(await page.evaluate(() => window.__lesson.state.sceneReady), 'comparison scene did not solve');
  log(`scene 5 solved at ${await page.$eval('#hoursRead', (el) => el.getAttribute('aria-valuenow'))} hours: ${await read('#sceneNote')}`);
  await shot('comparison-solved');
  await click('#next');

  // Step 6 and step 7.
  await answer(6);
  await click('#next');
  await answer(7);
  await click('#next');

  const final = await page.evaluate(() => ({
    index: window.__lesson.state.idx,
    total: window.__lesson.report().total,
    max: window.__lesson.maxScore(),
    bonus: Boolean(window.__lesson.spec.bonus)
  }));
  expect(final.index === 8, `expected finish step 8, got ${final.index}`);
  expect(final.total === 320 && final.max === 320, `expected 320/320, got ${final.total}/${final.max}`);
  log(`finished: ${final.total}/${final.max}; bonus built: ${final.bonus}`);
  await shot('finish-320');
}
