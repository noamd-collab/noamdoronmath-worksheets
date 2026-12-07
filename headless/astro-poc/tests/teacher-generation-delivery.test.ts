import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {createHash, webcrypto} from 'node:crypto';
import {readFileSync} from 'node:fs';

const script=readFileSync(new URL('../public/teachers/generation-delivery.js',import.meta.url),'utf8');
const owner='11111111-1111-4111-8111-111111111111', key='22222222-2222-4222-8222-222222222222', id='33333333-3333-4333-8333-333333333333';
const pdf=Buffer.alloc(49152+2,97), word=Buffer.from('word bytes');
function harness({identity=owner, state='SUBSCRIBED'}={}) {
  const callbacks=new Map<string,(value:any)=>void>(), receipts:any[]=[]; let removed=0;
  const channel={
    on(type:string, filter:any, callback:(value:any)=>void) {assert.equal(type,'broadcast');callbacks.set(filter.event,callback);return this;},
    subscribe(callback:(value:string)=>void){callback(state);},
  };
  const client={
    auth:{getSession:async()=>({data:{session:{user:{id:identity},access_token:'test-only'}}})},
    realtime:{setAuth:async(token:string)=>{assert.equal(token,'test-only');}},
    channel(topic:string, options:any){assert.equal(topic,'teacher-delivery:'+owner+':'+key);assert.equal(options.config.private,true);return channel;},
    removeChannel:async(c:any)=>{assert.equal(c,channel);removed++;},
  };
  const window:any={NoamGoogleClient:client};
  vm.runInNewContext(script,{window,crypto:webcrypto,Blob,atob,setTimeout,clearTimeout,AbortSignal,
    fetch:async(url:string,init:RequestInit)=>{assert.equal(url,'/api/teacherGeneration');receipts.push(JSON.parse(String(init.body)));return new Response(null,{status:200});}});
  function send(kind:string, index:number, blob:Buffer, override={}) {
    callbacks.get('worksheet-chunk')!({payload:{v:1,jobId:id,requestKey:key,kind,index,size:blob.length,data:blob.subarray(index*49152,(index+1)*49152).toString('base64'),...override}});
  }
  function sendAll(){send('docx',0,word);send('pdf',1,pdf);send('pdf',0,pdf);send('pdf',1,pdf);}
  const job={id,request_key:key,delivery_mode:'browser-v1',status:'needs_review',result:{automatedChecksPassed:true,checks:[{status:'PASS'}],
    artifacts:[['pdf',pdf],['docx',word]].map(([kind,file])=>({kind,bytes:file.length,sha256:createHash('sha256').update(file).digest('hex')}))}};
  const announce=()=>callbacks.get('worksheet-manifest')!({payload:{v:1,jobId:id,requestKey:key,artifacts:job.result.artifacts}});
  return {open:()=>window.NoamWorksheetDelivery.open(owner,key),send,sendAll,announce,receipts,job,removed:()=>removed};
}
test('a private authenticated subscription accepts out-of-order and identical duplicate frames, verifies both documents and releases its channel',async()=>{
  const h=harness(), receiver=await h.open();h.announce();h.sendAll();
  for(let i=0;!h.receipts.length && i<20;i++)await new Promise(resolve=>setTimeout(resolve,5));
  assert.deepEqual(h.receipts,[{action:'deliveryReceived',id,requestKey:key,artifacts:h.job.result.artifacts}]);
  const files=await receiver.finish(h.job,'טיוטה');
  assert.equal(files[0].name,'טיוטה.pdf'); assert.equal(files[0].blob.type,'application/pdf');
  assert.deepEqual(Buffer.from(await files[0].blob.arrayBuffer()),pdf);
  assert.equal(files[1].name,'טיוטה.docx');assert.deepEqual(Buffer.from(await files[1].blob.arrayBuffer()),word);
  assert.equal(h.removed(),1);receiver.close();assert.equal(h.removed(),1);
});
test('the terminal manifest may arrive before the last frame; a general draft must pass rendering and carry review metadata',async()=>{
  const h=harness(), receiver=await h.open();
  const job={...h.job,result:{...h.job.result,automatedChecksPassed:false,renderingChecksPassed:true,humanReviewRequired:true,authoringProfile:'general-skill-source/v1',checks:[{status:'REVIEW'}]}};
  h.announce();const output=receiver.finish(job,'review');h.sendAll();assert.equal((await output).length,2);
});
test('wrong account or unauthorized channel cannot establish delivery',async()=>{
  const wrong=harness({identity:key});await assert.rejects(wrong.open());assert.equal(wrong.removed(),0);
  const denied=harness({state:'CHANNEL_ERROR'});await assert.rejects(denied.open());assert.equal(denied.removed(),1);
});
test('rejects an unverified result, an incorrect hash, changed duplicate, mixed job, oversized declaration, wrong request or mode',async()=>{
  for(const failure of ['review','sha','duplicate','job','size','request','mode']) {
    const h=harness(),receiver=await h.open(),job=structuredClone(h.job);h.announce();h.sendAll();
    if(failure==='review')job.result.checks[0].status='FAIL';
    if(failure==='sha')job.result.artifacts[1].sha256='b'.repeat(64);
    if(failure==='duplicate')h.send('docx',0,Buffer.alloc(word.length,98));
    if(failure==='job')h.send('docx',0,word,{jobId:owner});
    if(failure==='size')job.result.artifacts[0].bytes=15*1024*1024+1;
    if(failure==='request')job.request_key=owner;
    if(failure==='mode')job.delivery_mode='legacy';
    await assert.rejects(receiver.finish(job,'invalid'),'must reject '+failure);assert.equal(h.removed(),1);
  }
});
test('on tab close an incomplete document releases buffers and never resolves as downloadable', async()=>{
  const h=harness(), receiver=await h.open();h.announce();h.send('pdf',0,pdf);
  const pending=receiver.finish(h.job,'partial');receiver.close();await assert.rejects(pending);assert.equal(h.removed(),1);assert.equal(h.receipts.length,0);
});

test('Chromium receives both documents using the bundled private WebSocket client and submits exact hashes over HTTP', {timeout:25000}, async t=>{
  const {createServer}=await import('node:http');
  const {createRequire}=await import('node:module');
  const {WebSocketServer}=createRequire(import.meta.url)('ws');
  const {default:puppeteer}=await import('puppeteer-core');
  const {resolveTestBrowser}=await import('./helpers/chromium');
  const vendor=readFileSync(new URL('../public/vendor/supabase-2.116.0.js',import.meta.url));
  const files=[{kind:'pdf',bytes:pdf.length,sha256:createHash('sha256').update(pdf).digest('hex')},
    {kind:'docx',bytes:word.length,sha256:createHash('sha256').update(word).digest('hex')}];
  const receipts:any[]=[];
  const server=createServer(async(req,res)=>{
    if(req.url==='/api/teacherGeneration' && req.method==='POST'){
      const body=[];for await(const part of req)body.push(part);
      receipts.push(JSON.parse(Buffer.concat(body).toString()));res.writeHead(200,{'content-type':'application/json'});res.end('{"ok":true}');return;
    }
    if(req.url==='/supabase.js'||req.url==='/delivery.js'){
      res.writeHead(200,{'content-type':'text/javascript'});res.end(req.url==='/supabase.js'?vendor:script);return;
    }
    res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><meta charset=utf-8><script src=/supabase.js></script><script src=/delivery.js></script>');
  });
  const websocket=new WebSocketServer({server});
  let wasPrivate=false, room='',socket:any, v2=false;
  websocket.on('connection',(client:any)=>{
    socket=client;
    client.on('message',(raw:Buffer)=>{
      const value=JSON.parse(raw.toString());v2=Array.isArray(value);
      const [joinRef,ref,topic,event,payload]=v2?value:[value.join_ref,value.ref,value.topic,value.event,value.payload];
      if(event==='phx_join'){room=topic;wasPrivate=payload.config.private===true;}
      const reply={status:'ok',response:{}};
      client.send(JSON.stringify(v2?[joinRef,ref,topic,'phx_reply',reply]:{ref,topic,event:'phx_reply',payload:reply}));
    });
  });
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{for(const client of websocket.clients)client.terminate();websocket.close();server.close();server.closeAllConnections();});
  const browser=await puppeteer.launch({executablePath:resolveTestBrowser(),headless:true});
  t.after(()=>browser.close());const page=await browser.newPage();
  // tsx preserves names of callbacks serialized by Puppeteer.
  await page.evaluateOnNewDocument('window.__name = value => value');
  await page.goto('http://127.0.0.1:'+(server.address() as {port:number}).port);
  const signed=['eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',Buffer.from(JSON.stringify({sub:owner,role:'authenticated',exp:4102444800})).toString('base64url'),'fixture'].join('.');
  await page.evaluate(async(owner,key,signed)=>{
    const w=window as any;
    const client=w.supabase.createClient(location.origin,'fixture-anon',{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    w.NoamGoogleClient={auth:{getSession:async()=>({data:{session:{user:{id:owner},access_token:signed}}})},
      realtime:client.realtime,channel:client.channel.bind(client),removeChannel:client.removeChannel.bind(client)};
    w.receiver=await w.NoamWorksheetDelivery.open(owner,key);
  },owner,key,signed);
  assert.equal(wasPrivate,true);assert.equal(room,'realtime:teacher-delivery:'+owner+':'+key);
  function send(event:string,frame:any){
    const payload={type:'broadcast',event,payload:frame};
    socket.send(JSON.stringify(v2?[null,null,room,'broadcast',payload]:{topic:room,event:'broadcast',payload,ref:null}));
  }
  send('worksheet-manifest',{v:1,jobId:id,requestKey:key,artifacts:files});
  for(const [kind,data,index] of [['pdf',pdf,1],['docx',word,0],['pdf',pdf,0]] as const)
    send('worksheet-chunk',{v:1,jobId:id,requestKey:key,kind,size:data.length,index,data:data.subarray(index*49152,(index+1)*49152).toString('base64')});
  for(let i=0;i<80&&!receipts.length;i++)await new Promise(resolve=>setTimeout(resolve,25));
  assert.deepEqual(receipts,[{action:'deliveryReceived',id,requestKey:key,artifacts:files}]);
  const outputs=await page.evaluate(async(id,key,artifacts)=>{
    const files=await (window as any).receiver.finish({id,request_key:key,delivery_mode:'browser-v1',status:'needs_review',
      result:{automatedChecksPassed:true,checks:[{status:'PASS'}],artifacts}},'draft');
    return await Promise.all(files.map(async(file:{name:string,blob:Blob})=>{
      const url=URL.createObjectURL(file.blob);
      try{return [file.name,(await (await fetch(url)).arrayBuffer()).byteLength];}finally{URL.revokeObjectURL(url);}
    }));
  },id,key,files);
  assert.deepEqual(outputs,[['draft.pdf',pdf.length],['draft.docx',word.length]]);
});
