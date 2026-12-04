import assert from 'node:assert/strict';
import { test } from 'node:test';
import { askPartialRamzi } from '../src/lib/partialRamziTutor';

const request = {
  index: {pdfId:'a4530cc5013a48ddace0448e2006bc15', pdfSha256:'3'.repeat(64),
    editionId:'ms-20261119-slo-01-r1', grade:8, level:'a' as const, title:'שיפוע של ישר'},
  item: {id:'G8-T127-A-Q01א', q:1, part:'א'},
  message: ' איך מתחילים? ', history:[],
};
const api = 'https://amiramnoam.wixstudio.com/my-site-2/_functions';
const section = {version:1, pdfId:request.index.pdfId, pdfSha256:request.index.pdfSha256,
  editionId:request.index.editionId, questionNumber:1};
const confirmed = {...section, exerciseId:request.item.id, selectedPart:'א'};

test('validates the selected exercise, grade, level and typed question before loading the bot client', async () => {
  const signal = new AbortController().signal;
  for (const mismatch of [{id: 'G8-T127-A-Q02א'}, {part:'ב'}, {id:'G9-T127-A-Q01א'}, {id:'G8-T127-B-Q01א'}]) {
    await assert.rejects(askPartialRamzi({...request, signal, item:{...request.item,...mismatch}}), /לאמת את הסעיף/);
  }
  await assert.rejects(askPartialRamzi({...request, signal, message:' '}), /700/);
  await assert.rejects(askPartialRamzi({...request, signal:AbortSignal.abort()}), {name:'AbortError'});
});

test('sends one protected turn, supports server-issued challenges, and requires a server-bound answer', async () => {
  const signal = new AbortController().signal;
  const challengeHost = {} as HTMLElement;
  const proof = {provider:'recaptcha-v2'};
  let response: unknown = {ok:true, answer:'  נבדוק את הנתון הראשון. ', worksheetSection:confirmed};
  let posts = 0;
  const history = [{role:'user' as const,content:'ניסיתי לחשב את השיפוע'}];
  const client = {
    async completeChallenge(value:object, host:HTMLElement, options:{signal:AbortSignal}) {
      assert.equal(value, proof); assert.equal(host, challengeHost); assert.equal(options.signal, signal);
      return 'token-from-challenge';
    },
    async postJson(url:string, body:object, options:{signal:AbortSignal;onChallenge:(value:object)=>Promise<string>}) {
      posts++;
      assert.equal(url,api+'/noamImageSolve');
      assert.equal(options.signal,signal);
      assert.deepEqual(body, {worksheetSection:section, exerciseId:request.item.id, selectedPart:'א', grade:8,
        level:'A', topic:request.index.title, helpKind:'free_question', hintIndex:0, studentMessage:request.message.trim(),
        conversationHistory:history, hasStudentAttachments:false});
      assert.equal(await options.onChallenge(proof),'token-from-challenge');
      return response;
    },
  };
  const original = Object.getOwnPropertyDescriptor(globalThis,'window');
  Object.defineProperty(globalThis,'window',{configurable:true,value:{NoamBotClient:{create(options:unknown) {
    assert.deepEqual(options,{api,enabled:true,modelTimeoutMs:20000}); return client;
  }}}});
  try {
    const args = {...request, history, signal, challengeHost};
    assert.equal(await askPartialRamzi(args),'נבדוק את הנתון הראשון.');
    assert.equal(posts,1);
    for (const binding of [undefined, {...confirmed, exerciseId:'G8-T127-A-Q01ב'}, {...confirmed, pdfSha256:'4'.repeat(64)}]) {
      response = {ok:true,answer:'unbound response',worksheetSection:binding};
      await assert.rejects(askPartialRamzi(args), /לאמת את הסעיף/);
    }
    response = {ok:false,answer:'not a response'};
    await assert.rejects(askPartialRamzi(args), /לא התקבלה תשובה/);
  } finally {
    if (original) Object.defineProperty(globalThis,'window',original);
    else Reflect.deleteProperty(globalThis,'window');
  }
});
