#!/usr/bin/env node
/**
 * After a publish: check, as an anonymous visitor, that the paid teacher files
 * are not readable on the live site. Read-only: plain GET and POST requests
 * with no cookie; it signs in nowhere and changes nothing.
 *
 *   node tools/security/verify-teacher-files-live.mjs [--origin https://www.noamdoronmath.co.il]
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
const flag = process.argv.indexOf('--origin');
const origin = new URL(flag > 0 ? process.argv[flag + 1] : 'https://www.noamdoronmath.co.il').origin;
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

// 1. Old plain addresses.
const oldBank = `/teachers/word-content.${bank.bundleSha256}.json`;
{
  const { status, bytes } = await get(oldBank);
  check('old Word bank address', status === 404 && !startsWith(bytes, '{"version"'), `status ${status}, ${bytes.length} bytes`);
}
for (const name of answers) {
  const { status, bytes } = await get('/teachers/answers/' + name);
  check('old answer address ' + name.slice(0, 12), status === 404 && !startsWith(bytes, '%PDF-'), `status ${status}, ${bytes.length} bytes`);
}

// 2. Sealed copies: published, and not a PDF or JSON.
const sealedIds = [bank.bundleSha256, ...answers.slice(0, 3).map((name) => name.slice(0, 64))];
for (const id of sealedIds) {
  const { status, bytes } = await get(`/teachers/sealed/${id}.bin`);
  check('sealed copy ' + id.slice(0, 12), status === 200 && startsWith(bytes, 'NDTF1') && !Buffer.from(bytes).includes('%PDF-')
    && !Buffer.from(bytes).includes('gzipBase64'), `status ${status}, starts ${JSON.stringify(Buffer.from(bytes.subarray(0, 5)).toString('latin1'))}`);
}

// 3. The paid routes refuse an anonymous visitor.
{
  const { status, bytes } = await get('/api/teacherAnswerDocument?sha256=' + answers[0].slice(0, 64));
  check('answer route, not signed in', status === 401 && !startsWith(bytes, '%PDF-'), `status ${status}`);
}
{
  const { status } = await get('/api/teacherWordQuestions', { method: 'POST', body: JSON.stringify({ selection: [] }),
    headers: { 'content-type': 'application/json', origin } });
  check('Word route, not signed in', status === 401, `status ${status}`);
}

console.log(JSON.stringify({ origin, checks, failed: failures.length, status: failures.length ? 'FAIL' : 'PASS' }));
for (const line of failures.slice(0, 12)) console.log('  ' + line);
if (failures.length > 12) console.log(`  ... and ${failures.length - 12} more`);
process.exit(failures.length ? 1 : 0);
