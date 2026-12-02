/** Zero-pointer full play-through for probability-grade9. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (ok, message) => { if (!ok) throw new Error(`probability-grade9 flow (${vp}): ${message}`); };
  const pause = async (ms = 220) => wait(ms);
  const stepIndex = async () => page.evaluate(() => window.__lesson.state.idx);
  const solved = async () => page.evaluate(() => window.__lesson.state.sceneReady);
  const advance = async (target) => {
    await page.click('#next');
    await wait(450);
    expect(await stepIndex() === target, `did not advance to step ${target}`);
    log(`advanced to step ${target}: ${await page.$eval('h1', (el) => el.textContent.trim())}`);
  };
  const keyActivate = async (selector) => {
    expect(!!(await page.$(selector)), `missing keyboard target ${selector}`);
    await page.evaluate((sel) => document.querySelector(sel).focus(), selector);
    await page.keyboard.press('Enter');
    await pause();
  };
  const quiz = async (index, target) => {
    expect(await stepIndex() === index, `expected quiz at step ${index}`);
    const correct = await page.evaluate((i) => window.__lesson.steps[i].opts.findIndex((o) => o.c), index);
    expect(correct >= 0, `quiz ${index} has no marked correct answer`);
    await page.click(`#opt${correct}`);
    await pause(350);
    expect(await page.evaluate(() => window.__lesson.state.done), `quiz ${index} did not resolve`);
    log(`quiz ${index}: chose page-declared correct option ${correct}; ${await page.$eval('#fb', (el) => el.textContent.trim())}`);
    await advance(target);
  };
  const clickChoice = async (selector) => {
    expect(!!(await page.$(selector)), `missing scene control ${selector}`);
    await page.click(selector);
    await pause();
  };

  log(`start ${vp}: ${await page.$eval('h1', (el) => el.textContent.trim())}`);
  await shot(`${vp}-start`);
  await advance(1);

  // Solve the entire die sample-space scene using focus + Enter only.
  for (const n of [2, 4, 6]) {
    await keyActivate(`#pick${n}`);
    log(`keyboard scene 1: selected even outcome ${n}`);
  }
  expect(await solved(), 'keyboard selection did not solve the die sample-space scene');
  log(`scene 1 solved by keyboard: ${await page.$eval('#sceneNote', (el) => el.textContent.trim())}`);
  await shot(`${vp}-sample-space-keyboard`);
  await advance(2);

  await quiz(2, 3);

  // Mark all and only the paths containing at least one head.
  for (const outcome of ['HH', 'HT', 'TH']) await clickChoice(`#leaf${outcome}`);
  expect(await solved(), 'the two-toss tree scene was not solved');
  log(`scene 3 paths: ${await page.$eval('#sceneNote', (el) => el.textContent.trim())}`);
  await shot(`${vp}-tree-scene`);
  await advance(4);

  await quiz(4, 5);

  // Draw red without replacement, then choose the updated conditional chance.
  await clickChoice('#drawRed');
  await clickChoice('#ansHalf');
  expect(await solved(), 'no-replacement scene was not solved');
  log(`scene 5 after removal: ${await page.$eval('#sceneNote', (el) => el.textContent.trim())}`);
  await shot(`${vp}-without-replacement`);
  await advance(6);

  await quiz(6, 7);
  await quiz(7, 8);
  expect(await stepIndex() === 8, 'did not reach the finish screen');
  await wait(1500);
  const total = await page.evaluate(() => window.__lesson.report().total);
  expect(total === 320, `expected full score 320, received ${total}`);
  log(`finish: ${total} points; four quiz answers were selected from each page's correct flag`);
  await shot(`${vp}-finish-320`);

  // Exercise three successive randomly generated bonus prompts when available.
  const bonusHidden = await page.$eval('#bonus', (el) => el.hidden);
  if (bonusHidden) await page.click('#bonusToggle');
  await pause(450);
  for (let round = 1; round <= 3; round += 1) {
    const prompt = await page.$eval('#bonus .bSub', (el) => el.textContent.trim());
    const match = prompt.match(/המאורע: יצא (.*?)\. כמה תוצאות/);
    expect(!!match, `bonus prompt format unexpected: ${prompt}`);
    const count = match[1].split(' או ').length;
    expect(count >= 1, 'bonus generated an empty event');
    for (let i = 0; i < count; i += 1) {
      await page.click('#bonus [data-step="1"]');
      await pause(90);
    }
    await page.click('#bonus [data-check]');
    await pause(200);
    const feedback = await page.$eval('#bonus [data-ok]', (el) => el.textContent.trim());
    expect(feedback.startsWith('נכון!'), `bonus round ${round} failed for ${count} favorable outcomes: ${feedback}`);
    log(`bonus round ${round}: prompt has ${count} favorable outcomes; ${feedback}`);
    if (round < 3) {
      await page.click('#bonus [data-roll]');
      await pause(180);
    }
  }
  await shot(`${vp}-bonus-three-rolls`);
}
