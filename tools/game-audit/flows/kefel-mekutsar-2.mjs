// Legacy public lesson: seven stages, three quizzes at 100 points each.
// Uses real native buttons and trusted keyboard input only; state reads are observational.
export const auditMeta = {
  expectedScore: 300,
  readySelector: '#next',
  scoreSelector: '#scoreTotal',
  finalSelector: '#panelFinish:not([hidden])',
  localPath: 'src/public-lesson/lesson.html'
};

export async function verifyFinal(page) {
  return page.evaluate(() => {
    const L = window.__lesson;
    const panel = document.querySelector('#panelFinish');
    const score = Number(document.querySelector('#scoreTotal')?.textContent);
    const records = Object.values(L?.state?.res || {});
    return {
      score, expectedScore: 300,
      complete: L?.state?.idx === 6 && !!panel && !panel.hidden &&
        Number(document.querySelector('#scoreBig')?.textContent) === 300 &&
        records.length === 3 && records.every(r => r.pts === 100 && r.tries === 1 && r.hints === 0)
    };
  });
}

export default async function (page, { vp, shot, wait, log }) {
  const assert = (ok, message) => { if (!ok) throw new Error(`kefel-mekutsar-2(${vp}): ${message}`); };
  const state = () => page.evaluate(() => {
    const s = window.__lesson.state;
    return { idx: s.idx, split: s.split, ready: s.dragged, done: s.done,
      demo: s.demo, demoJoined: s.demoJoined, revealed: s.revealed, res: s.res };
  });
  const button = async selector => {
    await page.waitForSelector(selector, { visible: true, timeout: 10000 });
    await page.focus(selector);
    assert(await page.$eval(selector, el => !el.disabled && el.getAttribute('aria-disabled') !== 'true'), `control unavailable: ${selector}`);
    await page.keyboard.press('Enter');
    await wait(100);
  };
  const stage = async idx => {
    await page.waitForFunction(i => window.__lesson?.state.idx === i, { timeout: 10000 }, idx);
    log(`stage ${idx}: ${JSON.stringify(await state())}`);
  };
  const next = async idx => { await button('#next'); await stage(idx); };
  await page.waitForFunction(() => window.__lesson?.state && document.querySelector('#next'), { timeout: 15000 });
  await stage(0);
  await shot('00-intro');
  await next(1);
  assert(!(await state()).ready, 'exploration must begin locked');
  const split0 = (await state()).split;
  await button('#plusBtn');
  await page.waitForFunction(x => window.__lesson.state.split > x, {}, split0);
  await page.$eval('#handle', el => el.focus());
  await page.keyboard.press('Home');
  await page.waitForFunction(() => window.__lesson.state.split === 50, { timeout: 4000 });
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => window.__lesson.state.split === 75, { timeout: 4000 });
  await button('#minusBtn');
  await page.waitForFunction(() => window.__lesson.state.split === 50, { timeout: 4000 });
  assert((await state()).ready, 'buttons and arrow keys did not unlock exploration');
  log(`exploration passed plus / Home / ArrowRight / minus: ${JSON.stringify(await state())}`);
  await shot('01-exploration-ready');
  await next(2);
  // Exact mathematical answer labels from the three legacy quiz definitions.
  const answers = ['a²', '2ab', 'a² + 2ab + b²'];
  for (let idx = 2; idx <= 4; idx++) {
    assert(!(await state()).done, `quiz ${idx} unexpectedly already solved`);
    if (idx === 4) {
      // Full-square demo starts automatically on entering the synthesis stage.
      await page.waitForFunction(() => window.__lesson.state.demo === 'full' && window.__lesson.state.demoJoined, { timeout: 12000 });
      for (const id of ['a2', 'ab2', 'ab1', 'b2']) {
        await button(`#tileBtns button[data-tb="${id}"]`);
        assert((await state()).revealed.includes(id), `tile ${id} did not enter its slot`);
        log(`synthesis tile ${id} placed by keyboard`);
      }
      assert((await state()).revealed.length === 4, 'not all four synthesis tiles placed');
      await shot('04-all-four-tiles-placed');
    }
    const answer = answers[idx - 2];
    const selector = await page.evaluate(text => {
      const normalize = value => value.replace(/[\u2066-\u2069\s]/g, '');
      const match = [...document.querySelectorAll('#opts button')].find(el => normalize(el.textContent) === normalize(text));
      return match ? `#${match.id}` : null;
    }, answer);
    assert(selector, `missing visible answer ${answer}`);
    await button(selector);
    await page.waitForFunction(() => window.__lesson.state.done, { timeout: 4000 });
    const record = (await state()).res[idx];
    assert(record?.pts === 100 && record.tries === 1 && record.hints === 0, `quiz ${idx} did not earn native full score`);
    log(`quiz ${idx} ${answer}: ${JSON.stringify(record)}`);
    await shot(`0${idx}-quiz-correct`);
    await next(idx + 1);
  }
  assert(await page.$eval('#panelNumeric', el => !el.hidden && el.textContent.includes('25')), 'numeric verification is not visible');
  log('numeric example visible: a=3, b=2, total 25');
  await shot('05-numeric');
  await next(6);
  await page.waitForFunction(() => document.querySelector('#scoreBig')?.textContent === '300', { timeout: 5000 });
  const final = await verifyFinal(page);
  assert(final.complete && final.score === final.expectedScore, `final incomplete: ${JSON.stringify(final)}`);
  log(`finished ${JSON.stringify(final)}; seven native stages, no goStep, no pointer input`);
  await shot('06-final');
}
