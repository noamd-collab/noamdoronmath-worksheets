# Webinar homepage banner — handoff

Chosen design: **variant A** (official Google Meet 2026 product icon, unmodified) on the slim light strip. Desktop is 1200×160 CSS. Mobile (below ~700px) is a stacked 390×240 CSS layout.

The banner is **inline in the page flow**. It is not a popup, not an overlay, and not sticky.

The CTA has **no registration URL yet**. In the site snippet the href is the placeholder `#webinar-register` — replace it before launch.

## Recommended placements

- Homepage, under the hero
- Top of the teachers area
- Top of the login page

On mobile, show the banner **only on the homepage and the login page** (omit it from other mobile views, including the teachers area).

## Dismiss and auto-hide (so it is not annoying)

The close **X** sits at the physical **top-left** (RTL end). בס״ד stays at the top-right. The two do not overlap, and the X does not cover headline, date, or CTA text.

- `aria-label="סגירת הבאנר"`
- Tap target 44×44px, visual glyph ~24px in muted navy (`rgba(23,35,63,.55)`)
- Click smoothly collapses the banner (`is-dismissed` transition on max-height, opacity, margin, padding, border)
- Dismissal is stored in `localStorage` under **`webinar-2026-12-10-dismissed`** (value: `Date.now()` timestamp) and honored for **7 days**
- Auto-hide after the webinar starts: `data-hide-after="2026-12-10T20:15:00+02:00"` plus JS. If `Date.now()` is at or past that instant, the banner is not shown.

## Pulse

Live CSS uses `animation-iteration-count: 3` (plus `animation-fill-mode: both`). After load the Meet icon pulses three times (1.8s ease-in-out, scale 1.00–1.08 + glow ring, 0.56 Hz) and then stops at the rest pose. `prefers-reduced-motion: reduce` still disables the animation entirely.

**Exported WebP / GIF / MP4 loop previews keep looping** so the motion is easy to review. That infinite loop is preview-only; the site snippet stops after three iterations.

## Official Meet logo

Used unmodified, original colors and proportions.

- Local copy: `src/assets/meet_2026_official.svg`
- Official source (also loaded on workspace.google.com/products/meet/):
  https://www.gstatic.com/images/branding/productlogos/meet_2026/v2/web/192px.svg
- Attribution note: `src/assets/MEET-ICON-SOURCE.txt`

Do not recolor, redraw, or change the aspect ratio. The pulse is a CSS scale + glow ring *around* the icon, not a change to the asset.

## Site implementation (preferred)

Drop-in HTML/CSS/JS:

- `src/meet-sign-snippet.html`

It includes the full banner (X, בס״ד, headline, date pill, Meet icon, CTA), the 3-iteration pulse, dismiss + 7-day `localStorage`, and auto-hide. A `max-width: 699.98px` media query switches the 1200×160 desktop grid to the stacked mobile layout.

Fonts: Secular One (headline) + Heebo (everything else), already on the site. Brand colors: navy `#17233f`, teal `#1a8a80`, gold `#f0b429`, paper `#faf8f5`.

Copy (locked):

- Headline: וובינר חינמי בלייב: AI למורים למתמטיקה — ישר מהשטח
- Date: יום חמישי 10.12 · 20:15 · Google Meet  
  Isolate `10.12`, `20:15`, `Google Meet`, and `AI` as LTR (`<bdi dir="ltr">`) so `10.12` does not flip to `12.10`.
- CTA: לשמירת מקום בחינם ←
- בס״ד in the top-right, using Hebrew gershayim U+05F4 (not two apostrophes).

Mobile stack (top to bottom): headline (2 lines) → date pill + pulsing Meet icon → full-width CTA (min-height 48px tap target).

A brief Playwright check of the snippet (`src/test-dismiss.js`, served over local HTTP) confirmed: click X hides the banner with a collapse; a reload keeps it hidden via `webinar-2026-12-10-dismissed`; the pulse is `animation-iteration-count: 3` and reaches `playState: finished` after three loops; a clock after `2026-12-10T20:15:00+02:00` auto-hides the banner.

## Final stills and loops

All paths are under this folder. Hashes are MD5.

### Desktop — variant A (1200×160 CSS, 2400×320 raster)

| File | Dimensions | MD5 |
|---|---|---|
| `banner-meet-a.png` | 2400×320 | `d131c6396e0448fc0408967fdd2501a4` |
| `banner-meet-a-1200.webp` | 1200×160 | `e35efa1d91b2b4619d377c37b071a7ea` |
| `banner-meet-a-1200.gif` | 1200×160 | `ac5695fe92cb7fe2ba442ff25ee5a341` |
| `banner-meet-a-1200.mp4` | 1200×160 | `f4a8e2fa038bc7d102e3a5a296908765` |
| `banner-meet-a-2400.webp` | 2400×320 | `42851d15dc31d5ee70cf72410bea08f4` |
| `banner-meet-a-2400.mp4` | 2400×320 | `bccbc872f4fb8e2cda7d67aab364fe8e` |

### Mobile — variant A (390×240 CSS, 780×480 raster)

| File | Dimensions | MD5 |
|---|---|---|
| `banner-meet-a-mobile.png` | 780×480 | `08c87b7457a56f88001865977a67a836` |
| `banner-meet-a-mobile.webp` | 780×480 | `e19c4edfce154fced6741361409771e2` |
| `banner-meet-a-mobile.mp4` | 780×480 | `062f9402bafe0bb34844b044b8c278f3` |
| `preview-mobile.png` | 1040×1280 | `df9205675edf17a352dd31e31a6c24d2` |

### Dismiss preview (X on desktop and mobile)

| File | Dimensions | MD5 |
|---|---|---|
| `preview-dismiss.png` | 2720×1440 | `a04432fc95041f8758c2b07f5b63161e` |

Use the snippet on the site (CSS animation with 3 iterations). The WebP/GIF/MP4 files are preview/fallback loops and may keep looping — that is intentional for review, not the live behavior.

### Related comps (not the chosen live asset)

- Typography-only 1200×160 (no Meet icon): `banner-light-slim-160-final.png` — `32edc99bb055c7b9f978fa7b37b58cac`
- Variant B (generic camera, not selected): `banner-meet-b.png` and `banner-meet-b-*` loops
- Comparison board: `preview-meet-options.png` — `203695d1232991fa75d8a50e036b3792`
- Full hash list: `md5.txt`

## Open item

1. Registration URL for the CTA (`#webinar-register` in the snippet).
