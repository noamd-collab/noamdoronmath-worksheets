/** Power-rules scripted play-through; uses only visible clicks and keyboard input. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (condition, message) => { if (!condition) throw new Error(`power-rules flow: ${message}`); };
  const pause = async (ms = 650) => wait(ms);
  const score = () => page.evaluate(() => window.__lesson.report().total);
  const step = () => page.evaluate(() => window.__lesson.state.idx);
  const clickNext = async () => { await page.click('#next'); await pause(); };

  expect(await step() === 0, 'expected the intro screen');
  log(`step 0 intro: ${await page.$eval('h1', (el) => el.textContent.trim())}`);
  await clickNext();
  expect(await step() === 1, 'intro did not advance to the first scene');

  // Solve the first scene with keyboard input only, not a pointer gesture.
  await page.evaluate(() => document.querySelector('#answerHandle').focus());
  await page.keyboard.press('ArrowLeft');
  await pause();
  const firstScene = await page.evaluate(() => ({ ready: window.__lesson.state.sceneReady, note: document.querySelector('#sceneNote').textContent.trim() }));
  log(`step 1 keyboard ArrowLeft: solved=${firstScene.ready}; ${firstScene.note}`);
  expect(firstScene.ready, 'keyboard did not solve the same-base scene');
  await shot('same-base-keyboard');
  await clickNext();

  const answerQuiz = async (index) => {
    expect(await step() === index, `expected quiz step ${index}, found ${await step()}`);
    const option = await page.evaluate((i) => {
      const quiz = window.__lesson.steps[i];
      const correct = quiz.opts.findIndex((item) => item.c === true);
      return correct < 0 ? null : { correct, label: quiz.opts[correct].t };
    }, index);
    expect(option && Number.isInteger(option.correct), `correct option not found in live quiz ${index}`);
    await page.click(`#opt${option.correct}`);
    await pause();
    const result = await page.evaluate(() => ({ done: window.__lesson.state.done, feedback: document.querySelector('#fb').textContent.trim(), total: window.__lesson.report().total }));
    log(`step ${index} quiz: selected live correct option ${option.label}; done=${result.done}; score=${result.total}; ${result.feedback}`);
    expect(result.done, `quiz ${index} did not accept its correct option`);
    await shot(`quiz-${index}-correct`);
    await clickNext();
  };

  await answerQuiz(2);

  const answerSceneByButton = async (index, name) => {
    expect(await step() === index, `expected scene step ${index}, found ${await step()}`);
    const target = await page.$eval('#sceneRow button[data-correct="true"]', (el) => ({ id: el.id, label: el.textContent.trim() }));
    await page.click('#' + target.id);
    await pause();
    const result = await page.evaluate(() => ({ ready: window.__lesson.state.sceneReady, note: document.querySelector('#sceneNote').textContent.trim() }));
    log(`step ${index} ${name}: clicked visible ${target.label}; solved=${result.ready}; ${result.note}`);
    expect(result.ready, `scene ${index} did not accept its correct visible button`);
    await shot(`${name}-button`);
    await clickNext();
  };

  await answerSceneByButton(3, 'power-of-power');
  await answerQuiz(4);
  await answerSceneByButton(5, 'negative-exponent');
  await answerQuiz(6);
  await answerQuiz(7);

  expect(await step() === 8, 'the play-through did not reach the finish screen');
  const final = await page.evaluate(() => ({ total: window.__lesson.report().total, displayed: Number(document.querySelector('#scoreBig').textContent), max: window.__lesson.maxScore() }));
  log(`step 8 finish: report=${final.total}, displayed=${final.displayed}, maximum=${final.max}`);
  expect(final.total === 320 && final.max === 320, `expected a 320-point finish, got ${final.total}/${final.max}`);
  await pause(1500);
  const shownScore = await page.$eval('#scoreBig', (el) => Number(el.textContent));
  log(`final score animation settled: ${shownScore}`);
  expect(shownScore === 320, `finish screen shows ${shownScore}, not 320`);
  await shot('finish-320');
}
