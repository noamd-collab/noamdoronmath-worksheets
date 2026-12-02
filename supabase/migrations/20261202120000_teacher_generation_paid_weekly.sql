-- A paid subscription includes AI worksheet generation, up to ten sheets in a
-- calendar week (Noam, 2 Dec 2026: «המנוי כולל יצירה ב-AI», then «כן, 10 בשבוע»).
-- The week runs from Sunday 00:00 to the next Sunday 00:00 on the Israeli
-- calendar. The owner stays unlimited. An account without a running paid
-- period keeps the trial rules exactly as they were.
--
-- Order matters. The site build that knows the 'paid' answer must be live
-- before this file is applied, and must stay live afterwards: an older build
-- rejects the answer, and a paid teacher then loses the whole generator page,
-- the list of earlier sheets included. Apply it together with turning
-- PAID_GENERATION_OPEN on, not earlier: while the switch is off the site hides
-- the paid week and shows a paid account the closed trial, also during a
-- campaign in which that account could otherwise have used the trial.
--
-- Do not apply this file by hand in the dashboard. It runs through the
-- reviewed migration tool, after the pull request that carries it is approved.
begin;

-- Whether a named account holds a running paid period: the rule of
-- noam_teacher_access.self_status(), for the insert trigger. Server only.
create function noam_teacher_access.paid_actor(actor uuid) returns boolean
language sql stable strict security definer set search_path = '' as $$
  select exists (
    select 1
      from noam_teacher_access.entitlements e
     where e.status = 'active'
       and e.expires_at > statement_timestamp()
       and (e.user_id = actor
            or (e.user_id is null and lower(e.email) = noam_teacher_access.google_email(actor))))
$$;
revoke all on function noam_teacher_access.paid_actor(uuid) from public, anon, authenticated, service_role;
grant execute on function noam_teacher_access.paid_actor(uuid) to service_role;

-- The same answer for the signed-in caller. Unlike self_status() it never
-- raises, so a row policy can call it for any authenticated session.
create function noam_teacher_access.self_paid() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(noam_teacher_access.paid_actor(auth.uid()), false)
$$;
revoke all on function noam_teacher_access.self_paid() from public, anon, authenticated, service_role;
grant execute on function noam_teacher_access.self_paid() to authenticated, service_role;

-- One row per sheet a paid account asked for and did not lose to a failure.
-- Counted per Google identity, like the trial, so linking the same Google
-- account again cannot reset the week. Rows outlive the job history.
create table noam_teacher_access.generation_credits (
  job_id uuid primary key,
  subject_hash bytea not null,
  reserved_at timestamptz not null
);
create index generation_credits_subject on noam_teacher_access.generation_credits (subject_hash, reserved_at);
alter table noam_teacher_access.generation_credits enable row level security;
revoke all on all tables in schema noam_teacher_access from public, anon, authenticated, service_role;
-- The insert trigger and the failure trigger run as the server role.
grant select, insert, delete on noam_teacher_access.generation_credits to service_role;

create function public.noam_teacher_generation_week_bounds(instant timestamptz)
returns table(starts_at timestamptz, resets_at timestamptz)
language sql stable strict security invoker set search_path='' as $$
  select week::timestamp at time zone 'Asia/Jerusalem',
         (week+7)::timestamp at time zone 'Asia/Jerusalem'
    from (select day - extract(dow from day)::integer as week
            from (select (instant at time zone 'Asia/Jerusalem')::date as day) calendar) weeks
$$;
revoke all on function public.noam_teacher_generation_week_bounds(timestamptz) from public, anon;
grant execute on function public.noam_teacher_generation_week_bounds(timestamptz) to authenticated, service_role;

-- Sheets left in the week that contains the given instant.
create function noam_teacher_access.generation_remaining(subject bytea, instant timestamptz) returns integer
language sql stable strict security invoker set search_path='' as $$
  select greatest(0,10-count(*))::int
    from noam_teacher_access.generation_credits c
   where c.subject_hash=subject
     and c.reserved_at>=(select starts_at from public.noam_teacher_generation_week_bounds(instant))
$$;
revoke all on function noam_teacher_access.generation_remaining(bytea,timestamptz) from public, anon, authenticated, service_role;
grant execute on function noam_teacher_access.generation_remaining(bytea,timestamptz) to service_role;
create function noam_teacher_access.self_generation_remaining() returns integer
language sql stable security definer set search_path='' as $$
  select noam_teacher_access.generation_remaining(noam_teacher_trial.google_subject(auth.uid()),statement_timestamp())
$$;
revoke all on function noam_teacher_access.self_generation_remaining() from public, anon, authenticated, service_role;
grant execute on function noam_teacher_access.self_generation_remaining() to authenticated, service_role;

create or replace function public.noam_teacher_generation_quota_status(p_account_id uuid default null)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare actor uuid; quota int; campaign jsonb; is_owner boolean; is_paid boolean := false;
begin
  if p_account_id is not null then
    if current_user not in ('postgres','service_role') then
      raise exception using errcode='42501', message='GENERATION_ACCESS_DENIED';
    end if;
    actor := p_account_id;
  else
    actor := auth.uid();
    if actor is null or (auth.jwt()->'app_metadata'->>'provider') is distinct from 'google'
       or coalesce(auth.jwt()->>'is_anonymous','false') <> 'false' then
      raise exception using errcode='42501', message='GENERATION_ACCESS_DENIED';
    end if;
  end if;
  is_owner := actor = '80da2957-9492-4a9d-babb-28ba70dedd12'::uuid;
  if not is_owner then
    if p_account_id is null then is_paid := noam_teacher_access.self_paid();
    else is_paid := coalesce(noam_teacher_access.paid_actor(actor),false); end if;
  end if;
  if is_paid then
    -- A paid period: ten sheets in the calendar week, whatever the trial window says.
    if p_account_id is null then quota := noam_teacher_access.self_generation_remaining();
    else quota := noam_teacher_access.generation_remaining(noam_teacher_trial.google_subject(actor),statement_timestamp()); end if;
    -- No count means the Google identity could not be confirmed. The insert
    -- trigger refuses such an account, so it is not told it has a week to
    -- spend: it gets the closed trial answer below.
    if quota is not null then
      return jsonb_build_object('mode','paid','active',true,'startsAt',null,'endsAt',null,
        'totalLimit',10,'remainingTotal',quota,
        'resetsAt',(select resets_at from public.noam_teacher_generation_week_bounds(statement_timestamp())));
    end if;
  end if;
  campaign := noam_teacher_trial.window_status();
  if not is_owner then
    if p_account_id is null then quota := noam_teacher_trial.self_remaining();
    else quota := noam_teacher_trial.remaining(noam_teacher_trial.google_subject(actor)); end if;
  end if;
  return campaign || jsonb_build_object(
    'mode',case when is_owner then 'owner' else 'trial' end,
    'active',is_owner or (quota is not null and (campaign->>'active')::boolean),
    'totalLimit',case when not is_owner then 5 end,
    'remainingTotal',case when not is_owner then coalesce(quota,0) end)
    -- The site's previous owner-only build expects these three fields during
    -- the closed installation or a website rollback. No regular trial resets daily.
    || case when is_owner then jsonb_build_object('dailyLimit',null,'remainingToday',null,
         'resetsAt',(select resets_at from public.noam_teacher_generation_day_bounds(statement_timestamp())))
       else '{}'::jsonb end;
end $$;

create or replace function public.noam_teacher_generation_quota() returns trigger
language plpgsql security invoker set search_path='' as $$
declare subject bytea; until_at timestamptz; now_at timestamptz;
begin
  perform pg_advisory_xact_lock(1171212,hashtext(new.owner_id::text));
  if exists(select 1 from public.noam_teacher_generation_jobs where owner_id=new.owner_id and request_key=new.request_key) then
    raise exception using errcode='23505',message='REQUEST_CONFLICT';
  end if;
  if exists(select 1 from public.noam_teacher_generation_jobs where owner_id=new.owner_id and status in ('queued','running')) then
    raise exception using errcode='PT423',message='GENERATION_ACTIVE';
  end if;
  if new.owner_id='80da2957-9492-4a9d-babb-28ba70dedd12'::uuid then return new; end if;
  subject := noam_teacher_trial.google_subject(new.owner_id);
  if subject is null then raise exception using errcode='42501',message='GENERATION_ACCESS_DENIED'; end if;
  -- Re-linking an authenticated account to the same Google subject must share
  -- both its slots and the lock used to reserve them.
  perform pg_advisory_xact_lock(1171213,hashtext(encode(subject,'hex')));
  if noam_teacher_access.paid_actor(new.owner_id) then
    -- A paid period spends from the week, never from the trial, and needs no
    -- campaign window. The worker and the two files are checked as for a trial.
    if not noam_teacher_trial.worker_ready() then
      raise exception using errcode='PT503',message='TRIAL_WORKER_UNAVAILABLE';
    end if;
    if new.status='needs_review' and not noam_teacher_trial.complete_pair(new.owner_id,new.id,new.result) then
      raise exception using errcode='23514',message='GENERATION_INCOMPLETE_DRAFT';
    end if;
    if new.status<>'failed' then
      -- Read the clock after the lock, so two requests cannot both take the last sheet.
      now_at := clock_timestamp();
      if noam_teacher_access.generation_remaining(subject,now_at)=0 then
        raise exception using errcode='PT429',message='GENERATION_LIMIT';
      end if;
      insert into noam_teacher_access.generation_credits(job_id,subject_hash,reserved_at) values(new.id,subject,now_at);
    end if;
    return new;
  end if;
  until_at := noam_teacher_trial.lock_active_window();
  if until_at is null or clock_timestamp()>=until_at then
    raise exception using errcode='PT403',message='TRIAL_CLOSED';
  end if;
  if not noam_teacher_trial.worker_ready() then
    raise exception using errcode='PT503',message='TRIAL_WORKER_UNAVAILABLE';
  end if;
  if new.status='needs_review' and not noam_teacher_trial.complete_pair(new.owner_id,new.id,new.result) then
    raise exception using errcode='23514',message='GENERATION_INCOMPLETE_DRAFT';
  end if;
  if new.status<>'failed' then
    if noam_teacher_trial.remaining(subject)=0 then
      raise exception using errcode='PT429',message='GENERATION_LIMIT';
    end if;
    insert into noam_teacher_trial.reservations(job_id,subject_hash) values(new.id,subject);
  end if;
  return new;
end $$;

-- A failed job gives the sheet back, whichever of the two it was spent from.
create or replace function noam_teacher_trial.release_failure() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if old.status='failed' then
    raise exception using errcode='23514',message='GENERATION_FAILED_TERMINAL';
  end if;
  if new.status='needs_review' and not noam_teacher_trial.complete_pair(new.owner_id,new.id,new.result) then
    new.status := 'failed'; new.phase := 'failed'; new.error_code := 'DRAFT_NOT_AVAILABLE';
    new.result := null; new.lease_token := null; new.lease_until := null;
  end if;
  if new.status='failed' then
    delete from noam_teacher_trial.reservations where job_id=new.id;
    delete from noam_teacher_access.generation_credits where job_id=new.id;
  end if;
  return new;
end $$;
revoke all on function noam_teacher_trial.release_failure() from public, anon, authenticated, service_role;

-- The page reads the worker's heartbeat with the teacher's own session. A paid
-- account may read it at any time, as a trial account may inside the window.
alter policy generation_owner_health on public.noam_teacher_generation_workers using (
  coalesce((select auth.jwt()->>'is_anonymous'),'false')='false'
  and (select auth.jwt()->'app_metadata'->>'provider')='google'
  and ((select auth.uid())='80da2957-9492-4a9d-babb-28ba70dedd12'::uuid
       or (select (noam_teacher_trial.window_status()->>'active')::boolean)
       or (select noam_teacher_access.self_paid()))
);
commit;
