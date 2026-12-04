import { tools } from '../common.mjs';
export default async function (page, { vp, shot, wait, log }) {
  const t = tools(page, wait, vp, shot, log);
  await t.start();
  // step 1: 80 -> 68 is -15%. Arrows step by 1, PageDown by 5.
  await t.focus('#priceHandle');
  await t.press('PageDown', 3);
  await t.solved('scene1');
  await t.quiz('quiz2');
  // step 3: +25% of 40 -> 50 (the handle steps by 1).
  await t.focus('#newHandle');
  await t.press('ArrowRight', 10);
  await t.solved('scene3');
  await t.quiz('quiz4');
  // step 5: first +10 then -10, then +25 then -20 to return to the original price.
  await t.click('[data-key="p1"][data-delta="5"]', 2); await t.click('[data-key="p2"][data-delta="-5"]', 2);
  await t.click('[data-key="p1"][data-delta="5"]', 3); await t.click('[data-key="p2"][data-delta="-5"]', 2);
  await t.solved('scene5');
  await t.quiz('quiz6');
  // 72/800 = 9%, whereas 25/125 = 20%.
  await t.focus('#handleA'); await t.press('PageUp', 3);
  await t.focus('#handleB'); await t.press('PageUp');
  await t.click('[data-choice="b"]');
  await t.solved('scene7');
  // 120 × 1.25 = 150.
  await t.focus('#beforeHandle'); await t.press('PageUp', 4);
  await t.click('[data-check]');
  await t.solved('scene8');
  // Raising 20 to 50 is a 150% increase.
  await t.focus('#overHandle'); await t.press('PageUp', 3);
  await t.click('[data-check]');
  await t.solved('scene9');
  await t.quiz('quiz10');
  await t.finish();
}
