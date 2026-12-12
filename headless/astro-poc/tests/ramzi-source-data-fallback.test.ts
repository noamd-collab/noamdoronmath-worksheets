import {readFirst567Activation,assertFirst567Phase} from './helpers/first567Activation';
import assert from 'node:assert/strict';
import { readFileSync,readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { it } from 'node:test';
import { parseHTML } from 'linkedom';
const root=new URL('../../../',import.meta.url),pub=new URL('../public/',import.meta.url),c:any={};c.window=c;
const reviewedManifestPins=new Map<string,string>(JSON.parse(readFileSync(new URL('headless/catalog/ramzi-additional-trust.v1.json',root),'utf8')).scopes.flatMap((s:any)=>s.batch.units.map((u:any)=>[u.pdfId,u.manifestSha256])));
for(const name of ['noam-native-visual.js','noam-authored-geometry.js','noam-authored-visual.js','noam-visual-data.js','noam-visual-plan.js','noam-source-data-visual.js'])runInNewContext(readFileSync(new URL(name,root),'utf8'),c);
const options={studentMessage:'אפשר רמז 1?',helpKind:'hint',drawCurrentStep:true,answer:'רמז שלא מוסיף נתונים.'};
function fixture(pdf:string,q:number,part:string){const manifest=JSON.parse(readFileSync(new URL('noam-ai/manifests/'+pdf+'.json',pub),'utf8'));const bytes=readFileSync(new URL(manifest.nativeExportUrl.slice(1),pub));assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.nativeExportSha256);c.input=JSON.stringify({manifest,data:JSON.parse(bytes.toString())});runInNewContext('var fixtureData=JSON.parse(input)',c);const m=c.fixtureData.manifest,data=c.fixtureData.data,e=m.exercises.find((e:any)=>e.q===q&&e.part===part);return {manifest:m,data,exercise:e,context:c.NoamNativeVisual.authoredContext(data,e,'')};}
const algebra=(q:number,p:string)=>fixture('8d3c20dc5ae444019c70ae8458e7273b',q,p),worked=(p:string)=>fixture('0560c5fa737544679a781625fd411cf5',13,p),rowTable=(p:string)=>fixture('596c40e9ffb049e8b4e53a7960a9fef1',2,p),resolve=(ctx:any,opt:any=options)=>c.NoamSourceDataVisual.resolve(ctx,opt);
it('W19 complete selected expressions use existing operation trees without calculation',()=>{
 for(const [q,p,expression] of [[17,'א','(x+3)^2'],[17,'ב','(x−3)^2'],[21,'ג','k=(x+13)(x−9)−(x+1)(x+3)']] as const){const f=algebra(q,p),scene=resolve(f.context);assert.equal(scene.kind,'typed-operations');assert.equal(scene.expression,expression);assert.equal(c.NoamAuthoredVisual.fromContext(f.context,options),null);const fig=c.NoamSourceDataVisual.render(parseHTML('<html/>').document,f.context,options);assert.ok(fig);assert.equal(fig.querySelector('math').parentElement.style.overflowX,'auto');assert.equal(fig.querySelector('math').parentElement.style.textAlign,'left');assert.match(fig.textContent,/לא חושבה תוצאה/);assert.equal(fig.querySelectorAll('script,image').length,0);}
});
it('W08 erroneous worked rows remain original source, not a computed solution',()=>{
 const f=worked('ג'),scene=resolve(f.context);assert.equal(scene.kind,'typed-table');assert.deepEqual(JSON.parse(JSON.stringify(scene.table)),{head:['השורה','מה כתב איתי'],rows:[['ראשונה','3x - 6 = 60'],['שנייה','3x = 66'],['שלישית','x = 22']]});const fig=c.NoamSourceDataVisual.render(parseHTML('<html/>').document,f.context,options);assert.match(fig.textContent,/טבלת השלבים המקורית לבדיקה/);assert.match(fig.textContent,/לא נקבע אילו שורות נכונות/);assert.doesNotMatch(fig.textContent,/11x|x = 6|תשובה נכונה/);
});
it('W28 original table keeps its example and all thirteen blanks for each explicitly selected given row',()=>{
 for(const part of ['א','ב','ג']){const f=rowTable(part),scene=resolve(f.context);assert.equal(scene.kind,'typed-table');assert.equal(scene.table.rows.length,5);assert.equal(scene.table.rows.flat().filter((x:string)=>x==='?').length,13);assert.deepEqual(JSON.parse(JSON.stringify(scene.table.rows[0])),['\\f{(+68)}{(-4)}','שלילי - הסימנים שונים','17','-17']);assert.equal(scene.table.rows[3][0],'\\f{(-95)}{(-5)}');assert.deepEqual(JSON.parse(JSON.stringify(scene.table.rows[3].slice(1))),['?','?','?']);const fig=c.NoamSourceDataVisual.render(parseHTML('<html/>').document,f.context,options);assert.match(fig.textContent,/השורה הראשונה נשמרה כדוגמה המקורית/);assert.doesNotMatch(fig.textContent,/(?<![0-9])19(?![0-9])/);assert.equal(resolve(f.context,{...options,drawCurrentStep:false}),null);}
});
it('W28 keeps own-example scope excluded and gives ordinary original tables only neutral captions',()=>{
 const ctx=rowTable('ג').context;assert.equal(resolve(rowTable('ד').context),null);
 assert.equal(resolve({...ctx,partText:'מלאו את השורה הרביעית, ואז כתבו דוגמה משלכם.'}),null);
 for(const partText of ['מלאו את השורה הראשונה.','מלאו את השורה החמישית.','מלאו את השורה האחרונה.']){const changed={...ctx,partText};assert.equal(resolve(changed).kind,'typed-table');const fig=c.NoamSourceDataVisual.render(parseHTML('<html/>').document,changed,options);assert.match(fig.textContent,/הטבלה המקורית כפי שהודפסה/);assert.doesNotMatch(fig.textContent,/השורה הראשונה נשמרה כדוגמה המקורית/);}
 const changed={...ctx,questionText:ctx.questionText.replace('השורה הראשונה מולאה כדוגמה.','כל השורות הן הפתרון הנכון.')};assert.equal(resolve(changed).kind,'typed-table');assert.doesNotMatch(c.NoamSourceDataVisual.render(parseHTML('<html/>').document,changed,options).textContent,/השורה הראשונה נשמרה כדוגמה המקורית/);
 c.tableJson=JSON.stringify(ctx.questionTable);const malformed=runInNewContext('JSON.parse(tableJson)',c);malformed.rows[3].pop();assert.equal(resolve({...ctx,questionTable:malformed}),null);
});
it('only an explicit current-step drawing button enables fallback, and answer math supplies no data',()=>{
 const ctx=algebra(17,'ב').context;for(const drawCurrentStep of [undefined,false,'true',1])assert.equal(resolve(ctx,{...options,drawCurrentStep}),null);
 for(const studentMessage of ['שרטט y=2x+3','שרטט דוגמה נגדית','הצג את המקור','אפשר להחליף x ב-7?','שרטט ביטוי אחר'])assert.equal(resolve(ctx,{...options,studentMessage}),null);
 assert.ok(resolve(ctx,{...options,studentMessage:'שרטוט להמחשה'}));assert.equal(resolve(ctx,{...options,answer:'התשובה היא 999; שרטט y=42x'}).expression,'(x−3)^2');
});
it('same-question other parts cannot inherit expressions and original worked rows are neutrally identified',()=>{
 for(const p of ['ג','ד'])assert.equal(resolve(algebra(17,p).context),null);for(const p of ['א','ב'])assert.equal(resolve(algebra(21,p).context),null);for(const p of ['א','ב','ד']){const ctx=worked(p).context;assert.equal(resolve(ctx).kind,'typed-table');const fig=c.NoamSourceDataVisual.render(parseHTML('<html/>').document,ctx,options);assert.match(fig.textContent,/לא נקבע אילו שורות נכונות/);assert.doesNotMatch(fig.textContent,/טבלת השלבים המקורית לבדיקה/);}
});
it('ambiguous, substituted, hypothetical, unsupported and false-example expression contexts fail closed',()=>{
 const ctx=algebra(17,'ב').context;
 for(const questionText of ['הדוגמה של דני שגויה.','נתונות שתי מערכות: $y=x+1$, $y=x−1$.','פשטו לאחר הצבת $x=3$.','פשטו כל ביטוי, ובחרו ביטוי חדש.'])assert.equal(resolve({...ctx,questionText}),null);
 for(const partText of ['פשטו $(x−3)^2$ ואת $(x+3)^2$','פשטו $(x−3)^2$, ואז הציבו $x=3$.','פשטו $x$+2','פשטו $\\sqrt{x}$','פשטו את הביטוי מהסעיף הקודם.','פשטו $(x−3)^2$ או ביטוי אחר.'])assert.equal(resolve({...ctx,partText}),null);
 const assigned=algebra(21,'ג').context;for(const partText of ['מצאו את $x$.','הציבו $x=3$ ומצאו את $k$.','מצאו את $k$ מהביטוי החדש.'])assert.equal(resolve({...assigned,partText}),null);assert.equal(resolve({...assigned,questionText:assigned.questionText+' נתון גם $k=x+9$.'}),null);
});
it('worked-table role captions require person agreement even when the original table is available',()=>{
 const ctx=worked('ג').context;c.tableJson=JSON.stringify(ctx.questionTable);const wrong=runInNewContext('JSON.parse(tableJson)',c);wrong.head[1]='מה כתבה נועה';
 for(const changed of [{...ctx,partText:ctx.partText.replace('איתי','נועה')},{...ctx,questionText:ctx.questionText.replace('איתי','נועה')},{...ctx,questionTable:wrong},{...ctx,partText:'פשטו $3x−6=60$'},{...ctx,partTable:ctx.questionTable}]){assert.equal(resolve(changed).kind,'typed-table');const fig=c.NoamSourceDataVisual.render(parseHTML('<html/>').document,changed,options);assert.match(fig.textContent,/כפי שהודפסה/);assert.match(fig.textContent,/לא נקבע אילו שורות נכונות/);assert.doesNotMatch(fig.textContent,/טבלת השלבים המקורית לבדיקה/);}
});
it('source figure/group prerequisites and render revalidation reject supplied scenes',()=>{
 const ctx=algebra(17,'ב').context;for(const extra of [{hasFigure:true},{hasFigure:undefined},{sourcePanels:[]},{sourcePanels:null}])assert.equal(resolve({...ctx,...extra}),null);assert.equal(c.NoamSourceDataVisual.render(parseHTML('<html/>').document,{kind:'typed-operations',expression:'x=999'},options),null);
});
for(const name of ['worksheet-viewer-noam.html','headless/astro-poc/public/worksheet-viewer-noam.html'])it(name+': actual prepare/render restores identity-bound source data with explicit intent',async()=>{
 const html=readFileSync(new URL(name,root),'utf8'),fn=(n:string)=>{const i=html.indexOf('function '+n+'(');return html.slice(i,html.indexOf('\nfunction ',i+1));};const {document}=parseHTML('<html/>'),f=algebra(17,'ב');let identity='sha-exact',cache:any={data:f.data,svgText:''},refresh=0;
 const s:any={...c,document,manifest:f.manifest,selectedExercise:f.exercise,WeakSet,Promise,noamSourcePanelModuleMissing:()=>false,noamSourcePanelReviewed:()=>false,noamSourceVisualIdentity:()=>identity,noamLoadSourceVisual:async()=>{cache={data:f.data,svgText:''};return cache;},noamCachedSourceVisual:()=>cache,renderNoamChat:()=>refresh++};s.window=s;runInNewContext(['noamSourceVisualOptions','noamSourcePresentation','noamPrepareSourceVisual','noamRenderSourceVisual'].map(fn).join('\n'),s);
 const visual=await s.noamPrepareSourceVisual(f.exercise,options);assert.equal(visual.presentation,'typed-operations');assert.equal(visual.options.drawCurrentStep,true);assert.ok(s.noamRenderSourceVisual(JSON.parse(JSON.stringify(visual))));const saved=JSON.parse(JSON.stringify(visual));cache=null;assert.equal(s.noamRenderSourceVisual(saved),null);await Promise.resolve();assert.equal(refresh,1);assert.ok(s.noamRenderSourceVisual(saved));identity='another-source';assert.equal(s.noamRenderSourceVisual(saved),null);identity='sha-exact';saved.options.drawCurrentStep=false;assert.equal(s.noamRenderSourceVisual(saved),null);
 const t=worked('ג'),table=s.noamSourcePresentation({data:t.data,svgText:''},t.exercise,options);assert.equal(table.kind,'source-context');assert.match(table.figure.textContent,/טבלת השלבים המקורית/);const row=rowTable('ג'),rowView=s.noamSourcePresentation({data:row.data,svgText:''},row.exercise,options);assert.equal(rowView.kind,'source-context');assert.match(rowView.figure.textContent,/השורה הראשונה נשמרה כדוגמה המקורית/);assert.equal(s.noamSourcePresentation({data:f.data,svgText:''},f.exercise,{...options,drawCurrentStep:false}),null);s.NoamSourceDataVisual=undefined;assert.equal(s.noamSourcePresentation({data:f.data,svgText:''},f.exercise,options),null);
});
it('whole corpus covers 421 canonical, 12 measured and 42 receipt-backed sources',()=>{
 const phase=readFirst567Activation();
 const measuredPaths=new Set(['G7-T86','G8-T84','G8-T87','G9-T85'].flatMap(prefix=>['a','b','c'].map(level=>`/noam-ai/native/${prefix}/${level}/noam-ai.json`)));
 // An explicit scoped inventory, never a blanket exclusion of inactive manifests.
 const passiveEditions=[['G7-T61','ms-20261115-grw-01-r1'],['G7-T87','ms-20261115-alg-01-r1'],
  ['G7-T88','ms-20261115-frq-01-r1'],['G7-T89','ms-20261115-prb-01-r1'],['G7-T90','ms-20261115-eqn-01-r1'],
  ['G7-T91','ms-20261115-sgn-01-r1'],['G9-T70','ms-20261115-ext-01-r1'],['G9-T71','ms-20261115-sml-01-r1'],
  ['G9-T72','ms-20261115-afr-01-r1'],['G9-T87','ms-20261115-fac-01-r1'],['G9-T88','ms-20261113-par-02-r1'],
  ['G9-T89','ms-20261113-par-03-r1'],['G9-T90','ms-20261113-par-04-r1'],['G9-T93','ms-20261115-rat-01-r1']];
 const passivePaths=new Map(passiveEditions.flatMap(([prefix,editionId])=>['a','b','c'].map(level=>
  [`/noam-ai/native/${prefix}/${level}/noam-ai.json`,{prefix,editionId}] as const)));
 const legacy={manifests:0,parts:0,affected:[] as string[],kinds:{} as Record<string,number>},measured={manifests:0,parts:0,affected:[] as string[],kinds:{} as Record<string,number>},passive={manifests:0,parts:0,affected:[] as string[],kinds:{} as Record<string,number>},seen:string[]=[],passiveSeen:string[]=[],passivePins:string[]=[];
 const revision={manifests:0,parts:0,affected:[] as string[],kinds:{} as Record<string,number>};
 for(const file of readdirSync(new URL('noam-ai/manifests/',pub))){
   const manifestBytes=readFileSync(new URL('noam-ai/manifests/'+file,pub));
   const m=JSON.parse(manifestBytes.toString());if(!m.nativeExportUrl||m.questionPagesIdenticalTo)continue;
   const isRevision=/\/revisions\//.test(m.nativeExportUrl),isMeasured=measuredPaths.has(m.nativeExportUrl),binding=passivePaths.get(m.nativeExportUrl),group=isRevision?revision:isMeasured?measured:binding?passive:legacy;
   if(isMeasured){seen.push(m.nativeExportUrl);assertFirst567Phase(m,readFileSync(new URL('noam-ai/manifests/'+file,pub)),phase);assert.equal(m.geometryContract,'measured-v1');}
   if(binding){
    // The receipt-backed activation publishes each staged source with exactly three
    // flags flipped. Retained PAR sources set nativeExportPublished false; newly
    // measured sources omitted it. The staged pins below remain the #499 values.
    assert.equal(m.publishable,true);assert.equal(m.reviewRequired,false);assert.equal(m.nativeExportPublished,true);
    assert.equal(createHash('sha256').update(manifestBytes).digest('hex'),reviewedManifestPins.get(m.pdfHash),'trusted final manifest bytes');
    const staged={...m,publishable:false,reviewRequired:true};
    if(['G9-T88','G9-T89','G9-T90'].includes(binding.prefix))staged.nativeExportPublished=false;else delete staged.nativeExportPublished;
    assert.equal(m.geometryContract,'measured-v1');assert.equal(m.prefix,binding.prefix);assert.equal(m.editionId,binding.editionId);
    assert.equal(file,m.pdfHash+'.json');passiveSeen.push(m.nativeExportUrl);
    passivePins.push(file+':'+createHash('sha256').update(JSON.stringify(staged,null,2)+'\n').digest('hex')+':'+m.nativeExportSha256);
   }
   group.manifests++;const bytes=readFileSync(new URL(m.nativeExportUrl.slice(1),pub));assert.equal(createHash('sha256').update(bytes).digest('hex'),m.nativeExportSha256,file);
   c.raw=bytes.toString();const d=runInNewContext('JSON.parse(raw)',c);
   // Exercise the source-only resolver for every manifest, including staged assets;
   // a renderable source table alone does NOT authorize an edition; receipts do.
   for(const e of m.exercises){group.parts++;if(e.nativeFigureId)continue;const ctx=c.NoamNativeVisual.authoredContext(d,e,'');const scene=ctx&&resolve(ctx);if(scene){group.affected.push(e.id);group.kinds[scene.kind]=(group.kinds[scene.kind]||0)+1;}}
 }
 // The 412 registry sources now include split parts and the G7-T14 rewrite.
 // Nine previously PDF-only sheets contribute another 467 typed parts.
 assert.equal(legacy.manifests,421);assert.equal(legacy.parts,31480);assert.deepEqual(legacy.kinds,{'typed-table':3645,'typed-operations':454});
 for(const id of ['G7-T04-B-Q02א','G7-T04-B-Q02ב','G7-T04-B-Q02ג','G7-T36-B-Q13ג','G9-T02-B-Q17א','G9-T02-B-Q17ב','G9-T02-B-Q21ג','G9-T41-A-Q02א','G9-T42-A-Q01א','G9-T43-E-Q08א','G9-T45-A-Q01א'])assert.ok(legacy.affected.includes(id),id);
 assert.equal(createHash('sha256').update(legacy.affected.sort().join('\n')).digest('hex'),'a67a2d60d9d257d12cbb1d0f47b66a23ea7631123edeba00b3afd3d0b7e27149');
 assert.deepEqual(seen.sort(),[...measuredPaths].sort());assert.equal(measured.manifests,12);assert.equal(measured.parts,567);assert.deepEqual(measured.kinds,{'typed-table':37});
 // These eight printed tables produce37 selected-item source views; no new operation scene.
 const tableParts=[['G7-T86-A-Q08','אבגד'],['G7-T86-B-Q05','אבגדהו'],['G7-T86-E-Q09','אבגדה'],['G8-T84-A-Q10','אבגד'],['G8-T84-B-Q02','אבגד'],['G8-T84-E-Q02','אבגד'],['G8-T84-E-Q06','אבגדהו'],['G9-T85-E-Q06','אבגד']];
 assert.deepEqual(measured.affected.sort(),tableParts.flatMap(([question,parts])=>[...parts].map(part=>question+part)).sort());
 assert.equal(legacy.manifests+measured.manifests,433);assert.equal(legacy.parts+measured.parts,32047);
 assert.equal(revision.manifests,1);assert.equal(revision.parts,80);assert.deepEqual(revision.kinds,{'typed-table':8});
 assert.deepEqual(passiveSeen.sort(),[...passivePaths.keys()].sort());assert.equal(passive.manifests,42);assert.equal(passive.parts,1066);
 assert.equal(createHash('sha256').update(passivePins.sort().join('\n')).digest('hex'),'7d754c932071385aae894029f5c9a7239821e03bb4bbe5f5e4dcb6f05d71bcf8');
 assert.equal(legacy.manifests+measured.manifests+passive.manifests,475);assert.equal(legacy.parts+measured.parts+passive.parts,33113);
 assert.equal(readFileSync(new URL('noam-source-data-visual.js',root),'utf8'),readFileSync(new URL('noam-source-data-visual.js',pub),'utf8'));
});
