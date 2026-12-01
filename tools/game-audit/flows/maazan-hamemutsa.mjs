import { tools } from '../common.mjs';
export default async function (page, { vp, shot, wait, log }) {
  const t = tools(page, wait, vp, shot, log);
  await t.start();
  // step 1: [3,7,4,9,2] -> all 5. Buttons pick the source, then the target.
  // 3 gives 2 to 0; 3 gives 1 to 2 and 1 to 4; 1 gives 2 to 4.
  const moves = [[3, 0], [3, 0], [3, 2], [3, 4], [1, 4], [1, 4]];
  for (const [from, to] of moves) { await t.click(`#towerButton${from}`); await t.click(`#towerButton${to}`); }
  await t.solved('scene1');
  await t.quiz('quiz2');
  // step 3: 6, 8, 10, x with mean 9 -> x = 12.
  await t.click('#missingPlus', 12);
  await t.solved('scene3');
  await t.quiz('quiz4');
  // step 5: keep the sum 25 and make the range 4: [1,9,5,2,8] -> [3,7,5,3,7].
  await t.click('#studentChip0'); await t.click('#spreadPlus', 2);
  await t.click('#studentChip1'); await t.click('#spreadMinus', 2);
  await t.click('#studentChip3'); await t.click('#spreadPlus', 1);
  await t.click('#studentChip4'); await t.click('#spreadMinus', 1);
  await t.solved('scene5');
  await t.quiz('quiz6');
  await t.quiz('quiz7');
  await t.finish();
}
