/** Scripted play-through, delivered without a browser run. No lesson or DOM mutation. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (condition, message) => {
    if (!condition) throw new Error(`special-triangles-review-grade9 flow: ${message}`);
  };
  const pause = async (ms = 180) => wait(ms);
  const state = () => page.evaluate(() => ({
    index: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    nextDisabled: document.querySelector('#next').getAttribute('aria-disabled') === 'true'
  }));
  const screen = async (index, mode, total) => {
    const live = await state();
    expect(live.index === index && live.mode === mode,
      `expected step ${index} ${mode}, found ${live.index} ${live.mode}`);
    expect(live.total === total, `step ${index}: expected score ${total}, found ${live.total}`);
    return live;
  };
  const key = async (selector, name) => {
    await page.focus(selector);
    await page.keyboard.press(name);
    await pause();
  };
  const next = async (index, mode, total) => {
    expect(!(await state()).nextDisabled, `step ${index - 1}: next is not available`);
    await key('#next', 'Enter');
    await screen(index, mode, total);
  };
  const ready = async (index, total, label) => {
    const live = await screen(index, 'scene', total);
    expect(live.ready && !live.nextDisabled, `scene ${index}: ${label} did not unlock next`);
    const note = await page.$eval('#sceneNote', (el) => el.textContent.trim());
    expect(note.length > 20, `scene ${index}: missing complete feedback`);
    log(`step ${index}: ${label}; ${note}`);
    await shot(`scene-${index}-${label}`);
  };
  const quiz = async (index, before, after) => {
    const initial = await screen(index, 'quiz', before);
    expect(!initial.done && initial.nextDisabled, `quiz ${index}: should start locked`);
    const choice = await page.evaluate((i) => {
      const opts = window.__lesson.steps[i].opts;
      return { count: opts.length, correctCount: opts.filter((o) => o.c).length,
        correct: opts.findIndex((o) => o.c), hints: window.__lesson.steps[i].hints.length };
    }, index);
    expect(choice.count === 4 && choice.correctCount === 1 && choice.hints === 2,
      `quiz ${index}: malformed live options or hints`);
    await key(`#opt${choice.correct}`, index === 6 ? 'Space' : 'Enter');
    const final = await screen(index, 'quiz', after);
    expect(final.done && !final.nextDisabled, `quiz ${index}: correct live answer was not accepted`);
    const feedback = await page.$eval('#fb', (el) => el.textContent.trim());
    expect(feedback.length > 20, `quiz ${index}: missing feedback`);
    log(`step ${index}: live correct option ${choice.correct}, score ${after}; ${feedback}`);
    await shot(`quiz-${index}-correct`);
  };

  await screen(0, 'intro', 0);
  log(`intro: ${await page.$eval('#title', (el) => el.textContent.trim())}; viewport=${JSON.stringify(vp)}`);
  await next(1, 'scene', 0);
  expect(!(await state()).ready && (await state()).nextDisabled, 'scene 1 should start locked');
  await key('#st-leg-handle', 'Enter');
  expect(!(await state()).ready, 'scene 1 incorrectly solved before equal legs and classification');
  await key('#st-leg-handle', 'ArrowDown');
  await key('#st-leg-handle', 'ArrowRight');
  expect(await page.$eval('#st-leg-handle', (el) => el.getAttribute('aria-valuenow')) === '6',
    'scene 1: keyboard did not reach a leg of six');
  expect(!(await state()).ready, 'scene 1 bypassed the classification requirement');
  await key('#st-leg-class-0', 'Space');
  expect(await page.$eval('#st-leg-class-0', (el) => el.getAttribute('aria-pressed')) === 'true',
    'scene 1: selected classification is not exposed through ARIA');
  await ready(1, 0, 'equal-legs-keyboard');
  await next(2, 'quiz', 0);
  await quiz(2, 0, 80);
  await next(3, 'scene', 80);

  expect(!(await state()).ready && (await state()).nextDisabled, 'scene 3 should start locked');
  await key('#st-angle-handle', 'Space');
  expect(!(await state()).ready, 'scene 3 solved before visiting all angle classes');
  for (let n = 0; n < 3; n += 1) {
    await page.click('#sceneExtra [data-st-shift="1"]');
    await pause();
  }
  expect(await page.$eval('#st-angle-handle', (el) => el.getAttribute('aria-valuenow')) === '100',
    'scene 3: plus buttons did not reach an obtuse triangle');
  const visited = await page.$eval('#sceneExtra [data-st-status]', (el) => el.textContent);
  for (const name of ['חד־זוויות', 'ישר־זווית', 'קהה־זווית']) {
    expect(visited.includes(name), `scene 3: missing visited category ${name}`);
  }
  await key('#st-angle-check', 'Enter');
  expect(!(await state()).ready, 'scene 3 accepted the wrong final angle');
  await page.click('#sceneExtra [data-st-shift="-1"]');
  await pause();
  expect(await page.$eval('#st-angle-c', (el) => el.textContent) === '50°',
    'scene 3: missing angle is not fifty at A=90');
  expect(await page.$eval('#st-right-mark', (el) => el.getAttribute('display')) === 'inline',
    'scene 3: right-angle mark did not update');
  await key('#st-angle-handle', 'Enter');
  await ready(3, 80, 'angle-scan-buttons-and-enter');
  await next(4, 'quiz', 80);
  await quiz(4, 80, 160);
  await next(5, 'scene', 160);

  expect(!(await state()).ready && (await state()).nextDisabled, 'scene 5 should start locked');
  await key('#st-sketch-handle', 'Home');
  expect(await page.$eval('#st-sketch-handle', (el) => el.getAttribute('aria-valuenow')) === '70',
    'scene 5: Home did not change the non-scale drawing');
  expect(await page.$eval('#st-fact-ab', (el) => el.textContent) === 'AB = 7'
    && await page.$eval('#st-fact-ac', (el) => el.textContent) === 'AC = 7',
    'scene 5: sketch movement changed the given lengths');
  await key('#st-sketch-handle', 'Space');
  expect(!(await state()).ready, 'scene 5 solved before statement classifications');
  await key('#st-evidence-0-0', 'Enter');
  await key('#st-evidence-1-1', 'Space');
  await key('#st-evidence-2-2', 'Enter');
  for (const selector of ['#st-evidence-0-0', '#st-evidence-1-1', '#st-evidence-2-2']) {
    expect(await page.$eval(selector, (el) => el.getAttribute('aria-pressed')) === 'true',
      `scene 5: ${selector} does not expose selected state`);
  }
  expect(!(await state()).ready, 'scene 5 skipped the explicit check action');
  await key('#st-evidence-check', 'Space');
  await ready(5, 160, 'evidence-keyboard');
  await next(6, 'quiz', 160);
  await quiz(6, 160, 240);
  await next(7, 'quiz', 240);
  await quiz(7, 240, 320);
  await next(8, 'finish', 320);

  const finish = await page.evaluate(() => ({
    total: window.__lesson.report().total,
    max: window.__lesson.maxScore(),
    formula: document.querySelector('#finalEq').textContent.trim(),
    rows: document.querySelectorAll('#skillRows [data-row]').length
  }));
  expect(finish.total === 320 && finish.max === 320 && finish.rows === 4,
    `finish expected 320/320 and four skills; found ${JSON.stringify(finish)}`);
  expect(finish.formula.includes('180°'), 'finish is missing the angle-sum formula');
  let shown = 0;
  for (let n = 0; n < 40; n += 1) {
    shown = await page.$eval('#scoreBig', (el) => Number(el.textContent));
    if (shown === 320) break;
    await pause(150);
  }
  expect(shown === 320, `finish display should settle at 320, found ${shown}`);
  log(`finish: ${finish.total}/${finish.max}; four skills; displayed=${shown}`);
  await shot('finish-320');
}
