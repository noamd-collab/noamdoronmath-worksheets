/** Full zero-pointer play-through of זכויות ואחריות, including all eight scene cards. */
export default async function (page, { vp, shot = async () => {}, log = () => {} }) {
  const assert = (ok, msg) => { if (!ok) throw new Error('zchuyot-veachrayut: ' + msg); };
  const activate = async (selector, key = 'Enter') => {
    await page.waitForSelector(selector, { visible: true });
    await page.focus(selector);
    await page.keyboard.press(key);
  };
  const at = async (idx) => {
    await page.waitForFunction(i => window.__lesson?.state.idx === i, {}, idx);
    const mode = await page.evaluate(() => window.__lesson.steps[window.__lesson.state.idx].mode);
    log(`${vp} step=${idx} mode=${mode}`);
  };
  const next = async (idx) => {
    assert(await page.$eval('#next', el => el.getAttribute('aria-disabled') === 'false'), `next locked at ${idx - 1}`);
    await activate('#next');
    await at(idx);
  };
  const progress = async (count, total, complete) => {
    const data = await page.evaluate(() => ({
      ready: window.__lesson.state.sceneReady,
      progress: document.querySelector('[data-progress]').textContent,
      label: document.querySelector('#tokenLabel').textContent,
      next: document.querySelector('#next').getAttribute('aria-disabled')
    }));
    assert(data.progress.replace(/[\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim() === `אושרו ${count} מתוך ${total}`, `round progress ${JSON.stringify(data)}`);
    assert(Boolean(data.ready) === complete && data.next === String(!complete), `premature/missing readiness ${JSON.stringify(data)}`);
    if (complete) assert(data.label === 'הצלחת', 'completion token absent');
    log(`${vp} scene progress=${count}/${total} sceneReady=${data.ready}`);
  };
  await at(0);
  await next(1);
  await progress(0, 3, false);
  // Scene 1: direct native target buttons, activated from the keyboard.
  for (const target of [0, 1, 2]) {
    await activate(`#civicTarget${target}`, target === 1 ? 'Space' : 'Enter');
    await progress(target + 1, 3, target === 2);
  }
  await shot('scene-1-complete');
  await next(2);
  const quiz = async (idx) => {
    const correct = await page.evaluate(() => window.__lesson.steps[window.__lesson.state.idx].opts.findIndex(o => o.c));
    assert(correct >= 0, `no quiz answer ${idx}`);
    await activate(`#opt${correct}`);
    const result = await page.evaluate(() => ({ idx: window.__lesson.state.idx, done: window.__lesson.state.done, res: window.__lesson.state.res[window.__lesson.state.idx] }));
    assert(result.idx === idx && result.done && result.res.pts === 80 && result.res.tries === 1 && result.res.hints === 0, `quiz ${idx} ${JSON.stringify(result)}`);
    log(`${vp} quiz=${idx} correct first try score=${result.res.pts}`);
    await shot(`quiz-${idx}-complete`);
    await next(idx + 1);
  };
  await quiz(2);
  await progress(0, 3, false);
  // Scene 3: arrow-key route on the SVG handle, with Enter and Space commits.
  for (let round = 0; round < 3; round++) {
    await page.$eval('#civicHandle', el => el.focus());
    await page.keyboard.press('Home');
    for (let k = 0; k < round; k++) await page.keyboard.press('ArrowLeft');
    assert(await page.$eval('#civicHandle', el => Number(el.getAttribute('aria-valuenow'))) === round, 'handle target mismatch');
    await progress(round, 3, false);
    await page.keyboard.press(round === 1 ? 'Space' : 'Enter');
    await progress(round + 1, 3, round === 2);
  }
  await shot('scene-3-complete');
  await next(4);
  await quiz(4);
  await progress(0, 2, false);
  // Scene 5: separate preview steppers and explicit commit button.
  await activate('#civicRight'); // preview target 2, not yet solved
  await progress(0, 2, false);
  await activate('#civicLeft'); // wrap back to target 0
  await activate('#civicCommit');
  await progress(1, 2, false);
  await activate('#civicLeft');
  assert(await page.$eval('#civicHandle', el => el.getAttribute('aria-valuenow')) === '1', 'stepper target mismatch');
  await progress(1, 2, false);
  await activate('#civicCommit', 'Space');
  await progress(2, 2, true);
  await shot('scene-5-complete');
  await next(6);
  await quiz(6);
  await quiz(7);
  await page.waitForFunction(() => !window.__lesson.counting && document.querySelector('#scoreBig').textContent.trim() === '320', { timeout: 15000 });
  const final = await page.evaluate(() => ({ idx: window.__lesson.state.idx, total: window.__lesson.report().total, rows: window.__lesson.report().rows, visible: !document.querySelector('#panelFinish').hidden }));
  assert(final.idx === 8 && final.total === 320 && final.visible && final.rows.every(r => r.pts === 80 && r.lv === 'strong'), `final ${JSON.stringify(final)}`);
  log(`${vp} FINISH score=320 expected=320 all 3 scenes / 8 cards / 4 quizzes complete`);
  await shot('finish');
  // Optional practice is part of the advertised experience: solve its actual random card.
  if (await page.$eval('#bonus', el => el.hidden)) await activate('#bonusToggle');
  await page.waitForSelector('[data-bonus-prompt]', { visible: true });
  const solveBonus = async () => {
    const prompt = await page.$eval('[data-bonus-prompt]', el => el.textContent);
    const answer = /הורים|יועצת/.test(prompt) ? 1 : /עוזר|מחזיר/.test(prompt) ? 2 : 0;
    const categories = ['זכות', 'חובה חוקית', 'אחריות חברתית'];
    for (let tries = 0; tries < 3 && await page.$eval('[data-bonus-guess]', el => el.textContent) !== categories[answer]; tries++) await activate('[data-bonus-next]');
    await activate('[data-bonus-check]');
    assert(await page.$eval('[data-bonus-ok]', el => !el.hidden && el.textContent.startsWith('נכון!')), 'bonus incorrect');
    assert(await page.$eval('[data-bonus-forms]', el => !el.hidden && el.textContent.includes('הסיווג המפורש')), 'bonus explanation absent');
    log(`${vp} bonus solved: ${prompt} => ${categories[answer]}`);
    return prompt;
  };
  const before = await solveBonus();
  await activate('[data-bonus-roll]');
  assert(await page.$eval('[data-bonus-prompt]', el => el.textContent) !== before, 'new bonus scenario did not change');
  await solveBonus();
  await shot('bonus-complete');
}
