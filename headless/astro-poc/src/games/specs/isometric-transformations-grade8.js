/** כיתה ח׳, נושא 68: טרנספורמציות איזומטריות וצורות חופפות — הזזה, שיקוף וסיבוב עם כללי שיעורים. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 360, SC = 22, OX = 201;
  var ORANGE = '#b45309', GOOD = '#166534', MUTED = '#475569', PURPLE = '#7e22ce';
  var NAMES = ['A', 'B', 'C'];
  var TRI = [[2, 1], [5, 1], [2, 5]];
  function clamp(n, low, high) { return Math.max(low, Math.min(high, n)); }
  function fmt(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }
  function signed(n) { return n < 0 ? '− ' + Math.abs(n) : '+ ' + n; }
  function attrs(el, values) {
    Object.keys(values).forEach(function (key) { el.setAttribute(key, String(values[key])); });
  }
  function xy(p, oy) { return [OX + p[0] * SC, oy - p[1] * SC]; }
  function pts(poly, oy) {
    return poly.map(function (p) { var q = xy(p, oy); return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ');
  }
  function text(x, y, value, colour, size, anchor) {
    return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" direction="ltr" text-anchor="' + (anchor || 'middle')
      + '" font-family="Heebo, sans-serif" font-weight="800" font-size="' + (size || 13) + '" fill="' + (colour || PAL.ink)
      + '" stroke="#fff" stroke-width="3" paint-order="stroke">' + value + '</text>';
  }
  function poly(id, shape, oy, fill, stroke, dashed) {
    return '<polygon id="' + id + '" points="' + pts(shape, oy) + '" fill="' + fill + '" fill-opacity=".30" stroke="' + stroke
      + '" stroke-width="3" stroke-linejoin="round"' + (dashed ? ' stroke-dasharray="7 5"' : '') + '/>';
  }
  function shift(shape, dx, dy) { return shape.map(function (p) { return [p[0] + dx, p[1] + dy]; }); }
  function reflectX(shape) { return shape.map(function (p) { return [p[0], -p[1]]; }); }
  function reflectY(shape) { return shape.map(function (p) { return [-p[0], p[1]]; }); }
  function rot90(shape, k) {
    var out = shape;
    for (var i = 0; i < k; i++) out = out.map(function (p) { return [-p[1], p[0]]; });
    return out.map(function (p) { return [p[0] === 0 ? 0 : p[0], p[1] === 0 ? 0 : p[1]]; });
  }
  function centroid(shape) {
    var c = [0, 0];
    shape.forEach(function (p) { c[0] += p[0] / shape.length; c[1] += p[1] / shape.length; });
    return c;
  }
  function same(a, b) {
    return a.every(function (p, i) { return p[0] === b[i][0] && p[1] === b[i][1]; });
  }
  function labels(shape, names, oy, colour, prime) {
    var c = centroid(shape);
    return shape.map(function (p, i) {
      var v = xy(p, oy), dx = p[0] - c[0], dy = p[1] - c[1], len = Math.hypot(dx, dy) || 1;
      var label = names[i] + (prime || '') + '(' + fmt(p[0]) + ', ' + fmt(p[1]) + ')';
      return text(v[0] + 22 * dx / len, v[1] - 12 * dy / len + 4, label, colour, 11.5);
    }).join('');
  }
  function grid(oy, top, bottom) {
    var html = '';
    for (var k = -9; k <= 9; k++) {
      var x = OX + k * SC, y = oy - k * SC;
      if (x >= 14 && x <= 388) html += '<line x1="' + x + '" y1="' + top + '" x2="' + x + '" y2="' + bottom + '" stroke="' + PAL.line + '" stroke-opacity=".45"/>';
      if (y >= top && y <= bottom) html += '<line x1="14" y1="' + y + '" x2="388" y2="' + y + '" stroke="' + PAL.line + '" stroke-opacity=".45"/>';
      if (k !== 0 && k % 2 === 0) {
        if (x >= 24 && x <= 378) html += text(x, oy + 14, fmt(k), MUTED, 10);
        if (y >= top + 6 && y <= bottom - 4) html += text(OX - 8, y + 4, fmt(k), MUTED, 10, 'end');
      }
    }
    return html + '<path d="M14 ' + oy + 'H388 M' + OX + ' ' + top + 'V' + bottom + '" fill="none" stroke="' + MUTED + '" stroke-width="1.5"/>'
      + text(380, oy - 7, 'x', MUTED, 13) + text(OX + 11, top + 10, 'y', MUTED, 13);
  }
  function css() {
    return '<style>.tfH:focus-visible{outline:none}.tfH:focus-visible .tfDot{stroke:#111827;stroke-width:7}'
      + '.tfCtl button:focus-visible,#sceneRow button:focus-visible,.tfBonus button:focus-visible{outline:3px solid #111827;outline-offset:3px}'
      + '.tfCtl button,.tfBonus button{min-width:44px;min-height:48px;font:inherit;border:2px solid ' + PAL.line + ';border-radius:10px;background:#fff;color:' + PAL.ink + ';padding:7px 10px;cursor:pointer}'
      + '.tfCtl button[aria-pressed="true"]{background:#fef3c7;border-color:' + ORANGE + '}.tfCtl button:disabled{opacity:.55;cursor:default}'
      + '.tfCtl{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.tfRead{font-size:14px;font-weight:700;text-align:center;line-height:1.6;padding:8px;overflow-wrap:anywhere}</style>';
  }
  function handle(id, label, extra) {
    return '<g id="' + id + '" class="tfH" tabindex="0" role="slider" aria-label="' + label + '" ' + (extra || '')
      + ' style="cursor:grab"><circle r="28" fill="transparent"/><circle class="tfDot" r="11" fill="' + ORANGE + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function checkButton(ctx, callback) {
    var button = ctx.button('בדוק את ההתאמה', callback, { id: 'tf-check', target: 'tf-check' });
    button.style.minHeight = '48px'; button.style.minWidth = '180px';
    button.setAttribute('aria-label', 'בדוק אם כל הקודקודים מתאימים ליעד');
    return button;
  }
  function success(ctx, message) {
    ctx.note(message, 'good'); ctx.sfx('correct'); ctx.burst(12); ctx.solved();
  }
  function enterKey(event) { return event.key === 'Enter' || event.key === ' '; }

  // סצנה 1: הזזה. אותו וקטור לכל הקודקודים, ולכן כל האורכים נשמרים.
  function translationScene(ctx) {
    var dx = 0, dy = 0, done = false, off = [0, 0], oy = 215;
    var target = shift(TRI, -4, 2), cx = 3, cy = 7 / 3;
    ctx.draw(css() + grid(oy, 20, 300)
      + poly('tf-source', TRI, oy, '#e2e8f0', MUTED, true)
      + poly('tf-target', target, oy, '#dcfce7', GOOD, true)
      + poly('tf-moving', TRI, oy, '#fef3c7', ORANGE, false)
      + '<g id="tf-labels"></g>'
      + handle('tf-move', 'ידית הזזת המשולש', 'aria-valuemin="-6" aria-valuemax="2" aria-valuenow="0"')
      + text(OX, 338, 'AC = 4 · AB = 3 · BC = 5', PAL.ink, 14));
    var mover = ctx.el('tf-move');
    var box = ctx.extra('<div class="tfRead" id="tf-read" role="status" aria-live="polite"></div>'
      + '<div class="tfCtl" role="group" aria-label="הזזת המשולש ביחידות">'
      + '<button type="button" id="tf-left" aria-label="הזז שמאלה ביחידה">← שמאלה</button>'
      + '<button type="button" id="tf-right" aria-label="הזז ימינה ביחידה">ימינה →</button>'
      + '<button type="button" id="tf-up" aria-label="הזז למעלה ביחידה">↑ למעלה</button>'
      + '<button type="button" id="tf-down" aria-label="הזז למטה ביחידה">↓ למטה</button></div>');
    function render() {
      var cur = shift(TRI, dx, dy), loc = xy([cx + dx, cy + dy], oy), hit = dx === -4 && dy === 2;
      attrs(ctx.el('tf-moving'), { points: pts(cur, oy), stroke: hit ? GOOD : ORANGE });
      ctx.el('tf-labels').innerHTML = labels(cur, NAMES, oy, hit ? GOOD : ORANGE, dx === 0 && dy === 0 ? '' : '′');
      attrs(mover, { transform: 'translate(' + loc[0].toFixed(1) + ' ' + loc[1].toFixed(1) + ')', 'aria-valuenow': dx,
        'aria-valuetext': 'שינוי x ' + fmt(dx) + ', שינוי y ' + fmt(dy) + '. חיצים מזיזים; Enter או רווח בודקים' });
      box.querySelector('#tf-read').textContent = 'הזזה נוכחית: שינוי x ' + fmt(dx) + ', שינוי y ' + fmt(dy)
        + '. היעד: 4 שמאלה ו־2 למעלה. כל האורכים והזוויות נשמרים.';
      ctx.caption(m('(x, y) → (x ' + signed(dx) + ', y ' + signed(dy) + ')'));
    }
    function set(x, y) { if (done) return; dx = clamp(Math.round(x), -6, 2); dy = clamp(Math.round(y), -2, 4); render(); }
    function check() {
      if (done) return;
      if (dx !== -4 || dy !== 2) {
        ctx.note('עדיין לא: ההזזה הנוכחית היא ' + m('(' + fmt(dx) + ', ' + fmt(dy) + ')') + '. ספור יחידות עד המתאר הירוק, כל קודקוד זז אותו דבר.', '');
        ctx.sfx('error'); return;
      }
      done = true;
      success(ctx, 'כל שלושת הקודקודים התאימו: ' + m('A′(−2, 3), B′(1, 3), C′(−2, 7)') + '. ואז ' + m('B′C′ = √(3² + 4²) = 5') + ', בדיוק כמו במקור.');
    }
    [['tf-left', -1, 0], ['tf-right', 1, 0], ['tf-up', 0, 1], ['tf-down', 0, -1]].forEach(function (c) {
      box.querySelector('#' + c[0]).addEventListener('click', function () { set(dx + c[1], dy + c[2]); });
    });
    mover.addEventListener('keydown', function (event) {
      var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
      if (d) { event.preventDefault(); set(dx + d[0], dy + d[1]); }
      else if (enterKey(event)) { event.preventDefault(); check(); }
    });
    ctx.drag(mover, {
      start: function (x, y) { var c = xy([cx + dx, cy + dy], oy); off = [c[0] - x, c[1] - y]; },
      move: function (x, y) { set((x + off[0] - OX) / SC - cx, (oy - y - off[1]) / SC - cy); },
      end: check
    });
    checkButton(ctx, check); ctx.register('translation', mover); render();
    ctx.note('המתאר הירוק הוא היעד. גרור את הידית הכתומה, לחץ על כפתורי הכיוון, או התמקד בידית עם Tab והשתמש בחיצים. Enter, רווח או כפתור הבדיקה מאשרים.');
  }

  // סצנה 2: שיקוף בצירים. מתהפך סימן אחד בלבד.
  function reflectionScene(ctx) {
    var mode = 'y', done = false, oy = 160, target = reflectX(TRI);
    function imageOf(md) { return md === 'x' ? reflectX(TRI) : reflectY(TRI); }
    ctx.draw(css() + grid(oy, 20, 300)
      + poly('tf-source', TRI, oy, '#e2e8f0', MUTED, true)
      + poly('tf-target', target, oy, '#dcfce7', GOOD, true)
      + '<line id="tf-axis" x1="' + OX + '" y1="20" x2="' + OX + '" y2="300" stroke="' + PURPLE + '" stroke-width="4" stroke-opacity=".7"/>'
      + poly('tf-moving', imageOf('y'), oy, '#fef3c7', ORANGE, false)
      + '<g id="tf-labels"></g><g id="tf-src-labels">' + labels(TRI, NAMES, oy, MUTED, '') + '</g>'
      + handle('tf-mirror', 'ידית בחירת ציר השיקוף', 'aria-valuemin="0" aria-valuemax="1" aria-valuenow="1"')
      + text(OX, 338, 'AB = 3 · ∠A = 90°', PAL.ink, 14));
    var hnd = ctx.el('tf-mirror');
    var box = ctx.extra('<div class="tfRead" id="tf-read" role="status" aria-live="polite"></div>'
      + '<div class="tfCtl" role="group" aria-label="בחירת ציר השיקוף">'
      + '<button type="button" id="tf-ax" aria-pressed="false" aria-label="שיקוף בציר x">שיקוף בציר x</button>'
      + '<button type="button" id="tf-ay" aria-pressed="true" aria-label="שיקוף בציר y">שיקוף בציר y</button></div>');
    function render() {
      var cur = imageOf(mode), isX = mode === 'x', hit = isX;
      attrs(ctx.el('tf-moving'), { points: pts(cur, oy), stroke: hit ? GOOD : ORANGE });
      attrs(ctx.el('tf-axis'), isX ? { x1: 14, y1: oy, x2: 388, y2: oy } : { x1: OX, y1: 20, x2: OX, y2: 300 });
      ctx.el('tf-labels').innerHTML = labels(cur, NAMES, oy, hit ? GOOD : ORANGE, '′');
      var loc = isX ? xy([7.5, 0], oy) : xy([0, 5.5], oy);
      attrs(hnd, { transform: 'translate(' + loc[0] + ' ' + loc[1] + ')', 'aria-valuenow': isX ? 0 : 1,
        'aria-valuetext': 'שיקוף בציר ' + (isX ? 'x' : 'y') + '. חיצים מחליפים ציר; Enter או רווח בודקים' });
      box.querySelector('#tf-ax').setAttribute('aria-pressed', isX ? 'true' : 'false');
      box.querySelector('#tf-ay').setAttribute('aria-pressed', isX ? 'false' : 'true');
      box.querySelector('#tf-read').textContent = 'ציר השיקוף: ' + (isX ? 'x' : 'y') + '. הכלל: ' + (isX ? '(x, y) ← (x, −y)' : '(x, y) ← (−x, y)')
        + '. AB נשאר 3 והזווית ב־A נשארת ישרה, גם כשהצורה הפוכה.';
      ctx.caption(m(isX ? '(x, y) → (x, −y)' : '(x, y) → (−x, y)'));
    }
    function set(md, quiet) { if (done) return; mode = md; render(); if (quiet) { if (mode === 'x') check(true); } }
    function check(quiet) {
      if (done) return;
      if (mode !== 'x') {
        if (!quiet) { ctx.note('זה שיקוף בציר y: מתהפך רק ' + m('x') + ', והתמונה ' + m('A′(−2, 1)') + ' רחוקה מהיעד. היעד הירוק נמצא מתחת לציר x.'); ctx.sfx('error'); }
        return;
      }
      done = true;
      success(ctx, 'שיקוף בציר x הופך את סימן y: ' + m('A′(2, −1), B′(5, −1), C′(2, −5)') + '. ' + m('A′B′ = 3') + ' ו־' + m('∠A′ = 90°') + ' נשמרו.');
    }
    box.querySelector('#tf-ax').addEventListener('click', function () { set('x'); });
    box.querySelector('#tf-ay').addEventListener('click', function () { set('y'); });
    hnd.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') { event.preventDefault(); set('x'); }
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') { event.preventDefault(); set('y'); }
      else if (enterKey(event)) { event.preventDefault(); check(); }
    });
    ctx.drag(hnd, {
      move: function (x, y) { set(Math.abs(x - OX) < Math.abs(oy - y) ? 'y' : 'x'); },
      end: function () { check(true); }
    });
    checkButton(ctx, function () { check(); }); ctx.register('reflection', hnd); render();
    ctx.note('בחר את ציר השיקוף בכפתורים, בגרירת הידית הכתומה לאחד הצירים, או בחיצים כשהידית בפוקוס. היעד הירוק הוא התמונה הנכונה. אחרי הבחירה לחץ Enter, רווח או בדוק.');
  }

  // סצנה 3: סיבוב סביב הראשית בכפולות של 90 מעלות.
  function rotationScene(ctx) {
    var k = 0, done = false, oy = 190, seg = [[3, 2], [3, 6]], names = ['P', 'Q'], R = 150;
    var target = rot90(seg, 1);
    function line(id, s, colour, dashed) {
      var a = xy(s[0], oy), b = xy(s[1], oy);
      return '<line id="' + id + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + colour + '" stroke-width="5" stroke-linecap="round"' + (dashed ? ' stroke-dasharray="7 6"' : '') + '/>';
    }
    ctx.draw(css() + grid(oy, 20, 340)
      + '<circle cx="' + OX + '" cy="' + oy + '" r="' + R + '" fill="none" stroke="' + PAL.line + '" stroke-dasharray="4 5"/>'
      + line('tf-source', seg, MUTED, true) + line('tf-target', target, GOOD, true) + line('tf-moving', seg, ORANGE, false)
      + '<g id="tf-labels"></g><circle cx="' + OX + '" cy="' + oy + '" r="5" fill="' + PAL.ink + '"/>' + text(OX - 10, oy + 18, 'O', PAL.ink, 13)
      + handle('tf-rotate', 'ידית הסיבוב', 'aria-valuemin="0" aria-valuemax="270" aria-valuenow="0"')
      + text(OX, 354, 'PQ = 4', PAL.ink, 13));
    var hnd = ctx.el('tf-rotate');
    var box = ctx.extra('<div class="tfRead" id="tf-read" role="status" aria-live="polite"></div>'
      + '<div class="tfCtl" role="group" aria-label="סיבוב סביב הראשית">'
      + '<button type="button" id="tf-ccw" aria-label="סובב 90 מעלות נגד כיוון השעון">↺ נגד השעון</button>'
      + '<button type="button" id="tf-cw" aria-label="סובב 90 מעלות עם כיוון השעון">↻ עם השעון</button></div>');
    function render() {
      var cur = rot90(seg, k), a = xy(cur[0], oy), b = xy(cur[1], oy), rad = k * Math.PI / 2, hit = k === 1;
      attrs(ctx.el('tf-moving'), { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: hit ? GOOD : ORANGE });
      ctx.el('tf-labels').innerHTML = cur.map(function (p, i) {
        var v = xy(p, oy);
        return text(v[0] + (p[0] < 0 ? -8 : 8), v[1] - 9, names[i] + (k ? '′' : '') + '(' + fmt(p[0]) + ', ' + fmt(p[1]) + ')', hit ? GOOD : ORANGE, 11.5, p[0] < 0 ? 'end' : 'start');
      }).join('');
      attrs(hnd, { transform: 'translate(' + (OX + R * Math.cos(rad)).toFixed(1) + ' ' + (oy - R * Math.sin(rad)).toFixed(1) + ')',
        'aria-valuenow': k * 90, 'aria-valuetext': (k * 90) + ' מעלות נגד כיוון השעון סביב הראשית. חיצים מסובבים; Enter או רווח בודקים' });
      box.querySelector('#tf-read').textContent = 'סיבוב נוכחי: ' + (k * 90) + ' מעלות נגד השעון. היעד: 90 מעלות נגד השעון. PQ נשאר באורך 4.';
      ctx.caption(m('θ = ' + (k * 90) + '° · PQ = 4'));
    }
    function set(n) { if (done) return; k = ((n % 4) + 4) % 4; render(); }
    function check() {
      if (done) return;
      if (k !== 1) { ctx.note('היעד הוא רבע סיבוב אחד נגד כיוון השעון סביב ' + m('O') + '. עכשיו הסיבוב הוא ' + m((k * 90) + '°') + '.'); ctx.sfx('error'); return; }
      done = true;
      success(ctx, 'התאמת: ' + m('P′(−2, 3), Q′(−6, 3)') + ', לפי הכלל ' + m('(x, y) → (−y, x)') + '. האורך ' + m('4') + ' נשמר; הקטע האנכי נעשה אופקי.');
    }
    box.querySelector('#tf-ccw').addEventListener('click', function () { set(k + 1); });
    box.querySelector('#tf-cw').addEventListener('click', function () { set(k - 1); });
    hnd.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') { event.preventDefault(); set(k + 1); }
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') { event.preventDefault(); set(k - 1); }
      else if (enterKey(event)) { event.preventDefault(); check(); }
    });
    ctx.drag(hnd, { move: function (x, y) { set(Math.round(Math.atan2(oy - y, x - OX) / (Math.PI / 2))); }, end: check });
    checkButton(ctx, check); ctx.register('rotation', hnd); render();
    ctx.note('גרור את הידית הכתומה על המסילה העגולה, או לחץ על כפתורי הסיבוב. בידית: חץ ימינה או למעלה מסובב נגד השעון, שמאלה או למטה עם השעון. Enter, רווח או בדוק מאשרים.');
  }

  // סצנה 4: הרכבה. שיקוף בציר x והזזה אופקית; כאן שני הסדרים נותנים אותה תמונה.
  function compositionScene(ctx) {
    var seq = [], done = false, oy = 160, target = shift(reflectX(TRI), 3, 0);
    function current() {
      var s = TRI;
      seq.forEach(function (op) { s = op === 'r' ? reflectX(s) : shift(s, 3, 0); });
      return s;
    }
    ctx.draw(css() + grid(oy, 20, 300)
      + poly('tf-source', TRI, oy, '#e2e8f0', MUTED, true)
      + poly('tf-target', target, oy, '#dcfce7', GOOD, true)
      + poly('tf-moving', TRI, oy, '#fef3c7', ORANGE, false)
      + '<g id="tf-labels"></g>' + text(OX, 338, 'AB = 3 · AC = 4 · BC = 5', PAL.ink, 14));
    var box = ctx.extra('<div class="tfRead" id="tf-read" role="status" aria-live="polite"></div>'
      + '<div class="tfCtl" role="group" aria-label="בחירת סדר הפעולות">'
      + '<button type="button" id="tf-op-r" aria-label="הוסף פעולה: שיקוף בציר x">שיקוף בציר x</button>'
      + '<button type="button" id="tf-op-t" aria-label="הוסף פעולה: הזזה 3 ימינה">הזזה 3 ימינה</button>'
      + '<button type="button" id="tf-reset" aria-label="אפס את סדר הפעולות">אפס</button></div>');
    function render() {
      var cur = current(), hit = seq.length === 2;
      attrs(ctx.el('tf-moving'), { points: pts(cur, oy), stroke: hit ? GOOD : ORANGE });
      ctx.el('tf-labels').innerHTML = labels(cur, NAMES, oy, hit ? GOOD : ORANGE, seq.length ? (seq.length === 2 ? '″' : '′') : '');
      box.querySelector('#tf-op-r').disabled = done || seq.indexOf('r') >= 0;
      box.querySelector('#tf-op-t').disabled = done || seq.indexOf('t') >= 0;
      box.querySelector('#tf-reset').disabled = done;
      var names = seq.map(function (op) { return op === 'r' ? 'שיקוף בציר x' : 'הזזה 3 ימינה'; });
      box.querySelector('#tf-read').textContent = 'הסדר שבחרת: ' + (names.length ? names.join(', ואחר כך ') : 'עדיין לא נבחרו פעולות')
        + '. היעד דורש את שתי הפעולות.';
      ctx.caption(m(seq.length === 2 ? '(x, y) → (x + 3, −y)' : '(x, y)'));
    }
    function add(op) { if (done || seq.indexOf(op) >= 0) return; seq.push(op); render(); }
    function check() {
      if (done) return;
      if (seq.length < 2) { ctx.note('עדיין חסרה פעולה. בחר גם שיקוף בציר x וגם הזזה 3 ימינה, בסדר שנוח לך, ואז בדוק.'); ctx.sfx('error'); return; }
      if (!same(current(), target)) { ctx.note('הצורה אינה על היעד. אפס ונסה שוב.'); ctx.sfx('error'); return; }
      done = true; render();
      success(ctx, 'הצורה הסופית על היעד: ' + m('(2, 1) → (2, −1) → (5, −1)') + '. ' + m('A″B″ = 3') + ' ו־' + m('∠A″ = 90°') + ': הצורה חופפת למקור. כאן שני הסדרים נותנים אותה תמונה, כי ההזזה אופקית והשיקוף בציר x.');
    }
    box.querySelector('#tf-op-r').addEventListener('click', function () { add('r'); });
    box.querySelector('#tf-op-t').addEventListener('click', function () { add('t'); });
    box.querySelector('#tf-reset').addEventListener('click', function () { if (!done) { seq = []; render(); } });
    checkButton(ctx, check); ctx.register('composition', box.querySelector('#tf-op-r')); render();
    ctx.note('בחר את שתי הפעולות בכפתורים (Tab כדי לעבור, Enter או רווח כדי ללחוץ), ואז לחץ בדוק. אין כאן גרירה: כל הפעולה בכפתורים ובמקלדת.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'מפעל ההעתקות עם אליהו',
      sub: 'הזזה, שיקוף וסיבוב: הצורה זזה, התהפכה או הסתובבה, אבל היא נשארת אותה צורה.',
      tip: 'שלום, אני אליהו. הצורה זזה, התהפכה או הסתובבה, אבל היא נשארת אותה צורה. נעקוב אחרי קודקודים על מערכת צירים.',
      emoji: '🔁', eq: m('△ABC ≅ △A′B′C′'),
      note: 'נתחיל במשולש ' + m('A(2, 1), B(5, 1), C(2, 5)') + '. הניצבים ' + m('AB = 3') + ' ו־' + m('AC = 4') + ', והיתר ' + m('BC = 5') + '. הזזה, שיקוף וסיבוב שומרים אורכים וזוויות, ולכן התמונה חופפת למקור.',
      cue: 'ארבע סצנות וארבע שאלות', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'הזזה: אותו וקטור לכל קודקוד',
      sub: 'הזז את המשולש 4 יחידות שמאלה ו־2 למעלה, בגרירה, בכפתורי הכיוון או במקלדת: חיצים מזיזים, Enter או רווח בודקים.',
      tip: 'בהזזה מוסיפים אותו מספר לכל שיעורי x ואותו מספר לכל שיעורי y. שום אורך אינו משתנה.',
      aspect: [W, H], alt: 'משולש ABC ישר זווית על רשת צירים, מתאר ירוק ביעד, וידית כתומה להזזת המשולש כולו.',
      cue: 'התאם את המשולש ליעד ובדוק', cueDone: 'ההזזה הותאמה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'translation', text: 'הזז 4 שמאלה ו־2 למעלה: בגרירה, בכפתורים או בחיצים, ואז בדוק.' }, setup: translationScene
    },
    {
      mode: 'quiz', tA: 'סיבוב של 180 מעלות',
      sub: 'לאן עוברת הנקודה ' + m('(−2, 6)') + ' בסיבוב ' + m('180°') + ' סביב הראשית?',
      tip: 'בסיבוב של 180 מעלות סביב הראשית שני השיעורים מחליפים סימן.', btn: 'המשך ←',
      win: 'נכון. בסיבוב 180 מעלות מתהפכים שני הסימנים.', wrongSay: 'בדוק כמה סימנים מתהפכים: בסיבוב חצי סיבוב סביב הראשית, האם אחד או שניים?',
      opts: [
        { t: m('(2, −6)'), c: true, f: 'נכון: ' + m('(x, y) → (−x, −y)') + ', ולכן ' + m('(−2, 6) → (2, −6)') + '. המרחק מהראשית נשמר.' },
        { t: m('(2, 6)'), f: 'זה שיקוף בציר y: מתהפך רק ' + m('x') + '. בסיבוב 180 מעלות מתהפכים שני השיעורים. מה כן נשמר: המרחק מהראשית.' },
        { t: m('(−2, −6)'), f: 'זה שיקוף בציר x: מתהפך רק ' + m('y') + '. בסיבוב 180 מעלות מתהפכים שני השיעורים. מה כן נשמר: המרחק מהראשית.' },
        { t: m('(6, 2)'), f: 'החלפת מקומות בלי כלל סימנים אינה סיבוב 180 מעלות. הנקודה צריכה להיות בצד הנגדי של הראשית, ברביע הרביעי.' }
      ],
      hints: ['חצי סיבוב מביא את הנקודה לצד הנגדי של הראשית.', 'הפוך את הסימן של ' + m('x') + ' וגם את הסימן של ' + m('y') + ': ' + m('(−2, 6)') + '.']
    },
    {
      mode: 'scene', tA: 'שיקוף: מתהפך סימן אחד',
      sub: 'בחר את ציר השיקוף שמעביר את המשולש ליעד הירוק. כפתורים, גרירת הידית או חיצים; Enter או רווח בודקים.',
      tip: 'שיקוף בציר x הופך את סימן y; שיקוף בציר y הופך את סימן x. הצורה נראית הפוכה, אבל האורכים והזוויות נשמרים.',
      aspect: [W, H], alt: 'משולש ABC, ציר שיקוף סגול שאפשר להחליף בין ציר x לציר y, ומתאר ירוק מתחת לציר x.',
      cue: 'בחר ציר ובדוק', cueDone: 'מצאת את הציר. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'reflection', text: 'היעד הירוק נמצא מתחת לציר x. בחר את הציר הנכון ובדוק.' }, setup: reflectionScene
    },
    {
      mode: 'quiz', tA: 'אורך אחרי הזזה',
      sub: 'משולש ישר זווית ' + m('(10, 1), (18, 1), (10, 16)') + ' מוזז 4 שמאלה ו־2 למעלה, אל ' + m('(6, 3), (14, 3), (6, 18)') + '. מה אורך היתר?',
      tip: 'הזזה שומרת אורך. אפשר לחשב את היתר בפיתגורס על הניצבים, אבל שימו לב לשורש.', btn: 'המשך ←',
      win: 'נכון. הניצבים 8 ו־15, והיתר 17, גם לפני וגם אחרי ההזזה.', wrongSay: 'בפיתגורס מחברים ריבועים ואז לוקחים שורש. בדוק איזה מהשלבים חסר.',
      opts: [
        { t: m('17'), c: true, f: 'נכון: ' + m('8² + 15² = 64 + 225 = 289') + ' ו־' + m('√289 = 17') + '. הזזה שומרת אורך.' },
        { t: m('23'), f: 'חיברת את הניצבים: ' + m('8 + 15 = 23') + '. היתר הוא שורש סכום הריבועים. מה כן נשמר: האורכים בהזזה.' },
        { t: m('289'), f: 'זה סכום ריבועי הניצבים בלי שורש. חסר ' + m('√289 = 17') + '. מה כן נשמר: האורכים בהזזה.' },
        { t: m('15'), f: 'זה אורך אחד הניצבים, לא היתר. היתר הוא הצלע שמול הזווית הישרה והוא ארוך מכל ניצב.' }
      ],
      hints: ['הניצבים הם ' + m('18 − 10 = 8') + ' ו־' + m('16 − 1 = 15') + '.', 'יתר: ' + m('√(8² + 15²)') + '.']
    },
    {
      mode: 'scene', tA: 'סיבוב: רבע סיבוב סביב הראשית',
      sub: 'סובב את הקטע PQ ברבע סיבוב נגד כיוון השעון סביב O. גרירה על המסילה, כפתורי ↺ ↻ או חיצים; Enter או רווח בודקים.',
      tip: 'הראשית נשארת במקום. רבע סיבוב נגד השעון מעביר את (x, y) אל (−y, x), והאורך נשמר.',
      aspect: [W, H], alt: 'קטע אנכי PQ מהנקודה P(3, 2) אל Q(3, 6), מסילה עגולה סביב הראשית וידית סיבוב. המתאר הירוק הוא הקטע אחרי רבע סיבוב נגד השעון.',
      cue: 'סובב ובדוק', cueDone: 'הסיבוב הותאם. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'rotation', text: 'כפתור נגד השעון, חץ ימינה או גרירה לרבע סיבוב נגד השעון מעבירים את הקטע ליעד.' }, setup: rotationScene
    },
    {
      mode: 'quiz', tA: 'סיבוב 90 מעלות נגד השעון',
      sub: 'הנקודה ' + m('Q(7, 8)') + ' מסתובבת ' + m('90°') + ' נגד כיוון השעון סביב הראשית, לפי ' + m('(x, y) → (−y, x)') + '. איפה ' + m('Q′') + '?',
      tip: 'הצב בכלל: x הוא 7 ו־y הוא 8. השיעור החדש הראשון הוא מינוס y.', btn: 'המשך ←',
      win: 'נכון. הצבת בכלל וקיבלת את התמונה ברביע השני.', wrongSay: 'הצב בזהירות בכלל, ובדוק באיזה רביע התמונה צריכה להיות.',
      opts: [
        { t: m('(−8, 7)'), c: true, f: 'נכון: ' + m('(x, y) = (7, 8)') + ' ולכן ' + m('(−y, x) = (−8, 7)') + '. המרחק מהראשית נשמר.' },
        { t: m('(8, −7)'), f: 'זה סיבוב עם כיוון השעון. כאן הסיבוב נגד השעון. מה כן נשמר: המרחק מהראשית.' },
        { t: m('(−7, −8)'), f: 'זה סיבוב 180 מעלות: שני הסימנים התהפכו. כאן רק רבע סיבוב. מה כן נשמר: המרחק מהראשית.' },
        { t: m('(7, −8)'), f: 'זה שיקוף בציר x ולא סיבוב. בסיבוב השיעורים מתחלפים ואחד מהם משנה סימן.' }
      ],
      hints: ['נגד השעון מהרביע הראשון מגיעים לרביע השני.', 'השיעור החדש x הוא ' + m('−8') + ' והחדש y הוא ' + m('7') + '.']
    },
    {
      mode: 'scene', tA: 'הרכבה: שיקוף ואז הזזה',
      sub: 'הרכב שיקוף בציר x והזזה 3 ימינה כדי להגיע ליעד. כפתורים ומקלדת: Tab עובר בין הכפתורים, Enter או רווח לוחצים.',
      tip: 'אחרי כל פעולה הצורה חופפת למקור, ולכן גם אחרי שתיהן. נבדוק את A כדי לראות: (2, 1) עובר ל־(2, −1) ואז ל־(5, −1).',
      aspect: [W, H], alt: 'משולש ABC, מתאר ירוק של התמונה אחרי שיקוף בציר x והזזה 3 ימינה, וכפתורי בחירת הפעולות.',
      cue: 'בחר את שתי הפעולות ובדוק', cueDone: 'ההרכבה הושלמה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'composition', text: 'לחץ על שיקוף בציר x ועל הזזה 3 ימינה, ואז בדוק.' }, setup: compositionScene
    },
    {
      mode: 'quiz', tA: 'שיקוף ואחריו הזזה',
      sub: 'במשולש ABC נתון ' + m('AB = 5') + ' ו־' + m('∠B = 40°') + '. מבצעים שיקוף ואחריו הזזה. מה נכון ב־' + m('A″B″C″') + '?',
      tip: 'שתי הפעולות שומרות אורכים וזוויות. אין כאן הגדלה ואין זווית שלילית.', btn: 'לסיכום ←',
      win: 'נכון. שיקוף והזזה שומרים אורך וזווית.', wrongSay: 'שאל מה משתנה בשיקוף ובהזזה: המקום והכיוון, לא האורך ולא גודל הזווית.',
      opts: [
        { t: m('A″B″ = 5, ∠B″ = 40°'), c: true, f: 'נכון: שיקוף והזזה שומרים אורכים וזוויות, לכן ' + m('A″B″ = 5') + ' ו־' + m('∠B″ = 40°') + '.' },
        { t: m('A″B″ = 5, ∠B″ = 140°'), f: 'בלבלת עם הזווית המשלימה: ' + m('180° − 40° = 140°') + '. הזווית המתאימה נשארת ' + m('40°') + '. מה כן נשמר: האורך 5.' },
        { t: m('A″B″ = 10, ∠B″ = 40°'), f: 'בלבלת בין העתקה להגדלה: העתקה אינה מכפילה אורך. מה כן נשמר: הזווית ' + m('40°') + ' והאורך ' + m('5') + '.' },
        { t: m('A″B″ = 5, ∠B″ = −40°'), f: 'גודל זווית אינו מקבל סימן בשיקוף. שיקוף משנה כיוון הקפה אבל לא את הגודל. מה כן נשמר: ' + m('∠B″ = 40°') + '.' }
      ],
      hints: ['הזזה ושיקוף אינן משנות גדלים.', 'גודל זווית הוא מספר חיובי, והוא נשמר.']
    },
    {
      mode: 'finish', tA: 'הצורה נשארת אותה צורה',
      sub: 'הזזה, שיקוף וסיבוב שומרים אורכים וזוויות, ולכן הצורה חופפת.',
      tip: 'כל הכבוד! הזזה, שיקוף וסיבוב שומרים אורכים וזוויות, ולכן הצורה חופפת למקור.',
      cue: 'אפשר לחזור ולתרגל שוב', btn: 'שחק שוב ↻', finalLead: 'שלושה כללי שיעורים, ואחריהם החפיפה:',
      formula: m('(x + a, y + b) · (x, −y) · (−x, y) · (−x, −y) · (−y, x)') + ' — האורכים והזוויות נשמרים, ולכן ' + m('△ABC ≅ △A′B′C′') + '.'
    }
  ];
  window.NoamGame.boot({
    slug: 'isometric-transformations-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'סיבוב 180 מעלות סביב הראשית', math: '(−2, 6) → (2, −6)' },
      { step: 4, name: 'הזזה שומרת אורך', math: '√(8² + 15²) = 17' },
      { step: 6, name: 'סיבוב 90 מעלות נגד השעון', math: '(7, 8) → (−8, 7)' },
      { step: 8, name: 'שמירת אורך וזווית בהרכבה', math: 'A″B″ = 5, ∠B″ = 40°' }
    ],
    bonus: {
      label: 'בונוס: שיקוף בישר', closeLabel: 'סגור את הבונוס',
      hint: 'שתי שאלות קצרות על שיקוף בישר אנכי.',
      setup: function (box) {
        var items = [
          { q: 'שיקוף הנקודה ' + m('(7, 2)') + ' בישר ' + m('x = 3') + ': מה התמונה?', opts: [
            { t: m('(−1, 2)'), c: true, f: 'נכון: ' + m('2 · 3 − 7 = −1') + ', ו־y נשאר ' + m('2') + '.' },
            { t: m('(−1, −2)'), f: 'בשיקוף בישר אנכי y אינו משתנה. רק x מחושב מחדש.' },
            { t: m('(3, 2)'), f: 'זו נקודה על הישר. התמונה נמצאת בצד השני, באותו מרחק 4 מהישר.' },
            { t: m('(13, 2)'), f: 'חיברת במקום לחסר: ' + m('6 + 7 = 13') + '. הכלל הוא ' + m('x′ = 2a − x') + '.' }] },
          { q: 'שיקוף כפול בישרים ' + m('x = 1') + ' ואחריו ' + m('x = 4') + ': איזו הזזה מתקבלת?', opts: [
            { t: m('x + 6'), c: true, f: 'נכון: ' + m('x → 2 − x → 8 − (2 − x) = x + 6') + ', כלומר הזזה של ' + m('2 · (4 − 1) = 6') + '.' },
            { t: m('x + 3'), f: 'זה המרחק בין הישרים. ההזזה היא כפול המרחק: ' + m('6') + '.' },
            { t: m('x − 6'), f: 'הכיוון הפוך: מישר ראשון אל שני, ימינה, ולכן ' + m('+ 6') + '.' },
            { t: m('x'), f: 'שני שיקופים בישרים מקבילים אינם מבטלים זה את זה אלא נותנים הזזה.' }] }
        ];
        box.innerHTML = '<div class="tfBonus"><div style="font-weight:800;text-align:center">בונוס: שיקוף בישר</div>'
          + '<div data-body></div><div data-out role="status" aria-live="polite" style="font-weight:700;text-align:center;padding:8px"></div></div>';
        var body = box.querySelector('[data-body]'), out = box.querySelector('[data-out]');
        items.forEach(function (it, n) {
          var wrap = document.createElement('div');
          wrap.setAttribute('role', 'group');
          wrap.setAttribute('aria-label', 'שאלה ' + (n + 1));
          wrap.style.cssText = 'margin:10px 0;text-align:center';
          var q = document.createElement('div');
          q.textContent = it.q.replace(/[\u2066\u2069]/g, '');
          q.style.cssText = 'font-weight:700;margin-bottom:6px';
          wrap.appendChild(q);
          var row = document.createElement('div');
          row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center';
          it.opts.forEach(function (o) {
            var b = document.createElement('button');
            b.type = 'button';
            b.dir = 'ltr';
            b.textContent = o.t.replace(/[\u2066\u2069]/g, '');
            b.addEventListener('click', function () { out.textContent = (o.c ? 'נכון. ' : 'לא בדיוק. ') + o.f.replace(/[\u2066\u2069]/g, ''); });
            row.appendChild(b);
          });
          wrap.appendChild(row);
          body.appendChild(wrap);
        });
      }
    }
  });
}());
