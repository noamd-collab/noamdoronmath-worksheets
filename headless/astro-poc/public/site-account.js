/* The header shows identity only. NoamSiteAuth owns the shared session and navigation. */
(function () {
  'use strict';
  if (window.self !== window.top) return;

  function node(tag, className, text) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function button(text, action) {
    var control = node('button', 'nd-account__action', text);
    control.type = 'button';
    control.dataset.accountAction = action;
    return control;
  }

  var dispose = function () {};
  function mount() {
    var host = document.querySelector('[data-site-account]');
    if (host && host.dataset.accountMounted === 'true') return;
    dispose();
    if (!host) return;

    host.dataset.accountMounted = 'true';
    host.dir = 'rtl';
    var listeners = new AbortController();
    var listen = { signal: listeners.signal };
    var trigger = node('button', 'nd-account__trigger');
    trigger.type = 'button';
    var icon = node('span', 'nd-account__icon');
    icon.setAttribute('aria-hidden', 'true');
    var label = node('span', 'nd-account__label');
    var accountName = node('bdi', 'nd-account__name');
    accountName.dir = 'auto';
    trigger.append(icon, label, accountName);
    var panel = node('div', 'nd-account__panel');
    panel.id = 'nd-site-account-options';
    panel.dir = 'rtl';
    panel.hidden = true;
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-label', 'אפשרויות חשבון');
    var nativePopover = typeof panel.showPopover === 'function';
    if (nativePopover) panel.setAttribute('popover', 'manual');
    trigger.setAttribute('aria-controls', panel.id);
    trigger.setAttribute('aria-expanded', 'false');
    var identity = node('bdi', 'nd-account__identity');
    identity.dir = 'auto';
    identity.dataset.accountIdentity = '';
    var change = button('החלף חשבון', 'switch');
    var logout = button('התנתק', 'logout');
    logout.className = 'nd-account__logout';
    var status = node('span', 'nd-account__status');
    status.id = 'nd-site-account-status';
    status.dataset.accountStatus = '';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    panel.append(identity, change, status);
    host.replaceChildren(trigger, panel, logout);

    var state = { status: 'loading', email: '' };
    var opened = false;
    var pending = false;
    var revision = 0;

    function signedIn() { return state.status === 'signed-in'; }

    function update() {
      var signed = signedIn();
      var checking = state.status === 'loading';
      host.dataset.accountState = state.status;
      var unavailable = state.status === 'unavailable';
      if (signed) label.textContent = 'מחובר';
      else if (checking) label.textContent = 'בודקים את החיבור…';
      else if (unavailable) label.textContent = 'בדוק שוב את החשבון';
      else label.textContent = 'התחבר לחשבון הגוגל שלך';
      accountName.textContent = signed ? state.displayName || state.email : '';
      accountName.hidden = !signed;
      if (unavailable) trigger.setAttribute('aria-describedby', status.id);
      else trigger.removeAttribute('aria-describedby');
      identity.textContent = signed ? state.email || 'חשבון מחובר' : '';
      identity.hidden = change.hidden = logout.hidden = !signed;
      trigger.disabled = checking;
      trigger.setAttribute('aria-label', signed ? 'מחובר, ' + accountName.textContent + ', אפשרויות חשבון' : label.textContent);
      trigger.title = trigger.getAttribute('aria-label');
      trigger.setAttribute('aria-busy', String(checking || pending));
      trigger.setAttribute('aria-disabled', String(checking || pending));
      change.setAttribute('aria-disabled', String(pending));
      logout.setAttribute('aria-disabled', String(pending));
      if (signed) {
        trigger.dataset.accountToggle = '';
        delete trigger.dataset.accountAction;
      } else {
        delete trigger.dataset.accountToggle;
        if (unavailable) trigger.dataset.accountAction = 'retry';
        else if (checking) delete trigger.dataset.accountAction;
        else trigger.dataset.accountAction = 'login';
      }
    }

    function position() {
      if (!opened) return;
      var anchor = trigger.getBoundingClientRect();
      var viewport = window.visualViewport;
      var xMin = (viewport ? viewport.offsetLeft : 0) + 8;
      var yMin = (viewport ? viewport.offsetTop : 0) + 8;
      var xMax = xMin + (viewport ? viewport.width : document.documentElement.clientWidth) - 16;
      var yMax = yMin + (viewport ? viewport.height : document.documentElement.clientHeight) - 16;
      panel.style.maxWidth = Math.max(0, xMax - xMin) + 'px';
      panel.style.maxHeight = Math.max(0, yMax - yMin) + 'px';
      var rect = panel.getBoundingClientRect();
      var above = anchor.top - rect.height - 6;
      var below = anchor.bottom + 6;
      var top = below + rect.height > yMax && above >= yMin ? above : below;
      panel.style.left = Math.max(xMin, Math.min(anchor.right - rect.width, xMax - rect.width)) + 'px';
      panel.style.top = Math.max(yMin, Math.min(top, yMax - rect.height)) + 'px';
    }

    function close(restoreFocus) {
      if (!opened) return;
      opened = false;
      if (nativePopover) panel.hidePopover();
      panel.hidden = true;
      if (!nativePopover) host.insertBefore(panel, logout);
      trigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus) trigger.focus();
    }

    function open(focusAction) {
      if (!opened) {
        opened = true;
        if (!nativePopover) document.body.append(panel);
        panel.hidden = false;
        if (nativePopover) panel.showPopover();
        trigger.setAttribute('aria-expanded', 'true');
      }
      position();
      if (focusAction && signedIn()) change.focus();
    }

    function contains(target) {
      return host.contains(target) || panel.contains(target);
    }

    async function refresh(clearPrevious, showFailure) {
      var turn = ++revision;
      var refocus = clearPrevious && contains(document.activeElement);
      if (clearPrevious) {
        close(false);
        state = { status: 'loading', email: '' };
        status.textContent = '';
        update();
      }
      var next;
      try { next = await window.NoamSiteAuth.getState(); } catch (_) {}
      if (turn !== revision) return;
      var valid = next && (next.status === 'signed-in' || next.status === 'signed-out');
      state = valid ? next : { status: 'unavailable', email: '' };
      if (!valid) status.textContent = 'לא ניתן לבדוק כרגע אם החשבון מחובר.';
      update();
      if (refocus && (document.activeElement === document.body || contains(document.activeElement))) trigger.focus();
      if (showFailure && !valid && document.activeElement === trigger) open(false);
    }

    async function act(kind) {
      if (pending || state.status === 'loading') return;
      pending = true;
      status.textContent = '';
      update();
      try {
        var api = window.NoamSiteAuth;
        if (kind === 'login') await api.signIn();
        else if (kind === 'switch') await api.switchAccount();
        else await api.signOut();
        close(false);
      } catch (_) {
        // An earlier step may have already cleared the session. Read it before showing actions.
        await refresh(false);
        status.textContent = kind === 'logout' ? 'לא ניתן להשלים את ההתנתקות כרגע. נסו שוב.'
          : kind === 'switch' ? 'לא ניתן להשלים את החלפת החשבון כרגע. נסו שוב.'
          : 'לא ניתן לפתוח את הכניסה עם Google כרגע. נסו שוב.';
        open(false);
        if (!signedIn()) trigger.focus();
      } finally {
        pending = false;
        update();
      }
    }

    trigger.addEventListener('click', function () {
      if (pending) return;
      if (state.status === 'unavailable') { refresh(true, true); return; }
      if (state.status === 'signed-out') { act('login'); return; }
      if (!signedIn()) return;
      status.textContent = '';
      if (opened) close(false);
      else open(true);
    }, listen);
    change.addEventListener('click', function () { act('switch'); }, listen);
    logout.addEventListener('click', function () { close(false); act('logout'); }, listen);
    document.addEventListener('click', function (event) {
      if (opened && !contains(event.target)) close(false);
    }, listen);
    document.addEventListener('focusin', function (event) {
      if (opened && !contains(event.target)) close(false);
    }, listen);
    document.addEventListener('keydown', function (event) {
      if (!contains(event.target)) return;
      if (event.key === 'Escape' && opened) {
        event.preventDefault();
        event.stopPropagation();
        close(true);
      } else if (signedIn() && !pending && (event.target === trigger || panel.contains(event.target)) &&
          (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        event.preventDefault();
        open(true);
      } else if (opened && event.key === 'Tab' && event.target === change) {
        event.preventDefault();
        close(false);
        (event.shiftKey ? trigger : logout).focus();
      }
    }, listen);
    window.addEventListener('resize', position, listen);
    window.addEventListener('scroll', position, { capture: true, passive: true, signal: listeners.signal });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', position, listen);
      window.visualViewport.addEventListener('scroll', position, listen);
    }
    window.addEventListener('noam:account-changed', function () { refresh(true); }, listen);
    window.addEventListener('pagehide', function (event) {
      if (event.persisted) {
        ++revision;
        close(false);
        state = { status: 'loading', email: '' };
        status.textContent = '';
        update();
      }
    }, listen);
    window.addEventListener('pageshow', function (event) {
      if (event.persisted) { pending = false; refresh(true); }
    }, listen);
    dispose = function () {
      ++revision;
      close(false);
      listeners.abort();
      delete host.dataset.accountMounted;
    };
    update();
    refresh(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
  document.addEventListener('astro:page-load', mount);
})();
