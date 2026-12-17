import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test, type TestContext } from 'node:test';
import { parseHTML } from 'linkedom';
import indexes from '../src/data/ramzi-index-digests.json';
import registry from '../src/data/partial-worksheet-hints.v1.json';
import sections from '../src/data/ramzi-section-index.v1.json';
import { fetchPartialHintIndex, fetchVerifiedRows, type PartialHintIndex } from '../src/lib/partialWorksheetHints';
import { worksheetAssets } from '../scripts/build-ramzi-data.mjs';
import { fetchSectionIndex } from '../src/lib/partialRamziSource';
import { ramziIndexPath } from '../src/lib/ramziStaticData';
import { openPartialReader } from '../src/scripts/partialWorksheetReader';

const hash = (text: string) => createHash('sha256').update(text).digest('hex');
const strings = ['איזו פעולה מתאימה כאן?', 'מה יש בצד השני?', 'בדקו את התוצאה.'];
const pdf = 'offline PDF for the public hint reader';
const pdfId = '0'.repeat(31)+'3';
const index: PartialHintIndex = {
  version:1, title:'דף בדיקה', level:'a', levelCode:'A', editionId:'ms-test-429',
  pdfId, nativePrefix:'G7-T101', pdfSha256:hash(pdf), canonicalSourceSha256:hash('source'),
  items:['א','ב'].map((part,i) => ({
    exerciseId:'G7-T101-A-Q01'+part, q:1, part, canonicalItemId:'test-429-'+i,
    canonicalQuestionSha256:hash('question'), sourceExerciseSha256:hash('task'+i),
    pin:{page:1,x:.9,y:.2+.25*i}, hintSha256:strings.map(hash) as [string,string,string],
  })),
};
const rows = index.items.map(item => ({
  edition_id:index.editionId, exercise_id:item.exerciseId, source_pdf_hash:pdfId,
  source_pdf_sha256:index.pdfSha256, canonical_source_sha256:index.canonicalSourceSha256,
  canonical_question_sha256:item.canonicalQuestionSha256, canonical_item_id:item.canonicalItemId,
  source_exercise_sha256:item.sourceExerciseSha256, hint_1:strings[0], hint_2:strings[1], hint_3:strings[2], status:'verified',
}));
const config = {url:'https://unit-test.supabase.co',key:'test-publishable'};

function skipBackoff(t: TestContext) {
  t.mock.method(globalThis,'setTimeout',(fn: () => void) => { queueMicrotask(fn); return 1; });
}

test('every approved partial map is pinned, including printed coordinates and each hint digest', async t => {
  assert.deepEqual(Object.keys(indexes).sort(), Object.keys(registry).sort());
  const assets = await worksheetAssets();
  const calls: string[] = [];
  let tamper = '';
  const first = Object.keys(registry)[0];
  t.mock.method(globalThis,'fetch',async (url: string) => {
    assert.match(url,/^\/_astro\/ramzi-data\/index-[0-9a-f]{64}\.txt$/);
    calls.push(url);
    const packed = JSON.parse(assets.get(url.split('/').pop()!)!);
    if (tamper === 'index') packed[first].index.items[0].hintSha256[0] = hash('unapproved');
    if (tamper === 'questions') packed[first].questions += ' ';
    return Response.json(packed);
  });
  for (const [id,binding] of Object.entries(registry)) {
    const [approved,questions] = await Promise.all([fetchPartialHintIndex(id),fetchSectionIndex(id)]);
    assert.equal(approved?.items.length,binding.items,id);
    assert.equal(questions?.pdfId,id);
    assert.equal(questions?.pdfSha256,binding.pdfSha256);
    assert.equal(calls.pop(),await ramziIndexPath(id));
    assert.equal(calls.length,0,'one shared GET per page');
  }
  tamper = 'index';
  assert.equal(await fetchPartialHintIndex(first),null);
  tamper = 'questions';
  const [approved,rejected] = await Promise.all([fetchPartialHintIndex(first),fetchSectionIndex(first)]);
  assert.ok(approved);
  assert.equal(rejected,null);
});

test('a partial live response keeps only its verified rows and a retry never posts to a model', async t => {
  skipBackoff(t);
  const calls: string[] = [];
  t.mock.method(globalThis,'fetch',async (url: URL, init: RequestInit) => {
    calls.push((init.method ?? 'GET')+' '+url.pathname);
    if (calls.length === 1) return new Response(null,{status:429,headers:{'Retry-After':'0'}});
    return Response.json([rows[0],{...rows[1],hint_2:'changed'}]);
  });
  const waits: number[] = [];
  const verified = await fetchVerifiedRows(index,config,ms=>waits.push(ms));
  assert.deepEqual([...verified],[[rows[0].exercise_id,strings]]);
  assert.deepEqual(calls,Array(2).fill('GET /rest/v1/noam_worksheet_edition_hints'));
  assert.equal(waits.filter(ms => ms>0).length,1);
});

test('429 cache recovery revalidates complete triples against the edition and rejects changed hints', async t => {
  skipBackoff(t);
  const saved = new Map<string,string>();
  const descriptor = Object.getOwnPropertyDescriptor(globalThis,'sessionStorage');
  Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{
    get length(){return saved.size;},
    key:(i:number)=>[...saved.keys()][i],
    getItem:(key:string)=>saved.get(key) ?? null,
    setItem:(key:string,s:string)=>saved.set(key,s),
    removeItem:(key:string)=>saved.delete(key),
  }});
  t.after(()=>{ if (descriptor) Object.defineProperty(globalThis,'sessionStorage',descriptor);
    else Reflect.deleteProperty(globalThis,'sessionStorage'); });
  let next = () => Response.json(rows);
  t.mock.method(globalThis,'fetch',async () => next());
  assert.equal((await fetchVerifiedRows(index,config)).size,2);
  assert.equal(saved.size,1);
  const [key,body]=[...saved][0];
  assert.ok(!(key+body).includes(config.key));
  next=()=>new Response(null,{status:429});
  assert.equal((await fetchVerifiedRows(index,config)).size,2,'matched cache');
  await assert.rejects(fetchVerifiedRows({...index,editionId:'ms-another'},config),{status:429});
  for (const tampered of [body.replace(strings[0],'unapproved'),body.replace('verified','revoked'),body.replace(index.pdfSha256,hash('bad'))]) {
    saved.set(key,tampered);
    await assert.rejects(fetchVerifiedRows(index,config),{status:429});
    assert.equal(saved.size,0);
  }
  saved.set(key,body);
  next=()=>Response.json(rows.slice(1));
  assert.equal((await fetchVerifiedRows(index,config)).size,1);
  assert.equal(saved.size,0,'a partial update invalidates the cached set');
});

test('an unavailable hint map keeps the worksheet open and offers retry instead of chat', async t => {
  const markup = readFileSync(new URL('../src/pages/ramzi-partial.astro',import.meta.url),'utf8');
  const { document,window } = parseHTML('<html><body>'+markup.slice(markup.indexOf('<main '),markup.indexOf('</main>')+7)+'</body></html>');
  const source = JSON.stringify({version:1, pdfId, pdfSha256:index.pdfSha256, editionId:index.editionId,
    title:index.title, grade:7, level:index.level, questions:[{q:1,stem:'שאלה',crops:[{page:1,x:.1,y:.2,w:.3,h:.2}],
      items:index.items.map(item=>({id:item.exerciseId,part:item.part,text:'סעיף',pin:item.pin}))}]});
  const binding = {pdfSha256:index.pdfSha256,editionId:index.editionId};
  Reflect.set(registry,pdfId,{...binding,items:2});
  Reflect.set(indexes,pdfId,hash(JSON.stringify(index)));
  Reflect.set(sections,pdfId,{...binding,sections:2,sha256:hash(source)});
  t.after(()=>{ for (const map of [registry,indexes,sections]) Reflect.deleteProperty(map,pdfId); });

  skipBackoff(t);
  const calls: string[] = [];
  t.mock.method(globalThis,'fetch',async (url: string, init: RequestInit) => {
    calls.push((init.method ?? 'GET')+' '+url);
    if (url.startsWith('/_astro/ramzi-data/index-')) {
      return Response.json({[pdfId]:{index:null,questions:source}});
    }
    if (url === 'https://static.wixstatic.com/ugd/d8e7ad_'+pdfId+'.pdf') return new Response(pdf);
    throw new Error('Unexpected request');
  });

  // Only layout, PDF painting and the network are stand-ins.
  Object.assign(globalThis,{ document, window, ResizeObserver:class {observe() {}}, Option:class {
    constructor(label:string,value:string) {
      const option = document.createElement('option'); option.textContent=label; option.value=value; return option;
    }
  }});
  t.after(()=>{ for (const name of ['document','window','ResizeObserver','Option']) Reflect.deleteProperty(globalThis,name); });
  for (const select of document.querySelectorAll('select')) {
    Object.defineProperty(select,'value',{value:'',writable:true});
    select.add = (option: HTMLElement) => {select.append(option);};
  }
  let reloads = 0;
  const drawable = {getViewport:()=>({width:640,height:900}),render:()=>({promise:Promise.resolve()})};
  Object.assign(window,{
    location:{href:'https://worksheet.test/ramzi-partial?pdf='+pdfId,reload:()=>{reloads++;}},
    NOAM_LEARNING_CONFIG:config,
    pdfjsLib:{GlobalWorkerOptions:{},getDocument:()=>({promise:Promise.resolve({numPages:1,getPage:async()=>drawable})})},
  });
  Object.assign(window.HTMLElement.prototype,{scrollIntoView() {}});
  Object.assign(window.HTMLCanvasElement.prototype,{getContext:()=>({}),getBoundingClientRect:()=>({width:640,height:900})});
  await openPartialReader();
  const field = (id:string) => document.getElementById(id)!;
  assert.equal(field('reader').hidden,false);
  assert.equal(field('hint-recovery').hidden,false);
  assert.equal(field('retry-hints').hidden,false);
  document.querySelector<HTMLButtonElement>('.hint-pin')!.click();
  assert.equal(field('section-hint-recovery').hidden,false);
  assert.equal(field('hint-choices').hidden,true);
  assert.equal(field('section-chat').hidden,true);
  assert.equal(reloads,0);
  field('retry-section-hints').click();
  field('retry-hints').click();
  assert.equal(reloads,1);
  assert.equal(calls.filter(url=>url.includes('/_astro/ramzi-data/index-')).length,1);
  assert.ok(calls.every(call=>call.startsWith('GET ')&&!call.includes('/rest/v1/')));
});
