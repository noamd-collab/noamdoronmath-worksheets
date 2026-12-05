// Render variant A mobile stacked banner + loops + phone preview.
// node render-mobile.js
const { chromium } = require('playwright-core');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

const SRC = __dirname;
const OUT = path.resolve(SRC, '..');
const HTML = 'file://' + path.join(SRC, 'banner.html');
const DUR = 1.8;
const FPS = 25;
const N = Math.round(FPS * DUR);

function pngSize(file) {
  const buf = fs.readFileSync(file);
  return `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`;
}
function md5(file) {
  return crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex');
}
function ffmpeg(args) {
  execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: 'inherit' });
}

(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--font-render-hinting=none'],
  });

  async function open(mode, viewport, dsf, t) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: dsf });
    const q = new URLSearchParams({ mode, pause: '1' });
    if (Number.isFinite(t)) q.set('t', String(t));
    await page.goto(HTML + '?' + q.toString(), { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__ready === true);
    return page;
  }

  const page = await open('meet-a-mobile', { width: 390, height: 240 }, 2, 0);
  const qa = await page.evaluate(() => {
    const pick = (sel) => [...document.querySelectorAll(sel)].map((e) => {
      const r = e.getBoundingClientRect();
      return { sel: (e.className && String(e.className).split(' ')[0]) || e.tagName, text: (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80), x: Math.round(r.left), y: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) };
    });
    const overlaps = [];
    const bsd = pick('.bsd');
    const others = pick('h1, .date, .cta, .meet-sign, .label');
    for (const a of bsd) for (const b of others) {
      if (a.x < b.r && a.r > b.x && a.y < b.b && a.b > b.y) overlaps.push({ a: a.text, b: b.sel });
    }
    function rectsFor(el, needle) {
      if (!el) return [];
      const out = [];
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walk.nextNode())) {
        const t = n.nodeValue; let from = 0;
        while (true) {
          const i = t.indexOf(needle, from); if (i < 0) break;
          const range = document.createRange(); range.setStart(n, i); range.setEnd(n, i + needle.length);
          const r = range.getBoundingClientRect();
          out.push({ needle, x: Math.round(r.left), r: Math.round(r.right), y: Math.round(r.top) });
          from = i + needle.length;
        }
      }
      return out;
    }
    const h1 = document.querySelector('h1');
    const date = document.querySelector('.date');
    const cta = document.querySelector('.cta');
    const cr = cta.getBoundingClientRect();
    const bsdText = bsd.map((x) => x.text);
    const bsdCodes = [...(bsdText[0] || '')].map((c) => 'U+' + c.codePointAt(0).toString(16).toUpperCase());
    return {
      boxes: [...bsd, ...others],
      overlaps,
      bsdText, bsdCodes,
      ctaH: Math.round(cr.height),
      words: {
        lead: rectsFor(h1, 'וובינר'),
        ai: h1.querySelector('bdi') ? (() => { const r = h1.querySelector('bdi').getBoundingClientRect(); return { x: Math.round(r.left), r: Math.round(r.right), y: Math.round(r.top) }; })() : null,
        shetach: rectsFor(h1, 'מהשטח'),
        date_yom: rectsFor(date, 'יום'),
        date_num: [...date.querySelectorAll('bdi')].map((el) => { const r = el.getBoundingClientRect(); return { t: el.textContent.trim(), x: Math.round(r.left), r: Math.round(r.right) }; }),
        cta_save: rectsFor(cta, 'לשמירת'),
        cta_arrow: (() => { const r = cta.querySelector('.arrow').getBoundingClientRect(); return { x: Math.round(r.left), r: Math.round(r.right) }; })(),
      },
    };
  });
  const still = path.join(OUT, 'banner-meet-a-mobile.png');
  await page.screenshot({ path: still, type: 'png' });
  await page.close();
  console.log('banner-meet-a-mobile.png', pngSize(still), md5(still));
  console.log('  bsd', qa.bsdText, qa.bsdCodes);
  console.log('  overlap', qa.overlaps.length ? JSON.stringify(qa.overlaps) : 'none');
  console.log('  ctaH', qa.ctaH);
  console.log('  words', JSON.stringify(qa.words));

  const prev = await open('preview-mobile', { width: 520, height: 640 }, 2, 0);
  const prevPath = path.join(OUT, 'preview-mobile.png');
  await prev.screenshot({ path: prevPath, type: 'png' });
  await prev.close();
  console.log('preview-mobile.png', pngSize(prevPath), md5(prevPath));

  // animation frames at 2x
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'meet-a-mobile-'));
  const anim = await open('meet-a-mobile', { width: 390, height: 240 }, 2, 0);
  for (let i = 0; i < N; i++) {
    await anim.evaluate((t) => window.setAnim(t), i / FPS);
    await anim.screenshot({ path: path.join(dir, String(i).padStart(4, '0') + '.png'), type: 'png' });
  }
  await anim.close();

  const webp = path.join(OUT, 'banner-meet-a-mobile.webp');
  const mp4 = path.join(OUT, 'banner-meet-a-mobile.mp4');
  ffmpeg(['-framerate', String(FPS), '-i', path.join(dir, '%04d.png'),
    '-loop', '0', '-c:v', 'libwebp', '-q:v', '78', '-compression_level', '6', webp]);
  ffmpeg(['-framerate', String(FPS), '-i', path.join(dir, '%04d.png'),
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '18',
    '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-movflags', '+faststart', '-an', mp4]);
  console.log('webp', fs.statSync(webp).size, md5(webp), pngSize(dir + '/0000.png'));
  console.log('mp4', fs.statSync(mp4).size, md5(mp4));
  fs.rmSync(dir, { recursive: true, force: true });

  // merge md5.txt
  const catalog = {};
  const md5Path = path.join(OUT, 'md5.txt');
  if (fs.existsSync(md5Path)) {
    for (const line of fs.readFileSync(md5Path, 'utf8').split('\n')) {
      const m = line.trim().match(/^(\S+)\s+(\S+)\s+(\S+)$/);
      if (m) catalog[m[1]] = { ident: m[2], hash: m[3] };
    }
  }
  catalog['banner-meet-a-mobile.png'] = { ident: pngSize(still), hash: md5(still) };
  catalog['preview-mobile.png'] = { ident: pngSize(prevPath), hash: md5(prevPath) };
  catalog['banner-meet-a-mobile.webp'] = { ident: pngSize(still), hash: md5(webp) };
  catalog['banner-meet-a-mobile.mp4'] = { ident: pngSize(still), hash: md5(mp4) };
  const order = [
    'banner-navy.png', 'banner-light.png', 'preview-options.png',
    'banner-light-slim-200.png', 'banner-light-slim-160.png', 'preview-slim.png',
    'banner-light-slim-160-final.png', 'preview-final.png',
    'banner-meet-a.png', 'banner-meet-b.png', 'preview-meet-options.png',
    'banner-meet-a-1200.webp', 'banner-meet-a-1200.gif', 'banner-meet-a-1200.mp4',
    'banner-meet-a-2400.webp', 'banner-meet-a-2400.mp4',
    'banner-meet-b-1200.webp', 'banner-meet-b-1200.gif', 'banner-meet-b-1200.mp4',
    'banner-meet-b-2400.webp', 'banner-meet-b-2400.mp4',
    'preview-meet-anim.mp4',
    'banner-meet-a-mobile.png', 'banner-meet-a-mobile.webp', 'banner-meet-a-mobile.mp4',
    'preview-mobile.png',
  ];
  const lines = [];
  const seen = new Set();
  for (const name of order) {
    if (catalog[name]) { lines.push(`${name}  ${catalog[name].ident}  ${catalog[name].hash}`); seen.add(name); }
  }
  for (const name of Object.keys(catalog).sort()) {
    if (!seen.has(name)) lines.push(`${name}  ${catalog[name].ident}  ${catalog[name].hash}`);
  }
  fs.writeFileSync(md5Path, lines.join('\n') + '\n');
  await browser.close();
  console.log('wrote md5.txt');
})().catch((err) => { console.error(err); process.exit(1); });
