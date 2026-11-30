import { tools } from '../common.mjs';
export default async function (page, { vp, shot, wait, log }) {
  const t = tools(page, wait, vp, shot, log);
  await t.start();
  // step 1: a full roll at radius 1, then radius 2, then radius 1 again.
  await t.click('#rollFull'); await t.click('#wheelRPlus'); await t.click('#rollFull'); await t.click('#rollEighth'); await t.click('#wheelRMinus'); await t.click('#rollFull');
  await t.solved('scene1');
  await t.quiz('quiz2');
  // step 3: radius 3 and 32 sectors, arranged.
  await t.click('#sectorRPlus', 2); await t.click('#sectors32'); await t.click('#arrangeSectors');
  await t.solved('scene3');
  await t.quiz('quiz4');
  // step 5: unfold, radius 3, height 4 -> 36π.
  await t.click('#unfoldCylinder'); await t.click('#cylRPlus', 2); await t.click('#cylHPlus', 2);
  await t.solved('scene5');
  await t.quiz('quiz6');
  await t.quiz('quiz7');
  await t.finish();
}
