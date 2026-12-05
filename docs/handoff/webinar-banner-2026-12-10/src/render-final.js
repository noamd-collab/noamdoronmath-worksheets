// Render 160-final typography + Meet A/B statics, loops, and previews.
// node render-final.js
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
const N = Math.round(FPS * DUR); // 45 frames, t=0 .. (N-1)/FPS, seamless with 0%===100%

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

  async function qaBoxes(page) {
    return page.evaluate(() => {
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
      const others = pick('.tag, h1, .sub, .date, .cta, .label, .meet-sign, .hero-title');
      for (const a of bsd) {
        for (const b of others) {
          const hit = a.x < b.r && a.r > b.x && a.y < b.b && a.b > b.y;
          if (hit) overlaps.push({ a: a.text, b: b.sel + ':' + b.text });
        }
      }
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
      const sign = document.querySelector('.meet-sign');
      const overflow = [...document.querySelectorAll('h1, .date-row, .cta')].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className || el.tagName);
      const bsdText = bsd.map((x) => x.text);
      const bsdCodes = [...(bsdText[0] || '')].map((c) => 'U+' + c.codePointAt(0).toString(16).toUpperCase());
      const visibleTags = pick('.tag').filter((x) => x.w > 0 && x.h > 0);
      return {
        boxes: [...bsd, ...others],
        overlaps, bsdText, bsdCodes, overflow, visibleTags,
        words: {
          h1_lead: rectsFor(h1, 'וובינר'),
          h1_ai: h1 && h1.querySelector('bdi') ? (() => { const r = h1.querySelector('bdi').getBoundingClientRect(); return { x: Math.round(r.left), r: Math.round(r.right) }; })() : null,
          h1_shetach: rectsFor(h1, 'מהשטח'),
          date_yom: rectsFor(date, 'יום'),
          date_num: date ? [...date.querySelectorAll('bdi')].map((el) => { const r = el.getBoundingClientRect(); return { t: el.textContent.trim(), x: Math.round(r.left), r: Math.round(r.right) }; }) : [],
          cta_save: rectsFor(cta, 'לשמירת'),
          cta_arrow: cta && cta.querySelector('.arrow') ? (() => { const r = cta.querySelector('.arrow').getBoundingClientRect(); return { x: Math.round(r.left), r: Math.round(r.right) }; })() : null,
          sign: sign ? (() => { const r = sign.getBoundingClientRect(); return { x: Math.round(r.left), r: Math.round(r.right), y: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; })() : null,
        },
      };
    });
  }

  function report(name, dest, boxes) {
    const hash = md5(dest);
    const ident = pngSize(dest);
    const size = fs.statSync(dest).size;
    console.log(name, ident, hash, size);
    if (boxes) {
      console.log('  bsd:', boxes.bsdText, boxes.bsdCodes);
      console.log('  overlap:', boxes.overlaps.length ? JSON.stringify(boxes.overlaps) : 'none');
      console.log('  overflow:', boxes.overflow.length ? boxes.overflow : 'none');
      console.log('  visible tags:', boxes.visibleTags.length ? boxes.visibleTags : 'none');
      console.log('  words', JSON.stringify(boxes.words));
    }
    return { ident, hash, size };
  }

  fs.mkdirSync(OUT, { recursive: true });
  const catalog = {};
  if (fs.existsSync(path.join(OUT, 'md5.txt'))) {
    for (const line of fs.readFileSync(path.join(OUT, 'md5.txt'), 'utf8').split('\n')) {
      const m = line.trim().match(/^(\S+)\s+(\S+)\s+(\S+)$/);
      if (m) catalog[m[1]] = { ident: m[2], hash: m[3] };
    }
  }

  function record(name, dest, boxes) {
    const info = dest.endsWith('.png') && fs.existsSync(dest)
      ? report(name, dest, boxes)
      : { ident: 'n/a', hash: md5(dest), size: fs.statSync(dest).size };
    if (!dest.endsWith('.png')) {
      console.log(name, info.hash, info.size);
    }
    catalog[path.basename(dest)] = { ident: info.ident || String(info.size), hash: info.hash, size: info.size };
  }

  // ---- static stills ----
  const stills = [
    ['slim-160-final', { width: 1200, height: 160 }, 'banner-light-slim-160-final.png', 0],
    ['preview-final',  { width: 1360, height: 460 }, 'preview-final.png', 0],
    ['meet-a',         { width: 1200, height: 160 }, 'banner-meet-a.png', 0],
    ['meet-b',         { width: 1200, height: 160 }, 'banner-meet-b.png', 0],
    ['preview-meet',   { width: 1360, height: 740 }, 'preview-meet-options.png', 0.35],
  ];
  for (const [mode, vp, name, t] of stills) {
    const page = await open(mode, vp, 2, t);
    const boxes = await qaBoxes(page);
    const dest = path.join(OUT, name);
    await page.screenshot({ path: dest, type: 'png' });
    await page.close();
    record(name, dest, boxes);
  }

  // ---- animation frames + encodes ----
  async function renderLoop(mode, dsf, dir) {
    fs.mkdirSync(dir, { recursive: true });
    const page = await open(mode, { width: 1200, height: 160 }, dsf, 0);
    for (let i = 0; i < N; i++) {
      await page.evaluate((t) => window.setAnim(t), i / FPS);
      await page.screenshot({ path: path.join(dir, String(i).padStart(4, '0') + '.png'), type: 'png' });
    }
    await page.close();
  }

  function encodeLoop(dir, w, h, stem) {
    const pattern = path.join(dir, '%04d.png');
    const webp = path.join(OUT, `${stem}-${w}.webp`);
    const gif = path.join(OUT, `${stem}-${w}.gif`);
    const mp4 = path.join(OUT, `${stem}-${w}.mp4`);
    ffmpeg(['-framerate', String(FPS), '-i', pattern,
      '-vf', `scale=${w}:${h}:flags=lanczos`,
      '-loop', '0', '-c:v', 'libwebp', '-q:v', '78', '-compression_level', '6', webp]);
    ffmpeg(['-framerate', String(FPS), '-i', pattern,
      '-vf', `scale=${w}:${h}:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=192:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3`,
      '-loop', '0', gif]);
    ffmpeg(['-framerate', String(FPS), '-i', pattern,
      '-vf', `scale=${w}:${h}:flags=lanczos,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`,
      '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '18',
      '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-movflags', '+faststart', '-an', mp4]);
    for (const f of [webp, gif, mp4]) {
      const size = fs.statSync(f).size;
      console.log('  enc', path.basename(f), size, (size / 1048576).toFixed(2) + 'MB');
      catalog[path.basename(f)] = { ident: `${w}x${h}`, hash: md5(f), size };
    }
    return { webp, gif, mp4 };
  }

  for (const mode of ['meet-a', 'meet-b']) {
    const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), mode + '-2x-'));
    const dir1 = fs.mkdtempSync(path.join(os.tmpdir(), mode + '-1x-'));
    console.log('frames', mode, N);
    await renderLoop(mode, 2, dir2);
    // 1200 encodes from downscale of 2x frames (sharper than native 1x)
    encodeLoop(dir2, 1200, 160, `banner-${mode}`);
    const webp2 = path.join(OUT, `banner-${mode}-2400.webp`);
    const mp42 = path.join(OUT, `banner-${mode}-2400.mp4`);
    ffmpeg(['-framerate', String(FPS), '-i', path.join(dir2, '%04d.png'),
      '-loop', '0', '-c:v', 'libwebp', '-q:v', '78', '-compression_level', '6', webp2]);
    const webp2size = fs.statSync(webp2).size;
    console.log('  enc', path.basename(webp2), webp2size, (webp2size / 1048576).toFixed(2) + 'MB');
    if (webp2size > 1.5 * 1048576) {
      console.log('  drop 2400 webp, over 1.5MB');
      fs.unlinkSync(webp2);
    } else {
      catalog[path.basename(webp2)] = { ident: '2400x320', hash: md5(webp2), size: webp2size };
    }
    ffmpeg(['-framerate', String(FPS), '-i', path.join(dir2, '%04d.png'),
      '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '18',
      '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-movflags', '+faststart', '-an', mp42]);
    catalog[path.basename(mp42)] = { ident: '2400x320', hash: md5(mp42), size: fs.statSync(mp42).size };
    console.log('  enc', path.basename(mp42), fs.statSync(mp42).size);
    // copy a few QA frames
    const qa = path.join(OUT, 'work-frames');
    fs.mkdirSync(qa, { recursive: true });
    for (const i of [0, 11, 22, 44]) {
      fs.copyFileSync(path.join(dir2, String(i).padStart(4, '0') + '.png'), path.join(qa, `${mode}-f${i}.png`));
    }
    fs.rmSync(dir2, { recursive: true, force: true });
    fs.rmSync(dir1, { recursive: true, force: true });
  }

  // ---- preview MP4 of both animating (2 loops) ----
  const prevDir = fs.mkdtempSync(path.join(os.tmpdir(), 'preview-meet-'));
  const prevPage = await open('preview-meet', { width: 1360, height: 740 }, 1, 0);
  const loops = 2;
  const PN = N * loops;
  for (let i = 0; i < PN; i++) {
    await prevPage.evaluate((t) => window.setAnim(t), (i / FPS) % DUR);
    await prevPage.screenshot({ path: path.join(prevDir, String(i).padStart(4, '0') + '.png'), type: 'png' });
  }
  await prevPage.close();
  const prevMp4 = path.join(OUT, 'preview-meet-anim.mp4');
  ffmpeg(['-framerate', String(FPS), '-i', path.join(prevDir, '%04d.png'),
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '20',
    '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-movflags', '+faststart', '-an', prevMp4]);
  catalog['preview-meet-anim.mp4'] = { ident: '1360x740', hash: md5(prevMp4), size: fs.statSync(prevMp4).size };
  console.log('preview-meet-anim.mp4', fs.statSync(prevMp4).size);
  fs.rmSync(prevDir, { recursive: true, force: true });

  // md5.txt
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
  ];
  const lines = [];
  const seen = new Set();
  for (const name of order) {
    if (catalog[name]) {
      lines.push(`${name}  ${catalog[name].ident}  ${catalog[name].hash}`);
      seen.add(name);
    }
  }
  for (const name of Object.keys(catalog).sort()) {
    if (!seen.has(name)) lines.push(`${name}  ${catalog[name].ident}  ${catalog[name].hash}`);
  }
  fs.writeFileSync(path.join(OUT, 'md5.txt'), lines.join('\n') + '\n');
  await browser.close();
  console.log('wrote md5.txt');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
