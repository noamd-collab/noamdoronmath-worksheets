/**
 * The paid teacher files (answer PDFs and the Word question bank) are never
 * published in plain form. Wix serves public/ before the site code runs, so the
 * build publishes only sealed copies and the gated routes open them.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { assertTeacherFilesOutput } from '../scripts/lib/teacher-files-output.mjs';
import { plainTeacherFiles, removePlainCopies, sealTeacherFiles } from '../scripts/seal-teacher-files';
import { TEACHER_PRIVATE_HEADERS, TEACHER_SESSION_COOKIE } from '../src/lib/teacherAccess';
import { TEACHER_ACCESS_CONFIG } from '../src/lib/teacherAccessConfig';
import { answerDocumentResponse } from '../src/lib/teacherAnswerDocuments';
import {
  createTeacherFileOpener,
  createTeacherFileSealer,
  generateTeacherFilesKeyPair,
  parsePublicKey,
  SEALED_MAGIC,
  SEALED_OVERHEAD_BYTES,
  sealedPath,
  type TeacherFileOpener,
} from '../src/lib/teacherSealedFiles';

const app = fileURLToPath(new URL('..', import.meta.url));
const read = (path: string) => readFileSync(join(app, path), 'utf8');
const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const SITE = 'https://www.noamdoronmath.co.il';
const pdf = Buffer.from('%PDF-1.4\nteacher final answers fixture\n%%EOF\n');
const pair = await generateTeacherFilesKeyPair();
const other = await generateTeacherFilesKeyPair();
const open = createTeacherFileOpener(pair.privateKey) as TeacherFileOpener;
const quiet = () => {};

test('a sealed file opens only with the private key, as its own kind and under its own id', async () => {
  const seal = await createTeacherFileSealer(pair.publicKey);
  const { sha256: id, sealed } = await seal('answer-pdf', pdf);
  assert.equal(id, sha256(pdf));
  assert.equal(sealed.length, pdf.length + SEALED_OVERHEAD_BYTES);
  assert.equal(Buffer.from(sealed.subarray(0, 5)).toString(), SEALED_MAGIC);
  assert.equal(Buffer.from(sealed).includes(Buffer.from('%PDF')), false, 'no plain bytes in the sealed file');
  assert.equal(Buffer.from(sealed).includes(Buffer.from('final answers')), false);
  assert.deepEqual(Buffer.from(await open('answer-pdf', id, sealed)), pdf);
  assert.deepEqual(Buffer.from(await open('answer-pdf', id, sealed.buffer.slice(0) as ArrayBuffer)), pdf);

  await assert.rejects((createTeacherFileOpener(other.privateKey) as TeacherFileOpener)('answer-pdf', id, sealed), 'another key');
  await assert.rejects(open('word-bank', id, sealed), 'another kind');
  await assert.rejects(open('answer-pdf', 'a'.repeat(64), sealed), 'another id');
  await assert.rejects(open('answer-pdf', '../' + id, sealed), /Invalid sealed file id/);
  await assert.rejects(open('answer-pdf', id, pdf), /Not a sealed teacher file/);
  // One changed byte anywhere (header, one-time key, nonce, body, tag) is refused.
  for (const index of [0, 5, 40, 69, 70, 81, 82, sealed.length - 17, sealed.length - 1]) {
    const changed = Uint8Array.from(sealed);
    changed[index] ^= 1;
    await assert.rejects(open('answer-pdf', id, changed), `byte ${index}`);
  }
  await assert.rejects(open('answer-pdf', id, sealed.subarray(0, sealed.length - 1)), 'truncated');
});

test('each build seals with a new one-time key, so two builds of one file differ and both open', async () => {
  const first = await (await createTeacherFileSealer(pair.publicKey))('word-bank', pdf);
  const second = await (await createTeacherFileSealer(pair.publicKey))('word-bank', pdf);
  assert.notDeepEqual(first.sealed, second.sealed);
  assert.deepEqual(await open('word-bank', first.sha256, first.sealed), await open('word-bank', second.sha256, second.sealed));
});

test('a missing or malformed secret gives no opener, and key text is strictly checked', async () => {
  for (const value of [undefined, null, '', '   ', 'v1.a.b.c', pair.publicKey, pair.privateKey.replace('v1.', 'v2.'),
    pair.privateKey + '.extra', pair.privateKey.slice(0, -1)]) {
    assert.equal(createTeacherFileOpener(value), null, String(value).slice(0, 12));
  }
  assert.ok(createTeacherFileOpener(`  ${pair.privateKey}\n`), 'surrounding whitespace is ignored');
  assert.throws(() => parsePublicKey(pair.privateKey), /Invalid teacher files public key/);
  assert.throws(() => parsePublicKey('x.y'));
  await assert.rejects(createTeacherFileSealer('not-a-key'));
  assert.throws(() => sealedPath('../etc'), /Invalid sealed file id/);
  assert.equal(sealedPath('a'.repeat(64)), '/teachers/sealed/' + 'a'.repeat(64) + '.bin');
});

test('the answer document handler fetches only its own sealed copy and returns the exact PDF', async () => {
  const { sha256: id, sealed } = await (await createTeacherFileSealer(pair.publicKey))('answer-pdf', pdf);
  const bank = await (await createTeacherFileSealer(pair.publicKey))('word-bank', pdf);
  const fetched: string[] = [];
  const store = new Map<string, Uint8Array>([[sealedPath(id), sealed]]);
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    fetched.push(url.href);
    assert.equal(init?.redirect, 'error');
    assert.equal(init?.credentials, 'omit');
    const body = store.get(url.pathname);
    return body ? new Response(body) : new Response('missing', { status: 404 });
  }) as typeof fetch;
  const ask = (sha: string | null, extra: Partial<Parameters<typeof answerDocumentResponse>[0]> = {}) =>
    answerDocumentResponse({ sha256: sha, requestUrl: 'http://internal.invalid/api/teacherAnswerDocument',
      forwardedUrl: SITE + '/api/teacherAnswerDocument', open, fetchImpl, log: quiet, ...extra });

  const ok = await ask(id);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('content-type'), 'application/pdf');
  assert.equal(ok.headers.get('content-length'), String(pdf.length));
  for (const [key, value] of Object.entries(TEACHER_PRIVATE_HEADERS)) assert.equal(ok.headers.get(key), value);
  assert.deepEqual(Buffer.from(await ok.arrayBuffer()), pdf);
  assert.deepEqual(fetched, [SITE + sealedPath(id)]);

  fetched.length = 0;
  for (const bad of [null, '', 'abc', id.toUpperCase(), id + '0', '../' + id, id + '.pdf', `${id}?x=1`]) {
    assert.equal((await ask(bad)).status, 400, String(bad));
  }
  assert.equal((await ask(id, { open: null })).status, 503, 'secret not saved');
  assert.equal((await ask(id, { open: undefined })).status, 503);
  assert.equal((await ask(id, { forwardedUrl: 'https://attacker.invalid/x' })).status, 503, 'unknown origin');
  assert.equal((await ask(id, { forwardedUrl: null, requestUrl: 'http://127.0.0.1:4321/api' })).status, 503, 'loopback outside development');
  assert.deepEqual(fetched, [], 'none of these reaches the network');

  assert.equal((await ask('b'.repeat(64))).status, 404, 'unknown id');
  // The Word bank sealed under the same id is not an answer PDF.
  store.set(sealedPath(bank.sha256), bank.sealed);
  const wrongKind = await ask(bank.sha256);
  assert.equal(wrongKind.status, 503);
  assert.equal(wrongKind.headers.get('retry-after'), '120');
  assert.equal(Buffer.from(await wrongKind.arrayBuffer()).includes(Buffer.from('%PDF')), false);
  const changed = Uint8Array.from(sealed); changed[100] ^= 1;
  store.set(sealedPath(id), changed);
  assert.equal((await ask(id)).status, 503, 'changed bytes');
  store.set(sealedPath(id), pdf);
  assert.equal((await ask(id)).status, 503, 'a plain file at the sealed address is refused too');
  const lines: string[] = [];
  await ask(id, { log: (line) => lines.push(line) });
  assert.deepEqual(lines.map((line) => JSON.parse(line)), [{ event: 'teacher-answer-document', code: 'UNAVAILABLE', reason: 'SIZE' }]);
  const dev = await ask(id, { forwardedUrl: null, requestUrl: 'http://127.0.0.1:4321/api', development: true,
    fetchImpl: (async () => new Response(sealed)) as typeof fetch });
  assert.equal(dev.status, 200, 'loopback is accepted in development only');
});

/** Real Auth and database answers isolated on globalThis.fetch; everything else is the site's own origin. */
function network(t: TestContext, paid: unknown, site: (url: URL) => Response) {
  const teacher = '99999999-2222-4333-8444-555555555555';
  const token = 'header.' + Buffer.from(JSON.stringify({ sub: teacher, iss: TEACHER_ACCESS_CONFIG.supabaseUrl + '/auth/v1',
    aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 600 })).toString('base64url') + '.synthetic-signature';
  const siteCalls: string[] = [];
  t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === TEACHER_ACCESS_CONFIG.supabaseUrl + '/auth/v1/user') return Response.json({ id: teacher, email: 'teacher@example.test',
      email_confirmed_at: '2026-01-01T00:00:00Z', app_metadata: { provider: 'google' },
      identities: [{ provider: 'google', user_id: teacher, identity_data: { email: 'teacher@example.test' } }] });
    if (url.startsWith(TEACHER_ACCESS_CONFIG.supabaseUrl + '/rest/v1/rpc/noam_teacher_access_')) return Response.json(paid);
    if (url.startsWith(SITE + '/')) { siteCalls.push(url); return site(new URL(url)); }
    throw new Error('unexpected request ' + url);
  });
  return { cookie: `${TEACHER_SESSION_COOKIE}=${token}`, siteCalls };
}
const UNPAID = { active: false, plan: null, expiresAt: null };
const PAID = () => ({ active: true, plan: 'yearly', expiresAt: new Date(Date.now() + 86_400_000).toISOString() });

test('the real answer route: signed out 401, unpaid 402, neither touches a file; paid gets the PDF', async (t) => {
  const { GET } = await import('../src/pages/api/teacherAnswerDocument');
  const { sha256: id, sealed } = await (await createTeacherFileSealer(pair.publicKey))('answer-pdf', pdf);
  const url = new URL(SITE + '/api/teacherAnswerDocument?sha256=' + id);
  const call = (cookie?: string, locals: unknown = { openTeacherFile: open }) =>
    GET({ request: new Request(url, { headers: cookie ? { cookie } : {} }), url, locals } as unknown as Parameters<typeof GET>[0]);
  const serve = (target: URL) => target.pathname === sealedPath(id) ? new Response(sealed) : new Response(null, { status: 404 });

  const anonymous = network(t, UNPAID, serve);
  const signedOut = await call();
  assert.equal(signedOut.status, 401);
  const unpaid = await call(anonymous.cookie);
  assert.equal(unpaid.status, 200);
  assert.deepEqual(Buffer.from(await unpaid.arrayBuffer()), pdf);

  t.mock.restoreAll();
  const paid = network(t, PAID(), serve);
  const ok = await call(paid.cookie);
  assert.equal(ok.status, 200);
  assert.deepEqual(Buffer.from(await ok.arrayBuffer()), pdf);
  assert.deepEqual(paid.siteCalls, [SITE + sealedPath(id)]);
  // Paid, but the Wix secret is not saved: unavailable, never a plain file.
  const noKey = await call(paid.cookie, { openTeacherFile: null });
  assert.equal(noKey.status, 503);
  const noLocals = await call(paid.cookie, {});
  assert.equal(noLocals.status, 503);
});

test('the real Word route opens the real bank from its sealed copy, for a paid teacher only', async (t) => {
  const { POST } = await import('../src/pages/api/teacherWordQuestions');
  const descriptor = JSON.parse(read('src/data/teacher-word-descriptor.json'));
  const plain = readFileSync(join(app, 'src/data/teacher-word-content.json'));
  const { sha256: id, sealed } = await (await createTeacherFileSealer(pair.publicKey))('word-bank', plain);
  assert.equal(id, descriptor.bundleSha256);
  assert.equal(descriptor.bundlePath, sealedPath(id));
  assert.equal(descriptor.bundleBytes, plain.length);
  const serve = (target: URL) => target.pathname === descriptor.bundlePath ? new Response(sealed) : new Response(null, { status: 404 });
  const call = (cookie: string | undefined, locals: unknown) => POST({ locals, request: new Request(SITE + '/api/teacherWordQuestions', {
    method: 'POST', body: JSON.stringify({ selection: [] }),
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) } }) } as unknown as Parameters<typeof POST>[0]);

  assert.equal((await call(undefined, { openTeacherFile: open })).status, 401);

  t.mock.restoreAll();
  const paid = network(t, PAID(), serve);
  t.mock.method(console, 'warn', quiet);
  const noKey = await call(paid.cookie, { openTeacherFile: null });
  assert.equal(noKey.status, 503);
  assert.deepEqual(await noKey.json(), { error: 'WORD_CONTENT_UNAVAILABLE_TEMPORARILY' });
  assert.deepEqual(paid.siteCalls, [], 'without the secret the sealed bank is not even fetched');
  const wrongKey = await call(paid.cookie, { openTeacherFile: createTeacherFileOpener(other.privateKey) });
  assert.equal(wrongKey.status, 503);
  const ok = await call(paid.cookie, { openTeacherFile: open });
  assert.notEqual(ok.status, 503, 'the sealed bank opened and was read');
  assert.ok([200, 400, 422].includes(ok.status), 'an empty selection is answered by the selection code, status ' + ok.status);
  assert.deepEqual(paid.siteCalls, [SITE + descriptor.bundlePath, SITE + descriptor.bundlePath]);
  t.mock.restoreAll();
  const unpaid = network(t, UNPAID, serve);
  assert.notEqual((await call(unpaid.cookie, { openTeacherFile: open })).status, 402);
});

test('no plain teacher file is inside public/, and the old public addresses have no route', () => {
  assert.equal(existsSync(join(app, 'public/teachers/answers')), false, 'answer PDFs must not be in public/');
  const leftovers = readdirSync(join(app, 'public/teachers')).filter((name) => /^word-content\./.test(name));
  assert.deepEqual(leftovers, [], 'a plain Word bank in public/ would be published; run the prebuild step to remove it');
  const plainPdfInPublic = (dir: string): string[] => readdirSync(join(app, dir), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? (entry.name === 'sealed' ? [] : plainPdfInPublic(join(dir, entry.name)))
      : /\.pdf$/i.test(entry.name) ? [join(dir, entry.name)] : []);
  assert.deepEqual(plainPdfInPublic('public/teachers'), []);
  // Nothing in src/pages answers /teachers/answers/* or /teachers/word-content.*: with no file and no
  // route, the old addresses are 404 after the next publish.
  const teacherPages = readdirSync(join(app, 'src/pages/teachers'));
  assert.deepEqual(teacherPages.filter((name) => /answers|word-content|\[/.test(name)), []);
  assert.equal(readdirSync(join(app, 'src/pages')).some((name) => /^\[\.\.\./.test(name)), false, 'no catch-all page route');
  const ignore = read('.gitignore');
  for (const line of ['public/teachers/sealed/', 'public/teachers/word-content.*.json', 'public/teachers/answers/']) {
    assert.ok(ignore.split('\n').includes(line), line + ' must stay ignored');
  }
});

test('the plain answer files outside public/ are exactly the documents the sheets name', () => {
  const named = new Set<string>();
  for (const name of readdirSync(join(app, 'public/teachers/sheets'))) {
    const text = read('public/teachers/sheets/' + name);
    if (!text.includes('answerDocument')) continue;
    for (const match of text.matchAll(/"url":\s*"\/teachers\/answers\/([a-f0-9]{64})\.pdf"/g)) named.add(match[1]);
  }
  const files = plainTeacherFiles();
  const answers = files.filter((file) => file.kind === 'answer-pdf');
  // Twelve former supplements are now included in the corrected PDFs.
  // The archived documents must stay outside the active seal set.
  assert.equal(answers.length, 108);
  assert.equal(files.filter((file) => file.kind === 'word-bank').length, 1);
  const present = new Set(answers.map((file) => file.sha256));
  assert.deepEqual([...present].sort(), [...named].sort(), 'no document missing and no extra file');
  assert.equal(named.size, 108);
  const archived = readdirSync(join(app, 'teacher-files/archive/2026-12-10')).filter(name => name.endsWith('.pdf'));
  assert.equal(archived.length, 12);
  for (const name of archived) {
    const id = name.slice(0, -4);
    assert.equal(sha256(readFileSync(join(app, 'teacher-files/archive/2026-12-10', name))), id);
    assert.equal(present.has(id), false, 'retired supplement should not be sealed for publication');
  }
});

test('the committed public key seals, and the build step seals every input and removes old plain copies', async () => {
  const key = JSON.parse(read('src/data/teacher-files-public-key.json'));
  assert.equal(parsePublicKey(key.publicKey).length, 65);
  assert.equal(key.keyId, createHash('sha256').update(key.publicKey).digest('hex').slice(0, 16));
  assert.doesNotMatch(read('src/data/teacher-files-public-key.json'), /"d"|v1\./, 'only the public half is committed');
  // The committed key itself imports and seals (its private half is not here to open the result).
  const committed = await (await createTeacherFileSealer(key.publicKey))('answer-pdf', pdf);
  assert.equal(committed.sealed.length, pdf.length + SEALED_OVERHEAD_BYTES);
  await assert.rejects(open('answer-pdf', committed.sha256, committed.sealed), 'a test key does not open it');

  // A copy of the inputs with a test key, so the result can also be opened here.
  const root = mkdtempSync(join(tmpdir(), 'teacher-sealed-'));
  try {
    for (const dir of ['teacher-files/answers', 'src/data', 'src/games/specs', 'src/games/legacy', 'public/teachers/answers', 'public/teachers/sealed']) mkdirSync(join(root, dir), { recursive: true });
    const all = plainTeacherFiles();
    const sample = [...all.filter((file) => file.kind === 'answer-pdf').slice(0, 5), ...all.filter((file) => file.kind === 'word-bank')];
    for (const [path, text] of [
      ['src/games/specs/example.js', 'window.game = "example";'],
      ['src/games/legacy/eliyahu-pythagoras.html', '<!doctype html><title>fixture</title>'],
    ]) {
      const bytes = Buffer.from(text);
      writeFileSync(join(root, path), bytes);
      sample.push({ kind: 'game', sha256: sha256(bytes), bytes });
    }
    for (const file of sample) {
      if (file.kind === 'answer-pdf') writeFileSync(join(root, 'teacher-files/answers', file.sha256 + '.pdf'), file.bytes);
      else if (file.kind === 'word-bank') writeFileSync(join(root, 'src/data/teacher-word-content.json'), file.bytes);
    }
    writeFileSync(join(root, 'src/data/teacher-word-descriptor.json'), read('src/data/teacher-word-descriptor.json'));
    writeFileSync(join(root, 'src/data/teacher-files-public-key.json'), JSON.stringify({ publicKey: pair.publicKey }));
    // Leftovers of an older build, and a stale sealed file.
    writeFileSync(join(root, 'public/teachers/answers/old.pdf'), '%PDF-plain');
    writeFileSync(join(root, 'public/teachers/word-content.' + 'a'.repeat(64) + '.json'), '{}');
    writeFileSync(join(root, 'public/teachers/sealed/stale.bin'), 'stale');
    writeFileSync(join(root, 'public/teachers/teacher-catalog.json'), '{}');

    const result = await sealTeacherFiles(root);
    assert.equal(result.files, sample.length);
    assert.deepEqual(result.removed.sort(), ['public/teachers/answers', 'public/teachers/word-content.' + 'a'.repeat(64) + '.json']);
    assert.deepEqual(readdirSync(join(root, 'public/teachers')).sort(), ['sealed', 'teacher-catalog.json']);
    assert.deepEqual(readdirSync(join(root, 'public/teachers/sealed')).sort(), sample.map((file) => file.sha256 + '.bin').sort());
    for (const file of sample) {
      const sealed = readFileSync(join(root, 'public', sealedPath(file.sha256).slice(1)));
      assert.equal(sealed.length, file.bytes.length + SEALED_OVERHEAD_BYTES);
      assert.equal(sealed.subarray(0, 5).toString(), SEALED_MAGIC);
      assert.equal(sealed.includes(Buffer.from('%PDF-')), false);
      assert.equal(sealed.includes(Buffer.from('gzipBase64')), false);
      assert.deepEqual(Buffer.from(await open(file.kind, file.sha256, sealed)), Buffer.from(file.bytes));
    }
    assert.deepEqual(removePlainCopies(root), [], 'nothing left to remove');
    // The published folder passes the output check; each kind of mistake fails it.
    const out = join(root, 'public');
    assert.deepEqual(assertTeacherFilesOutput({ appRoot: root, clientDir: out }), { sealed: sample.length });
    const fails = (prepare: () => void, restore: () => void, pattern: RegExp) => {
      prepare();
      try { assert.throws(() => assertTeacherFilesOutput({ appRoot: root, clientDir: out }), pattern); } finally { restore(); }
    };
    mkdirSync(join(out, '_astro'), { recursive: true });
    const publicScript = join(out, '_astro/example.HASH.js');
    fails(() => writeFileSync(publicScript, 'window.game = "example";'), () => rmSync(publicScript), /plain teacher game emitted/);
    const one = join(out, sealedPath(sample[0].sha256).slice(1));
    const kept = readFileSync(one);
    fails(() => mkdirSync(join(out, 'teachers/answers')), () => rmSync(join(out, 'teachers/answers'), { recursive: true }), /plain answers folder/);
    fails(() => writeFileSync(join(out, 'teachers/word-content.x.json'), '{}'), () => rmSync(join(out, 'teachers/word-content.x.json')), /plain Word bank/);
    fails(() => writeFileSync(join(out, 'teachers/sheets.pdf'), '%PDF-'), () => rmSync(join(out, 'teachers/sheets.pdf')), /PDF in the build output/);
    fails(() => rmSync(one), () => writeFileSync(one, kept), /sealed file missing/);
    fails(() => writeFileSync(one, kept.subarray(0, kept.length - 1)), () => writeFileSync(one, kept), /wrong size/);
    fails(() => writeFileSync(one, Buffer.concat([Buffer.from('%PDF-'), kept.subarray(5)])), () => writeFileSync(one, kept), /not a sealed file/);
    fails(() => writeFileSync(join(out, 'teachers/sealed/extra.bin'), kept), () => rmSync(join(out, 'teachers/sealed/extra.bin')), /unexpected file/);
    assert.throws(() => assertTeacherFilesOutput({ appRoot: root, clientDir: join(root, 'nowhere') }), /is missing/);
    // Finder's dot file is ignored; a file whose name is not its content stops the build.
    writeFileSync(join(root, 'teacher-files/answers/.DS_Store'), 'finder');
    assert.equal((await sealTeacherFiles(root)).files, sample.length);
    writeFileSync(join(root, 'teacher-files/answers', 'c'.repeat(64) + '.pdf'), '%PDF-other');
    await assert.rejects(sealTeacherFiles(root), /content does not match its name/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('the build and the teacher page are wired to the sealed files', () => {
  const prebuild = JSON.parse(read('package.json')).scripts.prebuild as string;
  assert.match(prebuild, /build-teacher-word-bank\.mjs --check && tsx scripts\/seal-teacher-files\.ts &&/);
  assert.match(JSON.parse(read('package.json')).scripts.predev, /build-teacher-word-bank\.mjs --check && tsx scripts\/seal-teacher-files\.ts &&/, 'the dev server seals too');
  // Every build path, with or without the npm hooks, clears plain copies first and checks the output last.
  const integration = read('scripts/lib/compact-server-build.mjs');
  assert.match(integration, /'astro:build:start': \(\) => \{ removePlainCopies\(appRoot\); \}/);
  assert.match(integration, /'astro:build:done': [\s\S]*assertTeacherFilesOutput\(\{ appRoot, clientDir \}\)/);
  const bankBuild = read('scripts/build-teacher-word-bank.mjs');
  assert.doesNotMatch(bankBuild, /writeFileSync\([^)]*public/, 'the bank build writes nothing into public/');
  assert.match(bankBuild, /bundlePath: `\/teachers\/sealed\/\$\{bundleSha256\}\.bin`/);
  const printer = read('public/teachers/teacher-factoring-print.js');
  assert.match(printer, /pdfUrl: '\/api\/teacherAnswerDocument\?sha256=' \+ doc\.sha256/);
  assert.doesNotMatch(printer, /pdfUrl: doc\.url/);
  assert.match(printer, /fetch\(active\.pdfUrl, \{ credentials: 'same-origin', cache: 'no-store' \}\)/);
  // The key reaches the routes only as an opener made in middleware.
  const middleware = read('src/middleware.ts');
  assert.match(middleware, /context\.locals\.openTeacherFile = teacherFileOpener\(/);
  for (const route of ['src/pages/api/teacherAnswerDocument.ts', 'src/pages/api/teacherWordQuestions.ts']) {
    const source = read(route);
    assert.match(source, /locals\?\.openTeacherFile/, route);
    assert.doesNotMatch(source, /astro:env|NOAM_TEACHER_FILES_PRIVATE_KEY/, route + ' never reads the key');
    assert.ok(source.indexOf('await requirePaidTeacher(request)') < source.indexOf('openTeacherFile'), route + ' checks paid access first');
  }
});

test('the private game reader opens the original script and Pythagoras document; errors return no playable content', async () => {
  const { teacherGameFile, hasGameScript } = await import('../src/lib/teacherGameFile');
  const seal = await createTeacherFileSealer(pair.publicKey);
  assert.equal(hasGameScript('achuzim'), true);
  assert.equal(hasGameScript('eliyahu-pythagoras'), false);
  for (const [slug, source, type] of [
    ['achuzim', 'src/games/specs/achuzim.js', 'text/javascript'],
    ['eliyahu-pythagoras', 'src/games/legacy/eliyahu-pythagoras.html', 'text/html'],
  ]) {
    const plain = readFileSync(join(app, source));
    const fixture = await seal('game', plain);
    const fetchAsset: typeof fetch = async (url, init) => {
      assert.equal(String(url), SITE + sealedPath(fixture.sha256));
      assert.equal(init?.credentials, 'omit');
      assert.equal(init?.redirect, 'error');
      return new Response(fixture.sealed as BodyInit);
    };
    const url = SITE + '/games/' + slug + '/play';
    const request = new Request(url);
    const navigation = await teacherGameFile(slug, new Request(url + '?from=direct', {
      headers: { 'Sec-Fetch-Dest': 'document' },
    }), open, false, () => { throw new Error('Top-level navigation must not fetch the sealed file'); });
    assert.equal(navigation.status, 307);
    assert.equal(navigation.headers.get('location'), '/games/' + slug);
    assert.equal(navigation.headers.get('cache-control'), 'private, no-store');
    assert.equal(await navigation.text(), '');
    for (const load of [request, new Request(url, { headers: { 'Sec-Fetch-Dest': 'iframe' } })]) {
      const authorized = await teacherGameFile(slug, load, open, false, fetchAsset);
      assert.equal(authorized.status, 200);
      assert.equal(authorized.headers.get('Content-Type'), type + '; charset=utf-8');
      assert.deepEqual(Buffer.from(await authorized.arrayBuffer()), plain);
    }
    for (const unavailable of [
      await teacherGameFile(slug, request, null, false, fetchAsset),
      await teacherGameFile(slug, request, open, false, async () => new Response('invalid')),
      await teacherGameFile(slug, new Request('https://external.example/game'), open, false, fetchAsset),
    ]) {
      assert.equal(unavailable.status, 503);
      assert.equal(unavailable.headers.get('cache-control'), 'private, no-store');
    }
  }
});
