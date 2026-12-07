/* Optional private library, shared by the teacher tools. Load Google only after opening this panel. */
(() => {
  'use strict';
  if (window.NoamDriveLibrary) return;
  const instances = new WeakMap();
  const folderUrl = /^https:\/\/drive\.google\.com\/drive\/folders\/[A-Za-z0-9_-]{1,180}$/;

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }
  function mount(container, options = {}) {
    instances.get(container)?.destroy();
    const drive = window.NoamTeacherDrive;
    if (!drive) return { destroy() {} };
    if (!document.querySelector('link[data-teacher-drive-style]')) {
      const style = element('link');
      style.rel = 'stylesheet';
      style.href = '/teachers/personal-drive.css?v=20261207-1';
      style.setAttribute('data-teacher-drive-style', '');
      document.head.append(style);
    }
    const hasFiles = typeof options.getFiles === 'function';
    const panel = element('details');
    const summary = element('summary', hasFiles ? 'שמירת הדף ב־Google Drive שלי' : 'הדפים שלי ב־Google Drive');
    const explanation = element('p', 'החיבור ל־Google Drive הוא לבחירתך. באישור שלך, האתר יוכל ליצור תיקייה פרטית ולשמור ולפתוח את הקבצים שהוא יוצר בה. בחשבון המורה באתר יישמר רק הקישור לתיקייה. אפשר להמשיך ליצור ולהוריד דפים גם בלי לחבר את Drive.');
    const connect = element('button', 'חיבור התיקייה שלי ב־Google Drive');
    const save = element('button', 'שמירת הדף בתיקייה הפרטית שלי');
    const cancel = element('button', 'המשך בלי שמירה ל־Drive');
    const link = element('a', 'פתיחת תיקיית הדפים שלי ב־Google Drive');
    const status = element('p');
    const buttons = element('div');
    const inner = element('div');
    const automatic = element('input');
    automatic.type = 'checkbox';
    const automaticLabel = element('label');
    automaticLabel.append(automatic, ' לשמור את הדף הזה ב־Drive שלי אחרי שהוא יהיה מוכן. יש להשאיר את העמוד פתוח עד לסיום השמירה.');
    automaticLabel.hidden = true;
    panel.className = 'teacher-drive-panel';
    inner.className = 'teacher-drive-body';
    buttons.className = 'teacher-drive-actions';
    connect.type = save.type = cancel.type = 'button';
    connect.disabled = true;
    save.hidden = link.hidden = true;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    buttons.append(connect, save, cancel);
    inner.append(explanation, buttons, automaticLabel, link, status);
    panel.append(summary, inner);
    container.append(panel);
    let epoch = 0;
    let busy = false;
    let retryPreparation = false;
    const key = () => options.getKey?.();
    const valid = version => version === epoch && panel.isConnected && panel.open;

    function setLink(url) {
      link.hidden = !folderUrl.test(url || '');
      if (link.hidden) link.removeAttribute('href');
      else link.href = url;
    }
    function showActions() {
      const connected = drive.isConnected();
      connect.hidden = connected;
      save.hidden = !hasFiles || !connected;
      automaticLabel.hidden = !options.offerAutoSave || !connected;
      if (!connected) automatic.checked = false;
      connect.disabled = save.disabled = busy;
      cancel.disabled = busy;
    }
    function reset() {
      epoch++;
      busy = false;
      retryPreparation = false;
      automatic.checked = false;
      panel.open = false;
      status.textContent = '';
      setLink(null);
      showActions();
    }
    function fail(error, fallback) {
      return typeof error?.code === 'string' && typeof error?.message === 'string' ? error.message : fallback;
    }
    async function prepare() {
      const version = ++epoch;
      busy = true;
      status.textContent = '';
      connect.textContent = 'חיבור התיקייה שלי ב־Google Drive';
      showActions();
      try {
        const url = await drive.getFolderLink();
        if (!valid(version)) return;
        setLink(url);
        if (!drive.isConnected()) await drive.prepare();
        retryPreparation = false;
      } catch (error) {
        if (!valid(version)) return;
        retryPreparation = true;
        connect.textContent = 'טעינת אפשרות החיבור מחדש';
        status.textContent = fail(error, 'לא ניתן לטעון את החיבור ל־Drive כרגע. אפשר להמשיך בהורדה רגילה.');
      } finally {
        if (valid(version)) { busy = false; showActions(); }
      }
    }
    panel.addEventListener('toggle', () => {
      if (panel.open) void prepare();
      else { epoch++; busy = false; automatic.checked = false; setLink(null); }
    });
    connect.addEventListener('click', async () => {
      if (busy || !panel.open) return;
      if (retryPreparation) { await prepare(); return; }
      const version = epoch;
      busy = true;
      showActions();
      try {
        const url = await drive.connect();
        if (!valid(version)) return;
        setLink(url);
        status.textContent = 'התיקייה הפרטית שלך מחוברת.';
      } catch (error) {
        if (valid(version)) status.textContent = fail(error, 'החיבור לא הושלם. אפשר להמשיך בהורדה רגילה.');
      } finally {
        if (valid(version)) { busy = false; showActions(); }
      }
    });
    save.addEventListener('click', async () => {
      if (!hasFiles || busy || !panel.open || !drive.isConnected()) return;
      const version = epoch;
      const initialKey = key();
      busy = true;
      showActions();
      status.textContent = 'מכינים את הקבצים לשמירה בתיקייה שלך…';
      try {
        const files = await options.getFiles();
        if (!valid(version)) return;
        if (initialKey !== key() || !drive.isConnected()) {
          status.textContent = 'הדף או החשבון השתנו. יש לפתוח מחדש את אפשרות השמירה.';
          return;
        }
        status.textContent = 'מעלים לתיקייה הפרטית שלך…';
        const url = await drive.saveFiles(files, initialKey);
        if (!valid(version) || initialKey !== key()) return;
        setLink(url);
        status.textContent = files.map(f => f.name).join(' · ') + ' — השמירה בתיקייה שלך הושלמה.';
      } catch (error) {
        if (valid(version)) status.textContent = fail(error, 'השמירה לא הושלמה. אפשר לנסות שוב או להוריד את הקבצים למכשיר.');
      } finally {
        if (valid(version)) { busy = false; showActions(); }
      }
    });
    cancel.addEventListener('click', () => { reset(); summary.focus(); });
    window.addEventListener('noam:drive-disconnected', reset);
    const wantsAutoSave = () => Boolean(options.offerAutoSave && automatic.checked && panel.isConnected && panel.open && drive.isConnected());
    const handle = { wantsAutoSave, async saveIfChosen(files, logicalKey) {
      if (!wantsAutoSave()) return null;
      const version = epoch;
      busy = true;
      showActions();
      status.textContent = 'מעלים את הדף שבחרת לתיקייה שלך…';
      try {
        const url = await drive.saveFiles(files, logicalKey);
        if (!panel.isConnected || epoch !== version) return null;
        setLink(url);
        automatic.checked = false;
        status.textContent = 'הדף נשמר בתיקייה הפרטית שלך.';
        return url;
      } catch (error) {
        if (panel.isConnected && epoch === version) status.textContent = fail(error, 'השמירה ב־Drive לא הושלמה. הקבצים זמינים להורדה בעמוד.');
        throw error;
      } finally {
        if (panel.isConnected && epoch === version) { busy = false; showActions(); }
      }
    }, destroy() {
      epoch++;
      window.removeEventListener('noam:drive-disconnected', reset);
      panel.remove();
      instances.delete(container);
    } };
    instances.set(container, handle);
    return handle;
  }
  window.NoamDriveLibrary = Object.freeze({ mount });
  document.querySelectorAll('[data-teacher-drive-library]').forEach(container => mount(container));
})();
