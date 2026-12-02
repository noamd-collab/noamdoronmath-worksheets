/** מצולעים חופפים: בדיקות מצב בקריאה בלבד, אינטראקציות דרך כפתורים ומקלדת. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (condition, message) => {
    if (!condition) throw new Error(`congruent-polygons-transformations-grade9: ${message}`);
  };
  const pause = async () => wait(180);
  const snapshot = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    max: window.__lesson.maxScore(),
    nextDisabled: document.querySelector('#next').getAttribute('aria-disabled') === 'true'
  }));
  const assertStep = async (index, mode) => {
    const state = await snapshot();
    expect(state.idx === index && state.mode === mode, `expected step ${index} ${mode}, got ${state.idx} ${state.mode}`);
    return state;
  };
  const next = async () => {
    const before = await snapshot();
    expect(!before.nextDisabled, `next remained disabled at step ${before.idx}`);
    await page.click('#next');
    await pause();
    const after = await snapshot();
    expect(after.idx === before.idx + 1, `step ${before.idx} failed to advance`);
  };
  const assertSceneSolved = async (index, name) => {
    const state = await assertStep(index, 'scene');
    expect(state.ready && !state.nextDisabled, `scene ${index} did not unlock immediately after real input`);
    const note = await page.$eval('#sceneNote', (element) => element.textContent.trim());
    expect(note.length > 20, `scene ${index} lacks explanatory feedback`);
    log(`${index}: ${name}; ready=${state.ready}; ${note}`);
    await shot(`${name}-solved`);
    await next();
  };
  const assertUnsolved = async (index) => {
    const state = await assertStep(index, 'scene');
    expect(!state.ready && state.nextDisabled, `scene ${index} was unlocked before correct alignment`);
  };
  let quizzesSolved = 0;
  const answerQuiz = async (index) => {
    const state = await assertStep(index, 'quiz');
    expect(!state.done && state.nextDisabled, `quiz ${index} was already complete`);
    const answer = await page.evaluate((i) => {
      const opts = window.__lesson.steps[i].opts;
      return { index: opts.findIndex((option) => option.c === true), correctCount: opts.filter((option) => option.c === true).length, count: opts.length };
    }, index);
    expect(answer.count === 4 && answer.correctCount === 1 && answer.index >= 0, `quiz ${index} lacks four options with one correct answer`);
    await page.click(`#opt${answer.index}`);
    await pause();
    quizzesSolved += 1;
    const result = await snapshot();
    expect(result.idx === index && result.done && !result.nextDisabled, `quiz ${index} did not accept the live correct option`);
    expect(result.total === quizzesSolved * 80, `quiz ${index}: expected ${quizzesSolved * 80}, got ${result.total}`);
    const feedback = await page.$eval('#fb', (element) => element.textContent.trim());
    expect(feedback.length > 15, `quiz ${index} has no explanatory feedback`);
    log(`quiz ${index}: dynamic option ${answer.index}, total=${result.total}; ${feedback}`);
    await shot(`quiz-${index}-correct`);
    await next();
  };

  await assertStep(0, 'intro');
  expect((await snapshot()).max === 320, 'expected four skills worth 320 points');
  log(`viewport ${JSON.stringify(vp)}; intro 0`);
  await shot('intro');
  await next();

  // הזזה ללא עכבר: ארבע ימינה ושתי יחידות למעלה. מצב נבדק אך לעולם אינו נכתב.
  await assertUnsolved(1);
  await page.focus('#cpt-move');
  await page.keyboard.press('Enter');
  await assertUnsolved(1);
  for (let i = 0; i < 4; i += 1) await page.keyboard.press('ArrowRight');
  for (let i = 0; i < 2; i += 1) await page.keyboard.press('ArrowUp');
  expect((await page.$eval('#cpt-move', (element) => element.getAttribute('aria-label'))).includes('ימינה 4, למעלה 2'), 'translation ARIA failed to update');
  await page.keyboard.press('Enter');
  await assertSceneSolved(1, 'pentagon-translation-keyboard');
  await answerQuiz(2);

  // כפתורי סיבוב: רבע סיבוב בכיוון הלא נכון חייב להידחות, בלי לפגוע בציון.
  await assertUnsolved(3);
  await page.click('#cpt-cw');
  expect(await page.$eval('#cpt-rotate', (element) => Number(element.getAttribute('aria-valuenow'))) === 270, 'clockwise rotation should be 270 degrees counterclockwise');
  await page.click('#cpt-check');
  await assertUnsolved(3);
  await page.click('#cpt-ccw');
  await page.click('#cpt-ccw');
  expect(await page.$eval('#cpt-rotate', (element) => Number(element.getAttribute('aria-valuenow'))) === 90, 'rotation buttons failed to reach 90');
  await page.focus('#cpt-rotate');
  await page.keyboard.press('Space');
  await assertSceneSolved(3, 'concave-hexagon-rotation-buttons');
  await answerQuiz(4);

  // הציר מתחיל במינוס אחת. החץ מפעיל את אותו מודל שיקוף של הגרירה והכפתורים.
  await assertUnsolved(5);
  await page.focus('#cpt-mirror');
  await page.keyboard.press('Space');
  await assertUnsolved(5);
  await page.keyboard.press('ArrowRight');
  expect(await page.$eval('#cpt-mirror', (element) => Number(element.getAttribute('aria-valuenow'))) === 0, 'reflection axis ARIA failed to update');
  const axisLine = await page.$eval('#cpt-axis-line', (element) => ({ x1: element.getAttribute('x1'), x2: element.getAttribute('x2') }));
  expect(axisLine.x1 === '201' && axisLine.x2 === '201', 'mirror axis should lie on the origin');
  await page.keyboard.press('Enter');
  await assertSceneSolved(5, 'quadrilateral-reflection-keyboard');
  await answerQuiz(6);
  await answerQuiz(7);

  const final = await assertStep(8, 'finish');
  expect(final.total === 320 && final.max === 320, `expected 320/320, got ${final.total}/${final.max}`);
  // המתנה זו היא רק לספרות תצוגת הסיום, לא לפתיחת כפתור המשך.
  await wait(1600);
  const displayed = await page.$eval('#scoreBig', (element) => Number(element.textContent));
  expect(displayed === 320, `finish screen displays ${displayed}, not 320`);
  log(`finish 8: ${final.total}/${final.max}; displayed=${displayed}`);
  await shot('finish-320');
}
