#!/usr/bin/env tsx
/**
 * Publish the paid teacher files only in sealed form.
 *
 * Everything under public/ is served to anyone before the site code runs, so
 * the plain files live outside it (teacher-files/ and src/data/) and this step
 * writes an encrypted copy of each to public/teachers/sealed/. Only the site
 * code can open them, after the paid-access check, with the private key in the
 * Wix secret NOAM_TEACHER_FILES_PRIVATE_KEY. This step needs no secret: it
 * seals to the committed public key (src/data/teacher-files-public-key.json).
 *
 * It also removes any plain copy an older build left in public/, so a checkout
 * that built before this change cannot publish one by accident.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { teacherGameFiles, gameDescriptor } from './lib/teacher-game-files.mjs';
import { removePlainCopies as removePlainCopiesFrom } from './lib/teacher-files-output.mjs';
import {
  createTeacherFileSealer,
  SEALED_OVERHEAD_BYTES,
  sealedPath,
  type SealedKind,
} from '../src/lib/teacherSealedFiles';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');

export type PlainTeacherFile = { kind: SealedKind; sha256: string; bytes: Uint8Array };

/** Every plain file that must be published sealed. Throws on anything unexpected. */
export function plainTeacherFiles(root = app, games = teacherGameFiles(root)): PlainTeacherFile[] {
  const files: PlainTeacherFile[] = [];
  const answers = join(root, 'teacher-files/answers');
  // Dot files (Finder's .DS_Store) are not teacher files; anything else must be one.
  for (const name of readdirSync(answers).filter((entry) => !entry.startsWith('.')).sort()) {
    const match = /^([a-f0-9]{64})\.pdf$/.exec(name);
    assert.ok(match, `teacher-files/answers/${name}: expected <sha256>.pdf`);
    const bytes = readFileSync(join(answers, name));
    assert.equal(bytes.subarray(0, 5).toString(), '%PDF-', `${name}: not a PDF`);
    assert.equal(sha256(bytes), match[1], `${name}: content does not match its name`);
    files.push({ kind: 'answer-pdf', sha256: match[1], bytes });
  }
  const descriptor = JSON.parse(readFileSync(join(root, 'src/data/teacher-word-descriptor.json'), 'utf8'));
  const bank = readFileSync(join(root, 'src/data/teacher-word-content.json'));
  assert.equal(sha256(bank), descriptor.bundleSha256, 'Word bank does not match its descriptor');
  assert.equal(descriptor.bundlePath, sealedPath(descriptor.bundleSha256), 'Word descriptor must point at the sealed file');
  files.push({ kind: 'word-bank', sha256: descriptor.bundleSha256, bytes: bank });
  for (const { sha256, bytes } of games) files.push({ kind: 'game', sha256, bytes });
  return files;
}

/** Plain copies that must never be inside public/. Returns what it removed. */
export function removePlainCopies(root = app): string[] {
  return removePlainCopiesFrom(root);
}

export async function sealTeacherFiles(root = app) {
  const removed = removePlainCopies(root);
  const { publicKey } = JSON.parse(readFileSync(join(root, 'src/data/teacher-files-public-key.json'), 'utf8'));
  const seal = await createTeacherFileSealer(publicKey);
  const out = join(root, 'public/teachers/sealed');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const games = teacherGameFiles(root);
  writeFileSync(join(root, 'src/data/teacher-game-files.json'), JSON.stringify(gameDescriptor(games), null, 2) + '\n');
  const files = plainTeacherFiles(root, games);
  for (const file of files) {
    const { sha256: id, sealed } = await seal(file.kind, file.bytes);
    assert.equal(id, file.sha256);
    assert.equal(sealed.length, file.bytes.length + SEALED_OVERHEAD_BYTES);
    writeFileSync(join(root, 'public', sealedPath(id).slice(1)), sealed);
  }
  return { files: files.length, removed };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await sealTeacherFiles();
  console.log(JSON.stringify({ status: 'PASS', sealed: result.files, removedPlainCopies: result.removed }));
}
