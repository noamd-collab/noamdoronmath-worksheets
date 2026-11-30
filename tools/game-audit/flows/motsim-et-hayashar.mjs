import { tools } from '../common.mjs';
export default async function (page, { vp, shot, wait, log }) {
  const t = tools(page, wait, vp, shot, log);
  await t.start();
  // step 1: x-intercept 3, y-intercept 6.
  await t.click('#intaPlus', 2); await t.click('#intbPlus', 4);
  await t.solved('scene1');
  await t.quiz('quiz2');
  // step 3: both points on y = 2x - 1. A (0,2) -> (0,-1); B (3,2) -> (2,3).
  await t.click('#chooseA'); await t.click('#pointMoveDown', 3);
  await t.click('#chooseB'); await t.click('#pointMoveLeft'); await t.click('#pointMoveUp');
  await t.solved('scene3');
  await t.quiz('quiz4');
  // step 5: h = -3, k = 4 -> area 12 in the second quadrant.
  await t.click('#parhMinus', 5); await t.click('#parkPlus', 1);
  await t.solved('scene5');
  await t.quiz('quiz6');
  await t.quiz('quiz7');
  await t.finish();
}
