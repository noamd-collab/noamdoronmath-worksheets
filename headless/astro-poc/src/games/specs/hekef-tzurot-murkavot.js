/** היקף של צורות מורכבות: מגרעת פינתית, צלעות חסרות, ביטוי אלגברי ומסלול בצירים. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402;
  var GOOD = '#1d7a46', ORANGE = '#9a3412', AMBER = '#ffedd5';
  function clamp(value, low, high) { return Math.max(low, Math.min(high, Math.round(value))); }
  function attrs(node, values) {
    Object.keys(values).forEach(function (key) { node.setAttribute(key, String(values[key])); });
  }
  function label(id, x, y, value, size, colour) {
    return '<text id="' + id + '" x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 17) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function handle(id, name, low, high, value) {
    return '<g class="perimHandle" id="' + id + '" tabindex="0" role="slider" aria-label="' + name + '" aria-valuemin="' + low
      + '" aria-valuemax="' + high + '" aria-valuenow="' + value + '" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="dot" r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function focusStyle() {
    return '<style>.perimHandle:focus-visible{outline:none}.perimHandle:focus-visible .dot{stroke:#b45309;stroke-width:7}</style>';
  }
  function place(node, x, y, value, text) {
    attrs(node, { transform: 'translate(' + x + ' ' + y + ')', 'aria-valuenow': value, 'aria-valuetext': text });
  }
  /** Keyboard: arrows move, Home/End jump, Enter or Space confirms. */
  function keys(node, onArrow, onEdge, check) {
    node.addEventListener('keydown', function (event) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(event.key) >= 0) { event.preventDefault(); onArrow(event.key); }
      else if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); onEdge(event.key); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); check(); }
    });
  }
  function sign(key) { return (key === 'ArrowUp' || key === 'ArrowRight') ? 1 : -1; }
  /** Plus/minus buttons and a keyboard-operable value for each item. */
  function ctrls(ctx, prefix, items, hint) {
    var html = '<style>.perimVal:focus-visible{outline:3px solid #b45309;outline-offset:2px}</style>'
      + '<div class="sceneStrip" style="padding:10px;gap:8px;flex-wrap:wrap">';
    items.forEach(function (it) {
      html += '<b>' + it.name + '</b><div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
        + '<button type="button" id="' + prefix + it.k + 'Minus" aria-label="הקטן את ' + it.name + ' באחת" style="min-width:44px;min-height:44px">−</button>'
        + '<bdi data-v="' + it.k + '" class="var math perimVal" role="spinbutton" tabindex="0" aria-label="' + it.name
        + '" aria-valuemin="' + it.low + '" aria-valuemax="' + it.high + '" aria-valuenow="' + it.get() + '" style="min-width:36px;min-height:44px">' + it.get() + '</bdi>'
        + '<button type="button" id="' + prefix + it.k + 'Plus" aria-label="הגדל את ' + it.name + ' באחת" style="min-width:44px;min-height:44px">+</button>'
        + '</div></div>';
    });
    html += '<span style="font-size:13px;width:100%">' + hint + '</span><span data-live role="status" aria-live="polite" style="width:100%"></span></div>';
    var box = ctx.extra(html);
    ctx.register(prefix + 'Controls', box);
    items.forEach(function (it) {
      box.querySelector('#' + prefix + it.k + 'Minus').addEventListener('click', function () { it.set(it.get() - 1); });
      box.querySelector('#' + prefix + it.k + 'Plus').addEventListener('click', function () { it.set(it.get() + 1); });
      keys(box.querySelector('[data-v="' + it.k + '"]'), function (key) { it.set(it.get() + sign(key)); },
        function (key) { it.set(key === 'Home' ? it.low : it.high); }, function () { box.check(); });
    });
    box.sync = function (live) {
      items.forEach(function (it) {
        var node = box.querySelector('[data-v="' + it.k + '"]');
        node.textContent = String(it.get());
        node.setAttribute('aria-valuenow', it.get());
      });
      if (live) box.querySelector('[data-live]').textContent = live;
    };
    return box;
  }
  function confirmButton(ctx, prefix, text, check) {
    var b = ctx.button(text, check, { id: prefix + 'Check', target: prefix + 'Check' });
    b.style.minHeight = '48px'; b.style.minWidth = '44px';
    b.setAttribute('aria-label', text);
    return b;
  }
  function success(ctx, text) {
    ctx.note(text, 'good'); ctx.sfx('correct'); ctx.burst(12); ctx.solved();
  }
  function fail(ctx, text) { ctx.sfx('error'); ctx.note(text); }

  function notchScene(ctx) {
    var cw = 3, ch = 2, seen = {}, done = false, U = 28, L = 40, T = 40, box, knob;
    function gx(v) { return L + U * v; }
    function gy(v) { return T + U * v; }
    ctx.draw(focusStyle()
      + '<rect x="' + L + '" y="' + T + '" width="280" height="196" fill="none" stroke="' + ORANGE + '" stroke-width="2" stroke-dasharray="6 4"/>'
      + '<polygon id="nShape" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="5" stroke-linejoin="round"/>'
      + label('nW', gx(5), gy(7) + 24, '10') + label('nH', L - 16, gy(3.5) + 6, '7')
      + label('nFull', 355, 120, 'P = 34', 17, ORANGE)
      + handle('nHandle', 'פינת המגרעת; חיצים מזיזים, Home מאפס, Enter או רווח בודקים', 1, 5, cw));
    function points() {
      return [[0, 0], [10 - cw, 0], [10 - cw, ch], [10, ch], [10, 7], [0, 7]].map(function (p) { return gx(p[0]) + ',' + gy(p[1]); }).join(' ');
    }
    function render() {
      var sum = [10 - cw, ch, cw, 7 - ch, 10, 7], total = sum.reduce(function (a, b) { return a + b; }, 0);
      attrs(ctx.el('nShape'), { points: points() });
      place(knob, gx(10 - cw), gy(ch), cw, 'מגרעת ברוחב ' + cw + ' ובגובה ' + ch + '; היקף ' + total);
      ctx.caption('היקף הצורה: ' + m(sum.join(' + ') + ' = ' + total));
      box.sync('מגרעת ' + cw + ' על ' + ch + '; היקף ' + total);
      ctx.note('היקף המלבן המלא: ' + m('2(10 + 7) = 34') + '. שנה את גודל המגרעת ובדוק מה קורה להיקף. נדרשות שתי מגרעות שונות.');
    }
    function set(w, h) {
      if (done) return;
      cw = clamp(w, 1, 5); ch = clamp(h, 1, 4); seen[cw + ',' + ch] = 1; render();
    }
    function check() {
      if (done) return;
      if (Object.keys(seen).length < 2) { fail(ctx, 'בנה לפחות שתי מגרעות בגדלים שונים, ובדוק אם ההיקף משתנה.'); return; }
      done = true;
      success(ctx, 'ההיקף נשאר ' + m('34') + ' ושווה ל־' + m('2(10 + 7)') + '. צלעות המגרעת מחליפות בדיוק את האורך שנחתך.');
      ctx.say('מגרעת בפינה לא משנה את ההיקף. הולכים סביב אותה דרך.', { mood: 'happy' });
    }
    box = ctrls(ctx, 'notch', [
      { k: 'w', name: 'רוחב המגרעת', low: 1, high: 5, get: function () { return cw; }, set: function (v) { set(v, ch); } },
      { k: 'h', name: 'גובה המגרעת', low: 1, high: 4, get: function () { return ch; }, set: function (v) { set(cw, v); } }
    ], 'גרירה, כפתורים או חיצים. בידית: שמאלה ולמעלה מגדילים את המגרעת, Home מאפס, Enter או רווח בודקים.');
    box.check = check;
    knob = ctx.el('nHandle');
    keys(knob, function (key) {
      if (key === 'ArrowLeft') set(cw + 1, ch); else if (key === 'ArrowRight') set(cw - 1, ch);
      else if (key === 'ArrowDown') set(cw, ch + 1); else set(cw, ch - 1);
    }, function () { set(3, 2); }, check);
    ctx.drag(knob, { move: function (x, y) { set(10 - (x - L) / U, (y - T) / U); }, end: function () { set(cw, ch); } });
    confirmButton(ctx, 'notch', 'ראיתי: ההיקף לא משתנה', check);
    render(); seen = {};
  }

  function missingScene(ctx) {
    var t = 4, r = 3, done = false, U = 18, L = 36, T = 44, box, kt, kr;
    function gx(v) { return L + U * v; }
    function gy(v) { return T + U * v; }
    var pts = [[0, 0], [7, 0], [7, 3], [12, 3], [12, 8], [0, 8]].map(function (p) { return gx(p[0]) + ',' + gy(p[1]); }).join(' ');
    ctx.draw(focusStyle()
      + '<polygon points="' + pts + '" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="4" stroke-linejoin="round"/>'
      + '<line id="mT" y1="' + (T - 14) + '" y2="' + (T - 14) + '" x1="' + L + '" stroke="' + ORANGE + '" stroke-width="4"/>'
      + '<line id="mR" x1="' + (gx(12) + 16) + '" x2="' + (gx(12) + 16) + '" y1="' + gy(3) + '" stroke="' + ORANGE + '" stroke-width="4"/>'
      + label('mTl', 100, T - 22, '?', 17, ORANGE) + label('mRl', gx(12) + 40, 100, '?', 17, ORANGE)
      + label('mB', gx(6), gy(8) + 22, '12') + label('mL', L - 14, gy(4) + 6, '8')
      + label('mNh', gx(9.5), gy(3) - 6, '5', 16) + label('mNv', gx(7) - 12, gy(1.5) + 6, '3', 16)
      + handle('mTh', 'צלע עליונה חסרה; ימינה מגדיל, שמאלה מקטין; Enter או רווח בודקים', 1, 17, t)
      + handle('mRh', 'צלע ימנית חסרה; למטה מגדיל, למעלה מקטין; Enter או רווח בודקים', 1, 12, r));
    function render() {
      var total = 12 + 8 + t + 3 + 5 + r;
      attrs(ctx.el('mT'), { x2: gx(t) });
      attrs(ctx.el('mR'), { y2: gy(3 + r) });
      attrs(ctx.el('mTl'), { x: gx(t / 2) }); ctx.el('mTl').textContent = String(t);
      attrs(ctx.el('mRl'), { y: gy(3 + r / 2) + 6 }); ctx.el('mRl').textContent = String(r);
      place(kt, gx(t), T - 14, t, 'צלע עליונה ' + t); place(kr, gx(12) + 16, gy(3 + r), r, 'צלע ימנית ' + r);
      ctx.caption('הסכום הנוכחי: ' + m('12 + 8 + ' + t + ' + 3 + 5 + ' + r + ' = ' + total));
      box.sync('עליונה ' + t + ', ימנית ' + r + '; סכום ' + total);
      ctx.note('נתונים: תחתית 12, שמאל 8, מגרעת 5 על 3. מצא את הצלע העליונה ואת הצלע הימנית, ואז בדוק.');
    }
    function setT(v) { if (!done) { t = clamp(v, 1, 17); render(); } }
    function setR(v) { if (!done) { r = clamp(v, 1, 12); render(); } }
    function check() {
      if (done) return;
      if (t === 17) { fail(ctx, 'חיברת ' + m('12 + 5') + '. הצלע העליונה היא מה שנשאר מהרוחב 12 אחרי המגרעת: חיסור, ' + m('12 − 5') + '.'); return; }
      if (r === 11) { fail(ctx, 'חיברת ' + m('8 + 3') + '. הצלע הימנית היא מה שנשאר מהגובה 8: חיסור, ' + m('8 − 3') + '.'); return; }
      if (t !== 7 || r !== 5) { fail(ctx, 'יש צלעות שלא סומנו. העליונה היא ' + m('12 − 5') + ' והימנית ' + m('8 − 3') + '. הצלע החסרה היא הרוחב או הגובה הכולל פחות החלקים האחרים.'); return; }
      done = true;
      success(ctx, 'נכון: ' + m('12 − 5 = 7') + ' ו־' + m('8 − 3 = 5') + '. ההיקף: ' + m('12 + 8 + 7 + 3 + 5 + 5 = 40') + '.');
      ctx.say('מצאנו את הצלעות שלא סומנו, וספרנו גם את צלעות המגרעת.', { mood: 'happy' });
    }
    box = ctrls(ctx, 'miss', [
      { k: 't', name: 'הצלע העליונה', low: 1, high: 17, get: function () { return t; }, set: setT },
      { k: 'r', name: 'הצלע הימנית', low: 1, high: 12, get: function () { return r; }, set: setR }
    ], 'גרירת הידיות, כפתורים או חיצים. Tab עובר בין הצלעות, Enter או רווח בודקים.');
    box.check = check;
    kt = ctx.el('mTh'); kr = ctx.el('mRh');
    keys(kt, function (key) { setT(t + sign(key)); }, function (key) { setT(key === 'Home' ? 1 : 17); }, check);
    keys(kr, function (key) { setR(r + (key === 'ArrowDown' || key === 'ArrowRight' ? 1 : -1)); }, function (key) { setR(key === 'Home' ? 1 : 12); }, check);
    ctx.drag(kt, { move: function (x) { setT((x - L) / U); } });
    ctx.drag(kr, { move: function (x, y) { setR((y - T) / U - 3); } });
    confirmButton(ctx, 'miss', 'בדוק את הצלעות', check);
    render();
  }

  function algebraScene(ctx) {
    var x = 1, a = 1, b = 0, phase = 0, done = false, U = 20, L = 40, T = 20, box, knob;
    function gx(v) { return L + U * v; }
    function gy(v) { return T + U * v; }
    var table = '';
    for (var i = 1; i <= 8; i++) {
      table += label('aX' + i, 90 + 40 * (i - 1), 206, i, 14) + label('aP' + i, 90 + 40 * (i - 1), 230, 2 * i + 22, 14)
        + label('aE' + i, 90 + 40 * (i - 1), 254, '', 14);
    }
    ctx.draw(focusStyle()
      + '<polygon id="aShape" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="4" stroke-linejoin="round"/>'
      + '<rect id="aCol" y="188" width="40" height="76" fill="' + AMBER + '"/>'
      + '<text x="22" y="206" font-size="13" text-anchor="middle" font-family="Secular One, sans-serif" fill="' + PAL.ink + '">x</text>'
      + '<text x="22" y="230" font-size="13" text-anchor="middle" font-family="Secular One, sans-serif" fill="' + PAL.ink + '">P</text>'
      + '<text x="22" y="254" font-size="13" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" fill="' + ORANGE + '">ax+b</text>'
      + table + label('aW', 100, gy(6) + 22, 'x + 5') + label('aL', L - 14, gy(3) + 6, '6')
      + label('aN2', 100, 100, '', 15) + handle('aHandle', 'ערך x; ימינה מגדיל, שמאלה מקטין; Enter או רווח בודקים', 1, 8, x));
    function render() {
      var w = x + 5, p = [[0, 0], [w - 2, 0], [w - 2, 3], [w, 3], [w, 6], [0, 6]];
      attrs(ctx.el('aShape'), { points: p.map(function (q) { return gx(q[0]) + ',' + gy(q[1]); }).join(' ') });
      attrs(ctx.el('aW'), { x: gx(w / 2) });
      attrs(ctx.el('aCol'), { x: 70 + 40 * (x - 1) });
      for (var k = 1; k <= 8; k++) {
        var node = ctx.el('aE' + k), v = a * k + b;
        node.textContent = String(v);
        node.setAttribute('fill', v === 2 * k + 22 ? GOOD : ORANGE);
      }
      place(knob, gx(w), gy(6), x, 'x שווה ' + x);
      ctx.caption(m('P = ' + a + 'x + ' + b) + ' · בהצבה ' + m('x = ' + x + ': ' + (a * x + b)));
      box.sync('x ' + x + ', ביטוי ' + a + 'x + ' + b);
      ctx.note(phase === 0 ? 'מצלעות הצורה: ' + m('2(x + 5 + 6)') + '. בנה ביטוי ' + m('ax + b') + ' שמתאים לכל הטבלה (ירוק אומר שהערך נכון), ואז בדוק.'
        : 'הביטוי נכון. הצב ' + m('x = 3') + ' וחשב את ההיקף, ואז בדוק.');
    }
    function setX(v) { if (!done) { x = clamp(v, 1, 8); render(); } }
    function setA(v) { if (!done) { a = clamp(v, 0, 6); render(); } }
    function setB(v) { if (!done) { b = clamp(v, 0, 30); render(); } }
    function check() {
      if (done) return;
      if (phase === 0) {
        if (a === 2 && b === 11) { fail(ctx, 'הכפלת רק את ' + m('x + 5') + ' ושכחת צלעות. ההיקף הוא ' + m('2(x + 5 + 6)') + ': הכפל גם את ה־6.'); return; }
        if (a === 1) { fail(ctx, 'יש שתי צלעות ברוחב ' + m('x + 5') + ' ושתי צלעות לגובה. כפל ב־2 חל גם על ה־x.'); return; }
        if (a !== 2 || b !== 22) { fail(ctx, 'הביטוי לא מתאים לכל ערכי הטבלה. השווה את השורה האחרונה לשורת P: ' + m('2(x + 11) = 2x + 22') + '.'); return; }
        phase = 1; ctx.sfx('correct'); render(); return;
      }
      if (x !== 3) { fail(ctx, 'הצב ' + m('x = 3') + ': הזז את הידית או לחץ על הכפתורים עד ש־x שווה 3.'); return; }
      done = true;
      success(ctx, 'ההיקף: ' + m('2x + 22') + '. בהצבה: ' + m('2 · 3 + 22 = 28') + '.');
      ctx.say('אוספים איברים דומים: ההיקף הוא ביטוי, ובהצבה מקבלים מספר.', { mood: 'happy' });
    }
    box = ctrls(ctx, 'alg', [
      { k: 'x', name: 'x', low: 1, high: 8, get: function () { return x; }, set: setX },
      { k: 'a', name: 'מקדם של x', low: 0, high: 6, get: function () { return a; }, set: setA },
      { k: 'b', name: 'קבוע', low: 0, high: 30, get: function () { return b; }, set: setB }
    ], 'גרירת ידית x, כפתורים או חיצים. Home ו־End קופצים לקצוות, Enter או רווח בודקים.');
    box.check = check;
    knob = ctx.el('aHandle');
    keys(knob, function (key) { setX(x + sign(key)); }, function (key) { setX(key === 'Home' ? 1 : 8); }, check);
    ctx.drag(knob, { move: function (px) { setX((px - L) / U - 5); } });
    confirmButton(ctx, 'alg', 'בדוק', check);
    render();
  }

  function pathScene(ctx) {
    var px = 3, py = 4, ans = 16, done = false, U = 30, L = 50, B = 290, box, knob;
    function gx(v) { return L + U * v; }
    function gy(v) { return B - U * v; }
    var grid = '';
    for (var i = 0; i <= 8; i++) {
      grid += '<line x1="' + gx(i) + '" y1="' + gy(0) + '" x2="' + gx(i) + '" y2="' + gy(8) + '" stroke="#d6d3d1" stroke-width="1"/>'
        + '<line x1="' + gx(0) + '" y1="' + gy(i) + '" x2="' + gx(8) + '" y2="' + gy(i) + '" stroke="#d6d3d1" stroke-width="1"/>';
      if (i % 2 === 0) grid += label('gx' + i, gx(i), B + 20, i, 13) + label('gy' + i, L - 14, gy(i) + 5, i, 13);
    }
    ctx.draw(focusStyle() + grid
      + '<polygon id="pShape" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="4" stroke-linejoin="round"/>'
      + label('pTag', 330, 60, '', 16, ORANGE)
      + handle('pHandle', 'קודקוד נע; חיצים מזיזים צעד אחד, Home מאפס, Enter או רווח בודקים', 1, 8, py));
    function render() {
      var pts = [[0, 0], [8, 0], [8, 3], [px, 3], [px, py], [0, py]];
      attrs(ctx.el('pShape'), { points: pts.map(function (q) { return gx(q[0]) + ',' + gy(q[1]); }).join(' ') });
      ctx.el('pTag').textContent = '(' + px + ', ' + py + ')';
      place(knob, gx(px), gy(py), py, 'קודקוד בנקודה ' + px + ' פסיק ' + py);
      ctx.caption('אורכי הצעדים: ' + m('8 + 3 + ' + (8 - px) + ' + ' + (py - 3) + ' + ' + px + ' + ' + py));
      box.sync('קודקוד (' + px + ', ' + py + '), היקף שנבחר ' + ans);
      ctx.note('הצמד את הקודקוד אל ' + m('(5, 6)') + ', חבר את אורכי הצעדים ובחר את ההיקף.');
    }
    function setP(x, y) { if (!done) { px = clamp(x, 1, 7); py = clamp(y, 4, 8); render(); } }
    function setAns(v) { if (!done) { ans = clamp(v, 0, 60); render(); } }
    function check() {
      if (done) return;
      if (px !== 5 || py !== 6) { fail(ctx, 'הקודקוד עוד לא ב־' + m('(5, 6)') + '. הזז אותו עד שהקואורדינטות מתאימות.'); return; }
      if (ans === 39) { fail(ctx, 'זה השטח, כלומר כמה משבצות בפנים. היקף הוא הדרך מסביב: מחברים אורכי צלעות.'); return; }
      if (ans === 25) { fail(ctx, 'שכחת אחד מהצעדים באורך 3. ספור כל קטע בדרך, גם את צלעות הכניסה.'); return; }
      if (ans === 14) { fail(ctx, 'זה חצי היקף. ההיקף הוא כל הדרך מסביב, ' + m('2(8 + 6)') + '.'); return; }
      if (ans !== 28) { fail(ctx, 'חבר את שישה הצעדים: ' + m('8 + 3 + 3 + 3 + 5 + 6') + '.'); return; }
      done = true;
      success(ctx, 'ההיקף: ' + m('8 + 3 + 3 + 3 + 5 + 6 = 28') + ', כמו ' + m('2(8 + 6)') + '.');
      ctx.say('אפשר לעקוב אחרי המסלול צעד אחרי צעד, או להשתמש במלבן החיצוני.', { mood: 'happy' });
    }
    box = ctrls(ctx, 'path', [
      { k: 'x', name: 'שמאלה וימינה', low: 1, high: 7, get: function () { return px; }, set: function (v) { setP(v, py); } },
      { k: 'y', name: 'למעלה ולמטה', low: 4, high: 8, get: function () { return py; }, set: function (v) { setP(px, v); } },
      { k: 'p', name: 'ההיקף שבחרת', low: 0, high: 60, get: function () { return ans; }, set: setAns }
    ], 'גרירת הקודקוד, כפתורים או חיצים. Enter או רווח בודקים.');
    box.check = check;
    knob = ctx.el('pHandle');
    keys(knob, function (key) {
      if (key === 'ArrowLeft') setP(px - 1, py); else if (key === 'ArrowRight') setP(px + 1, py);
      else if (key === 'ArrowUp') setP(px, py + 1); else setP(px, py - 1);
    }, function () { setP(3, 4); }, check);
    ctx.drag(knob, { move: function (x, y) { setP((x - L) / U, (B - y) / U); } });
    confirmButton(ctx, 'path', 'בדוק מסלול והיקף', check);
    render();
  }

  var steps = [
    {
      mode: 'intro', tA: 'היקף של צורות מורכבות',
      sub: 'צלעות חסרות, מגרעת בפינה וביטוי אלגברי: ארבע תחנות.',
      tip: 'שלום, אני אליהו. היקף הוא הדרך מסביב. נמצא את הצלעות שלא סומנו ונחבר את כולן.',
      emoji: '🧵', eq: m('P = 2(a + b)'),
      note: 'בצורה עם פינות ישרות, צלע חסרה היא הפרש בין האורך הכולל לחלקים האחרים. כל האורכים באותה יחידה.',
      cue: 'נלך סביב הצורות צעד אחרי צעד', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'המגרעת לא משנה',
      sub: 'שנה את המגרעת בגרירה, בכפתורים או בחיצים. אשר בכפתור, ב־Enter או ברווח אחרי שתי מגרעות שונות.',
      tip: 'מלבן 10 על 7 עם מגרעת בפינה. עקוב אחרי ההיקף של הצורה ושל המלבן המלא.',
      aspect: [W, 290], alt: 'מלבן עשר על שבע עם מגרעת בפינה העליונה הימנית. ידית משנה את רוחב המגרעת ואת גובהה, וההיקף נשאר שלושים וארבע.',
      cue: 'בנה שתי מגרעות שונות', cueDone: 'ההיקף נשאר 34. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'notchControls', text: 'שנה את המגרעת פעמיים, בגרירה, בכפתורים או בחיצים, ואשר.' }, setup: notchScene
    },
    {
      mode: 'quiz', tA: 'מגרעת בפינת מלבן',
      sub: 'מלבן ' + m('10 × 7') + ' ס״מ. חתכו מפינתו מלבן קטן ' + m('4 × 3') + ' ס״מ. מה היקף הצורה שנשארה?',
      tip: 'עבור סביב הצורה וספור כל קטע, גם את צלעות הכניסה.',
      btn: 'המשך ←', win: 'נכון. מגרעת בפינה משאירה את ההיקף כהיקף המלבן המלא.',
      wrongSay: 'עבור סביב הצורה ובדוק שלא פספסת קטע, ושאתה שואל על היקף ולא על שטח.',
      opts: [
        { t: m('27') + ' ס״מ', f: 'זה ' + m('34 − 7') + '. שכחת את שתי צלעות המגרעת, 4 ו־3.' },
        { t: m('34') + ' ס״מ', c: true, f: 'נכון: ' + m('2(10 + 7) = 34') + '. הצלעות: ' + m('10 + 4 + 4 + 3 + 6 + 7 = 34') + '.' },
        { t: m('58') + ' ס״מ', f: 'זה השטח: ' + m('10 · 7 − 4 · 3 = 58') + '. כאן שואלים על היקף, הדרך מסביב.' },
        { t: m('24') + ' ס״מ', f: 'חיברת רק את המספרים שבשאלה: ' + m('10 + 7 + 4 + 3') + '. יש צלעות שלא סומנו.' }
      ],
      hints: ['הצלעות של הצורה: 10, 4, 4, 3, 6, 7.', 'אפשר גם להשתמש בהיקף המלבן המלא.']
    },
    {
      mode: 'scene', tA: 'מצא את הצלעות החסרות',
      sub: 'גרור את הידיות, לחץ על הכפתורים או השתמש בחיצים עד שהצלעות נכונות. אשר בכפתור, ב־Enter או ברווח.',
      tip: 'צורת L: תחתית 12, שמאל 8, מגרעת 5 על 3. שתי צלעות אינן מסומנות.',
      aspect: [W, 330], alt: 'צורת אל עם תחתית שתים עשרה, צד שמאלי שמונה ומגרעת חמש על שלוש. הצלע העליונה והצלע הימנית חסרות ונשלטות בידיות.',
      cue: 'מצא את שתי הצלעות החסרות', cueDone: 'ההיקף 40. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'missControls', text: 'הצלע החסרה היא הרוחב או הגובה הכולל פחות החלקים האחרים.' }, setup: missingScene
    },
    {
      mode: 'quiz', tA: 'צלע חסרה בחיסור',
      sub: 'צורת L: הרוחב הכולל 14, הגובה הכולל 9, והמגרעת בפינה העליונה ' + m('6') + ' רוחב על ' + m('4') + ' גובה. מה אורך הצלע העליונה?',
      tip: 'הצלע העליונה היא מה שנשאר מהרוחב אחרי המגרעת.',
      btn: 'המשך ←', win: 'נכון. הצלע החסרה מחושבת בחיסור.',
      wrongSay: 'הצלע החסרה היא מה שנשאר מהרוחב הכולל אחרי החלק שכבר ידוע.',
      opts: [
        { t: m('20'), f: 'חיברת ' + m('14 + 6') + '. מה שנשאר מהרוחב מחשבים בחיסור, לא בחיבור.' },
        { t: m('6'), f: 'זה רוחב המגרעת, לא הצלע העליונה.' },
        { t: m('5'), f: 'זו הצלע האנכית החסרה, ' + m('9 − 4') + ', לא העליונה.' },
        { t: m('8'), c: true, f: 'נכון: ' + m('14 − 6 = 8') + '.' }
      ],
      hints: ['הרוחב הכולל הוא 14, והמגרעת תופסת 6 ממנו.', 'חשב ' + m('14 − 6') + '.']
    },
    {
      mode: 'scene', tA: 'ההיקף כביטוי אלגברי',
      sub: 'בחר x בגרירה, בכפתורים או בחיצים, ובנה את הביטוי. אשר בכפתור, ב־Enter או ברווח, ואז הצב x שווה 3.',
      tip: 'צורת L: תחתית x + 5, שמאל 6, מגרעת פינתית 2 על 3. ההיקף כולל ערכים שונים של x.',
      aspect: [W, 270], alt: 'צורת אל שרוחבה x ועוד חמש וגובהה שש, עם מגרעת בפינה. טבלה מראה את ההיקף עבור x מאחד עד שמונה.',
      cue: 'בנה ביטוי להיקף והצב x שווה 3', cueDone: 'ההיקף 2x + 22, ובהצבה 28. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'algControls', text: 'ההיקף הוא ' + m('2(x + 5 + 6)') + '. פתח סוגריים ואסוף איברים דומים.' }, setup: algebraScene
    },
    {
      mode: 'quiz', tA: 'היקף מלבן עם משתנה',
      sub: 'אורך מלבן ' + m('x + 3') + ' ורוחבו ' + m('5') + '. מה ההיקף?',
      tip: 'ההיקף הוא שתי צלעות באורך ' + m('x + 3') + ' ושתי צלעות באורך ' + m('5') + '.',
      btn: 'המשך ←', win: 'נכון. הכפל ב־2 חל על כל האיברים בסוגריים.',
      wrongSay: 'ההיקף מכיל שתי צלעות מכל סוג. הכפל חל גם על ה־x וגם על ה־3.',
      opts: [
        { t: m('2x + 13'), f: 'הכפלת את x אבל לא את 3: ' + m('2x + 3 + 10') + '. כפול 2 חל גם על ה־3.' },
        { t: m('x + 8'), f: 'זה חצי היקף: אורך ועוד רוחב.' },
        { t: m('2x + 16'), c: true, f: 'נכון: ' + m('2(x + 3) + 2 · 5 = 2x + 6 + 10 = 2x + 16') + '.' },
        { t: m('5x + 15'), f: 'זה השטח: ' + m('5(x + 3)') + '. כאן שואלים על היקף.' }
      ],
      hints: ['כתוב ' + m('2(x + 3) + 2 · 5') + '.', 'פתח סוגריים ואסוף את המספרים.']
    },
    {
      mode: 'quiz', tA: 'מהיקף למשתנה',
      sub: 'להיקף של צורת L יש הביטוי ' + m('2x + 18') + ', וההיקף הוא ' + m('30') + '. מה x?',
      tip: 'כתוב משוואה, החסר את 18 משני האגפים וחלק במקדם של x.',
      btn: 'המשך ←', win: 'נכון. פתרת את משוואת ההיקף.',
      wrongSay: 'פתור בשני שלבים: חיסור הקבוע, ואז חלוקה במקדם של x.',
      opts: [
        { t: m('12'), f: 'זה ' + m('2x') + '. צריך עוד לחלק ב־2.' },
        { t: m('15'), f: 'חילקת את 30 ב־2 ושכחת להחסיר את 18 לפני החלוקה.' },
        { t: m('6'), c: true, f: 'נכון: ' + m('2x + 18 = 30') + ', ' + m('2x = 12') + ', ' + m('x = 6') + '.' },
        { t: m('3'), f: 'חילקת 12 ב־4. המקדם של x הוא 2.' }
      ],
      hints: ['החסר 18 משני האגפים.', 'אחרי החיסור נשאר ' + m('2x = 12') + '.']
    },
    {
      mode: 'scene', tA: 'מסלול במערכת צירים',
      sub: 'הזז את הקודקוד בגרירה, בכפתורים או בחיצים אל (5, 6) ובחר את ההיקף. אשר בכפתור, ב־Enter או ברווח.',
      tip: 'המצולע הוא (0,0), (8,0), (8,3), (5,3), (5,6), (0,6). בצעדים שלו כל הצלעות אופקיות או אנכיות.',
      aspect: [W, 320], alt: 'מערכת צירים עם מצולע בעל פינות ישרות. קודקוד נע קובע את צורת המצולע, ומתחת מוצגים אורכי הצעדים.',
      cue: 'הצמד את הקודקוד ובחר היקף', cueDone: 'ההיקף 28. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'pathControls', text: 'הצמד את הקודקוד לנקודה (5, 6), ואז חבר את אורכי הצעדים.' }, setup: pathScene
    },
    {
      mode: 'quiz', tA: 'היקף מצולע בצירים',
      sub: 'מצולע בקודקודים ' + m('(0,0), (8,0), (8,3), (5,3), (5,6), (0,6)') + '. מה ההיקף?',
      tip: 'חשב את אורך כל צעד בין קודקוד לקודקוד, ואז חבר.',
      btn: 'המשך ←', win: 'נכון. שישה צעדים, והיקף 28.',
      wrongSay: 'ספור שישה צעדים, וחשוב שמבקשים היקף ולא שטח.',
      opts: [
        { t: m('39'), f: 'זה השטח: ' + m('8 · 6 − 3 · 3 = 39') + '. היקף הוא הדרך מסביב.' },
        { t: m('25'), f: 'שכחת אחת מצלעות באורך 3.' },
        { t: m('14'), f: 'זה חצי היקף.' },
        { t: m('28'), c: true, f: 'נכון: ' + m('8 + 3 + 3 + 3 + 5 + 6 = 28') + ', כמו ' + m('2(8 + 6)') + '.' }
      ],
      hints: ['הצעדים: 8, 3, 3, 3, 5, 6.', 'אפשר גם להשתמש בהיקף המלבן ' + m('8 × 6') + '.']
    },
    {
      mode: 'quiz', tA: 'יחידות לפני חיבור',
      sub: 'מלבן באורך ' + m('1.5') + ' מ׳ וברוחב ' + m('80') + ' ס״מ. מה ההיקף בס״מ?',
      tip: 'המר את המטרים לסנטימטרים לפני החיבור.',
      btn: 'לסיכום ←', win: 'נכון. המרת יחידות קודם, ואז היקף.',
      wrongSay: 'המר קודם לאותה יחידה, ואז חבר את כל ארבע הצלעות.',
      opts: [
        { t: m('230') + ' ס״מ', f: 'זה חצי היקף: ' + m('150 + 80') + '. צריך להכפיל ב־2.' },
        { t: m('163') + ' ס״מ', f: 'חיברת 1.5 ו־80 בלי להמיר: ' + m('2(1.5 + 80) = 163') + '. המר קודם 1.5 מ׳ ל־150 ס״מ.' },
        { t: m('310') + ' ס״מ', f: 'חיברת רק שלוש צלעות: ' + m('150 + 80 + 80') + '.' },
        { t: m('460') + ' ס״מ', c: true, f: 'נכון: ' + m('1.5') + ' מ׳ הם 150 ס״מ, ' + m('2(150 + 80) = 460') + '.' }
      ],
      hints: ['1.5 מ׳ שווים ל־150 ס״מ.', 'חשב ' + m('2(150 + 80)') + '.']
    },
    {
      mode: 'finish', tA: 'הולכים סביב הצורה',
      sub: 'מצאת צלעות חסרות, ראית שמגרעת בפינה לא משנה את ההיקף, וכתבת היקף כביטוי.',
      tip: 'כל הכבוד! ספור כל צלע בדרך, חשב צלע חסרה בחיסור, והמר יחידות לפני חיבור.',
      cue: 'אפשר לתרגל שוב או לחזור לדף הנושא', btn: 'שחק שוב ↻',
      finalLead: 'היקף הוא סכום כל הצלעות בדרך מסביב. בצורה עם פינות ישרות מוצאים צלעות חסרות בחיסור. מגרעת בפינה לא משנה את ההיקף.',
      formula: 'מלבן חיצוני: ' + m('P = 2(a + b)') + ' · דוגמה לביטוי: ' + m('P = 2x + 22')
    }
  ];
  window.NoamGame.boot({
    slug: 'hekef-tzurot-murkavot', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'היקף צורה עם מגרעת בפינה', math: '2(10 + 7) = 34' },
      { step: 4, name: 'מציאת צלע חסרה בחיסור', math: '14 − 6 = 8' },
      { step: 6, name: 'היקף כביטוי אלגברי', math: '2(x + 3) + 2 · 5 = 2x + 16' },
      { step: 7, name: 'פתרון משוואת היקף', math: '2x + 18 = 30' },
      { step: 9, name: 'היקף מצולע במערכת צירים', math: '8 + 3 + 3 + 3 + 5 + 6 = 28' },
      { step: 10, name: 'המרת יחידות לפני חיבור', math: '2(150 + 80) = 460' }
    ]
  });
}());
