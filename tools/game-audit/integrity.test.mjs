import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {gzipSync} from 'node:zlib';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {games} from './catalog.mjs';
// Synthetic transport fixtures test the gate; they are NEVER live-site evidence.
test('all 16 gates pass exact fixtures; changed legacy inline code fails',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'game-integrity-'));
 const app=path.join(root,'headless/astro-poc');
 const put=(p,s)=>{const dest=path.join(app,p);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,s);};
 const index=JSON.stringify({docs:[{id:'fixture'}]})+'\n';
 put('src/data/search-index.v1.json',index);put('src/data/search-index.v1.json.gz.b64',gzipSync(index).toString('base64'));
 const chunk='// מכונת המשוואות מכונת המשוואות\nconst bonus={both:true};';
 put('dist/_astro/maznayim-2.fixture.js',chunk);
 const lesson='<html><script>window.fixture=1;</script></html>';
 put('src/games/eliyahu-pythagoras.html',lesson);put('src/public-lesson/lesson.html',lesson);
 const payload=path.join(root,'payload.log');fs.writeFileSync(payload,JSON.stringify({ok:true,payloadBodyBytes:10,projectBudgetBytes:100,budgetedPayloadBytes:10}));
 let corrupt=false;
 const server=http.createServer((req,res)=>{
  if(req.url==='/search-index.v1.json'){res.setHeader('content-type','application/json');res.end(index);return;}
  if(req.url==='/_astro/maznayim-2.fixture.js'){res.end(chunk);return;}
  const game=games.find(g=>g.playPath===req.url);
  if(!game){res.statusCode=404;res.end();return;}
  res.end(game.engine==='engine'?'<script src="/_astro/maznayim-2.fixture.js"></script>':corrupt&&game.slug==='kefel-mekutsar-2'?lesson.replace('fixture=1','fixture=2'):lesson);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const run=()=>new Promise((resolve,reject)=>{const p=spawn(process.execPath,[fileURLToPath(new URL('./post-deploy-audit.mjs',import.meta.url)),root,`http://127.0.0.1:${server.address().port}`],{env:{...process.env,PAYLOAD_LOG:payload}});let out='';p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>out+=d);p.on('error',reject);p.on('close',code=>resolve({code,out}));});
 try{
  let r=await run();assert.equal(r.code,0,r.out);assert.match(r.out,/AUDIT PASSED — 16 checks/);assert.match(r.out,/54\/54/);assert.match(r.out,/52\/52/);
  corrupt=true;r=await run();assert.equal(r.code,1,r.out);assert.match(r.out,/FAIL  legacy inline scripts: kefel-mekutsar-2/);
 }finally{await new Promise(r=>server.close(r));fs.rmSync(root,{recursive:true,force:true});}
});
