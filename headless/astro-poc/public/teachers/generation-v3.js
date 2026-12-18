/* Generation eligibility and quota are checked independently by the server. */
(() => {
 'use strict';
 const $ = id => document.getElementById(id), form = $('generation-form');
 if (!form) return;
 const api = '/api/teacherGeneration', logoutButton=document.querySelector('[data-teacher-logout]');
 const curriculumHash='57adca1891cbc2ef333709a6adee18045da23035f9e981f091673d2f8547527b';
 let catalog=[], catalogLoading=null, generalReady=false, legacyReady=false, boundaryLegacy=false, boundaryChapter='', accessDenied=false;
 const labels = {queued:'ממתין ליצירה',authoring:'מכינים את השאלות',checking:'בודקים את התוכן והתשובות',rendering:'מפיקים PDF ו־Word',needs_review:'טיוטה מוכנה לעיון שלך',failed:'היצירה נעצרה בבדיקה'};
 const errors = {GENERATION_COMING_SOON:'יצירת דפים חדשים עם AI: בקרוב!!!',TEACHER_SIGN_IN_REQUIRED:'החיבור פג. יש להתחבר שוב עם Google.',TEACHER_PAYMENT_REQUIRED:'הגישה לכלי המורים היא בתשלום. פרטים ורכישה בעמוד המורים.',TEACHER_ACCESS_DENIED:'כדי להיכנס למחולל יש להתחבר עם חשבון Google מאומת.',GENERATOR_OFFLINE:'מנוע היצירה אינו מחובר כרגע. לא נוצרה בקשה חדשה.',GENERATOR_WAKING:'ממתינים למנוע היצירה. לא נוצרה בקשה חדשה; כשהמנוע יהיה מוכן אפשר יהיה ללחוץ שוב על יצירה.',GENERATION_UNAVAILABLE:'היצירה אינה זמינה כרגע. אפשר לנסות שוב; אותה בקשה לא תיווצר פעמיים.',GENERATION_LIMIT:'נוצלו כל 5 היצירות החינמיות בתקופת ההתנסות. הדפים שהכנתם זמינים ב„הדפים שלי”.',DAILY_GENERATION_LIMIT:'נוצלו כל היצירות היומיות להיום במסלול המנוי שלך. המכסה מתחדשת בחצות לפי שעון ישראל, והדפים שכבר הכנתם זמינים ב„הדפים שלי”.',DAILY_ATTEMPT_LIMIT:'הגעתם למכסה של 6 ניסיונות יצירה להיום. ניסיון שנכשל אינו גורע ממכסת הדפים, ואפשר לנסות שוב מחר מחצות לפי שעון ישראל.',TRIAL_CLOSED:'ההתנסות החינמית אינה פתוחה כעת. אפשר להוריד דפים שכבר הכנתם מ„הדפים שלי”.',GENERATION_ACTIVE:'כבר מכינים עבורך דף. מצב היצירה יופיע בעמוד הזה. אפשר להתחיל דף נוסף כשהוא יסתיים.',BOT_VERIFICATION_FAILED:'אימות הדפדפן לא הושלם. נסה שוב; אם הבעיה נמשכת, יש לאפשר את רכיב Google בדפדפן.',TOPIC_NOT_SUPPORTED_YET:'הנושא או סוג הדף עדיין אינם זמינים ליצירה.',REQUEST_CONFLICT:'הבקשה השתנתה. חזור לפרטים ואשר אותם מחדש.',LESSON_INVALID:'יש לתקן את פרטי השיעור לפני היצירה.'};
 let capabilities = [], online = false, planned = null, requestKey = null, polling = null, clock = null, startedAt = null, busy = false, submitting = false;
 let submittedJobId = null, terminal = false, pollFailures = 0, refreshing = null, initialized = false, dispatchPending = false;
 let wakingUntil = null, wakingChecks = 0, verificationAttempt=null, pendingLink=null, navigationTimer=null;
 let timingStats = null, activeLesson = null, phaseName = null, phaseEnteredAt = null, workerDegraded = false;
 const field = name => form.elements.namedItem(name);
 const steps=Array.from(form.querySelectorAll('[data-generation-step]')), stepNames=['כיתה','נושא','רמה','השיעור'];
 let step=0, restorePending=true, attempted=false, receiptChecks=0;
 const draftKey='teacher-generation-draft-v1', owner=form.dataset.draftOwner;
 const draftFields=['gradeNumber','topicId','level','questionCount','minutes','lessonGoal','lastLesson','alreadyLearned','boundaryMaxDividend','boundarySignedNumbers'];
 const uuid=value=>typeof value==='string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
 function forgetDraft() {try {window.sessionStorage.removeItem(draftKey);} catch (_) {}}
 function saveDraft() {
  if(!uuid(owner) || !initialized || accessDenied || logoutButton?.disabled)return;
  restorePending=false;
  const values=Object.fromEntries(draftFields.map(name=>[name,field(name).value]));
  const checked=Array.from(form.querySelectorAll('[type=checkbox]:checked'),input=>input.value);
  const draft={owner,curriculumHash,values,checked,step,version:planned?.version,requestKey,submittedJobId,attempted};
  try {window.sessionStorage.setItem(draftKey,JSON.stringify(draft));} catch (_) {}
 }
 function restoreDraft(healthKnown=true) {
  if(!restorePending)return;
  restorePending=false;
  let saved;
  try {saved=JSON.parse(window.sessionStorage.getItem(draftKey));} catch (_) {return;}
  if(!saved)return;
  if(!uuid(owner) || saved.owner!==owner || saved.curriculumHash!==curriculumHash || !saved.values || !Array.isArray(saved.checked)){forgetDraft();return;}
  const value=name=>typeof saved.values[name]==='string'?saved.values[name].slice(0,1200):'';
  field('gradeNumber').value=value('gradeNumber');updateTopics();
  document.dispatchEvent(new window.Event('noam-companion-gradechange'));
  field('topicId').value=value('topicId');updateTopicSettings(false);
  for(const name of draftFields.slice(2))field(name).value=value(name);
  updateTopicSettings(true);
  for(const input of form.querySelectorAll('[type=checkbox]'))input.checked=saved.checked.includes(input.value);
  const lastStep=field('level').value?3:selectedTopic()?2:field('gradeNumber').value?1:0;
  step=Number.isInteger(saved.step)?Math.min(lastStep,Math.max(0,saved.step)):0;
  requestKey=uuid(saved.requestKey)?saved.requestKey:null;
  submittedJobId=uuid(saved.submittedJobId)?saved.submittedJobId:null;
  attempted=Boolean(requestKey && saved.attempted);
  // Keep a legacy boundary until capabilities have identified its controls.
  if(!healthKnown && saved.version===2)restorePending=true;
  if(requestKey && saved.version && lastStep===3){
   const lesson=readLesson();
   if(lesson.version===saved.version){planned=lesson;showPlan(false);}
  }
  updateWizard();
 }
 const node = (tag,text,cls) => { const el=document.createElement(tag); if(text) el.textContent=text; if(cls) el.className=cls; return el; };
 const refreshButton=node('button','רענון מצב היצירה');refreshButton.type='button';refreshButton.id='refresh-generation';$('generation-status').after(refreshButton);
 const retryButton=node('button','נסו שוב','primary');retryButton.type='button';retryButton.id='retry-generation';retryButton.hidden=true;$('edit-plan').parentNode.append(retryButton);
 const newDraftButton=node('button','הכנת דף נוסף','primary');newDraftButton.type='button';newDraftButton.id='new-generation';newDraftButton.hidden=true;$('edit-plan').parentNode.append(newDraftButton);
 async function read(url, init) {
  const response=await fetch(url,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000),...init});
  const body=await response.json().catch(()=>({}));
  if(!response.ok || !body.ok) {
   const authCode=({401:'TEACHER_SIGN_IN_REQUIRED',402:'TEACHER_PAYMENT_REQUIRED',403:'TEACHER_ACCESS_DENIED'})[response.status];
   const code=(!init && authCode) || body.code || body.error || authCode;
   const err=new Error(errors[code] || 'לא הצלחנו להשלים את הבקשה.');err.issues=body.issues;err.status=response.status;err.code=code;throw err;
  }
  return body;
 }
 const GRADE_LABEL=['','א׳','ב׳','ג׳','ד׳','ה׳','ו׳','ז׳','ח׳','ט׳'];
 let teacherCatalogTask=null;
 function loadTeacherCatalog(){
  if(teacherCatalogTask)return teacherCatalogTask;
  const task=(async()=>{
   try{
    const response=await fetch('/teachers/teacher-catalog.json',{credentials:'omit',cache:'no-cache',redirect:'error',signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw new Error('catalog');
    const bytes=await response.arrayBuffer();
    if(bytes.byteLength<2 || bytes.byteLength>1024*1024)throw new Error('catalog');
    const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    if(!data || !Array.isArray(data.grades))throw new Error('catalog');
    return data;
   }catch(_){
    if(teacherCatalogTask===task)teacherCatalogTask=null;
    return null;
   }
  })();
  teacherCatalogTask=task;
  return task;
 }
 function topicsFromCurriculum(data){
  const rows=data.topics.map(([topicId,order,title,domain,concepts])=>{
   const track=topicId.split(':')[0], elementary=/^[א-ו]/.test(topicId), gradeNumber=elementary?'אבגדהו'.indexOf(topicId[0])+1:data.tracks[track].gradeNumber;
   const plan=globalThis.NoamGenerationTopics?.grade9LevelPlan?.(topicId);
   const levels=plan?.levels || (track==='g9m'?['b']:track==='g9r'?['a','e']:['b','a','e']);
   const levelChapters=plan?.levelChapters || {b:topicId,a:topicId,e:topicId};
   return {topicId,order,title:gradeNumber===9?title+' · '+data.tracks[track].label:title,gradeNumber,domain,concepts,levels,levelChapters};
  });
  const byId=new Map(rows.map(row=>[row.topicId,row]));
  for(const row of rows){
   row.levelConcepts={
    b:byId.get(row.levelChapters.b)?.concepts || row.concepts,
    a:byId.get(row.levelChapters.a)?.concepts || row.concepts,
    e:byId.get(row.levelChapters.e)?.concepts || row.concepts,
   };
  }
  return rows;
 }
 async function loadPinnedCurriculum(){
  const response=await fetch('/teachers/generation-curriculum.json',{credentials:'omit',cache:'no-cache',redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw new Error('לא הצלחנו לטעון את הנושאים. אפשר לנסות לרענן.');
  const bytes=await response.arrayBuffer();
  if(bytes.byteLength>100000)throw new Error('רשימת הנושאים אינה זמינה כרגע.');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  if(hash!==curriculumHash)throw new Error('רשימת הנושאים התעדכנה. יש לרענן את הדף.');
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if(data.version!==1 || !Array.isArray(data.topics) || data.topics.length!==232)throw new Error('רשימת הנושאים אינה זמינה כרגע.');
  return data;
 }
 let catalogFromSite=false, catalogDecided=false;
 async function loadCatalog() {
  if(catalogDecided)return;
  if(catalogLoading)return catalogLoading;
  catalogLoading=(async()=>{
   const teacherTask=loadTeacherCatalog();
   const data=await loadPinnedCurriculum();
   const teacher=await teacherTask;
   const fallback=topicsFromCurriculum(data);
   let mapped=null;
   try{
    mapped=teacher && globalThis.NoamGenerationTopics?.mapTeacherCatalog?.(teacher,data);
   }catch(_){mapped=null;}
   const ready=Array.isArray(mapped) && mapped.length;
   if(teacher)catalogDecided=true;
   if(ready && !catalogFromSite && !planned && !busy){
    const keep=initialized?field('topicId').value:'';
    catalog=mapped;
    catalogFromSite=true;
    if(initialized){
     updateTopics();
     if(keep && Array.from(field('topicId').options).some(option=>option.value===keep))field('topicId').value=keep;
    }
   }else if(!catalog.length)catalog=fallback;
  })().finally(()=>{catalogLoading=null;});
  return catalogLoading;
 }
 function sameTitle(left,right){
  const norm=value=>String(value||'').normalize('NFC').replace(/[\u0591-\u05c7]/g,'').replace(/[^\u0590-\u05FF0-9]/g,'');
  const a=norm(left), b=norm(right);
  return Boolean(a) && a===b;
 }
 function chapterId(topic, level){
  const chosen=level===undefined?field('level').value:level;
  if(chosen && topic?.levelChapters?.[chosen])return topic.levelChapters[chosen];
  return topic?.workerTopicId || topic?.topicId || '';
 }
 function focusLesson(topic,note){
  const text=String(note||'').slice(0,1000);
  const chapter=topic?.workerTopicId;
  // Native authors reject the guillemets. Keep their verified lesson text unchanged.
  if(!chapter || topic.baselineChapter || chapter==='ג10' || chapter==='g7:equations')return text;
  const site=topic.focusTitle || topic.title;
  if(sameTitle(site, topic.chapterTitle))return text;
  const title=String(site||'').replace(/[«»]/g,'').trim();
  if(!title)return text;
  const grade=GRADE_LABEL[topic.gradeNumber] || '';
  return ('נושא הדף: «'+title+'». '+(grade?'כיתה '+grade+'. ':'')+text).slice(0,1000);
 }
 function lessonTitle(lesson){
  const named=String(lesson?.lastLesson||'').match(/נושא הדף: «([^»]{1,180})»/);
  if(named)return named[1];
  const id=lesson?.topicId, grade=Number(lesson?.gradeNumber)||0;
  const direct=catalog.find(item=>item.topicId===id && !item.workerTopicId && (!grade || item.gradeNumber===grade));
  if(direct)return direct.chapterTitle || direct.title || '';
  const chapter=catalog.find(item=>item.workerTopicId===id && item.chapterTitle && (!grade || item.gradeNumber===grade));
  return chapter?.chapterTitle || '';
 }
 const selectedTopic=()=>catalog.find(t=>t.topicId===field('topicId').value && t.gradeNumber===Number(field('gradeNumber').value));
 const selectedChapter=()=>chapterId(selectedTopic()) || field('topicId').value;
 const legacyTopic=()=>{const id=selectedChapter();return !generalReady && legacyReady && capabilities.some(t=>t.topicId===id && t.enabled===true && t.e2eVerified===true && ['ג10','g7:equations'].includes(t.topicId));};
 function conceptGroups(topic) {
  const groups=new Map();
  const level=field('level').value;
  const texts=(level && topic?.levelConcepts?.[level]) || topic?.concepts || [];
  const prefix=chapterId(topic);
  for(const [index,text] of texts.entries()) {
   // Merge spelling variants only, never infer a new curricular subtopic.
   let key=/\d/.test(text)?text:text.normalize('NFC').replace(/[\u0591-\u05bd\u05bf-\u05c7'"׳״.\s]/gu,'');
   const triangle=key.replace(/^משפטחפיפה/,'');
   if(/^[צז]{3}$/.test(triangle))key='משפטחפיפה:'+triangle;
   if(!groups.has(key))groups.set(key,{text,ids:[]});
   groups.get(key).ids.push(prefix+'#'+index);
  }
  return Array.from(groups.values());
 }
 let quotaAllowsCreation=false, quotaBlock='', trialTimer=null, currentQuota=null;
 function updateQuota(quota) {
  clearTimeout(trialTimer);
  currentQuota=quota || null;
  quotaAllowsCreation=false;
  quotaBlock='';
  let message='יתרת היצירות אינה זמינה כרגע. אפשר לרענן את המצב.';
  if(quota?.mode==='owner' && quota.active===true && quota.totalLimit===null && quota.remainingTotal===null) {
   quotaAllowsCreation=true;
   message='חשבון בעל האתר · אפשר ליצור דפים ללא מכסה.';
  } else if(quota?.mode==='paid' && quota.active===true && Number.isInteger(quota.dailyLimit) && quota.dailyLimit>=1 && Number.isInteger(quota.remainingToday) && quota.remainingToday>=0 && quota.remainingToday<=quota.dailyLimit && Number.isInteger(quota.dailyAttemptLimit) && quota.dailyAttemptLimit>=quota.dailyLimit && Number.isInteger(quota.remainingAttemptsToday) && quota.remainingAttemptsToday>=0 && quota.remainingAttemptsToday<=quota.dailyAttemptLimit && Number.isFinite(Date.parse(quota.resetsAt))) {
   const remaining=quota.remainingToday, limit=quota.dailyLimit, attemptsLeft=quota.remainingAttemptsToday, attemptLimit=quota.dailyAttemptLimit;
   quotaAllowsCreation=remaining>0 && attemptsLeft>0;
   quotaBlock=remaining===0?errors.DAILY_GENERATION_LIMIT:attemptsLeft===0?errors.DAILY_ATTEMPT_LIMIT:'';
   message=quotaBlock || ('מנוי פעיל · יתרת הדפים להיום: '+remaining+' מתוך '+limit+' (ניסיונות נותרים להיום: '+attemptsLeft+' מתוך '+attemptLimit+' · מתחדש בחצות לפי שעון ישראל).');
   const delay=Date.parse(quota.resetsAt)-Date.now();
   if(delay>0)trialTimer=setTimeout(()=>{
    requestRefresh(true);
   },Math.min(delay+500,2147483647));
  } else if(quota?.mode==='trial' && quota.totalLimit===5) {
   const remaining=quota.remainingTotal;
   if(quota.active===false) {
    quotaBlock=errors.TRIAL_CLOSED;
    message=quotaBlock;
   } else if(quota.active===true && Number.isInteger(remaining) && remaining>=0 && remaining<=quota.totalLimit && Number.isFinite(Date.parse(quota.endsAt))) {
    quotaAllowsCreation=remaining>0;
    quotaBlock=quotaAllowsCreation?'':errors.GENERATION_LIMIT;
    const until=new Intl.DateTimeFormat('he-IL',{dateStyle:'long',timeStyle:'short',timeZone:'Asia/Jerusalem'}).format(new Date(quota.endsAt));
    message='התנסות חינם · יתרת היצירות בחשבון: '+remaining+' מתוך '+quota.totalLimit+'. עד '+until+' לפי שעון ישראל.';
    if(quotaBlock)message+=' '+quotaBlock;
    const delay=Date.parse(quota.endsAt)-Date.now();
    if(delay>0)trialTimer=setTimeout(()=>{
     quotaAllowsCreation=false;
     $('create-button').disabled=true;
     requestRefresh(true);
    },Math.min(delay,2147483647));
   }
  }
  const creator=$('generation-creator');
  if(creator)creator.hidden=Boolean(quotaBlock);
  const banner=$('generation-quota');
  if(banner.textContent!==message)banner.textContent=message;
  const previous=$('generation-status').textContent;
  if(quotaAllowsCreation && (previous===errors.GENERATION_LIMIT || previous===errors.DAILY_GENERATION_LIMIT || previous===errors.DAILY_ATTEMPT_LIMIT || previous===errors.TRIAL_CLOSED))status('');
 }
 function sheetReady(lesson) {
  const topic=capabilities.find(t=>t.topicId===lesson?.topicId && t.gradeNumber===lesson?.gradeNumber);
  const legacy=topic?.legacy?.intakeVersion===2?topic.legacy:topic;
  return Boolean(lesson) && quotaAllowsCreation && topic?.enabled===true && (lesson.version===3?generalReady && topic.readiness==='private_draft':legacyReady && legacy?.e2eVerified===true && legacy.levels?.includes(lesson.level) && legacy.questionCounts?.includes(lesson.questionCount)) &&
   topic.levels?.includes(lesson.level) && topic.questionCounts?.includes(lesson.questionCount) && (!Array.isArray(topic.goals) || topic.goals.includes(lesson.lessonGoal));
 }
 function canCreate(lesson) { return online && sheetReady(lesson); }
 function status(text) { $('generation-status').textContent=text; }
 const CATALOG_NOTE='הנה דף מוכן מהמאגר בינתיים', LOCAL_NOTE='הנה תרגול קצר בינתיים';
 const CATALOG_PDF=/^https:\/\/static\.wixstatic\.com\/ugd\/[A-Za-z0-9_]+\.pdf$/;
 let sheetCatalog=null, fallbackShown=false, fallbackTask=null;
 function normHeb(value){return String(value||'').normalize('NFC').replace(/[\u0591-\u05c7]/g,'').replace(/[^\u0590-\u05FF0-9]/g,'');}
 function hebWords(value){return String(value||'').normalize('NFC').replace(/[\u0591-\u05c7]/g,'').split(/[^\u0590-\u05FF0-9]+/).filter(word=>word.length>=4);}
 function describeLesson(lesson){
  const topic=catalog.find(item=>(item.topicId===lesson?.topicId || item.workerTopicId===lesson?.topicId) && (!lesson?.gradeNumber || item.gradeNumber===Number(lesson.gradeNumber)));
  return {grade:Number(lesson?.gradeNumber)||topic?.gradeNumber||0,title:lessonTitle(lesson),level:lesson?.level||''};
 }
 function closestSheet(data,grade,title,level){
  const row=(data?.grades||[]).find(item=>item?.grade===grade);
  if(!row || !Array.isArray(row.topics))return null;
  const wanted={b:'b',a:'a',e:'c'}[level]||'';
  const titleNorm=normHeb(title), titleWords=hebWords(title);
  let best=null, bestScore=0;
  for(const topic of row.topics){
   const topicNorm=normHeb(topic?.title);
   let score=0;
   if(titleNorm && topicNorm && titleNorm===topicNorm)score=100;
   else if(titleNorm && topicNorm && (titleNorm.includes(topicNorm)||topicNorm.includes(titleNorm)) && Math.min(titleNorm.length,topicNorm.length)>=4)score=60+Math.min(titleNorm.length,topicNorm.length);
   else score=hebWords(topic?.title).filter(word=>titleWords.includes(word)).length*10;
   if(score>bestScore){bestScore=score;best=topic;}
  }
  if(!best || bestScore<10 || !Array.isArray(best.sheets))return null;
  const sheets=best.sheets.filter(sheet=>sheet && CATALOG_PDF.test(sheet.pdfUrl));
  if(!sheets.length)return null;
  return sheets.find(sheet=>sheet.level===wanted) || sheets.find(sheet=>sheet.level==='b') || sheets[0];
 }
 function localQuestions(grade){
  const bank={
   1:['כמה זה 2 ועוד 3?','כמה זה 4 ועוד 1?','כמה זה 5 ועוד 2?','כמה זה 6 פחות 2?'],
   2:['כמה זה 8 ועוד 5?','כמה זה 12 פחות 4?','כמה זה 9 ועוד 7?','כמה זה 15 פחות 6?'],
   3:['כמה זה 4 כפול 3?','כמה זה 6 כפול 2?','כמה זה 12 לחלק ל־3?','כמה זה 5 כפול 4?'],
   4:['כמה זה 7 כפול 6?','כמה זה 48 לחלק ל־6?','כמה זה 9 כפול 4?','כמה זה 36 לחלק ל־4?'],
   5:['חברו שלוש שמיניות ועוד שתי שמיניות.','כמה זה 12 כפול 15?','חברו חצי ועוד רבע.','כמה זה 80 לחלק ל־5?'],
   6:['כמה זה שליש כפול 12?','כמה זה 0.5 כפול 8?','כמה זה 20 אחוז מ־50?','חברו שלושה רבעים ועוד רבע.'],
   7:['מצאו את x: x ועוד 4 שווה 11.','מצאו את x: 2x שווה 14.','מצאו את x: x פחות 3 שווה 5.','מצאו את x: 3x שווה 18.'],
   8:['מצאו את x: 3x ועוד 1 שווה 10.','מצאו את x: 2x פחות 4 שווה 8.','חשבו 5 בריבוע ועוד 12 בריבוע.','מצאו את x: x בריבוע שווה 49, x חיובי.'],
   9:['מצאו את x: x ועוד 7 שווה 15.','מצאו את x: 2x פחות 5 שווה 9.','מצאו את x: 3x שווה 21.','פתחו (x ועוד 2) כפול (x פחות 2).']
  };
  return bank[grade]||bank[3];
 }
 function fallbackRoot(){
  let root=$('generation-fallback');
  if(!root){
   root=node('section',null,'generation-fallback');
   root.id='generation-fallback';
   root.hidden=true;
   ($('refresh-generation')||$('generation-status')).after(root);
  }
  return root;
 }
 function hideFallback(){
  fallbackShown=false;
  const root=$('generation-fallback');
  if(root){root.hidden=true;root.replaceChildren();}
 }
 function paintFallback(note,body){
  const root=fallbackRoot();
  root.hidden=false;
  root.replaceChildren();
  const article=node('article',null,'generation-fallback-sheet');
  article.append(node('p','בס״ד'));
  article.append(node('p',note,'fallback-note'));
  article.append(body);
  root.append(article);
  fallbackShown=true;
  return note;
 }
 async function loadSheetCatalog(){
  if(sheetCatalog)return sheetCatalog;
  const data=await loadTeacherCatalog();
  if(data)sheetCatalog=data;
  return sheetCatalog || null;
 }
 function serveFallback(lesson,options){
  if(fallbackShown && options?.quiet)return fallbackTask||Promise.resolve();
  if(fallbackShown && !options?.quiet){
   const note=$('generation-fallback')?.querySelector('.fallback-note')?.textContent;
   if(note)status(note);
   return Promise.resolve();
  }
  if(fallbackTask)return fallbackTask;
  const info=describeLesson(lesson);
  fallbackTask=(async()=>{
   const data=await loadSheetCatalog();
   const sheet=closestSheet(data,info.grade,info.title,info.level);
   if(sheet){
    const body=node('div');
    body.append(node('h3',sheet.title||info.title||'דף מוכן'));
    const link=node('a','פתיחת הדף המוכן');
    link.href=sheet.pdfUrl;
    link.target='_blank';
    link.rel='noopener';
    body.append(link);
    const note=paintFallback(CATALOG_NOTE,body);
    if(!options?.quiet)status(note);
    return;
   }
   const body=node('div');
   body.append(node('h3','תרגול קצר'));
   const list=node('ol');
   for(const question of localQuestions(info.grade))list.append(node('li',question));
   body.append(list);
   const note=paintFallback(LOCAL_NOTE,body);
   if(!options?.quiet)status(note);
  })().finally(()=>{fallbackTask=null;});
  return fallbackTask;
 }
 function updateWizard(focus=false) {
  steps.forEach((screen,index)=>{screen.hidden=index!==step;screen.disabled=index!==step || busy || accessDenied;});
  $('wizard-progress').textContent=`שלב ${step+1} מתוך 5 · ${stepNames[step]}`;
  form.querySelectorAll('.wizard-steps li').forEach((marker,index)=>{if(index===step)marker.setAttribute('aria-current','step');else marker.removeAttribute('aria-current');});
  $('wizard-back').hidden=step===0;$('wizard-back').disabled=busy || accessDenied;
  $('plan-button').textContent=step===3?'בדיקת פרטי הדף':'המשך';
  $('plan-button').disabled=accessDenied || busy || !initialized || (step===1 && field('topicId').disabled);
  if(focus)steps[step].querySelector('h2').focus();
 }
 function showStep(index) {step=index;updateWizard(true);}
 function clearPlan() {stopClock();attempted=false;receiptChecks=0;planned=null;requestKey=null;submittedJobId=null;terminal=false;dispatchPending=false;}
 function resetBoundary() {
  form.querySelectorAll('[name=learnedDivisor]').forEach(input=>{input.checked=false;});
  field('boundaryMaxDividend').value='';field('boundarySignedNumbers').value='';
  const topic=selectedChapter();
  const legacy=legacyTopic();boundaryLegacy=legacy;boundaryChapter=topic;
  for(const [id,enabled] of [['boundary-division',legacy && topic==='ג10'],['boundary-equations',legacy && topic==='g7:equations'],['boundary-curriculum',!legacy]]) {$(id).hidden=!enabled;$(id).disabled=!enabled;}
  const choices=$('curriculum-concepts');choices.replaceChildren();
  if(!legacy)for(const group of conceptGroups(selectedTopic())) {
   const label=node('label'),input=node('input');input.type='checkbox';input.name='learnedConcept';input.value=group.ids[0];input.dataset.conceptIds=JSON.stringify(group.ids);
   label.append(input,node('span',group.text));choices.append(label);
  }
  field('lastLesson').placeholder=legacy && topic==='g7:equations'
   ? 'למשל: תרגלנו הצבה ופעולות הפוכות במשוואות. עדיין לא עברנו למשוואות עם סוגריים.'
   : 'תארו מה כבר תרגלתם, עד איפה הגעתם ומה עדיין לא נלמד בנושא.';
 }
 function validScreen() {
  // Inactive fieldsets are disabled, so native validation cannot focus hidden
  // required fields. Open optional details before reporting an invalid field.
  for(const control of steps[step].querySelectorAll('input,select,textarea')) {
   if(!control.disabled && !control.checkValidity()) {
    const details=control.closest('details');if(details)details.open=true;
    control.reportValidity();return false;
   }
  }
  return true;
 }
 const liveStages=['queued','authoring','checking','rendering'];
 const geometryTopicRe=/triangle|trapezoid|kite|rhombus|rectangle|square|parallelogram|pythagoras|congruence|similarity|angles|circle|solid|prism|pyramid|cylinder|cone|sphere|polygon|quadrilateral|area|perimeter|circumference|symmetry|coordinate|analytic/i;
 function formatMinutesHe(seconds) {
  if(seconds<60)return '';
  const mins=Math.floor(seconds/60), rem=seconds%60;
  const mText=mins===1?'דקה אחת':`${mins} דקות`;
  if(!rem)return mText;
  const sText=rem===1?'שנייה אחת':`${rem} שניות`;
  return `${mText} ו־${sText}`;
 }
 function enrichLesson(lesson) {
  if(!lesson)return null;
  const t=lesson.topicId?catalog.find(item=>item.topicId===lesson.topicId):null;
  return {...lesson,gradeNumber:lesson.gradeNumber ?? t?.gradeNumber,domain:lesson.domain || t?.domain};
 }
 function isGeometryLesson(lesson) {
  const domain=typeof lesson?.domain==='string'?lesson.domain:'';
  const topicId=typeof lesson?.topicId==='string'?lesson.topicId:'';
  return domain.includes('גיאומטריה') || /geometry/i.test(domain) || geometryTopicRe.test(topicId);
 }
 function estimateBaseSeconds(lesson,stats) {
  if(lesson?.version===2)return {seconds:25,source:'model',sampleCount:0};
  const grade=Number(lesson?.gradeNumber), validGrade=Number.isInteger(grade) && grade>=1 && grade<=9;
  const gradeBase=!validGrade?140:grade<=2?55:grade<=4?75:grade<=6?95:grade<=8?155:185;
  const geoBoost=isGeometryLesson(lesson)?45:0;
  const levelMult=lesson?.level==='e'?1.3:lesson?.level==='a'?1.12:1.0;
  const floor=!validGrade?20:grade<=2?8:grade<=4?12:grade<=6?14:20;
  const rawCount=Number(lesson?.questionCount), qCount=Number.isFinite(rawCount) && rawCount>0?rawCount:floor;
  const qAdj=Math.max(-20,Math.min(60,(qCount-floor)*4));
  const prior=Math.max(25,Math.round((gradeBase+geoBoost+qAdj)*levelMult));
  const topicId=typeof lesson?.topicId==='string'?lesson.topicId.trim():'';
  const topicBucket=topicId?stats?.byTopic?.[topicId]:null;
  const gradeBucket=validGrade?stats?.byGrade?.[String(grade)]:null;
  const tierBucket=validGrade?stats?.byTier?.[grade<=6?'elementary':'middle']:null;
  const overallBucket=stats?.overall || null;
  let blended=prior, source='model', sampleCount=0;
  if(topicBucket && topicBucket.sampleCount>=2) {
   const w=topicBucket.sampleCount/(topicBucket.sampleCount+2);
   blended=w*topicBucket.medianSeconds+(1-w)*prior;
   source='topic';sampleCount=topicBucket.sampleCount;
  } else if(gradeBucket && gradeBucket.sampleCount>=2) {
   const w=gradeBucket.sampleCount/(gradeBucket.sampleCount+3);
   const factor=Math.max(0.85,Math.min(1.6,prior/Math.max(25,gradeBase)));
   blended=w*(gradeBucket.medianSeconds*factor)+(1-w)*prior;
   source='grade';sampleCount=gradeBucket.sampleCount;
  } else if(tierBucket && tierBucket.sampleCount>=2) {
   const w=tierBucket.sampleCount/(tierBucket.sampleCount+4);
   blended=w*tierBucket.medianSeconds+(1-w)*prior;
   source='tier';sampleCount=tierBucket.sampleCount;
  } else if(overallBucket && overallBucket.sampleCount>=3) {
   const w=overallBucket.sampleCount/(overallBucket.sampleCount+5);
   blended=w*overallBucket.medianSeconds+(1-w)*prior;
   source='overall';sampleCount=overallBucket.sampleCount;
  }
  return {seconds:Math.max(20,Math.round(blended/5)*5),source,sampleCount};
 }
 function computeLiveEstimate(phase,elapsedSeconds,phaseElapsedSeconds,lesson,stats) {
  const elapsed=Math.max(0,Math.floor(elapsedSeconds || 0));
  const pElapsed=Math.max(0,Math.floor(phaseElapsedSeconds || 0));
  const base=estimateBaseSeconds(lesson,stats);
  const activeQueue=stats?.activeQueueCount || 0, overallMed=stats?.overall?.medianSeconds || 120;
  const queueExtra=phase==='queued' && activeQueue>1?Math.min(300,(activeQueue-1)*Math.round(overallMed*0.5)):0;
  const rawTotal=base.seconds+queueExtra;
  const postAuthoring=Math.max(25,Math.min(60,Math.round(base.seconds*0.25)));
  const renderBudget=Math.max(12,Math.min(25,Math.round(base.seconds*0.12)));
  let estimatedTotalSeconds=rawTotal, remainingSeconds=rawTotal, extended=false, bounds=[4,14];
  if(phase==='rendering') {
   bounds=[86,96];
   if(pElapsed<=renderBudget-5) {
    remainingSeconds=Math.max(5,renderBudget-pElapsed);
    estimatedTotalSeconds=elapsed+remainingSeconds;
    extended=estimatedTotalSeconds>rawTotal;
   } else {
    estimatedTotalSeconds=Math.ceil((elapsed+10)/15)*15;
    remainingSeconds=Math.max(5,estimatedTotalSeconds-elapsed);
    extended=true;
   }
  } else if(phase==='checking') {
   bounds=[72,85];
   if(pElapsed<=postAuthoring-renderBudget-5) {
    remainingSeconds=Math.max(renderBudget+5,postAuthoring-pElapsed);
    estimatedTotalSeconds=elapsed+remainingSeconds;
    extended=estimatedTotalSeconds>rawTotal;
   } else {
    estimatedTotalSeconds=Math.ceil((elapsed+renderBudget+10)/20)*20;
    remainingSeconds=Math.max(renderBudget+5,estimatedTotalSeconds-elapsed);
    extended=true;
   }
  } else if(phase==='authoring') {
   bounds=[16,70];
   if(elapsed<=rawTotal-postAuthoring-15) {
    estimatedTotalSeconds=rawTotal;
    remainingSeconds=rawTotal-elapsed;
    extended=false;
   } else {
    extended=true;
    estimatedTotalSeconds=Math.ceil((elapsed+postAuthoring+15)/30)*30;
    remainingSeconds=Math.max(postAuthoring,estimatedTotalSeconds-elapsed);
   }
  } else {
   bounds=[4,14];
   const queueWait=10+queueExtra;
   if(elapsed<=queueWait) {
    estimatedTotalSeconds=rawTotal;
    remainingSeconds=Math.max(base.seconds,rawTotal-elapsed);
    extended=false;
   } else {
    estimatedTotalSeconds=Math.ceil((elapsed+base.seconds)/15)*15;
    remainingSeconds=Math.max(base.seconds,estimatedTotalSeconds-elapsed);
    extended=elapsed>queueWait+20;
   }
  }
  let progressPercent;
  if(phase==='authoring' && extended) {
   const overSeconds=Math.max(0,elapsed-Math.max(0,rawTotal-postAuthoring));
   progressPercent=Math.min(70,Math.max(58,Math.round(58+12*(1-Math.exp(-overSeconds/180)))));
  } else {
   const rawRatio=Math.round((elapsed/Math.max(1,estimatedTotalSeconds))*100);
   progressPercent=Math.min(bounds[1],Math.max(bounds[0],rawRatio));
  }
  return {estimatedTotalSeconds,remainingSeconds,progressPercent,extended,source:base.source,sampleCount:base.sampleCount};
 }
 function hideLiveCard() {
  const liveCard=$('generation-live-card');
  if(liveCard)liveCard.hidden=true;
  $('generation-status')?.classList.remove('visually-hidden');
 }
 function renderLiveCard(phase,elapsed,est) {
  const liveCard=$('generation-live-card');
  if(!liveCard)return;
  const stageKey=liveStages.includes(phase)?phase:'queued';
  const stageIdx=liveStages.indexOf(stageKey);
  const wasHidden=liveCard.hidden;
  liveCard.hidden=false;
  $('generation-status')?.classList.add('visually-hidden');
  const stepBadge=$('generation-live-step'), phaseEl=$('generation-live-phase'), subnote=$('generation-live-subnote');
  const elapsedEl=$('generation-live-elapsed'), elapsedSubEl=$('generation-live-elapsed-sub');
  const estimateEl=$('generation-live-estimate'), hintEl=$('generation-live-estimate-hint');
  const bar=$('generation-live-bar'), fill=$('generation-live-bar-fill'), pctEl=$('generation-live-pct');
  if(stepBadge)stepBadge.textContent=`שלב ${stageIdx+1} מתוך ${liveStages.length}`;
  if(phaseEl)phaseEl.textContent=dispatchPending && stageKey==='queued'?'הבקשה נשמרה בתור':(labels[stageKey]||labels.queued)+'…';
  if(subnote) {
   const showSub=dispatchPending && stageKey==='queued';
   subnote.hidden=!showSub;
   subnote.textContent=showSub?'העבודה עדיין לא התחילה. רענון המצב ינסה להעיר את המנוע בלי ליצור בקשה נוספת.':'';
  }
  if(elapsedEl)elapsedEl.textContent=elapsed===1?'שנייה אחת':`${elapsed} שניות`;
  if(elapsedSubEl) {
   const minLabel=formatMinutesHe(elapsed);
   elapsedSubEl.hidden=!minLabel;
   elapsedSubEl.textContent=minLabel;
  }
  if(estimateEl)estimateEl.textContent=`עוד כ־${est.remainingSeconds} שניות`;
  if(hintEl)hintEl.textContent=est.extended
   ? `הדף מורכב יותר — ההערכה עודכנה ל־כ־${est.estimatedTotalSeconds} שניות והיצירה ממשיכה`
   : est.sampleCount>=2
    ? `סה״כ משוער לדף זה: כ־${est.estimatedTotalSeconds} שניות · לפי ${est.sampleCount} דפים דומים`
    : `סה״כ משוער לדף זה: כ־${est.estimatedTotalSeconds} שניות · לפי כיתה, נושא ורמה`;
  const pct=est.progressPercent;
  if(bar) {
   bar.setAttribute('aria-valuenow',String(pct));
   bar.setAttribute('aria-valuemax','100');
   bar.setAttribute('aria-valuetext',`${pct}% · עברו ${elapsed} שניות · נותרו כ־${est.remainingSeconds} שניות`);
  }
  if(fill)fill.style.width=pct+'%';
  if(pctEl)pctEl.textContent=`${pct}%`;
  const stageNodes=$('generation-live-stages')?.querySelectorAll('li')||[];
  stageNodes.forEach((item,index)=>{
   const state=index<stageIdx?'done':index===stageIdx?'active':'pending';
   item.dataset.state=state;
   if(state==='active')item.setAttribute('aria-current','step');
   else item.removeAttribute('aria-current');
  });
  if(wasHidden)liveCard.scrollIntoView?.({behavior:'auto',block:'nearest'});
 }
 function pauseClock() { clearInterval(clock); clock=null; }
 function stopClock() { pauseClock(); startedAt=null; activeLesson=null; phaseName=null; phaseEnteredAt=null; hideLiveCard(); }
 function tick(phase,createdAt,job) {
  const stageKey=liveStages.includes(phase)?phase:'queued';
  const now=Date.now(), parsed=Date.parse(createdAt);
  if(Number.isFinite(parsed)){const origin=Math.min(parsed,now);startedAt=startedAt!==null?Math.min(startedAt,origin):origin;}
  else if(startedAt===null)startedAt=now;
  activeLesson=enrichLesson(job?.lesson || planned || activeLesson);
  if(stageKey!==phaseName || phaseEnteredAt===null) {
   phaseName=stageKey;
   const parsedPhase=Date.parse(job?.updated_at);
   phaseEnteredAt=Number.isFinite(parsedPhase)?Math.min(parsedPhase,now):now;
  }
  pauseClock();
  const show=()=>{
   const currentNow=Date.now();
   const elapsed=Math.max(0,Math.floor((currentNow-startedAt)/1000));
   const phaseElapsed=Math.max(0,Math.floor((currentNow-phaseEnteredAt)/1000));
   const est=computeLiveEstimate(stageKey,elapsed,phaseElapsed,activeLesson,timingStats);
   const lead=dispatchPending && stageKey==='queued'
    ? 'הבקשה נשמרה בתור, אך העבודה עדיין לא התחילה. רענון המצב ינסה להעיר את המנוע בלי ליצור בקשה נוספת. '
    : (labels[stageKey]||labels.queued)+'… ';
   status(`${lead}עברו ${elapsed} שניות · נותרו כ־${est.remainingSeconds} שניות (סה״כ משוער: כ־${est.estimatedTotalSeconds} שניות). אפשר לצאת ולחזור לעמוד למעקב.`);
   renderLiveCard(stageKey,elapsed,est);
   if(elapsed>=90)serveFallback(activeLesson,{quiet:true});
  };
  show();
  clock=setInterval(show,1000);
 }
 function scheduleRefresh(delay) {clearTimeout(polling);polling=setTimeout(()=>requestRefresh(),delay);}
 function denied(error) {return error.code==='TEACHER_ACCESS_DENIED' || error.code==='TEACHER_SIGN_IN_REQUIRED' || error.code==='TEACHER_PAYMENT_REQUIRED';}
 function refreshFailed(error) {
  online=false;$('create-button').disabled=true;
  pauseClock();hideLiveCard();clearTimeout(polling);polling=null;pollFailures++;
  if(denied(error)) {
   stopClock();
   clearTimeout(trialTimer);$('generation-quota').hidden=true;
   accessDenied=true;restorePending=false;forgetDraft();clearPlan();form.reset?.();$('plan-details').replaceChildren();$('generation-plan').hidden=true;form.hidden=false;step=0;renderHistory([]);updateWizard();
   status(error.message);
  }
  const retry=pollFailures<=3 && !accessDenied && (wakingUntil===null || Date.now()<wakingUntil);
  if(!denied(error)){
   if(retry)status('בודקים שוב את מצב היצירה.');
   else serveFallback(planned||activeLesson);
  }
  $('generator-availability').textContent=accessDenied?error.message:'אפשר להמשיך עם דף מוכן.';
  $('generator-availability').classList.add('notice');
  if(retry)scheduleRefresh(2000*2**(pollFailures-1));
  return null;
 }
 function requestRefresh(resetRetries=false) {
  if(resetRetries){pollFailures=0;wakingUntil=null;wakingChecks=0;}
  if(refreshing)return refreshing;
  clearTimeout(polling);polling=null;refreshButton.disabled=true;
  // Planning needs the verified curriculum, even when the worker is waking or unavailable.
  const topicsReady=loadCatalog().then(()=>{
   if(!initialized){initialized=true;updateTopics();}
  });
  refreshing=Promise.allSettled([read(api),topicsReady]).then(([health,topics])=>{
   if(health.status==='rejected'){
    if(topics.status==='fulfilled' && !denied(health.reason))restoreDraft(false);
    throw health.reason;
   }
   if(topics.status==='rejected')throw topics.reason;
   return applyHealth(health.value);
  }).catch(refreshFailed).finally(()=>{refreshing=null;refreshButton.disabled=false;});
  return refreshing;
 }
 const paidLaunchGrades=new Set([3,5,7,8]), paidLaunchTopics=new Set(['ג10','ה16','g7:equations','g8:pythagoras']);
 function syncGradeOptions() {
  const gradeSelect=field('gradeNumber'), restrictGrades=currentQuota?.mode==='paid';
  for(const option of gradeSelect.options) {
   if(!option.value)continue;
   const g=Number(option.value);
   option.disabled=restrictGrades && !(capabilities.length?capabilities.some(t=>t.gradeNumber===g && t.enabled===true):paidLaunchGrades.has(g));
  }
  if(restrictGrades && gradeSelect.value && Array.from(gradeSelect.options).some(o=>o.value===gradeSelect.value && o.disabled))gradeSelect.value='';
 }
 function updateTopics() {
  syncGradeOptions();
  const grade=Number(field('gradeNumber').value), select=field('topicId'); select.replaceChildren(node('option','בחירת נושא'));
  select.options[0].value='';
  const restrictTopics=currentQuota?.mode==='paid';
  const topics=catalog.filter(t=>t.gradeNumber===grade && (!restrictTopics || (capabilities.length?capabilities.some(c=>c.topicId===chapterId(t) && c.gradeNumber===grade && c.enabled===true):paidLaunchTopics.has(chapterId(t)))));
  let group=null, groupLabel='';
  for(const topic of topics) {
   const option=node('option',topic.title);option.value=topic.topicId;
   if(!topic.category){select.append(option);continue;}
   if(topic.category!==groupLabel){group=node('optgroup');group.label=topic.category;group.setAttribute('label',topic.category);select.append(group);groupLabel=topic.category;}
   group.append(option);
  }
  filterTopics();
  select.disabled=select.options.length<2;
  $('topic-unavailable').hidden=!grade || !select.disabled;
  updateTopicSettings(false);
 }
 function searchFold(value){
  return String(value||'').normalize('NFC').replace(/[\u0591-\u05c7]/g,'').replace(/['"׳״]/g,'').replace(/\s+/g,'').toLowerCase();
 }
 function filterTopics(){
  const box=$('generation-topic-search');
  const query=searchFold(box?.value);
  const select=field('topicId');
  for(const option of select.querySelectorAll('option')){
   if(!option.value){option.hidden=false;continue;}
   const hide=Boolean(query) && !searchFold(option.textContent).includes(query);
   option.hidden=hide;
   if(hide)option.setAttribute('hidden','');else option.removeAttribute('hidden');
  }
  for(const group of select.querySelectorAll('optgroup')){
   const visible=[...group.querySelectorAll('option')].some(option=>!option.hidden);
   group.hidden=!visible;
   if(visible)group.removeAttribute('hidden');else group.setAttribute('hidden','');
  }
 }
 function updateTopicSettings(preserve) {
  const topic=selectedTopic(), grade=Number(field('gradeNumber').value), id=chapterId(topic);
  const cap=capabilities.find(t=>t.topicId===id && t.gradeNumber===grade && t.enabled===true);
  const levels=(currentQuota?.mode==='paid' && (cap?.levels?.length || !capabilities.length))?(cap?.levels || ['b']):legacyTopic()?cap?.levels:topic?.levels;
  const level=field('level');
  for(const option of level.options)option.disabled=Boolean(option.value) && !levels?.includes(option.value);
  if(!preserve || !levels?.includes(level.value))level.value='';
  const trackNote=$('level-track-note');
  const allLevels=['b','a','e'].every(level=>levels?.includes(level));
  if(trackNote){
   trackNote.hidden=allLevels;
   trackNote.textContent=allLevels?'':id?.startsWith('g9r:')
    ? 'במסלול ט׳ רגילה בוחרים רמה א׳ או מצוינות. רמה ב׳ שייכת למסלול המצומצם.'
    : id?.startsWith('g9m:')
    ? 'במסלול ט׳ מצומצמת בוחרים רמה ב׳. רמה א׳ ומצוינות שייכות למסלול הרגיל.'
    : 'הרמות מתאימות לכיתה ולמסלול שנבחרו.';
  }
  if(!preserve || boundaryLegacy!==legacyTopic() || boundaryChapter!==chapterId(topic))resetBoundary();
  const goalSelect=field('lessonGoal'), allowedGoals=currentQuota?.mode==='paid'?(Array.isArray(cap?.goals) && cap.goals.length?cap.goals:(id==='ג10'?['practice','review']:['practice'])):['practice','review'];
  for(const option of goalSelect.options)option.disabled=Boolean(option.value) && !allowedGoals.includes(option.value);
  if(!allowedGoals.includes(goalSelect.value))goalSelect.value=allowedGoals[0] || 'practice';
  const floor=grade<=2?8:grade<=4?12:grade<=6?14:20;
  const counts=cap?.questionCounts?.length?cap.questionCounts:(currentQuota?.mode==='paid'?[floor]:Array.from({length:31-floor},(_,i)=>floor+i));
  const count=field('questionCount'), min=String(Math.min(...counts)), max=String(Math.max(...counts));
  if(!preserve || (count.min!==min || count.max!==max) && !counts.includes(Number(count.value)))count.value=min;
  count.min=min;count.max=max;count.readOnly=counts.length===1;
  $('volume-help').textContent=count.readOnly?(currentQuota?.mode==='paid'?'ייתכנו כמה סעיפים בכל שאלה.':`בשלב הניסיון נוצר דף של ${count.value} שאלות ראשיות.`):`בוחרים בין ${min} ל־${max} שאלות ראשיות.`;
  if(preserve && step===3 && !level.value)showStep(2);
  updateWizard();
 }
 const draftValidationErrors=new Set([
  'SOURCE_SHAPE','SOURCE_ADDITION_SCOPE','SOURCE_ANSWER','SOURCE_CONCEPT','SOURCE_COVERAGE',
  'SOURCE_FIGURE','SOURCE_FIGURE_TASK','SOURCE_GEOMETRY','SOURCE_ITEMS','SOURCE_JSON','SOURCE_LANGUAGE',
  'SOURCE_NIQQUD','SOURCE_NUMBER','SOURCE_QUESTIONS','SOURCE_SCOPE',
  'SOURCE_SECTIONS','SOURCE_SIZE','SOURCE_STAR','SOURCE_STARS','SOURCE_TABLE','SOURCE_TEXT','SOURCE_VERSION',
  'SOURCE_VOLUME','QUALITY_GATE_FAILED','INVALID_MODEL_OUTPUT','PROVIDER_INCOMPLETE','PROVIDER_INVALID_RESPONSE',
  'PROVIDER_OUTPUT_TOO_LARGE','WRONG_ANSWER','OUTSIDE_LESSON_BOUNDARY','UNVERIFIED_SOLUTION'
 ]);
 const retryableJobErrors=new Set([
  ...draftValidationErrors,'SOURCE_PLAIN_MATH','SOURCE_NOTATION','SOURCE_RICH_TEXT',
  'PROVIDER_UNAVAILABLE','PROVIDER_HTTP_ERROR','PROVIDER_TLS_ERROR','WORKER_INTERRUPTED','WORKER_FAILED'
 ]);
 function renderHistory(history) {
  const root=$('generation-jobs'), worksheets=new Set();
  root.replaceChildren();
  for(const job of history) {
   if(job.status!=='needs_review' || !Array.isArray(job.formats))continue;
   const formats=['pdf','docx'].filter(kind=>job.formats.includes(kind));
   if(!formats.length)continue;
   const result=job.result, checks=result?.checks;
   const allPassed=result?.automatedChecksPassed===true && (checks===undefined || Array.isArray(checks) && checks.every(c=>c?.status==='PASS'));
   const reviewReady=result?.automatedChecksPassed===false && result.authoringProfile==='general-skill-source/v1' && result.renderingChecksPassed===true && result.humanReviewRequired===true && Array.isArray(checks) && checks.length>0 && checks.every(c=>c?.status==='PASS' || c?.status==='REVIEW');
   if(!allPassed && !reviewReady)continue;
   worksheets.add(job.id);
   const article=node('article',null,'generation-job');
   article.append(node('h3',lessonTitle(job.lesson) || 'דף לשיעור'));
   article.append(node('p',new Date(job.created_at).toLocaleString('he-IL')+' · '+labels.needs_review));
   const stop=String(job.lesson?.lastLesson||'').replace(/^נושא הדף: «[^»]*»\.\s*(?:כיתה [^.]{1,12}\.\s*)?/,'');
   if(stop)article.append(node('p','נקודת העצירה: '+stop));
   article.append(node('p',allPassed?'הבדיקות האוטומטיות עברו. יש לעיין בטיוטה לפני שימוש בכיתה.':'טיוטה לבדיקה — חלק מההסברים או ההוכחות דורשים בדיקה שלך.'));
   const actions=node('div',null,'actions');
   for(const kind of formats) {
    const link=node('a',kind==='pdf'?'הורדת PDF לעיון':'הורדת Word לעריכה','download');
    link.href=api+'?id='+encodeURIComponent(job.id)+'&file='+kind;
    actions.append(link);
   }
   article.append(actions);root.append(article);
  }
  $('history-empty').hidden=worksheets.size>0;
  return worksheets;
 }
 async function applyHealth(data) {
  if(pollFailures)status('');
  accessDenied=false;online=data.online===true;workerDegraded=data.capabilities?.workerStatus==='degraded';
  if(data.timingStats)timingStats=data.timingStats;
  $('generation-quota').hidden=false;updateQuota(data.quota);
  if(online){wakingUntil=null;wakingChecks=0;}
  if(!online && data.waking===true && wakingUntil===null)wakingUntil=Date.now()+90000;
  const waking=!online && data.waking===true && Date.now()<wakingUntil && wakingChecks<18;
  generalReady=data.capabilities?.profile==='general-skill-source/v1' && data.capabilities.curriculumSha256===curriculumHash && Array.isArray(data.capabilities.acceptedIntakeVersions) && data.capabilities.acceptedIntakeVersions.includes(3);
  legacyReady=Array.isArray(data.capabilities?.acceptedIntakeVersions) && data.capabilities.acceptedIntakeVersions.includes(2);
  capabilities=Array.isArray(data.capabilities?.topics)?data.capabilities.topics:[];
  syncGradeOptions();
  if(!planned && !busy && currentQuota?.mode==='paid'){
   const prevTopic=field('topicId').value;
   updateTopics();
   if(prevTopic && Array.from(field('topicId').options).some(o=>o.value===prevTopic)){field('topicId').value=prevTopic;updateTopicSettings(true);}
  }
  $('generator-availability').textContent=online && generalReady?'היצירה זמינה לפי הנושאים והחומר שתבחרו. כל דף חדש נמסר כטיוטה לעיון.':waking
   ? 'מתחברים למנוע היצירה. אחרי זמן ללא שימוש ההתעוררות עשויה להימשך כדקה. לא נוצרת בקשה חדשה.'
   : data.waking===true ? 'המנוע עדיין אינו מוכן. אפשר לנסות שוב באמצעות „רענון מצב היצירה”. הדפים שכבר נוצרו נשארים זמינים.'
   : online && legacyReady?'אפשר לתכנן דף בכל נושא. יצירת חלק מהנושאים עדיין ממתינה לעדכון המנוע.':'מנוע היצירה אינו מחובר כרגע. אפשר לבחור נושא ולתכנן דף; הדפים שכבר נוצרו נשארים זמינים.';
  $('generator-availability').hidden=Boolean(quotaBlock);
  $('generator-availability').classList.toggle('notice',!online);
  restoreDraft();
  const history=Array.isArray(data.history)?data.history:[];
  const worksheets=renderHistory(history);
  const jobs=Array.isArray(data.jobs)?data.jobs:[];
  let current=jobs.find(j=>(submittedJobId && j.id===submittedJobId) || (requestKey && j.request_key===requestKey))
   || history.find(j=>j.id===submittedJobId);
  if(!current && uuid(submittedJobId) && !terminal && !submitting){
   const id=submittedJobId;
   try {
    const details=await read(api+'?id='+encodeURIComponent(id));
    if(submittedJobId===id)current=details.job;
   } catch(error) {
    if(error.status!==404)throw error;
    if(submittedJobId===id){
     terminal=true;attempted=false;
     serveFallback(planned||activeLesson);
    }
   }
  }
  pollFailures=0;
  if(current){submittedJobId=current.id;attempted=false;dispatchPending=current.status==='queued' && dispatchPending;}
  if(current && ['needs_review','failed'].includes(current.status))terminal=true;
  const active=jobs.find(j=>['queued','running'].includes(j.status));
  if(active && !planned && !current){submittedJobId=active.id;requestKey=active.request_key;}
  if(current || active && !planned)saveDraft();
  if(current && worksheets.has(current.id))hideFallback();
  if(quotaBlock || (current && worksheets.has(current.id)))$('generation-history').open=true;
  const awaitingCurrent=submittedJobId && !current && !terminal;
  const running=current && ['queued','running'].includes(current.status)?current:active;
  if((running || awaitingCurrent) && !terminal) {
   busy=true;tick(running?.phase || 'queued',running?.created_at,running);
   if(workerDegraded)serveFallback(running?.lesson||planned||activeLesson,{quiet:true});
   $('create-button').disabled=true;$('edit-plan').disabled=true;scheduleRefresh(4000);
  } else if(!submitting) {
   busy=false;stopClock();$('create-button').disabled=!canCreate(planned) || terminal;$('edit-plan').disabled=false;
   if(current?.status==='failed')serveFallback(current.lesson||planned||activeLesson);
   else if(current?.status==='needs_review')status(worksheets.has(current.id)?labels.needs_review:'היצירה הסתיימה. קובץ להורדה אינו מופיע בהיסטוריה כרגע.');
   else if(attempted)status('טרם התקבל אישור שהבקשה נשמרה. אפשר לבדוק שוב את המצב או לשלוח שוב את אותה הבקשה.');
  }
  // A timed-out POST may commit after the first owner status read. Only poll; never replay it.
  if(attempted && !submitting && !active && !awaitingCurrent && receiptChecks<3){receiptChecks++;scheduleRefresh(4000);}
  if(waking && !active && !awaitingCurrent){wakingChecks++;scheduleRefresh(Math.min(5000,Math.max(1,wakingUntil-Date.now())));}
  const canRetryCurrent=Boolean(terminal && current?.status==='failed' && planned && retryableJobErrors.has(current.error_code) && quotaAllowsCreation);
  $('create-button').hidden=terminal;$('edit-plan').hidden=terminal;retryButton.hidden=!canRetryCurrent;retryButton.disabled=!canRetryCurrent || busy || !canCreate(planned);newDraftButton.hidden=!terminal;newDraftButton.className=canRetryCurrent?'':'primary';newDraftButton.disabled=busy || !online || !quotaAllowsCreation;
  if(!planned && !busy && selectedTopic())updateTopicSettings(true);
  updateWizard();
  return data;
 }
 function readLesson() {
  const topic=selectedTopic(), id=chapterId(topic), legacy=legacyTopic();
  const lessonBoundary=!legacy?{version:1,kind:'curriculum_scope',curriculumSha256:curriculumHash,conceptIds:Array.from(form.querySelectorAll('[name=learnedConcept]:checked')).flatMap(input=>JSON.parse(input.dataset.conceptIds))}:id==='ג10'
   ? {version:1,kind:'division_facts',allowedDivisors:Array.from(form.querySelectorAll('[name=learnedDivisor]:checked'),input=>Number(input.value)),maxDividend:Number(field('boundaryMaxDividend').value)}
   : {version:1,kind:'linear_equations',allowSignedNumbers:field('boundarySignedNumbers').value==='yes'};
  return {version:legacy?2:3,gradeNumber:Number(field('gradeNumber').value),topicId:id,level:field('level').value,lessonBoundary,
   lessonGoal:field('lessonGoal').value,lastLesson:focusLesson(topic,field('lastLesson').value.trim()),alreadyLearned:field('alreadyLearned').value.split(/[\n;]/).map(x=>x.trim()).filter(Boolean),
   minutes:Number(field('minutes').value),questionCount:Number(field('questionCount').value),explicitShortSheet:false};
 }
 field('gradeNumber').addEventListener('change',()=>{clearPlan();const search=$('generation-topic-search');if(search)search.value='';updateTopics();status('');});
 $('generation-topic-search')?.addEventListener('input',filterTopics);
 field('topicId').addEventListener('change',()=>{
  clearPlan();updateTopicSettings(false);
 });
 field('level').addEventListener('change',()=>{clearPlan();updateTopicSettings(true);});
 $('wizard-back').addEventListener('click',()=>{if(!busy && step>0){status('');showStep(step-1);saveDraft();}});
 form.addEventListener('submit',event=>{
  event.preventDefault();if(accessDenied || busy || !initialized || !validScreen())return;
  if(step<3) {
   if(step===1 && !selectedTopic())return;
   if(step===2 && !selectedTopic()?.levels?.includes(field('level').value))return;
   status('');showStep(step+1);saveDraft();return;
  }
  const lesson=readLesson(), topic=selectedTopic();
  if(lesson.lessonBoundary.kind==='curriculum_scope' && !lesson.lessonBoundary.conceptIds.length) {status('סמנו לפחות חלק אחד מתוך החומר שכבר נלמד.');$('boundary-curriculum').focus();return;}
  if(lesson.lessonBoundary.kind==='division_facts' && !lesson.lessonBoundary.allowedDivisors.length) {status('יש לבחור לפחות מחלק אחד שכבר נלמד.');form.querySelector('[name=learnedDivisor]').focus();return;}
  if(lesson.alreadyLearned.length>40 || lesson.alreadyLearned.some(item=>item.length>120)) {$('lesson-options').open=true;field('alreadyLearned').focus();status('יש לכתוב עד 40 תיאורים של ידע קודם, עד 120 תווים בכל תיאור.');return;}
  if(!topic || !topic.levels?.includes(lesson.level)) { status(errors.TOPIC_NOT_SUPPORTED_YET);return; }
  planned=lesson;requestKey=crypto.randomUUID();submittedJobId=null;terminal=false;
  showPlan(true);saveDraft();
 });
 function showPlan(focus) {
  const topic=selectedTopic(),details=$('plan-details');details.replaceChildren();
  const boundary=planned.lessonBoundary;
  const boundaryText=boundary.kind==='curriculum_scope'?conceptGroups(topic).filter(group=>group.ids.some(id=>boundary.conceptIds.includes(id))).map(group=>group.text).join(' · '):boundary.kind==='division_facts'?'מחלקים: '+boundary.allowedDivisors.join(', ')+' · מחולק עד '+boundary.maxDividend:boundary.allowSignedNumbers?'כולל מספרים שליליים':'ללא מספרים שליליים';
  const stop=String(planned.lastLesson||'').replace(/^נושא הדף: «[^»]*»\.\s*(?:כיתה [^.]{1,12}\.\s*)?/,'');
  for(const [title,value] of [['כיתה',field('gradeNumber').selectedOptions[0].textContent],['נושא',topic?.title],['רמה',field('level').selectedOptions[0].textContent],['גבולות התרגול',boundaryText],['נקודת העצירה',stop],['מושגים מוכרים',planned.alreadyLearned.join(' · ')||'לפי תיאור השיעור האחרון'],['היקף',planned.questionCount+' שאלות · '+planned.minutes+' דקות מבוקשות']]) details.append(node('dt',title),node('dd',value));
  form.hidden=true;$('generation-plan').hidden=false;$('create-button').disabled=!canCreate(planned);$('plan-title').tabIndex=-1;if(focus)$('plan-title').focus();status(quotaBlock || (canCreate(planned)?'':'פרטי הדף מוכנים. היצירה בנושא הזה ממתינה למנוע זמין; אפשר לרענן את המצב בלי לשנות את הבחירות.'));
  if(planned && (!online || workerDegraded) && sheetReady(planned))serveFallback(planned);
 }
 function prepareNewDraft() {
  if(busy || accessDenied)return;
  clearPlan();forgetDraft();
  updateTopicSettings(true);
  form.hidden=false;$('generation-plan').hidden=true;$('create-button').hidden=false;$('edit-plan').hidden=false;retryButton.hidden=true;newDraftButton.hidden=true;
  showStep(field('level').value?3:2);status('');
 }
 function retryCurrentPlan() {
  if(busy || accessDenied || !planned || !canCreate(planned))return;
  stopClock();requestKey=crypto.randomUUID();submittedJobId=null;terminal=false;attempted=false;receiptChecks=0;dispatchPending=false;
  form.hidden=true;$('generation-plan').hidden=false;$('create-button').hidden=false;$('edit-plan').hidden=false;retryButton.hidden=true;newDraftButton.hidden=true;
  $('create-button').disabled=false;saveDraft();$('create-button').click();
 }
 $('edit-plan').addEventListener('click',()=>{prepareNewDraft();saveDraft();});
 retryButton.addEventListener('click',retryCurrentPlan);
 newDraftButton.addEventListener('click',prepareNewDraft);
 refreshButton.addEventListener('click',()=>requestRefresh(true));
 let captchaScript;
 async function botToken() {
  const config=await read('/api/noamBotConfig');
  if(!config.active || !/^[A-Za-z0-9_-]{20,100}$/.test(config.siteKey))throw new Error('אימות הדפדפן אינו זמין כרגע.');
  if(!window.grecaptcha) {
   if(!captchaScript) captchaScript=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://www.google.com/recaptcha/api.js?render='+encodeURIComponent(config.siteKey);s.onload=resolve;s.onerror=()=>{captchaScript=null;s.remove();reject(new Error('רכיב Google לא נטען.'));};document.head.append(s);});
   await captchaScript;
  }
  return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('אימות הדפדפן ארך יותר מדי זמן.')),12000);window.grecaptcha.ready(()=>window.grecaptcha.execute(config.siteKey,{action:'teacher_worksheet_generate'}).then(v=>{clearTimeout(timer);resolve(v);},e=>{clearTimeout(timer);reject(e);}));});
 }
 form.addEventListener('input',saveDraft);form.addEventListener('change',saveDraft);
 function followPendingLink() {
  if(!pendingLink)return false;
  const href=pendingLink;pendingLink=null;clearTimeout(navigationTimer);navigationTimer=null;
  window.location.assign(href);return true;
 }
 document.addEventListener('click',event=>{
  const attempt=verificationAttempt, link=event.target?.closest?.('a[href]');
  if(!attempt || !link || event.defaultPrevented || event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.hasAttribute('download'))return;
  if(link.target && link.target.toLowerCase()!=='_self')return;
  const target=new URL(link.href,window.location.href);
  if(target.origin!==window.location.origin || target.pathname===window.location.pathname && target.search===window.location.search)return;
  // Honour an ordinary link click as soon as this explicit creation has a receipt.
  // If verification stalls, leave with the saved plan instead of trapping the teacher.
  event.preventDefault();pendingLink=target.href;
  if(navigationTimer!==null)clearTimeout(navigationTimer);
  navigationTimer=setTimeout(()=>{
   if(verificationAttempt===attempt){attempt.cancelled=true;verificationAttempt=null;submitting=false;busy=false;updateWizard();}
   followPendingLink();
  },25000);
  status('מסיימים את האימות ושומרים את הבקשה לפני המעבר לדף שבחרתם.');
 });
 logoutButton?.addEventListener('click',forgetDraft);
 $('create-button').addEventListener('click',async()=>{
  if(!planned || busy || !canCreate(planned) || terminal){if(planned && !busy && !terminal && sheetReady(planned))serveFallback(planned);return;}busy=true;submitting=true;$('create-button').disabled=true;$('edit-plan').disabled=true;updateWizard();if(workerDegraded)serveFallback(planned);status('מאמתים את הדפדפן. הבקשה טרם נשלחה. יש להמתין לאישור השמירה.');
  const attempt={cancelled:false};verificationAttempt=attempt;
  try {
   const verification=await botToken();
   if(attempt.cancelled)return;
   verificationAttempt=null;
   if(accessDenied || logoutButton?.disabled){busy=false;submitting=false;return;}
   attempted=true;receiptChecks=0;saveDraft();status('שולחים את הבקשה וממתינים לאישור שהיא נשמרה.');
   const created=await read(api,{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({requestKey,lesson:planned,botToken:verification})});
   submittedJobId=created.job?.id || submittedJobId;dispatchPending=created.dispatchPending===true;
   submitting=false;attempted=false;saveDraft();
   if(followPendingLink()){status('הבקשה נשמרה. אפשר לחזור לעמוד כדי לבדוק את מצב היצירה.');return;}
   if(created.job?.id && !['needs_review','failed'].includes(created.job.status)){stopClock();tick(created.job.phase || 'queued',created.job.created_at,created.job);scheduleRefresh(4000);}
   else status('הבקשה נשמרה. אפשר לחזור לעמוד כדי לבדוק את מצב היצירה.');
   if(refreshing)await refreshing.catch(()=>{});
   await requestRefresh();
  } catch(e) {
   if(attempt.cancelled)return;
   verificationAttempt=null;submitting=false;busy=false;stopClock();
   if(denied(e)){refreshFailed(e);return;}
   const quotaStop=e.code==='TRIAL_CLOSED' || e.code==='GENERATION_COMING_SOON' || e.code==='GENERATION_LIMIT' || e.code==='DAILY_GENERATION_LIMIT' || e.code==='DAILY_ATTEMPT_LIMIT' || e.code==='GENERATION_ACTIVE';
   if(e.issues?.length)status(e.message+' '+e.issues.map(i=>i.message).join(' '));
   else if(!quotaStop)serveFallback(planned);
   if(attempted && (!e.status || e.status<400 || e.status>=500)){await requestRefresh(true);return;}
   attempted=false;saveDraft();
   if(e.code==='TRIAL_CLOSED' || e.code==='GENERATION_COMING_SOON' || e.code==='GENERATION_LIMIT' || e.code==='DAILY_GENERATION_LIMIT' || e.code==='DAILY_ATTEMPT_LIMIT' || e.code==='GENERATION_ACTIVE') {
    if(e.code!=='GENERATION_ACTIVE')quotaAllowsCreation=false;
    await requestRefresh(true);
    if(!accessDenied && !busy)status(e.message);
   }
   if(e.code==='GENERATOR_WAKING'){online=false;await requestRefresh(true);}
   $('create-button').disabled=busy || terminal || !canCreate(planned);}
  finally {if(!attempt.cancelled)followPendingLink();$('edit-plan').disabled=busy || accessDenied;updateWizard();}
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestRefresh();});
 updateWizard();requestRefresh();
})();
