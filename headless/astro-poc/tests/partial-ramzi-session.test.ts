import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRamziReaderSession } from '../src/lib/partialRamziSession';
import type { RamziHistoryTurn } from '../src/lib/partialRamziTutor';

const source = {pdfId:'slope', pdfSha256:'published-digest', editionId:'current-edition'};
function tabStorage() {
  const stored = new Map<string,string>();
  return {getItem:(key:string) => stored.get(key) ?? null, setItem:(key:string, value:string) => stored.set(key,value)};
}

test('restores reader and per-exercise choices only inside the same PDF, edition and tab', () => {
  const storage = tabStorage();
  const session = createRamziReaderSession(source, storage);
  const view = {page:2, exerciseId:'Q2ב', zoomed:true};
  session.saveView(view);
  session.saveHint('Q2ב', 3);
  session.saveHint('Q2א', 1);
  const state = {history:[], draft:'עוד שאלה', unanswered:''};
  session.chat('Q2ב').save(state);

  const returned = createRamziReaderSession(source, storage);
  assert.deepEqual(returned.getView(), view);
  assert.equal(returned.getHint('Q2ב'), 3);
  assert.equal(returned.getHint('Q2א'), 1);
  assert.deepEqual(returned.chat('Q2ב').load(), state);
  assert.equal(returned.chat('Q2א').load(), null);
  for (const untouched of [
    createRamziReaderSession({...source, pdfId:'another-pdf'},storage),
    createRamziReaderSession({...source, pdfSha256:'updated-pdf'},storage),
    createRamziReaderSession({...source, editionId:'replaced-edition'},storage),
    createRamziReaderSession(source,tabStorage()),
  ]) {
    assert.equal(untouched.getView(),null);
    assert.equal(untouched.getHint('Q2ב'),null);
    assert.equal(untouched.chat('Q2ב').load(),null);
  }
});

test('unavailable and malformed tab storage do not break a worksheet or invent history', () => {
  const blocked = createRamziReaderSession(source,{getItem(){throw Error('private mode');},setItem(){throw Error('full');}});
  const state = {history:[],draft:'טיוטה',unanswered:''};
  assert.equal(blocked.chat('Q1א').load(),null);
  blocked.chat('Q1א').save(state);
  assert.deepEqual(blocked.chat('Q1א').load(),state);
  for (const raw of ['{broken', JSON.stringify({page:0,exerciseId:null,zoomed:false}),
    JSON.stringify({history:[{role:'assistant',content:'incomplete exchange'}],draft:'x',unanswered:''})]) {
    const session = createRamziReaderSession(source,{getItem:()=>raw,setItem:()=>{}});
    assert.equal(session.getView(),null);
    assert.equal(session.chat('Q1א').load(),null);
    assert.equal(session.getHint('Q1א'),null);
  }
});

test('bounds long saved conversations at complete exchanges and preserves the most recent answer', () => {
  const storage = tabStorage();
  const section = createRamziReaderSession(source,storage).chat('Q1א');
  const history: RamziHistoryTurn[] = [];
  for (let i=0; i<120; i++) history.push({role:'user',content:'שאלה '+i},
    {role:'assistant',content:'תשובה '+i+' '+ 'א'.repeat(3000)});
  section.save({history,draft:'',unanswered:''});
  const saved = createRamziReaderSession(source,storage).chat('Q1א').load()!;
  assert(saved.history.length < history.length);
  assert.deepEqual(saved.history,history.slice(-saved.history.length));
  assert.equal(saved.history[0].role,'user');
  assert.deepEqual(saved.history.at(-1),history.at(-1));
});
