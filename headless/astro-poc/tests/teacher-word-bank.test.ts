import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { createWordBankLoader, WordBankUnavailable } from '../src/lib/teacherWordBank';
import {
  createTeacherFileOpener,
  createTeacherFileSealer,
  generateTeacherFilesKeyPair,
  sealedPath,
  type TeacherFileOpener,
} from '../src/lib/teacherSealedFiles';

const bank = { version: 1, sheets: {} };
const bytes = Buffer.from(JSON.stringify({ gzipBase64: gzipSync(JSON.stringify(bank)).toString('base64') }));
const hash = createHash('sha256').update(bytes).digest('hex');
const descriptor = { bundlePath: sealedPath(hash), bundleSha256: hash, bundleBytes: bytes.length };
const pair = await generateTeacherFilesKeyPair();
const open = createTeacherFileOpener(pair.privateKey) as TeacherFileOpener;
const { sealed } = await (await createTeacherFileSealer(pair.publicKey))('word-bank', bytes);
const reason = (expected: string) => (error: unknown) => error instanceof WordBankUnavailable && error.reason === expected;

test('Word bank opens the sealed bytes, caches successes and limits origins', async () => {
  let calls = 0;
  const load = createWordBankLoader(descriptor, async (url, options) => {
    calls++;
    assert.equal(String(url), 'https://www.noamdoronmath.co.il' + descriptor.bundlePath);
    assert.equal(options?.redirect, 'error');
    assert.equal(options?.credentials, 'omit');
    return new Response(sealed);
  });
  assert.deepEqual(await load('http://internal.invalid/api', 'https://www.noamdoronmath.co.il/teachers', open), bank);
  assert.deepEqual(await load('https://www.noamdoronmath.co.il/api', null, open), bank);
  assert.equal(calls, 1);
  await assert.rejects(load('http://127.0.0.1:4347/api', null, open), reason('NO_ORIGIN'));
  await assert.rejects(load('https://attacker.invalid/api', null, open), reason('NO_ORIGIN'));
  // A cached bank is still not handed out when the secret is gone.
  await assert.rejects(load('https://www.noamdoronmath.co.il/api', null, null), reason('NOT_CONFIGURED'));
  assert.equal(calls, 1);
});

test('Word bank retries failed fetches, rejects changed, plain or wrongly keyed bytes and permits loopback only in development', async () => {
  let calls = 0;
  const otherKey = createTeacherFileOpener((await generateTeacherFilesKeyPair()).privateKey) as TeacherFileOpener;
  const answerPdf = (await (await createTeacherFileSealer(pair.publicKey))('answer-pdf', bytes)).sealed;
  const load = createWordBankLoader(descriptor, async () => {
    calls++;
    if (calls === 1) return new Response(null, { status: 503 });
    if (calls === 2) { const bad = Buffer.from(sealed); bad[100] ^= 1; return new Response(bad); }
    if (calls === 3) return new Response(bytes);
    if (calls === 4) return new Response(answerPdf);
    return new Response(sealed);
  }, true);
  await assert.rejects(load('http://127.0.0.1:4347/api', null, open), reason('FETCH_FAILED'));
  await assert.rejects(load('http://127.0.0.1:4347/api', null, open), reason('OPEN_FAILED'));
  await assert.rejects(load('http://127.0.0.1:4347/api', null, open), reason('OPEN_FAILED'), 'the plain bank at the sealed address');
  await assert.rejects(load('http://127.0.0.1:4347/api', null, open), reason('OPEN_FAILED'), 'sealed as another kind');
  await assert.rejects(load('http://127.0.0.1:4347/api', null, otherKey), reason('OPEN_FAILED'), 'another key');
  assert.deepEqual(await load('http://127.0.0.1:4347/api', null, open), bank);
  assert.equal(calls, 6);
  await assert.rejects(load('http://attacker.invalid/api', null, open), reason('NO_ORIGIN'));
  assert.throws(() => createWordBankLoader({ ...descriptor, bundlePath: 'https://attacker.invalid/file' }));
  assert.throws(() => createWordBankLoader({ ...descriptor, bundlePath: `/teachers/word-content.${hash}.json` }), 'the old public address is refused');
  assert.throws(() => createWordBankLoader({ ...descriptor, bundlePath: sealedPath('a'.repeat(64)) }), 'the address must match the digest');
});

test('without the secret the bank is unavailable and nothing is fetched', async () => {
  let calls = 0;
  const load = createWordBankLoader(descriptor, async () => { calls++; return new Response(sealed); });
  await assert.rejects(load('https://www.noamdoronmath.co.il/api', null, null), reason('NOT_CONFIGURED'));
  await assert.rejects(load('https://www.noamdoronmath.co.il/api', null, undefined), reason('NOT_CONFIGURED'));
  assert.equal(calls, 0);
});
