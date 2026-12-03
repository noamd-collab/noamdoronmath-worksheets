#!/usr/bin/env node
/** Live-only mobile smoke: home menu -> /games -> actual card -> embedded game.
 * Never substitutes local HTML. Saves every error, response failure and screenshot.
 * PUPPETEER_ROOT=<app> BROWSER_PATH=<chrome> node mobile-smoke.mjs --out=<dir>
 */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const args=process.argv.slice(2);
const opt=(n,d)=>args.find(a=>a.startsWith(`--${n}=`))?.slice(n.length+3)??d;
const base=opt('base',process.env.BASE||'https://www.noamdoronmath.co.il').replace(/\/$/,'');
const manifest=JSON.parse(fs.readFileSync(opt('manifest',path.join(here,'catalog-54.json')),'utf8'));
const out=path.resolve(opt('out',path.join(here,'mobile-smoke')));
const requested=opt('slugs','').split(',').filter(Boolean);
if(requested.some(s=>!manifest.games.some(g=>g.slug===s)))throw Error('Unknown requested game slug');
const wanted=manifest.games.filter(g=>!requested.length||requested.includes(g.slug));
const parallel=Math.max(1,Math.min(3,Number(opt('concurrency','1'))));
const delay=Math.max(1000,Number(opt('delay','8000')));
const app=process.env.PUPPETEER_ROOT||path.resolve(here,'../../headless/astro-poc');
const puppeteer=createRequire(path.join(app,'package.json'))('puppeteer-core');
const browserPath=[process.env.BROWSER_PATH,'/Users/noamdoron/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge','/usr/bin/google-chrome'].find(p=>p&&fs.existsSync(p));
if(!browserPath)throw Error('Set BROWSER_PATH to installed Chromium');
fs.mkdirSync(out,{recursive:true});
const viewport={width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true};
const browser=await puppeteer.launch({executablePath:browserPath,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--no-first-run']});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const save=(name,data)=>fs.writeFileSync(path.join(out,name),JSON.stringify(data,null,2)+'\n');
const fresh=async()=>{const p=await browser.newPage();await p.setViewport(viewport);p.setDefaultNavigationTimeout(60000);return p;};
function observe(p){
 const data={pageErrors:[],consoleErrors:[],failedRequests:[],httpErrors:[]};
 p.on('pageerror',e=>data.pageErrors.push(e.stack||e.message));
 p.on('console',m=>{if(m.type()==='error')data.consoleErrors.push({text:m.text(),location:m.location()});});
 p.on('requestfailed',r=>data.failedRequests.push({url:r.url(),reason:r.failure()?.errorText,type:r.resourceType()}));
 p.on('response',r=>{if(r.status()>=400)data.httpErrors.push({url:r.url(),status:r.status(),type:r.request().resourceType()});});
 return data;
}
const result={startedAt:new Date().toISOString(),base,manifestSource:manifest.source,releaseSha:manifest.releaseSha,viewport,userAgent:null,navigation:null,games:[]};
try{
 const p=await fresh();const errors=observe(p);
 result.userAgent=await p.evaluate(()=>navigator.userAgent);
 const home=await p.goto(base+'/',{waitUntil:'networkidle2'});
 await p.waitForSelector('[data-nav-toggle]',{visible:true});
 await p.tap('[data-nav-toggle]');
 await p.waitForFunction(()=>document.querySelector('[data-nav-toggle]')?.getAttribute('aria-expanded')==='true');
 await p.screenshot({path:path.join(out,'phone-menu.png')});
 const href=await p.$eval('#primary-nav a[href="/games"]',a=>a.href);
 await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}),p.tap('#primary-nav a[href="/games"]')]);
 await p.waitForSelector('.games-corner__card');
 const cards=await p.$$eval('.games-corner__card',nodes=>nodes.map(a=>({slug:new URL(a.href).pathname.split('/').pop(),url:a.href,title:a.querySelector('h3')?.textContent.trim(),grade:a.querySelector('.games-corner__grade')?.textContent.trim()})));
 const actual=new Set(cards.map(g=>g.slug));
 const expected=new Set(manifest.games.map(g=>g.slug));
 const missing=[...expected].filter(s=>!actual.has(s));const extra=[...actual].filter(s=>!expected.has(s));
 result.navigation={homeStatus:home?.status(),menuExpanded:true,menuHref:href,catalogUrl:p.url(),catalogCount:cards.length,uniqueCount:actual.size,missing,extra,errors,status:home?.status()===200&&new URL(p.url()).pathname==='/games'&&cards.length===manifest.games.length&&actual.size===cards.length&&!missing.length&&!extra.length?'PASS':'FAIL'};
 save('live-catalog.json',{capturedAt:new Date().toISOString(),source:p.url(),games:cards});
 await p.screenshot({path:path.join(out,'phone-catalog.png')});
 await p.close();
 save('navigation.json',result.navigation);
 let cursor=0,rateLimited=false;
 async function worker(){
  for(;;){if(rateLimited)return;const i=cursor++;if(i>=wanted.length)return;const game=wanted[i];const page=await fresh();const errs=observe(page);const row={...game,startedAt:new Date().toISOString(),status:'FAIL',errors:errs};
   try{
    const catalogResponse=await page.goto(base+'/games',{waitUntil:'domcontentloaded'});
    if(catalogResponse?.status()===429){rateLimited=true;throw Error('CDN HTTP429 on catalog; stop batch, do not bypass');}
    const selector=`.games-corner__card[href="/games/${game.slug}"]`;
    await page.waitForSelector(selector,{visible:true});
    await page.$eval(selector,el=>el.scrollIntoView({block:'center'}));
    const response=await Promise.all([page.waitForNavigation({waitUntil:'networkidle2'}),page.tap(selector)]).then(x=>x[0]);
    row.landingStatus=response?.status();row.landingUrl=page.url();
    if(row.landingStatus===429){rateLimited=true;throw Error('CDN HTTP429 on game; stop batch, do not bypass');}
    let frame;
    if(game.slug==='kefel-mekutsar-2')frame=page.mainFrame();
    else{
      const iframe=await page.waitForSelector('main iframe',{timeout:20000});
      await iframe.evaluate(el=>el.scrollIntoView({block:'start'}));
      frame=await iframe.contentFrame();if(!frame)throw Error('Game iframe has no browsing context');
    }
    await frame.waitForFunction(()=>document.readyState==='complete'&&document.body.innerText.trim().length>40,{timeout:30000});
    if(game.engine==='engine')await frame.waitForFunction(()=>window.__lesson&&window.__lesson.steps.length>0&&window.__lesson.state,{timeout:30000});
    else await frame.waitForFunction(()=>Array.from(document.querySelectorAll('button,input,[role="button"]')).some(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0}),{timeout:30000});
    await pause(1500);
    row.frame=await frame.evaluate(()=>({url:location.href,title:document.title,readyState:document.readyState,heading:document.querySelector('h1,h2')?.textContent.trim(),textLength:document.body.innerText.trim().length,buttons:document.querySelectorAll('button').length,engineReady:!!window.__lesson,steps:window.__lesson?.steps?.length??null,state:window.__lesson?{idx:window.__lesson.state.idx,done:!!window.__lesson.state.done}:null,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),width:innerWidth,height:innerHeight}));
    row.outerOverflow=await page.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth));
    row.screenshot=path.join(out,game.slug+'.png');await page.screenshot({path:row.screenshot});
    const aborted=errs.failedRequests.filter(e=>e.reason==='net::ERR_ABORTED');
    row.navigationAborts=aborted.length;
    row.loadErrors=errs.pageErrors.length+errs.consoleErrors.length+errs.httpErrors.length+errs.failedRequests.filter(e=>e.reason!=='net::ERR_ABORTED').length;
    row.loaded=row.landingStatus===200&&new URL(row.landingUrl).pathname.replace(/\/$/,'')===`/games/${game.slug}`&&row.frame.readyState==='complete'&&(game.engine==='engine'?row.frame.engineReady:row.frame.buttons>0);
    row.status=row.loaded&&row.loadErrors===0?'PASS':'FAIL';
   }catch(e){row.failure=e.stack||e.message;if(rateLimited)row.status='BLOCKED';try{row.screenshot=path.join(out,game.slug+'-failure.png');await page.screenshot({path:row.screenshot});}catch{}}
   finally{if(errs.httpErrors.some(e=>e.status===429))rateLimited=true;row.finishedAt=new Date().toISOString();save(game.slug+'.json',row);result.games[i]=row;console.log(`${i+1}/${wanted.length} ${game.slug} ${row.status} loaded=${!!row.loaded} errors=${row.loadErrors??'unknown'}`);await page.close();await pause(delay);}
  }
 }
 await Promise.all(Array.from({length:parallel},()=>worker()));
 result.rateLimited=rateLimited;
 result.notRun=wanted.filter(g=>!result.games.some(r=>r?.slug===g.slug)).map(g=>g.slug);
}catch(e){result.fatal=e.stack||e.message;}
finally{await browser.close();result.finishedAt=new Date().toISOString();result.counts={requested:wanted.length,tested:result.games.filter(Boolean).length,passed:result.games.filter(g=>g?.status==='PASS').length,loaded:result.games.filter(g=>g?.loaded).length,failed:result.games.filter(g=>g?.status!=='PASS').length};save('summary.json',result);console.log(JSON.stringify({navigation:result.navigation?.status,counts:result.counts,fatal:result.fatal}));}
process.exit(result.navigation?.status==='PASS'&&result.counts.passed===wanted.length&&!result.fatal?0:1);
