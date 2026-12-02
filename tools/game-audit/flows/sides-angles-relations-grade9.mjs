/** Scripted play-through; reads __lesson only, operates real buttons and keyboard. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (ok, message) => { if (!ok) throw new Error(`sides-angles-relations-grade9: ${message}`); };
  const pause = async (ms = 180) => wait(ms);
  const state = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total
  }));
  const at = async (index, mode) => {
    const current = await state();
    expect(current.idx === index, `expected step ${index}, found ${current.idx}`);
    const actualMode = await page.evaluate((i) => window.__lesson.steps[i].mode, index);
    expect(actualMode === mode, `step ${index} should be ${mode}, found ${actualMode}`);
    return current;
  };
  const nextEnabled = async () => {
    expect(await page.$eval('#next', (el) => !el.disabled), 'next is unexpectedly disabled');
  };
  const next = async (index) => {
    await nextEnabled();
    await page.click('#next');
    await pause();
    expect((await state()).idx === index, `next did not reach ${index}`);
  };
  const value = (id) => page.$eval(id, (el) => Number(el.getAttribute('aria-valuenow')));
  const ready = async (index, label) => {
    const current = await at(index, 'scene');
    expect(current.ready, `${label} did not unlock the scene`);
    await nextEnabled();
    log(`step ${index}: ${label}; ${await page.$eval('#sceneNote', (el) => el.textContent.trim())}`);
    await shot(label);
  };
  const quiz = async (index, expectedTotal) => {
    await at(index, 'quiz');
    const option = await page.evaluate((i) => {
      const opts = window.__lesson.steps[i].opts;
      const correct = opts.findIndex((item) => item.c === true);
      return { correct, count: opts.length, correctCount: opts.filter((item) => item.c === true).length };
    }, index);
    expect(option.count === 4 && option.correctCount === 1 && option.correct >= 0,
      `quiz ${index} does not have exactly four options and one answer`);
    await page.click(`#opt${option.correct}`);
    await pause();
    const result = await state();
    expect(result.done, `quiz ${index} did not accept the dynamic correct option`);
    expect(result.total === expectedTotal, `quiz ${index} score ${result.total}, expected ${expectedTotal}`);
    expect((await page.$eval('#fb', (el) => el.textContent.trim())).length > 0, `quiz ${index} has no feedback`);
    await nextEnabled();
    log(`quiz ${index}: live opts[${option.correct}].c; total=${result.total}`);
    await shot(`quiz-${index}-correct`);
    await next(index + 1);
  };

  await at(0, 'intro');
  const slug = await page.evaluate(() => window.__lesson.spec.slug);
  expect(slug === 'sides-angles-relations-grade9', `wrong game ${slug}`);
  log(`intro (${vp}): ${await page.$eval('h1', (el) => el.textContent.trim())}`);
  await next(1);

  // Scene 1: keyboard only. An early confirmation must not unlock next.
  expect(!(await at(1, 'scene')).ready, 'first scene starts solved');
  expect(await page.$eval('#next', (el) => el.disabled), 'scene 1 next starts enabled');
  await page.focus('#vertexHandle');
  await page.keyboard.press('Enter');
  expect(!(await state()).ready, 'early Enter incorrectly solved scene 1');
  expect(await value('#vertexHandle') === 2, 'initial C position is not 2');
  for (let i = 0; i < 4; i += 1) await page.keyboard.press('ArrowRight');
  expect(await value('#vertexHandle') === 6, 'arrows failed to move C to 6');
  expect(!(await state()).ready, 'scene 1 solved before explicit confirmation');
  expect(await page.$eval('#vertexHandle', (el) => el.getAttribute('aria-valuetext').includes('AC')),
    'C value description did not update');
  await page.keyboard.press('Space');
  await ready(1, 'vertex-keyboard-reversal');
  await next(2);
  await quiz(2, 80);

  // Scene 3: visible parameter and side buttons; a wrong side must not pass.
  expect(!(await at(3, 'scene')).ready, 'angle scene starts solved');
  expect(await value('#angleOrderHandle') === 35, 'initial B is not 35');
  for (let i = 0; i < 4; i += 1) await page.click('#angleOrderPlus');
  expect(await value('#angleOrderHandle') === 75, 'buttons failed to set B to 75');
  await page.click('#sideAB');
  await page.click('#angleOrderCheck');
  expect(!(await state()).ready, 'wrong AB choice unlocked angle scene');
  await page.click('#sideAC');
  expect(await page.$eval('#sideAC', (el) => el.getAttribute('aria-pressed') === 'true'), 'side AC selection not announced');
  expect(await page.$eval('#sideAB', (el) => el.getAttribute('aria-pressed') === 'false'), 'old side selection remains pressed');
  await page.focus('#angleOrderCheck');
  await page.keyboard.press('Enter');
  await ready(3, 'angle-to-opposite-side-buttons');
  await next(4);
  await quiz(4, 160);

  // Scene 5: two boundary checks are mandatory; keyboard and buttons share the model.
  expect(!(await at(5, 'scene')).ready, 'inequality scene starts solved');
  expect(await value('#inequalityHandle') === 10, 'initial third side is not 10');
  await page.click('#inequalityCheck');
  expect(!(await state()).ready, 'equality at 10 incorrectly unlocks next');
  expect(await page.$eval('#boundaryVisits', (el) => el.textContent.includes('10: הושלמה')), 'upper boundary not recorded');
  await page.focus('#inequalityHandle');
  await page.keyboard.press('Home');
  expect(await value('#inequalityHandle') === 1, 'Home did not reach 1');
  await page.keyboard.press('ArrowRight');
  expect(await value('#inequalityHandle') === 2, 'lower boundary not reached');
  await page.keyboard.press('Space');
  expect(!(await state()).ready, 'equality at 2 incorrectly unlocks next');
  expect(await page.$eval('#boundaryVisits', (el) => el.textContent.includes('2: הושלמה')), 'lower boundary not recorded');
  await page.keyboard.press('End');
  expect(await value('#inequalityHandle') === 11, 'End did not reach 11');
  await page.keyboard.press('Enter');
  expect(!(await state()).ready, 'invalid length 11 unlocked next');
  await page.click('#inequalityMinus');
  await page.click('#inequalityMinus');
  expect(await value('#inequalityHandle') === 9, 'buttons did not reach final valid length 9');
  expect(await page.$eval('#inequalityHandle', (el) => el.getAttribute('aria-valuetext').includes('משולש אפשרי')),
    'valid triangle not announced');
  await page.click('#inequalityCheck');
  await ready(5, 'strict-triangle-boundaries');
  await next(6);
  await quiz(6, 240);
  await quiz(7, 320);

  await at(8, 'finish');
  const final = await page.evaluate(() => ({ total: window.__lesson.report().total, max: window.__lesson.maxScore() }));
  expect(final.total === 320 && final.max === 320, `finish score ${final.total}/${final.max}, expected 320/320`);
  for (let tries = 0; tries < 20; tries += 1) {
    if (await page.$eval('#scoreBig', (el) => Number(el.textContent)) === 320) break;
    await pause(150);
  }
  expect(await page.$eval('#scoreBig', (el) => Number(el.textContent)) === 320, 'displayed finish score is not 320');
  log(`finish: ${final.total}/${final.max}; no state or DOM mutation used`);
  await shot('finish-320');
}
