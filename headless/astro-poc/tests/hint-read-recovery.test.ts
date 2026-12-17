import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { checkProofs } from '../scripts/check-ramzi-cache-proofs.mjs';
import { loadCatalog } from '../src/lib/catalog/loadCatalog';
import { studentFacingEditions } from '../src/lib/catalog/editions';

const code = readFileSync(new URL('../public/noam-curated-hints.js',import.meta.url),'utf8');
const hash = (x: unknown) => createHash('sha256').update(JSON.stringify(x)).digest('hex');
const id = 'G9-T99-A-Q01א', pdf = '1'.repeat(32), native = 'a'.repeat(64);
const sheet = {pdfHash:pdf,nativeExportSha256:native,prefix:'G9-T99',levelCode:'A',exercises:[{id}]};
const answers = ['בחירת הפעולה','בדיקת הסימן','דרך נוספת לבדיקה'];
const rows = [{exercise_id:id,source_pdf_hash:pdf,source_native_sha256:native,
  hint_1:answers[0],hint_2:answers[1],hint_3:answers[2]}];
const config = {url:'https://fixture.supabase.co',key:'only-for-network'};
const limited = (delay='120')=>new Response(null,{status:429,headers:{'Retry-After':delay}});
const fixtures = JSON.stringify({[pdf]:[hash(sheet),hash([[id,answers]])]});
const testCode = code.replace(/var fullProofs=\{[^;]+\};/, 'var fullProofs='+fixtures+';');

function client(store=new Map<string,string>(),jitter=0.5) {
  let now = Date.UTC(2026,11,17);
  const waits:number[]=[];
  const sessionStorage = {
    get length(){return store.size;},key:(n:number)=>[...store.keys()][n],
    getItem:(key:string)=>store.get(key),setItem:(key:string,v:string)=>store.set(key,v),
    removeItem:(key:string)=>store.delete(key),
  };
  const c:any = {crypto:webcrypto,TextEncoder,AbortController,NOAM_LEARNING_CONFIG:config,sessionStorage,
    Math:Object.create(Math,{random:{value:()=>jitter}}),
    Date:class extends Date{static now(){return now;}},
    setTimeout:(fn:()=>void,ms:number)=>{
      // The per-GET deadline stays armed until the body is consumed.
      if(ms===4000) return 1;
      waits.push(ms);now+=ms;queueMicrotask(fn);return 2;
    },clearTimeout(){}};
  runInNewContext(testCode,c);
  return {bank:c.NoamCuratedHints,store,waits,advance:(n:number)=>{now+=n;},now:()=>now};
}

test('release proof tables cover just the active student PDFs on the two reader paths',()=>{
  const all = new Set<string>();
  for (const {grade,topics} of loadCatalog().grades.filter(g=>[7,8,9].includes(g.grade))) {
    for (const topic of topics) for(const edition of studentFacingEditions(topic,grade)) {
      for(const level of edition.levels) all.add(level.pdfId);
    }
  }
  const checks = checkProofs(undefined);
  assert.equal(checks.full+checks.partial,all.size);
});

test('a class respects Retry-After dates and staggers GETs without starting other actions', async()=>{
  const delays = await Promise.all(Array.from({length:41},async(_,seat)=>{
    const c=client(new Map(),(seat+1)/42);
    const start=c.now();
    let count=0;
    const n=await c.bank.prefetch(sheet,{fetch:async(url:string,opts:RequestInit)=>{
      assert.equal(opts.method,'GET');
      assert.equal(new URL(url).pathname,'/rest/v1/noam_ramzi_hints');
      if(++count===1)return limited(new Date(start+60000).toUTCString());
      assert.equal(c.bank.isRetrying(sheet),true);
      return Response.json(rows);
    }});
    assert.equal(count,2);
    assert.equal(n,1);
    assert.equal(c.bank.isRetrying(sheet),false);
    assert.deepEqual(Array.from(c.bank.get(sheet,id).hints),answers);
    assert.equal(c.waits.length,1);
    return c.waits[0];
  }));
  assert.ok(delays.every(n=>n>=60000&&n<62000));
  assert.ok(new Set(delays).size>1);
});

test('only a complete previously approved map and exact public triplets survive a temporary block',async()=>{
  const a=client();
  await a.bank.readManifest(pdf,async()=>Response.json(sheet));
  assert.equal(await a.bank.prefetch(sheet,{fetch:async()=>Response.json(rows)}),1);
  assert.equal(a.store.size,2);
  assert.ok(!JSON.stringify([...a.store]).includes(config.key));
  const b=client(a.store);
  const recovered=await b.bank.readManifest(pdf,async()=>limited());
  assert.equal(hash(recovered),hash(sheet));
  assert.equal(await b.bank.prefetch(recovered,{fetch:async()=>limited()}),1);
  assert.deepEqual(Array.from(b.bank.get(sheet,id).hints),answers);
  assert.equal(b.waits.length,0);
  for(const [key,value] of a.store){
    a.store.set(key,value.replace(answers[0],'not approved').replace('G9-T99-A-Q01א','G9-T99-A-Q02א'));
  }
  const c=client(a.store);
  await assert.rejects(c.bank.readManifest(pdf,async()=>limited()),{status:429});
  assert.equal(await c.bank.prefetch(sheet,{fetch:async()=>limited()}),0);
  assert.equal(c.bank.get(sheet,id),null);
  assert.equal(c.store.size,0);
});

test('do not revive expired, altered, revoked or cross-origin data',async()=>{
  for(const mode of ['expired','altered','revoked','origin','foreign metadata']){
    const a=client();
    const value=mode==='foreign metadata'?[{...rows[0],note:'private'}]:rows;
    await a.bank.prefetch(sheet,{fetch:async()=>Response.json(value)});
    const b=client(a.store);
    if(mode==='expired')b.advance(15*60*1000);
    if(mode==='altered')for(const [key,v] of a.store)a.store.set(key,v.replace(answers[1],'changed'));
    if(mode==='revoked'){
      await b.bank.prefetch(sheet,{fetch:async()=>Response.json([])});
      b.bank.invalidate(sheet);
    }
    const cfg=mode==='origin'?{...config,url:'https://another.supabase.co'}:config;
    assert.equal(await b.bank.prefetch(sheet,{fetch:async()=>limited(),config:cfg}),0,mode);
    assert.equal(b.bank.get(sheet,id),null);
  }
});

test('bound repeated 429 and prevent a manual retry before the server permits it',async()=>{
  const a=client();
  let gets=0;
  const blocked=async()=>{gets++;return limited('0');};
  await assert.rejects(a.bank.readManifest(pdf,blocked),{status:429});
  assert.equal(gets,5);
  assert.ok(a.waits.reduce((a,b)=>a+b,0)>=60000);
  const slow=async()=>{gets++;return limited();};
  assert.equal(await a.bank.prefetch(sheet,{fetch:slow}),0);
  assert.equal(a.bank.retryAfterMs(sheet),120000);
  a.bank.invalidate(sheet);
  assert.equal(await a.bank.prefetch(sheet,{fetch:slow}),0);
  assert.equal(gets,6);
  a.advance(120000);
  assert.equal(await a.bank.prefetch(sheet,{fetch:async()=>Response.json(rows)}),1);
});
