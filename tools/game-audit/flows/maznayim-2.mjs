/** No-pointer play-through of "מאזניים 2 — משוואה בשני שלבים": clicks on buttons and key presses only. */
export default async function (page, { vp, shot, wait, log }) {
  const read = (sel) => page.$eval(sel, (el) => (el.textContent || '').trim()).catch(() => null);
  const attr = (sel, a) => page.$eval(sel, (el, n) => el.getAttribute(n), a).catch(() => null);
  const state = () => page.evaluate(() => {
    const s = window.__lesson && window.__lesson.state;
    return s ? { idx: s.idx, ready: !!s.sceneReady, done: !!s.done } : null;
  });
  const click = async (sel, times = 1) => {
    for (let i = 0; i < times; i += 1) { await page.click(sel); await wait(250); }
    await wait(700);
  };
  const press = async (key, times = 1) => {
    for (let i = 0; i < times; i += 1) { await page.keyboard.press(key); await wait(200); }
    await wait(700);
  };
  const focus = (sel) => page.evaluate((s) => document.querySelector(s).focus(), sel);
  const expect = (ok, message) => { if (!ok) throw new Error('flow: ' + message); };
  const noteText = () => read('#sceneNote');

  log(`${vp} start: ${await read('h1')}`);
  await click('#next');

  // ---- scene 1: 3x + 4 = 19 -> x = 5 (try dividing early, then use SVG handle keys + stepper) ----
  await click('#divBtn');
  const earlyDiv1 = await noteText();
  log(`scene1 early divide note: ${earlyDiv1}`);
  expect(/חילוק|יחידות/.test(earlyDiv1 || ''), 'no specific note for early divide in scene 1');

  await focus('#hLu');
  const luBefore = await attr('#hLu', 'aria-valuenow');
  await press('ArrowLeft', 2);
  log(`scene1 hLu ${luBefore} -> ${await attr('#hLu', 'aria-valuenow')}: ${await noteText()}`);
  await click('#s1Minus', 2);
  await click('#divBtn');
  await click('#chkBtn');
  let st = await state();
  log(`scene1 solved: ${JSON.stringify(st)}`);
  expect(st && st.ready, 'scene 1 not solved');
  await shot('scene1');
  await click('#next');

  // ---- quiz 1: 2x + 3 = 11 -> x = 4 ----
  await click('#opt' + await page.evaluate(() => { const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex((o) => o.c); }));
  await click('#next');

  // ---- scene 2 (step 3): 5x + 2 = 2x + 11 -> x = 3 (use SVG bag & unit handles with arrow keys) ----
  await click('#divBtn3');
  const earlyDiv3 = await noteText();
  log(`scene2 early divide note: ${earlyDiv3}`);
  expect(/בשני האגפים|2x/.test(earlyDiv3 || ''), 'no specific note for early divide in scene 2');

  await focus('#hLb');
  await press('ArrowLeft', 1);
  await focus('#hRb');
  await press('ArrowDown', 1);
  log(`scene2 after removing 2x via keyboard handles: ${await noteText()}`);

  await focus('#hRu');
  await press('ArrowLeft', 2);
  log(`scene2 after removing 2 units via keyboard handle: ${await noteText()}`);

  await click('#divBtn3');
  await click('#chkBtn3');
  st = await state();
  log(`scene2 solved: ${JSON.stringify(st)}`);
  expect(st && st.ready, 'scene 2 not solved');
  await shot('scene2');
  await click('#next');

  // ---- quiz 2: 5x + 2 = 2x + 11 -> x = 3 ----
  await click('#opt' + await page.evaluate(() => { const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex((o) => o.c); }));
  await click('#next');

  // ---- scene 3 (step 5): special cases (3 cards: one, none, all) ----
  await click('#vOne');
  const beforeSimp = await noteText();
  log(`scene3 verdict before simplify: ${beforeSimp}`);
  expect(/קודם הורד/.test(beforeSimp || ''), 'no guard note before simplifying card 1');

  await click('#cSimp');
  await click('#vOne');
  await click('#cNext');

  await click('#cSimp');
  await click('#vAll');
  const wrongCard2 = await noteText();
  log(`scene3 wrong verdict on card 2: ${wrongCard2}`);
  expect(/שקרית/.test(wrongCard2 || ''), 'no specific wrong note on card 2');
  await click('#vNone');
  await click('#cNext');

  await click('#cSimp');
  await click('#vAll');
  st = await state();
  log(`scene3 solved: ${JSON.stringify(st)}`);
  expect(st && st.ready, 'scene 3 not solved');
  await shot('scene3');
  await click('#next');

  // ---- quiz 3 (4x + 7 = 4x + 2 -> אין פתרון) and quiz 4 (4x + 6 = x + 24 -> 6) ----
  await click('#opt' + await page.evaluate(() => { const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex((o) => o.c); }));
  await click('#next');
  await click('#opt' + await page.evaluate(() => { const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex((o) => o.c); }));
  await click('#next');

  const total = await page.evaluate(() => (window.__lesson ? window.__lesson.report().total : null));
  st = await state();
  log(`finished ${JSON.stringify(st)}, total ${total}`);
  expect(total === 320, `total is ${total}, not 320`);
}
