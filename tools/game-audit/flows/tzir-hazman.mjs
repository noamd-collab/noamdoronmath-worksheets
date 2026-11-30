/** Zero-pointer flow: buttons and keyboard only, with misconception probes. */
export default async function (page, { vp, shot = async () => {}, wait, log }) {
  const expect = (ok, text) => { if (!ok) throw new Error('tzir flow: ' + text); };
  const click = async (selector, count = 1) => { for (let i = 0; i < count; i++) { await page.click(selector); await wait(700); } };
  const press = async (key, count = 1) => { for (let i = 0; i < count; i++) { await page.keyboard.press(key); await wait(700); } };
  const focus = async (selector) => page.evaluate((sel) => document.querySelector(sel).focus(), selector);
  const note = async () => page.$eval('#sceneNote', (el) => el.textContent);
  const ready = async (step) => {
    const result = await page.evaluate(() => ({ idx: window.__lesson.state.idx, ready: window.__lesson.state.sceneReady, done: window.__lesson.state.done }));
    log(`${vp} step ${step}: sceneReady=${result.ready} done=${result.done}`);
    expect(result.idx === step && (result.ready || result.done), 'step ' + step + ' incomplete');
    await shot('flow-' + step);
  };
  log(`${vp} step 0 intro`);
  await click('#next');
  // Entire order scene is keyboard-only. Original deck: Apollo, Sputnik, Gagarin.
  await focus('#orderHandle'); await press('Enter');
  expect((await note()).includes('מוקדם מדי'), 'order misconception note missing');
  await press('ArrowRight'); await press('Enter');
  await press('ArrowLeft'); await press('Space');
  await press('Enter'); await ready(1); await click('#next');
  await click('#opt1'); await ready(2); await click('#next');
  await click('#timeCommit');
  expect((await note()).includes('ספוטניק'), 'time misconception note missing');
  await click('#timeMore', 2); await click('#timeCommit'); await ready(3); await click('#next');
  await click('#opt2'); await ready(4); await click('#next');
  // Check classic endpoint-count error (seven marks vs six gaps), then repair.
  await focus('#spanHandle'); await press('ArrowRight', 5); await press('Enter');
  expect((await note()).includes('שבעה סימונים'), 'span misconception note missing');
  await press('ArrowLeft'); await press('Space'); await ready(5); await click('#next');
  await click('#opt0'); await ready(6); await click('#next');
  await click('#opt3'); await ready(7); await click('#next'); await wait(1600);
  const final = await page.evaluate(() => ({ step: window.__lesson.state.idx, total: window.__lesson.report().total }));
  log(`${vp} step ${final.step} finish total ${final.total}`);
  expect(final.step === 8 && final.total === 320, 'finish score is not 320');
  await shot('flow-finish');
  // Explicitly open and verify randomized bonus; works while frames are held too.
  if (await page.$eval('#bonus', (el) => el.hidden)) await click('#bonusToggle');
  await click('[data-bonus-check]');
  expect(await page.$eval('[data-bonus-ok]', (el) => !el.hidden), 'bonus feedback invisible');
  await shot('flow-bonus');
  // The shared engine opens the bonus at 5.2 seconds and returns the mascot home
  // seven seconds later. Wait for that native transient before frozen diffing.
  await wait(11000);
}
