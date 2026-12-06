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

  await as('postgres');
  // Supabase Realtime probes RLS with the authenticated role, JWT, channel topic
  // and one ephemeral row per extension. Include broad pre-existing policies.
  await db.exec(`
    create schema realtime;
    grant usage on schema realtime to anon, authenticated, service_role;
    create table realtime.messages(topic text,extension text);
    alter table realtime.messages enable row level security;
    grant all on realtime.messages to anon, authenticated, service_role;
    create function realtime.topic() returns text language sql stable as $$ select current_setting('realtime.topic',true) $$;
    create policy existing_open_realtime_policy on realtime.messages for all to anon,authenticated using(true) with check(true);
  `);
  await db.exec(await readFile(path.join(root,'supabase/migrations/20261122050000_teacher_generation_created_worksheets.sql'),'utf8'));
  await resetJobs();
  await as('service_role');
  const legacy = (await sample({owner_id:owner, created_at:new Date(Date.now()-600000)}))[0];
  const olderPaid = (await sample({owner_id:paidMonthly, created_at:new Date(Date.now()-300000)}))[0];
  const migrated = await readFile(path.join(root,'supabase/migrations/20261207010000_teacher_generation_browser_delivery.sql'),'utf8');
  await as('postgres');
  await db.exec(migrated);
  const claim = async (version='') => query('select * from public.claim_teacher_generation_job'+version+'()');
  const browserJob = async (actor=owner) => (await sample({
    owner_id:actor,delivery_mode:'browser-v1',lesson:{lastLesson:'private local fixture'}
  }))[0];
  const result = {automatedChecksPassed:false,humanReviewRequired:true,renderingChecksPassed:true,
    authoringProfile:'general-skill-source/v1',checks:[{name:'example',status:'REVIEW',note:'sensitive'}],teacherNotes:['sensitive'],
    artifacts:['pdf','docx'].map(kind=>({kind,sha256:'a'.repeat(64),bytes:1024,path:'sensitive'}))};
  const finish = async (id, manifest) => (await query(`update public.noam_teacher_generation_jobs
      set status='needs_review',phase='needs_review',result=$2 where id=$1 returning *`,[id,manifest]))[0];

  const acknowledge = async (id,key,files) => (await query(
    'select public.noam_teacher_generation_received($1,$2,$3::jsonb) as accepted',[id,key,JSON.stringify(files)]
  ))[0].accepted;
  const verifiedDigests = result.artifacts.map(({kind,sha256,bytes})=>({kind,sha256,bytes}));

  await test('mixed-version workers, stale clients and direct Storage writes cannot archive new worksheets',async()=>{
    await as('service_role');
    const [oldJob] = await claim();
    assert.equal(oldJob.id,legacy.id);
    assert.equal(oldJob.delivery_mode,'legacy');
    await query('insert into storage.objects(bucket_id,name) values($1,$2)',[bucket,owner+'/'+legacy.id+'/sheet.pdf']);
    await finish(legacy.id,{automatedChecksPassed:true});
    await assert.rejects(sample({owner_id:owner}),e=>e.message==='BROWSER_DELIVERY_REQUIRED');
    await assert.rejects(sample({owner_id:owner,delivery_mode:'legacy'}),e=>e.message==='BROWSER_DELIVERY_REQUIRED');
    await assert.rejects(browserJob(),e=>e.code==='PT503');
    await query(`update public.noam_teacher_generation_workers
      set updated_at=now(),capabilities=capabilities||'{"browserDeliveryVersion":1}'`);
    await query("update public.noam_teacher_generation_workers set updated_at=now()-interval '91 seconds'");
    await assert.rejects(browserJob(),e=>e.message==='BROWSER_WORKER_UNAVAILABLE');
    await query("update public.noam_teacher_generation_workers set updated_at=now()");
    const current = await browserJob();
    await assert.rejects(query("update public.noam_teacher_generation_jobs set delivery_mode='legacy' where id=$1",[current.id]),e=>e.code==='23514');
    await assert.rejects(sample({owner_id:owner,delivery_mode:'browser-v1',request_key:current.request_key}),e=>e.code==='23505');
    await assert.rejects(browserJob(),e=>e.code==='PT423');
    // One mixed claim returns the older pending legacy job first. The old RPC
    // still cannot take the browser job alongside it.
    const [firstMixed] = await claim('_v2');
    assert.equal(firstMixed.id,olderPaid.id);
    assert.equal(firstMixed.delivery_mode,'legacy');
    await query("update public.noam_teacher_generation_jobs set status='failed',phase='failed' where id=$1",[firstMixed.id]);
    assert.deepEqual(await claim(),[]);
    const [secondMixed] = await claim('_v2');
    assert.equal(secondMixed.id,current.id);
    assert.equal(secondMixed.delivery_mode,'browser-v1');
    for(const kind of ['pdf','docx'])
      await assert.rejects(query('insert into storage.objects(bucket_id,name) values($1,$2)',[bucket,owner+'/'+current.id+'/sheet.'+kind]),e=>e.message==='LEGACY_STORAGE_ONLY');
    await as('authenticated',google(other));
    assert.equal(await acknowledge(current.id,current.request_key,verifiedDigests),false);
    await as('anon');
    await denied('select public.noam_teacher_generation_received($1,$2,$3)',[current.id,current.request_key,JSON.stringify(verifiedDigests)]);
    await as('authenticated',google(owner));
    assert.equal(await acknowledge(current.id,crypto.randomUUID(),verifiedDigests),false);
    assert.equal(await acknowledge(current.id,current.request_key,[verifiedDigests[0]]),false);
    assert.equal(await acknowledge(current.id,current.request_key,verifiedDigests),true);
    assert.equal(await acknowledge(current.id,current.request_key,verifiedDigests.slice().reverse()),true);
    assert.equal(await acknowledge(current.id,current.request_key,verifiedDigests.map(f=>({...f,bytes:111}))),false);
    await as('service_role');
    const done = await finish(current.id,result);
    assert.equal(done.delivery_receipt,null);
    assert.equal(done.status,'needs_review');
    assert.equal(done.result.artifacts.length,2);
    assert.deepEqual(done.lesson,{});
    assert.deepEqual(done.result.checks,[{status:'REVIEW'}]);
    assert.equal(done.result.humanReviewRequired,true);
    assert.ok(!JSON.stringify(done).includes('sensitive'));
    await assert.rejects(query('update public.noam_teacher_generation_jobs set lesson=$2 where id=$1',[current.id,{title:'sensitive'}]),e=>e.code==='23514');
    await as('authenticated',google(owner));
    assert.equal(await acknowledge(current.id,current.request_key,verifiedDigests),true);
    assert.deepEqual((await query('select * from public.noam_teacher_created_worksheets()')).map(j=>j.id),[legacy.id]);
    await denied('select * from public.claim_teacher_generation_job_v2()');
  });

  await test('trial reservation is retained only for a valid delivered manifest, failures release it and scrub inputs',async()=>{
    await as('postgres');
    await db.exec(`delete from noam_teacher_trial.reservations;
      update noam_teacher_trial.campaign set enabled=true,starts_at=now()-interval '1 hour',ends_at=now()+interval '71 hours';
      update public.noam_teacher_generation_workers set updated_at=now();`);
    await as('service_role');
    for (const broken of [
      {...result,artifacts:[result.artifacts[0],result.artifacts[0]]},
      {...result,artifacts:[result.artifacts[0],{...result.artifacts[1],bytes:'1234'}]},
      {...result,artifacts:[result.artifacts[0],{...result.artifacts[1],sha256:'not-valid'}]},
      {...result,checks:[{status:'FAIL'}]},
    ]) {
      const current = await browserJob(unpaidUser);
      assert.equal((await claim('_v2'))[0].id,current.id);
      await as('authenticated',google(unpaidUser));
      assert.equal(await acknowledge(current.id,current.request_key,verifiedDigests),true);
      await as('service_role');
      const row = await finish(current.id,broken);
      assert.equal(row.status,'failed');
      assert.deepEqual(row.lesson,{});
      assert.equal(row.result,null);
      assert.deepEqual(await query('select job_id from noam_teacher_trial.reservations where job_id=$1',[row.id]),[]);
    }
    for (const receipt of [null,verifiedDigests.map(f=>({...f,bytes:999}))]) {
      const missing = await browserJob(unpaidUser);
      assert.equal((await claim('_v2'))[0].id,missing.id);
      if (receipt) {
        await as('authenticated',google(unpaidUser));
        assert.equal(await acknowledge(missing.id,missing.request_key,receipt),true);
        await as('service_role');
      }
      assert.equal((await finish(missing.id,result)).status,'failed');
      assert.deepEqual(await query('select job_id from noam_teacher_trial.reservations where job_id=$1',[missing.id]),[]);
    }
    const current = await browserJob(unpaidUser);
    assert.equal((await claim('_v2'))[0].id,current.id);
    await as('authenticated',google(unpaidUser));
    assert.equal(await acknowledge(current.id,current.request_key,verifiedDigests),true);
    await as('service_role');
    assert.equal((await finish(current.id,result)).status,'needs_review');
    assert.deepEqual(await query('select job_id from noam_teacher_trial.reservations where job_id=$1',[current.id]),[{job_id:current.id}]);
  });

  await test('expired browser work releases its inputs and reservations without affecting the legacy queue',async()=>{
    await as('service_role');
    const queued = await browserJob(unpaidUser);
    await query("update public.noam_teacher_generation_jobs set created_at=now()-interval '21 minutes' where id=$1",[queued.id]);
    assert.deepEqual(await claim(),[]);
    assert.equal((await query('select status from public.noam_teacher_generation_jobs where id=$1',[queued.id]))[0].status,'queued');
    assert.deepEqual(await claim('_v2'),[]);
    const next = await browserJob(unpaidUser);
    assert.equal((await claim('_v2'))[0].id,next.id);
    await query("update public.noam_teacher_generation_jobs set lease_until=now()-interval '1 second' where id=$1",[next.id]);
    assert.deepEqual(await claim('_v2'),[]);
    for (const id of [queued.id,next.id]) {
      assert.deepEqual(await query('select status,lesson,result,lease_token from public.noam_teacher_generation_jobs where id=$1',[id]),
        [{status:'failed',lesson:{},result:null,lease_token:null}]);
      assert.deepEqual(await query('select job_id from noam_teacher_trial.reservations where job_id=$1',[id]),[]);
    }
  });

  await test('Realtime RLS isolates Google identities and forbids browser broadcasts despite permissive historical policies',async()=>{
    const topic='teacher-delivery:'+owner+':'+jobId;
    const selectTopic=async t=>{await query("select set_config('realtime.topic',$1,false)",[t]);return query('select topic,extension from realtime.messages');};
    await as('postgres');
    await query("insert into realtime.messages values($1,'broadcast'),($1,'presence'),('unrelated','broadcast')",[topic]);
    for (const [role,claims,allowed] of [
      ['authenticated',google(owner),true],['authenticated',google(other),false],['authenticated',google(owner,{is_anonymous:true}),false],
      ['authenticated',google(owner,{app_metadata:{provider:'email'}}),false],['anon',google(owner),false],
    ]) {
      await as(role,claims);
      assert.deepEqual(await selectTopic(topic),allowed?[{topic,extension:'broadcast'}]:[]);
      await denied("insert into realtime.messages values($1,'broadcast')",[topic]);
      assert.deepEqual(await query('delete from realtime.messages where topic=$1 returning topic',[topic]),[]);
      assert.deepEqual(await selectTopic('unrelated'),[{topic:'unrelated',extension:'broadcast'}]);
      assert.deepEqual(await selectTopic(topic+':other'),[]);
    }
  });

} finally { await db.close(); }
