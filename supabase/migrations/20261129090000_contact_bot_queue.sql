-- Private, short-lived handoff between the website and its local responder.
-- Provision only the SHA-256 of a dedicated random 64-hex-character server key
-- into noam_contact_bot.settings.key_hash. No public role can read the table.
begin;

create schema noam_contact_bot;
revoke all on schema noam_contact_bot from public, anon, authenticated;

create table noam_contact_bot.settings (
  singleton boolean primary key default true check (singleton),
  key_hash bytea not null check (octet_length(key_hash) = 32)
);
create table noam_contact_bot.tickets (
  ticket_id uuid primary key,
  read_hash text not null check (read_hash ~ '^[0-9a-f]{64}$'),
  visitor_hash text not null check (visitor_hash ~ '^[0-9a-f]{64}$'),
  message text not null check (length(message) between 1 and 2000),
  created_at timestamptz not null,
  expires_at timestamptz not null,
  allow_owner_handoff boolean not null default false,
  owner_handoff_reserved boolean not null default false,
  claim_hash bytea,
  lease_until timestamptz,
  answer text check (length(answer) between 1 and 2400)
);
create index on noam_contact_bot.tickets (expires_at);
create index on noam_contact_bot.tickets (created_at);
create index on noam_contact_bot.tickets (visitor_hash, created_at);
revoke all on all tables in schema noam_contact_bot from public, anon, authenticated;
alter table noam_contact_bot.settings enable row level security;
alter table noam_contact_bot.tickets enable row level security;

create function noam_contact_bot.purge_expired() returns void
language sql security definer set search_path = '' as $$
  delete from noam_contact_bot.tickets where expires_at <= statement_timestamp();
$$;
revoke all on function noam_contact_bot.purge_expired() from public, anon, authenticated;

create function public.contact_bot_queue(p_key text, p_action text, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_time timestamptz := statement_timestamp();
  v_id uuid;
  v_read text := p_data->>'readHash';
  v_visitor text := p_data->>'visitorHash';
  v_message text := p_data->>'message';
  v_answer text := p_data->>'answer';
  v_token text := p_data->>'claimToken';
  v_consent boolean := coalesce(p_data->'allowOwnerHandoff' = 'true'::jsonb, false);
  v_row noam_contact_bot.tickets%rowtype;
begin
  if p_key is null or p_key !~ '^[0-9a-f]{64}$' or not exists (
    select 1 from noam_contact_bot.settings
    where singleton and key_hash = sha256(convert_to(p_key, 'UTF8'))
  ) then
    return jsonb_build_object('error', 'unauthorized');
  end if;
  if jsonb_typeof(p_data) is distinct from 'object' then
    return jsonb_build_object('error', 'invalid');
  end if;
  if p_action in ('enqueue', 'read', 'complete', 'reserveHandoff') then
    if coalesce(p_data->>'ticketId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      return jsonb_build_object('error', 'invalid');
    end if;
    v_id := (p_data->>'ticketId')::uuid;
  end if;
  if p_action in ('enqueue', 'read') and coalesce(v_read, '') !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('error', 'invalid');
  end if;
  -- Valid tokens cannot access expired tickets even between cleanup runs.
  perform noam_contact_bot.purge_expired();
  case p_action
    when 'ready' then
      return jsonb_build_object('ok', true);
    when 'enqueue' then
      if coalesce(v_visitor, '') !~ '^[0-9a-f]{64}$'
         or jsonb_typeof(p_data->'message') is distinct from 'string'
         or btrim(v_message) = '' or length(v_message) > 2000 then
        return jsonb_build_object('error', 'invalid');
      end if;
      -- Serialize quota checks and inserts so concurrent web requests share
      -- one durable global ceiling. Claims and reads do not take this lock.
      perform pg_advisory_xact_lock(79534, 2911);
      select * into v_row from noam_contact_bot.tickets where ticket_id = v_id;
      if found then
        if (v_row.read_hash,v_row.visitor_hash,v_row.message,v_row.allow_owner_handoff) = (v_read,v_visitor,v_message,v_consent) then
          return jsonb_build_object('ok', true);
        end if;
        return jsonb_build_object('error', 'conflict');
      end if;
      if (select count(*) from noam_contact_bot.tickets where visitor_hash = v_visitor
          and created_at >= v_time - interval '10 minutes') >= 5
         or (select count(*) from noam_contact_bot.tickets
          where created_at >= v_time - interval '5 minutes') >= 40 then
        return jsonb_build_object('error', 'rate_limited');
      end if;
      insert into noam_contact_bot.tickets
        (ticket_id,read_hash,visitor_hash,message,created_at,expires_at,allow_owner_handoff)
      values (v_id,v_read,v_visitor,v_message,v_time,v_time + interval '15 minutes',v_consent);
      return jsonb_build_object('ok', true);
    when 'read' then
      select answer into v_answer from noam_contact_bot.tickets
      where ticket_id = v_id and read_hash = v_read and expires_at > v_time;
      if not found then return jsonb_build_object('error', 'missing'); end if;
      if v_answer is null then return jsonb_build_object('status', 'pending'); end if;
      return jsonb_build_object('status','done','answer',v_answer);
    when 'claim' then
      select * into v_row from noam_contact_bot.tickets
      where answer is null and expires_at > v_time and (lease_until is null or lease_until <= v_time)
      order by created_at, ticket_id limit 1 for update skip locked;
      if not found then return null; end if;
      v_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
      update noam_contact_bot.tickets
      set claim_hash = sha256(convert_to(v_token,'UTF8')), lease_until = least(v_time + interval '90 seconds', expires_at)
      where ticket_id = v_row.ticket_id;
      return jsonb_build_object('ticketId',v_row.ticket_id,'claimToken',v_token,'message',v_row.message,
        'allowOwnerHandoff',v_row.allow_owner_handoff,'ownerHandoffReserved',v_row.owner_handoff_reserved);
    when 'reserveHandoff' then
      select * into v_row from noam_contact_bot.tickets
      where ticket_id = v_id and allow_owner_handoff and answer is null
        and lease_until > v_time and expires_at > v_time
        and claim_hash = sha256(convert_to(v_token,'UTF8')) for update;
      if not found then return jsonb_build_object('error','stale'); end if;
      if v_row.owner_handoff_reserved then return jsonb_build_object('ok',true,'reserved',false); end if;
      update noam_contact_bot.tickets set owner_handoff_reserved = true where ticket_id = v_id;
      return jsonb_build_object('ok',true,'reserved',true);
    when 'complete' then
      if coalesce(v_token, '') !~ '^[0-9a-f]{64}$'
         or jsonb_typeof(p_data->'answer') is distinct from 'string'
         or btrim(v_answer) = '' or length(v_answer) > 2400 then
        return jsonb_build_object('error', 'invalid');
      end if;
      select * into v_row from noam_contact_bot.tickets where ticket_id = v_id
        and claim_hash = sha256(convert_to(v_token,'UTF8')) and expires_at > v_time for update;
      if not found then return jsonb_build_object('error', 'stale'); end if;
      if v_row.answer is not null then
        if v_row.answer = v_answer then return jsonb_build_object('ok', true); end if;
        return jsonb_build_object('error', 'stale');
      end if;
      if v_row.lease_until <= v_time then return jsonb_build_object('error','stale'); end if;
      update noam_contact_bot.tickets set answer = v_answer where ticket_id = v_id;
      return jsonb_build_object('ok', true);
    else
      return jsonb_build_object('error', 'invalid');
  end case;
end;
$$;
revoke all on function public.contact_bot_queue(text,text,jsonb) from public, anon, authenticated;
grant execute on function public.contact_bot_queue(text,text,jsonb) to anon;

-- Expiry is always enforced on reads/claims. With pg_cron installed, expired
-- rows are removed on its next minute tick, even while the local worker sleeps.
-- Without pg_cron, physical removal waits for the next authorized RPC call.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('noam-contact-bot-expiry', '* * * * *', 'select noam_contact_bot.purge_expired()');
  end if;
end;
$$;
commit;
