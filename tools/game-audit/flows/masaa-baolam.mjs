/** מסע בעולם: real keyboard controls only; no lesson-state writes or step jumps. */
export default async function (page, { vp, shot = async () => {}, wait, log = () => {} }) {
  const expect = (ok, message) => { if (!ok) throw new Error(`masaa-baolam (${vp}): ${message}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson;
    return { idx: L.state.idx, ready: !!L.state.sceneReady, done: !!L.state.done, scene: L.state.scene, mode: L.steps[L.state.idx].mode };
  });
  const key = async (key) => { await page.keyboard.press(key); await wait(100); };
  const activate = async (selector) => {
    await page.waitForSelector(selector, { visible: true, timeout: 10000 });
    expect(await page.$eval(selector, el => !el.disabled), `${selector} is disabled`);
    await page.$eval(selector, el => { el.scrollIntoView({ block: 'center' }); el.focus(); });
    await key('Enter');
  };
  const step = async (idx, mode) => {
    await page.waitForFunction((i) => window.__lesson.state.idx === i, { timeout: 10000 }, idx);
    const s = await state();
    expect(s.mode === mode, `step ${idx} expected ${mode}, got ${s.mode}`);
    log(`step=${idx} mode=${mode}`);
  };
  const next = async (idx, mode) => { await activate('#next'); await step(idx, mode); };
  const mission = async (idx, target, ordinal, route) => {
    if (route === 'buttons') {
      await activate(`#locate${target}`);
      expect((await state()).scene.selected === target, `step ${idx}: button selection ${target} failed`);
      await activate('#locateCheck');
    } else {
      await page.$eval('#locatorHandle', el => { el.scrollIntoView({ block: 'center' }); el.focus(); });
      await key('Home');
      for (let k = 0; k < target; k++) await key('ArrowRight');
      expect((await state()).scene.selected === target, `step ${idx}: arrow selection ${target} failed`);
      await key(ordinal === 1 ? 'Enter' : 'Space');
    }
    const s = await state();
    expect(s.idx === idx && s.scene.mission === ordinal, `step ${idx}: mission ${ordinal} did not advance`);
    expect(s.scene.accepted.length === ordinal && s.scene.accepted[ordinal - 1] === target, `step ${idx}: target ${target} not accepted`);
    expect(s.ready === (ordinal === 2), `step ${idx}: premature/missing sceneReady`);
    log(`step=${idx} target=${target} route=${route} mission=${ordinal} accepted=${JSON.stringify(s.scene.accepted)} ready=${s.ready}`);
  };
  const scene = async (idx, targets, route) => {
    let s = await state();
    expect(s.idx === idx && !s.ready && s.scene.accepted.length === 0, `step ${idx}: scene not fresh`);
    await mission(idx, targets[0], 1, route);
    await mission(idx, targets[1], 2, route);
    expect(await page.$eval('#missionTitle', el => el.textContent.includes('המסלול הושלם')), `step ${idx}: completion label missing`);
    await shot(`scene-${idx}-solved`);
  };
  const quiz = async (idx) => {
    const answer = await page.evaluate(() => {
      const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    expect(answer >= 0, `step ${idx}: no correct quiz choice`);
    await activate(`#opt${answer}`);
    const s = await state();
    expect(s.idx === idx && s.done, `step ${idx}: quiz incomplete`);
    log(`step=${idx} quiz=correct option=${answer}`);
    await shot(`quiz-${idx}-solved`);
  };
  await step(0, 'intro');
  await next(1, 'scene');
  await scene(1, [0, 1], 'buttons');
  await next(2, 'quiz'); await quiz(2);
  await next(3, 'scene'); await scene(3, [2, 3], 'arrows');
  await next(4, 'quiz'); await quiz(4);
  await next(5, 'scene'); await scene(5, [4, 5], 'arrows');
  await next(6, 'quiz'); await quiz(6);
  await next(7, 'quiz'); await quiz(7);
  await next(8, 'finish');
  await page.waitForFunction(() => document.querySelector('#scoreBig')?.textContent.trim() === '320', { timeout: 10000 });
  const total = await page.evaluate(() => window.__lesson.report().total);
  expect(total === 320, `score ${total}, expected 320`);
  log(`COMPLETE idx=8 score=${total}/320; three scenes, six accepted countries, four correct quizzes; no pointer`);
  await shot('finish');
  // The native optional bonus is randomized. Read its displayed country, then use real buttons.
  if (await page.$eval('#bonus', el => el.hidden)) await activate('#bonusToggle');
  const countries = ['קנדה', 'ברזיל', 'גרמניה', 'קניה', 'יפן', 'אוסטרליה'];
  const continents = ['צפון אמריקה', 'דרום אמריקה', 'אירופה', 'אפריקה', 'אסיה', 'אוקיאניה'];
  const solveBonus = async () => {
    const country = await page.$eval('[data-country]', el => el.textContent.trim());
    const target = continents[countries.indexOf(country)];
    expect(!!target, `bonus unknown country ${country}`);
    for (let n = 0; n < 6; n++) {
      if (await page.$eval('[data-guess]', el => el.textContent.trim()) === target) break;
      await activate('[data-next]');
    }
    expect(await page.$eval('[data-guess]', el => el.textContent.trim()) === target, 'bonus continent selection failed');
    await activate('[data-check]');
    expect(await page.$eval('[data-ok]', el => !el.hidden && el.textContent.startsWith('נכון!')), 'bonus not correct');
    log(`bonus country=${country} continent=${target} correct`);
  };
  await solveBonus();
  await activate('[data-roll]'); await solveBonus();
  await shot('bonus-solved');
  expect((await state()).idx === 8 && await page.evaluate(() => window.__lesson.report().total) === 320, 'bonus changed final completion');
}
