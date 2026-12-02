/** Triangular-prism surface play-through: lesson state is read only; no browser run here. */
export default async function (page, { vp, shot, wait, log }) {
  const slug = 'triangular-prism-surface-grade9';
  const expect = (ok, message) => { if (!ok) throw new Error(`${slug} flow: ${message}`); };
  const pause = async (ms = 600) => wait(ms);
  const snapshot = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    nextDisabled: document.querySelector('#next').getAttribute('aria-disabled'),
    note: document.querySelector('#sceneNote').textContent.trim()
  }));
  const at = async (idx, mode) => {
    const current = await snapshot();
    expect(current.idx === idx && current.mode === mode, `expected ${idx} ${mode}, got ${current.idx} ${current.mode}`);
    return current;
  };
  const next = async () => {
    expect((await snapshot()).nextDisabled === 'false', 'visible next button is still locked');
    await page.click('#next');
    await pause();
  };
  const slider = async (id, value) => {
    const info = await page.$eval(`#${id}`, (el) => ({
      role: el.getAttribute('role'), tab: el.getAttribute('tabindex'),
      now: Number(el.getAttribute('aria-valuenow')), text: el.getAttribute('aria-valuetext'),
      hitRadius: Number(el.querySelector('circle').getAttribute('r'))
    }));
    expect(info.role === 'slider' && info.tab === '0', `${id} lacks a focusable slider role`);
    expect(info.now === value && info.text.length > 10, `${id}: expected updated ARIA value ${value}, got ${info.now}`);
    expect(info.hitRadius >= 40, `${id} hit radius is under 40 viewBox units`);
  };
  const solved = async (idx, tag) => {
    const current = await at(idx, 'scene');
    expect(current.ready && current.nextDisabled === 'false', `scene ${idx} did not unlock next`);
    expect(current.note.length > 20, `scene ${idx} has no complete mathematical feedback`);
    log(`step ${idx} ${tag}: ready=${current.ready}; ${current.note}`);
    await shot(tag);
    await next();
  };
  const quiz = async (idx, total) => {
    const before = await at(idx, 'quiz');
    expect(!before.done && before.nextDisabled === 'true', `quiz ${idx} should start unanswered`);
    const answer = await page.evaluate((i) => {
      const opts = window.__lesson.steps[i].opts;
      return { index: opts.findIndex((o) => o.c === true), count: opts.length,
        marked: opts.filter((o) => o.c === true).length };
    }, idx);
    expect(answer.count === 4 && answer.marked === 1 && answer.index >= 0, `quiz ${idx} has an invalid option set`);
    await page.click(`#opt${answer.index}`);
    await pause();
    const current = await at(idx, 'quiz');
    const feedback = await page.$eval('#fb', (el) => el.textContent.trim());
    expect(current.done && current.nextDisabled === 'false', `quiz ${idx} did not accept its live correct option`);
    expect(current.total === total, `quiz ${idx}: expected score ${total}, got ${current.total}`);
    expect(feedback.length > 20, `quiz ${idx} has no mathematical feedback`);
    log(`step ${idx} quiz: live option ${answer.index}; score=${current.total}; ${feedback}`);
    await shot(`quiz-${idx}-correct`);
    await next();
  };

  const intro = await at(0, 'intro');
  expect(intro.total === 0, 'a fresh intro must have score zero');
  log(`step 0 intro at viewport ${vp ? JSON.stringify(vp) : 'supplied by runner'}`);
  await shot('intro');
  await next();

  const first = await at(1, 'scene');
  expect(!first.ready && first.nextDisabled === 'true', 'net scene must initially be locked');
  await slider('widthHandle', 4);
  // A genuine incorrect visible keyboard check must not unlock the scene.
  await page.focus('#widthHandle');
  await page.keyboard.press('Space');
  await pause();
  const wrongWidth = await at(1, 'scene');
  expect(!wrongWidth.ready && wrongWidth.nextDisabled === 'true', 'incorrect net width unlocked next');
  expect(wrongWidth.note.includes('היקף'), 'incorrect net-width feedback lacks perimeter reasoning');
  await page.keyboard.press('ArrowRight');
  await slider('widthHandle', 5);
  expect(await page.$eval('#fitFace', (el) => Number(el.getAttribute('width'))) === 90, 'net rectangle did not really change width');
  expect(!(await snapshot()).ready, 'changing width should require explicit keyboard validation');
  await page.keyboard.press('Enter');
  await pause();
  await solved(1, 'net-fit-keyboard');
  await quiz(2, 80);

  const second = await at(3, 'scene');
  expect(!second.ready && second.nextDisabled === 'true', 'sleeve scene must initially be locked');
  await slider('unwrapHandle', 5);
  // Real visible buttons partially unfold the sleeve before keyboard completion.
  await page.click('#unwrap-plus');
  await slider('unwrapHandle', 6);
  await page.click('#unwrap-minus');
  await slider('unwrapHandle', 5);
  await page.focus('#unwrapHandle');
  await page.keyboard.press('End');
  await slider('unwrapHandle', 30);
  const sleeveWidths = await page.evaluate(() => [0, 1, 2].map((i) => Number(document.querySelector(`#sleeve${i}`).getAttribute('width'))));
  expect(sleeveWidths.join(',') === '40,96,104', `sleeve not fully unfolded: ${sleeveWidths}`);
  expect(!(await snapshot()).ready, 'unfolding alone should require explicit validation');
  await page.keyboard.press('Space');
  await pause();
  await solved(3, 'lateral-sleeve-buttons-keyboard');
  await quiz(4, 160);

  const third = await at(5, 'scene');
  expect(!third.ready && third.nextDisabled === 'true', 'surface budget must initially be locked');
  await slider('surfaceHandle', 2);
  // Visible plus/minus and check buttons solve the inverse surface-area model.
  await page.click('#surface-plus');
  await slider('surfaceHandle', 3);
  await page.click('#surface-minus');
  await slider('surfaceHandle', 2);
  for (let i = 0; i < 3; i += 1) await page.click('#surface-plus');
  await slider('surfaceHandle', 5);
  expect(await page.$eval('#lateralBudget', (el) => Number(el.getAttribute('width'))) === 153, 'surface-area budget did not change with height');
  expect((await snapshot()).note.includes('היעד'), 'height 5 did not reach the target surface-area feedback');
  expect(!(await snapshot()).ready, 'height alone should require explicit button validation');
  await page.click('#surface-check');
  await pause();
  await solved(5, 'surface-budget-visible-buttons');
  await quiz(6, 240);
  await quiz(7, 320);

  const finish = await at(8, 'finish');
  const final = await page.evaluate(() => ({
    total: window.__lesson.report().total,
    maximum: window.__lesson.maxScore(),
    formula: document.querySelector('#finalEq').textContent.trim()
  }));
  expect(finish.total === 320 && final.total === 320 && final.maximum === 320, `expected finish 320/320, got ${final.total}/${final.maximum}`);
  expect(final.formula.includes('2B') && final.formula.includes('P'), 'finish lacks the total-surface formula');
  // This delay concerns only the engine's display animation, never scene unlocking.
  await pause(1800);
  const displayed = await page.$eval('#scoreBig', (el) => Number(el.textContent));
  expect(displayed === 320, `finish display is ${displayed}, not 320`);
  log(`step 8 finish: ${final.total}/${final.maximum}; displayed ${displayed}; ${final.formula}`);
  await shot('finish-320');
}
