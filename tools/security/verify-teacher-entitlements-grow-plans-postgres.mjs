// Runs only an in-memory PostgreSQL instance: no credentials and no network database.
// Install pinned @electric-sql/pglite@0.5.14 outside this checkout, then set
// NOAM_PGLITE_MODULE to its dist/index.js. Migrations under test, in order:
//   supabase/migrations/20261126020000_teacher_entitlements.sql
//   supabase/migrations/20261130120000_teacher_entitlements_grow_plans.sql
//   supabase/migrations/20261201120000_teacher_entitlements_cancel.sql
//   supabase/migrations/20261202010000_teacher_entitlements_yearly_325.sql
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import test from 'node:test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const moduleName = process.env.NOAM_PGLITE_MODULE;
const { PGlite } = await import(moduleName ? pathToFileURL(moduleName).href : '@electric-sql/pglite');
const read = (name) => readFile(path.join(root, 'supabase/migrations', name), 'utf8');
const base = await read('20261126020000_teacher_entitlements.sql');
const growPlans = await read('20261130120000_teacher_entitlements_grow_plans.sql');
const cancellation = await read('20261201120000_teacher_entitlements_cancel.sql');
const annualPrice = await read('20261202010000_teacher_entitlements_yearly_325.sql');

const db = new PGlite();
const firstValue = (row) => (row.value !== undefined ? row.value : Object.values(row)[0]);
const scalar = async (sql) => firstValue((await db.query(sql)).rows[0]);
const json = async (sql) => {
  const value = await scalar(sql);
  return typeof value === 'string' ? JSON.parse(value) : value;
};
const grant = (id, email, plan, days, agorot) => json(
  `select public.noam_teacher_access_grant('${SECRET}','${id}','${email}','${plan}',${days},${agorot})`
);
const daysFromNow = async (id) => Number(await scalar(
  `select round(extract(epoch from (expires_at - statement_timestamp())) / 86400)::int as value
     from noam_teacher_access.entitlements where payment_id='${id}'`
));

const SECRET = 'test-secret-0123456789abcdefghijklmnopqrstuvwxyz';
const BUYER = '10000000-0000-4000-8000-000000000001';

// A Google account as Auth stores it: the provider-written identity row holds
// the address Google vouches for. The session's e-mail claim is passed
// separately because the account holder can change that one.
const googleAccount = async (id, googleEmail) => {
  await db.exec('reset role');
  await db.exec(`insert into auth.users (id) values ('${id}') on conflict do nothing`);
  await db.exec(`insert into auth.identities (user_id, provider, provider_id, identity_data)
                 values ('${id}', 'google', 'sub-${id}', '${JSON.stringify({ email: googleEmail, email_verified: true })}')`);
};

const asUser = async (id, email) => {
  const claims = JSON.stringify({ sub: id, email, is_anonymous: false, app_metadata: { provider: 'google' } })
    .replace(/'/g, "''");
  await db.exec(`select set_config('request.jwt.claims', '${claims}', false)`);
};

// Supabase provides these; PGlite does not.
await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email_confirmed_at timestamptz default now(),
    is_anonymous boolean default false, raw_app_meta_data jsonb default '{"provider":"google"}');
  create table auth.identities (user_id uuid references auth.users(id), provider text, provider_id text, identity_data jsonb);
  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
  $$;
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(auth.jwt() ->> 'sub', '')::uuid
  $$;
`);

await db.exec(base);
await db.exec(`insert into noam_teacher_access.grant_secret (secret) values ('${SECRET}')`);
// A row written under the first version must survive the re-pricing.
await db.exec('set role anon');
await db.query(`select public.noam_teacher_access_grant('${SECRET}','PAY-LEGACY','legacy@example.com','monthly',30,1800)`);
await db.exec('reset role');

await db.exec(growPlans);
await db.exec(cancellation);
await db.exec('set role anon');
const existingAnnual = await grant('PAY-OLD-YEAR', 'old-year@example.com', 'yearly', 365, 40000);
await db.exec('reset role');
await db.exec(annualPrice);

await test('a 400 NIS payment recorded before the price change keeps its amount and expiry when retried', async () => {
  await db.exec('set role anon');
  const retry = await grant('PAY-OLD-YEAR', 'old-year@example.com', 'yearly', 365, 40000);
  assert.deepEqual(retry, { granted: false, duplicate: true, expiresAt: existingAnnual.expiresAt });
  await db.exec('reset role');
  const stored = await db.query("select days, amount_agorot from noam_teacher_access.entitlements where payment_id='PAY-OLD-YEAR'");
  assert.deepEqual(stored.rows, [{ days: 365, amount_agorot: 40000 }]);
});

await test('the migration keeps the legacy row and names the new checks', async () => {
  await db.exec('reset role');
  assert.equal(await scalar("select days as value from noam_teacher_access.entitlements where payment_id='PAY-LEGACY'"), 30);
  const names = (await db.query(`
    select conname from pg_constraint
     where conrelid='noam_teacher_access.entitlements'::regclass and contype='c'
       and pg_get_constraintdef(oid) ~ '\\mdays\\M' order by conname`)).rows.map((row) => row.conname);
  assert.deepEqual(names, ['entitlements_days_allowed', 'entitlements_plan_days']);
  // The unrelated period check is untouched.
  await assert.rejects(db.query(`
    insert into noam_teacher_access.entitlements (payment_id, email, plan, days, amount_agorot, starts_at, expires_at)
    values ('PAY-BACKWARDS','x@example.com','yearly',365,40000, statement_timestamp(), statement_timestamp() - interval '1 day')`),
  /violates check constraint/);
  await assert.rejects(db.query(`
    insert into noam_teacher_access.entitlements (payment_id, email, plan, days, amount_agorot, starts_at, expires_at)
    values ('PAY-BADPAIR','x@example.com','yearly',35,40000, statement_timestamp(), statement_timestamp() + interval '35 days')`),
  /entitlements_plan_days/);
});

await test('the old one-time prices and day counts are refused', async () => {
  await db.exec('set role anon');
  for (const [plan, days, agorot] of [
    ['monthly', 30, 1800], ['yearly', 365, 18000], ['monthly', 30, 3900], ['monthly', 35, 1800],
    ['yearly', 365, 3900], ['monthly', 35, 40000], ['yearly', 35, 40000],
    ['monthly', 35, 32500], ['yearly', 35, 32500], ['yearly', 365, 32499], ['yearly', 365, 32501],
    ['yearly', 365, null], ['yearly', null, 32500],
  ]) {
    await assert.rejects(db.query(
      `select public.noam_teacher_access_grant('${SECRET}','PAY-OLD-${plan}-${days}-${agorot}','x@example.com','${plan}',${days},${agorot})`
    ), /PLAN_TERMS_MISMATCH/, `${plan} ${days} ${agorot}`);
  }
  await assert.rejects(db.query(
    `select public.noam_teacher_access_grant('wrong','PAY-000001','x@example.com','monthly',35,3900)`
  ), /GRANT_SECRET_INVALID/);
  await db.exec('reset role');
});

await test('a monthly charge of 39 NIS grants 35 days exactly once', async () => {
  await db.exec('set role anon');
  const first = await grant('PAY-M-0001', 'Buyer@Example.com', 'monthly', 35, 3900);
  assert.equal(first.granted, true);
  assert.equal(first.duplicate, false);
  const again = await grant('PAY-M-0001', 'buyer@example.com', 'monthly', 35, 3900);
  assert.equal(again.granted, false);
  assert.equal(again.duplicate, true);
  assert.equal(again.expiresAt, first.expiresAt);
  await db.exec('reset role');
  assert.equal(await daysFromNow('PAY-M-0001'), 35);
  assert.equal(await scalar("select email as value from noam_teacher_access.entitlements where payment_id='PAY-M-0001'"), 'buyer@example.com');
});

await test('both December charges open the paid plan once and preserve the actual amount', async () => {
  for (const [plan, days, agorot] of [['monthly', 35, 2730], ['yearly', 365, 22750]]) {
    const id = 'PAY-DEC2026-' + plan;
    await db.exec('set role anon');
    const first = await grant(id, plan + '@promo.example', plan, days, agorot);
    const retry = await grant(id, plan + '@promo.example', plan, days, agorot);
    assert.equal(first.granted, true);
    assert.equal(retry.duplicate, true);
    assert.equal(retry.expiresAt, first.expiresAt);
    await db.exec('reset role');
    assert.equal(await daysFromNow(id), days);
    assert.equal(await scalar(`select amount_agorot as value from noam_teacher_access.entitlements where payment_id='${id}'`), agorot);
  }
});

await test('monthly charges never accumulate: the next charge counts from its own arrival', async () => {
  await db.exec('set role anon');
  await grant('PAY-M-0002', 'buyer@example.com', 'monthly', 35, 3900);
  await db.exec('reset role');
  assert.equal(await daysFromNow('PAY-M-0002'), 35);
  await googleAccount(BUYER, 'Buyer@Example.com');
  await asUser(BUYER, 'buyer@example.com');
  await db.exec('set role authenticated');
  const status = await json('select public.noam_teacher_access_bind()');
  assert.equal(status.active, true);
  assert.equal(status.plan, 'monthly');
  await db.exec('reset role');
});

await test('a late 400 NIS charge and a new 325 NIS charge each grant one annual period at their actual price', async () => {
  await db.exec('set role anon');
  const first = await grant('PAY-Y-0001', 'year@example.com', 'yearly', 365, 40000);
  assert.equal(first.granted, true);
  await db.exec('reset role');
  assert.equal(await daysFromNow('PAY-Y-0001'), 365);
  // 300 days later in effect: move the running period so 65 days remain.
  await db.exec(`update noam_teacher_access.entitlements
                    set starts_at = starts_at - interval '300 days', expires_at = expires_at - interval '300 days'
                  where payment_id = 'PAY-Y-0001'`);
  await db.exec('set role anon');
  const renewal = await grant('PAY-Y-0002', 'Year@Example.com', 'yearly', 365, 32500);
  assert.equal(renewal.granted, true);
  const retried = await grant('PAY-Y-0002', 'year@example.com', 'yearly', 365, 32500);
  assert.equal(retried.duplicate, true);
  assert.equal(retried.expiresAt, renewal.expiresAt);
  await db.exec('reset role');
  assert.equal(await daysFromNow('PAY-Y-0002'), 65 + 365);
  const stored = await db.query("select payment_id, days, amount_agorot from noam_teacher_access.entitlements where email='year@example.com' order by payment_id");
  assert.deepEqual(stored.rows, [
    { payment_id: 'PAY-Y-0001', days: 365, amount_agorot: 40000 },
    { payment_id: 'PAY-Y-0002', days: 365, amount_agorot: 32500 },
  ]);
});

await test('a yearly purchase after the period ended starts from today, and other buyers are unaffected', async () => {
  await db.exec('reset role');
  await db.exec(`update noam_teacher_access.entitlements
                    set starts_at = statement_timestamp() - interval '800 days', expires_at = statement_timestamp() - interval '5 days'
                  where email = 'year@example.com'`);
  await db.exec('set role anon');
  await grant('PAY-Y-0003', 'year@example.com', 'yearly', 365, 40000);
  await grant('PAY-Y-0004', 'another@example.com', 'yearly', 365, 40000);
  await db.exec('reset role');
  assert.equal(await daysFromNow('PAY-Y-0003'), 365);
  assert.equal(await daysFromNow('PAY-Y-0004'), 365);
});

await test('a refunded yearly period is not a base for the next purchase', async () => {
  await db.exec('set role anon');
  const revoked = await json(`select public.noam_teacher_access_revoke('${SECRET}','PAY-Y-0004','refunded')`);
  assert.equal(revoked.revoked, true);
  await grant('PAY-Y-0005', 'another@example.com', 'yearly', 365, 40000);
  await db.exec('reset role');
  assert.equal(await daysFromNow('PAY-Y-0005'), 365);
});

await test('only the address Google vouches for can claim an unbound payment', async () => {
  const THIEF = '10000000-0000-4000-8000-000000000009';
  const VICTIM = '10000000-0000-4000-8000-000000000008';
  await db.exec('set role anon');
  await grant('PAY-V-0001', 'victim@example.com', 'yearly', 365, 40000);
  await db.exec('reset role');
  // The thief's Google address is their own; only the session claim says "victim".
  await googleAccount(THIEF, 'thief@example.com');
  await asUser(THIEF, 'victim@example.com');
  await db.exec('set role authenticated');
  assert.equal((await json('select public.noam_teacher_access_status()')).active, false);
  assert.equal((await json('select public.noam_teacher_access_bind()')).active, false);
  await db.exec('reset role');
  assert.equal(await scalar("select user_id as value from noam_teacher_access.entitlements where payment_id='PAY-V-0001'"), null);
  // The real buyer, signed in with that Google address, gets the row.
  await googleAccount(VICTIM, 'victim@example.com');
  await asUser(VICTIM, 'something-else@example.com');
  await db.exec('set role authenticated');
  const bound = await json('select public.noam_teacher_access_bind()');
  assert.equal(bound.active, true);
  assert.equal(bound.plan, 'yearly');
  await db.exec('reset role');
  assert.equal(await scalar("select user_id as value from noam_teacher_access.entitlements where payment_id='PAY-V-0001'"), VICTIM);
});

await test('an account without exactly one confirmed Google identity matches nothing by e-mail', async () => {
  const NOGOOGLE = '10000000-0000-4000-8000-000000000007';
  const UNCONFIRMED = '10000000-0000-4000-8000-000000000006';
  await db.exec('set role anon');
  await grant('PAY-N-0001', 'plain@example.com', 'yearly', 365, 40000);
  await grant('PAY-N-0002', 'unconfirmed@example.com', 'yearly', 365, 40000);
  await db.exec('reset role');
  await db.exec(`insert into auth.users (id) values ('${NOGOOGLE}')`);
  await asUser(NOGOOGLE, 'plain@example.com');
  await db.exec('set role authenticated');
  assert.equal((await json('select public.noam_teacher_access_status()')).active, false);
  assert.equal((await json('select public.noam_teacher_access_bind()')).active, false);
  await db.exec('reset role');
  await googleAccount(UNCONFIRMED, 'unconfirmed@example.com');
  await db.exec(`update auth.users set email_confirmed_at = null where id = '${UNCONFIRMED}'`);
  await asUser(UNCONFIRMED, 'unconfirmed@example.com');
  await db.exec('set role authenticated');
  assert.equal((await json('select public.noam_teacher_access_status()')).active, false);
  await db.exec('reset role');
  // A row already bound to the account stays active whatever the e-mail says.
  await db.exec(`update noam_teacher_access.entitlements set user_id = '${NOGOOGLE}' where payment_id = 'PAY-N-0001'`);
  await asUser(NOGOOGLE, 'changed@example.com');
  await db.exec('set role authenticated');
  assert.equal((await json('select public.noam_teacher_access_status()')).active, true);
  await db.exec('reset role');
  // An anonymous or non-Google session may not bind at all.
  await db.exec(`select set_config('request.jwt.claims', '${JSON.stringify({ sub: NOGOOGLE, email: 'plain@example.com', is_anonymous: false, app_metadata: { provider: 'email' } })}', false)`);
  await db.exec('set role authenticated');
  await assert.rejects(db.query('select public.noam_teacher_access_bind()'), /SIGN_IN_REQUIRED/);
  await db.exec('reset role');
});

await test('clients still cannot read the table or call the inner function set directly', async () => {
  for (const role of ['anon', 'authenticated']) {
    await db.exec(`set role ${role}`);
    await assert.rejects(db.query('select * from noam_teacher_access.entitlements'), /permission denied/);
    await assert.rejects(db.query('select * from noam_teacher_access.grant_secret'), /permission denied/);
    await assert.rejects(db.query(`select noam_teacher_access.google_email('${BUYER}')`), /permission denied/);
    await db.exec('reset role');
  }
});

await db.close();
