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

  /* Option A (shipped): person stays on the inline start, official G on the inline end.
     Option B is the other branch: this flag is true and the G replaces the person. */
  var googleMarkReplacesPerson = false;
  /* Google Identity sign-in branding bundle, Android + Web, Light, icon (April 2026).
     Button plate removed. viewBox is the official 20×20 G mask. Paths, gradient and colors are unchanged.
     https://developers.google.com/identity/branding-guidelines */
  var googleG = '<svg width="20" height="20" viewBox="10 10 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><mask id="mask0_ndgg" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="10" y="10" width="20" height="20"><path d="M29.3987 18.1814H19.9849V22.0445H25.3598C25.1286 23.294 24.4294 24.3596 23.3676 25.0712C22.4746 25.6716 21.3266 26.0211 19.9849 26.0211C17.3864 26.0211 15.1823 24.2666 14.3947 21.9004C14.1952 21.2989 14.0853 20.6599 14.0853 19.9983C14.0853 19.3367 14.1952 18.6966 14.3947 18.0962C15.1823 15.7311 17.3864 13.9755 19.9849 13.9755C21.4524 13.9755 22.767 14.4816 23.8039 15.4713L26.6653 12.6057C24.936 10.9908 22.6786 10 19.9849 10C16.0832 10 12.705 12.2414 11.0618 15.5076C10.383 16.8592 10 18.3834 10 19.9994C10 21.6155 10.383 23.1396 11.0618 24.4913C12.705 27.7597 16.0832 30 19.9849 30C22.6797 30 24.9485 29.1137 26.6018 27.5861C28.4887 25.8452 29.5732 23.2702 29.5732 20.2275C29.5732 19.5182 29.5131 18.835 29.3987 18.1825V18.1814Z" fill="#E94FFF"/></mask><g mask="url(#mask0_ndgg)"><g filter="url(#filter0_f_ndgg)"><g clip-path="url(#paint0_angular_ndgg_clip_path)"><g transform="matrix(0.00804129 -0.00805186 0.00804128 0.00805186 19.6819 19.7927)"><foreignObject x="-2105.64" y="-2105.64" width="4211.29" height="4211.29"><div xmlns="http://www.w3.org/1999/xhtml" style="background:conic-gradient(from 90deg,rgba(255, 70, 65, 1) 0deg,rgba(255, 70, 65, 1) 4.14555deg,rgba(49, 134, 255, 1) 39.154deg,rgba(49, 134, 255, 1) 72.0044deg,rgba(0, 165, 183, 1) 96.7463deg,rgba(14, 188, 95, 1) 120.897deg,rgba(14, 188, 95, 1) 154.722deg,rgba(108, 196, 0, 1) 179.136deg,rgba(255, 204, 0, 1) 203.588deg,rgba(255, 211, 20, 1) 226.915deg,rgba(255, 204, 0, 1) 251.688deg,rgba(255, 106, 43, 1) 273.129deg,rgba(253, 70, 65, 1) 289.305deg,rgba(255, 70, 65, 1) 359.593deg,rgba(255, 70, 65, 1) 360deg);height:100%;width:100%;opacity:1"></div></foreignObject></g></g><path d="M7.25922 19.7927C7.25922 12.6759 13.0209 6.90668 20.1283 6.90668C27.2357 6.90668 32.9973 12.6759 32.9973 19.7927C32.9973 26.9094 27.2357 32.6786 20.1283 32.6786C13.0209 32.6786 7.25921 26.9094 7.25922 19.7927Z"/></g><g filter="url(#filter1_f_ndgg)"><ellipse cx="20.0496" cy="20.2413" rx="5.39634" ry="2.83537" transform="rotate(24.4473 20.0496 20.2413)" fill="#3186FF"/></g><g filter="url(#filter2_f_ndgg)"><ellipse cx="33.3538" cy="18.2155" rx="7.43918" ry="3.09357" fill="#3186FF"/></g><g filter="url(#filter3_f_ndgg)"><ellipse cx="25.2744" cy="16.2195" rx="7.40854" ry="2.37805" fill="#FF4641"/></g><g filter="url(#filter4_f_ndgg)"><ellipse cx="29.5427" cy="12.9268" rx="7.40854" ry="2.37805" fill="#FF5B8B"/></g><g filter="url(#filter5_f_ndgg)"><ellipse cx="24.4817" cy="19.878" rx="8.5061" ry="3.10976" fill="#3186FF"/></g><g filter="url(#filter6_f_ndgg)"><ellipse cx="25.1842" cy="14.0197" rx="4.53882" ry="2.37805" transform="rotate(-28.6599 25.1842 14.0197)" fill="#FF4641"/></g></g><defs><filter id="filter0_f_ndgg" x="5.25922" y="4.90668" width="29.7381" height="29.772" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur stdDeviation="1" result="effect1_foregroundBlur_ndgg"/></filter><clipPath id="paint0_angular_ndgg_clip_path"><path d="M7.25922 19.7927C7.25922 12.6759 13.0209 6.90668 20.1283 6.90668C27.2357 6.90668 32.9973 12.6759 32.9973 19.7927C32.9973 26.9094 27.2357 32.6786 20.1283 32.6786C13.0209 32.6786 7.25921 26.9094 7.25922 19.7927Z"/></clipPath><filter id="filter1_f_ndgg" x="12.9977" y="14.828" width="14.1038" height="10.8265" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur stdDeviation="1" result="effect1_foregroundBlur_ndgg"/></filter><filter id="filter2_f_ndgg" x="23.9146" y="13.1219" width="18.8784" height="10.1871" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur stdDeviation="1" result="effect1_foregroundBlur_ndgg"/></filter><filter id="filter3_f_ndgg" x="15.8659" y="11.8415" width="18.8171" height="8.7561" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur stdDeviation="1" result="effect1_foregroundBlur_ndgg"/></filter><filter id="filter4_f_ndgg" x="20.1341" y="8.54878" width="18.8171" height="8.7561" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur stdDeviation="1" result="effect1_foregroundBlur_ndgg"/></filter><filter id="filter5_f_ndgg" x="13.9756" y="14.7683" width="21.0122" height="10.2195" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur stdDeviation="1" result="effect1_foregroundBlur_ndgg"/></filter><filter id="filter6_f_ndgg" x="19.0404" y="9.00419" width="12.2878" height="10.0309" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur stdDeviation="1" result="effect1_foregroundBlur_ndgg"/></filter></defs></svg>';

  function googleMark() {
    var mark = node('span', 'nd-account__google');
    mark.setAttribute('aria-hidden', 'true');
    mark.innerHTML = googleG;
    var svg = mark.firstElementChild;
    if (svg) {
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
    }
    return mark;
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
    var google = googleMark();
    if (googleMarkReplacesPerson) {
      google.classList.add('nd-account__google--replaces');
      trigger.append(google, icon, label, accountName);
    } else trigger.append(icon, label, accountName, google);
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
      google.hidden = signed;
      icon.hidden = googleMarkReplacesPerson && !signed;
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
