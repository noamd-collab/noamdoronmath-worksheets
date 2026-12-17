import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { companionGrade, middleSchoolData } from '../../../noam-ai/site-companion/middle-school.js';
import { navigateSite } from '../../../noam-ai/site-companion/navigation.js';
import { handleNoamSiteCompanion } from '../../../noam-ai/site-companion/endpoint.js';
import { findStudentWorksheet, outsideSchoolGradeRequest } from '../../../noam-ai/site-companion/student-worksheet.js';
import { ALL_GAMES, gamePath, middleSchoolGameGrade } from '../src/lib/eliyahuGames';
import { loadCatalog } from '../src/lib/catalog/loadCatalog';

const catalog = loadCatalog();
const guide = JSON.parse(readFileSync(new URL('../src/data/site-guide.v1.json', import.meta.url), 'utf8'));
const retiredSheets = JSON.parse(readFileSync(new URL('../src/data/retired-junior-worksheet-redirects.json', import.meta.url), 'utf8')) as Record<string, string>;
const settings = { catalog, guide, gameGradeForPath: (path: string) => middleSchoolGameGrade(ALL_GAMES.find(game => gamePath(game) === path)) };
const page = (path: string, grade?: number) => ({ path, grade, kind: path.startsWith('/teachers') ? 'teachers' : 'other' });
const pdf = '2a6385d4e649433e89a2636d05be7e99';

test('a Noam AI request needs an eligible grade context and a matching catalog PDF or game when applicable', () => {
  const allowed = ['/grade-7','/kite-grade-9','/worksheets?grade=8','/worksheets?level=hatzava',
    '/worksheet-viewer-noam.html?g=9&x=G9-T03&pdf='+pdf];
  const grades = allowed.map(path => companionGrade({page:page(path)}, settings));
  assert.deepEqual(grades.slice(0, 4), [7, 9, 8, 7]);
  assert.equal(grades[4], Object.hasOwn(retiredSheets, pdf) ? null : 9);
  // The Triangles review is published as both grade 9 and its original grade 7 source.
  const crossListed = '650ad39b6ea141b4b5c19e377c6e8544';
  for (const [grade, prefix] of [[7, 'G7-T15'], [9, 'G9-T14']] as const) {
    assert.equal(companionGrade({page:page(`/worksheet-viewer-noam.html?g=${grade}&x=${prefix}&pdf=${crossListed}`)}, settings), grade);
  }
  for (const game of ALL_GAMES) assert.equal(companionGrade({page:page(gamePath(game))}, settings), middleSchoolGameGrade(game) ?? null);
  for (const path of ['/', '/aboutus?grade=8', '/made-up-grade-8', '/worksheets', '/worksheets?grade=1', '/worksheets?grade=8&grade=6',
    '/worksheets?level=ysodi','/games','/games/missing','/grade-10','/topic-grade-3',
    '/worksheet-viewer-noam.html?g=8','/worksheet-viewer-noam.html?g=8&pdf='+pdf,
    '/worksheet-viewer-noam.html?g=9&x=G9-T999&pdf='+pdf]) {
    assert.equal(companionGrade({page:page(path,8)}, settings), null, path);
  }
  assert.equal(companionGrade({page:page('/teachers/generate',8)}, settings), 8);
  assert.equal(companionGrade({page:page('/teachers/app'), teacher:{grade:'8'}}, settings), 8);
  assert.equal(companionGrade({page:page('/teachers/app',8), teacher:{grade:'4'}}, settings), null);
});

test('out-of-band Hebrew and English requests cannot reach either the offline finder or model', async () => {
  const messages = ['דף עבודה לכיתה ו׳','דפי עבודה לכיתה י״א','דף עבודה לכיתות ט׳–י׳','worksheets for grades 8–10','דף עבודה ליסודי'];
  for (const message of messages) {
    assert.equal(outsideSchoolGradeRequest(message), true, message);
    assert.deepEqual(findStudentWorksheet(message, [])?.chips, []);
    let calls = 0;
    const result = await handleNoamSiteCompanion({method:'POST'},{origin:'https://www.noamdoronmath.co.il',
      qwenKey:'local-fixture',recaptchaSecret:'local-fixture',store:new Map(),clientIp:'203.0.113.70',
      ...settings, payload:{message,page:page('/grade-8')}, fetch:async()=>{calls++;throw Error('unexpected provider call');}});
    assert.equal(result.body.code, 'MIDDLE_SCHOOL_ONLY');
    assert.equal(calls, 0);
    assert.deepEqual(result.body.links, []);
  }
  assert.equal(outsideSchoolGradeRequest('דף עבודה לכיתות ז׳–ט׳ ברמה ב׳'), false);
});

test('all teacher, grade catalog, and guide records sent to Noam AI belong to grades 7–9', () => {
  const rows = Array.from({length:12}, (_, i) => ({grade:i+1}));
  const scoped = middleSchoolData({ catalog:{grades:rows}, guide:{records:rows}, teacherIndex:rows });
  const expected = [{grade:7},{grade:8},{grade:9}];
  assert.deepEqual(scoped.catalog.grades, expected);
  assert.deepEqual(scoped.guide.records, expected);
  assert.deepEqual(scoped.teacherIndex, expected);
  assert.equal(rows.length, 12);
});

test('an explicit request for games opens the paid teacher catalog from a middle-school page', () => {
  const data = middleSchoolData(settings);
  const answer = navigateSite({ message: 'איפה המשחקים?', page: page('/grade-8') }, data.guide);
  assert.equal(answer?.primary?.href, '/teachers/games');
  assert.match(answer?.answer ?? '', /בתשלום/);
});
