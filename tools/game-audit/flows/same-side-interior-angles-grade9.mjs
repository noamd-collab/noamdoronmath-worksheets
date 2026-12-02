/** תסריט מסירה להורה: ללא גרירה וללא שינוי מצב או DOM לצורך מעבר. */
export default async function (page, { vp, shot, wait, log }) {
  const slug = 'same-side-interior-angles-grade9';
  const expect = (condition, message) => { if (!condition) throw new Error(`${slug}: ${message}`); };
  const pause = async (ms = 300) => wait(ms);
  const state = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    nextDisabled: document.querySelector('#next').getAttribute('aria-disabled') === 'true'
  }));
  const assertStep = async (idx, mode) => {
    const actual = await state();
    expect(actual.idx === idx && actual.mode === mode, `expected ${idx} ${mode}, got ${actual.idx} ${actual.mode}`);
    return actual;
  };
  const forward = async (expectedIndex) => {
    const before = await state();
    expect(!before.nextDisabled, `next locked at ${before.idx}`);
    await page.focus('#next');
    await page.keyboard.press('Enter');
    await pause();
    expect((await state()).idx === expectedIndex, `next did not reach ${expectedIndex}`);
  };
  const assertSlider = async (selector, value, fragment) => {
    const info = await page.$eval(selector, (el) => ({
      value: Number(el.getAttribute('aria-valuenow')),
      text: el.getAttribute('aria-valuetext'),
      role: el.getAttribute('role'),
      tabindex: el.getAttribute('tabindex')
    }));
    expect(info.role === 'slider' && info.tabindex === '0', `bad keyboard semantics: ${selector}`);
    expect(info.value === value, `${selector}: expected ${value}, got ${info.value}`);
    expect(info.text && info.text.includes(fragment), `${selector}: stale ARIA text ${info.text}`);
  };
  const assertSceneLocked = async (index) => {
    const result = await assertStep(index, 'scene');
    expect(!result.ready && result.nextDisabled, `scene ${index} should begin locked`);
    expect(await page.$eval('#sceneSvg', (el) => el.getAttribute('role')) === 'group', `scene ${index}: SVG hides interactive descendants`);
  };
  const finishScene = async (index, name) => {
    const result = await assertStep(index, 'scene');
    expect(result.ready && !result.nextDisabled, `scene ${index} did not unlock`);
    const note = await page.$eval('#sceneNote', (el) => el.textContent.trim());
    expect(note.length > 20, `scene ${index}: missing explanation`);
    log(`step ${index} ${name}: ready=${result.ready}; ${note}`);
    await shot(name);
    await forward(index + 1);
  };
  let quizzesAnswered = 0;
  const quiz = async (index) => {
    const before = await assertStep(index, 'quiz');
    expect(!before.done && before.nextDisabled, `quiz ${index} starts unlocked`);
    const info = await page.evaluate((i) => {
      const opts = window.__lesson.steps[i].opts;
      return { answer: opts.findIndex((o) => o.c === true), count: opts.length,
        correctCount: opts.filter((o) => o.c === true).length };
    }, index);
    expect(info.count === 4 && info.correctCount === 1 && info.answer >= 0, `quiz ${index}: invalid live opts`);
    await page.focus(`#opt${info.answer}`);
    await page.keyboard.press('Enter');
    await pause();
    const after = await assertStep(index, 'quiz');
    quizzesAnswered += 1;
    expect(after.done && !after.nextDisabled, `quiz ${index}: live correct answer rejected`);
    expect(after.total === quizzesAnswered * 80, `quiz ${index}: score ${after.total}`);
    const feedback = await page.$eval('#fb', (el) => el.textContent.trim());
    expect(feedback.length > 20, `quiz ${index}: missing feedback`);
    log(`quiz ${index}: dynamic option ${info.answer}; ${after.total}/320; ${feedback}`);
    await shot(`quiz-${index}-correct`);
    await forward(index + 1);
  };

  const intro = await assertStep(0, 'intro');
  expect(intro.total === 0 && !intro.nextDisabled, 'intro score or next invalid');
  const structure = await page.evaluate(() => ({
    modes: window.__lesson.steps.map((s) => s.mode),
    max: window.__lesson.maxScore(),
    quizzes: [2, 4, 6, 7].map((i) => ({ options: window.__lesson.steps[i].opts.length, hints: window.__lesson.steps[i].hints.length }))
  }));
  expect(structure.modes.join(',') === 'intro,scene,quiz,scene,quiz,scene,quiz,quiz,finish', 'not exactly nine required steps');
  expect(structure.max === 320 && structure.quizzes.every((q) => q.options === 4 && q.hints === 2), 'quiz structure invalid');
  log(`viewport: ${JSON.stringify(vp)}; nine-step contract verified from read-only live state`);
  await forward(1);

  // Spatial selection: a wrong alternate angle does not unlock; ArrowLeft + Enter selects B.
  await assertSceneLocked(1);
  await assertSlider('#pairHandle', 1, 'C:');
  await page.focus('#pairHandle');
  await page.keyboard.press('Enter');
  await pause();
  expect(!(await state()).ready, 'alternate angle C incorrectly accepted');
  expect(await page.$eval('#sceneNote', (el) => el.textContent.includes('מתחלפות')), 'C lacks alternate-angle feedback');
  await page.keyboard.press('ArrowLeft');
  await assertSlider('#pairHandle', 0, 'B:');
  expect(!(await state()).ready, 'selection without confirmation unlocked scene');
  await page.keyboard.press('Enter');
  await pause();
  expect(await page.$eval('#partnerB', (el) => el.getAttribute('aria-pressed')) === 'true', 'B button ARIA stale');
  await finishScene(1, 'partner-keyboard');
  await quiz(2);

  // Assembly: visible buttons adjust the same model, then arrows and Space confirm 56 degrees.
  await assertSceneLocked(3);
  await assertSlider('#assemblyHandle', 60, '184');
  await page.click('#assemblyPlus5');
  await assertSlider('#assemblyHandle', 65, '189');
  await page.click('#assemblyMinus5');
  await assertSlider('#assemblyHandle', 60, '184');
  await page.click('#assemblyCheck');
  await pause();
  expect(!(await state()).ready, '184-degree assembly incorrectly accepted');
  await page.focus('#assemblyHandle');
  for (let i = 0; i < 4; i += 1) await page.keyboard.press('ArrowLeft');
  await assertSlider('#assemblyHandle', 56, '180');
  expect(!(await state()).ready, 'assembly unlocked before check');
  await page.keyboard.press('Space');
  await pause();
  expect(await page.$eval('#assemblyStatus', (el) => el.textContent.includes('180')), 'assembly total not updated');
  await finishScene(3, 'straight-angle-assembly');
  await quiz(4);

  // Converse: tune the line with visible controls; the numerical condition alone is not a proof.
  await assertSceneLocked(5);
  await assertSlider('#converseHandle', 10, '170');
  expect(await page.$eval('#converseProve', (el) => el.disabled), 'proof enabled for sum 170');
  await page.focus('#converseLooks');
  await page.keyboard.press('Enter');
  await pause();
  expect(!(await state()).ready, 'visual resemblance incorrectly accepted as proof');
  await page.click('#converseMinus5');
  await assertSlider('#converseHandle', 5, '175');
  expect(await page.$eval('#converseProve', (el) => el.disabled), 'proof enabled for sum 175');
  await page.click('#converseMinus5');
  await assertSlider('#converseHandle', 0, '180');
  expect(!await page.$eval('#converseProve', (el) => el.disabled), 'proof not enabled for sum 180');
  expect(!(await state()).ready, 'line alignment unlocked without geometric proof');
  await page.focus('#converseHandle');
  await page.keyboard.press('Enter');
  await pause();
  expect(!(await state()).ready, 'checking the sum bypassed the proof');
  expect(await page.$eval('#parallelMarks', (el) => el.getAttribute('opacity')) === '0', 'parallel marks shown before proof');
  await page.focus('#converseProve');
  await page.keyboard.press('Enter');
  await pause();
  expect(await page.$eval('#parallelMarks', (el) => el.getAttribute('opacity')) === '1', 'parallel marks missing after proof');
  await finishScene(5, 'converse-with-proof');
  await quiz(6);
  await quiz(7);

  const finish = await assertStep(8, 'finish');
  const maximum = await page.evaluate(() => window.__lesson.maxScore());
  expect(finish.total === 320 && maximum === 320, `finish ${finish.total}/${maximum}, expected 320/320`);
  await pause(1500); // Only the score display animation; no scene unlock relies on a timer.
  const shown = await page.$eval('#scoreBig', (el) => Number(el.textContent));
  expect(shown === 320, `displayed finish score ${shown}, expected 320`);
  log(`finish: ${finish.total}/${maximum}; displayed=${shown}; no state mutation and no drag used`);
  await shot('finish-320');
}

/** Optional Node-only model audit. It never accesses a live window.__lesson. */
export async function offlineAudit(specPath) {
  const { createRequire } = await import('node:module');
  const require = createRequire(specPath);
  const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
  const { parseHTML } = require('linkedom');
  let spec, checks = 0;
  const mathCalls = [];
  vm.runInNewContext(fs.readFileSync(specPath, 'utf8'), {
    window: { NoamGame: {
      m: (s) => { assert(!/[\u0590-\u05ff]/.test(s)); mathCalls.push(s); return s; },
      palette: { ink: '#123', main: '#456', line: '#abc', soft: '#def' },
      boot: (s) => { spec = s; }
    } }
  });
  assert.equal(spec.steps.length, 9);
  assert.deepEqual(Array.from(spec.skills, (s) => s.step), [2, 4, 6, 7]);
  assert.deepEqual([2, 4, 6, 7].map((i) => spec.steps[i].opts.findIndex((o) => o.c)), [2, 1, 3, 1]);
  function fixture(index) {
    const { document, Event } = parseHTML('<html><body><svg id="svg"></svg><div id="extra"></div><div id="row"></div></body></html>');
    let ready = false, solveCount = 0;
    const drags = [], svg = document.getElementById('svg'), extra = document.getElementById('extra');
    const ctx = {
      svg, draw: (s) => { svg.innerHTML = s; }, el: (id) => document.getElementById(id),
      extra: (s) => { extra.innerHTML = s; return extra; },
      button: (label, fn, opts) => {
        const b = document.createElement('button'); b.textContent = label; b.id = opts.id;
        b.addEventListener('click', () => fn(b)); document.getElementById('row').appendChild(b); return b;
      },
      note: (s) => { ctx.noteValue = s; }, caption: (s) => { ctx.captionValue = s; },
      solved: () => { ready = true; solveCount += 1; },
      sfx: () => {}, burst: () => {}, say: () => {}, register: () => {},
      drag: (el, handlers) => { drags.push({ el, handlers }); }
    };
    spec.steps[index].setup(ctx);
    return {
      ctx, drags, get ready() { return ready; }, get solveCount() { return solveCount; },
      key: (id, key) => { const event = new Event('keydown', { bubbles: true, cancelable: true }); event.key = key; ctx.el(id).dispatchEvent(event); checks += 1; },
      click: (id) => { ctx.el(id).click(); checks += 1; }
    };
  }
  for (const mode of ['button', 'keyboard', 'drag']) {
    const f = fixture(1);
    assert(!f.ready); assert.equal(f.ctx.svg.getAttribute('role'), 'group'); assert.equal(f.drags.length, 1);
    f.click('partnerC'); assert(!f.ready); assert(f.ctx.noteValue.includes('מתחלפות'));
    f.click('partnerD'); assert(!f.ready); assert(f.ctx.noteValue.includes('מתאימות'));
    if (mode === 'button') f.click('partnerB');
    if (mode === 'keyboard') { f.key('pairHandle', 'Home'); assert(!f.ready); f.key('pairHandle', 'Enter'); }
    if (mode === 'drag') {
      const p = f.ctx.el('candidate0');
      f.drags[0].handlers.move(Number(p.getAttribute('x')), Number(p.getAttribute('y')) + 27);
      assert(!f.ready); f.drags[0].handlers.end();
    }
    assert(f.ready); assert.equal(f.solveCount, 1);
    assert.equal(f.ctx.el('pairHandle').getAttribute('aria-valuenow'), '0');
    f.click('partnerB'); assert.equal(f.solveCount, 1);
  }
  for (const mode of ['button', 'keyboard', 'drag']) {
    const f = fixture(3);
    assert(!f.ready); f.click('assemblyCheck'); assert(!f.ready);
    if (mode === 'button') { for (let n = 0; n < 4; n += 1) f.click('assemblyMinus1'); f.click('assemblyCheck'); }
    if (mode === 'keyboard') { for (let n = 0; n < 4; n += 1) f.key('assemblyHandle', 'ArrowLeft'); assert(!f.ready); f.key('assemblyHandle', ' '); }
    if (mode === 'drag') { f.drags[0].handlers.move(120, 282); assert(!f.ready); f.drags[0].handlers.end(); }
    assert(f.ready); assert.equal(f.solveCount, 1);
    assert.equal(f.ctx.el('assemblyHandle').getAttribute('aria-valuenow'), '56');
    assert(f.ctx.captionValue.includes('180'));
  }
  for (const mode of ['button', 'keyboard', 'drag']) {
    const f = fixture(5);
    assert(!f.ready); assert.equal(f.ctx.el('converseProve').disabled, true);
    f.click('converseLooks'); assert(!f.ready);
    if (mode === 'button') { f.click('converseMinus5'); assert.equal(f.ctx.el('converseProve').disabled, true); f.click('converseMinus5'); }
    if (mode === 'keyboard') { for (let n = 0; n < 10; n += 1) f.key('converseHandle', 'ArrowLeft'); f.key('converseHandle', ' '); }
    if (mode === 'drag') { f.drags[0].handlers.move(321, 205); f.drags[0].handlers.end(); }
    assert(!f.ready); assert.equal(f.ctx.el('converseProve').disabled, false);
    assert.equal(f.ctx.el('parallelMarks').getAttribute('opacity'), '0');
    f.click('converseProve'); assert(f.ready); assert.equal(f.solveCount, 1);
    assert.equal(f.ctx.el('parallelMarks').getAttribute('opacity'), '1');
  }
  let f = fixture(3); f.key('assemblyHandle', 'Home');
  for (let beta = 20; beta <= 80; beta += 1) {
    assert.equal(Number(f.ctx.el('assemblyHandle').getAttribute('aria-valuenow')), beta);
    assert(f.ctx.captionValue.includes('= ' + (124 + beta) + '°')); assert(!f.ready);
    if (beta < 80) f.key('assemblyHandle', 'ArrowRight');
  }
  f = fixture(5); f.key('converseHandle', 'Home');
  for (let tilt = -15; tilt <= 15; tilt += 1) {
    assert.equal(Number(f.ctx.el('converseHandle').getAttribute('aria-valuenow')), tilt);
    assert(f.ctx.captionValue.includes(String(180 - tilt) + '°'));
    assert.equal(f.ctx.el('converseProve').disabled, tilt !== 0);
    const line = f.ctx.el('lowerLine');
    const angle = Math.atan2(Number(line.getAttribute('y1')) - Number(line.getAttribute('y2')), 354) * 180 / Math.PI;
    assert(Math.abs(angle - tilt) < 0.01, 'line and angle model disagree');
    assert(!f.ready); if (tilt < 15) f.key('converseHandle', 'ArrowRight');
  }
  for (const i of [2, 4, 6, 7]) {
    f = fixture(i); assert.equal(f.ctx.svg.getAttribute('role'), 'img'); assert(!f.ready);
    assert(f.ctx.el('quizAText')); assert.equal(spec.steps[i].opts.length, 4); assert.equal(spec.steps[i].hints.length, 2);
  }
  const answers = {
    numeric: 180 - 128, assembly: 180 - 124, x: (180 - 12 - 18) / (3 + 2),
    angles: [3 * 30 + 12, 2 * 30 + 18], converse: 104 + 76, adjacent: 118 + 62
  };
  assert.equal(answers.numeric, 52); assert.equal(answers.assembly, 56); assert.equal(answers.x, 30);
  assert.equal(answers.angles[0] + answers.angles[1], 180);
  return { passed: true, sceneRoutes: 9, modelValues: 92, quizRenderers: 4, userEvents: checks, mathStrings: mathCalls.length, answers, browserRun: false };
}
