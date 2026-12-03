// Full zero-pointer flow. Read state only; all solving uses focused real controls.
export default async function (page, { vp, shot, wait, log }) {
  const expect = (ok, why) => { if (!ok) throw new Error(`tslilim-vetavim(${vp}): ${why}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson, s = L.state;
    return { idx: s.idx, mode: L.steps[s.idx].mode, ready: !!s.sceneReady,
      done: !!s.done, sound: s.sound, pitch: s.scene.pitch, melody: s.scene.melody,
      total: L.report().total };
  });
  const focus = async (selector) => {
    await page.waitForSelector(selector, { visible: true, timeout: 10000 });
    // Puppeteer's HTMLElement focus helper rejects SVGElement; native focus works.
    await page.$eval(selector, el => el.focus());
  };
  const button = async (selector, key = 'Enter') => {
    await focus(selector);
    await page.keyboard.press(key);
    await wait(70);
  };
  const at = async (idx) => {
    await page.waitForFunction(i => window.__lesson.state.idx === i, { timeout: 10000 }, idx);
    const s = await state();
    expect(s.idx === idx, `expected step ${idx}, got ${s.idx}`);
    return s;
  };
  const next = async (idx) => {
    await button('#next');
    await at(idx);
  };
  const solved = async (idx, detail) => {
    const s = await state();
    expect(s.idx === idx && s.ready, `scene ${idx} not solved: ${JSON.stringify(s)}`);
    expect(!s.sound, 'muted play-through unexpectedly enabled sound');
    log(`scene${idx} PASS ${detail} ${JSON.stringify(s)}`);
    await shot(`scene-${idx}-solved`);
    await next(idx + 1);
  };
  const quiz = async (idx) => {
    const s = await at(idx);
    expect(s.mode === 'quiz' && !s.done, `quiz ${idx} must start unanswered`);
    const k = await page.evaluate(() => {
      const L = window.__lesson;
      return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    expect(k >= 0, `quiz ${idx} has no answer`);
    await button(`#opt${k}`, idx % 2 ? 'Space' : 'Enter');
    await page.waitForFunction(() => window.__lesson.state.done, { timeout: 5000 });
    const result = await page.evaluate(() => {
      const s = window.__lesson.state;
      return { done: s.done, record: s.res[s.idx] };
    });
    expect(result.done && result.record.tries === 1 && result.record.hints === 0,
      `quiz ${idx} was not first-try/no-hint: ${JSON.stringify(result)}`);
    log(`quiz${idx} PASS opt${k} ${JSON.stringify(result)}`);
    await next(idx + 1);
  };

  await at(0);
  log(`start ${vp}: משחק צלילים ותווים עם אליהו; keyboard-only; muted`);
  if ((await state()).sound) await button('#soundBtn');
  expect(!(await state()).sound, 'mute button did not mute');
  await next(1);
  expect(!(await state()).ready, 'height scene starts solved');
  // On-screen stepper buttons, activated without pointer input.
  await button('#pitchUp');
  expect((await state()).pitch === 3 && !(await state()).ready, 'first raise must be uncommitted fa');
  await button('#pitchUp', 'Space');
  expect((await state()).pitch === 4 && !(await state()).ready, 'sol must require confirmation');
  await button('#commitPitch');
  await solved(1, 'מי→פה→סול via pitchUp; explicit check');
  await quiz(2);

  // The SVG slider itself supports arrow navigation and Enter/Space commit.
  expect(!(await state()).ready, 'names scene starts solved');
  for (const [index, target] of [0, 2, 1].entries()) {
    const before = await state();
    await focus('#pitchHandle');
    for (let i = 0; i < Math.abs(target - before.pitch); i++) {
      await page.keyboard.press(target > before.pitch ? 'ArrowUp' : 'ArrowDown');
    }
    expect((await state()).pitch === target, `name ${index} selected wrong pitch`);
    await page.keyboard.press(index === 1 ? 'Space' : 'Enter');
    await wait(60);
    const names = await page.$eval('#placedNames', el => el.textContent);
    expect(names.split(',').length === index + 1, `name ${index} was not placed: ${names}`);
    expect((await state()).ready === (index === 2), `names scene readiness wrong after ${index + 1} notes`);
    log(`names ${index + 1}/3 PASS pitch=${target} placed=${names}`);
  }
  await solved(3, 'דו, מי, רה using SVG slider arrows + Enter/Space');
  await quiz(4);

  expect(!(await state()).ready, 'melody scene starts solved');
  for (const [index, target] of [2, 1, 0].entries()) {
    const before = await state();
    for (let i = 0; i < Math.abs(target - before.pitch); i++) {
      await button(target > before.pitch ? '#pitchUp' : '#pitchDown');
    }
    await button('#commitPitch', index === 1 ? 'Space' : 'Enter');
    const s = await state();
    expect(JSON.stringify(s.melody) === JSON.stringify([2, 1, 0].slice(0, index + 1)),
      `melody prefix ${index + 1} incorrect: ${JSON.stringify(s.melody)}`);
    expect(s.ready === (index === 2), `melody readiness wrong after ${index + 1} notes`);
    log(`melody ${index + 1}/3 PASS ${JSON.stringify(s.melody)}`);
  }
  await solved(5, 'מי, רה, דו via pitchUp/pitchDown + add-to-sequence');
  await quiz(6);
  await quiz(7);
  const final = await state();
  expect(final.idx === 8 && final.mode === 'finish', `missing finish screen: ${JSON.stringify(final)}`);
  expect(final.total === 320, `score ${final.total}, expected 320`);
  await page.waitForFunction(() => document.querySelector('#scoreBig').textContent.trim() === '320', { timeout: 10000 });
  log(`finished PASS ${JSON.stringify(final)} expectedScore=320`);
  await shot('final');
}
