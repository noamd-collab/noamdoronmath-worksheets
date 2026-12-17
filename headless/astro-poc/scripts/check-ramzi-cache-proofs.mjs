// node --import tsx scripts/check-ramzi-cache-proofs.mjs
// To refresh after reviewing an active release, append --write approved.json.
// Input: { [pdfId]: SHA256(JSON.stringify([[id, [hint1,hint2,hint3]],...])) }
// ordered by exercise ID (UTF-16), using complete, trimmed verified triplets
// read through the normal public client. Never commit the row export.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { loadCatalog } from '../src/lib/catalog/loadCatalog.ts';
import { studentFacingEditions } from '../src/lib/catalog/editions.ts';
import { partialHintCount } from '../src/lib/catalog/partialHints.ts';

const root = fileURLToPath(new URL('../',import.meta.url));
const script = join(root,'../../noam-curated-hints.js');
const mirror = join(root,'public/noam-curated-hints.js');
const indexPath = join(root,'src/data/ramzi-index-digests.json');
const read = file => readFileSync(file,'utf8');
const parsed = file => JSON.parse(read(file));
const sha = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export function activeHintPdfs() {
  const retired = parsed(join(root,'src/data/retired-junior-worksheet-redirects.json'));
  const full = new Set(), partial = new Set();
  for (const {grade,topics} of loadCatalog().grades) {
    if (grade < 7 || grade > 9) continue;
    for (const topic of topics) for (const edition of studentFacingEditions(topic,grade)) {
      for (const level of edition.levels) {
        const id = level.pdfId;
        if (!/^[a-f0-9]{32}$/.test(id) || Object.hasOwn(retired,id)) throw new Error('Not an active PDF ' + id);
        if (partialHintCount(edition,level,{grade,topic})) partial.add(id);
        else if (edition.routing.usesViewer && edition.routing.aiHintShown) full.add(id);
        else throw new Error('Unbound active worksheet ' + id);
      }
    }
  }
  return {full,partial};
}

export function checkProofs(approvedFile) {
  const current = read(script);
  if (current !== read(mirror)) throw new Error('Public hint clients differ');
  const block = current.match(/  var fullProofs=(\{\n[^;]+\n  \});/);
  if (!block) throw new Error('Missing full-reader approvals');
  const previous = JSON.parse(block[1]);
  const reviewed = approvedFile ? parsed(approvedFile) : null;
  const {full,partial} = activeHintPdfs();
  const hashIndex = (kind,id) => sha(parsed(join(root,'public/noam-ai',kind,id+'.json')));
  const pairs = [...full].sort().map(id => {
    const fingerprint = reviewed ? reviewed[id] : previous[id]?.[1];
    if (!/^[a-f0-9]{64}$/.test(fingerprint) || partial.has(id)) throw new Error('Missing exact approval for '+id);
    return '    "'+id+'":'+JSON.stringify([hashIndex('manifests',id),fingerprint]);
  });
  const updated = current.replace(block[1],'{\n'+pairs.join(',\n')+'\n  }');
  const indexes = Object.fromEntries([...partial].sort().map(id => [id,hashIndex('partial-hints',id)]));
  const partialText = JSON.stringify(indexes,null,2)+'\n';
  if (approvedFile) {
    if (current !== updated) for (const name of [script,mirror]) writeFileSync(name,updated);
    if (read(indexPath) !== partialText) writeFileSync(indexPath,partialText);
  } else if (current !== updated || read(indexPath) !== partialText) {
    throw new Error('Active worksheet index changed. Review the current Supabase bindings before refreshing cache proofs.');
  }
  return { full:full.size, partial:partial.size };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 2 && (process.argv.length !== 4 || process.argv[2] !== '--write')) {
    throw new Error('Expected no arguments or --write approved.json');
  }
  console.log(checkProofs(process.argv[3]));
}
