/** תרחיש מקלדת וכפתורים לאי־שוויונות ריבועיים ומערכות. */
export default async function (page, { vp, shot, wait, log }) {
  const read = (sel) => page.$eval(sel, (el) => (el.textContent || '').trim()).catch(() => null);
  const expect = (ok, message) => { if (!ok) throw new Error(`flow: ${message}`); };
  const click = async (sel) => { await page.click(sel); await wait(500); };
  const quiz = async (idx) => {
    const answerIndex = await page.evaluate((stepIndex) => {
      const step = window.__lesson.steps[stepIndex];
      return step.opts.findIndex((option) => option.c);
    }, idx);
    expect(answerIndex >= 0, `no correct option in quiz step ${idx}`);
    await click(`#opt${answerIndex}`);
    const done = await page.evaluate(() => window.__lesson.state.done);
    expect(done, `quiz step ${idx} did not complete`);
    log(`quiz ${idx}: correct option ${answerIndex}; ${await read('#fb')}`);
    await click('#next');
  };

  log(`${vp} start: ${await read('h1')}`);
  await click('#next');
  expect(await page.evaluate(() => window.__lesson.state.idx) === 1, 'did not reach sign-map scene');
  await click('#signBetweenNegative');
  await click('#boundariesInclude');
  expect(await page.evaluate(() => window.__lesson.state.sceneReady), 'sign-map scene remains unsolved');
  log(`scene 1: ${await read('#sceneNote')}`);
  await shot('sign-map-complete');
  await click('#next');

  await quiz(2);

  // The intersection is reached with keyboard arrows only: initial P(1,2) -> P(2,3).
  expect(await page.evaluate(() => window.__lesson.state.idx) === 3, 'did not reach intersection scene');
  await page.evaluate(() => document.querySelector('#intersectionHandle').focus());
  await page.keyboard.press('ArrowRight'); await wait(160);
  await page.keyboard.press('ArrowUp'); await wait(500);
  const intersection = await page.$eval('#intersectionReadout', (el) => el.textContent.trim());
  log(`scene 3 keyboard: ${intersection}`);
  expect(intersection.includes('P(2, 3)') && intersection.includes('y₁ = 3') && intersection.includes('y₂ = 3'), 'arrow route did not reach the shared intersection');
  expect(await page.evaluate(() => window.__lesson.state.sceneReady), 'intersection scene remains unsolved');
  await shot('intersection-keyboard');
  await click('#next');

  await quiz(4);

  expect(await page.evaluate(() => window.__lesson.state.idx) === 5, 'did not reach domain check scene');
  await click('#domainValid');
  expect(await page.evaluate(() => window.__lesson.state.sceneReady), 'domain-check scene remains unsolved');
  log(`scene 5: ${await read('#sceneNote')}`);
  await click('#next');

  await quiz(6);
  await quiz(7);

  expect(await page.evaluate(() => window.__lesson.state.idx) === 8, 'did not reach finish');
  const total = await page.evaluate(() => window.__lesson.report().total);
  expect(total === 320, `expected score 320, received ${total}`);
  log(`finish score: ${total}`);
  await shot('finish-320');

  await click('#bonusToggle');
  const bonusReady = await page.$eval('#bonus', (el) => !el.hidden && !!el.querySelector('.bTitle') && !!el.querySelector('.bSub') && !!el.querySelector('.bChip') && !!el.querySelector('.bForms') && !!el.querySelector('.bOk') && !!el.querySelector('.bDice'));
  expect(bonusReady, 'bonus does not expose required machine elements');
  const bonusQuestion = await read('#bonus [data-question]');
  await click('#bonus [data-roll]');
  const afterRoll = await read('#bonus [data-question]');
  expect(afterRoll !== null, 'bonus did not retain a question after rolling');
  await click('#bonusChoice0');
  const bonusFeedback = await read('#bonus [data-result]');
  expect(bonusFeedback && bonusFeedback.startsWith('נכון:'), 'bonus marked its correct interval as wrong');
  log(`bonus: ${bonusQuestion} -> ${afterRoll}`);
  await shot('bonus-checked');
  expect(await page.evaluate(() => window.__lesson.report().total) === 320, 'bonus changed the game score');
}
