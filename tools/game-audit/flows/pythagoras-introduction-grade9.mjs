/** Parent-run browser flow. Reads lesson state only; never forces state or DOM. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (ok, message) => { if (!ok) throw new Error(`pythagoras-introduction-grade9 flow: ${message}`); };
  const pause = async (ms = 450) => wait(ms);
  const snapshot = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    max: window.__lesson.maxScore(),
    next: document.querySelector('#next').getAttribute('aria-disabled'),
    note: document.querySelector('#sceneNote').textContent.trim()
  }));
  const at = async (index, mode, total) => {
    const state = await snapshot();
    expect(state.idx === index && state.mode === mode, `expected ${index} ${mode}, got ${state.idx} ${state.mode}`);
    expect(state.total === total, `step ${index}: expected total ${total}, got ${state.total}`);
    log(`step ${index} ${mode}: total=${state.total}, ready=${state.ready}, done=${state.done}`);
    return state;
  };
  // Focusing a visible control is a normal keyboard action, not a DOM/state shortcut.
  const focus = async (selector) => {
    await page.focus(selector);
    expect(await page.$eval(selector, (node) => document.activeElement === node), `focus did not reach ${selector}`);
  };
  const next = async () => {
    expect((await snapshot()).next === 'false', 'next did not unlock');
    await focus('#next');
    await page.keyboard.press('Enter');
    await pause();
  };
  const checkLocked = async (index) => {
    const state = await snapshot();
    expect(!state.ready && state.next === 'true', `scene ${index}: next must remain locked before a correct check`);
    await focus('#next');
    await page.keyboard.press('Enter');
    await pause(100);
    expect((await snapshot()).idx === index, `locked next escaped scene ${index}`);
  };
  const solved = async (index, total) => {
    const state = await at(index, 'scene', total);
    expect(state.ready && state.next === 'false', `scene ${index} not solved/unlocked`);
    expect(state.note.length > 20, `scene ${index} has no explanatory feedback`);
    log(`scene ${index} solved: ${state.note}`);
  };
  const quiz = async (index, total) => {
    const state = await at(index, 'quiz', total);
    expect(!state.done && state.next === 'true', `quiz ${index} must start unanswered/locked`);
    const answer = await page.evaluate((i) => {
      const opts = window.__lesson.steps[i].opts;
      return { count: opts.length, correctCount: opts.filter((o) => o.c === true).length,
        index: opts.findIndex((o) => o.c === true), hints: window.__lesson.steps[i].hints.length };
    }, index);
    expect(answer.count === 4 && answer.correctCount === 1 && answer.hints === 2, `quiz ${index} has malformed answers/hints`);
    expect(answer.index >= 0, `quiz ${index}: no live correct option`);
    await focus(`#opt${answer.index}`);
    await page.keyboard.press('Space');
    await pause();
    const result = await snapshot();
    expect(result.done && result.next === 'false', `quiz ${index} did not accept its live correct option`);
    expect(result.total === total + 80, `quiz ${index} did not add 80 points`);
    const feedback = await page.$eval('#fb', (node) => ({ hidden: node.hidden, text: node.textContent.trim() }));
    expect(!feedback.hidden && feedback.text.length > 20, `quiz ${index}: missing full feedback`);
    log(`quiz ${index}: live option ${answer.index}, total=${result.total}; ${feedback.text}`);
    await shot(`quiz-${index}-correct`);
    await next();
  };

  await at(0, 'intro', 0);
  expect(await page.$eval('h1', (node) => node.textContent.trim()) === 'פיתגורס — מזהים ניצבים ויתר עם אליהו', 'intro H1 differs from assigned scope');
  await shot('intro');
  await next();

  await at(1, 'scene', 0);
  await checkLocked(1);
  expect(await page.$eval('#pySideHandle', (node) => node.getAttribute('aria-valuenow')) === '0', 'initial side should be AB');
  await focus('#pySideHandle');
  await page.keyboard.press('Enter'); // AB is a leg when angle B is right.
  expect(!(await snapshot()).ready, 'wrong side unlocked scene 1');
  expect((await snapshot()).note.includes('ניצב'), 'wrong side lacks role feedback');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  expect(await page.$eval('#pySideHandle', (node) => node.getAttribute('aria-valuetext').includes('AC')), 'side ARIA did not update to AC');
  await page.keyboard.press('Enter');
  expect(await page.$eval('[data-round]', (node) => node.textContent.includes('2')), 'first correct side did not open the second drawing');
  expect(!(await snapshot()).ready, 'scene 1 unlocked before the second drawing');
  expect(await page.$eval('#pySideHandle', (node) => document.activeElement === node), 'focus lost while switching drawings');
  await page.keyboard.press('ArrowLeft'); // BC -> AB; now angle C is right.
  await page.keyboard.press('Space');
  await solved(1, 0);
  await shot('identify-two-orientations-keyboard');
  await next();
  await quiz(2, 0);

  await at(3, 'scene', 80);
  await checkLocked(3);
  await page.click('#py-hyp-check'); // Wrong estimate 9 is rejected.
  expect(!(await snapshot()).ready && (await snapshot()).note.includes('81'), 'wrong hypotenuse did not stay locked with squared-value feedback');
  for (let i = 0; i < 4; i += 1) await page.click('#py-hyp-plus');
  expect(await page.$eval('#pyHypHandle', (node) => node.getAttribute('aria-valuenow')) === '13', 'button route failed to update the estimate');
  expect(await page.$eval('#pyHypHandle', (node) => node.getAttribute('aria-valuetext').includes('169')), 'hypotenuse ARIA did not include squared value');
  expect(!(await snapshot()).ready, 'adjusting the estimate skipped the explicit check');
  await page.click('#py-hyp-check');
  await solved(3, 80);
  await shot('hypotenuse-estimate-buttons');
  await next();
  await quiz(4, 80);

  await at(5, 'scene', 160);
  await checkLocked(5);
  await focus('#pyLegHandle');
  await page.keyboard.press('Space'); // Initial leg 10 gives sum 164, not 289.
  expect(!(await snapshot()).ready && (await snapshot()).note.includes('164'), 'wrong leg did not stay locked with exact feedback');
  for (let i = 0; i < 5; i += 1) await page.keyboard.press('ArrowRight');
  expect(await page.$eval('#pyLegHandle', (node) => node.getAttribute('aria-valuenow')) === '15', 'keyboard route failed to set the leg');
  expect(await page.$eval('#py-leg-c-label', (node) => node.textContent.trim()) === 'BC = 17', 'geometric model did not produce the target hypotenuse');
  expect(await page.$eval('#pyLegHandle', (node) => node.getAttribute('aria-valuetext').includes('289')), 'leg ARIA did not update to sum 289');
  expect(!(await snapshot()).ready, 'moving C skipped the explicit check');
  await page.keyboard.press('Enter');
  await solved(5, 160);
  await shot('missing-leg-geometry-keyboard');
  await next();
  await quiz(6, 160);
  await quiz(7, 240);

  const final = await at(8, 'finish', 320);
  expect(final.max === 320 && final.total === 320, `finish must be 320/320, got ${final.total}/${final.max}`);
  expect(await page.$eval('#finalEq', (node) => node.textContent.includes('c²') && node.textContent.includes('b²')), 'finish formula missing');
  await pause(1600); // Only wait for the engine's score display, never to unlock a scene.
  const displayed = await page.$eval('#scoreBig', (node) => Number(node.textContent));
  expect(displayed === 320, `displayed finish score is ${displayed}, not 320`);
  log(`finish: report=${final.total}/${final.max}, displayed=${displayed}; viewport=${JSON.stringify(vp)}`);
  await shot('finish-320');
}
