'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
function functions(source,catalog){
 const start=source.indexOf(' function openPdf(item){'),end=source.indexOf(' function controls(item)',start);
 assert(start>=0&&end>start,'actual local functions must exist');
 return vm.runInNewContext(source.slice(start,end)+';({openPdf,viewerLearningItem:typeof viewerLearningItem===\'function\'?viewerLearningItem:null})',
  {catalog,URL,location:{href:'https://www.noamdoronmath.co.il/learning.html'}});
}
const corrections=JSON.parse(fs.readFileSync(path.join(root,'headless/astro-poc/src/data/worksheet-pdf-corrections.json'),'utf8'));

test('only the corrected direct PDFs take a new route in the Headless learning catalog', () => {
 const env={window:{}};
 vm.runInNewContext(fs.readFileSync(path.join(root,'noam-learning-catalog.js'),'utf8'),env);
 const rows=env.window.NOAM_LEARNING_CATALOG;
 const standalone=functions(fs.readFileSync(path.join(root,'noam-learning.js'),'utf8'),rows);
 const headless=functions(fs.readFileSync(path.join(root,'headless/astro-poc/public/noam-learning.js'),'utf8'),rows);
 const seen=new Set();
 for (const row of rows) {
  const source=standalone.openPdf(row);
  if (Object.hasOwn(corrections,row.pdf)) {
   assert.equal(source,'https://www.noamdoronmath.co.il/_files/ugd/d8e7ad_'+row.pdf+'.pdf',row.id);
   assert.equal(headless.openPdf(row),'/worksheet-pdfs/corrections/'+row.pdf+'.pdf',row.id);
   seen.add(row.pdf);
  } else {
   assert.equal(headless.openPdf(row),source.replace('https://www.noamdoronmath.co.il/_files/ugd/d8e7ad_','https://static.wixstatic.com/ugd/d8e7ad_'),row.id);
  }
 }
 assert.deepEqual([...seen].sort(),Object.keys(corrections).sort());
});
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
  assert.equal(existingReviews.length, 31);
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
  const restored = new Set(['g9-t21-a','g9-t21-b','g9-t21-c']);
  const priorCatalog = current.filter(row => !restored.has(row.id));
  // 3ab71620 replaced only the grade 8 scale excellence PDF, including its link from the two sibling levels.
  const scaleRow = rows.find(row => row.id === 'g8-t5-c');
  assert.equal(scaleRow?.pdf, 'e7b11e96954b4935951214f8a9035814');
  const expectedRows = rows.map(row => row === scaleRow ? { ...row, pdf: '6009d89d81484f1aac92da7febec2905' } : row);
  const activeRows = priorCatalog.slice(0, rows.length);
  assert.equal(JSON.stringify(activeRows), JSON.stringify(expectedRows), 'all other pre-activation catalog data and ordering stay exact');
  const extras=priorCatalog.slice(rows.length);assert([0,12,54].includes(extras.length));
  if(extras.length){const approved=new Set(['ms-20261113-trn-r1','ms-20261113-cyl-r1','ms-20261113-con-r1','ms-20261113-par-r1']);assert(extras.slice(0,12).every(r=>approved.has(r.editionId)));assert.equal(new Set(extras.map(r=>r.id)).size,extras.length);
   // The receipt-backed additional activation appends only its trusted reviewed scopes.
   const reviewed=new Set(JSON.parse(fs.readFileSync(path.join(root,'headless/catalog/ramzi-additional-trust.v1.json'),'utf8')).scopes.map(s=>s.scopeId));assert(extras.slice(12).every(r=>reviewed.has(r.editionId)));}
  const before=cp.execFileSync('git',['show','36910380:'+rel],{cwd:root,encoding:'utf8'});
  const reference = functions(before, expectedRows);
  const active = functions(source, current);
  for (const [index, row] of activeRows.entries()) {
   const expected = expectedRows[index];
   const href = rel.startsWith('headless/') && Object.hasOwn(corrections, expected.pdf)
    ? '/worksheet-pdfs/corrections/' + expected.pdf + '.pdf'
    : reference.openPdf(expected);
   assert.equal(active.openPdf(row), href, row.id);
  }
 });
}
test('unknown learning ID cannot write guest or account progress',async()=>{
 const Core=require('../noam-learning-core.js');let writes=0;
 const engine=Core.create({catalog:fixture(),storage:{getItem:()=>null,setItem:()=>{writes++;},removeItem:()=>{writes++;}},client:{from:()=>{writes++;throw Error('unexpected DB access');}}});
 await assert.rejects(engine.change('g9-t7-a-e-unknown','started'),/INVALID_PROGRESS/);assert.equal(writes,0);
});

test('viewer and learning entry points refresh catalog, boot and client as one cache generation',()=>{
 const versions=[];
 for(const rel of ['worksheet-viewer-noam.html','headless/astro-poc/public/worksheet-viewer-noam.html','learning.html','headless/astro-poc/public/learning.html']){
  const text=fs.readFileSync(path.join(root,rel),'utf8');
  for(const stem of ['noam-learning-catalog.js','noam-learning-boot.js']){
   const matches=[...text.matchAll(/<script[^>]+src=["']([^"']+)["'][^>]*>/g)].map(m=>m[1]).filter(src=>src.startsWith(stem+'?v='));
   assert.equal(matches.length,1,rel+' '+stem);versions.push(matches[0].split('?v=')[1]);
  }
 }
 for(const rel of ['noam-learning-boot.js','headless/astro-poc/public/noam-learning-boot.js']){
  const text=fs.readFileSync(path.join(root,rel),'utf8'),matches=[...text.matchAll(/noam-learning\.js\?v=([A-Za-z0-9._-]+)/g)];
  assert.equal(matches.length,1,rel);versions.push(matches[0][1]);
 }
 assert.deepEqual([...new Set(versions)],['20261129-worksheet-pdf-corrections-3']);
});
