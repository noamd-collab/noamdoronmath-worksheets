import test from 'node:test';
import assert from 'node:assert/strict';
import { canStartTeacherPayment, teacherPricingOffer } from '../src/lib/teacherPricingOffer';
import { PLANS } from '../src/lib/checkout';
import { GET, POST } from '../src/pages/api/checkout';

const preview = 'https://abc123-noam-math-astro-poc-amiramnoam-130a.wix-site-host.com';
const canonical = 'https://www.noamdoronmath.co.il';
const december = Date.parse('2026-12-15T00:00:00Z');

test('the new-joiner example uses Israel boundaries; regular Grow prices stay fixed', () => {
  for (const [time, active] of [
    ['2026-11-30T21:59:59.999Z', false], ['2026-11-30T22:00:00Z', true],
    ['2026-12-31T21:59:59.999Z', true], ['2026-12-31T22:00:00Z', false],
  ] as const) {
    const offer = teacherPricingOffer(new URL(preview), Date.parse(time));
    assert.equal(offer.launchPreview, active);
    assert.deepEqual([offer.monthly.price, offer.monthly.renewalPrice, offer.yearly.price], active ? [30, 39, 300] : [39, 39, 400]);
  }
  for (const url of [canonical + '/payment?promo=true', 'https://another-project.wix-site-host.com']) {
    const offer = teacherPricingOffer(new URL(url), december);
    assert.equal(offer.launchPreview, false);
    assert.equal(offer.monthly.price, PLANS.monthly.price);
    assert.equal(offer.yearly.price, PLANS.yearly.price);
  }
});

test('Wix forwarding resolves the preview and preview checkout cannot return a real payment link', async () => {
  const headers = { 'x-wix-forwarded-url': preview + '/api/checkout' };
  const request = new Request('http://internal.invalid/api/checkout', { headers });
  assert.equal(teacherPricingOffer(request, december).launchPreview, true);
  for (const req of [request, new Request(preview + '/api/checkout', { headers: { 'x-wix-forwarded-url': canonical } }),
    new Request('http://127.0.0.1:4321/api/checkout')]) {
    assert.equal(canStartTeacherPayment(req), false);
    const ctx = { request: req, locals: {growPurchaseReady: true} } as Parameters<typeof POST>[0];
    const refused = await POST(ctx);
    assert.equal(refused.status, 403);
    assert.equal((await refused.json()).code, 'PREVIEW_ONLY');
    assert.equal((await (await GET(ctx)).json()).configured, false);
  }
  assert.equal(canStartTeacherPayment(new Request(canonical + '/api/checkout')), true);
});
