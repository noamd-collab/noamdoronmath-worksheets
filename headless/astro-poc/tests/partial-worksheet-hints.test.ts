import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { parseHTML } from 'linkedom';
import { appendHintText, displayPins } from '../src/scripts/partialWorksheetReader.ts';
import { matchVerifiedRows, parsePartialHintIndex, reviewedPageNumbers, type PartialHintIndex } from '../src/lib/partialWorksheetHints.ts';

const hash = (s: string) => createHash('sha256').update(s,'utf8').digest('hex');
const hints = ['איזו פעולה מתאימה כאן?', 'השוו את הנתונים בשאלה.', 'בדקו את התוצאה בדרך נוספת.'];
const item = {
  exerciseId:'G7-T101-B-Q06ב', canonicalQuestionSha256:hash('q6'),
  canonicalItemId:'ms-g7-test-01-b-r1.question.06.item.02', sourceExerciseSha256:hash('body'), q:6,part:'ב',
  pin:{page:3,x:0.91,y:0.27},hintSha256:hints.map(hash) as [string,string,string],
};
const index: PartialHintIndex = {
  version:1,editionId:'ms-test-01-r1',nativePrefix:'G7-T101',level:'b',levelCode:'B',title:'דף בדיקה',
  pdfId:'2'.repeat(32),pdfSha256:hash('pdf'),canonicalSourceSha256:hash('source'),items:[item],
};
const verified = {
  edition_id:index.editionId,exercise_id:item.exerciseId,source_pdf_hash:index.pdfId,source_pdf_sha256:index.pdfSha256,
  canonical_source_sha256:index.canonicalSourceSha256,canonical_question_sha256:item.canonicalQuestionSha256,
  canonical_item_id:item.canonicalItemId,source_exercise_sha256:item.sourceExerciseSha256,
  hint_1:hints[0],hint_2:hints[1],hint_3:hints[2],status:'verified',
};

describe('partial worksheet pin bindings',() => {
  it('opens each printed part from its question mark on the page and in the crowded-page list', t => {
    const {document} = parseHTML(`<main id="partial-viewer">
      <canvas id="page"></canvas><div id="pins"></div><div id="pin-list"></div></main>`);
    Object.assign(globalThis,{document});
    t.after(() => { Reflect.deleteProperty(globalThis,'document'); });
    const page = document.getElementById('page')!;
    Object.assign(page,{getBoundingClientRect: () => ({width:600,height:800})});
    const opened: string[] = [];
    const labels = ['שאלה 6 · סעיף ב׳','שאלה 6 · סעיף ג׳'];
    for (const crowded of [false,true]) {
      const items = [item,{...item,exerciseId:'G7-T101-B-Q06ג',part:'ג',
        pin:{...item.pin,y:crowded ? item.pin.y + .005 : .65}}];
      displayPins(items,3,section => opened.push(section.exerciseId));
      assert.equal(document.getElementById('pin-list')!.hidden,!crowded);
      const questionMarks = [...document.querySelectorAll<HTMLButtonElement>('#pins .question-pin')];
      assert.equal(questionMarks.length,crowded ? 1 : 0);
      assert.equal(document.querySelectorAll(crowded ? '#pins .hint-pin' : '#pin-list button').length,0);
      const buttons = [...document.querySelectorAll<HTMLButtonElement>(crowded ? '#pin-list button' : '#pins button')];
      assert.equal(buttons.length,items.length);
      if (crowded) {
        const group = document.getElementById(questionMarks[0]!.getAttribute('aria-controls')!)!;
        assert.equal(group.tagName,'FIELDSET');
        assert.equal(group.querySelector('legend')!.textContent,'בחירת סעיף בשאלה 6');
        assert.equal(questionMarks[0]!.textContent,'?');
        const focus = t.mock.method(buttons[0]!,'focus',() => {});
        const scroll = t.mock.fn();
        group.scrollIntoView = scroll;
        questionMarks[0]!.click();
        assert.deepEqual(scroll.mock.calls[0]?.arguments,[{block:'center',inline:'nearest'}]);
        assert.equal(focus.mock.callCount(),1);
        assert.deepEqual(opened,[]);
        assert.equal(group.querySelectorAll('button').length,2);
      }
      for (const [i,button] of buttons.entries()) {
        const marks = button.querySelectorAll('span.pin-mark');
        assert.equal(marks.length,1);
        assert.equal(marks[0]!.textContent,'?');
        assert.equal(button.querySelector('img'),null);
        assert.equal(button.textContent,crowded ? '?'+labels[i] : '?');
        assert.equal(button.getAttribute('aria-label'),'פתיחת רמזים · '+labels[i]);
        assert.equal(button.getAttribute('aria-controls'),'hints');
        button.click();
      }
      assert.deepEqual(opened.splice(0),items.map(section => section.exerciseId));
    }
  });
  it('uses measured question starts on crowded pages and never positions an unmeasured question on the PDF',t => {
    const {document} = parseHTML('<main><canvas id="page"></canvas><div id="pins"></div><div id="pin-list"></div></main>');
    Object.assign(globalThis,{document});
    t.after(() => { Reflect.deleteProperty(globalThis,'document'); });
    Object.assign(document.getElementById('page')!,{getBoundingClientRect:() => ({width:320,height:400})});
    const sections = [
      {...item,q:4,exerciseId:'Q4א',listOnly:true,pin:{page:3,x:.85,y:.1}},
      {...item,q:5,exerciseId:'Q5א',listOnly:true,pin:{page:3,x:.85,y:.2}},
      {...item,q:5,exerciseId:'Q5ב',pin:{page:3,x:.85,y:.3}},
      {...item,q:6,exerciseId:'Q6א',pin:{page:3,x:.86,y:.4}},
      {...item,q:7,exerciseId:'Q7א',pin:{page:2,x:.85,y:.5}},
    ];
    const opened: string[] = [];
    displayPins(sections,3,section => opened.push(section.exerciseId));
    const marks = [...document.querySelectorAll<HTMLButtonElement>('#pins button')];
    assert.deepEqual(marks.map(mark => mark.dataset.question),['5','6']);
    assert.deepEqual(marks.map(mark => mark.style.top),['120px','164px']);
    const group5 = document.getElementById(marks[0]!.getAttribute('aria-controls')!)!;
    assert.deepEqual([...group5.querySelectorAll<HTMLElement>('button')].map(pin => pin.dataset.exerciseId),['Q5א','Q5ב']);
    assert.equal(document.querySelectorAll('[data-exercise-id="Q6א"]').length,1);
    const singlePart = document.querySelector<HTMLButtonElement>('#pin-list button[data-exercise-id="Q6א"]')!;
    singlePart.click();
    marks[1]!.click();
    document.querySelector<HTMLButtonElement>('#pin-list [data-exercise-id="Q4א"]')!.click();
    assert.deepEqual(opened,['Q6א','Q6א','Q4א']);
  });
  it('accepts an exact PDF, a three-digit topic and the source-positioned item',() => {
    assert.deepEqual(parsePartialHintIndex(index,index.pdfId),index);
  });
  it('rejects incorrect PDF identity, level, exercise, or position before reading the bank',() => {
    for (const value of [
      {...index,pdfId:'a'.repeat(32)}, {...index,level:'c'}, {...index,version:2},
      {...index,items:[item,item]}, {...index,items:[{...item,q:7}]},
      {...index,items:[{...item,pin:{page:0,x:.5,y:.5}}]}, {...index,items:[{...item,pin:{page:1,x:1.5,y:.5}}]},
      {...index,items:[{...item,hintSha256:[hash('same'),hash('same'),hash('same')]}]},
    ]) assert.equal(parsePartialHintIndex(value,index.pdfId),null);
    assert.equal(parsePartialHintIndex(index,'../sample.json'),null);
  });
  it('accepts exact verified authored text and ignores unrelated worksheet exercises',async () => {
    const bank=await matchVerifiedRows(index,[verified,{...verified,exercise_id:'G7-T101-B-Q05א'}]);
    assert.deepEqual([...bank.entries()],[[item.exerciseId,hints]]);
  });
  it('starts at the first page with a matched row and offers only unique reviewed pages in numerical order',async () => {
    const items = [10,1,9,9].map((page,i) => ({
      ...item, exerciseId:'G7-T101-B-Q0'+(i+1)+'א', q:i+1, part:'א',
      canonicalItemId:'ms-g7-test-01-b-r1.question.0'+(i+1)+'.item.01', pin:{...item.pin,page},
    }));
    const current = {...index,items};
    const responses = items.map((pin,i) => ({
      ...verified, exercise_id:pin.exerciseId, canonical_item_id:pin.canonicalItemId, status:i===1?'review':'verified',
    }));
    assert.deepEqual(reviewedPageNumbers(current,await matchVerifiedRows(current,responses)),[9,10]);
    assert.deepEqual(reviewedPageNumbers(current,new Map()),[]);
  });
  it('displays verified one-letter math atoms LTR while preserving all other literal text',() => {
    const {document} = parseHTML('<html><body></body></html>');
    const line = document.createElement('li');
    const input = 'בחנו $x$ מול $y$, טקסט <img src=x> וגם $x+1$, $$A$$ ו־\\$z$.';
    appendHintText(line,input);
    assert.equal(line.textContent,'בחנו x מול y, טקסט <img src=x> וגם $x+1$, $$A$$ ו־\\$z$.');
    assert.deepEqual([...line.querySelectorAll('bdi')].map(node=>[node.getAttribute('dir'),node.textContent]),[['ltr','x'],['ltr','y']]);
    assert.equal(line.querySelector('img'),null);
  });
  it('suppresses missing, duplicated or changed hints and every mismatched identity',async () => {
    for (const key of ['status','exercise_id','edition_id','source_pdf_hash','source_pdf_sha256','canonical_source_sha256','canonical_question_sha256','canonical_item_id','source_exercise_sha256','hint_1','hint_2','hint_3']) {
      assert.equal((await matchVerifiedRows(index,[{...verified,[key]:key==='status'?'review':'changed'}])).size,0,key);
    }
    for(const response of [[],null,{hint_1:hints[0]},[verified,verified],[{...verified,hint_2:hints[1]+' '}]]) {
      assert.equal((await matchVerifiedRows(index,response)).size,0);
    }
  });
});
