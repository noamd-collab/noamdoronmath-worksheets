import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { GENERATION_CURRICULUM_SHA256, GRADE9_TRACK_PAIRS, getTeacherGenerationMinimumQuestionCount, parseTeacherGenerationCurriculum, validateTeacherGenerationIntake } from '../src/lib/teacherGenerationContract';

const mapSource = readFileSync(new URL('../public/teachers/generation-topic-map.js', import.meta.url), 'utf8');
const clientSource = readFileSync(new URL('../public/teachers/generation-v3.js', import.meta.url), 'utf8');
const contractSource = readFileSync(new URL('../src/lib/teacherGenerationContract.ts', import.meta.url), 'utf8');
const curriculumBytes = readFileSync(new URL('../public/teachers/generation-curriculum.json', import.meta.url));
const curriculum = JSON.parse(curriculumBytes.toString());
const teacher = JSON.parse(readFileSync(new URL('../public/teachers/teacher-catalog.json', import.meta.url), 'utf8'));
const site = JSON.parse(readFileSync(new URL('../src/data/catalog.v1.json', import.meta.url), 'utf8'));
const sandbox: { NoamGenerationTopics?: { mapTeacherCatalog: Function; SITE_GROUPS: Record<string, { label: string; reduced: boolean; ids: number[] }[]> } } = {};
vm.runInNewContext(mapSource, sandbox);
const { mapTeacherCatalog, SITE_GROUPS } = sandbox.NoamGenerationTopics!;

const letters = 'אבגדהו';
const gradeOf = (topicId: string) => /^[א-ו]/.test(topicId)
  ? letters.indexOf(topicId[0]) + 1
  : ({ g7: 7, g8: 8, g9r: 9, g9m: 9 } as Record<string, number>)[topicId.split(':')[0]];

test('the pinned curriculum hash and the 232-topic contract stay unchanged', () => {
  assert.equal(createHash('sha256').update(curriculumBytes).digest('hex'), GENERATION_CURRICULUM_SHA256);
  assert.equal(curriculum.topics.length, 232);
  assert.match(clientSource, new RegExp(GENERATION_CURRICULUM_SHA256));
  assert.match(contractSource, new RegExp(GENERATION_CURRICULUM_SHA256));
  assert.match(contractSource, /input\.topics\.length !== 232/);
});

test('all 332 teacher-catalog topics map to a same-grade worker chapter and keep their site group', () => {
  const mapped = mapTeacherCatalog(teacher, curriculum);
  const siteTopics = mapped.filter((topic: { baselineChapter?: boolean }) => !topic.baselineChapter);
  assert.equal(siteTopics.length, 332);
  assert.equal(new Set(siteTopics.map((topic: { topicId: string }) => topic.topicId)).size, 332);
  const chapters = new Map(curriculum.topics.map((row: [string, number, string, string, string[]]) => [row[0], row]));
  for (const topic of siteTopics) {
    const row = chapters.get(topic.workerTopicId);
    assert.ok(row, topic.title);
    assert.equal(gradeOf(topic.workerTopicId), topic.gradeNumber, topic.title);
    assert.equal(topic.focusTitle, topic.title);
    assert.deepEqual(topic.concepts, row[4]);
    assert.match(topic.topicId, new RegExp('^c:' + topic.gradeNumber + ':\\d+$'));
    const siteGrade = site.grades.find((grade: { grade: number }) => grade.grade === topic.gradeNumber);
    const siteTopic = siteGrade.topics.find((item: { id: number }) => item.id === Number(topic.topicId.split(':')[2]));
    const group = siteGrade.groups.find((item: { key: string }) => item.key === siteTopic.group);
    const track = topic.gradeNumber === 9 ? (group.reducedProgram ? 'ט׳ מצומצמת · ' : 'ט׳ רגילה · ') : '';
    assert.equal(topic.category, track + group.label, topic.title);
  }
  const byTitle = (grade: number, title: string) => {
    const topic = mapped.find((item: { gradeNumber: number; title: string }) => item.gradeNumber === grade && item.title === title);
    assert.ok(topic, title);
    return topic.workerTopicId as string;
  };
  assert.equal(byTitle(6, 'כפל שבר במספר שלם'), 'ו01');
  assert.equal(byTitle(5, 'קריאת טבלאות וחישוב נתונים'), 'ה16');
  assert.equal(byTitle(5, 'בניית צורות ומיון לפי תכונות'), 'ה19');
  assert.equal(byTitle(7, 'מערכת צירים — היכרות וקנה מידה'), 'g7:coordinate_system');
  assert.equal(byTitle(7, 'שטח משולש — העמקה'), 'g7:areas');
  assert.equal(byTitle(7, 'הנעלם בשני האגפים'), 'g7:equations');
  assert.equal(byTitle(7, 'חזרה שנתית'), 'g7:word_problems');
  assert.equal(byTitle(8, 'אי־שוויון'), 'g8:inequalities');
  assert.equal(byTitle(8, 'אחוזים — ייצוגים'), 'g8:percentages');
  assert.equal(byTitle(8, 'ארגון נתונים'), 'g8:data_center');
  assert.equal(byTitle(8, 'יחס שטחים'), 'g8:similarity');
  assert.equal(byTitle(9, 'הפונקציה הריבועית'), 'g9r:quad_func_and_eq');
  assert.equal(byTitle(9, 'דו־איבר בריבוע'), 'g9r:alg_technique');
  assert.equal(byTitle(9, 'הריבוע'), 'g9r:square');
  assert.equal(byTitle(9, 'גיאומטריה חישובית — משולש'), 'g9m:computational_triangle');
  assert.equal(byTitle(9, 'פונקציה קווית'), 'g9m:linear_function');
  assert.equal(byTitle(9, 'משפט פיתגורס'), 'g9m:pythagoras');
  assert.equal(byTitle(9, 'שטח מלבן וריבוע — העמקה — לכיתה ט׳'), 'g9r:rectangle');
  assert.equal(byTitle(9, 'סטטיסטיקה'), 'g9m:statistics');
  assert.equal(byTitle(9, 'שטח משולש — העמקה — לכיתה ט׳'), 'g9m:computational_triangle');
  assert.equal(byTitle(9, 'משולשים מיוחדים — חזרה מכיתה ז׳'), 'g9r:isosceles_converse');
  assert.equal(byTitle(9, 'שטחים ב׳ חלק 1 — מקבילית וטרפז — לכיתה ט׳'), 'g9r:parallels_trapezoid');
  assert.equal(byTitle(8, 'משוואות ליניאריות'), 'g8:word_problems_eq');
  assert.equal(byTitle(8, 'מכנים מספריים'), 'g8:word_problems_eq');
  assert.equal(byTitle(8, 'שינויים עוקבים'), 'g8:percentages');
  assert.equal(byTitle(8, 'אוריינות וביקורת ייצוג'), 'g8:data_center');
  assert.equal(byTitle(2, 'מאות עשרות ויחידות'), 'ב15');
  assert.equal(byTitle(2, 'ממיינים ומשווים מספרים עד 1000'), 'ב15');
  assert.equal(byTitle(1, 'הרכבה ופירוק'), 'א04');
  const reachable = new Set(mapped.flatMap((topic: { topicId: string; workerTopicId?: string }) => [topic.topicId, topic.workerTopicId].filter(Boolean)));
  for (const row of curriculum.topics) assert.equal(reachable.has(row[0]), true, row[0]);
  for (const grade of Object.keys(SITE_GROUPS)) {
    const labels = [...new Set(mapped.filter((topic: { gradeNumber: number; baselineChapter?: boolean }) => topic.gradeNumber === Number(grade) && !topic.baselineChapter).map((topic: { category: string }) => topic.category))];
    const expected = SITE_GROUPS[grade].map(group => Number(grade) === 9
      ? (group.reduced ? 'ט׳ מצומצמת' : 'ט׳ רגילה') + ' · ' + group.label
      : group.label);
    assert.equal(JSON.stringify(labels), JSON.stringify(expected), 'grade ' + grade);
  }
  const onlyGrade1 = mapTeacherCatalog({ grades: [{ grade: 1, topics: [{ id: 1, title: 'מונים בלי לפספס' }] }] }, curriculum);
  const grade2 = onlyGrade1.filter((topic: { gradeNumber: number }) => topic.gradeNumber === 2);
  assert.equal(grade2.length, curriculum.topics.filter((row: [string]) => row[0].startsWith('ב')).length);
  assert.equal(grade2.every((topic: { baselineChapter?: boolean }) => topic.baselineChapter === true), true);
});

test('every site topic resolves all three levels to a chapter the contract accepts', () => {
  const py = readFileSync(new URL('../../../tools/teacher-generation/curriculum_scope.py', import.meta.url), 'utf8');
  const listed = [...py.matchAll(/\("(g9[mr]:[a-z0-9_]+)", "(g9[mr]:[a-z0-9_]+)"\)/g)].map(match => [match[1], match[2]]);
  assert.equal(JSON.stringify(listed), JSON.stringify(GRADE9_TRACK_PAIRS));
  assert.equal(JSON.stringify((sandbox.NoamGenerationTopics as { GRADE9_PAIRS: unknown }).GRADE9_PAIRS), JSON.stringify(GRADE9_TRACK_PAIRS));
  const parsed = parseTeacherGenerationCurriculum(curriculum);
  const mapped = mapTeacherCatalog(teacher, curriculum);
  const siteTopics = mapped.filter((topic: { baselineChapter?: boolean }) => !topic.baselineChapter);
  assert.equal(siteTopics.length, 332);
  const regularNine: Record<number, string> = {
    9: 'g9m:statistics', 24: 'g9m:pythagoras', 25: 'g9m:pythagoras', 26: 'g9r:rectangle',
    27: 'g9m:computational_triangle', 29: 'g9m:areas_and_perimeters', 30: 'g9m:areas_and_perimeters',
    31: 'g9m:areas_and_perimeters', 32: 'g9m:graph_reading',
  };
  for (const [id, chapter] of Object.entries(regularNine)) {
    const topic = siteTopics.find((item: { topicId: string }) => item.topicId === 'c:9:' + id);
    assert.equal(topic.workerTopicId, chapter, id);
    assert.equal(String(topic.category).startsWith('ט׳ רגילה'), true, id);
    assert.deepEqual(topic.levelChapters.b === chapter || topic.levelChapters.a === chapter, true);
  }
  const rectangle = siteTopics.find((item: { topicId: string }) => item.topicId === 'c:9:26');
  assert.equal(rectangle.levelChapters.b, 'g9m:rectangle');
  assert.equal(rectangle.levelChapters.a, 'g9r:rectangle');
  assert.equal(rectangle.levelChapters.e, 'g9r:rectangle');
  for (const topic of siteTopics) {
    assert.equal(JSON.stringify(topic.levels), JSON.stringify(['b', 'a', 'e']), topic.title);
    for (const level of ['b', 'a', 'e'] as const) {
      const chapter = topic.levelChapters[level];
      const floor = getTeacherGenerationMinimumQuestionCount(topic.gradeNumber);
      const result = validateTeacherGenerationIntake({
        version: 3, gradeNumber: topic.gradeNumber, topicId: chapter, level,
        lessonGoal: 'practice', lastLesson: 'סיימנו את השיעור האחרון בנושא', alreadyLearned: [],
        minutes: 30, questionCount: floor, explicitShortSheet: false,
        lessonBoundary: { version: 1, kind: 'curriculum_scope', curriculumSha256: GENERATION_CURRICULUM_SHA256, conceptIds: [chapter + '#0'] },
      }, parsed);
      const mismatch = !result.ok && result.issues.some(issue => issue.code === 'LEVEL_TRACK_MISMATCH');
      assert.equal(mismatch, false, topic.topicId + ' ' + level + ' ' + chapter);
      assert.equal(result.ok, true, topic.topicId + ' ' + level + ' ' + JSON.stringify(result.ok ? '' : result.issues));
    }
  }
});

test('an empty or id-less catalog does not invent topics', () => {
  assert.equal(mapTeacherCatalog({ grades: [] }, curriculum), null);
  assert.equal(mapTeacherCatalog({ grades: [{ grade: 3, topics: [{ title: 'בלי מזהה' }] }] }, curriculum), null);
  assert.equal(mapTeacherCatalog(null, curriculum), null);
});
