import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { wixPicture } from '../src/lib/wixResponsiveImage';

const COVER =
  'https://static.wixstatic.com/media/d8e7ad_42e8e4b86e3340feb100a4d664c2268e~mv2.png/v1/fill/w_1000,h_563,al_c,q_90,usm_0.66_1.00_0.01/d8e7ad_42e8e4b86e3340feb100a4d664c2268e~mv2.png';

describe('wix responsive images', () => {
  it('builds avif and webp srcsets without upscaling', () => {
    const picture = wixPicture(COVER);
    assert.ok(picture);
    assert.equal(picture.width, 1000);
    assert.equal(picture.height, 563);
    assert.match(picture.avifSrcSet, /w_480,h_270,al_c,q_75,enc_avif\/.+~mv2\.avif 480w/);
    assert.match(picture.avifSrcSet, / 768w/);
    assert.match(picture.avifSrcSet, /w_1000,h_563.+ 1000w/);
    assert.equal(picture.avifSrcSet.includes('w_1200'), false);
    assert.match(picture.webpSrcSet, /enc_webp\/.+~mv2\.webp 768w/);
    assert.match(picture.preloadHref, /w_768,h_432,al_c,q_75,enc_avif/);
  });

  it('leaves non-Wix urls alone', () => {
    assert.equal(wixPicture('/design-exact/assets/doodles/kite.webp'), null);
    assert.equal(wixPicture('https://example.com/photo.png'), null);
  });
});
