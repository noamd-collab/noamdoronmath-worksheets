/* Optional teacher-owned Google Drive library. Google access tokens live only in this tab. */
(function () {
  'use strict';
  if (window.NoamTeacherDrive || window.self !== window.top) return;
  const googleWebClientId = '105713563948-tnq1hhns58dbg846qr5alresoe3o45m8.apps.googleusercontent.com';
  const scope = 'https://www.googleapis.com/auth/drive.file';
  const api = 'https://www.googleapis.com/drive/v3';
  const folderMime = 'application/vnd.google-apps.folder';
  const folderName = 'נועם דורון מתמטיקה – דפי העבודה שלי';
  const folderBase = 'https://drive.google.com/drive/folders/';
  const metadataKey = 'noam_teacher_drive_folder_url';
  const folderFields = 'id,mimeType,trashed,ownedByMe,shared,appProperties';
  const marker = "appProperties has { key='noamTeacherLibrary' and value='v1' }";
  const validId = /^[A-Za-z0-9_-]{1,180}$/;
  const messages = {
    SIGN_IN: 'יש להתחבר מחדש לאזור המורים.',
    ACCOUNT_CHANGED: 'החשבון השתנה. יש להתחבר שוב לתיקייה.',
    WRONG_ACCOUNT: 'יש לבחור ב־Google Drive את חשבון Google המחובר לאזור המורים.',
    CONSENT: 'כדי לשמור בתיקייה יש לאשר ליישום גישה לקבצים שהוא יוצר.',
    SCHOOL_POLICY: 'מדיניות חשבון בית הספר מגבילה את החיבור ל־Google Drive. אפשר לפנות למנהל החשבון במוסד.',
    DRIVE_SETUP: 'החיבור ל־Google Drive אינו זמין בהגדרת האתר כרגע.',
    POPUP: 'חלון ההרשאה לא נפתח או נסגר. אפשר ללחוץ שוב על החיבור ל־Google Drive.',
    CONNECT: 'כדי לשמור יש להתחבר שוב ל־Google Drive.',
    FOLDER_PRIVATE: 'התיקייה אינה פרטית. יש לבדוק את הרשאות השיתוף שלה ב־Google Drive.',
    BUSY: 'פעולת שמירה כבר מתבצעת.',
    FILE: 'לא התקבל קובץ מוכן לשמירה.',
    DRIVE: 'לא ניתן להשלים את הפעולה ב־Google Drive כרגע. אפשר לנסות שוב.',
    REMEMBER: 'התיקייה מוכנה, אבל לא הצלחנו לשמור את הקישור בחשבון המורה. אפשר לנסות שוב.',
  };
  const error = code => Object.assign(new Error(messages[code]), { code });
  const normalize = value => typeof value === 'string' ? value.trim().toLowerCase() : '';
  let controller = new AbortController();
  let grant, prepared, knownTeacher, libraryLoad, connecting, saving;

  function clear() {
    const hadIdentity = !!(knownTeacher || prepared || grant || connecting || saving);
    controller.abort();
    controller = new AbortController();
    grant = prepared = knownTeacher = connecting = saving = null;
    if (hadIdentity) window.dispatchEvent(new Event('noam:drive-disconnected'));
  }
  function check(signal) {
    if (signal.aborted || window.NoamSiteAuth?.isChanging()) throw error('ACCOUNT_CHANGED');
  }
  window.addEventListener('pagehide', clear);
  window.addEventListener('storage', event => {
    if (event.key == null || event.key === 'noam-site-account-revision') clear();
  });
  window.addEventListener('noam:account-changed', () => {
    // Session refresh also raises this event. Keep an active grant only for the same teacher.
    const known = knownTeacher || prepared || grant;
    if (!known) return;
    const signal = controller.signal;
    identity(signal).then(current => {
      if (!signal.aborted && !sameTeacher(known, current)) clear();
    }).catch(() => { if (!signal.aborted) clear(); });
  });

  function sameTeacher(a, b) { return a.id === b.id && a.email === b.email; }
  async function identity(signal) {
    check(signal);
    const state = await window.NoamSiteAuth?.getState();
    const auth = window.NoamGoogleClient?.auth;
    if (state?.status !== 'signed-in' || !auth) throw error('SIGN_IN');
    const result = await auth.getSession();
    check(signal);
    const session = result.data?.session;
    const google = session?.user?.identities?.find(row => row.provider === 'google');
    const email = normalize(google?.identity_data?.email || session?.user?.email);
    if (result.error || !google || !session?.user?.id || !session.access_token || !email || email !== normalize(state.email)) {
      throw error('SIGN_IN');
    }
    const current = { id: session.user.id, email, access: session.access_token };
    const previous = knownTeacher || prepared || grant;
    if (previous && !sameTeacher(previous, current)) { clear(); throw error('ACCOUNT_CHANGED'); }
    return current;
  }

  function loadLibrary() {
    if (window.google?.accounts?.oauth2) return Promise.resolve();
    if (libraryLoad) return libraryLoad;
    libraryLoad = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      const timer = setTimeout(failed, 15000);
      function failed() {
        clearTimeout(timer); script.remove(); libraryLoad = null; reject(error('POPUP'));
      }
      script.onerror = failed;
      script.onload = () => {
        if (!window.google?.accounts?.oauth2) { failed(); return; }
        clearTimeout(timer); resolve();
      };
      document.head.appendChild(script);
    });
    return libraryLoad;
  }
  async function prepare() {
    const signal = controller.signal;
    const [current] = await Promise.all([identity(signal), loadLibrary()]);
    check(signal);
    prepared = { id: current.id, email: current.email };
  }
  function askGoogle(teacher, signal) {
    return new Promise((resolve, reject) => {
      const cancel = () => reject(error('ACCOUNT_CHANGED'));
      signal.addEventListener('abort', cancel, { once: true });
      function finish(fn, value) { signal.removeEventListener('abort', cancel); fn(value); }
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: googleWebClientId,
        scope, include_granted_scopes: false, login_hint: teacher.email,
        error_callback: () => finish(reject, error('POPUP')),
        callback: response => {
          if (response.error === 'admin_policy_enforced') { finish(reject, error('SCHOOL_POLICY')); return; }
          if (response.error === 'origin_mismatch' || response.error === 'invalid_client') { finish(reject, error('DRIVE_SETUP')); return; }
          if (response.error || !response.access_token || !response.scope?.split(/\s+/).includes(scope)
              || !(Number(response.expires_in) > 0)) {
            finish(reject, error('CONSENT')); return;
          }
          finish(resolve, { token: response.access_token, expires: Date.now() + Number(response.expires_in) * 1000 });
        },
      });
      try { client.requestAccessToken(); } catch (_) { finish(reject, error('POPUP')); }
    });
  }

  function liveGrant() {
    return !!grant && !window.NoamSiteAuth?.isChanging() && grant.expires > Date.now() + 5000;
  }
  async function driveResponse(auth, signal, url, method = 'GET', body, contentType) {
    check(signal);
    const headers = { Authorization: 'Bearer ' + auth.token };
    if (contentType) headers['Content-Type'] = contentType;
    let response;
    try {
      response = await fetch(url, { method, headers, body, signal, credentials: 'omit', redirect: 'error', cache: 'no-store' });
    } catch (_) { check(signal); throw error('DRIVE'); }
    check(signal);
    if (response.status === 401) {
      if (grant?.token === auth.token) grant = null;
      throw error('CONNECT');
    }
    if (!response.ok) {
      if (response.status === 403) {
        const reason = (await response.json().catch(() => null))?.error;
        if (reason?.errors?.some(item => item.reason === 'accessNotConfigured') || reason?.details?.some(item => item.reason === 'SERVICE_DISABLED')) {
          throw error('DRIVE_SETUP');
        }
        if (reason?.errors?.some(item => item.reason === 'domainPolicy')) throw error('SCHOOL_POLICY');
      }
      throw Object.assign(error('DRIVE'), { status: response.status });
    }
    return response;
  }
  async function drive(...args) { return (await driveResponse(...args)).json(); }
  function rememberedId(link) {
    if (typeof link !== 'string' || !link.startsWith(folderBase)) return null;
    const id = link.slice(folderBase.length);
    return validId.test(id) ? id : null;
  }
  async function readLink(teacher, signal) {
    const profile = await window.NoamGoogleClient.auth.getUser(teacher.access);
    check(signal);
    if (profile.error || profile.data?.user?.id !== teacher.id) throw error('SIGN_IN');
    const id = rememberedId(profile.data.user.user_metadata?.[metadataKey]);
    return id ? folderBase + id : null;
  }
  async function getFolderLink() {
    const signal = controller.signal;
    const teacher = await identity(signal);
    const link = await readLink(teacher, signal);
    if (!sameTeacher(teacher, await identity(signal))) { clear(); throw error('ACCOUNT_CHANGED'); }
    // A cached shortcut must retire on logout even if GIS is unavailable.
    knownTeacher = { id: teacher.id, email: teacher.email };
    return link;
  }
  async function remember(link, teacher, signal) {
    const cfg = window.NOAM_LEARNING_CONFIG;
    check(signal);
    // Bind the update to the verified account even if another tab changes the current session.
    const response = await fetch(cfg.url + '/auth/v1/user', { method: 'PUT', signal, credentials: 'omit', redirect: 'error',
      headers: { apikey: cfg.key, Authorization: 'Bearer ' + teacher.access, 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: { [metadataKey]: link } }) });
    check(signal);
    if (!response.ok || (await response.json()).id !== teacher.id) throw error('REMEMBER');
  }
  function privateFolder(file) {
    if (file.ownedByMe !== true || file.shared !== false) throw error('FOLDER_PRIVATE');
    return validId.test(file.id) && !file.trashed && file.mimeType === folderMime && file.appProperties?.noamTeacherLibrary === 'v1';
  }
  async function list(auth, signal, q, fields) {
    const rows = [];
    const params = new URLSearchParams({ q: 'trashed = false and ' + q, spaces: 'drive', corpora: 'user',
      fields: 'nextPageToken,files(' + fields + ')', pageSize: '100', orderBy: 'createdTime' });
    do {
      const result = await drive(auth, signal, api + '/files?' + params);
      rows.push(...(result.files || []));
      if (!result.nextPageToken) break;
      params.set('pageToken', result.nextPageToken);
    } while (true);
    return rows;
  }
  async function folder(auth, teacher, signal) {
    const remembered = await readLink(teacher, signal);
    const rows = await list(auth, signal, "'me' in owners and mimeType = '" + folderMime + "' and " + marker, folderFields);
    let f = rows.find(row => row.id === rememberedId(remembered)) || rows[0];
    if (!f) {
      f = await drive(auth, signal, api + '/files?fields=' + folderFields, 'POST',
        JSON.stringify({ name: folderName, mimeType: folderMime, parents: ['root'], appProperties: { noamTeacherLibrary: 'v1' } }), 'application/json');
    }
    if (!privateFolder(f)) throw error('FOLDER_PRIVATE');
    const link = folderBase + f.id;
    if (link !== remembered) await remember(link, teacher, signal);
    return f.id;
  }
  async function authorize(signal) {
    if (!prepared || !window.google?.accounts?.oauth2) await prepare();
    const expected = prepared;
    check(signal);
    const auth = await askGoogle(expected, signal);
    const current = await identity(signal);
    if (!sameTeacher(expected, current)) throw error('ACCOUNT_CHANGED');
    const about = await drive(auth, signal, api + '/about?fields=user(emailAddress)');
    if (normalize(about.user?.emailAddress) !== current.email) throw error('WRONG_ACCOUNT');
    const makeFolder = async () => {
      const latest = await identity(signal);
      if (!sameTeacher(current, latest)) throw error('ACCOUNT_CHANGED');
      return folder(auth, latest, signal);
    };
    const folderId = navigator.locks ? await navigator.locks.request('noam-drive-folder:' + current.id, { signal }, makeFolder) : await makeFolder();
    if (!sameTeacher(current, await identity(signal))) throw error('ACCOUNT_CHANGED');
    grant = { ...auth, id: current.id, email: current.email, folderId, uploadIds: new Map() };
    return folderBase + folderId;
  }
  function connect() {
    if (connecting) return connecting;
    if (saving) return Promise.reject(error('BUSY'));
    grant = null;
    const signal = controller.signal;
    connecting = authorize(signal).finally(() => { if (!signal.aborted) connecting = null; });
    return connecting;
  }

  async function fileKey(key, name) {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([key, name])));
    return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
  }
  async function upload(auth, signal, file, key) {
    const idempotency = await fileKey(key, file.name);
    const q = "'" + auth.folderId + "' in parents and appProperties has { key='noamTeacherSave' and value='" + idempotency + "' }";
    if ((await list(auth, signal, q, 'id')).length) return;
    let id = auth.uploadIds.get(idempotency);
    if (!id) {
      const result = await drive(auth, signal, api + '/files/generateIds?count=1&space=drive');
      id = result.ids?.[0];
      if (!validId.test(id || '')) throw error('DRIVE');
      auth.uploadIds.set(idempotency, id);
    }
    const mime = file.blob.type || 'application/octet-stream';
    const metadata = { id, name: file.name, mimeType: mime, parents: [auth.folderId], appProperties: { noamTeacherSave: idempotency } };
    try {
      // Teachers' long raster PDFs can exceed the 5 MB guidance for multipart uploads.
      const start = await driveResponse(auth, signal, 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id',
        'POST', JSON.stringify(metadata), 'application/json');
      const target = new URL(start.headers.get('Location') || '', 'https://www.googleapis.com');
      if (target.origin !== 'https://www.googleapis.com' || target.pathname !== '/upload/drive/v3/files'
          || target.username || target.password || !target.searchParams.get('upload_id')) throw error('DRIVE');
      const result = await drive(auth, signal, target.href, 'PUT', file.blob, mime);
      if (result.id !== id) throw error('DRIVE');
    } catch (e) {
      if (e.status !== 409) throw e;
      const existing = await drive(auth, signal, api + '/files/' + id + '?fields=parents,trashed,appProperties');
      if (existing.trashed || !existing.parents?.includes(auth.folderId) || existing.appProperties?.noamTeacherSave !== idempotency) throw e;
    }
    auth.uploadIds.delete(idempotency);
  }
  async function saveFiles(files, key) {
    if (saving) throw error('BUSY');
    if (!liveGrant()) throw error('CONNECT');
    if (!Array.isArray(files) || !files.length || files.some(f => typeof f?.name !== 'string' || !f.name.trim() || !(f.blob instanceof Blob) || !f.blob.size)
        || new Set(files.map(f => f.name)).size !== files.length) throw error('FILE');
    const signal = controller.signal, auth = grant;
    saving = true;
    try {
      const operationKey = key || crypto.randomUUID();
      const write = async () => {
        const teacher = await identity(signal);
        if (!sameTeacher(auth, teacher)) { clear(); throw error('ACCOUNT_CHANGED'); }
        const f = await drive(auth, signal, api + '/files/' + auth.folderId + '?fields=' + folderFields);
        if (!privateFolder(f)) throw error('FOLDER_PRIVATE');
        for (const file of files) await upload(auth, signal, file, operationKey);
        check(signal);
        return folderBase + auth.folderId;
      };
      if (!navigator.locks) return await write();
      const lockName = 'noam-drive-save:' + await fileKey(auth.id, operationKey);
      return await navigator.locks.request(lockName, { signal }, write);
    } finally { if (!signal.aborted) saving = false; }
  }

  window.NoamTeacherDrive = Object.freeze({ prepare, connect, getFolderLink, saveFiles, isConnected: liveGrant, disconnect: clear });
})();
