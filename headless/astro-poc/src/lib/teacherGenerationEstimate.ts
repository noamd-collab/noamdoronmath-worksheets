export interface TimingSampleRow {
  created_at?: string;
  updated_at?: string;
  status?: string;
  lesson?: Record<string, any> | null;
}

export interface TimingBucket {
  medianSeconds: number;
  p75Seconds: number;
  sampleCount: number;
}

export interface GenerationTimingStats {
  sampleCount: number;
  activeQueueCount: number;
  overall: TimingBucket | null;
  byTier: {
    elementary?: TimingBucket;
    middle?: TimingBucket;
  };
  byGrade: Record<string, TimingBucket>;
  byTopic: Record<string, TimingBucket>;
}

export type LessonEstimateInput = {
  gradeNumber?: number;
  topicId?: string;
  domain?: string;
  level?: string;
  questionCount?: number;
  version?: number;
} | null | undefined;

export interface LiveEstimate {
  estimatedTotalSeconds: number;
  remainingSeconds: number;
  progressPercent: number;
  extended: boolean;
  source: 'topic' | 'grade' | 'tier' | 'overall' | 'model';
  sampleCount: number;
}

const GEOMETRY_TOPIC_RE =
  /triangle|trapezoid|kite|rhombus|rectangle|square|parallelogram|pythagoras|congruence|similarity|angles|circle|solid|prism|pyramid|cylinder|cone|sphere|polygon|quadrilateral|area|perimeter|circumference|symmetry|coordinate|analytic/i;

export function isGeometryTopic(lesson: LessonEstimateInput): boolean {
  const domain = typeof lesson?.domain === 'string' ? lesson.domain : '';
  const topicId = typeof lesson?.topicId === 'string' ? lesson.topicId : '';
  return domain.includes('גיאומטריה') || /geometry/i.test(domain) || GEOMETRY_TOPIC_RE.test(topicId);
}

function makeBucket(values: number[]): TimingBucket | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const mid = Math.floor(n / 2);
  const median = n % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const p75Index = Math.min(n - 1, Math.ceil((n - 1) * 0.75));
  return {
    medianSeconds: Math.round(median),
    p75Seconds: Math.round(sorted[p75Index]),
    sampleCount: n,
  };
}

export function summarizeGenerationTimings(rows: TimingSampleRow[]): GenerationTimingStats {
  const all: number[] = [];
  const elementary: number[] = [];
  const middle: number[] = [];
  const byGradeRaw = new Map<string, number[]>();
  const byTopicRaw = new Map<string, number[]>();
  let activeQueueCount = 0;

  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || typeof row !== 'object') continue;
    if (row.status === 'queued' || row.status === 'running') {
      activeQueueCount++;
      continue;
    }
    if (row.status !== 'needs_review') continue;
    const lesson = row.lesson && typeof row.lesson === 'object' ? row.lesson : null;
    if (lesson?.version === 2) continue;
    const createdMs = typeof row.created_at === 'string' ? Date.parse(row.created_at) : NaN;
    const updatedMs = typeof row.updated_at === 'string' ? Date.parse(row.updated_at) : NaN;
    if (!Number.isFinite(createdMs) || !Number.isFinite(updatedMs)) continue;
    const duration = (updatedMs - createdMs) / 1000;
    if (!Number.isFinite(duration) || duration < 15 || duration > 1800) continue;

    all.push(duration);
    const grade = Number(lesson?.gradeNumber);
    if (Number.isInteger(grade) && grade >= 1 && grade <= 9) {
      if (grade <= 6) elementary.push(duration);
      else middle.push(duration);
      const gradeKey = String(grade);
      const arr = byGradeRaw.get(gradeKey);
      if (arr) arr.push(duration);
      else byGradeRaw.set(gradeKey, [duration]);
    }
    const topicId = typeof lesson?.topicId === 'string' ? lesson.topicId.trim() : '';
    if (topicId && topicId.length <= 64) {
      const arr = byTopicRaw.get(topicId);
      if (arr) arr.push(duration);
      else byTopicRaw.set(topicId, [duration]);
    }
  }

  const byTier: GenerationTimingStats['byTier'] = {};
  const elemBucket = makeBucket(elementary);
  if (elemBucket) byTier.elementary = elemBucket;
  const midBucket = makeBucket(middle);
  if (midBucket) byTier.middle = midBucket;

  const byGrade: Record<string, TimingBucket> = {};
  for (const [key, vals] of byGradeRaw.entries()) {
    const bucket = makeBucket(vals);
    if (bucket) byGrade[key] = bucket;
  }

  const byTopic: Record<string, TimingBucket> = {};
  for (const [key, vals] of byTopicRaw.entries()) {
    if (vals.length < 2) continue;
    const bucket = makeBucket(vals);
    if (bucket) byTopic[key] = bucket;
  }

  return {
    sampleCount: all.length,
    activeQueueCount,
    overall: makeBucket(all),
    byTier,
    byGrade,
    byTopic,
  };
}

export function estimateWorksheetBaseSeconds(
  lesson: LessonEstimateInput,
  stats?: GenerationTimingStats | null,
): { seconds: number; source: LiveEstimate['source']; sampleCount: number } {
  if (lesson?.version === 2) {
    return { seconds: 25, source: 'model', sampleCount: 0 };
  }

  const grade = Number(lesson?.gradeNumber);
  const hasValidGrade = Number.isInteger(grade) && grade >= 1 && grade <= 9;
  const gradeBase = !hasValidGrade
    ? 140
    : grade <= 2
      ? 55
      : grade <= 4
        ? 75
        : grade <= 6
          ? 95
          : grade <= 8
            ? 155
            : 185;
  const geoBoost = isGeometryTopic(lesson) ? 45 : 0;
  const levelMult = lesson?.level === 'e' ? 1.3 : lesson?.level === 'a' ? 1.12 : 1.0;
  const floor = !hasValidGrade ? 20 : grade <= 2 ? 8 : grade <= 4 ? 12 : grade <= 6 ? 14 : 20;
  const rawCount = Number(lesson?.questionCount);
  const qCount = Number.isFinite(rawCount) && rawCount > 0 ? rawCount : floor;
  const qAdj = Math.max(-20, Math.min(60, (qCount - floor) * 4));
  const prior = Math.max(25, Math.round((gradeBase + geoBoost + qAdj) * levelMult));

  const topicId = typeof lesson?.topicId === 'string' ? lesson.topicId.trim() : '';
  const topicBucket = topicId ? stats?.byTopic?.[topicId] : undefined;
  const gradeBucket = hasValidGrade ? stats?.byGrade?.[String(grade)] : undefined;
  const tierKey = hasValidGrade ? (grade <= 6 ? 'elementary' : 'middle') : null;
  const tierBucket = tierKey ? stats?.byTier?.[tierKey] : undefined;
  const overallBucket = stats?.overall ?? undefined;

  let blended = prior;
  let source: LiveEstimate['source'] = 'model';
  let sampleCount = 0;

  if (topicBucket && topicBucket.sampleCount >= 2) {
    const w = topicBucket.sampleCount / (topicBucket.sampleCount + 2);
    blended = w * topicBucket.medianSeconds + (1 - w) * prior;
    source = 'topic';
    sampleCount = topicBucket.sampleCount;
  } else if (gradeBucket && gradeBucket.sampleCount >= 2) {
    const w = gradeBucket.sampleCount / (gradeBucket.sampleCount + 3);
    const factor = Math.max(0.85, Math.min(1.6, prior / Math.max(25, gradeBase)));
    blended = w * (gradeBucket.medianSeconds * factor) + (1 - w) * prior;
    source = 'grade';
    sampleCount = gradeBucket.sampleCount;
  } else if (tierBucket && tierBucket.sampleCount >= 2) {
    const w = tierBucket.sampleCount / (tierBucket.sampleCount + 4);
    blended = w * tierBucket.medianSeconds + (1 - w) * prior;
    source = 'tier';
    sampleCount = tierBucket.sampleCount;
  } else if (overallBucket && overallBucket.sampleCount >= 3) {
    const w = overallBucket.sampleCount / (overallBucket.sampleCount + 5);
    blended = w * overallBucket.medianSeconds + (1 - w) * prior;
    source = 'overall';
    sampleCount = overallBucket.sampleCount;
  }

  return {
    seconds: Math.max(20, Math.round(blended / 5) * 5),
    source,
    sampleCount,
  };
}

export function computeLiveEstimate(params: {
  phase: string;
  elapsedSeconds: number;
  phaseElapsedSeconds?: number;
  lesson?: LessonEstimateInput;
  stats?: GenerationTimingStats | null;
}): LiveEstimate {
  const phase = params.phase;
  const elapsedSeconds = Math.max(0, Math.floor(params.elapsedSeconds || 0));
  const phaseElapsed = Math.max(0, Math.floor(params.phaseElapsedSeconds || 0));
  const base = estimateWorksheetBaseSeconds(params.lesson, params.stats);

  const activeQueue = params.stats?.activeQueueCount ?? 0;
  const overallMed = params.stats?.overall?.medianSeconds ?? 120;
  const queueExtra =
    phase === 'queued' && activeQueue > 1
      ? Math.min(300, (activeQueue - 1) * Math.round(overallMed * 0.5))
      : 0;
  const rawTotal = base.seconds + queueExtra;
  const postAuthoring = Math.max(25, Math.min(60, Math.round(base.seconds * 0.25)));
  const renderBudget = Math.max(12, Math.min(25, Math.round(base.seconds * 0.12)));

  let estimatedTotalSeconds = rawTotal;
  let remainingSeconds = rawTotal;
  let extended = false;
  let bounds: [number, number] = [4, 14];

  if (phase === 'rendering') {
    bounds = [86, 96];
    if (phaseElapsed <= renderBudget - 5) {
      remainingSeconds = Math.max(5, renderBudget - phaseElapsed);
      estimatedTotalSeconds = elapsedSeconds + remainingSeconds;
      extended = estimatedTotalSeconds > rawTotal;
    } else {
      estimatedTotalSeconds = Math.ceil((elapsedSeconds + 10) / 15) * 15;
      remainingSeconds = Math.max(5, estimatedTotalSeconds - elapsedSeconds);
      extended = true;
    }
  } else if (phase === 'checking') {
    bounds = [72, 85];
    if (phaseElapsed <= postAuthoring - renderBudget - 5) {
      remainingSeconds = Math.max(renderBudget + 5, postAuthoring - phaseElapsed);
      estimatedTotalSeconds = elapsedSeconds + remainingSeconds;
      extended = estimatedTotalSeconds > rawTotal;
    } else {
      estimatedTotalSeconds = Math.ceil((elapsedSeconds + renderBudget + 10) / 20) * 20;
      remainingSeconds = Math.max(renderBudget + 5, estimatedTotalSeconds - elapsedSeconds);
      extended = true;
    }
  } else if (phase === 'authoring') {
    bounds = [16, 70];
    if (elapsedSeconds <= rawTotal - postAuthoring - 15) {
      estimatedTotalSeconds = rawTotal;
      remainingSeconds = rawTotal - elapsedSeconds;
      extended = false;
    } else {
      extended = true;
      estimatedTotalSeconds = Math.ceil((elapsedSeconds + postAuthoring + 15) / 30) * 30;
      remainingSeconds = Math.max(postAuthoring, estimatedTotalSeconds - elapsedSeconds);
    }
  } else {
    bounds = [4, 14];
    const queueWait = 10 + queueExtra;
    if (elapsedSeconds <= queueWait) {
      estimatedTotalSeconds = rawTotal;
      remainingSeconds = Math.max(base.seconds, rawTotal - elapsedSeconds);
      extended = false;
    } else {
      estimatedTotalSeconds = Math.ceil((elapsedSeconds + base.seconds) / 15) * 15;
      remainingSeconds = Math.max(base.seconds, estimatedTotalSeconds - elapsedSeconds);
      extended = elapsedSeconds > queueWait + 20;
    }
  }

  let progressPercent: number;
  if (phase === 'authoring' && extended) {
    const overSeconds = Math.max(0, elapsedSeconds - Math.max(0, rawTotal - postAuthoring));
    progressPercent = Math.min(70, Math.max(58, Math.round(58 + 12 * (1 - Math.exp(-overSeconds / 180)))));
  } else {
    const rawRatio = Math.round((elapsedSeconds / Math.max(1, estimatedTotalSeconds)) * 100);
    progressPercent = Math.min(bounds[1], Math.max(bounds[0], rawRatio));
  }

  return {
    estimatedTotalSeconds,
    remainingSeconds,
    progressPercent,
    extended,
    source: base.source,
    sampleCount: base.sampleCount,
  };
}
