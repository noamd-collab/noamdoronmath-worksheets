/**
 * Homepage announcement for the new junior-high worksheet editions.
 * The old component remains available after its homepage slot changes.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('junior-high launch banner', () => {
  it('announces the new editions in its reusable component and links each grade hub', () => {
    const cmp = readFileSync(join(root, 'src/components/JuniorHighLaunchBanner.astro'), 'utf8');

    assert.match(cmp, /גרסה חדשה לגמרי עלתה לדפי חטיבת הביניים!/);
    assert.match(cmp, /לא אהבתם את הקודמים\? <span class="jh-launch__love">עכשיו תתכוננו להתאהב מחדש\.<\/span>/);
    assert.match(cmp, /href: '\/grade-7'/);
    assert.match(cmp, /href: '\/grade-8'/);
    assert.match(cmp, /href: '\/grade-9'/);
    assert.match(cmp, /כיתה ז׳/);
    assert.match(cmp, /כיתה ח׳/);
    assert.match(cmp, /כיתה ט׳/);
    assert.match(cmp, /data-junior-high-launch/);
    assert.match(cmp, /aria-label="לדפי העבודה החדשים"/);
    assert.match(cmp, /aria-label="סגירת ההודעה על הגרסה החדשה"/);
    assert.match(cmp, /aria-hidden="true"/);
    assert.match(cmp, /prefers-reduced-motion:\s*reduce/);
    assert.match(cmp, /html\.nd-motion-off/);
    assert.match(cmp, /html\.noam-a11y-motion/);
    assert.match(cmp, /data-nd-motion/);
    assert.doesNotMatch(cmp, /<h1\b/);
  });
});

describe('homepage teacher advertisement', () => {
  it('presents the worksheet tools and links to the teacher area above the seasonal greeting', () => {
    const index = readFileSync(join(root, 'src/pages/index.astro'), 'utf8');
    const ad = readFileSync(join(root, 'src/components/TeachersAdvertisement.astro'), 'utf8');
    assert.doesNotMatch(index, /<JuniorHighLaunchBanner/);
    assert.equal((index.match(/<TeachersAdvertisement \/>/g) || []).length, 1);
    assert.match(index, /<TeachersAdvertisement \/>[\s\S]*?<KislevGreeting \/>[\s\S]*?<h1/);
    assert.equal((index.match(/<h1\b/g) || []).length, 1);
    assert.match(ad, /href="\/teachers"/);
    assert.match(ad, /חדש באזור המורים!/);
    assert.match(ad, /דף עבודה/);
    assert.match(ad, /תשובות לבחירה/);
    assert.match(ad, /Word/);
    assert.match(ad, /aria-label="סגירת הפרסומת לאזור המורים"/);
    assert.doesNotMatch(ad.split('<style>')[0], /[%₪]|הנחה|חידוש|מבצע|role="timer"|href="\/payment/);
  });
});
