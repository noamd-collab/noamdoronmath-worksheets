/**
 * Homepage Fourier panel: the mirror of the Möbius panel beside the cat film.
 * The circles must really redraw the letters, and the panel must follow the
 * same placement and motion rules as the Möbius panel.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildFourier, evalContour } from '../src/lib/fourier/fourierHebrew.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function worstMeanError(terms: number) {
  const F = buildFourier(undefined, { terms });
  let worst = 0;
  let worstPoint = 0;
  for (const c of F.contours) {
    let sum = 0;
    for (let k = 0; k < c.N; k++) {
      const [x, y] = evalContour(c, k / c.N);
      const e = Math.hypot(x - c.pts[2 * k], y - c.pts[2 * k + 1]);
      sum += e;
      worstPoint = Math.max(worstPoint, e);
    }
    worst = Math.max(worst, sum / c.N);
  }
  return { F, worst, worstPoint };
}

describe('Fourier machine', () => {
  it('writes the 16 letters of the name, right to left in reading order', () => {
    const F = buildFourier();
    assert.equal(F.letters.map((l: { ch: string }) => l.ch).join(''), 'נועםדורוןמתמטיקה');
    assert.ok(F.contours.length >= F.letters.length);
    for (let i = 1; i < F.seg.length; i++) assert.ok(F.seg[i].t0 >= F.seg[i - 1].t1 - 1e-9);
    assert.ok(F.endDraw > 20 && F.endDraw < 60, `one pass takes ${F.endDraw}s`);
  });

  it('with K = 40 the circles land on the sampled outline (units of 1000 per em)', () => {
    const { worst, worstPoint } = worstMeanError(40);
    assert.ok(worst < 3, `mean error ${worst}`);
    assert.ok(worstPoint < 15, `largest error ${worstPoint}`);
  });

  it('fewer terms give a rougher letter', () => {
    assert.ok(worstMeanError(4).worst > 5 * worstMeanError(40).worst);
  });
});

describe('homepage placement', () => {
  const card = readFileSync(join(root, 'src/components/InstagramFeaturedReel.astro'), 'utf8');
  const panel = readFileSync(join(root, 'src/components/FourierHebrewEmbed.astro'), 'utf8');

  it('sits after the Möbius panel, on the other side of the film', () => {
    assert.match(card, /import FourierHebrewEmbed from '\.\/FourierHebrewEmbed\.astro';/);
    assert.ok(card.indexOf('<MobiusBloomEmbed />') < card.indexOf('<FourierHebrewEmbed />'));
    assert.ok(card.indexOf('<FourierHebrewEmbed />') < card.indexOf('class="ig-feature__profile"'));
    assert.match(panel, /grid-column: 1; grid-row: 2; justify-self: start;[^}]*width: min\(290px, 100%\)/);
    assert.match(panel, /aspect-ratio: 1 \/ 1/);
  });

  it('loads lazily and follows the site motion setting and its own pause button', () => {
    assert.match(panel, /<aside hidden class="fhe"/);
    assert.match(panel, /await import\('\.\.\/lib\/fourier\/fourierHebrew\.js'\)/);
    assert.match(panel, /sitePrefersReducedMotion/);
    assert.match(panel, /aria-pressed="false"/);
    assert.match(panel, /האנימציה מושהית בהגדרות הנגישות/);
    assert.match(panel, /scene\?\.dispose\(\)/);
  });
});
