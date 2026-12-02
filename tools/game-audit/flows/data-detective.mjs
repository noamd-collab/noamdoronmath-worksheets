/** Zero-pointer full play-through for data-detective. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (ok, message) => { if (!ok) throw new Error(`data-detective flow (${vp}): ${message}`); };
  const pause = async () => wait(180);
  const currentStep = async () => page.evaluate(() => window.__lesson.state.idx);
  const sceneReady = async () => page.evaluate(() => window.__lesson.state.sceneReady);
  const keyActivate = async (selector) => {
    const exists = await page.$(selector);
    expect(!!exists, `missing keyboard target ${selector}`);
    await page.evaluate((sel) => document.querySelector(sel).focus(), selector);
    await page.keyboard.press('Enter');
    await pause();
  };
  const advance = async (want) => {
    await page.click('#next');
    await wait(450);
    expect(await currentStep() === want, `did not advance to step ${want}`);
  };
  const quiz = async (index, nextIndex) => {
    expect(await currentStep() === index, `expected quiz at step ${index}`);
    const correct = await page.evaluate((i) => window.__lesson.steps[i].opts.findIndex((o) => o.c), index);
    expect(correct >= 0, `quiz ${index} has no page-declared correct option`);
    await page.click(`#opt${correct}`);
    await wait(300);
    const done = await page.evaluate(() => window.__lesson.state.done);
    expect(done, `quiz ${index} was not solved`);
    const explanation = await page.$eval('#fb', (el) => el.textContent.trim());
    log(`quiz step ${index}: chose page answer ${correct}; feedback: ${explanation}`);
    await advance(nextIndex);
  };

  log(`start ${vp}: ${await page.$eval('h1', (el) => el.textContent.trim())}`);
  await shot(`${vp}-flow-start`);
  await advance(1);

  // Complete the entire median scene with keyboard focus + Enter, no pointer input.
  for (const [sample, value] of [[0, 2], [1, 4], [2, 3], [3, 7], [4, 4]]) {
    await keyActivate(`#samplePick${sample}`);
    await keyActivate(`#axis${value}`);
    log(`keyboard scene 1: placed observation ${sample + 1} on value ${value}`);
  }
  await keyActivate('#median4');
  expect(await sceneReady(), 'median scene was not solved after preserving duplicate observations');
  log(`keyboard scene 1 solved: ${await page.$eval('#sceneNote', (el) => el.textContent.trim())}`);
  await shot(`${vp}-median-keyboard`);
  await advance(2);

  await quiz(2, 3);

  // Build the frequency table: arrow key for value 1, individual buttons for 2 and 3.
  expect(await currentStep() === 3, 'expected frequency-table scene');
  await page.evaluate(() => document.querySelector('#countValue0').focus());
  await page.keyboard.press('ArrowUp');
  await pause();
  for (let i = 0; i < 2; i += 1) { await page.click('[data-count-up="1"]'); await pause(); }
  for (let i = 0; i < 3; i += 1) { await page.click('[data-count-up="2"]'); await pause(); }
  await page.click('#frequencyCheck');
  await wait(300);
  const tableCounts = await page.$$eval('[data-count-value]', (els) => els.map((el) => el.textContent.trim()).join(','));
  expect(tableCounts === '1,2,3', `frequency counts were ${tableCounts}, not 1,2,3`);
  await page.click('#cum3');
  await wait(300);
  expect(await sceneReady(), 'frequency scene was not solved');
  log(`frequency scene: counts ${tableCounts}; cumulative through 2 = 3`);
  await shot(`${vp}-frequency-table`);
  await advance(4);

  await quiz(4, 5);

  // Select the suitable central-tendency measure and enter the range with buttons.
  expect(await currentStep() === 5, 'expected measure-and-range scene');
  await page.click('#metric-mode');
  for (let i = 0; i < 6; i += 1) await page.click('[data-range="1"]');
  await page.click('#rangeCheck');
  await wait(300);
  expect(await sceneReady(), 'measure-and-range scene was not solved');
  log(`measure-and-range scene: mode selected; range ${await page.$eval('#rangeRead', (el) => el.textContent)}`);
  await shot(`${vp}-range-scene`);
  await advance(6);

  await quiz(6, 7);
  await quiz(7, 8);
  expect(await currentStep() === 8, 'did not reach the finish screen');
  await wait(1500);
  const total = await page.evaluate(() => window.__lesson.report().total);
  expect(total === 320, `expected full score 320, got ${total}`);
  log(`finished: ${total} points; all four quiz answers came from the page's c flags`);
  await shot(`${vp}-finish-320`);
}
