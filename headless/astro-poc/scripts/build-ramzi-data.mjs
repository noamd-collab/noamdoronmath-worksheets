// Generate only public worksheet metadata. Hint text stays in Supabase.
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { activeHintPdfs, checkProofs } from './check-ramzi-cache-proofs.mjs';
import { bucketMembers, ramziIndexPath } from '../src/lib/ramziStaticData.ts';

const root = fileURLToPath(new URL('../',import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = path => readFile(join(root,path),'utf8');
const directory = '_astro/ramzi-data';

export async function worksheetAssets() {
  checkProofs();
  const { full, partial } = activeHintPdfs();
  const sources = JSON.parse(await read('src/data/ramzi-section-index.v1.json'));
  const assets = new Map();
  for (const pdf of full) {
    const raw = await read('public/noam-ai/manifests/'+pdf+'.json');
    const manifest = JSON.parse(raw);
    if (manifest.pdfHash !== pdf) throw new Error('Wrong worksheet '+pdf);
    const text = JSON.stringify(manifest);
    assets.set('manifest-'+sha(text)+'.txt',text);
  }
  const packed = new Set();
  for (const prefix of new Set([...partial].map(id=>id.slice(0,2)))) {
    const members = bucketMembers(prefix);
    const pack = {};
    for (const id of members) {
      if (!partial.has(id) || packed.has(id)) throw new Error('Unexpected worksheet '+id);
      const index = JSON.parse(await read('public/noam-ai/partial-hints/'+id+'.json'));
      const questions = await read('public/noam-ai/section-chat/'+id+'.json');
      const binding = sources[id];
      if (index.pdfId !== id || binding?.pdfSha256 !== index.pdfSha256 ||
          sha(questions) !== binding.sha256 || JSON.parse(questions).pdfId !== id) {
        throw new Error('Unverified worksheet mapping '+id);
      }
      pack[id] = {index,questions};
      packed.add(id);
    }
    const name = basename(await ramziIndexPath(members[0]));
    if (assets.has(name)) throw new Error('Duplicate mapping asset '+name);
    assets.set(name,JSON.stringify(pack));
  }
  if (packed.size !== partial.size) throw new Error('Incomplete worksheet mapping');
  return assets;
}

async function run(mode) {
  if (!['generate','check'].includes(mode)) throw new Error('Expected generate or check');
  const assets = await worksheetAssets();
  const target = join(root,mode === 'generate' ? 'public' : 'dist',directory);
  if (mode === 'generate') await mkdir(target,{recursive:true});
  else {
    const routes = JSON.parse(await read('dist/_routes.json'));
    if (!routes.exclude.includes('/_astro/*')) throw new Error('Ramzi data must be served as static assets');
  }
  for (const name of await readdir(target)) {
    if (assets.has(name)) continue;
    if (mode !== 'generate' || !/^(manifest|index)-[a-f0-9]{64}\.txt$/.test(name)) {
      throw new Error('Unknown mapping file '+name);
    }
    await unlink(join(target,name)); // Old generated assets only, never a source PDF or manifest.
  }
  for (const [name,text] of assets) {
    const path = join(target,name);
    if (mode === 'generate') await writeFile(path,text);
    else if (text !== await readFile(path,'utf8')) throw new Error('Build changed '+name);
  }
  console.log('Verified public worksheet assets', assets.size,mode);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run(process.argv[2]);
