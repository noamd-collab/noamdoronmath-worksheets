// Synthetic in-memory Postgres only. No remote database, keys, student data or AI calls.
// Tested with @electric-sql/pglite 0.5.16. Set NOAM_PGLITE_MODULE to an installed dist/index.js.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import test from 'node:test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { PGlite } = await import(process.env.NOAM_PGLITE_MODULE ? pathToFileURL(process.env.NOAM_PGLITE_MODULE).href : '@electric-sql/pglite');
const migration = await readFile(path.join(root, 'supabase/migrations/20261112185430_teacher_generation_private_pilot.sql'), 'utf8');
const quotaMigration = await readFile(path.join(root, 'supabase/migrations/20261122040000_teacher_generation_owner_quota.sql'), 'utf8');
const db = new PGlite();
const owner = '80da2957-9492-4a9d-babb-28ba70dedd12';
const other = '33333333-3333-4333-8333-333333333333';
const jobId = '22222222-2222-4222-8222-222222222222';
const bucket = 'teacher-generation-private';
const query = async (sql, values = []) => (await db.query(sql, values)).rows;
async function as(role, claims = {}) {
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify(claims)]);
  await db.exec('set role ' + role);
}
const google = (sub = owner, extra = {}) => ({ sub, app_metadata: { provider: 'google' }, is_anonymous: false, ...extra });
async function denied(sql, values = [], code = '42501') {
  await assert.rejects(db.query(sql, values), error => error.code === code, sql);
}
async function resetJobs() {
  await as('postgres');
  await db.exec('truncate public.noam_teacher_generation_jobs');
}
async function insertJob(extra = {}) {
  const row = { id: jobId, owner_id: owner, request_key: crypto.randomUUID(), request_hash: 'a'.repeat(64), lesson: { version: 1 }, ...extra };
  const keys = Object.keys(row);
  return query(`insert into public.noam_teacher_generation_jobs(${keys.join(',')}) values(${keys.map((_, i) => '$' + (i + 1)).join(',')}) returning *`, Object.values(row));
}
async function oldState() {
  return {
    rows: await query('select * from public.fixture_existing_teacher_materials order by id'),
    policies: await query("select * from pg_policies where tablename='fixture_existing_teacher_materials' order by policyname"),
    constraints: await query("select conname,pg_get_constraintdef(oid) definition from pg_constraint where conrelid='public.fixture_existing_teacher_materials'::regclass order by conname"),
    privileges: await query("select grantee,privilege_type from information_schema.role_table_grants where table_name='fixture_existing_teacher_materials' order by grantee,privilege_type"),
    bucket: await query("select * from storage.buckets where id='existing-public'"),
    storage: await query("select * from storage.objects where bucket_id='existing-public' order by name"),
    storagePolicies: await query("select * from pg_policies where schemaname='storage' and policyname like 'existing_%' order by policyname"),
  };
}

try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema storage;
    create table auth.users(id uuid primary key);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
    grant usage on schema public,auth,storage to anon,authenticated,service_role;
    insert into auth.users values('${owner}'),('${other}');
    create table storage.buckets(id text primary key,name text not null,public boolean not null default false,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text not null references storage.buckets(id),name text not null,unique(bucket_id,name));
    alter table storage.objects enable row level security;
    grant all on storage.objects to anon,authenticated,service_role;
    grant all on storage.buckets to service_role;
    create policy existing_bucket_read on storage.objects for select to anon,authenticated using(bucket_id='existing-public');
    -- Deliberately broad historic rules: new restrictive boundaries must still hold.
    create policy existing_broad_read on storage.objects for select to anon,authenticated using(true);
    create policy existing_broad_insert on storage.objects for insert to anon,authenticated with check(true);
    create policy existing_broad_update on storage.objects for update to anon,authenticated using(true) with check(true);
    create policy existing_broad_delete on storage.objects for delete to anon,authenticated using(true);
    insert into storage.buckets values('existing-public','existing-public',true,100000,array['image/png']);
    insert into storage.objects(bucket_id,name) values('existing-public','keep.png');
    create table public.fixture_existing_teacher_materials(id text primary key,body text not null);
    insert into public.fixture_existing_teacher_materials values('historic','unchanged');
    alter table public.fixture_existing_teacher_materials enable row level security;
    create policy historic_teacher_read on public.fixture_existing_teacher_materials for select to authenticated using(true);
    grant select on public.fixture_existing_teacher_materials to authenticated;
    alter default privileges in schema public grant all on tables to public,anon,authenticated;
  `);
  const before = await oldState();
  await db.exec(migration);
  await db.exec(quotaMigration);

  await test('migration preserves existing teacher rows, policies, constraints, grants and public storage', async () => {
    assert.deepEqual(await oldState(), before);
    const config = (await query('select * from storage.buckets where id=$1', [bucket]))[0];
    assert.equal(config.public, false); assert.equal(config.file_size_limit, 15728640);
    assert.deepEqual(config.allowed_mime_types, ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']);
    const rls = await query("select relname,relrowsecurity from pg_class where relname in ('noam_teacher_generation_jobs','noam_teacher_generation_workers') order by relname");
    assert.equal(rls.length, 2); assert.ok(rls.every(row => row.relrowsecurity));
  });

  await as('service_role');
  await insertJob();
  await db.exec("insert into public.noam_teacher_generation_workers(id,capabilities) values('primary','{\"topics\":[]}')");

  await test('anon cannot query or insert either pilot table', async () => {
    await as('anon');
    for (const table of ['noam_teacher_generation_jobs', 'noam_teacher_generation_workers']) {
      await denied('select * from public.' + table);
      await denied('insert into public.' + table + ' default values');
    }
  });

  await test('other Google user, anonymous auth, email auth and forged user_metadata see no jobs or health', async () => {
    for (const claims of [google(other), google(owner, { is_anonymous: true }),
      { sub: owner, app_metadata: { provider: 'email' }, user_metadata: { provider: 'google' } }, {}]) {
      await as('authenticated', claims);
      assert.deepEqual(await query('select * from public.noam_teacher_generation_jobs'), []);
      assert.deepEqual(await query('select * from public.noam_teacher_generation_workers'), []);
      await denied("insert into public.noam_teacher_generation_jobs(owner_id,request_key,request_hash,lesson) values($1,gen_random_uuid(),repeat('a',64),'{}')", [owner]);
    }
  });

  await test('owner can read but cannot bypass CAPTCHA with Data API insert, edit, delete, health writes or claim', async () => {
    await as('authenticated', google());
    assert.equal((await query('select * from public.noam_teacher_generation_jobs')).length, 1);
    assert.equal((await query('select * from public.noam_teacher_generation_workers')).length, 1);
    for (const sql of [
      "insert into public.noam_teacher_generation_jobs(owner_id,request_key,request_hash,lesson) values('" + owner + "',gen_random_uuid(),repeat('a',64),'{}')",
      "update public.noam_teacher_generation_jobs set status='failed'", 'delete from public.noam_teacher_generation_jobs',
      "update public.noam_teacher_generation_workers set capabilities='{}'", 'select * from public.claim_teacher_generation_job()',
    ]) await denied(sql);
    for (const functionName of ['noam_teacher_generation_quota()', 'noam_teacher_generation_pilot_owner()', 'claim_teacher_generation_job()']) {
      const privilege = await query("select has_function_privilege('authenticated',$1,'EXECUTE') allowed", ['public.' + functionName]);
      assert.equal(privilege[0].allowed, false);
    }
  });

  const quota = async actor => (await query(actor ? 'select public.noam_teacher_generation_quota_status($1) as q'
                                                  : 'select public.noam_teacher_generation_quota_status() as q',
                                      actor ? [actor] : []))[0].q;
  await test('pilot admission remains owner-only; unlimited owner count still requires one active job and unique request keys', async () => {
    await as('service_role');
    const current = (await query('select * from public.noam_teacher_generation_jobs'))[0];
    await assert.rejects(insertJob({ id: crypto.randomUUID(), owner_id: other }), error => error.code === '42501');
    await assert.rejects(insertJob({ id: crypto.randomUUID(), request_key: current.request_key }), error => error.code === '23505');
    await assert.rejects(insertJob({ id: crypto.randomUUID() }), error => error.code === 'PT423');
    await resetJobs(); await as('service_role');
    for (let i = 0; i < 35; i++) await insertJob({ id: crypto.randomUUID(), status: 'needs_review', phase:'needs_review', result:{} });
    assert.equal((await insertJob()).length,1);
    await as('authenticated',google());
    assert.equal((await quota()).dailyLimit,null); assert.equal((await quota()).remainingToday,null);
    await denied('select public.noam_teacher_generation_quota_status($1)', [other]);
    await as('anon');
    await denied('select public.noam_teacher_generation_quota_status()');
    await as('authenticated', google(owner,{is_anonymous:true}));
    await denied('select public.noam_teacher_generation_quota_status()');
  });

  await test('ordinary teacher receives five reservations per Israel day, failed jobs free slots, retries do not consume an extra slot', async () => {
    await resetJobs();
    // In this isolated synthetic database, remove only pilot admission while
    // exercising the independently installed production quota trigger.
    await db.exec('alter table public.noam_teacher_generation_jobs disable trigger generation_pilot_owner');
    try {
      await as('service_role');
      const current = await quota(other);
      assert.equal(current.dailyLimit,5); assert.equal(current.remainingToday,5);
      const start=(await query('select starts_at from public.noam_teacher_generation_day_bounds(statement_timestamp())'))[0].starts_at;
      const completed={owner_id:other,status:'needs_review',phase:'needs_review',result:{}};
      await insertJob({...completed,id:crypto.randomUUID(),created_at:new Date(+new Date(start)-1)});
      assert.equal((await quota(other)).remainingToday,5);
      await insertJob({...completed,id:crypto.randomUUID(),created_at:start});
      await insertJob({owner_id:other,id:crypto.randomUUID(),phase:'failed',status:'failed'});
      for(let i=0;i<3;i++) await insertJob({...completed,id:crypto.randomUUID()});
      assert.equal((await quota(other)).remainingToday,1);
      const id=crypto.randomUUID(),key=crypto.randomUUID();
      await insertJob({owner_id:other,id,request_key:key});
      assert.equal((await quota(other)).remainingToday,0);
      await assert.rejects(insertJob({owner_id:other,id:crypto.randomUUID(),request_key:key}),error=>error.code==='23505');
      await assert.rejects(insertJob({owner_id:other,id:crypto.randomUUID()}),error=>error.code==='PT423');
      await query("update public.noam_teacher_generation_jobs set status='needs_review',phase='needs_review',result='{}' where id=$1",[id]);
      await assert.rejects(insertJob({owner_id:other,id:crypto.randomUUID()}),error=>error.code==='PT429');
      await query("update public.noam_teacher_generation_jobs set status='failed',phase='failed',result=null where id=$1",[id]);
      assert.equal((await quota(other)).remainingToday,1);
      assert.equal((await insertJob({owner_id:other,id:crypto.randomUUID()})).length,1);
      assert.equal((await quota(owner)).dailyLimit,null);
    } finally {
      await as('postgres');
      await db.exec('alter table public.noam_teacher_generation_jobs enable trigger generation_pilot_owner');
    }
  });

  await test('competing insertion requests leave one active job and at most five ordinary reservations', async () => {
    await resetJobs();
    await db.exec('alter table public.noam_teacher_generation_jobs disable trigger generation_pilot_owner');
    try {
      await as('service_role');
      const attempts = async row => Promise.all(Array.from({length:9}, () =>
        insertJob({id:crypto.randomUUID(),...row}).then(()=>'accepted',error=>error.code)));
      const active = await attempts({owner_id:owner});
      assert.equal(active.filter(code=>code==='accepted').length,1);
      assert.equal(active.filter(code=>code==='PT423').length,8);
      const daily = await attempts({owner_id:other,status:'needs_review',phase:'needs_review',result:{}});
      assert.equal(daily.filter(code=>code==='accepted').length,5);
      assert.equal(daily.filter(code=>code==='PT429').length,4);
    } finally {
      await as('postgres');
      await db.exec('alter table public.noam_teacher_generation_jobs enable trigger generation_pilot_owner');
    }
  });

  await test('Jerusalem midnight is used on ordinary, spring and autumn clock-change dates regardless of database timezone', async () => {
    await as('postgres');
    await db.exec("set timezone to 'America/Los_Angeles'");
    for(const [utc, start, reset, hours] of [
      ['2026-03-27T12:00Z','2026-03-26T22:00Z','2026-03-27T21:00Z',23],
      ['2026-10-25T12:00Z','2026-10-24T21:00Z','2026-10-25T22:00Z',25],
      ['2026-11-22T21:59Z','2026-11-21T22:00Z','2026-11-22T22:00Z',24],
      ['2026-11-22T22:00Z','2026-11-22T22:00Z','2026-11-23T22:00Z',24],
    ]) {
      const row=(await query('select * from public.noam_teacher_generation_day_bounds($1)',[utc]))[0];
      assert.equal(+new Date(row.starts_at),Date.parse(start));
      assert.equal(+new Date(row.resets_at),Date.parse(reset));
      assert.equal((new Date(row.resets_at)-new Date(row.starts_at))/3600000,hours);
    }
    await db.exec("set timezone to 'UTC'");
  });

  await test('only service claims one queued job, and expired running work fails without paid retry', async () => {
    await resetJobs(); await as('service_role'); await insertJob();
    const claimed = await query('select * from public.claim_teacher_generation_job()');
    assert.equal(claimed.length, 1); assert.equal(claimed[0].status, 'running'); assert.ok(claimed[0].lease_token);
    assert.deepEqual(await query('select * from public.claim_teacher_generation_job()'), []);
    await db.exec("update public.noam_teacher_generation_jobs set lease_until=now()-interval '1 minute'");
    assert.deepEqual(await query('select * from public.claim_teacher_generation_job()'), []);
    const expired = (await query('select * from public.noam_teacher_generation_jobs'))[0];
    assert.equal(expired.status, 'failed'); assert.equal(expired.error_code, 'WORKER_INTERRUPTED');
    assert.equal(expired.lease_token, null); assert.equal(expired.lease_until, null);
    for (const role of ['anon', 'authenticated']) { await as(role, google()); await denied('select * from public.claim_teacher_generation_job()'); }
    await as('postgres');
    const functions = await query("select proname,prosecdef,proconfig from pg_proc where proname in ('claim_teacher_generation_job','noam_teacher_generation_quota')");
    assert.ok(functions.every(fn => fn.prosecdef === false && fn.proconfig.some(x => x.startsWith('search_path='))));
  });

  await test('private storage exposes only exact checked PDF/Word paths to non-anonymous Google owner', async () => {
    await resetJobs(); await as('service_role');
    await insertJob({ status: 'needs_review', phase: 'needs_review', result: { automatedChecksPassed: true } });
    const paths = [`${owner}/${jobId}/sheet.pdf`, `${owner}/${jobId}/sheet.docx`, `${owner}/${jobId}/source.json`,
      `${owner}/${jobId}/nested/sheet.pdf`, `${other}/${jobId}/sheet.pdf`, `${owner}/33333333-3333-4333-8333-333333333333/sheet.pdf`];
    for (const name of paths) await db.query('insert into storage.objects(bucket_id,name) values($1,$2)', [bucket, name]);
    for (const [role, claims, count] of [['anon', {}, 0], ['authenticated', google(other), 0],
      ['authenticated', google(owner, { is_anonymous: true }), 0], ['authenticated', google(), 2]]) {
      await as(role, claims);
      assert.equal((await query("select name from storage.objects where bucket_id='existing-public'"))[0].name, 'keep.png',
        'new restriction must not require anon access to the private jobs table or hide other buckets');
      const rows = await query('select name from storage.objects where bucket_id=$1 order by name', [bucket]);
      assert.equal(rows.length, count);
      if (count) assert.deepEqual(rows.map(row => row.name).sort(), paths.slice(0, 2).sort());
      await denied('insert into storage.objects(bucket_id,name) values($1,$2)', [bucket, `${owner}/${jobId}/new.pdf`]);
      assert.equal((await query("update storage.objects set name='changed' where bucket_id=$1 returning name", [bucket])).length, 0);
      assert.equal((await query('delete from storage.objects where bucket_id=$1 returning name', [bucket])).length, 0);
    }
    for (const result of [{ automatedChecksPassed: false }, { automatedChecksPassed: 'true' }, { automatedChecksPassed: null }, {}]) {
      await as('service_role'); await db.query('update public.noam_teacher_generation_jobs set result=$1', [result]);
      await as('authenticated', google()); assert.deepEqual(await query('select name from storage.objects where bucket_id=$1', [bucket]), []);
    }
    await as('service_role'); await db.exec("update public.noam_teacher_generation_jobs set status='failed',phase='failed',result=null");
    await as('authenticated', google()); assert.deepEqual(await query('select name from storage.objects where bucket_id=$1', [bucket]), []);
  });

  await test('broad historic writes still work on another bucket but cannot move an object into the private bucket', async () => {
    for (const [role, claims] of [['anon', {}], ['authenticated', google(other)], ['authenticated', google()]]) {
      await as(role, claims);
      await db.query("insert into storage.objects(bucket_id,name) values('existing-public','temporary.png')");
      await denied("update storage.objects set bucket_id=$1 where bucket_id='existing-public' and name='temporary.png'", [bucket]);
      assert.equal((await query("update storage.objects set name='temporary-2.png' where bucket_id='existing-public' and name='temporary.png' returning name")).length, 1);
      assert.equal((await query("delete from storage.objects where bucket_id='existing-public' and name='temporary-2.png' returning name")).length, 1);
    }
  });

  await test('job invariants reject unbounded metadata, invalid hashes and inconsistent completion state', async () => {
    await resetJobs(); await as('service_role');
    for (const extra of [{ request_hash: 'bad' }, { lesson: 'not an object' }, { lesson: { huge: 'x'.repeat(16001) } },
      { status: 'needs_review', result: null }, { result: { automatedChecksPassed: true } },
      { status: 'needs_review', result: { huge: 'x'.repeat(32001) } }, { error_code: 'SQL: confidential' }]) {
      await assert.rejects(insertJob(extra), error => ['23514', '22P02'].includes(error.code));
    }
  });

  await as('postgres');
  await test('all old data remains untouched after the isolation tests', async () => assert.deepEqual(await oldState(), before));
  await resetJobs();
  await db.exec(`
    alter table auth.users add email_confirmed_at timestamptz default now(),
      add raw_app_meta_data jsonb default '{"provider":"google"}', add is_anonymous boolean default false;
    create table auth.identities(user_id uuid references auth.users(id), provider text, provider_id text,
      unique(provider,provider_id));
  `);
  const teacherB = '44444444-4444-4444-8444-444444444444';
  await query('insert into auth.users(id) values($1)',[teacherB]);
  await query("insert into auth.identities values($1,'google','teacher-a'),($2,'google','teacher-b')",[other,teacherB]);
  await db.exec(await readFile(path.join(root,'supabase/migrations/20261116153658_teacher_generation_review_draft_download.sql'),'utf8'));
  await db.exec(await readFile(path.join(root,'supabase/migrations/20261122151819_teacher_generation_public_trial.sql'),'utf8'));
  const window = async () => (await query('select public.noam_teacher_generation_trial_window() as w'))[0].w;
  async function sample(extra={}) {
    const row={id:crypto.randomUUID(),owner_id:other,...extra};
    if(row.status==='needs_review')for(const ext of ['pdf','docx']){
      await query('insert into storage.objects(bucket_id,name) values($1,$2)',[bucket,row.owner_id+'/'+row.id+'/sheet.'+ext]);
    }
    return insertJob(row);
  }
  const finished = {status:'needs_review',phase:'needs_review',result:{automatedChecksPassed:true}};
  const activate = `insert into noam_teacher_trial.campaign(starts_at,ends_at,enabled)
    select t,t+interval '72 hours',true from (select statement_timestamp() as t) s
    on conflict(singleton) do nothing`;
  let retained; let originalWindow;

  await test('campaign installs closed, publicly exposes dates only, owner is unlimited, activation is idempotent', async () => {
    await as('anon');
    assert.deepEqual(await window(),{active:false,startsAt:null,endsAt:null});
    await denied('select * from noam_teacher_trial.campaign');
    await denied('select * from noam_teacher_trial.reservations');
    await as('service_role'); await assert.rejects(sample(),e=>e.code==='PT403');
    const oldCompatibleOwner=await quota(owner); assert.equal(oldCompatibleOwner.mode,'owner');
    assert.equal(oldCompatibleOwner.dailyLimit,null); assert.ok(Number.isFinite(Date.parse(oldCompatibleOwner.resetsAt)));
    await as('postgres'); await db.exec(activate); originalWindow=await window();
    await db.exec(activate); assert.deepEqual(await window(),originalWindow);
    assert.equal(Date.parse(originalWindow.endsAt)-Date.parse(originalWindow.startsAt),72*3600000);
    assert.equal(originalWindow.active,true);
  });

  await test('trial admits a verified Google identity, preserves five-total across sessions/midnight and releases failed slots', async () => {
    await as('service_role');
    await assert.rejects(sample(),e=>e.code==='PT503');
    const caps={trialActorIsolation:1,profile:'general-skill-source/v1',acceptedIntakeVersions:[2,3],curriculumSha256:'57adca1891cbc2ef333709a6adee18045da23035f9e981f091673d2f8547527b'};
    await query("insert into public.noam_teacher_generation_workers(id,updated_at,capabilities) values('primary',now()-interval '91 seconds',$1) on conflict(id) do update set updated_at=excluded.updated_at,capabilities=excluded.capabilities",[caps]);
    await assert.rejects(sample(),e=>e.code==='PT503');
    await query("update public.noam_teacher_generation_workers set updated_at=now()");
    const a=(await sample())[0];
    await assert.rejects(sample({request_key:a.request_key}),e=>e.code==='23505');
    await assert.rejects(sample(),e=>e.code==='PT423');
    await query("update public.noam_teacher_generation_jobs set status='failed', phase='failed' where id=$1",[a.id]);
    assert.equal((await quota(other)).remainingTotal,5);
    await assert.rejects(query("update public.noam_teacher_generation_jobs set status='queued',phase='queued' where id=$1",[a.id]),e=>e.code==='23514');
    for (const parts of [[],['pdf'],['pdf','docx']]) {
      const q=(await sample())[0];
      for(const ext of parts)await query('insert into storage.objects(bucket_id,name) values($1,$2)',[bucket,other+'/'+q.id+'/sheet.'+ext]);
      const result={automatedChecksPassed:parts.length!==2}; // pair with FAIL, or PASS with missing file(s)
      const closed=await query("update public.noam_teacher_generation_jobs set status='needs_review',phase='needs_review',result=$2 where id=$1 returning status,error_code",[q.id,result]);
      assert.deepEqual(closed,[{status:'failed',error_code:'DRAFT_NOT_AVAILABLE'}]);assert.equal((await quota(other)).remainingTotal,5);
    }
    const all=await Promise.allSettled(Array.from({length:9},()=>sample(finished)));
    assert.equal(all.filter(x=>x.status==='fulfilled').length,5);
    assert.equal(all.filter(x=>x.status==='rejected' && x.reason.code==='PT429').length,4);
    retained=all.find(x=>x.status==='fulfilled').value[0];
    await query("update public.noam_teacher_generation_jobs set created_at=created_at-interval '2 days' where owner_id=$1",[other]);
    await as('authenticated',google(other)); assert.equal((await quota()).remainingTotal,0);
    assert.equal((await quota()).mode,'trial');
    await denied('select public.noam_teacher_generation_quota_status($1)',[teacherB]);
    await denied('select noam_teacher_trial.google_subject($1)',[other]);
    await denied('select * from noam_teacher_trial.reservations');
    await as('authenticated',google(teacherB)); assert.equal((await quota()).remainingTotal,5);
    await as('service_role'); assert.equal((await sample({owner_id:teacherB})).length,1);
    await as('authenticated',google(other,{is_anonymous:true})); await denied('select public.noam_teacher_generation_quota_status()');
    await as('authenticated',{sub:other,app_metadata:{provider:'email'}}); await denied('select public.noam_teacher_generation_quota_status()');
    await as('postgres'); await query("update auth.users set email_confirmed_at=null where id=$1",[teacherB]);
    await as('service_role'); assert.equal((await quota(teacherB)).active,false);
  });

  await test('paused/expired teachers retain only their private history and two checked files; Google credit survives cleanup and identity re-link',async()=>{
    await as('postgres'); await db.exec("update noam_teacher_trial.campaign set enabled=false");
    await as('authenticated',google(other)); assert.equal((await quota()).active,false);
    assert.ok((await query('select id from public.noam_teacher_generation_jobs')).every(r=>r.id!==jobId));
    await as('service_role');
    await query('insert into storage.objects(bucket_id,name) values($1,$2)',[bucket,other+'/'+retained.id+'/sheet.json']);
    await as('authenticated',google(other));
    let files=await query('select name from storage.objects where bucket_id=$1',[bucket]);
    assert.deepEqual(files.filter(x=>x.name.includes(retained.id)).map(x=>x.name).sort(),['docx','pdf'].map(ext=>other+'/'+retained.id+'/sheet.'+ext));
    await as('authenticated',google(teacherB));assert.deepEqual(await query('select name from storage.objects where bucket_id=$1',[bucket]),[]);
    await as('authenticated',google(other,{is_anonymous:true}));assert.deepEqual(await query('select name from storage.objects where bucket_id=$1',[bucket]),[]);
    await as('service_role'); await assert.rejects(sample(),e=>e.code==='PT403');
    await as('postgres'); await query("delete from public.noam_teacher_generation_jobs where owner_id=$1",[other]);
    await query("delete from auth.identities where user_id=$1",[teacherB]);
    await query("update auth.identities set user_id=$1 where user_id=$2",[teacherB,other]);
    await query("update auth.users set email_confirmed_at=now() where id=$1",[teacherB]);
    await as('authenticated',google(teacherB));assert.equal((await quota()).remainingTotal,0);
    await as('postgres'); await db.exec("update noam_teacher_trial.campaign set starts_at=statement_timestamp()-interval '72 hours',ends_at=statement_timestamp(),enabled=true");
    assert.equal((await window()).active,false);
    await as('service_role');assert.equal((await quota(owner)).active,true);
    for(let i=0;i<7;i++)assert.equal((await sample({...finished,owner_id:owner})).length,1);
    await as('postgres');assert.deepEqual(await oldState(),before);
  });

  await as('postgres');
  await db.exec('alter table auth.identities add column identity_data jsonb');
  const paidMonthly = '55555555-5555-4555-8555-555555555555';
  const paidYearly = '66666666-6666-4666-8666-666666666666';
  const unpaidUser = '77777777-7777-4777-8777-777777777777';
  for (const [uid, sub, mail] of [
    [paidMonthly, 'google-monthly', 'monthly@example.test'],
    [paidYearly, 'google-yearly', 'yearly@example.test'],
    [unpaidUser, 'google-unpaid', 'unpaid@example.test'],
  ]) {
    await query('insert into auth.users(id) values($1)', [uid]);
    await query("insert into auth.identities(user_id,provider,provider_id,identity_data) values($1,'google',$2,$3)",
      [uid, sub, { email: mail, email_verified: true }]);
  }
  const grantSecret = 'test-secret-0123456789abcdefghijklmnopqrstuvwxyz';
  for (const file of [
    '20261126020000_teacher_entitlements.sql',
    '20261130120000_teacher_entitlements_grow_plans.sql',
    '20261201120000_teacher_entitlements_cancel.sql',
    '20261202020000_teacher_generation_paid_entitlements_daily_cap.sql',
  ]) {
    await db.exec(await readFile(path.join(root, 'supabase/migrations', file), 'utf8'));
  }
  await query('insert into noam_teacher_access.grant_secret(secret) values($1)', [grantSecret]);
  await as('anon');
  await query('select public.noam_teacher_access_grant($1,$2,$3,$4,$5,$6)',
    [grantSecret, 'grow-monthly-1', 'monthly@example.test', 'monthly', 35, 3900]);
  await query('select public.noam_teacher_access_grant($1,$2,$3,$4,$5,$6)',
    [grantSecret, 'grow-yearly-1', 'yearly@example.test', 'yearly', 365, 40000]);

  await test('paid daily cap migration serves authenticated non-owner callers without 42501 and enforces 3-sheet / 6-attempt caps', async () => {
    await as('postgres');
    await db.exec("update noam_teacher_trial.campaign set enabled=false");
    await db.exec("update public.noam_teacher_generation_workers set updated_at=now()");

    // Owner in role authenticated still receives owner mode.
    await as('authenticated', google(owner));
    const ownerQuota = await quota();
    assert.equal(ownerQuota.mode, 'owner');
    assert.equal(ownerQuota.active, true);

    // Non-owner unpaid / trial teacher in role authenticated receives trial mode (not 42501),
    // and still cannot call service-only generation_entitlement(uuid) or read generation_plan_limits.
    await as('authenticated', google(unpaidUser, { email: 'unpaid@example.test' }));
    const unpaidClosed = await quota();
    assert.equal(unpaidClosed.mode, 'trial');
    assert.equal(unpaidClosed.active, false);
    assert.equal(unpaidClosed.totalLimit, 5);
    assert.equal(unpaidClosed.remainingTotal, 5);
    assert.deepEqual(await query('select * from public.noam_teacher_generation_workers'), []);
    await denied('select noam_teacher_access.generation_entitlement($1)', [paidMonthly]);
    await denied('select * from noam_teacher_access.generation_plan_limits');

    // Paid monthly & yearly teachers in role authenticated receive paid mode and can read worker health.
    await as('authenticated', google(paidMonthly, { email: 'monthly@example.test' }));
    await query('select public.noam_teacher_access_bind()');
    const monthlyInitial = await quota();
    assert.equal(monthlyInitial.mode, 'paid');
    assert.equal(monthlyInitial.active, true);
    assert.equal(monthlyInitial.plan, 'monthly');
    assert.equal(monthlyInitial.dailyLimit, 3);
    assert.equal(monthlyInitial.remainingToday, 3);
    assert.equal(monthlyInitial.dailyAttemptLimit, 6);
    assert.equal(monthlyInitial.remainingAttemptsToday, 6);
    assert.equal((await query('select * from public.noam_teacher_generation_workers')).length, 1);

    await as('authenticated', google(paidYearly, { email: 'yearly@example.test' }));
    const yearlyInitial = await quota();
    assert.equal(yearlyInitial.mode, 'paid');
    assert.equal(yearlyInitial.active, true);
    assert.equal(yearlyInitial.plan, 'yearly');
    assert.equal(yearlyInitial.dailyLimit, 3);
    assert.equal(yearlyInitial.dailyAttemptLimit, 6);

    // Trigger enforces 3 delivered/active sheets and 6 total attempts per day; failed attempts do not consume sheets.
    await as('service_role');
    for (let i = 0; i < 3; i++) {
      await sample({ owner_id: paidMonthly, status: 'failed', phase: 'failed' });
    }
    await as('authenticated', google(paidMonthly, { email: 'monthly@example.test' }));
    const afterThreeFailed = await quota();
    assert.equal(afterThreeFailed.remainingToday, 3);
    assert.equal(afterThreeFailed.remainingAttemptsToday, 3);

    await as('service_role');
    for (let i = 0; i < 3; i++) {
      await sample({ ...finished, owner_id: paidMonthly });
    }
    await assert.rejects(
      sample({ ...finished, owner_id: paidMonthly }),
      e => e.code === 'PT429' && e.message === 'DAILY_GENERATION_LIMIT',
    );
    await as('authenticated', google(paidMonthly, { email: 'monthly@example.test' }));
    const exhausted = await quota();
    assert.equal(exhausted.remainingToday, 0);
    assert.equal(exhausted.remainingAttemptsToday, 0);

    // On paidYearly: 6 failed attempts hit DAILY_ATTEMPT_LIMIT even with 0 delivered sheets.
    await as('service_role');
    for (let i = 0; i < 6; i++) {
      await sample({ owner_id: paidYearly, status: 'failed', phase: 'failed' });
    }
    await assert.rejects(
      sample({ ...finished, owner_id: paidYearly }),
      e => e.code === 'PT429' && e.message === 'DAILY_ATTEMPT_LIMIT',
    );
  });

  // The weekly cap (Noam, 2 Dec 2026: 10 sheets a week) is applied on top of the
  // daily caps above. The answers taken here, before it, must not change.
  const weeklyKeys = ['weeklyLimit', 'remainingThisWeek', 'weekResetsAt'];
  const withoutWeek = answer => Object.fromEntries(Object.entries(answer).filter(([key]) => !weeklyKeys.includes(key)));
  const beforeWeekly = {};
  for (const [name, uid, mail] of [['owner', owner], ['unpaid', unpaidUser, 'unpaid@example.test'],
    ['monthly', paidMonthly, 'monthly@example.test'], ['yearly', paidYearly, 'yearly@example.test']]) {
    await as('authenticated', google(uid, mail ? { email: mail } : {}));
    beforeWeekly[name] = await quota();
  }
  await as('postgres');
  await db.exec(await readFile(path.join(root, 'supabase/migrations/20261202210000_teacher_generation_paid_weekly_cap.sql'), 'utf8'));
  const israel = text => `'${text}+02'::timestamptz`; // November 2026 is winter time in Israel
  const weekOf = async instant => (await query(`select starts_at, resets_at from public.noam_teacher_generation_week_bounds(${instant})`))[0];

  await test('weekly cap migration keeps every earlier answer and grant, and adds the week only to the paid answer', async () => {
    await as('postgres');
    assert.deepEqual(await query('select plan, daily_limit, daily_attempt_limit, weekly_limit from noam_teacher_access.generation_plan_limits order by plan'),
      [{ plan: 'monthly', daily_limit: 3, daily_attempt_limit: 6, weekly_limit: 10 }, { plan: 'yearly', daily_limit: 3, daily_attempt_limit: 6, weekly_limit: 10 }]);
    for (const value of [0, 2, 351, null]) {
      await assert.rejects(query("update noam_teacher_access.generation_plan_limits set weekly_limit=$1 where plan='monthly'", [value]),
        e => e.code === '23514' || e.code === '23502', String(value));
    }
    for (const [name, uid, mail] of [['owner', owner], ['unpaid', unpaidUser, 'unpaid@example.test'],
      ['monthly', paidMonthly, 'monthly@example.test'], ['yearly', paidYearly, 'yearly@example.test']]) {
      await as('authenticated', google(uid, mail ? { email: mail } : {}));
      const now = await quota();
      assert.deepEqual(withoutWeek(now), beforeWeekly[name], name);
      assert.equal(weeklyKeys.some(key => key in now), name === 'monthly' || name === 'yearly', name);
    }
    // Earlier in this run the monthly teacher got 3 sheets today and the yearly teacher only failures.
    await as('authenticated', google(paidMonthly, { email: 'monthly@example.test' }));
    const monthly = await quota();
    assert.equal(monthly.weeklyLimit, 10); assert.equal(monthly.remainingThisWeek, 7); assert.equal(monthly.remainingToday, 0);
    await as('authenticated', google(paidYearly, { email: 'yearly@example.test' }));
    const yearly = await quota();
    assert.equal(yearly.remainingThisWeek, 10); assert.equal(yearly.remainingToday, 3); assert.equal(yearly.remainingAttemptsToday, 0);
    // The service role reads the same answer for an account it names.
    await as('service_role');
    assert.deepEqual(await quota(paidMonthly), monthly);
    const thisWeek = await weekOf('statement_timestamp()');
    assert.equal(Date.parse(monthly.weekResetsAt), new Date(thisWeek.resets_at).getTime());
    // Grants: nothing new for a signed-out visitor, and the plan table and the lookup stay closed to teachers.
    await as('anon'); await denied("select * from public.noam_teacher_generation_week_bounds(now())");
    await as('authenticated', google(paidMonthly, { email: 'monthly@example.test' }));
    await denied('select noam_teacher_access.generation_entitlement($1)', [paidMonthly]);
    await denied('select * from noam_teacher_access.generation_plan_limits');
    assert.equal('lockKey' in (await query('select noam_teacher_access.self_generation_entitlement() as e'))[0].e, false);
    assert.equal((await query('select noam_teacher_access.self_generation_entitlement() as e'))[0].e.weeklyLimit, 10);
  });

  await test('a week is Sunday to Sunday in Israel, also across both clock changes and whatever the database timezone', async () => {
    await as('service_role');
    for (const zone of ['UTC', 'America/New_York', 'Asia/Jerusalem']) {
      await db.exec(`set time zone '${zone}'`);
      const iso = row => [new Date(row.starts_at).toISOString(), new Date(row.resets_at).toISOString()];
      // Wednesday 2 Dec 2026, the first and the last second of that week.
      for (const instant of ["'2026-12-02 12:00+02'", "'2026-11-29 00:00:00+02'", "'2026-12-05 23:59:59+02'"]) {
        assert.deepEqual(iso(await weekOf(instant + '::timestamptz')), ['2026-11-28T22:00:00.000Z', '2026-12-05T22:00:00.000Z'], instant + ' ' + zone);
      }
      assert.deepEqual(iso(await weekOf("'2026-12-06 00:00:00+02'::timestamptz")), ['2026-12-05T22:00:00.000Z', '2026-12-12T22:00:00.000Z']);
      // Clocks go forward on Friday 27 Mar 2026 (a 167-hour week) and back on Sunday 25 Oct 2026 (169 hours).
      assert.deepEqual(iso(await weekOf("'2026-03-27 12:00+03'::timestamptz")), ['2026-03-21T22:00:00.000Z', '2026-03-28T21:00:00.000Z']);
      assert.deepEqual(iso(await weekOf("'2026-10-25 01:30+03'::timestamptz")), ['2026-10-24T21:00:00.000Z', '2026-10-31T22:00:00.000Z']);
      assert.deepEqual(iso(await weekOf("'2026-10-25 12:00+02'::timestamptz")), ['2026-10-24T21:00:00.000Z', '2026-10-31T22:00:00.000Z']);
    }
    await db.exec("set time zone 'UTC'");
    assert.deepEqual(await query('select * from public.noam_teacher_generation_week_bounds(null)'), []);
  });

  await test('the insert trigger refuses the 11th sheet of an Israeli week, keeps the daily caps, and never counts a failure', async () => {
    await resetJobs();
    await as('postgres'); await db.exec("update public.noam_teacher_generation_workers set updated_at=now()");
    await as('service_role');
    const at = (day, clock = '10:00:00') => ({ created_at: `2026-11-${String(day).padStart(2, '0')} ${clock}+02` });
    const sheet = (day, clock) => sample({ ...finished, owner_id: paidMonthly, ...at(day, clock) });
    const refused = message => e => e.code === 'PT429' && e.message === message;
    // Sunday 1 Nov to Tuesday 3 Nov: three sheets a day, and the daily cap still stops the fourth.
    for (const day of [1, 2, 3]) {
      for (let i = 0; i < 3; i++) assert.equal((await sheet(day)).length, 1);
      await assert.rejects(sheet(day), refused('DAILY_GENERATION_LIMIT'));
    }
    // Wednesday: the 10th sheet is accepted, the 11th is refused for the week although the day has room.
    assert.equal((await sheet(4)).length, 1);
    await assert.rejects(sheet(4), refused('WEEKLY_GENERATION_LIMIT'));
    // A failure is still recorded and never takes one of the ten.
    assert.equal((await sample({ owner_id: paidMonthly, status: 'failed', phase: 'failed', ...at(4) })).length, 1);
    for (const [day, clock] of [[5], [6], [7, '23:59:59']]) await assert.rejects(sheet(day, clock), refused('WEEKLY_GENERATION_LIMIT'));
    // The week before and the week after are counted on their own.
    assert.equal((await sample({ ...finished, owner_id: paidMonthly, created_at: '2026-10-31 23:59:59+02' })).length, 1);
    assert.equal((await sheet(8, '00:00:00')).length, 1);
    // Another subscriber is not affected by this one's week.
    assert.equal((await sample({ ...finished, owner_id: paidYearly, ...at(4) })).length, 1);
    // A sheet still in the making blocks the next request; if it fails, its place in the week comes back.
    await resetJobs(); await as('service_role');
    for (const day of [1, 2, 3]) for (let i = 0; i < 3; i++) await sheet(day);
    const queued = (await sample({ owner_id: paidMonthly, ...at(4) }))[0];
    assert.equal(queued.status, 'queued');
    await assert.rejects(sheet(5), e => e.code === 'PT423');
    await query("update public.noam_teacher_generation_jobs set status='failed', phase='failed' where id=$1", [queued.id]);
    assert.equal((await sheet(5)).length, 1);
    await assert.rejects(sheet(6), refused('WEEKLY_GENERATION_LIMIT'));
    // Five requests for the last place in a week: exactly one gets it. This engine has one
    // connection, so they run one after another and the advisory locks are not put to the test here.
    await resetJobs(); await as('service_role');
    for (const day of [1, 2, 3]) for (let i = 0; i < 3; i++) await sheet(day);
    const race = await Promise.allSettled(Array.from({ length: 5 }, () => sheet(4)));
    assert.equal(race.filter(x => x.status === 'fulfilled').length, 1);
    assert.equal(race.filter(x => x.status === 'rejected' && x.reason.code === 'PT429' && x.reason.message === 'WEEKLY_GENERATION_LIMIT').length, 4);
    // The owner has no weekly cap, and an unpaid teacher is still refused as before.
    for (let i = 0; i < 12; i++) assert.equal((await sample({ ...finished, owner_id: owner, ...at(4) })).length, 1);
    await assert.rejects(sample({ owner_id: unpaidUser, ...at(4) }), e => e.code === 'PT403' && e.message === 'TRIAL_CLOSED');
  });

  await test('the quota answer counts the current Israeli week, and what is left today never exceeds what is left this week', async () => {
    await resetJobs();
    await as('postgres'); await db.exec("update public.noam_teacher_generation_workers set updated_at=now()");
    const calendar = (await query(`select w.starts_at, w.resets_at, d.resets_at as midnight,
      ((statement_timestamp() at time zone 'Asia/Jerusalem')::date - (w.starts_at at time zone 'Asia/Jerusalem')::date) as today
      from public.noam_teacher_generation_week_bounds(statement_timestamp()) w, public.noam_teacher_generation_day_bounds(statement_timestamp()) d`))[0];
    const otherDays = [0, 1, 2, 3, 4, 5, 6].filter(day => day !== Number(calendar.today)).slice(0, 3);
    const read = async () => { await as('authenticated', google(paidMonthly, { email: 'monthly@example.test' })); const q = await quota(); await as('service_role'); return q; };
    const fresh = await read();
    assert.deepEqual([fresh.weeklyLimit, fresh.remainingThisWeek, fresh.remainingToday, fresh.remainingAttemptsToday], [10, 10, 3, 6]);
    assert.equal(Date.parse(fresh.weekResetsAt), new Date(calendar.resets_at).getTime());
    assert.equal(Date.parse(fresh.resetsAt), new Date(calendar.midnight).getTime());
    // Nine sheets on three other days of this week (past or still to come: the count is by date).
    for (const day of otherDays) for (let i = 0; i < 3; i++) {
      await query('select 1'); // keep each insert its own statement
      const noon = (await query("select ($1::timestamptz + make_interval(days => $2::int, hours => 12)) as t", [calendar.starts_at, day]))[0].t;
      assert.equal((await sample({ ...finished, owner_id: paidMonthly, created_at: noon })).length, 1);
    }
    const nine = await read();
    assert.deepEqual([nine.remainingThisWeek, nine.remainingToday, nine.remainingAttemptsToday, nine.dailyLimit], [1, 1, 6, 3]);
    // A failure today uses an attempt and nothing else.
    await sample({ owner_id: paidMonthly, status: 'failed', phase: 'failed' });
    const failed = await read();
    assert.deepEqual([failed.remainingThisWeek, failed.remainingToday, failed.remainingAttemptsToday], [1, 1, 5]);
    // The tenth sheet, today. After it nothing is left, today or this week, and the next one is refused for the week.
    assert.equal((await sample({ ...finished, owner_id: paidMonthly })).length, 1);
    const used = await read();
    assert.deepEqual([used.remainingThisWeek, used.remainingToday, used.weeklyLimit], [0, 0, 10]);
    await assert.rejects(sample({ ...finished, owner_id: paidMonthly }), e => e.code === 'PT429' && e.message === 'WEEKLY_GENERATION_LIMIT');
    // A week that is already over the cap (the migration applied mid-week, or a limit lowered later):
    // nothing is left, the answer stays well-formed, and the next sheet is refused for the week.
    await as('postgres'); await query("update noam_teacher_access.generation_plan_limits set weekly_limit=5");
    const over = await read();
    assert.deepEqual([over.weeklyLimit, over.remainingThisWeek, over.remainingToday], [5, 0, 0]);
    await assert.rejects(sample({ ...finished, owner_id: paidMonthly }), e => e.code === 'PT429' && e.message === 'WEEKLY_GENERATION_LIMIT');
    await as('postgres'); await query("update noam_teacher_access.generation_plan_limits set weekly_limit=10");
    // Last week's sheets do not count in this week.
    await as('postgres');
    await query("update public.noam_teacher_generation_jobs set created_at = created_at - interval '7 days' where owner_id=$1", [paidMonthly]);
    const next = await read();
    assert.deepEqual([next.remainingThisWeek, next.remainingToday], [10, 3]);
    // The other subscriber, the owner and an unpaid teacher were never touched by this.
    await as('authenticated', google(paidYearly, { email: 'yearly@example.test' }));
    assert.deepEqual([(await quota()).remainingThisWeek, (await quota()).remainingToday], [10, 3]);
    await as('authenticated', google(owner)); assert.equal((await quota()).mode, 'owner'); assert.equal('weeklyLimit' in (await quota()), false);
    await as('authenticated', google(unpaidUser, { email: 'unpaid@example.test' })); assert.equal((await quota()).mode, 'trial');
  });

} finally { await db.close(); }
