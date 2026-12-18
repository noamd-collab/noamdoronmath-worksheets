/**
 * /webinar landing: approved copy, set date, registration form, sitemap.
 * Does not embed a second WebinarBanner; the shared header supplies the strip.
 * The page buttons stay on the form. The strip button goes to this page.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { listMainPagePaths } from '../src/lib/siteSitemaps.ts';
import { WEBINAR_HIDE_AFTER, WEBINAR_REGISTER_URL } from '../src/lib/webinarBanner.ts';

const pageUrl = new URL('../src/pages/webinar.astro', import.meta.url);
const page = readFileSync(pageUrl, 'utf8');
const banner = readFileSync(new URL('../src/components/WebinarBanner.astro', import.meta.url), 'utf8');
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLScRWIxicTIaUHAX70vbe3rgO374O3MBzvaWk0Q-nqFwhsymdw/viewform';
const WHEN = 'יום רביעי 23.12 · 20:15 · Google Meet · חינם';

function pageGlobKeysFromDisk(): string[] {
  const dir = fileURLToPath(new URL('../src/pages', import.meta.url));
  return readdirSync(dir)
    .filter((name) => name.endsWith('.astro'))
    .map((name) => `./${name}`);
}

describe('/webinar landing', () => {
  it('uses the site layout, the set date, and the approved registration form', () => {
    assert.match(page, /<BaseLayout/);
    assert.match(page, /וובינר חינמי: איך עובדים עם AI כמו מקצוענים\? \| נועם דורון/);
    assert.match(page, /וובינר חינמי בלייב למורים למתמטיקה: AI ישר מהשטח, עם נועם דורון\./);
    assert.equal(page.includes(WHEN), true);
    assert.equal((page.match(/whenParts/g) || []).length >= 2, true);
    assert.equal(WEBINAR_REGISTER_URL, FORM);
    assert.match(page, /WEBINAR_REGISTER_URL/);
    assert.equal((page.match(/target="_blank"/g) || []).length, 3);
    assert.equal((page.match(/rel="noopener"/g) || []).length, 3);
    assert.match(page, /href="\/teachers"/);
    assert.match(page, /src="\/brand\/meet_2026_official\.svg"/);
    assert.match(page, /להרשמה/);
    assert.match(page, /שריינו לי מקום בחינם/);
    assert.match(page, /הוובינר יוקלט, וההקלטה תישלח לנרשמים/);
    assert.equal(page.includes('טרם נקבע'), false);
    assert.equal(page.includes('נעדכן ברגע שיוחלט'), false);
    assert.match(page, /הוובינר הסתיים/);
    assert.match(page, /data-hide-after=\{WEBINAR_HIDE_AFTER\}/);
    assert.equal(WEBINAR_HIDE_AFTER, '2026-12-23T21:15:00+02:00');
    assert.match(page, /wb-is-ended/);
    assert.match(page, /webinarExpired/);
  });

  it('drops the unset-date copy and keeps the last-seats line honest', () => {
    assert.equal(page.includes('המועד ייקבע בקרוב'), false);
    assert.equal(page.includes('TODO(date)'), false);
    assert.equal(page.includes('יתווספו כאן'), false);
    assert.equal(page.includes('נעדכן כשהמועד יקבע'), false);
    assert.equal(page.includes('ברגע שהמועד נקבע'), false);
    assert.match(page, /const lastSeats = 'נותרו מקומות אחרונים לשידור החי — שריינו מקום עכשיו לפני שההרשמה נסגרת'/);
    assert.equal((page.match(/\{lastSeats\}/g) || []).length, 2);
    assert.equal(page.includes('נשארו 3'), false);
    assert.doesNotMatch(page, /נשארו\s+\d+/);
    assert.equal(page.includes('₪'), false);
    assert.equal(page.includes('WebinarBanner'), false);
    assert.equal(page.includes('href="/webinar"'), false);
  });

  it('joins the pages sitemap and sends the banner button to this page', () => {
    const paths = listMainPagePaths(pageGlobKeysFromDisk());
    assert.equal(paths.includes('/webinar'), true);
    assert.match(banner, /href="\/webinar"/);
    assert.equal(banner.includes('WEBINAR_REGISTER_URL'), false);
    assert.equal(banner.includes('target="_blank"'), false);
  });
});
