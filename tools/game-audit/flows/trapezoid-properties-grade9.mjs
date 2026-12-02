/** תסריט להורה: ללא שינוי מצב המשחק או DOM; אינטראקציה בכפתורים ובמקלדת בלבד. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (condition, message) => { if (!condition) throw new Error(`trapezoid-properties-grade9 flow: ${message}`); };
  const pause = async (ms = 250) => wait(ms);
  const step = () => page.evaluate(() => window.__lesson.state.idx);
  const state = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    maximum: window.__lesson.maxScore(),
    nextReady: document.querySelector('#next').getAttribute('aria-disabled') === 'false'
  }));
  const next = async (expectedIndex) => {
    expect((await state()).nextReady, `next not unlocked before step ${expectedIndex}`);
    await page.focus('#next');
    await page.keyboard.press('Enter');
    await pause();
    expect(await step() === expectedIndex, `next did not reach ${expectedIndex}`);
  };
  const assertScene = async (index) => {
    const current = await state();
    expect(current.idx === index && current.mode === 'scene', `expected scene ${index}`);
    expect(!current.ready && !current.nextReady, `scene ${index} unlocked before user interaction`);
  };
  const assertSlider = async (selector, value) => {
    const info = await page.$eval(selector, (el) => ({
      role: el.getAttribute('role'), tabindex: el.getAttribute('tabindex'),
      value: Number(el.getAttribute('aria-valuenow')), text: el.getAttribute('aria-valuetext')
    }));
    expect(info.role === 'slider' && info.tabindex === '0', `${selector} missing keyboard slider semantics`);
    expect(info.value === value && !!info.text, `${selector} expected ARIA value ${value}, got ${info.value}`);
  };
  const assertSolved = async (index, total) => {
    const current = await state();
    expect(current.idx === index && current.ready && current.nextReady, `scene ${index} not solved and unlocked`);
    expect(current.total === total, `scene ${index} changed quiz score unexpectedly`);
    log(`scene ${index}: ready=${current.ready}; score=${current.total}; ${await page.$eval('#sceneNote', (el) => el.textContent.trim())}`);
  };
  const quiz = async (index, total) => {
    const before = await state();
    expect(before.idx === index && before.mode === 'quiz', `expected quiz ${index}`);
    expect(!before.done && !before.nextReady, `quiz ${index} already completed`);
    const answer = await page.evaluate((i) => {
      const opts = window.__lesson.steps[i].opts;
      return { correct: opts.findIndex((o) => o.c === true), count: opts.length, keys: opts.filter((o) => o.c === true).length };
    }, index);
    expect(answer.count === 4 && answer.keys === 1 && answer.correct >= 0, `invalid live quiz ${index}`);
    await page.click(`#opt${answer.correct}`);
    await pause();
    const after = await state();
    expect(after.done && after.nextReady, `quiz ${index} did not accept its live correct answer`);
    expect(after.total === total, `quiz ${index}: expected ${total}, got ${after.total}`);
    const feedback = await page.$eval('#fb', (el) => el.textContent.trim());
    expect(feedback.length > 10, `quiz ${index} has no full feedback`);
    log(`quiz ${index}: live option ${answer.correct}; total=${after.total}; ${feedback}`);
    await shot(`quiz-${index}-correct`);
    await next(index + 1);
  };

  const intro = await state();
  expect(intro.idx === 0 && intro.mode === 'intro' && intro.total === 0 && intro.maximum === 320, 'expected fresh intro and maximum 320');
  log(`viewport=${JSON.stringify(vp)}; intro: ${await page.$eval('h1', (el) => el.textContent.trim())}`);
  await shot('intro');
  await next(1);

  // First scene: prove Enter does not bypass the geometry target, then use arrows and Space.
  await assertScene(1);
  await assertSlider('#baseHandle', 2);
  await page.focus('#baseHandle');
  await page.keyboard.press('Enter');
  await pause();
  expect(!(await state()).ready, 'Enter wrongly accepted initial base offset');
  for (let i = 0; i < 4; i += 1) await page.keyboard.press('ArrowRight');
  await pause();
  await assertSlider('#baseHandle', 6);
  expect(!(await state()).ready, 'base offset alone bypassed confirmation');
  const anglePair = await page.$eval('[data-pair]', (el) => el.textContent);
  expect(anglePair.includes('45°') && anglePair.includes('135°') && anglePair.includes('180°'), 'same-leg angle model not updated');
  await page.keyboard.press('Space');
  await pause();
  await assertSolved(1, 0);
  await shot('bases-angles-keyboard');
  await next(2);
  await quiz(2, 80);

  // Second scene: real visible stepper buttons; activate confirmation with keyboard Enter.
  await assertScene(3);
  await assertSlider('#isoHandle', 2);
  await page.click('#isoConfirm');
  await pause();
  expect(!(await state()).ready, 'unequal legs accepted as isosceles');
  await page.click('#isoPlus');
  await page.click('#isoPlus');
  await pause();
  await assertSlider('#isoHandle', 4);
  expect(!(await state()).ready, 'centering bypassed diagonal comparison');
  const isosceles = await page.evaluate(() => ({
    legs: document.querySelector('[data-legs]').textContent,
    diags: document.querySelector('[data-diags]').textContent
  }));
  expect(isosceles.legs === 'AD² = 52 ; BC² = 52', 'leg squares not computed from centered vertices');
  expect(isosceles.diags === 'AC² = 136 ; BD² = 136', 'diagonal squares not computed from centered vertices');
  await page.focus('#isoConfirm');
  await page.keyboard.press('Enter');
  await pause();
  await assertSolved(3, 80);
  await shot('isosceles-diagonals-buttons');
  await next(4);
  await quiz(4, 160);

  // Third scene: height by keyboard; shear by visible buttons; no animation gates.
  await assertScene(5);
  await assertSlider('#heightHandle', 4);
  await assertSlider('#areaShiftHandle', 3);
  await page.focus('#heightHandle');
  await page.keyboard.press('Space');
  await pause();
  expect(!(await state()).ready, 'initial area accepted without construction and shear');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await pause();
  await assertSlider('#heightHandle', 6);
  const areaBefore = await page.$eval('[data-area-result]', (el) => el.textContent.trim());
  expect(areaBefore === '= 60', 'height 6 did not produce area 60');
  await page.click('#areaConfirm');
  await pause();
  expect(!(await state()).ready, 'area target bypassed required shear comparison');
  await page.click('#shearPlus');
  await page.click('#shearPlus');
  await pause();
  await assertSlider('#areaShiftHandle', 5);
  await assertSlider('#heightHandle', 6);
  const areaAfter = await page.$eval('[data-area-result]', (el) => el.textContent.trim());
  expect(areaAfter === areaBefore, 'horizontal shear changed area');
  const progress = await page.$eval('[data-area-tasks]', (el) => el.textContent);
  expect(progress.includes('שטח 60 נבנה: כן') && progress.includes('הסט 5 באותו שטח נבדק: כן'), 'height/shear progress not recorded through controls');
  await page.focus('#areaConfirm');
  await page.keyboard.press('Space');
  await pause();
  await assertSolved(5, 160);
  await shot('height-shear-keyboard-buttons');
  await next(6);
  await quiz(6, 240);
  await quiz(7, 320);

  const finish = await state();
  expect(finish.idx === 8 && finish.mode === 'finish', 'did not reach finish step 8');
  expect(finish.total === 320 && finish.maximum === 320, `expected 320/320, got ${finish.total}/${finish.maximum}`);
  const rows = await page.evaluate(() => window.__lesson.report().rows.map((row) => ({ step: row.step, pts: row.pts, lv: row.lv })));
  expect(rows.length === 4 && rows.every((row) => row.pts === 80 && row.lv === 'strong'), 'expected four first-try skills with no hints');
  // Only the shared finish score counts up; scene continuation never waits for animation.
  await pause(1600);
  const displayed = await page.$eval('#scoreBig', (el) => Number(el.textContent));
  expect(displayed === 320, `finish display is ${displayed}, expected 320`);
  log(`finish: ${finish.total}/${finish.maximum}; displayed=${displayed}; four strong skills`);
  await shot('finish-320');
}
