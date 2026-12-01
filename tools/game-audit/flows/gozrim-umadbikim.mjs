import { tools } from '../common.mjs';
export default async function (page, { vp, shot, wait, log }) {
  const t = tools(page, wait, vp, shot, log);
  await t.start();
  // step 1: base 8, height 3 -> 24, then cut and move.
  await t.click('#paraaPlus', 3); await t.click('#paraCut');
  await t.solved('scene1');
  await t.quiz('quiz2');
  // step 3: short base 2, long base 6, height 5 -> single area (2+6)*5/2 = 20; twice is 40.
  await t.click('#trapaMinus'); await t.click('#trapbPlus', 1); await t.click('#traphPlus', 3); await t.click('#trapJoin');
  await t.solved('scene3');
  await t.quiz('quiz4');
  // step 5: clean horizontal split at 5, then complete and subtract.
  await t.click('#lcutPlus', 3); await t.click('#lComplete');
  await t.solved('scene5');
  await t.quiz('quiz6');
  await t.quiz('quiz7');
  await t.finish();
}
