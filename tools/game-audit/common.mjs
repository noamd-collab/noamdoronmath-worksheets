// Shared zero-pointer helpers for batch-3 flows: clicks, key presses and quiz answers only.
export function tools(page, wait, vp, shot, log) {
  const expect = (ok, message) => { if (!ok) throw new Error(`flow(${vp}): ${message}`); };
  const state = () => page.evaluate(() => {
    const s = window.__lesson && window.__lesson.state;
    return s ? { idx: s.idx, ready: !!s.sceneReady, done: !!s.done } : null;
  });
  const note = () => page.$eval('#sceneNote', (el) => el.textContent).catch(() => '');
  const click = async (sel, times = 1) => {
    for (let i = 0; i < times; i += 1) { await page.click(sel); await wait(90); }
    await wait(400);
  };
  const press = async (key, times = 1) => {
    for (let i = 0; i < times; i += 1) { await page.keyboard.press(key); await wait(50); }
    await wait(400);
  };
  const focus = (sel) => page.evaluate((s) => document.querySelector(s).focus(), sel);
  const text = (sel) => page.$eval(sel, (el) => el.textContent.trim()).catch(() => '');
  const solved = async (name) => {
    const s = await state();
    log(`${name} ${JSON.stringify(s)}`);
    expect(s.ready, `${name} not solved: ${await note()}`);
    await shot(name);
    await click('#next');
  };
  const quiz = async (name) => {
    const k = await page.evaluate(() => {
      const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex((o) => o.c);
    });
    await click(`#opt${k}`);
    const s = await state();
    expect(s.done, `${name} not solved`);
    log(`${name} opt${k} ok`);
    await click('#next');
  };
  const start = async () => { log(`start vp=${vp}`); await click('#next'); };
  const finish = async () => {
    const total = await page.evaluate(() => window.__lesson.report().total);
    const s = await state();
    log(`finished idx=${s.idx}, total ${total}`);
    expect(total === 320, `total was ${total}, expected 320`);
  };
  return { expect, state, note, click, press, focus, text, solved, quiz, start, finish };
}
