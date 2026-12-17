import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test, type TestContext } from 'node:test';
import { setImmediate as nextTask } from 'node:timers/promises';
import { parseHTML } from 'linkedom';
import hints from '../src/data/partial-worksheet-hints.v1.json';
import indexes from '../src/data/ramzi-index-digests.json';
import sources from '../src/data/ramzi-section-index.v1.json';
import { openPartialReader } from '../src/scripts/partialWorksheetReader';

const pdf = 'two-page reader fixture';
const pdfId = '0'.repeat(30)+'81';
const pdfUrl = 'https://static.wixstatic.com/ugd/d8e7ad_'+pdfId+'.pdf';
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const binding = {editionId:'ms-reader-1',pdfSha256:hash(pdf)};
const exerciseId = 'G8-T154-A-Q01א';
const texts = ['מה נתון?', 'מה צריך למצוא?', 'בדקו את הפתרון.'];
const pin = {page:2,x:.9,y:.2};
const item = {exerciseId,q:1,part:'א',pin,canonicalItemId:'test-1',canonicalQuestionSha256:hash('q'),
  sourceExerciseSha256:hash('task'),hintSha256:texts.map(hash)};
const meta = {...binding,version:1,pdfId,level:'a',title:'דף בדיקה'};
const index = {...meta,levelCode:'A',nativePrefix:'G8-T154',canonicalSourceSha256:hash('source'),items:[item]};
const questions = JSON.stringify({...meta,grade:8,questions:[{q:1,stem:'שאלה',crops:[{page:2,x:.1,y:.2,w:.3,h:.2}],
  items:[{id:exerciseId,part:'א',text:'סעיף',pin}]}]});
const row = {exercise_id:exerciseId,edition_id:binding.editionId,source_pdf_hash:pdfId,
  source_pdf_sha256:binding.pdfSha256,source_exercise_sha256:item.sourceExerciseSha256,
  canonical_source_sha256:index.canonicalSourceSha256,canonical_question_sha256:item.canonicalQuestionSha256,
  canonical_item_id:item.canonicalItemId,hint_1:texts[0],hint_2:texts[1],hint_3:texts[2],status:'verified'};
const asset = /^GET \/_astro\/ramzi-data\/index-[a-f0-9]+\.txt$/;

function reader(t: TestContext, bytes = pdf) {
  const markup = readFileSync(new URL('../src/pages/ramzi-partial.astro',import.meta.url),'utf8');
  const {document,window} = parseHTML('<html><body>'+markup.slice(markup.indexOf('<main '),markup.indexOf('</main>')+7)+'</body></html>');
  const field = (id: string) => document.getElementById(id)!;
  Reflect.set(hints,pdfId,{...binding,items:1});
  Reflect.set(indexes,pdfId,hash(JSON.stringify(index)));
  Reflect.set(sources,pdfId,{...binding,sections:1,sha256:hash(questions)});
  t.after(() => {
    for (const registry of [hints,indexes,sources]) Reflect.deleteProperty(registry,pdfId);
    for (const key of ['document','window','ResizeObserver','Option']) Reflect.deleteProperty(globalThis,key);
  });
  Object.assign(globalThis,{document,window,ResizeObserver:class { observe() {} },Option:class {
    constructor(label:string,value:string) {
      const option = document.createElement('option'); option.textContent=label; option.value=value; return option;
    }
  }});
  for (const select of document.querySelectorAll('select')) {
    Object.defineProperty(select,'value',{value:'',writable:true});
    select.add = (option:HTMLElement) => {select.append(option);};
  }
  Object.assign(window.HTMLElement.prototype,{scrollIntoView() {}});
  Object.assign(window.HTMLCanvasElement.prototype,{getContext:()=>({}),getBoundingClientRect:()=>({width:640,height:900})});
  const painted = Promise.withResolvers<void>();
  const pages: number[] = [];
  const getPage = async (n:number) => ({
    getViewport:()=>({width:640,height:900}),
    render:() => { pages.push(n); painted.resolve(); return {promise:Promise.resolve()}; },
  });
  Object.assign(window,{
    location:new URL('https://worksheet.test/ramzi-partial?pdf='+pdfId),
    NOAM_LEARNING_CONFIG:{url:'https://unit-test.supabase.co',key:'test-publishable'},
    pdfjsLib:{GlobalWorkerOptions:{},getDocument:()=>({promise:Promise.resolve({numPages:2,getPage})})},
  });
  const maps = Promise.withResolvers<number>();
  const calls: string[] = [];
  t.mock.method(globalThis,'fetch',async (url: string | URL,options: RequestInit) => {
    calls.push((options?.method ?? 'GET')+' '+url);
    if (url===pdfUrl) return new Response(bytes);
    if (String(url).startsWith('https://unit-test.supabase.co/rest/v1/')) return Response.json([row]);
    const status = await maps.promise;
    return status===200 ? Response.json({[pdfId]:{index,questions}}) : new Response(null,{status});
  });
  t.mock.method(globalThis,'setTimeout',(fn:()=>void) => {queueMicrotask(fn);return 1;});
  return {field,pages,painted,maps,calls};
}

test('the verified PDF opens and pages independently when every mapping request is throttled', {timeout:3000}, async t => {
  const {field,pages,painted,maps,calls} = reader(t);
  const pending = openPartialReader();
  await painted.promise;
  await nextTask();
  assert.equal(field('pdf-link').hidden,false);
  assert.equal(field('pdf-link').getAttribute('href'),pdfUrl);
  assert.equal(field('reader').hidden,false);
  field('next').click();
  field('zoom').click();
  await nextTask();
  assert.deepEqual(pages,[1,2]);
  assert.equal(field('retry-hints').hidden,true);
  maps.resolve(429);
  await pending;
  assert.equal(field('reader').hidden,false);
  assert.equal(field('paper').style.visibility,'');
  assert.equal(field('paper').classList.contains('enlarged'),true);
  assert.match(field('page-number').textContent!,/עמוד 2/);
  assert.equal(field('retry-hints').hidden,false);
  assert.equal(field('section-chat').hidden,true);
  field('prev').click();
  await nextTask();
  assert.deepEqual(pages,[1,2,1]);
  assert.equal(calls.filter(c=>c==='GET '+pdfUrl).length,1);
  assert.equal(calls.filter(c=>asset.test(c)).length,5);
  assert.equal(calls.length,6);
});

test('an index arriving after a page turn adds the verified hint to the current page without reloading the PDF', {timeout:3000}, async t => {
  const {field,pages,painted,maps,calls} = reader(t);
  const pending = openPartialReader();
  await painted.promise;
  await nextTask();
  field('next').click();
  await nextTask();
  assert.equal(field('section-picker').hidden,true);
  maps.resolve(200);
  await pending;
  assert.deepEqual(pages,[1,2]);
  assert.equal(field('reader').hidden,false);
  assert.equal(field('hint-recovery').hidden,true);
  assert.equal(field('section-picker').hidden,false);
  const button = field('pins').querySelector<HTMLButtonElement>('[data-exercise-id="'+exerciseId+'"]');
  assert.ok(button);
  button.click();
  assert.equal(field('hint-list').textContent,texts[0]);
  assert.equal(calls.filter(c=>asset.test(c)).length,1);
  assert.equal(calls.length,3);
  assert.ok(calls.every(c=>c.startsWith('GET ')));
});

test('a different PDF never receives a preview or a direct link even if the maps are unavailable', async t => {
  const {field,pages,maps} = reader(t,'wrong bytes');
  maps.resolve(404);
  await openPartialReader();
  assert.deepEqual(pages,[]);
  assert.equal(field('reader').hidden,true);
  assert.equal(field('pdf-link').hidden,true);
  assert.equal(field('retry-hints').hidden,false);
});
