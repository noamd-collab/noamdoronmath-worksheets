import { tools } from '../common.mjs';
export default async function (page, { vp, shot, wait, log }) {
  const t = tools(page, wait, vp, shot, log);
  await t.start();
  // Definition: two opposite parallel pairs; top side 160 -> 200.
  await t.click('#topPlus', 2);
  await t.click('#bothPairs');
  await t.solved('scene1');
  await t.quiz('quiz2');
  // General parallelogram: adjacent sides 6 and 4, angle 60, perimeter 20.
  await t.click('#aPlus', 2);
  await t.click('#bMinus');
  await t.click('#alphaMinus', 2);
  await t.solved('scene3');
  await t.quiz('quiz4');
  // Both diagonals bisect: A=C=3, B=D=2; justify by SAS, no special shape needed.
  await t.click('#chooseC'); await t.click('#distancePlus');
  await t.click('#chooseD'); await t.click('#distancePlus');
  await t.click('#proveSAS');
  await t.solved('scene5');
  await t.quiz('quiz6');
  await t.quiz('quiz7');
  await t.finish();
}
