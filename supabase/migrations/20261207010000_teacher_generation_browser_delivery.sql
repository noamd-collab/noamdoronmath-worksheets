-- Existing entries keep their private Storage delivery. New entries require an
-- explicit browser contract; rolling back the website/worker cannot archive them.
begin;

alter table public.noam_teacher_generation_jobs
  add column delivery_receipt jsonb,
  add column delivery_mode text not null default 'legacy'
    check (delivery_mode in ('legacy','browser-v1'));
alter table public.noam_teacher_generation_jobs alter column delivery_mode drop default;

create function noam_teacher_trial.require_browser_delivery() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if new.delivery_mode is distinct from 'browser-v1' or new.status <> 'queued' or new.phase <> 'queued' or new.delivery_receipt is not null then
    raise exception using errcode='23514', message='BROWSER_DELIVERY_REQUIRED';
  end if;
  if not exists(select 1 from public.noam_teacher_generation_workers
      where id='primary' and updated_at between clock_timestamp()-interval '90 seconds' and clock_timestamp()+interval '10 seconds'
        and capabilities->'browserDeliveryVersion'='1'::jsonb) then
    raise exception using errcode='PT503', message='BROWSER_WORKER_UNAVAILABLE';
  end if;
  return new;
end $$;
revoke all on function noam_teacher_trial.require_browser_delivery() from public,anon,authenticated;
-- Runs after the quota trigger, including its per-actor serialization; any
-- rejection rolls the insertion and its existing quota reservation back together.
create trigger generation_require_browser before insert on public.noam_teacher_generation_jobs
for each row execute function noam_teacher_trial.require_browser_delivery();

-- A RAM-capable worker can drain either generation in one FIFO claim. An older
-- worker, or a host without RAM scratch, may only poll the legacy queue.
create function noam_teacher_trial.claim_delivery(include_browser boolean) returns setof public.noam_teacher_generation_jobs
language plpgsql security invoker set search_path='' as $$
declare target uuid;
begin
  update public.noam_teacher_generation_jobs
    set status='failed',phase='failed',error_code='WORKER_INTERRUPTED',lease_token=null,lease_until=null,updated_at=now()
    where (delivery_mode='legacy' or (include_browser and delivery_mode='browser-v1')) and ((status='running' and lease_until<now())
      or (delivery_mode='browser-v1' and status='queued' and created_at<now()-interval '20 minutes'));
  select id into target from public.noam_teacher_generation_jobs
    where status='queued' and (delivery_mode='legacy' or (include_browser and delivery_mode='browser-v1'))
    order by created_at, id for update skip locked limit 1;
  if target is not null then
    return query update public.noam_teacher_generation_jobs
      set status='running',phase='authoring',lease_token=gen_random_uuid(),lease_until=now()+interval '20 minutes',updated_at=now()
      where id=target returning *;
  end if;
end $$;
revoke all on function noam_teacher_trial.claim_delivery(boolean) from public,anon,authenticated;
grant execute on function noam_teacher_trial.claim_delivery(boolean) to service_role;

create or replace function public.claim_teacher_generation_job() returns setof public.noam_teacher_generation_jobs
language sql security invoker set search_path='' as $$ select * from noam_teacher_trial.claim_delivery(false) $$;
create function public.claim_teacher_generation_job_v2() returns setof public.noam_teacher_generation_jobs
language sql security invoker set search_path='' as $$ select * from noam_teacher_trial.claim_delivery(true) $$;
revoke all on function public.claim_teacher_generation_job_v2() from public,anon,authenticated;
grant execute on function public.claim_teacher_generation_job_v2() to service_role;

-- Whitelist the minimum manifest for two verified in-memory downloads. Do not
-- preserve the worker's optional free text, filenames, checks' notes or inputs.
create function noam_teacher_trial.file_digests(artifacts jsonb) returns jsonb
language plpgsql immutable security invoker set search_path='' as $$
declare files jsonb;
begin
  if jsonb_typeof(artifacts) is distinct from 'array' then return null; end if;
  if jsonb_array_length(artifacts)<>2 then return null; end if;
  select jsonb_agg(jsonb_build_object('kind',f->'kind','sha256',f->'sha256','bytes',f->'bytes') order by f->>'kind')
    into files from jsonb_array_elements(artifacts) f
    where f->>'kind' in ('pdf','docx') and jsonb_typeof(f->'sha256')='string' and f->>'sha256' ~ '^[a-f0-9]{64}$'
      and jsonb_typeof(f->'bytes')='number'
      and case when f->>'bytes' ~ '^[1-9][0-9]{0,7}$' then (f->>'bytes')::integer <= 15728640 else false end
    having count(*)=2 and count(distinct f->>'kind')=2;
  return files;
end $$;
revoke all on function noam_teacher_trial.file_digests(jsonb) from public,anon,authenticated;
grant execute on function noam_teacher_trial.file_digests(jsonb) to service_role;

-- User-scoped acknowledgement is the only allowed client mutation. A retry may
-- confirm the same receipt, never replace it. No browser can author jobs or files.
create function public.noam_teacher_generation_received(p_job_id uuid,p_request_key uuid,p_artifacts jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); receipt jsonb;
begin
  if actor is null or (auth.jwt()->'app_metadata'->>'provider') is distinct from 'google'
      or coalesce(auth.jwt()->>'is_anonymous','false')<>'false' or octet_length(p_artifacts::text)>512 then return false; end if;
  receipt := noam_teacher_trial.file_digests(p_artifacts);
  if receipt is null then return false; end if;
  update public.noam_teacher_generation_jobs
    set delivery_receipt=receipt
    where id=p_job_id and owner_id=actor and request_key=p_request_key and delivery_mode='browser-v1'
      and status='running' and lease_until>clock_timestamp() and (delivery_receipt is null or delivery_receipt=receipt);
  if found then return true; end if;
  -- The first response can be lost just as the worker observes the receipt.
  return exists(select 1 from public.noam_teacher_generation_jobs where id=p_job_id and owner_id=actor and request_key=p_request_key
    and delivery_mode='browser-v1' and status='needs_review' and result->'artifacts'=receipt);
end $$;
revoke all on function public.noam_teacher_generation_received(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.noam_teacher_generation_received(uuid,uuid,jsonb) to authenticated;

create function noam_teacher_trial.browser_manifest(document jsonb) returns jsonb
language plpgsql immutable security invoker set search_path='' as $$
declare files jsonb; checks jsonb;
begin
  if not public.noam_teacher_generation_draft_downloadable(document)
      or jsonb_typeof(document->'checks') is distinct from 'array' then return null; end if;
  if jsonb_array_length(document->'checks') not between 1 and 128 then return null; end if;
  files := noam_teacher_trial.file_digests(document->'artifacts');
  if files is null then return null; end if;
  select jsonb_agg(jsonb_build_object('status',c->'status') order by pos) into checks
    from jsonb_array_elements(document->'checks') with ordinality as entries(c,pos);
  return jsonb_strip_nulls(jsonb_build_object(
    'automatedChecksPassed',document->'automatedChecksPassed',
    'authoringProfile',case when document->>'authoringProfile'='general-skill-source/v1' then 'general-skill-source/v1' end,
    'humanReviewRequired',document->'humanReviewRequired'='true'::jsonb,
    'renderingChecksPassed',document->'renderingChecksPassed'='true'::jsonb,
    'checks',checks,'artifacts',files));
end $$;
revoke all on function noam_teacher_trial.browser_manifest(jsonb) from public,anon,authenticated;
grant execute on function noam_teacher_trial.browser_manifest(jsonb) to service_role;
-- The pure, historical JSON predicate was originally granted only to authenticated.
grant execute on function public.noam_teacher_generation_draft_downloadable(jsonb) to service_role;

create function noam_teacher_trial.finish_browser_delivery() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if new.delivery_mode is distinct from old.delivery_mode then
    raise exception using errcode='23514',message='DELIVERY_MODE_IMMUTABLE';
  end if;
  if old.delivery_mode='legacy' then return new; end if;
  if new.delivery_receipt is not null and new.delivery_receipt is distinct from old.delivery_receipt then
    if new.status<>'running' or new.delivery_receipt is distinct from noam_teacher_trial.file_digests(new.delivery_receipt)
        or old.delivery_receipt is not null then
      raise exception using errcode='23514',message='INVALID_DELIVERY_RECEIPT';
    end if;
  end if;
  if (new.id,new.request_key,new.owner_id,new.request_hash) is distinct from (old.id,old.request_key,old.owner_id,old.request_hash)
      or old.status in ('failed','needs_review') and new is distinct from old then
    raise exception using errcode='23514',message='GENERATION_IMMUTABLE';
  end if;
  if new.status='needs_review' then
    if old.status='needs_review' then return new; end if;
    new.result := noam_teacher_trial.browser_manifest(new.result);
    if new.result is null or old.status<>'running' or old.delivery_receipt is distinct from new.result->'artifacts' then
      new.status := 'failed'; new.phase := 'failed'; new.result := null; new.error_code := 'DRAFT_NOT_AVAILABLE';
    end if;
  end if;
  if new.status in ('failed','needs_review') then
    new.lesson := '{}'::jsonb;
    new.delivery_receipt := null;
    new.lease_token := null;
    new.lease_until := null;
    if new.status='failed' then new.result := null; end if;
  end if;
  return new;
end $$;
revoke all on function noam_teacher_trial.finish_browser_delivery() from public,anon,authenticated;
-- Alphabetically before generation_trial_release so a rejected manifest frees its slot.
create trigger generation_browser_finish before update on public.noam_teacher_generation_jobs
for each row execute function noam_teacher_trial.finish_browser_delivery();

create or replace function noam_teacher_trial.release_failure() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if old.status='failed' then
    raise exception using errcode='23514',message='GENERATION_FAILED_TERMINAL';
  end if;
  if new.delivery_mode='legacy' and new.status='needs_review'
      and not noam_teacher_trial.complete_pair(new.owner_id,new.id,new.result) then
    new.status := 'failed'; new.phase := 'failed'; new.error_code := 'DRAFT_NOT_AVAILABLE';
    new.result := null; new.lease_token := null; new.lease_until := null;
  end if;
  if new.status='failed' then delete from noam_teacher_trial.reservations where job_id=new.id; end if;
  return new;
end $$;

-- Both old and new workers normally use a service credential for private
-- transport. RLS alone does not constrain service-role writes. Only legacy job
-- pairs may be registered in this bucket, even after an accidental worker rollback.
create function noam_teacher_trial.legacy_storage_only() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.noam_teacher_generation_jobs j
    where j.delivery_mode='legacy' and j.owner_id::text=split_part(new.name,'/',1) and j.id::text=split_part(new.name,'/',2)
      and new.name in (j.owner_id::text||'/'||j.id::text||'/sheet.pdf',j.owner_id::text||'/'||j.id::text||'/sheet.docx')) then
    raise exception using errcode='23514', message='LEGACY_STORAGE_ONLY';
  end if;
  return new;
end $$;
revoke all on function noam_teacher_trial.legacy_storage_only() from public,anon,authenticated,service_role;
create trigger noam_generation_legacy_storage before insert or update on storage.objects
for each row when (new.bucket_id='teacher-generation-private') execute function noam_teacher_trial.legacy_storage_only();

-- Realtime uses realtime.topic() during authorization. Scope the restrictive
-- rules to this namespace, so even unrelated permissive policies cannot grant
-- another reader or a browser broadcaster. Service-role private REST broadcast
-- delivers over the socket, without inserting file contents into this table.
create function noam_teacher_trial.own_delivery_topic(channel text) returns boolean
language sql stable security invoker set search_path='' as $$
  select (select auth.jwt()->'app_metadata'->>'provider')='google'
    and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false'
    and channel ~ ('^teacher-delivery:' || (select auth.uid())::text ||
      ':[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$')
$$;
revoke all on function noam_teacher_trial.own_delivery_topic(text) from public,anon,authenticated,service_role;
grant execute on function noam_teacher_trial.own_delivery_topic(text) to authenticated;
create policy generation_delivery_read on realtime.messages for select to authenticated
using (extension='broadcast' and topic=(select realtime.topic()) and (select noam_teacher_trial.own_delivery_topic(realtime.topic())));
create policy generation_delivery_read_boundary on realtime.messages as restrictive for select to authenticated
using ((topic not like 'teacher-delivery:%' and coalesce((select realtime.topic()),'') not like 'teacher-delivery:%')
  or (extension='broadcast' and topic=(select realtime.topic()) and (select noam_teacher_trial.own_delivery_topic(realtime.topic()))));
create policy generation_delivery_anonymous_boundary on realtime.messages as restrictive for select to anon
using (topic not like 'teacher-delivery:%' and coalesce((select realtime.topic()),'') not like 'teacher-delivery:%');
create policy generation_delivery_send_boundary on realtime.messages as restrictive for insert to authenticated,anon
with check (topic not like 'teacher-delivery:%' and coalesce((select realtime.topic()),'') not like 'teacher-delivery:%');

create policy generation_delivery_update_boundary on realtime.messages as restrictive for update to authenticated,anon
using (topic not like 'teacher-delivery:%' and coalesce((select realtime.topic()),'') not like 'teacher-delivery:%')
with check (topic not like 'teacher-delivery:%' and coalesce((select realtime.topic()),'') not like 'teacher-delivery:%');
create policy generation_delivery_delete_boundary on realtime.messages as restrictive for delete to authenticated,anon
using (topic not like 'teacher-delivery:%' and coalesce((select realtime.topic()),'') not like 'teacher-delivery:%');

create or replace function public.noam_teacher_created_worksheets()
returns table (id uuid, lesson jsonb, status text, phase text, result jsonb, created_at timestamptz, formats text[])
language sql stable security invoker set search_path='' as $$
  select j.id,
         pg_catalog.jsonb_build_object('topicId', j.lesson->'topicId', 'lastLesson', j.lesson->'lastLesson'),
         j.status, j.phase,
         pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
           'automatedChecksPassed', j.result->'automatedChecksPassed',
           'authoringProfile', j.result->'authoringProfile',
           'renderingChecksPassed', j.result->'renderingChecksPassed',
           'humanReviewRequired', j.result->'humanReviewRequired',
           'checks', j.result->'checks'
         )),
         j.created_at, files.formats
  from public.noam_teacher_generation_jobs as j
  cross join lateral (
    select pg_catalog.array_agg(f.kind order by f.position) as formats
    from (values ('pdf', 1), ('docx', 2)) as f(kind, position)
    where exists (
      select 1 from storage.objects as o
      where o.bucket_id='teacher-generation-private'
        and o.name=j.owner_id::text || '/' || j.id::text || '/sheet.' || f.kind
    )
    having count(*) > 0
  ) as files
  where j.delivery_mode='legacy' and j.owner_id=(select auth.uid()) and j.status='needs_review'
    and public.noam_teacher_generation_draft_downloadable(j.result)
  order by j.created_at desc, j.id desc
  limit 20;
$$;

commit;
