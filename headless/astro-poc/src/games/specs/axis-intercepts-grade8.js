/** משולש הצירים: חיתוך עם הצירים, חיוביות, שטח ופירוש בהקשר. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 372, BAD = '#b91c1c', ORG = '#92400e', MUT = '#64748b';

  function num(v) { return v < 0 ? '−' + (-v) : String(v); }
  function par(v) { return v < 0 ? '(' + num(v) + ')' : String(v); }
  function pair(x, y) { return '(' + num(x) + ', ' + num(y) + ')'; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function bdi(t) { return '<bdi class="math" dir="ltr">' + t + '</bdi>'; }
  function attrs(el, o) { Object.keys(o).forEach(function (k) { el.setAttribute(k, o[k]); }); }
  function txt(x, y, s, size, col, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 10)
      + '" fill="' + (col || MUT) + '" text-anchor="' + (anchor || 'middle') + '">' + s + '</text>';
  }

  /** רשת ביחידות שלמות: x מ־x0 עד x1, y מ־y0 עד y1. */
  function grid(x0, x1, y0, y1, xl, yl) {
    var U = Math.floor(Math.min(336 / (x1 - x0), 336 / (y1 - y0)));
    var L = Math.round((W - U * (x1 - x0)) / 2), T = Math.round((H - U * (y1 - y0)) / 2);
    var g = {
      U: U, L: L, T: T, x0: x0, x1: x1, y0: y0, y1: y1,
      px: function (x) { return L + U * (x - x0); },
      py: function (y) { return T + U * (y1 - y); }
    };
    var i, d = '';
    for (i = x0; i <= x1; i++) { d += 'M' + g.px(i) + ' ' + T + 'V' + (T + U * (y1 - y0)); }
    for (i = y0; i <= y1; i++) { d += 'M' + L + ' ' + g.py(i) + 'H' + (L + U * (x1 - x0)); }
    var s = '<style>.hd:focus-visible{outline:none}.hd:focus-visible .dt{stroke:#f59e0b;stroke-width:5}</style>'
      + '<defs><clipPath id="gc"><rect x="' + L + '" y="' + T + '" width="' + (U * (x1 - x0)) + '" height="' + (U * (y1 - y0)) + '"/></clipPath></defs>'
      + '<rect x="' + L + '" y="' + T + '" width="' + (U * (x1 - x0)) + '" height="' + (U * (y1 - y0)) + '" fill="#fff" stroke="' + PAL.line + '"/>'
      + '<path d="' + d + '" fill="none" stroke="' + PAL.line + '" stroke-width="0.7"/>'
      + '<path d="M' + L + ' ' + g.py(0) + 'H' + (L + U * (x1 - x0)) + 'M' + g.px(0) + ' ' + T + 'V' + (T + U * (y1 - y0)) + '" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>';
    for (i = x0; i <= x1; i++) { if (i !== 0) s += txt(g.px(i), g.py(0) + 13, num(i), 10); }
    for (i = y0; i <= y1; i++) { if (i !== 0) s += txt(g.px(0) - 5, g.py(i) + 3.5, num(i), 10, MUT, 'end'); }
    g.svg = s + txt(g.px(x1) - 8, g.py(0) - 7, xl || 'x', 15, PAL.ink) + txt(g.px(0) + 11, T + 13, yl || 'y', 15, PAL.ink);
    return g;
  }
  function ln(g, id, s, b, col, w) {
    return '<line id="' + id + '" x1="' + g.px(g.x0) + '" y1="' + g.py(s * g.x0 + b) + '" x2="' + g.px(g.x1) + '" y2="' + g.py(s * g.x1 + b)
      + '" stroke="' + col + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" clip-path="url(#gc)"/>';
  }
  function setLn(g, el, s, b) { attrs(el, { x1: g.px(g.x0), y1: g.py(s * g.x0 + b), x2: g.px(g.x1), y2: g.py(s * g.x1 + b) }); }
  function dotSvg(id, col, r) { return '<circle id="' + id + '" r="' + (r || 6) + '" fill="' + col + '" stroke="#fff" stroke-width="2"/>'; }
  function hMk(id, label, col, lo, hi) {
    return '<g class="hd" id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + lo + '" aria-valuemax="' + hi
      + '" aria-valuenow="0" style="cursor:grab"><circle r="26" fill="transparent"/><circle class="dt" r="9" fill="' + col + '" stroke="#fff" stroke-width="3"/></g>';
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
  /** ידית על ציר: גרירה, חיצים, Home ו־End. */
  function wireH(ctx, el, g, vertical, get, set, lo, hi) {
    el.addEventListener('keydown', function (e) {
      var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); set(e.key === 'Home' ? lo : hi, true); return; }
      if (!d) return;
      e.preventDefault();
      set(get() + d, true);
    });
    ctx.drag(el, {
      move: function (x, y) { set(Math.round(vertical ? g.y1 - (y - g.T) / g.U : g.x0 + (x - g.L) / g.U), false); },
      end: function () { set(get(), true); }
    });
  }
  function big(b) { b.style.minHeight = '44px'; b.style.minWidth = '44px'; return b; }

  /* ---------- סצנה 1: טבלת הצבה ---------- */
  function tableScene(ctx) {
    var g = grid(-3, 9, -3, 9), a = 1, b = 2, checked = false, done = false, panel, hA, hB;
    function f(x) { return -2 * x + 6; }
    ctx.draw(g.svg + ln(g, 'ln1', -2, 6, PAL.main, 3)
      + '<circle id="bad" cx="' + g.px(1) + '" cy="' + g.py(3) + '" r="7" fill="' + BAD + '" stroke="#fff" stroke-width="2" opacity="0"/>'
      + hMk('hA', 'נקודת החיתוך עם ציר איקס; חצים מזיזים לאורך הציר', PAL.main, -3, 9)
      + hMk('hB', 'נקודת החיתוך עם ציר וואי; חצים מזיזים לאורך הציר', ORG, -3, 9));
    hA = ctx.el('hA'); hB = ctx.el('hB');
    panel = ctx.extra('<div class="sceneStrip"><b>הנקודות שלך</b><div data-pts dir="ltr" style="font-size:18px"></div><b>בדיקת הצבה</b>'
      + '<div data-res style="font:700 15px Heebo,sans-serif;line-height:1.7"></div></div>'
      + stp([['a', 'שיעור איקס של הנקודה על ציר איקס'], ['b', 'שיעור וואי של הנקודה על ציר וואי']]));
    ctx.register('pan', panel);
    function update() {
      attrs(hA, { transform: 'translate(' + g.px(a) + ' ' + g.py(0) + ')', 'aria-valuenow': a, 'aria-valuetext': m(pair(a, 0)) });
      attrs(hB, { transform: 'translate(' + g.px(0) + ' ' + g.py(b) + ')', 'aria-valuenow': b, 'aria-valuetext': m(pair(0, b)) });
      setV(panel, 'a', a); setV(panel, 'b', b);
      panel.querySelector('[data-pts]').innerHTML = bdi(pair(a, 0)) + ' &nbsp; ' + bdi(pair(0, b));
      var okA = f(a) === 0, okB = b === 6, res = panel.querySelector('[data-res]');
      if (checked) {
        res.innerHTML = bdi('−2 · ' + par(a) + ' + 6 = ' + num(f(a))) + (okA ? ' ✓ על הישר' : ' ✗ בציר איקס הגובה צריך להיות ' + bdi('0'))
          + '<br>' + bdi('−2 · 0 + 6 = 6') + (okB ? ' ✓ על הישר' : ' ✗ ' + bdi('6 ≠ ' + num(b)));
      } else { res.textContent = 'לחץ על "בדוק בהצבה" כדי לאמת את שתי הנקודות.'; }
      if (checked && okA && okB) {
        ctx.note('שתי הנקודות על הישר: ' + m('(3, 0)') + ' ו־' + m('(0, 6)') + '. ההצבה נותנת ' + m('0') + ' ו־' + m('6') + '.', 'good');
        if (!done) { done = true; ctx.sfx('correct'); ctx.solved(); }
      } else if (a === 6 && b === 3) {
        ctx.note('החלפת בין הצירים. בציר איקס הגובה הוא ' + m('0') + '. איזה מספר מתאפס? ' + m('−2x + 6 = 0') + ' נותן ' + m('x = 3') + '.');
      } else { ctx.note('בציר איקס מציבים ' + m('y = 0') + ' ופותרים. בציר וואי מציבים ' + m('x = 0') + '. אפשר לעמוד גם על אפס.'); }
    }
    function setA(v) { a = clamp(v, -3, 9); update(); }
    function setB(v) { b = clamp(v, -3, 9); update(); }
    wireH(ctx, hA, g, false, function () { return a; }, setA, -3, 9);
    wireH(ctx, hB, g, true, function () { return b; }, setB, -3, 9);
    bindStp(panel, function (k, d) { if (k === 'a') setA(a + d); else setB(b + d); });
    big(ctx.button('בדוק בהצבה', function () { checked = true; ctx.sfx('click'); update(); }, { id: 'chk1', target: 'chk' }));
    big(ctx.button('בדוק את הנקודה האדומה', function () {
      ctx.el('bad').setAttribute('opacity', '1');
      ctx.note('הנקודה האדומה ' + m('(1, 3)') + ' נראית קרובה, אבל ' + m('−2 · 1 + 6 = 4') + ' ולא ' + m('3') + '. היא לא על הישר: ההצבה מכריעה, לא העין.', 'warn');
    }, { ghost: true }));
    update();
  }

  /* ---------- סצנה 2: מעל ומתחת לציר ---------- */
  function signScene(ctx) {
    var g = grid(-3, 9, -7, 5), t = 0, tested = false, done = false, panel, hT;
    function f(x) { return 3 * x - 6; }
    ctx.draw(g.svg + '<line id="shade" y1="' + g.py(0) + '" y2="' + g.py(0) + '" stroke-width="10" opacity="0"/>'
      + ln(g, 'ln2', 3, -6, PAL.main, 3)
      + '<line id="seg" stroke-width="3" stroke-dasharray="5 4" clip-path="url(#gc)"/>' + dotSvg('dt2', ORG, 6)
      + hMk('hT', 'נקודת הבדיקה על ציר איקס; חצים מזיזים אותה', ORG, -3, 9));
    hT = ctx.el('hT');
    panel = ctx.extra('<div class="sceneStrip"><b>בדיקת נקודה</b><div data-calc dir="ltr" style="font-size:17px"></div>'
      + '<div data-sign style="font:700 15px Heebo,sans-serif"></div></div>' + stp([['t', 'נקודת הבדיקה']]));
    ctx.register('pan', panel);
    function update(acted) {
      var v = f(t), col = v > 0 ? PAL.good : v < 0 ? BAD : PAL.ink, dot = ctx.el('dt2'), seg = ctx.el('seg');
      if (acted) tested = true;
      attrs(hT, { transform: 'translate(' + g.px(t) + ' ' + g.py(0) + ')', 'aria-valuenow': t, 'aria-valuetext': m('x = ' + num(t)) });
      attrs(seg, { x1: g.px(t), x2: g.px(t), y1: g.py(0), y2: g.py(v), stroke: col });
      attrs(dot, { cx: g.px(t), cy: g.py(v), fill: col, opacity: v >= g.y0 && v <= g.y1 ? 1 : 0 });
      setV(panel, 't', t);
      panel.querySelector('[data-calc]').innerHTML = bdi('x = ' + num(t) + ': y = 3 · ' + par(t) + ' − 6 = ' + num(v));
      panel.querySelector('[data-sign]').textContent = v > 0 ? 'חיובי: הנקודה על הישר מעל ציר איקס' : v < 0 ? 'שלילי: הנקודה על הישר מתחת לציר איקס' : 'אפס: זו נקודת החיתוך עם ציר איקס';
    }
    function setT(v, acted) { t = clamp(v, -3, 9); update(acted); }
    function shade(right) {
      if (!tested) { ctx.note('קודם בדוק נקודה אחת: הזז את נקודת הבדיקה וראה אם ' + m('y') + ' חיובי או שלילי.'); return; }
      attrs(ctx.el('shade'), { x1: g.px(right ? 2 : -3), x2: g.px(right ? 9 : 2), stroke: right ? PAL.good : ORG, opacity: right ? 0.6 : 0.5 });
      if (right) {
        ctx.note('נכון: חיובי כש־' + m('x > 2') + '. בדיקה: ' + m('x = 3') + ' נותן ' + m('3') + ', ו־' + m('x = 0') + ' נותן ' + m('−6') + ', שלילי.', 'good');
        if (!done) { done = true; ctx.sfx('correct'); ctx.solved(); }
      } else {
        ctx.note('משמאל לחיתוך הישר מתחת לציר: ' + m('x = 0') + ' נותן ' + m('y = −6') + ', שלילי. חיובי פירושו מעל הציר.');
      }
    }
    wireH(ctx, hT, g, false, function () { return t; }, setT, -3, 9);
    bindStp(panel, function (k, d) { setT(t + d, true); });
    big(ctx.button('צבע את החלק הימני', function () { shade(true); }, { target: 'shadeBtn' }));
    big(ctx.button('צבע את החלק השמאלי', function () { shade(false); }));
    ctx.note('הישר ' + m('y = 3x − 6') + ' חותך את ציר איקס ב־' + m('(2, 0)') + '. הזז את נקודת הבדיקה ואז צבע את הצד שבו ' + m('y') + ' חיובי.');
    update(false);
  }

  /* ---------- סצנה 3: משולש הצירים ---------- */
  function areaScene(ctx) {
    var g = grid(-2, 10, -2, 10), a = 2, b = 6, S = 0, done = false, panel, hA, hB;
    ctx.draw(g.svg + '<rect id="rc" fill="none" stroke="' + MUT + '" stroke-width="1.5" stroke-dasharray="5 4"/>'
      + '<polygon id="tri3" fill="' + PAL.goodSoft + '" stroke="' + PAL.good + '" stroke-width="2"/>' + ln(g, 'ln3', 0, 0, PAL.main, 3)
      + hMk('hA', 'חיתוך עם ציר איקס; חצים מזיזים לאורך הציר', PAL.main, -2, 10)
      + hMk('hB', 'חיתוך עם ציר וואי; חצים מזיזים לאורך הציר', ORG, -2, 10));
    hA = ctx.el('hA'); hB = ctx.el('hB');
    panel = ctx.extra('<div class="sceneStrip"><b>הנקודות</b><div data-pts dir="ltr" style="font-size:18px"></div><b>שטח המלבן המקווקו</b>'
      + '<div data-rect dir="ltr" style="font-size:18px"></div></div>'
      + stp([['a', 'החיתוך עם ציר איקס'], ['b', 'החיתוך עם ציר וואי'], ['S', 'שטח המשולש']]));
    ctx.register('pan', panel);
    function update() {
      attrs(hA, { transform: 'translate(' + g.px(a) + ' ' + g.py(0) + ')', 'aria-valuenow': a, 'aria-valuetext': m(pair(a, 0)) });
      attrs(hB, { transform: 'translate(' + g.px(0) + ' ' + g.py(b) + ')', 'aria-valuenow': b, 'aria-valuetext': m(pair(0, b)) });
      if (a !== 0) { setLn(g, ctx.el('ln3'), -b / a, b); ctx.el('ln3').setAttribute('opacity', 1); } else { ctx.el('ln3').setAttribute('opacity', 0); }
      attrs(ctx.el('rc'), { x: g.px(Math.min(0, a)), y: g.py(Math.max(0, b)), width: Math.abs(a) * g.U, height: Math.abs(b) * g.U });
      ctx.el('tri3').setAttribute('points', g.px(0) + ',' + g.py(0) + ' ' + g.px(a) + ',' + g.py(0) + ' ' + g.px(0) + ',' + g.py(b));
      setV(panel, 'a', a); setV(panel, 'b', b); setV(panel, 'S', S);
      panel.querySelector('[data-pts]').innerHTML = bdi(pair(a, 0)) + ' &nbsp; ' + bdi(pair(0, b));
      panel.querySelector('[data-rect]').innerHTML = bdi('|a| · |b| = ' + Math.abs(a) + ' · ' + Math.abs(b) + ' = ' + Math.abs(a * b));
    }
    function setA(v) { a = clamp(v, -2, 10); update(); }
    function setB(v) { b = clamp(v, -2, 10); update(); }
    function check() {
      var tri = Math.abs(a * b) / 2;
      if (a !== 4 || b !== 8) {
        ctx.note('קודם הזז את הנקודות לחיתוכים של ' + m('y = −2x + 8') + ': ' + m('(4, 0)') + ' ו־' + m('(0, 8)') + '. ' + m('−2x + 8 = 0') + ' נותן ' + m('x = 4') + '.');
      } else if (S === 16) {
        ctx.note('נכון: ' + m('4 · 8 ÷ 2 = 16') + '. הצלעות ' + m('4') + ' ו־' + m('8') + ', והמשולש הוא חצי מהמלבן.', 'good');
        if (!done) { done = true; ctx.sfx('correct'); ctx.solved(); }
      } else if (S === 32) {
        ctx.note(m('32') + ' הוא שטח המלבן כולו. המשולש הוא רק חצי ממנו, שני משולשים שווים ממלאים את המלבן.');
      } else if (S === 12) {
        ctx.note(m('12') + ' הוא ' + m('4 + 8') + '. שטח הוא מכפלה: ' + m('4 · 8') + ' ואז חצי.');
      } else if (S === 8) {
        ctx.note(m('8') + ' הוא רק אורך אחת הצלעות. שתי הצלעות ' + m('4') + ' ו־' + m('8') + ' משתתפות בחישוב, ואחר כך חצי.');
      } else {
        ctx.note('חשב: ' + m('|a| · |b|') + ' ואז חלק בשתיים. השטח הנכון הוא ' + m(String(tri)) + ' כשהנקודות במקום.');
      }
    }
    wireH(ctx, hA, g, false, function () { return a; }, setA, -2, 10);
    wireH(ctx, hB, g, true, function () { return b; }, setB, -2, 10);
    bindStp(panel, function (k, d) { if (k === 'a') setA(a + d); else if (k === 'b') setB(b + d); else { S = clamp(S + d, 0, 64); update(); } });
    big(ctx.button('בדוק את השטח', check, { target: 'chk' }));
    ctx.note('הישר ' + m('y = −2x + 8') + '. הזז את שתי הנקודות לחיתוכים, חשב את שטח המשולש בעזרת + ו־−, ולחץ "בדוק את השטח".');
    update();
  }

  /* ---------- סצנה 4: המעלית ---------- */
  function liftScene(ctx) {
    var g = grid(-1, 9, -3, 13, 't', 'h'), t = 0, ans = [-1, -1], done = false, panel, hT;
    var MEAN = ['הגובה בתחילה', 'הרגע שבו המעלית בקרקע', 'הגובה אחרי 12 שניות'];
    var ROWS = [0, 1, 2, 3, 4, 5, 6];
    ctx.draw(g.svg + ln(g, 'ln4', -3, 12, PAL.main, 3)
      + '<circle cx="' + g.px(0) + '" cy="' + g.py(12) + '" r="6" fill="' + PAL.good + '" stroke="#fff" stroke-width="2"/>'
      + '<circle cx="' + g.px(4) + '" cy="' + g.py(0) + '" r="6" fill="' + PAL.good + '" stroke="#fff" stroke-width="2"/>'
      + txt(g.px(0) + 10, g.py(12) - 8, '(0, 12)', 11, PAL.good, 'start') + txt(g.px(4) + 8, g.py(0) - 9, '(4, 0)', 11, PAL.good, 'start')
      + dotSvg('lift', ORG, 7) + hMk('hT', 'הזמן בשניות; חצים מזיזים שנייה אחת', ORG, 0, 6));
    hT = ctx.el('hT');
    var table = '<div dir="ltr" style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap;font:700 14px Secular One,sans-serif">'
      + ROWS.map(function (r) { return '<span style="text-align:center;min-width:34px;border:1px solid ' + PAL.line + ';border-radius:6px;padding:2px 4px">t=' + r + '<br>h=' + num(12 - 3 * r) + '</span>'; }).join('') + '</div>';
    var groups = [0, 1].map(function (i) {
      return '<div data-grp="' + i + '" style="margin-top:8px"><b>' + bdi(i ? '(4, 0)' : '(0, 12)') + ' מייצגת:</b>'
        + MEAN.map(function (s, j) { return '<button type="button" data-g="' + i + '" data-o="' + j + '" aria-pressed="false" style="display:block;width:100%;min-height:44px;margin-top:4px">' + s + '</button>'; }).join('') + '</div>';
    }).join('');
    panel = ctx.extra('<div class="sceneStrip"><b>גובה המעלית מעל הקרקע, בכתב</b>' + table + '<div data-now dir="ltr" style="font-size:17px;margin-top:6px"></div>'
      + '<div data-where style="font:700 15px Heebo,sans-serif"></div></div>' + stp([['t', 'הזמן בשניות']]) + groups);
    ctx.register('pan', panel);
    function update() {
      var h = 12 - 3 * t;
      attrs(hT, { transform: 'translate(' + g.px(t) + ' ' + g.py(0) + ')', 'aria-valuenow': t, 'aria-valuetext': m('t = ' + t) });
      attrs(ctx.el('lift'), { cx: g.px(t), cy: g.py(h), opacity: h >= g.y0 ? 1 : 0 });
      setV(panel, 't', t);
      panel.querySelector('[data-now]').innerHTML = bdi('t = ' + t + ': h = 12 − 3 · ' + t + ' = ' + num(h));
      panel.querySelector('[data-where]').textContent = h > 0 ? 'המעלית מעל הקרקע' : h === 0 ? 'המעלית בקומת הקרקע' : 'המעלית מתחת לקרקע';
    }
    function setT(v) { t = clamp(v, 0, 6); update(); }
    function pick(i, j) {
      ans[i] = j;
      panel.querySelectorAll('[data-g="' + i + '"]').forEach(function (b) {
        var on = Number(b.getAttribute('data-o')) === j;
        b.setAttribute('aria-pressed', String(on));
        b.style.outline = on ? '3px solid ' + PAL.main : 'none';
      });
      var right = i === 0 ? 0 : 1;
      if (j !== right) {
        ctx.sfx('error');
        if (i === 0) ctx.note(j === 1 ? m('(0, 12)') + ' אומרת ' + m('t = 0') + ' ו־' + m('h = 12') + ': אפס שניות הוא ההתחלה, והגובה אז ' + m('12') + '.' : m('12') + ' הוא הגובה, לא הזמן. בנקודה ' + m('(0, 12)') + ' הזמן הוא ' + m('0') + '.');
        else ctx.note(j === 0 ? 'בנקודה ' + m('(4, 0)') + ' הגובה הוא ' + m('0') + ', לא ' + m('12') + '. הגובה ההתחלתי הוא ב־' + m('t = 0') + '.' : 'בנקודה ' + m('(4, 0)') + ' הזמן הוא ' + m('4') + ' ולא ' + m('12') + '. הגובה אפס אחרי ארבע שניות.');
      } else if (ans[0] === 0 && ans[1] === 1) {
        ctx.note('נכון: ' + m('(0, 12)') + ' הוא הגובה ההתחלתי, ו־' + m('(4, 0)') + ': ' + m('12 − 3t = 0') + ' נותן ' + m('t = 4') + ', המעלית מגיעה לקרקע אחרי ארבע שניות. אחר כך ' + m('h') + ' שלילי: מתחת לקרקע.', 'good');
        if (!done) { done = true; ctx.sfx('correct'); ctx.solved(); }
      } else { ctx.sfx('click'); ctx.note('נכון עד כה. התאם גם את הנקודה השנייה.'); }
    }
    panel.querySelectorAll('[data-o]').forEach(function (b) {
      b.addEventListener('click', function () { pick(Number(b.getAttribute('data-g')), Number(b.getAttribute('data-o'))); });
    });
    wireH(ctx, hT, g, false, function () { return t; }, setT, 0, 6);
    bindStp(panel, function (k, d) { setT(t + d); });
    ctx.note('המעלית יורדת לפי ' + m('h = 12 − 3t') + '. הזז את הזמן והתאם כל נקודת חיתוך למשמעות שלה. אפשר גם בכפתורים ובמקלדת.');
    update();
  }

  /* ---------- בונוס: מה כתבה נועה? ---------- */
  var CLAIMS = [
    { t: 'לכל ישר ' + bdi('y = mx + b') + ' יש חיתוך עם ציר וואי.', ok: true,
      w: 'נכון: מציבים ' + bdi('x = 0') + ' ומקבלים ' + bdi('(0, b)') + '. (ישר אנכי אינו בצורה הזו.)' },
    { t: 'לכל ישר ' + bdi('y = mx + b') + ' יש חיתוך עם ציר איקס.', ok: false,
      w: 'דוגמה נגדית: ' + bdi('y = 5') + ' הוא ישר אופקי, הגובה תמיד ' + bdi('5') + ' ואף פעם ' + bdi('0') + '. הוא לא חותך את ציר איקס.' },
    { t: 'אם ' + bdi('b &gt; 0') + ', כל נקודות הישר נמצאות מעל ציר איקס.', ok: false,
      w: 'דוגמה נגדית: ' + bdi('y = x + 2') + '. הנקודה ' + bdi('(0, 2)') + ' מעל הציר, אבל ' + bdi('x = −5') + ' נותן ' + bdi('y = −3') + '. זה נכון לנקודה ' + bdi('(0, b)') + ' בלבד.' },
    { t: 'ישר עם שיפוע חיובי חותך את ציר איקס בנקודה חיובית.', ok: false,
      w: 'דוגמה נגדית: ' + bdi('y = 2x + 4') + '. ' + bdi('0 = 2x + 4') + ' נותן ' + bdi('x = −2') + ': החיתוך שלילי.' }
  ];
  function bonusSetup(box, ctx) {
    var i = 0, right = 0, answered = false;
    box.innerHTML = '<div class="bTitle">מה כתבה נועה?</div><div class="bSub" data-sub></div><div class="bChip" data-claim style="max-width:100%;padding:8px;line-height:1.6"></div>'
      + '<div data-chips style="display:flex;gap:8px;justify-content:center"><button type="button" data-ans="1" style="min-height:44px;min-width:44px">נכון תמיד</button><button type="button" data-ans="0" style="min-height:44px;min-width:44px">לא תמיד</button></div>'
      + '<div class="bOk" data-ok role="status" hidden></div><button type="button" class="bDice" data-next style="min-height:44px;min-width:44px">הטענה הבאה</button>';
    function show() {
      var c = CLAIMS[i % CLAIMS.length];
      answered = false;
      box.querySelector('[data-sub]').textContent = 'טענה ' + (i % CLAIMS.length + 1) + ' מתוך ' + CLAIMS.length + '. האם היא נכונה לכל ישר?';
      box.querySelector('[data-claim]').innerHTML = c.t;
      box.querySelector('[data-ok]').hidden = true;
    }
    box.querySelectorAll('[data-ans]').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = CLAIMS[i % CLAIMS.length], ok = (b.getAttribute('data-ans') === '1') === c.ok, o = box.querySelector('[data-ok]');
        if (ok && !answered) right += 1;
        answered = true;
        o.hidden = false; o.style.color = ok ? PAL.good : BAD;
        o.innerHTML = (ok ? 'נכון. ' : 'לא בדיוק. ') + c.w + ' (נכון עד כה: ' + right + ')';
        ctx.sfx(ok ? 'correct' : 'error');
      });
    });
    box.querySelector('[data-next]').addEventListener('click', function () { i += 1; show(); });
    show();
  }

  var steps = [
    {
      mode: 'intro', tA: 'לאן הישר מגיע לצירים?', sub: 'מציבים אפס ומקבלים את שתי נקודות החיתוך, ואז בונים משולש.',
      tip: 'שלום, אני אליהו. כדי למצוא איפה ישר חותך ציר מציבים אפס במשתנה השני. נתחיל בטבלת הצבה.',
      emoji: '📐', eq: m('y = 4x − 8'),
      note: 'ב־' + m('x = 0') + ' מקבלים ' + m('y = −8') + ', והנקודה ' + m('(0, −8)') + '. ב־' + m('y = 0') + ' מקבלים ' + m('4x − 8 = 0') + ', לכן ' + m('x = 2') + ' והנקודה ' + m('(2, 0)') + '.',
      cue: 'מוכן לבדוק איפה הישר חותך?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'טבלת הצבה', sub: 'מצא איפה הישר ' + m('y = −2x + 6') + ' חותך את הצירים. הזז את שתי הנקודות בגרירה, בכפתורי + ו־− או בחיצי המקלדת, ואז בדוק בהצבה.',
      tip: 'הנקודה הכחולה על ציר איקס, הכתומה על ציר וואי. בכל חיתוך אחד השיעורים אפס. Tab עובר בין הידיות וחיצים מזיזים אותן.',
      aspect: [W, H], alt: 'רשת עם הישר מינוס שניים איקס ועוד שש, שתי ידיות על הצירים ונקודה אדומה שלא על הישר',
      cue: 'מצא שתי נקודות נכונות ובדוק בהצבה', cueDone: 'שתי הנקודות נבדקו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'pan', text: 'הזז את הנקודות בגרירה, בכפתורים או בחיצים. אחר כך לחץ על בדיקה בהצבה.' }, setup: tableScene
    },
    {
      mode: 'quiz', tA: 'חיתוך עם שני הצירים', sub: 'הישר הוא ' + m('y = −3x + 9') + '. מהן נקודות החיתוך שלו עם ציר איקס ועם ציר וואי?',
      tip: 'בציר איקס הגובה הוא אפס. בציר וואי הערך של איקס הוא אפס.', btn: 'המשך ←',
      win: 'נכון. הצבה של אפס נותנת את שתי הנקודות.', wrongSay: 'בדוק איזה ציר שייך לכל נקודה, ואז את הסימנים.',
      opts: [
        { t: m('(3, 0), (0, 9)'), c: true, f: 'נכון: ' + m('−3x + 9 = 0') + ' נותן ' + m('x = 3') + ', ו־' + m('x = 0') + ' נותן ' + m('y = 9') + '.' },
        { t: m('(9, 0), (0, 3)'), f: 'החלפת בין הצירים. בציר איקס הגובה הוא ' + m('0') + ', והמספר שמתאפס שם הוא ' + m('x = 3') + ', לא ' + m('9') + '.' },
        { t: m('(−3, 0), (0, 9)'), f: 'שגיאת סימן. בדוק בהצבה: ' + m('−3 · (−3) + 9 = 18') + ' ולא ' + m('0') + '.' },
        { t: m('(3, 0), (0, −9)'), f: 'הסימן של החיתוך האנכי התהפך. ב־' + m('x = 0') + ' מקבלים ' + m('y = 9') + ', חיובי.' }
      ],
      hints: ['הצב ' + m('y = 0') + ' כדי למצוא את החיתוך עם ציר איקס.', m('−3x + 9 = 0') + ' נותן ' + m('3x = 9') + '. חלק במקדם של ' + m('x') + '.']
    },
    {
      mode: 'scene', tA: 'מעל ומתחת לציר', sub: 'הישר ' + m('y = 3x − 6') + '. הזז את נקודת הבדיקה בגרירה, בכפתורים או בחיצים, ואז צבע את הצד החיובי.',
      tip: 'חיובי פירושו מעל ציר איקס. בדוק נקודה משני צידי החיתוך לפני שצובעים.',
      aspect: [W, H], alt: 'רשת עם ישר עולה שחותך את ציר איקס בשתיים, נקודת בדיקה על הציר וקטע אנכי עד הישר',
      cue: 'בדוק נקודה וצבע את הצד החיובי', cueDone: 'הצד החיובי נצבע. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'pan', text: 'הזז את נקודת הבדיקה בגרירה, בכפתורים או בחיצים, ואז צבע צד אחד.' }, setup: signScene
    },
    {
      mode: 'quiz', tA: 'מתי הישר חיובי?', sub: 'עבור הישר ' + m('y = 3x − 6') + ': מתי ' + m('y > 0') + '?', tip: 'החיתוך עם ציר איקס הוא ' + m('x = 2') + '. הישר עולה.', btn: 'המשך ←',
      win: 'נכון. הישר עולה, ולכן מימין לחיתוך הוא מעל הציר.', wrongSay: 'בדוק נקודה בצד שבחרת: האם y שם באמת גדול מאפס?',
      opts: [
        { t: m('x > 2'), c: true, f: m('3x − 6 > 0') + ' נותן ' + m('x > 2') + '. בדיקה: ' + m('x = 3') + ' נותן ' + m('y = 3') + '.' },
        { t: m('x < 2'), f: 'כיוון הפוך: הישר עולה. בדיקה: ' + m('x = 0') + ' נותן ' + m('y = −6') + ', שלילי.' },
        { t: m('x > −6'), f: 'השתמשת ב־' + m('b = −6') + ' במקום בחיתוך עם ציר איקס. בדיקה: ' + m('x = 0') + ' עומד בתנאי, אבל ' + m('y = −6') + '.' },
        { t: m('x > −2'), f: 'שגיאת סימן בפתרון. ' + m('3x − 6 > 0') + ' נותן ' + m('3x > 6') + ', לא ' + m('3x > −6') + '.' }
      ],
      hints: ['חיובי פירושו מעל ציר איקס. איפה הישר חותך אותו?', m('3x − 6 = 0') + ' נותן ' + m('x = 2') + '. בדוק את ' + m('x = 3') + '.']
    },
    {
      mode: 'scene', tA: 'משולש הצירים', sub: 'הישר ' + m('y = −2x + 8') + ' יוצר עם הצירים משולש. הזז את החיתוכים, חשב את השטח בכפתורים וקבע בבדיקה.',
      tip: 'המלבן המקווקו מתחלק לשני משולשים שווים. השטח של המשולש הוא חצי ממכפלת הצלעות.',
      aspect: [W, H], alt: 'רשת עם ישר יורד, שתי ידיות על הצירים, משולש ירוק ומלבן מקווקו שמתחתיו',
      cue: 'מצא את החיתוכים וחשב את השטח', cueDone: 'השטח נכון. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'pan', text: 'הזז את החיתוכים בגרירה, בכפתורים או בחיצים, והזן את השטח.' }, setup: areaScene
    },
    {
      mode: 'quiz', tA: 'מהו שטח המשולש?', sub: 'הישר ' + m('y = −2x + 8') + ' וצירי הקואורדינטות יוצרים משולש. מהו שטחו?',
      tip: 'חישוב: חיתוכים ' + m('(4, 0)') + ' ו־' + m('(0, 8)') + ', אחר כך מכפלה וחצי.', btn: 'המשך ←',
      win: 'נכון. מכפלת הצלעות חלקי שתיים.', wrongSay: 'מצא את אורכי הצלעות מהחיתוכים, ואל תשכח את החצי.',
      opts: [
        { t: m('16'), c: true, f: 'נכון: ' + m('4 · 8 ÷ 2 = 16') + '.' },
        { t: m('32'), f: 'שכחת את החצי. ' + m('4 · 8 = 32') + ' הוא שטח המלבן הכפול, והמשולש הוא חצי ממנו.' },
        { t: m('12'), f: 'חיברת ' + m('4 + 8') + ' במקום לכפול. שטח הוא מכפלה של שני האורכים.' },
        { t: m('8'), f: 'לקחת רק את ' + m('b = 8') + '. הצלע האחרת ' + m('4') + ' נשכחה.' }
      ],
      hints: ['מצא את שני החיתוכים: הצב ' + m('y = 0') + ' ו־' + m('x = 0') + '.', 'הצלעות ' + m('4') + ' ו־' + m('8') + '. שטח משולש ישר זווית הוא מכפלה חלקי שתיים.']
    },
    {
      mode: 'scene', tA: 'מעלית בהקשר', sub: 'גובה המעלית: ' + m('h = 12 − 3t') + '. התאם כל נקודת חיתוך למשמעותה. הזז את הזמן בגרירה, בכפתורים או בחיצים.',
      tip: m('t') + ' הוא הזמן בשניות ו־' + m('h') + ' הגובה מעל הקרקע. כל המידע כתוב גם בטבלה, ואין צורך באנימציה.',
      aspect: [W, H], alt: 'גרף של גובה מעלית לפי הזמן: ישר יורד מגובה שתים עשרה עד הקרקע אחרי ארבע שניות',
      cue: 'התאם כל חיתוך למשמעותו', cueDone: 'שתי ההתאמות נכונות. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'pan', text: 'בחר לכל נקודה את המשמעות שלה, בלחיצה או במקלדת.' }, setup: liftScene
    },
    {
      mode: 'quiz', tA: 'משמעות נקודות החיתוך', sub: 'במעלית ' + m('h = 12 − 3t') + ' הנקודות הן ' + m('(0, 12)') + ' ו־' + m('(4, 0)') + '. מה נכון?',
      tip: 'הנקודה הראשונה היא ' + m('t = 0') + ' והשנייה היא ' + m('h = 0') + '.', btn: 'לסיכום ←',
      win: 'נכון. חיתוך אנכי הוא ההתחלה, וחיתוך אופקי הוא רגע ההגעה לקרקע.', wrongSay: 'בדוק מה הזמן ומה הגובה בכל נקודה.',
      opts: [
        { t: m('(0, 12)') + ' הוא הגובה בתחילה, ' + m('(4, 0)') + ' הוא רגע ההגעה לקרקע', c: true, f: 'נכון: ב־' + m('t = 0') + ' הגובה ' + m('12') + ', וב־' + m('t = 4') + ' הגובה ' + m('0') + '.' },
        { t: m('(12, 0)') + ' הוא הגובה בתחילה', f: 'החלפת משמעות הצירים. בנקודה ' + m('(12, 0)') + ' הזמן הוא ' + m('12') + ' והגובה ' + m('0') + ', וזו לא ההתחלה.' },
        { t: m('(0, 4)') + ' הוא הגובה בתחילה', f: m('(0, 4)') + ' לא על הישר: ' + m('12 − 3 · 0 = 12') + ' ולא ' + m('4') + '. ' + m('4') + ' הוא הזמן שבו מגיעים לקרקע.' },
        { t: 'אחרי ' + m('12') + ' שניות המעלית מגיעה לקרקע', f: 'המעלית מגיעה לקרקע אחרי ' + m('4') + ' שניות: ' + m('12 − 3 · 4 = 0') + '. ב־' + m('12') + ' שניות היא כבר מתחת לקרקע.' }
      ],
      hints: ['בנקודה ' + m('(a, b)') + ' הראשון הוא הזמן והשני הגובה.', m('t = 0') + ' נותן ' + m('h = 12') + '. ' + m('h = 0') + ' נותן ' + m('t = 4') + '.']
    },
    {
      mode: 'finish', tA: 'סיימת: משולש הצירים', sub: 'חיתוך עם שני הצירים, חיוביות, שטח ופירוש בהקשר.',
      tip: 'כל הכבוד. כשמחפשים חיתוך עם ציר איקס מציבים אפס ב־y, וכשמחפשים חיתוך עם ציר וואי מציבים אפס ב־x.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻', finalLead: 'שני הכללים שגילית:',
      formula: m('y = 0 → (a, 0)') + ' · ' + m('x = 0 → (0, b)') + ' · ' + m('S = |a| · |b| ÷ 2')
    }
  ];

  window.NoamGame.boot({
    slug: 'axis-intercepts-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חיתוך עם שני הצירים', math: 'y = 0, x = 0' },
      { step: 4, name: 'חיוביות הישר', math: 'x > 2' },
      { step: 6, name: 'שטח משולש הצירים', math: 'S = 16' },
      { step: 8, name: 'פירוש נקודות החיתוך בהקשר', math: '(0, 12), (4, 0)' }
    ],
    bonus: {
      label: 'מה כתבה נועה?', closeLabel: 'סגור את התרגיל',
      hint: 'קרא טענה על ישרים וחפש דוגמה נגדית.', setup: bonusSetup
    }
  });
}());
