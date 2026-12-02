/**
 * Two guards for the paid teacher files, in plain Node so the Astro build
 * integration can use them without a TypeScript loader.
 *
 * removePlainCopies: delete plain copies an older build left in public/.
 * assertTeacherFilesOutput: after a build, the client output must hold every
 * sealed file and no plain one. Wix publishes exactly that folder, so a build
 * that skipped the seal step (for example `npx wix build`, which does not run
 * the npm prebuild hook) fails here instead of publishing a plain file or a
 * site whose paid files cannot be opened.
 */
import { existsSync, openSync, readSync, closeSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { teacherGameFiles, gameDescriptor } from './teacher-game-files.mjs';

const SEALED_OVERHEAD_BYTES = 5 + 65 + 12 + 16;

export function removePlainCopies(root) {
  const removed = [];
  const teachers = join(root, 'public/teachers');
  for (const name of existsSync(teachers) ? readdirSync(teachers) : []) {
    if (name === 'answers' || /^word-content\..*\.json$/.test(name)) {
      rmSync(join(teachers, name), { recursive: true, force: true });
      removed.push(`public/teachers/${name}`);
    }
  }
  return removed;
}

function firstBytes(file, count) {
  const handle = openSync(file, 'r');
  try { const buffer = Buffer.alloc(count); readSync(handle, buffer, 0, count, 0); return buffer.toString('latin1'); }
  finally { closeSync(handle); }
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]);
}

/** Throws with every problem found. `clientDir` is the folder Wix publishes as static files. */
export function assertTeacherFilesOutput({ appRoot, clientDir }) {
  const problems = [];
  const teachers = join(clientDir, 'teachers');
  if (!existsSync(teachers)) throw new Error(`Teacher files check: ${teachers} is missing`);
  if (existsSync(join(teachers, 'answers'))) problems.push('plain answers folder in the build output');
  for (const file of walk(teachers)) {
    const name = file.slice(teachers.length + 1);
    if (/^word-content\./.test(name)) problems.push('plain Word bank in the build output: ' + name);
    else if (/\.pdf$/i.test(name)) problems.push('PDF in the build output: ' + name);
    else if (name.startsWith('sealed/') && firstBytes(file, 5) !== 'NDTF1') problems.push('not a sealed file: ' + name);
  }
  const expected = new Map();
  for (const name of readdirSync(join(appRoot, 'teacher-files/answers'))) {
    const match = /^([a-f0-9]{64})\.pdf$/.exec(name);
    if (match) expected.set(match[1], statSync(join(appRoot, 'teacher-files/answers', name)).size);
  }
  const bank = JSON.parse(readFileSync(join(appRoot, 'src/data/teacher-word-descriptor.json'), 'utf8'));
  expected.set(bank.bundleSha256, bank.bundleBytes);
  const games = teacherGameFiles(appRoot);
  const manifest = JSON.parse(readFileSync(join(appRoot, 'src/data/teacher-game-files.json'), 'utf8'));
  if (JSON.stringify(manifest) !== JSON.stringify(gameDescriptor(games))) problems.push('stale teacher game manifest');
  const publicGames = join(clientDir, 'games');
  if (existsSync(publicGames) && walk(publicGames).some(file => /\.(?:html?|m?js)$/i.test(file))) {
    problems.push('plain playable file in public games assets');
  }
  const compiled = join(clientDir, '_astro');
  const protectedIds = new Set(games.map(game => game.sha256));
  if (existsSync(compiled)) {
    // A Vite ?url import would publish the exact script under a hashed, public name.
    for (const asset of walk(compiled).filter(file => /\.(?:html?|m?js)$/i.test(file))) {
      if (protectedIds.has(createHash('sha256').update(readFileSync(asset)).digest('hex'))) {
        problems.push('plain teacher game emitted as a static build asset: ' + asset);
      }
    }
  }
  for (const game of games) expected.set(game.sha256, game.bytes.length);
  const sealedDir = join(teachers, 'sealed');
  const present = new Set(existsSync(sealedDir) ? readdirSync(sealedDir) : []);
  for (const [id, bytes] of expected) {
    const name = id + '.bin';
    if (!present.delete(name)) problems.push('sealed file missing from the build output: ' + name);
    else if (statSync(join(sealedDir, name)).size !== bytes + SEALED_OVERHEAD_BYTES) problems.push('sealed file has the wrong size: ' + name);
  }
  for (const name of present) problems.push('unexpected file in teachers/sealed: ' + name);
  if (problems.length) {
    throw new Error('Teacher files check failed (run the build with `npm run build`, which seals them first):\n  '
      + problems.slice(0, 20).join('\n  ') + (problems.length > 20 ? `\n  ... and ${problems.length - 20} more` : ''));
  }
  return { sealed: expected.size };
}
