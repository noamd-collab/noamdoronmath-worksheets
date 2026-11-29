/* The same disclosure serves the Astro site and the standalone learning and teacher pages. */
(function () {
  function initMenu() {
    var header = document.querySelector('.noam-main-header');
    var toggle = header && header.querySelector('[data-nav-toggle]');
    var panel = header && header.querySelector('[data-nav-panel]');
    if (!toggle || !panel || toggle.dataset.navReady) return;
    toggle.dataset.navReady = '1';

    function setOpen(open) {
      if (open) {
        var assistant = header.querySelector('[data-noam-ai-launch-slot] button[aria-expanded="true"]');
        if (assistant) assistant.click();
      }
      panel.toggleAttribute('data-open', open);
      if (open) panel.scrollTop = 0;
      toggle.setAttribute('aria-expanded', String(open));
    }
    function focusFirstLink() {
      var first = Array.from(panel.querySelectorAll('a[href]')).find(function (link) {
        return link.getClientRects().length;
      });
      if (first) first.focus();
    }
    toggle.addEventListener('click', function (event) {
      var open = !panel.hasAttribute('data-open');
      setOpen(open);
      if (open && event.detail === 0) focusFirstLink();
    });
    toggle.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown' || (event.key === 'Tab' && !event.shiftKey && panel.hasAttribute('data-open'))) {
        event.preventDefault();
        setOpen(true);
        focusFirstLink();
      }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && panel.hasAttribute('data-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
    function closeOutside(event) {
      if (panel.hasAttribute('data-open') && !panel.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
    }
    document.addEventListener('click', closeOutside);
    document.addEventListener('focusin', closeOutside);
    panel.addEventListener('click', function (event) {
      if (event.target.closest('a[href]')) setOpen(false);
    });
  }
  initMenu();
  document.addEventListener('astro:page-load', initMenu);
})();
