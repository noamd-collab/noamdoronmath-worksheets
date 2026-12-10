import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const kinds = [
  ['section-chat', /^[a-f0-9]{32}\.json$/],
  ['section-figures', /^[a-f0-9]{64}\.jpg$/],
];
const generatedIndex = 'src/generated/section-asset-packs.json';
const packDirectory = 'noam-ai/section-packs';
const pairBudget = 512 * 1024;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export function sectionAssetRoute(path) {
  for (const [kind, pattern] of kinds) {
    const prefix = 'noam-ai/' + kind + '/';
    if (path.startsWith(prefix) && pattern.test(path.slice(prefix.length))) return '/' + prefix + '[asset]';
  }
}

// Each shard is a 4-byte big-endian index length, a UTF-8 JSON map of
// filename -> [relative payload offset, byte length], and original file bytes.
function packItems(items) {
  const index = {};
  let offset = 0;
  for (const { name, bytes } of items) {
    index[name] = [offset, bytes.length];
    offset += bytes.length;
  }
  const table = Buffer.from(JSON.stringify(index));
  const header = Buffer.alloc(4);
  header.writeUInt32BE(table.length);
  return Buffer.concat([header, table, ...items.map(item => item.bytes)]);
}

async function makePacks(directory) {
  const buckets = new Map();
  const paths = [];
  for (const [kind, pattern] of kinds) {
    const prefix = 'noam-ai/' + kind;
    const entries = await readdir(join(directory, prefix), { withFileTypes: true });
    if (!entries.length) throw new Error('No section assets in ' + prefix);
    for (const entry of entries.sort((a,b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
      if (!entry.isFile() || !pattern.test(entry.name)) throw new Error('Invalid section asset: ' + entry.name);
      const path = prefix + '/' + entry.name;
      const bytes = await readFile(join(directory, path));
      if (!bytes.length || (kind === 'section-figures' && digest(bytes) + '.jpg' !== entry.name)) {
        throw new Error('Invalid section asset bytes: ' + path);
      }
      const key = entry.name.slice(0, 2);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push({ name: entry.name, bytes });
      paths.push(path);
    }
  }
  const packs = new Map();
  const descriptor = {};
  const keys = [...buckets.keys()].sort();
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const items = buckets.get(key);
    let packed = packItems(items);
    let pairedKey;
    // The existing endpoint looks up a digest by prefix. Two small neighboring
    // prefixes can share one static file without changing any public URL.
    const prefix = Number.parseInt(key, 16);
    const neighbor = keys[i + 1];
    if (prefix % 2 === 0 && neighbor && Number.parseInt(neighbor, 16) === prefix + 1) {
      const combined = packItems([...items, ...buckets.get(neighbor)]);
      if (combined.length <= pairBudget) {
        packed = combined;
        pairedKey = neighbor;
        i++;
      }
    }
    if (packed.length > 2 * 1024 * 1024) throw new Error('Section asset shard exceeds 2 MiB: ' + key);
    const sha256 = digest(packed);
    packs.set(sha256 + '.bin', packed);
    descriptor[key] = { sha256, bytes: packed.length };
    if (pairedKey) descriptor[pairedKey] = descriptor[key];
  }
  return { packs, descriptor, paths };
}

export async function generateSectionPacks(root) {
  const { packs, descriptor, paths } = await makePacks(join(root, 'public'));
  const out = join(root, 'public', packDirectory);
  await mkdir(out, { recursive: true });
  for (const [name, bytes] of packs) await writeFile(join(out, name), bytes);
  for (const name of await readdir(out)) {
    if (!/^[a-f0-9]{64}\.bin$/.test(name)) throw new Error('Unexpected generated section file: ' + name);
    if (!packs.has(name)) await unlink(join(out, name));
  }
  await mkdir(join(root, 'src/generated'), { recursive: true });
  await writeFile(join(root, generatedIndex), JSON.stringify(descriptor) + '\n');
  return { sectionPacks: packs.size, sectionAssets: paths.length };
}

export async function verifyBuiltSectionPacks(root) {
  const descriptor = JSON.parse(await readFile(join(root, generatedIndex), 'utf8'));
  const expected = JSON.stringify(descriptor);
  for (const directory of ['public', 'dist']) {
    const { packs, descriptor: computed, paths } = await makePacks(join(root, directory));
    if (JSON.stringify(computed) !== expected) throw new Error('Section asset inputs changed after generation: ' + directory);
    const out = join(root, directory, packDirectory);
    if ((await readdir(out)).length !== packs.size) throw new Error('Unexpected section shard inventory: ' + directory);
    for (const [name, bytes] of packs) {
      if (!(await readFile(join(out, name))).equals(bytes)) throw new Error('Section asset shard changed: ' + name);
    }
    if (directory === 'dist') return { descriptor, paths };
  }
}
