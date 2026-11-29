import { tools } from '../common.mjs';
export default async function (page, { vp, shot, wait, log }) {
  const t = tools(page, wait, vp, shot, log);
  await t.start();
  // step 1: similarity factor 2 (buttons step by 0.5).
  await t.click('#scalePlus', 1);
  await t.solved('scene1');
  await t.quiz('quiz2');
  // step 3: angles 50/60/70 with a base other than 4.
  await t.click('#angleAPlus', 2); await t.click('#basePlus', 2);
  await t.solved('scene3');
  await t.quiz('quiz4');
  // step 5: factor 3, guess 9, fill.
  await t.click('#copiesScalePlus', 2); await t.click('#guessPlus', 8);
  await t.click('#fillCopies');
  await wait(2500);
  await t.solved('scene5');
  await t.quiz('quiz6');
  await t.quiz('quiz7');
  await t.finish();
}
