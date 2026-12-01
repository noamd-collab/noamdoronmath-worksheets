-- A teacher can stop the monthly renewal from the site, and see until when the
-- last payment covers.
--
-- The standing order itself lives at Grow and is stopped there by the owner;
-- nothing in this file talks to Grow. What the site records is:
--   cancel_requested_at  when the teacher asked to cancel;
--   cancel_notified_at   when the mail service accepted the notice to the owner.
--
-- Cancelling a monthly plan keeps the access until the end of the paid month
-- and removes the five days of grace that a renewing plan gets: paid on 1.11,
-- cancelled on 2.11, the access ends on 1.12. A cancellation never extends a
-- period and never moves its end into the past. Yearly rows are not changed:
-- a yearly plan is one payment and nothing renews.
--
-- A refund is not decided here. It is asked for as the cancellation policy
-- says, and the owner revokes the row through noam_teacher_access.revoke().
--
-- Do not apply this file by hand in the dashboard. It runs through the
-- reviewed migration tool, after the pull request that carries it is approved.
begin;

alter table noam_teacher_access.entitlements
  add column cancel_requested_at timestamptz,
  add column cancel_notified_at timestamptz,
  add constraint entitlements_cancel_notified_after_request
    check (cancel_notified_at is null or cancel_requested_at is not null);
-- New columns take the table's privileges: none for any client role. Restated
-- so this file is complete when read alone.
revoke all on all tables in schema noam_teacher_access from public, anon, authenticated, service_role;

-- The end of the month one charge pays for: the same day and hour one calendar
-- month later, on the Israeli calendar the site shows dates in (31.1 gives the
-- last day of February). Naming the zone keeps the answer independent of the
-- session time zone.
create function noam_teacher_access.paid_month_end(p_start timestamptz) returns timestamptz
language sql stable strict security invoker set search_path = '' as $$
  select ((p_start at time zone 'Asia/Jerusalem') + interval '1 month') at time zone 'Asia/Jerusalem'
$$;
revoke all on function noam_teacher_access.paid_month_end(timestamptz) from public, anon, authenticated, service_role;

-- The caller's own entitlement, as before, plus when the chosen period started
-- and whether its cancellation was requested and reported. The three old keys
-- are unchanged. bind_self() returns this function's answer, so the two stay
-- the same shape without redefining it.
--
-- The chosen row is the one with the latest end, and that need not be the row
-- a standing order renews: an account can hold a yearly period that outlives
-- its monthly one. So two answers are about the account's running monthly
-- rows, whichever row was chosen:
--   renewing             a monthly row is running with no cancellation asked;
--   pendingCancelNotice  the end and the request time of a running monthly row
--                        whose cancellation the owner was not told about yet,
--                        or null.
create or replace function noam_teacher_access.self_status() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  mail text;
  chosen record;
  renewing boolean;
  pending jsonb;
begin
  if actor is null then
    raise exception using errcode = '42501', message = 'SIGN_IN_REQUIRED';
  end if;
  mail := noam_teacher_access.google_email(actor);
  select e.plan, e.starts_at, e.expires_at, e.cancel_requested_at, e.cancel_notified_at into chosen
    from noam_teacher_access.entitlements e
   where e.status = 'active'
     and e.expires_at > statement_timestamp()
     and (e.user_id = actor or (e.user_id is null and mail is not null and lower(e.email) = mail))
   order by e.expires_at desc
   limit 1;
  select exists (
    select 1
      from noam_teacher_access.entitlements e
     where e.plan = 'monthly'
       and e.status = 'active'
       and e.expires_at > statement_timestamp()
       and e.cancel_requested_at is null
       and (e.user_id = actor or (e.user_id is null and mail is not null and lower(e.email) = mail))
  ) into renewing;
  select jsonb_build_object('expiresAt', e.expires_at, 'cancelRequestedAt', e.cancel_requested_at) into pending
    from noam_teacher_access.entitlements e
   where e.plan = 'monthly'
     and e.status = 'active'
     and e.expires_at > statement_timestamp()
     and e.cancel_requested_at is not null
     and e.cancel_notified_at is null
     and (e.user_id = actor or (e.user_id is null and mail is not null and lower(e.email) = mail))
   order by e.expires_at desc
   limit 1;
  return jsonb_build_object(
    'active', chosen.expires_at is not null,
    'plan', chosen.plan,
    'expiresAt', chosen.expires_at,
    'startsAt', chosen.starts_at,
    'cancelRequestedAt', chosen.cancel_requested_at,
    'cancelNotifiedAt', chosen.cancel_notified_at,
    'renewing', renewing,
    'pendingCancelNotice', pending);
end $$;
revoke all on function noam_teacher_access.self_status() from public, anon, authenticated, service_role;
grant execute on function noam_teacher_access.self_status() to authenticated, service_role;

-- Stops the renewal of the caller's own monthly plan. Only a confirmed Google
-- identity may cancel, the same rule bind_self() applies before it writes.
-- The rows are the ones self_status() reads: bound to this account, or still
-- unbound and paid with the address Google vouches for. A monthly charge that
-- arrived after the teacher last opened a page is still unbound, so it is
-- matched the same way and bound here, which also records who cancelled it.
--
-- Calling it again changes nothing: the first request time is kept, and the
-- end of the period can only stay or move earlier, never past now.
--
-- The answer says what this call did, read from the rows the UPDATE itself
-- returned and not from the row self_status() chooses, because that row may be
-- a yearly period that has nothing to do with the cancellation:
--   cancelled            a running monthly row of this account is cancelled;
--   cancelledUntil       the latest end among those rows;
--   cancelledAt          when that row's cancellation was first asked;
--   cancelledNotifiedAt  when the owner was told about it, or null.
-- The keys of self_status() are in the answer too, unchanged.
create function noam_teacher_access.request_cancel() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  mail text;
  last_row record;
begin
  if actor is null
     or coalesce(auth.jwt() ->> 'is_anonymous', 'false') <> 'false'
     or auth.jwt() -> 'app_metadata' ->> 'provider' is distinct from 'google' then
    raise exception using errcode = '42501', message = 'SIGN_IN_REQUIRED';
  end if;
  mail := noam_teacher_access.google_email(actor);
  with changed as (
    update noam_teacher_access.entitlements e
       set cancel_requested_at = coalesce(e.cancel_requested_at, statement_timestamp()),
           user_id = coalesce(e.user_id, actor),
           -- The paid month, without the grace days. If that moment has already
           -- passed (a late charge, inside the grace), the end stays where it is.
           expires_at = case
             when noam_teacher_access.paid_month_end(e.starts_at) > statement_timestamp()
               then least(e.expires_at, noam_teacher_access.paid_month_end(e.starts_at))
             else e.expires_at
           end
     where e.plan = 'monthly'
       and e.status = 'active'
       and e.expires_at > statement_timestamp()
       and (e.user_id = actor or (e.user_id is null and mail is not null and lower(e.email) = mail))
    returning e.expires_at, e.cancel_requested_at, e.cancel_notified_at
  )
  select c.expires_at, c.cancel_requested_at, c.cancel_notified_at into last_row
    from changed c
   order by c.expires_at desc
   limit 1;
  return noam_teacher_access.self_status() || jsonb_build_object(
    'cancelled', last_row.expires_at is not null,
    'cancelledUntil', last_row.expires_at,
    'cancelledAt', last_row.cancel_requested_at,
    'cancelledNotifiedAt', last_row.cancel_notified_at);
end $$;
revoke all on function noam_teacher_access.request_cancel() from public, anon, authenticated, service_role;
grant execute on function noam_teacher_access.request_cancel() to authenticated;

-- Records that the mail service accepted the notice to the owner. The site
-- calls it with the teacher's own session, right after the mail was accepted,
-- and it touches only that teacher's own cancelled rows.
--
-- Why the teacher's session and not a server secret: the mark is bookkeeping
-- for the retry, not a permission. It opens nothing, extends nothing and moves
-- no money. A teacher who called it by hand could only stop the reminder about
-- their own cancellation, which is already recorded in cancel_requested_at. A
-- function keyed by a secret would have to be told whose rows to mark, and
-- that argument is a larger risk than this one. While the mark is empty
-- self_status() reports the cancellation as pendingCancelNotice and the site
-- sends the notice again the next time the teacher opens the subscription
-- page; the mail carries one idempotency key per cancellation, so a repeated
-- send is not a second mail.
create function noam_teacher_access.mark_cancel_notified() returns jsonb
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
  update noam_teacher_access.entitlements e
     set cancel_notified_at = statement_timestamp()
   where e.cancel_requested_at is not null
     and e.cancel_notified_at is null
     and e.status = 'active'
     and e.expires_at > statement_timestamp()
     and (e.user_id = actor or (e.user_id is null and mail is not null and lower(e.email) = mail));
  return noam_teacher_access.self_status();
end $$;
revoke all on function noam_teacher_access.mark_cancel_notified() from public, anon, authenticated, service_role;
grant execute on function noam_teacher_access.mark_cancel_notified() to authenticated;

-- Public RPC wrappers, because the REST API only exposes the public schema.
-- noam_teacher_access_status and noam_teacher_access_bind already call the
-- functions above and need no change.
create function public.noam_teacher_access_cancel() returns jsonb
language sql volatile security invoker set search_path = '' as $$
  select noam_teacher_access.request_cancel()
$$;
revoke all on function public.noam_teacher_access_cancel() from public, anon, authenticated, service_role;
grant execute on function public.noam_teacher_access_cancel() to authenticated;

create function public.noam_teacher_access_cancel_notified() returns jsonb
language sql volatile security invoker set search_path = '' as $$
  select noam_teacher_access.mark_cancel_notified()
$$;
revoke all on function public.noam_teacher_access_cancel_notified() from public, anon, authenticated, service_role;
grant execute on function public.noam_teacher_access_cancel_notified() to authenticated;

commit;
