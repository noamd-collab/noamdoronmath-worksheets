// Complete zero-pointer flow: matching, chronology, qualities and all four quizzes.
export default async function (page, { vp, shot, wait, log }) {
  const assert = (ok, msg) => { if (!ok) throw new Error(`sipur-vedmut(${vp}): ${msg}`); };
  const read = () => page.evaluate(() => {
    const L = window.__lesson, s = L.state;
    return { idx: s.idx, mode: L.steps[s.idx].mode, ready: !!s.sceneReady,
      done: !!s.done, scene: s.scene, total: L.report().total };
  });
  const activate = async (selector) => {
    await page.waitForSelector(selector, { visible: true, timeout: 8000 });
    const usable = await page.$eval(selector, el => !el.disabled && el.getAttribute('aria-disabled') !== 'true');
    assert(usable, `${selector} disabled`);
    await page.focus(selector);
    await page.keyboard.press('Enter');
  };
  const next = async (idx) => {
    await activate('#next');
    await page.waitForFunction(i => window.__lesson.state.idx === i, { timeout: 8000 }, idx);
  };
  const plans = {
    1: { targets: [0, 1, 2], receipts: ['תיבה גדולה', 'תיבת גומא', 'ליקוט שיבולים'] },
    3: { targets: [1, 0, 2], receipts: ['בלי מנוחה', 'עלה זית', 'לא שבה'] },
    5: { targets: [0, 2, 1], receipts: ['רות לצד נעמי', 'שיבולים לרות', 'רחמים על הילד'] },
  };
  const initial = await read();
  assert(initial.idx === 0 && initial.mode === 'intro', 'must start at intro');
  log(`start ${vp}: סיפור ודמות — no pointer, no state writes`);
  await next(1);
  for (let idx = 1; idx <= 7; idx += 1) {
    const before = await read();
    assert(before.idx === idx, `expected step ${idx}, got ${before.idx}`);
    if (plans[idx]) {
      assert(before.mode === 'scene' && !before.ready && before.scene.cardIndex === 0,
        `scene ${idx} must begin unsolved`);
      const plan = plans[idx];
      for (let card = 0; card < 3; card += 1) {
        const target = plan.targets[card];
        if (idx === 1) {
          // Native on-screen destination buttons, activated by keyboard.
          await activate(`#place${target}`);
        } else if (idx === 3) {
          // Entire chronology scene through SVG handle arrow/Home/End + Enter.
          await page.$eval('#storyHandle', el => el.focus());
          await page.keyboard.press('Home');
          for (let n = 0; n < target; n += 1) await page.keyboard.press('ArrowLeft');
          const selected = await read();
          assert(selected.scene.targetIndex === target, `scene ${idx} target ${target}`);
          await page.keyboard.press(card === 1 ? 'Space' : 'Enter');
        } else {
          // Stepper buttons select the destination; commit through its native button.
          let selected = (await read()).scene.targetIndex;
          while (selected !== target) {
            await activate(selected < target ? '#targetLeft' : '#targetRight');
            const now = (await read()).scene.targetIndex;
            assert(now === selected + (selected < target ? 1 : -1), 'stepper did not move one target');
            selected = now;
          }
          await activate('#placeSelected');
        }
        const after = await read();
        assert(after.scene.cardIndex === card + 1, `scene ${idx} card ${card} not accepted`);
        assert(after.ready === (card === 2), `scene ${idx} readiness after card ${card}`);
        log(`scene ${idx} card ${card + 1}: target=${target}, accepted=${after.scene.cardIndex}, ready=${after.ready}`);
      }
      const solved = await read();
      assert(JSON.stringify(solved.scene.placements) === JSON.stringify(plan.receipts),
        `scene ${idx} receipts ${JSON.stringify(solved.scene.placements)}`);
      const statuses = await page.$$eval('[id^="zoneStatus"]', els => els.map(el => el.textContent));
      assert(statuses.length === 3 && statuses.every(x => x === 'הוצב נכון'), `scene ${idx} visible receipts`);
      await shot(`scene-${idx}-solved`);
    } else {
      assert(before.mode === 'quiz' && !before.done, `quiz ${idx} must begin unanswered`);
      const key = await page.evaluate(() => {
        const L = window.__lesson; return L.steps[L.state.idx].opts.findIndex(o => o.c);
      });
      assert(key >= 0, `quiz ${idx} answer key missing`);
      await activate(`#opt${key}`);
      const after = await read();
      assert(after.done, `quiz ${idx} not solved by visible answer`);
      log(`quiz ${idx}: actual opt${key}, done=true, total=${after.total}`);
    }
    await next(idx + 1);
  }
  const final = await read();
  assert(final.idx === 8 && final.mode === 'finish', 'finish screen not reached');
  assert(final.total === 320, `final score ${final.total}, expected 320`);
  await page.waitForFunction(() => document.querySelector('#scoreBig')?.textContent.trim() === '320', { timeout: 8000 });
  await wait(350);
  await shot('final');
  log(`PASS: finish idx=8; score=${final.total}/320; all 3 scenes and 4 quizzes solved through real controls`);
}
