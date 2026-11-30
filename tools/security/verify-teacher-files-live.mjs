#!/usr/bin/env node
/**
 * After a publish: check, as an anonymous visitor, that the paid teacher files
 * are not readable on the live site. Read-only: plain GET and POST requests
 * with no cookie; it signs in nowhere and changes nothing.
 *
 *   node tools/security/verify-teacher-files-live.mjs [--origin <url>]... [--key-file <private-key-file>]
 *
 * --origin may be repeated. The default is the production site. Old Wix preview
 * hosts (<id>-noam-math-astro-poc-....wix-site-host.com) keep serving the build
 * they were made from, so check each one that is still alive as well.
 * --key-file: also open one published sealed file with the local private key,
 * to confirm the key file matches the public key the site was built with. The
 * key is read locally and never sent or printed.
 *
 * Checks:
 *   1. every old plain address (answer PDFs, the Word bank) answers 404;
 *   2. the sealed copies are published and are not readable files;
 *   3. the two paid routes refuse a visitor who is not signed in.
 * Exit code 0 only when every check passes.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = join(dirname(fileURLToPath(import.meta.url)), '../../headless/astro-poc');
const args = process.argv.slice(2);
const values = (name) => args.flatMap((arg, index) => (arg === name && args[index + 1] ? [args[index + 1]] : []));
const origins = values('--origin').map((value) => new URL(value).origin);
if (!origins.length) origins.push('https://www.noamdoronmath.co.il');
const keyFile = values('--key-file')[0];
let origin = origins[0];
const answers = readdirSync(join(app, 'teacher-files/answers')).filter((name) => /^[a-f0-9]{64}\.pdf$/.test(name)).sort();
const bank = JSON.parse(readFileSync(join(app, 'src/data/teacher-word-descriptor.json'), 'utf8'));
const failures = [];
let checks = 0;

async function get(path, init = {}) {
  const response = await fetch(origin + path, { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(30000), ...init });
  const bytes = new Uint8Array(await response.arrayBuffer());
  return { status: response.status, bytes };
}
const startsWith = (bytes, text) => Buffer.from(bytes.subarray(0, text.length)).toString('latin1') === text;
function check(label, ok, detail) {
  checks++;
  if (!ok) failures.push(`${label}: ${detail}`);
}

for (origin of origins) {
  const tag = origins.length > 1 ? new URL(origin).host.slice(0, 22) + ' | ' : '';
  // 1. Old plain addresses.
  const oldBank = `/teachers/word-content.${bank.bundleSha256}.json`;
  {
    const { status, bytes } = await get(oldBank);
    check(tag + 'old Word bank address', status === 404 && !startsWith(bytes, '{"version"'), `status ${status}, ${bytes.length} bytes`);
  }
  for (const name of answers) {
    const { status, bytes } = await get('/teachers/answers/' + name);
    check(tag + 'old answer address ' + name.slice(0, 12), status === 404 && !startsWith(bytes, '%PDF-'), `status ${status}, ${bytes.length} bytes`);
  }

  // 2. Sealed copies: published, and not a PDF or JSON.
  const sealedIds = [bank.bundleSha256, ...answers.slice(0, 3).map((name) => name.slice(0, 64))];
  for (const id of sealedIds) {
    const { status, bytes } = await get(`/teachers/sealed/${id}.bin`);
    check(tag + 'sealed copy ' + id.slice(0, 12), status === 200 && startsWith(bytes, 'NDTF1') && !Buffer.from(bytes).includes('%PDF-')
      && !Buffer.from(bytes).includes('gzipBase64'), `status ${status}, starts ${JSON.stringify(Buffer.from(bytes.subarray(0, 5)).toString('latin1'))}`);
  }

  // 3. The paid routes refuse an anonymous visitor.
  {
    const { status, bytes } = await get('/api/teacherAnswerDocument?sha256=' + answers[0].slice(0, 64));
    check(tag + 'answer route, not signed in', status === 401 && !startsWith(bytes, '%PDF-'), `status ${status}`);
  }
  {
    const { status } = await get('/api/teacherWordQuestions', { method: 'POST', body: JSON.stringify({ selection: [] }),
      headers: { 'content-type': 'application/json', origin } });
    check(tag + 'Word route, not signed in', status === 401, `status ${status}`);
  }


  // Optional: the local private key opens a published sealed file.
  if (keyFile) {
    const id = answers[0].slice(0, 64);
    const { status, bytes } = await get(`/teachers/sealed/${id}.bin`);
    let opened = false;
    try {
      const [version, d, x, y] = readFileSync(keyFile, 'utf8').trim().split('.');
      if (version !== 'v1') throw new Error('key form');
      const curve = { name: 'ECDH', namedCurve: 'P-256' };
      const b64 = (part) => Buffer.from(part).toString('base64url');
      const secret = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d, x, y }, curve, false, ['deriveBits']);
      const point = bytes.subarray(5, 70);
      const oneTime = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: b64(point.subarray(1, 33)), y: b64(point.subarray(33, 65)) }, curve, false, []);
      const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: oneTime }, secret, 256);
      const material = await crypto.subtle.importKey('raw', shared, 'HKDF', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: point, info: new TextEncoder().encode('noam-teacher-files-v1') },
        material, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(70, 82), additionalData: new TextEncoder().encode(`NDTF1:answer-pdf:${id}`) }, key, bytes.subarray(82));
      opened = Buffer.from(await crypto.subtle.digest('SHA-256', plain)).toString('hex') === id;
    } catch { opened = false; }
    check(tag + 'local key opens a published sealed file', status === 200 && opened, `status ${status}, opened ${opened}`);
  }
}

console.log(JSON.stringify({ origins, checks, failed: failures.length, status: failures.length ? 'FAIL' : 'PASS' }));
for (const line of failures.slice(0, 12)) console.log('  ' + line);
if (failures.length > 12) console.log(`  ... and ${failures.length - 12} more`);
process.exit(failures.length ? 1 : 0);
