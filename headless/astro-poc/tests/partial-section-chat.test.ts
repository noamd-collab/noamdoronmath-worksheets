import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseHTML } from 'linkedom';
import { createRamziReaderSession } from '../src/lib/partialRamziSession';
import { openSectionChat, type AskSection } from '../src/scripts/partialWorksheetSectionChat.ts';

// The deployed reader no longer includes a chat form. Keep testing the
// dormant chat component and its session handling in an isolated DOM.
const markup = `<html><body>
  <div id="section-chat" hidden>
    <div id="chat-exchange"></div>
    <form id="chat-form">
      <textarea id="chat-question" maxlength="700"></textarea>
      <button id="chat-send" type="submit"></button>
    </form>
    <div id="chat-challenge"></div>
    <p id="chat-status" role="status"></p>
  </div>
  <div id="feedback"></div>
</body></html>`;

function fixture() {
  const {document} = parseHTML(markup);
  const root = document.querySelector<HTMLElement>('#section-chat')!;
  const form = root.querySelector<HTMLFormElement>('form')!;
  const input = root.querySelector<HTMLTextAreaElement>('#chat-question')!;
  const send = root.querySelector<HTMLButtonElement>('#chat-send')!;
  const feedback = document.querySelector<HTMLElement>('#feedback')!;
  const submit = (value:string) => {
    input.value = value;
    return form.onsubmit!.call(form,{preventDefault(){}} as SubmitEvent);
  };
  return {root,send,input,submit,feedback};
}

test('asks only on submit, orders question and reply, and isolates one section’s in-memory history', async () => {
  const {root,send,input,submit,feedback} = fixture();
  const calls: Parameters<AskSection>[] = [];
  const ask: AskSection = async (...args) => {calls.push(args); return 'כך בודקים <b>לפי הסעיף</b>';};
  const close = openSectionChat(root,ask,feedback,() => { feedback.hidden = false; });
  assert.equal(calls.length,0);
  await submit('   ');
  assert.equal(calls.length,0);
  await submit('מדוע?');
  assert.equal(input.value,'');
  assert.deepEqual(calls[0][1],[]);
  assert.equal(root.querySelector('#chat-exchange b'),null);
  assert.match(root.querySelector('#chat-exchange')!.textContent!,/מדוע.*כך בודקים/);
  assert.equal(send.disabled,false);
  await submit('ומה עכשיו?');
  assert.deepEqual(calls[1][1],[{role:'user', content:'מדוע?'},{role:'assistant',content:'כך בודקים <b>לפי הסעיף</b>'}]);
  close();
  assert.equal(calls[1][2].aborted,true);
  assert.equal(root.querySelector('#chat-exchange')!.childElementCount,0);
  const closeNext = openSectionChat(root,ask,feedback,()=>{});
  await submit('שאלה בסעיף הבא');
  assert.deepEqual(calls[2][1],[]);
  closeNext();
});

test('rejects duplicate sends and a late reply after a different section is opened', async () => {
  const {root,send,submit,feedback} = fixture();
  let resolve!: (value:string) => void;
  let previousCalls = 0;
  let oldChallenge: HTMLElement | undefined;
  const close = openSectionChat(root,(_q,_h,_signal,host) => {
    previousCalls++;
    oldChallenge = host;
    return new Promise(done=>{resolve=done;});
  },feedback,()=> assert.fail('inactive reply reached the panel'));
  const pending = submit('שאלה ישנה');
  await submit('שאלה כפולה');
  assert.equal(previousCalls,1);
  assert.equal(send.disabled,true);
  close();
  const closeNext = openSectionChat(root,async () => 'תשובת הסעיף החדש',feedback,()=>{});
  assert.equal(root.contains(oldChallenge!),false);
  await submit('שאלה חדשה');
  resolve('תשובת הסעיף הישן');
  await pending;
  assert.match(root.textContent!,/תשובת הסעיף החדש/);
  assert.doesNotMatch(root.textContent!,/שאלה ישנה|תשובת הסעיף הישן/);
  closeNext();
});

test('restores the unsent draft when a request fails and permits a retry', async () => {
  const {root,input,submit,feedback} = fixture();
  let first = true;
  const close = openSectionChat(root,async (_q,history) => {
    assert.equal(history.length,0);
    if (first) {first=false;throw new Error('unavailable');}
    return 'תשובה';
  },feedback,()=>{});
  await submit('איך ממשיכים?');
  assert.equal(input.value,'איך ממשיכים?');
  assert.match(root.querySelector('[role=status]')!.textContent!,/אפשר לשלוח שוב/);
  await submit(input.value);
  assert.equal(root.querySelector('[role=status]')!.textContent,'');
  assert.equal(root.querySelector('#chat-exchange')!.childElementCount,2);
  close();
});

const source = {pdfId:'slope', pdfSha256:'digest', editionId:'edition'};
function tabStorage() {
  const values = new Map<string,string>();
  return {getItem:(key:string) => values.get(key) ?? null, setItem:(key:string,value:string) => values.set(key,value)};
}

test('returning to the exact section restores its draft, transcript and feedback and continues the same conversation', async () => {
  const storage = tabStorage();
  const first = fixture();
  const close = openSectionChat(first.root,async () => 'מתחילים בציר האופקי.',first.feedback,()=>{},
    createRamziReaderSession(source,storage).chat('Q1א'));
  await first.submit('מה קוראים קודם?');
  first.input.value = 'ואיך ממשיכים?';
  first.input.dispatchEvent(new first.root.ownerDocument.defaultView!.Event('input'));
  close();
  close(); // Dismissing the already-closed panel during navigation must not erase its draft.
  const second = fixture();
  const calls: Parameters<AskSection>[] = [];
  second.feedback.hidden = true;
  const closeAgain = openSectionChat(second.root,async (...args) => {
    calls.push(args); return 'אחר כך עוברים לציר האנכי.';
  },second.feedback,() => { second.feedback.hidden = false; },createRamziReaderSession(source,storage).chat('Q1א'));
  assert.equal(calls.length,0);
  assert.equal(second.feedback.hidden,false);
  assert.equal(second.input.value,'ואיך ממשיכים?');
  assert.match(second.root.querySelector('#chat-exchange')!.textContent!, /מה קוראים קודם.*מתחילים בציר האופקי/);
  await second.submit(second.input.value);
  assert.deepEqual(calls[0][1],[{role:'user',content:'מה קוראים קודם?'},{role:'assistant',content:'מתחילים בציר האופקי.'}]);
  closeAgain();
  const nextPart = createRamziReaderSession(source,storage).chat('Q1ב');
  assert.equal(nextPart.load(),null);
});

test('browser Back during a pending answer restores the unsent question; Forward never transmits it automatically', async () => {
  const storage = tabStorage();
  const f = fixture();
  const calls: Parameters<AskSection>[] = [];
  let settle!: (value:string) => void;
  const close = openSectionChat(f.root,async (...args) => {
    calls.push(args);
    return calls.length === 1 ? new Promise(done => {settle=done;}) : 'תשובה לסעיף הנבחר';
  },f.feedback,()=>{},createRamziReaderSession(source,storage).chat('Q1א'));
  const firstRequest = f.submit('למה מתחילים כאן?');
  f.root.ownerDocument.defaultView!.dispatchEvent(new f.root.ownerDocument.defaultView!.Event('pagehide'));
  f.root.ownerDocument.defaultView!.dispatchEvent(new f.root.ownerDocument.defaultView!.Event('pageshow'));
  assert.equal(calls[0][2].aborted,true);
  assert.equal(calls.length,1);
  assert.equal(f.send.disabled,false);
  assert.equal(f.input.value,'למה מתחילים כאן?');
  assert.equal(f.root.querySelector('#chat-exchange')!.childElementCount,0);
  settle('תשובה שהתיישנה');
  await firstRequest;
  assert.doesNotMatch(f.root.textContent!,/תשובה שהתיישנה/);
  await f.submit(f.input.value);
  assert.deepEqual(calls[1][1],[]);
  assert.equal(f.root.querySelector('#chat-exchange')!.childElementCount,2);
  close();
});

test('closing before an answer preserves the interrupted question as well as a separate follow-up draft', async () => {
  const storage = tabStorage();
  const f = fixture();
  let settle!: (value:string) => void;
  const close = openSectionChat(f.root,() => new Promise(done => {settle=done;}),f.feedback,()=>{},
    createRamziReaderSession(source,storage).chat('Q1א'));
  const request = f.submit('שאלה ראשונה');
  f.input.value = 'טיוטה אחרת';
  close();
  const again = fixture();
  const closeAgain = openSectionChat(again.root,async () => assert.fail('restoration must not call Site 2'),again.feedback,()=>{},
    createRamziReaderSession(source,storage).chat('Q1א'));
  assert.equal(again.input.value,'טיוטה אחרת');
  assert.match(again.root.querySelector('#chat-status')!.textContent!, /שאלה ראשונה/);
  assert.equal(again.feedback.hidden,true);
  settle('תשובה ישנה');
  await request;
  assert.deepEqual(createRamziReaderSession(source,storage).chat('Q1א').load(),{history:[],draft:'טיוטה אחרת',unanswered:'שאלה ראשונה'});
  closeAgain();
});

test('returning to an older browser history entry loads newer exchanges from the same tab', async () => {
  const storage = tabStorage();
  const old = fixture();
  const calls: Parameters<AskSection>[] = [];
  const closeOld = openSectionChat(old.root, async (...args) => {
    calls.push(args);
    return 'תשובה ראשונה';
  }, old.feedback, () => {}, createRamziReaderSession(source,storage).chat('Q1א'));
  await old.submit('שאלה ראשונה');
  const oldWindow = old.root.ownerDocument.defaultView!;
  oldWindow.dispatchEvent(new oldWindow.Event('pagehide'));
  const newer = fixture();
  const closeNewer = openSectionChat(newer.root,async () => 'תשובה חדשה',newer.feedback,()=>{},
    createRamziReaderSession(source,storage).chat('Q1א'));
  await newer.submit('שאלה שנייה');
  newer.input.value = 'שאלה שלישית';
  closeNewer();
  oldWindow.dispatchEvent(Object.assign(new oldWindow.Event('pageshow'),{persisted:true}));
  assert.equal(old.input.value,'שאלה שלישית');
  assert.match(old.root.querySelector('#chat-exchange')!.textContent!, /שאלה שנייה.*תשובה חדשה/);
  await old.submit(old.input.value);
  assert.deepEqual(calls[1][1].map(turn => turn.content), ['שאלה ראשונה','תשובה ראשונה','שאלה שנייה','תשובה חדשה']);
  closeOld();
});
