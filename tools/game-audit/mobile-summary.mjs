import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=new URL('./mobile-smoke/',import.meta.url);
const p=fileURLToPath(new URL('summary.json',root));
console.log('## Live mobile navigation and loading');
if(!fs.existsSync(p)){console.log('BLOCKED: missing live mobile evidence.');process.exit(1);}
const s=JSON.parse(fs.readFileSync(p,'utf8'));
console.log(`Menu/catalog: ${s.navigation?.status||'BLOCKED'}. Loaded: ${s.counts.loaded}/${s.counts.requested}. Zero-error PASS: ${s.counts.passed}/${s.counts.requested}.`);
console.log('\n| game | opened/loaded | errors | result |\n|---|---|---|---|');
for(const g of s.games)console.log(`| ${g.slug} | ${g.loaded?'yes':'no'} | ${g.loadErrors??'unknown'} | ${g.status} |`);
for(const slug of s.notRun||[])console.log(`| ${slug} | not run | unknown | BLOCKED |`);
console.log('\n390×844 Chromium mobile emulation; not a physical iPhone/Safari test. No local fallback.');
