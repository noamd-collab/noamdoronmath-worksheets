(function(){
 'use strict';
 var catalog=window.NOAM_LEARNING_CATALOG||[],Core=window.NoamLearningCore;if(!catalog.length||!Core)return;
 var cfg=window.NOAM_LEARNING_CONFIG||{},portal=new URL('learning.html',location.href).href;
 // OAuth redirect must be same-origin (or exact fixed origin) so PKCE verifier stays on this origin.
 // GitHub Pages callback alone does NOT establish a Headless session.
 var AuthRedirect=window.NoamLearningAuthRedirect;
 var byId=new Map(catalog.map(function(x){return[x.id,x];})),client=null,engine,portalMode=!!document.getElementById('learning-app'),embedded=window.self!==window.top;
 var signInRequested=false,signInPending=false,entryUrl=new URL(location.href);
 // Only an explicit portal link starts Google sign-in. Consume it before any redirect so Back/reload cannot start a loop.
 if(portalMode&&entryUrl.searchParams.get('signin')==='google'){
  signInRequested=!embedded&&!entryUrl.searchParams.has('code')&&!entryUrl.searchParams.has('error')&&!/^#.*(?:error|access_token)=/.test(entryUrl.hash);
  entryUrl.searchParams.delete('signin');history.replaceState(null,'',entryUrl.pathname+entryUrl.search+entryUrl.hash);
 }
 var storage;try{storage=localStorage;}catch(e){storage={getItem:function(){throw e;},setItem:function(){throw e;},removeItem:function(){throw e;}};}
 function makeClient(){if(!(cfg.googleEnabled&&window.supabase&&!embedded))return null;try{return window.NoamGoogleClient||(window.NoamGoogleClient=window.supabase.createClient(cfg.url,cfg.key,{auth:{flowType:'pkce',storageKey:'noam-learning-auth-v1',detectSessionInUrl:portalMode,persistSession:true,autoRefreshToken:true}}));}catch(e){return null;}}
 client=makeClient();
 engine=Core.create({catalog:catalog,storage:storage,client:client});
 var message=document.createElement('p');message.className='nl-message';message.setAttribute('role','status');message.setAttribute('aria-live','polite');
 function el(tag,text,cls){var e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
 function button(text,fn,cls){var b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;}
 function link(text,href){var a=el('a',text);a.href=href;return a;}
 function tell(text){message.textContent=text;}
 function fail(){tell('השינוי לא נשמר. בדקו את החיבור ונסו שוב. אפשר להמשיך לפתוח ולתרגל את כל הדפים.');}
 async function signInWithGoogle(){
  if(signInPending||engine.snapshot().user)return;
  if(window.NoamSiteAuth){try{await window.NoamSiteAuth.signIn();}catch(e){tell('לא הצלחנו לפתוח את הכניסה בגוגל. אפשר להמשיך ללא כניסה.');}return;}
  if(!client){
   if(signInPending||!window.NoamEnsureSupabase)return;
   signInPending=true;renderAuth();
   window.NoamEnsureSupabase(function(){
    signInPending=false;
    adoptClient(makeClient());
    if(!client){renderAuth();tell('חיבור Google אינו זמין כרגע. אפשר להמשיך במעקב המקומי ולנסות שוב לאחר רענון.');return;}
    signInWithGoogle();
   });
   return;
  }
  if(signInPending||engine.snapshot().user)return;
  signInPending=true;renderAuth();
  try{
   var resolved=AuthRedirect&&AuthRedirect.resolveAuthRedirectTo
    ?AuthRedirect.resolveAuthRedirectTo(cfg,location.href)
    :{ok:true,redirectTo:new URL('learning.html',location.href).href};
   if(!resolved.ok){throw new Error(resolved.error||'AUTH_REDIRECT');}
   var r=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:resolved.redirectTo,queryParams:{prompt:'select_account'}}});
   if(r.error)throw r.error;
  }
  catch(e){signInPending=false;renderAuth();tell('לא הצלחנו לפתוח את הכניסה בגוגל. אפשר להמשיך ללא כניסה.');}
 }
 function openPdf(item){
  var retiredPages = typeof window !== 'undefined' ? window.NOAM_RETIRED_SHEET_PAGES : null;
  var retiredPage = retiredPages && retiredPages[String(item.pdf || '').toLowerCase()];
  if (retiredPage) return retiredPage;
  var raw=item.pdf,full=/^https:\/\//.test(raw)?raw:'https://static.wixstatic.com/ugd/d8e7ad_'+raw+'.pdf';
  if(item.g<7||!item.x)return full;
  var u=new URL('worksheet-viewer-noam.html',location.href),p=u.searchParams;
  p.set('g',item.sourceGrade||item.g);p.set('x',item.sourcePrefix||item.x);p.set('lv',item.viewerLevel||(item.l==='one'?'b':item.l));p.set('pdf',raw);p.set('t',item.sourceTitle||item.title);p.set('topic',item.parent);p.set('back',new URL('learning.html',location.href).pathname);
  var edition=item.editionId||'legacy';
  if(edition!=='legacy')p.set('edition',edition);
  catalog.filter(function(x){return x.g===item.g&&x.t===item.t&&(x.editionId||'legacy')===edition;}).forEach(function(x){if(x.l!=='one')p.set('p'+x.l,x.pdf);});return u.href;
 }
 function viewerLearningItem(params){
  var edition=params.has('edition')?params.get('edition'):'legacy';
  if(!edition)return undefined;
  var direct=catalog.find(function(item){
   if((item.editionId||'legacy')!==edition||item.g!==Number(params.get('g'))||item.pdf!==params.get('pdf')||(item.l!==params.get('lv')&&item.l!=='one'))return false;
   // A new edition never borrows another package's progress identity.
   return edition==='legacy'||(item.sourcePrefix||item.x)===params.get('x');
  });
  var topic=Number(params.get('topic'));
  if(!direct || edition!=='legacy' || !topic || direct.parent===topic || direct.x!==params.get('x'))return direct;
  // A review topic opens the source PDF while keeping progress in the selected topic.
  var placements=catalog.filter(function(item){
   return item.trackPlacementProgress===true && !item.editionId && item.parent===topic && item.sourceGrade===direct.g &&
    item.sourcePrefix===direct.x && item.pdf===direct.pdf && item.l===direct.l;
  });
  return placements.length===1?placements[0]:direct;
 }
 function controls(item){var box=el('div',undefined,'nl-controls');box.dataset.learningId=item.id;box.setAttribute('role','group');box.setAttribute('aria-label',item.title+' — '+item.label+' — מצב עבודה');
  Object.keys(Core.states).forEach(function(s){var b=button(Core.states[s],function(){engine.change(item.id,s).then(function(){tell(engine.snapshot().user?'המצב נשמר בחשבון.':'המצב נשמר במכשיר הזה. אין צורך להתחבר.');}).catch(fail);});b.dataset.status=s;b.setAttribute('aria-pressed','false');box.append(b);});
  var undo=button('ביטול סימון',function(){engine.change(item.id,null).then(function(){tell('הסימון הוסר.');}).catch(fail);},'nl-reset');undo.dataset.status='';box.append(undo);return box;
 }
 function refreshControls(){var s=engine.snapshot();document.querySelectorAll('[data-learning-id]').forEach(function(box){var id=box.dataset.learningId,row=s.rows[id];box.querySelectorAll('button[data-status]').forEach(function(b){b.setAttribute('aria-pressed',String(!!row&&row.status===b.dataset.status));b.disabled=!s.ready||!!s.user&&!s.cloudReady||s.pending.includes(id)||s.pending.includes('*');if(!b.dataset.status)b.hidden=!row;});});}
 var authBox=el('section',undefined,'nl-account');authBox.setAttribute('aria-label','שמירת התקדמות');
 function renderAuth(){var s=engine.snapshot();authBox.replaceChildren();
  if(!s.ready){authBox.append(el('p','בודקים את החיבור לחשבון… התרגול פתוח כרגיל.'));return;}
  if(s.user){authBox.append(el('p','מחוברים: '+s.user.email));authBox.append(el('p',s.cloudReady?'ההתקדמות נשמרת בחשבון וניתן להמשיך ממכשיר אחר.':'ממתינים לטעינת ההתקדמות מהחשבון.'));
   authBox.append(button('רענון ההתקדמות',function(){engine.refresh().catch(fail);}));
   if(s.guestCount)authBox.append(button('הוספת הסימונים מהמכשיר לחשבון',function(){if(!confirm('להוסיף לחשבון הנוכחי את הסימונים המקומיים? סימונים שכבר קיימים בחשבון לא יוחלפו.'))return;engine.importGuest().then(function(){tell('הסימונים החסרים נוספו לחשבון. העותק המקומי נשאר במכשיר.');}).catch(fail);}));
   authBox.append(button('התנתקות',async function(){if(window.NoamSiteAuth){try{await window.NoamSiteAuth.signOut();}catch(e){fail();}return;}var r=await client.auth.signOut({scope:'local'});if(r.error){fail();return;}tell('התנתקתם. מוצגים כעת רק הסימונים המקומיים במכשיר.');},'nl-legacy-logout'));
  }else{
   authBox.append(el('strong','אפשר לעבוד כאן בלי להתחבר.'));
   authBox.append(el('p','סימוני העבודה נשמרים בדפדפן הזה. במחשב משותף כדאי למחוק אותם בסיום.'));
   if(embedded){var a=link('פתיחת הלמידה שלי בחלון מלא',portal);a.target='_blank';a.rel='noopener';authBox.append(a);}
   else if(client||(cfg.googleEnabled&&!embedded&&window.NoamEnsureSupabase)){var b=button(signInPending?'פותחים את הכניסה עם Google…':'המשך עם Google',signInWithGoogle,'nl-google');b.disabled=signInPending;authBox.append(b,el('small','הכניסה אופציונלית ומאפשרת שמירה בין מכשירים. שם, כתובת דוא״ל ומזהה חשבון משמשים לזיהוי. איננו מבקשים גישה ל־Gmail או ל־Drive.'));}
   else authBox.append(el('small',cfg.googleEnabled?'חיבור Google אינו זמין כרגע. אפשר להמשיך במעקב המקומי ולנסות שוב לאחר רענון.':'שמירה בין מכשירים עם Google נמצאת בהכנה. המעקב במכשיר כבר זמין ללא כניסה.'));
  }
 }
 var cards=null,filter=null,search=null;
 function card(item,row){var a=el('article',undefined,'nl-card'),h=el('h2',item.title);a.append(el('p','כיתה '+('אבגדהוזחט'[item.g-1])+'׳ · '+item.label,'nl-meta'),h);
  var pdf=link('פתיחת דף העבודה',openPdf(item));pdf.target='_blank';pdf.rel='noopener noreferrer';a.append(pdf);
  if(row)a.append(el('p',Core.states[row.status]+' · עודכן '+new Date(row.updated_at).toLocaleDateString('he-IL'),'nl-meta'));
  a.append(controls(item));return a;
 }
 function renderPortal(){if(!cards)return;var s=engine.snapshot(),term=search.value.trim(),mode=filter.value;
  var rows=catalog.filter(function(x){var r=s.rows[x.id];return (mode==='all'||mode==='saved'&&r||r&&r.status===mode)&&(!term||(x.title+' '+x.label+' כיתה '+('אבגדהוזחט'[x.g-1])+'׳').includes(term));});
  rows.sort(function(a,b){return Date.parse((s.rows[b.id]||{}).updated_at||0)-Date.parse((s.rows[a.id]||{}).updated_at||0)||a.g-b.g||a.t-b.t;});
  cards.replaceChildren();document.getElementById('nl-count').textContent=rows.length===1?'דף עבודה אחד':rows.length+' דפי עבודה';
  if(!rows.length)cards.append(el('p',mode==='all'?'לא נמצאו דפים. נסו מילת חיפוש אחרת.':'עדיין אין כאן סימונים. בחרו ״כל הדפים״ או סמנו מצב עבודה במאגר.','nl-empty'));
  var chosen=new URL(location.href).searchParams.get('worksheet');if(chosen&&byId.has(chosen)&&!document.getElementById('nl-chosen')){var chosenBox=el('section');chosenBox.id='nl-chosen';chosenBox.append(el('h2','הדף שבחרתם'),card(byId.get(chosen),s.rows[chosen]));cards.before(chosenBox);}
  var page=rows.slice(0,60);page.forEach(function(x){cards.append(card(x,s.rows[x.id]));});
  if(rows.length>60)cards.append(el('p','מוצגים 60 הדפים הראשונים. השתמשו בחיפוש כדי לצמצם את הרשימה.'));
 }
 if(portalMode){var app=document.getElementById('learning-app');app.append(authBox,message);
  var bar=el('div',undefined,'nl-filters'),label=el('label','הצגת דפים ');filter=el('select');filter.setAttribute('aria-label','סינון מצב עבודה');
  [['saved','הדפים שלי'],['started','התחלתי'],['completed','סיימתי'],['review','צריך עוד תרגול'],['all','כל הדפים']].forEach(function(p){var o=el('option',p[1]);o.value=p[0];filter.append(o);});label.append(filter);
  search=el('input');search.type='search';search.placeholder='חיפוש נושא או כיתה';search.setAttribute('aria-label','חיפוש בדפי הלמידה');bar.append(label,search);app.append(bar);
  var count=el('p');count.id='nl-count';count.setAttribute('role','status');app.append(count);cards=el('div',undefined,'nl-cards');app.append(cards);
  filter.addEventListener('change',function(){renderPortal();refreshControls();});search.addEventListener('input',function(){renderPortal();refreshControls();});
  var footer=el('section',undefined,'nl-data');footer.append(el('h2','המידע שלי'));
  footer.append(button('הורדת ההתקדמות שלי',function(){var s=engine.snapshot();var entries=Object.entries(s.rows).map(function(p){var x=byId.get(p[0]);return{worksheet:p[0],title:x.title,grade:x.g,level:x.label,status:p[1].status,updated_at:p[1].updated_at};});var u=URL.createObjectURL(new Blob([JSON.stringify({exported_at:new Date().toISOString(),progress:entries},null,2)],{type:'application/json'}));var a=link('',u);a.download='noam-learning-progress.json';a.click();setTimeout(function(){URL.revokeObjectURL(u);},1000);}));
  footer.append(button('מחיקת סימוני ההתקדמות',function(){var s=engine.snapshot();if(!confirm(s.user?'למחוק את כל סימוני ההתקדמות בחשבון? הפעולה תסיר אותם גם מהמכשירים האחרים.':'למחוק את כל סימוני ההתקדמות בדפדפן הזה?'))return;engine.clear().then(function(){tell('סימוני ההתקדמות נמחקו.');}).catch(fail);}));app.append(footer);
 }else if(document.getElementById('list')){
  var bar=el('div',undefined,'nl-launch');var a=link('הלמידה שלי',portal);a.target='_blank';a.rel='noopener';bar.append(a,el('small','מעקב עבודה אישי · אפשר גם ללא כניסה'));document.querySelector('.toolbar').before(bar);
  var info=el('details',undefined,'nl-account-details');info.append(el('summary','על שמירת ההתקדמות'),authBox);bar.after(info,message);
  var original=levelLinksHTML;
  levelLinksHTML=function(topic,grade){var html=original(topic,grade),items=catalog.filter(function(x){return x.g===grade&&x.t===topic.id;});
   var details=el('details',undefined,'nl-topic-progress');details.append(el('summary','סימון מצב עבודה'+(topic.parent?' — '+topic.t:'')));
   items.forEach(function(item){var group=el('div',undefined,'nl-level-progress');group.append(el('strong',item.label),controls(item));details.append(group);});
   return html+(items.length?details.outerHTML:'');
  };
  // Generated catalog cards use delegated events, so keyboard and mouse both work after filters rerender.
  document.getElementById('list').addEventListener('click',function(e){var b=e.target.closest('[data-learning-id] button[data-status]');if(!b)return;var id=b.closest('[data-learning-id]').dataset.learningId;engine.change(id,b.dataset.status||null).then(function(){tell(engine.snapshot().user?'המצב נשמר בחשבון.':'המצב נשמר במכשיר הזה.');}).catch(fail);});
  var oldRender=render;render=function(){oldRender();refreshControls();};render();
 }else{
  var p=new URL(location.href).searchParams,item=viewerLearningItem(p);
  var nav=document.querySelector('.header-actions')||document.querySelector('header');
  if(nav){var a=link('הלמידה שלי',portal);a.className='nl-viewer-link';nav.append(a);}
  if(item){var holder=el('details',undefined,'nl-viewer-progress');holder.append(el('summary','מצב העבודה שלי'),controls(item),authBox,message);var main=document.querySelector('main');main.before(holder);}
 }
 function update(){var active=document.activeElement,box=active&&active.closest('[data-learning-id]'),id=box&&box.dataset.learningId,status=active&&active.dataset.status;renderAuth();renderPortal();refreshControls();if(id&&status!==undefined){var target=document.querySelector('[data-learning-id="'+id+'"] button[data-status="'+status+'"]');if(target&&!target.disabled&&!target.hidden)target.focus({preventScroll:true});}}
 var authWired=false;
 function wireAuth(){if(!client||authWired)return;authWired=true;
  client.auth.onAuthStateChange(function(event,session){
   if(event==='SIGNED_OUT'&&window.NoamSiteAuth){if(!window.NoamSiteAuth.isChanging())window.NoamSiteAuth.externalSignOut().catch(function(){});}
   else if(event==='SIGNED_OUT')fetch('/api/teacherSession',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout'}),credentials:'same-origin',cache:'no-store'}).catch(function(){});
   setTimeout(function(){engine.setUser(session&&session.user).catch(fail);},0);
  });
  client.auth.getSession().then(async function(r){if(r.error){tell('החיבור לחשבון אינו זמין. נסו לרענן את הדף.');}await engine.setUser(r.data&&r.data.session&&r.data.session.user);if(signInRequested&&!r.error)await signInWithGoogle();}).catch(fail);
  if(new URL(location.href).searchParams.has('code')){
   client.auth.getSession().finally(function(){
    var u=new URL(location.href);
    u.searchParams.delete('code');
    u.searchParams.delete('state');
    history.replaceState(null,'',u.pathname+u.search);
   });
  }
 }
 function adoptClient(next){if(!next)return;client=next;engine=Core.create({catalog:catalog,storage:storage,client:client});engine.subscribe(update);wireAuth();update();}
 engine.subscribe(update);update();
 window.addEventListener('storage',function(e){
  if(e.key===Core.storageKey)engine.storageChanged();
  if(!client&&e.key&&e.key.indexOf('noam-learning-auth-v1')!==-1&&window.NoamEnsureSupabase){
   window.NoamEnsureSupabase(function(){adoptClient(makeClient());});
  }
 });
 window.addEventListener('pageshow',function(e){if(e.persisted&&signInPending){signInPending=false;renderAuth();}});
 wireAuth();
})();
