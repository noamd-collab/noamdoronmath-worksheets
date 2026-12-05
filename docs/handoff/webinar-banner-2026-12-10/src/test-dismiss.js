// Playwright checks for the site snippet: dismiss, persistence, 3-iteration pulse.
const { chromium } = require('playwright-core');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const SRC = __dirname;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
};

function startServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      let rel = decodeURIComponent(u.pathname);
      if (rel === '/') rel = '/snippet-test.html';
      const file = path.normalize(path.join(SRC, rel));
      if (!file.startsWith(SRC)) { res.writeHead(403); res.end(); return; }
      fs.readFile(file, (err, data) => {
        if (err) { res.writeHead(404); res.end('not found'); return; }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
    server.on('error', reject);
  });
}

(async () => {
  const server = await startServer();
  const { port } = server.address();
  const origin = `http://127.0.0.1:${port}`;
  const url = origin + '/snippet-test.html';
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--font-render-hinting=none'],
  });
  const results = [];
  function ok(name, pass, detail) {
    results.push({ name, pass, detail });
    console.log((pass ? 'PASS' : 'FAIL'), name, detail || '');
  }

  // --- fresh context: banner visible, pulse is 3, then stops; click X hides ---
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 500 }, locale: 'he-IL' });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  const banner = page.locator('.nd-webinar-banner');
  ok('banner visible on first load', await banner.isVisible());
  const aria = await page.locator('.dismiss').getAttribute('aria-label');
  ok('aria-label', aria === 'סגירת הבאנר', aria);
  const pulse = await page.evaluate(() => {
    const logo = document.querySelector('.nd-webinar-banner .meet-sign .logo');
    const ring = document.querySelector('.nd-webinar-banner .meet-sign .pulse-ring');
    const csL = getComputedStyle(logo);
    const csR = getComputedStyle(ring);
    const hit = document.querySelector('.dismiss').getBoundingClientRect();
    const glyph = document.querySelector('.dismiss svg').getBoundingClientRect();
    return {
      logoIter: csL.animationIterationCount,
      ringIter: csR.animationIterationCount,
      hitW: Math.round(hit.width), hitH: Math.round(hit.height),
      glyphW: Math.round(glyph.width), glyphH: Math.round(glyph.height),
      hideAfter: document.querySelector('.nd-webinar-banner').getAttribute('data-hide-after'),
    };
  });
  ok('pulse iteration-count 3', pulse.logoIter === '3' && pulse.ringIter === '3', JSON.stringify({ logo: pulse.logoIter, ring: pulse.ringIter }));
  ok('tap target >= 44', pulse.hitW >= 44 && pulse.hitH >= 44, `${pulse.hitW}x${pulse.hitH}`);
  ok('glyph ~24', pulse.glyphW === 24 && pulse.glyphH === 24, `${pulse.glyphW}x${pulse.glyphH}`);
  ok('data-hide-after', pulse.hideAfter === '2026-12-10T20:15:00+02:00', pulse.hideAfter);

  await page.waitForTimeout(5600);
  const after = await page.evaluate(() => {
    const anims = document.getAnimations().filter((a) => {
      const el = a.effect && a.effect.target;
      return el && el.closest && el.closest('.nd-webinar-banner .meet-sign');
    });
    return anims.map((a) => ({ name: (a.animationName || a.id || ''), playState: a.playState, iter: a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming().iterations : null }));
  });
  const stopped = after.length > 0 && after.every((a) => a.playState === 'finished' || a.playState === 'idle');
  ok('pulse stopped after 3 loops', stopped, JSON.stringify(after));

  await page.locator('.dismiss').click();
  await page.waitForFunction(() => {
    const el = document.querySelector('.nd-webinar-banner');
    return !el || el.hasAttribute('hidden') || getComputedStyle(el).display === 'none' || el.getBoundingClientRect().height < 2;
  }, null, { timeout: 2000 });
  const hidden = await page.evaluate(() => {
    const el = document.querySelector('.nd-webinar-banner');
    const cs = el ? getComputedStyle(el) : null;
    return {
      hiddenAttr: !el || el.hasAttribute('hidden') || cs.display === 'none',
      height: el ? el.getBoundingClientRect().height : 0,
      key: localStorage.getItem('webinar-2026-12-10-dismissed'),
    };
  });
  ok('click hides banner', hidden.hiddenAttr || hidden.height < 2, JSON.stringify(hidden));
  ok('localStorage set', !!hidden.key && Number.isFinite(parseInt(hidden.key, 10)), hidden.key);

  await page.reload({ waitUntil: 'networkidle' });
  const stillHidden = await page.evaluate(() => {
    const el = document.querySelector('.nd-webinar-banner');
    const cs = el ? getComputedStyle(el) : null;
    const vis = el && !el.hasAttribute('hidden') && cs && cs.display !== 'none' && el.getBoundingClientRect().height > 2;
    return { vis, htmlClass: document.documentElement.classList.contains('nd-webinar-hide'), key: localStorage.getItem('webinar-2026-12-10-dismissed') };
  });
  ok('reload stays hidden', !stillHidden.vis, JSON.stringify(stillHidden));
  await ctx.close();

  // --- auto-hide after webinar start (mocked clock) ---
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 500 }, locale: 'he-IL' });
  await ctx2.addInitScript(() => {
    const frozen = Date.parse('2026-12-10T20:16:00+02:00');
    Date.now = () => frozen;
  });
  const page2 = await ctx2.newPage();
  await page2.goto(url, { waitUntil: 'networkidle' });
  const afterWebinar = await page2.evaluate(() => {
    const el = document.querySelector('.nd-webinar-banner');
    const cs = el ? getComputedStyle(el) : null;
    const vis = el && !el.hasAttribute('hidden') && cs && cs.display !== 'none' && el.getBoundingClientRect().height > 2;
    return { vis, htmlClass: document.documentElement.classList.contains('nd-webinar-hide') };
  });
  ok('auto-hide after 2026-12-10T20:15+02:00', !afterWebinar.vis, JSON.stringify(afterWebinar));
  await ctx2.close();

  await browser.close();
  server.close();
  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length) process.exit(1);
})().catch((err) => { console.error(err); process.exit(1); });
