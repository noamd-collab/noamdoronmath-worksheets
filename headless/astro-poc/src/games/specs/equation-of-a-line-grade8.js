/** מוצאים משוואה לישר: נקודה ושיפוע, שתי נקודות, שיפוע שברי, בדיקת נקודה ובעיה מילולית. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 340, H = 370, U = 22, GX = 40, GY = 30;
  var BAD = '#b91c1c', ORANGE = '#92400e';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function num(v) { return v < 0 ? '−' + Math.abs(v) : String(v); }
  function pair(x, y) { return '(' + num(x) + ', ' + num(y) + ')'; }
  function px(v) { return GX + U * (v + 4); }
  function py(v) { return GY + U * (8 - v); }
  function attrs(el, values) { Object.keys(values).forEach(function (key) { el.setAttribute(key, values[key]); }); }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var r = a % b; a = b; b = r; } return a || 1; }
  function rational(n, d) { if (d < 0) { n = -n; d = -d; } var g = gcd(n, d); return { n: n / g, d: d / g }; }
  function bdi(text) { return '<bdi class="math" dir="ltr">' + text + '</bdi>'; }
  function mathText(x, y, text, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 11) + '" fill="' + (colour || PAL.ink) + '" text-anchor="' + (anchor || 'middle') + '">' + text + '</text>';
  }
  function fractionHtml(n, d) {
    var r = rational(n, d);
    if (r.d === 1) return bdi(num(r.n));
    return '<span dir="ltr" class="math" style="display:inline-flex;vertical-align:middle;flex-direction:column;text-align:center;line-height:1.25;margin:0 3px;font-family:Secular One,sans-serif"><span>' + num(r.n) + '</span><span style="border-top:1.5px solid currentColor;padding:1px 4px">' + r.d + '</span></span>';
  }
  function eqText(slope, b) {
    var co = slope === 1 ? '' : slope === -1 ? '−' : num(slope);
    return 'y = ' + co + 'x' + (b ? (b > 0 ? ' + ' : ' − ') + Math.abs(b) : '');
  }
  function equationHtml(sn, sd, bn, bd) {
    var s = rational(sn, sd), b = rational(bn, bd);
    if (s.n === 0) return bdi('y = ') + fractionHtml(b.n, b.d);
    var co = s.d === 1 && Math.abs(s.n) === 1 ? bdi(s.n < 0 ? '−' : '') : fractionHtml(s.n, s.d);
    return bdi('y = ') + co + bdi('x') + (b.n ? bdi(b.n > 0 ? ' + ' : ' − ') + fractionHtml(Math.abs(b.n), b.d) : '');
  }
  function grid() {
    var path = '', html = '<defs><clipPath id="lg"><rect x="' + GX + '" y="' + GY + '" width="' + (12 * U) + '" height="' + (14 * U) + '"/></clipPath></defs><rect x="' + GX + '" y="' + GY + '" width="' + (12 * U) + '" height="' + (14 * U) + '" fill="#fff" stroke="' + PAL.line + '"/>';
    var t;
    for (t = -4; t <= 8; t++) path += 'M' + px(t) + ' ' + GY + 'V' + py(-6) + ' ';
    for (t = -6; t <= 8; t++) path += 'M' + GX + ' ' + py(t) + 'H' + px(8) + ' ';
    html += '<path d="' + path + '" fill="none" stroke="' + PAL.line + '" stroke-width="0.7"/><path d="M' + GX + ' ' + py(0) + 'H' + (px(8) + 8) + ' M' + px(0) + ' ' + py(-6) + 'V' + (GY - 8) + '" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>';
    for (t = -4; t <= 8; t++) if (t) html += mathText(px(t), py(0) + 14, num(t), 9);
    for (t = -6; t <= 8; t++) if (t) html += mathText(px(0) - 5, py(t) + 3, num(t), 9, PAL.ink, 'end');
    return html + mathText(px(8) + 18, py(0) + 4, 'x', 14) + mathText(px(0) + 12, GY - 12, 'y', 14);
  }
  function lineMarkup(id, colour) { return '<line id="' + id + '" stroke="' + colour + '" stroke-width="3" clip-path="url(#lg)"/>'; }
  function setLine(el, slope, b) { attrs(el, { x1: px(-4), y1: py(-4 * slope + b), x2: px(8), y2: py(8 * slope + b) }); }
  function dot(x, y, label, colour, dx, dy) {
    return '<circle cx="' + px(x) + '" cy="' + py(y) + '" r="5" fill="' + colour + '" stroke="#fff" stroke-width="2"/>' + mathText(px(x) + (dx || 10), py(y) + (dy || -8), label, 12, colour, 'start');
  }
  function handleMarkup(id, label) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" style="cursor:grab"><circle r="24" fill="transparent"/><circle class="hv" r="9" fill="' + ORANGE + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function focusRing(handle) {
    var ring = handle.querySelector('.hv');
    handle.addEventListener('focus', function () { ring.setAttribute('stroke', PAL.ink); ring.setAttribute('stroke-width', '4'); });
    handle.addEventListener('blur', function () { ring.setAttribute('stroke', '#fff'); ring.setAttribute('stroke-width', '3'); });
  }
  function stepperHtml(keys, labels) {
    return '<div class="stepper" dir="ltr" style="margin-top:8px;gap:8px;flex-wrap:wrap">' + keys.map(function (key, i) {
      return '<div class="unit" dir="ltr" style="gap:6px;padding:6px"><bdi class="math var" dir="ltr">' + key + '</bdi>'
        + '<button type="button" data-key="' + key + '" data-d="-1" aria-label="הקטן את ' + labels[i] + '" style="min-width:44px;min-height:44px">−</button>'
        + '<bdi class="var math" dir="ltr" data-value="' + key + '" style="min-width:30px" aria-live="polite"></bdi>'
        + '<button type="button" data-key="' + key + '" data-d="1" aria-label="הגדל את ' + labels[i] + '" style="min-width:44px;min-height:44px">+</button></div>';
    }).join('') + '</div>';
  }
  function bigBtn(id, label, aria, pressed) {
    return '<button type="button" id="' + id + '" aria-label="' + aria + '"' + (pressed === undefined ? '' : ' aria-pressed="' + pressed + '"') + ' style="min-height:44px;min-width:44px;padding:0 12px">' + label + '</button>';
  }
  function arrowKey(event) { return { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key]; }

  /* שלב 1 ו־2: ידית על ציר y קובעת את b */
  function wireB(ctx, handle, panel, getB, setB) {
    focusRing(handle);
    handle.addEventListener('keydown', function (event) {
      var d = arrowKey(event);
      if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); setB(event.key === 'Home' ? -6 : 8, true); return; }
      if (!d) return;
      event.preventDefault(); setB(getB() + d[0] + d[1], true);
    });
    ctx.drag(handle, { move: function (x, y) { setB(Math.round(8 - (y - GY) / U), false); }, end: function () { setB(getB(), true); } });
    panel.querySelectorAll('[data-d]').forEach(function (node) { node.addEventListener('click', function () { setB(getB() + Number(node.getAttribute('data-d')), true); }); });
  }
  function bHandleAttrs(handle, b) {
    attrs(handle, { transform: 'translate(' + px(0) + ' ' + py(b) + ')', 'aria-valuemin': -6, 'aria-valuemax': 8, 'aria-valuenow': b, 'aria-valuetext': m('b = ' + num(b)), 'aria-orientation': 'vertical' });
  }

  function pointSlopeScene(ctx) {
    var b = 0, done = false;
    ctx.draw(grid() + lineMarkup('ln', PAL.main) + dot(2, 1, 'P(2, 1)', PAL.good, 10, -8) + handleMarkup('hb', 'הידית של b על ציר וואי; חצים מעלים או מורידים יחידה אחת'));
    var h = ctx.el('hb');
    var panel = ctx.extra('<div class="sceneStrip"><b>משוואת הישר שלך</b><div data-eq dir="ltr" style="font:18px Secular One,sans-serif"></div><b>הצבת הנקודה P</b><div data-sub dir="ltr" style="font:16px Secular One,sans-serif"></div></div>' + stepperHtml(['b'], ['b']));
    ctx.register('bControls', panel);
    function update(acted) {
      setLine(ctx.el('ln'), 3, b); bHandleAttrs(h, b);
      panel.querySelector('[data-eq]').innerHTML = bdi(eqText(3, b));
      var v = 6 + b;
      panel.querySelector('[data-sub]').innerHTML = bdi('3 · 2 ' + (b < 0 ? '− ' + Math.abs(b) : '+ ' + b) + ' = ' + num(v) + (v === 1 ? ' = 1 ✓' : ' ≠ 1 ✗'));
      panel.querySelector('[data-value="b"]').textContent = num(b);
      if (b === -5) {
        ctx.note('נכון: ' + m('1 = 3 · 2 + b') + ' ולכן ' + m('b = −5') + '. הישר ' + m('y = 3x − 5') + ' עובר ב־' + m('(2, 1)') + ': ' + m('3 · 2 − 5 = 1') + '.', 'good');
        if (acted && !done) { done = true; ctx.sfx('correct'); ctx.solved(); }
      } else if (b === 1) ctx.note('לקחת את ' + m('y = 1') + ' של הנקודה בתור ' + m('b') + '. זה ' + m('b') + ' רק כש־' + m('x = 0') + '.');
      else if (b === 7) ctx.note('הוספת ' + m('3 · 2') + ' במקום לחסר: ' + m('b = y − m · x = 1 − 6') + '.');
      else ctx.note('הישר חייב לעבור דרך ' + m('P(2, 1)') + '. הצב ' + m('x = 2') + ' ו־' + m('y = 1') + ' ופתור את ' + m('1 = 3 · 2 + b') + '.');
    }
    function setB(v, acted) { b = clamp(v, -6, 8); update(acted); }
    wireB(ctx, h, panel, function () { return b; }, setB);
    update(false);
  }

  function twoPointScene(ctx) {
    var b = 0, mixed = false, showA = false, showB = false, done = false;
    ctx.draw(grid() + lineMarkup('ln', PAL.main) + dot(1, 5, 'A(1, 5)', PAL.good, -8, -9).replace('start', 'end') + dot(3, 9, 'B(3, 9)', PAL.good, 10, -8) + handleMarkup('hb', 'הידית של b על ציר וואי; חצים מעלים או מורידים יחידה אחת'));
    var h = ctx.el('hb');
    var panel = ctx.extra('<div class="sceneStrip"><b>חישוב השיפוע</b><div data-slope dir="ltr" style="font:16px Secular One,sans-serif"></div><b>המשוואה שלך</b><div data-eq dir="ltr" style="font:18px Secular One,sans-serif"></div><div data-check dir="ltr" style="font:15px Secular One,sans-serif"></div></div>'
      + '<div dir="ltr" style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:8px">'
      + bigBtn('ordSame', 'אותו סדר', 'חיסור באותו סדר במונה ובמכנה', 'true') + bigBtn('ordMix', 'סדר מעורב', 'חיסור בסדר מעורב במונה ובמכנה', 'false')
      + bigBtn('chkA', 'בדוק A', 'בדוק את נקודה איי', 'false') + bigBtn('chkB', 'בדוק B', 'בדוק את נקודה בי', 'false') + '</div>' + stepperHtml(['b'], ['b']));
    ctx.register('twoControls', panel);
    function evalPt(x, y, s) { var v = s * x + b; return bdi(s + ' · ' + x + (b < 0 ? ' − ' + Math.abs(b) : ' + ' + b) + ' = ' + num(v) + (v === y ? ' = ' + y + ' ✓' : ' ≠ ' + y + ' ✗')); }
    function update(acted) {
      var s = mixed ? -2 : 2;
      setLine(ctx.el('ln'), s, b); bHandleAttrs(h, b);
      panel.querySelector('[data-slope]').innerHTML = bdi(mixed ? 'm = (9 − 5) ÷ (1 − 3) = −2' : 'm = (9 − 5) ÷ (3 − 1) = 2');
      panel.querySelector('[data-eq]').innerHTML = bdi(eqText(s, b));
      panel.querySelector('[data-value="b"]').textContent = num(b);
      panel.querySelector('#ordSame').setAttribute('aria-pressed', String(!mixed));
      panel.querySelector('#ordMix').setAttribute('aria-pressed', String(mixed));
      panel.querySelector('#chkA').setAttribute('aria-pressed', String(showA));
      panel.querySelector('#chkB').setAttribute('aria-pressed', String(showB));
      panel.querySelector('[data-check]').innerHTML = (showA ? 'A: ' + evalPt(1, 5, s) : '') + (showA && showB ? '<br>' : '') + (showB ? 'B: ' + evalPt(3, 9, s) : '');
      if (!mixed && b === 3) {
        ctx.note('נכון: ' + m('m = 4 ÷ 2 = 2') + ', ' + m('5 = 2 · 1 + b') + ' ולכן ' + m('b = 3') + '. הישר ' + m('y = 2x + 3') + ' עובר דרך שתי הנקודות.', 'good');
        if (acted && !done) { done = true; ctx.sfx('correct'); ctx.solved(); }
      } else if (mixed) ctx.note('בשיפוע חיסרת ' + m('9 − 5') + ' במונה אבל ' + m('1 − 3') + ' במכנה. אותו סדר בשניהם. לחץ על ' + m('B') + ' כדי לראות שהישר מחמיץ אותה.');
      else ctx.note('מצאת ' + m('m = 2') + '. עכשיו קבע את ' + m('b') + ' כך שהישר יעבור דרך ' + m('A(1, 5)') + ' וגם דרך ' + m('B(3, 9)') + ', ובדוק את שתיהן.');
    }
    function setB(v, acted) { b = clamp(v, -6, 8); update(acted); }
    wireB(ctx, h, panel, function () { return b; }, setB);
    panel.querySelector('#ordSame').addEventListener('click', function () { mixed = false; update(true); });
    panel.querySelector('#ordMix').addEventListener('click', function () { mixed = true; update(true); });
    panel.querySelector('#chkA').addEventListener('click', function () { showA = !showA; update(true); });
    panel.querySelector('#chkB').addEventListener('click', function () { showB = !showB; update(true); });
    update(false);
  }

  function fractionScene(ctx) {
    var run = 1, rise = 1, done = false;
    ctx.draw(grid() + lineMarkup('ln', PAL.main) + '<polyline id="stp" fill="none" stroke="' + ORANGE + '" stroke-width="2" stroke-dasharray="5 4"/>' + dot(2, 0, 'A(2, 0)', PAL.good, -8, -9).replace('start', 'end') + dot(6, 2, 'B(6, 2)', PAL.good, 10, -9) + handleMarkup('hp', 'ידית הצעד; חצים משנים את הצעד ימינה ולמעלה'));
    var h = ctx.el('hp');
    var panel = ctx.extra('<div class="sceneStrip"><b>הצעד מ־A</b><div data-step dir="ltr" style="font:16px Secular One,sans-serif"></div><div data-slope dir="ltr"></div><div data-b dir="ltr"></div><div data-eq dir="ltr" style="font:18px Secular One,sans-serif"></div><div data-check dir="ltr" style="font:15px Secular One,sans-serif"></div></div>' + stepperHtml(['run', 'rise'], ['הצעד ימינה', 'הצעד למעלה']));
    ctx.register('fracControls', panel);
    function update(acted) {
      var s = rational(rise, run), bn = -2 * rise;
      setLine(ctx.el('ln'), rise / run, bn / run);
      attrs(ctx.el('stp'), { points: px(2) + ',' + py(0) + ' ' + px(2 + run) + ',' + py(0) + ' ' + px(2 + run) + ',' + py(rise) });
      attrs(h, { transform: 'translate(' + px(2 + run) + ' ' + py(rise) + ')', 'aria-valuemin': 1, 'aria-valuemax': 6, 'aria-valuenow': run, 'aria-valuetext': m('Δx = ' + run + ', Δy = ' + num(rise)) });
      panel.querySelector('[data-step]').innerHTML = bdi(String(run)) + ' ימינה, ' + bdi(num(rise)) + ' למעלה';
      panel.querySelector('[data-slope]').innerHTML = bdi('m = ') + fractionHtml(rise, run);
      panel.querySelector('[data-b]').innerHTML = bdi('b = 0 − ') + fractionHtml(rise, run) + bdi(' · 2 = ') + fractionHtml(bn, run);
      panel.querySelector('[data-eq]').innerHTML = equationHtml(rise, run, bn, run);
      panel.querySelector('[data-check]').innerHTML = bdi('x = 6: ') + fractionHtml(4 * rise, run) + (4 * rise === 2 * run ? bdi(' = 2 ✓') : bdi(' ≠ 2 ✗'));
      panel.querySelector('[data-value="run"]').textContent = String(run);
      panel.querySelector('[data-value="rise"]').textContent = num(rise);
      if (run === 2 * rise) {
        ctx.note('נכון: ' + m('m = 2 ÷ 4') + ' שווה לחצי. ' + m('b = 0 − (1 ÷ 2) · 2 = −1') + ', והישר ' + m('y = x ÷ 2 − 1') + ' עובר ב־' + m('(6, 2)') + '.', 'good');
        if (acted && !done) { done = true; ctx.sfx('correct'); ctx.solved(); }
      } else if (rise === 2 * run) ctx.note('השיפוע הפוך: ' + m('Δx ÷ Δy') + ' במקום ' + m('Δy ÷ Δx') + '. הגובה מחולק ברוחב.');
      else ctx.note('הצעד צריך להגיע אל ' + m('B(6, 2)') + ': ארבע יחידות ימינה ושתי יחידות למעלה, או כל צעד באותו יחס.');
    }
    function setStep(r, u, acted) { run = clamp(r, 1, 6); rise = clamp(u, -6, 8); update(acted); }
    focusRing(h);
    h.addEventListener('keydown', function (event) { var d = arrowKey(event); if (!d) return; event.preventDefault(); setStep(run + d[0], rise + d[1], true); });
    ctx.drag(h, { move: function (x, y) { setStep(Math.round((x - GX) / U - 4) - 2, Math.round(8 - (y - GY) / U), false); }, end: function () { setStep(run, rise, true); } });
    panel.querySelectorAll('[data-d]').forEach(function (node) { node.addEventListener('click', function () { var d = Number(node.getAttribute('data-d')); if (node.getAttribute('data-key') === 'run') setStep(run + d, rise, true); else setStep(run, rise + d, true); }); });
    update(false);
  }

  function cupsScene(ctx) {
    var n = 1, seen0 = false, seen10 = false, done = false, X0 = 40, Y0 = 340, SX = 28, SY = 7.5;
    function cx(v) { return X0 + SX * v; }
    function cy(v) { return Y0 - SY * v; }
    var svgHtml = '<rect x="' + X0 + '" y="' + cy(40) + '" width="' + (SX * 10) + '" height="' + (SY * 40) + '" fill="#fff" stroke="' + PAL.line + '"/>', t, path = '';
    for (t = 0; t <= 10; t++) { path += 'M' + cx(t) + ' ' + cy(0) + 'V' + cy(40) + ' '; svgHtml += mathText(cx(t), Y0 + 15, String(t), 10); }
    for (t = 0; t <= 40; t += 10) { path += 'M' + X0 + ' ' + cy(t) + 'H' + cx(10) + ' '; svgHtml += mathText(X0 - 6, cy(t) + 4, String(t), 10, PAL.ink, 'end'); }
    svgHtml += '<path d="' + path + '" fill="none" stroke="' + PAL.line + '" stroke-width="0.7"/><path d="M' + X0 + ' ' + cy(0) + 'H' + cx(10) + ' M' + X0 + ' ' + cy(0) + 'V' + cy(40) + '" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + '<line x1="' + cx(0) + '" y1="' + cy(8) + '" x2="' + cx(10) + '" y2="' + cy(38) + '" stroke="' + PAL.main + '" stroke-width="3"/>'
      + '<circle cx="' + cx(2) + '" cy="' + cy(14) + '" r="5" fill="' + PAL.good + '" stroke="#fff" stroke-width="2"/>' + mathText(cx(2) + 9, cy(14) + 14, '(2, 14)', 11, PAL.good, 'start')
      + '<circle cx="' + cx(5) + '" cy="' + cy(23) + '" r="5" fill="' + PAL.good + '" stroke="#fff" stroke-width="2"/>' + mathText(cx(5) + 9, cy(23) + 14, '(5, 23)', 11, PAL.good, 'start')
      + mathText(X0 + 140, Y0 + 32, 'n', 14) + mathText(X0 + 10, cy(40) - 6, 'h', 14, PAL.ink, 'start')
      + '<g id="hn" tabindex="0" role="slider" aria-label="מספר הכוסות n; חצים משנים כוס אחת" style="cursor:grab"><circle r="24" fill="transparent"/><circle class="hv" r="9" fill="' + ORANGE + '" stroke="#fff" stroke-width="3"/></g>';
    ctx.draw(svgHtml);
    var h = ctx.el('hn');
    var panel = ctx.extra('<div class="sceneStrip"><b>הישר דרך שתי המדידות</b><div dir="ltr" style="font:16px Secular One,sans-serif">' + bdi('m = (23 − 14) ÷ (5 − 2) = 3') + '<br>' + bdi('14 = 3 · 2 + b, b = 8') + '</div><b>הגובה בערימה</b><div data-h dir="ltr" style="font:18px Secular One,sans-serif"></div></div>' + stepperHtml(['n'], ['מספר הכוסות']));
    ctx.register('cupControls', panel);
    function update(acted) {
      var hh = 3 * n + 8;
      attrs(h, { transform: 'translate(' + cx(n) + ' ' + cy(hh) + ')', 'aria-valuemin': 0, 'aria-valuemax': 10, 'aria-valuenow': n, 'aria-valuetext': m('n = ' + n + ', h = ' + hh) });
      panel.querySelector('[data-h]').innerHTML = bdi('h = 3 · ' + n + ' + 8 = ' + hh);
      panel.querySelector('[data-value="n"]').textContent = String(n);
      if (n === 0) seen0 = true;
      if (n === 10) seen10 = true;
      if (seen0 && seen10) {
        ctx.note('המשוואה ' + m('h = 3n + 8') + ' עובדת בכל נקודה: ' + m('n = 0') + ' נותן ' + m('b = 8') + ', ו־' + m('n = 10') + ' נותן ' + m('38') + '.', 'good');
        if (acted && !done) { done = true; ctx.sfx('correct'); ctx.solved(); }
      } else ctx.note('הזז את ' + m('n') + ' אל ' + m('0') + ' ואחר כך אל ' + m('10') + '. ב־' + m('n = 0') + ' רואים את ' + m('b') + ', ובכל כוס נוספת הגובה עולה ב־' + m('3') + '.');
    }
    function setN(v, acted) { n = clamp(v, 0, 10); update(acted); }
    focusRing(h);
    h.addEventListener('keydown', function (event) {
      var d = arrowKey(event);
      if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); setN(event.key === 'Home' ? 0 : 10, true); return; }
      if (!d) return;
      event.preventDefault(); setN(n + d[0] + d[1], true);
    });
    ctx.drag(h, { move: function (x) { setN(Math.round((x - X0) / SX), false); }, end: function () { setN(n, true); } });
    panel.querySelectorAll('[data-d]').forEach(function (node) { node.addEventListener('click', function () { setN(n + Number(node.getAttribute('data-d')), true); }); });
    update(false);
  }

  var steps = [
    {
      mode: 'intro', tA: 'מוצאים משוואה לישר', sub: 'נקודה ושיפוע, או שתי נקודות — כל אחד קובע ישר.',
      tip: 'שלום, אני אליהו. נחשב ' + m('m') + ', אחר כך ' + m('b') + ', ובסוף נבדוק בהצבה.',
      emoji: '📈', eq: m('y = mx + b'), note: m('m') + ' הוא השיפוע, ו־' + m('b') + ' הוא גובה הנקודה ' + m('(0, b)') + '. משתי נקודות: ' + m('m = (y₂ − y₁) ÷ (x₂ − x₁)') + '.',
      cue: 'מוכן למצוא משוואות?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'נקודה ושיפוע', sub: 'הישר עובר ב־' + m('P(2, 1)') + ' והשיפוע ' + m('3') + '. קבע את ' + m('b') + ' בגרירת הידית, בכפתורי ' + m('+') + ' ו־' + m('−') + ' או בחצי המקלדת.',
      tip: 'הצב את שיעורי הנקודה במשוואה ' + m('y = 3x + b') + ' וגלה מה ' + m('b') + ' צריך להיות.',
      aspect: [W, H], alt: 'רשת עם הנקודה P ששיעוריה שניים ואחד, ישר בשיפוע שלוש וידית על ציר וואי שקובעת את b',
      cue: 'קבע את b כך שהישר יעבור דרך P', cueDone: 'הישר נקבע ונבדק. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'bControls', text: 'הזז את הידית בגרירה, בכפתורים או בחיצים עד שהישר עובר דרך ' + m('P') + '.' }, setup: pointSlopeScene
    },
    {
      mode: 'quiz', tA: 'ישר מנקודה ושיפוע', sub: 'ישר עובר ב־' + m('(1, 5)') + ' והשיפוע שלו ' + m('−2') + '. מהי משוואתו?',
      tip: 'הצב ' + m('x = 1') + ' ו־' + m('y = 5') + ' ב־' + m('y = −2x + b') + '.', btn: 'המשך ←',
      win: 'נכון. הצבת את הנקודה ומצאת את b.', wrongSay: 'הצב את הנקודה במשוואה ובדוק את הסימן.',
      opts: [
        { t: m('y = −2x + 7'), c: true, f: 'נכון: ' + m('b = 5 − (−2) · 1 = 7') + '. בדיקה: ' + m('−2 · 1 + 7 = 5') + '.' },
        { t: m('y = −2x + 5'), f: 'לקחת את ' + m('y = 5') + ' של הנקודה בתור ' + m('b') + '. זה ' + m('b') + ' רק כש־' + m('x = 0') + '.' },
        { t: m('y = −2x + 3'), f: 'חיברת ' + m('5 + (−2) · 1') + ' במקום לחסר. ' + m('b = y − m · x') + ' נותן ' + m('5 − (−2)') + '.' },
        { t: m('y = 2x + 3'), f: 'הפכת את סימן השיפוע. השיפוע נתון ' + m('−2') + ' והישר צריך לרדת.' }
      ], hints: ['איזה משוואה צריך לפתור כדי למצוא את ' + m('b') + '?', m('5 = −2 · 1 + b') + '. מה ' + m('b') + '?']
    },
    {
      mode: 'scene', tA: 'ישר משתי נקודות', sub: 'מצא את הישר דרך ' + m('A(1, 5)') + ' ו־' + m('B(3, 9)') + '. בחר סדר חיסור בכפתורים, קבע את ' + m('b') + ' בגרירה, בכפתורי ' + m('+') + ' ו־' + m('−') + ' או בחיצים, ובדוק את שתי הנקודות.',
      tip: 'בשיפוע מחסרים באותו סדר במונה ובמכנה. אחר כך מציבים נקודה ומוצאים את ' + m('b') + '.',
      aspect: [W, H], alt: 'רשת עם שתי הנקודות A ו־B, ישר ביניהן וידית על ציר וואי שקובעת את b',
      cue: 'בחר סדר עקבי וקבע את b', cueDone: 'המשוואה נכונה בשתי הנקודות. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'twoControls', text: 'בחר אותו סדר חיסור, קבע את ' + m('b') + ' בגרירה, בכפתורים או בחיצים, ובדוק את ' + m('A') + ' ואת ' + m('B') + '.' }, setup: twoPointScene
    },
    {
      mode: 'quiz', tA: 'משוואה משתי נקודות', sub: 'הישר עובר דרך ' + m('(3, 4)') + ' ו־' + m('(5, 10)') + '. מהי משוואתו?',
      tip: 'חשב שיפוע, הצב נקודה, ואז בדוק את שתי הנקודות.', btn: 'המשך ←',
      win: 'נכון. חישבת שיפוע, מצאת b ובדקת.', wrongSay: 'בדוק את סדר החיסור ואת ההצבה בשתי הנקודות.',
      opts: [
        { t: m('y = 3x − 5'), c: true, f: 'נכון: ' + m('m = 6 ÷ 2 = 3') + ', ' + m('b = 4 − 9 = −5') + '. בדיקה: ' + m('3 · 5 − 5 = 10') + '.' },
        { t: m('y = 3x + 4'), f: 'לקחת את ' + m('y = 4') + ' בתור ' + m('b') + '. אבל ' + m('3 · 5 + 4 = 19') + ' ולא ' + m('10') + '.' },
        { t: m('y = −3x + 13'), f: 'חיסרת ' + m('10 − 4') + ' אבל ' + m('3 − 5') + ', ולכן קיבלת ' + m('−3') + '. הישר עובר ב־' + m('(3, 4)') + ' אך ' + m('−3 · 5 + 13 = −2') + ', לא ' + m('10') + '.' },
        { t: m('y = ⅓x + 3'), f: 'היפכת את השיפוע וחילקת ' + m('2 ÷ 6') + '. השיפוע הוא הפרש הגבהים חלקי הפרש האורכים: ' + m('6 ÷ 2') + '.' }
      ], hints: ['מצא קודם ' + m('Δy') + ' ואת ' + m('Δx') + ' באותו סדר.', m('m = 6 ÷ 2') + '. עכשיו הצב ' + m('(3, 4)') + '.']
    },
    {
      mode: 'scene', tA: 'שיפוע שברי', sub: 'הישר עובר דרך ' + m('A(2, 0)') + ' ו־' + m('B(6, 2)') + '. בנה צעד מ־' + m('A') + ' בגרירת הידית, בכפתורי ' + m('+') + ' ו־' + m('−') + ' או בחיצים.',
      tip: 'הצעד ימינה הוא ' + m('Δx') + ' והצעד למעלה הוא ' + m('Δy') + '. השיפוע הוא ' + m('Δy ÷ Δx') + '.',
      aspect: [W, H], alt: 'רשת עם הנקודה A, הנקודה B, צעד מקווקו ישר ימינה ולמעלה מ־A וישר שעובר דרכו',
      cue: 'בנה צעד שמגיע אל B', cueDone: 'השיפוע חצי והישר עובר ב־B. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'fracControls', text: 'שנה את הצעד ימינה ולמעלה בגרירה, בכפתורים או בחיצים עד שהישר עובר דרך ' + m('B') + '.' }, setup: fractionScene
    },
    {
      mode: 'quiz', tA: 'האם הנקודה על הישר?', sub: 'הישר הוא ' + m('y = −x + 6') + '. איזו נקודה נמצאת עליו?',
      tip: 'נקודה על הישר מקיימת את המשוואה. הצב ' + m('x') + ' וחשב את ' + m('y') + '.', btn: 'המשך ←',
      win: 'נכון. הנקודה מקיימת את המשוואה.', wrongSay: 'הצב את שני השיעורים ובדוק אם מתקבל שוויון.',
      opts: [
        { t: m('(2, 4)'), c: true, f: 'נכון: ' + m('−2 + 6 = 4') + ', וזה שיעור ' + m('y') + ' של הנקודה.' },
        { t: m('(3, −3)'), f: 'הסכום ' + m('3 + (−3) = 0') + ' במקום ' + m('6') + '. הצבה נותנת ' + m('−3 + 6 = 3') + ', לא ' + m('−3') + '.' },
        { t: m('(−2, 4)'), f: 'טעות סימן בהצבה: ' + m('−(−2) + 6 = 8') + ', לא ' + m('4') + '.' },
        { t: m('(6, 6)'), f: 'הצבה נותנת ' + m('−6 + 6 = 0') + ', ולא ' + m('6') + '. שיעור ' + m('y') + ' הוא תוצאת המשוואה.' }
      ], hints: ['הצב את שיעור ' + m('x') + ' של כל נקודה ב־' + m('y = −x + 6') + '.', 'השווה את התוצאה לשיעור ' + m('y') + ' שבנקודה.']
    },
    {
      mode: 'scene', tA: 'ערימת כוסות', sub: 'שתי מדידות: שתי כוסות בגובה ' + m('14') + ' ס״מ, וחמש כוסות בגובה ' + m('23') + ' ס״מ. הזז את ' + m('n') + ' בגרירה, בכפתורי ' + m('+') + ' ו־' + m('−') + ' או בחיצים.',
      tip: 'כל כוס נוספת מוסיפה את אותו גובה. זה השיפוע, ו־' + m('b') + ' הוא ערך התחלתי.',
      aspect: [W, H], alt: 'גרף של גובה ערימת כוסות לפי מספר הכוסות, שתי נקודות מדידה וישר דרכן עם ידית שמזיזה את מספר הכוסות',
      cue: 'בקר באפס כוסות ואחר כך בעשר כוסות', cueDone: 'הישר מתאר את כל הערימות. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'cupControls', text: 'הזז את ' + m('n') + ' בגרירה, בכפתורים או בחיצים אל ' + m('0') + ' ואחר כך אל ' + m('10') + '.' }, setup: cupsScene
    },
    {
      mode: 'quiz', tA: 'גובה של עשר כוסות', sub: 'לפי ' + m('h = 3n + 8') + ': כמה ס״מ גובהה ערימה של ' + m('10') + ' כוסות?',
      tip: 'הצב ' + m('n = 10') + ' במשוואה שמצאת.', btn: 'לסיכום ←',
      win: 'נכון. המשוואה נותנת גובה גם למספר שלא נמדד.', wrongSay: 'הצב ' + m('n = 10') + ' בשני האיברים: מקדם ' + m('n') + ' ואיבר חופשי.',
      opts: [
        { t: m('38'), c: true, f: 'נכון: ' + m('h = 3 · 10 + 8 = 38') + ' ס״מ.' },
        { t: m('44'), f: 'לקחת את ' + m('14') + ', המדידה הראשונה, בתור ' + m('b') + '. אבל ' + m('b = 14 − 3 · 2 = 8') + '.' },
        { t: m('46'), f: 'חילקת ' + m('23 ÷ 5') + ' והתעלמת מנקודת ההתחלה. הישר אינו עובר דרך הראשית.' },
        { t: m('83'), f: 'החלפת בין ' + m('m') + ' ל־' + m('b') + ': ' + m('8 · 10 + 3 = 83') + '. השיפוע הוא ' + m('3') + '.' }
      ], hints: ['איזה מספר הוא השיפוע ואיזה הוא ' + m('b') + ' במשוואה?', 'חשב ' + m('3 · 10') + ' ואז הוסף את ' + m('8') + '.']
    },
    {
      mode: 'finish', tA: 'סיימת למצוא משוואות', sub: 'נקודה ושיפוע, שתי נקודות, שיפוע שברי, בדיקת נקודה ובעיה מילולית.',
      tip: 'כל הכבוד. חשב שיפוע, מצא b ובדוק בהצבה את כל הנקודות.',
      cue: 'אפשר לתרגל בבונוס או לשחק שוב', btn: 'שחק שוב ↻', finalLead: 'חשב m, מצא b ובדוק בהצבה את כל הנקודות הנתונות.',
      formula: m('m = (y₂ − y₁) ÷ (x₂ − x₁)') + ' · ' + m('b = y₁ − m · x₁')
    }
  ];

  var VARIANTS = [
    { p: [0, -2], q: [2, 4], c: [2, -2] }, { p: [1, 3], q: [3, 7], c: [2, 1] }, { p: [2, 5], q: [4, 1], c: [-2, 9] },
    { p: [1, 2], q: [3, 8], c: [3, 2] }, { p: [3, 2], q: [3, 7], c: [2, -4] }, { p: [0, 4], q: [4, 0], c: [1, 4] }
  ];

  window.NoamGame.boot({
    slug: 'equation-of-a-line-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'מציאת b מנקודה ושיפוע', math: 'y = −2x + 7' },
      { step: 4, name: 'משוואה משתי נקודות', math: 'y = 3x − 5' },
      { step: 6, name: 'בדיקת נקודה על ישר', math: '(2, 4)' },
      { step: 8, name: 'ישר בבעיה מילולית', math: 'h = 3n + 8' }
    ],
    bonus: {
      label: 'תיקון פתרון תלמיד', closeLabel: 'סגור את התרגול', hint: 'בדוק את הטענה של דנה בהצבה.',
      setup: function (box, ctx) {
        var idx = 0, cur = null;
        box.innerHTML = '<div class="bTitle">תיקון פתרון תלמיד</div><div class="bChip" data-q dir="rtl" style="font-size:16px;max-width:100%;padding:8px"></div>'
          + '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:8px"><button type="button" data-a="ok" style="min-height:44px;min-width:44px;padding:0 12px">דנה צודקת</button><button type="button" data-a="bad" style="min-height:44px;min-width:44px;padding:0 12px">יש טעות במשוואה</button><button type="button" data-a="v" style="min-height:44px;min-width:44px;padding:0 12px">אין צורה y = mx + b</button></div>'
          + '<div class="bOk" data-ok role="status" hidden></div><button type="button" class="bDice" data-next style="min-height:44px;min-width:44px">טענה חדשה ↻</button>';
        var qNode = box.querySelector('[data-q]'), okNode = box.querySelector('[data-ok]');
        function load() {
          var v = VARIANTS[idx % VARIANTS.length], dx = v.q[0] - v.p[0], dy = v.q[1] - v.p[1];
          var fits = function (pt) { return v.c[0] * pt[0] + v.c[1] === pt[1]; };
          cur = { v: v, dx: dx, dy: dy, kind: dx === 0 ? 'v' : (fits(v.p) && fits(v.q) ? 'ok' : 'bad') };
          qNode.innerHTML = 'דנה טוענת שהישר דרך ' + bdi('P' + pair(v.p[0], v.p[1])) + ' ו־' + bdi('Q' + pair(v.q[0], v.q[1])) + ' הוא ' + bdi(eqText(v.c[0], v.c[1])) + '.';
          okNode.hidden = true;
        }
        function explain() {
          var v = cur.v;
          if (cur.kind === 'v') return 'שני ה־' + bdi('x') + ' שווים: ' + bdi('x₁ = x₂ = ' + num(v.p[0])) + '. הישר אנכי, ' + bdi('Δx = 0') + ', והמשוואה היא ' + bdi('x = ' + num(v.p[0])) + '.';
          var s = cur.dy / cur.dx, b = v.p[1] - s * v.p[0];
          if (cur.kind === 'ok') return 'נכון: ' + bdi('m = ' + num(cur.dy) + ' ÷ ' + num(cur.dx) + ' = ' + num(s)) + ', ' + bdi('b = ' + num(b)) + ', והמשוואה מתאימה לשתי הנקודות.';
          var bad = (v.c[0] * v.p[0] + v.c[1] === v.p[1]) ? v.q : v.p;
          return 'נכון: ' + bdi('m = ' + num(cur.dy) + ' ÷ ' + num(cur.dx) + ' = ' + num(s)) + ' ו־' + bdi('b = ' + num(b)) + ', כלומר ' + bdi(eqText(s, b)) + '. הטענה של דנה בנקודה ' + bdi(pair(bad[0], bad[1])) + ': ' + bdi(num(v.c[0] * bad[0] + v.c[1]) + ' ≠ ' + num(bad[1])) + '.';
        }
        box.querySelectorAll('[data-a]').forEach(function (node) {
          node.addEventListener('click', function () {
            var good = node.getAttribute('data-a') === cur.kind;
            okNode.hidden = false; okNode.style.color = good ? PAL.good : BAD;
            okNode.innerHTML = (good ? 'נכון! ' : 'לא מדויק. ') + explain();
            ctx.sfx(good ? 'correct' : 'error');
          });
        });
        box.querySelector('[data-next]').addEventListener('click', function () { idx++; load(); });
        load();
      }
    }
  });
}());
