/** Full no-pointer main-lesson flow: משחק ההסתברות והקובייה עם אליהו. */
export default async function (page, { vp, shot, log }) {
  const check = (ok, text) => { if (!ok) throw new Error(`maabadat-hakubiyot(${vp}): ${text}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson;
    return { idx: L.state.idx, ready: L.state.sceneReady, done: L.state.done, total: L.report().total };
  });
  const activate = async (selector) => {
    await page.waitForSelector(selector, { visible: true, timeout: 10000 });
    await page.focus(selector);
    await page.keyboard.press('Enter');
  };
  const at = async (idx) => {
    await page.waitForFunction(i => window.__lesson.state.idx === i, { timeout: 10000 }, idx);
    check((await state()).idx === idx, `expected step ${idx}`);
  };
  const next = async (idx) => {
    check(await page.$eval('#next', e => e.getAttribute('aria-disabled') === 'false'), `step ${idx}: next locked`);
    await activate('#next');
    await at(idx + 1);
  };
  const ready = async (idx) => {
    const s = await state();
    check(s.idx === idx && s.ready, `scene ${idx} not solved: ${JSON.stringify(s)}`);
    log(`scene ${idx} solved by native controls: ${JSON.stringify(s)}`);
  };
  const quiz = async (idx) => {
    await at(idx);
    check(!(await state()).done, `quiz ${idx} already answered`);
    const correct = await page.evaluate(() => {
      const L = window.__lesson;
      return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    check(correct >= 0, `quiz ${idx}: no correct option`);
    await activate('#opt' + correct);
    await page.waitForFunction(() => window.__lesson.state.done, { timeout: 10000 });
    log(`quiz ${idx} correct via Enter: ${JSON.stringify(await state())}`);
    await next(idx);
  };
  const value = selector => page.$eval(selector, e => e.textContent.trim());
  await at(0);
  check((await state()).total === 0, 'fresh lesson must start at zero');
  await next(0);

  // Explore each event before selecting the required even event.
  check(!(await state()).ready, 'scene 1 unexpectedly ready before interaction');
  for (const [id, count] of [['gt4', '2'], ['eq7', '0'], ['lt7', '6'], ['even', '3']]) {
    await activate('#ev-' + id);
    check(await value('[data-v="good"]') === count, `event ${id}: wrong favourable count`);
    check(await page.$eval('#ev-' + id, e => e.getAttribute('aria-pressed')) === 'true', `event ${id} not selected`);
    if (id !== 'even') check(!(await state()).ready, `event ${id} should not solve scene 1`);
    log(`scene 1 event ${id}: ${count} of 6`);
  }
  await ready(1);
  await shot('01-sample-space');
  await next(1);
  await quiz(2);

  // Verify single/batch rolls and reset, then cross the real 200-roll threshold.
  check(!(await state()).ready, 'scene 3 unexpectedly ready');
  await activate('#t1');
  check(await value('[data-v="n"]') === '1', 'single roll did not increment');
  await activate('#t10');
  check(await value('[data-v="n"]') === '11', 'ten-roll batch did not increment');
  await activate('#tReset');
  check(await value('[data-v="n"]') === '0', 'reset did not clear rolls');
  check(await value('[data-v="k"]') === '0', 'reset did not clear evens');
  await activate('#t100');
  check(await value('[data-v="n"]') === '100', 'first 100-roll batch failed');
  check(!(await state()).ready, '100 rolls must not unlock next');
  await activate('#t100');
  check(await value('[data-v="n"]') === '200', 'second 100-roll batch failed');
  const evens = Number(await value('[data-v="k"]'));
  check(Number.isInteger(evens) && evens >= 0 && evens <= 200, 'even count outside experiment bounds');
  const fraction = await page.$$eval('[data-v="f"] > span:first-child > span', els => els.map(e => e.textContent));
  check(fraction[0] === String(evens) && fraction[1] === '200', 'relative-frequency fraction inconsistent with rolls');
  log(`scene 3 experiment: n=200; evens=${evens}; frequency=${evens / 200}`);
  await ready(3);
  await shot('03-roll-experiment');
  await next(3);
  await quiz(4);

  // Two native preset buttons, then arrow keys on the remaining SVG slider.
  check(!(await state()).ready, 'scene 5 unexpectedly ready');
  await activate('[data-set="0,10"]');
  await activate('[data-set="1,0"]');
  check(!(await state()).ready, 'scene 5 unlocked before all three markers correct');
  await page.$eval('#mk2', e => e.focus());
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const positions = await page.$$eval('.mk', els => els.map(e => e.getAttribute('aria-valuenow')));
  check(JSON.stringify(positions) === JSON.stringify(['1', '0', '0.5']), `marker positions: ${positions}`);
  log(`scene 5 marker values: ${positions.join(', ')}`);
  await ready(5);
  await shot('05-probability-line');
  await next(5);
  await quiz(6);
  await quiz(7);
  await at(8);
  await page.waitForSelector('#panelFinish', { visible: true });
  const final = await state();
  check(final.total === 320, `final total ${final.total}; expected 320`);
  check(await page.$eval('#scoreTotal', e => e.textContent.trim()) === '320', 'visible score does not match full score');
  await page.waitForFunction(() => document.querySelector('#scoreBig').textContent.trim() === '320', { timeout: 10000 });
  log(`FINISH full lesson: ${JSON.stringify(final)}; expectedScore=320; no pointer actions`);
  await shot('08-finish');
}
