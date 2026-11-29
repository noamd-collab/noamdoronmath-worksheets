// Runs only against in-memory PostgreSQL. Set NOAM_PGLITE_MODULE to a local PGlite dist/index.js.
import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const { PGlite } = await import(process.env.NOAM_PGLITE_MODULE
  ? pathToFileURL(process.env.NOAM_PGLITE_MODULE).href : '@electric-sql/pglite');
const migration = await readFile(new URL('../../supabase/migrations/20261129090000_contact_bot_queue.sql', import.meta.url), 'utf8');
const randomHex = () => randomBytes(32).toString('hex');
const hash = value => createHash('sha256').update(value).digest('hex');

test('private website queue, anonymous capability boundary, lease/consent, retention and rate limits', async () => {
  const db = new PGlite();
  const key = randomHex();
  const ticket = (visitorHash = randomHex()) => ({
    ticketId: randomUUID(), readHash: hash(randomHex()), visitorHash, message: 'שאלה פרטית',
  });
  const rpc = async (action, data = {}, secret = key) =>
    (await db.query('select public.contact_bot_queue($1,$2,$3::jsonb) as r',
      [secret, action, JSON.stringify(data)])).rows[0].r;
  const admin = async op => {
    await db.exec('reset role');
    try { return await op(); } finally { await db.exec('set role anon'); }
  };
  try {
    await db.exec('create role anon; create role authenticated;');
    await db.exec(migration);
    await db.exec('set role anon');
    assert.deepEqual(await rpc('ready'), { error: 'unauthorized' });
    await admin(() => db.query("insert into noam_contact_bot.settings (key_hash) values (decode($1,'hex'))", [hash(key)]));
    for (const name of ['tickets', 'settings']) {
      await assert.rejects(db.exec('select * from noam_contact_bot.' + name), {code: '42501'});
    }
    await assert.rejects(db.exec('select noam_contact_bot.purge_expired()'), {code: '42501'});
    assert.deepEqual(await rpc('ready'), {ok: true});
    assert.deepEqual(await rpc('ready', {}, randomHex()), {error: 'unauthorized'});
    assert.deepEqual(await rpc('claim'), null);
    assert.deepEqual(await rpc('enqueue', {...ticket(),message:' '.repeat(10)}), {error:'invalid'});
    assert.deepEqual(await rpc('enqueue', {...ticket(),message:'א'.repeat(2001)}), {error:'invalid'});
    const first = {...ticket(), allowOwnerHandoff: true};
    assert.deepEqual(await rpc('enqueue', first), {ok:true});
    assert.deepEqual(await rpc('enqueue', {...first,allowOwnerHandoff:false}), {error:'conflict'});
    assert.deepEqual(await rpc('enqueue', {...first,message:'אחר'}), {error:'conflict'});
    const {ticketId,readHash} = first;
    assert.deepEqual(await rpc('read', {ticketId,readHash:randomHex()}), {error:'missing'});
    assert.deepEqual(await rpc('read', {ticketId,readHash}), {status:'pending'});
    const claim = await rpc('claim');
    assert.deepEqual({...claim,claimToken:null}, {
      ticketId,message:first.message,claimToken:null,allowOwnerHandoff:true,ownerHandoffReserved:false,
    });
    assert.match(claim.claimToken, /^[a-f0-9]{64}$/);
    assert.deepEqual(await rpc('claim'), null);
    const lease = {ticketId,claimToken:claim.claimToken};
    assert.deepEqual(await rpc('reserveHandoff',{...lease,claimToken: randomHex()}), {error:'stale'});
    assert.deepEqual(await rpc('reserveHandoff',lease),{ok:true,reserved:true});
    assert.deepEqual(await rpc('reserveHandoff',lease),{ok:true,reserved:false});
    await admin(() => db.query("update noam_contact_bot.tickets set lease_until=now()-interval '1 second' where ticket_id=$1", [ticketId]));
    assert.deepEqual(await rpc('complete',{...lease,answer:'תשובה'}),{error:'stale'});
    const renewed = await rpc('claim');
    assert.notEqual(renewed.claimToken,claim.claimToken);
    assert.equal(renewed.ownerHandoffReserved,true);
    assert.deepEqual(await rpc('reserveHandoff',{ticketId,claimToken:renewed.claimToken}),{ok:true,reserved:false});
    const reply={ticketId,claimToken:renewed.claimToken,answer:'תשובה בדוקה'};
    assert.deepEqual(await rpc('complete',{...reply,answer:'א'.repeat(2401)}), {error:'invalid'});
    assert.deepEqual(await rpc('complete',reply),{ok:true});
    assert.deepEqual(await rpc('complete',reply),{ok:true});
    assert.deepEqual(await rpc('complete',{...reply,answer:'שינוי לאחר מסירה'}),{error:'stale'});
    assert.deepEqual(await rpc('reserveHandoff',reply),{error:'stale'});
    assert.deepEqual(await rpc('read',{ticketId,readHash}),{status:'done',answer:reply.answer});
    const absent=await rpc('read',{ticketId:randomUUID(),readHash});assert.deepEqual(absent,{error:'missing'});
    const direct={...ticket(), allowOwnerHandoff:'true'};
    assert.deepEqual(await rpc('enqueue',direct),{ok:true});
    const restricted=await rpc('claim');
    assert.equal(restricted.allowOwnerHandoff,false);
    assert.deepEqual(await rpc('reserveHandoff',restricted),{error:'stale'});
    await admin(() => db.exec("update noam_contact_bot.tickets set expires_at=now()-interval '1 second'"));
    assert.deepEqual(await rpc('read',{ticketId,readHash}),{error:'missing'});
    await admin(async () => assert.equal((await db.query('select count(*)::int as n from noam_contact_bot.tickets')).rows[0].n,0));
    const visitor=randomHex(), previous=ticket(visitor);
    for (let i=0;i<5;i++) assert.deepEqual(await rpc('enqueue',i===0?previous:ticket(visitor)),{ok:true});
    assert.deepEqual(await rpc('enqueue',ticket(visitor)),{error:'rate_limited'});
    assert.deepEqual(await rpc('enqueue',previous),{ok:true});
    for (let i=5;i<40;i++) assert.deepEqual(await rpc('enqueue',ticket()),{ok:true});
    assert.deepEqual(await rpc('enqueue',ticket()),{error:'rate_limited'});
    assert.deepEqual(await rpc('enqueue',previous),{ok:true});
    await admin(() => db.exec("update noam_contact_bot.tickets set created_at=now()-interval '11 minutes'"));
    assert.deepEqual(await rpc('enqueue',ticket(visitor)),{ok:true});
    await db.exec('reset role; set role authenticated');
    await assert.rejects(rpc('ready'),{code:'42501'});
  } finally {
    await db.close();
  }
});
