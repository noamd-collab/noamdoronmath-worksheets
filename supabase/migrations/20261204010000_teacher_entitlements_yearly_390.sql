-- Accept 390 NIS for the yearly plan, the yearly price from 4 Dec 2026.
--
-- Decision (Noam, in chat, 4 Dec 2026): "תבטל את מבצע דצמבר, המחירים הם 39
-- לחודש ו390 שקלים לשנה. (2 חודשים חינם!!!!)". By pop-up the same night he
-- approved changing checkout.ts and payment.astro, this database update, and
-- publishing ("מאשר את שלושתם").
--
-- The only change from 20261203170000_teacher_entitlements_yearly_399.sql is
-- 39000 in the yearly amounts. Every other amount stays accepted, so a late
-- notification for an earlier purchase is still recognized.
--
-- Checked on 4 Dec 2026 (read-only): the hosted grant() body has the same md5
-- as the 20261203170000 file (1df4c0363577526f7badf88548bc71e4).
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
    allowed_amounts := array[22750, 32500, 39000, 39900, 40000];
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
