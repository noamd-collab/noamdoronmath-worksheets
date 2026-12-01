// משחק קוד בצעדים עם אליהו — real keyboard controls only, no state writes.
export default async function (page, { vp, shot, log }) {
  const expect = (ok, message) => { if (!ok) throw new Error(`kod-batzadim(${vp}): ${message}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson;
    return { idx: L.state.idx, mode: L.steps[L.state.idx].mode, ready: !!L.state.sceneReady,
      done: !!L.state.done, scene: L.state.scene, total: L.report().total };
  });
  const key = async (selector, value = 'Enter') => {
    await page.waitForSelector(selector, { visible: true, timeout: 10000 });
    await page.$eval(selector, el => el.scrollIntoView({ block: 'center' }));
    expect(await page.$eval(selector, el => !el.disabled), `disabled control ${selector}`);
    await page.$eval(selector, el => el.focus());
    await page.keyboard.press(value);
  };
  const at = async idx => {
    await page.waitForFunction(i => window.__lesson.state.idx === i, { timeout: 10000 }, idx);
    const s = await state();
    expect(s.idx === idx, `expected step ${idx}, got ${s.idx}`);
    return s;
  };
  const next = async idx => { await key('#next'); await at(idx); };
  const program = async wanted => {
    const s = await state();
    expect(JSON.stringify(s.scene.program) === JSON.stringify(wanted), `unexpected program ${JSON.stringify(s.scene)}`);
  };
  const solved = async (idx, x, y, traceLength) => {
    const s = await state();
    expect(s.idx === idx && s.ready, `scene ${idx} did not unlock next: ${JSON.stringify(s)}`);
    expect(!s.scene.fault && s.scene.trace.length === traceLength, `scene ${idx} incorrect trace: ${JSON.stringify(s.scene)}`);
    const end = s.scene.trace.at(-1);
    expect(end.x === x && end.y === y, `scene ${idx} wrong endpoint`);
    log(`scene${idx} PASS ${JSON.stringify(s)}`);
    await shot(`scene-${idx}-solved`);
  };
  const quiz = async idx => {
    await at(idx);
    const answer = await page.evaluate(() => {
      const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    expect(answer >= 0, `quiz ${idx} no answer key`);
    await key(`#opt${answer}`);
    const s = await state();
    expect(s.done, `quiz ${idx} not done`);
    log(`quiz${idx} PASS opt${answer} score=${s.total}`);
    await next(idx + 1);
  };

  log(`start vp=${vp}; all interaction through focused controls and keyboard`);
  await at(0);
  await next(1);
  expect(!(await state()).ready, 'sequence unexpectedly ready before running');
  await program([]);
  for (const command of ['R', 'R', 'U', 'U']) await key(`#add${command}`);
  await program(['R', 'R', 'U', 'U']);
  expect(!(await state()).ready, 'sequence unlocked before execution');
  await key('#runCode');
  await solved(1, 2, 2, 5);
  await next(2);
  await quiz(2);

  await at(3);
  await program(['R', 'U', 'R', 'U']);
  await key('#runCode');
  const broken = await state();
  expect(!broken.ready && broken.scene.fault?.kind === 'wall' && broken.scene.fault.step === 2,
    `debug must first demonstrate wall at command 2: ${JSON.stringify(broken)}`);
  log(`scene3 initial fault PASS ${JSON.stringify(broken.scene)}`);
  await shot('scene-3-wall-before-repair');
  // Move the third command earlier using the actual slot keyboard interface.
  await key('#slot2', 'ArrowLeft');
  await page.keyboard.press('Enter');
  await program(['R', 'R', 'U', 'U']);
  expect(!(await state()).ready, 'debug unlocked without rerun');
  await key('#runCode');
  await solved(3, 2, 2, 5);
  await next(4);
  await quiz(4);

  await at(5);
  await key('#addB', 'Space');
  await program(['B']);
  await key('#repeatHandle', 'ArrowRight');
  await page.keyboard.press('ArrowRight');
  expect((await state()).scene.repeat === 3, 'repeat slider did not reach 3');
  expect(!(await state()).ready, 'loop unlocked without execution');
  await page.keyboard.press('Enter');
  await solved(5, 3, 1, 7);
  await next(6);
  await quiz(6);
  await quiz(7);

  const final = await at(8);
  expect(final.mode === 'finish' && final.total === 320, `incorrect final state ${JSON.stringify(final)}`);
  await page.waitForFunction(() => !window.__lesson.counting && document.querySelector('#scoreBig')?.textContent.trim() === '320', { timeout: 10000 });
  await page.$eval('#scoreBig', el => el.scrollIntoView({ block: 'center' }));
  await shot('final-320');
  log(`finish PASS idx=8 mode=finish score=${final.total} expected=320`);
}
