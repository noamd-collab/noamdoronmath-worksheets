// Full keyboard-only play-through: real native controls, read-only lesson observation.
export default async function (page, { vp, shot, log }) {
  const assert = (ok, message) => { if (!ok) throw new Error(`nefach-tevah(${vp}): ${message}`); };
  const at = async (idx) => {
    await page.waitForFunction(i => window.__lesson.state.idx === i && !window.__lesson.state.busy, { timeout: 15000 }, idx);
    const actual = await page.evaluate(() => window.__lesson.state.idx);
    assert(actual === idx, `expected step ${idx}, got ${actual}`);
  };
  const activate = async selector => {
    await page.waitForSelector(selector, { visible: true, timeout: 10000 });
    await page.waitForFunction(s => { const el = document.querySelector(s); return el && !el.disabled; }, { timeout: 15000 }, selector);
    await page.focus(selector);
    await page.keyboard.press('Enter');
  };
  const next = async idx => { await activate('#next'); await at(idx); };
  const text = selector => page.$eval(selector, el => el.textContent.trim());
  const ready = async (idx, label) => {
    await page.waitForFunction(i => window.__lesson.state.idx === i && window.__lesson.state.sceneReady && !window.__lesson.state.busy, { timeout: 15000 }, idx);
    log(`PASS scene ${idx}: ${label}; ready=true; note=${await text('#sceneNote')}`);
    await shot(`scene-${idx}-solved`);
  };
  const quiz = async idx => {
    await at(idx);
    const answer = await page.evaluate(() => {
      const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    assert(answer >= 0, `missing correct answer at quiz ${idx}`);
    await activate(`#opt${answer}`);
    await page.waitForFunction(i => window.__lesson.state.idx === i && window.__lesson.state.done, { timeout: 10000 }, idx);
    log(`PASS quiz ${idx}: native option ${answer}, done=true`);
    await next(idx + 1);
  };
  log(`start ${vp}: keyboard only, no drag, no state mutation`);
  await at(0);
  await next(1);
  assert(!(await page.evaluate(() => window.__lesson.state.sceneReady)), 'fill scene must start unsolved');
  // 2x2x2 -> 3x2x2 -> 4x2x2 -> 4x3x2 = 24.
  for (const key of ['l', 'l', 'w']) {
    await activate(`#sceneExtra button[data-k="${key}"][data-d="1"]`);
    await page.waitForFunction(() => !window.__lesson.state.busy, { timeout: 15000 });
  }
  const dimensions = await page.$$eval('#sceneExtra [data-v]', els => els.map(el => Number(el.textContent)));
  assert(dimensions.join(',') === '4,3,2', `wrong dimensions ${dimensions}`);
  assert((await text('#sceneCap')).includes('24'), 'volume caption missing 24');
  await ready(1, '4 × 3 × 2 = 24 unit cubes');
  await next(2);
  await quiz(2);
  assert(!(await page.evaluate(() => window.__lesson.state.sceneReady)), 'net scene must start closed');
  await activate('#sceneRow button');
  await ready(3, 'opened six-face net');
  const net = await page.evaluate(() => ({
    labels: document.querySelector('#gLab')?.getAttribute('opacity'),
    pairs: [...document.querySelectorAll('#sceneExtra [data-s]')].map(el => el.textContent.trim()),
    disabled: document.querySelector('#sceneRow button').disabled,
    caption: document.querySelector('#sceneCap').textContent
  }));
  assert(net.labels === '1' && net.disabled, 'net labels must be revealed and open button disabled');
  assert(net.pairs.length === 3 && net.pairs[0].includes('24') && net.pairs[1].includes('16') && net.pairs[2].includes('12'), `incorrect face pairs ${JSON.stringify(net)}`);
  assert(net.caption.includes('52'), 'surface area missing 52');
  log(`PASS net arithmetic ${JSON.stringify(net)}`);
  await next(4);
  await quiz(4);
  assert(!(await page.evaluate(() => window.__lesson.state.sceneReady)), 'comparison must start unsolved');
  await activate('#sceneRow button:nth-child(1)');
  assert((await text('#sceneNote')).includes('98'), 'box A surface must be 98');
  await activate('#sceneRow button:nth-child(2)');
  assert((await text('#sceneNote')).includes('72'), 'box B surface must be 72');
  assert(!(await page.evaluate(() => window.__lesson.state.sceneReady)), 'comparison solved before all boxes viewed');
  await activate('#sceneRow button:nth-child(3)');
  await ready(5, 'all three boxes compared: volumes 36, surfaces 98 / 72 / 66');
  const note = await text('#sceneNote');
  assert(note.includes('66') && note.includes('98'), 'comparison conclusion missing surface extremes');
  await next(6);
  await quiz(6);
  await quiz(7);
  const final = await page.evaluate(() => ({ idx: window.__lesson.state.idx, mode: window.__lesson.steps[window.__lesson.state.idx].mode, report: window.__lesson.report() }));
  assert(final.idx === 8 && final.mode === 'finish', `not at completion ${JSON.stringify(final)}`);
  assert(final.report.total === 320, `score ${final.report.total}, expected 320`);
  log(`PASS final: ${JSON.stringify(final)}`);
  await page.waitForFunction(() => document.querySelector('#scoreBig')?.textContent.trim() === '320', { timeout: 10000 });
  log('PASS visible final score: 320');
  await shot('final-complete-320');
}
