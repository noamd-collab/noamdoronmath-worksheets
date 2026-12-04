import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../public/site-account-auth.js', import.meta.url), 'utf8');
const origin = 'https://worksheet.example.test';
const viewer = '/worksheet-viewer-noam.html?pdf=fixture';
const revisionKey = 'noam-site-account-revision';
const threads = ['noam-static-threads-v1:pdf-a', 'noam-edition-threads-v1:edition-b'];
const analysis = ['noam-static-analysis-v3-source-bound-20261030:pdf-a', 'noam-edition-analysis-v1:edition-b'];
const guestKey = 'noam-learning-guest-v1';

class MemoryStorage {
  private values = new Map<string, string>();
  get length() { return this.values.size; }
  key(index: number) { return [...this.values.keys()][index] ?? null; }
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}

type Account = { signOut(): Promise<void>; switchAccount(): Promise<void>; externalSignOut(): Promise<void>; sessionRefreshed(): void };

function openPage(localStorage: MemoryStorage, sessionStorage: MemoryStorage, path = viewer) {
  const navigations: string[] = [];
  const location = Object.assign(new URL(path, origin), {
    reload() { navigations.push(location.href); },
    replace(url: string) { navigations.push(new URL(url, origin).href); },
  });
  const document = Object.assign(new EventTarget(), {
    documentElement: { hidden: false }, hidden: false, querySelector: () => null,
  });
  const window = Object.assign(new EventTarget(), {
    localStorage, sessionStorage, navigator: {}, crypto: { randomUUID }, location,
    NoamGoogleClient: { auth: {
      onAuthStateChange() {},
      async signOut() { return { error: null }; },
      async signInWithOAuth() { navigations.push('fixture Google chooser'); return { error: null }; },
    } },
  });
  Object.assign(window, { top: window, self: window });
  async function fetch(path: string, init?: RequestInit) {
    assert.equal(path, '/api/teacherSession');
    const { action } = JSON.parse(String(init?.body));
    if (action === 'start') return Response.json({ redirectTo: origin + '/teachers/login' });
    if (action === 'expired') throw new TypeError('offline expiry request');
    assert.equal(action, 'logout');
    return Response.json({ ok: true });
  }
  runInNewContext(source, { window, document, location, localStorage, sessionStorage, Event, URL, URLSearchParams, fetch });
  return {
    api: (window as typeof window & { NoamSiteAuth: Account }).NoamSiteAuth,
    navigations,
    emit(type: string, fields: Record<string, unknown>) {
      window.dispatchEvent(Object.assign(new Event(type), fields));
    },
  };
}

function fillThreads(session: MemoryStorage, message: string) {
  for (const key of threads) session.setItem(key, message);
}

function threadValues(session: MemoryStorage) { return threads.map(key => session.getItem(key)); }

for (const action of ['signOut', 'switchAccount'] as const) {
  test(action + ' clears worksheet conversations, including a late write by the departing viewer', async () => {
    const local = new MemoryStorage(), tab = new MemoryStorage();
    local.setItem(guestKey, 'guest progress');
    const page = openPage(local, tab);
    fillThreads(tab, 'first learner');
    for (const key of analysis) tab.setItem(key, 'worksheet analysis');

    await page.api[action]();
    assert.deepEqual(threadValues(tab), [null, null]);
    page.emit('pagehide', { persisted: false });
    // A late viewer save after cleanup must not become a conversation in the next document.
    fillThreads(tab, 'late first learner write');
    const next = openPage(local, tab);
    assert.deepEqual(threadValues(tab), [null, null]);
    // The inline viewer reads stored messages before the deferred account script.
    assert.ok(next.navigations.includes(origin + viewer), 'discard already-hydrated conversation');
    assert.deepEqual(analysis.map(key => tab.getItem(key)), ['worksheet analysis', 'worksheet analysis']);
    assert.equal(local.getItem(guestKey), 'guest progress');
  });
}

test('an account change in a different tab reloads the open viewer and removes its conversations', async () => {
  const local = new MemoryStorage(), viewerTab = new MemoryStorage();
  const page = openPage(local, viewerTab);
  const chooser = openPage(local, new MemoryStorage(), '/worksheets');
  fillThreads(viewerTab, 'first learner');
  await chooser.api.switchAccount();
  page.emit('storage', { key: revisionKey, newValue: local.getItem(revisionKey), storageArea: local });
  assert.deepEqual(threadValues(viewerTab), [null, null]);
  assert.ok(page.navigations.includes(origin + viewer));
});

test('SDK sign-out clears both viewers even when the session endpoint is offline', async () => {
  const local = new MemoryStorage(), activeTab = new MemoryStorage(), otherTab = new MemoryStorage();
  const active = openPage(local, activeTab);
  const other = openPage(local, otherTab);
  fillThreads(activeTab, 'first learner’s conversation');
  fillThreads(otherTab, 'same learner, another worksheet');

  await assert.rejects(active.api.externalSignOut(), /offline expiry request/);
  assert.deepEqual(threadValues(activeTab), [null, null]);
  assert.ok(active.navigations.includes(origin + viewer));
  const nextRevision = local.getItem(revisionKey);
  assert.ok(nextRevision, 'notify tabs without an SDK sign-out listener');
  other.emit('storage', { key: revisionKey, newValue: nextRevision, storageArea: local });
  assert.deepEqual(threadValues(otherTab), [null, null]);
  assert.ok(other.navigations.includes(origin + viewer));
});

test('a cached viewer reloads after a change without erasing the next learner’s conversations', async () => {
  const local = new MemoryStorage(), tab = new MemoryStorage();
  const cached = openPage(local, tab);
  fillThreads(tab, 'first learner');
  cached.emit('pagehide', { persisted: true });
  const otherPage = openPage(local, tab, '/worksheets');
  await otherPage.api.signOut();
  openPage(local, tab);
  fillThreads(tab, 'next learner');

  cached.emit('pageshow', { persisted: true });
  assert.ok(cached.navigations.includes(origin + viewer));
  cached.emit('pagehide', { persisted: false });
  openPage(local, tab);
  assert.deepEqual(threadValues(tab), ['next learner', 'next learner']);
});

test('session refresh, Back and a fresh viewer preserve conversations for the same learner', () => {
  const local = new MemoryStorage(), tab = new MemoryStorage();
  const page = openPage(local, tab);
  fillThreads(tab, 'same learner');
  page.api.sessionRefreshed();
  page.emit('pagehide', { persisted: true });
  page.emit('pageshow', { persisted: true });
  openPage(local, tab);
  assert.deepEqual(threadValues(tab), ['same learner', 'same learner']);
});
