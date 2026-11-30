import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadCatalog } from '../src/lib/catalog/loadCatalog';
import { buildStudentWorksheetRows } from '../src/lib/studentWorksheetLookup';
import { topicWorksheetEditionLinks } from '../src/lib/topicWorksheetEditions';
import { isTeacherToolRequest } from '../src/lib/teacherRequest';
import { findStudentWorksheet, isStudentWorksheetQuery } from '../../../noam-ai/site-companion/student-worksheet.js';

const catalog = loadCatalog();
const rows = buildStudentWorksheetRows(catalog);

test('first student request opens the current published grade/topic/level PDF', () => {
  for (const [message, grade, topicId, pdfId] of [
    ['אפשר לקבל קישור לדף עבודה לכיתה ח׳ בנושא בעיות אחוזים, ברמה א׳?', 8, 7, '25ac5e70e90641f68cc0ca93530d6b46'],
    ['אני בכיתה ז׳. אפשר קישור לדף עבודה ברמה א׳ על שטח מלבן וריבוע?', 7, 18, '81fbcf9f34e2473aac82467d74fd1466'],
    ['אני תלמיד בכיתה ח׳. אני רוצה לפתוח דף קיים מהמאגר כדי לתרגל בעיות אחוזים ברמה א׳. איפה הדף?', 8, 7, '25ac5e70e90641f68cc0ca93530d6b46'],
  ] as const) {
    const result = findStudentWorksheet(message, rows);
    const liveButtons = topicWorksheetEditionLinks(catalog, grade, topicId, '/worksheets')[0].levels;
    assert.equal(isTeacherToolRequest({ message, page: { kind: 'home' } }), false);
    const href = catalog.config.pdfBase + pdfId + '.pdf';
    assert.equal(result?.primary?.href, href);
    assert.equal(liveButtons.find(level => level.key === 'a')?.href, href);
    assert.match(result?.primary?.label, /רמה א׳/);
  }
});

test('conversational first-turn requests select their published grade, topic and level', () => {
  for (const [message, grade, topicId, level] of [
    ['אפשר לקבל דף עבודה לכיתה א׳ בנושא ריבוע ומלבן ברמה א׳?', 1, 18, 'a'],
    ['אני בכיתה ב׳. יש לכם דף עבודה בנושא עשרות ויחידות בתחום 100 ברמת מצוינות?', 2, 2, 'c'],
    ['אשמח לקישור לדף עבודה לכיתה ג׳ בנושא בונים ומפרקים צורות, ברמה ב׳.', 3, 23, 'b'],
    ['אפשר דף לתרגול בנושא בחירת מדד לכיתה ח׳ ברמת מצוינות?', 8, 25, 'c'],
    ['אני מחפש דף עבודה ברמה א׳ לכיתה ט׳ על מעבר לחטיבה העליונה.', 9, 20, 'a'],
    ['שלום, האם יש אצלכן במקרה דף עבודה לכיתה ב׳ בנושא עשרות ויחידות בתחום 100 ברמת מצוינות?', 2, 2, 'c'],
    ['בעיות אחוזים לכיתה ח׳ — תוכלו לשלוח לי קישור לדף עבודה ברמה ב׳?', 8, 7, 'b'],
  ] as const) {
    const expected = rows.find(row => row.grade === grade && row.topicId === topicId)!.levels.find(entry => entry.key === level)!;
    const match = findStudentWorksheet(message, rows);
    if (grade < 7) assert.equal(match?.primary, null, message);
    else assert.equal(match?.primary?.href, expected.href, message);
  }
  assert.match(findStudentWorksheet('היי, יש לכם דף עבודה לכיתה ז׳?', rows)?.answer, /באיזה נושא/);
  const unknown = 'יש לכם דף עבודה לכיתה ז׳ בנושא עשרות ויחידות בתחום 999 ברמת מצוינות?';
  assert.match(findStudentWorksheet(unknown, rows)?.answer, /לא מצאתי התאמה ברורה/);
});

test('first-turn middle-school prompts open the specified public edition and level', () => {
  for (const [message, grade, topicId, level] of [
    ['יש דף מצוינות לכיתה ח׳ על בעיות תנועה? אשמח לקישור.', 8, 33, 'c'],
    ['אני בכיתה ח׳. איפה אפשר למצוא דף עבודה ברמה א׳ על נפח של גליל?', 8, 14, 'a'],
    ['אפשר לשלוח לי דף לכיתה ט׳ על זוויות מתאימות ומתחלפות בין ישרים מקבילים? אני צריך רמה א׳.', 9, 50, 'a'],
    ['מחפשת דף עבודה בסטטיסטיקה לכיתה ט׳ ברמת מצוינות. איפה מוצאים אותו?', 9, 9, 'c'],
    ['אפשר בבקשה את דף החזרה המסכם על זוויות לכיתה ז׳ ברמה ב׳?', 7, 13, 'b'],
    ['אפשר דף על בעיית תנועה לכיתה ח׳ ברמה ב׳?', 8, 33, 'b'],
    ['דף בסטטיסטיקה לכיתה ט׳ ברמה ב׳, היכן אפשר למצוא אותו?', 9, 9, 'b'],
  ] as const) {
    const expected = rows.find(row => row.grade === grade && row.topicId === topicId)!.levels.find(entry => entry.key === level)!;
    assert.equal(findStudentWorksheet(message, rows)?.primary.href, expected.href, message);
  }
});

test('problem wording keeps distinct titles, unknown qualifiers and ambiguous matches', () => {
  const example = (topicId: number, title: string) => ({ grade: 8, topicId, title,
    levels: [{ key: 'c', label: 'מצוינות', href: `/${topicId}.pdf` }] });
  const motion = example(33, 'תנועה');
  const specific = example(34, 'בעיות תנועה');
  const request = 'דף מצוינות לכיתה ח׳ על בעיות תנועה';
  assert.equal(findStudentWorksheet(request, [motion, specific])?.primary.href, '/34.pdf');
  assert.match(findStudentWorksheet(request, [motion, example(35, 'תנועה')])?.answer, /כמה דפים/);
  assert.match(findStudentWorksheet(request + ' מורכבות', [motion])?.answer, /לא מצאתי/);
  assert.match(findStudentWorksheet(request + ' 2', [motion])?.answer, /לא מצאתי/);
});

test('a request naming a published topic opens its public worksheet, including titles about solutions and construction', () => {
  for (const row of rows) {
    const expected = row.levels.find(level => level.key === 'a') || row.levels[0];
    const level = expected.key === 'a' ? ' ברמה א׳' : '';
    const message = `דף עבודה לכיתה ${row.grade} בנושא ${row.title}${level}`;
    const match = findStudentWorksheet(message, rows);
    if (row.grade < 7) assert.equal(match?.primary, null, message);
    else assert.equal(match?.primary?.href, expected.href, message);
  }
});

test('elementary print PDFs remain in the normal public catalog and outside Noam AI', () => {
  const print = catalog.elementaryPrintTopics!.find(row => row.levels.includes('b') && row.levels.includes('c'))!;
  const topic = catalog.grades.find(g => g.grade === print.grade)!.topics.find(t => t.id === print.topicId)!;
  for (const [name, level] of [['ברמה ב׳', 'b'], ['ברמת מצוינות', 'c']]) {
    const result = findStudentWorksheet(`דף עבודה לכיתה ${print.grade} בנושא ${topic.title} ${name}`, rows);
    assert.equal(result?.primary, null);
    assert.equal(rows.find(row => row.grade === print.grade && row.topicId === topic.id)?.levels.find(entry => entry.key === level)?.href,
      `/worksheet-pdfs/elementary/${print.slug}/level-${level}.pdf`);
  }
});

test('ambiguous and unknown topics offer public choices and avoid picking an unrelated PDF', () => {
  const links = ['g7', 'g8'].map((id, i) => ({
    grade: i + 7, topicId: i + 1, title: 'דמיון משולשים',
    levels: [{ key: 'a', label: 'רמה א׳', href: '/' + id + '.pdf' }],
  }));
  const ambiguous = findStudentWorksheet('אפשר דף עבודה על דמיון משולשים?', links);
  assert.match(ambiguous?.answer, /כמה דפים/);
  assert.equal(ambiguous?.chips.length, 1);
  assert.equal(ambiguous?.primary.href, '/worksheets?grade=7&topic=1');
  const missing = findStudentWorksheet('דף עבודה לכיתה ח בנושא טופולוגיה אלגברית', rows);
  assert.equal(missing?.primary.href, '/worksheets?grade=8');
  const unavailable = findStudentWorksheet('דף עבודה על דמיון משולשים בכיתה ח ברמה ב׳', links);
  assert.match(unavailable?.answer, /אינה זמינה/);
});

test('worksheet authoring, teacher state and other navigation retain their existing paths', () => {
  for (const message of ['תכין לי דף עבודה לכיתה ח בנושא בעיות אחוזים', 'בנה לי דף עבודה', 'תבחר לי שאלות מתוך דף עבודה']) {
    assert.equal(isStudentWorksheetQuery(message), false, message);
    assert.equal(isTeacherToolRequest({ message, page: { kind: 'home' } }), true, message);
  }
  for (const message of ['פתיחת דף הבית', 'רמז לסעיף בדף עבודה', 'איפה דף המורים?', 'קישור לדף המשחקים', 'קישור לדף המשחקים לכיתה ח׳', 'איך פותרים דף עבודה לכיתה ח׳?']) {
    assert.equal(findStudentWorksheet(message, rows), null, message);
  }
  assert.equal(isStudentWorksheetQuery('דף באחוזים לכיתה ח׳'), true);
  const message = 'קישור לדף עבודה לכיתה ח׳ בנושא בעיות אחוזים';
  for (const context of [{ page: {kind: 'teachers'} }, { teacher: { count: 3 } }, { intake: { active: true } }]) {
    assert.equal(isTeacherToolRequest({ ...context, message }), true);
  }
});
