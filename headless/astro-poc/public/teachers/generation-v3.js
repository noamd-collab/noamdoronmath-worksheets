/* Generation eligibility and quota are checked independently by the server. */
(() => {
 'use strict';
 const $ = id => document.getElementById(id), form = $('generation-form');
 if (!form) return;
 const api = '/api/teacherGeneration', logoutButton=document.querySelector('[data-teacher-logout]');
 const curriculumHash='57adca1891cbc2ef333709a6adee18045da23035f9e981f091673d2f8547527b';
 let catalog=[], catalogLoading=null, generalReady=false, legacyReady=false, boundaryLegacy=false, accessDenied=false;
 const labels = {queued:'ממתין ליצירה',authoring:'מכינים את השאלות',checking:'בודקים את התוכן והתשובות',rendering:'מפיקים PDF ו־Word',needs_review:'טיוטה מוכנה לעיון שלך',failed:'היצירה נעצרה בבדיקה'};
 const errors = {BROWSER_DELIVERY_REQUIRED:'חיבור מסירת הקבצים אינו מוכן. יש לרענן את העמוד ולנסות שוב.',GENERATION_COMING_SOON:'יצירת דפים חדשים עם AI: בקרוב!!!',TEACHER_SIGN_IN_REQUIRED:'החיבור פג. יש להתחבר שוב עם Google.',TEACHER_PAYMENT_REQUIRED:'הגישה לכלי המורים היא בתשלום. פרטים ורכישה בעמוד המורים.',TEACHER_ACCESS_DENIED:'כדי להיכנס למחולל יש להתחבר עם חשבון Google מאומת.',GENERATOR_OFFLINE:'מנוע היצירה אינו מחובר כרגע. לא נוצרה בקשה חדשה.',GENERATOR_WAKING:'ממתינים למנוע היצירה. לא נוצרה בקשה חדשה; כשהמנוע יהיה מוכן אפשר יהיה ללחוץ שוב על יצירה.',GENERATION_UNAVAILABLE:'היצירה אינה זמינה כרגע. אפשר לנסות שוב; אותה בקשה לא תיווצר פעמיים.',GENERATION_LIMIT:'נוצלו כל 5 היצירות החינמיות בתקופת ההתנסות. דפים ששמרתם ב־Drive זמינים בתיקייה שלכם. דפים שנשמרו בעבר באתר זמינים ב„הדפים שלי”.',DAILY_GENERATION_LIMIT:'נוצלו כל היצירות היומיות להיום במסלול המנוי שלך. המכסה מתחדשת בחצות לפי שעון ישראל, ודפים שנשמרו בעבר באתר זמינים ב„הדפים שלי”.',DAILY_ATTEMPT_LIMIT:'הגעתם למכסה של 6 ניסיונות יצירה להיום. ניסיון שנכשל אינו גורע ממכסת הדפים, ואפשר לנסות שוב מחר מחצות לפי שעון ישראל.',TRIAL_CLOSED:'ההתנסות החינמית אינה פתוחה כעת. אפשר להוריד דפים שנשמרו בעבר באתר מ„הדפים שלי”.',GENERATION_ACTIVE:'כבר מכינים עבורך דף. מצב היצירה יופיע בעמוד הזה. אפשר להתחיל דף נוסף כשהוא יסתיים.',BOT_VERIFICATION_FAILED:'אימות הדפדפן לא הושלם. נסה שוב; אם הבעיה נמשכת, יש לאפשר את רכיב Google בדפדפן.',TOPIC_NOT_SUPPORTED_YET:'הנושא או סוג הדף עדיין אינם זמינים ליצירה.',REQUEST_CONFLICT:'הבקשה השתנתה. חזור לפרטים ואשר אותם מחדש.',LESSON_INVALID:'יש לתקן את פרטי השיעור לפני היצירה.'};
 let capabilities = [], online = false, planned = null, requestKey = null, polling = null, clock = null, startedAt = null, busy = false, submitting = false;
 let submittedJobId = null, terminal = false, pollFailures = 0, refreshing = null, initialized = false, dispatchPending = false;
 let wakingUntil = null, wakingChecks = 0, verificationAttempt=null, pendingLink=null, navigationTimer=null;
 let timingStats = null, activeLesson = null, phaseName = null, phaseEnteredAt = null;
 const field = name => form.elements.namedItem(name);
 const steps=Array.from(form.querySelectorAll('[data-generation-step]')), stepNames=['כיתה','נושא','רמה','השיעור'];
 let step=0, restorePending=true, attempted=false, receiptChecks=0;
 const draftKey='teacher-generation-draft-v1', owner=form.dataset.draftOwner;
 let delivery=null, completedId=null, finishedMessage=null, autoChoice=null, choiceKey=null, autoForKey=null, resultDrive=null, savingToDrive=false;
 const objectUrls=[];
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
 async function loadCatalog() {
  if(catalog.length)return;
  if(catalogLoading)return catalogLoading;
  catalogLoading=(async()=>{
   const response=await fetch('/teachers/generation-curriculum.json',{credentials:'omit',cache:'no-cache',redirect:'error',signal:AbortSignal.timeout(15000)});
   if(!response.ok)throw new Error('לא הצלחנו לטעון את הנושאים. אפשר לנסות לרענן.');
   const bytes=await response.arrayBuffer();
   if(bytes.byteLength>100000)throw new Error('רשימת הנושאים אינה זמינה כרגע.');
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
   if(hash!==curriculumHash)throw new Error('רשימת הנושאים התעדכנה. יש לרענן את הדף.');
   const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
   if(data.version!==1 || !Array.isArray(data.topics) || data.topics.length!==232)throw new Error('רשימת הנושאים אינה זמינה כרגע.');
   catalog=data.topics.map(([topicId,order,title,domain,concepts])=>{
    const track=topicId.split(':')[0], elementary=/^[א-ו]/.test(topicId), gradeNumber=elementary?'אבגדהו'.indexOf(topicId[0])+1:data.tracks[track].gradeNumber;
    return {topicId,order,title:gradeNumber===9?title+' · '+data.tracks[track].label:title,gradeNumber,domain,concepts,
     levels:track==='g9m'?['b']:track==='g9r'?['a','e']:['b','a','e']};
   });
  })().finally(()=>{catalogLoading=null;});
  return catalogLoading;
 }
 const selectedTopic=()=>catalog.find(t=>t.topicId===field('topicId').value && t.gradeNumber===Number(field('gradeNumber').value));
 const legacyTopic=()=>!generalReady && legacyReady && capabilities.some(t=>t.topicId===field('topicId').value && t.enabled===true && t.e2eVerified===true && ['ג10','g7:equations'].includes(t.topicId));
 function conceptGroups(topic) {
  const groups=new Map();
  for(const [index,text] of (topic?.concepts || []).entries()) {
   // Merge spelling variants only, never infer a new curricular subtopic.
   let key=/\d/.test(text)?text:text.normalize('NFC').replace(/[\u0591-\u05bd\u05bf-\u05c7'"׳״.\s]/gu,'');
   const triangle=key.replace(/^משפטחפיפה/,'');
   if(/^[צז]{3}$/.test(triangle))key='משפטחפיפה:'+triangle;
   if(!groups.has(key))groups.set(key,{text,ids:[]});
   groups.get(key).ids.push(topic.topicId+'#'+index);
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
 function canCreate(lesson) {
  const topic=capabilities.find(t=>t.topicId===lesson?.topicId && t.gradeNumber===lesson?.gradeNumber);
  const legacy=topic?.legacy?.intakeVersion===2?topic.legacy:topic;
  return online && quotaAllowsCreation && topic?.enabled===true && (lesson.version===3?generalReady && topic.readiness==='private_draft':legacyReady && legacy?.e2eVerified===true && legacy.levels?.includes(lesson.level) && legacy.questionCounts?.includes(lesson.questionCount)) &&
   topic.levels?.includes(lesson.level) && topic.questionCounts?.includes(lesson.questionCount) && (!Array.isArray(topic.goals) || topic.goals.includes(lesson.lessonGoal));
 }
 function status(text) { $('generation-status').textContent=text; }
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
 function clearPlan() {clearDelivery();stopClock();attempted=false;receiptChecks=0;planned=null;requestKey=null;submittedJobId=null;terminal=false;dispatchPending=false;}
 function resetBoundary() {
  form.querySelectorAll('[name=learnedDivisor]').forEach(input=>{input.checked=false;});
  field('boundaryMaxDividend').value='';field('boundarySignedNumbers').value='';
  const topic=field('topicId').value;
  const legacy=legacyTopic();boundaryLegacy=legacy;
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
   status(`${lead}עברו ${elapsed} שניות · נותרו כ־${est.remainingSeconds} שניות (סה״כ משוער: כ־${est.estimatedTotalSeconds} שניות). יש להשאיר את העמוד פתוח לקבלת הקבצים.`);
   renderLiveCard(stageKey,elapsed,est);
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
  }
  const retry=pollFailures<=3 && !accessDenied && (wakingUntil===null || Date.now()<wakingUntil);
  status(error.message+(retry?' ננסה לבדוק שוב את המצב.':' אפשר לבדוק שוב באמצעות „רענון מצב היצירה”.'));
  $('generator-availability').textContent=accessDenied?error.message:'לא הצלחנו לבדוק את זמינות היצירה כרגע.';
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
  for(const topic of catalog.filter(t=>t.gradeNumber===grade && (!restrictTopics || (capabilities.length?capabilities.some(c=>c.topicId===t.topicId && c.gradeNumber===grade && c.enabled===true):paidLaunchTopics.has(t.topicId))))) { const o=node('option',topic.title);o.value=topic.topicId;select.append(o); }
  select.disabled=select.options.length<2;
  $('topic-unavailable').hidden=!grade || !select.disabled;
  updateTopicSettings(false);
 }
 function updateTopicSettings(preserve) {
  const topic=selectedTopic(), grade=Number(field('gradeNumber').value);
  const cap=capabilities.find(t=>t.topicId===topic?.topicId && t.gradeNumber===grade && t.enabled===true);
  const levels=(currentQuota?.mode==='paid' && (cap?.levels?.length || !capabilities.length))?(cap?.levels || ['b']):legacyTopic()?cap?.levels:topic?.levels;
  const level=field('level');
  for(const option of level.options)option.disabled=Boolean(option.value) && !levels?.includes(option.value);
  if(!preserve || !levels?.includes(level.value))level.value='';
  if(!preserve || boundaryLegacy!==legacyTopic())resetBoundary();
  const goalSelect=field('lessonGoal'), allowedGoals=currentQuota?.mode==='paid'?(Array.isArray(cap?.goals) && cap.goals.length?cap.goals:(topic?.topicId==='ג10'?['practice','review']:['practice'])):['practice','review'];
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
  'PROVIDER_UNAVAILABLE','PROVIDER_HTTP_ERROR','PROVIDER_TLS_ERROR','WORKER_INTERRUPTED','WORKER_FAILED','BROWSER_DELIVERY_INTERRUPTED'
 ]);
 function jobFailureMessage(code) {
  const sourceReasons={
   SOURCE_PLAIN_MATH:'בטיוטה הופיע ביטוי מתמטי בתוך טקסט רגיל, ולכן לא נוצר קובץ להורדה.',
   SOURCE_NOTATION:'בטיוטה הופיע סימון מתמטי שגוי או לא נתמך, ולכן לא נוצר קובץ להורדה.',
   SOURCE_RICH_TEXT:'מבנה הטקסט בטיוטה מנע את הפקתו בקובץ להורדה.'
  };
  const attemptsExhausted=currentQuota?.mode==='paid' && currentQuota.remainingAttemptsToday===0;
  const note=currentQuota?.mode==='paid'
   ? (attemptsExhausted
     ? ' '+errors.DAILY_ATTEMPT_LIMIT
     : ' ניסיון שלא הושלם אינו גורע מ־'+currentQuota.dailyLimit+' הדפים היומיים (נותרו '+currentQuota.remainingAttemptsToday+' מתוך '+currentQuota.dailyAttemptLimit+' ניסיונות להיום).')
   : '';
  if(Object.hasOwn(sourceReasons,code))return sourceReasons[code]+(attemptsExhausted?'':' אפשר לשלוח בקשה חדשה לאותו שיעור.')+note;
  if(code==='BROWSER_DELIVERY_INTERRUPTED')return 'לא התקבל אישור ששני הקבצים הגיעו לחלון הזה. אפשר להתחיל יצירה חדשה ולהשאיר את העמוד פתוח עד להורדה.'+note;
  if(draftValidationErrors.has(code))return 'התוכן שנוצר לא עבר את בדיקות הדף.'+(attemptsExhausted?'':' אפשר לשלוח בקשה חדשה לאותו שיעור.')+note;
  if(['PROVIDER_UNAVAILABLE','PROVIDER_HTTP_ERROR','PROVIDER_TLS_ERROR'].includes(code))return 'שירות הכנת השאלות לא היה זמין בזמן היצירה.'+(attemptsExhausted?'':' אפשר לנסות שוב מאוחר יותר.')+note;
  if(code==='WORKER_INTERRUPTED' || code==='WORKER_FAILED')return 'עיבוד הדף בשרת נפסק לפני שהטיוטה הושלמה.'+(attemptsExhausted?'':' אפשר לשלוח בקשת יצירה חדשה.')+note;
  return 'הטיוטה לא הושלמה.'+(attemptsExhausted?'':' כדי לנסות שוב, יש לשלוח בקשת יצירה חדשה.')+note;
 }
 const historyViews = new WeakMap(), historyControls = new WeakMap();
 const artifactTypes = {pdf:'application/pdf', docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
 function artifactPath(id, kind) {
  return api+'?id='+encodeURIComponent(id)+'&file='+kind;
 }
 async function driveArtifact(id, kind, title) {
  const response = await fetch(artifactPath(id, kind), {credentials:'same-origin', cache:'no-store', redirect:'error'});
  if (!response.ok || response.headers.get('content-type')?.split(';')[0] !== artifactTypes[kind]) {
   throw new Error('לא ניתן להוריד את הקובץ לשמירה ב־Google Drive.');
  }
  const blob = await response.blob();
  if (!blob.size) throw new Error('התקבל קובץ ריק. אפשר לנסות לשמור שוב.');
  return {name:title+'.'+kind, blob};
 }
 function clearDelivery() {
  if(verificationAttempt){verificationAttempt.cancelled=true;verificationAttempt=null;submitting=false;busy=false;}
  delivery?.close();
  delivery=null; savingToDrive=false;
  completedId=null;
  finishedMessage=null;
  autoForKey=null;
  autoChoice?.destroy?.(); autoChoice=null; choiceKey=null;
  resultDrive?.destroy?.(); resultDrive=null;
  $('generation-drive-choice').replaceChildren();
  while (objectUrls.length) URL.revokeObjectURL(objectUrls.pop());
  const result=$('generation-received'); result.replaceChildren(); result.hidden=true;
 }
 function prepareDriveChoice() {
  if (!requestKey || choiceKey===requestKey) return;
  autoChoice?.destroy?.();
  $('generation-drive-choice').replaceChildren();
  choiceKey=requestKey;
  autoChoice=window.NoamDriveLibrary?.mount($('generation-drive-choice'),{offerAutoSave:true});
 }
 async function showReceived(job) {
  if (completedId===job.id) return finishedMessage;
  const receiver=delivery;
  if (!receiver || receiver.key!==job.request_key) return 'הקבצים נמסרו לחלון שבו התחילה היצירה. אם החלון נסגר לפני שמירה, אפשר להתחיל יצירה חדשה.';
  completedId=job.id;
  try {
   const title=catalog.find(topic=>topic.topicId===planned?.topicId)?.title || 'דף לשיעור';
   const filename=title+' – '+job.created_at.slice(0,10);
   const files=await receiver.finish(job,filename);
   if (delivery!==receiver || accessDenied) return '';
   const target=$('generation-received');
   const actions=node('div',null,'actions');
   for (const {name,blob} of files) {
    const link=node('a',blob.type===artifactTypes.pdf?'הורדת PDF לעיון':'הורדת Word לעריכה','download');
    const url=URL.createObjectURL(blob); objectUrls.push(url); link.href=url; link.setAttribute('download',name); actions.append(link);
   }
   target.replaceChildren(node('h2',title),node('p','טיוטה לעיון. יש לבדוק את השאלות והתשובות לפני שימוש בכיתה.'),actions);
   target.hidden=false;
   if(window.NoamDriveLibrary?.mount){
    const drive=node('section'); drive.setAttribute('aria-label','שמירה ב־Google Drive'); target.append(drive);
    resultDrive=window.NoamDriveLibrary.mount(drive,{getKey:()=>'ai-'+job.id,getFiles:async()=>files});
   }
   finishedMessage='הקבצים מוכנים בדפדפן. אפשר להוריד אותם או לשמור ב־Google Drive.';
   if (autoForKey===job.request_key && autoChoice?.saveIfChosen) {
    savingToDrive=true;
    try {
     const folder=await autoChoice.saveIfChosen(files,'ai-'+job.id);
     if (delivery===receiver) finishedMessage=folder
      ? 'שני הקבצים נשמרו בתיקייה שלך ב־Google Drive. הם זמינים גם להורדה כאן.'
      : 'שני הקבצים מוכנים להורדה. כדי לשמור אותם ב־Google Drive, יש לאשר את השמירה בעמוד.';
    } catch {
     if (delivery===receiver) finishedMessage='שני הקבצים מוכנים להורדה. השמירה ב־Google Drive לא הושלמה. אפשר לנסות שוב מכאן.';
    } finally { if(delivery===receiver)savingToDrive=false; }
   }
  } catch {
   if(delivery===receiver) finishedMessage='לא התקבלו שני הקבצים בשלמותם. אפשר להתחיל יצירה חדשה ולהשאיר את העמוד פתוח.';
  }
  return finishedMessage;
 }
 function renderHistory(history) {
  const root=$('generation-jobs'), worksheets=new Set();
  const previous = new Map(Array.from(root.children, row => [row.dataset.jobId, row]));
  let position = 0;
  for(const job of history) {
   if(job.delivery_mode==='browser-v1' || job.status!=='needs_review' || !Array.isArray(job.formats))continue;
   const formats=['pdf','docx'].filter(kind=>job.formats.includes(kind));
   if(!formats.length)continue;
   const result=job.result, checks=result?.checks;
   const allPassed=result?.automatedChecksPassed===true && (checks===undefined || Array.isArray(checks) && checks.every(c=>c?.status==='PASS'));
   const reviewReady=result?.automatedChecksPassed===false && result.authoringProfile==='general-skill-source/v1' && result.renderingChecksPassed===true && result.humanReviewRequired===true && Array.isArray(checks) && checks.length>0 && checks.every(c=>c?.status==='PASS' || c?.status==='REVIEW');
   if(!allPassed && !reviewReady)continue;
   worksheets.add(job.id);
   const topic=catalog.find(t=>t.topicId===job.lesson?.topicId);
   const title = topic?.title || 'דף לשיעור';
   const view = JSON.stringify([formats,title,job.created_at,job.lesson?.lastLesson,allPassed]);
   const existing = previous.get(job.id);
   const next = root.children[position++] || null;
   // Polling also runs while the Drive consent popup is open. Keep its controls and focus.
   if (existing && historyViews.get(existing) === view) {
    if (existing !== next) root.insertBefore(existing, next);
    continue;
   }
   const article=node('article',null,'generation-job');
   article.dataset.jobId = job.id;
   historyViews.set(article, view);
   article.append(node('h3',title));
   article.append(node('p',new Date(job.created_at).toLocaleString('he-IL')+' · '+labels.needs_review));
   if(job.lesson?.lastLesson)article.append(node('p','נקודת העצירה: '+job.lesson.lastLesson));
   article.append(node('p',allPassed?'הבדיקות האוטומטיות עברו. יש לעיין בטיוטה לפני שימוש בכיתה.':'טיוטה לבדיקה — חלק מההסברים או ההוכחות דורשים בדיקה שלך.'));
   const actions=node('div',null,'actions');
   for(const kind of formats) {
    const link=node('a',kind==='pdf'?'הורדת PDF לעיון':'הורדת Word לעריכה','download');
    link.href=artifactPath(job.id,kind);
    actions.append(link);
   }
   article.append(actions);
   root.insertBefore(article, next);
   if (window.NoamDriveLibrary?.mount) {
    const drive = node('section');
    drive.setAttribute('aria-label','שמירת '+title+' ב־Google Drive');
    article.append(drive);
    const filename = title+' – '+job.created_at.slice(0,10);
    historyControls.set(article, window.NoamDriveLibrary.mount(drive, {
     getKey: () => 'ai-'+job.id,
     getFiles: () => Promise.all(formats.map(kind => driveArtifact(job.id, kind, filename))),
    }));
   }
  }
  while (root.children.length > position) {
   const last=root.lastElementChild; historyControls.get(last)?.destroy?.(); last.remove();
  }
  $('history-empty').hidden=worksheets.size>0;
  return worksheets;
 }
 async function applyHealth(data) {
  if(pollFailures)status('');
  accessDenied=false;online=data.online===true;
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
   : data.waking===true ? 'המנוע עדיין אינו מוכן. אפשר לנסות שוב באמצעות „רענון מצב היצירה”. דפים שנשמרו בעבר באתר זמינים ב„הדפים שלי”.'
   : online && legacyReady?'אפשר לתכנן דף בכל נושא. יצירת חלק מהנושאים עדיין ממתינה לעדכון המנוע.':'מנוע היצירה אינו מחובר כרגע. אפשר לבחור נושא ולתכנן דף; דפים שנשמרו בעבר באתר זמינים ב„הדפים שלי”.';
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
     status('בקשת היצירה השמורה אינה זמינה. אפשר להתחיל דף חדש.');
    }
   }
  }
  pollFailures=0;
  if(current){submittedJobId=current.id;attempted=false;dispatchPending=current.status==='queued' && dispatchPending;}
  if(current && ['needs_review','failed'].includes(current.status))terminal=true;
  const active=jobs.find(j=>['queued','running'].includes(j.status));
  if(active && !planned && !current){submittedJobId=active.id;requestKey=active.request_key;}
  if(current || active && !planned)saveDraft();
  if(quotaBlock || (current && worksheets.has(current.id)))$('generation-history').open=true;
  const awaitingCurrent=submittedJobId && !current && !terminal;
  const running=current && ['queued','running'].includes(current.status)?current:active;
  if((running || awaitingCurrent) && !terminal) {
   busy=true;tick(running?.phase || 'queued',running?.created_at,running);
   $('create-button').disabled=true;$('edit-plan').disabled=true;scheduleRefresh(4000);
  } else if(!submitting) {
   busy=false;stopClock();$('create-button').disabled=!canCreate(planned) || terminal;$('edit-plan').disabled=false;
   if(current?.status==='failed'){ delivery?.close(); delivery=null; autoForKey=null; status(jobFailureMessage(current.error_code)); }
   else if(current?.status==='needs_review' && current.delivery_mode==='browser-v1')status(await showReceived(current));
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
  const legacy=legacyTopic();
  const lessonBoundary=!legacy?{version:1,kind:'curriculum_scope',curriculumSha256:curriculumHash,conceptIds:Array.from(form.querySelectorAll('[name=learnedConcept]:checked')).flatMap(input=>JSON.parse(input.dataset.conceptIds))}:field('topicId').value==='ג10'
   ? {version:1,kind:'division_facts',allowedDivisors:Array.from(form.querySelectorAll('[name=learnedDivisor]:checked'),input=>Number(input.value)),maxDividend:Number(field('boundaryMaxDividend').value)}
   : {version:1,kind:'linear_equations',allowSignedNumbers:field('boundarySignedNumbers').value==='yes'};
  return {version:legacy?2:3,gradeNumber:Number(field('gradeNumber').value),topicId:field('topicId').value,level:field('level').value,lessonBoundary,
   lessonGoal:field('lessonGoal').value,lastLesson:field('lastLesson').value.trim(),alreadyLearned:field('alreadyLearned').value.split(/[\n;]/).map(x=>x.trim()).filter(Boolean),
   minutes:Number(field('minutes').value),questionCount:Number(field('questionCount').value),explicitShortSheet:false};
 }
 field('gradeNumber').addEventListener('change',()=>{clearPlan();updateTopics();status('');});
 field('topicId').addEventListener('change',()=>{
  clearPlan();updateTopicSettings(false);
 });
 field('level').addEventListener('change',clearPlan);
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
  prepareDriveChoice();
  const topic=selectedTopic(),details=$('plan-details');details.replaceChildren();
  const boundary=planned.lessonBoundary;
  const boundaryText=boundary.kind==='curriculum_scope'?conceptGroups(topic).filter(group=>group.ids.some(id=>boundary.conceptIds.includes(id))).map(group=>group.text).join(' · '):boundary.kind==='division_facts'?'מחלקים: '+boundary.allowedDivisors.join(', ')+' · מחולק עד '+boundary.maxDividend:boundary.allowSignedNumbers?'כולל מספרים שליליים':'ללא מספרים שליליים';
  for(const [title,value] of [['כיתה',field('gradeNumber').selectedOptions[0].textContent],['נושא',topic?.title],['רמה',field('level').selectedOptions[0].textContent],['גבולות התרגול',boundaryText],['נקודת העצירה',planned.lastLesson],['מושגים מוכרים',planned.alreadyLearned.join(' · ')||'לפי תיאור השיעור האחרון'],['היקף',planned.questionCount+' שאלות · '+planned.minutes+' דקות מבוקשות']]) details.append(node('dt',title),node('dd',value));
  form.hidden=true;$('generation-plan').hidden=false;$('create-button').disabled=!canCreate(planned);$('plan-title').tabIndex=-1;if(focus)$('plan-title').focus();status(quotaBlock || (canCreate(planned)?'':'פרטי הדף מוכנים. היצירה בנושא הזה ממתינה למנוע זמין; אפשר לרענן את המצב בלי לשנות את הבחירות.'));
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
  clearDelivery();stopClock();requestKey=crypto.randomUUID();prepareDriveChoice();submittedJobId=null;terminal=false;attempted=false;receiptChecks=0;dispatchPending=false;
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
 logoutButton?.addEventListener('click',()=>{forgetDraft();clearDelivery();});
 window.addEventListener('pagehide', clearDelivery);
 window.addEventListener('beforeunload',event=>{
  if (delivery && (!terminal || !finishedMessage || savingToDrive)) {event.preventDefault(); event.returnValue='';}
 });
 window.addEventListener('noam:account-changed',async()=>{
  if (!delivery || !window.NoamGoogleClient) return;
  const {data,error}=await window.NoamGoogleClient.auth.getSession().catch(()=>({error:true}));
  if (error || data?.session?.user?.id!==owner) clearDelivery();
 });
 $('create-button').addEventListener('click',async()=>{
  if(!planned || busy || !canCreate(planned) || terminal)return;busy=true;submitting=true;$('create-button').disabled=true;$('edit-plan').disabled=true;updateWizard();status('מאמתים את הדפדפן. הבקשה טרם נשלחה. יש להמתין לאישור השמירה.');
  const attempt={cancelled:false,key:requestKey,save:autoChoice?.wantsAutoSave?.()===true};verificationAttempt=attempt;
  try {
   const verification=await botToken();
   if(attempt.cancelled)return;
   if(accessDenied || logoutButton?.disabled){verificationAttempt=null;busy=false;submitting=false;return;}
   if (!window.NoamWorksheetDelivery) throw new Error('החיבור למסירת הקבצים לא נטען. אפשר לרענן את העמוד ולנסות שוב.');
   if (!delivery || delivery.key!==requestKey) {
    delivery?.close();
    const receiver=await window.NoamWorksheetDelivery.open(owner,requestKey);
    if (attempt.cancelled || requestKey!==attempt.key || accessDenied || logoutButton?.disabled) {receiver.close();verificationAttempt=null;submitting=false;busy=false;return;}
    delivery=receiver;
   }
   verificationAttempt=null;
   autoForKey=attempt.save ? requestKey : null;
   attempted=true;receiptChecks=0;saveDraft();status('שולחים את הבקשה וממתינים לאישור שהיא נשמרה.');
   const created=await read(api,{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({requestKey,lesson:planned,botToken:verification,deliveryMode:'browser-v1',deliveryReady:true})});
   submittedJobId=created.job?.id || submittedJobId;dispatchPending=created.dispatchPending===true;
   submitting=false;attempted=false;saveDraft();
   if(followPendingLink()){status('הבקשה נשמרה. יש להשאיר את העמוד פתוח לקבלת הקבצים.');return;}
   if(created.job?.id && !['needs_review','failed'].includes(created.job.status)){stopClock();tick(created.job.phase || 'queued',created.job.created_at,created.job);scheduleRefresh(4000);}
   else status('הבקשה נשמרה. יש להשאיר את העמוד פתוח לקבלת הקבצים.');
   if(refreshing)await refreshing.catch(()=>{});
   await requestRefresh();
  } catch(e) {
   if(attempt.cancelled)return;
   verificationAttempt=null;submitting=false;busy=false;stopClock();status(e.message+(e.issues?.length?' '+e.issues.map(i=>i.message).join(' '):''));
   if(denied(e)){refreshFailed(e);return;}
   if(attempted && (!e.status || e.status<400 || e.status>=500)){await requestRefresh(true);return;}
   delivery?.close();delivery=null;autoForKey=null;attempted=false;saveDraft();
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
