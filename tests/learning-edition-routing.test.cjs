'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
function functions(source,catalog){
 const start=source.indexOf(' function openPdf(item){'),end=source.indexOf(' function controls(item)',start);
 assert(start>=0&&end>start,'actual local functions must exist');
 return vm.runInNewContext(source.slice(start,end)+';({openPdf,viewerLearningItem:typeof viewerLearningItem===\'function\'?viewerLearningItem:null})',
  {catalog,URL,location:{href:'https://www.noamdoronmath.co.il/learning.html'}});
}
function fixture(){return [undefined,'edition-one','edition-two'].flatMap(editionId=>['a','b','c'].map(l=>({id:`g9-t7-${l}${editionId?'-e-'+editionId:''}`,g:9,t:7,parent:7,title:'מקבילית',label:l,l,viewerLevel:l,pdf:(editionId||'legacy')+'-'+l,x:editionId==='edition-one'?'G9-T85':editionId==='edition-two'?'G9-T88':'G9-T17',...(editionId?{editionId}:{})})));}
for(const rel of ['noam-learning.js','headless/astro-poc/public/noam-learning.js']){
 const source=fs.readFileSync(path.join(root,rel),'utf8');
 test(rel+': new edition carries its exact identity and only its own siblings',()=>{
  const rows=fixture(),f=functions(source,rows);
  for(const row of rows.filter(r=>r.editionId)){
   const q=new URL(f.openPdf(row)).searchParams;
   assert.equal(q.get('edition'),row.editionId);assert.equal(q.get('x'),row.x);
   for(const l of ['a','b','c'])assert.equal(q.get('p'+l),row.editionId+'-'+l);
   assert.equal(f.viewerLearningItem(q).id,row.id);
  }
 });
 test(rel+': missing/empty/wrong edition and swapped PDF/prefix/level/grade cannot select new progress',()=>{
  const rows=fixture(),f=functions(source,rows),row=rows.find(r=>r.editionId==='edition-one'&&r.l==='a');
  const q=new URL(f.openPdf(row)).searchParams;
  for(const [key,value]of [['edition',null],['edition',''],['edition','legacy'],['edition','edition-two'],['edition','unknown'],['x','G9-T17'],['pdf','legacy-a'],['lv','b'],['g','8']]){
   const bad=new URLSearchParams(q);if(value===null)bad.delete(key);else bad.set(key,value);
   assert.equal(f.viewerLearningItem(bad),undefined,key+'='+value);
  }
 });
 test(rel+': legacy selection and siblings stay legacy even with two active additions',()=>{
  const rows=fixture(),f=functions(source,rows);
  for(const row of rows.filter(r=>!r.editionId)){
   const q=new URL(f.openPdf(row)).searchParams;assert.equal(q.has('edition'),false);
   for(const l of ['a','b','c'])assert.equal(q.get('p'+l),'legacy-'+l);
   assert.equal(f.viewerLearningItem(q).id,row.id);
   q.set('edition','legacy');assert.equal(f.viewerLearningItem(q).id,row.id);
   q.set('edition','edition-one');assert.equal(f.viewerLearningItem(q),undefined);
  }
 });
 test(rel+': repeated grade-7 PDFs use grade-9 progress when opened from the grade-9 review', () => {
  const env = {window: {}};
  vm.runInNewContext(fs.readFileSync(path.join(root, 'noam-learning-catalog.js'), 'utf8'), env);
  const rows = env.window.NOAM_LEARNING_CATALOG;
  const viewer = functions(source, rows);
  assert.deepEqual(Array.from(rows.filter(row => row.trackPlacementProgress === true), row => row.id), ['g9-t21-a', 'g9-t21-b', 'g9-t21-c']);
  for (const level of ['a', 'b', 'c']) {
   const current = rows.find(row => row.id === `g7-t15-${level}`);
   const review = rows.find(row => row.id === `g9-t21-${level}`);
   assert.ok(current && review);
   assert.equal(review.pdf, current.pdf);
   const query = new URL(viewer.openPdf(review)).searchParams;
   assert.equal(query.get('g'), '7');
   assert.equal(query.get('x'), 'G7-T15');
   assert.equal(query.get('topic'), '21');
   assert.equal(query.get('lv'), level);
   assert.equal(viewer.viewerLearningItem(query)?.id, review.id);
   for (const [param, unrelated] of [['x', 'G9-T14'], ['topic', '23'], ['pdf', 'unknown']]) {
    const invalid = new URLSearchParams(query);
    invalid.set(param, unrelated);
    assert.notEqual(viewer.viewerLearningItem(invalid)?.id, review.id);
   }
   assert.equal(viewer.viewerLearningItem(new URL(viewer.openPdf(current)).searchParams)?.id, current.id);
   query.delete('topic');
   assert.equal(viewer.viewerLearningItem(query)?.id, current.id);
  }
  const existingReviews = rows.filter(row => row.sourceGrade && !row.trackPlacementProgress);
  // Retired junior copies were removed from the learning catalog. The grade-9 placement rows above stay.
  assert.equal(existingReviews.length, 0);
  for (const row of existingReviews) {
   const original = rows.find(item => item.g === row.sourceGrade && item.x === row.sourcePrefix && item.pdf === row.pdf && item.l === row.l);
   assert.ok(original, row.id);
   assert.equal(viewer.viewerLearningItem(new URL(viewer.openPdf(row)).searchParams)?.id, original.id, row.id);
  }
 });
 test(rel+': every existing learning row preserves its baseline open URL',()=>{
  const script=fs.readFileSync(path.join(root,'noam-learning-catalog.js'),'utf8');const env={window:{}};vm.runInNewContext(script,env);const current=env.window.NOAM_LEARNING_CATALOG;
  const baselineEnv={window:{}};vm.runInNewContext(cp.execFileSync('git',['show','36910380:noam-learning-catalog.js'],{cwd:root,encoding:'utf8'}),baselineEnv);
  const rows=baselineEnv.window.NOAM_LEARNING_CATALOG;
  assert.equal(rows.length,967);assert.equal(new Set(rows.map(r=>r.id)).size,967);
  const catalogText=fs.readFileSync(path.join(root,'headless/astro-poc/src/data/catalog.v1.json'),'utf8').toLowerCase();
  const byId=new Map(current.map(row=>[row.id,row]));
  for(const row of rows){
   const now=byId.get(row.id);
   const pdf=String(row.pdf||'').toLowerCase();
   if(!catalogText.includes(pdf)){assert.equal(now,undefined,row.id);continue;}
   assert.ok(now,row.id);assert.equal(now.pdf,row.pdf,row.id);
  }
  const restored = new Set(['g9-t21-a','g9-t21-b','g9-t21-c']);
  const priorCatalog = current.filter(row => !restored.has(row.id));
  const extras=priorCatalog.filter(row=>!rows.some(old=>old.id===row.id));assert([0,12,54].includes(extras.length));
  if(extras.length){const approved=new Set(['ms-20261113-trn-r1','ms-20261113-cyl-r1','ms-20261113-con-r1','ms-20261113-par-r1']);assert(extras.slice(0,12).every(r=>approved.has(r.editionId)));assert.equal(new Set(extras.map(r=>r.id)).size,extras.length);
   // The receipt-backed additional activation appends only its trusted reviewed scopes.
   const reviewed=new Set(JSON.parse(fs.readFileSync(path.join(root,'headless/catalog/ramzi-additional-trust.v1.json'),'utf8')).scopes.map(s=>s.scopeId));assert(extras.slice(12).every(r=>reviewed.has(r.editionId)));}
  const before=cp.execFileSync('git',['show','36910380:'+rel],{cwd:root,encoding:'utf8'});
  const old=functions(before,rows),now=functions(source,current);
  for(const row of rows){if(!byId.has(row.id))continue;assert.equal(now.openPdf(row),old.openPdf(row),row.id);}
 });
}
test('unknown learning ID cannot write guest or account progress',async()=>{
 const Core=require('../noam-learning-core.js');let writes=0;
 const engine=Core.create({catalog:fixture(),storage:{getItem:()=>null,setItem:()=>{writes++;},removeItem:()=>{writes++;}},client:{from:()=>{writes++;throw Error('unexpected DB access');}}});
 await assert.rejects(engine.change('g9-t7-a-e-unknown','started'),/INVALID_PROGRESS/);assert.equal(writes,0);
});

test('viewer and learning pages use the matching client for each deployment and retain the catalog release', () => {
 const catalogVersion = '20261114-edition-learning1';
 for (const [directory, clientVersion] of [['', catalogVersion], ['headless/astro-poc/public', '20261204-site-account-1']]) {
  for (const page of ['worksheet-viewer-noam.html', 'learning.html']) {
   const filename = path.join(root, directory, page);
   const html = fs.readFileSync(filename, 'utf8');
   const scripts = [...html.matchAll(/<script[^>]+src=["']([^"']+)["'][^>]*>/g)].map(match => match[1]);
   for (const [asset, version] of [['noam-learning-catalog.js', catalogVersion], ['noam-learning-boot.js', clientVersion]]) {
    assert.deepEqual(scripts.filter(src => src.split('?')[0] === asset), [asset+'?v='+version], filename+' '+asset);
   }
  }
  const boot = fs.readFileSync(path.join(root, directory, 'noam-learning-boot.js'), 'utf8');
  const clients = [...boot.matchAll(/['"](noam-learning\.js(?:\?[^'"]*)?)['"]/g)].map(match => match[1]);
  assert.deepEqual(clients, ['noam-learning.js?v='+clientVersion], directory+' learning client');
 }
});
