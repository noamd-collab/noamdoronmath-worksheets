/* Shared accessibility preferences for Noam's Wix site and worksheet pages. */
(function () {
  'use strict';
  // The Astro shell has its own button styling and document padding.
  var scriptSrc = '';
  try { scriptSrc = (document.currentScript && document.currentScript.getAttribute('src')) || ''; } catch (_) {}
  var astroShell = scriptSrc === '/noam-accessibility.js';
  function init() {
    if (document.getElementById('noam-accessibility')) return;
    const defaults = { text: 100, contrast: false, links: false, motion: false };
    // Follow the device until the visitor explicitly chooses motion for this
    // site. Legacy saved false values are not evidence of that choice.
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefs = { ...defaults, motionChosen: false, stopAnim: false, stopAnimChosen: false };
    try {
      const saved = JSON.parse(localStorage.getItem('noam-accessibility-v1') || '{}');
      prefs.text = [100,110,120,130,140,150].includes(saved.text) ? saved.text : 100;
      for (const key of ['contrast','links','motion']) prefs[key] = saved[key] === true;
      prefs.motionChosen = saved.motionChosen === true || saved.motion === true;
      if (saved.stopAnim === true || saved.stopAnim === false) {
        prefs.stopAnim = saved.stopAnim;
        prefs.stopAnimChosen = true;
      }
    } catch (_) { /* Preferences still work when storage is unavailable. */ }

    // JS loops call requestAnimationFrame by name. Hold those callbacks while
    // animations are stopped, then release them when the option is turned off.
    var nativeRaf = window.requestAnimationFrame.bind(window);
    var nativeCancel = window.cancelAnimationFrame.bind(window);
    var rafFrozen = false;
    var rafPending = new Map();
    window.requestAnimationFrame = function (cb) {
      var id = nativeRaf(function (ts) {
        if (rafFrozen) { rafPending.set(id, cb); return; }
        cb(ts);
      });
      return id;
    };
    window.cancelAnimationFrame = function (id) {
      rafPending.delete(id);
      nativeCancel(id);
    };
    function setRafFrozen(off) {
      rafFrozen = off;
      if (off) return;
      rafPending.forEach(function (cb, id) {
        rafPending.delete(id);
        nativeRaf(cb);
      });
    }
    function syncVideos(off) {
      document.querySelectorAll('video').forEach(function (video) {
        if (off) {
          if (!video.paused && !video.ended) {
            video.setAttribute('data-nd-was-playing', '1');
            video.pause();
          }
        } else if (video.getAttribute('data-nd-was-playing') === '1') {
          video.removeAttribute('data-nd-was-playing');
          var pending = video.play();
          if (pending && pending.catch) pending.catch(function () {});
        }
      });
    }

    const style = document.createElement('style');
    style.textContent = `
      html.noam-a11y-links a { text-decoration:underline!important; text-decoration-thickness:2px!important; text-underline-offset:3px!important; }
      html.noam-a11y-contrast body,
      html.noam-a11y-contrast body :is(main,section,article,header,footer,nav,aside,div,p,h1,h2,h3,h4,h5,h6,span,li,ul,ol,a,button,input,textarea,label) {
        color:#fff!important; background-color:#111!important; background-image:none!important;
        border-color:#fff!important; text-shadow:none!important;
      }
      html.noam-a11y-contrast a { color:#ffed75!important; }
      html.noam-a11y-motion *, html.noam-a11y-motion *::before, html.noam-a11y-motion *::after {
        animation:none!important; transition:none!important; scroll-behavior:auto!important;
      }
      html.nd-motion-off *, html.nd-motion-off *::before, html.nd-motion-off *::after {
        animation:none!important; animation-play-state:paused!important; transition:none!important;
      }
      @media print { #noam-accessibility { display:none!important; } }
      /* Reserve the corner on pages that still scroll the window.
         exact-site phones zero this padding and scroll .exact-frame. */
      @media (max-width: 800px) {
        html.noam-a11y-pad body {
          padding-bottom: calc(128px + env(safe-area-inset-bottom, 0px));
          scroll-padding-bottom: calc(128px + env(safe-area-inset-bottom, 0px));
        }
      }
      @media (min-width: 801px) {
        html.noam-a11y-pad body {
          padding-bottom: calc(64px + env(safe-area-inset-bottom, 0px));
          scroll-padding-bottom: calc(64px + env(safe-area-inset-bottom, 0px));
        }
      }
      @media print {
        html.noam-a11y-pad body { padding-bottom: 0 !important; scroll-padding-bottom: 0 !important; }
      }
    `;
    document.head.appendChild(style);
    const host = document.createElement('div');
    host.id = 'noam-accessibility';
    document.documentElement.classList.toggle('noam-a11y-pad', astroShell);
    const root = host.attachShadow({mode:'open'});
    root.innerHTML = `
      <style>
        :host {
          position:fixed; z-index:10000; width:max-content; height:max-content;
          left:calc(var(--a11y-left,0px) + max(calc(.06 * var(--a11y-width,100vw)), calc(26px + env(safe-area-inset-left,0px))));
          top:calc(var(--a11y-top,0px) + .4 * var(--a11y-height,100dvh));
          translate:-50% -50%;
          color-scheme:light; font:16px Arial,sans-serif; }
        /* Dragged by the visitor: the centre stays where it was dropped, as a
           share of the visible screen, and never closer than 30px to an edge. */
        :host([data-moved]) {
          left:calc(var(--a11y-left,0px) + clamp(30px, calc(var(--a11y-fx,.06) * var(--a11y-width,100vw)), calc(var(--a11y-width,100vw) - 30px)));
          top:calc(var(--a11y-top,0px) + clamp(30px, calc(var(--a11y-fy,.4) * var(--a11y-height,100dvh)), calc(var(--a11y-height,100dvh) - 30px)));
        }
        * { box-sizing:border-box; }
        button { font:700 16px Heebo,Arial,sans-serif; cursor:pointer; color:#22305a; background:#fff; border:2px solid #22305a; border-radius:18px 6px 20px 8px / 8px 20px 6px 18px; min-height:44px; padding:8px 12px; box-shadow:3px 3px 0 #e6a534; }
        button:focus-visible,a:focus-visible { outline:3px solid #1e605e; outline-offset:3px; }
        button[aria-pressed="true"] { color:#fff; background:#1e605e; border-color:#1e605e; box-shadow:3px 3px 0 #e5735c; }
        button:disabled { opacity:.45; cursor:default; }
        #launch { width:48px; height:48px; padding:8px; border-radius:18px 6px 20px 8px / 8px 20px 6px 18px; background:#2a7c7a; color:white; border:2px solid #22305a; box-shadow:3px 3px 0 #e6a534; display:grid; place-items:center; }
        #launch svg { width:28px; height:28px; }
        #launch { touch-action:none; cursor:grab; }
        :host([data-dragging]) #launch { cursor:grabbing; }
        :host-context(html.noam-a11y-pad) #launch {
          width:44px; height:44px; padding:8px;
          background:rgba(42,124,122,0.9); border-color:#22305a;
          box-shadow:3px 3px 0 rgba(230,165,52,0.85);
        }
        :host-context(html.noam-a11y-pad) #launch svg { width:22px; height:22px; }
        @media (min-width: 801px) {
          :host-context(html.noam-a11y-pad) #launch { width:48px; height:48px; background:#2a7c7a; border-color:#22305a; box-shadow:3px 3px 0 #e6a534; }
          :host-context(html.noam-a11y-pad) #launch svg { width:28px; height:28px; }
        }
        #stop-anim { border-radius:18px 6px 20px 8px / 8px 20px 6px 18px; }
        #stop-anim[aria-pressed="true"] { background:#a84434; border-color:#22305a; color:#fff; }
        /* Worksheet tools stay secondary to the question-level Ramzi controls. */
        :host-context(body.exact-viewer) #launch {
          width:44px; height:44px; padding:9px; border:1px solid #aab6c5;
          border-radius:12px; background:#fbfaf5; color:#1e605e; box-shadow:none;
        }
        :host-context(body.exact-viewer) #launch svg { width:24px; height:24px; }
        dialog { direction:rtl; position:fixed; inset:auto; margin:0;
          --panel-left:max(12px, env(safe-area-inset-left,0px), calc(.06 * var(--a11y-width,100vw) - 24px));
          left:calc(var(--a11y-left,0px) + var(--panel-left));
          top:calc(var(--a11y-top,0px) + .5 * var(--a11y-height,100dvh)); translate:0 -50%;
          width:min(330px, calc(var(--a11y-width,100vw) - var(--panel-left) - max(12px,env(safe-area-inset-right,0px))));
          max-height:calc(var(--a11y-height,100dvh) - 2 * max(12px,env(safe-area-inset-top,0px),env(safe-area-inset-bottom,0px))); overflow:auto; background:#fbfaf5; color:#22305a; border:2px solid #22305a; border-radius:22px 8px 26px 10px / 10px 26px 8px 22px; padding:16px; box-shadow:6px 6px 0 #e6a534; font:16px/1.5 Heebo,Arial,sans-serif; }
        dialog::backdrop { background:rgba(34,48,90,0.35); }
        header { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:12px; }
        h2 { font-size:21px; margin:0; }
        #close { padding:0; width:44px; font-size:24px; }
        .size { display:flex; align-items:center; justify-content:space-between; gap:8px; margin:8px 0 12px; }
        .size button { width:44px; padding:0; font-size:22px; }
        output { direction:ltr; font-weight:bold; }
        .option { display:block; width:100%; margin:8px 0; text-align:right; }
        #reset { width:100%; margin-top:8px; }
        p { margin:12px 0 0; font-size:13px; }
        @media(prefers-reduced-motion:reduce) { * { scroll-behavior:auto; } }
      </style>
      <button id="launch" type="button" aria-label="פתיחת תפריט נגישות" title="נגישות" aria-haspopup="dialog" aria-controls="menu" aria-expanded="false">
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="14" cy="5" r="2.5" fill="currentColor" stroke="none"/>
          <path d="M13 10v10h10l4 7M13 14h8M9 15a8 8 0 1 0 11 10"/>
        </svg>
      </button>
      <dialog id="menu" aria-labelledby="title">
        <header><h2 id="title">כלי נגישות</h2><button id="close" type="button" aria-label="סגירת תפריט הנגישות">×</button></header>
        <div id="text-label">גודל טקסט באתר</div>
        <div class="size" role="group" aria-labelledby="text-label">
          <button id="increase" type="button" aria-label="הגדלת טקסט">+</button>
          <output id="size" aria-live="polite">100%</output>
          <button id="decrease" type="button" aria-label="הקטנת טקסט">−</button>
        </div>
        <button class="option" data-pref="contrast" type="button" aria-pressed="false">ניגודיות גבוהה</button>
        <button class="option" data-pref="links" type="button" aria-pressed="false">הדגשת קישורים</button>
        <button class="option" data-pref="motion" type="button" aria-pressed="false">הפחתת תנועה</button>
        <button class="option" id="stop-anim" type="button" aria-pressed="false">עצירת אנימציות</button>
        <button id="reset" type="button">איפוס הגדרות</button>
        <p>ההעדפות נשמרות בדפדפן עבור אתר זה. להגדלת דף העבודה עצמו השתמשו בסליידר הזום של הדף.</p>
        <p>אפשר לגרור את כפתור הנגישות לכל מקום במסך. איפוס ההגדרות מחזיר אותו למקומו.</p>
      </dialog>
    `;
    // Pinch zoom and the software keyboard change the visible part of the layout viewport.
    const viewport = window.visualViewport;
    if (viewport) {
      function syncViewport() {
        host.style.setProperty('--a11y-left', viewport.offsetLeft + 'px');
        host.style.setProperty('--a11y-top', viewport.offsetTop + 'px');
        host.style.setProperty('--a11y-width', viewport.width + 'px');
        host.style.setProperty('--a11y-height', viewport.height + 'px');
      }
      syncViewport();
      viewport.addEventListener('resize', syncViewport);
      viewport.addEventListener('scroll', syncViewport);
    }
    document.body.appendChild(host);
    const dialog = root.getElementById('menu');
    const launch = root.getElementById('launch');

    // The button can be dragged anywhere on the screen, so it never has to
    // stay over a price, a link or a form. The place is kept in this browser.
    const POS_KEY = 'noam-accessibility-pos-v1';
    function placeAt(fx, fy) {
      host.style.setProperty('--a11y-fx', String(fx));
      host.style.setProperty('--a11y-fy', String(fy));
      host.setAttribute('data-moved', '');
    }
    function clearPlace() {
      host.style.removeProperty('--a11y-fx');
      host.style.removeProperty('--a11y-fy');
      host.removeAttribute('data-moved');
      try { localStorage.setItem(POS_KEY, ''); } catch (_) {}
    }
    try {
      const pos = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
      if (pos && pos.x >= 0 && pos.x <= 1 && pos.y >= 0 && pos.y <= 1) placeAt(pos.x, pos.y);
    } catch (_) { /* The button stays in its usual place. */ }
    let drag = null;
    let draggedAt = 0;
    function visibleBox() {
      const v = window.visualViewport;
      return v ? { left: v.offsetLeft, top: v.offsetTop, width: v.width, height: v.height }
        : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    }
    launch.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moving: false, fx: 0, fy: 0 };
      try { launch.setPointerCapture(event.pointerId); } catch (_) {}
    });
    launch.addEventListener('pointermove', (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      // A small slip of the finger is still a tap that opens the menu.
      if (!drag.moving && Math.abs(event.clientX - drag.x) + Math.abs(event.clientY - drag.y) < 8) return;
      drag.moving = true;
      host.setAttribute('data-dragging', '');
      event.preventDefault();
      const box = visibleBox();
      drag.fx = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
      drag.fy = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
      placeAt(drag.fx, drag.fy);
    });
    function endDrag(event) {
      if (!drag || event.pointerId !== drag.id) return;
      if (drag.moving) {
        draggedAt = Date.now();
        try { localStorage.setItem(POS_KEY, JSON.stringify({ x: drag.fx, y: drag.fy })); } catch (_) {}
      }
      host.removeAttribute('data-dragging');
      drag = null;
    }
    launch.addEventListener('pointerup', endDrag);
    launch.addEventListener('pointercancel', endDrag);

    launch.addEventListener('click', () => {
      // The click that ends a drag does not open the menu.
      if (draggedAt && Date.now() - draggedAt < 500) { draggedAt = 0; return; }
      dialog.showModal();
      launch.setAttribute('aria-expanded','true');
      root.getElementById('close').focus();
    });
    root.getElementById('close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { launch.setAttribute('aria-expanded','false'); launch.focus(); });

    // Snapshot the original computed font sizes before scaling, including nested spans.
    const original = new Map();
    const selector = 'p,h1,h2,h3,h4,h5,h6,a,button,span,label,li,input,textarea,td,th,legend,summary';
    function scaleText() {
      // Measure at the original size so new children never inherit a doubled scale.
      for (const [el, info] of original) {
        if (!el.isConnected) { original.delete(el); continue; }
        if (info.value) el.style.setProperty('font-size',info.value,info.priority);
        else el.style.removeProperty('font-size');
      }
      const elements = Array.from(document.querySelectorAll(selector)).filter(el =>
        !el.closest('#noam-accessibility,svg,math,.noam-question-pin') && el.getClientRects().length);
      for (const el of elements) {
        if (!original.has(el)) original.set(el, {
          pixels:parseFloat(getComputedStyle(el).fontSize),
          value:el.style.getPropertyValue('font-size'),
          priority:el.style.getPropertyPriority('font-size')
        });
        else original.get(el).pixels = parseFloat(getComputedStyle(el).fontSize);
      }
      for (const [el, info] of original) {
        if (!el.isConnected) { original.delete(el); continue; }
        if (prefs.text === 100) {
          if (info.value) el.style.setProperty('font-size',info.value,info.priority);
          else el.style.removeProperty('font-size');
        } else el.style.setProperty('font-size',(info.pixels*prefs.text/100)+'px','important');
      }
      if (prefs.text === 100) original.clear();
    }
    function motionReduced() {
      // Lesson animations are the content, so they play unless the visitor
      // turns motion off on this site. Safari reports the macOS "Reduce motion"
      // setting, which otherwise left every animation static there.
      return prefs.motionChosen ? prefs.motion : false;
    }
    function apply(save) {
      var stopOn = prefs.stopAnim === true;
      var reduceOn = motionReduced();
      // This explicit opt-in also releases CSS rules that honor the OS default.
      document.documentElement.classList.toggle('nd-motion-enabled', !reduceOn && !stopOn);
      for (const key of ['contrast','links','motion']) {
        var on = prefs[key] === true;
        if (key === 'motion') on = reduceOn || stopOn;
        document.documentElement.classList.toggle('noam-a11y-'+key, on);
        root.querySelector('[data-pref="'+key+'"]').setAttribute('aria-pressed', String(key === 'motion' ? reduceOn : prefs[key] === true));
      }
      document.documentElement.classList.toggle('nd-motion-off', stopOn);
      root.getElementById('stop-anim').setAttribute('aria-pressed', String(stopOn));
      setRafFrozen(stopOn);
      syncVideos(stopOn);
      root.getElementById('size').textContent = prefs.text+'%';
      root.getElementById('increase').disabled = prefs.text >= 150;
      root.getElementById('decrease').disabled = prefs.text <= 100;
      scaleText();
      if (save) {
        try {
          var stored = { text: prefs.text, contrast: prefs.contrast, links: prefs.links, motion: prefs.motion };
          if (prefs.motionChosen) stored.motionChosen = true;
          if (prefs.stopAnimChosen) stored.stopAnim = stopOn;
          localStorage.setItem('noam-accessibility-v1', JSON.stringify(stored));
        } catch (_) {}
      }
      window.dispatchEvent(new CustomEvent('nd:motion-off', { detail: { off: stopOn || reduceOn } }));
    }
    root.getElementById('increase').addEventListener('click', () => { prefs.text = Math.min(150,prefs.text+10); apply(true); });
    root.getElementById('decrease').addEventListener('click', () => { prefs.text = Math.max(100,prefs.text-10); apply(true); });
    root.querySelectorAll('[data-pref]').forEach(button => button.addEventListener('click', () => {
      const key = button.dataset.pref;
      if (key === 'motion') { prefs.motion = !motionReduced(); prefs.motionChosen = true; }
      else prefs[key] = !prefs[key];
      apply(true);
    }));
    root.getElementById('stop-anim').addEventListener('click', () => {
      prefs.stopAnim = prefs.stopAnim !== true;
      prefs.stopAnimChosen = true;
      apply(true);
    });
    root.getElementById('reset').addEventListener('click', () => {
      prefs = { ...defaults, motionChosen: false, stopAnim: false, stopAnimChosen: false };
      clearPlace();
      apply(true);
    });
    reducedMotion.addEventListener('change', () => apply(false));
    let scheduled = false;
    new MutationObserver(() => {
      if (prefs.text === 100 || scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => { scheduled = false; scaleText(); });
    }).observe(document.body,{childList:true,subtree:true});
    apply(false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
