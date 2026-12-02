/** שני סרגלים וצומת: ישרים מקבילים לצירים, נקודת מפגש ובדיקת הקו האנכי. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 372, BAD = '#b91c1c', ORG = '#92400e', MUT = '#64748b', LO = -6, HI = 8;
  var HOW = 'גרור את הידית, לחץ על כפתורי + ו־− או השתמש במקלדת: חיצים, Home ו־End.';
  function num(v) { return v < 0 ? '−' + (-v) : String(v); }
  function pair(x, y) { return '(' + num(x) + ', ' + num(y) + ')'; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function bdi(t) { return '<bdi class="math" dir="ltr">' + t + '</bdi>'; }
  function attrs(el, o) { Object.keys(o).forEach(function (k) { el.setAttribute(k, o[k]); }); }
  function txt(x, y, s, size, col, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 10)
      + '" fill="' + (col || MUT) + '" text-anchor="' + (anchor || 'middle') + '">' + s + '</text>';
  }
  function big(b) { b.style.minHeight = '44px'; b.style.minWidth = '44px'; return b; }
  /** רשת ביחידות שלמות מ־LO עד HI בשני הצירים. */
  function grid() {
    var n = HI - LO, U = Math.floor(336 / n), L = Math.round((W - U * n) / 2), T = Math.round((H - U * n) / 2);
    var g = {
      U: U, L: L, T: T,
      px: function (x) { return L + U * (x - LO); },
      py: function (y) { return T + U * (HI - y); }
    };
    var i, d = '';
    for (i = LO; i <= HI; i++) { d += 'M' + g.px(i) + ' ' + T + 'V' + (T + U * n) + 'M' + L + ' ' + g.py(i) + 'H' + (L + U * n); }
    var s = '<style>.hd:focus-visible{outline:none}.hd:focus-visible .dt{stroke:#f59e0b;stroke-width:5}</style>'
      + '<defs><clipPath id="gc"><rect x="' + L + '" y="' + T + '" width="' + (U * n) + '" height="' + (U * n) + '"/></clipPath></defs>'
      + '<rect x="' + L + '" y="' + T + '" width="' + (U * n) + '" height="' + (U * n) + '" fill="#fff" stroke="' + PAL.line + '"/>'
      + '<path d="' + d + '" fill="none" stroke="' + PAL.line + '" stroke-width="0.7"/>'
      + '<path d="M' + L + ' ' + g.py(0) + 'H' + (L + U * n) + 'M' + g.px(0) + ' ' + T + 'V' + (T + U * n) + '" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>';
    for (i = LO; i <= HI; i++) {
      if (i !== 0) { s += txt(g.px(i), g.py(0) + 13, num(i), 9) + txt(g.px(0) - 5, g.py(i) + 3.5, num(i), 9, MUT, 'end'); }
    }
    g.svg = s + txt(g.px(HI) - 8, g.py(0) - 7, 'x', 15, PAL.ink) + txt(g.px(0) + 11, g.T + 13, 'y', 15, PAL.ink);
    return g;
  }
  function dotSvg(id, col, r) { return '<circle id="' + id + '" r="' + (r || 6) + '" fill="' + col + '" stroke="#fff" stroke-width="2"/>'; }
  function hMk(id, label, col) {
    return '<g class="hd" id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + LO + '" aria-valuemax="' + HI
      + '" aria-valuenow="0" style="cursor:grab"><circle r="26" fill="transparent"/><circle class="dt" r="10" fill="' + col + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function stp(list) {
    return '<div dir="ltr" style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:8px">' + list.map(function (e) {
      return '<div class="unit" dir="ltr" style="gap:6px;padding:6px"><bdi class="math var" dir="ltr">' + e[0] + '</bdi>'
        + '<button type="button" data-k="' + e[0] + '" data-d="-1" aria-label="הקטן את ' + e[1] + '" style="min-width:44px;min-height:44px">−</button>'
        + '<bdi class="var math" dir="ltr" data-v="' + e[0] + '" style="min-width:30px" aria-live="polite"></bdi>'
        + '<button type="button" data-k="' + e[0] + '" data-d="1" aria-label="הגדל את ' + e[1] + '" style="min-width:44px;min-height:44px">+</button></div>';
    }).join('') + '</div>';
  }
  function bindStp(panel, fn) {
    panel.querySelectorAll('[data-d]').forEach(function (b) {
      b.addEventListener('click', function () { fn(b.getAttribute('data-k'), Number(b.getAttribute('data-d'))); });
    });
  }
  function setV(panel, k, v) { panel.querySelector('[data-v="' + k + '"]').textContent = num(v); }
  /** ידית: גרירה, חיצים, Home ו־End. */
  function wire(ctx, el, g, vertical, get, set) {
    el.addEventListener('keydown', function (e) {
      var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); set(e.key === 'Home' ? LO : HI); return; }
      if (!d) return;
      e.preventDefault();
      set(get() + d);
    });
    ctx.drag(el, {
      move: function (x, y) { set(Math.round(vertical ? HI - (y - g.T) / g.U : LO + (x - g.L) / g.U)); }
    });
  }
  /** סימון שני הסרגלים: אופקי y = k ואנכי x = h. */
  function rulerSvg(g) {
    return '<line id="rh" stroke="' + ORG + '" stroke-width="3" stroke-linecap="round"/>'
      + '<line id="rv" stroke="' + PAL.main + '" stroke-width="3" stroke-linecap="round"/>'
      + hMk('hK', 'הסרגל האופקי y = k; חצים מזיזים אותו למעלה ולמטה', ORG)
      + hMk('hH', 'הסרגל האנכי x = h; חצים מזיזים אותו ימינה ושמאלה', PAL.main);
  }
  function rulers(ctx, g, st, panel, refresh) {
    var hK = ctx.el('hK'), hH = ctx.el('hH');
    function pos() {
      attrs(ctx.el('rh'), { x1: g.px(LO), x2: g.px(HI), y1: g.py(st.k), y2: g.py(st.k) });
      attrs(ctx.el('rv'), { y1: g.py(LO), y2: g.py(HI), x1: g.px(st.h), x2: g.px(st.h) });
      attrs(hK, { transform: 'translate(' + g.px(LO) + ' ' + g.py(st.k) + ')', 'aria-valuenow': st.k, 'aria-valuetext': m('y = ' + num(st.k)) });
      attrs(hH, { transform: 'translate(' + g.px(st.h) + ' ' + g.py(LO) + ')', 'aria-valuenow': st.h, 'aria-valuetext': m('x = ' + num(st.h)) });
      setV(panel, 'h', st.h); setV(panel, 'k', st.k);
    }
    function setH(v) { st.h = clamp(v, LO, HI); st.acted = true; pos(); refresh(); }
    function setK(v) { st.k = clamp(v, LO, HI); st.acted = true; pos(); refresh(); }
    wire(ctx, hH, g, false, function () { return st.h; }, setH);
    wire(ctx, hK, g, true, function () { return st.k; }, setK);
    bindStp(panel, function (k, d) { if (k === 'h') setH(st.h + d); else setK(st.k + d); });
    pos();
  }
  var HK = [['h', 'המקום האופקי של הסרגל האנכי'], ['k', 'הגובה של הסרגל האופקי']];
  /* ---------- סצנה 1: שני סרגלים דרך נקודה ---------- */
  function pointScene(ctx) {
    var g = grid(), st = { h: 0, k: 0, acted: false }, done = false, panel;
    var pts = [[0, -3], [5, 0], [3, 5]];
    ctx.draw(g.svg + dotSvg('pp', BAD, 7) + txt(g.px(5) + 10, g.py(-3) - 10, 'P(5, −3)', 12, BAD, 'start') + rulerSvg(g));
    attrs(ctx.el('pp'), { cx: g.px(5), cy: g.py(-3) });
    panel = ctx.extra('<div class="sceneStrip"><b>המשוואות החיות</b><div data-eq dir="ltr" style="font-size:18px"></div></div>' + stp(HK));
    ctx.register('pan', panel);
    function refresh() {
      panel.querySelector('[data-eq]').innerHTML = bdi('y = ' + num(st.k)) + ' &nbsp; ' + bdi('x = ' + num(st.h));
      if (st.h === 5 && st.k === -3) {
        ctx.note('שני הסרגלים עוברים דרך ' + m('P(5, −3)') + '. הישר האופקי הוא ' + m('y = −3') + ' והאנכי ' + m('x = 5') + '. '
          + 'הנקודה ' + m('(−4, −3)') + ' על האופקי, והנקודה ' + m('(5, 7)') + ' על האנכי.', 'good');
        if (!done && st.acted) { done = true; ctx.sfx('correct'); ctx.solved(); }
      } else if (st.h === -3 || st.k === 5) {
        ctx.note('החלפת בין הערכים. ב־' + m('P(5, −3)') + ' הרכיב הראשון ' + m('5') + ' הוא ה־' + m('x') + ', והשני ' + m('−3') + ' הוא ה־' + m('y') + '. הסרגל האנכי קובע ' + m('x') + '.');
      } else {
        ctx.note('בדוק מה נשאר קבוע. אופקי: הגובה. אנכי: המקום האופקי. הזז כל סרגל אל ' + m('P') + '. ' + HOW);
      }
    }
    rulers(ctx, g, st, panel, refresh);
    pts.forEach(function (p) {
      big(ctx.button('בדוק את הנקודה ' + pair(p[0], p[1]), function () {
        var oh = p[1] === st.k, ov = p[0] === st.h;
        var where = oh && ov ? 'על שני הסרגלים' : oh ? 'על הסרגל האופקי' : ov ? 'על הסרגל האנכי' : 'לא על אף סרגל';
        ctx.note(m(pair(p[0], p[1])) + ' היא ' + where + ' כרגע. אופקי: ' + m('y = ' + num(st.k)) + ', אנכי: ' + m('x = ' + num(st.h)) + '.');
      }, { ghost: true }));
    });
    refresh();
  }
  /* ---------- סצנה 2: צומת של שני ישרים ---------- */
  function crossScene(ctx) {
    var g = grid(), st = { h: 0, k: 0, acted: false }, task = 'a', okA = false, okB = false, panel, bA, bB;
    ctx.draw(g.svg + '<line id="sl" x1="' + g.px(LO) + '" y1="' + g.py(2 * LO + 1) + '" x2="' + g.px(3.5) + '" y2="' + g.py(8) + '" stroke="' + PAL.good
      + '" stroke-width="3" stroke-linecap="round" clip-path="url(#gc)" opacity="0"/>' + rulerSvg(g) + dotSvg('ix', BAD, 8));
    panel = ctx.extra('<div class="sceneStrip"><b data-task></b><div data-eq dir="ltr" style="font-size:18px"></div></div>' + stp(HK));
    ctx.register('pan', panel);
    function refresh() {
      var ix = ctx.el('ix'), sl = ctx.el('sl'), px, py = st.k, ex = 'x = ' + num(st.h);
      if (task === 'a') { px = st.h; } else { px = (st.k - 1) / 2; ex = '2x + 1 = ' + num(st.k); }
      sl.setAttribute('opacity', task === 'b' ? 1 : 0);
      attrs(ix, { cx: g.px(px), cy: g.py(py), opacity: px >= LO && px <= HI ? 1 : 0 });
      panel.querySelector('[data-task]').textContent = task === 'a' ? 'משימה א: בנה את הצומת של x = −2 ו־y = 5.' : 'משימה ב: הזז את הישר האופקי עד שהוא פוגש את y = 2x + 1 כש־x = 2.';
      panel.querySelector('[data-eq]').innerHTML = bdi(ex) + ' &nbsp; ' + bdi('y = ' + num(st.k));
      if (task === 'a') {
        if (st.h === -2 && st.k === 5) {
          okA = true;
          ctx.note('הצומת ' + m('(−2, 5)') + '. הצבה חזרה: ' + m('x = −2') + ' ✓ ו־' + m('y = 5') + ' ✓. משוואת ' + m('x') + ' קבעה את הרכיב הראשון.', 'good');
        } else if (st.h === 5 && st.k === -2) {
          ctx.note('הפכת את הסדר: הצומת ' + m('(5, −2)') + '. משוואת ' + m('x = −2') + ' קובעת את הרכיב הראשון, לא את השני.');
        } else {
          ctx.note('הצומת היא ' + m(pair(st.h, st.k)) + '. ' + HOW);
        }
      } else if (st.k === 5) {
        okB = true;
        ctx.note('הצבה בשני הישרים: ' + m('2 · 2 + 1 = 5') + ' ✓ ו־' + m('y = 5') + ' ✓. לכן ' + m('k = 5') + ' והצומת ' + m('(2, 5)') + '.', 'good');
      } else {
        var xx = (st.k - 1) / 2;
        ctx.note(Math.round(xx) === xx ? 'ב־' + m('y = ' + num(st.k)) + ' הישר המשופע נפגש ב־' + m('x = ' + num(xx)) + '. חפש ' + m('x = 2') + ': הצב ' + m('2x + 1') + '.' : 'כאן ' + m('2x + 1 = ' + num(st.k)) + ' אינו נותן ' + m('x') + ' שלם. נסה גובה אחר.');
      }
      if (okA && okB) { ctx.sfx('correct'); ctx.solved(); }
      bA.setAttribute('aria-pressed', String(task === 'a')); bB.setAttribute('aria-pressed', String(task === 'b'));
      bA.style.fontWeight = task === 'a' ? '800' : '500'; bB.style.fontWeight = task === 'b' ? '800' : '500';
    }
    bA = big(ctx.button('משימה א', function () { task = 'a'; refresh(); }, { target: 'ta' }));
    bB = big(ctx.button('משימה ב', function () { task = 'b'; refresh(); }, { target: 'tb' }));
    rulers(ctx, g, st, panel, refresh);
    refresh();
  }
  /* ---------- סצנה 3: בדיקת הקו האנכי ---------- */
  function vlineScene(ctx) {
    var g = grid(), t = 0, seen4 = false, a1 = null, a2 = null, done = false, panel, bs = [];
    ctx.draw(g.svg + '<line x1="' + g.px(LO) + '" x2="' + g.px(HI) + '" y1="' + g.py(4) + '" y2="' + g.py(4) + '" stroke="' + ORG + '" stroke-width="3"/>'
      + '<line x1="' + g.px(4) + '" x2="' + g.px(4) + '" y1="' + g.py(LO) + '" y2="' + g.py(HI) + '" stroke="' + PAL.good + '" stroke-width="3"/>'
      + txt(g.px(LO) + 6, g.py(4) - 6, 'y = 4', 12, ORG, 'start') + txt(g.px(4) + 6, g.py(HI) + 12, 'x = 4', 12, PAL.good, 'start')
      + '<line id="tl" stroke="' + PAL.ink + '" stroke-width="2" stroke-dasharray="6 4"/>' + dotSvg('td', BAD, 7)
      + hMk('hT', 'קו הבדיקה x = t; חצים מזיזים אותו ימינה ושמאלה', PAL.ink));
    var hT = ctx.el('hT');
    panel = ctx.extra('<div class="sceneStrip"><b>כמה נקודות פוגש קו הבדיקה?</b><div data-c dir="ltr" style="font-size:16px;line-height:1.7"></div></div>'
      + stp([['t', 'מקום קו הבדיקה']]));
    ctx.register('pan', panel);
    function refresh() {
      var vt = t === 4;
      attrs(ctx.el('tl'), { x1: g.px(t), x2: g.px(t), y1: g.py(LO), y2: g.py(HI) });
      attrs(ctx.el('td'), { cx: g.px(t), cy: g.py(4) });
      attrs(hT, { transform: 'translate(' + g.px(t) + ' ' + g.py(LO) + ')', 'aria-valuenow': t, 'aria-valuetext': m('x = ' + num(t)) });
      setV(panel, 't', t);
      panel.querySelector('[data-c]').innerHTML = bdi('x = ' + num(t)) + ': עם ' + bdi('y = 4') + ' — נקודה אחת<br>עם ' + bdi('x = 4') + ' — '
        + (vt ? 'אינסוף נקודות' : 'אפס נקודות');
      if (a1 !== null && a2 !== null) {
        if (a1 === true && a2 === false) {
          if (seen4) {
            ctx.note('נכון. אופקי: נקודה אחת בכל מקום, לכל ' + m('x') + ' יש ' + m('y = 4') + ' אחד. אנכי: ב־' + m('x = 4') + ' יש אינסוף ערכי ' + m('y') + ', ולכן אינו פונקציה.', 'good');
            if (!done) { done = true; ctx.sfx('correct'); ctx.solved(); }
          } else { ctx.note('הסיווג נכון, אבל בדוק אותו: הזז את קו הבדיקה אל ' + m('x = 4') + '.'); }
        } else if (a1 === false) {
          ctx.note('הישר האופקי הוא פונקציה קבועה: כל קו בדיקה פוגש אותו בנקודה אחת, ' + m('y = 4') + '.');
        } else { ctx.note('בישר האנכי הקלט ' + m('x = 4') + ' מקבל אינסוף פלטים, ולכן אינו פונקציה.'); }
      } else { ctx.note('הזז את הקו וספור נקודות מפגש. אחר כך סווג כל ישר. ' + HOW); }
      bs.forEach(function (o) { var on = (o.w === 1 ? a1 : a2) === o.v; o.b.setAttribute('aria-pressed', String(on)); o.b.style.fontWeight = on ? '800' : '500'; o.b.style.outline = on ? '3px solid ' + PAL.main : ''; });
    }
    function setT(v) { t = clamp(v, LO, HI); if (t === 4) seen4 = true; refresh(); }
    wire(ctx, hT, g, false, function () { return t; }, setT);
    bindStp(panel, function (k, d) { setT(t + d); });
    [[1, true, 'הישר האופקי: פונקציה'], [1, false, 'הישר האופקי: לא פונקציה'], [2, true, 'הישר האנכי: פונקציה'], [2, false, 'הישר האנכי: לא פונקציה']].forEach(function (o) {
      var b = big(ctx.button(o[2], function () { if (o[0] === 1) a1 = o[1]; else a2 = o[1]; refresh(); }));
      bs.push({ w: o[0], v: o[1], b: b });
    });
    refresh();
  }
  /* ---------- בונוס: מכונת הרחובות ---------- */
  function bonusSetup(box) {
    var good = 0, total = 0, q;
    function rnd(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
    function nz() { var v = 0; while (v === 0) v = rnd(-6, 8); return v; }
    function pickQ() {
      var kind = rnd(1, 4), a = nz(), b = nz(), o, c, fb;
      while (b === a) b = nz();
      if (kind === 1) {
        var vert = Math.random() < 0.5;
        o = [vert ? 'x = ' + num(a) : 'y = ' + num(b), vert ? 'y = ' + num(b) : 'x = ' + num(a), 'x = ' + num(b), 'y = ' + num(a)];
        return { t: 'דרך הנקודה ' + bdi(pair(a, b)) + ' עובר ישר ' + (vert ? 'אנכי' : 'אופקי') + '. מהי משוואתו?', o: o,
          f: vert ? 'אנכי: ה־x קבוע ושווה לרכיב הראשון, ' + bdi('x = ' + num(a)) + '.' : 'אופקי: ה־y קבוע ושווה לרכיב השני, ' + bdi('y = ' + num(b)) + '.' };
      }
      if (kind === 2) {
        o = [pair(a, b), pair(b, a), pair(-a, b), pair(a, a)];
        return { t: 'הישרים ' + bdi('x = ' + num(a)) + ' ו־' + bdi('y = ' + num(b)) + '. מהי נקודת המפגש?', o: o,
          f: 'משוואת x נותנת את הרכיב הראשון ומשוואת y את השני: ' + bdi(pair(a, b)) + '.' };
      }
      if (kind === 3) {
        var mm = [-2, -1, 1, 2][rnd(0, 3)], n = rnd(-4, 4), h = rnd(-3, 4), y = mm * h + n;
        var cand = [y, mm * h - n, -mm * h + n, h + n, mm * h, n, y + 1, y - 1, y + 2], seen = {}, out = [y];
        seen[y] = 1;
        cand.forEach(function (v) { if (!seen[v] && out.length < 4) { seen[v] = 1; out.push(v); } });
        return { t: 'הישרים ' + bdi('x = ' + num(h)) + ' ו־' + bdi('y = ' + num(mm) + 'x ' + (n < 0 ? '− ' + (-n) : '+ ' + n)) + '. מהו y בצומת?',
          o: out.map(num), f: 'הצבה: ' + bdi('y = ' + num(mm) + ' · ' + (h < 0 ? '(' + num(h) + ')' : h) + ' + ' + (n < 0 ? '(' + num(n) + ')' : n) + ' = ' + num(y)) + '.' };
      }
      var inx = Math.random() < 0.5, onl = Math.random() < 0.5, line = inx ? 'x = ' + num(a) : 'y = ' + num(b);
      c = inx ? a : b;
      var pt = inx ? [onl ? a : a + 1, b] : [a, onl ? b : b + 1];
      fb = 'בנקודה ' + bdi(pair(pt[0], pt[1])) + ' ה־' + (inx ? 'x' : 'y') + ' הוא ' + bdi(num(inx ? pt[0] : pt[1])) + ', ובישר ' + bdi(line) + ' הוא ' + bdi(num(c)) + '.';
      return { t: 'האם הנקודה ' + bdi(pair(pt[0], pt[1])) + ' שייכת לישר ' + bdi(line) + '?', o: ['שייכת', 'לא שייכת'], ok: onl ? 0 : 1, f: fb };
    }
    function render() {
      q = pickQ();
      var order = q.o.map(function (_, i) { return i; }), correct = q.ok === undefined ? 0 : q.ok;
      if (q.ok === undefined) order.sort(function () { return Math.random() - 0.5; });
      box.innerHTML = '<div class="sceneStrip" style="margin-top:10px"><b>מכונת הרחובות</b>'
        + '<div data-bq style="font:700 15px Heebo,sans-serif;line-height:1.7;margin:6px 0"></div>'
        + '<div data-bo style="display:flex;flex-wrap:wrap;gap:8px"></div>'
        + '<div data-bf role="status" aria-live="polite" style="font:700 14px Heebo,sans-serif;line-height:1.6;margin-top:8px"></div>'
        + '<div data-bs style="font-size:13px;margin-top:4px"></div></div>';
      box.querySelector('[data-bq]').innerHTML = q.t;
      var ol = box.querySelector('[data-bo]'), answered = false;
      order.forEach(function (i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.style.minHeight = '44px'; b.style.minWidth = '44px'; b.style.padding = '6px 12px';
        b.innerHTML = i < 2 && q.ok !== undefined ? q.o[i] : bdi(q.o[i]);
        b.addEventListener('click', function () {
          if (answered) return;
          var ok = i === correct;
          var f = box.querySelector('[data-bf]');
          if (!ok) { f.innerHTML = 'עוד לא. בדוק בהצבה, ואז נסה תשובה אחרת. ' + q.f; b.disabled = true; return; }
          answered = true; total += 1; good += 1;
          f.innerHTML = 'נכון! ' + q.f;
          box.querySelector('[data-bs]').textContent = 'פתרת ' + good + ' שאלות.';
          var nx = document.createElement('button');
          nx.type = 'button'; nx.textContent = 'שאלה הבאה'; nx.style.minHeight = '44px'; nx.style.marginTop = '8px';
          nx.addEventListener('click', render);
          box.querySelector('.sceneStrip').appendChild(nx);
          nx.focus();
        });
        ol.appendChild(b);
      });
    }
    render();
  }
  var steps = [
    {
      mode: 'intro', tA: 'שני סרגלים וצומת', sub: 'ברחוב אופקי הגובה לא משתנה. בשדרה אנכית המקום האופקי לא משתנה. בכל שלב אפשר לגרור, ללחוץ על כפתורי + ו־− או להשתמש במקלדת.',
      tip: 'שלום, אני אליהו. ברחוב אופקי הגובה לא משתנה. בשדרה אנכית המקום האופקי לא משתנה.',
      emoji: '🏙️', eq: m('y = k') + ' · ' + m('x = h'), note: 'ישר אופקי הוא ' + m('y = k') + '. ישר אנכי הוא ' + m('x = h') + '.',
      cue: 'לחץ על הכפתור כדי להתחיל', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'שני סרגלים דרך נקודה', sub: 'העבר את הסרגל האופקי ואת הסרגל האנכי דרך ' + m('P(5, −3)') + '. ' + HOW,
      tip: 'מה נשאר קבוע בכל סרגל? בסרגל אופקי זה הגובה, ובאנכי המקום האופקי.',
      aspect: [W, H], alt: 'מערכת צירים עם הנקודה P בחמש ומינוס שלוש, סרגל אופקי וסרגל אנכי שנעים עם ידיות',
      cue: 'העבר את שני הסרגלים דרך P', cueDone: 'שני הסרגלים על P. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'pan', text: 'השתמש בכפתורי + ו־− כדי להזיז כל סרגל.' }, setup: pointScene
    },
    {
      mode: 'quiz', tA: 'הישר האנכי דרך הנקודה', sub: 'נתונה הנקודה ' + m('(−4, 6)') + '. מהי משוואת הישר האנכי שעובר דרכה?',
      tip: 'באנכי המקום האופקי קבוע. איזה רכיב בזוג הוא המקום האופקי?', btn: 'המשך ←',
      win: 'נכון. בכל נקודה על הישר ה־x הוא מינוס ארבע.', wrongSay: 'בדוק מה קבוע לאורך ישר אנכי.',
      opts: [
        { t: m('x = −4'), c: true, f: 'נכון: בכל נקודה על הישר האנכי ה־' + m('x') + ' הוא ' + m('−4') + '.' },
        { t: m('y = 6'), f: 'זה הישר האופקי דרך הנקודה. התבקש ישר אנכי, ובו ה־' + m('x') + ' קבוע.' },
        { t: m('x = 6'), f: 'לקחת את הרכיב השני במקום הראשון. ב־' + m('(−4, 6)') + ' ה־' + m('x') + ' הוא ' + m('−4') + '.' },
        { t: m('y = −4'), f: 'כאן יש גם החלפה בין הרכיבים וגם כיוון שגוי: ' + m('y = −4') + ' הוא ישר אופקי, ו־' + m('−4') + ' הוא ה־' + m('x') + '.' }
      ],
      hints: ['ישר אנכי הוא ' + m('x = h') + '.', 'הרכיב הראשון ב־' + m('(−4, 6)') + ' הוא ה־' + m('x') + '.']
    },
    {
      mode: 'scene', tA: 'צומת של שני ישרים', sub: 'שני ישרים מקבילים לצירים נפגשים בצומת. פתור שתי משימות. ' + HOW,
      tip: 'משוואת x קובעת את הרכיב הראשון של הצומת, ומשוואת y את השני.',
      aspect: [W, H], alt: 'מערכת צירים עם סרגל אופקי וסרגל אנכי, נקודה אדומה בצומת ולצידם הישר y שווה שתיים איקס ועוד אחד',
      cue: 'פתור את משימה א ואת משימה ב', cueDone: 'שתי המשימות נפתרו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'tb', text: 'עברת למשימה ב? בחר אותה בכפתור.' }, setup: crossScene
    },
    {
      mode: 'quiz', tA: 'מהי נקודת המפגש?', sub: 'הישרים ' + m('x = −2') + ' ו־' + m('y = 5') + ' נפגשים בנקודה. מהי?',
      tip: 'חבר את משוואת x לרכיב הראשון ואת משוואת y לרכיב השני.', btn: 'המשך ←',
      win: 'נכון. הצומת היא הזוג של x ושל y.', wrongSay: 'בדוק איזו משוואה קובעת את הרכיב הראשון.',
      opts: [
        { t: m('(−2, 5)'), c: true, f: 'נכון: ' + m('x = −2') + ' קובע את הרכיב הראשון ו־' + m('y = 5') + ' את השני.' },
        { t: m('(5, −2)'), f: 'הפכת את הסדר. ' + m('x = −2') + ' קובע את הרכיב הראשון, לא את השני.' },
        { t: m('(2, 5)'), f: 'הסימן של ' + m('x = −2') + ' אבד. המספר הוא מינוס שתיים.' },
        { t: m('(−2, −2)'), f: 'הכפלת את ערך ה־' + m('x') + ' כרכיב שני. את הרכיב השני קובעת ' + m('y = 5') + '.' }
      ],
      hints: ['צומת היא ' + m('(h, k)') + ' כש־' + m('x = h') + ' ו־' + m('y = k') + '.', m('h = −2') + ' ו־' + m('k = 5') + '.']
    },
    {
      mode: 'quiz', tA: 'ישר אופקי פוגש ישר משופע', sub: 'הישר ' + m('y = −1') + ' פוגש את הישר ' + m('y = 3x + 2') + '. מהי נקודת המפגש?',
      tip: 'ב־' + m('y = −1') + ' מציבים ' + m('3x + 2 = −1') + ' ופותרים ל־' + m('x') + '.', btn: 'המשך ←',
      win: 'נכון. פתרת את המשוואה ובדקת בהצבה.', wrongSay: 'פתור ' + m('3x + 2 = −1') + ' צעד אחר צעד ובדוק בהצבה.',
      opts: [
        { t: m('(−1, −1)'), c: true, f: 'נכון: ' + m('3x + 2 = −1') + ', ' + m('3x = −3') + ', ' + m('x = −1') + '. בדיקה: ' + m('3 · (−1) + 2 = −1') + '.' },
        { t: m('(−3, −1)'), f: 'לא חילקת ב־' + m('3') + ' אחרי ' + m('3x = −3') + '. בדיקה: ' + m('3 · (−3) + 2 = −7') + ', לא ' + m('−1') + '.' },
        { t: m('(1, −1)'), f: 'הסימן התהפך בהעברת אגף. בדיקה: ' + m('3 · 1 + 2 = 5') + ', לא ' + m('−1') + '.' },
        { t: m('(−1, 2)'), f: 'לקחת את ' + m('n = 2') + ' כשיעור ה־' + m('y') + '. שיעור ה־' + m('y') + ' בצומת נקבע על ידי ' + m('y = −1') + '.' }
      ],
      hints: ['הצב ' + m('y = −1') + ' בישר המשופע.', m('3x = −3') + '. מה עוד צריך לעשות?']
    },
    {
      mode: 'scene', tA: 'פונקציה או לא?', sub: 'הזז את קו הבדיקה האנכי וראה כמה נקודות הוא פוגש בכל ישר. ' + HOW,
      tip: 'פונקציה: לכל x יש y אחד בדיוק. קו בדיקה אנכי פוגש גרף של פונקציה לכל היותר פעם אחת.',
      aspect: [W, H], alt: 'מערכת צירים עם ישר אופקי y שווה ארבע, ישר אנכי x שווה ארבע וקו בדיקה אנכי מקווקו שנע',
      cue: 'בדוק ב־x = 4 וסווג את שני הישרים', cueDone: 'הסיווג נכון. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'pan', text: 'הזז את קו הבדיקה אל ' + m('x = 4') + ' בכפתורי + ו־−.' }, setup: vlineScene
    },
    {
      mode: 'quiz', tA: 'איזה ישר הוא פונקציה?', sub: 'מבין הישרים ' + m('y = 4') + ' ו־' + m('x = 4') + ', איזה מהם הוא פונקציה?',
      tip: 'פונקציה נותנת לכל קלט פלט אחד בלבד.', btn: 'לסיכום ←',
      win: 'נכון. לכל x יש y אחד, ' + '4' + '.', wrongSay: 'שאל: האם לאותו x יש כמה ערכי y?',
      opts: [
        { t: m('y = 4'), c: true, f: 'נכון: לכל ' + m('x') + ' יש ' + m('y') + ' אחד, ' + m('4') + '. זו פונקציה קבועה.' },
        { t: m('x = 4'), f: 'לקלט ' + m('4') + ' יש אינסוף פלטים: כל הנקודות ' + m('(4, y)') + '. לכן אינו פונקציה.' },
        { t: 'שניהם', f: 'ישר אנכי אינו פונקציה: קו בדיקה אנכי על ' + m('x = 4') + ' פוגש אותו באינסוף נקודות.' },
        { t: 'אף אחד מהם', f: 'ישר אופקי הוא פונקציה קבועה: ' + m('y = 4') + ' לכל ' + m('x') + '.' }
      ],
      hints: ['קו בדיקה אנכי: כמה נקודות הוא פוגש בכל ישר?', 'ב־' + m('x = 4') + ' יש כמה ערכי ' + m('y') + '?']
    },
    {
      mode: 'finish', tA: 'סיימת: שני סרגלים וצומת', sub: 'ישר אופקי, ישר אנכי, צומת ובדיקת פונקציה.',
      tip: 'כל הכבוד. כשמחפשים מה קבוע, מוצאים אם הישר אופקי או אנכי.',
      cue: 'אפשר לתרגל בבונוס או לשחק שוב', btn: 'שחק שוב ↻', finalLead: 'מה שגילית:',
      formula: m('y = k') + ' אופקי · ' + m('x = h') + ' אנכי · צומת ' + m('(h, k)')
    }
  ];
  window.NoamGame.boot({
    slug: 'lines-parallel-to-axes-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'משוואת ישר אנכי דרך נקודה', math: 'x = −4' },
      { step: 4, name: 'נקודת מפגש של שני ישרים', math: '(−2, 5)' },
      { step: 5, name: 'מפגש ישר אופקי עם ישר משופע', math: '3x + 2 = −1' },
      { step: 7, name: 'פונקציה או לא', math: 'y = 4' }
    ],
    bonus: {
      label: 'מכונת הרחובות', closeLabel: 'סגור את התרגיל',
      hint: 'פתור שאלות אקראיות על ישרים מקבילים לצירים.', setup: bonusSetup
    }
  });
}());
