/*
 * Fourier Hebrew: a Fourier epicycle machine that writes «נועם דורון מתמטיקה»
 * right to left, letter by letter. Ported from Noam's standalone animation
 * (fourier-hebrew, December 2026) for the homepage panel beside the cat film.
 *
 * Each letter outline is sampled as points z_k = x_k + i·y_k. The machine reads
 * them (c_n = (1/N) Σ z_k e^(−2πink/N)) and then draws the letter with the
 * rotating circles z(t) = Σ c_n e^(2πint), n = −K…K.
 */
import { FH_GLYPHS } from './glyphs.js';

const TAU = Math.PI * 2;
const NAVY = '#22305a';
const GOLD = '#c9a253';
const GHOST = 'rgba(128,100,120,0.32)';

function ease(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return x * x * (3 - 2 * x);
}

/**
 * Pure part: the coefficients, the drawn curves and the timeline.
 * Kept free of the DOM so the unit tests can check the math in Node.
 */
export function buildFourier(glyphs = FH_GLYPHS, { terms = 40, speed = 1 } = {}) {
  let K = Math.round(Number(terms));
  if (!Number.isFinite(K)) K = 40;
  K = Math.max(1, Math.min(80, K));
  let sp = Number(speed);
  if (!Number.isFinite(sp) || sp <= 0) sp = 1;
  sp = Math.max(0.3, Math.min(3, sp));

  const letters = [];
  const contours = [];
  let ext = 1;
  glyphs.words.forEach((w, wi) => {
    w.letters.forEach((L) => {
      const li = letters.length;
      const letter = { ch: L.ch, wi, cIdx: [], done: 0 };
      L.c.forEach((arr, j) => {
        const N = arr.length / 2;
        let cx = 0;
        let cy = 0;
        for (let k = 0; k < N; k++) { cx += arr[2 * k]; cy += arr[2 * k + 1]; }
        cx /= N;
        cy /= N;
        const pts = new Float64Array(arr.length);
        let len = 0;
        for (let k = 0; k < N; k++) {
          pts[2 * k] = arr[2 * k] - cx;
          pts[2 * k + 1] = arr[2 * k + 1] - cy;
          const m = (k + 1) % N;
          len += Math.hypot(arr[2 * m] - arr[2 * k], arr[2 * m + 1] - arr[2 * k + 1]);
        }
        // c_n = (1/N) Σ z_k e^(−2πink/N), n = −K…K, n ≠ 0 (c_0 is the centre, kept apart)
        const Kc = Math.max(1, Math.min(K, Math.floor((N - 1) / 2)));
        const list = [];
        for (let n = -Kc; n <= Kc; n++) {
          if (n === 0) continue;
          let re = 0;
          let im = 0;
          for (let k = 0; k < N; k++) {
            const ang = TAU * n * k / N;
            const cs = Math.cos(ang);
            const sn = Math.sin(ang);
            const x = pts[2 * k];
            const y = pts[2 * k + 1];
            re += x * cs + y * sn;
            im += y * cs - x * sn;
          }
          re /= N;
          im /= N;
          list.push({ n, re, im, r: Math.hypot(re, im) });
        }
        list.sort((p, q) => q.r - p.r);
        // z(t) = Σ c_n e^(2πint), precomputed along the whole turn
        const M = 480;
        const trail = new Float64Array(2 * (M + 1));
        for (let m = 0; m <= M; m++) {
          const t = m / M;
          let X = 0;
          let Y = 0;
          for (let i = 0; i < list.length; i++) {
            const q = list[i];
            const e = Math.hypot(X, Y) + q.r;
            if (e > ext) ext = e;
            const a = TAU * q.n * t;
            const c2 = Math.cos(a);
            const s2 = Math.sin(a);
            X += q.re * c2 - q.im * s2;
            Y += q.re * s2 + q.im * c2;
          }
          trail[2 * m] = X;
          trail[2 * m + 1] = Y;
        }
        const first = j === 0;
        contours.push({
          li, wi, cx, cy, N, pts, terms: list, trail, M, len,
          first, ss: first ? 0.3 : 0.06, se: first ? 0.72 : 0.66,
          a0: 0, a1: 0, t0: 0, t1: 0, PX: 0, PY: 0, line: 0,
        });
        letter.cIdx.push(contours.length - 1);
      });
      letters.push(letter);
    });
  });

  let maxLen = 1;
  contours.forEach((c) => { if (c.len > maxLen) maxLen = c.len; });
  const seg = [];
  let t = 0.6;
  letters.forEach((Lt, li) => {
    Lt.cIdx.forEach((ci) => {
      const c = contours[ci];
      const aDur = (c.first ? 0.85 : 0.6) / sp;
      c.a0 = t;
      c.a1 = t + aDur;
      seg.push({ type: 'a', li, ci, t0: t, t1: t + aDur });
      t += aDur;
      const sDur = (0.6 + 1.0 * c.len / maxLen) / sp;
      c.t0 = t;
      c.t1 = t + sDur;
      seg.push({ type: 's', li, ci, t0: t, t1: t + sDur });
      t += sDur;
    });
    Lt.done = t;
  });
  const endDraw = t;
  const holdEnd = t + 3.6;
  return { K, sp, letters, contours, seg, ext, endDraw, holdEnd, total: holdEnd + 1.0 };
}

/** z(t) for one contour, relative to its centre. */
export function evalContour(c, t) {
  let x = 0;
  let y = 0;
  const list = c.terms;
  for (let i = 0; i < list.length; i++) {
    const q = list[i];
    const a = TAU * q.n * t;
    const cs = Math.cos(a);
    const sn = Math.sin(a);
    x += q.re * cs - q.im * sn;
    y += q.re * sn + q.im * cs;
  }
  return [x, y];
}

/**
 * Canvas part. The canvas fills its parent; the parent's size sets the layout:
 * wide boxes put the machine on the left, square or tall boxes put it on top.
 */
export function createFourierScene(canvas, { terms = 40, speed = 1, onState } = {}) {
  const D = FH_GLYPHS;
  const F = buildFourier(D, { terms, speed });
  const { letters, contours, seg } = F;
  const host = canvas.parentElement || canvas;
  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let dpr = 1;
  let s = 0;
  let sm = 0;
  let B = [0, 0];
  let lines = [];
  let T = 0;
  let last = null;
  let raf = 0;
  let playing = false;
  let disposed = false;
  let lastPhase = '';
  let lastSync = 0;

  function layout() {
    const asc = D.maxY;
    const desc = -D.minY;
    const lineH = asc + desc;
    const lineGap = 260;
    const totalH = 2 * lineH + lineGap;
    const widths = [D.words[0].w + D.space + D.words[1].w, D.words[2].w];
    const maxW = Math.max(widths[0], widths[1]);
    const portrait = w < h * 1.05;
    let zoneL;
    let zoneR;
    let zoneT;
    let zoneB;
    let bx;
    let by;
    let mlim;
    let fillH;
    if (portrait) {
      zoneL = w * 0.05; zoneR = w * 0.95; zoneT = h * 0.46; zoneB = h * 0.98;
      bx = w * 0.5; by = h * 0.25; mlim = Math.min(w * 0.4, h * 0.2); fillH = 0.8;
    } else {
      zoneL = w * 0.42; zoneR = w * 0.98; zoneT = 0; zoneB = h;
      bx = Math.max(56, w * 0.205); by = h * 0.5; mlim = Math.min(w * 0.195, h * 0.46); fillH = 0.66;
    }
    const zh = zoneB - zoneT;
    s = Math.max(0.001, Math.min((zoneR - zoneL) * 0.92 / maxW, zh * fillH / totalH));
    const mid = (zoneL + zoneR) / 2;
    const top = zoneT + (zh - totalH * s) / 2;
    const wordPos = [];
    lines = [];
    [[0, 1], [2]].forEach((ws, li) => {
      const baseY = top + (li * (lineH + lineGap) + asc) * s;
      const lw = widths[li] * s;
      let right = mid + lw / 2;
      lines.push({ left: mid - lw / 2, right });
      ws.forEach((wi) => {
        const W = D.words[wi];
        const wl = right - W.w * s;
        wordPos[wi] = { x: wl, y: baseY, line: li };
        right = wl - D.space * s;
      });
    });
    contours.forEach((c) => {
      const P = wordPos[c.wi];
      c.PX = P.x + c.cx * s;
      c.PY = P.y - c.cy * s;
      c.line = P.line;
    });
    sm = Math.max(0.001, Math.min(s * 3.1, mlim / F.ext));
    B = [bx, by];
  }

  function resize() {
    const nw = Math.max(10, host.clientWidth);
    const nh = Math.max(10, host.clientHeight);
    const nd = Math.max(1, Math.min(2.5, window.devicePixelRatio || 1));
    const bw = Math.round(nw * nd);
    const bh = Math.round(nh * nd);
    if (canvas.width !== bw) canvas.width = bw;
    if (canvas.height !== bh) canvas.height = bh;
    w = nw;
    h = nh;
    dpr = nd;
    layout();
    draw(T);
  }

  function curSeg(t) {
    for (let i = 0; i < seg.length; i++) {
      if (t >= seg[i].t0 && t < seg[i].t1) return seg[i];
    }
    return null;
  }

  function q(c, t) {
    const u = (t - c.a0) / (c.a1 - c.a0);
    return Math.max(0, Math.min(1, (u - c.ss) / (c.se - c.ss)));
  }

  function trace(c, ox, oy, sc, f) {
    const tr = c.trail;
    const M = c.M;
    const end = f >= 1 ? M : Math.floor(f * M);
    ctx.moveTo(ox + tr[0] * sc, oy - tr[1] * sc);
    for (let m = 1; m <= end; m++) ctx.lineTo(ox + tr[2 * m] * sc, oy - tr[2 * m + 1] * sc);
    if (f >= 1) ctx.closePath();
  }

  function tracePts(c) {
    const p = c.pts;
    ctx.moveTo(c.PX + p[0] * s, c.PY - p[1] * s);
    for (let k = 1; k < c.N; k++) ctx.lineTo(c.PX + p[2 * k] * s, c.PY - p[2 * k + 1] * s);
    ctx.closePath();
  }

  function drawChain(c, t, count, fade) {
    const list = c.terms;
    const n = Math.min(count, list.length);
    const grey = new Path2D();
    const gold = new Path2D();
    const arms = new Path2D();
    const joints = new Path2D();
    let x = 0;
    let y = 0;
    arms.moveTo(B[0], B[1]);
    for (let i = 0; i < n; i++) {
      const tm = list[i];
      const a = TAU * tm.n * t;
      const cs = Math.cos(a);
      const sn = Math.sin(a);
      const nx = x + tm.re * cs - tm.im * sn;
      const ny = y + tm.re * sn + tm.im * cs;
      const px = B[0] + x * sm;
      const py = B[1] - y * sm;
      const R = tm.r * sm;
      if (R > 1.2) {
        const P = i % 2 === 0 ? grey : gold;
        P.moveTo(px + R, py);
        P.arc(px, py, R, 0, TAU);
        if (i > 0 && R > 4) {
          joints.moveTo(px + 2, py);
          joints.arc(px, py, 2, 0, TAU);
        }
      }
      arms.lineTo(B[0] + nx * sm, B[1] - ny * sm);
      x = nx;
      y = ny;
    }
    ctx.lineWidth = 1.2;
    ctx.globalAlpha = fade * 0.4;
    ctx.strokeStyle = NAVY;
    ctx.stroke(grey);
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = fade * 0.85;
    ctx.strokeStyle = GOLD;
    ctx.stroke(gold);
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = fade * 0.9;
    ctx.strokeStyle = NAVY;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke(arms);
    ctx.globalAlpha = fade;
    ctx.fillStyle = NAVY;
    ctx.fill(joints);
    return [B[0] + x * sm, B[1] - y * sm];
  }

  function draw(t) {
    if (!ctx || !s) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setLineDash([]);
    let fade = 1;
    if (t > F.holdEnd) fade = Math.max(0, 1 - (t - F.holdEnd) / (F.total - F.holdEnd));
    const cur = curSeg(t);
    const lw = Math.max(1.5, Math.min(3.6, s * 20));
    const dr = Math.max(1, Math.min(2.4, s * 11));
    const grads = lines.map((L) => {
      const g = ctx.createLinearGradient(L.right, 0, L.left, 0);
      g.addColorStop(0, NAVY);
      g.addColorStop(1, GOLD);
      return g;
    });

    // ghost outlines of the letters still to come
    ctx.globalAlpha = fade;
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = GHOST;
    ctx.beginPath();
    contours.forEach((c) => { if (t < c.t1) tracePts(c); });
    ctx.stroke();
    ctx.setLineDash([]);

    let pen = null;
    if (cur && cur.type === 's') {
      const cc = contours[cur.ci];
      const uu = (t - cur.t0) / (cur.t1 - cur.t0);
      const z = evalContour(cc, uu);
      pen = { x: cc.PX + z[0] * s, y: cc.PY - z[1] * s, u: uu, c: cc };
    }

    // drawn letters: navy on the right to gold on the left
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    contours.forEach((c) => {
      if (t < c.t0) return;
      ctx.strokeStyle = grads[c.line] || NAVY;
      ctx.beginPath();
      if (t >= c.t1) {
        trace(c, c.PX, c.PY, s, 1);
      } else {
        trace(c, c.PX, c.PY, s, (t - c.t0) / (c.t1 - c.t0));
        if (pen && pen.c === c) ctx.lineTo(pen.x, pen.y);
      }
      ctx.stroke();
    });

    // sample points x_k, y_k on the letter
    ctx.fillStyle = GOLD;
    letters.forEach((Lt) => {
      const c0 = contours[Lt.cIdx[0]];
      if (t < c0.a0 || t >= Lt.done + 0.9) return;
      const la = t > Lt.done ? Math.max(0, 1 - (t - Lt.done) / 0.9) : 1;
      Lt.cIdx.forEach((ci) => {
        const c = contours[ci];
        if (t < c.a0) return;
        const cnt = t >= c.a1 ? c.N : Math.floor(q(c, t) * c.N);
        if (cnt <= 0) return;
        ctx.globalAlpha = fade * la * (t < c.t0 ? 1 : 0.5);
        ctx.beginPath();
        for (let k = 0; k < cnt; k++) {
          const x = c.PX + c.pts[2 * k] * s;
          const y = c.PY - c.pts[2 * k + 1] * s;
          ctx.moveTo(x + dr, y);
          ctx.arc(x, y, dr, 0, TAU);
        }
        ctx.fill();
      });
    });

    // the same samples, gathered at the machine
    if (cur) {
      const c1 = contours[cur.ci];
      const cnt1 = cur.type === 'a' ? Math.floor(q(c1, t) * c1.N) : c1.N;
      if (cnt1 > 0) {
        ctx.globalAlpha = fade * (cur.type === 'a' ? 0.8 : 0.35);
        ctx.fillStyle = GOLD;
        ctx.beginPath();
        for (let k = 0; k < cnt1; k++) {
          const x1 = B[0] + c1.pts[2 * k] * sm;
          const y1 = B[1] - c1.pts[2 * k + 1] * sm;
          ctx.moveTo(x1 + 1.5, y1);
          ctx.arc(x1, y1, 1.5, 0, TAU);
        }
        ctx.fill();
      }
    }

    // reading the letter, then growing the circles
    if (cur && cur.type === 'a') {
      const c2 = contours[cur.ci];
      const u2 = (t - cur.t0) / (cur.t1 - cur.t0);
      if (u2 >= c2.ss && u2 < c2.se) {
        const k2 = Math.min(c2.N - 1, Math.floor(q(c2, t) * c2.N));
        const x2 = c2.PX + c2.pts[2 * k2] * s;
        const y2 = c2.PY - c2.pts[2 * k2 + 1] * s;
        const mx = B[0] + c2.pts[2 * k2] * sm;
        const my = B[1] - c2.pts[2 * k2 + 1] * sm;
        ctx.globalAlpha = fade * 0.6;
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 1.1;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = fade;
        ctx.fillStyle = GOLD;
        ctx.beginPath();
        ctx.arc(x2, y2, dr * 2.2, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(mx, my, 3, 0, TAU);
        ctx.fill();
      }
      if (u2 > c2.se) {
        const g2 = ease((u2 - c2.se) / (1 - c2.se));
        drawChain(c2, 0, Math.max(1, Math.ceil(g2 * c2.terms.length)), fade);
      }
    }

    // drawing: circles at the machine, dashed tie line to the pen on the letter
    if (pen) {
      ctx.globalAlpha = fade * 0.4;
      ctx.strokeStyle = NAVY;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      trace(pen.c, B[0], B[1], sm, pen.u);
      ctx.stroke();
      const tip = drawChain(pen.c, pen.u, pen.c.terms.length, fade);
      ctx.globalAlpha = fade * 0.65;
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(tip[0], tip[1]);
      ctx.lineTo(pen.x, pen.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = GOLD;
      ctx.globalAlpha = fade * 0.25;
      ctx.beginPath();
      ctx.arc(tip[0], tip[1], 8, 0, TAU);
      ctx.moveTo(pen.x + 8, pen.y);
      ctx.arc(pen.x, pen.y, 8, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = fade;
      ctx.beginPath();
      ctx.arc(tip[0], tip[1], 3.6, 0, TAU);
      ctx.moveTo(pen.x + 3.6, pen.y);
      ctx.arc(pen.x, pen.y, 3.6, 0, TAU);
      ctx.fill();
    }

    // the machine's pivot
    ctx.globalAlpha = fade;
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(B[0], B[1], 3.6, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
    report(t, cur);
  }

  // tells the page which formula is at work: 'a' reading, 's' drawing, 'h' finished
  function report(t, cur, force) {
    if (typeof onState !== 'function') return;
    let st;
    if (cur && cur.type === 'a') {
      const c = contours[cur.ci];
      st = { phase: 'a', k: Math.min(c.N - 1, Math.floor(q(c, t) * c.N)), N: c.N, t: 0 };
    } else if (cur && cur.type === 's') {
      st = { phase: 's', t: Math.min(1, (t - cur.t0) / (cur.t1 - cur.t0)), k: 0, N: contours[cur.ci].N };
    } else if (t >= F.endDraw) {
      st = { phase: 'h', t: 1, k: 0, N: 0 };
    } else {
      st = { phase: 'idle', t: 0, k: 0, N: 0 };
    }
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!force && st.phase === lastPhase && now - lastSync < 66) return;
    lastPhase = st.phase;
    lastSync = now;
    onState(st);
  }

  function loop(now) {
    if (disposed || !playing) { raf = 0; return; }
    raf = requestAnimationFrame(loop);
    const dt = last == null ? 0 : Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    T += dt;
    if (T >= F.total) T = 0;
    draw(T);
  }

  function setPlaying(next) {
    if (disposed || next === playing) return;
    playing = next;
    last = null;
    if (playing && !raf) raf = requestAnimationFrame(loop);
    if (!playing && raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  let ro = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(() => resize());
    ro.observe(host);
  }
  resize();

  return {
    get playing() { return playing; },
    setPlaying,
    /** Shows the finished name, for when the site's motion setting is off before it ever played. */
    showFinished() {
      if (T < F.endDraw) T = F.endDraw;
      if (T > F.holdEnd) T = F.endDraw;
      draw(T);
    },
    get started() { return T > 0; },
    dispose() {
      disposed = true;
      setPlaying(false);
      ro?.disconnect();
    },
  };
}
