/** Parent-run browser flow. Reads __lesson; never writes lesson state or drawing DOM. */
export default async function (page, { vp, shot, wait, log }) {
  const slug = 'composite-polygons-area-grade9';
  const expect = (ok, message) => { if (!ok) throw new Error(`${slug} flow: ${message}`); };
  const snapshot = () => page.evaluate(() => ({
    index: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    max: window.__lesson.maxScore(),
    nextDisabled: document.querySelector('#next').getAttribute('aria-disabled')
  }));
  const settle = async (predicate, message) => {
    for (let attempt = 0; attempt < 35; attempt += 1) {
      if (await predicate()) return;
      await wait(100);
    }
    throw new Error(`${slug} flow: ${message}`);
  };
  const assertStep = async (index, mode) => {
    const state = await snapshot();
    expect(state.index === index && state.mode === mode, `expected ${mode} ${index}, got ${state.mode} ${state.index}`);
    return state;
  };
  const next = async (index, mode) => {
    expect((await snapshot()).nextDisabled === 'false', 'next is not unlocked');
    await page.click('#next');
    await settle(async () => (await snapshot()).index === index, `did not reach step ${index}`);
    await assertStep(index, mode);
  };
  const assertSceneStart = async (index, id, prefix, start) => {
    const state = await assertStep(index, 'scene');
    expect(!state.ready && state.nextDisabled === 'true', `scene ${index} must start locked`);
    const access = await page.$eval('#' + id, (node) => ({
      role: node.getAttribute('role'), tab: node.getAttribute('tabindex'),
      now: Number(node.getAttribute('aria-valuenow')), label: node.getAttribute('aria-label'),
      text: node.getAttribute('aria-valuetext'), radius: Number(node.querySelector('circle').getAttribute('r'))
    }));
    expect(access.role === 'slider' && access.tab === '0' && access.now === start, `scene ${index} handle semantics/start incorrect`);
    expect(access.label && access.text && access.radius >= 40, `scene ${index} handle accessible name/value/hit area missing`);
    for (const suffix of ['Minus', 'Plus', 'Check']) {
      const target = await page.$eval('#' + prefix + suffix, (node) => {
        const rect = node.getBoundingClientRect();
        return { width: rect.width, height: rect.height, label: node.getAttribute('aria-label'), disabled: node.disabled };
      });
      expect(target.width >= 44 && target.height >= 44 && target.label && !target.disabled, `scene ${index} ${suffix} is not a named 44px control`);
    }
    // Invalid scene confirmations are real actions and must not open next.
    await page.click('#' + prefix + 'Check');
    expect(!(await snapshot()).ready, `scene ${index} accepted its initial wrong geometry`);
    expect((await snapshot()).nextDisabled === 'true', `scene ${index} unlocked after invalid confirmation`);
    const note = await page.$eval('#sceneNote', (node) => node.textContent.trim());
    expect(note.length > 20, `scene ${index} lacks a meaningful failure explanation`);
    log(`scene ${index} initial geometry rejected: ${note}`);
  };
  const assertSolved = async (index, id, target) => {
    await settle(async () => (await snapshot()).ready, `scene ${index} did not solve`);
    const state = await assertStep(index, 'scene');
    expect(state.nextDisabled === 'false', `scene ${index} next remained locked`);
    const value = await page.$eval('#' + id, (node) => ({ now: Number(node.getAttribute('aria-valuenow')), text: node.getAttribute('aria-valuetext') }));
    expect(value.now === target && value.text, `scene ${index} ARIA did not update to ${target}`);
    const note = await page.$eval('#sceneNote', (node) => node.textContent.trim());
    log(`scene ${index} solved, ARIA=${value.text}; ${note}`);
    await shot(`scene-${index}-solved`);
  };
  const quiz = async (index, expectedScore, nextIndex, nextMode) => {
    const before = await assertStep(index, 'quiz');
    expect(!before.done && before.nextDisabled === 'true', `quiz ${index} must start locked`);
    const answer = await page.evaluate((i) => {
      const question = window.__lesson.steps[i];
      return { correct: question.opts.findIndex((option) => option.c), count: question.opts.length,
        correctCount: question.opts.filter((option) => option.c).length,
        hints: question.hints.length, allFeedback: question.opts.every((option) => Boolean(option.f)) };
    }, index);
    expect(answer.count === 4 && answer.correctCount === 1 && answer.hints === 2 && answer.allFeedback, `quiz ${index} authoring contract incomplete`);
    expect(answer.correct >= 0, `quiz ${index} has no correct answer`);
    // Engine IDs preserve original option indices even when visual order is shuffled.
    await page.click('#opt' + answer.correct);
    await settle(async () => (await snapshot()).done, `quiz ${index} correct option rejected`);
    const after = await snapshot();
    expect(after.total === expectedScore && after.nextDisabled === 'false', `quiz ${index} score ${after.total}, expected ${expectedScore}`);
    const feedback = await page.$eval('#fb', (node) => node.textContent.trim());
    expect(feedback.length > 20, `quiz ${index} correct feedback missing`);
    log(`quiz ${index}: live option ${answer.correct}; ${after.total}/320; ${feedback}`);
    await shot(`quiz-${index}-correct`);
    await next(nextIndex, nextMode);
  };

  const intro = await assertStep(0, 'intro');
  expect(intro.total === 0 && intro.max === 320, 'initial score/max incorrect');
  const title = await page.evaluate(() => window.__lesson.steps[0].tA);
  expect(title === 'שטחים של מצולעים מורכבים עם אליהו', 'wrong dedicated topic title');
  log(`intro: ${title}; viewport ${JSON.stringify(vp)}`);
  await shot('intro');
  await next(1, 'scene');

  await assertSceneStart(1, 'hallHandle', 'hall', 2);
  await page.focus('#hallHandle');
  expect(await page.evaluate(() => document.activeElement.id === 'hallHandle'), 'hall handle did not receive keyboard focus');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  expect(await page.$eval('#hallHandle', (node) => Number(node.getAttribute('aria-valuenow'))) === 4, 'hall arrow keys did not place seam at 4');
  expect(!(await snapshot()).ready, 'hall solved before explicit confirmation');
  await page.keyboard.press('Enter');
  await assertSolved(1, 'hallHandle', 4);
  await next(2, 'quiz');
  await quiz(2, 80, 3, 'scene');

  await assertSceneStart(3, 'courtHandle', 'court', 5);
  await page.click('#courtMinus');
  await page.click('#courtMinus');
  expect(await page.$eval('#courtHandle', (node) => Number(node.getAttribute('aria-valuenow'))) === 3, 'court visible buttons did not set height 3');
  expect(!(await snapshot()).ready, 'court solved before explicit confirmation');
  const courtCaption = await page.$eval('#sceneCap', (node) => node.textContent);
  expect(courtCaption.includes('96 − 6 = 90'), 'court live calculation is not 96 minus 6 equals 90');
  await page.focus('#courtCheck');
  await page.keyboard.press('Space');
  await assertSolved(3, 'courtHandle', 3);
  await next(4, 'quiz');
  await quiz(4, 160, 5, 'scene');

  await assertSceneStart(5, 'hexHandle', 'hex', 5);
  await page.focus('#hexHandle');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  expect(await page.$eval('#hexHandle', (node) => Number(node.getAttribute('aria-valuenow'))) === 7, 'hex keyboard did not set envelope height 7');
  expect(!(await snapshot()).ready, 'hex solved before explicit completion');
  await page.keyboard.press('Space');
  await assertSolved(5, 'hexHandle', 7);
  expect(await page.$eval('#hexMissing', (node) => node.getAttribute('visibility')) === 'visible', 'hex missing triangles not shown immediately');
  const hexCaption = await page.$eval('#sceneCap', (node) => node.textContent);
  expect(hexCaption.includes('70 − 3 − 6 = 61'), 'hex completion calculation incorrect');
  await next(6, 'quiz');
  await quiz(6, 240, 7, 'quiz');
  await quiz(7, 320, 8, 'finish');

  const finish = await assertStep(8, 'finish');
  expect(finish.total === 320 && finish.max === 320, `finish ${finish.total}/${finish.max} instead of 320/320`);
  await settle(async () => await page.$eval('#scoreBig', (node) => Number(node.textContent)) === 320, 'displayed final score did not settle at 320');
  log('finish reached honestly with report and visible score 320/320; no state or drawing mutation');
  await shot('finish-320');
}
