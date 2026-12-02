/** בדיקת שורשים מלאה ללא מחוות מצביע; סצנת האומדן נפתרת במקלדת. */
export default async function (page, { vp, shot, wait, log }) {
  const expect = (condition, message) => { if (!condition) throw new Error(`square-roots-grade9 flow: ${message}`); };
  const state = () => page.evaluate(() => ({
    index: window.__lesson.state.idx,
    mode: window.__lesson.steps[window.__lesson.state.idx].mode,
    ready: window.__lesson.state.sceneReady,
    done: window.__lesson.state.done,
    score: window.__lesson.report().total,
    root: document.querySelector('#rootHandle')?.getAttribute('aria-valuenow') || null,
    focused: document.activeElement?.id || document.activeElement?.getAttribute('role') || null
  }));
  const advance = async (why) => {
    await page.click('#next');
    await wait(600);
    const current = await state();
    log(`${why}; שלב ${current.index}, ${current.mode}, ניקוד ${current.score}`);
    return current;
  };
  const solveQuiz = async (name) => {
    let current = await state();
    expect(current.mode === 'quiz', `${name}: לא הגעתי לחידון`);
    const correct = await page.evaluate(() => {
      const active = window.__lesson.steps[window.__lesson.state.idx];
      return active.opts.findIndex((option) => option.c === true);
    });
    expect(correct >= 0, `${name}: התשובה הנכונה לא נמצאה בנתוני המשחק`);
    await page.click(`#opt${correct}`);
    await wait(650);
    current = await state();
    log(`${name}: נבחרה אפשרות ${correct + 1} לפי נתוני המשחק; ${current.done ? 'נפתר' : 'לא נפתר'}, ניקוד ${current.score}`);
    expect(current.done, `${name}: בחירת התשובה לא פתרה את החידון`);
    return advance(`${name}: ממשיכים`);
  };
  let current = await state();
  expect(current.index === 0 && current.mode === 'intro', 'המשחק לא התחיל בפתיחה');
  log(`פתיחה: ${await page.$eval('#title', (node) => node.textContent.trim())}`);
  current = await advance('מעבר לפתיחה');
  expect(current.index === 1 && current.mode === 'scene', 'שלב 1 אינו סצנת אומדן');
  await page.evaluate(() => document.querySelector('#rootHandle').focus());
  for (let i = 0; i < 3; i += 1) {
    await page.keyboard.press('ArrowRight');
    await wait(180);
    current = await state();
    log(`סצנה 1 — חץ ימינה ${i + 1}/3: √20 מסומן כ־${current.root}, נפתר ${current.ready}`);
  }
  expect(current.root === '4.5' && current.ready, `הניווט במקלדת לא פתר את אומדן √20: ערך ${current.root}, נפתר ${current.ready}, מיקוד ${current.focused}`);
  await shot('roots-keyboard-estimate');
  current = await advance('סצנת האומדן הושלמה במקלדת');
  expect(current.index === 2, 'לא הגעתי לחידון השורש השלם');
  current = await solveQuiz('חידון 1 — √49');
  expect(current.index === 3 && current.mode === 'scene', 'לא הגעתי לסצנת פירוק הגורם');
  await page.click('[data-factor="right"]');
  await wait(500);
  current = await state();
  log(`סצנת √12: ${current.ready ? 'הושלמה' : 'לא הושלמה'} באמצעות הכפתור הנכון`);
  expect(current.ready, 'בחירת הפירוק הנכון של √12 לא פתרה את הסצנה');
  await shot('roots-factorization');
  current = await advance('סצנת הפירוק הושלמה');
  expect(current.index === 4, 'לא הגעתי לחידון האומדן השני');
  current = await solveQuiz('חידון 2 — √30');
  expect(current.index === 5 && current.mode === 'scene', 'לא הגעתי לסצנת השורש הראשי');
  await page.click('#rootPositive');
  await wait(500);
  current = await state();
  log(`סצנת √36: ${current.ready ? 'הושלמה' : 'לא הושלמה'} בבחירת השורש הראשי החיובי`);
  expect(current.ready, 'בחירת השורש הראשי לא פתרה את הסצנה');
  current = await advance('סצנת השורש הראשי הושלמה');
  expect(current.index === 6, 'לא הגעתי לחידון פישוט √50');
  current = await solveQuiz('חידון 3 — √50');
  expect(current.index === 7 && current.mode === 'quiz', 'לא הגעתי לחידון שורש הסכום');
  current = await solveQuiz('חידון 4 — √(4 + 5)');
  expect(current.index === 8 && current.mode === 'finish', 'לא הגעתי לסיום לאחר ארבעת החידונים');
  const total = await page.evaluate(() => window.__lesson.report().total);
  log(`סיום: ${total}/320`);
  expect(total === 320, `הציון הסופי ${total}, במקום 320`);
  await shot('roots-finish-320');

  await page.click('#bonusToggle');
  await wait(250);
  const runBonus = async (round) => {
    const prompt = await page.$eval('[data-number]', (node) => node.textContent.trim());
    const number = Number(prompt.replace('√', ''));
    expect(Number.isInteger(number) && number >= 4 && number <= 100, `bonus ${round}: מספר מחוץ לטווח 4–100: ${prompt}`);
    const target = Math.floor(Math.sqrt(number));
    const currentGuess = await page.$eval('[data-guess]', (node) => Number(node.textContent.trim()));
    const delta = target - currentGuess;
    expect(delta >= 0 && delta <= 12, `bonus ${round}: התשובה מחוץ לטווח הצעדן`);
    for (let i = 0; i < delta; i += 1) {
      await page.click('[data-guess-step="1"]');
      await wait(80);
    }
    await page.click('[data-check]');
    await wait(250);
    const proof = await page.$eval('[data-forms]', (node) => ({ hidden: node.hidden, text: node.textContent.trim() }));
    expect(!proof.hidden && proof.text.includes(String(number)), `bonus ${round}: לא הוצג נימוק תקין למספר ${number}`);
    log(`bonus ${round}: ${prompt}; נבחר ${target}; הוכחה ${proof.text}`);
    await shot(`roots-bonus-${round}`);
  };
  await runBonus(1);
  for (let round = 2; round <= 3; round += 1) {
    await page.click('[data-roll]');
    await wait(180);
    await runBonus(round);
  }
  const finalState = await state();
  expect(finalState.index === 8 && finalState.score === 320, 'בדיקת bonus שינתה את מצב הסיום או הניקוד');
  log('ה-flow הושלם: 9 שלבים, ארבעה חידונים, סצנת מקלדת, bonus בשלושה תרגילים וציון 320/320');
}
