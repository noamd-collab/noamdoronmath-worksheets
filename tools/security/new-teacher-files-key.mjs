#!/usr/bin/env node
/**
 * Make the key pair that seals the paid teacher files (see
 * headless/astro-poc/src/lib/teacherSealedFiles.ts).
 *
 *   node tools/security/new-teacher-files-key.mjs <private-key-file>
 *
 * The private half is written to <private-key-file> (mode 600, never
 * overwritten) and is never printed. It belongs in the Wix secret
 * NOAM_TEACHER_FILES_PRIVATE_KEY and nowhere else: not in the repository, a
 * chat, a log or a pull request.
 *
 * The public half is printed. Commit it as
 * headless/astro-poc/src/data/teacher-files-public-key.json. It is not secret.
 *
 * Changing the pair: commit the new public key, save the new private key in
 * Wix, then publish. Until the published site and the secret match, paid
 * teacher files answer "temporarily unavailable"; nothing is exposed.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createHash, webcrypto } from 'node:crypto';

const target = process.argv[2];
if (!target || process.argv.length !== 3) {
  console.error('Usage: node tools/security/new-teacher-files-key.mjs <private-key-file>');
  process.exit(2);
}
const part = /^[A-Za-z0-9_-]{43}$/;
const pair = await webcrypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
const jwk = await webcrypto.subtle.exportKey('jwk', pair.privateKey);
if (![jwk.d, jwk.x, jwk.y].every((value) => part.test(value ?? ''))) throw new Error('Unexpected key shape');
const file = resolve(target);
// Never inside a repository: one `git add -A` would publish the private key.
for (let dir = dirname(file); ; dir = dirname(dir)) {
  if (existsSync(resolve(dir, '.git'))) {
    console.error('Refusing to write the private key inside a git repository: ' + dir);
    process.exit(2);
  }
  if (dir === dirname(dir)) break;
}
mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
// 'wx' refuses to replace an existing key: losing the private half of a
// published public key would make the published files unreadable.
writeFileSync(file, `v1.${jwk.d}.${jwk.x}.${jwk.y}\n`, { mode: 0o600, flag: 'wx' });
const publicKey = `${jwk.x}.${jwk.y}`;
console.log(JSON.stringify({
  version: 1,
  algorithm: 'ECDH-P256 + HKDF-SHA256 + AES-256-GCM',
  keyId: createHash('sha256').update(publicKey).digest('hex').slice(0, 16),
  publicKey,
}, null, 2));
