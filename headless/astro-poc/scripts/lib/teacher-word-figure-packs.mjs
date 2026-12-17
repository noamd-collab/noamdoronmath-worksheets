import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const wordFigurePrefix = 'teachers/word-figures/';
export const wordFigureRoute = '/teachers/word-figures/[...asset]';
const packDirectory = 'teachers/word-packs';
const indexFile = 'src/generated/teacher-word-figure-packs.json';
const digest = data => createHash('sha256').update(data).digest('hex');

// Keep the original URLs and PNG files in the checkout. Group by the first
// six bits of the hash so a lookup requires only a small descriptor in SSR.
export async function collectWordFigurePacks(directory) {
  const folder = join(directory, wordFigurePrefix);
  const paths = [], groups = new Map();
  for (const asset of (await readdir(folder, { recursive: true })).sort()) {
    if (asset === 'elementary' || asset === 'factoring') continue;
    const match = /^(?:(?:elementary|factoring)\/)?([a-f0-9]{64})\.png$/.exec(asset);
    assert.ok(match, 'Unexpected Word figure path: ' + asset);
    const bytes = await readFile(join(folder, asset));
    assert.equal(digest(bytes), match[1], 'Word figure digest changed: ' + asset);
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'Expected PNG: ' + asset);
    const key = parseInt(match[1].slice(0, 2), 16) >>> 2;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ asset, bytes });
    paths.push(wordFigurePrefix + asset);
  }
  assert.ok(paths.length, 'Missing Word figures');
  const packs = new Map();
  /** @type {Record<string, {sha256: string, bytes: number}>} */
  const descriptor = {};
  for (const [key, files] of groups) {
    // Big-endian index length followed by the relative offsets and exact PNGs.
    const index = {};
    let size = 0;
    for (const { asset, bytes } of files) {
      index[asset] = [size, bytes.length];
      size += bytes.length;
    }
    const table = Buffer.from(JSON.stringify(index)), header = Buffer.alloc(4);
    header.writeUInt32BE(table.length);
    const bytes = Buffer.concat([header, table, ...files.map(file => file.bytes)]);
    assert.ok(bytes.length <= 2 * 1024 * 1024, 'Word figure shard exceeds 2 MiB: ' + key);
    const sha256 = digest(bytes);
    descriptor[key] = { sha256, bytes: bytes.length };
    packs.set(sha256 + '.bin', bytes);
  }
  return { descriptor, paths, packs };
}

export async function generateWordFigurePacks(root) {
  const { descriptor, paths, packs } = await collectWordFigurePacks(join(root, 'public'));
  const out = join(root, 'public', packDirectory);
  await mkdir(out, { recursive: true });
  await mkdir(join(root, 'src/generated'), { recursive: true });
  for (const [name, bytes] of packs) await writeFile(join(out, name), bytes);
  for (const name of await readdir(out)) {
    assert.match(name, /^[a-f0-9]{64}\.bin$/);
    if (!packs.has(name)) await unlink(join(out, name));
  }
  await writeFile(join(root, indexFile), JSON.stringify(descriptor) + '\n');
  return { wordFigures: paths.length, wordPacks: packs.size };
}

// Fail before pruning if any original, deployed copy, index or shard changed.
export async function verifyBuiltWordFigurePacks(root) {
  const descriptor = JSON.parse(await readFile(join(root, indexFile), 'utf8'));
  for (const dir of ['public', 'dist']) {
    const { descriptor: rebuilt, paths, packs } = await collectWordFigurePacks(join(root, dir));
    assert.deepEqual(rebuilt, descriptor, 'Word figure inputs changed: ' + dir);
    const out = join(root, dir, packDirectory);
    assert.equal((await readdir(out)).length, packs.size, 'Word pack inventory changed');
    for (const [name, bytes] of packs) {
      assert.ok((await readFile(join(out, name))).equals(bytes), 'Word figure pack changed: ' + name);
    }
    if (dir === 'dist') return { descriptor, paths, packPaths: [...packs.keys()].map(name => packDirectory + '/' + name) };
  }
}
