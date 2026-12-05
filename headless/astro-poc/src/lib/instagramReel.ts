/**
 * Homepage film slot. It is the place that held Eliyahu's game promo cards
 * (removed in PR 625). PR 654 put the Instagram block here.
 *
 * The approved cat explainer is cat_final.mp4 (39,286,198 bytes,
 * md5 d3369b4ff03472654049d02025397d3a, 1080×1920, 136.6s). It is not in this
 * repo. Hosting it the way the grade-8 statistics film is hosted would copy
 * it from public/ into the Astro build. @wix/astro-wix-hosting-adapter serves
 * those files as Cloudflare static assets, and Cloudflare's per-file cap is
 * 25 MiB. The Wix worker payload budget is 19,500,000 bytes, so the mp4 must
 * not be imported into a server module either. Wix Media Manager accepts a
 * video this size, and uploading there needs site credentials, which this
 * change does not use. Until that upload exists, the slot embeds a reel from
 * INSTAGRAM_REEL_URLS. The cat explainer is https://www.instagram.com/reel/DgOvjmyF-U9/
 * Reels the owner already deleted stay unset.
 *
 * The homepage is server-rendered. featuredReelUrl() runs on each request, so
 * the chosen permalink follows the Jerusalem date and changes without a new
 * deploy. A single constant baked into the HTML never did.
 */
export const INSTAGRAM_FEATURED_REEL_URL = 'https://www.instagram.com/reel/DgOvjmyF-U9/';

/**
 * Verified permalinks from @noamdoronmath, oldest-stable first.
 * Instagram's public profile answers with a login wall from this environment,
 * so newer reels are not listed until a real permalink is confirmed.
 */
export const INSTAGRAM_REEL_URLS: readonly string[] = [INSTAGRAM_FEATURED_REEL_URL];

/** One reel stays up for this many Jerusalem calendar days. */
export const REEL_ROTATION_DAYS = 2;

const JERUSALEM_TZ = 'Asia/Jerusalem';

export const INSTAGRAM_PROFILE_URL = 'https://www.instagram.com/noamdoronmath/';

/** Approved still of the cat explainer. Small enough for public/. */
export const CAT_FILM_POSTER = '/films/cat-recognition/poster.jpg';

export const CAT_FILM_TITLE = 'איך מחשב מזהה חתול? רק עם מתמטיקה של חטיבה';

export const CAT_FILM_AI_NOTE = 'הסרטון נוצר באמצעות AI';

const REEL_PERMALINK =
  /^https:\/\/www\.instagram\.com\/(?:reel|p|tv)\/[A-Za-z0-9_-]+\/?(?:\?[^#\s]*)?$/;

/** A permalink embed.js can load, or null when the constant is still unset. */
export function instagramPermalink(value: string): string | null {
  const url = value.trim();
  return REEL_PERMALINK.test(url) ? url : null;
}

/** Calendar day count of `date` in Asia/Jerusalem, with 1970-01-01 as day 0. */
export function jerusalemDayNumber(date: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: JERUSALEM_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  return Math.floor(Date.UTC(value('year'), value('month') - 1, value('day')) / 86_400_000);
}

/** floor(Jerusalem days since the epoch / REEL_ROTATION_DAYS). Shared by every visitor. */
export function reelWindowIndex(date: Date): number {
  return Math.floor(jerusalemDayNumber(date) / REEL_ROTATION_DAYS);
}

function positiveMod(value: number, length: number): number {
  return ((value % length) + length) % length;
}

/** Drop blank, invalid, and repeated permalinks. Order of first sight is kept. */
export function reelPermalinks(urls: readonly string[]): string[] {
  const seen = new Set<string>();
  const list: string[] = [];
  for (const value of urls) {
    const url = instagramPermalink(value);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    list.push(url);
  }
  return list;
}

/**
 * The reel for this Jerusalem 2-day window.
 * Index is floor(days since the epoch in Asia/Jerusalem / 2), modulo the list.
 * A unique list longer than one never shows the same reel in two windows in a row,
 * including the wrap from the last entry back to the first.
 */
export function featuredReelUrl(
  date: Date = new Date(),
  urls: readonly string[] = INSTAGRAM_REEL_URLS,
): string | null {
  const list = reelPermalinks(urls);
  if (list.length === 0) return null;
  return list[positiveMod(reelWindowIndex(date), list.length)];
}
