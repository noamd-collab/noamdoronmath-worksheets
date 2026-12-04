/* Site identity uses the learning PKCE session and the server's HttpOnly cookie. */
(function () {
  'use strict';
  if (window.self !== window.top || window.NoamSiteAuth) return;
  var key = 'noam-learning-auth-v1', revisionKey = 'noam-site-account-revision';
  var scripts = {}, changing = false, clearedPrivate = false, sdkListener = false, accountRead, expiry;
  // The SDK removes the one-time code inside initialize(). Capture presence
  // only, before any consumer can create the shared client.
  var entry = new URL(location.href);
  var fragment = new URLSearchParams(entry.hash.slice(1));
  var cancelled = entry.searchParams.has('error') || fragment.has('error') || fragment.has('error_description');
  var oauthEntry = { callback: location.pathname === '/teachers/login' && (entry.searchParams.has('code') || cancelled || fragment.has('access_token')), cancelled: cancelled };
  entry = fragment = null;
  var protectedPage = /^\/(?:teachers(?:\/|$)|games(?:\/|$)|payment\/?$)/.test(location.pathname);
  var signedOutLanding = /^\/teachers\/?$/.test(location.pathname) ? '/teachers' : '/';
  var worksheetViewer = location.pathname === '/worksheet-viewer-noam.html';
  var threadRevisionKey = 'noam-worksheet-thread-revision';
  var retiredViewer = false, purgeThreadsOnHide = false;
  function stored(name) {
    try { return window.localStorage.getItem(name); } catch (_) { return null; }
  }
  function revision() { return stored(revisionKey); }
  function threadsMatchAccount() {
    try { return (window.sessionStorage.getItem(threadRevisionKey) || '') === (revision() || ''); }
    catch (_) { return true; }
  }
  function rememberThreadRevision(value) {
    try { window.sessionStorage.setItem(threadRevisionKey, value); } catch (_) {}
  }
  function removeWorksheetThreads() {
    var removed = false;
    try {
      var store = window.sessionStorage;
      for (var index = store.length - 1; index >= 0; index--) {
        var name = store.key(index);
        if (name && /^(?:noam-static-threads-v1:|noam-edition-threads-v1:)/.test(name)) {
          store.removeItem(name); removed = true;
        }
      }
    } catch (_) {}
    return removed;
  }
  function retireViewer() {
    retiredViewer = true;
    document.documentElement.hidden = true;
  }
  function forgetWorksheetHistory() {
    removeWorksheetThreads();
    if (worksheetViewer) {
      retireViewer();
      // An in-flight tutor reply can still save while OAuth is opening.
      // Purge again on departure and before the next document accepts history.
      purgeThreadsOnHide = true;
      rememberThreadRevision('discard');
    } else rememberThreadRevision(revision() || '');
  }
  function announce() { accountRead = null; window.dispatchEvent(new Event('noam:account-changed')); }
  function notifyTabs() {
    try { window.localStorage.setItem(revisionKey, window.crypto.randomUUID()); } catch (_) {}
    seenRevision = revision();
    forgetWorksheetHistory();
    announce();
  }
  function forgetDraft() {
    try {
      ['teacher-generation-draft-v1', 'noam-checkout-draft-v1', 'noam-subscription-cancel-result-v1'].forEach(function (name) {
        window.sessionStorage.removeItem(name);
      });
    } catch (_) {}
  }
  function onOtherAccount() {
    forgetDraft();
    // A restored old document may share its tab with the new user's saved chat.
    if (!threadsMatchAccount() || !revision()) forgetWorksheetHistory();
    else if (worksheetViewer) retireViewer();
    if (protectedPage || worksheetViewer) location.reload();
    else announce();
  }
  var seenRevision = revision();
  // This tab may have been away from the site when another tab changed users.
  if (!threadsMatchAccount()) {
    var hadThreads = removeWorksheetThreads();
    rememberThreadRevision(seenRevision || '');
    if (hadThreads && worksheetViewer) {
      // The viewer's inline script may have hydrated the old entries before defer.
      retireViewer(); purgeThreadsOnHide = true; location.reload();
    }
  }
  window.addEventListener('pagehide', function (event) {
    if (purgeThreadsOnHide) { removeWorksheetThreads(); purgeThreadsOnHide = false; }
    if (worksheetViewer && event.persisted) document.documentElement.hidden = true;
  });
  window.addEventListener('storage', function (event) {
    if ((event.key === revisionKey && seenRevision !== revision()) || event.key === null) {
      seenRevision = revision();
      onOtherAccount();
    }
  });
  window.addEventListener('pageshow', function (event) {
    if (!event.persisted) return;
    changing = false;
    if (clearedPrivate) location.replace(signedOutLanding);
    else if (seenRevision !== revision()) {
      seenRevision = revision();
      onOtherAccount();
    } else if (protectedPage || retiredViewer) location.reload();
    else {
      if (worksheetViewer) document.documentElement.hidden = false;
      announce();
    }
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && seenRevision !== revision()) {
      seenRevision = revision();
      onOtherAccount();
    }
  });

  function loadScript(src, ready) {
    if (ready()) return Promise.resolve();
    if (scripts[src]) return scripts[src];
    scripts[src] = new Promise(function (resolve, reject) {
      var script = Array.from(document.scripts).find(function (item) {
        try { var url = new URL(item.src); return url.origin === location.origin && url.pathname === src; }
        catch (_) { return false; }
      });
      var existing = !!script;
      if (!existing) { script = document.createElement('script'); script.src = src; }
      var timer = setTimeout(failed, 10000);
      function finish() {
        clearTimeout(timer);
        script.removeEventListener('load', loaded); script.removeEventListener('error', failed);
      }
      function loaded() { finish(); if (ready()) resolve(); else failed(); }
      function failed() { finish(); if (!existing) script.remove(); reject(new Error('AUTH_SCRIPT_UNAVAILABLE')); }
      script.addEventListener('load', loaded); script.addEventListener('error', failed);
      if (!existing) document.head.appendChild(script);
    }).catch(function (error) { delete scripts[src]; throw error; });
    return scripts[src];
  }
  function loadSdk() { return loadScript('/vendor/supabase-2.116.0.js', function () { return !!window.supabase; }); }
  async function getClient() {
    if (window.self !== window.top) throw new Error('AUTH_TOP_LEVEL_REQUIRED');
    if (!window.NoamGoogleClient) {
      await loadScript('/noam-learning-config.js', function () { return !!window.NOAM_LEARNING_CONFIG; });
      var config = window.NOAM_LEARNING_CONFIG;
      if (!config.googleEnabled || !config.url || !config.key) throw new Error('AUTH_UNAVAILABLE');
      await loadSdk();
      if (!window.NoamGoogleClient) window.NoamGoogleClient = window.supabase.createClient(config.url, config.key, {
        auth: { flowType: 'pkce', storageKey: key, detectSessionInUrl: location.pathname === '/teachers/login' || location.pathname === '/learning.html', persistSession: true, autoRefreshToken: true },
      });
    }
    var client = window.NoamGoogleClient;
    if (!sdkListener) {
      sdkListener = true;
      client.auth.onAuthStateChange(function (event) {
        if (changing) return;
        if (event === 'SIGNED_OUT') setTimeout(function () { externalSignOut().then(announce, announce); }, 0);
        else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') setTimeout(announce, 0);
      });
    }
    return client;
  }

  // All cookie writes, including a teacher workspace refresh, share one queue.
  // The browser lock also orders writes from other same-origin tabs.
  function exclusive(run) {
    var next = (window.NoamSessionMutation || Promise.resolve()).catch(function () {}).then(function () {
      return window.navigator && window.navigator.locks ? window.navigator.locks.request('noam-site-session', run) : run();
    });
    window.NoamSessionMutation = next;
    return next;
  }
  function requestSession(body) {
    return fetch('/api/teacherSession', { method: 'POST', credentials: 'same-origin', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  }
  function postSession(body) {
    var initialRevision = revision();
    return exclusive(async function () {
      if (body.accessToken && (changing || initialRevision !== revision())) throw new Error('ACCOUNT_CHANGED');
      if (body.accessToken && window.NoamGoogleClient) {
        var current = await window.NoamGoogleClient.auth.getSession();
        if (current.error || !current.data.session || current.data.session.access_token !== body.accessToken) throw new Error('ACCOUNT_CHANGED');
      }
      return requestSession(body);
    });
  }
  function externalSignOut() {
    if (expiry) return expiry;
    var initialRevision = revision();
    expiry = exclusive(async function () {
      if (changing || stored(key) || initialRevision !== revision()) return;
      forgetDraft();
      try { await requestSession({ action: 'expired' }); }
      finally {
        // The SDK has already dropped this identity, including offline.
        notifyTabs();
        if (worksheetViewer) location.reload();
      }
    }).finally(function () { expiry = null; });
    return expiry;
  }
  async function readState() {
    if (window.self !== window.top) return { status: 'unavailable', email: '' };
    try {
      var response;
      if (!changing && !document.querySelector('[data-teacher-auth]') && (window.NoamGoogleClient || stored(key))) {
        var client = await getClient();
        var result = await client.auth.getSession();
        if (result.error) throw result.error;
        if (result.data.session) response = await postSession({ action: 'identity', accessToken: result.data.session.access_token });
      }
      if (!response) response = await fetch('/api/teacherSession', { credentials: 'same-origin', cache: 'no-store' });
      var body = await response.json();
      if (response.ok && body.status === 'signed-in' && typeof body.email === 'string' && body.email) {
        if (body.identityChanged) {
          forgetDraft(); notifyTabs();
          if (protectedPage || worksheetViewer) location.reload();
        }
        return { status: body.status, email: body.email, displayName: body.displayName || body.email };
      }
      if ((response.ok && body.status === 'signed-out') || response.status === 401) return { status: 'signed-out', email: '' };
    } catch (_) {}
    return { status: 'unavailable', email: '' };
  }
  function getState() {
    if (accountRead) return accountRead;
    var read = readState().finally(function () { if (accountRead === read) accountRead = null; });
    accountRead = read;
    return read;
  }

  // Hold the same cross-tab lock until both logout steps finish. A waiting
  // refresh must observe the new revision before it can write a cookie.
  async function clear() {
    return exclusive(clearUnderLock);
  }
  async function clearUnderLock() {
    var response = await requestSession({ action: 'logout' });
    if (!response.ok) throw new Error('LOGOUT_FAILED');
    if (protectedPage) { clearedPrivate = true; document.documentElement.hidden = true; }
    forgetWorksheetHistory();
    var hasSession = !!stored(key);
    var cleanupError;
    try {
      if (hasSession || window.NoamGoogleClient) {
        var client = await getClient();
        var result = await client.auth.signOut({ scope: 'local' });
        if (result.error) throw result.error;
      }
    } catch (error) { cleanupError = error; }
    try {
      [key, key + '-code-verifier', key + '-user'].forEach(function (name) { window.localStorage.removeItem(name); });
    } catch (error) { if (cleanupError || hasSession) throw error; }
    forgetDraft();
    notifyTabs();
  }
  async function start(switching) {
    if (changing) return;
    changing = true;
    try {
      var client = await getClient();
      if (switching) await clear();
      var login = document.querySelector('[data-teacher-auth="login"]');
      var target = login ? login.getAttribute('data-return-to') : location.pathname + location.search;
      var response = await postSession({ action: 'start', siteAccount: true, returnTo: target });
      if (!response.ok) throw new Error('START_FAILED');
      var result = await response.json();
      if (result.redirectTo !== location.origin + '/teachers/login') throw new Error('INVALID_CALLBACK');
      var oauth = await client.auth.signInWithOAuth({ provider: 'google',
        options: { redirectTo: result.redirectTo, queryParams: { prompt: 'select_account' } } });
      if (oauth.error) throw oauth.error;
    } catch (error) { changing = false; if (clearedPrivate) location.replace(signedOutLanding); else if (retiredViewer) location.reload(); else announce(); throw error; }
  }
  async function signOut() {
    if (changing) return;
    changing = true;
    try {
      await clear();
      // Re-request a public page so no previous user's workspace remains visible.
      location.replace(protectedPage ? signedOutLanding : location.origin + location.pathname + location.search);
    } catch (error) { changing = false; if (clearedPrivate) location.replace(signedOutLanding); else if (retiredViewer) location.reload(); else announce(); throw error; }
  }
  window.NoamSiteAuth = {
    oauthEntry: oauthEntry, getState: getState, signIn: function () { return start(false); }, switchAccount: function () { return start(true); },
    signOut: signOut, loadSdk: loadSdk, postSession: postSession, isChanging: function () { return changing; },
    externalSignOut: externalSignOut, sessionEstablished: notifyTabs, sessionRefreshed: announce,
  };
})();
