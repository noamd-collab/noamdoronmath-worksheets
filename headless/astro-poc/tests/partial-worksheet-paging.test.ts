import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { setImmediate as nextTask } from 'node:timers/promises';
import { test, type TestContext } from 'node:test';
import { parseHTML } from 'linkedom';
import registry from '../src/data/partial-worksheet-hints.v1.json';
import type { PartialHintIndex } from '../src/lib/partialWorksheetHints';
import { openPartialReader } from '../src/scripts/partialWorksheetReader';

const slope = 'a4530cc5013a48ddace0448e2006bc15';
const fixtureId = '00000000000000000000000000000001';
const digest = (bytes: string) => createHash('sha256').update(bytes).digest('hex');
const q1 = 'G8-T127-A-Q01ב';
const q2 = 'G8-T127-A-Q02א';
const missing = 'G8-T127-A-Q01א';
const markup = readFileSync(new URL('../src/pages/ramzi-partial.astro',import.meta.url),'utf8');

async function fixture(t: TestContext, mode: 'verified' | 'empty' | 'unavailable' | 'no-index') {
  const main = markup.slice(markup.indexOf('<main '),markup.indexOf('</main>')+7)
    .replace(/\{\['רמז ראשון'.*?\)\}/s,[1,2,3].map(n => '<button data-hint="'+n+'"></button>').join(''));
  const { document, window } = parseHTML('<html><body>'+main+'</body></html>');
  const field = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  const press = (selector: string) => {
    const button = document.querySelector<HTMLButtonElement>(selector);
    assert.ok(button, 'missing reader control '+selector);
    button.click();
  };

  // Rebind three indexed parts to an isolated two-page renderer fixture. Only
  // two of these parts have corresponding Supabase rows.
  const pdfBytes = 'offline two-page PDF renderer fixture';
  const index = JSON.parse(readFileSync(new URL('../public/noam-ai/partial-hints/'+slope+'.json',import.meta.url),'utf8')) as PartialHintIndex;
  index.pdfId = fixtureId;
  index.pdfSha256 = digest(pdfBytes);
  index.items = index.items.filter(item => [missing,q1,q2].includes(item.exerciseId));
  const rows = index.items.filter(item => item.exerciseId !== missing).map(item => {
    const hints = ['ראשון','שני','שלישי'].map(n => 'רמז '+n+' לשאלה '+item.q);
    item.pin.page = item.q;
    item.hintSha256 = hints.map(digest) as [string,string,string];
    return {
      exercise_id:item.exerciseId, edition_id:index.editionId, source_pdf_hash:index.pdfId, source_pdf_sha256:index.pdfSha256,
      canonical_source_sha256:index.canonicalSourceSha256,canonical_question_sha256:item.canonicalQuestionSha256,
      canonical_item_id:item.canonicalItemId,source_exercise_sha256:item.sourceExerciseSha256,
      hint_1:hints[0],hint_2:hints[1],hint_3:hints[2],status:'verified',
    };
  });
  Reflect.set(registry,fixtureId,{editionId:index.editionId,pdfSha256:index.pdfSha256,items:index.items.length});
  t.after(() => { Reflect.deleteProperty(registry,fixtureId); });
  const requests: string[] = [];
  const pdfUrl = 'https://static.wixstatic.com/ugd/d8e7ad_'+fixtureId+'.pdf';
  const indexUrl = '/noam-ai/partial-hints/'+fixtureId+'.json';
  const table = 'https://test.supabase.co/rest/v1/noam_worksheet_edition_hints';
  t.mock.method(globalThis,'fetch',async (url: string | URL, init?: RequestInit) => {
    const path = String(url).split('?')[0];
    requests.push((init?.method ?? 'GET')+' '+path);
    if (path === indexUrl) return mode === 'no-index' ? new Response(null,{status:503}) : Response.json(index);
    if (path === table) {
      assert.equal(new URL(url).searchParams.get('status'),'eq.verified');
      if (mode === 'unavailable') throw new Error('offline');
      return Response.json(mode === 'empty' ? [] : rows);
    }
    if (path === pdfUrl) return new Response(pdfBytes);
    throw new Error('Unexpected reader request');
  });
  t.after(() => {
    const expected = mode === 'no-index' ? [pdfUrl,indexUrl] : [pdfUrl,indexUrl,table];
    assert.deepEqual(requests.sort(),expected.map(path => 'GET '+path).sort());
  });

  Object.assign(globalThis,{document,window,ResizeObserver:class { observe() {} },
    Option:class { constructor(label: string, value: string) {
      const option = document.createElement('option'); option.textContent=label; option.value=value; return option;
    } }});
  for (const select of document.querySelectorAll('select')) {
    Object.defineProperty(select,'value',{value:'',writable:true});
    select.add = (option: HTMLElement) => { select.append(option); };
  }
  Object.assign(window.HTMLElement.prototype,{scrollIntoView() {}});
  Object.assign(window.HTMLCanvasElement.prototype,{getContext:() => ({}),getBoundingClientRect:() => ({width:640,height:900})});
  const render = {getViewport:() => ({width:640,height:900}),render:() => ({promise:Promise.resolve()})};
  Object.assign(window,{
    location:new URL('https://worksheet.test/ramzi-partial?pdf='+fixtureId),
    pdfjsLib:{GlobalWorkerOptions:{},getDocument:() => ({promise:Promise.resolve({numPages:2,getPage:async () => render})})},
    NOAM_LEARNING_CONFIG:{url:'https://test.supabase.co',key:'fixture'},
    NoamGlossary:{findTerms:() => []},
    sessionStorage:{
      getItem:(key: string) => key.endsWith(':view') ? JSON.stringify({page:1,exerciseId:missing,zoomed:false}) : null,
      setItem:() => {},
    },
  });
  await openPartialReader();
  assert.equal(field('reader').hidden,false,field('status').textContent ?? '');
  assert.equal(field('pdf-link').hidden,false);
  assert.equal(field('hints').hidden,true,'stale saved selection must not open');
  assert.equal(document.querySelector('#section-chat, form, textarea, img'),null);
  assert.doesNotMatch(markup,/רמזי(?!ם)|ramziPortrait|chat-form/);
  assert.equal(document.querySelector('[data-exercise-id="'+missing+'"]'),null);
  return {field,press,document};
}

test('only matched Supabase hints open and persist across pages without a tutor request',async t => {
  const {field,press,document} = await fixture(t,'verified');
  assert.equal(field('choose-section').querySelectorAll('option').length,3,'two verified options and a placeholder');
  press('[data-exercise-id="'+q1+'"]');
  assert.equal(field('hint-list').textContent,'רמז ראשון לשאלה 1');
  press('#not-understood');
  assert.equal(field('hint-list').textContent,'רמז שני לשאלה 1');
  press('#next');
  await nextTask();
  assert.match(field('page-number').textContent!,/עמוד 2/);
  assert.equal(field('hints').hidden,false);
  assert.match(field('hint-title').textContent!,/שאלה 1.*סעיף ב.*עמוד 1/);
  assert.equal(field('return-to-hints').hidden,false);
  assert.equal(field('hint-list').textContent,'רמז שני לשאלה 1');
  press('[data-exercise-id="'+q2+'"]');
  assert.match(field('hint-title').textContent!,/שאלה 2.*סעיף א/);
  assert.equal(field('return-to-hints').hidden,true);
  assert.equal(field('hint-list').textContent,'רמז ראשון לשאלה 2');
  press('#close-hints');
  press('#prev');
  await nextTask();
  assert.equal(field('hints').hidden,true);
  press('[data-exercise-id="'+q1+'"]');
  assert.equal(document.querySelector('[data-exercise-id="'+q1+'"]')?.getAttribute('aria-pressed'),'true');
  assert.equal(field('hint-list').textContent,'רמז שני לשאלה 1');
  press('#not-understood');
  assert.equal(field('hint-list').textContent,'רמז שלישי לשאלה 1');
  press('#not-understood');
  assert.equal(field('last-hint').hidden,false);
  assert.equal(field('feedback').hidden,true);
});

for (const mode of ['empty','unavailable','no-index'] as const) {
  test('PDF remains usable with no hint controls when the bank is '+mode,async t => {
    const {field,press} = await fixture(t,mode);
    assert.equal(field('section-picker').hidden,true);
    assert.equal(field('reviewed-pages').hidden,true);
    assert.equal(field('pins').childElementCount,0);
    press('#next');
    await nextTask();
    assert.match(field('page-number').textContent!,/עמוד 2/);
    assert.equal(field('pins').childElementCount,0);
    assert.equal(field('hints').hidden,true);
  });
}
