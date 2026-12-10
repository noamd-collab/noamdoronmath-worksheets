/**
 * שיפוע וישר דרך הראשית — an engine game.
 *
 * The idea: in y = mx the number m is the climb for every single step to the
 * right. At x = 0 also y = 0, so the line passes through the origin, and
 * m = y ÷ x for every point on it with x not zero.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var P = window.NoamGame.palette;
  var INK = P.ink, MAIN = P.main, SOFT = P.soft, LINE = P.line;
  var WARM = '#f59e0b', WARM_SOFT = '#fdf0d8', GOOD = '#1d7a46', MUTED = '#475569', RED = '#c2410c';
  var W = 402, H = 290;
  var FONT = 'Secular One, sans-serif';

  function num(n) { return n < 0 ? '\u2212' + (-n) : String(n); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function bdi(t) { return '<bdi class="math" dir="ltr">' + t + '</bdi>'; }
  function btnCss() {
    return 'min-height:44px;min-width:44px;border:2px solid ' + MAIN + ';border-radius:12px;background:' + SOFT
      + ';color:' + P.dark + ';font-size:15px;font-weight:700;padding:0 10px;cursor:pointer';
  }
  var FOCUS = '<style>#sceneSvg [tabindex]:focus-visible{outline:none}#sceneSvg [tabindex]:focus-visible circle+circle{stroke:'
    + WARM + ';stroke-width:5}#sceneExtra button:focus-visible,#sceneExtra input:focus-visible,#bonus button:focus-visible{outline:3px solid #b45309;outline-offset:2px}'
    + '#sceneExtra button,#bonus button{min-height:44px;min-width:44px}</style>';

  /** The text of y = mx, with the usual shortcuts (1x becomes x). */
  function eqText(sl) {
    if (sl === 0) return 'y = 0';
    if (sl === 1) return 'y = x';
    if (sl === -1) return 'y = \u2212x';
    return 'y = ' + num(sl) + 'x';
  }

  /**
   * A coordinate frame: c = {x0, x1, y0, y1, tx, ty}. Returns the mapping
   * in both directions plus the grid, axes and tick numbers as markup.
   */
  function plot(c) {
    var L = 44, R = 382, T = 14, B = 268;
    var sx = (R - L) / (c.x1 - c.x0), sy = (B - T) / (c.y1 - c.y0);
    var o = { L: L, R: R, T: T, B: B, c: c };
    o.px = function (x) { return L + sx * (x - c.x0); };
    o.py = function (y) { return B - sy * (y - c.y0); };
    o.ix = function (X) { return c.x0 + (X - L) / sx; };
    o.iy = function (Y) { return c.y0 + (B - Y) / sy; };
    var out = '<defs><clipPath id="clipG"><rect x="' + L + '" y="' + T + '" width="' + (R - L) + '" height="' + (B - T) + '"/></clipPath></defs>'
      + '<rect x="' + L + '" y="' + T + '" width="' + (R - L) + '" height="' + (B - T) + '" fill="#fff" stroke="' + LINE + '" stroke-width="1"/>';
    var v, lab = '<g font-family="' + FONT + '" font-size="10" fill="' + MUTED + '" direction="ltr">';
    for (v = c.x0; v <= c.x1 + 1e-9; v += c.tx) {
      out += '<line x1="' + o.px(v) + '" y1="' + T + '" x2="' + o.px(v) + '" y2="' + B + '" stroke="' + LINE + '" stroke-width="0.8" opacity=".8"/>';
      lab += '<text x="' + o.px(v) + '" y="' + (B + 14) + '" text-anchor="middle">' + num(v) + '</text>';
    }
    for (v = c.y0; v <= c.y1 + 1e-9; v += c.ty) {
      out += '<line x1="' + L + '" y1="' + o.py(v) + '" x2="' + R + '" y2="' + o.py(v) + '" stroke="' + LINE + '" stroke-width="0.8" opacity=".8"/>';
      lab += '<text x="' + (L - 6) + '" y="' + (o.py(v) + 3.5) + '" text-anchor="end">' + num(v) + '</text>';
    }
    out += lab + '</g>';
    var ax = clamp(o.px(0), L, R), ay = clamp(o.py(0), T, B);
    out += '<line x1="' + L + '" y1="' + ay + '" x2="' + R + '" y2="' + ay + '" stroke="' + INK + '" stroke-width="1.8"/>'
      + '<line x1="' + ax + '" y1="' + T + '" x2="' + ax + '" y2="' + B + '" stroke="' + INK + '" stroke-width="1.8"/>'
      + '<g font-family="' + FONT + '" font-size="13" fill="' + INK + '" direction="ltr"><text x="' + (R + 4) + '" y="' + (ay + 4) + '">x</text>'
      + '<text x="' + (ax + 7) + '" y="' + (T + 11) + '">y</text></g>';
    o.base = out;
    /** A line y = sl * x + ic across the whole frame. */
    o.line = function (id, sl, ic, color, w, dash) {
      return '<line id="' + id + '" x1="' + o.px(c.x0) + '" y1="' + o.py(sl * c.x0 + ic) + '" x2="' + o.px(c.x1) + '" y2="' + o.py(sl * c.x1 + ic) + '"'
        + ' stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' clip-path="url(#clipG)"/>';
    };
    o.setLine = function (el, sl, ic) {
      el.setAttribute('y1', o.py(sl * c.x0 + ic));
      el.setAttribute('y2', o.py(sl * c.x1 + ic));
    };
    o.dot = function (x, y, color, r, label) {
      return '<circle cx="' + o.px(x) + '" cy="' + o.py(y) + '" r="' + (r || 5) + '" fill="' + color + '" stroke="#fff" stroke-width="2"/>'
        + (label ? '<text x="' + (o.px(x) + 9) + '" y="' + (o.py(y) - 9) + '" direction="ltr" font-family="' + FONT + '" font-size="13" fill="' + INK + '">' + label + '</text>' : '');
    };
    return o;
  }

  /** A draggable, focusable handle: a big transparent disc and a visible dot. */
  function handle(id, label, color) {
    return '<g id="' + id + '" style="cursor:grab" tabindex="0" role="button" aria-label="' + label + '">'
      + '<circle r="24" fill="transparent"/>'
      + '<circle r="9" fill="' + color + '" stroke="#fff" stroke-width="2.5"/></g>';
  }

  /* ---------- scene 1: trays of cups, a point sliding along y = 6x ---------- */
  function traysScene(ctx) {
    var G = plot({ x0: 0, x1: 4, y0: 0, y1: 24, tx: 1, ty: 6 });
    var k = 2, seen = { 2: true }, guess = 1, done = false;
    ctx.draw(FOCUS + G.base + G.line('ln', 6, 0, INK, 3.5)
      + '<g id="seenDots"></g>'
      + '<line id="gv" stroke="' + WARM + '" stroke-width="2" stroke-dasharray="5 4"/>'
      + '<line id="gh" stroke="' + MAIN + '" stroke-width="2" stroke-dasharray="5 4"/>'
      + handle('pt', 'נקודה על הישר. חצים ימינה ושמאלה מוסיפים ומורידים מגש', MAIN));
    var gP = ctx.el('pt');
    function cell(id, txt) {
      return '<td style="padding:6px 4px;border:1px solid ' + LINE + '">' + bdi('<span data-c="' + id + '">' + txt + '</span>') + '</td>';
    }
    var box = ctx.extra('<div class="sceneStrip" style="padding:8px 10px;overflow-x:auto"><table dir="rtl" style="width:100%;border-collapse:collapse;text-align:center;font-weight:700">'
      + '<tr><th style="padding:6px 4px;border:1px solid ' + LINE + '">מגשים ' + bdi('x') + '</th>' + cell('x1', '1') + cell('x2', '2') + cell('x3', '3') + '</tr>'
      + '<tr><th style="padding:6px 4px;border:1px solid ' + LINE + '">כוסות ' + bdi('y') + '</th>' + cell('y1', '?') + cell('y2', '?') + cell('y3', '?') + '</tr>'
      + '<tr><th style="padding:6px 4px;border:1px solid ' + LINE + '">' + bdi('y \u00F7 x') + '</th>' + cell('r1', '?') + cell('r2', '?') + cell('r3', '?') + '</tr></table></div>'
      + '<div class="sceneStrip" style="margin-top:8px;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;padding:10px">'
      + '<button type="button" data-d="-1" style="' + btnCss() + '">\u2212 מגש</button>'
      + '<button type="button" data-d="1" style="' + btnCss() + '">+ מגש</button></div>'
      + '<div class="sceneStrip" style="margin-top:8px;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;padding:10px">'
      + '<b>' + bdi('m') + ' =</b>'
      + '<button type="button" data-g="-1" aria-label="הקטן את m" style="' + btnCss() + '">\u2212</button>'
      + '<span class="math" data-gv style="font-family:' + FONT + ';font-size:20px;min-width:34px;text-align:center">1</span>'
      + '<button type="button" data-g="1" aria-label="הגדל את m" style="' + btnCss() + '">+</button>'
      + '<button type="button" data-check style="' + btnCss() + ';background:' + WARM_SOFT + ';border-color:' + WARM + '">בדוק</button></div>');
    ctx.register('tray', box);
    function setC(id, txt) { box.querySelector('[data-c="' + id + '"]').textContent = txt; }
    function ready() { return seen[1] && seen[2] && seen[3]; }
    function render() {
      var y = 6 * k;
      gP.setAttribute('transform', 'translate(' + G.px(k) + ' ' + G.py(y) + ')');
      var gv = ctx.el('gv'), gh = ctx.el('gh');
      gv.setAttribute('x1', G.px(k)); gv.setAttribute('x2', G.px(k)); gv.setAttribute('y1', G.py(y)); gv.setAttribute('y2', G.py(0));
      gh.setAttribute('x1', G.px(0)); gh.setAttribute('x2', G.px(k)); gh.setAttribute('y1', G.py(y)); gh.setAttribute('y2', G.py(y));
      var dots = '';
      [1, 2, 3].forEach(function (i) {
        if (seen[i]) dots += G.dot(i, 6 * i, GOOD, 5);
        setC('y' + i, seen[i] ? String(6 * i) : '?');
        setC('r' + i, seen[i] ? 6 * i + ' \u00F7 ' + i + ' = 6' : '?');
      });
      ctx.el('seenDots').innerHTML = dots;
      box.querySelector('[data-gv]').textContent = num(guess);
      if (k > 0) ctx.caption(m(y + ' \u00F7 ' + k + ' = 6'));
      else ctx.caption(m('x = 0, y = 0'));
      if (done) return;
      if (k === 0) ctx.note('בלי מגשים אין כוסות. ב־' + m('x = 0') + ' אי אפשר לחשב מנה, כי אי אפשר לחלק ב־' + m('0') + '. הישר עובר בראשית.');
      else if (!ready()) ctx.note('מלא את הטבלה: עמוד על ' + m('x = 1') + ', ' + m('x = 2') + ' ו־' + m('x = 3') + '. בכל נקודה ' + m('y \u00F7 x') + ' יוצא אותו מספר.');
      else ctx.note('בכל נקודה המנה היא ' + m('6') + '. כתוב עכשיו את ' + m('m') + ' ולחץ "בדוק".');
    }
    function setK(v) {
      v = clamp(v, 0, 4);
      if (v === k) return;
      k = v;
      if (k >= 1 && k <= 3) seen[k] = true;
      ctx.sfx('tick');
      render();
    }
    ctx.drag(gP, {
      move: function (x) { setK(Math.round(G.ix(x))); }
    });
    gP.addEventListener('keydown', function (e) {
      var d = 0;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') d = 1;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') d = -1;
      else return;
      e.preventDefault();
      setK(k + d);
    });
    box.querySelectorAll('[data-d]').forEach(function (b) {
      b.addEventListener('click', function () { setK(k + Number(b.getAttribute('data-d'))); });
    });
    box.querySelectorAll('[data-g]').forEach(function (b) {
      b.addEventListener('click', function () {
        guess = clamp(guess + Number(b.getAttribute('data-g')), -20, 20);
        ctx.sfx('click');
        render();
      });
    });
    box.querySelector('[data-check]').addEventListener('click', function () {
      if (done) return;
      if (!ready()) { ctx.sfx('error'); ctx.note('קודם מלא את הטבלה: בקר ב־' + m('x = 1') + ', ' + m('2') + ' ו־' + m('3') + '.'); return; }
      if (guess === 6) {
        done = true;
        ctx.sfx('correct');
        ctx.burst(18);
        ctx.note('נכון. ' + m('18 \u00F7 3 = 6') + ' וגם ' + m('12 \u00F7 2 = 6') + '. השיפוע הוא ' + m('m = 6') + ': בכל מגש נוספים 6 כוסות.', 'good');
        ctx.say('מצוין. ' + m('m = y \u00F7 x') + ', ובכל נקודה על הישר המנה אותה מנה.', { mood: 'happy', attn: true });
        ctx.solved();
      } else {
        ctx.sfx('error');
        if (guess === 18) ctx.note(m('18') + ' הוא הגובה בנקודה ' + m('(3, 18)') + ', לא העלייה על צעד אחד. חלק ב־' + m('3') + '.');
        else if (guess === 3) ctx.note(m('3') + ' הוא ערך ה־' + m('x') + '. השיפוע הוא ' + m('y \u00F7 x') + ', כלומר ' + m('18 \u00F7 3') + '.');
        else ctx.note('חשב ' + m('y \u00F7 x') + ' באחת הנקודות, למשל ' + m('12 \u00F7 2') + '.');
      }
    });
    render();
  }

  /* ---------- scene 2: a line that always turns around (0, 0) ---------- */
  function spinScene(ctx) {
    var G = plot({ x0: -4, x1: 4, y0: -6, y1: 6, tx: 1, ty: 2 });
    var TARGETS = [3, -2];
    var cm = 1, phase = 0, done = false;
    ctx.draw(FOCUS + G.base + G.line('target', TARGETS[0], 0, RED, 3, '8 7') + G.line('mine', cm, 0, MAIN, 3.5)
      + G.dot(0, 0, INK, 5, '(0, 0)')
      + handle('hd', 'ידית הישר. חצים למעלה ולמטה משנים את m', WARM));
    var gH = ctx.el('hd');
    var box = ctx.extra('<div class="sceneStrip" style="gap:10px;padding:12px 14px">'
      + '<div style="display:flex;align-items:center;gap:8px;direction:ltr">'
      + '<button type="button" data-d="-1" aria-label="הקטן את m" style="' + btnCss() + '">\u2212</button>'
      + '<input type="range" min="-3" max="3" step="1" value="1" aria-label="השיפוע m" style="flex:1;min-height:44px;accent-color:' + MAIN + '">'
      + '<button type="button" data-d="1" aria-label="הגדל את m" style="' + btnCss() + '">+</button>'
      + '<span class="math" data-r style="font-family:' + FONT + ';font-size:20px;min-width:34px;text-align:center">1</span></div>'
      + '<div data-tg style="text-align:center;font-weight:700"></div></div>');
    ctx.register('ruler', box);
    var slider = box.querySelector('input');
    function showTarget() {
      box.querySelector('[data-tg]').innerHTML = 'ישר מקווקו ' + (phase + 1) + ' מתוך 2: ' + bdi(eqText(TARGETS[phase]));
      G.setLine(ctx.el('target'), TARGETS[phase], 0);
    }
    function render() {
      G.setLine(ctx.el('mine'), cm, 0);
      ctx.el('mine').setAttribute('stroke', cm === TARGETS[phase] ? GOOD : MAIN);
      gH.setAttribute('transform', 'translate(' + G.px(2) + ' ' + G.py(2 * cm) + ')');
      box.querySelector('[data-r]').textContent = num(cm);
      if (Number(slider.value) !== cm) slider.value = String(cm);
      ctx.caption(m(eqText(cm)));
      if (done) return;
      if (cm === 0) ctx.note('ישר אופקי, ' + m('y = 0') + '. הוא לא עולה ולא יורד, והוא עדיין עובר בראשית.');
      else if (cm > 0) ctx.note('שיפוע חיובי: הישר עולה. הוא עובר ב־' + m('(0, 0)') + ' כי ' + m('0 \u00D7 m = 0') + '.');
      else ctx.note('שיפוע שלילי: הישר יורד. הוא עדיין עובר ב־' + m('(0, 0)') + '.');
    }
    function check() {
      if (done || cm !== TARGETS[phase]) return;
      if (phase === 0) {
        phase = 1;
        ctx.sfx('correct');
        ctx.burst(12);
        showTarget();
        ctx.note('התאמת את ' + m('y = 3x') + '. עכשיו הישר המקווקו יורד: ' + m('y = \u22122x') + '.', 'good');
        ctx.say('יפה. עכשיו חפש שיפוע שלילי.', { mood: 'happy', attn: true });
      } else {
        done = true;
        ctx.sfx('correct');
        ctx.burst(18);
        ctx.note('התאמת גם את ' + m('y = \u22122x') + '. רק ' + m('m') + ' משתנה, והישר תמיד עובר בראשית.', 'good');
        ctx.say('הישר מסתובב סביב הראשית, ורק ' + m('m') + ' קובע את התלילות.', { mood: 'happy', attn: true });
        ctx.solved();
      }
    }
    function setM(v) {
      v = clamp(v, -3, 3);
      if (v === cm) return;
      cm = v;
      ctx.sfx('tick');
      render();
      check();
    }
    ctx.drag(gH, {
      move: function (x, y) { setM(Math.round(G.iy(y) / 2)); }
    });
    gH.addEventListener('keydown', function (e) {
      var d = 0;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') d = 1;
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') d = -1;
      else return;
      e.preventDefault();
      setM(cm + d);
    });
    box.querySelectorAll('[data-d]').forEach(function (b) {
      b.addEventListener('click', function () { setM(cm + Number(b.getAttribute('data-d'))); });
    });
    slider.addEventListener('input', function () { setM(Number(slider.value)); });
    showTarget();
    render();
  }

  /* ---------- scene 3: is the table a direct ratio? ---------- */
  function tablesScene(ctx) {
    var G = plot({ x0: 0, x1: 7, y0: 0, y1: 16, tx: 1, ty: 2 });
    var A = { xs: [2, 4, 6], ys: [5, 10, 15], rs: ['2.5', '2.5', '2.5'] };
    var B = { xs: [1, 2, 3], ys: [3, 5, 7], rs: ['3', '2.5', '\u2248 2.33'] };
    var ans = {}, shown = false, done = false;
    var out = FOCUS + G.base + G.line('la', 2.5, 0, MAIN, 2.5, '8 6') + G.line('lb', 2, 1, WARM, 2.5, '8 6');
    A.xs.forEach(function (x, i) { out += G.dot(x, A.ys[i], MAIN, 6); });
    B.xs.forEach(function (x, i) { out += '<rect x="' + (G.px(x) - 6) + '" y="' + (G.py(B.ys[i]) - 6) + '" width="12" height="12" fill="' + WARM + '" stroke="#fff" stroke-width="2"/>'; });
    out += '<text x="' + (G.px(6) + 10) + '" y="' + (G.py(15) + 4) + '" direction="rtl" font-family="Heebo, sans-serif" font-size="14" font-weight="700" fill="' + MAIN + '">טבלה א</text>'
      + '<text x="' + (G.px(3) + 12) + '" y="' + (G.py(7) + 14) + '" direction="rtl" font-family="Heebo, sans-serif" font-size="14" font-weight="700" fill="' + RED + '">טבלה ב</text>';
    ctx.draw(out);
    function tbl(name, T, key) {
      var h = '<div style="flex:1 1 200px;min-width:0"><div style="font-weight:800;text-align:center;margin-bottom:4px">טבלה ' + name + '</div>'
        + '<table dir="rtl" style="width:100%;border-collapse:collapse;text-align:center;font-weight:700">'
        + '<tr><th style="padding:5px 3px;border:1px solid ' + LINE + '">' + bdi('x') + '</th>';
      T.xs.forEach(function (x) { h += '<td style="padding:5px 3px;border:1px solid ' + LINE + '">' + bdi(String(x)) + '</td>'; });
      h += '</tr><tr><th style="padding:5px 3px;border:1px solid ' + LINE + '">' + bdi('y') + '</th>';
      T.ys.forEach(function (y) { h += '<td style="padding:5px 3px;border:1px solid ' + LINE + '">' + bdi(String(y)) + '</td>'; });
      h += '</tr><tr><th style="padding:5px 3px;border:1px solid ' + LINE + '">' + bdi('y \u00F7 x') + '</th>';
      T.rs.forEach(function (r) { h += '<td style="padding:5px 3px;border:1px solid ' + LINE + '">' + bdi('<span data-q="' + key + '" hidden>' + r + '</span><span data-p="' + key + '">?</span>') + '</td>'; });
      h += '</tr></table><div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;justify-content:center">'
        + '<button type="button" data-t="' + key + '" data-a="yes" aria-pressed="false" style="' + btnCss() + '">כן, יחס ישר</button>'
        + '<button type="button" data-t="' + key + '" data-a="no" aria-pressed="false" style="' + btnCss() + '">לא, זה לא יחס ישר</button></div></div>';
      return h;
    }
    var box = ctx.extra('<div class="sceneStrip" style="padding:10px;display:flex;flex-wrap:wrap;gap:12px">' + tbl('א', A, 'A') + tbl('ב', B, 'B') + '</div>'
      + '<div class="sceneStrip" style="margin-top:8px;display:flex;justify-content:center;padding:10px">'
      + '<button type="button" data-show style="' + btnCss() + ';background:' + WARM_SOFT + ';border-color:' + WARM + '">הצג את המנות y ÷ x</button></div>');
    ctx.register('tables', box);
    function paint() {
      box.querySelectorAll('[data-t]').forEach(function (b) {
        var key = b.getAttribute('data-t'), pick = ans[key], on = pick === b.getAttribute('data-a');
        var good = (key === 'A') === (pick === 'yes');
        b.setAttribute('aria-pressed', String(on));
        b.style.background = on ? (good ? P.goodSoft : '#fde8ec') : SOFT;
        b.style.borderColor = on ? (good ? GOOD : '#b91c1c') : MAIN;
      });
      box.querySelectorAll('[data-q]').forEach(function (s) { s.hidden = !shown; });
      box.querySelectorAll('[data-p]').forEach(function (s) { s.hidden = shown; });
    }
    function judge(key, pick) {
      if (done) return;
      ans[key] = pick;
      paint();
      if (key === 'A' && pick === 'no') { ctx.sfx('error'); ctx.note('בטבלה א כל המנות ' + m('y \u00F7 x') + ' שוות ' + m('2.5') + '. מנה קבועה היא יחס ישר.'); }
      else if (key === 'B' && pick === 'yes') { ctx.sfx('error'); ctx.note('בטבלה ב המנות ' + m('3') + ', ' + m('2.5') + ' ו־' + m('\u2248 2.33') + ' שונות. אין מנה קבועה, והישר לא עובר דרך ' + m('(0, 0)') + '.'); }
      else if (key === 'A') { ctx.sfx('tick'); ctx.note('נכון. ' + m('5 \u00F7 2 = 10 \u00F7 4 = 15 \u00F7 6 = 2.5') + '. עכשיו בדוק את טבלה ב.', 'good'); }
      else { ctx.sfx('tick'); ctx.note('נכון. המנות בטבלה ב שונות, והישר הכתום חוצה את ציר ' + m('y') + ' בגובה ' + m('1') + ', לא ב־' + m('0') + '.', 'good'); }
      if (ans.A === 'yes' && ans.B === 'no') {
        done = true;
        ctx.sfx('correct');
        ctx.burst(18);
        ctx.note('סיווגת נכון. יחס ישר: כל המנות ' + m('y \u00F7 x') + ' שוות, והישר עובר בראשית.', 'good');
        ctx.say('בדיוק. יחס ישר פירושו ' + m('y = mx') + '.', { mood: 'happy', attn: true });
        ctx.solved();
      }
    }
    box.querySelectorAll('[data-t]').forEach(function (b) {
      b.addEventListener('click', function () { judge(b.getAttribute('data-t'), b.getAttribute('data-a')); });
    });
    box.querySelector('[data-show]').addEventListener('click', function () {
      shown = !shown;
      ctx.sfx('click');
      paint();
    });
    ctx.caption(m('y \u00F7 x'));
    ctx.note('חשב את ' + m('y \u00F7 x') + ' בכל עמודה. אם כל המנות שוות, זה יחס ישר.');
    paint();
  }

  /** A static picture for a question: a line through the origin and marked points. */
  function picture(cfg, sl, marks) {
    return function (ctx) {
      var G = plot(cfg);
      var out = G.base + G.line('qln', sl, 0, INK, 3);
      marks.forEach(function (p) { out += G.dot(p[0], p[1], p[2] || WARM, 6, p[3]); });
      ctx.draw(out);
    };
  }

  var steps = [
    {
      mode: 'intro',
      tA: 'שיפוע וישר דרך הראשית',
      tM: 'y = mx',
      sub: 'כמה עולים על כל צעד אחד ימינה, ולמה הישר הזה עובר ב־' + m('(0, 0)') + '.',
      tip: 'שלום, אני אליהו. כל מגש מחזיק 6 כוסות. בוא נראה מה זה אומר על ישר.',
      emoji: '🥤',
      eq: m('y = 6x'),
      note: 'מגש אחד: 6 כוסות. שני מגשים: 12 כוסות. הנקודה ' + m('(2, 12)') + ' יושבת על הישר ' + m('y = 6x') + '.',
      cue: 'לחץ כדי להתחיל',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'מגשי כוסות',
      sub: 'גרור את הנקודה לאורך הישר, או לחץ על הכפתורים "+ מגש" ו־"\u2212 מגש". במקלדת: Tab לנקודה, ואז חצים ימינה ושמאלה.',
      tip: 'כל מגש מוסיף 6 כוסות. מלא את הטבלה, וגלה מה המנה ' + m('y \u00F7 x') + ' בכל נקודה.',
      cue: 'מלא את הטבלה וכתוב את m',
      cueDone: 'יפה. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'גרף של כוסות כנגד מגשים: ישר דרך הראשית עם נקודה שאפשר להזיז, ולידו טבלה שמתמלאת',
      nudge: { target: 'tray', text: 'הזז את הנקודה, בגרירה, בכפתורי המגש או בחיצים.' },
      setup: traysScene
    },
    {
      mode: 'quiz',
      tA: 'מה השיפוע של הישר?',
      sub: 'הישר עובר דרך ' + m('(0, 0)') + ' ודרך ' + m('(2, 12)') + '.',
      tip: 'השיפוע הוא העלייה על צעד אחד ימינה: ' + m('y \u00F7 x') + '.',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'ישר דרך הראשית ודרך הנקודה שתיים, שתים עשרה',
      setup: picture({ x0: 0, x1: 4, y0: 0, y1: 24, tx: 1, ty: 6 }, 6, [[0, 0, INK, '(0, 0)'], [2, 12, WARM, '(2, 12)']]),
      win: 'נכון. שתים עשרה חלקי שתיים הוא שש.',
      wrongSay: 'השיפוע הוא העלייה על צעד אחד ימינה. מה מחלקים במה?',
      opts: [
        { t: 'm = 6', c: true, f: m('12 \u00F7 2 = 6') + '. על כל צעד ימינה הישר עולה ' + m('6') + '.' },
        { t: 'm = 12', f: m('12') + ' הוא הגובה בנקודה ' + m('(2, 12)') + ', לא העלייה על צעד אחד. צריך לחלק ב־' + m('2') + '.' },
        { t: 'm = 1\u00F76', f: 'הפכת את המנה: חילקת ' + m('x \u00F7 y') + '. השיפוע הוא ' + m('y \u00F7 x') + ', ולכן ' + m('12 \u00F7 2') + '.' },
        { t: 'm = 14', f: 'חיברת ' + m('2 + 12') + '. שיפוע הוא מנה ולא סכום.' }
      ],
      hints: [
        'בישר דרך הראשית, השיפוע הוא ' + m('y \u00F7 x') + ' של כל נקודה אחרת על הישר.',
        'הנקודה היא ' + m('(2, 12)') + '. חשב ' + m('12 \u00F7 2') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'תמיד דרך הראשית',
      sub: 'שנה את ' + m('m') + ' בסרגל, בכפתורי ' + m('\u2212') + ' ו־' + m('+') + ', או בגרירת הנקודה הכתומה. במקלדת: חצים. התאם את הישר המקווקו.',
      tip: 'הישר מסתובב סביב ' + m('(0, 0)') + '. התאם אותו קודם ל־' + m('y = 3x') + ' ואחר כך ל־' + m('y = \u22122x') + '.',
      cue: 'התאם את שני הישרים המקווקווים',
      cueDone: 'התאמה מושלמת. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'מערכת צירים עם ישר דרך הראשית שמסתובב לפי m, וישר מקווקו אדום להתאמה',
      nudge: { target: 'ruler', text: 'שנה את ' + m('m') + ' בסרגל, בכפתורים או בחיצים.' },
      setup: spinScene
    },
    {
      mode: 'quiz',
      tA: 'שיפוע של ישר יורד',
      sub: 'הישר עובר דרך ' + m('(0, 0)') + ' ודרך ' + m('(3, \u22129)') + '.',
      tip: 'חשב ' + m('y \u00F7 x') + ' ושים לב לסימן: הישר יורד.',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'ישר יורד דרך הראשית ודרך הנקודה שלוש, מינוס תשע',
      setup: picture({ x0: -1, x1: 4, y0: -12, y1: 4, tx: 1, ty: 4 }, -3, [[0, 0, INK, '(0, 0)'], [3, -9, WARM, '(3, \u22129)']]),
      win: 'נכון. מינוס תשע חלקי שלוש הוא מינוס שלוש.',
      wrongSay: 'הישר יורד כשהולכים ימינה. איזה סימן יש לשיפוע?',
      opts: [
        { t: 'm = \u22123', c: true, f: m('\u22129 \u00F7 3 = \u22123') + '. על כל צעד ימינה הישר יורד ' + m('3') + '.' },
        { t: 'm = 3', f: 'שכחת שהישר יורד. ' + m('y') + ' שלילי, ולכן השיפוע שלילי.' },
        { t: 'm = 1\u00F73', f: 'הפכת את המנה: ' + m('x \u00F7 y') + '. צריך ' + m('y \u00F7 x') + ', כלומר ' + m('\u22129 \u00F7 3') + '.' },
        { t: 'm = \u22126', f: 'חיברת ' + m('3 + (\u22129)') + '. שיפוע הוא מנה ולא סכום.' }
      ],
      hints: [
        'הנקודה נמצאת מתחת לציר ' + m('x') + ', ולכן ' + m('y') + ' שלילי.',
        'חשב ' + m('\u22129 \u00F7 3') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'האם זה יחס ישר?',
      sub: 'לכל טבלה לחץ "כן" או "לא", לפי כל המנות ' + m('y \u00F7 x') + '. אפשר ללחוץ בעכבר, במגע או עם Tab ו־Enter. כפתור אחד מציג את המנות.',
      tip: 'יחס ישר: כל המנות ' + m('y \u00F7 x') + ' שוות, והישר עובר בראשית. בדוק כל עמודה.',
      cue: 'סווג את שתי הטבלאות',
      cueDone: 'סיווג נכון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'גרף עם נקודות משתי טבלאות: טבלה א על ישר דרך הראשית, וטבלה ב על ישר שלא עובר בראשית',
      nudge: { target: 'tables', text: 'חשב את ' + m('y \u00F7 x') + ' בכל עמודה ובחר כן או לא.' },
      setup: tablesScene
    },
    {
      mode: 'quiz',
      tA: 'קנה המידה של הצירים',
      sub: 'בגרף משבצת אנכית שווה ' + m('2') + ' ומשבצת אופקית שווה ' + m('1') + '. הנקודה נמצאת 3 משבצות ימינה ו־3 משבצות למעלה, כלומר ' + m('(3, 6)') + '.',
      tip: 'קרא את ערכי הצירים ולא את מספר המשבצות. השיפוע הוא ' + m('y \u00F7 x') + '.',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'ישר דרך הראשית ודרך הנקודה שלוש, שש. משבצת אנכית שווה שתיים ומשבצת אופקית שווה אחת',
      setup: picture({ x0: 0, x1: 6, y0: 0, y1: 12, tx: 1, ty: 2 }, 2, [[0, 0, INK, '(0, 0)'], [3, 6, WARM, '(3, 6)']]),
      win: 'נכון. שש חלקי שלוש הוא שתיים.',
      wrongSay: 'משבצת אנכית שווה שתי יחידות. קרא את הערך בציר.',
      opts: [
        { t: 'm = 2', c: true, f: m('6 \u00F7 3 = 2') + '. הישר עולה ' + m('2') + ' על כל צעד אחד ימינה.' },
        { t: 'm = 1', f: 'ספרת משבצות: 3 למעלה ו־3 ימינה. אבל כל משבצת אנכית שווה ' + m('2') + ', ולכן ' + m('y = 6') + '.' },
        { t: 'm = 6', f: m('6') + ' הוא הגובה ' + m('y') + ' של הנקודה, לא העלייה על צעד אחד. צריך לחלק ב־' + m('3') + '.' },
        { t: 'm = 1\u00F72', f: 'הפכת את המנה. כאן הישר תלול: ' + m('y') + ' גדול מ־' + m('x') + ', ולכן השיפוע גדול מ־' + m('1') + '.' }
      ],
      hints: [
        'כל משבצת אנכית שווה ' + m('2') + '. מה הערך של ' + m('y') + ' אחרי 3 משבצות?',
        'השתמש בנקודה ' + m('(3, 6)') + ' וחשב ' + m('6 \u00F7 3') + '.'
      ]
    },
    {
      mode: 'quiz',
      tA: 'המטפס',
      sub: 'מטפס עולה 1.5 מטרים בכל דקה. בטבלה: ' + m('x = 1, 2, 4') + ' דקות ו־' + m('y = 1.5, 3, 6') + ' מטרים. מה הנוסחה?',
      tip: 'בדוק את הנוסחה על כל שלוש הנקודות. בישר דרך הראשית ' + m('y = mx') + ', וכאן ' + m('m = y \u00F7 x') + '.',
      btn: 'לסיכום ←',
      win: 'נכון. המנה ' + m('y \u00F7 x') + ' היא ' + m('1.5') + ' בכל עמודה, ולכן ' + m('y = 1.5x') + '.',
      wrongSay: 'נסה להציב את שלוש הנקודות בנוסחה. הנוסחה הנכונה מתאימה לכולן.',
      opts: [
        { t: 'y = 1.5x', c: true, f: m('1.5 \u00D7 1 = 1.5') + ', ' + m('1.5 \u00D7 2 = 3') + ', ' + m('1.5 \u00D7 4 = 6') + '. מתאים לכל הנקודות.' },
        { t: 'y = x + 0.5', f: 'מתאימה רק לנקודה הראשונה: ' + m('1 + 0.5 = 1.5') + '. אבל ב־' + m('x = 2') + ' מקבלים ' + m('2.5') + ' ולא ' + m('3') + '.' },
        { t: 'y = 1.5 + x', f: 'חיברת במקום להכפיל. ב־' + m('x = 1') + ' מקבלים ' + m('2.5') + ' ולא ' + m('1.5') + '.' },
        { t: 'y = x \u00F7 1.5', f: 'הפכת את היחס. ב־' + m('x = 3') + ' מקבלים ' + m('2') + ' ולא ' + m('3') + ', וגם ב־' + m('x = 1') + ' זה לא ' + m('1.5') + '.' }
      ],
      hints: [
        'חשב ' + m('y \u00F7 x') + ' לכל עמודה בטבלה. מה יוצא?',
        'המנה היא ' + m('m') + '. הצב אותה ב־' + m('y = mx') + '.'
      ]
    },
    {
      mode: 'finish',
      tA: 'סיימת: שיפוע וישר דרך הראשית',
      sub: 'עכשיו אתה יודע שבישר דרך הראשית שיפוע הוא מנה ' + m('y \u00F7 x') + ', וגם איך לקרוא אותו מגרף ומטבלה.',
      tip: 'בישר ' + m('y = mx') + ' כש־' + m('x = 0') + ' גם ' + m('y = 0') + ', ולכן הוא עובר בראשית. ' + m('m') + ' הוא כמה עולים על צעד אחד.',
      cue: 'אפשר לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'החוק שגילית:',
      formula: m('y = mx')
    }
  ];

  window.NoamGame.boot({
    slug: 'slope-line-through-origin-grade8',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'שיפוע כמנה', math: 'm = y \u00F7 x' },
      { step: 4, name: 'שיפוע שלילי', math: 'm < 0' },
      { step: 6, name: 'קנה מידה בצירים', math: 'm = 2' },
      { step: 7, name: 'משוואה מטבלה', math: 'y = 1.5x' }
    ],
    bonus: {
      label: 'מכונת הקצבים 🥤',
      closeLabel: 'סגור את המכונה',
      hint: 'קבל נקודה על ישר דרך הראשית, חשב את m ובחר את הנוסחה.',
      setup: function (box, ctx) {
        var PAIRS = [[2.5, 0.4], [2, 0.5], [4, 0.25], [-2, -0.5], [-4, -0.25], [0.5, 2]];
        var XS = [2, 4, 5, -2, -4, 10];
        var cur = null, picked = false;
        function roll() {
          var pr = PAIRS[Math.floor(Math.random() * PAIRS.length)];
          var x = XS[Math.floor(Math.random() * XS.length)];
          cur = { m: pr[0], flip: pr[1], x: x, y: Math.round(pr[0] * x * 100) / 100 };
        }
        box.innerHTML = '<div class="bTitle">מכונת הקצבים</div>'
          + '<div class="bSub">הנקודה נמצאת על ישר דרך הראשית. חשב ' + m('m = y \u00F7 x') + ' ובחר נוסחה.</div>'
          + '<div class="bChip" data-ex dir="ltr"></div>'
          + '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">'
          + '<button type="button" class="bDice" data-o="0" style="min-height:44px;min-width:44px"></button>'
          + '<button type="button" class="bDice" data-o="1" style="min-height:44px;min-width:44px"></button></div>'
          + '<div class="bForms" data-sol dir="ltr" hidden></div>'
          + '<div class="bOk" data-ok role="status" hidden></div>'
          + '<button type="button" class="bDice" data-roll>🎲 נקודה חדשה</button>';
        var chip = box.querySelector('[data-ex]');
        var sol = box.querySelector('[data-sol]');
        var ok = box.querySelector('[data-ok]');
        var ob = box.querySelectorAll('[data-o]');
        var order = [true, false];
        function draw() {
          chip.textContent = '(' + num(cur.x) + ', ' + num(cur.y) + ')';
          order = Math.random() < 0.5 ? [true, false] : [false, true];
          ob.forEach(function (b, i) {
            b.textContent = 'y = ' + num(order[i] ? cur.m : cur.flip) + 'x';
            b.setAttribute('aria-pressed', 'false');
          });
          sol.hidden = true;
          ok.hidden = true;
          picked = false;
        }
        ob.forEach(function (b, i) {
          b.addEventListener('click', function () {
            if (picked) return;
            sol.textContent = num(cur.y) + ' \u00F7 ' + num(cur.x) + ' = ' + num(cur.m);
            sol.hidden = false;
            b.setAttribute('aria-pressed', 'true');
            if (order[i]) {
              picked = true;
              ctx.sfx('correct');
              ok.textContent = 'נכון. המנה ' + cur.y + ' ÷ ' + cur.x + ' נותנת את m. אפשר ליצור נקודות חדשות עם אותו m.';
              ok.hidden = false;
            } else {
              ctx.sfx('error');
              ok.textContent = 'הפכת את המנה. m הוא y ÷ x, לא x ÷ y.';
              ok.hidden = false;
            }
          });
        });
        box.querySelector('[data-roll]').addEventListener('click', function () {
          roll();
          ctx.sfx('click');
          draw();
        });
        roll();
        draw();
      }
    }
  });
}());
