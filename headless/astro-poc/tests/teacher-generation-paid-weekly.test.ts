import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';
import { PAID_GENERATION_WEEKLY_LIMIT } from '../src/lib/teacherGenerationContract';

// Text checks only. What the migration does is checked against a real Postgres
// engine by tools/security/verify-teacher-generation-postgres.mjs in CI.
const migrations = new URL('../../../supabase/migrations/', import.meta.url);
const DAILY = '20261202020000_teacher_generation_paid_entitlements_daily_cap.sql';
const WEEKLY = '20261202210000_teacher_generation_paid_weekly_cap.sql';
const body = (sql: string, name: string) => {
  const start = sql.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  const open = sql.indexOf('$$', start), close = sql.indexOf('$$', open + 2);
  return sql.slice(open + 2, close);
};

test('the weekly cap is one later migration that adds to the daily caps and sells the number it enforces', async () => {
  const names = (await readdir(migrations)).sort();
  assert.ok(names.includes(DAILY) && names.includes(WEEKLY));
  assert.ok(names.indexOf(WEEKLY) > names.indexOf(DAILY), 'the weekly cap runs after the daily caps');
  assert.deepEqual(names.filter(name => /weekly/.test(name)), [WEEKLY], 'no second weekly migration');
  const sql = await readFile(new URL(WEEKLY, migrations), 'utf8');
  const daily = await readFile(new URL(DAILY, migrations), 'utf8');
  assert.match(sql, /\nbegin;\nset local lock_timeout = '5s';\n/);
  assert.ok(sql.endsWith('\ncommit;\n'));
  assert.equal(sql.split('\nbegin;').length, 2); assert.equal(sql.split('\ncommit;').length, 2);

  // The number written to the database is the number the sales text states.
  const seeded = sql.match(/\nupdate noam_teacher_access\.generation_plan_limits set weekly_limit = (\d+);\n/);
  assert.equal(Number(seeded?.[1]), PAID_GENERATION_WEEKLY_LIMIT);
  assert.equal(PAID_GENERATION_WEEKLY_LIMIT, 10);

  // The daily caps are neither changed nor dropped.
  assert.equal(/daily_limit\s*=|daily_attempt_limit\s*=|\bdrop\b|\bdelete\b|\btruncate\b/i.test(sql.replace(/--.*$/gm, '')), false);
  const trigger = body(sql, 'public.noam_teacher_generation_quota');
  const before = body(daily, 'public.noam_teacher_generation_quota');
  for (const message of ['REQUEST_CONFLICT', 'GENERATION_ACTIVE', 'TRIAL_WORKER_UNAVAILABLE', 'GENERATION_INCOMPLETE_DRAFT',
    'DAILY_GENERATION_LIMIT', 'DAILY_ATTEMPT_LIMIT', 'GENERATION_ACCESS_DENIED', 'TRIAL_CLOSED', 'GENERATION_LIMIT']) {
    assert.equal(trigger.split(`message = '${message}'`).length, before.split(`message = '${message}'`).length, message);
  }
  assert.equal(trigger.split("message = 'WEEKLY_GENERATION_LIMIT'").length, 2);
  assert.ok(trigger.indexOf('WEEKLY_GENERATION_LIMIT') < trigger.indexOf('DAILY_GENERATION_LIMIT'), 'the week is checked first');
  for (const lock of ['pg_advisory_xact_lock(1171212', 'pg_advisory_xact_lock(1171213', 'pg_advisory_xact_lock(1171214']) assert.ok(trigger.includes(lock), lock);

  // Every line of the earlier quota answer outside the paid branch is still there.
  const status = body(sql, 'public.noam_teacher_generation_quota_status');
  const earlier = body(daily, 'public.noam_teacher_generation_quota_status');
  const paidBranch = (text: string) => text.slice(text.indexOf("if coalesce((paid ->> 'active')::boolean, false) then"), text.indexOf('if p_account_id is null then\n    quota :='));
  const outside = (text: string) => text.replace(paidBranch(text), '').split('\n').map(line => line.trim()).filter(Boolean);
  const declared = new Set(['week_start timestamptz;', 'next_week timestamptz;', 'weekly_cap int;', 'used_week int;', 'left_week int;']);
  assert.deepEqual(outside(status).filter(line => !declared.has(line)), outside(earlier));
  for (const field of ["'weeklyLimit', weekly_cap", "'remainingThisWeek', left_week", "'weekResetsAt', next_week",
    "'remainingToday', least(greatest(0, daily_cap - coalesce(used_today, 0)), left_week)"]) assert.ok(paidBranch(status).includes(field), field);

  // The lookup stays closed to teachers, and the week bounds are not for signed-out visitors.
  assert.ok(sql.includes('revoke all on function noam_teacher_access.generation_entitlement(uuid) from public, anon, authenticated, service_role;\ngrant execute on function noam_teacher_access.generation_entitlement(uuid) to service_role;'));
  assert.ok(sql.includes('revoke all on function public.noam_teacher_generation_week_bounds(timestamptz) from public, anon;\ngrant execute on function public.noam_teacher_generation_week_bounds(timestamptz) to authenticated, service_role;'));
  assert.match(sql, /Release order: publish the site that knows these fields first, then apply\n-- this file\./);
});

test('the browser script names the week in its own notice and never states a number of its own', async () => {
  const script = await readFile(new URL('../public/teachers/generation-v3.js', import.meta.url), 'utf8');
  const notice = script.match(/WEEKLY_GENERATION_LIMIT:'([^']+)'/)?.[1] ?? '';
  assert.match(notice, /^נוצלו כל הדפים של השבוע במסלול המנוי שלך\. המכסה מתחדשת בחצות שבין שבת ליום ראשון לפי שעון ישראל/);
  assert.equal(/\d/.test(notice), false, 'the number comes from the quota answer, not from the script');
  // The notice itself, the banner, clearing it in a new week, and a refusal from the server.
  assert.equal(script.split('WEEKLY_GENERATION_LIMIT').length - 1, 4);
});
