#!/usr/bin/env node
/**
 * HEADLESS-MIGRATION-11/12/13 — copy the DESIGN-FROZEN GitHub viewer + supporting
 * assets into public/, then apply minimal path adapters only.
 *
 * Does NOT copy PDF files (Wix Media). Manifests are synced separately via
 * `npm run sync:static` into public/noam-ai/manifests/ with provenance hashes.
 *
 * Usage: node scripts/sync-viewer-assets.mjs
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pocRoot = join(__dirname, '..');
const repoRoot = join(pocRoot, '..', '..');
const pub = join(pocRoot, 'public');
const vendorPub = join(pub, 'vendor');

/** Reapply the Headless logout bridge without restoring Wix-blocked DELETE. */
export function ensureHeadlessLearningSessionLogout(source) {
  const legacy = "fetch('/api/teacherSession',{method:'DELETE',credentials:'same-origin',cache:'no-store'})";
  const request = "fetch('/api/teacherSession',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout'}),credentials:'same-origin',cache:'no-store'})";
  let result = source.replaceAll(legacy, request);
  if (result.includes(request)) return result;
  if (result.includes("fetch('/api/teacherSession'")) throw new Error('Unrecognized learning logout bridge');
  const listener = 'client.auth.onAuthStateChange(function(event,session){';
  if (!result.includes(listener)) throw new Error('Learning auth listener missing');
  return result.replace(listener, listener + "if(event==='SIGNED_OUT')" + request + '.catch(function(){});');
}

export function ensureHeadlessLearningBootVersion(source) {
  const script = /(['"])noam-learning\.js(?:\?v=[A-Za-z0-9._-]+)?\1/g;
  if (!script.test(source)) throw new Error('Learning boot script reference missing');
  return source.replace(script, "'noam-learning.js?v=20261204-site-account-1'");
}

// Headless owns its learning client and lazy SDK boot loader. The GitHub copies
// use a different sign-in and redirect flow. Leave the site versions in public/.
const FILES = [
  'worksheet-viewer-noam.html',
  'learning.html',
  'noam-accessibility.js',
  'noam-bot-client.js',
  'noam-diagram-plan.js',
  'noam-didactic-guides.js',
  'noam-geometry.js',
  'noam-geometry-guides.js',
  'noam-glossary-curriculum.js',
  'noam-glossary.js',
  'noam-learning-catalog.js',
  'noam-learning-config.js',
  'noam-learning-core.js',
  'noam-local-visual.js',
  'noam-learning.css',
];

const LEARNING_BASAD_STYLE =
  '<style id="nl-basad-headless">/* M37 Headless-only בס״ד — physical top-right; do not redesign learning layout */.nl-basad{position:absolute;top:8px;right:12px;left:auto;z-index:40;font-size:13px;font-weight:600;color:#1a2b4a;line-height:1;pointer-events:none}body.nl-page{position:relative}@media(max-width:650px){.nl-basad{top:6px;right:10px;font-size:12px}}</style>';

const LEARNING_LOGO_CSS =
  '.nl-header .nl-brand{display:inline-flex;align-items:center;line-height:0;text-decoration:none;color:inherit}.nl-brand__logo{display:block;width:min(168px,42vw);height:auto;border-radius:0;background:transparent;box-shadow:none}.nl-header{padding-top:14px}@media(max-width:650px){.nl-brand__logo{width:min(148px,46vw)}.nl-header{padding-top:16px}}';

const LEARNING_LOGO_IMG =
  '<img class="nl-brand__logo" src="/brand/noam-doron-math-logo-cropped.png" alt="נועם דורון מתמטיקה" width="573" height="243">';

/**
 * Headless-only chrome for learning.html, re-applied after the upstream copy.
 * Idempotent: a second run does not add another בס״ד, style block, or logo.
 * Does not rewrite worksheet-viewer markup.
 */
export function ensureHeadlessLearningChrome(html) {
  let learning = html;
  if (!learning.includes('id="nl-basad-headless"')) {
    if (!learning.includes('</head>')) {
      throw new Error('Failed to ensure Headless בס״ד on learning.html');
    }
    learning = learning.replace('</head>', `${LEARNING_BASAD_STYLE}</head>`);
  }
  if (!learning.includes('data-basad')) {
    if (!learning.includes('<body class="nl-page">')) {
      throw new Error('Failed to ensure Headless בס״ד on learning.html');
    }
    learning = learning.replace(
      '<body class="nl-page">',
      '<body class="nl-page"><div class="nl-basad" lang="he" data-basad>בס״ד</div>'
    );
  }
  learning = learning.replace(
    /(<style id="nl-basad-headless">)([\s\S]*?)(<\/style>)/,
    (full, open, body, close) =>
      body.includes('.nl-brand__logo{') ? full : `${open}${body}${LEARNING_LOGO_CSS}${close}`
  );
  // Upgrade already-generated learning pages as well as fresh upstream copies.
  // Only the base logo rule is owned here; retain mobile sizing and other styles.
  learning = learning.replace(
    /(<style id="nl-basad-headless">)([\s\S]*?)(<\/style>)/,
    (_, open, css, close) => `${open}${css.replace(
      /\.nl-brand__logo\{([^}]*\bdisplay\s*:[^}]*)\}/,
      (_, declarations) => `.nl-brand__logo{${declarations
        .split(';')
        .filter((declaration) => !/^\s*(?:background(?:-color)?|border-radius|box-shadow)\s*:/.test(declaration))
        .filter(Boolean)
        .join(';')};border-radius:0;background:transparent;box-shadow:none}`
    )}${close}`
  );
  const brandRe = /<a class="nl-brand" href="\/">([\s\S]*?)<\/a>/;
  const brand = learning.match(brandRe);
  if (!brand) throw new Error('Failed to ensure Headless learning logo');
  const logos = brand[1].match(/<img class="nl-brand__logo"/g) || [];
  if (logos.length > 1) throw new Error('Failed to ensure Headless learning logo');
  if (logos.length === 0) {
    learning = learning.replace(
      brandRe,
      `<a class="nl-brand" href="/">${LEARNING_LOGO_IMG}</a>`
    );
  }
  if (!learning.includes('data-basad') || !learning.includes('nl-basad')) {
    throw new Error('Failed to ensure Headless בס״ד on learning.html');
  }
  if ((learning.match(/<img class="nl-brand__logo"/g) || []).length !== 1) {
    throw new Error('Failed to ensure Headless learning logo');
  }
  return learning;
}

// The standalone GitHub copies have no same-origin account service. Add the
// launcher and its assets only to the site-hosted copies during a sync.
export function addHeadlessSiteAccount(html) {
  const slot = '<span data-site-account></span>';
  const stylesheet = '<link rel="stylesheet" href="/site-account.css?v=20261205-g1">';
  const auth = '<script src="/site-account-auth.js?v=20261204-2" defer></script>';
  const menu = '<script src="/site-account.js?v=20261205-g1" defer></script>';
  if (!html.includes(slot)) {
    const learningHeader = /<header class="nl-header(?: exact-header)?">/;
    const viewerBrand = /<header class="exact-viewer-header">\s*<a\b[^>]*>[\s\S]*?<\/a>/;
    const anchor = learningHeader.test(html) ? learningHeader : viewerBrand;
    if (!anchor.test(html)) throw new Error('Missing site account header in the learning or viewer shell');
    html = html.replace(anchor, (match) => match + '\n  ' + slot);
  }
  if (!html.includes(stylesheet)) html = html.replace('</head>', stylesheet + '\n</head>');
  if (!html.includes(auth)) html = html.replace('</head>', auth + '\n</head>');
  if (!html.includes(menu)) html = html.replace('</body>', menu + '\n</body>');
  const boot = /(<script src="noam-learning-boot\.js)(?:\?v=[A-Za-z0-9._-]+)?(" defer><\/script>)/;
  if (!boot.test(html)) throw new Error('Missing Headless learning boot reference');
  return html.replace(boot, '$1?v=20261204-site-account-1$2');
}

const isDirectRun =
  Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
mkdirSync(vendorPub, { recursive: true });

for (const name of FILES) {
  const src = join(repoRoot, name);
  if (!existsSync(src)) throw new Error('Missing source asset: ' + src);
  copyFileSync(src, join(pub, name));
}
copyFileSync(
  join(repoRoot, 'vendor', 'supabase-2.116.0.js'),
  join(vendorPub, 'supabase-2.116.0.js')
);
copyFileSync(
  join(repoRoot, 'vendor', 'supabase-LICENSE'),
  join(vendorPub, 'supabase-LICENSE')
);

const viewerPath = join(pub, 'worksheet-viewer-noam.html');
let html = readFileSync(viewerPath, 'utf8');

if (!html.includes('HEADLESS_MANIFEST_BASE')) {
  const apiNeedle =
    'var API =\n  "https://amiramnoam.wixstudio.com/my-site-2/_functions";';
  if (!html.includes(apiNeedle)) throw new Error('API config needle not found');
  html = html.replace(
    apiNeedle,
    `${apiNeedle}

/* HEADLESS-MIGRATION-11/13 adapters (reversible): keep UI identical; only path bases change.
   Manifests: same-origin public/noam-ai/manifests when HEADLESS_USE_LOCAL_MANIFESTS is true
   (rollback: set false to fetch GitHub Pages). PDFs stay on Wix Media. */
var HEADLESS_LEGACY_PAGES =
  "https://noamd-collab.github.io/noamdoronmath-worksheets/";
var HEADLESS_USE_LOCAL_MANIFESTS = true;
var HEADLESS_MANIFEST_BASE = HEADLESS_USE_LOCAL_MANIFESTS
  ? "./noam-ai/manifests/"
  : HEADLESS_LEGACY_PAGES + "noam-ai/manifests/";
var HEADLESS_LEGACY_INDEX = HEADLESS_USE_LOCAL_MANIFESTS
  ? "./legacy-github/index.html"
  : HEADLESS_LEGACY_PAGES + "index.html";`
  );
} else if (!html.includes('HEADLESS_USE_LOCAL_MANIFESTS')) {
  // Upgrade older adapter block in place.
  html = html.replace(
    `var HEADLESS_LEGACY_PAGES =
  "https://noamd-collab.github.io/noamdoronmath-worksheets/";
var HEADLESS_MANIFEST_BASE =
  HEADLESS_LEGACY_PAGES + "noam-ai/manifests/";`,
    `var HEADLESS_LEGACY_PAGES =
  "https://noamd-collab.github.io/noamdoronmath-worksheets/";
var HEADLESS_USE_LOCAL_MANIFESTS = true;
var HEADLESS_MANIFEST_BASE = HEADLESS_USE_LOCAL_MANIFESTS
  ? "./noam-ai/manifests/"
  : HEADLESS_LEGACY_PAGES + "noam-ai/manifests/";
var HEADLESS_LEGACY_INDEX = HEADLESS_USE_LOCAL_MANIFESTS
  ? "./legacy-github/index.html"
  : HEADLESS_LEGACY_PAGES + "index.html";`
  );
}

html = html.replace(
  'var MANIFEST_PATH = "./noam-ai/manifests/" + pdf + ".json?v=20260920-geometry";',
  'var MANIFEST_PATH = HEADLESS_MANIFEST_BASE + pdf + ".json?v=20260920-geometry";'
);

// M36: PDF base → domain-independent Wix Media CDN (cutover-safe; no PDF copies).
html = html.replace(
  /var BASE =\s*"https:\/\/www\.noamdoronmath\.co\.il\/_files\/ugd\/d8e7ad_";/,
  'var BASE =\n  "https://static.wixstatic.com/ugd/d8e7ad_";'
);
// Display, print and download use the same PDF selected by the viewer.
const correctedPdfIds = Object.keys(JSON.parse(readFileSync(join(pocRoot, 'src/data/worksheet-pdf-corrections.json'), 'utf8'))).sort();
const pdfResolver = 'function noamWorksheetPdfUrl(v){\n';
if (html.split(pdfResolver).length !== 2) throw new Error('Expected one worksheet PDF resolver');
html = html.replace(pdfResolver, pdfResolver +
  '  if (' + JSON.stringify(correctedPdfIds) + '.includes(v)) return "/worksheet-pdfs/corrections/" + v + ".pdf";\n');

if (!html.includes('static.wixstatic.com/ugd/d8e7ad_')) {
  throw new Error('Viewer PDF BASE was not rewritten to Wix Media CDN');
}

html = html.replace(
  `function getPdfPageWidth(){
  // Reserve the fixed button gutter before scaling the document; gutter itself never scales.
  return Math.max(120,pdfScroll.clientWidth - (mobileLayout.matches ? 116 : 78)) * pdfZoom;
}`,
  `function getPdfPageWidth(){
  // Match live GitHub viewer: on phones, 70% zoom is the width that fits
  // beside the fixed button gutter. Scale only the PDF from there.
  if (mobileLayout.matches){
    return Math.max(120,pdfScroll.clientWidth - 116) * pdfZoom / .7;
  }
  return Math.max(120,pdfScroll.clientWidth - 78) * pdfZoom;
}`
);

html = html.replace(
  `  fetch(
    "./index.html",
    {
      cache:"default"
    }
  )`,
  `  fetch(
    HEADLESS_LEGACY_INDEX,
    {
      cache:"default"
    }
  )`
);

html = html.replace(
  `  fetch(
    HEADLESS_LEGACY_PAGES + "index.html",
    {
      cache:"default"
    }
  )`,
  `  fetch(
    HEADLESS_LEGACY_INDEX,
    {
      cache:"default"
    }
  )`
);

html = html.replace(
  `    '<a href="./">' +\n    'חזרה לדפי העבודה' +\n    '</a>'`,
  `    '<a href="/worksheets">' +\n    'חזרה לדפי העבודה' +\n    '</a>'`
);

const oldBack = `/* BACK */

if (okGrade){

  document
    .getElementById("backBtn")
    .href =
    "./?grade=" +
    g;
}

/* PANEL — STATIC MANIFEST / NO SUPABASE CONTENT */

// Only accept a return path to this catalog, never an arbitrary redirect.
try {
  var navigationParams = new URL(location.href).searchParams;
  var catalogRoot = new URL('./', location.href);
  var returnPath = navigationParams.get('back');
  if (returnPath) {
    var catalogReturn = new URL(returnPath, location.href);
    if (catalogReturn.origin === location.origin &&
        (catalogReturn.pathname === catalogRoot.pathname || catalogReturn.pathname === catalogRoot.pathname + 'index.html')) {
      document.getElementById('backBtn').href = catalogReturn.href;
    }
  }
  if (/^\\d+$/.test(navigationParams.get('topic') || '') && okGrade) {
    var topicBack = document.createElement('a');
    topicBack.className = 'btn topic-back';
    topicBack.textContent = 'חזרה לנושא';
    topicBack.href = './?grade=' + g + '&topic=' + navigationParams.get('topic');
    document.getElementById('backBtn').after(topicBack);
  }
} catch (navigationError) { /* The default grade link remains available. */ }`;

const newBack = `/* BACK — prefer live /worksheets catalog; preserve search/topic from \`back=\`. */

if (okGrade){

  document
    .getElementById("backBtn")
    .href =
    "/worksheets?grade=" +
    g;
}

/* PANEL — STATIC MANIFEST / NO SUPABASE CONTENT */

// Accept same-origin /worksheets returns. On the live domain, never send the
// student to the legacy GitHub Pages catalog — map those URLs to /worksheets.
try {
  var navigationParams = new URL(location.href).searchParams;
  var catalogRoot = new URL('./', location.href);
  var legacyRoot = new URL(HEADLESS_LEGACY_PAGES);
  var liveHost = /(?:^|\\.)noamdoronmath\\.co\\.il$/i.test(location.hostname);
  var previewHost = /\\.wix-site-host\\.com$/i.test(location.hostname);
  var localPreview = /^(localhost|127\\.0\\.0\\.1)$/i.test(location.hostname);
  var onHeadlessHost = liveHost || previewHost || localPreview;
  var worksheetsCatalogOrigin = onHeadlessHost
    ? location.origin
    : "https://www.noamdoronmath.co.il";
  var returnPath = navigationParams.get('back');
  function worksheetsHrefFromReturn(urlObj, gradeNum, topicId){
    var out = new URL("/worksheets", worksheetsCatalogOrigin);
    if (urlObj && urlObj.searchParams){
      urlObj.searchParams.forEach(function(value, key){
        out.searchParams.set(key, value);
      });
    }
    if (gradeNum && !out.searchParams.get("grade")){
      out.searchParams.set("grade", String(gradeNum));
    }
    if (topicId){ out.searchParams.set("topic", String(topicId)); }
    return onHeadlessHost ? out.pathname + out.search : out.href;
  }
  if (returnPath) {
    var catalogReturn;
    if (/^https?:\\/\\//i.test(returnPath)) {
      catalogReturn = new URL(returnPath);
    } else if (returnPath.indexOf("/noamdoronmath-worksheets") === 0) {
      catalogReturn = new URL(returnPath, legacyRoot.origin);
    } else if (returnPath.indexOf("/worksheets") === 0) {
      catalogReturn = new URL(returnPath, location.href);
    } else {
      catalogReturn = new URL(returnPath, location.href);
    }
    var sameOriginCatalog =
      catalogReturn.origin === location.origin &&
      (catalogReturn.pathname === catalogRoot.pathname ||
       catalogReturn.pathname === catalogRoot.pathname + "index.html" ||
       catalogReturn.pathname === "/" ||
       catalogReturn.pathname === "/learning.html" ||
       catalogReturn.pathname === "/worksheets" ||
       catalogReturn.pathname.indexOf("/worksheets") === 0);
    var legacyCatalog =
      catalogReturn.origin === legacyRoot.origin &&
      catalogReturn.pathname.indexOf(legacyRoot.pathname.replace(/\\/$/, "")) === 0;
    if (sameOriginCatalog || legacyCatalog) {
      var backHref;
      if (onHeadlessHost || catalogReturn.pathname.indexOf("/worksheets") === 0){
        backHref = worksheetsHrefFromReturn(
          catalogReturn.pathname.indexOf("/worksheets") === 0 ? catalogReturn : new URL("/worksheets"+catalogReturn.search, worksheetsCatalogOrigin),
          okGrade ? g : null,
          null
        );
      } else if (!onHeadlessHost && legacyCatalog){
        backHref = worksheetsHrefFromReturn(
          new URL("/worksheets" + catalogReturn.search, worksheetsCatalogOrigin),
          okGrade ? g : null,
          null
        );
      } else {
        backHref = worksheetsHrefFromReturn(catalogReturn, okGrade ? g : null, null);
      }
      document.getElementById("backBtn").href = backHref;
    }
  }
  if (/^\\d+$/.test(navigationParams.get("topic") || "") && okGrade) {
    var topicBack = document.createElement("a");
    topicBack.className = "btn topic-back";
    topicBack.textContent = "חזרה לנושא";
    var topicId = navigationParams.get("topic");
    var backForTopic = document.getElementById("backBtn").getAttribute("href") || "";
    if (backForTopic.indexOf("/worksheets") === 0 || /^https?:\\/\\/[^/]+\\/worksheets/i.test(backForTopic)){
      topicBack.href = worksheetsHrefFromReturn(new URL(backForTopic, location.origin), g, topicId);
    } else {
      topicBack.href = worksheetsHrefFromReturn(null, g, topicId);
    }
    document.getElementById("backBtn").after(topicBack);
  }
} catch (navigationError) { /* The default grade link remains available. */ }`;

const legacyHeadlessBackMarker =
  '/* BACK — Headless adapter: default to legacy GitHub catalog (same UX target). */';
if (html.includes(oldBack)) {
  html = html.replace(oldBack, newBack);
} else if (html.includes(legacyHeadlessBackMarker)) {
  // Upgrade older Headless adapter (lost search state / could leak to GitHub).
  const legacyStart = html.indexOf(legacyHeadlessBackMarker);
  const legacyEnd = html.indexOf('var panel = document.getElementById("panel");', legacyStart);
  if (legacyStart >= 0 && legacyEnd > legacyStart) {
    html = html.slice(0, legacyStart) + newBack + '\n\n' + html.slice(legacyEnd);
  }
} else if (!html.includes('worksheetsHrefFromReturn')) {
  console.warn('WARN: back-navigation block already patched or diverged; verify manually.');
}

// The portable viewer has no generated Headless worksheet assets.
html = html.replace('noam-curated-hints.js?v=20261217-classroom','noam-curated-hints.js?v=20261217-static').replace(
  'var THREAD_STORAGE_KEY = "noam-static-threads-v1:" + pdf;',
  `if (typeof HEADLESS_USE_LOCAL_MANIFESTS !== "undefined" && HEADLESS_USE_LOCAL_MANIFESTS &&
    window.NoamCuratedHints && typeof window.NoamCuratedHints.staticManifestPath === "function"){
  MANIFEST_PATH = window.NoamCuratedHints.staticManifestPath(pdf) || MANIFEST_PATH;
}
var THREAD_STORAGE_KEY = "noam-static-threads-v1:" + pdf;`
);
if (!html.includes('NoamCuratedHints.staticManifestPath(pdf)')) {
  throw new Error('Failed to apply the static worksheet map adapter');
}

if (!html.includes('HEADLESS_MANIFEST_BASE + pdf')) {
  throw new Error('Failed to apply MANIFEST_PATH adapter');
}

if (!html.includes('pdfZoom / .7')) {
  throw new Error('Failed to apply live GitHub mobile getPdfPageWidth');
}

// Exact-design header must stay on the isolated Headless origin in preview.
html = html.replaceAll(
  'href="https://www.noamdoronmath.co.il/"',
  'href="/"'
);
html = html.replaceAll(
  'href="https://www.noamdoronmath.co.il/worksheets"',
  'href="/worksheets"'
);
html = html.replaceAll(
  'href="https://www.noamdoronmath.co.il/learning.html"',
  'href="/learning.html"'
);

writeFileSync(viewerPath, addHeadlessSiteAccount(html));

const learningPath = join(pub, 'learning.html');
let learning = readFileSync(learningPath, 'utf8');
learning = learning.replaceAll('href="./"', 'href="/worksheets"');
// Preview brand/home must stay on the isolated Headless site, not production.
learning = learning.replaceAll(
  'href="https://www.noamdoronmath.co.il/"',
  'href="/"'
);
// M36: privacy policy → same-origin Headless page (not absolute production).
learning = learning.replaceAll(
  'href="https://www.noamdoronmath.co.il/accessibilityadaptation"',
  'href="/accessibilityadaptation"'
);
// M37 בס״ד plus the cropped logo. Re-inject after the upstream copy.
learning = ensureHeadlessLearningChrome(learning);
writeFileSync(learningPath, addHeadlessSiteAccount(learning));

// M36: learning.js PDF construction → CDN (cutover-safe).
const learningJsPath = join(pub, 'noam-learning.js');
let learningJs = readFileSync(learningJsPath, 'utf8');
// Headless-only server logout bridge; the standalone source has no /api routes.
learningJs = ensureHeadlessLearningSessionLogout(learningJs);
learningJs = learningJs.replaceAll(
  "https://www.noamdoronmath.co.il/_files/ugd/d8e7ad_",
  'https://static.wixstatic.com/ugd/d8e7ad_'
);
writeFileSync(learningJsPath, learningJs);
// Keep the site loader's client version aligned with the HTML entry points.
const learningBootPath = join(pub, 'noam-learning-boot.js');
writeFileSync(learningBootPath, ensureHeadlessLearningBootVersion(readFileSync(learningBootPath, 'utf8')));

console.log('Synced viewer assets → public/ (+ Headless path adapters)');
console.log('Manifests: run npm run sync:static (same-origin; rollback HEADLESS_USE_LOCAL_MANIFESTS=false)');
console.log('learning.html: ./ → /worksheets; brand → / (preview home)');
console.log('PDF BASE: static.wixstatic.com/ugd/d8e7ad_ (M36 cutover-safe CDN)');
console.log('Catalog links: PUBLIC_USE_HEADLESS_VIEWER in .env.local');
}
