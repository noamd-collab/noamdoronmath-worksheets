-- Accept 399 NIS for the yearly plan, the regular yearly price from 1 Jan 2027.
--
-- STATUS: not applied to the hosted database. Applying it needs Noam's own
-- approval for that step, and it has to be applied before 1 Jan 2027, when
-- the site starts selling the yearly plan at 399.
--
-- Decision (Noam, in chat, 3 Dec 2026): "אז זה צריך לחזור אחרי ההשקה ל39 ו399
-- לשנה." By pop-up the same day he kept 227.50 as the December launch price.
--
-- The only change from 20261202010000_teacher_entitlements_yearly_325.sql is
-- 39900 in the yearly amounts. Every other amount stays accepted, so a late
-- notification for an earlier purchase is still recognized.
--
-- Found on 3 Dec 2026 (read-only): 20261202010000 is not applied to the hosted
-- database. Its grant() is still the 20261130120000 version (same body hash),
-- which accepts only 3900 and 40000 agorot, so a December charge of 27.30 or
-- 227.50 would be refused there and give no access. Applying this file alone
-- brings both changes: monthly 2730 and 3900; yearly 22750, 32500, 39900 and
-- 40000. The columns it writes exist in the hosted table.
begin;

create or replace function noam_teacher_access.grant(
  p_secret text, p_payment_id text, p_email text,
  p_plan text, p_days integer, p_amount_agorot integer
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  expected_days integer;
  allowed_amounts integer[];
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
    expected_days := 35;
    allowed_amounts := array[2730, 3900];
  elsif p_plan = 'yearly' then
    expected_days := 365;
    allowed_amounts := array[22750, 32500, 39900, 40000];
  else
    raise exception using errcode = '22023', message = 'PLAN_UNKNOWN';
  end if;
  if p_days is distinct from expected_days or p_amount_agorot is null or p_amount_agorot <> all(allowed_amounts) then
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

commit;
