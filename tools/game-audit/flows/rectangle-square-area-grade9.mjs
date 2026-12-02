/** מסלול למתזמר: כפתורים ומקלדת בלבד, ללא שינוי מצב השיעור או ה־DOM. */
export default async function (page, { shot, wait, log }) {
  const slug = 'rectangle-square-area-grade9';
  const expect = (condition, message) => { if (!condition) throw new Error(`${slug}: ${message}`); };
  const pause = async (ms = 650) => wait(ms);
  const lesson = () => page.evaluate(() => ({
    idx: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    total: window.__lesson.report().total,
    max: window.__lesson.maxScore(),
    nextDisabled: document.querySelector('#next').getAttribute('aria-disabled') === 'true'
  }));
  const value = (id) => page.$eval(`#${id}`, (el) => ({
    now: Number(el.getAttribute('aria-valuenow')),
    text: el.getAttribute('aria-valuetext'),
    role: el.getAttribute('role'),
    tabindex: el.getAttribute('tabindex')
  }));
  const pressOn = async (selector, key) => {
    await page.focus(selector);
    await page.keyboard.press(key);
    await pause(180);
  };
  const next = async (expectedStep) => {
    const before = await lesson();
    expect(!before.nextDisabled, `המשך נעול בשלב ${before.idx}`);
    await page.click('#next');
    await pause();
    expect((await lesson()).idx === expectedStep, `לא הגענו לשלב ${expectedStep}`);
  };
  const sceneEntry = async (index, id, start, total) => {
    const current = await lesson();
    expect(current.idx === index && current.mode === 'scene', `ציפינו לסצנה ${index}`);
    expect(!current.ready && current.nextDisabled, `סצנה ${index} נפתחה ללא פתרון`);
    expect(current.total === total, `ניקוד שגוי בכניסה לסצנה ${index}`);
    const handle = await value(id);
    expect(handle.now === start && handle.role === 'slider' && handle.tabindex === '0', `ידית ${id} לא אותחלה כראוי`);
    expect(Boolean(handle.text), `אין תיאור ARIA לידית ${id}`);
    const live = await page.$eval('[data-area-readout]', (el) => ({ text: el.textContent, live: el.getAttribute('aria-live') }));
    expect(live.live === 'polite' && live.text.trim().length > 10, `אין חיווי חי בסצנה ${index}`);
  };
  const sceneSolved = async (index, total) => {
    const current = await lesson();
    expect(current.idx === index && current.ready && !current.nextDisabled, `סצנה ${index} לא פתחה המשך`);
    expect(current.total === total, `סצנה ${index} שינתה ניקוד שאלות`);
    const note = await page.$eval('#sceneNote', (el) => ({ text: el.textContent.trim(), tone: el.getAttribute('data-tone') }));
    expect(note.tone === 'good' && note.text.length > 15, `חסר נימוק הצלחה בסצנה ${index}`);
    log(`סצנה ${index}: ${note.text}`);
  };
  const quiz = async (index, expectedTotal) => {
    const current = await lesson();
    expect(current.idx === index && current.mode === 'quiz', `ציפינו לשאלה ${index}`);
    expect(!current.done && current.nextDisabled, `שאלה ${index} כבר פתורה בכניסה`);
    const liveQuestion = await page.evaluate((i) => {
      const q = window.__lesson.steps[i];
      return {
        correct: q.opts.findIndex((o) => o.c === true),
        count: q.opts.length,
        marked: q.opts.filter((o) => o.c === true).length,
        hints: q.hints.length,
        feedbackComplete: q.opts.every((o) => typeof o.f === 'string' && o.f.length > 10)
      };
    }, index);
    expect(liveQuestion.count === 4 && liveQuestion.marked === 1 && liveQuestion.hints === 2 && liveQuestion.feedbackComplete,
      `מבנה שאלה ${index} אינו מלא`);
    expect(liveQuestion.correct >= 0, `אין תשובה נכונה דינמית בשאלה ${index}`);
    await page.click(`#opt${liveQuestion.correct}`);
    await pause();
    const result = await lesson();
    expect(result.done && !result.nextDisabled && result.total === expectedTotal, `שאלה ${index}: ניקוד או מעבר שגויים`);
    const feedback = await page.$eval('#fb', (el) => el.textContent.trim());
    expect(feedback.length > 10, `אין משוב בשאלה ${index}`);
    log(`שאלה ${index}: אפשרות דינמית ${liveQuestion.correct}; ניקוד ${result.total}; ${feedback}`);
    await shot(`quiz-${index}-correct`);
    await next(index + 1);
  };

  const intro = await lesson();
  expect(intro.idx === 0 && intro.mode === 'intro' && intro.total === 0 && intro.max === 320, 'מסך פתיחה או ניקוד מרבי שגויים');
  const heading = await page.$eval('h1', (el) => el.textContent.trim());
  expect(heading === 'שטח מלבן וריבוע — מעמיקים עם אליהו', 'כותרת הפתיחה שונה מה־scope');
  log(`שלב 0: ${heading}`);
  await next(1);

  await sceneEntry(1, 'sideHandle', 4, 0);
  await pressOn('#sideHandle', 'Enter');
  expect(!(await lesson()).ready, 'צלע ארבע התקבלה במקום שבע');
  await pressOn('#sideHandle', 'End');
  expect((await value('sideHandle')).now === 8, 'End לא הגיע לצלע שמונה');
  await pressOn('#sideHandle', 'Home');
  expect((await value('sideHandle')).now === 3, 'Home לא הגיע לצלע שלוש');
  for (let i = 0; i < 4; i += 1) await pressOn('#sideHandle', 'ArrowDown');
  const side = await value('sideHandle');
  expect(side.now === 7 && side.text.includes('42'), 'הצלע או חיווי השטח אינם שבע וארבעים ושתיים');
  expect(await page.$eval('#rectangleArea', (el) => el.textContent.includes('42')), 'השרטוט אינו מראה שטח 42');
  expect((await lesson()).nextDisabled, 'המשך נפתח לפני בדיקה מפורשת');
  await pressOn('#sideHandle', 'Space');
  await sceneSolved(1, 0);
  await shot('missing-side-keyboard');
  await next(2);
  await quiz(2, 80);

  await sceneEntry(3, 'scaleHandle', 1, 80);
  expect(await page.$eval('#scale-minus', (el) => el.disabled), 'מקדם ההגדלה ירד מתחת לאחת');
  await page.click('#scale-plus');
  await pause(180);
  expect((await value('scaleHandle')).now === 2, 'כפתור ההגדלה לא שינה לשתיים');
  await page.click('#scale-plus');
  await pause(180);
  const triple = await value('scaleHandle');
  expect(triple.now === 3 && triple.text.includes('144') && triple.text.includes('פי 9'), 'מודל פי שלושה לא מחשב 144 ויחס תשע');
  await page.click('#scale-check');
  await pause(180);
  expect(!(await lesson()).ready, 'מקדם שלוש התקבל במשימת הכפלה');
  await page.click('#scale-minus');
  await pause(180);
  const square = await page.$eval('#scaledSquare', (el) => ({ w: Number(el.getAttribute('width')), h: Number(el.getAttribute('height')) }));
  expect(square.w === 144 && square.h === 144, 'המודל לא שמר ריבוע שצלעו כפולה');
  expect((await value('scaleHandle')).text.includes('פי 4'), 'ARIA אינו מציג יחס שטחים ארבע');
  expect((await lesson()).nextDisabled, 'המשך נפתח לפני אימות יחס השטחים');
  await page.click('#scale-check');
  await pause(180);
  await sceneSolved(3, 80);
  await shot('square-scale-buttons');
  await next(4);
  await quiz(4, 160);

  await sceneEntry(5, 'frameHandle', 1, 160);
  await pressOn('#frameHandle', 'Enter');
  expect(!(await lesson()).ready, 'עובי אחד התקבל למרות שטח מסגרת 36');
  await pressOn('#frame-plus', 'Enter');
  expect((await value('frameHandle')).now === 2, 'Enter על כפתור עובי לא פעל');
  const hole = await page.$eval('#innerHole', (el) => ({
    x: Number(el.getAttribute('x')), y: Number(el.getAttribute('y')),
    w: Number(el.getAttribute('width')), h: Number(el.getAttribute('height'))
  }));
  expect(hole.x === 113 && hole.y === 113 && hole.w === 176 && hole.h === 88, 'הפתח אינו שמונה על ארבע בעובי שתיים');
  expect((await value('frameHandle')).text.includes('64'), 'ARIA אינו מציג שטח מסגרת 64');
  await page.click('#frame-minus');
  await pause(180);
  expect((await value('frameHandle')).now === 1, 'כפתור הקטנת העובי אינו פועל');
  await pressOn('#frameHandle', 'ArrowRight');
  expect((await value('frameHandle')).now === 2 && (await lesson()).nextDisabled, 'החץ או תנאי הבדיקה אינם נכונים');
  await pressOn('#frameHandle', 'Enter');
  await sceneSolved(5, 160);
  await shot('uniform-frame-mixed-controls');
  await next(6);
  await quiz(6, 240);
  await quiz(7, 320);

  const finish = await lesson();
  expect(finish.idx === 8 && finish.mode === 'finish', 'לא הגענו ל־finish');
  expect(finish.total === 320 && finish.max === 320, `ניקוד הסיום הוא ${finish.total}/${finish.max}`);
  // Only the score decoration animates; solving and unlocking did not rely on any animation.
  await pause(1600);
  const displayed = await page.$eval('#scoreBig', (el) => Number(el.textContent));
  expect(displayed === 320, `מסך הסיום מציג ${displayed} ולא 320`);
  log(`שלב 8: סיום מלא ${finish.total}/${finish.max}, תצוגה ${displayed}`);
  await shot('finish-320');
}
