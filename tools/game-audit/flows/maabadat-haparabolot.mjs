// Full control-only play-through; no lesson state writes or synthetic answers.
export default async function (page, { vp, shot, wait, log }) {
  const assert = (ok, msg) => { if (!ok) throw new Error(`${vp}: ${msg}`); };
  const read = (sel) => page.$eval(sel, e => e.textContent.trim());
  const activate = async (sel, n = 1) => {
    for (let i = 0; i < n; i++) {
      await page.waitForSelector(sel, { visible: true });
      assert(await page.$eval(sel, e => !e.disabled), `disabled ${sel}`);
      await page.focus(sel);
      await page.keyboard.press('Enter');
      await wait(70);
    }
  };
  const at = async (idx, mode) => {
    await page.waitForFunction((i, m) => window.__lesson.state.idx === i && window.__lesson.steps[i].mode === m, {}, idx, mode);
    log(`step ${idx} ${mode}: ${await read('#title')}`);
  };
  const ready = async (idx, label) => {
    assert(await page.evaluate(() => !!window.__lesson.state.sceneReady), `scene ${idx} not solved`);
    log(`scene ${idx} ready: ${label}; ${await read('#sceneNote')}`);
    await shot(`scene-${idx}`);
    await activate('#next');
  };
  const quiz = async idx => {
    await at(idx, 'quiz');
    const k = await page.evaluate(() => window.__lesson.steps[window.__lesson.state.idx].opts.findIndex(o => o.c));
    assert(k >= 0, `quiz ${idx} missing correct option`);
    await activate(`#opt${k}`);
    assert(await page.evaluate(() => !!window.__lesson.state.done), `quiz ${idx} not solved`);
    log(`quiz ${idx}: correct via visible opt${k}`);
    await activate('#next');
  };
  const adjust = (key, d, n) => activate(`[data-adjust="${key}"][data-d="${d}"]`, n);
  await at(0, 'intro');
  await shot('intro');
  await activate('#next');
  await at(1, 'scene');
  assert(!await page.evaluate(() => window.__lesson.state.sceneReady), 'vertex initially ready');
  await adjust('p', 1, 2);
  await adjust('k', -1, 4);
  assert(await read('[data-value="vertex"]') === '(2, −4)', 'vertex must equal (2,-4)');
  assert(await read('[data-value="axis"]') === 'x = 2', 'symmetry axis must equal 2');
  await ready(1, 'vertex (2,-4), a=1');
  await quiz(2);
  await at(3, 'scene');
  await page.$eval('#zeroHandle', e => e.focus());
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft');
  assert(await read('[data-value="f"]') === 'f(0) = 0', 'left zero height');
  await activate('#markZero');
  assert(!await page.evaluate(() => window.__lesson.state.sceneReady), 'one zero must not finish');
  await adjust('x', 1, 4);
  assert(await read('[data-value="f"]') === 'f(4) = 0', 'right zero height');
  await activate('#markZero');
  assert(await read('[data-value="zeros"]') === '0, 4', 'both roots recorded');
  const curve = await page.$eval('#fixedCurve', e => e.getAttribute('d'));
  for (let i = 0; i < 3; i++) {
    await activate(`#form${i}`);
    assert(await page.$eval(`#form${i}`, e => e.getAttribute('aria-pressed')) === 'true', 'equivalent form selected');
    assert(await page.$eval('#fixedCurve', e => e.getAttribute('d')) === curve, 'equivalent form changed graph');
    log(`equivalent form ${i}: ${await read('#sceneCap')}`);
  }
  await ready(3, 'zeros 0,4 and all equivalent representations');
  await quiz(4);
  await at(5, 'scene');
  await adjust('x', 1, 1);
  assert(await read('[data-value="f"]') === 'f(1) = −3', 'intersection f(1)');
  assert(await read('[data-value="g"]') === 'g(1) = −3', 'intersection g(1)');
  await activate('#markIntersection');
  assert(!await page.evaluate(() => window.__lesson.state.sceneReady), 'one intersection must not finish');
  await page.$eval('#probeHandle', e => e.focus());
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  assert(await read('[data-value="f"]') === 'f(4) = 0', 'intersection f(4)');
  assert(await read('[data-value="g"]') === 'g(4) = 0', 'intersection g(4)');
  await activate('#markIntersection');
  assert(await page.$$eval('#intersectionMarks circle', es => es.length) === 2, 'two intersection marks');
  await ready(5, 'intersections (1,-3),(4,0)');
  await quiz(6);
  await quiz(7);
  await at(8, 'finish');
  assert(await page.evaluate(() => window.__lesson.report().total) === 320, 'expected full score 320');
  // Exercise the native bonus using its visible randomized target only.
  await activate('#bonusToggle');
  await page.waitForSelector('#bonus [data-target]', { visible: true });
  const target = (await read('#bonus [data-target]')).replaceAll('−', '-').match(/-?\d+/g).map(Number);
  assert(target.length === 2, 'bonus target parse');
  for (let i = 0; i < 2; i++) if (target[i]) await activate(`#bonus [data-adjust="${i ? 'k' : 'p'}"][data-d="${Math.sign(target[i])}"]`, Math.abs(target[i]));
  await activate('#bonus [data-check]');
  assert((await read('#bonus [data-feedback]')).startsWith('נכון.'), 'bonus answer not accepted');
  log(`bonus solved target ${JSON.stringify(target)}`);
  await shot('bonus-solved');
  await activate('#bonusToggle');
  await page.focus('#title');
  await page.evaluate(() => window.scrollTo(0, 0));
  await wait(1600);
  assert(await read('#scoreBig') === '320', 'visible final score not 320');
  log(`FINAL idx=8 expected=320 actual=320 vp=${vp}`);
  await shot('final');
}
