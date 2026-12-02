/**
 * Sealed teacher files.
 *
 * Wix hosting serves everything under `public/` before the site code runs, so a
 * file there cannot be gated. The paid teacher files (the answer PDFs and the
 * Word question bank) are therefore published only in sealed form: the build
 * encrypts each one to a public key, and only the site code, holding the
 * private key as a Wix secret, can open it after the paid-access check.
 *
 * The build needs no secret. It makes a fresh one-time key pair per run
 * (ECDH P-256), derives an AES-256-GCM key with HKDF-SHA-256, and stores the
 * one-time public key in each file's header.
 *
 * Layout: "NDTF1" | one-time public key (65 bytes, uncompressed point) |
 * nonce (12 bytes) | AES-GCM ciphertext and tag. The kind and the SHA-256 of
 * the plain bytes are bound in as additional data, so a sealed file cannot be
 * served under another id or as another kind.
 *
 * Only Web Crypto is used, with JWK key import, so the same code runs in the
 * Cloudflare worker, in the build script and in the unit tests.
 */

export type SealedKind = 'answer-pdf' | 'word-bank' | 'game';

export const SEALED_MAGIC = 'NDTF1';
export const SEALED_HEADER_BYTES = 5 + 65 + 12;
export const SEALED_TAG_BYTES = 16;
export const SEALED_OVERHEAD_BYTES = SEALED_HEADER_BYTES + SEALED_TAG_BYTES;
export const TEACHER_FILES_KEY_NAME = 'NOAM_TEACHER_FILES_PRIVATE_KEY';

const SHA256 = /^[a-f0-9]{64}$/;
const B64URL_32 = /^[A-Za-z0-9_-]{43}$/;
const CURVE = { name: 'ECDH', namedCurve: 'P-256' } as const;
const INFO = new TextEncoder().encode('noam-teacher-files-v1');
const MAGIC_BYTES = new TextEncoder().encode(SEALED_MAGIC);

/** The public address of a sealed file. The name is the SHA-256 of the plain bytes. */
export function sealedPath(sha256: string): string {
  if (!SHA256.test(sha256)) throw new Error('Invalid sealed file id');
  return `/teachers/sealed/${sha256}.bin`;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - (value.length % 4)) % 4);
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

function hex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function associatedData(kind: SealedKind, sha256: string): Uint8Array {
  return new TextEncoder().encode(`${SEALED_MAGIC}:${kind}:${sha256}`);
}

/** An uncompressed P-256 point (0x04 | x | y) as a public JWK. */
function pointToJwk(point: Uint8Array): JsonWebKey {
  if (point.length !== 65 || point[0] !== 4) throw new Error('Invalid public key');
  return { kty: 'EC', crv: 'P-256', x: toBase64Url(point.subarray(1, 33)), y: toBase64Url(point.subarray(33, 65)) };
}

function jwkToPoint(jwk: JsonWebKey): Uint8Array {
  if (!B64URL_32.test(jwk.x ?? '') || !B64URL_32.test(jwk.y ?? '')) throw new Error('Invalid public key');
  const point = new Uint8Array(65);
  point[0] = 4;
  point.set(fromBase64Url(jwk.x as string), 1);
  point.set(fromBase64Url(jwk.y as string), 33);
  return point;
}

function importPublicPoint(point: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey('jwk', pointToJwk(point), CURVE, false, []);
}

async function contentKey(
  privateKey: CryptoKey,
  publicKey: CryptoKey,
  oneTimePoint: Uint8Array,
  usage: 'encrypt' | 'decrypt'
): Promise<CryptoKey> {
  const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: publicKey }, privateKey, 256);
  const material = await crypto.subtle.importKey('raw', shared, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: oneTimePoint as BufferSource, info: INFO as BufferSource },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    [usage]
  );
}

/** The committed public half: `<x>.<y>`, each 32 bytes in base64url. */
export function parsePublicKey(value: string): Uint8Array {
  const [x, y, ...rest] = String(value ?? '').trim().split('.');
  if (rest.length || !B64URL_32.test(x ?? '') || !B64URL_32.test(y ?? '')) throw new Error('Invalid teacher files public key');
  return jwkToPoint({ x, y });
}

/**
 * The secret half, as saved in the Wix secret: `v1.<d>.<x>.<y>`, each part 32
 * bytes in base64url. Returns null when the value is absent or malformed, and
 * never throws, so a missing secret reads as "not available".
 */
function parsePrivateKey(value: string | null | undefined): JsonWebKey | null {
  const parts = String(value ?? '').trim().split('.');
  if (parts.length !== 4 || parts[0] !== 'v1' || !parts.slice(1).every((part) => B64URL_32.test(part))) return null;
  return { kty: 'EC', crv: 'P-256', d: parts[1], x: parts[2], y: parts[3] };
}

export type TeacherFilesKeyPair = { publicKey: string; privateKey: string };

/** Make a new key pair. Used once by tools/security/new-teacher-files-key.mjs and by tests. */
export async function generateTeacherFilesKeyPair(): Promise<TeacherFilesKeyPair> {
  const pair = (await crypto.subtle.generateKey(CURVE, true, ['deriveBits'])) as CryptoKeyPair;
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  if (!B64URL_32.test(jwk.d ?? '') || !B64URL_32.test(jwk.x ?? '') || !B64URL_32.test(jwk.y ?? '')) {
    throw new Error('Unexpected key shape');
  }
  return { publicKey: `${jwk.x}.${jwk.y}`, privateKey: `v1.${jwk.d}.${jwk.x}.${jwk.y}` };
}

export type TeacherFileSealer = (kind: SealedKind, plain: Uint8Array) => Promise<{ sha256: string; sealed: Uint8Array }>;

/** Build side. One one-time key pair per build; a fresh random nonce per file. */
export async function createTeacherFileSealer(publicKey: string): Promise<TeacherFileSealer> {
  const recipient = await importPublicPoint(parsePublicKey(publicKey));
  const oneTime = (await crypto.subtle.generateKey(CURVE, true, ['deriveBits'])) as CryptoKeyPair;
  const oneTimePoint = jwkToPoint(await crypto.subtle.exportKey('jwk', oneTime.publicKey));
  const key = await contentKey(oneTime.privateKey, recipient, oneTimePoint, 'encrypt');
  return async (kind, plain) => {
    const sha256 = hex(await crypto.subtle.digest('SHA-256', plain as BufferSource));
    const nonce = crypto.getRandomValues(new Uint8Array(12));
    const cipher = new Uint8Array(
      await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, additionalData: associatedData(kind, sha256) as BufferSource }, key, plain as BufferSource)
    );
    const sealed = new Uint8Array(SEALED_HEADER_BYTES + cipher.length);
    sealed.set(MAGIC_BYTES, 0);
    sealed.set(oneTimePoint, 5);
    sealed.set(nonce, 70);
    sealed.set(cipher, SEALED_HEADER_BYTES);
    return { sha256, sealed };
  };
}

export type TeacherFileOpener = (kind: SealedKind, sha256: string, sealed: ArrayBuffer | Uint8Array) => Promise<Uint8Array>;

/**
 * Site side. Returns null when the secret is absent or malformed. The opener
 * throws on anything that is not exactly the expected file: wrong key, wrong
 * kind, wrong id, changed bytes. It returns only bytes whose SHA-256 is `sha256`.
 */
export function createTeacherFileOpener(privateKey: string | null | undefined): TeacherFileOpener | null {
  const jwk = parsePrivateKey(privateKey);
  if (!jwk) return null;
  let imported: Promise<CryptoKey> | undefined;
  return async (kind, sha256, sealedInput) => {
    if (!SHA256.test(sha256)) throw new Error('Invalid sealed file id');
    const sealed = sealedInput instanceof Uint8Array ? sealedInput : new Uint8Array(sealedInput);
    if (sealed.length <= SEALED_OVERHEAD_BYTES || !MAGIC_BYTES.every((byte, index) => sealed[index] === byte)) {
      throw new Error('Not a sealed teacher file');
    }
    imported ??= crypto.subtle.importKey('jwk', jwk, CURVE, false, ['deriveBits']);
    let secret: CryptoKey;
    try { secret = await imported; } catch (error) { imported = undefined; throw error; }
    const oneTimePoint = sealed.slice(5, 70);
    const key = await contentKey(secret, await importPublicPoint(oneTimePoint), oneTimePoint, 'decrypt');
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: sealed.slice(70, SEALED_HEADER_BYTES), additionalData: associatedData(kind, sha256) as BufferSource },
      key,
      sealed.slice(SEALED_HEADER_BYTES)
    );
    if (hex(await crypto.subtle.digest('SHA-256', plain)) !== sha256) throw new Error('Sealed file content mismatch');
    return new Uint8Array(plain);
  };
}
