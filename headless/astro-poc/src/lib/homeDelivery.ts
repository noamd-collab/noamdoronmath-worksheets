/**
 * Homepage delivery tweaks. The visible page stays the same; only when
 * non-critical CSS and enhancement scripts start is changed.
 * Webinar and account styles stay render-blocking so the header does not jump.
 */

const IDLE_LOADER = `<script>
(function(){
  function loadIdle(){
    document.querySelectorAll('script[data-idle-src]').forEach(function(node){
      if (node.getAttribute('data-loaded') === '1') return;
      node.setAttribute('data-loaded', '1');
      var script = document.createElement('script');
      if (node.getAttribute('data-idle-module') === '1') script.type = 'module';
      else script.defer = true;
      script.src = node.getAttribute('data-idle-src');
      document.body.appendChild(script);
    });
  }
  function arm(){
    if ('requestIdleCallback' in window) requestIdleCallback(loadIdle, { timeout: 2000 });
    else setTimeout(loadIdle, 1);
  }
  ['pointerdown','keydown','touchstart'].forEach(function(name){
    window.addEventListener(name, loadIdle, { once: true, capture: true, passive: true });
  });
  if (document.readyState === 'complete') arm();
  else window.addEventListener('load', arm, { once: true });
})();
</script>`;

export function relaxHomepageHtml(html: string): string {
  // Stylesheets stay render-blocking. Applying them later moved the hero.
  let next = html.replace(
    /<script type="module" src="(\/_astro\/[^"]+)"><\/script>/g,
    '<script data-idle-module="1" data-idle-src="$1"></script>',
  );
  next = next.replace(
    /<script(?: is:inline)? src="(\/(?:site-account(?:-auth)?|noam-site-companion)\.js[^"]*)" defer><\/script>/g,
    '<script data-idle-src="$1"></script>',
  );
  if (!next.includes('data-idle-src')) return next;
  return next.replace('</body>', `${IDLE_LOADER}</body>`);
}
