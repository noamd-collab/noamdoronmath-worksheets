/** Topic 40: read-only lesson inspection; every action is a real button or key. */
export default async function (page, { vp, shot, wait, log }) {
  const slug = 'aa-similarity-calculations-grade9';
  const expect = (condition, message) => { if (!condition) throw new Error(`${slug} flow: ${message}`); };
  const pause = async (ms = 180) => wait(ms);
  const current = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    maximum: window.__lesson.maxScore(),
    nextLocked: document.querySelector('#next').getAttribute('aria-disabled') === 'true'
  }));
  const assertStep = async (index, mode) => {
    const value = await current();
    expect(value.idx === index && value.mode === mode, `expected ${index} ${mode}, got ${value.idx} ${value.mode}`);
    return value;
  };
  const next = async () => {
    expect(!(await current()).nextLocked, 'next must already be unlocked before activating it');
    await page.focus('#next');
    await page.keyboard.press('Enter');
    await pause();
  };
  const assertSceneLocked = async (index, handleId, prefix) => {
    const value = await assertStep(index, 'scene');
    expect(!value.ready && value.nextLocked, `scene ${index} started unlocked`);
    const access = await page.evaluate(({ handleId, prefix }) => {
      const handle = document.querySelector('#' + handleId);
      const hit = handle.querySelector('circle').getBoundingClientRect();
      const buttons = [prefix + 'Minus', prefix + 'Plus', prefix + 'Check'].map((id) => {
        const node = document.querySelector('#' + id);
        const r = node.getBoundingClientRect();
        return { id, width: r.width, height: r.height, label: node.getAttribute('aria-label') };
      });
      return { tab: handle.getAttribute('tabindex'), role: handle.getAttribute('role'),
        text: handle.getAttribute('aria-valuetext'), radius: Number(handle.querySelector('circle').getAttribute('r')),
        hitWidth: hit.width, hitHeight: hit.height, buttons };
    }, { handleId, prefix });
    expect(access.tab === '0' && access.role === 'slider' && access.text, `scene ${index} handle lacks accessibility attributes`);
    expect(access.radius === 40 && access.hitWidth >= 44 && access.hitHeight >= 44, `scene ${index} SVG hit target is too small`);
    expect(access.buttons.every((b) => b.width >= 44 && b.height >= 44 && b.label), `scene ${index} buttons need 44px targets and labels`);
    log(`scene ${index}: initial lock and rendered target-size assertions passed; viewport=${JSON.stringify(vp)}`);
  };
  const assertSceneSolved = async (index, shotName) => {
    const value = await assertStep(index, 'scene');
    expect(value.ready && !value.nextLocked, `scene ${index} did not unlock next through controls`);
    const note = await page.$eval('#sceneNote', (el) => el.textContent.trim());
    expect(note.length > 40, `scene ${index} is missing its full mathematical explanation`);
    log(`scene ${index} solved: ${note}`);
    await shot(shotName);
    await next();
  };
  const quiz = async (index, expectedTotal) => {
    const initial = await assertStep(index, 'quiz');
    expect(!initial.done && initial.nextLocked, `quiz ${index} must begin unanswered and locked`);
    const answer = await page.evaluate((i) => {
      const opts = window.__lesson.steps[i].opts;
      const correct = opts.findIndex((o) => o.c === true);
      return { correct, count: opts.length, correctCount: opts.filter((o) => o.c === true).length,
        hints: window.__lesson.steps[i].hints.length, label: correct >= 0 ? opts[correct].t : '' };
    }, index);
    expect(answer.count === 4 && answer.correctCount === 1 && answer.hints === 2, `quiz ${index} option/hint contract failed`);
    expect(answer.correct >= 0, `quiz ${index} has no live correct option`);
    await page.focus('#opt' + answer.correct);
    await page.keyboard.press(index === 4 ? 'Space' : 'Enter');
    await pause();
    const value = await current();
    expect(value.done && !value.nextLocked, `quiz ${index} did not accept its dynamic correct option`);
    expect(value.total === expectedTotal && value.maximum === 320, `quiz ${index} score=${value.total}/${value.maximum}, expected ${expectedTotal}/320`);
    const feedback = await page.$eval('#fb', (el) => ({ shown: !el.hidden, text: el.textContent.trim() }));
    expect(feedback.shown && feedback.text.length > 30, `quiz ${index} explanation was not displayed`);
    log(`quiz ${index}: live option ${answer.correct}, ${answer.label}; ${feedback.text}; total=${value.total}`);
    await shot(`quiz-${index}-correct`);
    await next();
  };

  await assertStep(0, 'intro');
  expect((await current()).total === 0 && !(await current()).nextLocked, 'intro score/next state is incorrect');
  await next();

  await assertSceneLocked(1, 'aaOrderHandle', 'aaOrder');
  await page.focus('#aaOrderHandle');
  await page.keyboard.press('ArrowRight');
  await pause();
  const order = await page.$eval('#aaOrderHandle', (el) => ({ value: Number(el.getAttribute('aria-valuenow')), text: el.getAttribute('aria-valuetext') }));
  expect(order.value === 1 && order.text.includes('E') && order.text.includes('F'), 'order handle did not update ARIA through ArrowRight');
  expect(!(await current()).ready, 'moving the order handle must not skip explicit checking');
  await page.keyboard.press('Space');
  await pause();
  await assertSceneSolved(1, 'aa-correspondence-keyboard');
  await quiz(2, 80);

  await assertSceneLocked(3, 'aaSectionHandle', 'aaSection');
  // Visible HTML controls move the real parallel section; no scene state is assigned.
  await page.click('#aaSectionPlus');
  await page.click('#aaSectionPlus');
  await pause();
  const section = await page.$eval('#aaSectionHandle', (el) => ({ value: Number(el.getAttribute('aria-valuenow')), text: el.getAttribute('aria-valuetext') }));
  expect(section.value === 4 && section.text.includes('8'), 'parallel section did not reach four sixths and AD=8 through buttons');
  expect(!(await current()).ready, 'parallel section must require the check action');
  await page.focus('#aaSectionCheck');
  await page.keyboard.press('Enter');
  await pause();
  await assertSceneSolved(3, 'aa-parallel-section-buttons');
  await quiz(4, 160);

  await assertSceneLocked(5, 'aaRatioHandle', 'aaRatio');
  await page.focus('#aaRatioHandle');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowRight');
  await pause();
  const ratio = await page.$eval('#aaRatioHandle', (el) => ({ value: Number(el.getAttribute('aria-valuenow')), text: el.getAttribute('aria-valuetext') }));
  expect(ratio.value === 1.5 && ratio.text.includes('67.5'), 'area model did not update ratio and calculated area through keyboard');
  expect(!(await current()).ready, 'area model must require an explicit check');
  await page.keyboard.press('Enter');
  await pause();
  await assertSceneSolved(5, 'aa-area-to-perimeter-keyboard');
  await quiz(6, 240);
  await quiz(7, 320);

  const final = await assertStep(8, 'finish');
  expect(final.total === 320 && final.maximum === 320, `finish report=${final.total}/${final.maximum}, expected 320/320`);
  await page.waitForFunction(() => Number(document.querySelector('#scoreBig').textContent) === 320, { timeout: 5000 });
  const displayed = await page.$eval('#scoreBig', (el) => Number(el.textContent));
  expect(displayed === 320, `finish displayed ${displayed}, not 320`);
  log(`finish: report=${final.total}/${final.maximum}; displayed=${displayed}; no lesson-state or DOM mutation used`);
  await shot('finish-320');
}
