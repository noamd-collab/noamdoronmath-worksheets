export default async function (page, { vp, shot, wait, log }) {
  const read = async (sel) => page.$eval(sel, (el) => (el.textContent || '').trim()).catch(() => null);
  const expect = (ok, message) => { if (!ok) throw new Error(`flow: ${message}`); };
  const click = async (sel) => { await page.click(sel); await wait(500); };
  const next = async () => { await click('#next'); };
  const answer = async () => {
    const index = await page.evaluate(() => {
      const step = window.__lesson.steps[window.__lesson.state.idx];
      return step.opts.findIndex((option) => option.c);
    });
    expect(index >= 0, 'no correct quiz option at current step');
    await click(`#opt${index}`);
    const feedback = await read('#fb');
    log(`quiz ${await page.evaluate(() => window.__lesson.state.idx)}: selected correct option ${index}; ${feedback}`);
    expect(await page.evaluate(() => window.__lesson.state.done), 'correct quiz selection did not complete the question');
    await next();
  };
  log(`start: ${await read('h1')} (${vp})`);
  await shot('flow-start');
  await next();
  expect(await page.evaluate(() => window.__lesson.state.idx) === 1, 'did not enter first scene');
  await page.evaluate(() => document.querySelector('#deltaHandle').focus());
  await page.keyboard.press('ArrowRight'); await wait(300);
  await page.keyboard.press('ArrowUp'); await wait(500);
  const firstReadout = await read('[data-readout]');
  log(`keyboard scene: ${firstReadout}`);
  expect(firstReadout && firstReadout.includes('B(5, 5)') && firstReadout.includes('Δx=4') && firstReadout.includes('Δy=3'), 'arrow-key movement did not reach the required coordinates and deltas');
  expect(await page.evaluate(() => window.__lesson.canNext()), 'first scene did not unlock after correct movement');
  await shot('scene1-keyboard');
  await next();
  await answer();

  expect(await page.evaluate(() => window.__lesson.state.idx) === 3, 'did not reach distance scene');
  await click('#distance5');
  expect(await page.evaluate(() => window.__lesson.canNext()), 'correct distance choice did not solve scene');
  log(`distance scene: ${await read('#sceneNote')}`);
  await shot('scene3-distance');
  await next();
  await answer();

  expect(await page.evaluate(() => window.__lesson.state.idx) === 5, 'did not reach midpoint scene');
  await click('#chooseDown');
  await page.evaluate(() => document.querySelector('#midHandle').focus());
  await page.keyboard.press('ArrowRight'); await wait(250);
  await page.keyboard.press('ArrowUp'); await wait(500);
  const midpointReadout = await read('[data-readout]');
  log(`midpoint keyboard scene: ${midpointReadout}`);
  expect(midpointReadout && midpointReadout.includes('M(3, 3)') && midpointReadout.includes('הקו יורד'), 'midpoint scene did not classify and place the point correctly');
  expect(await page.evaluate(() => window.__lesson.canNext()), 'midpoint scene did not unlock');
  await shot('scene5-midpoint-keyboard');
  await next();
  await answer();
  await answer();

  const total = await page.evaluate(() => window.__lesson.report().total);
  const max = await page.evaluate(() => window.__lesson.maxScore());
  log(`finished: score ${total} / ${max}`);
  expect(total === 320 && max === 320, `expected perfect score 320, got ${total} / ${max}`);
  await wait(800);
  await shot('finished-320');

  const bonusHidden = await page.$eval('#bonus', (el) => el.hidden);
  if (bonusHidden) await click('#bonusToggle');
  const before = await read('[data-points]');
  const bonusClasses = await page.evaluate(() => ['.bTitle', '.bSub', '.bChip', '.bForms', '.bOk', '.bDice', '.stepper'].every((sel) => document.querySelector('#bonus ' + sel)));
  expect(bonusClasses, 'bonus is missing a required practice-machine element');
  await click('#bonus .bDice');
  const afterOne = await read('[data-points]');
  await click('#bonus .bDice');
  const afterTwo = await read('[data-points]');
  expect(before && afterOne && afterTwo && before !== afterOne && afterOne !== afterTwo, 'bonus rolls did not produce changing point pairs');
  const bonusSummary = await page.evaluate(() => ({
    points: document.querySelector('[data-points]').textContent.trim(),
    dx: document.querySelector('[data-dx]').textContent.trim(),
    dy: document.querySelector('[data-dy]').textContent.trim(),
    midpoint: document.querySelector('[data-mid]').textContent.trim(),
    slope: document.querySelector('[data-slope]').textContent.trim()
  }));
  log(`bonus rolls: ${before} -> ${afterOne} -> ${afterTwo}; final values ${JSON.stringify(bonusSummary)}`);
  expect(bonusSummary.midpoint && bonusSummary.slope && bonusSummary.dx && bonusSummary.dy, 'bonus did not render all computed values');
  await shot('bonus-after-rolls');
}
