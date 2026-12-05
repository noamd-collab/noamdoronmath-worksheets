// Re-render variant A stills + loops with close X, plus preview-dismiss.png
// node render-dismiss.js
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

  async function open(mode, viewport, dsf, t, extra = {}) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: dsf });
    const q = new URLSearchParams({ mode, pause: '1' });
    if (Number.isFinite(t)) q.set('t', String(t));
    if (extra.loop) q.set('loop', '1');
    await page.goto(HTML + '?' + q.toString(), { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__ready === true);
    return page;
  }

  async function renderLoop(mode, viewport, dsf, dir) {
    fs.mkdirSync(dir, { recursive: true });
    const page = await open(mode, viewport, dsf, 0, { loop: true });
    for (let i = 0; i < N; i++) {
      await page.evaluate((t) => window.setAnim(t), i / FPS);
      await page.screenshot({ path: path.join(dir, String(i).padStart(4, '0') + '.png'), type: 'png' });
    }
    await page.close();
  }

  const stills = [
    ['meet-a', { width: 1200, height: 160 }, 'banner-meet-a.png', 0],
    ['meet-a-mobile', { width: 390, height: 240 }, 'banner-meet-a-mobile.png', 0],
    ['preview-mobile', { width: 520, height: 640 }, 'preview-mobile.png', 0],
    ['preview-dismiss', { width: 1360, height: 720 }, 'preview-dismiss.png', 0],
  ];
  for (const [mode, vp, name, t] of stills) {
    const page = await open(mode, vp, 2, t);
    const dest = path.join(OUT, name);
    await page.screenshot({ path: dest, type: 'png' });
    await page.close();
    console.log(name, pngSize(dest), md5(dest));
  }

  // Desktop A loops (2x frames → 1200 + 2400)
  const dirDesk = fs.mkdtempSync(path.join(os.tmpdir(), 'meet-a-desk-'));
  console.log('frames desktop', N);
  await renderLoop('meet-a', { width: 1200, height: 160 }, 2, dirDesk);
  const patternD = path.join(dirDesk, '%04d.png');
  ffmpeg(['-framerate', String(FPS), '-i', patternD,
    '-vf', 'scale=1200:160:flags=lanczos',
    '-loop', '0', '-c:v', 'libwebp', '-q:v', '78', '-compression_level', '6',
    path.join(OUT, 'banner-meet-a-1200.webp')]);
  ffmpeg(['-framerate', String(FPS), '-i', patternD,
    '-vf', 'scale=1200:160:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=192:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3',
    '-loop', '0', path.join(OUT, 'banner-meet-a-1200.gif')]);
  ffmpeg(['-framerate', String(FPS), '-i', patternD,
    '-vf', 'scale=1200:160:flags=lanczos,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '18',
    '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-movflags', '+faststart', '-an', path.join(OUT, 'banner-meet-a-1200.mp4')]);
  ffmpeg(['-framerate', String(FPS), '-i', patternD,
    '-loop', '0', '-c:v', 'libwebp', '-q:v', '78', '-compression_level', '6',
    path.join(OUT, 'banner-meet-a-2400.webp')]);
  const webp2400 = path.join(OUT, 'banner-meet-a-2400.webp');
  const w2size = fs.statSync(webp2400).size;
  console.log('banner-meet-a-2400.webp', w2size, (w2size / 1048576).toFixed(2) + 'MB');
  if (w2size > 1.5 * 1048576) {
    console.log('drop 2400 webp, over 1.5MB');
    fs.unlinkSync(webp2400);
  }
  ffmpeg(['-framerate', String(FPS), '-i', patternD,
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '18',
    '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-movflags', '+faststart', '-an', path.join(OUT, 'banner-meet-a-2400.mp4')]);
  const qa = path.join(OUT, 'work-frames');
  fs.mkdirSync(qa, { recursive: true });
  for (const i of [0, 11, 22, 44]) {
    fs.copyFileSync(path.join(dirDesk, String(i).padStart(4, '0') + '.png'), path.join(qa, `meet-a-f${i}.png`));
  }
  fs.rmSync(dirDesk, { recursive: true, force: true });

  // Mobile A loops
  const dirMob = fs.mkdtempSync(path.join(os.tmpdir(), 'meet-a-mob-'));
  console.log('frames mobile', N);
  await renderLoop('meet-a-mobile', { width: 390, height: 240 }, 2, dirMob);
  const patternM = path.join(dirMob, '%04d.png');
  ffmpeg(['-framerate', String(FPS), '-i', patternM,
    '-loop', '0', '-c:v', 'libwebp', '-q:v', '78', '-compression_level', '6',
    path.join(OUT, 'banner-meet-a-mobile.webp')]);
  ffmpeg(['-framerate', String(FPS), '-i', patternM,
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '18',
    '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-movflags', '+faststart', '-an', path.join(OUT, 'banner-meet-a-mobile.mp4')]);
  for (const i of [0, 11, 22, 44]) {
    fs.copyFileSync(path.join(dirMob, String(i).padStart(4, '0') + '.png'), path.join(qa, `meet-a-mobile-f${i}.png`));
  }
  fs.rmSync(dirMob, { recursive: true, force: true });

  // md5 catalog merge
  const catalog = {};
  const md5Path = path.join(OUT, 'md5.txt');
  if (fs.existsSync(md5Path)) {
    for (const line of fs.readFileSync(md5Path, 'utf8').split('\n')) {
      const m = line.trim().match(/^(\S+)\s+(\S+)\s+(\S+)$/);
      if (m) catalog[m[1]] = { ident: m[2], hash: m[3] };
    }
  }
  const update = [
    'banner-meet-a.png',
    'banner-meet-a-1200.webp', 'banner-meet-a-1200.gif', 'banner-meet-a-1200.mp4',
    'banner-meet-a-2400.webp', 'banner-meet-a-2400.mp4',
    'banner-meet-a-mobile.png', 'banner-meet-a-mobile.webp', 'banner-meet-a-mobile.mp4',
    'preview-mobile.png', 'preview-dismiss.png',
  ];
  const idents = {
    'banner-meet-a.png': () => pngSize(path.join(OUT, 'banner-meet-a.png')),
    'banner-meet-a-1200.webp': '1200x160',
    'banner-meet-a-1200.gif': '1200x160',
    'banner-meet-a-1200.mp4': '1200x160',
    'banner-meet-a-2400.webp': '2400x320',
    'banner-meet-a-2400.mp4': '2400x320',
    'banner-meet-a-mobile.png': () => pngSize(path.join(OUT, 'banner-meet-a-mobile.png')),
    'banner-meet-a-mobile.webp': () => pngSize(path.join(OUT, 'banner-meet-a-mobile.png')),
    'banner-meet-a-mobile.mp4': () => pngSize(path.join(OUT, 'banner-meet-a-mobile.png')),
    'preview-mobile.png': () => pngSize(path.join(OUT, 'preview-mobile.png')),
    'preview-dismiss.png': () => pngSize(path.join(OUT, 'preview-dismiss.png')),
  };
  for (const name of update) {
    const dest = path.join(OUT, name);
    if (!fs.existsSync(dest)) {
      delete catalog[name];
      continue;
    }
    const ident = typeof idents[name] === 'function' ? idents[name]() : idents[name];
    catalog[name] = { ident, hash: md5(dest) };
    console.log(name, catalog[name].ident, catalog[name].hash, fs.statSync(dest).size);
  }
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
    'preview-mobile.png', 'preview-dismiss.png',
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
