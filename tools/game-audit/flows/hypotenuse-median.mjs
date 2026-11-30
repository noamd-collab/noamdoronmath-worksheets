/** בדיקת משחק התיכון ליתר ללא מחוות מצביע. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (condition, message) => { if (!condition) throw new Error(`hypotenuse-median flow: ${message}`); };
  const readState = () => page.evaluate(() => ({
    index: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    score: window.__lesson.report().total,
    position: document.querySelector('#medianHandle')?.getAttribute('aria-valuenow') || null
  }));
  const next = async (why) => {
    await page.click('#next');
    await wait(700);
    const state = await readState();
    log(`${why}; עבר לשלב ${state.index}, ${state.mode}, ניקוד ${state.score}`);
    return state;
  };
  const solveQuiz = async (label) => {
    const state = await readState();
    expect(state.mode === 'quiz', `${label}: לא הגעתי לחידון`);
    const correctIndex = await page.evaluate(() => {
      const active = window.__lesson.steps[window.__lesson.state.idx];
      return active.opts.findIndex((option) => option.c === true);
    });
    expect(correctIndex >= 0, `${label}: לא נמצאה תשובה נכונה בנתוני העמוד`);
    await page.click(`#opt${correctIndex}`);
    await wait(700);
    const after = await readState();
    log(`${label}: נבחרה התשובה הנכונה שנקראה מהעמוד; החידון ${after.done ? 'הושלם' : 'לא הושלם'}, ניקוד ${after.score}`);
    expect(after.done, `${label}: בחירת התשובה לא השלימה את החידון`);
    return next(`${label}: ממשיכים`);
  };
  const arrow = async (key, count, label) => {
    for (let i = 0; i < count; i += 1) {
      await page.keyboard.press(key);
      await wait(180);
      const state = await readState();
      log(`${label}: ${key} ${i + 1}/${count}; M=${state.position}, ניקוד ${state.score}`);
    }
  };

  const start = await readState();
  expect(start.index === 0 && start.mode === 'intro', 'המשחק לא התחיל במסך הפתיחה');
  log(`פתיחה: ${await page.$eval('#title', (node) => node.textContent.trim())}`);
  let state = await next('מתחילים');
  expect(state.index === 1 && state.mode === 'scene', 'שלב 1 אינו סצנת אמצע היתר');

  await page.evaluate(() => document.querySelector('#medianHandle').focus());
  log('מיקוד במקלדת בידית M');
  await arrow('ArrowRight', 2, 'פתרון סצנה 1 במקלדת');
  state = await readState();
  expect(state.position === '5' && state.ready, 'חיצי המקלדת לא מיקמו את M באמצע ולא פתרו את הסצנה');
  await shot('midpoint-keyboard');
  state = await next('סצנה 1 נפתרה במקלדת');
  expect(state.index === 2, 'לא עברתי לשאלת אורך התיכון');

  state = await solveQuiz('חידון 1 — היתר מהתיכון');
  expect(state.index === 3 && state.mode === 'scene', 'לא הגעתי לסצנת יתר 18');
  await page.evaluate(() => document.querySelector('#medianHandle').focus());
  log('מיקוד במקלדת בידית M של סצנה 3');
  await arrow('ArrowLeft', 2, 'פתרון מיקום בסצנה 3 במקלדת');
  state = await readState();
  expect(state.position === '5' && !state.ready, 'המיקום לא הגיע לאמצע, או שהסצנה נפתרה ללא נימוק');
  await page.click('[data-proof="correct"]');
  await wait(700);
  state = await readState();
  log(`נבחר נימוק המשפט הישיר; סצנה 3 ${state.ready ? 'הושלמה' : 'לא הושלמה'}, ניקוד ${state.score}`);
  expect(state.ready, 'הנימוק הנכון לא השלים את סצנה 3');
  await shot('hypotenuse-18-reason');
  state = await next('סצנה 3 הושלמה עם נימוק');
  expect(state.index === 4, 'לא הגעתי לחידון תנאי המשפט');

  state = await solveQuiz('חידון 2 — תנאי המשפט הישיר');
  expect(state.index === 5 && state.mode === 'scene', 'לא הגעתי לסצנת המשפט ההפוך');
  await page.click('#converseYes');
  await wait(700);
  state = await readState();
  log(`סצנת המשפט ההפוך: ${state.ready ? 'הושלמה' : 'לא הושלמה'}, ניקוד ${state.score}`);
  expect(state.ready, 'בחירת המשפט ההפוך לא השלימה את הסצנה');
  state = await next('המשפט ההפוך זוהה');
  expect(state.index === 6, 'לא הגעתי לחידון המשפט ההפוך');

  state = await solveQuiz('חידון 3 — זווית C');
  expect(state.index === 7 && state.mode === 'quiz', 'לא הגעתי לחידון היתר');
  state = await solveQuiz('חידון 4 — היתר מהתיכון');
  expect(state.index === 8 && state.mode === 'finish', 'לא הגעתי למסך הסיום');
  const total = await page.evaluate(() => window.__lesson.report().total);
  log(`סיום: ציון ${total}/320`);
  expect(total === 320, `הציון הסופי הוא ${total}, במקום 320`);
  await shot('finish-320');
}
