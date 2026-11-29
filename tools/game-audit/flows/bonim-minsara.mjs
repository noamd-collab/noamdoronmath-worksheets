import { tools } from '../common.mjs';
export default async function (page, { vp, shot, wait, log }) {
  const t = tools(page, wait, vp, shot, log);
  await t.start();
  // step 1: a=4, b=2, H=3 -> 8 per layer, volume 24.
  await t.click('#layersaPlus', 2);
  await t.click('#layersHPlus', 1);
  await t.solved('scene1');
  await t.quiz('quiz2');
  // step 3: the box must be 60 before the cut so the prism is 30: p=4 (2+2), q=3, H=5.
  await t.click('#cutpPlus', 2);
  await t.click('#cutBtn');
  await t.solved('scene3');
  await t.quiz('quiz4');
  // step 5: H=5 gives 12*5+12=72; unfold, then count all five faces.
  await t.click('#netHPlus', 1);
  await t.click('#unfoldBtn');
  await t.click('#face0'); await t.click('#face1'); await t.click('#face2'); await t.click('#face3'); await t.click('#face4');
  await t.solved('scene5');
  await t.quiz('quiz6');
  await t.quiz('quiz7');
  await t.finish();
}
