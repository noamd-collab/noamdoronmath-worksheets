import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { webcrypto } from 'node:crypto';

const source = readFileSync(new URL('../public/teachers/personal-drive.js', import.meta.url), 'utf8');
const scope = 'https://www.googleapis.com/auth/drive.file';
const base = 'https://drive.google.com/drive/folders/';
const folderMime = 'application/vnd.google-apps.folder';
const key = 'noam_teacher_drive_folder_url';
const teacher = 'teacher@example.com';
const pdf = { name: 'דף תרגול.pdf', blob: new Blob(['worksheet page'], { type: 'application/pdf' }) };
const word = { name: 'דף תרגול.docx', blob: new Blob(['worksheet word']) };
type Entry = { id: string; name: string; parents: string[]; appProperties: Record<string, string>; ownedByMe: boolean; shared: boolean; trashed: boolean; mimeType: string };
type OAuth = { client_id: string; scope: string; login_hint: string; include_granted_scopes: boolean; callback(r: Record<string, unknown>): void; error_callback(): void };
type Adapter = { prepare(): Promise<void>; connect(): Promise<string>; isConnected(): boolean; getFolderLink(): Promise<string | null>; saveFiles(files: typeof pdf[], key?: string): Promise<string>; disconnect(): void };
function json(body: unknown, status = 200) { return Response.json(body, { status }); }
function harness() {
  const data = {
    email: teacher, driveEmail: teacher, granted: scope, holdingPopup: false, callback: () => {}, popups: 0,
    metadata: {} as Record<string, string>, metadataWrites: [] as unknown[], entries: new Map<string, Entry>(),
    contents: new Map<string, string>(), requests: [] as { host: string; path: string; method: string }[],
    failAfterUpload: '', badLocation: false, expireNext: false, counter: 0,
  };
  const uploads = new Map<string, Entry>();
  const page = Object.assign(new EventTarget(), {
    NOAM_LEARNING_CONFIG: { url: 'https://sample.supabase.co', key: 'publishable' },
    NoamSiteAuth: { getState: () => Promise.resolve({ status: 'signed-in', email: data.email }), isChanging: () => false },
    NoamGoogleClient: { auth: {
      getSession: () => Promise.resolve({ data: { session: { access_token: 'site-session', user: { id: data.email, email: data.email, identities: [{ provider: 'google', identity_data: { email: data.email } }] } } } }),
      getUser: async (jwt: string) => { assert.equal(jwt, 'site-session'); return { data: { user: { id: data.email, user_metadata: data.metadata } } }; },
    } },
    google: { accounts: { oauth2: { initTokenClient(options: OAuth) {
      assert.match(options.client_id, /^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/);
      assert.equal(options.scope, scope); assert.equal(options.include_granted_scopes, false);
      assert.equal(options.login_hint, data.email);
      return { requestAccessToken() {
        data.popups++;
        data.callback = () => options.callback({ access_token: 'drive-token', expires_in: 3600, scope: data.granted });
        if (!data.holdingPopup) data.callback();
      } };
    } } } },
    NoamTeacherDrive: undefined as Adapter | undefined,
  });
  Object.assign(page, { self: page, top: page });
  const fetch = async (input: string, options: RequestInit) => {
    const url = new URL(input);
    const method = options.method || 'GET';
    const path = url.pathname;
    const auth = new Headers(options.headers).get('Authorization');
    data.requests.push({ host: url.host, path, method });
    assert.equal(options.credentials, 'omit'); assert.equal(options.redirect, 'error');
    if (url.origin === 'https://sample.supabase.co') {
      assert.equal(path, '/auth/v1/user'); assert.equal(method, 'PUT'); assert.equal(auth, 'Bearer site-session');
      const body = JSON.parse(String(options.body));
      assert.deepEqual(Object.keys(body.data), [key]); assert.equal(body.data[key], base + 'folder');
      data.metadata = body.data; data.metadataWrites.push(body); return json({ id: data.email });
    }
    assert.equal(url.origin, 'https://www.googleapis.com'); assert.equal(auth, 'Bearer drive-token');
    if (data.expireNext) { data.expireNext = false; return json({}, 401); }
    if (path === '/drive/v3/about') return json({ user: { emailAddress: data.driveEmail } });
    if (path === '/drive/v3/files/generateIds') return json({ ids: ['file' + ++data.counter] });
    if (path === '/drive/v3/files' && method === 'GET') {
      const q = url.searchParams.get('q') || '';
      assert(q.includes('trashed = false'));
      let files = [...data.entries.values()].filter(e => !e.trashed);
      if (q.includes("noamTeacherLibrary")) {
        assert(q.includes("'me' in owners")); files = files.filter(e => e.appProperties.noamTeacherLibrary === 'v1');
      } else {
        assert(q.includes("'folder' in parents")); const match = /noamTeacherSave' and value='([a-f0-9]{64})'/.exec(q); assert(match);
        files = files.filter(e => e.parents.includes('folder') && e.appProperties.noamTeacherSave === match[1]);
      }
      return json({ files });
    }
    if (path === '/drive/v3/files' && method === 'POST') {
      const metadata = JSON.parse(String(options.body)); assert.equal(metadata.mimeType, folderMime); assert.deepEqual(metadata.parents, ['root']);
      const entry: Entry = { ...metadata, id: 'folder', ownedByMe: true, shared: false, trashed: false };
      data.entries.set(entry.id, entry); return json(entry);
    }
    if (path.startsWith('/drive/v3/files/')) {
      const entry = data.entries.get(path.split('/').pop() || '');
      return entry ? json(entry) : json({}, 404);
    }
    assert.equal(path, '/upload/drive/v3/files');
    if (method === 'POST') {
      const metadata = JSON.parse(String(options.body)) as Entry;
      assert.deepEqual(metadata.parents, ['folder']); assert.equal(url.searchParams.get('uploadType'), 'resumable');
      if (data.entries.has(metadata.id)) return json({}, 409);
      uploads.set(metadata.id, metadata);
      const where = data.badLocation ? 'https://example.com/leak' : 'https://www.googleapis.com/upload/drive/v3/files?upload_id=' + metadata.id;
      return new Response(null, { status: 200, headers: { Location: where } });
    }
    const id = url.searchParams.get('upload_id') || ''; assert.equal(method, 'PUT');
    const metadata = uploads.get(id); assert(metadata);
    assert(options.body instanceof Blob);
    data.contents.set(metadata.name, await options.body.text());
    data.entries.set(id, { ...metadata, ownedByMe: true, shared: false, trashed: false });
    if (metadata.name === data.failAfterUpload) { data.failAfterUpload = ''; throw new Error('response lost'); }
    return json({ id });
  };
  runInNewContext(source, { window: page, fetch, navigator: {}, Blob, Event, AbortController, Date, URL, URLSearchParams, TextEncoder, crypto: webcrypto, setTimeout, clearTimeout });
  return { api: page.NoamTeacherDrive!, data, page };
}

test('connection is opt-in, checks Drive account, creates private folder and remembers only its URL', async () => {
  const { api, data } = harness();
  assert.equal(await api.getFolderLink(), null); assert.equal(data.popups, 0); assert.equal(data.requests.length, 0);
  await api.prepare(); assert.equal(data.popups, 0);
  assert.equal(await api.connect(), base + 'folder'); assert.equal(api.isConnected(), true);
  assert.equal(data.requests[0].path, '/drive/v3/about'); assert.equal(data.metadataWrites.length, 1);
  assert.equal(data.entries.size, 1);
  api.disconnect(); assert.equal(api.isConnected(), false); assert.equal(await api.getFolderLink(), base + 'folder');
  await assert.rejects(api.saveFiles([pdf]), { code: 'CONNECT' });
  await api.connect(); assert.equal(data.entries.size, 1); assert.equal(data.metadataWrites.length, 1);
});

test('a different Google account, denied scope or stale popup cannot read or save any library items', async () => {
  const { api, data, page } = harness();
  data.driveEmail = 'other@example.com';
  await assert.rejects(api.connect(), { code: 'WRONG_ACCOUNT' });
  assert.deepEqual(data.requests.map(r => r.path), ['/drive/v3/about']); assert.equal(data.metadataWrites.length, 0);
  data.granted = 'profile'; await assert.rejects(api.connect(), { code: 'CONSENT' }); assert.equal(data.requests.length, 1);
  data.granted = scope; data.holdingPopup = true; await api.prepare(); const old = api.connect();
  data.email = 'new@example.com'; page.dispatchEvent(new Event('noam:account-changed')); data.callback();
  await assert.rejects(old, { code: 'ACCOUNT_CHANGED' }); assert.equal(data.requests.length, 1);
});

test('uploads generated files to Drive only; a lost response during a batch can be retried without duplicates', async () => {
  const { api, data } = harness(); await api.connect(); data.failAfterUpload = word.name;
  await assert.rejects(api.saveFiles([pdf, word], 'print-1'), { code: 'DRIVE' });
  assert.equal(await api.saveFiles([pdf, word], 'print-1'), base + 'folder');
  assert.equal(data.entries.size, 3); assert.equal(data.counter, 2);
  assert.deepEqual([...data.contents.values()], ['worksheet page', 'worksheet word']);
  assert.equal(data.metadataWrites.length, 1);
});

test('a shared or foreign destination, unsafe redirect or expired grant fails before any file content leaves', async () => {
  const { api, data } = harness(); data.metadata[key] = 'https://example.com/file';
  assert.equal(await api.getFolderLink(), null);
  await api.connect(); const folder = data.entries.get('folder')!;
  folder.shared = true; await assert.rejects(api.saveFiles([pdf]), { code: 'FOLDER_PRIVATE' });
  folder.shared = false; folder.ownedByMe = false; await assert.rejects(api.saveFiles([pdf]), { code: 'FOLDER_PRIVATE' });
  folder.ownedByMe = true; data.badLocation = true; await assert.rejects(api.saveFiles([pdf]), { code: 'DRIVE' });
  assert.equal(data.contents.size, 0);
  data.expireNext = true; await assert.rejects(api.saveFiles([pdf]), { code: 'CONNECT' }); assert.equal(api.isConnected(), false);
});

test('Drive tokens are retired on account switch, cross-tab reset and page exit', async () => {
  const { api, data, page } = harness(); await api.connect();
  data.email = 'new@example.com';
  await assert.rejects(api.saveFiles([pdf]), { code: 'ACCOUNT_CHANGED' }); assert.equal(data.contents.size, 0);
  data.email = teacher; await api.connect();
  page.dispatchEvent(Object.assign(new Event('storage'), { key: 'noam-site-account-revision' }));
  assert.equal(api.isConnected(), false);
  await api.connect(); page.dispatchEvent(new Event('pagehide')); assert.equal(api.isConnected(), false);
});


test('a remembered folder shortcut retires on account changes even when GIS never loads; benign refresh keeps it', async () => {
  const { api, data, page } = harness();
  let resets = 0;
  page.addEventListener('noam:drive-disconnected', () => { resets++; });
  data.metadata[key] = base+'folder';
  assert.equal(await api.getFolderLink(), base+'folder');
  Object.assign(page,{google:undefined});
  await assert.rejects(api.prepare());
  page.dispatchEvent(new Event('noam:account-changed'));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(resets,0);
  data.email = 'another@example.com';
  page.dispatchEvent(new Event('noam:account-changed'));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(resets,1);
  await api.getFolderLink();
  page.dispatchEvent(Object.assign(new Event('storage'), {key:'noam-site-account-revision'}));
  assert.equal(resets,2);
  await api.getFolderLink();
  page.dispatchEvent(new Event('pagehide'));
  assert.equal(resets,3);
});
