#!/usr/bin/env node
/** Run every declared game flow. Live and local evidence are always labeled separately.
 * Local HTML is a test fixture, NEVER claimed to be a live URL.
 * Missing flows, missing expected scores, premature finish and errors fail closed.
 */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const args=process.argv.slice(2);
const opt=(n,d)=>args.find(a=>a.startsWith(`--${n}=`))?.slice(n.length+3)??d;
const manifest=JSON.parse(fs.readFileSync(opt('manifest',path.join(here,'catalog-54.json')),'utf8'));
const base=opt('base',process.env.LIVE_BASE||process.env.BASE||'https://www.noamdoronmath.co.il').replace(/\/$/,'');
const target=opt('target','live');if(!['live','local'].includes(target))throw Error('--target must be live or local');
const slugs=opt('slugs','').split(',').filter(Boolean);
if(slugs.some(s=>!manifest.games.some(g=>g.slug===s)))throw Error('Unknown requested slug');
const games=manifest.games.filter(g=>!slugs.length||slugs.includes(g.slug));
games.sort((a,b)=>(b.slug==='maabadat-haparabolot')-(a.slug==='maabadat-haparabolot'));
const out=path.resolve(opt('out',path.join(here,'catalog-results',target)));
const app=path.resolve(process.env.APP_DIR||process.env.PUPPETEER_ROOT||path.join(here,'../../headless/astro-poc'));
const puppeteer=createRequire(path.join(app,'package.json'))('puppeteer-core');
const executablePath=[process.env.BROWSER_PATH,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Users/noamdoron/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge','/usr/bin/google-chrome'].find(p=>p&&fs.existsSync(p));
if(!executablePath)throw Error('No browser; set BROWSER_PATH');
const viewports={phone:{width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true},desktop:{width:1280,height:860,deviceScaleFactor:1}};
const vpNames=opt('vp','phone,desktop').split(',');if(vpNames.some(v=>!viewports[v]))throw Error('Unknown viewport');
const concurrency=Math.max(1,Math.min(4,Number(opt('concurrency',target==='live'?'1':'2'))));
const delay=Math.max(0,Number(opt('delay',target==='live'?'5000':'0')));
const keyboardOnly=opt('keyboard-only','0')==='1';
const pause=ms=>new Promise(r=>setTimeout(r,ms));
fs.mkdirSync(out,{recursive:true});
const digest=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const save=(f,o)=>fs.writeFileSync(path.join(out,f),JSON.stringify(o,null,2)+'\n');
function localPage(game,meta){
 if(game.engine==='legacy'){
  const source=meta.localPath|| (game.slug==='eliyahu-pythagoras'?'src/games/eliyahu-pythagoras.html':null);
  if(!source)throw Error('Legacy local adapter not supplied; local path must be explicit');
  return pathToFileURL(path.resolve(app,source)).href;
 }
 const engine=path.join(app,'src/games/engine');
 const registry=fs.readFileSync(path.join(app,'src/lib/eliyahuGames.ts'),'utf8');
 const at=registry.indexOf(`slug: '${game.slug}'`);if(at<0)throw Error('No registry entry');
 const theme=registry.slice(at).match(/theme:\s*([A-Z]+)/)?.[1];
 const block=registry.match(new RegExp(`const ${theme}: GameTheme = \\{([^}]+)\\}`))?.[1];
 if(!block)throw Error('Theme not found');
 const css=[['ink','ink'],['main','main'],['main-dark','mainDark'],['main-soft','mainSoft'],['main-line','mainLine'],['bg-a','bgA'],['bg-b','bgB'],['bg-c','bgC']].map(([k,v])=>`--${k}:${block.match(new RegExp(`${v}: '(#[0-9a-f]{6})'`))?.[1]}`).join(';');
 const fonts=fs.readFileSync(path.join(engine,'fonts.css'),'utf8').replace(/url\('\.\/fonts\/([^']+)'\)/g,(_,f)=>`url('${pathToFileURL(path.join(engine,'fonts',f)).href}')`).replace(/url\('\/fonts\/([^']+)'\)/g,(_,f)=>`url('${pathToFileURL(path.join(app,'public/fonts',f)).href}')`);
 const html=`<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${game.slug} local fixture</title><style>${fonts}:root{${css}}</style><link rel="stylesheet" href="${pathToFileURL(path.join(engine,'engine.css')).href}"><body><div id="app" dir="rtl" lang="he"></div>${fs.readFileSync(path.join(engine,'mascot.html'),'utf8')}<script src="${pathToFileURL(path.join(engine,'engine.js')).href}"></script><script src="${pathToFileURL(path.join(app,'src/games/specs',game.slug+'.js')).href}"></script></body></html>`;
 const dir=path.join(out,'pages');fs.mkdirSync(dir,{recursive:true});const p=path.join(dir,game.slug+'.html');fs.writeFileSync(p,html);return pathToFileURL(p).href;
}
const summary={startedAt:new Date().toISOString(),target,base,releaseSha:manifest.releaseSha,interactionMode:keyboardOnly?'keyboard-only':'buttons-and-keyboard-no-drag',games:[]};
let cursor=0,rateLimited=false;
async function worker(){
 const browser=await puppeteer.launch({executablePath,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files']});
 try{for(;;){const i=cursor++;if(i>=games.length)return;const game=games[i];const row={slug:game.slug,target,flowPath:path.join(here,'flows',game.slug+'.mjs'),status:'BLOCKED',viewports:{}};
  if(rateLimited){row.reason='Not run after CDN HTTP429';summary.games[i]=row;save(game.slug+'.json',row);continue;}
  try{
   if(!fs.existsSync(row.flowPath))throw Error('Missing flow module; scaffold is not coverage');
   row.flowSha256=digest(row.flowPath);const mod=await import(pathToFileURL(row.flowPath).href);if(typeof mod.default!=='function')throw Error('Missing default flow function');
   const meta=mod.auditMeta||{};row.url=target==='live'?base+(game.playPath||new URL(game.playUrl).pathname):localPage(game,meta);
   row.expectedScore=game.expectedScore??meta.expectedScore??(game.engine==='engine'?320:null);
   for(const vp of vpNames){
    const page=await browser.newPage();await page.setViewport(viewports[vp]);const r={status:'FAIL',logs:[],pageErrors:[],consoleErrors:[],failedRequests:[],httpErrors:[],screenshots:[]};row.viewports[vp]=r;
    page.on('pageerror',e=>r.pageErrors.push(e.stack||e.message));page.on('console',m=>{if(m.type()==='error')r.consoleErrors.push({text:m.text(),location:m.location()});});
    page.on('requestfailed',q=>r.failedRequests.push({url:q.url(),reason:q.failure()?.errorText}));page.on('response',q=>{if(q.status()>=400){r.httpErrors.push({url:q.url(),status:q.status()});if(q.status()===429)rateLimited=true;}});
    try{
     const res=await page.goto(row.url,{waitUntil:'load',timeout:60000});r.httpStatus=res?.status();if(target==='live'&&r.httpStatus!==200)throw Error(`Live page HTTP ${r.httpStatus}`);
     if(meta.readySelector)await page.waitForSelector(meta.readySelector,{visible:true,timeout:30000});
     else await page.waitForFunction(()=>window.__lesson&&window.__lesson.state,{timeout:30000});
     if(keyboardOnly){page.click=async selector=>{const tag=await page.$eval(selector,el=>({tag:el.tagName,type:el.type,disabled:el.disabled,role:el.getAttribute('role')}));if(tag.disabled)throw Error(`Disabled control ${selector}`);if(tag.tag!=='BUTTON'&&!['button','submit','radio','checkbox'].includes(tag.type)&&tag.role!=='button')throw Error(`Keyboard adapter refuses non-button ${selector}`);await page.focus(selector);await page.keyboard.press(['checkbox','radio'].includes(tag.type)?'Space':'Enter');};}
     await page.evaluate(()=>{window.__auditPointerEvents=[];for(const type of ['pointerdown','mousedown','touchstart'])document.addEventListener(type,e=>window.__auditPointerEvents.push({type,target:e.target.id}),true);});
     const shot=async label=>{const p=path.join(out,`${game.slug}-${vp}-${String(label).replace(/[^a-z0-9_-]/gi,'_')}.png`);await page.screenshot({path:p});r.screenshots.push(p);};
     await mod.default(page,{vp,wait:pause,shot,log:m=>r.logs.push(String(m))});
     await pause(200);
     if(typeof mod.verifyFinal==='function')r.final=await mod.verifyFinal(page);
     else r.final=await page.evaluate(meta=>{const L=window.__lesson;if(L)return {score:L.report().total,expectedScore:meta.expectedScore??null,index:L.state.idx,steps:L.steps.length,complete:L.state.idx===L.steps.length-1};const score=meta.scoreSelector?Number(document.querySelector(meta.scoreSelector)?.textContent):null;const el=meta.finalSelector?document.querySelector(meta.finalSelector):null;return {score,expectedScore:meta.expectedScore,complete:!!el&&el.getBoundingClientRect().height>0};},meta);
     const expected=row.expectedScore??r.final.expectedScore;if(typeof expected!=='number')throw Error('No explicit expected full score for legacy game');r.expectedScore=expected;
     r.pointerEvents=await page.evaluate(()=>window.__auditPointerEvents);
     await shot('final');
     if(r.final.score!==expected||!r.final.complete)throw Error(`Incomplete game: ${JSON.stringify(r.final)}, expected ${expected}`);
     if(keyboardOnly&&r.pointerEvents.length)throw Error('Pointer events received in keyboard-only mode');
     if(r.pageErrors.length||r.consoleErrors.length||r.httpErrors.length||r.failedRequests.some(q=>q.reason!=='net::ERR_ABORTED'))throw Error('Browser errors recorded; full details retained');
     r.status='PASS';
    }catch(e){r.failure=e.stack||e.message;r.status=rateLimited?'BLOCKED':'FAIL';try{const p=path.join(out,`${game.slug}-${vp}-failure.png`);await page.screenshot({path:p});r.screenshots.push(p);}catch{}}
    finally{await page.close();await pause(delay);}
    if(rateLimited)break;
   }
   row.status=vpNames.every(v=>row.viewports[v]?.status==='PASS')?'PASS':Object.values(row.viewports).some(r=>r.status==='BLOCKED')?'BLOCKED':'FAIL';
  }catch(e){row.reason=e.stack||e.message;}
  row.finishedAt=new Date().toISOString();summary.games[i]=row;save(game.slug+'.json',row);console.log(`${i+1}/${games.length} ${game.slug} ${row.status} (${target})`);
 }}finally{await browser.close();}
}
await Promise.all(Array.from({length:concurrency},()=>worker()));
summary.finishedAt=new Date().toISOString();summary.counts={requested:games.length,pass:summary.games.filter(g=>g.status==='PASS').length,fail:summary.games.filter(g=>g.status==='FAIL').length,blocked:summary.games.filter(g=>g.status==='BLOCKED').length};save('summary.json',summary);console.log(JSON.stringify(summary.counts));process.exit(summary.counts.pass===games.length?0:1);
