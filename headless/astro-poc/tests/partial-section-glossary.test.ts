import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseHTML } from 'linkedom';
import { mountSectionGlossary } from '../src/scripts/partialWorksheetGlossary.ts';
import type { SectionIndex } from '../src/lib/partialRamziSource.ts';

const dictionary = createRequire(import.meta.url)('../../../noam-glossary.js');
const slopeSheet = JSON.parse(readFileSync(new URL('../public/noam-ai/section-chat/a4530cc5013a48ddace0448e2006bc15.json', import.meta.url), 'utf8')) as SectionIndex;

function fixture(fetch: typeof globalThis.fetch = async () => new Response(null, {status: 503}), glossary = dictionary) {
  const {document, window} = parseHTML('<html><body><div id="section-glossary" hidden></div><ol></ol><div id="log"></div></body></html>');
  Object.assign(window, {NoamGlossary: glossary, fetch});
  return {
    host: document.querySelector<HTMLElement>('#section-glossary')!,
    hints: document.querySelector<HTMLElement>('ol')!,
    log: document.querySelector<HTMLElement>('#log')!,
    document,
  };
}

function hint(f: ReturnType<typeof fixture>, text: string) {
  const row = f.document.createElement('li');
  row.textContent = text;
  f.hints.append(row);
  return row;
}
function word(row: Element, id: string) {
  const button = row.querySelector<HTMLButtonElement>('button[data-term-id="'+id+'"]');
  assert.ok(button, id);
  return button;
}
function noDefinition(host: HTMLElement) {
  assert.equal(host.hidden, true);
  assert.equal(host.childElementCount, 0);
}
const nextMutation = () => new Promise(resolve => setTimeout(resolve, 0));

test('slope hint words open one original graded definition on demand, with no initial glossary list', () => {
  const f = fixture();
  const row = hint(f,'מצאו את השיפוע במערכת הצירים.');
  const dismiss = mountSectionGlossary(f.host,slopeSheet.grade,[f.hints,f.log]);
  noDefinition(f.host);
  word(row,'slope').click();
  assert.equal(f.host.hidden,false);
  const slope = f.host.querySelector('[data-glossary-id="slope"]')!;
  assert.equal(slope.querySelector('h3')!.textContent, 'שיפוע');
  assert.equal(slope.querySelector('p')!.textContent!.replace(/[\u2066\u2069]/g,''),dictionary.get('slope').short);
  assert.ok(slope.textContent!.includes(dictionary.get('slope').prerequisite));
  assert.doesNotMatch(f.host.textContent!,/מושגים בסעיף/);
  word(row,'coordinate-system').click();
  assert.equal(f.host.querySelectorAll('[data-glossary-id]').length,1);
  assert.equal(f.host.querySelector('[data-glossary-id="slope"]'),null);
  f.host.querySelector<HTMLButtonElement>('.ramzi-term-back')!.click();
  noDefinition(f.host);
  dismiss();
});

test('new assistant words are actionable, removed hints close their definitions and preserve new text', async () => {
  const f = fixture();
  const dismiss = mountSectionGlossary(f.host,8,[f.hints,f.log]);
  const row = hint(f,'התבוננו במערכת הצירים ובשיפוע.');
  row.hidden = true;
  await nextMutation();
  noDefinition(f.host);
  assert.equal(row.querySelector('button'),null);
  row.hidden=false;
  await nextMutation();
  word(row,'slope').click();
  const opened = f.host.firstElementChild;
  const answer = f.document.createElement('p');
  answer.dataset.ramziTurn = 'assistant';
  answer.textContent = 'מצאו את החזקה.';
  f.log.append(answer);
  await nextMutation();
  assert.equal(f.host.firstElementChild,opened);
  row.remove();
  await nextMutation();
  noDefinition(f.host);
  word(answer,'power').click();
  assert.ok(f.host.querySelector('[role="img"][aria-label="1 חלקי aⁿ"]'));
  assert.doesNotMatch(f.host.textContent!,/[⟨¦⟩]/);
  dismiss();
  assert.equal(answer.querySelector('button'),null);
  noDefinition(f.host);
});

test('only a relevant, tapped compound offers independently openable word meanings', () => {
  for (const text of ['משולש שווה שוקיים','במשולש שווה־השוקיים','משולשים שווי-שוקיים','המשולשים שווי השוקיים']) {
    const f = fixture();
    const row = hint(f,text);
    const dismiss = mountSectionGlossary(f.host,7,[f.hints]);
    noDefinition(f.host);
    word(row,'isosceles').click();
    const words = [...f.host.querySelectorAll('.ramzi-glossary-components details')];
    assert.deepEqual(words.map(el=>el.querySelector('summary')!.textContent),['משולש','שווה','שוקיים']);
    assert.equal(words[0]!.querySelector('p')!.textContent,dictionary.get('triangle').short);
    assert.match(words[1]!.querySelector('p')!.textContent!,/אותו אורך/);
    assert.match(words[2]!.querySelector('p')!.textContent!,/שתי הצלעות השוות באורכן/);
    dismiss();
  }
  for (const text of ['כמה שווה הביטוי?', 'שוקי הזווית', 'טרפז שווה־שוקיים', 'משולשים שווי שטח', 'הקוטר שווה באורכו לשני רדיוסים']) {
    const f = fixture();
    const row = hint(f,text);
    const dismiss = mountSectionGlossary(f.host,8,[f.hints]);
    assert.equal(row.querySelector('[data-term-id="isosceles"]'),null,text);
    if (text.startsWith('טרפז')) {
      word(row,'trapezoid').click();
      assert.equal(f.host.querySelector('.ramzi-glossary-components'),null);
    }
    dismiss();
  }
  const f=fixture();
  const row=hint(f,'מצאו את השיפוע.');
  mountSectionGlossary(f.host,4,[f.hints]);
  noDefinition(f.host);
  assert.equal(row.querySelector('button'),null);
});

test('one anonymous GET rematches the active section only without opening any definition on its own', async () => {
  const require = createRequire(import.meta.url);
  const glossaryFile = require.resolve('../../../noam-glossary.js');
  delete require.cache[glossaryFile];
  const glossary = require(glossaryFile);
  const alias = 'משולש עם זווית ישרה';
  let finish!: (response: Response) => void;
  let requests = 0;
  const f = fixture(async (url, options) => {
    requests++;
    assert.match(String(url), /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec\?feed=1$/);
    assert.equal(options?.method,'GET');
    assert.equal(options?.credentials,'omit');
    assert.equal(options?.referrerPolicy,'no-referrer');
    assert.equal(options?.body,undefined);
    return new Promise(resolve=>{ finish=resolve; });
  },glossary);
  const firstHint = hint(f,'מהי זווית?');
  const closeOld = mountSectionGlossary(f.host,8,[f.hints]);
  word(firstHint,'angle').click();
  closeOld();
  f.hints.replaceChildren();
  const row = hint(f,'חשבו שיפוע. '+alias);
  const closeCurrent = mountSectionGlossary(f.host,8,[f.hints]);
  noDefinition(f.host);
  word(row,'slope').click();
  const detail=f.host.firstElementChild;
  finish(Response.json({ok:true,aliases:[{conceptId:'right-triangle',phrase:alias}]}));
  await nextMutation();
  assert.equal(requests,1);
  assert.equal(f.host.firstElementChild,detail);
  assert.equal(word(row,'slope').getAttribute('aria-expanded'),'true');
  const compound=word(row,'right-triangle');
  assert.equal(compound.textContent,alias);
  assert.equal(compound.getAttribute('aria-expanded'),'false');
  f.host.querySelector<HTMLButtonElement>('.ramzi-term-back')!.click();
  noDefinition(f.host);
  compound.click();
  assert.equal(f.host.querySelector('article')!.dataset.glossaryId,'right-triangle');
  closeCurrent();
  noDefinition(f.host);
  mountSectionGlossary(f.host,7,[f.hints]);
  assert.equal(requests,1);
  noDefinition(f.host);
});

test('an approved longer phrase cannot silently swap the definition already opened for a shorter word', async () => {
  const require = createRequire(import.meta.url);
  const path = require.resolve('../../../noam-glossary.js');
  delete require.cache[path];
  const freshGlossary = require(path);
  let complete!: (value: Response) => void;
  const f = fixture(() => new Promise(resolve=>{ complete=resolve; }),freshGlossary);
  const phrase='משולש עם זווית ישרה';
  const row=hint(f,phrase);
  const dismiss=mountSectionGlossary(f.host,8,[f.hints]);
  word(row,'triangle').click();
  assert.equal(f.host.querySelector('article')!.dataset.glossaryId,'triangle');
  complete(Response.json({ok:true,aliases:[{conceptId:'right-triangle',phrase}]}));
  await nextMutation();
  noDefinition(f.host);
  const newWord=word(row,'right-triangle');
  assert.equal(newWord.textContent,phrase);
  newWord.click();
  assert.equal(f.host.querySelector('article')!.dataset.glossaryId,'right-triangle');
  dismiss();
});

test('a failed feed does not reopen the definition or prevent the local dictionary from working', async () => {
  let fail!: (error: Error) => void;
  const f=fixture(()=>new Promise((_resolve,reject)=>{fail=reject;}));
  const row=hint(f,'שיפוע');
  const dismiss=mountSectionGlossary(f.host,8,[f.hints]);
  word(row,'slope').click();
  assert.equal(f.host.hidden,false);
  dismiss();
  fail(new Error('offline'));
  await nextMutation();
  noDefinition(f.host);
});
