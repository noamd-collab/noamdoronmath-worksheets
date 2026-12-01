-- Paid teacher access, priced as the two Grow payment pages charge it:
--   monthly  39 NIS, a standing order charged once a month until cancelled;
--   yearly  400 NIS, one payment for 365 days.
-- The first version of this schema expected a one-time 18 / 180 NIS purchase.
--
-- A monthly charge writes 35 days of access. Two charges are up to 31 days
-- apart and the provider retries a failed card for a few days, so a paying
-- teacher is never locked out between two charges; a cancelled or failed
-- standing order still ends within days of the paid month. Monthly periods
-- never accumulate: every charge counts from the moment it arrives.
--
-- A yearly purchase made while a yearly period is still running is added to
-- the end of that period, as the purchase terms promise, so no paid day is
-- lost by renewing early.
--
-- The file also changes whose e-mail may claim a payment: the address Google
-- vouches for, not the session's editable e-mail claim (see google_email below).
--
-- Do not apply this file by hand in the dashboard. It runs through the
-- reviewed migration tool, after the pull request that carries it is approved.
begin;

-- The original checks were created without names. Drop every check on this
-- table that constrains `days`, whatever it was named, and add named ones.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
     where conrelid = 'noam_teacher_access.entitlements'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) ~ '\mdays\M'
  loop
    execute format('alter table noam_teacher_access.entitlements drop constraint %I', c.conname);
  end loop;
end $$;

-- Rows written under the first version (monthly, 30 days) stay valid.
alter table noam_teacher_access.entitlements
  add constraint entitlements_days_allowed check (days in (30, 35, 365)),
  add constraint entitlements_plan_days check (
    (plan = 'monthly' and days in (30, 35)) or (plan = 'yearly' and days = 365));

create or replace function noam_teacher_access.grant(
  p_secret text, p_payment_id text, p_email text,
  p_plan text, p_days integer, p_amount_agorot integer
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  expected_days integer;
  expected_amount integer;
  mail text;
  period_start timestamptz := statement_timestamp();
  expires timestamptz;
begin
  if not exists (select 1 from noam_teacher_access.grant_secret where singleton) then
    raise exception using errcode = '42501', message = 'GRANT_SECRET_MISSING';
  end if;
  if not noam_teacher_access.secret_ok(p_secret) then
    raise exception using errcode = '42501', message = 'GRANT_SECRET_INVALID';
  end if;
  if p_plan = 'monthly' then
    expected_days := 35; expected_amount := 3900;
  elsif p_plan = 'yearly' then
    expected_days := 365; expected_amount := 40000;
  else
    raise exception using errcode = '22023', message = 'PLAN_UNKNOWN';
  end if;
  if p_days is distinct from expected_days or p_amount_agorot is distinct from expected_amount then
    raise exception using errcode = '22023', message = 'PLAN_TERMS_MISMATCH';
  end if;
  if p_payment_id is null or length(p_payment_id) < 6 or length(p_payment_id) > 128 then
    raise exception using errcode = '22023', message = 'PAYMENT_ID_INVALID';
  end if;
  if p_email is null or length(p_email) > 254 or position('@' in p_email) < 2 then
    raise exception using errcode = '22023', message = 'EMAIL_INVALID';
  end if;
  mail := lower(trim(p_email));

  -- A retried notification must return the stored period, never a new one.
  select e.expires_at into expires
    from noam_teacher_access.entitlements e where e.payment_id = p_payment_id;
  if found then
    return jsonb_build_object('granted', false, 'duplicate', true, 'expiresAt', expires);
  end if;

  if p_plan = 'yearly' then
    -- Renewing early continues from the end of the running yearly period.
    select greatest(period_start, max(e.expires_at)) into period_start
      from noam_teacher_access.entitlements e
     where e.plan = 'yearly' and e.status = 'active'
       and lower(e.email) = mail and e.expires_at > statement_timestamp();
    period_start := coalesce(period_start, statement_timestamp());
  end if;

  insert into noam_teacher_access.entitlements
    (payment_id, email, plan, days, amount_agorot, starts_at, expires_at)
  values
    (p_payment_id, mail, p_plan, p_days, p_amount_agorot,
     statement_timestamp(), period_start + make_interval(days => p_days))
  on conflict (payment_id) do nothing
  returning expires_at into expires;

  if expires is null then
    -- Lost a race with the same payment id: answer as a duplicate.
    select e.expires_at into expires
      from noam_teacher_access.entitlements e where e.payment_id = p_payment_id;
    return jsonb_build_object('granted', false, 'duplicate', true, 'expiresAt', expires);
  end if;
  return jsonb_build_object('granted', true, 'duplicate', false, 'expiresAt', expires);
end $$;
-- create or replace keeps the existing privileges; restated so this file is
-- complete when read alone.
revoke all on function noam_teacher_access.grant(text,text,text,text,integer,integer)
  from public, anon, authenticated, service_role;
grant execute on function noam_teacher_access.grant(text,text,text,text,integer,integer)
  to anon, authenticated, service_role;

-- Whose e-mail may claim a paid row that is not yet bound to an account.
-- The first version trusted the e-mail claim of the session. That claim is the
-- account's primary e-mail, which the account holder can ask Auth to change;
-- if a project ever accepts such a change without confirmation, any signed-in
-- account could adopt a buyer's address and bind the buyer's payment. The
-- address Google itself vouches for is stored by the provider at sign-in in
-- auth.identities and cannot be edited by the account holder, so only that
-- address is matched. Same shape as noam_teacher_trial.google_subject().
create function noam_teacher_access.google_email(actor uuid) returns text
language sql stable strict security definer set search_path = '' as $$
  select case when count(*) = 1 then lower(min(i.identity_data ->> 'email')) end
    from auth.identities i join auth.users u on u.id = i.user_id
   where u.id = actor and i.provider = 'google'
     and nullif(i.identity_data ->> 'email', '') is not null
     and u.email_confirmed_at is not null and not coalesce(u.is_anonymous, false)
     and u.raw_app_meta_data ->> 'provider' = 'google'
$$;
revoke all on function noam_teacher_access.google_email(uuid) from public, anon, authenticated, service_role;

create or replace function noam_teacher_access.self_status() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  mail text;
  chosen record;
begin
  if actor is null then
    raise exception using errcode = '42501', message = 'SIGN_IN_REQUIRED';
  end if;
  mail := noam_teacher_access.google_email(actor);
  select e.plan, e.expires_at into chosen
    from noam_teacher_access.entitlements e
   where e.status = 'active'
     and e.expires_at > statement_timestamp()
     and (e.user_id = actor or (e.user_id is null and mail is not null and lower(e.email) = mail))
   order by e.expires_at desc
   limit 1;
  return jsonb_build_object(
    'active', chosen.expires_at is not null,
    'plan', chosen.plan,
    'expiresAt', chosen.expires_at);
end $$;
revoke all on function noam_teacher_access.self_status() from public, anon, authenticated, service_role;
grant execute on function noam_teacher_access.self_status() to authenticated, service_role;

-- A monthly plan writes a new row for every charge, so binding runs on every
-- page entry: each new row of the same buyer is attached as it appears.
create or replace function noam_teacher_access.bind_self() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  mail text;
begin
  if actor is null
     or coalesce(auth.jwt() ->> 'is_anonymous', 'false') <> 'false'
     or auth.jwt() -> 'app_metadata' ->> 'provider' is distinct from 'google' then
    raise exception using errcode = '42501', message = 'SIGN_IN_REQUIRED';
  end if;
  mail := noam_teacher_access.google_email(actor);
  if mail is not null then
    update noam_teacher_access.entitlements
       set user_id = actor
     where user_id is null
       and lower(email) = mail
       and status = 'active'
       and expires_at > statement_timestamp();
  end if;
  return noam_teacher_access.self_status();
end $$;
revoke all on function noam_teacher_access.bind_self() from public, anon, authenticated, service_role;
grant execute on function noam_teacher_access.bind_self() to authenticated, service_role;

commit;
