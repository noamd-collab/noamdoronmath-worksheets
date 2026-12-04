import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { handleTeacherGeneration, type GenerationDependencies } from '../src/lib/teacherGeneration';
import { createGenerationStore, GenerationStoreError, generationSessionToken, readPublicGenerationTrial, type GenerationQuota } from '../src/lib/teacherGenerationStore';
import { loadGenerationCurriculum } from '../src/lib/teacherGenerationCurriculum';
import { parseTeacherGenerationCurriculum, GENERATION_CURRICULUM_SHA256 } from '../src/lib/teacherGenerationContract';
import { authorizeTeacherRequest, TEACHER_SESSION_COOKIE, TEACHER_PRIVATE_HEADERS } from '../src/lib/teacherAccess';
import { TEACHER_ACCESS_CONFIG } from '../src/lib/teacherAccessConfig';
import { createTeacherWorkerWake } from '../src/lib/teacherWorkerWake';

// All Auth, CAPTCHA and transport substitutes below are in-process fixtures.
// This suite never contacts a live Auth, CAPTCHA, storage or model endpoint.
const origin = 'https://www.noamdoronmath.co.il';
const owner = TEACHER_ACCESS_CONFIG.ownerUserId;
const requestKey = '11111111-1111-4111-8111-111111111111';
const jobId = '22222222-2222-4222-8222-222222222222';
const rawCurriculum = readFileSync(new URL('../public/teachers/generation-curriculum.json', import.meta.url));
const curriculum = parseTeacherGenerationCurriculum(JSON.parse(rawCurriculum.toString()));
const lesson = { version: 2, lessonBoundary: {version: 1, kind: 'division_facts', allowedDivisors: [1,2,3,4,5,6,7,8,9,10], maxDividend: 100}, gradeNumber: 3, topicId: 'ג10', level: 'b', lessonGoal: 'practice',
  lastLesson: 'חילוק בתחום לוח הכפל', alreadyLearned: ['כפל'], minutes: 45, questionCount: 12, explicitShortSheet: false };
const requestHash = createHash('sha256').update(JSON.stringify(lesson)).digest('hex');
const job = { id: jobId, request_key: requestKey, request_hash: requestHash, status: 'queued', lesson };
const input = (extra = {}) => ({ requestKey, lesson, botToken: 'local-unit-fixture', ...extra });
function post(body: unknown = input(), headers: Record<string, string> = {}) {
  return new Request(origin + '/api/teacherGeneration', { method: 'POST',
    headers: { origin, 'sec-fetch-site': 'same-origin', 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body) });
}
function fixture() {
  const calls: string[] = [];
  const store = {
    health: async () => { calls.push('health'); return { online: true, capabilities: { acceptedIntakeVersions: [2], topics: [{ topicId: 'ג10', gradeNumber: 3,
      enabled: true, e2eVerified: true, levels: ['b'], questionCounts: [12] }] } }; },
    quota: async (): Promise<GenerationQuota> => ({ mode:'owner', totalLimit:null, remainingTotal:null, active:true, startsAt:null, endsAt:null }),
    list: async (): Promise<any[]> => { calls.push('list'); return []; },
    createdWorksheets: async (): Promise<any[]> => { calls.push('history'); return []; },
    get: async (_id: string): Promise<any> => { calls.push('get'); return job; },
    findRequest: async (_key: string): Promise<any> => { calls.push('find'); return null; },
    enqueue: async (row: Record<string, unknown>) => { calls.push('enqueue'); assert.equal(row.owner_id, owner); return job; },
    download: async (_owner: string, _id: string, _kind: 'pdf' | 'docx') => { calls.push('download'); return new Response('PDF', { headers: { 'content-length': '3' } }); },
  };
  const deps: GenerationDependencies = { store,
    authorize: async () => { calls.push('auth'); return { ok: true, userId: owner, expiresAt: 2e9 }; },
    loadCurriculum: async () => { calls.push('curriculum'); return curriculum; },
    verifyBot: async () => { calls.push('bot'); return true; },
    // The paid flows below test the generator as it works when open to subscribers.
    paidGenerationOpen: true,
  };
  return { calls, store, deps };
}
async function code(response: Response, status: number, expected: string) {
  assert.equal(response.status, status); const body = await response.json();
  assert.equal(body.code ?? body.error, expected);
  assert.match(response.headers.get('cache-control')!, /no-store/);
}

test('version3 grade8 uses pinned general profile and explicit scope without claiming e2e verification',async()=>{
 const f=fixture(),lesson3={...lesson,version:3,gradeNumber:8,topicId:'g8:congruence',questionCount:20,alreadyLearned:[],
  lessonBoundary:{version:1,kind:'curriculum_scope',curriculumSha256:GENERATION_CURRICULUM_SHA256,conceptIds:['g8:congruence#0']}};
 const capabilities={profile:'general-skill-source/v1',curriculumSha256:GENERATION_CURRICULUM_SHA256,acceptedIntakeVersions:[2,3],
  topics:[{topicId:lesson3.topicId,gradeNumber:8,enabled:true,e2eVerified:false,readiness:'private_draft',levels:['b','a','e'],questionCounts:[20]}]};
 f.store.health=async()=>({online:true,capabilities}) as any;
 assert.equal((await handleTeacherGeneration(post(input({lesson:lesson3})),f.deps)).status,202);
 assert.equal(f.calls.filter(x=>x==='bot').length,1);assert.equal(f.calls.filter(x=>x==='enqueue').length,1);
 for(const mutation of [(c:any)=>{c.profile='unknown';},(c:any)=>{c.curriculumSha256='0'.repeat(64);},(c:any)=>{c.acceptedIntakeVersions=[2];},
  (c:any)=>{c.topics[0].enabled=false;},(c:any)=>{c.topics[0].readiness='planned';},(c:any)=>{c.topics[0].gradeNumber=7;},
  (c:any)=>{c.topics[0].levels=['a'];},(c:any)=>{c.topics[0].questionCounts=[21];}]) {
  const invalid=structuredClone(capabilities);mutation(invalid);f.calls.length=0;
  f.store.health=async()=>({online:true,capabilities:invalid}) as any;
  await code(await handleTeacherGeneration(post(input({lesson:lesson3})),f.deps),422,'TOPIC_NOT_SUPPORTED_YET');
  assert.ok(!f.calls.includes('enqueue')&&!f.calls.includes('bot'));
 }
});

test('status uses the authorized database session for the Jerusalem allowance and never accepts a browser owner override', async () => {
  const f=fixture();
  const response=await handleTeacherGeneration(new Request(origin+'/api/teacherGeneration?ownerId=untrusted&dailyLimit=0'),f.deps);
  assert.deepEqual((await response.json()).quota,await f.store.quota());
  const remaining={mode:'trial',totalLimit:5,remainingTotal:2,active:true,startsAt:'2026-11-22T15:00:00Z',endsAt:'2026-11-25T15:00:00Z'};
  const store=createGenerationStore('unit-user-token',async(url,init)=>{
    assert.equal(new URL(String(url)).pathname,'/rest/v1/rpc/noam_teacher_generation_quota_status');
    assert.deepEqual(JSON.parse(String(init?.body)),{});
    assert.equal(new Headers(init?.headers).get('authorization'),'Bearer unit-user-token');
    return Response.json({...remaining,ignored:'not returned'});
  },'fixture-server-key');
  assert.deepEqual(await store.quota(),remaining);
});

test('active creation and exhausted trial quota have distinct responses, gateway throttles stay service errors', async () => {
  for(const [status,body,expected] of [
    [423,{code:'PT423',message:'GENERATION_ACTIVE'},'GENERATION_ACTIVE'],
    [429,{code:'PT429',message:'GENERATION_LIMIT'},'GENERATION_LIMIT'],
    [429,{error:'rate limit'},'GENERATION_UNAVAILABLE'],
    [403,{code:'PT403',message:'TRIAL_CLOSED'},'TRIAL_CLOSED'],
    [503,{code:'PT503',message:'TRIAL_WORKER_UNAVAILABLE'},'GENERATOR_OFFLINE'],
    [403,{code:'42501',message:'GENERATION_ACCESS_DENIED'},'GENERATION_UNAVAILABLE'],
  ] as const){
    const store=createGenerationStore('unit-user-token',async()=>Response.json(body,{status}),'fixture-server-key');
    await assert.rejects(store.enqueue({}),e=>e instanceof GenerationStoreError && e.code===expected);
  }
});

test('actual Python general heartbeat agrees with API admission for all232 source topics and retains v2 bounds',async()=>{
 const capabilities=JSON.parse(execFileSync('python3',['-c',"import json; from pathlib import Path; from runtime_catalog import general_capabilities; print(json.dumps(general_capabilities(json.loads(Path('capabilities.json').read_text()))))"],{
  cwd:fileURLToPath(new URL('../../../tools/teacher-generation/',import.meta.url)),encoding:'utf8'}));
 assert.equal(capabilities.topics.length,232);assert.equal(capabilities.profile,'general-skill-source/v1');
 for(const cap of capabilities.topics) {
  const f=fixture();f.store.health=async()=>({online:true,capabilities});
  const topicLesson={...lesson,version:3,gradeNumber:cap.gradeNumber,topicId:cap.topicId,level:cap.levels[0],questionCount:cap.questionCounts[0],alreadyLearned:[],
   lessonBoundary:{version:1,kind:'curriculum_scope',curriculumSha256:GENERATION_CURRICULUM_SHA256,conceptIds:[cap.topicId+'#0']}};
  assert.equal((await handleTeacherGeneration(post(input({lesson:topicLesson})),f.deps)).status,202,cap.topicId);
 }
 const f=fixture();f.store.health=async()=>({online:true,capabilities});
 assert.equal((await handleTeacherGeneration(post(),f.deps)).status,202,'legacy v2 supported draft');
 f.calls.length=0;await code(await handleTeacherGeneration(post(input({lesson:{...lesson,level:'a',questionCount:20}})),f.deps),422,'TOPIC_NOT_SUPPORTED_YET');
 assert.ok(!f.calls.includes('enqueue')&&!f.calls.includes('bot'));
});

test('owner can download an explicit general review draft only with successful rendering and no failed checks',async()=>{
 const result={authoringProfile:'general-skill-source/v1',automatedChecksPassed:false,renderingChecksPassed:true,humanReviewRequired:true,
  checks:[{name:'render',status:'PASS'},{name:'didactic',status:'REVIEW'}],reviewFindings:[{code:'DIDACTIC_REVIEW',count:1}]};
 const url=origin+'/api/teacherGeneration?id='+jobId+'&file=pdf';
 const f=fixture();f.store.get=async()=>({...job,status:'needs_review',result});
 assert.equal((await handleTeacherGeneration(new Request(url),f.deps)).status,200);
 for(const change of [{authoringProfile:'unknown'},{renderingChecksPassed:false},{humanReviewRequired:false},{checks:[]},{checks:[{status:'FAIL'}]},{checks:[{status:'SKIP'}]},{automatedChecksPassed:true,checks:[{status:'FAIL'}]}]) {
  f.calls.length=0;f.store.get=async()=>({...job,status:'needs_review',result:{...result,...change}});
  await code(await handleTeacherGeneration(new Request(url),f.deps),409,'DRAFT_NOT_AVAILABLE');
  assert.ok(!f.calls.includes('download'));
 }
 for(const status of [401,403] as const) {
  f.calls.length=0;f.deps.authorize=async()=>({ok:false,status,code:status===401?'TEACHER_SIGN_IN_REQUIRED':'TEACHER_ACCESS_DENIED'});
  assert.equal((await handleTeacherGeneration(new Request(url),f.deps)).status,status);assert.deepEqual(f.calls,[]);
 }
});

test('anonymous and denied identities never wake cloud compute, including health GET', async () => {
  for (const status of [401, 403] as const) for (const request of [post(), new Request(origin + '/api/teacherGeneration')]) {
    const f = fixture();
    f.deps.authorize = async () => { f.calls.push('auth'); return { ok: false, status, code: status === 401 ? 'TEACHER_SIGN_IN_REQUIRED' : 'TEACHER_ACCESS_DENIED' }; };
    f.deps.wake = async () => { f.calls.push('wake'); return 'accepted'; };
    assert.equal((await handleTeacherGeneration(request, f.deps)).status, status);
    assert.deepEqual(f.calls, ['auth']);
  }
});

test('owner health may request a wake but only a fresh compatible heartbeat makes it online', async () => {
  const f = fixture();
  f.deps.wake = async () => { f.calls.push('wake'); return 'accepted'; };
  const health = await f.store.health(); f.calls.length = 0;
  for (const [online, versions, expected] of [[false, [2], false], [true, [1], false], [true, [2], true]] as const) {
    f.store.health = async () => { f.calls.push('health'); return { ...health, online, capabilities: { ...health.capabilities, acceptedIntakeVersions: [...versions] } }; };
    const response = await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration'), f.deps);
    const body = await response.json();
    assert.equal(body.online, expected); assert.equal(body.waking, !expected);
    assert.deepEqual(f.calls, ['auth','wake','health','list','history']); f.calls.length = 0;
  }
});

test('worksheet history stays available independently of the twenty latest job statuses', async () => {
  const f = fixture();
  const failed = Array.from({ length: 20 }, (_, index) => ({ id: 'failed-' + index, status: 'failed' }));
  const history = [{ id: jobId, status: 'needs_review', formats: ['pdf'] }];
  f.store.list = async () => failed;
  f.store.createdWorksheets = async () => history;
  const response = await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration'), f.deps);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body.jobs, failed);
  assert.deepEqual(body.history, history);
});

test('malformed configured cloud fails closed despite a live local heartbeat, while history stays readable', async () => {
  const f = fixture(); let networkCalls = 0;
  f.deps.wake = createTeacherWorkerWake({ url: 'http://localhost', secret: '1'.repeat(64) }, async () => { networkCalls++; throw Error('must not fetch'); });
  const body = await (await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration'), f.deps)).json();
  assert.equal(body.online, false); assert.equal(body.waking, false); assert.deepEqual(body.jobs, []);
  await code(await handleTeacherGeneration(post(), f.deps), 503, 'GENERATOR_OFFLINE');
  assert.equal(networkCalls, 0); assert.ok(!f.calls.includes('bot') && !f.calls.includes('enqueue'));
});

test('cold create requests stop after validation and idempotency, before CAPTCHA, quota or paid enqueue', async () => {
  const f = fixture();
  f.deps.wake = async () => { f.calls.push('wake'); return 'accepted'; };
  const health = await f.store.health(); f.calls.length = 0;
  f.store.health = async () => { f.calls.push('health'); return { ...health, online: false }; };
  await code(await handleTeacherGeneration(post(), f.deps), 503, 'GENERATOR_WAKING');
  assert.deepEqual(f.calls, ['auth','curriculum','find','wake','health']);
  f.calls.length = 0;
  f.store.findRequest = async () => { f.calls.push('find'); return job; };
  const reused = await (await handleTeacherGeneration(post(), f.deps)).json();
  assert.equal(reused.reused, true);
  assert.deepEqual(f.calls, ['auth','curriculum','find','wake'], 'queued retry only dispatches the original job, without another enqueue or CAPTCHA');
});

test('a wake timeout cannot reuse an old fresh heartbeat as cloud readiness', async () => {
  const f = fixture(); f.deps.wake = async () => { f.calls.push('wake'); return 'pending'; };
  const status = await (await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration'), f.deps)).json();
  assert.equal(status.online, false); assert.equal(status.waking, true);
  f.calls.length = 0;
  await code(await handleTeacherGeneration(post(), f.deps), 503, 'GENERATOR_WAKING');
  assert.deepEqual(f.calls, ['auth','curriculum','find','wake','health']);
});

test('a warm cloud still uses the unchanged CAPTCHA and database quota gates exactly once', async () => {
  for (const limited of [false, true]) {
    const f = fixture(); f.deps.wake = async () => { f.calls.push('wake'); return 'accepted'; };
    if (limited) f.store.enqueue = async () => { f.calls.push('enqueue'); throw new GenerationStoreError('GENERATION_LIMIT', 429); };
    const response = await handleTeacherGeneration(post(), f.deps);
    assert.equal(response.status, limited ? 429 : 202);
    if (limited) assert.equal((await response.json()).code, 'GENERATION_LIMIT');
    assert.deepEqual(f.calls, ['auth','curriculum','find','wake','health','bot','enqueue',...(limited ? [] : ['wake'])]);
  }
});

test('a prior consumer failure cannot remove the post-enqueue dispatch request', async () => {
  const f=fixture();let consumer=true,wakes=0;
  f.deps.wake=async()=>{f.calls.push('wake');if(++wakes===2)consumer=true;return 'accepted';};
  f.deps.verifyBot=async()=>{f.calls.push('bot');consumer=false;return true;};
  f.store.enqueue=async()=>{f.calls.push('enqueue');assert.equal(consumer,false);return job;};
  const response=await handleTeacherGeneration(post(),f.deps);const body=await response.json();
  assert.equal(response.status,202);assert.equal(body.job.id,jobId);assert.equal(body.dispatchPending,false);assert.equal(consumer,true);
  assert.deepEqual(f.calls,['auth','curriculum','find','wake','health','bot','enqueue','wake']);
});

test('post-enqueue wake failure preserves one queued job and same-key retry only dispatches it', async () => {
  for(const outcome of ['pending','unavailable','throw'] as const){
    const f=fixture();let wakes=0;
    f.deps.wake=async()=>{f.calls.push('wake');if(++wakes===1)return 'accepted';if(outcome==='throw')throw Error('local transport fixture');return outcome;};
    const response=await handleTeacherGeneration(post(),f.deps);const body=await response.json();
    assert.equal(response.status,202);assert.equal(body.job.id,jobId);assert.equal(body.job.request_key,requestKey);assert.equal(body.dispatchPending,true);
    assert.equal(f.calls.filter(c=>c==='enqueue').length,1);assert.equal(f.calls.filter(c=>c==='bot').length,1);
    f.calls.length=0;f.store.findRequest=async()=>{f.calls.push('find');return job;};
    f.deps.wake=async()=>{f.calls.push('wake');return 'accepted';};
    const reused=await (await handleTeacherGeneration(post(),f.deps)).json();
    assert.equal(reused.reused,true);assert.equal(reused.job.id,jobId);assert.equal(reused.job.request_key,requestKey);assert.equal(reused.dispatchPending,false);
    assert.deepEqual(f.calls,['auth','curriculum','find','wake']);
  }
});

test('same-key active or terminal replay never dispatches or retries a model', async () => {
  for(const status of ['running','needs_review','failed']){
    const f=fixture();f.store.findRequest=async()=>{f.calls.push('find');return {...job,status};};
    f.deps.wake=async()=>{throw Error('must not wake');};
    const response=await handleTeacherGeneration(post(),f.deps);const body=await response.json();
    assert.equal(response.status,200);assert.equal(body.reused,true);assert.equal(body.job.status,status);assert.equal('dispatchPending' in body,false);
    assert.deepEqual(f.calls,['auth','curriculum','find']);
  }
});

test('an enqueue conflict dispatches the original queued job without a second reservation', async () => {
  const f=fixture();let finds=0;f.store.findRequest=async()=>{f.calls.push('find');return ++finds===1?null:job;};
  f.store.enqueue=async()=>{f.calls.push('enqueue');throw new GenerationStoreError('REQUEST_CONFLICT',409);};
  f.deps.wake=async()=>{f.calls.push('wake');return 'accepted';};
  const response=await handleTeacherGeneration(post(),f.deps);const body=await response.json();
  assert.equal(response.status,200);assert.equal(body.reused,true);assert.equal(body.job.id,jobId);assert.equal(body.dispatchPending,false);
  assert.deepEqual(f.calls,['auth','curriculum','find','wake','health','bot','enqueue','find','wake']);
});

test('invalid input and cross-origin POST cannot wake, while job and download GETs do not wake unnecessarily', async () => {
  for (const request of [post(input(), { origin: 'https://evil.test' }), post(input({ lesson: { ...lesson, version: 1 } }))]) {
    const f = fixture(); f.deps.wake = async () => { f.calls.push('wake'); return 'accepted'; };
    assert.ok((await handleTeacherGeneration(request, f.deps)).status >= 400);
    assert.ok(!f.calls.includes('wake'));
  }
  for (const suffix of ['', '&file=pdf', '&file=docx']) {
    const f = fixture(); f.deps.wake = async () => { f.calls.push('wake'); return 'accepted'; };
    f.store.get = async () => { f.calls.push('get'); return { ...job, status: 'needs_review', result: { automatedChecksPassed: true } }; };
    assert.equal((await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration?id=' + jobId + suffix), f.deps)).status, 200);
    assert.ok(!f.calls.includes('wake'));
  }
});

test('no session and an identity without a confirmed Google link stop before curriculum, bot or storage work', async () => {
  const f = fixture(); delete f.deps.authorize;
  await code(await handleTeacherGeneration(post(), f.deps), 401, 'TEACHER_SIGN_IN_REQUIRED');
  assert.deepEqual(f.calls, []);
  f.deps.authorize = req => authorizeTeacherRequest(req, { fetch: async () => Response.json({
    id: '33333333-3333-4333-8333-333333333333', app_metadata: { provider: 'google' },
  }) });
  await code(await handleTeacherGeneration(post(input(), { cookie: TEACHER_SESSION_COOKIE + '=a.b.c' }), f.deps), 403, 'TEACHER_ACCESS_DENIED');
  assert.deepEqual(f.calls, []);
});

test('owner mutation still requires exact origin and same-origin fetch metadata', async () => {
  const attempts: Record<string, string>[] = [{ origin: 'https://attacker.example' }, { origin: 'null' }, { 'sec-fetch-site': 'cross-site' }];
  for (const headers of attempts) {
    const f = fixture(); await code(await handleTeacherGeneration(post(input(), headers), f.deps), 403, 'ORIGIN_NOT_ALLOWED');
    assert.deepEqual(f.calls, ['auth']);
  }
});

test('unknown-length oversized request streams are cancelled without buffering the rest', async () => {
  let chunks = 0, cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) { chunks++; controller.enqueue(new Uint8Array(16000)); },
    cancel() { cancelled = true; },
  });
  const request = new Request(origin + '/api/teacherGeneration', { method: 'POST',
    headers: { origin, 'sec-fetch-site': 'same-origin', 'content-type': 'application/json' }, body,
    duplex: 'half',
  } as RequestInit);
  const f = fixture(); await code(await handleTeacherGeneration(request, f.deps), 413, 'REQUEST_TOO_LARGE');
  assert.equal(cancelled, true); assert.ok(chunks <= 3, 'reader must stop at the size limit');
  assert.deepEqual(f.calls, ['auth']);
});

test('malformed, oversized and unsupported intake stop before bot or enqueue', async () => {
  for (const [body, status, expected] of [
    ['{broken', 400, 'INVALID_REQUEST'], [[], 400, 'INVALID_REQUEST'],
    [input({ requestKey: '../bad' }), 400, 'INVALID_REQUEST'],
    [input({ lesson: { ...lesson, topicId: 'ג99' } }), 422, 'LESSON_INVALID'],
    [input({ lesson: { ...lesson, gradeNumber: 4 } }), 422, 'LESSON_INVALID'],
    [input({ lesson: { ...lesson, alreadyLearned: ['א'.repeat(121)] } }), 422, 'LESSON_INVALID'],
    [input({ extra: 'x'.repeat(25000) }), 413, 'REQUEST_TOO_LARGE'],
  ] as const) {
    const f = fixture(); await code(await handleTeacherGeneration(post(body), f.deps), status, expected);
    assert.ok(!f.calls.includes('bot') && !f.calls.includes('enqueue'));
  }
  const f = fixture(); await code(await handleTeacherGeneration(post(input(), { 'content-type': 'text/plain' }), f.deps), 415, 'INVALID_REQUEST');
});

test('a retry of an identical normalized request reuses one job without bot or paid enqueue', async () => {
  const f = fixture(); f.store.findRequest = async () => job;
  const response = await handleTeacherGeneration(post(), f.deps);
  assert.equal(response.status, 200); assert.equal((await response.json()).reused, true);
  assert.ok(!f.calls.includes('bot') && !f.calls.includes('enqueue') && !f.calls.includes('health'));
  f.store.findRequest = async () => ({ ...job, request_hash: 'f'.repeat(64) });
  await code(await handleTeacherGeneration(post(), f.deps), 409, 'REQUEST_CONFLICT');
});

test('a duplicate-key race returns the original job only when request hashes match', async () => {
  const f = fixture(); let finds = 0;
  f.store.findRequest = async () => ++finds === 1 ? null : job;
  f.store.enqueue = async () => { throw new GenerationStoreError('REQUEST_CONFLICT', 409); };
  const response = await handleTeacherGeneration(post(), f.deps);
  assert.equal(response.status, 200); assert.equal((await response.json()).reused, true); assert.equal(finds, 2);
});

test('offline or unsupported worker capability prevents bot and enqueue', async () => {
  const offline = fixture(); offline.store.health = async () => ({ online: false, capabilities: { acceptedIntakeVersions: [2], topics: [] } });
  await code(await handleTeacherGeneration(post(), offline.deps), 503, 'GENERATOR_OFFLINE');
  assert.ok(!offline.calls.includes('bot') && !offline.calls.includes('enqueue'));
  for (const changed of [{ lessonGoal: 'assessment' }, { explicitShortSheet: true }, { topicId: 'ג09' }, { level: 'a' }, { questionCount: 13 }]) {
    const f = fixture(); await code(await handleTeacherGeneration(post(input({ lesson: { ...lesson, ...changed } })), f.deps), 422, 'topicId' in changed ? 'LESSON_INVALID' : 'TOPIC_NOT_SUPPORTED_YET');
    assert.ok(!f.calls.includes('bot') && !f.calls.includes('enqueue'));
  }
  for (const changed of [{ enabled: false }, { e2eVerified: false }, { levels: [] }, { questionCounts: [] }]) {
    const f = fixture();
    f.store.health = async () => ({ online: true, capabilities: { acceptedIntakeVersions: [2], topics: [{ topicId: 'ג10', gradeNumber: 3,
      enabled: true, e2eVerified: true, levels: ['b'], questionCounts: [12], ...changed }] } });
    await code(await handleTeacherGeneration(post(), f.deps), 422, 'TOPIC_NOT_SUPPORTED_YET');
    assert.ok(!f.calls.includes('bot') && !f.calls.includes('enqueue'));
  }
});

test('bot denial never enqueues; successful validation enqueues an owner-bound request', async () => {
  const f = fixture(); f.deps.verifyBot = async () => false;
  await code(await handleTeacherGeneration(post(), f.deps), 403, 'BOT_VERIFICATION_FAILED');
  assert.ok(!f.calls.includes('enqueue'));
  const success = fixture(); const response = await handleTeacherGeneration(post(), success.deps);
  assert.equal(response.status, 202); assert.equal(success.calls.filter(x => x === 'enqueue').length, 1);
  assert.ok(success.calls.indexOf('bot') < success.calls.indexOf('enqueue'));
});

test('draft downloads require a completed review-state job and passing automated checks', async () => {
  for (const candidate of [null, job, { ...job, status: 'running' }, { ...job, status: 'needs_review', result: {} },
    { ...job, status: 'needs_review', result: { automatedChecksPassed: 'true' } }]) {
    const f = fixture(); f.store.get = async () => candidate;
    const response = await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration?id=' + jobId + '&file=pdf'), f.deps);
    await code(response, candidate ? 409 : 404, candidate ? 'DRAFT_NOT_AVAILABLE' : 'JOB_NOT_FOUND');
    assert.ok(!f.calls.includes('download'));
  }
  for (const [kind, mime] of [['pdf', 'application/pdf'], ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']]) {
    const f = fixture(); f.store.get = async () => { f.calls.push('get'); return { ...job, status: 'needs_review', result: { automatedChecksPassed: true } }; };
    const response = await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration?id=' + jobId + '&file=' + kind), f.deps);
    assert.equal(response.status, 200); assert.equal(await response.text(), 'PDF');
    assert.equal(response.headers.get('content-type'), mime);
    assert.equal(response.headers.get('content-disposition'), `attachment; filename="worksheet-${jobId}.${kind}"`);
    assert.equal(response.headers.get('content-length'), '3');
    // A bare sandbox blocks even a normal navigation to an attachment. Only
    // permit downloads: scripts, same-origin privileges and popups stay denied.
    assert.equal(response.headers.get('content-security-policy'), "default-src 'none'; sandbox allow-downloads");
    for (const [name, value] of Object.entries(TEACHER_PRIVATE_HEADERS)) assert.equal(response.headers.get(name), value);
    assert.deepEqual(f.calls, ['auth', 'get', 'download']);
  }
});

test('download IDs, file kinds and missing or oversized response lengths fail closed', async () => {
  const f = fixture(); f.store.get = async () => ({ ...job, status: 'needs_review', result: { automatedChecksPassed: true } });
  await code(await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration?id=bad&file=pdf'), f.deps), 400, 'INVALID_JOB');
  await code(await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration?id=' + jobId + '&file=../json'), f.deps), 400, 'INVALID_FILE');
  for (const length of ['', '0', '15728641', 'NaN']) {
    f.store.download = async () => new Response('bad', { headers: length ? { 'content-length': length } : {} });
    await code(await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration?id=' + jobId + '&file=pdf'), f.deps), 503, 'DRAFT_NOT_AVAILABLE');
  }
});

test('store reads use the user token; only enqueue uses the server key, and paths are fixed', async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const store = createGenerationStore('unit-user-token', async (url, init) => {
    calls.push({ url: String(url), init: init! }); return Response.json([job]);
  }, 'unit-service-key');
  await store.list(); await store.enqueue({ owner_id: owner }); await store.download(owner, jobId, 'pdf');
  assert.equal(new Headers(calls[0].init.headers).get('authorization'), 'Bearer unit-user-token');
  assert.equal(new Headers(calls[1].init.headers).get('authorization'), 'Bearer unit-service-key');
  assert.equal(new Headers(calls[2].init.headers).get('authorization'), 'Bearer unit-user-token');
  assert.equal(calls[2].url, TEACHER_ACCESS_CONFIG.supabaseUrl + '/storage/v1/object/authenticated/teacher-generation-private/' + owner + '/' + jobId + '/sheet.pdf');
  await store.createdWorksheets();
  assert.equal(calls[3].url, TEACHER_ACCESS_CONFIG.supabaseUrl + '/rest/v1/rpc/noam_teacher_created_worksheets');
  assert.equal(calls[3].init.method, 'POST');
  assert.equal(calls[3].init.body, '{}');
  assert.equal(new Headers(calls[3].init.headers).get('authorization'), 'Bearer unit-user-token');
  for (const call of calls) { assert.equal(call.init.redirect, 'error'); assert.equal(call.init.credentials, 'omit'); }
  await assert.rejects(createGenerationStore('token', async () => { throw Error('must not fetch'); }).enqueue({}), GenerationStoreError);
  await assert.rejects(store.download('../owner', jobId, 'pdf'), GenerationStoreError);
});

test('store heartbeat expires, rejects future clocks, and provider errors reveal no SQL or secrets', async () => {
  for (const [date, expected] of [[Date.now(), true], [Date.now() - 100000, false], [Date.now() + 30000, false], [NaN, false]] as const) {
    const store = createGenerationStore('token', async () => Response.json([{ updated_at: Number.isFinite(date) ? new Date(date).toISOString() : 'bad', capabilities: { acceptedIntakeVersions: [2] } }]));
    assert.equal((await store.health()).online, expected);
  }
  const store = createGenerationStore('token', async () => new Response('secret SQL row', { status: 500 }));
  await assert.rejects(store.list(), (error: unknown) => error instanceof GenerationStoreError && error.message === 'GENERATION_UNAVAILABLE');
  assert.throws(() => generationSessionToken(new Request(origin, { headers: { cookie: `${TEACHER_SESSION_COOKIE}=one;${TEACHER_SESSION_COOKIE}=two` } })), GenerationStoreError);
});

test('curriculum loader rejects tampering and oversized content before caching a verified catalog', async () => {
  await assert.rejects(loadGenerationCurriculum(origin, async () => new Response('{}')), /CURRICULUM_HASH_MISMATCH/);
  await assert.rejects(loadGenerationCurriculum(origin, async () => new Response('x'.repeat(100001))), /CURRICULUM_SIZE/);
  let destination = '';
  const loaded = await loadGenerationCurriculum(origin, async (url, init) => {
    destination = String(url); assert.equal(init?.redirect, 'error'); assert.equal(init?.credentials, 'omit'); return new Response(rawCurriculum);
  });
  assert.equal(destination, origin + '/teachers/generation-curriculum.json'); assert.equal(loaded.topics.length, 232);
  assert.equal(await loadGenerationCurriculum(origin, async () => { throw Error('verified cache should avoid fetch'); }), loaded);
});

test('old intake and impossible teaching bounds fail before bot verification or enqueue', async () => {
  const old = {...lesson,version:1}; delete (old as any).lessonBoundary;
  for(const value of [old, {...lesson,lessonBoundary:undefined},
    {...lesson,lessonBoundary:{version:1,kind:'division_facts',allowedDivisors:[10],maxDividend:10}}]) {
    const f=fixture(); const response=await handleTeacherGeneration(post(input({lesson:value})),f.deps);
    assert.equal(response.status,422);
    assert.ok(!f.calls.includes('bot') && !f.calls.includes('enqueue'));
  }
});

test('insufficient minority division facts fail before any store call or paid job creation', async () => {
  for (const [allowedDivisors, maxDividend] of [[[1,10],10], [[1,9,10],10], [[1,10],20]] as const) {
    const f = fixture();
    const value = {...lesson, lessonBoundary:{version:1,kind:'division_facts',allowedDivisors:[...allowedDivisors],maxDividend}};
    const response = await handleTeacherGeneration(post(input({lesson:value})), f.deps);
    assert.equal(response.status, 422);
    const body = await response.json();
    assert.equal(body.code, 'LESSON_INVALID');
    assert.ok(body.issues.some((issue: any) => issue.field === 'lessonBoundary' && issue.code === 'BOUNDARY_TOO_NARROW'));
    assert.match(response.headers.get('cache-control')!, /no-store/);
    assert.deepEqual(f.calls, ['auth','curriculum'], 'no request lookup, worker health, CAPTCHA or create RPC');
  }
  for (const [allowedDivisors, maxDividend] of [[[1,10],30], [[1,8,9,10],10], [[10],90]] as const) {
    const f = fixture();
    const value = {...lesson, lessonBoundary:{version:1,kind:'division_facts',allowedDivisors:[...allowedDivisors],maxDividend}};
    const response = await handleTeacherGeneration(post(input({lesson:value})), f.deps);
    assert.equal(response.status, 202);
    assert.deepEqual(f.calls, ['auth','curriculum','find','health','bot','enqueue']);
  }
});

test('completed legacy job remains readable and downloadable without intake revalidation', async () => {
  const f=fixture(); const old={...lesson,version:1}; delete (old as any).lessonBoundary;
  f.store.get=async()=>({...job,lesson:old,status:'needs_review',result:{automatedChecksPassed:true}});
  assert.equal((await handleTeacherGeneration(new Request(origin+'/api/teacherGeneration?id='+jobId),f.deps)).status,200);
  assert.equal((await handleTeacherGeneration(new Request(origin+'/api/teacherGeneration?id='+jobId+'&file=pdf'),f.deps)).status,200);
});


test('fresh old-worker heartbeats cannot advertise v2 readiness or enqueue but history remains available', async () => {
  for(const acceptedIntakeVersions of [undefined, [1], ['2'], null]) {
    const f=fixture();
    f.store.health=async()=>({online:true,capabilities:{acceptedIntakeVersions,topics:[]}} as any);
    f.store.list=async()=>[{...job,lesson:{...lesson,version:1}}] as any;
    const status=await handleTeacherGeneration(new Request(origin+'/api/teacherGeneration'),f.deps);
    const body=await status.json(); assert.equal(body.online,false); assert.equal(body.jobs.length,1);
    await code(await handleTeacherGeneration(post(),f.deps),503,'GENERATOR_OFFLINE');
    assert.ok(!f.calls.includes('bot') && !f.calls.includes('enqueue'));
    const store=createGenerationStore('token',async()=>Response.json([{updated_at:new Date().toISOString(),capabilities:{acceptedIntakeVersions}}]));
    assert.equal((await store.health()).online,false);
  }
});

test('public trial status uses only anonymous window metadata and fails closed', async () => {
  const window = {active:true, startsAt:'2026-11-22T15:00:00Z', endsAt:'2026-11-25T15:00:00Z'};
  const result = await readPublicGenerationTrial(async (url, init) => {
    assert.match(String(url), /\/rpc\/noam_teacher_generation_trial_window$/);
    assert.equal(new Headers(init?.headers).has('authorization'),false);
    return Response.json({...window, ignored:'never public'});
  });
  assert.deepEqual(result,window);
  for (const response of [new Response('',{status:503}),Response.json({...window,endsAt:window.startsAt}),Response.json({active:true,startsAt:null,endsAt:null})])
    assert.deepEqual(await readPublicGenerationTrial(async()=>response),{active:false,startsAt:null,endsAt:null});
});

test('trial admissions require the actor-safe renderer and a remaining slot; closed history and accepted retries stay readable',async()=>{
  const user='44444444-4444-4444-8444-444444444444';
  const f=fixture();
  f.deps.authorize=async()=>({ok:true,userId:user,expiresAt:2e9});
  let remaining=5, active=true, marker:number|undefined;
  f.store.quota=async()=>({mode:'trial',totalLimit:5,remainingTotal:remaining,active,
    startsAt:'2026-11-22T15:00:00Z',endsAt:'2026-11-25T15:00:00Z'});
  const baseline=await f.store.health();f.calls.length=0;
  f.store.health=async()=>({...baseline,capabilities:{...baseline.capabilities,trialActorIsolation:marker}});
  f.store.enqueue=async(row)=>{assert.equal(row.owner_id,user);f.calls.push('enqueue');return job;};
  await code(await handleTeacherGeneration(post(),f.deps),503,'GENERATOR_OFFLINE');
  assert.ok(!f.calls.includes('enqueue')&&!f.calls.includes('bot'));
  marker=1;
  assert.equal((await handleTeacherGeneration(post(input({owner_id:owner})),f.deps)).status,202);
  assert.deepEqual(f.calls.filter(v=>v==='bot'||v==='enqueue'),['bot','enqueue']);
  f.calls.length=0; remaining=0; await code(await handleTeacherGeneration(post(),f.deps),429,'GENERATION_LIMIT');
  assert.ok(!f.calls.includes('bot')&&!f.calls.includes('enqueue'));
  active=false; remaining=3; f.calls.length=0;
  f.deps.wake=async()=>{f.calls.push('wake');return 'accepted'};
  const privateDraft={id:jobId,formats:['pdf','docx']};
  f.store.createdWorksheets=async()=>[privateDraft];
  const history=await (await handleTeacherGeneration(new Request(origin+'/api/teacherGeneration'),f.deps)).json();
  assert.equal(history.ok,true);assert.equal(history.quota.active,false);assert.deepEqual(history.jobs,[]);assert.deepEqual(history.history,[privateDraft]);
  await code(await handleTeacherGeneration(post(),f.deps),403,'TRIAL_CLOSED');
  assert.ok(!f.calls.includes('health')&&!f.calls.includes('wake')&&!f.calls.includes('bot'));
  f.store.findRequest=async()=>({...job,status:'needs_review'});
  assert.equal((await (await handleTeacherGeneration(post(),f.deps)).json()).reused,true);
  assert.ok(!f.calls.includes('enqueue'));
});

test('paid monthly subscriber gets 3 sheets / 6 attempts per day, only the 4 measured launch topics, and owner stays unrestricted', async () => {
  const subscriber = '55555555-5555-4555-8555-555555555555';
  const paidRaw = {
    mode: 'paid' as const,
    active: true,
    plan: 'monthly' as const,
    paidUntil: '2027-01-02T10:00:00Z',
    totalLimit: null,
    remainingTotal: null,
    dailyLimit: 3,
    remainingToday: 2,
    dailyAttemptLimit: 6,
    remainingAttemptsToday: 5,
    resetsAt: '2026-12-02T22:00:00Z',
    startsAt: null,
    endsAt: null,
  };
  let sqlErrorCode = 'DAILY_GENERATION_LIMIT';
  const store = createGenerationStore('sub-token', async (url) => {
    if (String(url).endsWith('/rpc/noam_teacher_generation_quota_status')) return Response.json({ ...paidRaw, extra: 'ignored' });
    return Response.json({ code: 'PT429', message: sqlErrorCode }, { status: 429 });
  }, 'fixture-server-key');
  assert.deepEqual(await store.quota(), paidRaw);
  await assert.rejects(store.enqueue({}), e => e instanceof GenerationStoreError && e.code === 'DAILY_GENERATION_LIMIT' && e.status === 429);
  sqlErrorCode = 'DAILY_ATTEMPT_LIMIT';
  await assert.rejects(store.enqueue({}), e => e instanceof GenerationStoreError && e.code === 'DAILY_ATTEMPT_LIMIT' && e.status === 429);

  const fullCaps = {
    profile: 'general-skill-source/v1',
    curriculumSha256: GENERATION_CURRICULUM_SHA256,
    acceptedIntakeVersions: [2, 3],
    trialActorIsolation: 1,
    topics: curriculum.topics.map(t => ({
      topicId: t.topicId,
      gradeNumber: t.gradeNumber,
      enabled: true,
      e2eVerified: false,
      readiness: 'private_draft',
      levels: t.topicId.startsWith('g9m:') ? ['b'] : t.topicId.startsWith('g9r:') ? ['a', 'e'] : ['b', 'a', 'e'],
      questionCounts: [t.gradeNumber <= 2 ? 8 : t.gradeNumber <= 4 ? 12 : t.gradeNumber <= 6 ? 14 : 20, 25],
    })),
  };

  const f = fixture();
  f.deps.authorize = async () => ({ ok: true, userId: subscriber, expiresAt: 2e9 }) as any;
  let remainingToday = 3;
  let remainingAttemptsToday = 6;
  f.store.quota = async () => ({ ...paidRaw, remainingToday, remainingAttemptsToday });
  f.store.health = async () => { f.calls.push('health'); return { online: true, capabilities: structuredClone(fullCaps) } as any; };
  f.deps.wake = async () => { f.calls.push('wake'); return 'accepted'; };
  f.store.enqueue = async (row) => { assert.equal(row.owner_id, subscriber); f.calls.push('enqueue'); return job; };

  // GET scopes capabilities for paid subscriber to ONLY the 4 measured topics, level b, and exact minimum counts
  const paidGet = await (await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration'), f.deps)).json();
  const enabledPaid = paidGet.capabilities.topics.filter((t: any) => t.enabled === true);
  assert.deepEqual(
    enabledPaid.map((t: any) => [t.topicId, t.gradeNumber, t.levels, t.questionCounts, t.goals]),
    [
      ['ג10', 3, ['b'], [12], ['practice', 'review']],
      ['ה16', 5, ['b'], [14], ['practice']],
      ['g7:equations', 7, ['b'], [20], ['practice']],
      ['g8:pythagoras', 8, ['b'], [20], ['practice']],
    ],
  );

  // Paid subscriber succeeds on each of the 4 measured topics at measured level/count
  const mkV3 = (gradeNumber: number, topicId: string, level: string, questionCount: number, lessonGoal = 'practice') => ({
    ...lesson,
    version: 3,
    gradeNumber,
    topicId,
    level,
    questionCount,
    lessonGoal,
    alreadyLearned: [],
    lessonBoundary: { version: 1, kind: 'curriculum_scope', curriculumSha256: GENERATION_CURRICULUM_SHA256, conceptIds: [`${topicId}#0`] },
  });
  for (const [g, tid, cnt, goal] of [[3, 'ג10', 12, 'practice'], [3, 'ג10', 12, 'review'], [5, 'ה16', 14, 'practice'], [7, 'g7:equations', 20, 'practice'], [8, 'g8:pythagoras', 20, 'practice']] as const) {
    f.calls.length = 0;
    assert.equal((await handleTeacherGeneration(post(input({ lesson: mkV3(g, tid, 'b', cnt, goal) })), f.deps)).status, 202);
    assert.ok(f.calls.includes('enqueue'));
  }

  // Direct API request from paid subscriber for unmeasured topic, level, count, or goal is rejected BEFORE wake/CAPTCHA/enqueue
  for (const blockedLesson of [
    mkV3(8, 'g8:congruence', 'b', 20),
    mkV3(7, 'g7:equations', 'a', 20),
    mkV3(3, 'ג10', 'b', 14),
    mkV3(7, 'g7:equations', 'b', 25),
    mkV3(7, 'g7:equations', 'b', 20, 'review'),
  ]) {
    f.calls.length = 0;
    await code(await handleTeacherGeneration(post(input({ lesson: blockedLesson })), f.deps), 422, 'TOPIC_NOT_SUPPORTED_YET');
    assert.ok(!f.calls.includes('wake') && !f.calls.includes('health') && !f.calls.includes('bot') && !f.calls.includes('enqueue'));
  }

  // Owner remains completely unrestricted (all 232 topics, higher counts, levels a/e)
  const ownerFix = fixture();
  ownerFix.store.health = async () => ({ online: true, capabilities: structuredClone(fullCaps) }) as any;
  const ownerGet = await (await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration'), ownerFix.deps)).json();
  assert.equal(ownerGet.capabilities.topics.filter((t: any) => t.enabled === true).length, 232);
  assert.equal((await handleTeacherGeneration(post(input({ lesson: mkV3(8, 'g8:congruence', 'e', 25, 'review') })), ownerFix.deps)).status, 202);

  // After 6 attempts (e.g. 2 delivered + 4 failed -> remainingToday=1, remainingAttemptsToday=0), 7th attempt is refused with DAILY_ATTEMPT_LIMIT
  remainingToday = 1; remainingAttemptsToday = 0; f.calls.length = 0;
  const attemptsExhaustedGet = await (await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration'), f.deps)).json();
  assert.equal(attemptsExhaustedGet.online, false);
  assert.ok(!f.calls.includes('wake') && !f.calls.includes('health'));
  f.calls.length = 0;
  await code(await handleTeacherGeneration(post(input({ lesson: mkV3(7, 'g7:equations', 'b', 20) })), f.deps), 429, 'DAILY_ATTEMPT_LIMIT');
  assert.ok(!f.calls.includes('wake') && !f.calls.includes('bot') && !f.calls.includes('enqueue'));

  // Exhausted 3-sheets daily cap returns 429 DAILY_GENERATION_LIMIT (or 423 if active)
  remainingToday = 0; remainingAttemptsToday = 3; f.calls.length = 0;
  const statusGet = await (await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration'), f.deps)).json();
  assert.equal(statusGet.online, false);
  assert.ok(!f.calls.includes('wake') && !f.calls.includes('health'));

  f.calls.length = 0;
  await code(await handleTeacherGeneration(post(input({ lesson: mkV3(7, 'g7:equations', 'b', 20) })), f.deps), 429, 'DAILY_GENERATION_LIMIT');
  assert.ok(!f.calls.includes('wake') && !f.calls.includes('bot') && !f.calls.includes('enqueue'));

  f.store.list = async () => [{ id: jobId, status: 'running' }];
  await code(await handleTeacherGeneration(post(input({ lesson: mkV3(7, 'g7:equations', 'b', 20) })), f.deps), 423, 'GENERATION_ACTIVE');
});

test('weekly cap: the store reads all three weekly fields or none, and a used-up week is refused before any work starts', async () => {
  const subscriber = '55555555-5555-4555-8555-555555555555';
  const daily = {
    mode: 'paid' as const, active: true, plan: 'monthly' as const, paidUntil: '2027-01-02T10:00:00Z',
    totalLimit: null, remainingTotal: null, dailyLimit: 3, remainingToday: 3, dailyAttemptLimit: 6, remainingAttemptsToday: 6,
    resetsAt: '2026-12-02T22:00:00Z', startsAt: null, endsAt: null,
  };
  const week = { weeklyLimit: 4, remainingThisWeek: 4, weekResetsAt: '2026-12-05T22:00:00Z' };
  let answer: Record<string, unknown> = { ...daily, ...week, extra: 'ignored' };
  let sqlMessage = 'WEEKLY_GENERATION_LIMIT';
  const store = createGenerationStore('sub-token', async (url) => {
    if (String(url).endsWith('/rpc/noam_teacher_generation_quota_status')) return Response.json(answer);
    return Response.json({ code: 'PT429', message: sqlMessage }, { status: 429 });
  }, 'fixture-server-key');
  assert.deepEqual(await store.quota(), { ...daily, ...week });
  // A database that still has only the daily caps keeps working and reports no week.
  answer = { ...daily };
  assert.deepEqual(await store.quota(), daily);
  // A partial, impossible or inconsistent weekly answer is refused as a whole.
  for (const bad of [
    { weeklyLimit: 4 }, { weeklyLimit: 4, remainingThisWeek: 4 }, { remainingThisWeek: 4, weekResetsAt: week.weekResetsAt },
    { ...week, weeklyLimit: 2 }, { ...week, weeklyLimit: 351 }, { ...week, weeklyLimit: 10.5 }, { ...week, weeklyLimit: null },
    { ...week, remainingThisWeek: 5 }, { ...week, remainingThisWeek: -1 }, { ...week, remainingThisWeek: '4' }, { ...week, remainingThisWeek: null },
    { ...week, remainingThisWeek: 2 }, // fewer sheets left this week than the answer says are left today
    { ...week, weekResetsAt: 'soon' }, { ...week, weekResetsAt: null },
  ]) {
    answer = { ...daily, ...bad };
    await assert.rejects(store.quota(), e => e instanceof GenerationStoreError && e.code === 'GENERATION_UNAVAILABLE', JSON.stringify(bad));
  }
  await assert.rejects(store.enqueue({}), e => e instanceof GenerationStoreError && e.code === 'WEEKLY_GENERATION_LIMIT' && e.status === 429);
  sqlMessage = 'SOME_OTHER_LIMIT';
  await assert.rejects(store.enqueue({}), e => e instanceof GenerationStoreError && e.code === 'GENERATION_UNAVAILABLE');

  const paidLesson = {
    ...lesson, version: 3, gradeNumber: 7, topicId: 'g7:equations', level: 'b', questionCount: 20, lessonGoal: 'practice', alreadyLearned: [],
    lessonBoundary: { version: 1, kind: 'curriculum_scope', curriculumSha256: GENERATION_CURRICULUM_SHA256, conceptIds: ['g7:equations#0'] },
  };
  const f = fixture();
  f.deps.authorize = async () => ({ ok: true, userId: subscriber, expiresAt: 2e9 }) as any;
  f.deps.wake = async () => { f.calls.push('wake'); return 'accepted'; };
  f.store.health = async () => { f.calls.push('health'); return { online: true, capabilities: {
    profile: 'general-skill-source/v1', curriculumSha256: GENERATION_CURRICULUM_SHA256, acceptedIntakeVersions: [2, 3], trialActorIsolation: 1,
    topics: [{ topicId: 'g7:equations', gradeNumber: 7, enabled: true, e2eVerified: false, readiness: 'private_draft', levels: ['b'], questionCounts: [20] }],
  } } as any; };
  f.store.enqueue = async (row) => { assert.equal(row.owner_id, subscriber); f.calls.push('enqueue'); return job; };
  let quota: Record<string, unknown> = { ...daily, ...week };
  f.store.quota = async () => quota as any;
  const idle = () => !f.calls.includes('wake') && !f.calls.includes('health') && !f.calls.includes('bot') && !f.calls.includes('enqueue');

  // Sheets left this week: the request goes through as before.
  assert.equal((await handleTeacherGeneration(post(input({ lesson: paidLesson })), f.deps)).status, 202);
  assert.ok(f.calls.includes('enqueue'));

  // Week used up: the status call wakes nothing, and a request is refused with the weekly code.
  quota = { ...daily, ...week, remainingToday: 0, remainingThisWeek: 0 }; f.calls.length = 0;
  const used = await (await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration'), f.deps)).json();
  assert.equal(used.online, false); assert.equal(used.quota.remainingThisWeek, 0); assert.equal(used.quota.weeklyLimit, 4);
  assert.ok(idle());
  await code(await handleTeacherGeneration(post(input({ lesson: paidLesson })), f.deps), 429, 'WEEKLY_GENERATION_LIMIT');
  assert.ok(idle());
  // The week outranks the attempts cap, because it is the longer wait.
  quota = { ...daily, ...week, remainingToday: 0, remainingThisWeek: 0, remainingAttemptsToday: 0 };
  await code(await handleTeacherGeneration(post(input({ lesson: paidLesson })), f.deps), 429, 'WEEKLY_GENERATION_LIMIT');
  // Only today is used up: the daily code, as before.
  quota = { ...daily, ...week, remainingToday: 0, remainingThisWeek: 4 };
  await code(await handleTeacherGeneration(post(input({ lesson: paidLesson })), f.deps), 429, 'DAILY_GENERATION_LIMIT');
  quota = { ...daily, ...week, remainingToday: 1, remainingThisWeek: 4, remainingAttemptsToday: 0 };
  await code(await handleTeacherGeneration(post(input({ lesson: paidLesson })), f.deps), 429, 'DAILY_ATTEMPT_LIMIT');
  // A sheet still in the making is reported as such, not as a used-up week.
  quota = { ...daily, ...week, remainingToday: 0, remainingThisWeek: 0 };
  f.store.list = async () => [{ id: jobId, status: 'running' }];
  await code(await handleTeacherGeneration(post(input({ lesson: paidLesson })), f.deps), 423, 'GENERATION_ACTIVE');
  // The last sheet of the week (or of the day) is still in the making: a status call keeps waking its worker.
  for (const state of [{ remainingToday: 0, remainingThisWeek: 0 }, { remainingToday: 0, remainingThisWeek: 4 }, { remainingToday: 1, remainingThisWeek: 1, remainingAttemptsToday: 0 }]) {
    for (const status of ['queued', 'running']) {
      quota = { ...daily, ...week, ...state }; f.calls.length = 0;
      f.store.list = async () => { f.calls.push('list'); return [{ id: jobId, status }]; };
      const making = await (await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration'), f.deps)).json();
      assert.equal(making.online, true, JSON.stringify(state) + status);
      assert.ok(f.calls.includes('wake') && f.calls.includes('health'));
      assert.equal(f.calls.filter(call => call === 'list').length, 1, 'the job list is read once');
      assert.deepEqual(making.jobs, [{ id: jobId, status }]);
    }
    // Once it is done or has failed, a used-up cap wakes nothing again.
    f.calls.length = 0; f.store.list = async () => { f.calls.push('list'); return [{ id: jobId, status: 'needs_review' }, { id: jobId, status: 'failed' }]; };
    assert.equal((await (await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration'), f.deps)).json()).online, false);
    assert.ok(idle()); assert.equal(f.calls.filter(call => call === 'list').length, 1);
  }
  // A race the status check missed: the database's own refusal reaches the teacher as the weekly code.
  quota = { ...daily, ...week }; f.store.list = async () => [];
  f.store.enqueue = async () => { throw new GenerationStoreError('WEEKLY_GENERATION_LIMIT', 429); };
  await code(await handleTeacherGeneration(post(input({ lesson: paidLesson })), f.deps), 429, 'WEEKLY_GENERATION_LIMIT');
});

test('while the generator is closed to subscribers, a paid account is refused before any wake and the owner is not', async () => {
  const subscriber = '66666666-6666-4666-8666-666666666666';
  const paid: GenerationQuota = { mode: 'paid', active: true, plan: 'monthly', paidUntil: '2027-01-02T10:00:00Z', totalLimit: null, remainingTotal: null,
    dailyLimit: 3, remainingToday: 3, dailyAttemptLimit: 6, remainingAttemptsToday: 6, resetsAt: '2026-12-03T22:00:00Z', startsAt: null, endsAt: null } as any;
  for (const closed of [{ paidGenerationOpen: false }, {}]) {
    const f = fixture();
    delete (f.deps as any).paidGenerationOpen; Object.assign(f.deps, closed);
    f.deps.authorize = async () => ({ ok: true, userId: subscriber, expiresAt: 2e9 }) as any;
    f.deps.wake = async () => { f.calls.push('wake'); return 'accepted'; };
    f.store.quota = async () => paid;
    const status = await (await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration'), f.deps)).json();
    assert.equal(status.ok, true); assert.equal(status.online, false);
    await code(await handleTeacherGeneration(post(), f.deps), 403, 'GENERATION_COMING_SOON');
    for (const call of ['wake', 'health', 'bot', 'enqueue']) assert.ok(!f.calls.includes(call), call);
  }
  const owner = fixture();
  owner.deps.paidGenerationOpen = false;
  assert.equal((await handleTeacherGeneration(post(), owner.deps)).status, 202);
});

test('GET /api/teacherGeneration summarizes timingStats without leaking lesson free text and degrades safely if timingSamples fails', async () => {
  const f = fixture();
  (f.store as any).timingSamples = async () => [
    {
      status: 'needs_review',
      created_at: '2026-12-03T10:00:00Z',
      updated_at: '2026-12-03T10:02:34Z',
      lesson: { version: 3, gradeNumber: 7, topicId: 'g7:equations', level: 'b', questionCount: 20, lastLesson: 'טקסט פרטי שאסור שיחזור', alreadyLearned: ['סוד'] },
    },
    {
      status: 'needs_review',
      created_at: '2026-12-03T11:00:00Z',
      updated_at: '2026-12-03T11:02:28Z',
      lesson: { version: 3, gradeNumber: 7, topicId: 'g7:equations', level: 'b', questionCount: 20, lastLesson: 'טקסט פרטי נוסף' },
    },
    {
      status: 'running',
      created_at: '2026-12-03T12:00:00Z',
      updated_at: '2026-12-03T12:00:40Z',
      lesson: { version: 3, gradeNumber: 9, topicId: 'g9r:parallels_trapezoid' },
    },
  ];
  const response = await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration'), f.deps);
  assert.equal(response.status, 200);
  const raw = await response.text();
  assert.equal(raw.includes('טקסט פרטי'), false);
  assert.equal(raw.includes('סוד'), false);
  const body = JSON.parse(raw);
  assert.equal(body.timingStats.sampleCount, 2);
  assert.equal(body.timingStats.activeQueueCount, 1);
  assert.equal(body.timingStats.byTopic['g7:equations'].medianSeconds, 151);

  (f.store as any).timingSamples = async () => { throw new Error('timing query unavailable'); };
  const fallbackRes = await handleTeacherGeneration(new Request(origin + '/api/teacherGeneration'), f.deps);
  assert.equal(fallbackRes.status, 200);
  const fallbackBody = await fallbackRes.json();
  assert.equal(fallbackBody.timingStats.sampleCount, 0);
  assert.equal(fallbackBody.timingStats.overall, null);
});
