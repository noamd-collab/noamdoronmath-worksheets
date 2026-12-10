import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** The general engine is public; every authored game script and the standalone
 * Pythagoras game must use the same sealed storage as paid teacher documents. */
export function teacherGameFiles(root) {
  const specs = join(root, 'src/games/specs');
  const sources = readdirSync(specs).filter(name => name.endsWith('.js')).sort()
    .map(name => [name.slice(0, -3), join(specs, name)]);
  sources.push(['eliyahu-pythagoras', join(root, 'src/games/legacy/eliyahu-pythagoras.html')]);
  return sources.map(([slug, filename]) => {
    const bytes = readFileSync(filename);
    return { slug, sha256: createHash('sha256').update(bytes).digest('hex'), bytes };
  });
}

export function gameDescriptor(files) {
  return Object.fromEntries(files.map(({ slug, sha256, bytes }) => [slug, { sha256, size: bytes.length }]));
}
