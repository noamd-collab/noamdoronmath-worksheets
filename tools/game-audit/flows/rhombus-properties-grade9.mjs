/** Rhombus proof play-through: Tab, arrow keys and native Enter/Space activation only.
 * __lesson is read only. The parent runs this against the real game document.
 */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (condition, message) => {
    if (!condition) throw new Error(`rhombus-properties-grade9 flow: ${message}`);
  };
  const pause = async (ms = 250) => wait(ms);
  const live = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    score: window.__lesson.report().total,
    max: window.__lesson.maxScore(),
    nextDisabled: document.querySelector('#next').disabled
  }));
  // Focus is obtained through real Tab presses, never by changing DOM or lesson state.
  const focusWithTab = async (selector) => {
    expect(await page.$(selector), `missing control ${selector}`);
    for (let count = 0; count < 90; count += 1) {
      const focused = await page.evaluate((s) => !!document.activeElement && document.activeElement.matches(s), selector);
      if (focused) return;
      await page.keyboard.press('Tab');
    }
    throw new Error(`rhombus-properties-grade9 flow: Tab did not reach ${selector}`);
  };
  const activate = async (selector, key = 'Enter') => {
    await focusWithTab(selector);
    await page.keyboard.press(key);
    await pause();
  };
  const at = async (idx, mode) => {
    const current = await live();
    expect(current.idx === idx && current.mode === mode, `expected ${idx} ${mode}, got ${current.idx} ${current.mode}`);
    log(`step ${idx} ${mode}; score=${current.score}; viewport=${JSON.stringify(vp)}`);
    return current;
  };
  const next = async (expectedStep) => {
    expect(!(await live()).nextDisabled, `next is locked before step ${expectedStep}`);
    await activate('#next');
    expect((await live()).idx === expectedStep, `did not advance to ${expectedStep}`);
  };
  const sceneLocked = async (idx) => {
    const current = await at(idx, 'scene');
    expect(!current.ready && current.nextDisabled, `scene ${idx} was unlocked before a legitimate solution`);
  };
  const sceneSolved = async (idx, name) => {
    const current = await at(idx, 'scene');
    const note = await page.$eval('#sceneNote', (el) => el.textContent.trim());
    expect(current.ready && !current.nextDisabled, `scene ${idx} did not unlock`);
    expect(note.length > 25, `scene ${idx} lacks explanatory feedback`);
    log(`scene ${idx} ${name}: ${note}`);
    await shot(`${name}-keyboard`);
    await next(idx + 1);
  };
  const quiz = async (idx, expectedScore) => {
    const before = await at(idx, 'quiz');
    expect(!before.done && before.nextDisabled, `quiz ${idx} unlocked before an answer`);
    const answer = await page.evaluate((i) => {
      const question = window.__lesson.steps[i];
      const correct = question.opts.findIndex((o) => o.c === true);
      return {
        correct,
        count: question.opts.length,
        correctCount: question.opts.filter((o) => o.c === true).length,
        hints: question.hints.length,
        label: correct >= 0 ? question.opts[correct].t : null
      };
    }, idx);
    expect(answer.count === 4 && answer.correctCount === 1 && answer.hints === 2, `quiz ${idx} contract mismatch`);
    expect(Number.isInteger(answer.correct) && answer.correct >= 0, `no live correct answer in quiz ${idx}`);
    await activate(`#opt${answer.correct}`, idx === 4 ? 'Space' : 'Enter');
    const after = await live();
    const feedback = await page.$eval('#fb', (el) => el.textContent.trim());
    expect(after.done && !after.nextDisabled, `quiz ${idx} did not accept its live correct answer`);
    expect(after.score === expectedScore, `quiz ${idx}: expected ${expectedScore}, got ${after.score}`);
    expect(feedback.length > 25, `quiz ${idx}: missing full explanation`);
    log(`quiz ${idx}: live option ${answer.correct}, ${answer.label}; ${feedback}; score=${after.score}`);
    await shot(`quiz-${idx}-correct`);
    await next(idx + 1);
  };

  const intro = await at(0, 'intro');
  expect(intro.score === 0 && intro.max === 320, 'expected a fresh 0/320 game');
  expect(await page.$eval('h1', (el) => el.textContent.trim()) === 'המעוין — מוכיחים עם אליהו', 'intro title mismatch');
  await next(1);

  await sceneLocked(1);
  await focusWithTab('#rhAngleHandle');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await pause();
  expect(await page.$eval('#rhAngleHandle', (el) => Number(el.getAttribute('aria-valuenow'))) === 80, 'angle handle did not update to 80');
  expect(await page.$eval('#rhAngleHandle', (el) => el.getAttribute('aria-valuetext')) === '80°', 'angle ARIA text is stale');
  expect(!(await live()).ready, 'changing an angle bypassed the SSS proof');
  await activate('#rhBisectorLooks', 'Space');
  expect(!(await live()).ready, 'a looks-only argument incorrectly unlocked scene 1');
  await activate('#rhBisectorProof', 'Space');
  expect(await page.$eval('#rhAngleProof', (el) => el.getAttribute('display')) === 'inline', 'SSS did not reveal equal angle markings');
  await sceneSolved(1, 'sss-angle-bisector');
  await quiz(2, 80);

  await sceneLocked(3);
  // A premature proof must not unlock the scene before P reaches O.
  await activate('#rhPerpendicularProof');
  expect(!(await live()).ready, 'perpendicular proof ignored the midpoint condition');
  await focusWithTab('#rhMiddleHandle');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await pause();
  expect(await page.$eval('#rhMiddleHandle', (el) => Number(el.getAttribute('aria-valuenow'))) === 4, 'P did not reach the midpoint');
  expect(await page.$eval('#rhPLabel', (el) => el.textContent) === 'P = O', 'midpoint label did not update');
  expect(!(await live()).ready, 'midpoint alone bypassed the adjacent-angle proof');
  await activate('#rhPerpendicularEqual', 'Space');
  expect(!(await live()).ready, 'equal angles alone incorrectly proved a right angle');
  await activate('#rhPerpendicularProof');
  expect(await page.$eval('#rhRightMark', (el) => el.getAttribute('display')) === 'inline', 'right-angle mark was not revealed');
  await sceneSolved(3, 'congruent-adjacent-angles');
  await quiz(4, 160);

  await sceneLocked(5);
  // Native visible + buttons, activated with keyboard; no pointer operation.
  await activate('#rhSidePlus', 'Space');
  await activate('#rhSidePlus');
  expect(await page.$eval('#rhSideHandle', (el) => Number(el.getAttribute('aria-valuenow'))) === 6, 'visible buttons did not update AD to 6');
  expect(await page.$eval('#rhOpposite2', (el) => el.textContent) === 'AD = BC = 6', 'opposite-side equality did not update');
  expect(!(await live()).ready, 'equal adjacent lengths bypassed the proof requirement');
  await focusWithTab('#rhSideHandle');
  await page.keyboard.press('Space');
  await activate('#rhSufficientAny');
  expect(!(await live()).ready, 'a condition for an arbitrary quadrilateral was accepted');
  await activate('#rhSufficientSquare', 'Space');
  expect(!(await live()).ready, 'four equal sides incorrectly forced a square');
  await activate('#rhSufficientProof');
  await sceneSolved(5, 'parallelogram-adjacent-side-proof');
  await quiz(6, 240);
  await quiz(7, 320);

  const final = await at(8, 'finish');
  expect(final.score === 320 && final.max === 320, `expected finish 320/320, got ${final.score}/${final.max}`);
  const summary = await page.$eval('#finalEq', (el) => el.textContent.trim());
  expect(summary.includes('במקבילית') && summary.includes('אינה מספיקה'), 'finish omits sufficient-condition limits');
  // Displayed scoring is engine-animated; only this display assertion waits, never scene unlocking.
  for (let count = 0; count < 30; count += 1) {
    if (await page.$eval('#scoreBig', (el) => Number(el.textContent)) === 320) break;
    await pause(100);
  }
  const displayed = await page.$eval('#scoreBig', (el) => Number(el.textContent));
  expect(displayed === 320, `finish display is ${displayed}, not 320`);
  log(`finish: report=${final.score}/${final.max}; displayed=${displayed}; all actions used keyboard`);
  await shot('finish-320');
}
