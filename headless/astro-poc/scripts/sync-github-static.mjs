#!/usr/bin/env node
/**
 * HEADLESS-MIGRATION-13 — sync static Noam AI manifests into public/ for
 * same-origin preview serving.
 *
 * Selection (generic, no worksheet exceptions):
 *   published non-PDF-only edition PDFs not explicitly disabled, or evidence-ready
 *   PDF-only edition PDFs, plus legacy topics
 *   with routing.usesViewer (and siblingPdfQuery ids). PDFs are not copied.
 *
 * Copy only active repository mirrors. Validate frozen mirrors separately.
 * check-junior-hints.ts verifies the actual student routes, including approved
 * public-only releases and partial indexes, independently of mirror selection.
 *
 * Usage:
 *   node scripts/sync-github-static.mjs          # sync + write provenance
 *   node scripts/sync-github-static.mjs check    # verify hashes vs provenance
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mergeWorksheetEditions } from '../../../scripts/lib/worksheet-editions.cjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pocRoot = join(__dirname, '..');
const repoRoot = join(pocRoot, '..', '..');
const catalogPath = join(pocRoot, 'src', 'data', 'catalog.v1.json');
const sourceDir = join(repoRoot, 'noam-ai', 'manifests');
const outDir = join(pocRoot, 'public', 'noam-ai', 'manifests');
const provenancePath = join(pocRoot, 'public', 'noam-ai', 'sync-provenance.json');
const legacyIndexOut = join(pocRoot, 'public', 'legacy-github', 'index.html');
const legacyIndexSrc = join(repoRoot, 'index.html');

const mode = process.argv[2] === 'check' ? 'check' : 'sync';

function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

export function collectViewerPdfIds(catalog) {
  const ids = new Set();
  for (const g of catalog.grades || []) {
    for (const t of g.topics || []) {
      for (const edition of t.editions || []) if (edition.status === 'published') {
        if (edition.publicationMode === 'pdf-only') {
          if (!edition.routing?.usesViewer || !edition.routing?.aiHintShown || edition.levels.length !== 3 ||
              !edition.levels.every(level => level.ramzi?.status === 'ready')) continue;
          for (const level of edition.levels) ids.add(level.pdfId);
        } else {
          for (const level of edition.levels) if (level.aiReady !== false) ids.add(level.pdfId);
        }
      }
      if (!t.routing?.usesViewer) continue;
      for (const lv of t.levels || []) {
        if (lv.pdfId) ids.add(String(lv.pdfId).toLowerCase());
      }
      const sib = t.routing.siblingPdfQuery || {};
      for (const key of ['pa', 'pb', 'pc']) {
        if (sib[key]) ids.add(String(sib[key]).toLowerCase());
      }
    }
  }
  return [...ids].sort();
}

function loadCatalog() {
  const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
  return mergeWorksheetEditions(catalog,
    JSON.parse(readFileSync(join(repoRoot, 'headless/catalog/worksheet-editions.v1.json'), 'utf8')), catalog.ramziActivation, catalog.ramziHintCorrection);
}

function buildFileMap(pdfIds) {
  const files = {};
  const missing = [];
  for (const id of pdfIds) {
    const src = join(sourceDir, id + '.json');
    if (!existsSync(src)) {
      missing.push(id);
      continue;
    }
    files[id] = {
      source: 'noam-ai/manifests/' + id + '.json',
      sha256: sha256File(src),
      bytes: readFileSync(src).byteLength,
    };
  }
  if (missing.length) {
    throw new Error('Missing source manifests for viewer pdfIds: ' + missing.slice(0, 8).join(','));
  }
  return files;
}

function aggregateSha(files) {
  const h = createHash('sha256');
  for (const id of Object.keys(files).sort()) {
    h.update(id + ':' + files[id].sha256 + '\n');
  }
  return h.digest('hex');
}

// Keep files (the historical mirror inventory) stable for PDF migration
// validators. Only active mirrors may be copied. A retired source and its
// public copy must BOTH match the previously recorded digest before any write.
function inventory(active, retired, previous) {
  for (const id of retired) {
    if (!/^[a-f0-9]{32}$/.test(id) || active.has(id)) throw new Error('Invalid or active retired PDF ' + id);
    const expected = previous?.files?.[id]?.sha256;
    if (!expected || sha256File(join(outDir, id + '.json')) !== expected ||
        sha256File(join(sourceDir, id + '.json')) !== expected) {
      throw new Error('Retired manifest changed ' + id);
    }
  }
  const files = buildFileMap([...active, ...retired].sort());
  const retainedLegacy = Object.fromEntries(readdirSync(outDir)
    .filter(name => /^[a-f0-9]{32}\.json$/.test(name) && !files[name.slice(0, -5)])
    .map(name => [name.slice(0, -5), sha256File(join(outDir, name))]));
  return { files, retainedLegacy };
}

async function run() {
  const previous = existsSync(provenancePath) ? JSON.parse(readFileSync(provenancePath, 'utf8')) : null;
  if (mode === 'check' && !previous) throw new Error('Missing provenance ' + provenancePath);
  const catalog = loadCatalog();
  const active = new Set(collectViewerPdfIds(catalog));
  const retired = new Set(Object.keys(JSON.parse(readFileSync(
    join(pocRoot, 'src/data/retired-junior-worksheet-redirects.json'), 'utf8'))));
  const selection = {
    rule: 'Active repository mirrors only. Frozen mirrors stay in files for historical PDF checks.',
    catalogPath: 'src/data/catalog.v1.json',
    count: active.size,
    archivedCount: retired.size,
    archivedIdsSha256: createHash('sha256').update([...retired].sort().join('\n')).digest('hex'),
  };
  const savedSelection = previous?.selection;
  if (savedSelection?.archivedIdsSha256 && (selection.archivedCount !== savedSelection.archivedCount ||
      selection.archivedIdsSha256 !== savedSelection.archivedIdsSha256)) {
    throw new Error('Retired PDF list changed outside the archive review');
  }
  const { files, retainedLegacy } = inventory(active, retired, previous);
  for (const [id, hash] of Object.entries(previous?.retainedLegacy ?? {})) {
    if (retainedLegacy[id] !== hash) throw new Error('Retained legacy manifest changed ' + id);
  }
  if (catalog.grades.some(g => g.grade >= 7 && g.grade <= 9)) {
    const { tsImport } = await import('tsx/esm/api');
    const { checkJuniorHints } = await tsImport('./check-junior-hints.ts', import.meta.url);
    selection.junior = checkJuniorHints(active, retired);
  }
  if (savedSelection?.junior && !selection.junior?.sheets) throw new Error('Empty junior catalog');
  const aggregateSha256 = aggregateSha(files);

  // The public fallback has its own retired-link guard, absent in index.html.
  // Do not replace it with the root page or change any archived assets.
  if (mode === 'sync' && !existsSync(legacyIndexOut) && !retired.size) {
    mkdirSync(dirname(legacyIndexOut), {recursive:true});
    copyFileSync(legacyIndexSrc, legacyIndexOut);
  }
  const index = readFileSync(legacyIndexOut);
  if (retired.size && (!index.includes('/noam-retired-sheet-pages.js') ||
      !index.includes('window.NOAM_RETIRED_SHEET_PAGES'))) throw new Error('Missing legacy index retirement guard');
  const legacyIndex = {
    path: 'public/legacy-github/index.html',
    source: 'public/legacy-github/index.html',
    sha256: sha256File(legacyIndexOut),
    bytes: index.byteLength,
    note: 'Guarded fallback for sibling levels. Maintained independently of the root index.',
  };
  if (mode === 'sync') {
    for (const id of active) {
      const dest = join(outDir, id + '.json');
      if (!existsSync(dest) || sha256File(dest) !== files[id].sha256) {
        copyFileSync(join(sourceDir, id + '.json'), dest);
      }
    }
    const next = {
      contractVersion: 1,
      purpose: 'HEADLESS-MIGRATION-13 same-origin static manifests for Wix preview',
      sourceOfTruth: {
        path: 'noam-ai/manifests/',
        mirrors: 'https://noamd-collab.github.io/noamdoronmath-worksheets/noam-ai/manifests/',
        note: 'Canonical bytes live in the repo; GitHub Pages serves the same tree. PDFs stay on Wix Media.',
      },
      selection, generatedAt: previous?.generatedAt, aggregateSha256, files, legacyIndex, retainedLegacy,
    };
    if (!isDeepStrictEqual(previous, next)) {
      next.generatedAt = new Date().toISOString();
      writeFileSync(provenancePath, JSON.stringify(next, null, 2) + '\n');
    }
  }
  const saved = JSON.parse(readFileSync(provenancePath, 'utf8'));
  for (const [field, value] of Object.entries({selection, files, aggregateSha256, legacyIndex, retainedLegacy})) {
    if (!isDeepStrictEqual(saved[field], value)) throw new Error('Static provenance mismatch: ' + field);
  }
  for (const id of active) {
    if (sha256File(join(outDir, id + '.json')) !== files[id].sha256) throw new Error('Public manifest mismatch ' + id);
  }
  console.log('OK: %d active mirrors, %d frozen mirrors, %d retained files',
    active.size, retired.size, Object.keys(retainedLegacy).length);
  if (selection.junior) {
    const {sheets, mirrored, reviewed, partial, sections} = selection.junior;
    console.log('Junior: %d PDFs (%d mirrored, %d reviewed, %d partial), %d hint sections',
      sheets, mirrored, reviewed, partial, sections);
  }
}

// Avoid top-level await so CommonJS test consumers can still import the selector.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run().catch(error => { console.error(error); process.exitCode = 1; });
}
