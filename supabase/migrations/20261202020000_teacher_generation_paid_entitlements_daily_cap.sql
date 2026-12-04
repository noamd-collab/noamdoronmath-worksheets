-- Paid teacher access to the worksheet generator, with a daily sheet cap and
-- a daily total-attempt cap.
--
-- STATUS: Development branch only. NOT applied to Production.
-- Applying this migration to Staging or Production requires explicit approval
-- from Noam after pull-request review.
--
-- Decisions implemented here (02.12.2026):
--   1. Active subscribers in `noam_teacher_access.entitlements` (`status = 'active'`
--      and `expires_at > now`, matching `self_status()`) may generate worksheets
--      and check worker readiness.
--   2. Monthly plan (`plan = 'monthly'`, 39 NIS): approved cap of 3 delivered/active
--      sheets per day AND up to 6 total attempts per day (successes + failures
--      combined) on the Asia/Jerusalem calendar (`noam_teacher_generation_day_bounds`).
--   3. Yearly plan (`plan = 'yearly'`): seeded provisionally at 3 sheets / 6 attempts
--      per day in `noam_teacher_access.generation_plan_limits` pending Noam's explicit
--      decision on the yearly daily cap and yearly price alignment.
--   4. Counting rules:
--      - `daily_limit` (3): counts only `queued`, `running`, and `needs_review`
--        jobs created today (`Asia/Jerusalem`). A `failed` job never subtracts
--        from the 3 daily sheets.
--      - `daily_attempt_limit` (6): counts ALL jobs created today in any status
--        (`queued`, `running`, `needs_review`, `failed`). Once 6 jobs have been
--        created on the same day, the 7th is refused with `PT429 DAILY_ATTEMPT_LIMIT`
--        until midnight `Asia/Jerusalem`.
begin;
set local lock_timeout = '5s';

create table noam_teacher_access.generation_plan_limits (
  plan text primary key check (plan in ('monthly', 'yearly')),
  daily_limit integer not null check (daily_limit between 1 and 50),
  daily_attempt_limit integer not null check (daily_attempt_limit between 1 and 100 and daily_attempt_limit >= daily_limit)
);
revoke all on table noam_teacher_access.generation_plan_limits from public, anon, authenticated, service_role;

insert into noam_teacher_access.generation_plan_limits (plan, daily_limit, daily_attempt_limit) values
  ('monthly', 3, 6),
  ('yearly', 3, 6);

-- Server-only lookup for an explicit account UUID (used by the privileged insert
-- trigger and service_role quota checks). Never callable by client roles, and
-- returns only a hashed lock key rather than an email address.
create function noam_teacher_access.generation_entitlement(actor uuid) returns jsonb
language plpgsql stable strict security definer set search_path = '' as $$
declare
  mail text;
  chosen record;
begin
  mail := noam_teacher_access.google_email(actor);
  select e.plan, e.expires_at, l.daily_limit, l.daily_attempt_limit, pg_catalog.hashtext(lower(e.email)) as lock_key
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
    'lockKey', chosen.lock_key
  );
end $$;
revoke all on function noam_teacher_access.generation_entitlement(uuid) from public, anon, authenticated, service_role;
grant execute on function noam_teacher_access.generation_entitlement(uuid) to service_role;

-- Caller-bound entitlement check for the authenticated session (no UUID argument).
create function noam_teacher_access.self_generation_entitlement() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  info jsonb;
begin
  if actor is null
     or coalesce(auth.jwt() ->> 'is_anonymous', 'false') <> 'false'
     or auth.jwt() -> 'app_metadata' ->> 'provider' is distinct from 'google' then
    return jsonb_build_object('active', false);
  end if;
  info := noam_teacher_access.generation_entitlement(actor);
  return info - 'lockKey';
end $$;
revoke all on function noam_teacher_access.self_generation_entitlement() from public, anon, authenticated, service_role;
grant execute on function noam_teacher_access.self_generation_entitlement() to authenticated, service_role;

create function noam_teacher_access.self_has_active_entitlement() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((noam_teacher_access.self_generation_entitlement() ->> 'active')::boolean, false)
$$;
revoke all on function noam_teacher_access.self_has_active_entitlement() from public, anon, authenticated, service_role;
grant execute on function noam_teacher_access.self_has_active_entitlement() to authenticated, service_role;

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
  daily_cap int;
  attempt_cap int;
  used_today int;
  attempts_today int;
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
    select
      count(*) filter (where status in ('queued', 'running', 'needs_review'))::int,
      count(*)::int
      into used_today, attempts_today
      from public.noam_teacher_generation_jobs
     where owner_id = actor
       and created_at >= day_start
       and created_at < next_midnight;
    return campaign || jsonb_build_object(
      'mode', 'paid',
      'active', true,
      'plan', paid ->> 'plan',
      'paidUntil', paid -> 'expiresAt',
      'totalLimit', null,
      'remainingTotal', null,
      'dailyLimit', daily_cap,
      'remainingToday', greatest(0, daily_cap - coalesce(used_today, 0)),
      'dailyAttemptLimit', attempt_cap,
      'remainingAttemptsToday', greatest(0, attempt_cap - coalesce(attempts_today, 0)),
      'resetsAt', next_midnight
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
  used_today int;
  attempts_today int;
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
    select
      count(*) filter (where status in ('queued', 'running', 'needs_review'))::int,
      count(*)::int
      into used_today, attempts_today
      from public.noam_teacher_generation_jobs
     where owner_id = new.owner_id
       and created_at >= day_start
       and created_at < next_midnight;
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

alter policy generation_owner_health on public.noam_teacher_generation_workers using (
  coalesce((select auth.jwt() ->> 'is_anonymous'), 'false') = 'false'
  and (select auth.jwt() -> 'app_metadata' ->> 'provider') = 'google'
  and ((select auth.uid()) = '80da2957-9492-4a9d-babb-28ba70dedd12'::uuid
       or (select noam_teacher_access.self_has_active_entitlement())
       or (select (noam_teacher_trial.window_status() ->> 'active')::boolean))
);

commit;
