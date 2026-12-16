import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { pruneInactiveTeacherSheets } from '../scripts/lib/teacher-files-output.mjs';

const current = 'a'.repeat(32), archived = 'b'.repeat(32);

function fixture(t: TestContext, output = 'dist') {
  const appRoot = mkdtempSync(join(tmpdir(), 'teacher-sheets-'));
  t.after(() => rmSync(appRoot, { recursive: true, force: true }));
  const teachers = join(appRoot, 'public/teachers');
  const source = join(teachers, 'sheets');
  mkdirSync(source, { recursive: true });
  const sheets = [{ pdfId: current }];
  writeFileSync(join(teachers, 'teacher-catalog.json'), JSON.stringify({ grades: [{ topics: [{ sheets }, { sheets }] }] }));
  for (const pdfId of [current, archived]) writeFileSync(join(source, pdfId + '.json'), JSON.stringify({ pdfId }));
  writeFileSync(join(source, 'metadata.json'), '{}');
  const clientDir = join(appRoot, output);
  cpSync(teachers, join(clientDir, 'teachers'), { recursive: true });
  return { appRoot, clientDir, source, built: join(clientDir, 'teachers/sheets') };
}

for (const output of ['dist', 'dist/client']) {
  test(`only inactive teacher sheet copies are excluded from ${output}`, t => {
    const files = fixture(t, output);
    const before = readdirSync(files.source);
    assert.deepEqual(pruneInactiveTeacherSheets(files), { kept: 1, removed: 1 });
    assert.deepEqual(readdirSync(files.source), before);
    assert.deepEqual(readdirSync(files.built).sort(), [current + '.json', 'metadata.json']);
    assert.deepEqual(readFileSync(join(files.built, current + '.json')), readFileSync(join(files.source, current + '.json')));
    assert.deepEqual(pruneInactiveTeacherSheets(files), { kept: 1, removed: 0 });
  });
}

test('missing active sheets and changed catalog or archive copies stop the build before pruning', t => {
  const files = fixture(t);
  writeFileSync(join(files.built, archived + '.json'), 'changed');
  assert.throws(() => pruneInactiveTeacherSheets(files), /Archived teacher sheet changed/);
  rmSync(join(files.built, current + '.json'));
  assert.throws(() => pruneInactiveTeacherSheets(files), /Missing active teacher sheet/);
  writeFileSync(join(files.clientDir, 'teachers/teacher-catalog.json'), '{}');
  assert.throws(() => pruneInactiveTeacherSheets(files), /Built teacher catalog differs/);
  assert.equal(readFileSync(join(files.built, archived + '.json'), 'utf8'), 'changed');
});

test('filtering cannot operate on the public source directory, directly or through a symlink', t => {
  const files = fixture(t);
  assert.throws(() => pruneInactiveTeacherSheets({ ...files, clientDir: join(files.appRoot, 'public') }), /only in the build output/);
  rmSync(files.built, { recursive: true });
  symlinkSync(files.source, files.built, 'dir');
  assert.throws(() => pruneInactiveTeacherSheets(files), /only in the build output/);
  assert.equal(JSON.parse(readFileSync(join(files.source, archived + '.json'), 'utf8')).pdfId, archived);
});
