import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { GENERATION_CURRICULUM_SHA256 } from '../src/lib/teacherGenerationContract';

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
  assert.equal(mapped.length, 332);
  assert.equal(new Set(mapped.map((topic: { topicId: string }) => topic.topicId)).size, 332);
  const chapters = new Map(curriculum.topics.map((row: [string, number, string, string, string[]]) => [row[0], row]));
  for (const topic of mapped) {
    const row = chapters.get(topic.workerTopicId);
    assert.ok(row, topic.title);
    assert.equal(gradeOf(topic.workerTopicId), topic.gradeNumber, topic.title);
    assert.equal(topic.focusTitle, topic.title);
    assert.deepEqual(topic.concepts, row[4]);
    assert.match(topic.topicId, new RegExp('^c:' + topic.gradeNumber + ':\\d+$'));
    const siteGrade = site.grades.find((grade: { grade: number }) => grade.grade === topic.gradeNumber);
    const siteTopic = siteGrade.topics.find((item: { id: number }) => item.id === Number(topic.topicId.split(':')[2]));
    const group = siteGrade.groups.find((item: { key: string }) => item.key === siteTopic.group);
    assert.equal(topic.category, group.label, topic.title);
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
  assert.equal(byTitle(9, 'קריאת גרפים'), 'g9m:graph_reading');
  for (const grade of Object.keys(SITE_GROUPS)) {
    const labels = mapped.filter((topic: { gradeNumber: number }) => topic.gradeNumber === Number(grade)).map((topic: { category: string }) => topic.category);
    const expected = SITE_GROUPS[grade].map(group => group.label);
    assert.equal(JSON.stringify([...new Set(labels)]), JSON.stringify(expected), 'grade ' + grade);
  }
});

test('an empty or id-less catalog does not invent topics', () => {
  assert.equal(mapTeacherCatalog({ grades: [] }, curriculum), null);
  assert.equal(mapTeacherCatalog({ grades: [{ grade: 3, topics: [{ title: 'בלי מזהה' }] }] }, curriculum), null);
  assert.equal(mapTeacherCatalog(null, curriculum), null);
});
