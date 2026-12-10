/** Keep the Noam AI guide and the questions it can recommend in grades 7–9. */
import { outsideSchoolGradeRequest } from './student-worksheet.js';

function middleGrade(value) {
  return (typeof value === 'string' || typeof value === 'number') && /^[789]$/.test(String(value));
}

function viewerGrade(catalog, pdf, prefixes, requestedGrades) {
  if (!/^[a-f0-9]{32}$/.test(pdf || '')) return null;
  for (const grade of catalog?.grades || []) {
    if (!middleGrade(grade.grade)) continue;
    for (const topic of grade.topics || []) {
      const versions = [topic, ...(topic.editions || []), topic.reviewedBaseBinding];
      for (const version of versions) {
        if (!version?.levels?.some(level => level.pdfId === pdf)) continue;
        const routing = version.routing || topic.routing;
        const matches = (g, x) => middleGrade(g) && requestedGrades.every(value => Number(value) === Number(g)) &&
          prefixes.every(value => value === x);
        if (matches(grade.grade, routing?.resolvedNoamPrefix)) return grade.grade;
        if (routing?.sourcePrefix && matches(routing.sourceGrade, routing.sourcePrefix)) return routing.sourceGrade;
      }
    }
  }
  return null;
}

export function companionGrade(input, settings = {}) {
  const page = input?.page || {};
  const raw = String(page.path || '');
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return null;
  const url = new URL(raw, 'https://www.noamdoronmath.co.il');
  const path = url.pathname.replace(/\/$/, '');
  const grades = [];
  const hub = path.match(/^\/grade-(\d+)$/);
  const topic = settings.guide?.records?.find(row => row.type === 'topic' && row.href === path);
  const teacher = /^\/teachers(?:\/(?:app|start|generate|index\.html))?$/.test(path) && page.kind === 'teachers';
  const viewer = /^\/worksheet-viewer(?:-noam)?\.html$/.test(path);
  const catalog = path === '/worksheets';
  const gameGrade = path.startsWith('/games/') ? settings.gameGradeForPath?.(path) : null;
  if (gameGrade) grades.push(gameGrade);
  if (hub) grades.push(hub[1]);
  if (topic) grades.push(topic.grade);
  const selected = input?.teacher?.grade;
  if (selected != null && selected !== '') {
    if (!middleGrade(selected)) return null;
    if (teacher) grades.push(selected);
  }
  if (viewer || catalog || teacher) grades.push(...url.searchParams.getAll('grade'), ...url.searchParams.getAll('g'));
  if (catalog) {
    const bands = url.searchParams.getAll('level');
    if (bands.some(band => band !== 'hatzava')) return null;
    if (!grades.length && bands.includes('hatzava')) grades.push(7);
  }
  if (viewer) {
    const pdfs = url.searchParams.getAll('pdf');
    if (pdfs.length !== 1) return null;
    const sourceGrade = viewerGrade(settings.catalog, pdfs[0], url.searchParams.getAll('x'), grades);
    if (!sourceGrade) return null;
    grades.push(sourceGrade);
  }
  if (!grades.length && !(teacher && path !== '/teachers' && page.grade)) return null;
  if (page.grade != null && page.grade !== '') grades.push(page.grade);
  if (!(hub || topic || gameGrade || catalog || viewer || teacher) || !grades.length || !grades.every(g => middleGrade(g) && Number(g) === Number(grades[0]))) return null;
  if ((input?.intake?.grade != null && !middleGrade(input.intake.grade)) ||
      outsideSchoolGradeRequest(input?.message, input?.intake?.waiting === 'grade')) return null;
  return Number(grades[0]);
}

export function middleSchoolOnly() {
  const text = 'נועם AI זמין לכיתות ז׳–ט׳.';
  return { ok: false, active: false, code: 'MIDDLE_SCHOOL_ONLY', source: 'grade-scope', model: null,
    answer: text, text, details: text, primary: null, chips: [], options: [], links: [], essential: [],
    exerciseIds: [], modelExerciseIds: [], sheetIds: [], intake: null, wizard: null };
}

export function middleSchoolData(settings) {
  const scoped = { ...settings };
  if (settings.catalog) scoped.catalog = { ...settings.catalog, grades: (settings.catalog.grades || []).filter(row => middleGrade(row.grade)) };
  if (settings.guide) {
    const records = (settings.guide.records || []).filter(row => middleGrade(row.grade) || row.id === 'teacher-games');
    scoped.guide = { ...settings.guide, records, ...(settings.guide.catalog ? { catalog: scoped.catalog } : {}) };
  }
  if (Array.isArray(settings.teacherIndex)) scoped.teacherIndex = settings.teacherIndex.filter(row => middleGrade(row.grade));
  return scoped;
}
