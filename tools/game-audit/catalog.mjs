import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const here=path.dirname(fileURLToPath(import.meta.url));
export const catalog=JSON.parse(fs.readFileSync(path.join(here,'catalog-54.json'),'utf8'));
export const games=catalog.games;
if(!Array.isArray(games)||!games.length||new Set(games.map(g=>g.slug)).size!==games.length)throw Error('Catalog must contain unique games');
export function selectGames(input=''){
 const requested=Array.isArray(input)?input:String(input).split(/[\s,]+/).filter(Boolean);
 const unknown=requested.filter(s=>!games.some(g=>g.slug===s));
 if(unknown.length)throw Error('Unknown slugs: '+unknown.join(','));
 const selected=requested.length?requested.map(s=>games.find(g=>g.slug===s)):[...games];
 return selected.sort((a,b)=>(b.slug==='maabadat-haparabolot')-(a.slug==='maabadat-haparabolot'));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const mode=process.argv[2]||'slugs';const selected=selectGames(process.argv[3]||'');
 if(mode==='slugs')console.log(selected.map(g=>g.slug).join(' '));
 else if(mode==='engine-slugs')console.log(selected.filter(g=>g.engine==='engine').map(g=>g.slug).join(' '));
 else if(mode==='legacy-slugs')console.log(selected.filter(g=>g.engine==='legacy').map(g=>g.slug).join(' '));
 else if(mode==='json')console.log(JSON.stringify(selected));
 else if(mode==='paths')console.log(selected.map(g=>g.playPath).join('\n'));
 else if(mode==='check'){
  const missing=selected.filter(g=>!fs.existsSync(path.join(here,'flows',g.slug+'.mjs'))).map(g=>g.slug);
  console.log(JSON.stringify({count:selected.length,engine:selected.filter(g=>g.engine==='engine').length,legacy:selected.filter(g=>g.engine==='legacy').length,missingFlows:missing}));if(missing.length)process.exitCode=1;
 }else throw Error('Unknown mode');
}
