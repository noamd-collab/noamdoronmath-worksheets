import { tools } from '../common.mjs';
export default async function (page, { vp, shot, wait, log }) {
  const t = tools(page, wait, vp, shot, log);
  await t.start();
  // step 1: rhombus A=C=2, B=D=3 with perpendicular diagonals (theta 90), then
  // rectangle A=C=B=D=3 with equal diagonals at theta 60. Start A=3,B=2,C=3,D=2,theta=60.
  await t.click('#chooseA'); await t.click('#distanceMinus');
  await t.click('#chooseB'); await t.click('#distancePlus');
  await t.click('#chooseC'); await t.click('#distanceMinus');
  await t.click('#chooseD'); await t.click('#distancePlus');
  await t.click('#thetaPlus', 2);
  // rectangle: all four halves 2 -> square at 90, then back to 60 -> rectangle.
  await t.click('#chooseB'); await t.click('#distanceMinus');
  await t.click('#chooseD'); await t.click('#distanceMinus');
  await t.click('#thetaMinus', 2);
  await t.solved('scene1');
  await t.quiz('quiz2');
  // step 3: rhombus with a 60 degree angle: make b=4 then alpha 90 -> 60.
  await t.click('#bMinus');
  await t.click('#alphaMinus', 2);
  await t.solved('scene3');
  await t.quiz('quiz4');
  // step 5: kite, area 24, not a rhombus: d1=6, d2=8, crossing t=4.
  await t.click('#d2Plus', 4); await t.click('#tPlus', 1);
  await t.solved('scene5');
  await t.quiz('quiz6');
  await t.quiz('quiz7');
  await t.finish();
}
