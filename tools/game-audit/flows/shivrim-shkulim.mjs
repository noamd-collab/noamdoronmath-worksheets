// Full zero-pointer path: chocolate cuts, aligned bars, reduction, four quizzes.
export default async function (page, { vp, shot, log }) {
  const assert = (ok, msg) => { if (!ok) throw new Error(`shivrim-shkulim(${vp}): ${msg}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson, s = L.state;
    return { idx: s.idx, mode: L.steps[s.idx].mode, ready: s.sceneReady, done: s.done, busy: s.busy,
      score: L.report().total, caption: document.querySelector('#sceneCap').textContent.trim() };
  });
  const press = async (selector) => {
    await page.waitForSelector(selector, { visible: true, timeout: 10000 });
    assert(await page.$eval(selector, e => !e.disabled), `${selector} disabled`);
    await page.focus(selector);
    await page.keyboard.press('Enter');
  };
  const sceneButton = async (label) => {
    const buttons = await page.$$('#sceneRow button');
    for (const b of buttons) {
      const match = await b.evaluate((e, text) => e.textContent.includes(text), label);
      if (match) {
        assert(await b.evaluate(e => !e.disabled), `${label} disabled`);
        await b.focus();
        await page.keyboard.press('Enter');
        return;
      }
    }
    throw new Error(`Scene control not found: ${label}`);
  };
  const step = async (idx) => {
    await page.waitForFunction(i => window.__lesson.state.idx === i, { timeout: 10000 }, idx);
    const s = await state();
    assert(s.idx === idx, `expected step ${idx}`);
    log(`step ${idx} ${s.mode}: ${JSON.stringify(s)}`);
    return s;
  };
  const next = async (idx) => {
    const s = await state();
    assert(s.mode !== 'scene' || s.ready, `scene ${s.idx} not ready`);
    assert(s.mode !== 'quiz' || s.done, `quiz ${s.idx} incomplete`);
    await press('#next');
    await step(idx);
  };
  const ready = async (idx) => {
    await page.waitForFunction(i => window.__lesson.state.idx === i && window.__lesson.state.sceneReady && !window.__lesson.state.busy,
      { timeout: 10000 }, idx);
    log(`scene ${idx} solved through native controls: ${JSON.stringify(await state())}`);
    await shot(`scene-${idx}-solved`);
  };
  const quiz = async (idx) => {
    const s = await step(idx);
    assert(!s.done, `quiz ${idx} unexpectedly completed`);
    const k = await page.evaluate(() => {
      const L = window.__lesson;
      return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    assert(k >= 0, `quiz ${idx} has no correct answer`);
    await press(`#opt${k}`);
    await page.waitForFunction(() => window.__lesson.state.done, { timeout: 10000 });
    const record = await page.evaluate(i => window.__lesson.state.res[i], idx);
    assert(record.tries === 1 && record.hints === 0 && record.pts === 80, `quiz ${idx}: ${JSON.stringify(record)}`);
    log(`quiz ${idx} passed with Enter: ${JSON.stringify(record)}`);
  };

  assert((await step(0)).mode === 'intro', 'must start at genuine intro');
  await next(1);
  assert(!(await state()).ready, 'chocolate initially solved');
  for (const parts of [4, 8]) {
    await sceneButton('חתוך כל חתיכה');
    await page.waitForFunction(() => !window.__lesson.state.busy, { timeout: 10000 });
    const s = await state();
    assert(s.caption.includes(String(parts / 2)) && s.caption.includes(String(parts)), `cut ${parts}: ${s.caption}`);
    assert(!!s.ready === (parts === 8), `cut ${parts} readiness incorrect`);
    log(`cut to ${parts} pieces: ${s.caption}`);
  }
  await ready(1);
  await next(2);
  await quiz(2);
  await next(3);
  assert(!(await state()).ready, 'bars initially solved');
  assert(await page.$eval('#bn', e => e.textContent === '2'), 'initial bar numerator not 2');
  for (let n = 3; n <= 6; n++) {
    await sceneButton('עוד חתיכה');
    assert(await page.$eval('#bn', (e, expected) => Number(e.textContent) === expected, n), `bar numerator expected ${n}`);
    assert(!!(await state()).ready === (n === 6), `bar ${n} readiness incorrect`);
  }
  await ready(3);
  await next(4);
  await quiz(4);
  await next(5);
  assert(!(await state()).ready, 'reduction initially solved');
  for (const [divisor, n, d] of [[2, 12, 18], [2, 6, 9], [3, 2, 3]]) {
    await sceneButton(`חלק ב־${divisor}`);
    const s = await state();
    assert(s.caption.includes(String(n)) && s.caption.includes(String(d)), `reduction expected ${n}/${d}: ${s.caption}`);
    assert(!!s.ready === (n === 2), `reduction ${n}/${d} readiness incorrect`);
    log(`divided by ${divisor}: ${s.caption}`);
  }
  await ready(5);
  await next(6);
  await quiz(6);
  await next(7);
  await quiz(7);
  await next(8);
  const s = await state();
  assert(s.mode === 'finish' && s.score === 320, `finish ${JSON.stringify(s)}`);
  await page.waitForFunction(() => document.querySelector('#scoreBig').textContent.trim() === '320', { timeout: 15000 });
  await page.focus('#next');
  await shot('final-320');
  log(`PASS finish reached, score ${s.score}/320, all 3 scenes and all 4 quizzes via native Enter; no pointer, state writes, or step jumps`);
}
