// Full no-pointer play-through. State reads assert actual native-control effects.
export default async function (page, { vp, shot, wait, log }) {
  const assert = (ok, text) => { if (!ok) throw new Error(`mashvim-shvarim(${vp}): ${text}`); };
  const snapshot = () => page.evaluate(() => {
    const L = window.__lesson, s = L.state;
    return { idx: s.idx, mode: L.steps[s.idx].mode, ready: s.sceneReady, done: s.done, scene: s.scene, total: L.report().total };
  });
  const activate = async (selector) => {
    await page.waitForSelector(selector, { visible: true, timeout: 10000 });
    await page.focus(selector);
    assert(await page.$eval(selector, el => document.activeElement === el && !el.disabled), `control not focusable/enabled: ${selector}`);
    await page.keyboard.press('Enter');
  };
  const step = async (idx) => {
    await page.waitForFunction(i => window.__lesson.state.idx === i, { timeout: 10000 }, idx);
    const s = await snapshot();
    assert(s.idx === idx, `expected step ${idx}, got ${s.idx}`);
    return s;
  };
  const next = async idx => { await activate('#next'); await step(idx); };
  const checkScene = async (idx, key, value, selector, commit) => {
    let s = await step(idx);
    assert(s.mode === 'scene' && !s.ready, `scene ${idx} must start unsolved`);
    await page.waitForSelector(selector, { visible: true });
    await page.$eval(selector, el => el.focus());
    const current = Number(await page.$eval(selector, el => el.getAttribute('aria-valuenow')));
    assert(Number.isFinite(current) && Math.abs(value - current) <= 12, `invalid scene ${idx} range`);
    for (let n = 0; n < Math.abs(value - current); n++) await page.keyboard.press(value > current ? 'ArrowRight' : 'ArrowLeft');
    s = await snapshot();
    assert(s.scene[key] === value, `scene ${idx}: expected ${key}=${value}, got ${JSON.stringify(s.scene)}`);
    assert(!s.ready, `scene ${idx} accepted before explicit check`);
    if (commit === 'button') await activate(`#s${idx}Check`);
    else await page.keyboard.press(commit);
    await page.waitForFunction(() => window.__lesson.state.sceneReady, { timeout: 5000 });
    s = await snapshot();
    assert(s.ready && s.scene[key] === value, `scene ${idx} not accepted`);
    log(`PASS scene ${idx}: ${key}=${value}; ready=${s.ready}; arrows + ${commit}`);
    await shot(`scene-${idx}-solved`);
  };
  assert((await snapshot()).idx === 0, 'flow must begin at intro');
  log(`start ${vp}; no mouse/touch, no state mutation`);
  await next(1);
  for (let idx = 1; idx <= 7; idx++) {
    if (idx === 1) await checkScene(1, 'numerator', 5, '#fractionHandle', 'button');
    else if (idx === 3) await checkScene(3, 'denominator', 4, '#denominatorHandle', 'Enter');
    else if (idx === 5) await checkScene(5, 'twelfths', 9, '#numberHandle', 'Space');
    else {
      const s = await step(idx);
      assert(s.mode === 'quiz' && !s.done, `quiz ${idx} must start unanswered`);
      const answer = await page.evaluate(() => {
        const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex(o => o.c);
      });
      assert(answer >= 0, `quiz ${idx} missing correct option`);
      await activate(`#opt${answer}`);
      await page.waitForFunction(() => window.__lesson.state.done, { timeout: 5000 });
      const after = await snapshot();
      assert(after.done, `quiz ${idx} not accepted`);
      log(`PASS quiz ${idx}: native #opt${answer}, done=${after.done}, score=${after.total}`);
    }
    await next(idx + 1);
  }
  const final = await snapshot();
  assert(final.mode === 'finish' && final.idx === 8 && final.total === 320, `incomplete final: ${JSON.stringify(final)}`);
  await page.waitForFunction(() => document.querySelector('#scoreTotal')?.textContent.trim() === '320', { timeout: 5000 });
  await wait(1600);
  await shot('final');
  log(`PASS finished: idx=${final.idx}, mode=${final.mode}, total=${final.total}, expected=320`);
}
