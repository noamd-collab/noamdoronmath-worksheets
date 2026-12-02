import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { parseHTML } from 'linkedom';
import { createInlineGlossary, type InlineGlossaryMatch } from '../src/scripts/partialWorksheetGlossaryInline.ts';

const glossary = createRequire(import.meta.url)('../../../noam-glossary.js');

function fixture(markup: string) {
  const {document} = parseHTML('<html><body><div id="rows">'+markup+'</div><div id="section-glossary"><details></details></div></body></html>');
  const host = document.querySelector<HTMLElement>('#section-glossary')!;
  const group = host.querySelector('details')!;
  const entries = new Map<string,HTMLDetailsElement>();
  const decorate = createInlineGlossary(host,group,id => entries.get(id));
  const row = document.querySelector<HTMLElement>('#rows > :first-child')!;
  function scan() {
    const matches: InlineGlossaryMatch[] = glossary.findTerms(row.textContent,8);
    for (const match of matches) {
      if (entries.has(match.id)) continue;
      const definition = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = glossary.get(match.id).term;
      definition.append(summary);
      group.append(definition);
      entries.set(match.id,definition);
    }
    decorate.decorate(row,matches);
  }
  return {document,row,group,entries,scan,destroy:decorate.destroy};
}

test('the original lexicon offsets make exact words in AI replies actionable without altering copyable text or markup', () => {
  const f = fixture('<p data-ramzi-turn="assistant"><strong>רמזי · </strong>מצאו את השיפוע ליד <bdi dir="ltr">m</bdi> במשולש שווה־שוקיים.</p>');
  const source = f.row.textContent;
  const preserved = [...f.row.children];
  f.scan();
  const words = [...f.row.querySelectorAll<HTMLButtonElement>('button')];
  assert.deepEqual(words.map(b => b.textContent),['השיפוע','במשולש שווה־שוקיים']);
  assert.deepEqual(words.map(b => b.dataset.termId),['slope','isosceles']);
  assert.equal(f.row.textContent,source);
  for (const node of preserved) assert.equal(node.parentNode,f.row);
  f.scan();
  assert.equal(f.row.querySelector('button'),words[0]);
  assert.equal(f.row.querySelector('button button'),null);
  let focused = '';
  const definition = f.entries.get('slope')!;
  definition.querySelector('summary')!.focus = () => { focused = 'definition'; };
  words[0]!.focus = () => { focused = 'word'; };
  words[0]!.click();
  assert.equal(words[0]!.getAttribute('aria-controls'),definition.id);
  assert.equal(definition.hasAttribute('open'),true);
  assert.equal(focused,'definition');
  const back = definition.querySelector<HTMLButtonElement>('.ramzi-term-back')!;
  assert.equal(back.textContent,'חזרה לתשובה');
  back.click();
  assert.equal(focused,'word');
  assert.equal(definition.hasAttribute('open'),false);
  f.destroy();
  assert.equal(f.row.querySelector('button'),null);
  assert.equal(f.row.textContent,source);
});

test('links, formulas, accessible math, nested elements, student words and hidden hints remain literal', () => {
  const f = fixture('<li><a href="/">שיפוע</a>, <span role="math">זווית</span>, <bdi dir="ltr">משוואה</bdi>, $קו ישר$, https://example.test/גרף, חזקה.</li>');
  f.scan();
  assert.equal(f.row.querySelector('a button, [role=math] button, bdi button'),null);
  const names = [...f.row.querySelectorAll('button')].map(b => b.textContent);
  assert(!names.includes('קו ישר'));
  assert(!names.includes('גרף'));
  assert(names.length > 0);
  f.destroy();
  for (const markup of ['<p data-ramzi-turn="user">השיפוע</p>','<li hidden>השיפוע</li>']) {
    const skipped = fixture(markup);
    skipped.scan();
    assert.equal(skipped.row.querySelector('button'),null);
    skipped.destroy();
  }
});

test('defining a word from a hint restores keyboard focus and respects a definition already opened by the reader', () => {
  const f = fixture('<li>חשבו את השיפוע.</li>');
  f.scan();
  const word = f.row.querySelector<HTMLButtonElement>('button')!;
  const definition = f.entries.get('slope')!;
  definition.setAttribute('open','');
  let focused = '';
  word.focus = () => { focused = 'word'; };
  word.click();
  assert.equal(definition.querySelector('.ramzi-term-back')?.textContent,'חזרה לרמז');
  const escape = new f.document.defaultView!.Event('keydown',{bubbles:true});
  Object.defineProperty(escape,'key',{value:'Escape'});
  definition.querySelector('summary')!.dispatchEvent(escape);
  assert.equal(definition.hasAttribute('open'),true);
  assert.equal(focused,'word');
  word.click();
  definition.querySelector('summary')!.click();
  assert.equal(definition.hasAttribute('open'),false);
  assert.equal(focused,'word');
  f.destroy();
});
