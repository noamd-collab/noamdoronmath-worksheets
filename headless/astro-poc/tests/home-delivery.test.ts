import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { relaxHomepageHtml } from '../src/lib/homeDelivery.ts';

describe('homepage delivery', () => {
  it('keeps the markup and only changes when heavy files start', () => {
    const html = `<!doctype html><html><head>
<link rel="stylesheet" href="/site-account.css?v=1">
<link rel="stylesheet" href="/_astro/app.css">
<link rel="stylesheet" href="/webinar-banner.css?v=1">
</head><body>
<script type="module" src="/_astro/ExactMotion.astro_astro_type_script_index_0_lang.abc.js"></script>
<script src="/site-account.js?v=1" defer></script>
<script src="/noam-accessibility.js" defer></script>
</body></html>`;
    const out = relaxHomepageHtml(html);
    assert.match(out, /href="\/site-account\.css\?v=1"/);
    assert.match(out, /href="\/webinar-banner\.css\?v=1"/);
    assert.match(out, /href="\/_astro\/app\.css"/);
    assert.equal(out.includes('media="print"'), false);
    assert.match(out, /data-idle-module="1" data-idle-src="\/_astro\/ExactMotion/);
    assert.match(out, /data-idle-src="\/site-account\.js\?v=1"/);
    assert.match(out, /src="\/noam-accessibility\.js" defer/);
    assert.match(out, /requestIdleCallback/);
  });
});
