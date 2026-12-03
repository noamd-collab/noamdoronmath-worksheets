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

test('the real slope section opens with its matched names and original graded definitions', () => {
  const {host} = fixture();
  const question = slopeSheet.questions[0]!;
  const close = mountSectionGlossary(host, {grade: slopeSheet.grade, stem: question.stem, part: question.items[0]!.text, topic: slopeSheet.title});
  assert.equal(host.hidden, false);
  assert.ok(host.querySelector('details[open] > summary')?.textContent?.includes('מושגים בסעיף'));
  assert.equal(host.querySelector('[data-glossary-id="slope"] > summary')?.textContent, 'שיפוע');
  const description = host.querySelector('[data-glossary-id="slope"] > p')!.textContent!.replace(/[\u2066\u2069]/g, '');
  assert.equal(description, dictionary.get('slope').short);
  assert.ok(host.querySelector('[data-glossary-id="slope"]')!.textContent!.includes(dictionary.get('slope').prerequisite));
  assert.equal(host.querySelector('[data-glossary-id="triangle"]'), null);
  close();
  assert.equal(host.hidden, true);
  assert.equal(host.childElementCount, 0);
});

test('revealed hints and new conversation add deduplicated terms without replacing an opened definition', async () => {
  const {host, hints, log, document} = fixture();
  const close = mountSectionGlossary(host, {grade: 8, stem: 'חשבו את השיפוע.'}, [hints, log]);
  const slope = host.querySelector('[data-glossary-id="slope"]')!;
  slope.setAttribute('open','');
  const hint = document.createElement('li');
  hint.hidden = true;
  hint.textContent = 'התבוננו במערכת הצירים ובשיפוע.';
  hints.append(hint);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(host.querySelector('[data-glossary-id="coordinate-system"]'), null);
  hint.hidden = false;
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.ok(host.querySelector('[data-glossary-id="coordinate-system"]'));
  const answer = document.createElement('p');
  answer.textContent = 'מצאו את החזקה.';
  log.append(answer);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(host.querySelectorAll('[data-glossary-id="slope"]').length, 1);
  assert.equal(host.querySelector('[data-glossary-id="slope"][open]'), slope);
  assert.ok(host.querySelector('[data-glossary-id="power"] [role="img"][aria-label="1 חלקי aⁿ"]'));
  assert.doesNotMatch(host.textContent!, /[⟨¦⟩]/);
  close();
  const closeNext = mountSectionGlossary(host, {grade: 7, stem: 'כתבו כאן'});
  hint.hidden = true;
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(host.hidden, true);
  assert.equal(host.querySelectorAll('[data-glossary-id]').length, 0);
  closeNext();
});

test('topic fallback respects grade, original context disambiguation and the empty state', () => {
  const {host} = fixture();
  let close = mountSectionGlossary(host, {grade: 8, part: 'כתבו כאן', topic: 'שיפוע הישר'});
  assert.ok(host.querySelector('[data-glossary-id="slope"]'));
  close();
  close = mountSectionGlossary(host, {grade: 8, part: 'טרפז שווה שוקיים'});
  assert.equal(host.querySelector('[data-glossary-id="isosceles"]'), null);
  assert.ok(host.querySelector('[data-glossary-id="trapezoid"]'));
  close();
  close = mountSectionGlossary(host, {grade: 4, part: 'מצאו את השיפוע'});
  assert.equal(host.hidden, true);
  close();
});

test('a geometric compound stays one concept, with separately openable meanings for its three words', () => {
  const {host} = fixture();
  for (const part of ['משולש שווה שוקיים', 'במשולש שווה־השוקיים', 'משולשים שווי-שוקיים', 'המשולשים שווי השוקיים']) {
    const close = mountSectionGlossary(host, {grade: 7, part});
    const triangle = host.querySelector('[data-glossary-id="isosceles"]')!;
    assert.equal(host.querySelectorAll('[data-glossary-id]').length, 1, part);
    const words = [...triangle.querySelectorAll('.ramzi-glossary-components details')];
    assert.deepEqual(words.map(word => word.querySelector('summary')!.textContent), ['משולש','שווה','שוקיים']);
    assert.equal(words[0]!.querySelector('p')!.textContent, dictionary.get('triangle').short);
    assert.match(words[1]!.querySelector('p')!.textContent!, /אותו אורך/);
    assert.match(words[2]!.querySelector('p')!.textContent!, /שתי הצלעות השוות באורכן/);
    close();
  }
  for (const part of ['כמה שווה הביטוי?', 'שוקי הזווית', 'טרפז שווה־שוקיים', 'משולשים שווי שטח', 'הקוטר שווה באורכו לשני רדיוסים']) {
    const close = mountSectionGlossary(host, {grade: 8, part});
    assert.equal(host.querySelector('[data-glossary-id="isosceles"], .ramzi-glossary-components'), null, part);
    close();
  }
});

test('one anonymous GET loads approved names into the active section only and keeps opened definitions', async () => {
  const require = createRequire(import.meta.url);
  const glossaryFile = require.resolve('../../../noam-glossary.js');
  delete require.cache[glossaryFile];
  const glossary = require(glossaryFile);
  const alias = 'משולש עם זווית ישרה';
  let finish!: (response: Response) => void;
  let requests = 0;
  const {host,hints,document} = fixture(async (url, options) => {
    requests++;
    assert.match(String(url), /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec\?feed=1$/);
    assert.equal(options?.method, 'GET');
    assert.equal(options?.credentials, 'omit');
    assert.equal(options?.referrerPolicy, 'no-referrer');
    assert.equal(options?.body, undefined);
    return new Promise(resolve => { finish = resolve; });
  }, glossary);
  const closeOld = mountSectionGlossary(host, {grade: 8, part: 'תיבה מלבנית'});
  closeOld();
  const closeCurrent = mountSectionGlossary(host, {grade: 8, part: 'השיפוע'}, [hints]);
  const hint = document.createElement('li');
  hint.textContent = alias;
  hints.append(hint);
  await new Promise(resolve => setTimeout(resolve, 0));
  const slope = host.querySelector('[data-glossary-id="slope"]')!;
  slope.setAttribute('open', '');
  assert.equal(host.querySelector('[data-glossary-id="right-triangle"]'), null);
  finish(Response.json({ok: true, aliases: [{conceptId:'right-triangle', phrase:alias}]}));
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(requests, 1);
  assert.ok(host.querySelector('[data-glossary-id="right-triangle"]'));
  assert.equal(hint.querySelector('button')?.textContent, alias);
  assert.equal(host.querySelector('[data-glossary-id="slope"][open]'), slope);
  assert.equal(host.querySelector('[data-glossary-id="cuboid"]'), null);
  closeCurrent();
  mountSectionGlossary(host, {grade: 7, part: alias});
  assert.ok(host.querySelector('[data-glossary-id="right-triangle"]'));
  assert.equal(requests, 1);
});

test('an unavailable alias feed still shows local meanings immediately and never reopens a dismissed panel', async () => {
  let fail!: (error: Error) => void;
  const {host} = fixture(() => new Promise((_resolve, reject) => {fail = reject;}));
  const dismiss = mountSectionGlossary(host, {grade: 8, part: 'שיפוע'});
  assert.ok(host.querySelector('[data-glossary-id="slope"]'));
  dismiss();
  fail(new Error('offline'));
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(host.hidden, true);
  assert.equal(host.childElementCount, 0);
});
