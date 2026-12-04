import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeLiveEstimate,
  estimateWorksheetBaseSeconds,
  isGeometryTopic,
  summarizeGenerationTimings,
  type TimingSampleRow,
} from '../src/lib/teacherGenerationEstimate';

test('isGeometryTopic detects Hebrew domain or geometric topicIds', () => {
  assert.equal(isGeometryTopic({ topicId: 'ג10', domain: 'מספרים ופעולות' }), false);
  assert.equal(isGeometryTopic({ topicId: 'g7:equations', domain: 'אלגברה' }), false);
  assert.equal(isGeometryTopic({ topicId: 'g8:unknown', domain: 'גיאומטריה' }), true);
  assert.equal(isGeometryTopic({ topicId: 'g9r:right_triangle_30_60_90' }), true);
  assert.equal(isGeometryTopic({ topicId: 'g9r:parallels_trapezoid' }), true);
});

test('summarizeGenerationTimings ignores v2/invalid rows, filters <2 topic samples, and leaks zero PII', () => {
  const mkRow = (
    status: string,
    durSeconds: number | null,
    lesson: Record<string, any>,
    offsetMin = 0,
  ): TimingSampleRow => {
    const start = Date.UTC(2026, 11, 3, 20, offsetMin, 0);
    return {
      status,
      created_at: new Date(start).toISOString(),
      updated_at: durSeconds === null ? 'invalid' : new Date(start + durSeconds * 1000).toISOString(),
      lesson: { ...lesson, lastLesson: 'מידע פרטי של מורה שאסור להדליף', alreadyLearned: ['מושג סודי'] },
    };
  };

  const rows: TimingSampleRow[] = [
    mkRow('needs_review', 147, { version: 3, gradeNumber: 7, topicId: 'g7:equations', level: 'b', questionCount: 20 }, 1),
    mkRow('needs_review', 155, { version: 3, gradeNumber: 7, topicId: 'g7:equations', level: 'a', questionCount: 20 }, 2),
    mkRow('needs_review', 153, { version: 3, gradeNumber: 7, topicId: 'g7:equations', level: 'b', questionCount: 20 }, 3),
    // Single-sample topic should be in grade/tier/overall, NOT byTopic (< 2 samples)
    mkRow('needs_review', 127, { version: 3, gradeNumber: 8, topicId: 'g8:percentages', level: 'b', questionCount: 20 }, 4),
    // Slow grade 9 geometry excellence runs (above 300s!)
    mkRow('needs_review', 340, { version: 3, gradeNumber: 9, topicId: 'g9r:parallels_trapezoid', level: 'e', questionCount: 20 }, 5),
    mkRow('needs_review', 420, { version: 3, gradeNumber: 9, topicId: 'g9r:parallels_trapezoid', level: 'e', questionCount: 20 }, 6),
    // Ignored: legacy v2, failed, out-of-range duration
    mkRow('needs_review', 10, { version: 2, gradeNumber: 3, topicId: 'ג10' }, 7),
    mkRow('needs_review', 2500, { version: 3, gradeNumber: 9, topicId: 'g9r:kite' }, 8),
    mkRow('failed', 90, { version: 3, gradeNumber: 7, topicId: 'g7:equations' }, 9),
    // Active jobs counted in activeQueueCount
    { status: 'running', created_at: new Date(Date.UTC(2026, 11, 3, 21, 0, 0)).toISOString(), updated_at: new Date(Date.UTC(2026, 11, 3, 21, 1, 0)).toISOString(), lesson: { version: 3, gradeNumber: 7 } },
    { status: 'queued', created_at: new Date(Date.UTC(2026, 11, 3, 21, 2, 0)).toISOString(), updated_at: new Date(Date.UTC(2026, 11, 3, 21, 2, 0)).toISOString(), lesson: { version: 3, gradeNumber: 8 } },
  ];

  const stats = summarizeGenerationTimings(rows);
  assert.equal(stats.sampleCount, 6);
  assert.equal(stats.activeQueueCount, 2);
  assert.deepEqual(stats.byTopic['g7:equations'], { medianSeconds: 153, p75Seconds: 155, sampleCount: 3 });
  assert.deepEqual(stats.byTopic['g9r:parallels_trapezoid'], { medianSeconds: 380, p75Seconds: 420, sampleCount: 2 });
  assert.equal(stats.byTopic['g8:percentages'], undefined);
  assert.equal(stats.byGrade['9']?.sampleCount, 2);
  assert.equal(stats.byTier.middle?.sampleCount, 6);
  assert.equal(stats.byTier.elementary, undefined);
  const serialized = JSON.stringify(stats);
  assert.equal(serialized.includes('מידע פרטי'), false);
  assert.equal(serialized.includes('מושג סודי'), false);
});

test('estimateWorksheetBaseSeconds blends priors and scales beyond 300s without capping', () => {
  const elem = estimateWorksheetBaseSeconds({ gradeNumber: 3, topicId: 'ג10', level: 'b', questionCount: 12 }, null);
  const midAlg = estimateWorksheetBaseSeconds({ gradeNumber: 7, topicId: 'g7:equations', level: 'b', questionCount: 20 }, null);
  const g9GeoE = estimateWorksheetBaseSeconds({ gradeNumber: 9, topicId: 'g9r:parallels_trapezoid', domain: 'גיאומטריה', level: 'e', questionCount: 24 }, null);

  assert.ok(elem.seconds < midAlg.seconds);
  assert.ok(midAlg.seconds < g9GeoE.seconds);
  assert.ok(g9GeoE.seconds > 300, `expected complex g9 geometry excellence > 300s, got ${g9GeoE.seconds}`);

  const stats = summarizeGenerationTimings([
    { status: 'needs_review', created_at: '2026-12-03T10:00:00Z', updated_at: '2026-12-03T10:07:00Z', lesson: { version: 3, gradeNumber: 9, topicId: 'g9r:parallels_trapezoid', level: 'e', questionCount: 20 } },
    { status: 'needs_review', created_at: '2026-12-03T10:10:00Z', updated_at: '2026-12-03T10:18:00Z', lesson: { version: 3, gradeNumber: 9, topicId: 'g9r:parallels_trapezoid', level: 'e', questionCount: 20 } },
  ]);
  const empiricalGeo = estimateWorksheetBaseSeconds(
    { gradeNumber: 9, topicId: 'g9r:parallels_trapezoid', domain: 'גיאומטריה', level: 'e', questionCount: 20 },
    stats,
  );
  assert.equal(empiricalGeo.source, 'topic');
  assert.equal(empiricalGeo.sampleCount, 2);
  assert.ok(empiricalGeo.seconds > 350, `expected empirical topic blend > 350s, got ${empiricalGeo.seconds}`);
});

test('computeLiveEstimate counts down, recalibrates per phase, and never stops past 300s (310s, 420s, 600s)', () => {
  const stats = summarizeGenerationTimings([
    { status: 'needs_review', created_at: '2026-12-03T10:00:00Z', updated_at: '2026-12-03T10:02:34Z', lesson: { version: 3, gradeNumber: 7, topicId: 'g7:equations', level: 'b', questionCount: 20 } },
    { status: 'needs_review', created_at: '2026-12-03T11:00:00Z', updated_at: '2026-12-03T11:02:28Z', lesson: { version: 3, gradeNumber: 7, topicId: 'g7:equations', level: 'b', questionCount: 20 } },
  ]);
  const lesson = { gradeNumber: 7, topicId: 'g7:equations', level: 'b', questionCount: 20 };

  const authStart = computeLiveEstimate({ phase: 'authoring', elapsedSeconds: 5, lesson, stats });
  const authMid = computeLiveEstimate({ phase: 'authoring', elapsedSeconds: 60, lesson, stats });
  assert.equal(authStart.estimatedTotalSeconds, 155);
  assert.equal(authStart.remainingSeconds, 150);
  assert.equal(authStart.extended, false);
  assert.equal(authMid.remainingSeconds, 95);
  assert.ok(authMid.progressPercent > authStart.progressPercent);

  const checking = computeLiveEstimate({ phase: 'checking', elapsedSeconds: 82, phaseElapsedSeconds: 5, lesson, stats });
  assert.ok(checking.progressPercent >= 72 && checking.progressPercent <= 85);
  assert.ok(checking.remainingSeconds >= 18);

  const rendering = computeLiveEstimate({ phase: 'rendering', elapsedSeconds: 145, phaseElapsedSeconds: 3, lesson, stats });
  assert.ok(rendering.progressPercent >= 86 && rendering.progressPercent <= 96);
  assert.ok(rendering.remainingSeconds >= 5);

  for (const overtimeElapsed of [310, 420, 600]) {
    const over = computeLiveEstimate({ phase: 'authoring', elapsedSeconds: overtimeElapsed, lesson, stats });
    assert.equal(over.extended, true);
    assert.ok(over.estimatedTotalSeconds > overtimeElapsed, `total ${over.estimatedTotalSeconds} > elapsed ${overtimeElapsed}`);
    assert.ok(over.remainingSeconds > 0, `remaining ${over.remainingSeconds} > 0 at ${overtimeElapsed}s`);
    assert.ok(over.progressPercent >= 16 && over.progressPercent <= 70, `progress ${over.progressPercent} in [16,70] at ${overtimeElapsed}s`);
  }
});
