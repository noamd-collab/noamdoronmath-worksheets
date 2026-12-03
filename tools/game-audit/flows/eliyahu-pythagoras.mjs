// Legacy lesson: 20 exploration + 3*80 quizzes + 40 numeric = 300.
// No engine helpers: this lesson has neither sceneReady nor an exposed steps array.
export const auditMeta = {
  expectedScore: 300,
  readySelector: '#next',
  scoreSelector: '#scoreTotal',
  finalSelector: '#panelFinish',
  localPath: 'src/games/eliyahu-pythagoras.html',
};

export async function verifyFinal(page) {
  return page.evaluate(() => {
    const L = window.__lesson, s = L.state;
    const panel = document.querySelector('#panelFinish');
    const report = L.report();
    return {
      score: report.total, expectedScore: 300,
      complete: s.idx === 8 && !panel.hidden && panel.getBoundingClientRect().height > 0
        && s.dragged === false && s.proofSeen && s.checkDone && s.triplesSeen === false
        && [1, 2, 3, 5, 6].every(i => s.res[i])
        && report.rows.every(r => r.lv === 'strong')
        && Number(document.querySelector('#scoreBig').textContent) === 300,
      index: s.idx, visibleScore: Number(document.querySelector('#scoreBig').textContent),
      rows: report.rows.map(r => ({i: r.i, pts: r.pts, level: r.lv})),
    };
  });
}

export default async function (page, {vp, shot, wait, log}) {
  const assert = (ok, message) => { if (!ok) throw Error(`eliyahu-pythagoras(${vp}): ${message}`); };
  const state = () => page.evaluate(() => {
    const L = window.__lesson, s = L.state;
    return {idx:s.idx, a:s.a, b:s.b, dragged:s.dragged, done:s.done,
      proofSeen:s.proofSeen, pBeat:s.pBeat, proofBusy:s.proofBusy,
      checkDone:s.checkDone, triplesSeen:s.triplesSeen, tBeat:s.tBeat,
      total:L.report().total, res:s.res, mg:s.mg, ng:s.ng};
  });
  const until = (predicate, description, timeout = 60000) => page.waitForFunction(predicate, {timeout, polling:100})
    .catch(e => { throw Error(`${description}: ${e.message}`); });
  const activate = async (selector) => {
    await page.waitForSelector(selector, {visible:true, timeout:10000});
    const ok = await page.$eval(selector, el => el.tagName === 'BUTTON' && !el.disabled && el.getAttribute('aria-disabled') !== 'true');
    assert(ok, `control is not enabled: ${selector}`);
    await page.focus(selector);
    await page.keyboard.press('Enter');
    await wait(100);
  };
  const scene = async (idx, name, predicate) => {
    const s = await state(); assert(s.idx === idx, `${name}: wrong index ${s.idx}`);
    assert(predicate(s), `${name}: readiness assertion failed ${JSON.stringify(s)}`);
    assert(await page.$eval('#next', e => e.getAttribute('aria-disabled') === 'false'), `${name}: next remains locked`);
    log(`${name}: ${JSON.stringify(s)}`); await shot(`${idx}-${name}`);
  };
  const next = async idx => {
    await activate('#next');
    await page.waitForFunction(i => window.__lesson.state.idx === i, {timeout:10000}, idx);
  };
  const quiz = async idx => {
    assert((await state()).idx === idx, `quiz ${idx} wrong index`);
    // All three legacy source answer keys are original option zero; visible order shuffles.
    await activate('#opt0');
    await until(() => window.__lesson.state.done, `quiz ${idx} completion`);
    await scene(idx, `quiz-${idx}`, s => s.done && s.res[idx]?.pts === 80 && s.res[idx]?.tries === 1 && s.res[idx]?.hints === 0);
    await next(idx + 1);
  };

  log(`start ${vp}: native expected score=300, keyboard-only controls`);
  await scene(0, 'intro', s => s.total === 0);
  await next(1);
  // Exercise both the on-screen native stepper and the SVG keyboard route, restore 3,4.
  await activate('#tAup');
  await until(() => window.__lesson.state.a === 4 && window.__lesson.state.dragged, 'explore button changes a');
  await page.$eval('#hA', el => el.focus()); await page.keyboard.press('ArrowLeft');
  await until(() => window.__lesson.state.a === 3, 'explore keyboard restores a');
  await scene(1, 'explore', s => s.a === 3 && s.b === 4 && s.dragged && s.res[1]?.pts === 20);
  await next(2); await quiz(2); await quiz(3);

  // Beat one auto-starts after entry; every subsequent beat uses the visible button.
  await until(() => window.__lesson.state.pBeat >= 1 && !window.__lesson.state.proofBusy, 'proof initial beat');
  for (let beat = 2; beat <= 5; beat++) {
    await activate('#proofToggleBtn');
    await page.waitForFunction(n => window.__lesson.state.pBeat === n && !window.__lesson.state.proofBusy, {timeout:60000,polling:100}, beat);
    log(`proof beat ${beat} complete`); await shot(`4-proof-beat-${beat}`);
  }
  await scene(4, 'proof', s => s.proofSeen && s.pBeat === 5 && !s.proofBusy);
  await next(5); await quiz(5);

  await activate('#kAup');
  assert((await state()).a === 4, 'numeric plus control did not change a');
  await activate('#kAdn');
  assert((await state()).a === 3, 'numeric minus control did not restore a');
  await activate('#checkBtn');
  await until(() => window.__lesson.state.checkDone, 'numeric successful tile pour');
  await scene(6, 'numeric', s => s.a === 3 && s.b === 4 && s.checkDone && s.res[6]?.pts === 40 && s.total === 300);
  await next(7);
  await until(() => window.__lesson.state.tBeat === 1 && !window.__lesson._tpRunning, 'triples 3,4,5 animation');
  log('triples 3,4,5 demonstrated'); await shot('7-triples-valid');
  await activate('#tpReplay');
  await until(() => window.__lesson.state.tBeat === 2 && !window.__lesson._tpRunning, 'triples 2,3,4 animation');
  log('triples 2,3,4 demonstrated'); await shot('7-triples-invalid');
  await activate('#tpReplay');
  await scene(7, 'triples', s => s.triplesSeen && s.tBeat === 3);
  await next(8);
  await until(() => document.querySelector('#scoreBig').textContent === '300', 'final score animation');
  await scene(8, 'finish', s => s.total === 300 && Object.keys(s.res).length === 5);

  // Exercise the optional machine without resetting the completed report.
  const machineHidden = await page.$eval('#machine', el => el.hidden);
  if (machineHidden) await activate('#machToggle');
  await activate('#mUp'); await activate('#nUp');
  let s = await state(); assert(s.mg === 3 && s.ng === 2, 'machine steppers expected m=3,n=2');
  assert((await page.$eval('#tripleChip', e => e.textContent)).replace(/\s/g,'') === '(5,12,13)', 'machine triple must be 5,12,13');
  await activate('#nDn'); await activate('#mDn');
  s = await state(); assert(s.mg === 2 && s.ng === 1, 'machine reverse steppers');
  await activate('#diceBtn');
  const machine = await page.evaluate(() => {
    const {mg:m,ng:n} = window.__lesson.state;
    const a=m*m-n*n,b=2*m*n,c=m*m+n*n;
    return {m,n,a,b,c,chip:document.querySelector('#tripleChip').textContent.replace(/\s/g,'')};
  });
  assert(machine.m > machine.n && machine.n >= 1 && machine.a**2 + machine.b**2 === machine.c**2
    && machine.chip === `(${machine.a},${machine.b},${machine.c})`, 'random machine native output mismatch');
  log(`bonus machine verified ${JSON.stringify(machine)}`); await shot('8-bonus-machine');
  if (!(await page.$eval('#machine', el => el.hidden))) await activate('#machToggle');
  await page.focus('#title'); // Return report to top without pointer or state mutation.
  await page.$eval('#panelFinish', el => el.scrollIntoView({block:'start'}));
  const final = await verifyFinal(page);
  assert(final.complete && final.score === 300, `incomplete final ${JSON.stringify(final)}`);
  log(`FINAL ${JSON.stringify(final)}`); await shot('final');
}
