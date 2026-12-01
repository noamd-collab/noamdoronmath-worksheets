/** Topic 43 play-through. No state/DOM rewrites, synthetic solved calls, or browser launch here. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (ok, message) => { if (!ok) throw new Error(`complete-factorization-equations-grade9: ${message}`); };
  const pause = async (ms = 180) => wait(ms);
  const snapshot = () => page.evaluate(() => ({
    index: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    nextDisabled: document.querySelector('#next').getAttribute('aria-disabled'),
    note: document.querySelector('#sceneNote').textContent.trim()
  }));
  const at = async (index, mode) => {
    const s = await snapshot();
    expect(s.index === index && s.mode === mode, `expected ${mode} ${index}, got ${s.mode} ${s.index}`);
    return s;
  };
  const advance = async (index, mode) => {
    expect((await snapshot()).nextDisabled === 'false', 'advance is not enabled');
    await page.click('#next'); await pause(); await at(index, mode);
  };
  const locked = async (index) => {
    const s = await at(index, 'scene');
    expect(!s.ready && s.nextDisabled === 'true', `scene ${index} should still be locked`);
    await page.click('#next'); await pause();
    expect((await snapshot()).index === index, `locked scene ${index} advanced`);
  };
  const sceneReady = async (index, expectedScore) => {
    const s = await at(index, 'scene');
    expect(s.ready && s.nextDisabled === 'false', `scene ${index} did not unlock synchronously`);
    expect(s.total === expectedScore, `scene ${index} incorrectly changed quiz score: ${s.total}`);
    log(`step ${index}: ready=${s.ready}; score=${s.total}; ${s.note}`);
  };
  const sceneTargets = async () => {
    const result = await page.evaluate(() => ({
      role: document.querySelector('#sceneSvg').getAttribute('role'),
      controls: [...document.querySelectorAll('#sceneRow button')].map((b) => ({
        id: b.id, label: b.getAttribute('aria-label'),
        width: b.getBoundingClientRect().width, height: b.getBoundingClientRect().height
      })),
      handles: [...document.querySelectorAll('#sceneSvg [role="slider"]')].map((h) => ({
        id: h.id, tabindex: h.getAttribute('tabindex'), now: h.getAttribute('aria-valuenow'),
        text: h.getAttribute('aria-valuetext'), radius: h.querySelector('circle').getAttribute('r')
      })),
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1
    }));
    expect(result.role === 'group', 'interactive SVG must expose its descendants');
    expect(result.controls.every((b) => b.label && b.width >= 44 && b.height >= 44), 'scene button missing label or 44px target');
    expect(result.handles.length && result.handles.every((h) => h.tabindex === '0' && h.now !== null && h.text && Number(h.radius) >= 40), 'slider semantics or SVG hit area missing');
    expect(!result.overflow, `horizontal page overflow at viewport ${JSON.stringify(vp)}`);
  };
  const press = async (selector, keys) => {
    await page.focus(selector);
    for (const key of keys) await page.keyboard.press(key);
    await pause();
  };
  const answerQuiz = async (index, previousScore, nextIndex, nextMode) => {
    const before = await at(index, 'quiz');
    expect(!before.done && before.nextDisabled === 'true' && before.total === previousScore, `quiz ${index} initial gate/score invalid`);
    const live = await page.evaluate((i) => {
      const q = window.__lesson.steps[i];
      const correct = q.opts.findIndex((o) => o.c === true);
      return { correct, count: q.opts.length, marked: q.opts.filter((o) => o.c === true).length,
        label: correct < 0 ? '' : q.opts[correct].t, hints: q.hints.length };
    }, index);
    expect(live.count === 4 && live.marked === 1 && live.correct >= 0 && live.hints === 2, `quiz ${index} contract mismatch`);
    await page.click(`#opt${live.correct}`); await pause();
    const after = await at(index, 'quiz');
    expect(after.done && after.nextDisabled === 'false', `quiz ${index} rejected live correct option`);
    expect(after.total === previousScore + 80, `quiz ${index} incorrect total ${after.total}`);
    const feedback = await page.$eval('#fb', (el) => el.textContent.trim());
    expect(feedback.length > 10, `quiz ${index} has no full feedback`);
    log(`step ${index}: dynamic option ${live.correct}: ${live.label}; ${feedback}; total=${after.total}`);
    await shot(`quiz-${index}-correct`);
    await advance(nextIndex, nextMode);
  };

  const intro = await at(0, 'intro');
  expect(intro.total === 0, 'intro score is not zero');
  const shape = await page.evaluate(() => ({ slug: window.__lesson.spec.slug,
    modes: window.__lesson.steps.map((s) => s.mode), count: window.__lesson.steps.length }));
  expect(shape.slug === 'complete-factorization-equations-grade9', 'wrong game loaded');
  expect(shape.count === 9 && shape.modes.join(',') === 'intro,scene,quiz,scene,quiz,scene,quiz,quiz,finish', 'nine-step sequence mismatch');
  log(`step 0: ${await page.$eval('h1', (el) => el.textContent.trim())}`);
  await shot('intro');
  await advance(1, 'scene');

  // Factor tree: reject incomplete work, then solve using only focus and key presses.
  await sceneTargets(); await locked(1);
  await page.click('#cf-tree-check'); await pause(); await locked(1);
  await press('#cf-common-handle', ['End']);
  expect(await page.$eval('#cf-common-handle', (el) => el.getAttribute('aria-valuenow')) === '3', 'common-factor keyboard selection failed');
  expect(await page.$eval('#cf-quotient', (el) => el.textContent) === 'x² − 9', 'wrong quotient after extracting 3x');
  await page.click('#cf-tree-check'); await pause(); await locked(1);
  await press('#cf-square-handle', ['ArrowRight', 'ArrowRight']);
  expect(await page.$eval('#cf-square-handle', (el) => el.getAttribute('aria-valuenow')) === '3', 'square-factor keyboard selection failed');
  await press('#cf-square-handle', ['Space']);
  await sceneReady(1, 0); await shot('factor-tree-keyboard');
  await advance(2, 'quiz');
  await answerQuiz(2, 0, 3, 'scene');

  // Zero-product: a non-root is rejected; each distinct root must be saved explicitly.
  await sceneTargets(); await locked(3);
  await page.click('#cf-root-check'); await pause(); await locked(3);
  await press('#cf-root-handle', ['ArrowLeft', 'Enter']); // x=0
  expect(await page.$eval('#cf-root-badge-1', (el) => el.textContent) === 'x = 0', 'zero root was lost');
  await locked(3);
  await press('#cf-root-handle', ['ArrowLeft', 'ArrowLeft', 'Space']); // x=-2
  expect(await page.$eval('#cf-root-badge-0', (el) => el.textContent) === 'x = −2', 'negative root was not saved');
  await locked(3);
  await press('#cf-root-handle', ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'Enter']); // x=2
  expect(await page.$eval('#cf-root-badge-2', (el) => el.textContent) === 'x = 2', 'positive root was not saved');
  expect(await page.$eval('#cf-product', (el) => el.textContent) === '4 · 0 · 4 = 0', 'factor values did not update at x=2');
  await sceneReady(3, 80); await shot('zero-product-three-roots');
  await advance(4, 'quiz');
  await answerQuiz(4, 80, 5, 'scene');

  // Fraction: wrong domain does not unlock; cancellation requires correct domain and full factorization.
  await sceneTargets(); await locked(5);
  const disabledBeforeDomain = await page.evaluate(() => ['#cf-fraction-factor', '#cf-match-0', '#cf-match-1'].every((s) => document.querySelector(s).disabled));
  expect(disabledBeforeDomain, 'factor/cancel actions available before domain');
  await page.click('#cf-domain-2'); // wrong exclusion x=0
  await page.click('#cf-domain-confirm'); await pause(); await locked(5);
  expect(await page.$eval('#cf-fraction-factor', (el) => el.disabled), 'incorrect domain enabled factorization');
  await page.click('#cf-domain-2');
  await page.click('#cf-domain-0'); await page.click('#cf-domain-1');
  await page.click('#cf-domain-confirm'); await pause();
  expect(!await page.$eval('#cf-fraction-factor', (el) => el.disabled), 'correct domain did not enable factorization');
  expect(await page.$eval('#cf-match-0', (el) => el.disabled), 'cancellation enabled before factoring');
  await page.click('#cf-fraction-factor'); await pause();
  expect(!await page.$eval('#cf-match-0', (el) => el.disabled), 'factorization did not enable matching');
  expect(await page.$eval('#cf-result-top', (el) => el.textContent) === '2x(x − 2)(x + 2)', 'numerator was not fully factored');
  expect(await page.$eval('#cf-result-bottom', (el) => el.textContent) === '(x − 2)(x + 2)', 'denominator was not fully factored');
  await locked(5);
  await press('#cf-cancel-handle-0', ['ArrowDown', 'Enter']);
  expect(await page.$eval('#cf-match-0', (el) => el.disabled), 'first factor cancellation not registered');
  expect(await page.$eval('#cf-result-top', (el) => el.textContent) === '2x(x + 2)', 'incorrect partial numerator');
  expect(await page.$eval('#cf-result-bottom', (el) => el.textContent) === '(x + 2)', 'incorrect partial denominator');
  await locked(5); await shot('fraction-partial-keyboard');
  await page.click('#cf-match-1'); await pause();
  expect(await page.$eval('#cf-result-top', (el) => el.textContent) === '2x', 'final numerator is not 2x');
  expect(await page.$eval('#cf-result-bottom', (el) => el.textContent) === '1', 'final denominator is not one');
  const finalDomain = await page.$eval('#cf-domain-label', (el) => el.textContent);
  expect(finalDomain.includes('מינוס שתיים') && finalDomain.includes('ואינו שתיים'), 'original domain restrictions were lost');
  await sceneReady(5, 160); await shot('fraction-two-factors-button');
  await advance(6, 'quiz');
  await answerQuiz(6, 160, 7, 'quiz');
  await answerQuiz(7, 240, 8, 'finish');

  await at(8, 'finish');
  const final = await page.evaluate(() => ({ total: window.__lesson.report().total,
    max: window.__lesson.maxScore(), formula: document.querySelector('#finalEq').textContent }));
  expect(final.total === 320 && final.max === 320, `expected 320/320; got ${final.total}/${final.max}`);
  expect(final.formula.includes('3x') && final.formula.includes('מכנה מקורי'), 'finish formula missing');
  let displayed = 0;
  for (let attempt = 0; attempt < 30; attempt += 1) {
    displayed = await page.$eval('#scoreBig', (el) => Number(el.textContent));
    if (displayed === 320) break;
    await pause(100);
  }
  expect(displayed === 320, `finish display has ${displayed}, not 320`);
  log(`step 8 finish: report=${final.total}/${final.max}; displayed=${displayed}`);
  await shot('finish-320');
}
