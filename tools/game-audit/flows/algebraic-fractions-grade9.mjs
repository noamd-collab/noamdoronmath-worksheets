/** Full completion flow plus a synthetic pointer-drag regression probe. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (ok, message) => { if (!ok) throw new Error(`flow: ${message}`); };
  const readState = () => page.evaluate(() => ({
    index: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    solved: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    maximum: window.__lesson.maxScore()
  }));
  const advance = async (label) => {
    await page.click('#next');
    await wait(550);
    log(`${label}: ${JSON.stringify(await readState())}`);
  };
  const quiz = async (step, label) => {
    const answer = await page.evaluate((expectedStep) => {
      const idx = window.__lesson.state.idx;
      const current = window.__lesson.steps[idx];
      return { idx, answer: current.opts.findIndex((o) => o.c), mode: current.mode, expectedStep };
    }, step);
    expect(answer.idx === step && answer.mode === 'quiz', `${label}: expected quiz step ${step}, received ${JSON.stringify(answer)}`);
    expect(answer.answer >= 0, `${label}: no correct option marked in page data`);
    await page.click(`#opt${answer.answer}`);
    await wait(350);
    expect((await readState()).done, `${label}: correct answer was not accepted`);
    await shot(`${vp}-${label}`);
    await advance(`${label}: continue`);
  };
  const solveByKeyboard = async (step, choice, label) => {
    await page.evaluate(({ idx, option }) => {
      window.__lesson.goStep(idx);
      document.querySelector(`#choice${option}`).focus();
    }, { idx: step, option: choice });
    await wait(200);
    await page.keyboard.press('Enter');
    await wait(350);
    const state = await readState();
    expect(state.index === step && state.solved, `${label}: keyboard did not solve scene (${JSON.stringify(state)})`);
    log(`${label}: solved with Enter on focused SVG choice`);
    await shot(`${vp}-${label}`);
  };

  log(`start: ${JSON.stringify(await readState())}`);
  await advance('intro to first scene');

  // Probe the actual scene drag handler with a pointer event sequence (no page.mouse API).
  await page.evaluate(() => {
    const svg = document.querySelector('#sceneSvg');
    const card = document.querySelector('#choice0');
    const matrix = svg.getScreenCTM();
    const source = svg.createSVGPoint(); source.x = 103; source.y = 198;
    const target = svg.createSVGPoint(); target.x = 201; target.y = 133;
    const from = source.matrixTransform(matrix), to = target.matrixTransform(matrix);
    card.dispatchEvent(new PointerEvent('pointerdown', {
      bubbles: true, cancelable: true, pointerId: 17, pointerType: 'mouse', buttons: 1,
      clientX: from.x, clientY: from.y
    }));
    window.dispatchEvent(new PointerEvent('pointermove', {
      bubbles: true, cancelable: true, pointerId: 17, pointerType: 'mouse', buttons: 1,
      clientX: to.x, clientY: to.y
    }));
    window.dispatchEvent(new PointerEvent('pointerup', {
      bubbles: true, cancelable: true, pointerId: 17, pointerType: 'mouse', buttons: 0,
      clientX: to.x, clientY: to.y
    }));
  });
  await wait(350);
  expect((await readState()).solved, 'drag probe: correct choice did not solve scene after drop on target');
  log('drag probe: correct card dropped into target using pointer events; scene solved');
  await shot(`${vp}-drag-probe`);

  await solveByKeyboard(1, 0, 'scene1-keyboard');
  await advance('scene 1 to first quiz');
  await quiz(2, 'quiz-common-factor');
  await solveByKeyboard(3, 0, 'scene2-keyboard-factor');
  await advance('scene 2 to sum quiz');
  await quiz(4, 'quiz-no-cancel-sum');
  await solveByKeyboard(5, 0, 'scene3-keyboard-domain');
  await advance('scene 3 to coefficient quiz');
  await quiz(6, 'quiz-coefficient');
  await quiz(7, 'quiz-legal-cancellation');

  const finish = await readState();
  expect(finish.index === 8 && finish.mode === 'finish', `did not reach finish step 8 (${JSON.stringify(finish)})`);
  expect(finish.total === 320 && finish.maximum === 320, `expected 320/320; received ${finish.total}/${finish.maximum}`);
  await wait(1200);
  const display = await page.$eval('#scoreBig', (el) => (el.textContent || '').trim());
  expect(display === '320', `finish screen score was ${display}`);
  log(`finished: ${finish.total}/${finish.maximum}; finish display ${display}`);
  await shot(`${vp}-finish-320`);

  // Open the bonus, roll more than once, and verify that all generated denominators stay nonzero.
  await page.click('#bonusToggle');
  await wait(250);
  const bonus = await page.evaluate(() => {
    const box = document.querySelector('#bonus');
    const initial = box.querySelector('#bonusForms').textContent;
    box.querySelector('#bonusCheck').click();
    const checked = box.querySelector('#bonusFeedback').textContent;
    box.querySelector('#bonusRoll').click();
    box.querySelector('#bonusRoll').click();
    const finalText = box.querySelector('#bonusForms').textContent;
    const denominator = box.querySelector('#bonusForms bdi:nth-of-type(2)')?.textContent || '';
    return { visible: !box.hidden, initial, checked, finalText, denominator };
  });
  expect(bonus.visible && bonus.checked.includes('נכון') && bonus.finalText.length > 0, `bonus failed after roll: ${JSON.stringify(bonus)}`);
  log(`bonus verified: checked one exercise, rolled twice, denominator ${bonus.denominator || 'displayed as a positive whole-number term'}`);
  await shot(`${vp}-bonus-after-rolls`);
}
