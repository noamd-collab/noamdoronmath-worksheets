/** Browser flow: visible controls and keyboard only; window.__lesson is read-only.
 * Optional non-browser unit harness: node this-file.mjs --unit /absolute/path/to/spec.js
 */
export default async function (page, { shot, wait, log }) {
  const expect = (value, text) => { if (!value) throw new Error(`rectangle-properties-grade9: ${text}`); };
  const pause = () => wait(250);
  const state = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    max: window.__lesson.maxScore(),
    mode: window.__lesson.steps[window.__lesson.state.idx].mode
  }));
  const assertStep = async (idx, mode) => {
    const s = await state();
    expect(s.idx === idx && s.mode === mode, `expected ${idx} ${mode}; got ${s.idx} ${s.mode}`);
    log(`step ${idx}: ${mode}, score ${s.total}/${s.max}`);
  };
  const assertGate = async (ready) => {
    expect((await state()).ready === ready, `sceneReady should be ${ready}`);
    expect(await page.$eval('#next', el => el.getAttribute('aria-disabled')) === String(!ready), 'next gate mismatch');
  };
  const next = async () => {
    expect(await page.$eval('#next', el => el.getAttribute('aria-disabled')) === 'false', 'next is locked');
    await page.focus('#next');
    await page.keyboard.press('Enter');
    await pause();
  };
  const value = id => page.$eval(id, el => Number(el.getAttribute('aria-valuenow')));
  const press = async (id, key) => { await page.focus(id); await page.keyboard.press(key); await pause(); };
  const quiz = async idx => {
    await assertStep(idx, 'quiz');
    expect(!(await state()).done, `quiz ${idx} already done`);
    const before = (await state()).total;
    const correct = await page.evaluate(i => window.__lesson.steps[i].opts.findIndex(o => o.c === true), idx);
    expect(correct >= 0 && correct < 4, `quiz ${idx} has no correct live option`);
    await press(`#opt${correct}`, idx === 4 || idx === 7 ? 'Space' : 'Enter');
    const s = await state();
    expect(s.done && s.total === before + 80, `quiz ${idx} did not earn 80 points`);
    expect(await page.$eval('#fb', el => el.textContent.trim().length > 0), `quiz ${idx} missing feedback`);
    expect(await page.$eval('#next', el => el.getAttribute('aria-disabled')) === 'false', `quiz ${idx} did not open next`);
    await shot(`rectangle-quiz-${idx}`);
    await next();
  };

  await assertStep(0, 'intro');
  expect((await state()).max === 320 && (await state()).total === 0, 'expected fresh 0/320 intro');
  await next();

  await assertStep(1, 'scene');
  await assertGate(false);
  expect(await value('#rectShearHandle') === 40, 'initial shear should be 40');
  await press('#rect-angle-proof', 'Space');
  await assertGate(false); // A correct theorem does not apply before the angle is right.
  for (let i = 0; i < 4; i++) await press('#rectShearHandle', 'ArrowLeft');
  expect(await value('#rectShearHandle') === 0, 'arrows did not reach zero shear');
  expect(await page.$eval('#rectShearHandle', el => el.getAttribute('aria-valuetext').includes('ישרה בדיוק')), 'angle ARIA did not update');
  await press('#rectShearHandle', 'Enter');
  await assertGate(false); // Geometry alone does not replace the proof.
  await press('#rect-angle-wrong', 'Enter');
  await assertGate(false);
  await press('#rect-angle-proof', 'Enter');
  await assertGate(true);
  await shot('rectangle-right-angle-keyboard');
  await next();
  await quiz(2);

  await assertStep(3, 'scene');
  await assertGate(false);
  expect(await value('#rectProbeHandle') === 2, 'initial probe position should be 2');
  await page.click('#rect-mid-check');
  await assertGate(false);
  for (let i = 0; i < 3; i++) { await page.click('#rect-probe-plus'); await pause(); }
  expect(await value('#rectProbeHandle') === 5, 'buttons did not reach midpoint');
  expect(await page.$eval('#rectProbeHandle', el => el.getAttribute('aria-valuetext').includes('מתלכדת')), 'probe ARIA did not update');
  await assertGate(false);
  await press('#rect-mid-check', 'Space');
  await assertGate(true);
  expect(await page.$eval('#sceneNote', el => el.textContent.includes('ארבעת החצאים')), 'halves proof missing');
  await shot('rectangle-four-halves-buttons');
  await next();
  await quiz(4);

  await assertStep(5, 'scene');
  await assertGate(false);
  expect(await value('#rectInsetHandle') === 40, 'initial inset should be 40');
  await press('#rect-proof-enough', 'Space');
  await assertGate(false);
  await press('#rect-proof-equal-only', 'Enter');
  await assertGate(false);
  await press('#rectInsetHandle', 'Space'); // Record an actual non-rectangle with equal diagonals.
  expect(await page.$eval('#rectCounterRead', el => el.textContent.includes('הדוגמה הנגדית תועדה')), 'counterexample not recorded');
  await assertGate(false);
  await shot('rectangle-equal-diagonals-counterexample');
  for (let i = 0; i < 4; i++) await press('#rect-inset-minus', 'Enter');
  expect(await value('#rectInsetHandle') === 0, 'buttons did not reach equal bases');
  expect(await page.$eval('#rectInsetHandle', el => el.getAttribute('aria-valuetext').includes('וחוצים')), 'bisection ARIA did not update');
  await assertGate(false);
  await press('#rect-proof-enough', 'Space');
  await assertGate(true);
  await shot('rectangle-sufficient-condition');
  await next();
  await quiz(6);
  await quiz(7);

  await assertStep(8, 'finish');
  const final = await state();
  expect(final.total === 320 && final.max === 320, `finish is ${final.total}/${final.max}, not 320/320`);
  // This wait is only for the shared score display, never for opening a scene's next gate.
  for (let i = 0; i < 20; i++) {
    if (await page.$eval('#scoreBig', el => Number(el.textContent)) === 320) break;
    await wait(150);
  }
  expect(await page.$eval('#scoreBig', el => Number(el.textContent)) === 320, 'finish displayed score is not 320');
  await shot('rectangle-finish-320');
  log('Reached finish with 320/320 using only keyboard and visible buttons.');
}

async function runUnit(specPath) {
  const { readFileSync } = await import('node:fs');
  const { default: vm } = await import('node:vm');
  const { default: assert } = await import('node:assert/strict');
  let spec;
  const source = readFileSync(specPath, 'utf8');
  const sandbox = { window: { NoamGame: {
    m: text => { assert(!/[\u0590-\u05ff]/.test(text), 'Hebrew in runtime m()'); return '\u2066' + text + '\u2069'; },
    palette: { ink: '#123', main: '#246', dark: '#124', soft: '#def', line: '#abc' },
    boot: value => { spec = value; }
  } }, console };
  vm.runInNewContext(source, sandbox, { timeout: 5000 });
  assert.equal(spec.slug, 'rectangle-properties-grade9');
  assert.equal(spec.mascot, 'אליהו');
  assert.equal(Buffer.byteLength(source), readFileSync(specPath).length);
  assert(Buffer.byteLength(source) <= 35000, 'spec over byte cap');
  assert.deepEqual(Array.from(spec.steps, s => s.mode), ['intro', 'scene', 'quiz', 'scene', 'quiz', 'scene', 'quiz', 'quiz', 'finish']);
  assert.deepEqual(Array.from(spec.skills, s => s.step), [2, 4, 6, 7]);
  for (const idx of [2, 4, 6, 7]) {
    const q = spec.steps[idx];
    assert.equal(q.opts.length, 4);
    assert.equal(q.opts.filter(o => o.c).length, 1);
    assert.equal(q.hints.length, 2);
    assert(q.opts.every(o => o.f && o.t) && q.win && q.wrongSay);
  }

  // Minimal DOM adapter for code-path tests, NOT a browser/DOM/accessibility audit.
  function mockScene(idx) {
    const nodes = new Map(), drags = new Map();
    let count = 0, note = '', svgMarkup = '', extraMarkup = '';
    function makeNode(id) {
      const attributes = new Map([['id', id]]), listeners = new Map();
      const node = { id, textContent: '', innerHTML: '', disabled: false, style: {},
        setAttribute: (key, val) => attributes.set(key, String(val)),
        getAttribute: key => attributes.get(key) ?? null,
        addEventListener: (event, fn) => { const list = listeners.get(event) || []; list.push(fn); listeners.set(event, list); },
        querySelector: selector => { const found = nodes.get(selector.slice(1)); assert(found, `mock missing ${selector}`); return found; },
        click: () => { if (!node.disabled) for (const fn of listeners.get('click') || []) fn({}); },
        key: key => { for (const fn of listeners.get('keydown') || []) fn({ key, preventDefault() {} }); }
      };
      return node;
    }
    function parseIds(markup) {
      for (const tag of markup.matchAll(/<\w+\b[^>]*\bid="([^"]+)"[^>]*>/g)) {
        const node = makeNode(tag[1]);
        for (const attr of tag[0].matchAll(/([\w-]+)="([^"]*)"/g)) node.setAttribute(attr[1], attr[2]);
        nodes.set(tag[1], node);
      }
    }
    const root = makeNode('root');
    const ctx = {
      svg: root,
      draw: html => { svgMarkup = html; parseIds(html); },
      el: id => { assert(nodes.has(id), `missing node ${id}`); return nodes.get(id); },
      extra: html => { extraMarkup = html; parseIds(html); return root; },
      button: (text, fn, opts) => { const node = makeNode(opts.id); node.textContent = text; node.addEventListener('click', fn); nodes.set(opts.id, node); return node; },
      drag: (node, handlers) => drags.set(node.id, handlers),
      note: text => { note = text; }, caption() {}, register() {}, sfx() {}, burst() {}, say() {},
      solved: () => { count++; }
    };
    spec.steps[idx].setup(ctx);
    assert.equal(count, 0, `scene ${idx} auto-solved on setup`);
    assert.equal(root.getAttribute('role'), 'group');
    assert(extraMarkup.includes('min-width:44px') && extraMarkup.includes('min-height:44px'));
    assert(extraMarkup.includes(':focus-visible'));
    assert(svgMarkup.includes('r="40"'));
    const handles = [...nodes.values()].filter(n => n.getAttribute('role') === 'slider');
    assert.equal(handles.length, 1);
    assert.equal(handles[0].getAttribute('tabindex'), '0');
    assert(handles[0].getAttribute('aria-valuetext'), 'ARIA value not initialized');
    return { nodes, drags, click: id => ctx.el(id).click(), key: (id, key) => ctx.el(id).key(key),
      val: id => Number(ctx.el(id).getAttribute('aria-valuenow')), solved: () => count, note: () => note,
      drag: (id, x, y) => { const d = drags.get(id); assert(d, `missing drag ${id}`); if (d.start) d.start(x, y); if (d.move) d.move(x, y); if (d.end) d.end(); }
    };
  }

  for (const route of ['keyboard', 'button', 'drag']) {
    const s = mockScene(1);
    s.click('rect-angle-proof'); assert.equal(s.solved(), 0);
    if (route === 'keyboard') for (let i = 0; i < 4; i++) s.key('rectShearHandle', 'ArrowLeft');
    if (route === 'button') for (let i = 0; i < 4; i++) s.click('rect-shear-minus');
    if (route === 'drag') s.drag('rectShearHandle', 95, 100);
    assert.equal(s.val('rectShearHandle'), 0);
    s.key('rectShearHandle', ' '); assert.equal(s.solved(), 0);
    s.click('rect-angle-wrong'); assert.equal(s.solved(), 0);
    s.click('rect-angle-proof'); assert.equal(s.solved(), 1);
    s.click('rect-angle-proof'); assert.equal(s.solved(), 1);
  }
  for (const route of ['keyboard', 'button', 'drag']) {
    const s = mockScene(3);
    s.click('rect-mid-check'); assert.equal(s.solved(), 0);
    if (route === 'keyboard') for (let i = 0; i < 3; i++) s.key('rectProbeHandle', 'ArrowRight');
    if (route === 'button') for (let i = 0; i < 3; i++) s.click('rect-probe-plus');
    if (route === 'drag') s.drag('rectProbeHandle', 201, 145);
    assert.equal(s.val('rectProbeHandle'), 5);
    assert.equal(s.solved(), 0);
    if (route === 'keyboard') s.key('rectProbeHandle', 'Enter'); else s.click('rect-mid-check');
    assert.equal(s.solved(), 1); assert(s.note().includes('ארבעת החצאים'));
  }
  for (const route of ['keyboard', 'button', 'drag']) {
    const s = mockScene(5);
    s.click('rect-proof-enough'); assert.equal(s.solved(), 0);
    s.click('rect-proof-equal-only'); assert.equal(s.solved(), 0);
    if (route === 'keyboard') s.key('rectInsetHandle', ' '); else s.click('rect-counter-record');
    assert.equal(s.solved(), 0);
    if (route === 'keyboard') for (let i = 0; i < 4; i++) s.key('rectInsetHandle', 'ArrowLeft');
    if (route === 'button') for (let i = 0; i < 4; i++) s.click('rect-inset-minus');
    if (route === 'drag') s.drag('rectInsetHandle', 341, 85);
    assert.equal(s.val('rectInsetHandle'), 0);
    s.click('rect-proof-equal-only'); assert.equal(s.solved(), 0);
    s.click('rect-proof-enough'); assert.equal(s.solved(), 1);
  }
  const missingRecord = mockScene(5);
  missingRecord.drag('rectInsetHandle', 341, 85);
  missingRecord.click('rect-counter-record'); missingRecord.click('rect-proof-enough');
  assert.equal(missingRecord.solved(), 0, 'a rectangle is not a counterexample');

  // Independent numerical review of each model, answer and numerical distractor.
  assert.equal(18 / 2, 9);
  assert.deepEqual([18, 4.5, 36].map(n => n === 9), [false, false, false]);
  const x = (1 + 2) / (3 - 2), half = 2 * x + 1;
  assert.equal(x, 3); assert.equal(half, 7); assert.equal(3 * x - 2, half); assert.equal(2 * half, 14);
  for (const wrong of [7, 10, 18]) {
    const xFromAC = (wrong / 2 - 1) / 2;
    assert.notEqual(2 * xFromAC + 1, 3 * xFromAC - 2);
  }
  assert.equal(Math.hypot(8, 6), 10);
  for (let shift = -40; shift <= 40; shift += 10) {
    const alpha = Math.atan2(140, shift) * 180 / Math.PI;
    assert.equal(alpha === 90, shift === 0);
    assert.equal(alpha + (180 - alpha), 180);
  }
  for (let inset = 0; inset <= 60; inset += 10) {
    const bottom = 14, top = 14 - inset / 10;
    const diagAC = Math.hypot(14 - inset / 20, 8), diagBD = Math.hypot(-14 + inset / 20, 8);
    assert.equal(diagAC, diagBD);
    const t = bottom / (bottom + top);
    assert.equal(t === 0.5, inset === 0);
    assert(Math.abs(61 + (280 - inset) * t - 201) < 1e-9);
    assert(Math.abs(t / (1 - t) - bottom / top) < 1e-9);
  }
  assert.equal(14 / 10, 7 / 5);
  assert.equal(6 + 6, 12);
  // A non-square rectangle with sides sqrt(108) and 6 has diagonals 12, four halves 6,
  // and non-perpendicular diagonal vectors: (sqrt(108),6) dot (-sqrt(108),6) = -72.
  assert.equal(Math.hypot(Math.sqrt(108), 6), 12);
  assert(Math.abs(-(Math.sqrt(108) ** 2) + 36 + 72) < 1e-9);
  console.log('UNIT PASS: 9 steps, four reviewed quizzes, all three scenes via keyboard/buttons/drag handlers; mathematical models and negative gates checked. This is not a browser audit.');
}

if (process.argv[2] === '--unit') {
  runUnit(process.argv[3]).catch(error => { console.error(error); process.exitCode = 1; });
}
