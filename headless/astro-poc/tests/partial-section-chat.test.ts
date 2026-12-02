import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseHTML } from 'linkedom';
import { openSectionChat, type AskSection } from '../src/scripts/partialWorksheetSectionChat.ts';

const markup = readFileSync(new URL('../src/pages/ramzi-partial.astro',import.meta.url),'utf8');

function fixture() {
  const {document} = parseHTML('<html><body>'+markup.slice(markup.indexOf('<section id="hints"'),markup.indexOf('</section>')+10)+'</body></html>');
  const root = document.querySelector<HTMLElement>('#section-chat')!;
  const form = root.querySelector<HTMLFormElement>('form')!;
  const input = root.querySelector<HTMLInputElement>('input')!;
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
  close();
});
