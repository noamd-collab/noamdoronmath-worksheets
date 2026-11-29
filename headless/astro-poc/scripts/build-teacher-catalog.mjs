/**
 * Teacher picker data, from the site catalog only.
 * All grades get per-question crops from checked source manifests.
 * Elementary geometry preserves complete original questions and card columns.
 * Does not invent exercises. The grade-9 factoring level A file is copied
 * as-is so the pilot boxes stay the ones already checked.
 */
import { spawnSync } from 'node:child_process';
import { applyTeacherAnswerMaps } from './apply-teacher-answer-maps.mjs';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { measuredSheetFromManifest } from './lib/measured-worksheet.mjs';
import { mergeWorksheetEditions } from '../../../scripts/lib/worksheet-editions.cjs';
import { isPdfOnlyTopic } from '../../../scripts/lib/base-worksheet-publication.mjs';
import { createHash } from 'node:crypto';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(scriptDir, '../../..');
const catalogPath = join(scriptDir, '../src/data/catalog.v1.json');
const editionsPath = join(repoRoot, 'headless/catalog/worksheet-editions.v1.json');
const manifestDir = join(repoRoot, 'noam-ai/manifests');
const richPath = join(repoRoot, 'demos/factoring-grade-9-a-source.json');
const outDir = join(scriptDir, '../public/teachers');
const sheetDir = join(outDir, 'sheets');
const correctedPdfs = JSON.parse(readFileSync(join(scriptDir, '../src/data/worksheet-pdf-corrections.json'), 'utf8'));
const PDF_BASE = 'https://static.wixstatic.com/ugd/d8e7ad_';
const measureScript = join(scriptDir, 'measure-label-gaps.py');
// Worksheet PDFs downloaded while measuring crops. Override with TEACHER_PDF_CACHE.
const pdfCacheDir = process.env.TEACHER_PDF_CACHE || join(tmpdir(), 'noam-teacher-pdfs');

function round(value) {
  return Math.round(Number(value) * 10000) / 10000;
}

function markBox(pin) {
  const w = 0.16;
  const h = 0.028;
  let x = pin.x - w * 0.85;
  let y = pin.y - h / 2;
  x = Math.max(0, Math.min(x, 1 - w));
  y = Math.max(0, Math.min(y, 1 - h));
  return { x: round(x), y: round(y), w, h };
}

function cropBox(page, x, y, w, h) {
  const left = Math.max(0, Math.min(0.2, Number(x) || 0));
  const width = Math.max(0.5, Math.min(1 - left, Number(w) || 1));
  const top = Math.max(0, Math.min(0.98, Number(y) || 0));
  const height = Math.max(0.008, Math.min(0.995 - top, Number(h) || 0.008));
  return { page, x: round(left), y: round(top), w: round(width), h: round(height) };
}

/**
 * Text-line pitch from the pins. The tight gaps that are clearly shorter than
 * the typical part step are one line (baseline to baseline). When every step
 * is a taller part, that part is the label line plus the exercise line, so
 * the label line is half the tightest step.
 */
export function labelLineHeight(exercises) {
  const gaps = [];
  for (let i = 1; i < exercises.length; i += 1) {
    const previous = exercises[i - 1] && exercises[i - 1].pin;
    const next = exercises[i] && exercises[i].pin;
    if (!previous || !next || previous.page !== next.page) continue;
    const gap = next.y - previous.y;
    if (gap > 0.012 && gap < 0.25) gaps.push(gap);
  }
  if (!gaps.length) return 0.026;
  gaps.sort((a, b) => a - b);
  const median = gaps[Math.floor((gaps.length - 1) / 2)];
  const single = gaps.filter((gap) => gap <= median * 0.6);
  if (single.length) return single[Math.floor((single.length - 1) / 2)];
  return gaps[0] / 2;
}

/**
 * Fallback when the rendered page has no empty row above the label.
 * Half a line keeps a table border that fills the search window, such as
 * grade 8 17א. A measured white row is used instead whenever one exists,
 * so a dashed answer rule above a real gap stays out of the crop.
 */
export function labelAscent(lineHeight) {
  const line = lineHeight > 0 ? lineHeight : 0.026;
  return line / 2;
}

/** Label line box for the fallback path. The pin is the anchor. */
export function labelLineBox(pin, lineHeight) {
  const height = lineHeight > 0 ? lineHeight : 0.026;
  const y = Math.max(0, pin.y - labelAscent(height));
  return { page: pin.page, y, h: height };
}

function exerciseId(exercise) {
  return String(exercise.q) + (exercise.part || '');
}

/** Measured white-row top when the build found one; otherwise half a line. */
function labelTop(pin, lineHeight, measured) {
  if (typeof measured === 'number' && Number.isFinite(measured) && measured >= 0 && measured < pin.y) {
    return measured;
  }
  return Math.max(0, pin.y - labelAscent(lineHeight));
}

/** Manifest Hebrew is extractor order, not a readable string. Synthetic labels are not. */
function manifestScrambled(text) {
  const value = String(text || '').trim();
  if (!value || /^שאלה\s+\d+/.test(value)) return false;
  return /[\u0590-\u05FF]/.test(value);
}

/** A boxed section title such as "חלק ב׳ — …" appended by the manifest extractor. */
function trailingSectionHeader(text) {
  return /חלק\s+[\u0590-\u05FF]\s*[׳']?\s*[—–-]/.test(String(text || ''));
}

/**
 * The question crop ends at the next question and includes the section-header
 * box in its last ~0.04. Stop just above that box, and never above the label.
 * Catalog sheets store only "שאלה N, סעיף X", so the box is also recognized
 * when the crop ends well before the next question and the cut still leaves
 * the label line.
 */
function sectionHeaderEnd(exercise, cropBottom, top, line, nextPinY) {
  const cut = cropBottom - 0.052;
  const floor = top + Math.max(line * 0.9, 0.012);
  if (!(cut > floor) || !(cropBottom < 0.92)) return null;
  const textHit = trailingSectionHeader(exercise.text);
  const gapNext = nextPinY == null ? Infinity : nextPinY - cropBottom;
  const geometric = cut > exercise.pin.y + 0.02 && gapNext >= 0.03;
  if (!textHit && !geometric) return null;
  return cut;
}

function splitGap(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) return { y: raw, bottom: null, figure: null };
  if (raw && typeof raw === 'object') {
    const y = typeof raw.y === 'number' && Number.isFinite(raw.y) ? raw.y : null;
    const bottom = typeof raw.bottom === 'number' && Number.isFinite(raw.bottom) ? raw.bottom : null;
    const figure = raw.figure;
    const box = figure && [figure.x0, figure.y0, figure.x1, figure.y1].every((value) => typeof value === 'number' && Number.isFinite(value))
      ? { x0: figure.x0, y0: figure.y0, x1: figure.x1, y1: figure.y1 }
      : null;
    return { y, bottom, figure: box };
  }
  return { y: null, bottom: null, figure: null };
}

/**
 * A drawing that continues into the next question is kept on the earlier
 * question's last part. The right-hand text of the next question is masked
 * out of that crop, and the drawing is masked out of the next question, so
 * each region is printed once.
 */
function maskCrossingFigures(questions, figures) {
  questions.forEach((question) => {
    const figure = figures[question.id];
    if (!figure) return;
    const later = questions.filter((item) => item.page === question.page && item.q > question.q);
    const next = later[0];
    if (!next) return;
    const boundary = next.stem ? next.stem.y : next.row.y;
    question.rows.forEach((box) => {
      if ((box.page || question.page) !== question.page) return;
      const end = box.y + box.h;
      if (boundary < box.y + 0.004 || boundary > end - 0.004) return;
      const y = (boundary - box.y) / box.h;
      box.mask = {
        x: round(Math.min(0.92, Math.max(0.2, figure.x1))),
        y: round(y),
        w: round(Math.max(0.04, 1 - Math.min(0.92, Math.max(0.2, figure.x1)))),
        h: round(Math.max(0.02, 1 - y)),
      };
    });
    const figureEnd = figure.y1 + 0.004;
    later.forEach((item) => {
      const start = item.stem ? item.stem.y : item.row.y;
      if (start > figureEnd) return;
      maskFigureColumn(item.stem, figure, figureEnd);
      item.rows.forEach((box) => maskFigureColumn(box, figure, figureEnd));
    });
  });
}

function maskFigureColumn(box, figure, figureEnd) {
  if (!box || !(box.h > 0)) return;
  const overlapTop = Math.max(box.y, figure.y0);
  const overlapBot = Math.min(box.y + box.h, figureEnd);
  if (overlapBot - overlapTop < 0.003) return;
  const y = (overlapTop - box.y) / box.h;
  const h = (overlapBot - overlapTop) / box.h;
  const x1 = Math.min(0.7, figure.x1 + 0.02);
  box.mask = { x: 0, y: round(y), w: round(Math.max(0.05, x1)), h: round(Math.min(1, h)) };
}

/** One crop per chosen part: from the top of its label line to the top of the next label line. */
export function partRows(exercises, index, lineHeight, gaps, bottoms) {
  const exercise = exercises[index];
  const pin = exercise.pin;
  const line = lineHeight || labelLineHeight(exercises);
  const id = exerciseId(exercise);
  const top = labelTop(pin, line, gaps && gaps[id]);
  const slices = exercise.crops && exercise.crops.length ? exercise.crops : [exercise.crop];
  const here = slices.find((slice) => slice.page === pin.page) || exercise.crop || { x: 0, w: 1, y: pin.y, h: 0.04 };
  const nextPart = exercises.slice(index + 1).find((item) => (
    item.q === exercise.q && item.pin && item.pin.page === pin.page && item.pin.y > pin.y + 0.004
  ));
  const extraBottom = bottoms && bottoms[id];
  if (nextPart) {
    let end = labelTop(nextPart.pin, line, gaps && gaps[exerciseId(nextPart)]);
    if (typeof extraBottom === 'number' && extraBottom > end && extraBottom < 0.995) end = extraBottom;
    return [cropBox(pin.page, here.x, top, here.w, Math.max(line * 0.5, end - top))];
  }
  const nextOnPage = exercises.slice(index + 1).find((item) => (
    item.pin && item.pin.page === pin.page && item.pin.y > pin.y + 0.004
  ));
  let end = here.page === pin.page ? here.y + here.h : top + line;
  if (nextOnPage) end = Math.min(end, labelTop(nextOnPage.pin, line, gaps && gaps[exerciseId(nextOnPage)]));
  if (typeof extraBottom === 'number' && extraBottom > end && extraBottom < 0.995) end = extraBottom;
  // A lifted figure top can sit above a short manifest crop that ends before the label.
  if (end < pin.y + 0.008) end = pin.y + Math.min(0.02, Math.max(line * 0.45, 0.012));
  const headerEnd = here.page === pin.page
    ? sectionHeaderEnd(exercise, here.y + here.h, top, line, nextOnPage ? nextOnPage.pin.y : null)
    : null;
  if (headerEnd != null) end = Math.min(end, headerEnd);
  const rows = [cropBox(pin.page, here.x, top, here.w, Math.max(line * 0.5, end - top))];
  const next = exercises[index + 1];
  if (!next || next.q !== exercise.q || !next.pin || next.pin.page <= pin.page) return rows;
  for (const slice of slices) {
    if (slice.page <= pin.page) continue;
    if (slice.page < next.pin.page) rows.push(cropBox(slice.page, slice.x, slice.y, slice.w, slice.h));
    else if (slice.page === next.pin.page) {
      const clip = labelTop(next.pin, line, gaps && gaps[exerciseId(next)]);
      if (clip > slice.y + line * 0.35) {
        rows.push(cropBox(slice.page, slice.x, slice.y, slice.w, Math.min(slice.h, clip - slice.y)));
      }
    }
  }
  return rows;
}

function stemBox(exercises, exercise, lineHeight, gaps) {
  const first = exercises.find((item) => item.q === exercise.q);
  const crop = first && first.crop;
  if (!first || !crop || crop.page !== first.pin.page) return null;
  const height = labelTop(first.pin, lineHeight, gaps && gaps[exerciseId(first)]) - crop.y;
  if (height < 0.008) return null;
  return { page: crop.page, x: round(crop.x || 0), y: round(crop.y), w: round(crop.w || 1), h: round(height) };
}

export function pdfUrl(pdfId) {
  return Object.hasOwn(correctedPdfs, pdfId)
    ? `/worksheet-pdfs/corrections/${pdfId}.pdf`
    : PDF_BASE + pdfId + '.pdf';
}

/** Exact elementary crops include every original subpart and drawing. */
function wholeQuestionSheet(meta, manifest) {
  const questions = manifest.exercises.map((exercise) => {
    const rows = (exercise.crops?.length ? exercise.crops : [exercise.crop]).map((box) => ({
      page: box.page, x: round(box.x), y: round(box.y), w: round(box.w), h: round(box.h),
    }));
    return {
      id: String(exercise.q), q: exercise.q, part: '', page: exercise.pin.page,
      label: `שאלה ${exercise.q}`, text: exercise.text || `שאלה ${exercise.q}`,
      box: markBox(exercise.pin), line: 0.02, inkTop: rows[0].y,
      labelLine: { page: exercise.pin.page, y: rows[0].y, h: 0.02 },
      row: rows[0], rows,
    };
  });
  const first = questions[0];
  return {
    case: `catalog-${meta.grade}-${meta.topicId}-${meta.level}`,
    grade: meta.grade, topicId: meta.topicId, topic: meta.topic,
    level: meta.level, levelLabel: meta.levelLabel, pdfId: meta.pdfId,
    pdfUrl: meta.pdfUrl, title: meta.title, pageCount: manifest.pageCount,
    exercisePageCount: manifest.exercisePageCount, answerStartPage: manifest.answerStartPage ?? null,
    answerGeometry: manifest.answerGeometry || 'text',
    // The original digest identifies the measured question geometry. The corrected
    // PDF has the same layout and its own digest for loading and printing.
    sourceSha256: manifest.sourceSha256, wholeQuestionGeometry: true, mode: 'exercise',
    ...(meta.expectedSha256 ? { expectedSha256: meta.expectedSha256 } : {}),
    headerCrop: { page: 1, x: 0, y: 0, w: 1, h: Math.min(first?.row.y || 0.08, 0.42) },
    footerCrop: { page: manifest.exercisePageCount, x: 0, y: 0.95, w: 1, h: 0.05 },
    questions,
  };
}

export function sheetFromManifest(meta, manifest, gaps, options) {
  if (manifest.geometryContract === 'measured-v1') return measuredSheetFromManifest(meta, manifest, options);
  if (manifest.geometryContract !== undefined) throw new Error('Unsupported worksheet geometry contract');
  if (manifest.wholeQuestionGeometry) return wholeQuestionSheet(meta, manifest);
  const exercises = manifest.exercises || [];
  const first = exercises[0];
  const last = exercises[exercises.length - 1];
  const headerH = first && first.crop && first.crop.page === 1
    ? Math.min(0.42, Math.max(0.04, first.crop.y))
    : 0.08;
  const end = last ? last.crop.y + last.crop.h : 0.94;
  const footerY = end > 0.97 ? 0.985 : Math.max(end, 0.94);
  const line = labelLineHeight(exercises);
  const tops = {};
  const bottoms = {};
  const figures = {};
  if (gaps) {
    for (const exercise of exercises) {
      const key = exerciseId(exercise);
      const split = splitGap(gaps[key]);
      const measured = split.y == null ? null : round(split.y);
      tops[key] = measured != null && measured >= 0 && measured < exercise.pin.y ? measured : null;
      const bottom = split.bottom == null ? null : round(split.bottom);
      if (bottom != null && bottom > exercise.pin.y && bottom < 0.995) bottoms[key] = bottom;
      if (split.figure && bottoms[key] != null) figures[key] = split.figure;
    }
  }
  const questions = exercises.map((exercise, index) => {
    const part = exercise.part || '';
    const id = String(exercise.q) + part;
    const label = part ? `שאלה ${exercise.q} סעיף ${part}` : `שאלה ${exercise.q}`;
    const inkTop = gaps ? tops[id] : null;
    const inkBottom = gaps ? bottoms[id] : null;
    const rows = partRows(exercises, index, line, gaps ? tops : undefined, gaps ? bottoms : undefined);
    const stem = stemBox(exercises, exercise, line, gaps ? tops : undefined);
    const labelLine = { page: exercise.pin.page, y: rows[0].y, h: line };
    const text = exercise.text || label;
    const scrambled = manifestScrambled(exercise.text);
    return {
      id,
      q: exercise.q,
      part,
      page: exercise.pin.page,
      label,
      text,
      ...(scrambled ? { scrambled: true } : {}),
      box: markBox(exercise.pin),
      line: round(line),
      inkTop,
      ...(inkBottom != null ? { inkBottom } : {}),
      ...(figures[id] ? { figure: {
        x0: round(figures[id].x0),
        y0: round(figures[id].y0),
        x1: round(figures[id].x1),
        y1: round(figures[id].y1),
      } } : {}),
      labelLine: { page: labelLine.page, y: round(labelLine.y), h: round(labelLine.h) },
      row: rows[0],
      rows,
      ...(stem ? { stem } : {}),
    };
  });
  maskCrossingFigures(questions, figures);
  return {
    case: `catalog-${meta.grade}-${meta.topicId}-${meta.level}`,
    grade: meta.grade,
    topicId: meta.topicId,
    topic: meta.topic,
    level: meta.level,
    levelLabel: meta.levelLabel,
    pdfId: meta.pdfId,
    pdfUrl: meta.pdfUrl,
    title: meta.title,
    pageCount: manifest.pageCount,
    mode: 'exercise',
    headerCrop: { page: 1, x: 0, y: 0, w: 1, h: round(headerH) },
    footerCrop: {
      page: last ? last.crop.page : 1,
      x: 0,
      y: round(Math.min(footerY, 0.99)),
      w: 1,
      h: round(Math.max(0.01, 1 - Math.min(footerY, 0.99))),
    },
    questions,
  };
}

export function buildTeacherCatalog(catalog, registry) {
  if (registry) catalog = mergeWorksheetEditions(catalog, registry);
  const elementary = new Set(catalog.config.elementaryGrades);
  const grades = catalog.grades.map((grade) => ({
    grade: grade.grade,
    label: grade.label,
    band: elementary.has(grade.grade) ? 'elementary' : 'middle',
    topics: grade.topics.map((topic) => ({
      id: topic.id,
      title: topic.title,
      sheets: [...(isPdfOnlyTopic(topic) ? [] : topic.levels).map((level) => ({
        pdfId: level.pdfId,
        pdfUrl: pdfUrl(level.pdfId),
        ...(Object.hasOwn(correctedPdfs, level.pdfId) ? { expectedSha256: correctedPdfs[level.pdfId] } : {}),
        level: level.key,
        levelLabel: level.label,
        title: `${topic.title} · ${level.label}`,
        mode: 'exercise',
        ...(topic.routing?.sourceGrade ? { sourceGrade: topic.routing.sourceGrade, sourcePrefix: topic.routing.sourcePrefix, sourceTitle: topic.routing.sourceTitle } : {}),
      })), ...(topic.editions || []).filter((edition) =>
        // A downloadable PDF is not yet a measured exercise source.
        edition.status === 'published' && edition.publicationMode !== 'pdf-only').flatMap((edition) =>
        edition.levels.map((level) => ({
          pdfId: level.pdfId, pdfUrl: pdfUrl(level.pdfId), level: level.key, levelLabel: level.label,
          title: `${topic.title} · ${level.label} · ${edition.label}`, mode: 'exercise',
          editionId: edition.editionId, editionLabel: edition.label, learningId: level.learningId,
          prefix: edition.routing.resolvedNoamPrefix, levelCode: level.viewerLevel,
          expectedSha256: level.pdfSha256, canonicalSourceSha256: level.canonicalSourceSha256,
          manifestSha256: level.manifestSha256,
        })))],
    })).filter(topic => topic.sheets.length > 0),
  }));
  return { pdfBase: PDF_BASE, grades };
}

export function catalogSheets(index) {
  const sheets = [];
  for (const grade of index.grades) {
    for (const topic of grade.topics) {
      for (const sheet of topic.sheets) {
        sheets.push({
          grade: grade.grade,
          gradeLabel: grade.label,
          band: grade.band,
          topicId: topic.id,
          topic: topic.title,
          ...sheet,
        });
      }
    }
  }
  return sheets;
}

/** Shared placements use the source grade's single measured file, keyed by PDF. */
export function teacherMeasurementSources(placements) {
  const native = placements.filter(sheet => !sheet.sourceGrade);
  for (const alias of placements.filter(sheet => sheet.sourceGrade)) {
    const matches = native.some(sheet => sheet.grade === alias.sourceGrade &&
      sheet.pdfId === alias.pdfId && sheet.level === alias.level);
    if (!matches) throw new Error(`Missing source placement for ${alias.pdfId} in grade ${alias.sourceGrade}`);
  }
  return native;
}

function cachedPdf(pdfId) {
  const path = join(pdfCacheDir, `${pdfId}.pdf`);
  if (existsSync(path) && statSync(path).size > 1000) return path;
  return null;
}

export async function ensureWorksheetPdf(pdfId) {
  if (Object.hasOwn(correctedPdfs, pdfId)) {
    const path = join(outDir, '..', pdfUrl(pdfId));
    if (createHash('sha256').update(readFileSync(path)).digest('hex') !== correctedPdfs[pdfId]) {
      throw new Error('TEACHER_CORRECTED_PDF_DIGEST:' + pdfId);
    }
    return path;
  }
  const cached = cachedPdf(pdfId);
  if (cached) return cached;
  mkdirSync(pdfCacheDir, { recursive: true });
  const dest = join(pdfCacheDir, `${pdfId}.pdf`);
  const response = await fetch(pdfUrl(pdfId));
  if (!response.ok) throw new Error(`pdf ${pdfId} ${response.status}`);
  writeFileSync(dest, Buffer.from(await response.arrayBuffer()));
  return dest;
}

async function mapPool(items, limit, fn) {
  const out = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      out[index] = await fn(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return out;
}

function measureJobs(jobs) {
  if (!jobs.length) return [];
  const result = spawnSync('python3', [measureScript], {
    input: JSON.stringify(jobs),
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || 'measure-label-gaps failed');
  }
  return JSON.parse(result.stdout);
}

/** White-row tops for one worksheet, keyed by question id. null means half-line fallback. */
export function measureExerciseGaps(pdfPath, exercises) {
  const line = labelLineHeight(exercises);
  const pages = new Map();
  for (const exercise of exercises) {
    const page = exercise.pin.page;
    if (!pages.has(page)) pages.set(page, []);
    pages.get(page).push({ id: exerciseId(exercise), y: exercise.pin.y, line, q: exercise.q });
  }
  const [measured] = measureJobs([{
    id: 'one',
    pdf: pdfPath,
    pages: [...pages.entries()].map(([page, pins]) => ({ page, pins })),
  }]);
  return measured.gaps;
}

/** Dark-pixel counts on the first and last row of a crop, at 300 dpi. */
export function cropEdgeInk(pdfPath, crops) {
  const result = spawnSync('python3', [measureScript], {
    input: JSON.stringify({ cmd: 'edges', pdf: pdfPath, crops }),
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  });
  if (result.status !== 0) throw new Error(result.stderr || result.stdout || 'crop edge check failed');
  return JSON.parse(result.stdout);
}

/** Preserve already-published middle sources when refreshing only elementary. */
export function mergeElementaryCatalog(builtIndex, previous) {
  const previousGrades = new Map(previous.grades.map((grade) => [grade.grade, grade]));
  return {
    ...builtIndex,
    grades: builtIndex.grades.map((grade) => {
      if (grade.band === 'elementary') return grade;
      const published = previousGrades.get(grade.grade);
      if (!published) throw new Error(`Missing published teacher catalog for grade ${grade.grade}`);
      return published;
    }),
  };
}

async function writeOutputs({ elementaryOnly = false } = {}) {
  const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
  const rich = JSON.parse(readFileSync(richPath, 'utf8'));
  const builtIndex = buildTeacherCatalog(catalog, JSON.parse(readFileSync(editionsPath, 'utf8')));
  // An elementary-only refresh must retain the published middle-school
  // catalog as well as its sheets: the authoring catalog can contain newer
  // middle-school PDF revisions that have not been mapped/published yet.
  const previous = elementaryOnly
    ? JSON.parse(readFileSync(join(outDir, 'teacher-catalog.json'), 'utf8')) : null;
  const index = elementaryOnly ? mergeElementaryCatalog(builtIndex, previous) : builtIndex;
  const placements = catalogSheets(index);
  const sources = teacherMeasurementSources(placements);
  if (!elementaryOnly) rmSync(sheetDir, { recursive: true, force: true });
  mkdirSync(sheetDir, { recursive: true });
  writeFileSync(join(outDir, 'teacher-catalog.json'), JSON.stringify(index));
  let exerciseSheets = 0;
  let questions = 0;
  const pending = [];
  for (const sheet of sources) {
    if (sheet.mode !== 'exercise' || (elementaryOnly && sheet.band !== 'elementary')) continue;
    exerciseSheets += 1;
    const manifestBytes = readFileSync(join(manifestDir, sheet.pdfId + '.json'));
    if (sheet.editionId && createHash('sha256').update(manifestBytes).digest('hex') !== sheet.manifestSha256) {
      throw new Error('TEACHER_EDITION_MANIFEST_SHA:' + sheet.pdfId);
    }
    const manifest = JSON.parse(manifestBytes);
    if (sheet.editionId && manifest.geometryContract !== 'measured-v1') throw new Error('TEACHER_EDITION_REQUIRES_MEASURED');
    if (manifest.geometryContract === 'measured-v1' || manifest.wholeQuestionGeometry) {
      const source = sheetFromManifest(sheet, manifest);
      writeFileSync(join(sheetDir, sheet.pdfId + '.json'), JSON.stringify(source));
      questions += source.questions.length;
      continue;
    }
    if (sheet.pdfId === rich.pdfId) {
      writeFileSync(join(sheetDir, sheet.pdfId + '.json'), readFileSync(richPath));
      questions += rich.questions.length;
      continue;
    }
    pending.push(sheet);
  }
  process.stderr.write(`downloading ${pending.length} worksheets\n`);
  const paths = await mapPool(pending, 12, (sheet) => ensureWorksheetPdf(sheet.pdfId));
  const jobs = pending.map((sheet, index) => {
    const manifest = JSON.parse(readFileSync(join(manifestDir, sheet.pdfId + '.json'), 'utf8'));
    const line = labelLineHeight(manifest.exercises || []);
    const pages = new Map();
    for (const exercise of manifest.exercises || []) {
      const page = exercise.pin.page;
      if (!pages.has(page)) pages.set(page, []);
      pages.get(page).push({ id: exerciseId(exercise), y: exercise.pin.y, line, q: exercise.q });
    }
    return {
      id: sheet.pdfId,
      pdf: paths[index],
      manifest,
      sheet,
      pages: [...pages.entries()].map(([page, pins]) => ({ page, pins })),
    };
  });
  process.stderr.write(`measuring ${jobs.length} worksheets\n`);
  const measured = measureJobs(jobs.map(({ id, pdf, pages }) => ({ id, pdf, pages })));
  const byId = new Map(measured.map((item) => [item.id, item.gaps]));
  let fallbacks = 0;
  let measuredTops = 0;
  for (const job of jobs) {
    const gaps = byId.get(job.id) || {};
    for (const value of Object.values(gaps)) {
      const split = splitGap(value);
      if (split.y == null && split.bottom == null) fallbacks += 1;
      else measuredTops += 1;
    }
    const source = sheetFromManifest(job.sheet, job.manifest, gaps);
    questions += source.questions.length;
    writeFileSync(join(sheetDir, job.id + '.json'), JSON.stringify(source));
  }
  applyTeacherAnswerMaps();
  return { sheets: placements.length, exerciseSheets, questions, measuredTops, fallbacks };
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isDirectRun) {
  const stats = await writeOutputs({ elementaryOnly: process.argv.includes('--elementary-only') });
  console.log(JSON.stringify(stats));
}
