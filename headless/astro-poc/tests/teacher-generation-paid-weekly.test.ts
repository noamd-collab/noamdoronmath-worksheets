import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PAID_GENERATION_WEEKLY_LIMIT } from '../src/lib/teacherGenerationContract';
import { PAID_GENERATION_OPEN } from '../src/lib/teacherLandingContent';

// Noam, 2 Dec 2026: «המנוי כולל יצירה ב-AI», then «כן, 10 בשבוע». The database
// enforces the count; these checks keep the reviewed migration and the site
// saying the same thing. They read the file; they do not run it.
const sql = readFileSync(new URL('../../../supabase/migrations/20261202120000_teacher_generation_paid_weekly.sql', import.meta.url), 'utf8');
const body = (name: string) => {
  const start = sql.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name);
  return sql.slice(start, sql.indexOf('$$;', sql.indexOf('$$', start) + 2));
};

test('the weekly number is the same in the database, the browser and the pages', () => {
  assert.equal(PAID_GENERATION_WEEKLY_LIMIT, 10);
  assert.match(body('noam_teacher_access.generation_remaining'), new RegExp(`greatest\\(0,${PAID_GENERATION_WEEKLY_LIMIT}-count\\(\\*\\)\\)`));
  assert.match(body('public.noam_teacher_generation_quota_status'), new RegExp(`'mode','paid','active',true,'startsAt',null,'endsAt',null,\\s*'totalLimit',${PAID_GENERATION_WEEKLY_LIMIT},`));
  const client = readFileSync(new URL('../public/teachers/generation-v3.js', import.meta.url), 'utf8');
  assert.match(client, new RegExp(`quota\\?\\.mode==='paid' && quota\\.active===true && quota\\.totalLimit===${PAID_GENERATION_WEEKLY_LIMIT}\\)`));
});

test('the week is the Israeli calendar week, Sunday to Sunday', () => {
  const week = body('public.noam_teacher_generation_week_bounds');
  assert.match(week, /\(instant at time zone 'Asia\/Jerusalem'\)::date as day/);
  assert.match(week, /day - extract\(dow from day\)::integer as week/);
  assert.match(week, /\(week\+7\)::timestamp at time zone 'Asia\/Jerusalem'/);
  assert.match(body('noam_teacher_access.generation_remaining'), /c\.reserved_at>=\(select starts_at from public\.noam_teacher_generation_week_bounds\(instant\)\)/);
});

test('a paid period spends from the week before the trial window is even looked at, under the same lock', () => {
  const trigger = body('public.noam_teacher_generation_quota');
  const order = ["new.owner_id='80da2957-9492-4a9d-babb-28ba70dedd12'::uuid then return new", 'pg_advisory_xact_lock(1171213',
    'if noam_teacher_access.paid_actor(new.owner_id) then', 'noam_teacher_trial.worker_ready()', 'now_at := clock_timestamp();',
    'noam_teacher_access.generation_remaining(subject,now_at)=0', "message='GENERATION_LIMIT'",
    'insert into noam_teacher_access.generation_credits(job_id,subject_hash,reserved_at) values(new.id,subject,now_at);',
    'return new;', 'until_at := noam_teacher_trial.lock_active_window();', 'insert into noam_teacher_trial.reservations'];
  let at = -1;
  for (const step of order) {
    const next = trigger.indexOf(step, at + 1);
    assert.ok(next > at, step);
    at = next;
  }
  // A failed job returns the sheet, whichever count it was spent from.
  const release = body('noam_teacher_trial.release_failure');
  assert.match(release, /if new\.status='failed' then\s+delete from noam_teacher_trial\.reservations where job_id=new\.id;\s+delete from noam_teacher_access\.generation_credits where job_id=new\.id;/);
});

test('no client role can read or write the count, and only the server can ask about another account', () => {
  assert.match(sql, /alter table noam_teacher_access\.generation_credits enable row level security;/);
  assert.match(sql, /revoke all on all tables in schema noam_teacher_access from public, anon, authenticated, service_role;\n[^\n]*\ngrant select, insert, delete on noam_teacher_access\.generation_credits to service_role;/);
  assert.match(sql, /revoke all on function noam_teacher_access\.paid_actor\(uuid\) from public, anon, authenticated, service_role;\ngrant execute on function noam_teacher_access\.paid_actor\(uuid\) to service_role;/);
  assert.match(sql, /grant execute on function noam_teacher_access\.generation_remaining\(bytea,timestamptz\) to service_role;/);
  for (const own of ['self_paid', 'self_generation_remaining']) {
    assert.match(sql, new RegExp(`revoke all on function noam_teacher_access\\.${own}\\(\\) from public, anon, authenticated, service_role;\\ngrant execute on function noam_teacher_access\\.${own}\\(\\) to authenticated, service_role;`));
    assert.match(body('noam_teacher_access.' + own), /auth\.uid\(\)/);
  }
  assert.equal(/grant[^;]*\banon\b/.test(sql.replace(/^--.*$/gm, '')), false, 'nothing is granted to a visitor who is not signed in');
  // The same rule as the account page: a running, active row of this account or of its Google address.
  const paid = body('noam_teacher_access.paid_actor');
  assert.match(paid, /e\.status = 'active'\s+and e\.expires_at > statement_timestamp\(\)\s+and \(e\.user_id = actor\s+or \(e\.user_id is null and lower\(e\.email\) = noam_teacher_access\.google_email\(actor\)\)\)/);
  assert.match(sql, /^begin;$/m);
  assert.match(sql, /^commit;\n$/m);
});

test('the pages do not promise generation before the generator opens for a subscription', () => {
  // Turn the switch on only after the migration is applied and the generator
  // passes reliably. Changing this expectation is a decision, not a fix.
  assert.equal(PAID_GENERATION_OPEN, false);
});
