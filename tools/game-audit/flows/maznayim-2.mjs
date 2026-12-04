/** Play all 13 balance activities with keyboard controls and check the scored answers. */
export default async function (page, { vp, shot, log }) {
  const expect = (ok, message) => { if (!ok) throw new Error('flow: ' + message); };
  const note = () => page.$eval('#sceneNote', (el) => el.textContent.trim());
  const step = () => page.evaluate(() => window.__lesson.state.idx);
  const focus = (selector) => page.$eval(selector, (el) => el.focus());
  const activate = async (selector) => {
    await focus(selector);
    await page.keyboard.press('Enter');
  };
  const next = async () => {
    const before = await step();
    await activate('#next');
    expect(await step() === before + 1, 'cannot advance from step ' + before);
  };
  const solved = async (name) => {
    expect(await page.evaluate(() => window.__lesson.state.sceneReady), name + ' not solved');
    await shot(name);
    await next();
  };
  const checkNote = async (pattern) => {
    const text = await note();
    expect(pattern.test(text), 'unexpected feedback: ' + text);
  };
  const arrows = async (selector, key, times, value) => {
    await focus(selector);
    for (let i = 0; i < times; i++) await page.keyboard.press(key);
    await page.waitForFunction((sel, expected) =>
      document.querySelector(sel).getAttribute('aria-valuenow') === String(expected),
    { timeout: 4000 }, selector, value);
  };
  const chooseCard = async (answer) => {
    const id = await page.$$eval('#sceneSvg g[role="button"]', (cards, value) =>
      cards.find((card) => card.getAttribute('aria-label').endsWith(': ' + value))?.id, answer);
    expect(id, 'missing card: ' + answer);
    await activate('#' + id);
  };
  const quiz = async (answer) => {
    const id = await page.$$eval('#opts button', (buttons, value) =>
      buttons.find((button) => button.textContent.trim() === value)?.id, answer);
    expect(id, 'missing quiz option: ' + answer);
    await activate('#' + id);
    expect(await page.evaluate(() => window.__lesson.state.done), 'quiz rejected: ' + answer);
    await next();
  };

  await next();
  await activate('#divBtn');
  await checkNote(/היחידות/);
  await arrows('#hLu', 'ArrowLeft', 2, 2);
  await activate('#s1uMinus');
  await activate('#s1uMinus');
  await activate('#divBtn');
  await activate('#chkBtn');
  await solved('scene1');
  await quiz('x = 4');

  await activate('#divBtn');
  await checkNote(/בשני האגפים/);
  await arrows('#hLb', 'ArrowLeft', 1, 4);
  await arrows('#hRb', 'ArrowDown', 1, 0);
  await arrows('#hRu', 'ArrowLeft', 2, 9);
  await activate('#divBtn');
  await activate('#chkBtn');
  await solved('scene2');
  await quiz('x = 3');

  // The classification activity must stay on the same scene until all three verdicts are correct.
  await activate('#next');
  expect(await step() === 5, 'advanced past incomplete classification');
  await focus('#c0');
  await page.keyboard.press('ArrowDown');
  expect(await page.evaluate(() => document.activeElement.id) === 'c1', 'card arrow did not move focus');
  await chooseCard('פתרון אחד');
  await chooseCard('אינסוף פתרונות');
  await checkNote(/שקרית/);
  await chooseCard('אין פתרון');
  await chooseCard('אינסוף פתרונות');
  await solved('scene3');
  await quiz('אין פתרון');
  await quiz('6');

  await chooseCard('2x − 3 + 5 = x + 4');
  await checkNote(/כפלת רק את x/);
  for (const answer of ['2x − 6 + 5 = x + 4', '2x − 1 = x + 4', 'x − 1 = 4', 'x = 5', '9 = 9']) {
    await chooseCard(answer);
  }
  await solved('scene4');
  await quiz('2x − 1');
  await quiz('x = 5');

  await chooseCard('−2x − 1 = x + 20');
  await checkNote(/\+6.*−6/);
  for (const answer of ['−2x + 11 = x + 20', '11 = 3x + 20', '−9 = 3x', 'x = −3', '17 = 17']) {
    await chooseCard(answer);
  }
  await solved('scene5');
  await quiz('x = −3');
  await quiz('לא פתרון: שמאל 14, ימין 15');

  const report = await page.evaluate(() => window.__lesson.report());
  expect(await step() === 14, 'did not reach the finish screen');
  expect(report.rows.length === 8 && report.rows.every((row) => row.lv === 'strong'), 'incomplete quiz report');
  expect(report.total === 640, 'incorrect total: ' + report.total);
  log(vp + ' completed 5 scenes and 8 quizzes, total ' + report.total);
}
