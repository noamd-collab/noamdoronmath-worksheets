-- A weekly sheet cap for paying teachers, on top of the daily caps.
--
-- STATUS: not applied to the hosted database. Applying it needs Noam's own
-- approval for that step.
--
-- Decision (Noam, in chat): on 2 Dec 2026 "כן, 10 בשבוע", then on 3 Dec 2026,
-- after seeing that 10 a week leaves almost no profit, "5 בשבוע", and later
-- the same day "כן עד 4 דפים בשבוע. לא 5.". A subscription may create at most
-- 4 worksheets a week, so that it stays profitable. The daily caps of 20261202020000 (3 sheets and 6 attempts a day)
-- stay exactly as they are. On their own they allow 21 sheets a week.
--
-- What changes:
--   1. `generation_plan_limits.weekly_limit`, 4 for both plans.
--   2. A week is the Israeli calendar week: Sunday 00:00 to the next Sunday
--      00:00 in Asia/Jerusalem (`noam_teacher_generation_week_bounds`).
--   3. Counting follows the daily sheet cap: jobs created in the week whose
--      status is queued, running or needs_review. A failed job never counts.
--      Nothing deletes job rows, and a teacher's role can only read them.
--   4. The insert trigger refuses the 5th sheet of a week with
--      `PT429 WEEKLY_GENERATION_LIMIT`. The daily checks follow it unchanged.
--   5. The quota answer gains `weeklyLimit`, `remainingThisWeek` and
--      `weekResetsAt`. `remainingToday` becomes the number of sheets that can
--      still be created today under both caps, so it never exceeds
--      `remainingThisWeek`.
--
-- Release order: publish the site that knows these fields first, then apply
-- this file. A site build from before this change keeps working against these
-- functions, because it ignores fields it does not know and reads
-- `remainingToday`. But once the week is used up it tells the teacher that the
-- daily cap was reached and that it renews at midnight, which is wrong.
--
-- This file runs once. It stops, changing nothing, if the plan table lacks the
-- daily caps, or if the column or the week function it adds already exist.
-- Applied in the middle of a week, it counts the sheets already made that week.
begin;
set local lock_timeout = '5s';

-- The functions below read both daily columns, and a function body is not
-- checked against the table when it is created. So refuse to run on a database
-- whose plan table is not the one from 20261202020000, instead of leaving every
-- paying teacher with a quota call that fails.
do $$
begin
  if (select count(*) from information_schema.columns
       where table_schema = 'noam_teacher_access' and table_name = 'generation_plan_limits'
         and column_name in ('daily_limit', 'daily_attempt_limit')) <> 2 then
    raise exception 'generation_plan_limits does not have the daily caps this migration builds on';
  end if;
end $$;

-- No default: a plan row added later has to state its own weekly limit.
alter table noam_teacher_access.generation_plan_limits add column weekly_limit integer;
update noam_teacher_access.generation_plan_limits set weekly_limit = 4;
alter table noam_teacher_access.generation_plan_limits
  alter column weekly_limit set not null,
  add constraint generation_plan_limits_weekly_limit_check
    check (weekly_limit between 1 and 350 and weekly_limit >= daily_limit);

-- The Israeli week that contains the instant. Like the day bounds, both ends
-- are converted from local dates independently, so a week that contains a
-- clock change needs no special case. `dow` is 0 on Sunday.
create function public.noam_teacher_generation_week_bounds(instant timestamptz)
returns table(starts_at timestamptz, resets_at timestamptz)
language sql stable strict security invoker set search_path = '' as $$
  select week::timestamp at time zone 'Asia/Jerusalem',
         (week + 7)::timestamp at time zone 'Asia/Jerusalem'
    from (select day - extract(dow from day)::integer as week
            from (select (instant at time zone 'Asia/Jerusalem')::date as day) calendar) israel_week
$$;
revoke all on function public.noam_teacher_generation_week_bounds(timestamptz) from public, anon;
grant execute on function public.noam_teacher_generation_week_bounds(timestamptz) to authenticated, service_role;

-- Same lookup as before, with the plan's weekly limit added to the answer.
-- `self_generation_entitlement()` passes it on unchanged.
create or replace function noam_teacher_access.generation_entitlement(actor uuid) returns jsonb
language plpgsql stable strict security definer set search_path = '' as $$
declare
  mail text;
  chosen record;
begin
  mail := noam_teacher_access.google_email(actor);
  select e.plan, e.expires_at, l.daily_limit, l.daily_attempt_limit, l.weekly_limit,
         pg_catalog.hashtext(lower(e.email)) as lock_key
    into chosen
    from noam_teacher_access.entitlements e
    join noam_teacher_access.generation_plan_limits l on l.plan = e.plan
   where e.status = 'active'
     and e.expires_at > statement_timestamp()
     and (e.user_id = actor or (e.user_id is null and mail is not null and lower(e.email) = mail))
   order by e.expires_at desc
   limit 1;
  if chosen.expires_at is null then
    return jsonb_build_object('active', false);
  end if;
  return jsonb_build_object(
    'active', true,
    'plan', chosen.plan,
    'expiresAt', chosen.expires_at,
    'dailyLimit', chosen.daily_limit,
    'dailyAttemptLimit', chosen.daily_attempt_limit,
    'weeklyLimit', chosen.weekly_limit,
    'lockKey', chosen.lock_key
  );
end $$;
revoke all on function noam_teacher_access.generation_entitlement(uuid) from public, anon, authenticated, service_role;
grant execute on function noam_teacher_access.generation_entitlement(uuid) to service_role;

create or replace function public.noam_teacher_generation_quota_status(p_account_id uuid default null)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  actor uuid;
  quota int;
  campaign jsonb;
  is_owner boolean;
  paid jsonb;
  day_start timestamptz;
  next_midnight timestamptz;
  week_start timestamptz;
  next_week timestamptz;
  daily_cap int;
  attempt_cap int;
  weekly_cap int;
  used_today int;
  attempts_today int;
  used_week int;
  left_week int;
begin
  if p_account_id is not null then
    if current_user not in ('postgres', 'service_role') then
      raise exception using errcode = '42501', message = 'GENERATION_ACCESS_DENIED';
    end if;
    actor := p_account_id;
  else
    actor := auth.uid();
    if actor is null or (auth.jwt() -> 'app_metadata' ->> 'provider') is distinct from 'google'
       or coalesce(auth.jwt() ->> 'is_anonymous', 'false') <> 'false' then
      raise exception using errcode = '42501', message = 'GENERATION_ACCESS_DENIED';
    end if;
  end if;

  campaign := noam_teacher_trial.window_status();
  select starts_at, resets_at into day_start, next_midnight
    from public.noam_teacher_generation_day_bounds(statement_timestamp());
  is_owner := actor = '80da2957-9492-4a9d-babb-28ba70dedd12'::uuid;

  if is_owner then
    return campaign || jsonb_build_object(
      'mode', 'owner',
      'active', true,
      'totalLimit', null,
      'remainingTotal', null,
      'dailyLimit', null,
      'remainingToday', null,
      'dailyAttemptLimit', null,
      'remainingAttemptsToday', null,
      'resetsAt', next_midnight
    );
  end if;

  if p_account_id is null then
    paid := noam_teacher_access.self_generation_entitlement();
  else
    paid := noam_teacher_access.generation_entitlement(actor);
  end if;

  if coalesce((paid ->> 'active')::boolean, false) then
    daily_cap := (paid ->> 'dailyLimit')::int;
    attempt_cap := (paid ->> 'dailyAttemptLimit')::int;
    weekly_cap := (paid ->> 'weeklyLimit')::int;
    select starts_at, resets_at into week_start, next_week
      from public.noam_teacher_generation_week_bounds(statement_timestamp());
    -- Today always lies inside this week, so one pass over the week's jobs
    -- gives all three counts.
    select
      count(*) filter (where status in ('queued', 'running', 'needs_review')
                         and created_at >= day_start and created_at < next_midnight)::int,
      count(*) filter (where created_at >= day_start and created_at < next_midnight)::int,
      count(*) filter (where status in ('queued', 'running', 'needs_review'))::int
      into used_today, attempts_today, used_week
      from public.noam_teacher_generation_jobs
     where owner_id = actor
       and created_at >= week_start
       and created_at < next_week;
    left_week := greatest(0, weekly_cap - coalesce(used_week, 0));
    return campaign || jsonb_build_object(
      'mode', 'paid',
      'active', true,
      'plan', paid ->> 'plan',
      'paidUntil', paid -> 'expiresAt',
      'totalLimit', null,
      'remainingTotal', null,
      'dailyLimit', daily_cap,
      'remainingToday', least(greatest(0, daily_cap - coalesce(used_today, 0)), left_week),
      'dailyAttemptLimit', attempt_cap,
      'remainingAttemptsToday', greatest(0, attempt_cap - coalesce(attempts_today, 0)),
      'resetsAt', next_midnight,
      'weeklyLimit', weekly_cap,
      'remainingThisWeek', left_week,
      'weekResetsAt', next_week
    );
  end if;

  if p_account_id is null then
    quota := noam_teacher_trial.self_remaining();
  else
    quota := noam_teacher_trial.remaining(noam_teacher_trial.google_subject(actor));
  end if;
  return campaign || jsonb_build_object(
    'mode', 'trial',
    'active', quota is not null and (campaign ->> 'active')::boolean,
    'totalLimit', 5,
    'remainingTotal', coalesce(quota, 0)
  );
end $$;

create or replace function public.noam_teacher_generation_quota() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  subject bytea;
  until_at timestamptz;
  paid jsonb;
  v_now timestamptz;
  day_start timestamptz;
  next_midnight timestamptz;
  week_start timestamptz;
  next_week timestamptz;
  used_today int;
  attempts_today int;
  used_week int;
begin
  perform pg_advisory_xact_lock(1171212, hashtext(new.owner_id::text));
  if exists(select 1 from public.noam_teacher_generation_jobs where owner_id = new.owner_id and request_key = new.request_key) then
    raise exception using errcode = '23505', message = 'REQUEST_CONFLICT';
  end if;
  if exists(select 1 from public.noam_teacher_generation_jobs where owner_id = new.owner_id and status in ('queued', 'running')) then
    raise exception using errcode = 'PT423', message = 'GENERATION_ACTIVE';
  end if;
  if new.owner_id = '80da2957-9492-4a9d-babb-28ba70dedd12'::uuid then
    return new;
  end if;

  paid := noam_teacher_access.generation_entitlement(new.owner_id);
  if coalesce((paid ->> 'active')::boolean, false) then
    perform pg_advisory_xact_lock(1171214, (paid ->> 'lockKey')::int);
    if not noam_teacher_trial.worker_ready() then
      raise exception using errcode = 'PT503', message = 'TRIAL_WORKER_UNAVAILABLE';
    end if;
    if new.status = 'needs_review' and not noam_teacher_trial.complete_pair(new.owner_id, new.id, new.result) then
      raise exception using errcode = '23514', message = 'GENERATION_INCOMPLETE_DRAFT';
    end if;
    v_now := coalesce(new.created_at, clock_timestamp());
    new.created_at := v_now;
    select starts_at, resets_at into day_start, next_midnight
      from public.noam_teacher_generation_day_bounds(v_now);
    select starts_at, resets_at into week_start, next_week
      from public.noam_teacher_generation_week_bounds(v_now);
    select
      count(*) filter (where status in ('queued', 'running', 'needs_review')
                         and created_at >= day_start and created_at < next_midnight)::int,
      count(*) filter (where created_at >= day_start and created_at < next_midnight)::int,
      count(*) filter (where status in ('queued', 'running', 'needs_review'))::int
      into used_today, attempts_today, used_week
      from public.noam_teacher_generation_jobs
     where owner_id = new.owner_id
       and created_at >= week_start
       and created_at < next_week;
    -- The week is checked first: when both caps are reached, the teacher has to
    -- wait for the week, so that is the answer worth giving.
    if new.status <> 'failed' and coalesce(used_week, 0) >= (paid ->> 'weeklyLimit')::int then
      raise exception using errcode = 'PT429', message = 'WEEKLY_GENERATION_LIMIT';
    end if;
    if new.status <> 'failed' and coalesce(used_today, 0) >= (paid ->> 'dailyLimit')::int then
      raise exception using errcode = 'PT429', message = 'DAILY_GENERATION_LIMIT';
    end if;
    if coalesce(attempts_today, 0) >= (paid ->> 'dailyAttemptLimit')::int then
      raise exception using errcode = 'PT429', message = 'DAILY_ATTEMPT_LIMIT';
    end if;
    return new;
  end if;

  subject := noam_teacher_trial.google_subject(new.owner_id);
  if subject is null then
    raise exception using errcode = '42501', message = 'GENERATION_ACCESS_DENIED';
  end if;
  perform pg_advisory_xact_lock(1171213, hashtext(encode(subject, 'hex')));
  until_at := noam_teacher_trial.lock_active_window();
  if until_at is null or clock_timestamp() >= until_at then
    raise exception using errcode = 'PT403', message = 'TRIAL_CLOSED';
  end if;
  if not noam_teacher_trial.worker_ready() then
    raise exception using errcode = 'PT503', message = 'TRIAL_WORKER_UNAVAILABLE';
  end if;
  if new.status = 'needs_review' and not noam_teacher_trial.complete_pair(new.owner_id, new.id, new.result) then
    raise exception using errcode = '23514', message = 'GENERATION_INCOMPLETE_DRAFT';
  end if;
  if new.status <> 'failed' then
    if noam_teacher_trial.remaining(subject) = 0 then
      raise exception using errcode = 'PT429', message = 'GENERATION_LIMIT';
    end if;
    insert into noam_teacher_trial.reservations(job_id, subject_hash) values(new.id, subject);
  end if;
  return new;
end $$;

commit;
