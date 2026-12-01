/** Full control-only journey; observation never changes lesson state. */
export default async function (page, { vp, shot = async () => {}, log = () => {} }) {
  const assert = (ok, message) => { if (!ok) throw new Error('masaa-shel-tipa: ' + message); };
  const read = () => page.evaluate(() => {
    const L = window.__lesson;
    return { idx: L.state.idx, mode: L.steps[L.state.idx].mode, ready: L.state.sceneReady,
      done: L.state.done, scene: L.state.scene, total: L.report().total };
  });
  const focusHandle = () => page.$eval('#waterHandle', el => el.focus());
  const activate = async (selector, key = 'Enter') => {
    await page.waitForSelector(selector, { visible: true });
    await page.focus(selector);
    await page.keyboard.press(key);
  };
  const at = async (idx) => {
    await page.waitForFunction(i => window.__lesson.state.idx === i, {}, idx);
    const s = await read(); assert(s.idx === idx, 'unexpected step'); return s;
  };
  const next = async (idx) => { await activate('#next'); await at(idx); };
  const sceneDone = async (idx, expected) => {
    const s = await at(idx);
    assert(s.ready, `scene ${idx} not solved`);
    for (const [key, value] of Object.entries(expected)) {
      assert(JSON.stringify(s.scene[key]) === JSON.stringify(value), `scene ${idx} ${key} mismatch: ${JSON.stringify(s.scene)}`);
    }
    assert(await page.$eval('#next', el => el.getAttribute('aria-disabled') === 'false'), 'next not unlocked');
    log(`${vp} scene ${idx} solved via real controls: ${JSON.stringify(s)}`);
    await shot(`scene-${idx}-solved`);
  };
  const quiz = async (idx, expectedScore) => {
    await at(idx);
    const correct = await page.evaluate(() => window.__lesson.steps[window.__lesson.state.idx].opts.findIndex(o => o.c));
    assert(correct >= 0, 'quiz answer key absent');
    await activate('#opt' + correct, 'Space');
    const s = await read(); assert(s.done && s.total === expectedScore, `quiz ${idx} incorrect result ${JSON.stringify(s)}`);
    log(`${vp} quiz ${idx} correct through visible option; total=${s.total}`);
    await shot(`quiz-${idx}-correct`);
    await next(idx + 1);
  };
  await at(0); log(`${vp} intro; no pointer input`);
  await next(1);
  // A locked scene cannot be skipped, and a wrong scientific choice cannot solve it.
  await activate('#next'); assert((await read()).idx === 1, 'unsolved scene skipped');
  await focusHandle(); await page.keyboard.press('Home'); await page.keyboard.press('Enter');
  assert(!(await read()).ready, 'cooling incorrectly solved evaporation');
  assert((await page.$eval('#sceneNote', el => el.textContent)).includes('קירור'), 'cooling feedback absent');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('Space');
  await sceneDone(1, { choice: 1, phase: 'gas' }); await next(2);
  await quiz(2, 80);
  // Native condition button activated with Enter exercises the same real control route.
  await activate('#waterChoice2');
  await sceneDone(3, { choice: 2, phase: 'cloud' }); await next(4);
  await quiz(4, 160);
  await at(5);
  await activate('#waterMission');
  assert(!(await read()).ready && !(await read()).scene.mission, 'unpassed mission advanced');
  await activate('#waterChoice1');
  let s = await read(); assert(s.scene.passed?.[0] && !s.ready, 'precipitation did not pass independently');
  log(`${vp} scene 5 precipitation passed, next remains locked`);
  await activate('#waterMission');
  assert((await read()).scene.mission === 1, 'runoff mission absent');
  await focusHandle(); await page.keyboard.press('End'); await page.keyboard.press('Enter');
  s = await read(); assert(s.scene.passed?.[1] && !s.ready, 'runoff did not pass independently');
  log(`${vp} scene 5 runoff passed, next remains locked`);
  await activate('#waterMission', 'Space');
  assert((await read()).scene.mission === 2, 'infiltration mission absent');
  await focusHandle(); await page.keyboard.press('Home');
  await activate('#waterConfirm');
  await sceneDone(5, { choice: 0, mission: 2, passed: [true, true, true] }); await next(6);
  await quiz(6, 240); await quiz(7, 320);
  s = await at(8); assert(s.mode === 'finish' && s.total === 320, 'finish not full score');
  await page.waitForSelector('#panelFinish', { visible: true });
  await page.waitForFunction(() => document.querySelector('#scoreBig').textContent.trim() === '320');
  log(`${vp} FINISH step=8 score=320 expected=320`);
  await shot('finish');
  // Bonus is randomized; identify the visible task and answer through its stepper.
  if (await page.$eval('#bonus', el => el.hidden)) await activate('#bonusToggle');
  const tasks = [
    'מים נוזליים קולטים אנרגיה ונעשים אדי מים בלתי נראים.',
    'אדי מים באוויר לח שמתקרר מספיק נעשים טיפות נוזליות.',
    'גשם יורד מן הענן אל הקרקע.',
    'מים זורמים על פני מדרון אל הנחל.',
    'מים מפני הקרקע נכנסים לתוך קרקע חדירה.'
  ];
  const task = await page.$eval('[data-task]', el => el.textContent.trim());
  const answer = tasks.indexOf(task); assert(answer >= 0, 'unknown bonus task: ' + task);
  const names = ['אידוי', 'עיבוי', 'משקעים', 'נגר עילי', 'חלחול'];
  for (let i = 0; i < 5; i++) {
    if (await page.$eval('[data-guess]', el => el.textContent.trim()) === names[answer]) break;
    await activate('[data-bmove="1"]');
  }
  await activate('[data-check]');
  assert(await page.$eval('[data-result]', el => !el.hidden && el.textContent.includes('נכון!')), 'bonus incorrect');
  log(`${vp} bonus solved through stepper: ${names[answer]}`); await shot('bonus-correct');
  assert((await read()).total === 320, 'bonus changed full score');
}
