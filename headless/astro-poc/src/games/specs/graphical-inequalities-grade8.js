/** מי מעל מי? אי־שוויון גרפי: השוואת שני ישרים f ו־g וקריאת התחום של x. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402;
  var MUTED = '#475569';
  var CF = '#b45309';
  var CG = PAL.main;
  var MINUS = '\u2212';
  /* ---------- number helpers (values in tenths, so 1.8 stays exact) ---------- */
  function fm(n10) {
    var a = Math.abs(n10);
    var s = String(Math.floor(a / 10)) + (a % 10 ? '.' + (a % 10) : '');
    return (n10 < 0 && a ? MINUS : '') + s;
  }
  function num(v) { return v < 0 ? MINUS + Math.abs(v) : String(v); }
  function val10(line, t) { return line[0] * t + 10 * line[1]; }
  function lin(a, b) {
    var s = a === 0 ? '' : a === 1 ? 'x' : a === -1 ? MINUS + 'x' : num(a) + 'x';
    if (a === 0) return num(b);
    if (b > 0) s += ' + ' + b; else if (b < 0) s += ' ' + MINUS + ' ' + Math.abs(b);
    return s;
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function bdi(text, colour) {
    return '<bdi class="math" dir="ltr"' + (colour ? ' style="color:' + colour + '"' : '') + '>' + text + '</bdi>';
  }
  function svgText(x, y, label, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 13) + '" fill="' + (colour || PAL.ink) + '" text-anchor="' + (anchor || 'middle') + '">' + label + '</text>';
  }
  /* ---------- the coordinate system ---------- */
  function Gr(v) {
    var L = 34, R = 392, T = 10, B = 250;
    var g = {
      L: L, R: R, T: T, B: B, v: v,
      px: function (x) { return L + (x - v.x0) / (v.x1 - v.x0) * (R - L); },
      py: function (y) { return B - (y - v.y0) / (v.y1 - v.y0) * (B - T); }
    };
    g.base = function (clip) {
      var h = '<defs><clipPath id="' + clip + '"><rect x="' + L + '" y="' + T + '" width="' + (R - L) + '" height="' + (B - T) + '"/></clipPath></defs>'
        + '<rect x="' + L + '" y="' + T + '" width="' + (R - L) + '" height="' + (B - T) + '" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>';
      var i;
      for (i = Math.ceil(v.x0); i <= v.x1; i++) {
        h += '<line x1="' + g.px(i) + '" y1="' + T + '" x2="' + g.px(i) + '" y2="' + B + '" stroke="' + PAL.line + '" stroke-width="0.8"/>'
          + svgText(g.px(i), B + 15, num(i), 12, MUTED);
      }
      for (i = Math.ceil(v.y0); i <= v.y1; i++) {
        h += '<line x1="' + L + '" y1="' + g.py(i) + '" x2="' + R + '" y2="' + g.py(i) + '" stroke="' + PAL.line + '" stroke-width="0.8"/>';
        if (i % v.ystep === 0) h += svgText(L - 4, g.py(i) + 4, num(i), 12, MUTED, 'end');
      }
      h += '<path d="M' + L + ' ' + g.py(0) + ' H' + R + ' M' + g.px(0) + ' ' + T + ' V' + B + '" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>';
      return h;
    };
    g.tag = function (id, colour, dash, clip) {
      return '<line id="' + id + '" stroke="' + colour + '" stroke-width="3.5" stroke-linecap="round"'
        + (dash ? ' stroke-dasharray="9 6"' : '') + ' clip-path="url(#' + clip + ')"/>';
    };
    g.setLine = function (node, line) {
      node.setAttribute('x1', g.px(v.x0)); node.setAttribute('y1', g.py(line[0] * v.x0 + line[1]));
      node.setAttribute('x2', g.px(v.x1)); node.setAttribute('y2', g.py(line[0] * v.x1 + line[1]));
    };
    g.label = function (id, text, colour) {
      return '<text id="' + id + '" direction="ltr" font-family="Secular One, sans-serif" font-size="17" fill="' + colour
        + '" stroke="#fff" stroke-width="4" paint-order="stroke" text-anchor="middle">' + text + '</text>';
    };
    g.place = function (node, line, fromRight) {
      for (var i = 0; i < 200; i++) {
        var x = fromRight ? v.x1 - 0.4 - i * 0.05 : v.x0 + 0.4 + i * 0.05;
        var y = line[0] * x + line[1];
        if (y >= v.y0 + 0.7 && y <= v.y1 - 0.7) {
          node.setAttribute('x', g.px(x)); node.setAttribute('y', g.py(y) - 11);
          return;
        }
      }
    };
    return g;
  }
  function handleTag(id, label) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0" style="cursor:grab">'
      + '<circle class="ring" r="26" fill="transparent" stroke="none"/>'
      + '<circle r="11" fill="' + PAL.ink + '" stroke="#fff" stroke-width="3"/></g>'
      + '<style>#' + id + ':focus-visible .ring{stroke:' + PAL.dark + ';stroke-width:3}</style>';
  }
  function stepBtn(id, d, label, aria) {
    return '<button type="button" id="' + id + '" data-d="' + d + '" aria-label="' + aria + '">' + label + '</button>';
  }
  function stepperHtml(key, big, small) {
    var h = '<div class="unit" dir="ltr"><bdi class="math var" dir="ltr">x</bdi>';
    if (big) h += stepBtn(key + 'M1', -10 * big, MINUS + big, 'הקטן את x ב־' + big);
    h += stepBtn(key + 'M', -small, MINUS + (small === 10 ? '1' : '0.1'), 'הקטן את x ב־' + (small === 10 ? '1' : '0.1'));
    h += '<bdi class="var math" dir="ltr" data-val style="min-width:44px" aria-live="polite">0</bdi>';
    h += stepBtn(key + 'P', small, '+' + (small === 10 ? '1' : '0.1'), 'הגדל את x ב־' + (small === 10 ? '1' : '0.1'));
    if (big) h += stepBtn(key + 'P1', 10 * big, '+' + big, 'הגדל את x ב־' + big);
    return h + '</div>';
  }
  /* ---------- the reusable moving vertical cursor ---------- */
  function cursorScene(ctx, cfg) {
    var G = Gr(cfg.view);
    var S = { t: cfg.start, ci: 0 };
    var api = { S: S };
    var clip = cfg.id + 'Clip';
    ctx.draw(G.base(clip) + G.tag('fL', CF, false, clip) + G.tag('gL', CG, true, clip)
      + G.label('fT', 'f', CF) + G.label('gT', 'g', CG)
      + '<line id="cur" y1="' + G.T + '" y2="' + G.B + '" stroke="' + PAL.ink + '" stroke-width="2" stroke-dasharray="3 3"/>'
      + '<circle id="dotF" r="7" fill="' + CF + '" stroke="#fff" stroke-width="2.5"/>'
      + '<rect id="dotG" x="-6" y="-6" width="12" height="12" fill="' + CG + '" stroke="#fff" stroke-width="2.5" transform="rotate(45)"/>'
      + handleTag('hd', cfg.handleLabel));
    var hd = ctx.el('hd');
    var small = cfg.small;
    var box = ctx.extra('<div class="sceneStrip"><b>המשוואות</b>'
      + '<div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap;font-family:Secular One,sans-serif;font-size:17px">'
      + '<bdi class="math" dir="ltr" data-eqf style="color:' + CF + '"></bdi><bdi class="math" dir="ltr" data-eqg style="color:' + CG + '"></bdi></div>'
      + '<b style="margin-top:4px">הגבהים בנקודה שבחרת</b>'
      + '<div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;font-family:Secular One,sans-serif;font-size:17px" aria-live="polite">'
      + '<bdi class="math" dir="ltr" data-fx style="color:' + CF + '"></bdi><bdi class="math" dir="ltr" data-gx style="color:' + CG + '"></bdi>'
      + '<bdi class="math" dir="ltr" data-dx></bdi></div></div>'
      + '<div class="stepper" dir="ltr" style="margin-top:10px">' + stepperHtml(cfg.id, cfg.big, small) + '</div>');
    ctx.register('stepper', box);
    function cs() { return cfg.cases[S.ci]; }
    function setT(t, acted) { S.t = clamp(t, cfg.lo, cfg.hi); ctx.sfx('tick'); api.update(acted !== false); }
    api.update = function (acted) {
      var c = cs();
      var f10 = val10(c.f, S.t), g10 = val10(c.g, S.t);
      G.setLine(ctx.el('fL'), c.f); G.setLine(ctx.el('gL'), c.g);
      G.place(ctx.el('fT'), c.f, true); G.place(ctx.el('gT'), c.g, false);
      var cx = G.px(S.t / 10);
      var cur = ctx.el('cur');
      cur.setAttribute('x1', cx); cur.setAttribute('x2', cx);
      var dF = ctx.el('dotF'), dG = ctx.el('dotG');
      dF.setAttribute('cx', cx); dF.setAttribute('cy', G.py(f10 / 10));
      dG.setAttribute('transform', 'translate(' + cx + ' ' + G.py(g10 / 10) + ') rotate(45)');
      var inF = f10 / 10 >= G.v.y0 && f10 / 10 <= G.v.y1, inG = g10 / 10 >= G.v.y0 && g10 / 10 <= G.v.y1;
      dF.setAttribute('visibility', inF ? 'visible' : 'hidden'); dG.setAttribute('visibility', inG ? 'visible' : 'hidden');
      hd.setAttribute('transform', 'translate(' + cx + ' ' + G.B + ')');
      hd.setAttribute('aria-valuemin', String(cfg.lo / 10)); hd.setAttribute('aria-valuemax', String(cfg.hi / 10));
      hd.setAttribute('aria-valuenow', String(S.t / 10));
      hd.setAttribute('aria-valuetext', 'x שווה ' + fm(S.t) + ', f שווה ' + fm(f10) + ', g שווה ' + fm(g10));
      box.querySelector('[data-eqf]').textContent = 'f(x) = ' + c.fs;
      box.querySelector('[data-eqg]').textContent = 'g(x) = ' + c.gs;
      box.querySelector('[data-fx]').textContent = 'f = ' + fm(f10);
      box.querySelector('[data-gx]').textContent = 'g = ' + fm(g10);
      box.querySelector('[data-dx]').textContent = 'f ' + MINUS + ' g = ' + fm(f10 - g10);
      box.querySelector('[data-val]').textContent = fm(S.t);
      box.querySelector('#' + cfg.id + 'M').disabled = S.t <= cfg.lo;
      box.querySelector('#' + cfg.id + 'P').disabled = S.t >= cfg.hi;
      var out = cfg.react(api, f10, g10, acted);
      if (out) ctx.note(out[0], out[1]);
      if (cfg.caption) ctx.caption(cfg.caption(api));
    };
    api.set = setT;
    box.querySelectorAll('[data-d]').forEach(function (node) {
      node.addEventListener('click', function () { setT(S.t + Number(node.getAttribute('data-d'))); });
    });
    hd.addEventListener('keydown', function (event) {
      var k = event.key;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].indexOf(k) < 0) return;
      event.preventDefault();
      if (k === 'Home') setT(cfg.lo); else if (k === 'End') setT(cfg.hi);
      else if (k === 'PageUp') setT(S.t + 10); else if (k === 'PageDown') setT(S.t - 10);
      else setT(S.t + (k === 'ArrowRight' || k === 'ArrowUp' ? small : -small));
    });
    ctx.drag(hd, {
      move: function (x) {
        var xv = G.v.x0 + (x - G.L) / (G.R - G.L) * (G.v.x1 - G.v.x0);
        S.t = clamp(Math.round(xv * 10 / small) * small, cfg.lo, cfg.hi);
        api.update(false);
      },
      end: function () { api.update(true); }
    });
    return api;
  }
  function who(f10, g10) {
    if (f10 > g10) return 'f (הקו המלא) מעל g (המקווקו)';
    if (f10 < g10) return 'g (המקווקו) מעל f (הקו המלא)';
    return 'הגבהים שווים: זו נקודת המפגש';
  }
  /* ---------- scene 1: the vertical cursor ---------- */
  function scene1(ctx) {
    var seen = { L: false, R: false, M: false };
    var done = false;
    cursorScene(ctx, {
      id: 'c1', view: { x0: -1, x1: 8, y0: -1, y1: 8, ystep: 1 }, lo: 0, hi: 70, start: 0, small: 10, big: 0,
      handleLabel: 'חוצה אנכי; הזז אותו בגרירה, בכפתורים או בחיצים',
      cases: [{ f: [1, 1], g: [-1, 7], fs: 'x + 1', gs: '7 ' + MINUS + ' x' }],
      caption: function (a) {
        return 'בדקת: משמאל ' + (seen.L ? '✓' : '○') + ' · מימין ' + (seen.R ? '✓' : '○') + ' · במפגש ' + (seen.M ? '✓' : '○');
      },
      react: function (a, f10, g10, acted) {
        var t = a.S.t;
        if (acted) {
          if (f10 === g10) seen.M = true; else if (t < 30) seen.L = true; else seen.R = true;
        }
        var line = 'ב־' + m('x = ' + fm(t)) + ': ' + m('f = ' + fm(f10)) + ' ו־' + m('g = ' + fm(g10)) + '. ' + who(f10, g10) + '.';
        if (seen.L && seen.R && seen.M) {
          if (!done) { done = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
          return ['בדקת משמאל, מימין ובמפגש. ' + line + ' משמאל g מעל f, מימין f מעל g, ובנקודה ' + m('x = 3') + ' הגבהים שווים.', 'good'];
        }
        if (!acted) return ['הקו האנכי מראה שני גבהים באותו ' + m('x') + '. "מעל" פירושו גבוה יותר, לא ימני יותר. בדוק ערך משמאל ל־' + m('3') + ', ערך מימין, ואת ' + m('x = 3') + '.'];
        return [line + ' חסר: ' + (seen.L ? '' : 'צד שמאל. ') + (seen.R ? '' : 'צד ימין. ') + (seen.M ? '' : m('x = 3') + '.')];
      }
    }).update(false);
  }
  /* ---------- scene 3: exact, not roughly ---------- */
  function scene3(ctx) {
    var done = false;
    var api = cursorScene(ctx, {
      id: 'c3', view: { x0: -1, x1: 4, y0: -8, y1: 8, ystep: 2 }, lo: -10, hi: 40, start: 20, small: 1, big: 1,
      handleLabel: 'חוצה אנכי; הזז אותו בצעדים של עשירית בגרירה, בכפתורים או בחיצים',
      cases: [{ f: [3, -5], g: [-2, 4], fs: '3x ' + MINUS + ' 5', gs: MINUS + '2x + 4' }],
      caption: function (a) { return a.S.t === 18 ? 'המפגש המדויק: ' + m('x = 1.8') : 'כוונן את ' + m('x') + ' עד ש־' + m('f') + ' ו־' + m('g') + ' שווים'; },
      react: function (a, f10, g10, acted) {
        var t = a.S.t;
        if (t === 18) return ['בנקודה ' + m('x = 1.8') + ': ' + m('f = 0.4') + ' וגם ' + m('g = 0.4') + '. זה המפגש המדויק, כי ' + m('3x ' + MINUS + ' 5 = ' + MINUS + '2x + 4') + ' נותן ' + m('5x = 9') + '. עכשיו בחר מתי ' + m('g(x) > f(x)') + '.', 'good'];
        if (t === 20) return ['הציור נראה כמו מפגש ב־' + m('x = 2') + ', אבל בו ' + m('f = 1') + ' ו־' + m('g = 0') + '. הם לא שווים, אז זה עיגול של הציור. פתור ' + m('3x ' + MINUS + ' 5 = ' + MINUS + '2x + 4') + ' וכוונן עד שההפרש ' + m('f ' + MINUS + ' g') + ' יהיה ' + m('0') + '.'];
        return ['ב־' + m('x = ' + fm(t)) + ': ' + m('f = ' + fm(f10)) + ' ו־' + m('g = ' + fm(g10)) + '. ' + who(f10, g10) + '. ' + (f10 > g10 ? 'זוז שמאלה' : 'זוז ימינה') + ' עד שההפרש יהיה ' + m('0') + '.'];
      }
    });
    function pick(dir) {
      var t = api.S.t;
      if (t !== 18) {
        ctx.sfx('error');
        ctx.note('קודם צריך את נקודת המפגש המדויקת. כוונן את ' + m('x') + ' עד ש־' + m('f') + ' ו־' + m('g') + ' שווים (הפתרון של ' + m('5x = 9') + '), ורק אז בחר כיוון. עכשיו ' + m('x = ' + fm(t)) + '.');
        return;
      }
      if (dir === 'lt') {
        ctx.note('נכון: ' + m('g(x) > f(x)') + ' כש־' + m('x < 1.8') + '. בדיקה: ' + m('x = 0') + ' נותן ' + m('g = 4') + ' ו־' + m('f = ' + MINUS + '5') + ', ו־' + m('4 > ' + MINUS + '5') + '. ב־' + m('x = 1.8') + ' עצמו הגבהים שווים, לכן לא ' + m('≤') + '.', 'good');
        if (!done) { done = true; ctx.sfx('correct'); ctx.burst(16); ctx.solved(); }
      } else {
        ctx.sfx('error');
        ctx.note('הכיוון הפוך. הצב ערך מימין, ' + m('x = 3') + ': ' + m('f = 4') + ' ו־' + m('g = ' + MINUS + '2') + ', אז ' + m('f') + ' גבוה מ־' + m('g') + ' מימין. לכן ' + m('g') + ' גבוה משמאל, כש־' + m('x < 1.8') + '.');
      }
    }
    ctx.button('g מעל כש־' + m('x < 1.8'), function () { pick('lt'); }, { id: 'c3Lt', target: 'verdicts' });
    ctx.button('g מעל כש־' + m('x > 1.8'), function () { pick('gt'); }, { id: 'c3Gt' });
    api.update(false);
  }
  /* ---------- scene 4: a falling line and parallel lines ---------- */
  function scene4(ctx) {
    var ok = { 0: false, 1: false };
    var btns = {};
    var api;
    function react(a, f10, g10, acted) {
      var t = a.S.t;
      if (!acted) {
        return a.S.ci === 0
          ? ['מקרה א: ' + m('f') + ' יורד ו־' + m('g') + ' עולה. בדוק ערך משמאל וערך מימין לפני שתבחר.']
          : ['מקרה ב: הישרים מקבילים. בדוק כמה ' + m('f') + ' גבוה מ־' + m('g') + ' בכמה מקומות.'];
      }
      return ['ב־' + m('x = ' + fm(t)) + ': ' + m('f = ' + fm(f10)) + ' ו־' + m('g = ' + fm(g10)) + '. ' + who(f10, g10) + '. '];
    }
    api = cursorScene(ctx, {
      id: 'c4', view: { x0: -1, x1: 5, y0: -4, y1: 8, ystep: 2 }, lo: -10, hi: 50, start: 0, small: 10, big: 0,
      handleLabel: 'חוצה אנכי; הזז אותו בגרירה, בכפתורים או בחיצים',
      cases: [
        { f: [-2, 6], g: [1, 0], fs: MINUS + '2x + 6', gs: 'x' },
        { f: [1, 2], g: [1, -1], fs: 'x + 2', gs: 'x ' + MINUS + ' 1' }
      ],
      caption: function () { return 'נפתרו: מקרה א ' + (ok[0] ? '✓' : '○') + ' · מקרה ב ' + (ok[1] ? '✓' : '○'); },
      react: react
    });
    function showCase(i) {
      api.S.ci = i; api.S.t = 0;
      btns.a.setAttribute('aria-pressed', String(i === 0)); btns.b.setAttribute('aria-pressed', String(i === 1));
      [btns.a1, btns.a2, btns.a3].forEach(function (b) { b.hidden = i !== 0; });
      [btns.b1, btns.b2, btns.b3].forEach(function (b) { b.hidden = i !== 1; });
      ctx.sfx('click');
      api.update(false);
    }
    function finish() {
      if (ok[0] && ok[1]) { ctx.sfx('correct'); ctx.burst(16); ctx.solved(); }
    }
    function answer(i, good, text) {
      if (good) {
        ctx.sfx('correct'); ok[i] = true; ctx.note(text, 'good'); ctx.caption('נפתרו: מקרה א ' + (ok[0] ? '✓' : '○') + ' · מקרה ב ' + (ok[1] ? '✓' : '○')); finish();
      } else { ctx.sfx('error'); ctx.note(text); }
    }
    btns.a = ctx.button('מקרה א: ישר יורד', function () { showCase(0); }, { id: 'case4a', ghost: true });
    btns.b = ctx.button('מקרה ב: ישרים מקבילים', function () { showCase(1); }, { id: 'case4b', ghost: true });
    btns.a1 = ctx.button('f > g כש־' + m('x < 2'), function () {
      answer(0, true, 'נכון: ' + m(MINUS + '2x + 6 = x') + ' נותן ' + m('x = 2') + '. בדיקה ב־' + m('x = 0') + ': ' + m('f = 6') + ' ו־' + m('g = 0') + ', אז ' + m('f') + ' מעל, אף ש־' + m('f') + ' יורד.');
    }, { id: 'a1', target: 'verdicts' });
    btns.a2 = ctx.button('f > g כש־' + m('x > 2'), function () {
      answer(0, false, 'הכיוון הפוך. ב־' + m('x = 3') + ': ' + m('f = 0') + ' ו־' + m('g = 3') + ', אז ' + m('g') + ' מעל מימין. הישר היורד גבוה משמאל. בדוק ערך בדיקה משני הצדדים.');
    }, { id: 'a2' });
    btns.a3 = ctx.button('f > g כש־' + m('x ≥ 2'), function () {
      answer(0, false, 'ב־' + m('x = 2') + ' הגבהים שווים, ' + m('f = 2') + ' וגם ' + m('g = 2') + ', ואז ' + m('f') + ' אינו מעל ' + m('g') + '. וגם הכיוון הפוך: ' + m('f') + ' מעל משמאל.');
    }, { id: 'a3' });
    btns.b1 = ctx.button('לכל ' + m('x'), function () {
      answer(1, true, 'נכון: ' + m('f ' + MINUS + ' g = 3') + ' בכל ' + m('x') + ', כי השיפועים שווים. ' + m('f') + ' מעל ' + m('g') + ' בכל מקום, ואין נקודת מפגש.');
    }, { id: 'b1' });
    btns.b2 = ctx.button('אין ' + m('x') + ' כזה', function () {
      answer(1, false, 'מקבילים אינם נפגשים, אבל ' + m('f') + ' גבוה מ־' + m('g') + ' ב־' + m('3') + ' בכל ' + m('x') + ', ולכן התנאי מתקיים תמיד.');
    }, { id: 'b2' });
    btns.b3 = ctx.button(m('x > ' + MINUS + '3'), function () {
      answer(1, false, m('x + 2 = x ' + MINUS + ' 1') + ' נותן ' + m('2 = ' + MINUS + '1') + ', שאינו נכון לאף ' + m('x') + '. אין מפגש ואין גבול. בדוק ב־' + m('x = ' + MINUS + '5') + ': ' + m('f = ' + MINUS + '3') + ' ו־' + m('g = ' + MINUS + '6') + ', ו־' + m('f') + ' עדיין מעל.');
    }, { id: 'b3' });
    showCase(0);
  }
  /* ---------- scene 2: shade the domain on the number line ---------- */
  function scene2(ctx) {
    var V = { x0: -1, x1: 6, y0: -3, y1: 8, ystep: 1 };
    var G = Gr(V);
    var NL = 292;
    var S = { p: 0, open: false, dir: null };
    var done = false;
    var fl = [2, -1], gl = [-1, 5];
    ctx.draw(G.base('c2Clip') + G.tag('fL', CF, false, 'c2Clip') + G.tag('gL', CG, true, 'c2Clip')
      + G.label('fT', 'f', CF) + G.label('gT', 'g', CG)
      + '<circle id="meet" r="8" fill="' + PAL.goodSoft + '" stroke="' + PAL.good + '" stroke-width="3" visibility="hidden"/>'
      + '<path d="M' + G.L + ' ' + NL + ' H' + G.R + '" stroke="' + PAL.ink + '" stroke-width="2.5"/>'
      + svgText(G.R + 4, NL - 8, 'x', 15, PAL.ink, 'end')
      + '<line id="ray" y1="' + NL + '" y2="' + NL + '" stroke="' + PAL.good + '" stroke-width="8" stroke-linecap="round" opacity="0.75" visibility="hidden"/>'
      + '<g id="nlTicks"></g>'
      + '<g id="pt"><circle id="ptDot" r="9" stroke="' + PAL.ink + '" stroke-width="3"/></g>'
      + handleTag('hd', 'נקודת הגבול על ציר x; הזז אותה בגרירה, בכפתורים או בחיצים'));
    var tick = '';
    for (var i = Math.ceil(V.x0); i <= V.x1; i++) tick += '<line x1="' + G.px(i) + '" y1="' + (NL - 5) + '" x2="' + G.px(i) + '" y2="' + (NL + 5) + '" stroke="' + PAL.ink + '"/>' + svgText(G.px(i), NL + 22, num(i), 12, MUTED);
    ctx.el('nlTicks').innerHTML = tick;
    G.setLine(ctx.el('fL'), fl); G.setLine(ctx.el('gL'), gl);
    G.place(ctx.el('fT'), fl, true); G.place(ctx.el('gT'), gl, false);
    var hd = ctx.el('hd');
    var box = ctx.extra('<div class="sceneStrip"><b>פתור כדי למצוא את הגבול</b>'
      + '<div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap;font-family:Secular One,sans-serif;font-size:17px">'
      + '<bdi class="math" dir="ltr" style="color:' + CF + '">f(x) = 2x ' + MINUS + ' 1</bdi><bdi class="math" dir="ltr" style="color:' + CG + '">g(x) = ' + MINUS + 'x + 5</bdi></div>'
      + '<bdi class="math" dir="ltr" style="font-family:Secular One,sans-serif;font-size:18px">2x ' + MINUS + ' 1 = ' + MINUS + 'x + 5</bdi></div>'
      + '<div class="stepper" dir="ltr" style="margin-top:10px"><div class="unit" dir="ltr"><bdi class="math var" dir="ltr">x</bdi>'
      + stepBtn('c2M', -1, MINUS, 'הקטן את נקודת הגבול') + '<bdi class="var math" dir="ltr" data-val style="min-width:34px" aria-live="polite">0</bdi>'
      + stepBtn('c2P', 1, '+', 'הגדל את נקודת הגבול') + '</div></div>');
    ctx.register('stepper', box);
    function update() {
      var x = G.px(S.p);
      hd.setAttribute('transform', 'translate(' + x + ' ' + NL + ')');
      hd.setAttribute('aria-valuemin', String(V.x0)); hd.setAttribute('aria-valuemax', String(V.x1));
      hd.setAttribute('aria-valuenow', String(S.p));
      hd.setAttribute('aria-valuetext', 'נקודת הגבול ב־' + num(S.p) + ', ' + (S.open ? 'עיגול פתוח' : 'עיגול סגור') + (S.dir ? (S.dir === 'R' ? ', קרן ימינה' : ', קרן שמאלה') : ', בלי קרן'));
      var dot = ctx.el('ptDot');
      dot.setAttribute('cx', x); dot.setAttribute('cy', NL);
      dot.setAttribute('fill', S.open ? '#fff' : PAL.ink);
      var ray = ctx.el('ray');
      if (S.dir) {
        ray.setAttribute('visibility', 'visible');
        ray.setAttribute('x1', S.dir === 'R' ? x + 11 : x - 11); ray.setAttribute('x2', S.dir === 'R' ? G.R - 4 : G.L + 4);
      } else ray.setAttribute('visibility', 'hidden');
      box.querySelector('[data-val]').textContent = num(S.p);
      box.querySelector('#c2M').disabled = S.p <= V.x0; box.querySelector('#c2P').disabled = S.p >= V.x1;
      btnOpen.textContent = S.open ? 'עיגול פתוח (לא כולל)' : 'עיגול סגור (כולל)';
      btnOpen.setAttribute('aria-pressed', String(S.open));
      btnL.setAttribute('aria-pressed', String(S.dir === 'L')); btnR.setAttribute('aria-pressed', String(S.dir === 'R'));
      ctx.caption('סימנת: נקודה ב־' + m(num(S.p)) + ' · ' + (S.open ? 'עיגול פתוח' : 'עיגול סגור') + ' · ' + (S.dir ? (S.dir === 'R' ? 'קרן ימינה' : 'קרן שמאלה') : 'בלי קרן'));
    }
    function move(p) { S.p = clamp(p, V.x0, V.x1); ctx.sfx('tick'); update(); }
    box.querySelectorAll('[data-d]').forEach(function (n) { n.addEventListener('click', function () { move(S.p + Number(n.getAttribute('data-d'))); }); });
    hd.addEventListener('keydown', function (event) {
      var k = event.key;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].indexOf(k) < 0) return;
      event.preventDefault();
      if (k === 'Home') move(V.x0); else if (k === 'End') move(V.x1); else move(S.p + (k === 'ArrowRight' || k === 'ArrowUp' ? 1 : -1));
    });
    ctx.drag(hd, {
      move: function (x) { S.p = clamp(Math.round(V.x0 + (x - G.L) / (G.R - G.L) * (V.x1 - V.x0)), V.x0, V.x1); update(); },
      end: function () { update(); }
    });
    var btnL = ctx.button('קרן שמאלה', function () { S.dir = 'L'; ctx.sfx('click'); update(); }, { id: 'c2L', ghost: true });
    var btnR = ctx.button('קרן ימינה', function () { S.dir = 'R'; ctx.sfx('click'); update(); }, { id: 'c2R', ghost: true });
    var btnOpen = ctx.button('', function () { S.open = !S.open; ctx.sfx('click'); update(); }, { id: 'c2Open', ghost: true });
    ctx.button('בדוק את הסימון', function () {
      if (S.p !== 2) {
        ctx.sfx('error');
        var f = val10(fl, S.p * 10), g = val10(gl, S.p * 10);
        ctx.note('ב־' + m('x = ' + num(S.p)) + ': ' + m('f = ' + fm(f)) + ' ו־' + m('g = ' + fm(g)) + '. הם לא שווים, אז זו לא נקודת המפגש.' + (S.p === 4 ? ' בהעברת אגפים ' + m(MINUS + '1') + ' עובר כ־' + m('+1') + ' ו־' + m(MINUS + 'x') + ' כ־' + m('+x') + ': ' + m('3x = 6') + '.' : ' פתור ' + m('2x ' + MINUS + ' 1 = ' + MINUS + 'x + 5') + '.'));
        return;
      }
      if (S.dir !== 'R') {
        ctx.sfx('error');
        ctx.note(S.dir === 'L'
          ? 'הנקודה נכונה, אבל הכיוון הפוך. בדוק ב־' + m('x = 3') + ': ' + m('f = 5') + ' ו־' + m('g = 2') + ', אז ' + m('f') + ' מעל מימין. הקרן צריכה ללכת ימינה.'
          : 'הנקודה נכונה. עכשיו בחר כיוון: בדוק ערך בדיקה, למשל ' + m('x = 3') + ' (' + m('f = 5') + ' ו־' + m('g = 2') + '), ואז בחר איפה ' + m('f') + ' מעל.');
        return;
      }
      if (!S.open) {
        ctx.sfx('error');
        ctx.note('הכיוון נכון, אבל ב־' + m('x = 2') + ' הגבהים שווים, ' + m('f = 3') + ' וגם ' + m('g = 3') + '. אז ' + m('f') + ' לא מעל ' + m('g') + ' שם, ואי־שוויון חזק מסומן בעיגול פתוח.');
        return;
      }
      ctx.note('נכון: ' + m('f(x) > g(x)') + ' כש־' + m('x > 2') + '. בדיקה ב־' + m('x = 3') + ': ' + m('f = 5') + ' ו־' + m('g = 2') + '. העיגול פתוח כי ב־' + m('x = 2') + ' הגבהים שווים.', 'good');
      var mt = ctx.el('meet'); mt.setAttribute('cx', G.px(2)); mt.setAttribute('cy', G.py(3)); mt.setAttribute('visibility', 'visible');
      if (!done) { done = true; ctx.sfx('correct'); ctx.burst(16); ctx.solved(); }
    }, { id: 'c2Check', target: 'verdicts' });
    ctx.note('פתור את ' + m('2x ' + MINUS + ' 1 = ' + MINUS + 'x + 5') + ', הצב את הגבול על ציר ' + m('x') + ', בחר עיגול פתוח או סגור וקרן, ולחץ "בדוק".');
    update();
  }
  /* ---------- steps ---------- */
  var steps = [
    {
      mode: 'intro', tA: 'מי מעל מי?', sub: 'שני ישרים, שאלה אחת: באילו ערכי x הקו המלא f גבוה מהמקווקו g?',
      tip: 'שלום, אני אליהו. שני ישרים, ושאלה אחת: מתי הכתום גבוה מהכחול? הכתובת היא תחום של x.',
      emoji: '📈', eq: 'f(x) > g(x)',
      note: 'שני הישרים: ' + m('f(x) = x + 1') + ' ו־' + m('g(x) = 7 ' + MINUS + ' x') + '. המשחק עובד גם עם כפתורי המסך וגם עם המקלדת, וגרירה היא לא חובה.',
      cue: 'מוכן להשוות גבהים?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'חוצה אנכי', sub: 'הזז את הקו האנכי בגרירה, בכפתורי ' + m(MINUS) + ' ו־' + m('+') + ' או בחיצים (Home ו־End לקצוות) וקרא את שני הגבהים.',
      tip: 'שים את החוצה ב־' + m('x = 1') + ', ואחר כך ב־' + m('x = 5') + ', ואת ' + m('x = 3') + '. השווה גבהים, לא מקומות.',
      aspect: [W, 280], alt: 'מערכת צירים עם הישר המלא f(x) שווה x ועוד 1 והישר המקווקו g(x) שווה 7 פחות x, שנפגשים ב־3 וגובה 4, וקו אנכי שמראה את הגבהים',
      cue: 'בדוק ערך משמאל, ערך מימין ואת x שווה 3', cueDone: 'בדקת את שלושת המקומות. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'stepper', text: 'לחץ על פלוס ומינוס, או על הנקודה השחורה והחיצים.' }, setup: scene1
    },
    {
      mode: 'quiz', tA: 'מתי f קטן מ־g?', sub: m('f(x) = x + 1') + ' ו־' + m('g(x) = 7 ' + MINUS + ' x') + '. לאילו ' + m('x') + ' מתקיים ' + m('f(x) < g(x)') + '?',
      tip: 'משמאל למפגש, איזה ישר נמוך יותר? בדוק ערך משני הצדדים.', btn: 'המשך ←',
      win: 'בדיוק. משמאל לנקודת המפגש f נמוך מ־g.', wrongSay: 'בדוק ערך בדיקה בשני הישרים ולא רק את הכיוון.',
      opts: [
        { t: m('x < 3'), c: true, f: 'נכון: ב־' + m('x = 1') + ' יש ' + m('f = 2') + ' ו־' + m('g = 6') + ', אז ' + m('f') + ' נמוך. המפגש ב־' + m('x = 3') + '.' },
        { t: m('x > 3'), f: 'בלבלת בין הכיוונים. ב־' + m('x = 5') + ': ' + m('f = 6') + ' ו־' + m('g = 2') + ', ו־' + m('6 < 2') + ' אינו נכון.' },
        { t: m('x < 1'), f: 'קראת את החיתוך של f עם ציר y, שהוא ' + m('1') + '. הגבול הוא המפגש של שני הישרים, לא חיתוך עם ציר.' },
        { t: m('x < 7'), f: 'קראת את החיתוך של g עם ציר y, שהוא ' + m('7') + '. ב־' + m('x = 5') + ' כבר ' + m('f = 6') + ' ו־' + m('g = 2') + ', ו־' + m('f') + ' גבוה.' }
      ],
      hints: ['חפש את ' + m('x') + ' שבו שני הישרים נפגשים: ' + m('x + 1 = 7 ' + MINUS + ' x') + '.', m('2x = 6') + ', ולכן ' + m('x = 3') + '.']
    },
    {
      mode: 'scene', tA: 'צובעים את התחום', sub: 'פתור את ' + m('2x ' + MINUS + ' 1 = ' + MINUS + 'x + 5') + ' וסמן את התחום על ציר x. בגרירה, בכפתורים או בחיצים.',
      tip: 'המפגש הוא הגבול. אחר כך בדוק ערך בדיקה לבחירת כיוון, ועיגול פתוח או סגור.',
      aspect: [W, 330], alt: 'מערכת צירים עם הישר המלא f(x) שווה 2x פחות 1 והישר המקווקו g(x) שווה מינוס x ועוד 5, ומתחתיה ציר x לסימון קרן',
      cue: 'סמן את הגבול, את סוג העיגול ואת הכיוון', cueDone: 'סימנת נכון. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'stepper', text: 'פתור קודם את המשוואה, ואז הזז את הנקודה על ציר x.' }, setup: scene2
    },
    {
      mode: 'quiz', tA: 'מתי f גדול מ־g?', sub: m('f(x) = 2x ' + MINUS + ' 1') + ' ו־' + m('g(x) = ' + MINUS + 'x + 5') + '. לאילו ' + m('x') + ' מתקיים ' + m('f(x) > g(x)') + '?',
      tip: 'מצא מפגש, ואז בחר ערך בדיקה. זכור שבמפגש עצמו הגבהים שווים.', btn: 'המשך ←',
      win: 'נכון. מימין ל־2 הקו f מעל g, והנקודה עצמה לא נכללת.', wrongSay: 'בדוק ערך בדיקה בשני הישרים.',
      opts: [
        { t: m('x > 2'), c: true, f: 'נכון: ' + m('3x = 6') + ' נותן ' + m('x = 2') + '. ב־' + m('x = 3') + ': ' + m('f = 5') + ' ו־' + m('g = 2') + '.' },
        { t: m('x < 2'), f: 'הכיוון הפוך. ב־' + m('x = 0') + ': ' + m('f = ' + MINUS + '1') + ' ו־' + m('g = 5') + ', אז ' + m('g') + ' מעל. זה התחום של ' + m('f < g') + '.' },
        { t: m('x > 4'), f: 'טעות בהעברת אגפים: ' + m('2x ' + MINUS + ' x = 5 ' + MINUS + ' 1') + '. נכון: ' + m('2x + x = 5 + 1') + ', כלומר ' + m('3x = 6') + '. בדוק ' + m('x = 3') + ': ' + m('f = 5') + ' ו־' + m('g = 2') + ', ו־' + m('f') + ' כבר מעל.' },
        { t: m('x ≥ 2'), f: 'ב־' + m('x = 2') + ' הגבהים שווים, ' + m('f = 3') + ' וגם ' + m('g = 3') + '. אז ' + m('f') + ' לא מעל ' + m('g') + ' שם, וצריך ' + m('x > 2') + ' בלבד.' }
      ],
      hints: ['פתור ' + m('2x ' + MINUS + ' 1 = ' + MINUS + 'x + 5') + ' כדי למצוא את הגבול.', m('3x = 6') + ', ולכן ' + m('x = 2') + '.']
    },
    {
      mode: 'scene', tA: 'מדויק, לא בערך', sub: 'המפגש נראה בערך ב־' + m('2') + '. כוונן את ' + m('x') + ' בצעדים של ' + m('0.1') + ' בכפתורים, בגרירה או בחיצים, עד שהגבהים שווים.',
      tip: 'פתור ' + m('3x ' + MINUS + ' 5 = ' + MINUS + '2x + 4') + ' ובדוק שהערך נותן אותו גובה בשני הישרים.',
      aspect: [W, 280], alt: 'מערכת צירים עם הישר המלא f(x) שווה 3x פחות 5 והישר המקווקו g(x) שווה מינוס 2x ועוד 4, שנפגשים ליד x שווה 1.8',
      cue: 'כוונן את x עד ש־f ו־g שווים, ובחר כיוון', cueDone: 'מצאת מפגש מדויק וכיוון נכון. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'stepper', text: 'השתמש בכפתורי ' + m('0.1') + ' עד שההפרש ' + m('f ' + MINUS + ' g') + ' הוא ' + m('0') + '.' }, setup: scene3
    },
    {
      mode: 'quiz', tA: 'מתי g גדול מ־f?', sub: m('f(x) = 3x ' + MINUS + ' 5') + ' ו־' + m('g(x) = ' + MINUS + '2x + 4') + '. לאילו ' + m('x') + ' מתקיים ' + m('g(x) > f(x)') + '?',
      tip: 'פתור את המשוואה בדיוק. אל תעגל מהציור.', btn: 'המשך ←',
      win: 'כן. המפגש ב־1.8, ומשמאלו g מעל f.', wrongSay: 'הצב את הערך בשני הישרים ובדוק אם הגבהים שווים.',
      opts: [
        { t: m('x < 1.8'), c: true, f: 'נכון: ' + m('5x = 9') + ' נותן ' + m('x = 1.8') + '. ב־' + m('x = 0') + ': ' + m('g = 4') + ' ו־' + m('f = ' + MINUS + '5') + '.' },
        { t: m('x < 2'), f: 'עיגלת את המפגש מהציור. הצב ' + m('x = 2') + ': ' + m('f = 1') + ' ו־' + m('g = 0') + '. אם התוצאות שונות, הערך לא מדויק.' },
        { t: m('x > 1.8'), f: 'הכיוון הפוך. ב־' + m('x = 3') + ': ' + m('f = 4') + ' ו־' + m('g = ' + MINUS + '2') + ', אז ' + m('f') + ' מעל מימין.' },
        { t: m('x < ' + MINUS + '0.2'), f: 'שגיאת סימן בהעברת אגפים: ' + m('5x = ' + MINUS + '1') + '. נכון: ' + m('3x + 2x = 4 + 5') + ', כלומר ' + m('5x = 9') + '.' }
      ],
      hints: ['השווה: ' + m('3x ' + MINUS + ' 5 = ' + MINUS + '2x + 4') + '.', 'העבר: ' + m('3x + 2x = 4 + 5') + ', כלומר ' + m('5x = 9') + '.']
    },
    {
      mode: 'scene', tA: 'ישר יורד וישרים מקבילים', sub: 'שני מקרים. הזז את החוצה בגרירה, בכפתורים או בחיצים, ובחר את התחום הנכון בכל מקרה.',
      tip: 'ישר יורד לא הופך את הכיוון בלי בדיקה. ובישרים מקבילים, שאל מי גבוה בכל ' + m('x') + '.',
      aspect: [W, 280], alt: 'מערכת צירים עם שני ישרים. במקרה א f יורד ו־g עולה, ובמקרה ב שני ישרים מקבילים ש־f גבוה מ־g ב־3',
      cue: 'פתור את שני המקרים', cueDone: 'פתרת את שני המקרים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'stepper', text: 'בדוק ערך משמאל ומימין לפני שאתה בוחר.' }, setup: scene4
    },
    {
      mode: 'quiz', tA: 'ישרים מקבילים', sub: m('f(x) = x + 2') + ' ו־' + m('g(x) = x ' + MINUS + ' 1') + '. מתי ' + m('f(x) > g(x)') + '?',
      tip: 'בישרים מקבילים אין מפגש. שאל כמה גבוה f מעל g.', btn: 'לסיכום ←',
      win: 'נכון. f גבוה מ־g ב־3 בכל x.', wrongSay: 'חשב את ההפרש ' + 'f פחות g' + ' בכמה ערכי x.',
      opts: [
        { t: 'לכל ' + m('x'), c: true, f: m('f ' + MINUS + ' g = (x + 2) ' + MINUS + ' (x ' + MINUS + ' 1) = 3') + ' בכל ' + m('x') + '. ' + m('f') + ' תמיד מעל.' },
        { t: m('x > ' + MINUS + '3'), f: 'פתרת ' + m('x + 2 = x ' + MINUS + ' 1') + ' כאילו יש מפגש, וקיבלת ' + m('2 = ' + MINUS + '1') + '. אין מפגש. בדוק ' + m('x = ' + MINUS + '5') + ': ' + m('f = ' + MINUS + '3') + ' ו־' + m('g = ' + MINUS + '6') + '.' },
        { t: 'אין פתרון', f: 'חשבת שמקבילים לא נחתכים ולכן אין תחום. אבל ' + m('f') + ' גבוה מ־' + m('g') + ' ב־' + m('3') + ' בכל ' + m('x') + ', ולכן כל ' + m('x') + ' מתאים.' },
        { t: m('x > 3'), f: 'קראת את הפרש הגבהים, ' + m('3') + ', כמיקום על ציר x. ההפרש הוא גובה, ולא ערך של ' + m('x') + '.' }
      ],
      hints: ['חשב ' + m('f ' + MINUS + ' g') + ' בשני ערכים, למשל ' + m('x = 0') + ' ו־' + m('x = 4') + '.', 'בשניהם ההפרש הוא ' + m('3') + '.']
    },
    {
      mode: 'finish', tA: 'סיימת את מי מעל מי', sub: 'מפגש מהמשוואה, ערך בדיקה מכל צד, ותחום של x.',
      tip: 'הציור נותן כיוון, והחישוב נותן ערך מדויק.', cue: 'אפשר לתרגל בבונוס או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'הכלל:',
      formula: 'מפגש מ־' + m('f(x) = g(x)') + ', ערך בדיקה מכל צד, ותחום של ' + m('x') + '. המשחק מכסה השוואת שני ישרים בלבד.'
    }
  ];
  window.NoamGame.boot({
    slug: 'graphical-inequalities-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'השוואת גבהים של שני ישרים', math: 'f(x) < g(x)' },
      { step: 4, name: 'תחום x מנקודת המפגש', math: 'x > 2' },
      { step: 6, name: 'מפגש מדויק ולא מעוגל', math: 'x = 1.8' },
      { step: 8, name: 'ישרים מקבילים ללא מפגש', math: 'f(x) − g(x) = 3' }
    ],
    bonus: {
      label: 'תרגול: מי מעל מי?', closeLabel: 'סגור את התרגול', hint: 'בחר סימן ומספר ובדוק.',
      setup: function (box, ctx) {
        var q = null, sign = null, guess = 0, count = 0;
        box.innerHTML = '<div class="bTitle">מי מעל מי?</div><div class="bSub" data-sub></div>'
          + '<div class="bChip" dir="ltr" data-eq style="display:flex;flex-direction:column;gap:4px;align-items:center;font-size:19px"></div>'
          + '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap" data-signs>'
          + '<button type="button" data-s="gt" aria-pressed="false" style="min-height:44px;min-width:44px">x &gt;</button>'
          + '<button type="button" data-s="lt" aria-pressed="false" style="min-height:44px;min-width:44px">x &lt;</button></div>'
          + '<div class="stepper" dir="ltr" data-num><div class="unit" dir="ltr"><bdi class="math var" dir="ltr">?</bdi>'
          + stepBtn('bnM', -1, MINUS, 'הקטן את המספר') + '<bdi class="var math" dir="ltr" data-val style="min-width:34px" aria-live="polite">0</bdi>'
          + stepBtn('bnP', 1, '+', 'הגדל את המספר') + '</div></div>'
          + '<div data-alt style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap" hidden>'
          + '<button type="button" data-a="all" style="min-height:44px;min-width:44px">לכל x</button>'
          + '<button type="button" data-a="none" style="min-height:44px;min-width:44px">אין x כזה</button></div>'
          + '<div class="bOk" data-ok role="status" aria-live="polite" hidden></div>'
          + '<button type="button" class="bDice" data-check style="min-height:44px;min-width:44px">בדוק</button>'
          + '<button type="button" class="bDice" data-roll style="min-height:44px;min-width:44px">שאלה חדשה ↻</button>';
        function ri(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
        function roll() {
          var a, b, c, d, x0, which = Math.random() < 0.5 ? 'f' : 'g';
          count += 1;
          if (count % 5 === 0) {
            a = ri(-3, 3); c = a; b = ri(-5, 5);
            do { d = ri(-5, 5); } while (d === b);
            q = { a: a, b: b, c: c, d: d, which: which, par: true };
          } else {
            do {
              a = ri(-3, 3); c = ri(-3, 3); x0 = ri(-6, 6); b = ri(-5, 5);
              d = b + (a - c) * x0;
            } while (a === c || (d - b) % (a - c) !== 0 || Math.abs(d) > 20);
            q = { a: a, b: b, c: c, d: d, which: which, par: false, x0: (d - b) / (a - c) };
          }
          sign = null; guess = 0;
          var sub = box.querySelector('[data-sub]');
          sub.textContent = 'מתי ' + (which === 'f' ? 'f(x) > g(x)' : 'g(x) > f(x)') + '?';
          box.querySelector('[data-eq]').innerHTML = '<span dir="ltr">f(x) = ' + lin(q.a, q.b) + '</span><span dir="ltr">g(x) = ' + lin(q.c, q.d) + '</span>';
          box.querySelector('[data-signs]').hidden = q.par; box.querySelector('[data-num]').hidden = q.par;
          box.querySelector('[data-alt]').hidden = !q.par;
          box.querySelectorAll('[data-s]').forEach(function (n) { n.setAttribute('aria-pressed', 'false'); });
          box.querySelector('[data-val]').textContent = '0';
          box.querySelector('[data-ok]').hidden = true;
        }
        function say(text, good) {
          var ok = box.querySelector('[data-ok]');
          ok.hidden = false; ok.style.color = good ? PAL.good : '#b91c1c'; ok.innerHTML = text;
          if (good) ctx.sfx('correct'); else ctx.sfx('error');
        }
        box.querySelectorAll('[data-s]').forEach(function (n) {
          n.addEventListener('click', function () {
            sign = n.getAttribute('data-s'); ctx.sfx('click');
            box.querySelectorAll('[data-s]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === n)); });
          });
        });
        box.querySelectorAll('[data-d]').forEach(function (n) {
          n.addEventListener('click', function () {
            guess = clamp(guess + Number(n.getAttribute('data-d')), -8, 8); ctx.sfx('tick');
            box.querySelector('[data-val]').textContent = num(guess);
          });
        });
        box.querySelectorAll('[data-a]').forEach(function (n) {
          n.addEventListener('click', function () {
            var allOk = q.which === 'f' ? q.b > q.d : q.d > q.b;
            var pickAll = n.getAttribute('data-a') === 'all';
            if (pickAll === allOk) say('נכון: הישרים מקבילים, ' + bdi('f ' + MINUS + ' g = ' + num(q.b - q.d)) + '. ' + (allOk ? 'התנאי מתקיים לכל x.' : 'התנאי לא מתקיים באף x.'), true);
            else say('הישרים מקבילים ואין מפגש, אבל יש גובה קבוע: ' + bdi('f ' + MINUS + ' g = ' + num(q.b - q.d)) + '. לפי הסימן שלו מחליטים לכל x או לאף x.', false);
          });
        });
        box.querySelector('[data-check]').addEventListener('click', function () {
          if (q.par) { say('בחר "לכל x" או "אין x כזה".', false); return; }
          if (!sign) { say('בחר קודם סימן: x גדול או x קטן.', false); return; }
          var wantGt = q.which === 'f' ? q.a > q.c : q.c > q.a;
          var right = wantGt ? 'gt' : 'lt';
          var meet = bdi('x = ' + num(q.x0));
          if (guess === q.x0 && sign === right) say('נכון: המפגש ' + meet + ' (' + bdi(lin(q.a, q.b) + ' = ' + lin(q.c, q.d)) + '), והכיוון נכון.', true);
          else if (guess === q.x0) say('המפגש נכון, ' + meet + ', אבל הכיוון הפוך (או שבלבלת בין f ל־g). בדוק ערך בדיקה בצד אחד של המפגש.', false);
          else say('בדוק את ' + bdi('x = ' + num(guess)) + ': ' + bdi('f = ' + num(q.a * guess + q.b)) + ' ו־' + bdi('g = ' + num(q.c * guess + q.d)) + '. הם לא שווים, אז זה לא המפגש. פתור ' + bdi('f(x) = g(x)') + '.', false);
        });
        box.querySelector('[data-roll]').addEventListener('click', function () { ctx.sfx('click'); roll(); });
        roll();
      }
    }
  });
}());
