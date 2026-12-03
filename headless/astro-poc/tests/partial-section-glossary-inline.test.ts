import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { parseHTML } from 'linkedom';
import { createInlineGlossary, type InlineGlossaryMatch } from '../src/scripts/partialWorksheetGlossaryInline.ts';

const glossary = createRequire(import.meta.url)('../../../noam-glossary.js');

function fixture(markup: string) {
  const {document} = parseHTML('<html><body><div id="rows">'+markup+'</div><div id="section-glossary" hidden></div></body></html>');
  const host = document.querySelector<HTMLElement>('#section-glossary')!;
  let focused = '';
  const inline = createInlineGlossary(host,id => {
    const entry = glossary.get(id);
    if (!entry) return null;
    const article = document.createElement('article');
    article.dataset.glossaryId = id;
    const heading = document.createElement('h3');
    heading.textContent = entry.term;
    heading.focus = () => { focused='definition'; };
    article.append(heading);
    return article;
  });
  const row = document.querySelector<HTMLElement>('#rows > :first-child')!;
  function scan() {
    const matches: InlineGlossaryMatch[] = glossary.findTerms(row.textContent,8);
    inline.decorate(row,matches);
    inline.removeDetached();
  }
  return {document,row,host,scan,destroy:inline.destroy,getFocus:()=>focused};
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
  let restored = false;
  words[0]!.focus = () => { restored=true; };
  assert.equal(f.host.childElementCount,0);
  words[0]!.click();
  assert.equal(words[0]!.getAttribute('aria-controls'),f.host.id);
  assert.equal(words[0]!.getAttribute('aria-expanded'),'true');
  assert.equal(f.getFocus(),'definition');
  assert.equal(f.host.querySelector('article')!.dataset.glossaryId,'slope');
  const back = f.host.querySelector<HTMLButtonElement>('.ramzi-term-back')!;
  assert.equal(back.textContent,'חזרה לתשובה');
  back.click();
  assert.equal(restored,true);
  assert.equal(words[0]!.getAttribute('aria-expanded'),'false');
  assert.equal(f.host.hidden,true);
  assert.equal(f.host.childElementCount,0);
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

test('Escape closes the sole definition and returns the reader to exactly the activated hint word', () => {
  const f = fixture('<li>חשבו את השיפוע.</li>');
  f.scan();
  const word = f.row.querySelector<HTMLButtonElement>('button')!;
  let restored = false;
  word.focus = () => { restored=true; };
  word.click();
  assert.equal(f.host.querySelector('.ramzi-term-back')?.textContent,'חזרה לרמז');
  const escape = new f.document.defaultView!.Event('keydown',{bubbles:true});
  Object.defineProperty(escape,'key',{value:'Escape'});
  f.host.querySelector('h3')!.dispatchEvent(escape);
  assert.equal(f.host.hidden,true);
  assert.equal(f.host.childElementCount,0);
  assert.equal(restored,true);
  word.click();
  word.click();
  assert.equal(f.host.hidden,true);
  f.destroy();
});
