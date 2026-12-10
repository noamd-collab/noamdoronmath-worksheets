/** נושא 23: מצולעים חופפים — הזזה, סיבוב ושיקוף ללא שינוי גודל. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 360;
  var ORANGE = '#b45309', GOOD = '#166534', MUTED = '#475569', PURPLE = '#7e22ce';
  var NAMES5 = ['A', 'B', 'C', 'D', 'E'];
  var PENT = [[-3, -2], [-1, -2], [-1, 0], [-2, 1], [-3, 0]];
  var HEX = [[1, 1], [3, 1], [3, 2], [2, 2], [2, 3], [1, 3]];
  var QUAD = [[-4, -2], [-1, -2], [-2, 1], [-4, 2]];

  function clamp(n, low, high) { return Math.max(low, Math.min(high, n)); }
  function round(n) { return Math.round(n * 100) / 100; }
  function fmt(n) { return n < 0 ? '−' + Math.abs(round(n)) : String(round(n)); }
  function attrs(el, values) {
    Object.keys(values).forEach(function (key) { el.setAttribute(key, String(values[key])); });
  }
  function xy(p, scale, oy) { return [201 + p[0] * scale, oy - p[1] * scale]; }
  function points(poly, scale, oy) {
    return poly.map(function (p) { var q = xy(p, scale, oy); return round(q[0]) + ',' + round(q[1]); }).join(' ');
  }
  function text(x, y, value, colour, size) {
    return '<text x="' + round(x) + '" y="' + round(y) + '" direction="ltr" text-anchor="middle" font-family="Heebo, sans-serif" font-weight="800" font-size="'
      + (size || 15) + '" fill="' + (colour || PAL.ink) + '" stroke="#fff" stroke-width="3" paint-order="stroke">' + value + '</text>';
  }
  function labels(poly, names, scale, oy, colour) {
    var center = [0, 0];
    poly.forEach(function (p) { center[0] += p[0] / poly.length; center[1] += p[1] / poly.length; });
    return poly.map(function (p, i) {
      var v = xy(p, scale, oy), dx = p[0] - center[0], dy = p[1] - center[1], len = Math.hypot(dx, dy) || 1;
      return text(v[0] + 14 * dx / len, v[1] - 14 * dy / len + 4, names[i], colour, 14);
    }).join('');
  }
  function polygon(id, poly, scale, oy, fill, stroke, dashed) {
    return '<polygon id="' + id + '" points="' + points(poly, scale, oy) + '" fill="' + fill + '" fill-opacity=".30" stroke="' + stroke
      + '" stroke-width="3" stroke-linejoin="round"' + (dashed ? ' stroke-dasharray="7 5"' : '') + '/>';
  }
  function translated(poly, dx, dy) { return poly.map(function (p) { return [p[0] + dx, p[1] + dy]; }); }
  function rotated(poly, angle) {
    var rad = angle * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad);
    return poly.map(function (p) { return [round(p[0] * c - p[1] * s), round(p[0] * s + p[1] * c)]; });
  }
  function reflected(poly, axis) { return poly.map(function (p) { return [2 * axis - p[0], p[1]]; }); }
  function grid(scale, oy, extent) {
    var html = '';
    for (var k = -extent; k <= extent; k++) {
      var x = 201 + k * scale, y = oy - k * scale;
      if (x >= 24 && x <= 378) html += '<line x1="' + x + '" y1="28" x2="' + x + '" y2="302" stroke="' + PAL.line + '" stroke-opacity=".45"/>';
      if (y >= 28 && y <= 302) html += '<line x1="24" y1="' + y + '" x2="378" y2="' + y + '" stroke="' + PAL.line + '" stroke-opacity=".45"/>';
    }
    return html + '<path d="M24 ' + oy + 'H378 M201 28V302" fill="none" stroke="' + MUTED + '" stroke-width="1.5"/>'
      + text(370, oy - 8, 'x', MUTED, 14) + text(212, 32, 'y', MUTED, 14);
  }
  function focusCSS() {
    return '<style>.cptHandle:focus-visible{outline:none}.cptHandle:focus-visible .cptDot{stroke:#111827;stroke-width:7}.cptControls button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #111827;outline-offset:3px}.cptControls button{min-width:44px;min-height:48px;font:inherit;border:2px solid ' + PAL.line + ';border-radius:10px;background:#fff;color:' + PAL.ink + ';padding:7px 10px;cursor:pointer}.cptControls{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.cptReadout{font-size:14px;font-weight:700;text-align:center;line-height:1.6;padding:8px;overflow-wrap:anywhere}</style>';
  }
  function handle(id, role, label, extra) {
    return '<g id="' + id + '" class="cptHandle" tabindex="0" role="' + role + '" aria-label="' + label + '" ' + (extra || '')
      + ' style="cursor:grab"><circle r="40" fill="transparent"/><circle class="cptDot" r="10" fill="' + ORANGE + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function checkControl(ctx, callback) {
    var button = ctx.button('בדוק את ההתאמה', callback, { id: 'cpt-check', target: 'cpt-check' });
    button.style.minHeight = '48px'; button.style.minWidth = '180px';
    button.setAttribute('aria-label', 'בדוק אם כל הקודקודים מתאימים ליעד');
    return button;
  }
  function success(ctx, message) {
    ctx.note(message, 'good'); ctx.sfx('correct'); ctx.burst(12); ctx.solved();
  }

  // מחומש לא סימטרי: לכל קודקוד נוסף אותו וקטור, ולא משתנה שום אורך.
  function translationScene(ctx) {
    var dx = 0, dy = 0, done = false, off = [0, 0];
    var scale = 34, oy = 205, target = translated(PENT, 4, 2);
    ctx.draw(focusCSS() + grid(scale, oy, 5)
      + polygon('cpt-source', PENT, scale, oy, '#e2e8f0', MUTED, true)
      + polygon('cpt-target', target, scale, oy, '#dcfce7', GOOD, true)
      + polygon('cpt-moving', PENT, scale, oy, '#fef3c7', ORANGE, false)
      + '<g id="cpt-source-labels"></g><g id="cpt-moving-labels"></g>'
      + handle('cpt-move', 'group', 'ידית הזזת המחומש; חיצים מזיזים ביחידה, Enter או רווח בודקים')
      + text(201, 336, 'AB = 2 · BC = 2 · ∠B = 90°', PAL.ink, 15));
    var mover = ctx.el('cpt-move');
    var box = ctx.extra('<div class="cptReadout" id="cpt-read" role="status" aria-live="polite"></div>'
      + '<div class="cptControls" role="group" aria-label="הזזת המחומש ביחידות"><button type="button" id="cpt-left" aria-label="הזז שמאלה ביחידה">← שמאלה</button>'
      + '<button type="button" id="cpt-right" aria-label="הזז ימינה ביחידה">ימינה →</button><button type="button" id="cpt-up" aria-label="הזז למעלה ביחידה">↑ למעלה</button>'
      + '<button type="button" id="cpt-down" aria-label="הזז למטה ביחידה">↓ למטה</button></div>');
    function renderTranslation() {
      var current = translated(PENT, dx, dy), center = [0, 0];
      current.forEach(function (p) { center[0] += p[0] / 5; center[1] += p[1] / 5; });
      var loc = xy(center, scale, oy), matched = dx === 4 && dy === 2;
      attrs(ctx.el('cpt-moving'), { points: points(current, scale, oy), stroke: matched ? GOOD : ORANGE });
      ctx.el('cpt-source-labels').innerHTML = dx === 0 && dy === 0 ? '' : labels(PENT, NAMES5, scale, oy, MUTED);
      ctx.el('cpt-moving-labels').innerHTML = labels(current, matched ? ['A↔A′', 'B↔B′', 'C↔C′', 'D↔D′', 'E↔E′'] : NAMES5, scale, oy, ORANGE);
      attrs(mover, { transform: 'translate(' + loc[0] + ' ' + loc[1] + ')', 'aria-label': 'הזזת המחומש: ימינה ' + dx + ', למעלה ' + dy + '. חיצים מזיזים; Enter או רווח בודקים' });
      box.querySelector('#cpt-read').textContent = 'הזזה נוכחית: ' + dx + ' ימינה, ' + dy + ' למעלה. היעד: 4 ימינה ו־2 למעלה. כל אורכי הצלעות וכל הזוויות נשמרים.';
      ctx.caption(m('(x, y) → (x + ' + dx + ', y + ' + dy + ')'));
    }
    function setTranslation(x, y) {
      if (done) return;
      dx = clamp(Math.round(x), 0, 4); dy = clamp(Math.round(y), 0, 2); renderTranslation();
    }
    function checkTranslation() {
      if (done) return;
      if (dx !== 4 || dy !== 2) { ctx.note('עדיין לא: כל קודקוד צריך לנוע 4 יחידות ימינה ו־2 למעלה. אין צורך לסובב או להגדיל.'); ctx.sfx('error'); return; }
      done = true;
      success(ctx, 'המחומש התלכד עם היעד. לדוגמה: ' + m('D(−2, 1) → D′(2, 3)') + '. אותה הזזה פעלה על כל חמשת הקודקודים; האורכים והזוויות נשמרו.');
    }
    [['cpt-left', -1, 0], ['cpt-right', 1, 0], ['cpt-up', 0, 1], ['cpt-down', 0, -1]].forEach(function (control) {
      box.querySelector('#' + control[0]).addEventListener('click', function () { setTranslation(dx + control[1], dy + control[2]); });
    });
    mover.addEventListener('keydown', function (event) {
      var delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
      if (delta) { event.preventDefault(); setTranslation(dx + delta[0], dy + delta[1]); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); checkTranslation(); }
    });
    ctx.drag(mover, {
      start: function (x, y) {
        var center = xy([-2 + dx, -0.6 + dy], scale, oy); off = [center[0] - x, center[1] - y];
      },
      move: function (x, y) { setTranslation((x + off[0] - 201) / scale + 2, (oy - y - off[1]) / scale + 0.6); },
      end: checkTranslation
    });
    checkControl(ctx, checkTranslation); ctx.register('translation', mover); renderTranslation();
    ctx.note('המתאר הירוק הוא היעד. גרור את הידית הכתומה, לחץ על כפתורי הכיוון או התמקד בידית והשתמש בחיצים. Enter, רווח או כפתור הבדיקה מאשרים.');
  }

  // משושה קעור בצורת מדרגה: סיבוב סביב O, עם רדיוס שנשאר קבוע.
  function rotationScene(ctx) {
    var angle = 0, done = false;
    var scale = 34, oy = 180, target = rotated(HEX, 90), names6 = ['A', 'B', 'C', 'D', 'E', 'F'];
    ctx.draw(focusCSS() + grid(scale, oy, 4)
      + '<circle cx="201" cy="180" r="130" fill="none" stroke="' + PAL.line + '" stroke-dasharray="4 5"/>'
      + polygon('cpt-origin-hex', HEX, scale, oy, '#e2e8f0', MUTED, true)
      + polygon('cpt-target', target, scale, oy, '#dcfce7', GOOD, true)
      + '<line id="cpt-radius" x1="201" y1="180" x2="235" y2="146" stroke="' + PURPLE + '" stroke-width="2.5"/>'
      + polygon('cpt-moving', HEX, scale, oy, '#fef3c7', ORANGE, false)
      + '<g id="cpt-moving-labels"></g><circle cx="201" cy="180" r="5" fill="' + PAL.ink + '"/>' + text(190, 198, 'O', PAL.ink)
      + handle('cpt-rotate', 'slider', 'זווית סיבוב המשושה סביב O; חיצים משנים רבע סיבוב; Enter או רווח בודקים', 'aria-valuemin="0" aria-valuemax="270" aria-valuenow="0"')
      + text(201, 337, 'OA = √2 · AB = 2 · ∠A = 90°', PAL.ink, 15));
    var rotHandle = ctx.el('cpt-rotate');
    var box = ctx.extra('<div class="cptReadout" id="cpt-read" role="status" aria-live="polite"></div>'
      + '<div class="cptControls" role="group" aria-label="סיבוב סביב O"><button type="button" id="cpt-ccw" aria-label="סובב 90 מעלות נגד כיוון השעון">↺ רבע סיבוב נגד השעון</button>'
      + '<button type="button" id="cpt-cw" aria-label="סובב 90 מעלות עם כיוון השעון">↻ רבע סיבוב עם השעון</button></div>');
    function renderRotation() {
      var current = rotated(HEX, angle), a = xy(current[0], scale, oy), rad = angle * Math.PI / 180;
      attrs(ctx.el('cpt-moving'), { points: points(current, scale, oy), stroke: angle === 90 ? GOOD : ORANGE });
      ctx.el('cpt-moving-labels').innerHTML = labels(current, names6, scale, oy, ORANGE);
      attrs(ctx.el('cpt-radius'), { x2: a[0], y2: a[1] });
      attrs(rotHandle, { transform: 'translate(' + round(201 + 130 * Math.cos(rad)) + ' ' + round(oy - 130 * Math.sin(rad)) + ')', 'aria-valuenow': angle,
        'aria-valuetext': angle + ' מעלות נגד כיוון השעון סביב O; המרחקים מ־O נשמרים' });
      box.querySelector('#cpt-read').textContent = 'סיבוב נוכחי: ' + angle + ' מעלות נגד השעון. היעד: 90 מעלות נגד השעון סביב O. הרדיוס הסגול וכל אורכי הצלעות נשארים קבועים.';
      ctx.caption(m('O(0, 0) · θ = ' + angle + '° · OA = OA′ = √2'));
    }
    function setRotation(value) { if (done) return; angle = ((Math.round(value / 90) * 90) % 360 + 360) % 360; renderRotation(); }
    function checkRotation() {
      if (done) return;
      if (angle !== 90) { ctx.sfx('error'); ctx.note('היעד הוא רבע סיבוב נגד כיוון השעון סביב O, לא הזזה. קודקוד B צריך להגיע ל־' + m('B′(−1, 3)') + '.'); return; }
      done = true;
      success(ctx, 'התאמת גם מצולע קעור: בסיבוב ' + m('90°') + ' נגד כיוון השעון סביב הראשית מתקיים ' + m('(x, y) → (−y, x)') + '. כל צלע, זווית ומרחק מ־O נשמרים.');
    }
    box.querySelector('#cpt-ccw').addEventListener('click', function () { setRotation(angle + 90); });
    box.querySelector('#cpt-cw').addEventListener('click', function () { setRotation(angle - 90); });
    rotHandle.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') { event.preventDefault(); setRotation(angle + 90); }
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') { event.preventDefault(); setRotation(angle - 90); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); checkRotation(); }
    });
    ctx.drag(rotHandle, { move: function (x, y) { setRotation(Math.atan2(oy - y, x - 201) * 180 / Math.PI); }, end: checkRotation });
    checkControl(ctx, checkRotation); ctx.register('rotation', rotHandle); renderRotation();
    ctx.note('גרור את ידית הסיבוב על המסילה העגולה, או השתמש בכפתורי הסיבוב. בידית: חץ ימינה או למעלה מסובב נגד השעון; שמאלה או למטה עם השעון. Enter או רווח בודקים.');
  }

  // שיקוף אמיתי x′=2a−x: הציר הוא אמצע כל קטע המחבר קודקוד לתמונתו.
  function reflectionScene(ctx) {
    var axis = -1, done = false, scale = 26, oy = 180;
    var sourceNames = ['A', 'B', 'C', 'D'], imageNames = ['R', 'S', 'P', 'Q'];
    ctx.draw(focusCSS() + grid(scale, oy, 6)
      + polygon('cpt-source', QUAD, scale, oy, '#e2e8f0', MUTED, false)
      + polygon('cpt-target', reflected(QUAD, 0), scale, oy, '#dcfce7', GOOD, true)
      + '<g id="cpt-links"></g><line id="cpt-axis-line" x1="175" y1="38" x2="175" y2="306" stroke="' + PURPLE + '" stroke-width="3" stroke-dasharray="7 5"/>'
      + polygon('cpt-moving', reflected(QUAD, axis), scale, oy, '#fef3c7', ORANGE, false)
      + labels(QUAD, sourceNames, scale, oy, MUTED) + '<g id="cpt-moving-labels"></g>'
      + '<text id="cpt-axis-label" x="175" y="26" direction="ltr" text-anchor="middle" font-size="15" font-weight="800" fill="' + PURPLE + '">x = −1</text>'
      + handle('cpt-mirror', 'slider', 'מיקום ציר השיקוף האנכי; חיצים מזיזים ביחידה, Enter או רווח בודקים', 'aria-valuemin="-1" aria-valuemax="1" aria-valuenow="-1" aria-orientation="horizontal"') );
    var mirrorHandle = ctx.el('cpt-mirror');
    var box = ctx.extra('<div class="cptReadout" id="cpt-read" role="status" aria-live="polite"></div>'
      + '<div class="cptControls" role="group" aria-label="מיקום ציר השיקוף"><button type="button" id="cpt-axis-left" aria-label="הזז את ציר השיקוף שמאלה ביחידה">← ציר שמאלה</button>'
      + '<button type="button" id="cpt-axis-right" aria-label="הזז את ציר השיקוף ימינה ביחידה">ציר ימינה →</button></div>');
    function renderReflection() {
      var current = reflected(QUAD, axis), axisX = 201 + axis * scale, links = '';
      QUAD.forEach(function (p, i) {
        var from = xy(p, scale, oy), to = xy(current[i], scale, oy);
        links += '<line x1="' + from[0] + '" y1="' + from[1] + '" x2="' + to[0] + '" y2="' + to[1] + '" stroke="' + PURPLE + '" stroke-opacity=".60" stroke-width="2" stroke-dasharray="3 4"/>';
      });
      ctx.el('cpt-links').innerHTML = links;
      attrs(ctx.el('cpt-axis-line'), { x1: axisX, x2: axisX });
      attrs(ctx.el('cpt-axis-label'), { x: axisX }); ctx.el('cpt-axis-label').textContent = 'x = ' + fmt(axis);
      attrs(ctx.el('cpt-moving'), { points: points(current, scale, oy), stroke: axis === 0 ? GOOD : ORANGE });
      ctx.el('cpt-moving-labels').innerHTML = labels(current, imageNames, scale, oy, ORANGE);
      attrs(mirrorHandle, { transform: 'translate(' + axisX + ' 310)', 'aria-valuenow': axis, 'aria-valuetext': 'ציר אנכי x שווה ' + fmt(axis) + '. תמונות הקודקודים: A אל R, B אל S, C אל P, D אל Q' });
      box.querySelector('#cpt-read').textContent = 'שיעור x של הציר: ' + fmt(axis) + '. היעד: ציר y. לקודקוד מחוץ לציר, הציר חוצה במאונך את הקטע לתמונתו. קודקוד על הציר נשאר במקומו; אורך AB ואורך RS הם 3.';
      ctx.caption(m('ABCD ≅ RSPQ') + ' · ' + m('(x, y) → (2a − x, y)') + ' · ' + m('a = ' + fmt(axis)));
    }
    function setAxis(value) { if (done) return; axis = clamp(Math.round(value), -1, 1); renderReflection(); }
    function checkReflection() {
      if (done) return;
      if (axis !== 0) { ctx.note('המרובע הכתום עדיין אינו על היעד. מקם את ציר השיקוף על ' + m('x = 0') + ': קודקוד ותמונתו נמצאים במרחקים שווים משני צדדי הציר.'); ctx.sfx('error'); return; }
      done = true;
      success(ctx, 'מצאת את השיקוף סביב ציר y: ' + m('A(−4, −2) → R(4, −2)') + '. סדר ההתאמה הוא ' + m('ABCD ≅ RSPQ') + '. השיקוף הופך כיוון הקפה, אבל שומר אורכי צלעות וגדלי זוויות.');
    }
    box.querySelector('#cpt-axis-left').addEventListener('click', function () { setAxis(axis - 1); });
    box.querySelector('#cpt-axis-right').addEventListener('click', function () { setAxis(axis + 1); });
    mirrorHandle.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') { event.preventDefault(); setAxis(axis + 1); }
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') { event.preventDefault(); setAxis(axis - 1); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); checkReflection(); }
    });
    ctx.drag(mirrorHandle, { move: function (x) { setAxis((x - 201) / scale); }, end: checkReflection });
    checkControl(ctx, checkReflection); ctx.register('reflection', mirrorHandle); renderReflection();
    ctx.note('גרור את הידית בתחתית הציר הסגול, או לחץ על כפתורי הזזת הציר. בידית: ימינה או למעלה מזיזים ימינה; שמאלה או למטה שמאלה. Enter, רווח או כפתור הבדיקה מאשרים.');
  }

  function copyScene(ctx) {
    var scale = 22, oy = 165, rd = 0, pick = -1, ok = false, hits = 0, last = null, N = ['A', 'B', 'C'], HX = [11, 146, 281];
    var KINDS = ['הזזה', 'שיקוף', 'סיבוב'], SRC = [[-4, 1], [-2, 1], [-4, 4]];
    var ROUNDS = [
      { img: [[1, -2], [3, -2], [1, 1]], kind: 0, good: 'A עבר 5 ימינה ו־3 למטה, וגם B ו־C. אותו וקטור לכל הקודקודים — זו הזזה.',
        bad: { 1: 'בשיקוף הסדר A→B→C מתהפך. כאן הוא נשמר, לכן זו לא שיקוף.', 2: 'בסיבוב הצורה מסתובבת. כאן AB נשארה אופקית, לכן זו לא סיבוב.' } },
      { img: [[4, 1], [2, 1], [4, 4]], kind: 1, good: 'כל קודקוד ותמונתו באותו מרחק מציר y משני צדדיו, והסדר A→B→C התהפך — זה שיקוף.',
        bad: { 0: 'בהזזה הוקטור זהה לכל קודקוד. כאן A זז 8 ימינה ו־B זז 4 ימינה, לכן זו לא הזזה.', 2: 'בסיבוב כיוון ההקפה נשמר. כאן הוא התהפך, לכן זו לא סיבוב.' } },
      { img: [[-1, -4], [-1, -2], [-4, -4]], kind: 2, good: 'כל קודקוד נשאר באותו מרחק מ־O והצורה הסתובבה. המרחק של A מ־O לא השתנה: ' + m('OA = OA′ = √17') + ' — זה סיבוב.',
        bad: { 0: 'בהזזה הוקטור זהה לכל קודקוד. כאן A זז ' + m('(3, −5)') + ' ו־B זז ' + m('(1, −3)') + ', לכן זו לא הזזה.', 1: 'בשיקוף הסדר A→B→C מתהפך. כאן הוא נשאר באותו כיוון.' } }
    ];
    var tiles = KINDS.map(function (k, i) {
      return '<g id="cpt-tile-' + i + '" aria-hidden="true" style="cursor:grab"><rect x="' + HX[i] + '" y="314" width="110" height="44" rx="10" fill="#fff" stroke="' + ORANGE + '" stroke-width="2.5"/>'
        + text(HX[i] + 55, 342, k, ORANGE, 17) + '</g>';
    }).join('');
    ctx.draw(focusCSS() + grid(scale, oy, 8) + '<g id="cpt-pair"></g>'
      + '<rect x="146" y="28" width="110" height="44" rx="10" fill="#fff" stroke="' + PURPLE + '" stroke-width="2.5" stroke-dasharray="6 4"/>'
      + '<g id="cpt-slot"></g>' + tiles);
    var box = ctx.extra('<div class="cptReadout" id="cpt-read" role="status" aria-live="polite"></div><div class="cptControls" role="radiogroup" aria-label="איזו העתקה העבירה את המקור לתמונה?">'
      + KINDS.map(function (k, i) { return '<button type="button" role="radio" aria-checked="false" id="cpt-kind-' + i + '" style="min-width:96px">' + k + '</button>'; }).join('') + '</div>');
    var chk = checkControl(ctx, check);
    function show() {
      var R = ROUNDS[rd], parts = [];
      ctx.el('cpt-pair').innerHTML = polygon('cpt-source', SRC, scale, oy, '#e2e8f0', MUTED, true) + polygon('cpt-target', R.img, scale, oy, '#dcfce7', GOOD, false)
        + labels(SRC, N, scale, oy, MUTED) + labels(R.img, ['A′', 'B′', 'C′'], scale, oy, GOOD);
      ctx.el('cpt-slot').innerHTML = text(201, 56, pick < 0 ? 'גרור לכאן' : KINDS[pick], PURPLE, 17);
      KINDS.forEach(function (k, i) {
        var b = box.querySelector('#cpt-kind-' + i);
        b.setAttribute('aria-checked', pick === i ? 'true' : 'false'); b.tabIndex = (pick < 0 ? i === 0 : pick === i) ? 0 : -1;
        b.style.background = pick === i ? '#dcfce7' : '#fff'; b.style.borderColor = pick === i ? GOOD : PAL.line;
      });
      SRC.forEach(function (p, i) { parts.push(N[i] + '(' + fmt(p[0]) + ', ' + fmt(p[1]) + ') → ' + N[i] + '′(' + fmt(R.img[i][0]) + ', ' + fmt(R.img[i][1]) + ')'); });
      box.querySelector('#cpt-read').textContent = 'סבב ' + (rd + 1) + ' מתוך 3. אורכים וזוויות נשמרים בכל שלוש ההעתקות, לכן הצורה חופפת למקור.';
      ctx.caption(m(parts.join(', ')));
      chk.textContent = ok ? 'לסבב הבא ←' : 'בדוק את ההתאמה';
      chk.setAttribute('aria-label', chk.textContent);
    }
    function check() {
      if (hits === 3) return;
      if (ok) { rd++; pick = -1; ok = false; ctx.note(''); show(); return; }
      if (pick < 0) { ctx.note('קודם בחר העתקה: גרור לוחית או לחץ על כפתור.'); ctx.sfx('error'); return; }
      var R = ROUNDS[rd];
      if (pick !== R.kind) { ctx.note(R.bad[pick]); ctx.sfx('error'); return; }
      ok = true; hits++; show();
      if (hits === 3) success(ctx, R.good + ' שלושה סבבים נכונים.');
      else { ctx.note(R.good, 'good'); ctx.sfx('correct'); }
    }
    KINDS.forEach(function (k, i) {
      var b = box.querySelector('#cpt-kind-' + i), tile = ctx.el('cpt-tile-' + i);
      b.addEventListener('click', function () { if (ok) return; if (pick === i) check(); else { pick = i; show(); } });
      b.addEventListener('keydown', function (event) {
        var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (d) { event.preventDefault(); box.querySelector('#cpt-kind-' + ((i + d + 3) % 3)).focus(); }
      });
      ctx.drag(tile, {
        start: function () { last = null; },
        move: function (x, y) { if (ok) return; last = [x, y]; tile.setAttribute('transform', 'translate(' + round(x - HX[i] - 55) + ' ' + round(y - 336) + ')'); },
        end: function () {
          tile.removeAttribute('transform');
          if (!ok && last && last[0] >= 136 && last[0] <= 266 && last[1] >= 18 && last[1] <= 82) { pick = i; show(); }
          last = null;
        }
      });
    });
    ctx.register('copy', box.querySelector('#cpt-kind-0')); show();
    ctx.note('גרור לוחית לחריץ, או לחץ על כפתור. במקלדת: חיצים עוברים בין הכפתורים, Enter או רווח בוחרים, ו־Enter שוב בודק.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'מצולעים חופפים וטרנספורמציות עם אליהו',
      sub: 'מזיזים, מסובבים ומשקפים מצולעים — בלי למתוח, לכווץ או לשנות זוויות.',
      tip: 'שלום, אני אליהו. חפיפה אינה תלויה במיקום או בכיוון. נבדוק מחומש, משושה קעור ומרובע, ונעקוב אחרי כל קודקוד.',
      emoji: '↔', eq: m('ABCDE ≅ A′B′C′D′E′'),
      note: 'הזזה, סיבוב ושיקוף שומרים על אורכים ועל גדלי זוויות. אם טרנספורמציה כזו, או רצף שלהן, מעבירה מצולע שלם אל מצולע אחר, המצולעים חופפים. סדר האותיות מתאר את התאמת הקודקודים. לפעמים תמונת קודקוד נקראת באות אחרת, ולכן מתאימים לפי סדר האותיות.',
      cue: 'ארבע סצנות ושש שאלות', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'הזזה: אותו וקטור לחמש פינות',
      sub: 'העבר את המחומש 4 יחידות ימינה ו־2 למעלה בגרירה, בכפתורים או במקלדת: חיצים מזיזים, Enter או רווח בודקים.',
      tip: 'אין כאן סיבוב. כל קודקוד מקבל בדיוק את אותה תוספת לשיעורי x ו־y. אורכי הצלעות והזוויות אינם משתנים.',
      aspect: [W, H], alt: 'מחומש ABCDE על רשת, מתאר ירוק במיקום היעד וידית כתומה להזזת המצולע כולו. AB ו־BC באורך 2 והזווית ב־B ישרה.',
      cue: 'התאם את המחומש ליעד ואז בדוק', cueDone: 'כל חמש הפינות התאימו בהזזה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'translation', text: 'הזז את המחומש כולו 4 ימינה ו־2 למעלה. אפשר בגרירה, בכפתורים או בחיצים, ואז בדוק.' }, setup: translationScene
    },
    {
      mode: 'quiz', tA: 'לאן עבר הקודקוד D?',
      sub: 'נתון ' + m('D(−2, 1)') + '. המחומש הוזז 4 יחידות ימינה ו־2 למעלה. מהם שיעורי ' + m('D′') + '?',
      tip: 'ההזזה פועלת על כל קודקוד באותו אופן: מוסיפים 4 ל־x ו־2 ל־y.', btn: 'המשך ←',
      win: 'נכון. קיבלת את תמונת D באותה הזזה כמו שאר קודקודי המחומש.', wrongSay: 'הבדל בין שיעורי נקודת המוצא לבין וקטור ההזזה. חשב כל שיעור בנפרד.',
      opts: [
        { t: m('(2, −1)'), f: 'הוספת נכון 4 לשיעור x, אבל חיסרת 2 משיעור y. למעלה פירושו להוסיף: ' + m('1 + 2 = 3') + '.' },
        { t: m('(2, 3)'), c: true, f: 'נכון: ' + m('−2 + 4 = 2') + ' וגם ' + m('1 + 2 = 3') + '. לכן ' + m('D′(2, 3)') + '.' },
        { t: m('(−6, 3)'), f: 'חיסרת 4 משיעור x, כלומר הזזת שמאלה. כאן מזיזים ימינה: ' + m('−2 + 4 = 2') + '.' },
        { t: m('(4, 2)'), f: 'זהו וקטור ההזזה, לא שיעורי הנקודה. יש להוסיף את הווקטור לשיעורי D.' }
      ],
      hints: ['ימינה מגדיל את שיעור x; למעלה מגדיל את שיעור y.', 'חשב בנפרד: ' + m('x′ = −2 + 4') + ', ' + m('y′ = 1 + 2') + '.']
    },
    {
      mode: 'quiz', tA: 'ספירה מקודקוד מתאים',
      sub: 'המשולש ABC הוזז. הקודקוד ' + m('A(2, 3)') + ' עבר אל ' + m('A′(6, 1)') + '. נתון ' + m('B(5, 4)') + '. איפה ' + m('B′') + '?',
      tip: 'סופרים תמיד מנקודה אל הדמות שלה: A אל A′.', btn: 'המשך ←',
      win: 'נכון. מצאת את ההזזה מ־A אל A′ והפעלת אותה על B.', wrongSay: 'חשב קודם כמה A זז ימינה וכמה למטה.',
      opts: [
        { t: m('(9, 6)'), f: 'הזזת למעלה במקום למטה. A ירד מ־3 ל־1, לכן גם B יורד: ' + m('4 − 2 = 2') + '.' },
        { t: m('(1, 2)'), f: 'הזזת בכיוון ההפוך. A עבר ימינה, לכן ' + m('5 + 4 = 9') + '.' },
        { t: m('(9, 2)'), c: true, f: 'ההזזה היא 4 ימינה ו־2 למטה. על B: ' + m('5 + 4 = 9') + ' ו־' + m('4 − 2 = 2') + '.' },
        { t: m('(4, −2)'), f: 'זה וקטור ההזזה, לא נקודה. מוסיפים אותו לשיעורי B.' }
      ],
      hints: ['כמה A זז ימינה וכמה למטה?', 'הוסף אותו מספר לכל קודקוד.']
    },
    {
      mode: 'scene', tA: 'סיבוב: מדרגה סביב מרכז קבוע',
      sub: 'סובב את המשושה הקעור 90 מעלות נגד השעון סביב O. גרירה על המסילה, כפתורים או חיצים; Enter או רווח בודקים.',
      tip: 'O היא הראשית ונשארת קבועה. הרדיוס הסגול מציג מרחק מ־O שאינו משתנה. גם פינה קעורה נשמרת בסיבוב.',
      aspect: [W, H], alt: 'משושה ABCDEF בצורת מדרגה, מרכז סיבוב O בראשית, רדיוס סגול OA וידית על מסילה עגולה. המתאר הירוק הוא רבע סיבוב נגד כיוון השעון.',
      cue: 'סובב סביב O, בלי להזיז את המרכז', cueDone: 'המשושה התאים ברבע סיבוב. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'rotation', text: 'כפתור נגד השעון, חץ ימינה בידית או גרירה לרבע סיבוב נגד השעון מעבירים את המשושה ליעד.' }, setup: rotationScene
    },
    {
      mode: 'quiz', tA: 'סיבוב של קודקוד B',
      sub: 'קודקוד המשושה הוא ' + m('B(3, 1)') + '. מסובבים ' + m('90°') + ' נגד כיוון השעון סביב הראשית ' + m('O(0, 0)') + '. לאן הוא עובר?',
      tip: 'רבע סיבוב נגד השעון סביב הראשית מעביר את הזוג (x, y) לזוג (−y, x). המרכז וכיוון הסיבוב חשובים.', btn: 'המשך ←',
      win: 'נכון. B עברה לרביע השני, באותו מרחק ממרכז הסיבוב.', wrongSay: 'בדוק גם את החלפת השיעורים וגם את הסימן; הכיוון הוא נגד השעון והמרכז הוא הראשית.',
      opts: [
        { t: m('(1, −3)'), f: 'זו תמונת B ברבע סיבוב עם כיוון השעון סביב הראשית, לא נגד השעון.' },
        { t: m('(−3, −1)'), f: 'שינית את שני הסימנים: זו תמונה בסיבוב של ' + m('180°') + ' סביב הראשית.' },
        { t: m('(−1, 3)'), c: true, f: 'נכון: ' + m('(x, y) → (−y, x)') + ', ולכן ' + m('(3, 1) → (−1, 3)') + '. המרחק מ־O נשאר ' + m('√10') + '.' },
        { t: m('(3, −1)'), f: 'זו תמונת B בשיקוף סביב ציר x, לא בסיבוב של רבע סיבוב נגד השעון.' }
      ],
      hints: ['הנקודה מתחילה ברביע הראשון. רבע סיבוב נגד השעון מביא אותה לרביע השני.', 'החלף שיעורים ושנה את סימן שיעור y המקורי: ' + m('(3, 1) → (−1, 3)') + '.']
    },
    {
      mode: 'scene', tA: 'שיקוף: הציר באמצע כל זוג',
      sub: 'מקם את ציר השיקוף על ' + m('x = 0') + '. גרור את ידית הציר, השתמש בכפתורים או בחיצים; Enter או רווח בודקים את המרובע.',
      tip: 'קודקוד מחוץ לציר ותמונתו נמצאים משני צדדי הציר ובאותו מרחק ממנו. קודקוד על הציר נשאר במקומו. בשיקוף הכיוון מתהפך, אך הגודל והזוויות נשמרים.',
      aspect: [W, H], alt: 'מרובע ABCD משמאל ותמונתו RSPQ מימין. ציר שיקוף אנכי סגול נייד וקטעים אופקיים מחברים כל קודקוד לתמונתו. יעד ירוק מתקבל כאשר הציר הוא x שווה אפס.',
      cue: 'הזז את הציר, לא את המרובע המקורי', cueDone: 'הציר חוצה את זוגות הקודקודים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'reflection', text: 'מיקום הציר ההתחלתי הוא מינוס אחת. הזז אותו יחידה אחת ימינה בגרירה, בכפתור או בחץ, ואז בדוק.' }, setup: reflectionScene
    },
    {
      mode: 'quiz', tA: 'סדר האותיות הוא מפת התאמה',
      sub: 'בשיקוף שביצענו ' + m('ABCD ≅ RSPQ') + '. נתון ' + m('AB = 3') + ' יחידות ו־' + m('∠A = 90°') + '. איזו מסקנה נכונה?',
      tip: 'A מתאימה ל־R, B ל־S, C ל־P ו־D ל־Q. שיקוף שומר אורכים וגדלי זוויות, למרות היפוך הכיוון.', btn: 'המשך ←',
      win: 'נכון. התאמת את הצלע RS ואת הזווית R על פי מיקום האותיות, ולא על פי כיוון השרטוט.', wrongSay: 'קרא את שתי רשימות הקודקודים באותו סדר. רק איברים מתאימים חייבים להיות שווים.',
      opts: [
        { t: m('RS = 3, ∠R = 90°'), c: true, f: 'נכון: ' + m('A ↔ R, B ↔ S') + ', לכן ' + m('AB ↔ RS') + ' ו־' + m('∠A ↔ ∠R') + '. בשיקוף שניהם נשמרים.' },
        { t: m('SP = 3, ∠R = 90°'), f: 'הזווית מתאימה, אך הצלע SP מתאימה ל־BC ולא ל־AB. במודל ' + m('SP = √10') + ', לא 3.' },
        { t: m('RS = 6, ∠R = 90°'), f: 'שיקוף אינו הגדלה פי שניים. הצלע המתאימה נשארת באורך ' + m('RS = AB = 3') + '.' },
        { t: m('RS = 3, ∠S = 90°'), f: 'RS מתאימה ל־AB, אבל S מתאימה ל־B, לא ל־A. במודל הזווית ב־B אינה ישרה: BC אינו מאונך ל־BA.' }
      ],
      hints: ['התאם אות ראשונה לראשונה ושנייה לשנייה: ' + m('A ↔ R, B ↔ S') + '.', 'הצלע AB מתאימה ל־RS; הזווית A מתאימה לזווית R. השיקוף שומר את שתיהן.']
    },
    {
      mode: 'scene', tA: 'איזו העתקה?',
      sub: 'המקור אפור מקווקו והתמונה ירוקה. גרור לוחית לחריץ, לחץ על כפתור, או במקלדת: חיצים, Enter או רווח, ו־Enter בודק.',
      tip: 'עוקבים אחרי כל קודקוד. אותו וקטור לכולם: הזזה. הסדר A→B→C מתהפך: שיקוף. הסדר נשמר והמרחק מ־O נשמר: סיבוב.',
      aspect: [W, 366], alt: 'רשת עם משולש מקור אפור מקווקו ומשולש תמונה ירוק, חריץ סגול ושלוש לוחיות: הזזה, שיקוף וסיבוב.',
      cue: 'זהה את ההעתקה בשלושה סבבים', cueDone: 'זיהית הזזה, שיקוף וסיבוב. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'copy', text: 'בחר הזזה, שיקוף או סיבוב בכפתור, בגרירה או במקלדת, ואז בדוק.' }, setup: copyScene
    },
    {
      mode: 'quiz', tA: 'כיוון הקודקודים בשיקוף',
      sub: 'קוראים את הקודקודים ' + m('A → B → C') + ' של המשולש ' + m('A(−4, 3), B(−1, 3), C(−1, 1)') + ' עם כיוון השעון. בתמונה אחרי שיקוף בציר y, איך נקראים ' + m('A′ → B′ → C′') + '?',
      tip: 'ב־A→B הולכים מזרחה ואז דרומה. ב־A′→B′ מערבה ואז דרומה.', btn: 'המשך ←',
      win: 'נכון. שיקוף הופך כיוון, ולא פוגע באורכים ובזוויות.', wrongSay: 'בכל שיקוף כיוון הקודקודים מתהפך, והאורכים והזוויות נשמרים.',
      opts: [
        { t: 'עם כיוון השעון, כמו במקור', f: 'זה נכון בהזזה ובסיבוב. בשיקוף הכיוון מתהפך.' },
        { t: 'נגד כיוון השעון, ולכן המשולשים אינם חופפים', f: 'היפוך כיוון אינו משנה אורכים או זוויות. ' + m('A′B′ = 3 = AB') + ', ולכן עדיין חופפים.' },
        { t: 'נגד כיוון השעון, והמשולשים עדיין חופפים', c: true, f: 'A→B מזרחה ואז דרומה, ואילו A′→B′ מערבה ואז דרומה. הכיוון התהפך, אבל האורכים והזוויות נשמרים.' },
        { t: 'תלוי באיזה ציר משקפים', f: 'בכל שיקוף כיוון הקודקודים מתהפך, בכל ציר.' }
      ],
      hints: ['צייר את הכיוונים במקור ובתמונה.', 'האם הכיוון משנה אורכים?']
    },
    {
      mode: 'quiz', tA: 'שלוש פעולות — מה נשאר?',
      sub: 'במחומש ' + m('KLMNP') + ' נתון ' + m('KL = 8') + ' ס״מ ו־' + m('∠K = 110°') + '. מבצעים הזזה, סיבוב ושיקוף בלבד. מה נכון על הצלע והזווית המתאימות בתמונה?',
      tip: 'כל אחת משלוש הפעולות שומרת אורכים וגדלי זוויות. אין ברצף הגדלה או כיווץ.', btn: 'לסיכום ←',
      win: 'בדיוק. גם רצף של הזזה, סיבוב ושיקוף שומר חפיפה. שינוי מקום וכיוון אינו שינוי גודל.', wrongSay: 'עקוב אחר המידה, לא אחר הכיוון. זווית מתאימה נשארת באותו גודל גם אחרי שיקוף.',
      opts: [
        { t: 'אורך 16 ס״מ וזווית ' + m('110°'), f: 'הכפלת את האורך. זה יכול לקרות בהגדלה פי שניים, אבל אין כאן הגדלה.' },
        { t: 'אורך 8 ס״מ וזווית ' + m('70°'), f: 'שיקוף אינו מחליף זווית פנימית בזווית המשלימה שלה. הזווית המתאימה נשארת ' + m('110°') + '.' },
        { t: 'אורך 16 ס״מ וזווית ' + m('220°'), f: 'שום פעולה ברצף לא מכפילה אורך או גודל זווית. שיקוף משנה כיוון, לא מידה.' },
        { t: 'אורך 8 ס״מ וזווית ' + m('110°'), c: true, f: 'נכון: הזזה, סיבוב ושיקוף הן פעולות משמרות מרחק וזוויות, ולכן גם הרצף משאיר ' + m('8') + ' ס״מ ו־' + m('110°') + '.' }
      ],
      hints: ['שאל מה משתנה בכל פעולה: המקום או הכיוון — לא הגודל.', 'אם כל פעולה שומרת אורך וזווית, גם אחרי שלוש הפעולות המידות נשארות 8 ס״מ ו־110 מעלות.']
    },
    {
      mode: 'finish', tA: 'מצולע אחר במקום — אותו מצולע במידות',
      sub: 'הזזה, סיבוב ושיקוף; התאמת קודקודים; שמירת כל האורכים וגדלי הזוויות.',
      tip: 'כל הכבוד! בדקת שלוש טרנספורמציות על שלושה מצולעים שונים. חפיפה דורשת התאמה של המצולע כולו, לא רק צלע אחת או מראה דומה.',
      cue: 'אפשר לחזור ולחקור שוב', btn: 'שחק שוב ↻', finalLead: 'בהזזה, בסיבוב ובשיקוף, ובהתאמה שנקבעה בין הקודקודים:',
      formula: m('ABCD ≅ RSPQ ⇒ AB = RS, ∠A = ∠R') + ' · הזזה, סיבוב ושיקוף שומרים אורכים וזוויות; הגדלה שאינה פי 1 אינה שומרת חפיפה.'
    }
  ];

  window.NoamGame.boot({
    slug: 'congruent-polygons-transformations-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'הזזת כל קודקודי המצולע', math: 'D(−2, 1) → D′(2, 3)' },
      { step: 3, name: 'ספירה מקודקוד אל הדמות שלו', math: 'B(5, 4) → B′(9, 2)' },
      { step: 5, name: 'סיבוב סביב מרכז ובכיוון נתון', math: '(3, 1) → (−1, 3)' },
      { step: 7, name: 'התאמת צלעות וזוויות בשיקוף', math: 'ABCD ≅ RSPQ' },
      { step: 9, name: 'היפוך כיוון בשיקוף', math: 'A′B′ = AB = 3' },
      { step: 10, name: 'שמירת מידות ברצף טרנספורמציות', math: '8 → 8, 110° → 110°' }
    ]
  });
}());
