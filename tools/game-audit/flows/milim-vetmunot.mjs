// משחק מילים ותמונות עם אליהו — real controls only; no pointer or state writes.
export default async function (page, { vp, shot, log }) {
  const assert = (ok, message) => { if (!ok) throw new Error(`milim-vetmunot(${vp}): ${message}`); };
  const read = () => page.evaluate(() => {
    const L = window.__lesson, s = L.state;
    return { idx: s.idx, mode: L.steps[s.idx].mode, ready: s.sceneReady,
      done: s.done, scene: { ...s.scene }, total: L.report().total };
  });
  const key = async (selector, name = 'Enter') => {
    await page.waitForSelector(selector, { visible: true, timeout: 10000 });
    await page.$eval(selector, el => { el.scrollIntoView({ block: 'center' }); el.focus(); });
    assert(await page.$eval(selector, el => document.activeElement === el && !el.disabled), `control not focusable/enabled: ${selector}`);
    await page.keyboard.press(name);
  };
  const at = async idx => {
    await page.waitForFunction(i => window.__lesson.state.idx === i, { timeout: 10000 }, idx);
    const s = await read();
    assert(s.idx === idx, `expected step ${idx}, got ${s.idx}`);
    return s;
  };
  const next = async idx => { await key('#next'); return at(idx); };
  const scene = async (idx, targets, kind) => {
    let s = await at(idx);
    assert(s.mode === 'scene' && !s.ready, `scene ${idx} must begin unsolved`);
    for (let round = 0; round < 3; round++) {
      s = await read();
      assert(s.scene.round === round && !s.scene.matched, `scene ${idx} round ${round} must await answer`);
      if (kind === 'keyboard') {
        await key('#wordHandle', 'Home');
        for (let i = 0; i < targets[round]; i++) await key('#wordHandle', 'ArrowRight');
        assert((await read()).scene.selection === targets[round], `scene ${idx} arrow selection`);
        await key('#wordHandle', round === 1 ? 'Space' : 'Enter');
      } else {
        await key(`${kind === 'sentence' ? '#word' : '#target'}${targets[round]}`, round === 1 ? 'Space' : 'Enter');
      }
      s = await read();
      assert(s.scene.round === round && s.scene.matched, `scene ${idx} round ${round} not accepted`);
      assert(s.ready === (round === 2), `scene ${idx} readiness should require all three rounds`);
      log(`scene ${idx} round ${round + 1}/3 target=${targets[round]} accepted=true ready=${s.ready}`);
      if (round < 2) {
        await key(kind === 'sentence' ? '#nextSentence' : '#nextCard');
        assert((await read()).scene.round === round + 1, `scene ${idx} next round failed`);
      }
    }
    log(`scene ${idx} complete ${JSON.stringify(await read())}`);
    await shot(`scene-${idx}-complete`);
  };
  const quiz = async idx => {
    const s = await at(idx);
    assert(s.mode === 'quiz' && !s.done, `quiz ${idx} initial state`);
    const correct = await page.evaluate(() => {
      const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    assert(correct >= 0, `quiz ${idx} has no correct option`);
    await key(`#opt${correct}`);
    const after = await read();
    assert(after.done && after.total === ({ 2: 80, 4: 160, 6: 240, 7: 320 })[idx], `quiz ${idx} score/done ${JSON.stringify(after)}`);
    log(`quiz ${idx} correct option=${correct} total=${after.total}`);
  };
  log(`start ${vp}: משחק מילים ותמונות עם אליהו`);
  assert((await at(0)).mode === 'intro', 'must start at introduction');
  await next(1);
  await scene(1, [1, 2, 0], 'keyboard');
  await next(2); await quiz(2);
  await next(3); await scene(3, [2, 0, 1], 'buttons');
  await next(4); await quiz(4);
  await next(5); await scene(5, [0, 2, 1], 'sentence');
  await next(6); await quiz(6);
  await next(7); await quiz(7);
  const end = await next(8);
  assert(end.mode === 'finish' && end.total === 320, `final ${JSON.stringify(end)}`);
  assert(await page.$eval('#scoreTotal', el => el.textContent.trim() === '320'), 'visible final score must be 320');
  await page.waitForFunction(() => document.querySelector('#scoreBig')?.textContent.trim() === '320', { timeout: 10000 });
  log(`finish idx=8 score=320 expected=320; all 3 scenes and 4 quizzes passed`);
  await shot('final');
}
