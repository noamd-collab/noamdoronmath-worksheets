/** מסלול בדיקה מלא ונגיש לבעיות מילוליות; אינו משתמש במחוות מצביע. */
export default async function (page, { vp, shot, wait, log }) {
  const read = (selector) => page.$eval(selector, (el) => (el.textContent || '').trim()).catch(() => null);
  const click = async (selector) => { await page.click(selector); await wait(500); };
  const expect = (condition, message) => { if (!condition) throw new Error(`word-problems flow: ${message}`); };
  const next = async () => click('#next');
  const answerQuiz = async (idx) => {
    const correct = await page.evaluate((stepIndex) => {
      const step = window.__lesson.steps[stepIndex];
      return step && Array.isArray(step.opts) ? step.opts.findIndex((option) => option.c) : -1;
    }, idx);
    expect(correct >= 0, `correct answer missing at quiz step ${idx}`);
    await click(`#opt${correct}`);
    const done = await page.evaluate(() => window.__lesson.state.done);
    expect(done, `quiz step ${idx} did not accept correct answer`);
    log(`quiz ${idx}: chose correct option from spec; feedback=${await read('#fb')}`);
    await next();
  };

  log(`${vp}: start ${await read('h1')}`);
  await next();

  // Scene 1: select the correct equation with arrow keys and Enter only.
  expect(await page.evaluate(() => window.__lesson.state.idx) === 1, 'did not reach model scene');
  await page.evaluate(() => document.querySelector('#model0').focus());
  await page.keyboard.press('ArrowRight'); await wait(180);
  await page.keyboard.press('Enter'); await wait(500);
  expect(await page.evaluate(() => window.__lesson.canNext()), 'keyboard did not solve model scene');
  log(`scene 1 keyboard: ${await read('#sceneNote')}`);
  await shot('model-keyboard');
  await next();

  await answerQuiz(2);

  // Scene 3: the focused equation advances through equivalent steps by arrows.
  await page.evaluate(() => document.querySelector('#solveKey').focus());
  await page.keyboard.press('ArrowRight'); await wait(250);
  expect((await read('#sceneCap'))?.includes('3x = 24'), 'subtracting 5 did not produce 3x = 24');
  await page.keyboard.press('ArrowRight'); await wait(500);
  expect(await page.evaluate(() => window.__lesson.canNext()), 'division did not solve equation scene');
  log(`scene 3 keyboard arrows: ${await read('#sceneNote')}`);
  await next();

  await answerQuiz(4);

  // Scene 5: verify the substitution and interpret the result with its unit.
  await click('#contextUnit');
  expect(await page.evaluate(() => window.__lesson.canNext()), 'context/unit scene was not solved');
  log(`scene 5 buttons: ${await read('#sceneNote')}`);
  await next();

  await answerQuiz(6);
  await answerQuiz(7);

  expect(await page.evaluate(() => window.__lesson.state.idx) === 8, 'did not reach finish step');
  const score = await page.evaluate(() => window.__lesson.report().total);
  const maximum = await page.evaluate(() => window.__lesson.maxScore());
  log(`finish: score ${score}/${maximum}; ${await read('#finalEq')}`);
  expect(score === 320 && maximum === 320, `expected 320/320, got ${score}/${maximum}`);
  await shot('finish-320');

  // The bonus is a practice widget, not a scoring gate; verify its initial problem.
  await click('#bonusToggle');
  expect(await page.evaluate(() => !document.querySelector('#bonus').hidden), 'bonus did not open');
  await page.evaluate(() => document.querySelector('[data-bonus-guess]')?.focus());
  const guessExists = await page.evaluate(() => !!document.querySelector('#bonus [data-guess]'));
  if (guessExists) {
    await page.evaluate(() => document.querySelector('#bonus [data-guess]').focus());
    for (let i = 0; i < 8; i += 1) { await page.keyboard.press('ArrowRight'); await wait(80); }
    await click('#bonus [data-check]');
    const feedback = await read('#bonus [data-feedback]');
    expect(feedback && feedback.includes('נכון'), `bonus answer not accepted: ${feedback}`);
    log(`bonus: initial equation solved; ${feedback}`);
    await shot('bonus-verified');
  } else {
    throw new Error('bonus numeric control not found');
  }
  const total = await page.evaluate(() => window.__lesson.report().total);
  expect(total === 320, `bonus changed lesson score unexpectedly: ${total}`);
  log(`complete: score ${total}/320; scene solved by keyboard and buttons; no pointer gesture used`);
}
