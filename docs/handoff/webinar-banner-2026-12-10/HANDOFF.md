# Webinar homepage banner — handoff

Chosen design: **variant A** (official Google Meet 2026 product icon, unmodified) on the slim light strip. Desktop is 1200×160 CSS. Mobile (below ~700px) is a stacked 390×240 CSS layout.

The CTA has **no registration URL yet**. In the site snippet the href is the placeholder `#webinar-register` — replace it before launch.

## Official Meet logo

Used unmodified, original colors and proportions.

- Local copy: `src/assets/meet_2026_official.svg`
- Official source (also loaded on workspace.google.com/products/meet/):
  https://www.gstatic.com/images/branding/productlogos/meet_2026/v2/web/192px.svg
- Attribution note: `src/assets/MEET-ICON-SOURCE.txt`

Do not recolor, redraw, or change the aspect ratio. The pulse is a CSS scale + glow ring *around* the icon, not a change to the asset.

## Site implementation (preferred)

Drop-in HTML/CSS for the homepage, under the hero:

- `src/meet-sign-snippet.html`

It includes the full banner (בס״ד, headline, date pill, Meet icon, CTA). A `max-width: 699.98px` media query switches the 1200×160 desktop grid to the stacked mobile layout. `prefers-reduced-motion` disables the 1.8s pulse (scale 1.00–1.08 + glow ring, 0.56 Hz).

Fonts: Secular One (headline) + Heebo (everything else), already on the site. Brand colors: navy `#17233f`, teal `#1a8a80`, gold `#f0b429`, paper `#faf8f5`.

Copy (locked):

- Headline: וובינר חינמי בלייב: AI למורים למתמטיקה — ישר מהשטח
- Date: יום חמישי 10.12 · 20:15 · Google Meet  
  Isolate `10.12`, `20:15`, `Google Meet`, and `AI` as LTR (`<bdi dir="ltr">`) so `10.12` does not flip to `12.10`.
- CTA: לשמירת מקום בחינם ←
- בס״ד in the top-right, using Hebrew gershayim U+05F4 (not two apostrophes).

Mobile stack (top to bottom): headline (2 lines) → date pill + pulsing Meet icon → full-width CTA (min-height 48px tap target).

## Final stills and loops

All paths are under this folder. Hashes are MD5.

### Desktop — variant A (1200×160 CSS, 2400×320 raster)

| File | Dimensions | MD5 |
|---|---|---|
| `banner-meet-a.png` | 2400×320 | `eac0a637bab1ae687647294cb0c47f01` |
| `banner-meet-a-1200.webp` | 1200×160 | `77f6b522c54536af132e1f0f9b83bae8` |
| `banner-meet-a-1200.gif` | 1200×160 | `328b63a475b027ee5be2975402cd24b3` |
| `banner-meet-a-1200.mp4` | 1200×160 | `949c366e1f871e677ac6e51842c37736` |
| `banner-meet-a-2400.webp` | 2400×320 | `b3952892683fc890dcc7af9aa6ff9b28` |
| `banner-meet-a-2400.mp4` | 2400×320 | `d38bb5ebb6a35c561de71ef6cbad0de5` |

### Mobile — variant A (390×240 CSS, 780×480 raster)

| File | Dimensions | MD5 |
|---|---|---|
| `banner-meet-a-mobile.png` | 780×480 | `2ba92bf7280d9e12caf95a35a5d418b0` |
| `banner-meet-a-mobile.webp` | 780×480 | `31be03662197246b23ae1ac865fc55c0` |
| `banner-meet-a-mobile.mp4` | 780×480 | `844abae07ff162518bbb0bbdab4ccea6` |
| `preview-mobile.png` | 1040×1280 | `85e5f7c65609f87bea928936d22c86f1` |

Use the snippet on the site (CSS animation). The WebP/GIF/MP4 files are fallbacks if a static or video embed is needed.

### Related comps (not the chosen live asset)

- Typography-only 1200×160 (no Meet icon): `banner-light-slim-160-final.png` — `32edc99bb055c7b9f978fa7b37b58cac`
- Variant B (generic camera, not selected): `banner-meet-b.png` and `banner-meet-b-*` loops
- Comparison board: `preview-meet-options.png` — `203695d1232991fa75d8a50e036b3792`
- Full hash list: `md5.txt`

## Open item

1. Registration URL for the CTA (`#webinar-register` in the snippet).
