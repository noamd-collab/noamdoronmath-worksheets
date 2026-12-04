import { teacherAccessFailure, TEACHER_PRIVATE_HEADERS, type TeacherAccessResult } from './teacherAccess';
import { requirePaidTeacher } from './teacherEntitlement';
import { sameOriginTeacherMutation } from './teacherSession';
import { createGenerationStore, generationSessionToken, GenerationStoreError, uuid, workerAcceptsCurrentIntake, workerAcceptsCurriculumIntake, type GenerationQuota } from './teacherGenerationStore';
import { validateTeacherGenerationIntake, isTeacherGenerationDraftReady, type TeacherGenerationCurriculum } from './teacherGenerationContract';
import { summarizeGenerationTimings } from './teacherGenerationEstimate';
import type { TeacherWorkerWake } from './teacherWorkerWake';
import { PAID_GENERATION_OPEN } from './teacherLandingContent';

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: TEACHER_PRIVATE_HEADERS });
export interface GenerationDependencies {
  authorize?: (request: Request) => Promise<TeacherAccessResult>;
  store?: ReturnType<typeof createGenerationStore>;
  loadCurriculum: () => Promise<TeacherGenerationCurriculum>;
  verifyBot: (token: unknown) => Promise<boolean>;
  enqueueKey?: string;
  wake?: TeacherWorkerWake;
  /** Defaults to PAID_GENERATION_OPEN. While false a paid account cannot start a sheet. */
  paidGenerationOpen?: boolean;
}
const error = (code: string, status = 400) => reply({ ok: false, code }, status);

// A history card says when its sheet printed fewer questions than were requested. The history function returns
// only five public result keys, so each row gets the worker's question counts and drop codes here: from the same
// job in the recent jobs list, or, for a sheet that list no longer holds (it keeps the last 20 attempts of any
// status), from one extra read of those jobs. If that read fails, history is returned without the counts.
function shortSheetCounts(salvage: any) {
  if (!salvage || typeof salvage !== 'object' || Array.isArray(salvage)) return undefined;
  const codes = salvage.dropped?.codes;
  return { requestedQuestions: salvage.requestedQuestions, printedQuestions: salvage.printedQuestions,
    dropped: { codes: codes && typeof codes === 'object' && !Array.isArray(codes) ? codes : {} } };
}
async function withShortSheetCounts(store: unknown, jobs: unknown, history: unknown) {
  if (!Array.isArray(history)) return history;
  const salvageById = new Map<string, unknown>();
  for (const job of Array.isArray(jobs) ? jobs : []) if (uuid(job?.id)) salvageById.set(job.id, job.result?.salvage);
  const missing = history.map((row: any) => row?.id).filter((id: unknown): id is string => uuid(id) && !salvageById.has(id));
  const read = (store as any)?.salvageCounts;
  if (missing.length && typeof read === 'function') {
    try {
      const rows = await read.call(store, missing);
      for (const row of Array.isArray(rows) ? rows : []) if (missing.includes(row?.id)) salvageById.set(row.id, row.salvage);
    } catch { /* The note is optional; the history itself must still load. */ }
  }
  return history.map((row: any) => {
    const salvage = shortSheetCounts(salvageById.get(row?.id));
    const result = row?.result;
    if (!salvage || !result || typeof result !== 'object' || Array.isArray(result) || result.salvage) return row;
    return { ...row, result: { ...result, salvage } };
  });
}

export interface PaidLaunchTopicSpec {
  readonly gradeNumber: number;
  readonly levels: readonly ('b')[];
  readonly questionCounts: readonly number[];
  readonly goals: readonly ('practice' | 'review')[];
}

/** Launch allowlist for paying subscribers: only the 4 live-measured topics, level, counts, and goals. Owner is unrestricted. */
export const PAID_LAUNCH_TOPICS: Readonly<Record<string, PaidLaunchTopicSpec>> = {
  'ג10': { gradeNumber: 3, levels: ['b'], questionCounts: [12], goals: ['practice', 'review'] },
  'ה16': { gradeNumber: 5, levels: ['b'], questionCounts: [14], goals: ['practice'] },
  'g7:equations': { gradeNumber: 7, levels: ['b'], questionCounts: [20], goals: ['practice'] },
  'g8:pythagoras': { gradeNumber: 8, levels: ['b'], questionCounts: [20], goals: ['practice'] },
};

function scopeCapabilitiesForQuota(capabilities: any, quota: GenerationQuota): any {
  if (!capabilities || quota.mode !== 'paid' || !Array.isArray(capabilities.topics)) return capabilities;
  return {
    ...capabilities,
    topics: capabilities.topics.map((topic: any) => {
      const launch = PAID_LAUNCH_TOPICS[topic?.topicId];
      if (!launch || topic?.gradeNumber !== launch.gradeNumber || topic?.enabled !== true) {
        return { ...topic, enabled: false, levels: [], questionCounts: [], goals: [] };
      }
      const levels = Array.isArray(topic.levels) ? topic.levels.filter((l: string) => launch.levels.includes(l as any)) : [];
      const questionCounts = Array.isArray(topic.questionCounts) ? topic.questionCounts.filter((n: number) => launch.questionCounts.includes(n)) : [];
      return {
        ...topic,
        enabled: levels.length > 0 && questionCounts.length > 0,
        levels,
        questionCounts,
        goals: [...launch.goals],
      };
    }),
  };
}

function paidQuotaExhausted(quota: GenerationQuota): boolean {
  return quota.mode === 'paid' && (quota.remainingToday === 0 || quota.remainingAttemptsToday === 0);
}
async function boundedBody(request: Request): Promise<string | null> {
  if(!request.body)return '';
  const reader=request.body.getReader(), decoder=new TextDecoder('utf-8',{fatal:true});
  let bytes=0,text='';
  try {for(;;){const part=await reader.read();if(part.done)break;bytes+=part.value.length;if(bytes>24000)return null;text+=decoder.decode(part.value,{stream:true});}return text+decoder.decode();}
  finally {void reader.cancel().catch(()=>{});reader.releaseLock();}
}
async function workerReadiness(store: ReturnType<typeof createGenerationStore>, quota: GenerationQuota, wake?: TeacherWorkerWake) {
  const wakeResult = wake ? await wake() : undefined;
  const health = await store.health();
  const online = (wakeResult === undefined || wakeResult === 'accepted') && health.online && workerAcceptsCurrentIntake(health.capabilities) &&
    (quota.mode === 'owner' || health.capabilities?.trialActorIsolation === 1);
  return { ...health, online, waking: !online && (wakeResult === 'accepted' || wakeResult === 'pending') };
}
async function queuedDispatch(job: { status?: string }, wake?: TeacherWorkerWake) {
  if (!wake || job.status !== 'queued') return {};
  // The durable job already exists. A dispatch failure must never turn this
  // into another enqueue, quota reservation, or retry of an authored job.
  try { return { dispatchPending: await wake() !== 'accepted' }; }
  catch { return { dispatchPending: true }; }
}
export async function handleTeacherGeneration(request: Request, deps: GenerationDependencies): Promise<Response> {
  // The verified session identifies the account, and the account must hold paid
  // access (or be the owner). SQL is authoritative for each new reservation.
  const access = await (deps.authorize ?? requirePaidTeacher)(request);
  if (!access.ok) return teacherAccessFailure(access);
  if (request.method !== 'GET' && request.method !== 'POST') return error('METHOD_NOT_ALLOWED', 405);
  if (request.method === 'POST' && !sameOriginTeacherMutation(request)) return error('ORIGIN_NOT_ALLOWED', 403);
  try {
    const store = deps.store ?? createGenerationStore(generationSessionToken(request), fetch, deps.enqueueKey);
    const query = new URL(request.url).searchParams;
    if (request.method === 'GET') {
      const id = query.get('id');
      if (id && !uuid(id)) return error('INVALID_JOB');
      if (!id) {
        const quota = await store.quota();
        const quotaExhausted = quota.remainingTotal === 0 || paidQuotaExhausted(quota);
        const paidLocked = quota.mode === 'paid' && !(deps.paidGenerationOpen ?? PAID_GENERATION_OPEN);
        const health = quota.active && !quotaExhausted && !paidLocked
          ? await workerReadiness(store, quota, deps.wake)
          : { online: false, waking: false, capabilities: null };
        const timingPromise = typeof (store as any).timingSamples === 'function'
          ? Promise.resolve((store as any).timingSamples()).catch(() => [])
          : Promise.resolve([]);
        const [jobs, history, timingRows] = await Promise.all([store.list(), store.createdWorksheets(), timingPromise]);
        const timingStats = summarizeGenerationTimings(Array.isArray(timingRows) ? timingRows : []);
        return reply({ ok: true, ...health, capabilities: scopeCapabilitiesForQuota(health.capabilities, quota), quota, jobs,
          history: await withShortSheetCounts(store, jobs, history), timingStats });
      }
      const job = await store.get(id);
      if (!job) return error('JOB_NOT_FOUND', 404);
      const kind = query.get('file');
      if (!kind) return reply({ ok: true, job });
      if (kind !== 'pdf' && kind !== 'docx') return error('INVALID_FILE');
      if (job.status !== 'needs_review' || !isTeacherGenerationDraftReady(job.result)) return error('DRAFT_NOT_AVAILABLE', 409);
      const file = await store.download(access.userId, id, kind);
      if (!file.ok) return error('DRAFT_NOT_AVAILABLE', 503);
      const length = Number(file.headers.get('content-length'));
      if (!Number.isSafeInteger(length) || length <= 0 || length > 15728640) return error('DRAFT_NOT_AVAILABLE', 503);
      return new Response(file.body, { headers: { ...TEACHER_PRIVATE_HEADERS,
        'Content-Type': kind === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Length': String(length), 'Content-Disposition': `attachment; filename="worksheet-${id}.${kind}"`,
        'Content-Security-Policy': "default-src 'none'; sandbox allow-downloads",
      } });
    }
    if (!deps.enqueueKey && !deps.store) return error('GENERATION_UNAVAILABLE', 503);
    if (!request.headers.get('content-type')?.startsWith('application/json')) return error('INVALID_REQUEST', 415);
    const declared = Number(request.headers.get('content-length') || 0);
    if (!Number.isFinite(declared) || declared < 0 || declared > 24000) return error('REQUEST_TOO_LARGE', 413);
    const text = await boundedBody(request);
    if (text === null) return error('REQUEST_TOO_LARGE', 413);
    let input: any;
    try { input = JSON.parse(text); } catch { return error('INVALID_REQUEST'); }
    if (!input || Array.isArray(input) || !uuid(input.requestKey)) return error('INVALID_REQUEST');
    const checked = validateTeacherGenerationIntake(input.lesson, await deps.loadCurriculum());
    if (!checked.ok) return reply({ ok: false, code: 'LESSON_INVALID', issues: checked.issues }, 422);
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(checked.value)));
    const requestHash = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
    const existing = await store.findRequest(input.requestKey);
    if (existing) return existing.request_hash === requestHash
      ? reply({ ok: true, job: existing, reused: true, ...await queuedDispatch(existing, deps.wake) }) : error('REQUEST_CONFLICT', 409);
    const quota = await store.quota();
    if (!quota.active) return error('TRIAL_CLOSED', 403);
    if (quota.mode === 'paid' && !(deps.paidGenerationOpen ?? PAID_GENERATION_OPEN)) return error('GENERATION_COMING_SOON', 403);
    if (paidQuotaExhausted(quota)) {
      const jobs = await store.list();
      return jobs.some((job: { status: string }) => job.status === 'queued' || job.status === 'running')
        ? error('GENERATION_ACTIVE', 423)
        : error(quota.remainingToday === 0 ? 'DAILY_GENERATION_LIMIT' : 'DAILY_ATTEMPT_LIMIT', 429);
    }
    if (quota.remainingTotal === 0) {
      const jobs = await store.list();
      return jobs.some((job: { status: string }) => job.status === 'queued' || job.status === 'running')
        ? error('GENERATION_ACTIVE', 423) : error('GENERATION_LIMIT', 429);
    }
    if (quota.mode === 'paid') {
      const launch = PAID_LAUNCH_TOPICS[checked.value.topicId];
      if (!launch || checked.value.gradeNumber !== launch.gradeNumber ||
        !launch.levels.includes(checked.value.level as any) ||
        !launch.questionCounts.includes(checked.value.questionCount) ||
        !launch.goals.includes(checked.value.lessonGoal) ||
        checked.value.explicitShortSheet) {
        return error('TOPIC_NOT_SUPPORTED_YET', 422);
      }
    }
    const health = await workerReadiness(store, quota, deps.wake);
    if (!health.online) return error(health.waking ? 'GENERATOR_WAKING' : 'GENERATOR_OFFLINE', 503);
    const scopedCapabilities = scopeCapabilitiesForQuota(health.capabilities, quota);
    const capability = scopedCapabilities?.topics?.find((t: any) => t.topicId === checked.value.topicId && t.gradeNumber === checked.value.gradeNumber);
    const legacyCapability = capability?.legacy?.intakeVersion === 2 ? capability.legacy : capability;
    const compatible = checked.value.version === 3
      ? workerAcceptsCurriculumIntake(scopedCapabilities) && capability?.readiness === 'private_draft'
      : scopedCapabilities?.acceptedIntakeVersions?.includes(2) && legacyCapability?.e2eVerified === true && checked.value.level === 'b' &&
        legacyCapability.levels?.includes(checked.value.level) && legacyCapability.questionCounts?.includes(checked.value.questionCount) &&
        ((checked.value.topicId === 'ג10' && checked.value.gradeNumber === 3 && checked.value.questionCount === 12) ||
         (checked.value.topicId === 'g7:equations' && checked.value.gradeNumber === 7 && checked.value.questionCount === 20));
    if (!capability || capability.enabled !== true || !compatible ||
      !Array.isArray(capability.levels) || !capability.levels.includes(checked.value.level) ||
      !Array.isArray(capability.questionCounts) || !capability.questionCounts.includes(checked.value.questionCount) ||
      !['practice', 'review'].includes(checked.value.lessonGoal) || checked.value.explicitShortSheet) return error('TOPIC_NOT_SUPPORTED_YET', 422);
    if (!await deps.verifyBot(input.botToken)) return error('BOT_VERIFICATION_FAILED', 403);
    try {
      const job = await store.enqueue({ owner_id: access.userId, request_key: input.requestKey, request_hash: requestHash, lesson: checked.value });
      return reply({ ok: true, job, ...await queuedDispatch(job, deps.wake) }, 202);
    } catch (e) {
      // A network retry with the same key never starts a second paid task.
      if (e instanceof GenerationStoreError && e.code === 'REQUEST_CONFLICT') {
        const raced = await store.findRequest(input.requestKey);
        if (raced?.request_hash === requestHash) return reply({ ok: true, job: raced, reused: true, ...await queuedDispatch(raced, deps.wake) });
      }
      throw e;
    }
  } catch (e) {
    if (e instanceof GenerationStoreError) return error(e.code, e.status);
    return error('GENERATION_UNAVAILABLE', 503);
  }
}
