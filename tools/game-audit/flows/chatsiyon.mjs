// משחק החציון עם אליהו — complete zero-pointer flow, no lesson state writes.
export default async function (page, { vp, shot, log }) {
  const check = (ok, message) => { if (!ok) throw new Error(`chatsiyon: ${message}`); };
  const activate = async (selector, key = 'Enter') => {
    await page.waitForSelector(selector, { visible: true });
    check(await page.$eval(selector, el => !el.disabled), `disabled control ${selector}`);
    await page.$eval(selector, el => el.focus());
    await page.keyboard.press(key);
  };
  const at = async idx => {
    await page.waitForFunction(i => window.__lesson.state.idx === i, { timeout: 10000 }, idx);
    log(`step ${idx}: ${await page.evaluate(() => window.__lesson.steps[window.__lesson.state.idx].tA)}`);
  };
  const next = async idx => { await activate('#next'); await at(idx); };
  const ready = async idx => {
    await page.waitForFunction(i => window.__lesson.state.idx === i && window.__lesson.state.sceneReady && !window.__lesson.state.busy, { timeout: 10000 }, idx);
    log(`scene ${idx} ready=true via real keyboard controls`);
    await shot(`scene-${idx}-solved`);
  };
  const quiz = async idx => {
    await at(idx);
    const answer = await page.evaluate(() => {
      const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    check(answer >= 0, `quiz ${idx} missing correct answer`);
    await activate(`#opt${answer}`, 'Space');
    await page.waitForFunction(() => window.__lesson.state.done, { timeout: 10000 });
    const record = await page.evaluate(i => window.__lesson.state.res[i], idx);
    check(record?.pts === 80 && record.wrong.length === 0, `quiz ${idx} not first-try full credit`);
    log(`quiz ${idx}: done=true, pts=${record.pts}, wrong=0`);
    await next(idx + 1);
  };
  log(`start ${vp}: native buttons and SVG keyboard controls only`);
  await at(0);
  await next(1);
  check(!await page.evaluate(() => window.__lesson.state.sceneReady), 'sorting starts solved');
  // Keyboard swaps: [7,3,9,4,6] -> [3,4,6,7,9].
  for (const [a, b] of [[0, 1], [1, 3], [2, 4]]) {
    await activate(`#sortCard${a}`);
    await activate(`#sortCard${b}`, 'Space');
  }
  const values = await page.$$eval('[id^="sortValue"]', nodes => nodes.map(n => Number(n.textContent)));
  check(JSON.stringify(values) === '[3,4,6,7,9]', `sort result ${values}`);
  check(!await page.evaluate(() => window.__lesson.state.sceneReady), 'sorting alone must not complete pair marking');
  await activate('#markSort');
  await ready(1);
  check(await page.$eval('#pairInner', el => el.getAttribute('opacity') === '1'), 'inner pair not marked');
  log(`scene 1 sorted=${values.join(',')}; paired ends; median=6`);
  await next(2);
  await quiz(2);
  check(!await page.evaluate(() => window.__lesson.state.sceneReady), 'even scene starts solved');
  await activate('#addCard');
  check(await page.$eval('#evenCard5 text', el => el.textContent === '42'), 'sixth card 42 missing');
  await activate('#markEven', 'Space');
  await page.waitForSelector('#median7', { visible: true });
  check(!await page.evaluate(() => window.__lesson.state.sceneReady), 'pair marking alone must not answer median');
  await activate('#median7');
  await ready(3);
  log('scene 3: six cards; paired ends; selected (6+8)/2=7');
  await next(4);
  await quiz(4);
  const text = selector => page.$eval(selector, el => el.textContent.trim());
  check(await text('[data-last]') === '10', 'comparison initial last card');
  // Exercise both decrement and increment before reaching the completion threshold.
  await activate('#lastMore');
  check(await text('[data-last]') === '18', 'comparison increment');
  await activate('#lastLess', 'Space');
  check(await text('[data-last]') === '10', 'comparison decrement');
  for (const n of [18, 26, 34, 42]) {
    await activate('#lastMore');
    check(await text('[data-last]') === String(n), `last card expected ${n}`);
    check(await text('[data-median]') === '7', 'median must remain 7');
    if (n < 42) check(!await page.evaluate(() => window.__lesson.state.sceneReady), 'comparison solved too early');
  }
  await ready(5);
  check(await text('[data-mean]') === '12', 'mean must reach 12');
  log('scene 5: last=42, median=7, mean=12; increment/decrement verified');
  await next(6);
  await quiz(6);
  await quiz(7);
  const result = await page.evaluate(() => {
    const L = window.__lesson;
    return { idx: L.state.idx, mode: L.steps[L.state.idx].mode, total: L.report().total };
  });
  check(result.idx === 8 && result.mode === 'finish', `not finished: ${JSON.stringify(result)}`);
  check(result.total === 320, `score ${result.total}, expected 320`);
  await page.waitForFunction(() => document.querySelector('#scoreBig')?.textContent.trim() === '320', { timeout: 10000 });
  await shot('final-320');
  log(`PASS final ${JSON.stringify(result)}`);
}
