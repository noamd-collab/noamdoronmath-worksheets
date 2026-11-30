/**
 * Zero-pointer play-through for square-diff. Only page.click and keyboard input
 * perform interactions; quiz answers are discovered from the loaded game spec.
 */
export default async function (page, { vp, shot, wait, log }) {
  const read = (selector) => page.$eval(selector, (el) => (el.textContent || '').trim()).catch(() => null);
  const expect = (ok, message) => { if (!ok) throw new Error(`flow: ${message}`); };
  const click = async (selector) => { await page.click(selector); await wait(450); };
  const press = async (key) => { await page.keyboard.press(key); await wait(300); };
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
      return lesson.steps[expectedStep].opts.findIndex((option) => option.c === true);
    }, step);
    expect(Number.isInteger(answer) && answer >= 0, `no correct answer found in page data for step ${step}`);
    const label = await read(`#opt${answer}`);
    await click(`#opt${answer}`);
    expect(await page.evaluate(() => window.__lesson.state.done), `quiz at step ${step} did not complete`);
    log(`step ${step}: chose page-provided correct option ${label}`);
    await shot(`quiz-${step}`);
  };

  log(`start (${vp}): ${await read('h1')}`);
  expect(await index() === 0, 'did not start at the introduction');
  await shot('intro');
  await advance(1);

  // Sort the three cards with arrow keys; complete the scene with a button.
  await page.$eval('#sortCard0', (el) => el.focus());
  await press('ArrowLeft');
  await page.$eval('#sortCard1', (el) => el.focus());
  await press('ArrowRight');
  await page.$eval('#sortCard2', (el) => el.focus());
  await press('ArrowRight');
  expect(await read('#sortPair0') !== null, 'correct factor-pair choice is missing');
  await click('#sortPair0');
  expect(await page.evaluate(() => window.__lesson.state.sceneReady), 'sorting scene did not solve');
  log('step 1: keyboard classified all cards; button committed the conjugate factors');
  await shot('sort-complete');
  await advance(2);
  await answerQuiz(2);

  await click('#next');
  expect(await index() === 3, 'did not reach the root-and-sign scene');
  log(`step 3: ${await read('h1')}`);
  await page.$eval('#sign0', (el) => el.focus());
  await press('ArrowLeft');
  await page.$eval('#sign1', (el) => el.focus());
  await press('ArrowRight');
  expect(await page.evaluate(() => window.__lesson.state.sceneReady), 'keyboard did not solve root-and-sign scene');
  log('step 3: solved both conjugate signs with arrow keys only');
  await shot('roots-keyboard');
  await advance(4);
  await answerQuiz(4);

  await advance(5);
  await click('#fixConjugates');
  expect(await page.evaluate(() => window.__lesson.state.sceneReady), 'correction scene did not solve');
  log(`step 5: ${await read('#sceneNote')}`);
  await shot('error-corrected');
  await advance(6);
  await answerQuiz(6);
  await advance(7);
  await answerQuiz(7);
  await advance(8);
  await wait(1600);

  const total = await page.evaluate(() => window.__lesson.report().total);
  const displayed = await read('[data-score]');
  log(`finish: report total ${total}; displayed score ${displayed}`);
  expect(total === 320, `expected 320 points, got ${total}`);
  expect((await read('#finalEq'))?.includes('a²'), 'closing formula is missing');
  await shot('finish-320');

  await click('#bonusToggle');
  const bonusWorks = async () => page.evaluate(() => {
    const question = document.querySelector('#bonus [data-question]')?.textContent || '';
    const answer = document.querySelector('#bonus [data-forms]')?.firstElementChild?.textContent || '';
    const q = question.match(/(\d+)x²\s*−\s*(\d+)/);
    const f = answer.match(/\((\d+)x\s*−\s*(\d+)\)\((\d+)x\s*\+\s*(\d+)\)/);
    return !!q && !!f && f[1] === f[3] && f[2] === f[4]
      && Number(f[1]) ** 2 === Number(q[1]) && Number(f[2]) ** 2 === Number(q[2]);
  });
  expect(await bonusWorks(), 'practice machine did not show factors matching its square terms');
  await shot('bonus-machine');
  await click('#bonus [data-roll]');
  expect(await bonusWorks(), 'new practice-machine roll did not show matching conjugate factors');
  const afterBonus = await page.evaluate(() => window.__lesson.report().total);
  expect(afterBonus === 320, `bonus changed score from 320 to ${afterBonus}`);
  log('finish: randomized bonus shows valid conjugate factors after a new roll; score remains 320');
}
