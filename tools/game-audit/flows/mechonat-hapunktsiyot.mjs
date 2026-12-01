// Real-control-only play-through; all lesson observations are read-only.
export default async function (page, { vp, shot, log }) {
  const assert = (ok, message) => { if (!ok) throw new Error(`${vp}: ${message}`); };
  const text = (sel) => page.$eval(sel, el => el.textContent.trim());
  const press = async (sel, key = 'Enter', times = 1) => {
    await page.waitForSelector(sel, { visible: true });
    await page.$eval(sel, el => el.focus());
    for (let n = 0; n < times; n++) await page.keyboard.press(key);
  };
  const at = async (idx) => {
    await page.waitForFunction(i => window.__lesson?.state.idx === i, { timeout: 12000 }, idx);
    log(`step ${idx}: ${await page.evaluate(() => window.__lesson.steps[window.__lesson.state.idx].tA)}`);
  };
  const ready = async (idx, name) => {
    await page.waitForFunction(() => window.__lesson.state.sceneReady, { timeout: 12000 });
    log(`ASSERT scene ${idx} ready: ${name}`);
    await shot(`scene-${idx}-solved`);
    await press('#next');
  };
  const quiz = async (idx) => {
    await at(idx);
    const key = await page.evaluate(() => {
      const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex(o => o.c);
    });
    assert(key >= 0, `quiz ${idx}: no answer key`);
    await press(`#opt${key}`);
    await page.waitForFunction(() => window.__lesson.state.done, { timeout: 12000 });
    log(`ASSERT quiz ${idx} answered by focused native button opt${key}`);
    await shot(`quiz-${idx}-solved`);
    await press('#next');
  };
  await at(0);
  await press('#next');
  await at(1);
  assert(!(await page.evaluate(() => window.__lesson.state.sceneReady)), 'discovery starts unready');
  for (const x of [0, 1, -1]) {
    if (x === 1) await press('#xPlus');
    if (x === -1) { await press('#fxCard', 'ArrowLeft', 2); }
    assert(Number(await page.$eval('#fxCard', el => el.getAttribute('aria-valuenow'))) === x, `discovery input ${x}`);
    await press('#runBtn');
    const expected = String(2 * x + 1).replace('-', '−');
    await page.waitForFunction(y => document.querySelector('#fxOut')?.textContent === y && !document.querySelector('#runBtn').disabled, { timeout: 12000 }, expected);
    log(`ASSERT machine input ${x} -> output ${expected}`);
  }
  assert(await page.$eval('#fxTable', el => el.querySelectorAll('text').length) === 9, 'three distinct table rows');
  await press('#rule0');
  assert(await text('#fxRule') === '2x + 1', 'revealed discovery rule');
  await ready(1, 'three distinct inputs and correct rule');
  await quiz(2);
  await at(3);
  assert(!(await page.evaluate(() => window.__lesson.state.sceneReady)), 'backward starts unready');
  await press('#fxCard', 'ArrowRight', 6);
  assert(await text('#fxOut') === '13', 'backward output 13');
  assert(await text('#fxEndT') === 'x = 6', 'inverse input 6');
  await ready(3, 'inverse chain 13 - 1 then divide by 2');
  await quiz(4);
  await at(5);
  for (const [diagram, choice, arrows] of [['A', 'yes', 3], ['B', 'no', 4], ['C', 'yes', 3]]) {
    await press(`#diag${diagram}`, 'ArrowRight', arrows);
    assert(await page.$eval(`#arr${diagram}${arrows - 1} .vis`, el => el.getAttribute('stroke-width')) === '4', `diagram ${diagram} keyboard arrow exploration`);
    await press(`#${choice}${diagram}`);
    assert(await page.$eval(`#${choice}${diagram}`, el => el.getAttribute('aria-pressed')) === 'true', `diagram ${diagram} classification`);
    assert((await text(`[data-status="${diagram}"]`)).includes('נכון'), `diagram ${diagram} correct feedback`);
    log(`ASSERT diagram ${diagram}: explored ${arrows} arrows, ${choice}`);
  }
  await ready(5, 'A and C functions, B not a function');
  await quiz(6);
  await quiz(7);
  await at(8);
  await page.waitForFunction(() => document.querySelector('#scoreBig')?.textContent === '320', { timeout: 15000 });
  const final = await page.evaluate(() => ({ idx: window.__lesson.state.idx, mode: window.__lesson.steps[window.__lesson.state.idx].mode, report: window.__lesson.report() }));
  assert(final.mode === 'finish' && final.report.total === 320, `final report ${JSON.stringify(final)}`);
  log(`ASSERT final idx=8 finish; score=${final.report.total}/320; report=${JSON.stringify(final.report)}`);
  await shot('final');
  // Exercise the optional finish practice through its own visible controls too.
  if (await page.$eval('#bonus', el => el.hidden)) await press('#bonusToggle');
  for (let round = 0; round < 2; round++) {
    if (round) await press('#bonus [data-roll]');
    const q = await page.$eval('#bonus', box => ({ rule: box.querySelector('[data-rule]').textContent, question: box.querySelector('[data-q]').textContent }));
    const norm = s => s.replace(/−/g, '-').replace(/\s/g, '');
    const r = norm(q.rule).match(/f\(x\)=(\d+)x([+-]\d+)?/);
    assert(r, `bonus rule parse: ${JSON.stringify(q)}`);
    const a = Number(r[1]), b = Number(r[2] || 0), question = norm(q.question);
    const value = question.match(/f\((-?\d+)\)/), preimage = question.match(/f\(x\)=(-?\d+)/);
    const answer = value ? a * Number(value[1]) + b : preimage ? (Number(preimage[1]) - b) / a : NaN;
    assert(Number.isInteger(answer) && Math.abs(answer) <= 60, 'bonus answer within stepper limits');
    const sign = answer < 0 ? -1 : 1;
    for (const delta of [5, 1]) {
      const count = delta === 5 ? Math.floor(Math.abs(answer) / 5) : Math.abs(answer) % 5;
      if (count) await press(`#bonus [data-d="${sign * delta}"]`, 'Enter', count);
    }
    await press('#bonus [data-check]');
    assert(await text('#bonus [data-ok]') === 'נכון!', `bonus round ${round} correct`);
    assert(!(await page.$eval('#bonus [data-forms]', el => el.hidden)), 'bonus explanation shown');
    log(`ASSERT bonus round ${round + 1}: ${q.rule}; ${q.question}; answer=${answer}`);
  }
  await shot('bonus-solved');
  await press('#bonusToggle');
  await shot('final-after-bonus');
  log('PASS complete no-pointer flow, all 9 steps plus two optional practice questions');
}
