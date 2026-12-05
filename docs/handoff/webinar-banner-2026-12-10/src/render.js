// Webinar homepage banner renderer.
// node render.js            -> original 320 banners + comparison (if listed)
// node render.js --slim     -> slim light banners + preview-slim, merge into md5.txt
// node render.js --all      -> everything
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function pngSize(file) {
  const buf = fs.readFileSync(file);
  return `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`;
}

const SRC = __dirname;
const OUT = path.resolve(SRC, '..');
const HTML = 'file://' + path.join(SRC, 'banner.html');
const args = new Set(process.argv.slice(2));

function md5(file) {
  return crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex');
}

const ORIGINAL = [
  ['navy',    { width: 1200, height: 320 }, 'banner-navy.png'],
  ['light',   { width: 1200, height: 320 }, 'banner-light.png'],
  ['preview', { width: 1360, height: 840 }, 'preview-options.png'],
];
const SLIM = [
  ['slim-200',     { width: 1200, height: 200 }, 'banner-light-slim-200.png'],
  ['slim-160',     { width: 1200, height: 160 }, 'banner-light-slim-160.png'],
  ['preview-slim', { width: 1360, height: 860 }, 'preview-slim.png'],
];

(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--font-render-hinting=none'],
  });

  async function shot(mode, viewport, outName) {
    const page = await browser.newPage({
      viewport,
      deviceScaleFactor: 2,
    });
    await page.goto(HTML + '?mode=' + mode, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__ready === true);
    const boxes = await page.evaluate(() => {
      const pick = (sel) => [...document.querySelectorAll(sel)].map((e) => {
        const r = e.getBoundingClientRect();
        return {
          sel: (e.className && String(e.className).split(' ')[0]) || e.tagName,
          text: (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 90),
          x: Math.round(r.left), y: Math.round(r.top),
          r: Math.round(r.right), b: Math.round(r.bottom),
          w: Math.round(r.width), h: Math.round(r.height),
        };
      });
      const overlaps = [];
      const bsd = pick('.bsd');
      const others = pick('.tag, h1, .sub, .date, .cta, .label, .hero-title');
      for (const a of bsd) {
        for (const b of others) {
          const hit = a.x < b.r && a.r > b.x && a.y < b.b && a.b > b.y;
          if (hit) overlaps.push({ a: a.text, b: b.sel + ':' + b.text });
        }
      }
      // Word-level RTL checks when present
      function rectsFor(el, needle) {
        if (!el) return [];
        const out = [];
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = walk.nextNode())) {
          const t = n.nodeValue;
          let from = 0;
          while (true) {
            const i = t.indexOf(needle, from);
            if (i < 0) break;
            const range = document.createRange();
            range.setStart(n, i);
            range.setEnd(n, i + needle.length);
            const r = range.getBoundingClientRect();
            out.push({ needle, x: Math.round(r.left), r: Math.round(r.right) });
            from = i + needle.length;
          }
        }
        return out;
      }
      const h1 = document.querySelector('h1');
      const date = document.querySelector('.date');
      const cta = document.querySelector('.cta');
      const words = {
        h1_lead: rectsFor(h1, 'וובינר'),
        h1_ai: h1 && h1.querySelector('bdi') ? (() => { const r = h1.querySelector('bdi').getBoundingClientRect(); return { x: Math.round(r.left), r: Math.round(r.right) }; })() : null,
        h1_morim: rectsFor(h1, 'למורים'),
        h1_shetach: rectsFor(h1, 'מהשטח'),
        date_yom: rectsFor(date, 'יום'),
        date_num: date ? [...date.querySelectorAll('bdi')].map((el) => { const r = el.getBoundingClientRect(); return { t: el.textContent.trim(), x: Math.round(r.left), r: Math.round(r.right) }; }) : [],
        cta_save: rectsFor(cta, 'לשמירת'),
        cta_arrow: cta && cta.querySelector('.arrow') ? (() => { const r = cta.querySelector('.arrow').getBoundingClientRect(); return { x: Math.round(r.left), r: Math.round(r.right) }; })() : null,
      };
      const overflow = [...document.querySelectorAll('h1, .date-row, .cta, .tag')].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className || el.tagName);
      const bsdText = bsd.map((x) => x.text);
      const bsdCodes = [...(bsdText[0] || '')].map((c) => 'U+' + c.codePointAt(0).toString(16).toUpperCase());
      return { boxes: [...bsd, ...others], overlaps, bsdText, bsdCodes, words, overflow };
    });
    const dest = path.join(OUT, outName);
    await page.screenshot({ path: dest, type: 'png', omitBackground: false });
    await page.close();
    return { dest, boxes };
  }

  fs.mkdirSync(OUT, { recursive: true });

  const runOriginal = args.has('--all') || (!args.has('--slim') && args.size === 0 && false);
  // Default: render slim only (original 320 files already signed off).
  // Use --all to also regenerate the 320 set.
  const jobs = args.has('--all') ? ORIGINAL.concat(SLIM) : SLIM;

  const existing = {};
  const md5Path = path.join(OUT, 'md5.txt');
  if (fs.existsSync(md5Path)) {
    for (const line of fs.readFileSync(md5Path, 'utf8').split('\n')) {
      const m = line.trim().match(/^(\S+)\s+(\S+)\s+(\S+)$/);
      if (m) existing[m[1]] = { ident: m[2], hash: m[3] };
    }
  }

  for (const [mode, vp, name] of jobs) {
    const { dest, boxes } = await shot(mode, vp, name);
    const hash = md5(dest);
    const ident = pngSize(dest);
    existing[name] = { ident, hash };
    console.log(mode, ident, hash);
    console.log('  bsd:', boxes.bsdText, boxes.bsdCodes);
    if (boxes.overlaps.length) console.log('  OVERLAP', JSON.stringify(boxes.overlaps));
    else console.log('  overlap: none');
    if (boxes.overflow && boxes.overflow.length) console.log('  overflow', boxes.overflow);
    else console.log('  overflow: none');
    console.log('  words', JSON.stringify(boxes.words));
    console.log('  boxes', JSON.stringify(boxes.boxes));
  }

  const order = [
    'banner-navy.png',
    'banner-light.png',
    'preview-options.png',
    'banner-light-slim-200.png',
    'banner-light-slim-160.png',
    'preview-slim.png',
  ];
  const lines = [];
  for (const name of order) {
    if (existing[name]) lines.push(`${name}  ${existing[name].ident}  ${existing[name].hash}`);
  }
  for (const name of Object.keys(existing)) {
    if (!order.includes(name)) lines.push(`${name}  ${existing[name].ident}  ${existing[name].hash}`);
  }
  fs.writeFileSync(md5Path, lines.join('\n') + '\n');
  await browser.close();
  console.log('wrote', md5Path);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
