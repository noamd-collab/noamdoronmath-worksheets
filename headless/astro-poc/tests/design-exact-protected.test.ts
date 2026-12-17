import { readFirst567Activation } from './helpers/first567Activation';
import { beforeEqnSgnFacCatalog } from './fixtures/eqn-sgn-fac-pdf';
/**
 * Exact-design release fence. These SHA-256 values were read from the verified
 * live baseline 8a098020, not from the redesigned candidate. They protect the
 * explicitly out-of-scope behavior/content while permitting presentation edits.
 * A future intentional content/engine migration must review this fence rather
 * than silently regenerate it to make a design-only change pass.
 * conceptLoops.ts and ConceptLoop.astro moved when L01 angle-sum was removed
 * and replaced by the vertex-descent film. That was an explicit content change.
 * They moved again when Noam approved Kimi's L14 diff-sq v6 film (letters only,
 * x² − y² = (x − y)(x + y), 22 s lap): an explicit content change, not a regen.
 * They moved again for the grade-9 kite-construct film (loop #8 from
 * staging 654ab7c): an explicit content addition, not a regen.
 * They moved again for the kite review fixes (RTL summary, final rest
 * frame, 44px pause target): an explicit content fix, not a regen.
 * They moved again so the kite ticks follow each side, and the pause
 * button stays hidden until JS runs.
 * They moved again so the kite card plays the area film first
 * («שטח דלתון — מהדלתון למלבן»), then the ruler-and-compass film.
 * They moved again so the card title follows the film that is playing.
 * They moved again so OS prefers-reduced-motion parks a loop unless the
 * visitor explicitly enables motion on this site.
 * They moved again for the 10.11.2026 landing animation audit: fade-only
 * films now move their pieces, and the sas-snap copy is visible.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sha256 = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
const read = (file: string) => readFileSync(join(root, file), 'utf8');

// The activation changes only reviewed exact hunks. Reversing them restores the
// already protected baseline; no historical whole-file hash is replaced.
const activationDeltaText = read('tests/fixtures/ramzi-activation-reviewed-delta.json');
assert.equal(sha256(activationDeltaText), 'c7bf20747e0a0e196f15474c283d91736843110c3299e13ad4cf465d3ce76606');
const activationDeltas = JSON.parse(activationDeltaText).files;
// Noam's legal audit, 2026-11-15: the privacy policy moved to its own /privacy
// page and the Ramzi chat gained a short AI privacy notice. Reverse only these
// reviewed exact hunks before every older fence; no historical hash is replaced.
const legalPrivacyDeltaText = read('tests/fixtures/legal-privacy-reviewed-delta.json');
assert.equal(sha256(legalPrivacyDeltaText), '3953c82c1b08b81cf1b2bf76d977f11d6457f0cdeed2c74c2de4cacbe0b38753');
const legalPrivacyDeltas = JSON.parse(legalPrivacyDeltaText).files;

// Noam, 16 Dec 2026 (PR 1034): a retired pdf id in the static viewer writes a
// noindex notice and does not load the PDF. Reverse only this exact block.
// The historical viewer hash is not replaced.
const retiredSheetNotice = [
  '<script src="/noam-retired-sheet-pages.js"></script>',
  '<script id="noam-retired-sheet-notice">',
  '(function () {',
  '  "use strict";',
  '  var pages = window.NOAM_RETIRED_SHEET_PAGES;',
  '  if (!pages) return;',
  '  var raw = (new URLSearchParams(window.location.search).get("pdf") || "").trim().toLowerCase();',
  '  raw = raw.replace(/^d8e7ad_/, "").replace(/\\.pdf$/, "");',
  '  var target = Object.prototype.hasOwnProperty.call(pages, raw) ? pages[raw] : "";',
  '  if (!target) return;',
  '  if (!/^\\/[a-z0-9\\-\\/]+$/i.test(target)) target = "/worksheets";',
  '  document.open();',
  '  document.write(',
  "    '<!DOCTYPE html><html lang=\"he\" dir=\"rtl\"><he' + 'ad><meta charset=\"utf-8\">' +",
  "    '<meta name=\"' + 'robots\" content=\"noindex, nofollow\">' +",
  "    '<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">' +",
  "    '<' + 'title>הדף הוחלף | נועם דורון מתמטיקה</' + 'title>' +",
  "    '<link rel=\"stylesheet\" href=\"/fonts/site-fonts.css\">' +",
  "    '<' + 'style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:Assistant,Heebo,Arial,sans-serif;background:#E3DFD2;color:#14213D}main{max-width:36rem;margin:24px;padding:28px 24px;background:#fff;border-radius:18px;text-align:center}p{margin:0 0 12px;font-size:14px}h1{margin:0 0 16px;font-size:1.6rem;line-height:1.4}a{display:inline-block;margin-top:8px;padding:12px 22px;background:#7B2FD1;color:#fff;font-weight:800;text-decoration:none;border-radius:999px}a:focus-visible{outline:3px solid #14213D;outline-offset:3px}</' + 'style>' +",
  "    '</he' + 'ad><body><main><p>בס״ד</p><h1>הדף הוחלף בדף חדש ומעודכן</h1><a href=\"' +",
  '    target + \'">לדף החדש</a></main></body></html>\'',
  '  );',
  '  document.close();',
  '}());',
  '</script>',
  '',
].join('\n');

function beforeRetiredSheetNotice(file: string, content: string): string {
  if (file !== 'public/worksheet-viewer-noam.html') return content;
  const parts = content.split(retiredSheetNotice);
  assert.equal(parts.length, 2, 'one exact retired-sheet notice');
  return parts.join('');
}

// Restore only the Headless AI-entry edits before running the inherited viewer fences.
const aiEntryDeltaText = read('tests/fixtures/worksheet-ai-entry-reviewed-delta.json');
assert.equal(sha256(aiEntryDeltaText), 'beb9ac96c8ae82cba6d1f6cb23c28bb3639c10c501d328dcd125ae58be245ace');
const aiEntryDelta = JSON.parse(aiEntryDeltaText) as {
  file: string; baselineSha256: string; hunks: {before: string; after: string}[];
};

function reverseAccountEdits(source: string, edits: ReadonlyArray<readonly [string, string]>): string {
  for (const [current, previous] of edits) {
    const parts = source.split(current);
    assert.equal(parts.length, 2, 'one exact site account change: ' + current.slice(0, 90));
    source = parts.join(previous);
  }
  return source;
}

function beforeSiteAccountShell(file: string, source: string): string {
  const learning = file === 'public/learning.html';
  const anchor = learning ? '<header class="nl-header exact-header">\n' : '  <nav aria-label="ראשי">';
  const slot = '  <span data-site-account></span>\n';
  return reverseAccountEdits(source, [
    [learning ? anchor + slot : slot + anchor, anchor],
    ['<link rel="stylesheet" href="/site-account.css?v=20261205-g1">\n' +
     '<script src="/site-account-auth.js?v=20261204-2" defer></script>\n</head>', '</head>'],
    ['<script src="/site-account.js?v=20261205-g1" defer></script>\n</body>', '</body>'],
    ['<script src="noam-learning-boot.js?v=20261204-site-account-1" defer></script>',
     '<script src="noam-learning-boot.js?v=20261114-edition-learning1" defer></script>'],
  ]);
}

// In b74cf184 both viewers used the same bounded transport retry loop.
// Undo only the exact new GET/notice hunks before the older release checks.
function beforeClassroomRecovery(file: string, content: string): string {
  const portable = file === '../../worksheet-viewer-noam.html';
  if (!portable) content = reverseAccountEdits(content, [
    ['noam-curated-hints.js?v=20261217-static', 'noam-curated-hints.js?v=20261217-classroom'],
    [`if (typeof HEADLESS_USE_LOCAL_MANIFESTS !== "undefined" && HEADLESS_USE_LOCAL_MANIFESTS &&
    window.NoamCuratedHints && typeof window.NoamCuratedHints.staticManifestPath === "function"){
  MANIFEST_PATH = window.NoamCuratedHints.staticManifestPath(pdf) || MANIFEST_PATH;
}
`, ''],
  ]);
  function restore(start: string, end: string, digest: string, original = '') {
    assert.equal(content.split(start).length, 2, 'one reviewed block ' + start);
    const a = content.indexOf(start);
    const b = content.indexOf(end, a + start.length);
    assert.ok(b > a);
    assert.equal(sha256(content.slice(a, b)), digest, 'reviewed classroom recovery ' + start);
    content = content.slice(0, a) + original + content.slice(b);
  }
  restore('  // The shared reader handles', '        if (!response.ok){',
    '5f606d511bcd25aeb49d01ec99c09b62efaf8093cfde5613c9767cb514082560',
    `  // Recover a dropped worksheet map in the open viewer. Retry only the GET,
  // leaving content and edition binding checks outside the retry loop.
  async function fetchManifest(){
    var retryDelays=[300, 900];
    for (var attempt=0; ; attempt++){
      if (!isCurrentLoad()){throw new Error("MANIFEST_SUPERSEDED");}
      var controller=typeof AbortController==="function" ? new AbortController() : null;
      var timeout=controller ? setTimeout(function(){controller.abort();},15000) : null;
      try{
        var response=await fetch(MANIFEST_PATH, {
          cache:attempt===0 ? "default" : "reload",
          signal:controller ? controller.signal : undefined
        });
`);
  restore('      loadStaticManifest.rateLimited=error.status', '      manifestReady = false;',
    '0c7bbf85d69780cd13c17b9f09077eefc3c9b21cdef1af7612affd23d5bee72e');
  restore('  if (!manifestReady){\n    var limited=', '  }\n\n  var buttons = manifest.exercises',
    '054c599c77ba9265665a28877227563d456037aa9cac222f94320adf46787bf6',
    portable ? '  if (!manifestReady){\n    panelBody.innerHTML = \'<div class="note">נועם AI עדיין אינו זמין לדף הזה.</div>\';\n    return;\n'
      : aiEntryDelta.hunks.find(h => h.after.includes('id="noamRetryQuestions"'))!.after);
  restore('      // A stale hint button', '      retryLastNoamHelp();',
    '47c3fead5cf6c6b63da4c9488e8bf21d00ebfb30f6867010d557d86c4183c932');
  restore('  function unavailable(){\n    var limited=', '  if(!source||!bank||',
    'f4b07f6946fd283f810c3da8d3254631f486768a46136b51a2c250d7242748cb',
    '  function unavailable(){var error=new Error("הרמז המוכן עדיין לא זמין לסעיף הזה. אפשר לנסות שוב.");error.code="PREPARED_HINT_UNAVAILABLE";return error;}\n');
  restore('    var pendingTurn=thread.messages[thread.messages.length-1];', '    var thinking=addTranscriptBubble(',
    'c54ffa023a94bd8631e4d17f2650a23baf2916f9fdca25e8f755d63e355aec36');
  restore('      if(operation.done||askNoam.activeRequest!==operation||operation.deadline!==deadline)', '    },remaining);',
    '829b5abfca670619ecd9ea2beae752829d60675741478f2e75ec2275783f5b92', '      if(operation.deadline===deadline){failOperation(timeoutError());}\n');
  if (portable) {
    restore('function loadWorksheetQuestions(){', 'function renderExercisePicker(){',
      'cbe26a9d91868bceb4eee204725619ca982a472372c6bedaef27b8fbc2ae56f7');
    content = reverseAccountEdits(content, [
      ['var questionsLoading = false;\n', ''],
      ['fab.classList.toggle("hidden",!aiReady);', 'fab.classList.toggle("hidden",!manifestReady);'],
      ['  loadWorksheetQuestions();\n  loadNoamGlossaryFeed();', '  loadStaticManifest();\n  loadNoamGlossaryFeed();'],
    ]);
  } else {
    content = reverseAccountEdits(content, [['  loadStaticManifest.rateLimited=false;\n', '']]);
  }
  return reverseAccountEdits(content, [
    ['  var hintSource=helpKind==="hint"&&typeof manifest==="object"&&manifest;\n', ''],
    ['noam-curated-hints.js?v=20261217-classroom', 'noam-curated-hints.js?v=20261124-scale-feedback'],
    ['  if(code==="PREPARED_HINT_UNAVAILABLE"){return "לטעון שוב את הרמז";}\n', ''],
  ]);
}

it('limits classroom recovery to the two reviewed reader deltas', () => {
  for (const [file, prior] of [
    ['../../worksheet-viewer-noam.html', '4242234fc5432198d7acd5bc12ea51763a03e7c81f36b62004d45e11fab67a3d'],
    ['public/worksheet-viewer-noam.html', '34b348c07ac45a95bcc3d1cf32cae5c91c767442f925be83f77c99e0a84b4d6b'],
  ]) {
    const source = read(file);
    assert.equal(sha256(beforeClassroomRecovery(file, source)), prior, file);
    assert.throws(() => beforeClassroomRecovery(file, source.replace('onWait,isCurrentLoad', 'onWait,null')));
    assert.throws(() => beforeClassroomRecovery(file, source.replace('retry.disabled=remaining>0', 'retry.disabled=false')));
    assert.throws(() => beforeClassroomRecovery(file, source.replace('bank.isRetrying(hintSource)===true', 'true')));
  }
});

function beforeWorksheetAiEntry(file: string, content: string): string {
  content = beforeClassroomRecovery(file, content);
  content = beforeRetiredSheetNotice(file, content);
  if (file !== aiEntryDelta.file) return content;
  // The headless viewer serves the reviewed reprints (G7-T15 and the December audit fixes) from the site.
  const correction = '  if (["020e644457d94727938bbfddfc9ac7a7","07a64e423dc04a5e8c1afca0e5fd2378","13d2014e544a48fd9fb7301ee8b446e2","1890a0b2a77a48188a9a006af51d4ea6","1c0d862537914450946324c8a145af04","1c552950aa7043ff8c3f108798173c46","252d99e8b51d45e58a42714dd0e90fd4","2a6385d4e649433e89a2636d05be7e99","2b1d3056caa1496b863765c957d2f942","34fc04b2cbaa43d1ab142bf0a7f3eb3b","3cdf0cf512904354ba68a36728f246b7","41840861c0a4494f94f3a54fbd4d9943","41d812848a9b439c8c4c330a838e6616","4732bc82d5cb4976b0413b8ac1524595","4776eb8d58fd4a75b66820018b897e17","5e2500ea4a014e849977fc098ea9a835","60f35183946a43b4b718b6863df0eb9a","6b56a4db3e244387b12d7cf0bed3b55c","6b881f71dde74793a25ae8568c8aeeb2","70d353417c37451f8742b12fa3502850","7ce31c71cf7740d2b1b9452592eed853","863ebe2f492444358f2c9de7562084b2","86643d62d70443f6bef326fcbb673ab0","8970e00541ec4234bed08535fa14f392","90d77da84da74766aa7d844e5fd3faaa","9b91eb7cc20b4ad9bc48ac99c4ac87cc","af4c2da1ae18423087edf01b8e1f36d6","bf0b89ae4eb8453e9291d2834ab3c3f3","cecd744033ff487bbca173c75c8d9948","d5d8a3ba151d47ef8e9159956ecb5263","d80559e91b1e45848a6421eceb6bd24c","d86464b69435428dbd1666876f284fd1","dbfe708e32bb40579124db1987eed6eb","e1b7865746774b6a9a8293985626c15d","e67e7e378ebd44af9750988b85d1295e","ec2be9496a7d44c98e9ad618639b38d6","eeb2abc7a2074cd1901c2c800cd305bb","f2d78978ee4b4674868c14eca5f8e535"].includes(v)) return "/worksheet-pdfs/corrections/" + v + ".pdf";\n';
  assert.equal(content.split(correction).length, 2, 'one reviewed PDF routing change for every corrected worksheet');
  content = content.replace(correction, '');
  content = beforeSiteAccountShell(file, content);
  for (const {before, after} of aiEntryDelta.hunks) {
    const parts = content.split(after);
    assert.equal(parts.length, 2, 'one exact worksheet AI-entry hunk');
    content = parts.join(before);
  }
  assert.equal(sha256(content), aiEntryDelta.baselineSha256, 'unchanged viewer outside AI entry');
  return content;
}

// Retain the previous viewer fences after the scale PDF and its native text split into an immutable revision.
function beforeScaleFeedback(content: string): string {
  const revision = [
    '  // Wording revisions keep their own native text and leave archived exports intact.',
    '  if(manifest&&/^G[789]-T[0-9]+$/.test(manifest.prefix)&&/^[abc]$/.test(manifest.nativeLevel)&&',
    '      /^[a-f0-9]{32}$/.test(manifest.pdfHash)&&',
    "      url==='/noam-ai/native/'+manifest.prefix+'/'+manifest.nativeLevel+'/revisions/'+manifest.pdfHash+'/noam-ai.json'){return url;}",
    '',
  ].join('\n');
  for (const [current, prior] of [
    [revision, ''],
    ['catalog-migrations.js?v=20261124-scale-feedback', 'catalog-migrations.js?v=20261027-native1'],
    ['noam-curated-hints.js?v=20261124-scale-feedback', 'noam-curated-hints.js?v=20261120-three-digit-editions'],
  ]) {
    assert.equal(content.split(current).length, 2, 'one exact scale revision hunk');
    content = content.replace(current, prior);
  }
  return content;
}

// Restore the single GET and its two stale-response guards from f25bd4798.
function beforeManifestRecovery(content: string): string {
  const reviewedScope = [
    '      if(editionRequested){',
    '        hydrateEditionState(data);',
    '        document.body.dataset.noamCompanionEditionSearch=requestedSearch;',
    '        document.body.dataset.noamAiGrade=String(g);',
    '        document.dispatchEvent(new Event("noam-companion-gradechange"));',
    '      }',
  ].join('\n');
  assert.equal(content.split(reviewedScope).length, 2, 'one scope notification after edition binding');
  content = content.replace(reviewedScope, '      if(editionRequested){hydrateEditionState(data);}');
  const launcher = 'src="noam-site-companion.js?v=20261130-middle-grades"';
  assert.equal(content.split(launcher).length, 2, 'one versioned middle-school navigation widget');
  content = content.replace(launcher, 'src="noam-site-companion.js?v=20261101-sdk-lifecycle"');
  // Restore only the obsolete launcher positioning rule before comparing historic viewer hashes.
  const adjacent = '  .fab.hidden,.panel.hidden{display:none}';
  assert.equal(content.split(adjacent).length, 2, 'one reviewed mobile viewer CSS location');
  content = content.replace(adjacent, '  #noam-accessibility{right:max(10px,env(safe-area-inset-right))!important;bottom:calc(10px + var(--noam-tools-height) + var(--noam-badge-height) + env(safe-area-inset-bottom))!important}\n' + adjacent);
  content = beforeScaleFeedback(content);
  const requests = content.match(/^  function isCurrentLoad\(\)\{\n[\s\S]*?^  return fetchManifest\(\)$/gm) || [];
  assert.equal(requests.length, 1, 'one manifest retry block');
  assert.equal(sha256(requests[0]), 'e78fbfb98a1dbcfebd00ce0a307dcc72f5b96dc5210bde4cca5258cdf6573838', 'exact manifest retry block');
  const priorRequest = [
    '  return fetch(MANIFEST_PATH, { cache:"default" })',
    '    .then(function(response){',
    '      if (!response.ok){ throw new Error("manifest " + response.status); }',
    '      return response.json();',
    '    })',
  ].join('\n');
  let result = content.replace(requests[0], priorRequest);
  const guards = [
    ['      if(!isCurrentLoad()){throw new Error("MANIFEST_SUPERSEDED");}', '      if(loadVersion!==noamManifestLoadVersion||requestedSearch!==location.search){throw new Error("MANIFEST_SUPERSEDED");}'],
    ['      if(!isCurrentLoad()){return null;}', '      if(loadVersion!==noamManifestLoadVersion){return null;}'],
  ];
  for (const [current, prior] of guards) {
    assert.equal(result.split(current).length, 2, 'one reviewed stale-response guard');
    result = result.replace(current, prior);
  }
  return result;
}

it('reverses only the reviewed manifest recovery in both released viewer files', () => {
  for (const [file, priorHash] of [
    ['../../worksheet-viewer-noam.html', 'c328e7cb8a58500c80db412f32dd7da478743834c6809184f0b1471001810441'],
    ['public/worksheet-viewer-noam.html', '9c1eedb0bb2a1ea831831cb1a8920adf0caf2c38d35ec4cfc0b5612fefa1b226'],
  ]) {
    const source = beforeWorksheetAiEntry(file, read(file));
    assert.equal(sha256(beforeManifestRecovery(source)), priorHash, file);
    assert.throws(() => beforeManifestRecovery(source.replace('error.status===408', 'error.status===404')));
    assert.throws(() => beforeManifestRecovery(source.replace('if(!isCurrentLoad()){return null;}', 'if(loadVersion!==noamManifestLoadVersion){return null;}')));
  }
});

// Restore the two intentional edition-reader changes before checking the historic hashes.
function beforeThreeDigitEditions(content: string): string {
  const hunks: [string, string][] = [
  [
    "// Three-digit topic IDs belong to the reviewed edition path.\nvar okX =\n  (editionRequested ? /^(?:G[1-9]-T[0-9]{2}|G[7-9]-T[1-9][0-9]{2})$(?![\\s\\S])/ : /^G[1-9]-T\\d{2}$/)\n  .test(x) &&\n  x.indexOf(\n    \"G\" + g + \"-\"\n  ) === 0;\n\n",
    "var okX =\n  /^G[1-9]-T\\d{2}$/\n  .test(x) &&\n  x.indexOf(\n    \"G\" + g + \"-\"\n  ) === 0;\n\n"
  ],
  [
    "noam-curated-hints.js?v=20261120-three-digit-editions",
    "noam-curated-hints.js?v=20261107-edition-bindings1"
  ]
];
  for (const [current, previous] of hunks) {
    const sections = content.split(current);
    assert.equal(sections.length, 2, 'one exact change for three-digit edition IDs');
    content = sections.join(previous);
  }
  return content;
}

function beforeLegalPrivacy(file: string, content: string): string {
  if (file === 'public/worksheet-viewer-noam.html') {
    content = beforeThreeDigitEditions(beforeManifestRecovery(beforeWorksheetAiEntry(file, content)));
  }
  const delta = legalPrivacyDeltas.find((entry: any) => entry.file === file);
  if (!delta) return content;
  assert.equal(sha256(content), delta.candidateSha256, file + ' exact legal privacy candidate');
  for (const hunk of delta.hunks) {
    const parts = content.split(hunk.after);
    assert.equal(parts.length, 2, file + ' one exact legal privacy hunk');
    content = parts.join(hunk.before);
  }
  assert.equal(sha256(content), delta.baselineSha256, file + ' unchanged bytes outside the legal privacy hunks');
  return content;
}
// Noam, 2026-11-15: the WhatsApp group was removed from the site (home card,
// footer link, home-page data and its type). Reverse only these reviewed exact
// hunks before the legal privacy reversal; no historical hash is replaced.
const whatsappRemovalDeltaText = read('tests/fixtures/whatsapp-removal-reviewed-delta.json');
assert.equal(sha256(whatsappRemovalDeltaText), '34a79baa893980f0fee9d54f09d1d10ebd195fd89aa8b5775a5a4b95c70ffd6a');
const whatsappRemovalDeltas = JSON.parse(whatsappRemovalDeltaText).files;
// Learning header: the same per-letter משחקים label as SiteHeader. Reverse only
// these exact hunks before the WhatsApp candidate hash; no historical hash changes.
function beforeLearningNavRainbow(file: string, content: string): string {
  if (file !== 'public/learning.html') return content;
  const gamesMenu = [
    '          <a href="/math-tools">משחקים וכלים</a>\n          <a class="exact-nav-game exact-nav-game--pink" href="/games">פינת המשחקים של אליהו</a>',
    '          <a href="/math-tools">משחקים וכלים</a>\n          <a class="exact-nav-game exact-nav-game--orange" href="/games/kefel-mekutsar-2">משחק כפל מקוצר שנייה&nbsp;(beta)</a>\n          <a class="exact-nav-game exact-nav-game--green" href="/games/eliyahu-pythagoras">משחק משפט פיתגורס</a>',
  ] as const;
  assert.equal(content.split(gamesMenu[0]).length, 2, 'one exact learning games menu');
  content = content.replace(gamesMenu[0], gamesMenu[1]);
  const hunks = [
    ['noam-learning.css?v=20261118-nav-rainbow-1', 'noam-learning.css?v=20260910-mobile-1'],
    [
      'aria-haspopup="true" aria-label="משחקים"><span class="exact-nav-rainbow" aria-hidden="true"><span>מ</span><span>ש</span><span>ח</span><span>ק</span><span>י</span><span>ם</span></span></button>',
      'aria-haspopup="true">משחקים</button>',
    ],
    [
      '<a class="exact-nav-game exact-nav-game--orange" href="/games/kefel-mekutsar-2">',
      '<a class="exact-nav-game" href="/games/kefel-mekutsar-2">',
    ],
    [
      '<a class="exact-nav-game exact-nav-game--green" href="/games/eliyahu-pythagoras">',
      '<a class="exact-nav-game" href="/games/eliyahu-pythagoras">',
    ],
  ];
  for (const [after, before] of hunks) {
    assert.equal(content.split(after).length, 2, 'one exact learning games rainbow hunk');
    content = content.replace(after, before);
  }
  return content;
}
function beforeAddonsNav(file: string, content: string): string {
  if (file !== 'public/learning.html') return content;
  const pairs: Array<[string, string]> = [
    ['noam-learning.css?v=20261125-addons-1', 'noam-learning.css?v=20261118-nav-rainbow-1'],
    [
      '      <a class="exact-nav-games" href="/games" aria-label="משחקים"><span class="exact-nav-rainbow" aria-hidden="true"><span>מ</span><span>ש</span><span>ח</span><span>ק</span><span>י</span><span>ם</span></span></a>\n      <div class="exact-nav-tools">\n        <button type="button" class="exact-nav-tools__btn" data-tools-toggle aria-expanded="false" aria-controls="addons-menu" aria-haspopup="true">תוספים</button>\n        <div id="addons-menu" class="exact-nav-drop">\n          <a href="/math-tools">מחשבון מדעי</a>\n          <a href="/math-tools#practice-tools">כלי תרגול</a>\n        </div>\n      </div>',
      '      <div class="exact-nav-tools">\n        <button type="button" class="exact-nav-tools__btn" data-tools-toggle aria-expanded="false" aria-controls="extras-menu" aria-haspopup="true" aria-label="משחקים"><span class="exact-nav-rainbow" aria-hidden="true"><span>מ</span><span>ש</span><span>ח</span><span>ק</span><span>י</span><span>ם</span></span></button>\n        <div id="extras-menu" class="exact-nav-drop">\n          <a href="/math-tools">משחקים וכלים</a>\n          <a class="exact-nav-game exact-nav-game--pink" href="/games">פינת המשחקים של אליהו</a>\n        </div>\n      </div>',
    ],
  ];
  for (const [after, before] of pairs) {
    assert.equal(content.split(after).length, 2, 'one exact addons nav hunk');
    content = content.replace(after, before);
  }
  return content;
}
// Noam, 4 Dec 2026: the למורים item is a filled pill with the teacher mark.
// Reverse only that label and its cache key; the games rainbow stays as it was.
function beforeTeachersNavMark(file: string, content: string): string {
  if (file !== 'public/learning.html') return content;
  const pairs: Array<[string, string]> = [
    ['noam-learning.css?v=20261205-teachers-pill', 'noam-learning.css?v=20261129-header-launch'],
    [
      '<a class="exact-nav-teachers" aria-label="למורים" href="/teachers"><span class="exact-nav-teachers__mark" aria-hidden="true">🧑‍🏫</span>למורים</a>',
      '<a class="exact-nav-teachers" aria-label="למורים, Beta" href="/teachers">למורים<span class="exact-nav-new" aria-hidden="true">Beta</span></a>',
    ],
  ];
  for (const [after, before] of pairs) {
    assert.equal(content.split(after).length, 2, 'one exact teachers nav mark');
    content = content.replace(after, before);
  }
  // Noam, 5 Dec 2026: למורים sits immediately after אודותינו. Put that link
  // back after מתמטיקה לתיכון before the historical learning.html hashes.
  const placed = '      <a href="/aboutus">אודותינו</a>\n      <a class="exact-nav-teachers" aria-label="למורים, Beta" href="/teachers">למורים<span class="exact-nav-new" aria-hidden="true">Beta</span></a>\n';
  const former = '      <a href="/high-school-math">מתמטיקה לתיכון ↗</a>\n';
  assert.equal(content.split(placed).length, 2, 'one exact teachers nav placement');
  content = content.replace(placed, '      <a href="/aboutus">אודותינו</a>\n');
  assert.equal(content.split(former).length, 2, 'one exact high-school nav anchor');
  content = content.replace(
    former,
    former + '      <a class="exact-nav-teachers" aria-label="למורים, Beta" href="/teachers">למורים<span class="exact-nav-new" aria-hidden="true">Beta</span></a>\n',
  );
  return content;
}
function beforeWhatsappRemoval(file: string, content: string): string {
  if (file === 'public/learning.html') {
    const retiredMap = '<script src="/noam-retired-sheet-pages.js" defer></script>';
    assert.equal(content.split(retiredMap).length, 2, 'one retired-sheet page map');
    content = content.replace(retiredMap, '');
    content = beforeTeachersNavMark(file, content);
    content = beforeSiteAccountShell(file, content);
    const toolsAnchor = '      <a href="/math-tools">כלים</a>';
    const formerGamesAnchor = '      <a class="exact-nav-games" href="/games" aria-label="משחקים"><span class="exact-nav-rainbow" aria-hidden="true"><span>מ</span><span>ש</span><span>ח</span><span>ק</span><span>י</span><span>ם</span></span></a>';
    assert.equal(content.includes(formerGamesAnchor), false, 'the games menu is now private');
    assert.equal(content.split(toolsAnchor).length, 2);
    content = content.replace(toolsAnchor, formerGamesAnchor + '\n' + toolsAnchor);
    const toolsLink = [
      [
        '      <a class="exact-nav-games" href="/games" aria-label="משחקים"><span class="exact-nav-rainbow" aria-hidden="true"><span>מ</span><span>ש</span><span>ח</span><span>ק</span><span>י</span><span>ם</span></span></a>\n      <a href="/math-tools">כלים</a>',
        '      <a class="exact-nav-games" href="/games" aria-label="משחקים"><span class="exact-nav-rainbow" aria-hidden="true"><span>מ</span><span>ש</span><span>ח</span><span>ק</span><span>י</span><span>ם</span></span></a>\n      <div class="exact-nav-tools">\n        <button type="button" class="exact-nav-tools__btn" data-tools-toggle aria-expanded="false" aria-controls="addons-menu" aria-haspopup="true">תוספים</button>\n        <div id="addons-menu" class="exact-nav-drop">\n          <a href="/math-tools">מחשבון מדעי</a>\n          <a href="/math-tools#practice-tools">כלי תרגול</a>\n        </div>\n      </div>',
      ],
      [
        "    document.addEventListener('click',function(e){if(panel.hasAttribute('data-open')&&!e.target.closest('.exact-header'))setOpen(false);});\n  }\n})();",
        "    document.addEventListener('click',function(e){if(panel.hasAttribute('data-open')&&!e.target.closest('.exact-header'))setOpen(false);});\n  }\n  var tools=document.querySelector('.exact-nav-tools');\n  var toolsBtn=tools&&tools.querySelector('[data-tools-toggle]');\n  if(tools&&toolsBtn){\n    toolsBtn.addEventListener('click',function(e){\n      e.stopPropagation();\n      var open=tools.hasAttribute('data-open');\n      if(open)tools.removeAttribute('data-open');\n      else tools.setAttribute('data-open','');\n      toolsBtn.setAttribute('aria-expanded',String(!open));\n    });\n    document.addEventListener('click',function(e){\n      if(!tools.contains(e.target)){tools.removeAttribute('data-open');toolsBtn.setAttribute('aria-expanded','false');}\n    });\n  }\n})();",
      ],
    ] as const;
    for (const [current, previous] of toolsLink) {
      assert.equal(content.split(current).length, 2, 'one exact direct tools nav hunk');
      content = content.replace(current, previous);
    }
    // Only undo the header mount, the public-menu button, and the two cache keys
    // before applying the historical checks. The button landed with the live
    // Noam AI release and is not part of the older WhatsApp candidate bytes.
    const headerChanges = [
      [
        '      <button type="button" class="exact-nav-noam-ai" data-noam-ai-open aria-expanded="false" aria-controls="noam-site-companion-panel">\n        <img src="/design-exact/assets/avatar/ramzi-A-idle.svg" alt="" width="22" height="22">\n        <bdi dir="ltr" lang="en">Noam AI</bdi>\n      </button>\n',
        '',
      ],
      ['    <span data-noam-ai-launch-slot></span>\n', ''],
      ['noam-learning.css?v=20261129-header-launch', 'noam-learning.css?v=20261125-addons-1'],
      ['noam-site-companion.js?v=20261130-middle-grades', 'noam-site-companion.js'],
    ];
    for (const [current, previous] of headerChanges) {
      assert.equal(content.split(current).length, 2, 'one exact Noam AI header change');
      content = content.replace(current, previous);
    }
  }
  content = beforeGrowLegalLinks(file, content);
  content = beforeAddonsNav(file, content);
  content = beforeLearningNavRainbow(file, content);
  const delta = whatsappRemovalDeltas.find((entry: any) => entry.file === file);
  if (!delta) return content;
  assert.equal(sha256(content), delta.candidateSha256, file + ' exact WhatsApp removal candidate');
  for (const hunk of delta.hunks) {
    const parts = content.split(hunk.after);
    assert.equal(parts.length, 2, file + ' one exact WhatsApp removal hunk');
    content = parts.join(hunk.before);
  }
  assert.equal(sha256(content), delta.baselineSha256, file + ' unchanged bytes outside the WhatsApp removal hunks');
  return content;
}
// Grow readiness, 2026-11-24: the footer gained the three payment-policy links
// and the "everything on the site is free" disclaimer was corrected because the
// teacher area now has a paid plan. Reverse only these two reviewed hunks, so
// every historical hash below still describes the same bytes.
function beforeGrowLegalLinks(file: string, content: string): string {
  if (file !== 'src/data/home-page.json') return content;
  const hunks: Array<[string, string]> = [
    [
      '\n      { "label": "תקנון ותנאי רכישה", "href": "/purchase-terms" },\n      { "label": "ביטול עסקה והחזר", "href": "/cancellation" },\n      { "label": "מדיניות אספקת השירות", "href": "/delivery" },',
      '',
    ],
    [
      '"disclaimer": "דפי העבודה באתר ניתנים להורדה ללא תשלום. אזור המורים כולל מסלול בתשלום, ותנאיו מופיעים בעמוד תנאי הרכישה ובעמוד ביטול עסקה והחזר.",',
      '"disclaimer": "האתר נמצא כעת בשלבי הקמה ופיתוח, וכל השירותים והתכנים המוצגים בו ניתנים ללא תשלום. אין לראות באמור באתר משום התחייבות סופית מצד בעלי האתר, וייתכנו שינויים בתכנים בהמשך.",',
    ],
  ];
  for (const [after, before] of hunks) {
    const parts = content.split(after);
    assert.equal(parts.length, 2, 'one exact Grow legal footer hunk');
    content = parts.join(before);
  }
  return content;
}
// First567 drawing policy changes exactly one allowlist line. Reverse only the
// four reviewed geometry prefixes before the existing activation/file fences.
// Unknown identities, title fallback, guards and all remaining bytes stay fenced.
function beforeDrawingPolicy(content: string): string {
  const lines = content.match(/^var NOAM_DRAWING_HINT_GEOMETRY='[^'\n]+';$/gm) || [];
  assert.equal(lines.length, 1, 'one geometry allowlist');
  assert.equal(sha256(lines[0]), '98499f802c9e026f7d76ca770705e5ddcd513d3498f67ba171fd7264b52a2966', 'exact first567 policy line');
  let previous = lines[0];
  for (const prefix of ['G7-T86', 'G8-T84', 'G8-T87', 'G9-T85']) {
    assert.equal(previous.split(',' + prefix).length, 2, 'one added geometry prefix');
    previous = previous.replace(',' + prefix, '');
  }
  assert.equal(sha256(previous), '5467306fc61baacfd636d58909ffa943357b85931efe63fcec9f5236b982c31f', 'unchanged historical policy');
  return content.replace(lines[0], previous);
}

// Remove only the temporary CSS pause before every historical whole-file fence.
function beforeDrawingControlPause(content: string): string {
  const pause = '/* Temporary drawing-request pause; keep existing source-diagram enlargement available. */\n' +
    '#noamDraw,.noam-draw-action:not(.noam-diagram-expand){display:none!important}\n';
  assert.equal(content.split(pause).length, 2, 'one exact temporary drawing-request CSS block');
  return content.replace(pause, '');
}

it('first567 drawing policy changes only the reviewed line in the root mirror', () => {
  const current = beforeDrawingControlPause(beforeThreeDigitEditions(beforeManifestRecovery(beforeClassroomRecovery('../../worksheet-viewer-noam.html', read('../../worksheet-viewer-noam.html')))));
  assert.equal(sha256(current), '232f80e06dea7d7f410c2a03ad0c09ffbd6bfb9721bd5542e2a98260d7d2d6a9', 'exact root drawing policy candidate');
  assert.equal(sha256(beforeDrawingPolicy(current)), '91433585be9d6d4ec2bf3887bbafecec5b310f235382f56ebfcbe23de645e05c');
  assert.throws(() => beforeDrawingPolicy(current.replace('G7-T86', 'G7-T99')));
  assert.throws(() => beforeDrawingPolicy(current.replace('G9-T85', 'G9-T85,G9-T88')));
  const publicViewer = read('public/worksheet-viewer-noam.html');
  assert.throws(() => beforeActivation('public/worksheet-viewer-noam.html', publicViewer + '\n'));
  assert.throws(() => beforeActivation('public/worksheet-viewer-noam.html', publicViewer.replace('function noamPreparedHint(', 'function changedHint(')));
});

// The report-control observer fix changes only this exact assignment. Reverse
// it to the published 12e activation candidate before all existing fences.
function beforeReportObserverFix(content: string): string {
  assert.equal(sha256(content), '46232c6d67eefdeed286f74895cce4b5c4a2463d1965427d32ce006b58d348d2', 'exact report observer candidate');
  const previous = "    button.hidden=!document.querySelector('.noam-exercise-pin.is-active');";
  const current = "    var hidden=!document.querySelector('.noam-exercise-pin.is-active');\n    if(button.hidden!==hidden){button.hidden=hidden;}";
  assert.equal(content.split(current).length, 2, 'one exact report observer hunk');
  const restored = content.replace(current, previous);
  assert.equal(sha256(restored), '054e601e3aa5e653419f625d3d53c13fde31f47e0e1ed696e8334e5929605f7e', 'unchanged published activation candidate');
  return restored;
}

// Reverse this exact optional additional-package projection before every prior fence.
function beforeAdditionalProjection(file: string, content: string): string {
  if (file === 'src/lib/worksheetLinks.ts') {
    // Retired junior sheets link to their topic page. Reverse that before the
    // historical worksheetLinks hash.
    const retiredImport = "import { retiredJuniorWorksheetTarget } from './retiredJuniorWorksheets';\n";
    const retiredPdf = "  const retired = retiredJuniorWorksheetTarget(pdfId);\n  if (retired) return retired;\n";
    const retiredLevel = "  const retiredPage = retiredJuniorWorksheetTarget(level.pdfId);\n  if (retiredPage) return retiredPage;\n";
    assert.equal(content.split(retiredImport).length, 2, 'one retired-sheet import');
    assert.equal(content.split(retiredPdf).length, 2, 'one retired PDF link');
    assert.equal(content.split(retiredLevel).length, 2, 'one retired viewer link');
    content = content.replace(retiredImport, '').replace(retiredPdf, '').replace(retiredLevel, '');
  }
  if (file === 'src/lib/worksheetLinks.ts') {
    // Live e2477f3e extracted the direct PDF href. Reverse only that helper
    // so the historical worksheetLinks hash still describes the same bytes.
    const helper = 'export function worksheetPdfHref(catalog: CatalogV1, pdfId: string): string {\n  return catalog.config.pdfBase + pdfId + \'.pdf\';\n}\n\n';
    assert.equal(content.split(helper).length, 2, 'one exact worksheet PDF helper');
    content = content.replace(helper, '');
    const direct = '  const pdfDirect = catalog.config.pdfBase + level.pdfId + \'.pdf\';\n';
    const viewerEnabled = '  const viewerEnabled = !!catalog.config.viewer.enabled;\n';
    assert.equal(content.split(viewerEnabled).length, 2, 'one exact viewer-enabled line');
    content = content.replace(viewerEnabled, direct + viewerEnabled);
    const pdfReturn = '  if (!usesViewer) return worksheetPdfHref(catalog, level.pdfId);\n';
    assert.equal(content.split(pdfReturn).length, 2, 'one exact PDF return');
    content = content.replace(pdfReturn, '  if (!usesViewer) return pdfDirect;\n');
  }
  const hunks: Record<string, [string, string][]> = {
    'src/lib/catalog/loadCatalog.ts': [
      ["import { mergeReviewedCatalog } from '../../../../../scripts/lib/reviewed-ramzi-activation.mjs';\nimport additionalTrust from '../../../../catalog/ramzi-additional-trust.v1.json';\n", ''],
      ['return mergeReviewedCatalog(data, editionRegistry, data.ramziActivation, data.ramziHintCorrection, data.reviewedRamziActivations, additionalTrust)', 'return mergeWorksheetEditions(data, editionRegistry, data.ramziActivation, data.ramziHintCorrection)'],
    ],
    'src/lib/worksheetLinks.ts': [
      ["  const viewerEditionId = edition.viewerEditionId || (isNewEdition ? edition.editionId : undefined);\n  if (viewerEditionId) viewerUrl.searchParams.set('edition', viewerEditionId);", "  if (isNewEdition) viewerUrl.searchParams.set('edition', edition.editionId);"],
    ],
  };
  if (!hunks[file]) return content;
  for (const [after, before] of hunks[file]) {
    assert.equal(content.split(after).length, 2, file + ' one exact additional-package hunk');
    content = content.replace(after, before);
  }
  const original: Record<string,string> = {'src/lib/catalog/loadCatalog.ts': '6c7d53bf766a4fce18dd2e2331c59f15f56ea0a208e0fbba8bc382bf8f687d22', 'src/lib/worksheetLinks.ts': '1ed2a623c2dc08d23b9ecfedc9f89120d240dfd72e01d55b93f84614e670826b'};
  assert.equal(sha256(content), original[file], 'unchanged pre-additional file');
  return content;
}

// The elementary print index adds one import and wraps the existing catalog result.
function beforeElementaryPrintIndex(content: string): string {
  assert.equal(sha256(content), '5dbfd7f47122d9316dcac9176f49c0d57e97e95a0d0ae20d60e41e7cd1082ab5', 'reviewed elementary print loader');
  const merge = 'mergeReviewedCatalog(data, editionRegistry, data.ramziActivation, data.ramziHintCorrection, data.reviewedRamziActivations, additionalTrust) as CatalogV1;';
  const hunks: [string, string][] = [
    ["import printFiles from '../../data/elementary-print-worksheets.json';\n", ''],
    [
      `  const catalog = ${merge}
  return {
    ...catalog,
    elementaryPrintTopics: printFiles.map(({ grade, topicId, slug, levels }) =>
      ({ grade, topicId, slug, levels: Object.keys(levels) })),
  };`,
      `  return ${merge}`,
    ],
  ];
  for (const [after, before] of hunks) {
    const parts = content.split(after);
    assert.equal(parts.length, 2, 'one exact elementary print loader hunk');
    content = parts.join(before);
  }
  assert.equal(sha256(content), 'f7ebb9c4ac4330e14835875a37601f8c94dd9c94e6752b17131f6dcbddbb97a3', 'catalog loader before elementary print index');
  return content;
}

function beforeSharedLearningAccount(file: string, content: string): string {
  if (file === 'public/noam-learning-boot.js') {
    const start = '  window.NoamEnsureSupabase = function (done) {\n';
    return reverseAccountEdits(content, [
      [start + '    if (window.NoamSiteAuth) {\n      window.NoamSiteAuth.loadSdk().then(done, done);\n      return;\n    }\n', start],
      ["    s.src = 'noam-learning.js?v=20261204-site-account-1';", "    s.src = 'noam-learning.js?v=20261114-edition-learning1';"],
    ]);
  }
  if (file !== 'public/noam-learning.js') return content;
  const createClient = "window.supabase.createClient(cfg.url,cfg.key,{auth:{flowType:'pkce',storageKey:'noam-learning-auth-v1',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}})";
  const signIn = ' async function signInWithGoogle(){\n';
  const logoutButton = "   authBox.append(button('התנתקות',async function(){";
  const localLogout = "var r=await client.auth.signOut({scope:'local'});if(r.error){fail();return;}tell('התנתקתם. מוצגים כעת רק הסימונים המקומיים במכשיר.');}";
  const bridge = "if(event==='SIGNED_OUT')fetch('/api/teacherSession',";
  return reverseAccountEdits(content, [
    ['return window.NoamGoogleClient||(window.NoamGoogleClient=' + createClient.replace('detectSessionInUrl:true', 'detectSessionInUrl:portalMode') + ');', 'return ' + createClient + ';'],
    [signIn + "  if(signInPending||engine.snapshot().user)return;\n" +
     "  if(window.NoamSiteAuth){try{await window.NoamSiteAuth.signIn();}catch(e){tell('לא הצלחנו לפתוח את הכניסה בגוגל. אפשר להמשיך ללא כניסה.');}return;}\n", signIn],
    [logoutButton + "if(window.NoamSiteAuth){try{await window.NoamSiteAuth.signOut();}catch(e){fail();}return;}" + localLogout + ",'nl-legacy-logout'));",
     logoutButton + localLogout + '));'],
    ["   if(event==='SIGNED_OUT'&&window.NoamSiteAuth){if(!window.NoamSiteAuth.isChanging())window.NoamSiteAuth.externalSignOut().catch(function(){});}\n   else " + bridge,
     '   ' + bridge],
  ]);
}

function beforeActivation(file: string, content: string): string {
  if (file === 'public/noam-learning.js') {
    const retiredOpen = "  var retiredPages = typeof window !== 'undefined' ? window.NOAM_RETIRED_SHEET_PAGES : null;\n  var retiredPage = retiredPages && retiredPages[String(item.pdf || '').toLowerCase()];\n  if (retiredPage) return retiredPage;\n";
    assert.equal(content.split(retiredOpen).length, 2, 'one retired learning link');
    content = content.replace(retiredOpen, '');
  }
  content = beforeSharedLearningAccount(file, content);
  if (file === 'public/noam-learning.js') {
    // Only the shared worksheet's progress lookup changed for grade 9 review.
    const selectPlacement = [
      "  var topic=Number(params.get('topic'));",
      "  if(!direct || edition!=='legacy' || !topic || direct.parent===topic || direct.x!==params.get('x'))return direct;",
      "  // A review topic opens the source PDF while keeping progress in the selected topic.",
      "  var placements=catalog.filter(function(item){",
      "   return item.trackPlacementProgress===true && !item.editionId && item.parent===topic && item.sourceGrade===direct.g &&",
      "    item.sourcePrefix===direct.x && item.pdf===direct.pdf && item.l===direct.l;",
      "  });",
      "  return placements.length===1?placements[0]:direct;",
      "",
    ].join('\n');
    assert.equal(content.split(selectPlacement).length, 2, 'one exact review placement lookup');
    const direct = '  var direct=catalog.find(function(item){';
    assert.equal(content.split(direct).length, 2, 'one direct worksheet lookup');
    content = content.replace(selectPlacement, '').replace(direct, '  return catalog.find(function(item){');
  }
  if (file === 'src/lib/catalog/loadCatalog.ts') content = beforeElementaryPrintIndex(content);
  content = beforeAdditionalProjection(file, content);
  content = beforeLegalPrivacy(file, beforeWhatsappRemoval(file, content));
  if (file === 'src/lib/catalog/loadCatalog.ts') {
    // Reverse only the optional correction argument, then retain the complete
    // previous activation and historical file hashes below.
    const previous = '  return mergeWorksheetEditions(data, editionRegistry, data.ramziActivation) as CatalogV1;';
    const current = '  return mergeWorksheetEditions(data, editionRegistry, data.ramziActivation, data.ramziHintCorrection) as CatalogV1;';
    assert.equal(content.split(current).length, 2, 'one exact optional correction argument');
    content = content.replace(current, previous);
  }
  if (file === 'public/worksheet-viewer-noam.html') {
    content = beforeDrawingControlPause(content);
    content = beforeReportObserverFix(content);
    assert.equal(sha256(content), '054e601e3aa5e653419f625d3d53c13fde31f47e0e1ed696e8334e5929605f7e', 'exact public drawing policy candidate');
    content = beforeDrawingPolicy(content);
  }
  const delta = activationDeltas.find((entry: any) => entry.file === file);
  if (!delta) return content;
  assert.equal(sha256(content), delta.candidateSha256, file + ' exact activation candidate');
  for (const hunk of delta.hunks) {
    assert.equal(content.split(hunk.after).length, 2, file + ' one exact activation hunk');
    content = content.replace(hunk.after, hunk.before);
  }
  assert.equal(sha256(content), delta.baselineSha256, file + ' unchanged bytes outside activation');
  return content;
}

it('additional package loader and base links preserve all original fences', () => {
  for (const file of ['src/lib/catalog/loadCatalog.ts','src/lib/worksheetLinks.ts']) {
    assert.doesNotThrow(() => beforeActivation(file, read(file)));
    assert.throws(() => beforeActivation(file, read(file) + '\n'));
  }
  assert.throws(() => beforeActivation('src/lib/worksheetLinks.ts', read('src/lib/worksheetLinks.ts').replace('edition.viewerEditionId ||', 'edition.unreviewedAlias ||')));
});

it('hint-correction loader reversal preserves all earlier exact fences', () => {
  const file = 'src/lib/catalog/loadCatalog.ts', current = read(file);
  assert.doesNotThrow(() => beforeActivation(file, current));
  assert.throws(() => beforeActivation(file, current.replace('elementary-print-worksheets.json', 'other-print-worksheets.json')));
  assert.throws(() => beforeActivation(file, current.replace('Object.keys(levels)', 'Object.values(levels)')));
  assert.throws(() => beforeActivation(file, current.replace('data.ramziHintCorrection', 'data.unreviewedCorrection')));
  assert.throws(() => beforeActivation(file, current + '\n'));
});

it('temporary drawing-control pause reverses exactly without weakening original figure or script fences', () => {
  const current = read('public/worksheet-viewer-noam.html');
  assert.equal(sha256(beforeDrawingControlPause(beforeLegalPrivacy('public/worksheet-viewer-noam.html', current))), '46232c6d67eefdeed286f74895cce4b5c4a2463d1965427d32ce006b58d348d2');
  assert.throws(() => beforeDrawingControlPause(current.replace(':not(.noam-diagram-expand)', '')));
  const pause = current.match(/\/\* Temporary drawing-request pause[^]*?display:none!important}\n/)![0];
  assert.throws(() => beforeDrawingControlPause(current + '\n' + pause));
  assert.throws(() => beforeActivation('public/worksheet-viewer-noam.html', current.replace('function noamAddDiagramExpansion(', 'function changedExpansion(')));
});

it('legal privacy reversal accepts only the reviewed exact hunks', () => {
  for (const file of ['src/data/home-page.json', 'public/learning.html', 'public/worksheet-viewer-noam.html']) {
    const current = beforeWhatsappRemoval(file, read(file));
    assert.doesNotThrow(() => beforeLegalPrivacy(file, current));
    assert.throws(() => beforeLegalPrivacy(file, current + '\n'));
    assert.throws(() => beforeLegalPrivacy(file, current.replace('/privacy', '/privacy-unreviewed')));
  }
});

it('WhatsApp removal reversal accepts only the reviewed exact hunks', () => {
  for (const file of ['src/data/home-page.json', 'public/learning.html', 'src/lib/homePage.ts']) {
    const current = read(file);
    assert.ok(!current.includes('chat.whatsapp.com'), file + ' has no WhatsApp group link');
    assert.doesNotThrow(() => beforeWhatsappRemoval(file, current));
    assert.ok(beforeWhatsappRemoval(file, current).toLowerCase().includes('whatsapp'), file + ' reversal restores the removed hunks');
    assert.throws(() => beforeWhatsappRemoval(file, current + '\n'));
    assert.throws(() => beforeWhatsappRemoval(file, ' ' + current));
  }
});

const protectedFiles: Record<string, string> = {
  // Optional server secrets QWEN_API_KEY and NOAM_RECAPTCHA_SECRET_KEY were
  // added so the headless Noam AI route can read Wix Secrets Manager.
  // wix({ robots: false }): Wix's injected /robots.txt was replacing ours and
  // warning at build. Reviewed for the cut-over; ConceptLoop is untouched.
  // OTTERLY_API_KEY added to the env schema (optional secret, read from env only).
  // QWEN_BASE_URL and QWEN_MODEL are optional secrets for the Model Studio endpoint.
  // Noam, 2026-10-30: add only optional server-secret schemas for the v2
  // human challenge. Removing those two lines exactly restores live 64933173.
  // Existing reCAPTCHA v3 settings and every other config byte are unchanged.
  // Reviewed 2026-11-11 packaging fix for the authorized landing publication:
  // add only compactServerBuild's import and integration registration. Removing
  // exactly those additions restores 7db60ed4. All 40 client assets are identical;
  // 376 routes, 104 built-page checks and six motion/Stop checks were verified.
  // Preserve this exact-file fence; no other configuration is relaxed.
  // 2026-11-12: Noam requested private skill-based worksheet generation.
  // Add only the optional server-secret TEACHER_GENERATION_SERVICE_KEY schema.
  // Removing that single line restores the preceding protected hash exactly;
  // no value is committed, client-exposed or required by existing teacher tools.
  // 2026-11-14: Noam requested moving private generation off the Mac.
  // Add only optional server-secret WORKER_URL and WORKER_WAKE_SECRET schemas.
  // Removing those two exact lines restores ee86254e above; all other config
  // bytes stay unchanged. Auth/API tests and the client bundle scan preserve
  // owner-only generation and keep both fields out of browser assets.
  // 2026-11-28: Grow merchant review. Add only the optional server-secret
  // GROW_IPN_SECRET and NOAM_TEACHER_GRANT_SECRET schemas, so the IPN route can
  // verify a signature instead of trusting the browser redirect. Removing those
  // two exact lines and their three comment lines restores 2b0d764b above; no
  // value is committed, and tests/env-schema-parity.test.ts keeps the preview
  // config in step. This is a reviewed configuration change, not a regen.
  // 2026-11-29: the live IPN verified a signature and then answered
  // NOT_CONFIGURED, because the worker has no process.env and the Supabase URL
  // and anon key were never in the schema. Add only those two optional
  // server-secret fields and their three comment lines; removing them restores
  // b564cc86 above. Verified live: a signed IPN now grants and a refund revokes.
  // Add only the two optional server-side contact queue credentials.
  // The cloud contact responder adds one optional server-side Inkbox credential.
  // 2026-11-30: the teacher purchase. Add only the optional server-secret
  // GROW_PAYMENT_URL_MONTHLY and GROW_PAYMENT_URL_YEARLY schemas and their
  // three comment lines, so middleware can read the two Grow plan links on the
  // worker. Removing those five exact lines restores c10cfa34; no link is
  // committed, and tests/env-schema-parity.test.ts keeps the preview config in
  // step. This is a reviewed configuration change, not a regen.
  // 2026-11-30: the paid teacher files. Add only the optional server-secret
  // NOAM_TEACHER_FILES_PRIVATE_KEY schema and its four comment lines, so
  // middleware can open the sealed answer PDFs and Word bank on the worker.
  // Removing those five exact lines restores bf7bb941; no key is committed,
  // and tests/env-schema-parity.test.ts keeps the preview config in step.
  // This is a reviewed configuration change, not a regen.
  // December pricing adds three optional server-side Grow checkout links. Removing
  // their declarations restores 50ceb92c; no other configuration changed.
  'astro.config.mjs': 'a2e0048fb83b5363e079c82a1233518afd278f1b7ca7ad3df49ebbcc8978d9d7',
  // Noam requested restoring main's reviewed native PDF catalog on baseline
  // (30 October 2026), keeping the baseline Hebrew title corrections.
  // G9 PDF v2, G8 PDF v2 (two c2 levels), and G7 PDF v2.
  // Packages-120: replaced student PDF ids and added G9-T46 (דלתון) in the geometry group.
  // Visible topic labels: סינתזה גאומטרית → שילוב גאומטרי, and the grade-6 synthesis sheet → סיכום.
  // Noam, 2026-11-02: G9-T07 republished with its final-answers pages (new PDF ids only).
  // Noam, 2026-11-02: batch 2 (G9-T04, G9-T05, G9-T10, G9-T11) republished with final answers.
  // Batch 3 (2026-11-02): G9-T17, G9-T18, G9-T19 and G9-T20 republished with final answers; the catalog points at their new PDFs.
  // Batch 4 (2026-11-02): 92 grade 7-9 topics, 276 sheets, republished with final answers; the catalog points at their new PDFs.
  // Batch 5 (2026-11-03): 72 more grade 7-9 sheets republished with final answers; the catalog points at their new PDFs.
  // Batch 6 (2026-11-03): G8-T65 (3 sheets) republished with final answers; the catalog points at its new PDFs.
  // 2026-11-03: four source-recovered grade 8 worksheets; question pages pixel-identical; final answers appended.
  // Final answers completed for remaining22 sheets; verified source identity with authorized AA-only differences, 2026-11-03.
  // 2026-11-08: Noam's elementary renewal adds the reviewed G3-T10 edition.
  // Removing only editions/defaultEditionId restores every prior catalog field;
  // worksheet-editions.test.ts binds the refreshed snapshot to the real registry.
  // This is an intentional content addition; deployment still needs PR approval.
  // Noam's explicit 8 November publication scope disables the elementary
  // edition viewer; all old fields and PDFs remain covered by edition tests.
  // Noam, 2026-11-09: new grade 8 topic 67 (statistics: collecting and reading data,
  // frequency and relative frequency), three levels; Noam prefix G8-T67 once its
  // whole-question manifests were mapped, so the levels open in the viewer.
  'src/data/catalog.v1.json': 'e00640f0add56da45c47ce3a677a233dc71e37981925835c76c43fa89d6dc7f5',
  // 2026-11-07: Noam's elementary worksheet renewal adds published editions
  // alongside every legacy PDF. worksheet-editions.test.ts verifies the empty
  // registry leaves the full snapshot and all 507 elementary links unchanged,
  // rejects unpublished/duplicate identities and keeps level siblings together.
  // This intentionally extends catalog behavior, not a presentation-only edit.
  'src/lib/catalog/loadCatalog.ts': '4c05a7c373e7bef46f47d8a5dd74a152eab160de7d46957dcb377ebeb2fdb786',
  // Viewer links forward the c2 sibling as pc2.
  // Explicit edition links are additive; omitted edition preserves legacy URLs.
  'src/lib/worksheetLinks.ts': '1ed2a623c2dc08d23b9ecfedc9f89120d240dfd72e01d55b93f84614e670826b',
  // Four additive elementary films restored from main (30 October 2026).
  // Existing baseline films and kite rendering remain intact.
  // kite-construct film added for /kite-grade-9 (explicit content, not a design regen).
  'src/lib/conceptLoops.ts': '4bb9672e19a77ed3cb21e33b8592d26156a9edca19f831cc32cf41e689c7e634',
  // Brave motion: site opt-in overrides prefers-reduced-motion inside the film.
  // Kite caption says חלקי 2 instead of a slash fraction.
  'src/components/ConceptLoop.astro': '4c616613dede35dc1deb60d11941e4b3b0aa051c3b20b5239b23ec7582036767',
  // HeroLoop.astro is the homepage shell (which loops are emitted). The engine
  // above stays byte-identical; the home hero may lazy-load existing loops.
  // One readout line only: S = (a · h) : 2 school notation, PR #40 via PR #41.
  // 2026-11-21 accessibility round: the apex handle becomes a focusable slider and
  // three 44 px buttons move it, so the explorer also works without a pointer. The
  // drawing, the readout line and the maths are untouched; triangle-explorer tests
  // cover the new routes. Reviewed on purpose, not a design regen.
  'src/components/TriangleAreaExplorer.astro': '6ac6caf049461a1d9bd1ae170fc539d51997263fbbdeb247d7e29a3bc5fb8128',
  // Noam, 2026-11-15: WhatsApp group removed from homePage.ts, home-page.json and
  // learning.html; beforeWhatsappRemoval reverses only those reviewed hunks.
  'src/lib/homePage.ts': '26a884245860716a5b6dd3aa6189c9d07fcd99e21dc50fca8cf70116a3ba67fb',
  'src/data/home-page.json': 'af14191d863d623cfb95e65f28ca258663d4b8be01a1ef07d520c8b1e47ff73b',
  // Head favicon/manifest/theme-color tags (b7eab08, PR #34) + noam-site-companion.js (20d0ad0f, PR #82).
  // Noam, 2026-11-02: add site header/nav, footer, fonts and /noam-accessibility.js on learning.html.
  // Noam, 2026-11-09: the למורים menu badge reads Beta instead of חדש, as in SiteHeader.astro.
  'public/learning.html': '9b2cdda6f98ea6967be33829c0d6826e85c51b85cd24d3283fd661b483c9235e',
  'public/noam-learning-config.js': '90228359e65a99300b7d5017ddc58edce650b0b1a403a13b40c22608330f4ca7',
  // Lazy Supabase: guest learning no longer downloads the SDK. Google sign-in
  // and an existing session still load it, then recreate the engine.
  'public/noam-learning.js': 'c6d55b6c39e0a5c5d99ae7b14d5a53fecaf92ad21e80e86ecd5d71013a39cdba',
  'public/noam-learning-boot.js': '8a4976b19a32a4e1820b4c8aa391004973988a3126337fe2b3355406220d8cd1',
  'public/noam-learning-auth-redirect.js': '8fcd0ee6ef88a5816bb220b5a23b63821b65d0b3574dbcbfdcda6fc73cc34147',
  // Elementary editions: keyset pagination preserves progress beyond 1,000 rows.
  // Dedicated tests cover complete reads, partial failure and account switching.
  'public/noam-learning-core.js': '47024e91c4d9f7c12f85038abe029a336aa312bddc2191a83a23643f8f889264',
  'src/pages/sitemap-index.xml.ts': 'a37b33d949ab71b22bb4672aa646bfd4233cc370874c931cf66602ee23ac08c8',
  'src/pages/sitemap-pages.xml.ts': '08fc6902c46261d6e259c04441ff26822bdb42ffaf380c570f1b40fffff073cf',
  'src/pages/sitemap-blog.xml.ts': '6e43bead2349fb12450625e9e825b612db4e4a601e0a12a6838ad061bb42f3f2',
};

describe('exact-design protected live-baseline boundaries', () => {
  for (const [file, expected] of Object.entries(protectedFiles)) {
    it(`preserves ${file}`, () => {
      let content = beforeActivation(file, read(file));
      if (file === 'astro.config.mjs') {
        // Reverse the one lesson checkout setting before checking the December pricing baseline.
        const yearly = "      GROW_PAYMENT_URL_YEARLY_325: envField.string({ context: 'server', access: 'secret', optional: true }),\n";
        const release = "      GROW_NEW_PURCHASES_OPEN: envField.string({ context: 'server', access: 'secret', optional: true }),\n";
        const lesson = "      GROW_PAYMENT_URL_PRIVATE_LESSON_200: envField.string({ context: 'server', access: 'secret', optional: true }),\n";
        // Noam, 3 Dec 2026: after the launch the regular yearly product is the 399 one, so its link replaces the 325 one.
        const yearly390 = yearly.replace('GROW_PAYMENT_URL_YEARLY_325', 'GROW_PAYMENT_URL_YEARLY_390');
        assert.equal(content.split(yearly390).length, 2, 'the 390 yearly link is declared once, in place of the 325 one');
        content = content.replace(yearly390, yearly);
        assert.equal(content.split(yearly + release + lesson).length, 2, 'the lesson link is declared once beside the existing Grow links');
        content = content.replace(yearly + release + lesson, yearly);
        // Noam, 4 Dec 2026: Grow's payment notification can arrive form-encoded, so
        // Astro's cross-site form check runs in src/middleware.ts instead, with one
        // exemption (src/lib/originCheck.ts, tests/origin-check.test.ts). Strip only
        // that exact setting and its two comment lines.
        const originCheck =
          "  // Astro's cross-site form check runs in src/middleware.ts instead (same rule,\n" +
          "  // src/lib/originCheck.ts), so that Grow's payment notification can be exempt.\n" +
          '  security: { checkOrigin: false },\n';
        assert.equal(content.split(originCheck).length, 2, 'the cross-site form check is switched off once, with its comment');
        content = content.replace(originCheck, '');
        // Page rate limit. Optional worker env. Unset stays log and never blocks.
        // Removing this comment and the two keys restores the hash above.
        const pageRate =
          '      // Page/PDF rate limit on the worker fetch hook. Unset = log (never blocks).\n' +
          "      PAGE_RATE_LIMIT_MODE: envField.string({ context: 'server', access: 'secret', optional: true }),\n" +
          "      PAGE_RATE_LIMIT_PER_MINUTE: envField.string({ context: 'server', access: 'secret', optional: true }),\n";
        assert.equal(content.split(pageRate).length, 2, 'the page rate limit env is declared once');
        content = content.replace(pageRate, '');
        // Noam, 16 Dec 2026: one stylesheet per document so the homepage logo
        // is not waiting on several CSS files. Reverse only this exact block.
        const cssSplit = '  // One stylesheet per document. The homepage logo was waiting on several CSS files.\n  vite: { build: { cssCodeSplit: false } },\n';
        assert.equal(content.split(cssSplit).length, 2, 'css code splitting is switched off once');
        content = content.replace(cssSplit, '');
      }
      if (file === 'src/data/catalog.v1.json') {
        // Noam, 16 Dec 2026: retired junior legacy levels are removed from the
        // snapshot. The historical reversal chain read those level objects, so
        // the locked hash is this scrubbed file. Current edition sheets stay.
        const retired = Object.keys(JSON.parse(read('src/data/retired-junior-worksheet-redirects.json')));
        assert.equal(retired.length, 423);
        for (const id of retired) assert.equal(content.includes(id), false, id);
      }
      if (file === 'public/noam-learning.js') {
        // Noam's private teacher access adds exactly one same-origin JSON POST
        // logout bridge to the existing learning auth listener (PR448). Reverse
        // this reviewed addition, including its line breaks, then retain the
        // pre-teacher c6d55b6c hash. Every other learning byte stays protected.
        // teacher-session/client tests exercise the new logout behavior.
        const approvedListener =
          "  client.auth.onAuthStateChange(function(event,session){\n" +
          "   if(event==='SIGNED_OUT')fetch('/api/teacherSession',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout'}),credentials:'same-origin',cache:'no-store'}).catch(function(){});\n" +
          "   setTimeout(function(){engine.setUser(session&&session.user).catch(fail);},0);\n" +
          "  });";
        const priorListener =
          "  client.auth.onAuthStateChange(function(event,session){setTimeout(function(){engine.setUser(session&&session.user).catch(fail);},0);});";
        assert.equal(content.split(approvedListener).length, 2, 'exactly one approved JSON logout bridge');
        content = content.replace(approvedListener, priorListener);
      }
      if (file === 'public/noam-learning-boot.js') {
        // Noam approved PDF-only elementary publication, without new DB/auth
        // activity. Removing this exact early exit restores the old boot.
        const guard = '  if (window.NOAM_ELEMENTARY_PDF_ONLY) return;\n';
        assert.equal(content.split(guard).length, 2);
        content = content.replace(guard, '');
        // The authorized teacher logout bridge requires a new client version.
        // Normalize only that exact query; SDK loading, guest behavior and the
        // existing elementary early exit remain independently fenced.
        const approvedScript = "    s.src = 'noam-learning.js?v=20261111-teacher-post-session';";
        const priorScript = "    s.src = 'noam-learning.js?v=20261002-lazy-supabase';";
        assert.equal(content.split(approvedScript).length, 2, 'exactly one approved learning client version');
        content = content.replace(approvedScript, priorScript);
      }
      assert.equal(sha256(content), expected, `${file} is outside the approved presentation-only scope`);
    });
  }

  it('preserves the shared head exactly, including SEO, canonical, fonts and robots', () => {
    const head = read('src/layouts/BaseLayout.astro').match(/<head(?:\s[^>]*)?>[\s\S]*?<\/head>/i)?.[0];
    assert.ok(head, 'BaseLayout must retain its head');
    // SEO cut-over (issue): one title/description/canonical, full OG+Twitter,
    // and a wider Wix-duplicate strip. Reviewed on purpose; not a design tweak.
    // SEO stage 4: title/description/OG/breadcrumb read approvedSeoProposal(seoPath)
    // (only rows with approved: true). Reviewed on purpose; not a design tweak.
    // Noam, 2026-11-10: explicitly approved fixing and publishing duplicate SEO.
    // Authored metadata gains ownership markers; server-seo.test.ts verifies
    // removal of matching Wix defaults before delivery instead of client JS.
    // Existing fonts, icons, schema and metadata values remain protected here.
    // 2026-11-29: Noam approved installing Google Analytics 4 (gtag.js,
    // G-6NF6B915E2) for the NoamDoronMath web stream. The tag renders only on
    // the production hosts (showAnalytics guard), never on preview or dev.
    // Explicit analytics addition — reviewed, not a silent regen.
    const seoSlot = '    <slot name="seo-tags" />\n';
    const accountAssets = seoSlot +
      '    <link rel="stylesheet" href="/site-account.css?v=20261205-g1" />\n' +
      '    <script is:inline src="/site-account-auth.js?v=20261204-2" defer></script>\n';
    assert.equal(head.split(accountAssets).length, 2, 'one account stylesheet and session bridge after the SEO slot');
    let historical = head.replace(accountAssets, seoSlot);
    // Noam, 16 Dec 2026: homepage speed. Reverse only these reviewed head hunks.
    const criticalShell = [
      '    <meta name="viewport" content="width=device-width, initial-scale=1" />\n',
      '    {Astro.url.pathname === \'/\' && (\n',
      '      <style is:inline>\n',
      '        /* Homepage critical shell. The rest of the Astro CSS is applied just after first paint. */\n',
      '        body.exact-site{margin:0;background:#fbfaf5;color:#22305a}\n',
      '        .exact-frame{min-height:100vh;background:#fbfaf5}\n',
      '        .exact-header{position:sticky;top:0;z-index:20;background:rgba(251,250,245,.92);border-bottom:2px solid #22305a;padding-top:50px}\n',
      '        .exact-header__row{display:flex;align-items:center;gap:10px;flex-wrap:nowrap;max-width:1320px;margin:0 auto;padding:8px 14px}\n',
      '        .exact-header nav[data-nav-panel]{display:flex;align-items:center;gap:4px}\n',
      '        .exact-header [data-exact-logo]{height:68px;width:auto;aspect-ratio:240/102;display:block}\n',
      '        .exact-nav-toggle,.exact-nav-learn-mobile,.exact-nav-search-mobile,.exact-nav-noam-ai{display:none}\n',
      '        @media (max-width:1023px){\n',
      '          .exact-header [data-exact-logo]{height:52px!important}\n',
      '          .exact-header__learn{display:none!important}\n',
      '          .exact-header nav[data-nav-panel]{display:none}\n',
      '          .exact-nav-toggle{display:inline-flex!important;align-items:center;min-height:44px;margin-inline-start:auto}\n',
      '        }\n',
      '        .exact-home .hero-loop{width:100%;min-height:220px}\n',
      '        .exact-home .hero-loop .concept-loop__svg,.hero-loop .concept-loop__svg{display:block;width:100%;height:auto;aspect-ratio:560/340}\n',
      '        .exact-hero{position:relative;max-width:1200px;margin-inline:auto;padding:64px 24px 80px;display:grid;grid-template-columns:minmax(0,1.08fr) 252px minmax(0,1.15fr);column-gap:28px;align-items:center}\n',
      '        @media (max-width:980px){\n',
      '          .exact-hero{grid-template-columns:minmax(0,1fr);row-gap:28px;padding-block:64px 132px}\n',
      '          .exact-hero__panel{grid-column:1;grid-row:1}\n',
      '          .exact-hero__copy{grid-column:1;grid-row:2}\n',
      '        }\n',
      '        .nd-webinar-slot{min-height:148px}\n',
      '        @media (max-width:700px){.nd-webinar-slot{min-height:246px}}\n',
      '      </style>\n',
      '    )}\n',
    ].join('');
    assert.equal(historical.split(criticalShell).length, 2, 'one homepage critical shell');
    historical = historical.replace(criticalShell, '    <meta name="viewport" content="width=device-width, initial-scale=1" />\n');
    const deferredAnalytics = [
      '        {/* GA4 is queued immediately and the library loads on idle or the first gesture. */}\n',
      '        <script is:inline>\n',
      '          window.dataLayer = window.dataLayer || [];\n',
      '          function gtag() {\n',
      '            dataLayer.push(arguments);\n',
      '          }\n',
      '          gtag(\'js\', new Date());\n',
      '          gtag(\'config\', \'G-6NF6B915E2\');\n',
      '          function loadNoamAnalytics() {\n',
      '            if (window.__noamGtag) return;\n',
      '            window.__noamGtag = true;\n',
      '            var script = document.createElement(\'script\');\n',
      '            script.async = true;\n',
      '            script.src = \'https://www.googletagmanager.com/gtag/js?id=G-6NF6B915E2\';\n',
      '            document.head.appendChild(script);\n',
      '          }\n',
      '          [\'pointerdown\', \'keydown\', \'touchstart\'].forEach(function (name) {\n',
      '            window.addEventListener(name, loadNoamAnalytics, { once: true, capture: true, passive: true });\n',
      '          });\n',
      '          if (\'requestIdleCallback\' in window) requestIdleCallback(loadNoamAnalytics, { timeout: 3500 });\n',
      '          else setTimeout(loadNoamAnalytics, 3500);\n',
      '        </script>\n',
    ].join('');
    const immediateAnalytics = [
      '        {/* Google Analytics 4 (gtag.js) */}\n',
      '        <script is:inline async src="https://www.googletagmanager.com/gtag/js?id=G-6NF6B915E2"></script>\n',
      '        <script is:inline>\n',
      '          window.dataLayer = window.dataLayer || [];\n',
      '          function gtag() {\n',
      '            dataLayer.push(arguments);\n',
      '          }\n',
      '          gtag(\'js\', new Date());\n',
      '          gtag(\'config\', \'G-6NF6B915E2\');\n',
      '        </script>\n',
    ].join('');
    assert.equal(historical.split(deferredAnalytics).length, 2, 'one deferred analytics loader');
    historical = historical.replace(deferredAnalytics, immediateAnalytics);
    const lowPriority = '\n      fetchpriority={Astro.url.pathname === \'/\' ? \'low\' : undefined}';
    assert.equal(historical.split(lowPriority).length, 3, 'two homepage font preloads are low priority');
    historical = historical.replaceAll(lowPriority, '');
    assert.equal(sha256(historical), '244f4a856be5fb53f19478b6fe9432883216d2bfb936cf9c5790c7d1fb283e88');
  });

  it('preserves viewer head and every existing script, including AI answers and storage', () => {
    // Noam requested preview-to-production navigation on 2026-10-27.
    // Its early guard has a dedicated behavioral suite. Exclude only that
    // addition so the original head/script hashes continue protecting the
    // unchanged viewer, AI answers, authentication and storage.
    const elementaryExit = 'if (window.NOAM_ELEMENTARY_PDF_ONLY) {\n' +
      '  document.body.textContent = window.NOAM_ELEMENTARY_PDF_URL\n' +
      '    ? "פותחים את דף העבודה…" : "הקישור לדף העבודה אינו תקין.";\n' +
      '  return;\n}\n\n';
    // PR461 deliberately adds measured cards/feedback and a selection announcement.
    // Reverse only the 12 reviewed, exact byte hunks; keep every pre-existing
    // head/script SHA below. An edited/new/missing hunk or unrelated byte fails.
    const deltaText = read('tests/fixtures/measured-viewer-reviewed-delta.json');
    assert.equal(sha256(deltaText), '5263c24c35ea4fab909d6da593a365976778f7b75f82b276fa9e85da0c2d0482');
    const delta = JSON.parse(deltaText);
    let currentViewer = beforeActivation('public/worksheet-viewer-noam.html', read('public/worksheet-viewer-noam.html'));
    for (const hunk of delta.hunks) {
      assert.equal(currentViewer.split(hunk.after).length, 2, 'one exact reviewed viewer hunk');
      currentViewer = currentViewer.replace(hunk.after, hunk.before);
    }
    assert.equal(sha256(currentViewer), delta.baseline_sha256, 'all bytes outside the reviewed delta retain the baseline');
    assert.equal(currentViewer.split(elementaryExit).length, 2);
    // The scoped exit is covered behaviorally; all prior middle-school script
    // bytes must still match their historical hashes after removing only it.
    const viewerWithNativeRelease = currentViewer.replace(elementaryExit, '').replace(
      /<script id="noam-preview-viewer-redirect">[\s\S]*?<\/script>\n/,
      '',
    );
    // Noam, 2026-10-27: exactly two early migration assets keep old shared URLs
    // on their complete reviewed package; the source consumer resolves the
    // selected native item. The reviewed source and typed compiler dependencies are exempt
    // from the original head/import fence. Their routing/geometry behavior is
    // tested by catalog-native-migration and ramzi-native-visual suites.
    const nativeAdditions = [
      '<script src="/noam-ai/catalog-migrations.js?v=20261027-native1"></script>',
      '<script src="/noam-catalog-migration.js?v=20261027-native1"></script>',
      '<script src="noam-native-visual.js?v=20261029-angles1"></script>',
      '<script src="noam-source-panels.js?v=20261102-answers1"></script>',
      '<script src="noam-authored-geometry.js?v=20261028-square1"></script>',
      '<script src="noam-authored-visual.js?v=20261028-source5"></script>',
      '<script src="noam-visual-data.js?v=20261028-source3"></script>',
      '<script src="noam-visual-plan.js?v=20261028-source3"></script>',
      '<script src="noam-source-data-visual.js?v=20261028-source-data3"></script>',
      '<script src="noam-source-scaffold.js?v=20261029-scaffold1"></script>',
      // Noam, 2026-10-31: source-bound public catalog supplies all three standard hints.
      '<script src="noam-curated-hints.js?v=20261107-edition-bindings1"></script>',
    ];
    const allScripts = [...viewerWithNativeRelease.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi)].map(match => match[0]);
    assert.equal(allScripts.length, 27, 'The release adds its ten exact dependencies and curated hints');
    assert.deepEqual(allScripts.slice(7,15),nativeAdditions.slice(2,10),'Typed compilers follow their native source consumer in dependency order');
    assert.deepEqual(allScripts.slice(0, 2), nativeAdditions.slice(0, 2), 'Old URLs migrate before worksheet scripts run');
    assert.equal(allScripts[7], nativeAdditions[2], 'Native consumer follows the existing local visual engine');
    for (const addition of nativeAdditions) assert.equal(allScripts.filter(script => script === addition).length, 1);
    const viewer = nativeAdditions.reduce((html, script) => html.replace(script + '\n', ''), viewerWithNativeRelease);
    const head = viewer.match(/<head(?:\s[^>]*)?>[\s\S]*?<\/head>/i)?.[0];
    assert.ok(head, 'Viewer must retain its head');
    // Phone reading intentionally changes the inline CSS in this head.
    // Metadata, fonts, canonical and robots are unchanged.
    // 2026-10-19: Help marks replace repeated robots; expanded source previews scroll
    // so the original SVG disclosure is reachable on desktop as well as phone.
    // PR197: reviewed full-width phone diagrams, fullscreen modal and bounded zoom.
    // PR212: Noam-approved height-aware diagram fit, vertical scroll chaining,
    // and opt-in question zoom; manually checked at 390x844 and 1280x800.
    // Only presentation CSS changed in this head; metadata/SEO/fonts stay fixed.
    // 2026-10-23: pointer cursor on expandable local visuals. Metadata unchanged.
    // 31 October: author CSS must not reveal the policy-hidden drawing control.
    assert.equal(sha256(head), '54e2cebfd2250f27cf459dbb0702cf2b077c9e38dff36ea9777c4cf49749b6f0');
    const scripts = [...viewer.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi)].map((match) => match[0]);
    const adapters = scripts.filter((script) => /^<script id="exact-viewer-adapter">/.test(script));
    const companion = scripts.filter((script) => /noam-site-companion\.js/.test(script));
    // One presentation adapter follows the released blocks. ramzi-avatar.js
    // is a released script. The site companion is one extra external script
    // after that adapter, so the released blocks stay byte-identical.
    assert.equal(scripts.length, 16);
    assert.equal(adapters.length, 1, 'Only one explicitly marked presentation adapter is permitted');
    assert.equal(companion.length, 1, 'The site companion is the one added launcher script');
    assert.equal(scripts.at(-2), adapters[0], 'The adapter must follow, not replace/interleave, the released scripts');
    assert.equal(scripts.at(-1), companion[0], 'The companion script follows the adapter and does not replace it');
    const releasedScripts = scripts.slice(0, -2);
    assert.equal(releasedScripts.length, 14);
    // Phone reading deliberately adds readable zoom, fit controls and a single
    // touch-target rail; mobile layout/panel/pin tests cover these changes.
    // PR124 intentionally updates the shared viewer to anchor Ramzi to printed
    // question markers. Dedicated printed-pin fixtures cover that behavior.
    // Glossary text and the fraction key use a horizontal bar (Noam, 18.10.2026).
    // A pure equation such as a/b = c/d is wrapped in dir=ltr. A mixed Hebrew
    // sentence is not, so 15 מתוך 20 = 3/4 keeps its reading order.
    // PR185, Noam-authorized worksheet integration: original native SVG disclosure,
    // exact unlisted back link, and lv=one diagnostic support. The existing AI
    // solve/auth/rate-limit/storage code remains unchanged. Behavior and URL guards
    // are exercised by worksheet-pilot.test.ts; all other fence hashes stay fixed.
    // 2026-10-19: A modal clone expands generated diagrams without changing models,
    // source geometry, authentication or persistence; covered by diagram-expansion tests.
    // Next batches: single-sheet label and five exact return paths; G8-T26 stays diagnostic.
    // Auth, solve protocol and sibling isolation are unchanged and covered separately.
    // Remaining101: nine exact semantic native SVG namespaces and a sixth exact back path.
    // Combined with reviewed PR194 UI expansion; auth, geometry, and AI protocol unchanged.
    // PR197: reviewed clone-only zoom and original-figure expansion; no solve/auth/storage changes.
    // Noam 2026-10-19: selected-part task priority and explicit drawing action after
    // a successful geometry hint. Regression tests cover scope, errors and request races.
    // Only this script fence changes; authentication and original worksheet bytes do not.
    // Noam 2026-10-19: pin label wording only ('העזר ברמזי' / '· רמזי'); no logic change.
    // Noam 2026-10-19 20:46: Ramzi panel wording ('נועם AI' → 'רמזי'); text only.
    // Noam 2026-10-19 22:13: the explicit drawing keeps the source figure's given
    // equality ticks (package data, separate from focus). Solve/auth/storage unchanged.
    // Noam's reported rectangle: revalidate a source-given kite coordinate repair before display.
    // Noam 2026-10-20: unsupported diagram replies keep their error and may show the
    // approved source figure (עזר מהדף), highlighting only a side named in a standard hint.
    // Auth, solve protocol, storage and the other 13 released scripts are unchanged.
    // 2026-10-20: acknowledge an actually loaded source aid without claiming a
    // generated diagram succeeded; failure history, retry and auth remain unchanged.
    // 2026-10-21: exact subsection sources, original SVG coordinate units,
    // native chart drawing actions and truthful visible source fallback.
    // PR212: keep original question access after errors, fit cloned diagrams,
    // clear stale section announcements, and omit understanding buttons on errors.
    // Dedicated recovery/zoom tests cover these intentional behavior changes.
    // No auth protocol, original PDF/SVG, catalogue or storage format changed.
    // PR212 follow-up: version the plural-relation compiler and its saved plan cache.
    // PR214: verified native triangle length comparisons preserve their original
    // SVG/values, including saved drawings and shared metadata fetches. Covered
    // by ramzi-native-segment-focus.test.ts; no auth, model or storage changes.
    // 2026-10-22: four live-check client fixes — recaptcha host fallback,
    // labeled shifted-parabola example, union-area language, numeric-square sense.
    // No auth, keys, score thresholds, worker or storage changes.
    // 2026-10-23: local constructed visuals get the same enlarge control as
    // generated diagrams; Pythagoras "הריבוע של" stays numeric. Cursor/cache
    // query only. No auth, keys, score, worker or storage changes.
    // 2026-10-25: bot-client cache query for execute-ready host guard.
    // Token, siteverify, keys, score, worker and storage unchanged.
    // Noam, 2026-10-27: exact source/item visual resolution, explicitly scoped
    // construction, safe source-crop aids for reviewed legacy PDFs, and model
    // context from the selected source item. New source visuals persist intent
    // and revalidate against current manifests; errors retain retry. Dedicated
    // native/source-crop/race tests cover these authorized behavior changes.
    // The local visual import is versioned 20261027-native1 to invalidate cached
    // imperative-request parsing; endpoint, bot protection and rate limits stay fixed.
    // Noam, 2026-10-27: actual drawing buttons retain explicit drawCurrentStep
    // intent. The diagram request includes exact selected native text/object
    // identities while retaining its original crop for printed marks. Dedicated
    // drawing-intent-source tests cover scope, source identity and old requests.
    // Version the successful-plan cache for the changed payload; no auth change.
    // 2026-10-27: refresh corrected PDF crop manifests and discard OCR cached
    // from obsolete blank crops; preserve the existing conversation namespace.
    // Noam, 2026-10-27: typed visual families consume exact selected native data;
    // native version joins the cache identity and rehydration revalidates plans.
    // Domain/source-scope and legacy-protocol tests cover this intentional change;
    // bot/auth/quota behavior and the conversation namespace remain unchanged.
    // 2026-10-28: only the manifest cache key changes, so multi-panel items that
    // now name their own source panel never pair a cached manifest with a newer
    // package digest. ramzi-multi-panel-source tests cover the remapped sections.
    // 2026-10-28: verified multi-panel source groups retain full reviewed PDF
    // captions and all source SVGs, including rehydration and clone-only zoom.
    // Dedicated group tests bind every panel/crop; auth/storage namespaces stay fixed.
    // 2026-10-28: ordinary hint context now starts with verified visible dot-array
    // counts/rows from complete source groups. No stage, formula or answer is
    // inferred; source bytes, model calls, auth and storage remain unchanged.
    // 2026-10-28: fit each source panel vertically; explicit zoom scales its cap.
    // No source math, network, security or conversation behavior changes.
    // 2026-10-28: four printed part-only illustration scopes correct 15 links;
    // only those PDFs rotate OCR, while chat keys and PDF/SVG bytes stay fixed.


    // Noam, 2026-10-28: explicit drawing can invoke existing operation/table
    // compilers from exact native source; no answer data or new math family.
    // Verified initial numeric labels on flat source nets enrich the existing hint request;
    // cached OCR, conversations, auth and model-call count remain unchanged.
    // Exact worksheet-image read errors may offer an independently validated original table.
    // This source-only recovery retains the error and never invokes a protected endpoint.
    // The reviewed glossary distinguishes shapes, powers and pronouns; refresh its asset only.
    assert.match(viewerWithNativeRelease, /noam-glossary\.js\?v=20261029-context6/);
    assert.match(readFileSync(join(root, '../../worksheet-viewer-noam.html'), 'utf8'), /noam-glossary\.js\?v=20261114-trapezoid-context1/);
    // Privately verified source facts add a bounded priority/no-disclosure instruction to the existing request.
    // 2026-10-29: image-read hints with fully verified native aids send a canonical source
    // analysis instead of OCR; the endpoint, auth, cache and request count are unchanged.
    // The ten requested source scaffolds join the explicit drawing path; glossary wording is versioned.
    // Automatic hints, original source assets and endpoint security retain their existing contracts.
    // 2026-10-29: explicit printed last-part-only figure scope proves independent canonical text.
    // The whole reviewed framing must match; any extra scope qualification keeps the image reader.
    // The attachment-origin flag and reader use one request snapshot; cleanup retains newly added photos.
    // Reviewed from the prior 61152b5e1 fence through live baseline 5ad709533:
    // 3474fd6b7 enforces Noam's geometry-only drawing policy, and PR285
    // (97fab9745) binds analysis/solve payloads and OCR caches to the selected
    // source revision. The viewer head and the other 13 released scripts are
    // byte-identical. drawing-hint-topic, ramzi-drawing-intent-source and
    // ramzi-analyzer-source-binding cover the policy and source/cache guards.
    // Keep the entire script fence, including the migrated behavior, protected.
    // Noam, 2026-10-30: cap the full hint operation at 55s, fence expired
    // requests/cache callbacks and release retry controls. Dedicated operation-
    // deadline tests cover timeout, body aborts and generation races; the bot
    // client, security protocol, source assets and conversation storage stay fixed.
    // Noam, 2026-10-30: source-verified first-hint probes skip OCR only for a
    // server-authorized printed-text cue. SDK preparation overlaps source reads;
    // only the source phase uses25s; normal requests keep55s from the click.
    // Canonical source retains priority over image/manifest caches.
    // Fast-hint/deadline tests preserve token checks, source scope and late fences.
    // Noam, 2026-10-31: all three standard hints come from the approved public
    // Supabase catalog bound to exact exercise/PDF/native SHA. Missing rows fail
    // closed without OCR/model fallback; retry keeps its exact index, attachments
    // remain, and a thread cannot mix ladder revisions. Freeform keeps the protected
    // client and55s deadline. Catalog/fast-hint/deadline tests exercise these rules.
    // Noam, 2026-10-30: הבנתי answers locally and never opens the next hint or asks the
    // model for the next step; לא הבנתי, «רמז», auth and storage are unchanged. The guides
    // asset is versioned 20261030-understood1; ramzi-understanding tests cover the flow.
    // noamAnswerUnderstood adds the הבנתי exchange to the exercise thread in order and
    // leaves the draft and attachments alone; no request is sent. The adapter reaches it
    // through window.noamAnswerUnderstood, the main script's only new global. The exchange
    // is marked understood: it stays out of the model history and is never a drawing target.
    // Noam, 2026-10-31 review: understood/closing replies have no check pair;
    // catalog config+body share4s, confirmed misses focus the question composer,
    // and unbound historical guides cannot answer or steer additional questions.
    // DOM/catalog/deadline/freeform regressions cover the source and UI fences.
    // 31 October: busy-state resets retain the three-hint exhaustion guard.
    // ramzi-hint-exhaustion tests exercise both released viewer copies.
    // 1 November: a fresh source-bound catalog revision clears only stale
    // prepared hint turns; revision/DOM tests preserve additional conversation.
    // The glossary also protects the actual hint row/button above the composer;
    // separate live hint/composer bounds and post-focus/scroll remeasurement
    // are pinned by the positioning fixture.
    // 1 November: only the shared bot-client cache query is refreshed for the
    // approved SDK lifecycle fix. Reversing that query restores the exact
    // 41ad576e released scripts; the separate companion URL is also cache-busted.
    // PR333 hints, content and presentation stay intact.
    // 3 November, Noam-authorized additional-question latency repair: the main
    // script uses one protected image solve, narrowly verified substitution text,
    // and no artificial answer delay. The head and other13 scripts are identical
    // to240f2363; canonical/image/attachment/deadline tests cover the new contract.
    // Prepared Supabase hints and the current bot SDK remain unchanged.
    // 3 November, phone verification: keep a focused composer from blurring on
    // primary Send pointerdown so its layout cannot move before native click.
    // Only main script 7 changes from c356ab7b; no submit on down or cancelled
    // gestures. ramzi-send-focus covers both viewers and keyboard/desktop paths.
    // 7 November: edition hints bind URL/PDF/source/item SHA and isolate saved
    // state. Elementary editions are prepared-only; legacy server paths, bot
    // protection, math helpers and drawing-topic lists stay intact. Edition,
    // curated/revision, deadline and drawing tests cover the separate branches.
    assert.equal(sha256(JSON.stringify(releasedScripts)), '0f5a6030710a5caaab1baa19361f16e84d2c62e399cdbc8e97002de46485a68d');
    const priorSdkScripts = releasedScripts.map(script => script.replace(
      './noam-bot-client.js?v=20261101-sdk-lifecycle',
      './noam-bot-client.js?v=20261025-execute-ready-guard',
    ));
    assert.equal(sha256(JSON.stringify(priorSdkScripts)), '94f82f91dd302eb284b9a6c9f8eee6aa5e4abf9a3c2e228bce71a96980548764');
  });

  it('keeps Headless viewer adapters without rewriting the GitHub Pages root viewer', () => {
    const headless = read('public/worksheet-viewer-noam.html');
    const githubPages = readFileSync(join(root, '../../worksheet-viewer-noam.html'), 'utf8');
    assert.match(headless, /onHeadlessHost/);
    assert.match(headless, /exact-viewer-adapter/);
    assert.match(headless, /href="\/worksheets"/);
    assert.doesNotMatch(
      headless,
      /exact-viewer-header[\s\S]*href="https:\/\/www\.noamdoronmath\.co\.il\/"/
    );
    // GitHub Pages root copy stays production-oriented and is not part of this port.
    assert.doesNotMatch(githubPages, /onHeadlessHost/);
    assert.match(githubPages, /exact-viewer-adapter/);
  });
});
