// Full zero-pointer play-through: native buttons + the rectangle's arrow keys.
export default async function (page, { vp, shot, log }) {
  const expect = (ok, message) => { if (!ok) throw new Error(`shetach-vehekef(${vp}): ${message}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson, s = L.state;
    return { idx: s.idx, ready: !!s.sceneReady, done: !!s.done, busy: !!s.busy, mode: L.steps[s.idx].mode };
  });
  const activate = async (selector) => {
    await page.waitForSelector(selector, { visible: true });
    await page.focus(selector);
    await page.keyboard.press('Enter');
  };
  const at = async (idx) => {
    await page.waitForFunction((i) => window.__lesson.state.idx === i, { timeout: 6000 }, idx);
    const s = await state();
    log(`step ${idx} entered ${JSON.stringify(s)}`);
    return s;
  };
  const next = async (idx) => { await activate('#next'); return at(idx); };
  const ready = async (idx) => {
    await page.waitForFunction(() => window.__lesson.state.sceneReady && !window.__lesson.state.busy, { timeout: 12000 });
    const s = await state();
    expect(s.idx === idx && s.ready, `scene ${idx} readiness missing`);
    log(`scene ${idx} solved ${JSON.stringify(s)}`);
    await shot(`scene-${idx}-solved`);
  };
  const quiz = async (idx) => {
    const s = await state();
    expect(s.idx === idx && s.mode === 'quiz' && !s.done, `quiz ${idx} initial state`);
    const key = await page.evaluate(() => {
      const L = window.__lesson;
      return L.steps[L.state.idx].opts.findIndex((o) => o.c);
    });
    expect(key >= 0, `quiz ${idx} answer missing`);
    await activate(`#opt${key}`);
    await page.waitForFunction(() => window.__lesson.state.done, { timeout: 6000 });
    const r = await page.evaluate((i) => window.__lesson.state.res[i], idx);
    expect(r && r.tries === 1 && r.hints === 0 && r.pts === 80, `quiz ${idx}: ${JSON.stringify(r)}`);
    log(`quiz ${idx} solved via native opt${key}: ${JSON.stringify(r)}`);
    await shot(`quiz-${idx}-solved`);
  };

  expect((await state()).idx === 0, 'flow requires the untouched intro');
  log(`start ${vp}: משחק שטח והיקף עם אליהו`);
  let s = await next(1);
  expect(!s.ready, 'rectangle unexpectedly solved before interaction');
  // 3x2 -> 4x2 using the on-screen length button, then -> 4x3 by arrow key.
  await activate('#wPlus');
  expect(await page.$eval('#lc', (e) => e.textContent) === '4', 'length button did not make length 4');
  expect(!(await state()).ready, 'area 8 must not unlock next');
  await page.$eval('#hg', (el) => el.focus());
  await page.keyboard.press('ArrowDown');
  await ready(1);
  const dimensions = await page.evaluate(() => ({ c: Number(document.querySelector('#lc').textContent), r: Number(document.querySelector('#lr').textContent) }));
  expect(dimensions.c === 4 && dimensions.r === 3, `expected 4x3, got ${JSON.stringify(dimensions)}`);
  log(`scene 1 area=${dimensions.c * dimensions.r} perimeter=${2 * (dimensions.c + dimensions.r)}`);

  await next(2); await quiz(2);
  s = await next(3);
  expect(!s.ready, 'walk unexpectedly completed before activation');
  await activate('#sceneRow button');
  await ready(3);
  const sides = await page.$$eval('#sceneExtra [data-s]', (els) => els.map((e) => Number(e.textContent)));
  expect(JSON.stringify(sides) === JSON.stringify([5, 3, 5, 3, 16]), `walk counters ${JSON.stringify(sides)}`);
  log(`scene 3 sides and total: ${JSON.stringify(sides)}`);
  await next(4); await quiz(4);
  s = await next(5);
  expect(!s.ready, 'same-area scene unexpectedly solved initially');
  // Explore every offered rectangle, not only the winning choice.
  for (let i = 0; i < 4; i += 1) {
    await activate(`#sceneRow button:nth-child(${i + 1})`);
    const perimeter = await page.$eval(`#sceneExtra [data-val="${i}"]`, (e) => Number(e.textContent));
    expect(perimeter === [50, 28, 22, 20][i], `rectangle ${i} perimeter ${perimeter}`);
    const area = await page.$eval('#sceneExtra [data-a]', (e) => e.textContent);
    expect(/24/.test(area), `rectangle ${i} lost fixed area: ${area}`);
    expect((await state()).ready === (i === 3), `rectangle ${i} incorrect readiness`);
    log(`scene 5 choice ${i}: ${area}, perimeter=${perimeter}`);
  }
  await ready(5);
  await next(6); await quiz(6);
  await next(7); await quiz(7);
  s = await next(8);
  expect(s.mode === 'finish', 'final scene is not finish');
  const report = await page.evaluate(() => window.__lesson.report());
  expect(report.total === 320 && report.rows.length === 4 && report.rows.every((r) => r.pts === 80 && r.lv === 'strong'), `incomplete score: ${JSON.stringify(report)}`);
  log(`FINISH idx=${s.idx} score=${report.total}/320 stars=${report.stars}; all 3 scenes and 4 quizzes verified`);
  await page.waitForFunction(() => document.querySelector('#scoreBig')?.textContent.trim() === '320' && !window.__lesson.counting, { timeout: 8000 });
  await shot('final');
}
