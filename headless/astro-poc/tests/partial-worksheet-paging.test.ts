import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { setImmediate as nextTask } from 'node:timers/promises';
import { test } from 'node:test';
import { parseHTML } from 'linkedom';
import registry from '../src/data/ramzi-section-index.v1.json';
import { openPartialReader } from '../src/scripts/partialWorksheetReader';

const slope = 'a4530cc5013a48ddace0448e2006bc15';
const fixtureId = '00000000000000000000000000000001';
const digest = (bytes: string) => createHash('sha256').update(bytes).digest('hex');

test('turning PDF pages keeps the selected exercise, its pending answer and its draft until a different exercise is selected', {timeout:5000}, async t => {
  const markup = readFileSync(new URL('../src/pages/ramzi-partial.astro',import.meta.url),'utf8');
  const { document, window } = parseHTML('<html><body>'+markup.slice(markup.indexOf('<main '),markup.indexOf('</main>')+7)+'</body></html>');
  const field = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  const press = (selector: string) => {
    const button = document.querySelector<HTMLButtonElement>(selector);
    assert.ok(button, 'missing reader control '+selector);
    button.click();
  };

  // Use the first two real slope questions, bound to an isolated two-page renderer fixture.
  const printed = JSON.parse(readFileSync(new URL('../public/noam-ai/section-chat/'+slope+'.json',import.meta.url),'utf8'));
  const pdfBytes = 'offline two-page PDF renderer fixture';
  const source = {...printed, pdfId:fixtureId, pdfSha256:digest(pdfBytes), questions:printed.questions.slice(0,2)};
  const sourceBytes = JSON.stringify(source);
  Reflect.set(registry,fixtureId,{editionId:source.editionId,pdfSha256:source.pdfSha256,sections:6,sha256:digest(sourceBytes)});
  t.after(() => { Reflect.deleteProperty(registry,fixtureId); });
  t.mock.method(globalThis,'fetch',async (url: string) => {
    if (url === '/noam-ai/section-chat/'+fixtureId+'.json') return new Response(sourceBytes);
    assert.equal(url,'https://static.wixstatic.com/ugd/d8e7ad_'+fixtureId+'.pdf');
    return new Response(pdfBytes);
  });

  // Linkedom supplies the reader DOM. Only browser layout, PDF painting, and the remote reply are stand-ins.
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
  const ready = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  const q1 = 'G8-T127-A-Q01ב';
  const q2 = 'G8-T127-A-Q02א';
  Object.assign(window,{
    location:new URL('https://worksheet.test/ramzi-partial?pdf='+fixtureId),
    pdfjsLib:{GlobalWorkerOptions:{},getDocument:() => ({promise:Promise.resolve({numPages:2,getPage:async () => render})})},
    NoamBotClient:{create:() => ({postJson:async (_url: string, payload: {exerciseId:string;selectedPart:string;worksheetSection:object}, {signal}: {signal:AbortSignal}) => {
      assert.equal(payload.exerciseId,q1);
      ready.resolve();
      await release.promise;
      assert.equal(signal.aborted,false);
      return {ok:true,answer:'תשובה לסעיף ב',worksheetSection:{...payload.worksheetSection,exerciseId:q1,selectedPart:payload.selectedPart}};
    }})},
  });

  await openPartialReader();
  assert.equal(field('reader').hidden,false,field('status').textContent ?? '');
  press('[data-exercise-id="'+q1+'"]');
  const input = field<HTMLTextAreaElement>('chat-question');
  input.value = 'איך מתחילים?';
  const form = field<HTMLFormElement>('chat-form');
  const answer = form.onsubmit!.call(form,{preventDefault(){}} as SubmitEvent);
  await ready.promise;
  input.value = 'שאלת המשך שטרם נשלחה';
  input.dispatchEvent(new window.Event('input'));

  press('#next');
  await nextTask();
  assert.match(field('page-number').textContent!,/עמוד 2/);
  assert.equal(field('hints').hidden,false,'turning to page 2 must keep the page 1 conversation open');
  assert.match(field('hint-title').textContent!,/שאלה 1.*סעיף ב.*עמוד 1/);
  assert.equal(field('return-to-ramzi').hidden,false);
  assert.equal(input.value,'שאלת המשך שטרם נשלחה');
  release.resolve();
  await answer;
  assert.match(field('chat-exchange').textContent!,/תשובה לסעיף ב/);
  press('#prev');
  await nextTask();
  assert.equal(field('return-to-ramzi').hidden,true);
  assert.equal(document.querySelector('[data-exercise-id="'+q1+'"]')?.getAttribute('aria-pressed'),'true');
  assert.equal(input.value,'שאלת המשך שטרם נשלחה');

  press('#next');
  await nextTask();
  press('[data-exercise-id="'+q2+'"]');
  assert.match(field('hint-title').textContent!,/שאלה 2.*סעיף א/);
  assert.equal(field('chat-exchange').childElementCount,0);
  assert.equal(input.value,'');
  press('#close-hints');
  press('#prev');
  await nextTask();
  assert.equal(field('hints').hidden,true);
  press('[data-exercise-id="'+q1+'"]');
  assert.match(field('chat-exchange').textContent!,/תשובה לסעיף ב/);
  assert.equal(input.value,'שאלת המשך שטרם נשלחה');
});
