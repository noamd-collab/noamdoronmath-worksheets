/**
 * שלישיות שקולות — שבר, עשרוני ואחוז. Grade 8, topic 6, an engine game.
 * Every interaction works by drag, by on-screen buttons and by keyboard.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var P = window.NoamGame.palette;
  var INK = P.ink, MAIN = P.main, SOFT = P.soft, LINE = P.line;
  var WARM = '#f59e0b', GOOD = '#1d7a46', FONT = 'Secular One, sans-serif';

  function ofm(n, d) { return m(String(n)) + ' חלקי ' + m(String(d)); }
  function pc(x) { return m(x + '%'); }
  function bdi(x) { return '<bdi dir="ltr">' + x + '</bdi>'; }
  /** A stacked fraction in SVG. */
  function fracSvg(cx, yl, n, d, fs, col) {
    var hw = Math.max(12, Math.max(String(n).length, String(d).length) * fs * 0.32 + 6);
    return '<g font-family="' + FONT + '" font-size="' + fs + '" fill="' + col + '" text-anchor="middle">'
      + '<text x="' + cx + '" y="' + (yl - fs * 0.28) + '">' + n + '</text>'
      + '<line x1="' + (cx - hw) + '" y1="' + yl + '" x2="' + (cx + hw) + '" y2="' + yl + '" stroke="' + col
      + '" stroke-width="' + Math.max(2, fs / 14) + '" stroke-linecap="round"/>'
      + '<text x="' + cx + '" y="' + (yl + fs * 0.92) + '">' + d + '</text></g>';
  }
  function txt(x, y, s, fs, col, anchor) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + fs + '" fill="' + col + '" text-anchor="' + (anchor || 'middle')
      + '" direction="ltr" font-family="' + FONT + '">' + s + '</text>';
  }
  /** A stacked fraction in HTML, for the bonus. */
  function fracHtml(n, d) {
    return '<span dir="ltr" style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;'
      + 'margin:0 4px;font-family:' + FONT + ';line-height:1.25"><span style="border-bottom:2px solid currentColor;'
      + 'padding:0 4px">' + n + '</span><span>' + d + '</span></span>';
  }
  function stepper(items) {
    return '<div class="stepper" dir="ltr" style="align-self:stretch;justify-content:center">'
      + items.map(function (it) {
        return '<button type="button" data-d="' + it[0] + '" aria-label="' + it[1]
          + '" style="min-height:44px;min-width:44px">' + it[2] + '</button>';
      }).join('') + '</div>';
  }
  function focusStyle(id) { return '<style>#' + id + ':focus-visible{stroke:' + INK + ';stroke-width:4}</style>'; }
  function slideAttrs(label, min, max, now) {
    return ' tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + min + '" aria-valuemax="'
      + max + '" aria-valuenow="' + now + '"';
  }
  /** Keyboard and button routes: arrows move by step, Page keys by big, Enter or Space act. */
  function wire(el, box, step, big, change, act) {
    el.addEventListener('keydown', function (e) {
      var k = e.key, d = 0;
      if (k === 'ArrowRight' || k === 'ArrowUp') d = step;
      else if (k === 'ArrowLeft' || k === 'ArrowDown') d = -step;
      else if (k === 'PageUp') d = big;
      else if (k === 'PageDown') d = -big;
      else if (k === 'Home') d = -1e9;
      else if (k === 'End') d = 1e9;
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (act) act(); return; }
      else return;
      e.preventDefault();
      change(d);
    });
    [].forEach.call(box.querySelectorAll('[data-d]'), function (b) {
      b.addEventListener('click', function () { change(Number(b.getAttribute('data-d'))); });
    });
  }
  /** A group of choice buttons; wirePicks stores the choice in sel[group]. */
  function pickHtml(g, lab, arr) {
    return '<div role="group" aria-label="' + lab + '" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;'
      + 'align-items:center"><b style="font-size:12.5px">' + lab + '</b>' + arr.map(function (a) {
        return '<button type="button" data-g="' + g + '" data-v="' + a[0] + '" aria-pressed="false" style="min-height:44px;'
          + 'min-width:44px;padding:6px 14px;border-radius:12px;border:2px solid ' + LINE + ';background:#fff;color:' + INK
          + ';font:inherit;font-weight:700;cursor:pointer">' + a[1] + '</button>';
      }).join('') + '</div>';
  }
  function wirePicks(box, sel, ctx) {
    var all = [].slice.call(box.querySelectorAll('[data-g]'));
    all.forEach(function (b) {
      b.addEventListener('click', function () {
        var g = b.getAttribute('data-g');
        sel[g] = b.getAttribute('data-v');
        all.forEach(function (o) {
          if (o.getAttribute('data-g') !== g) return;
          var on = o === b;
          o.setAttribute('aria-pressed', String(on));
          o.style.background = on ? SOFT : '#fff';
          o.style.borderColor = on ? MAIN : LINE;
        });
        ctx.sfx('click');
      });
    });
  }
  function fmtP(v) { return String(v / 2); }

  /* ---------- scene 1: the hundred squares ---------- */
  function gridScene(ctx) {
    var CS = 22, OX = 160, OY = 34, count = 0, done = false, sel = {}, i, cells = '';
    for (i = 0; i < 100; i++) {
      cells += '<rect x="' + (OX + (i % 10) * CS + 1) + '" y="' + (OY + Math.floor(i / 10) * CS + 1) + '" width="'
        + (CS - 2) + '" height="' + (CS - 2) + '" rx="3" fill="' + SOFT + '" stroke="' + LINE + '" stroke-width="1.2"/>';
    }
    ctx.draw(focusStyle('grab') + fracSvg(70, 130, 7, 20, 38, INK) + txt(70, 205, '= ?', 28, WARM)
      + '<g id="cells">' + cells + '</g><rect id="grab"'
      + slideAttrs('לוח מאה המשבצות: מספר המשבצות הצבועות. חצים משנים משבצת אחת, Page Up ו־Page Down עשר, Enter בודק', 0, 100, 0)
      + ' x="' + OX + '" y="' + OY + '" width="' + (CS * 10) + '" height="' + (CS * 10)
      + '" fill="transparent" style="cursor:crosshair;touch-action:none"/>');
    var rects = [].slice.call(ctx.el('cells').children);
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(3,1fr)">'
      + '<div><b>משבצות</b><span data-v="n">0</span></div><div><b>עשרוני</b><span data-v="d" dir="ltr">0</span></div>'
      + '<div><b>אחוז</b><span data-v="p" dir="ltr">0%</span></div></div>'
      + stepper([['-10', 'הפחת עשר משבצות', '−10'], ['-1', 'הפחת משבצת אחת', '−1'], ['1', 'הוסף משבצת אחת', '+1'],
        ['10', 'הוסף עשר משבצות', '+10']])
      + pickHtml('d', 'עשרוני', [['0.035', bdi('0.035')], ['0.35', bdi('0.35')], ['3.5', bdi('3.5')]])
      + pickHtml('p', 'אחוז', [['7', bdi('7%')], ['20', bdi('20%')], ['35', bdi('35%')]]));
    ctx.register('grid', ctx.el('grab'));
    function render() {
      for (var k = 0; k < 100; k++) rects[k].setAttribute('fill', k < count ? MAIN : SOFT);
      ctx.el('grab').setAttribute('aria-valuenow', count);
      box.querySelector('[data-v="n"]').textContent = String(count);
      box.querySelector('[data-v="d"]').textContent = String(count / 100);
      box.querySelector('[data-v="p"]').textContent = count + '%';
      ctx.caption(m(count + ' ÷ 100 = ' + count / 100 + ' = ' + count + '%'));
      if (!done) ctx.note('צבעתם ' + m(String(count)) + ' משבצות. צריך להראות ' + ofm(7, 20) + ' מהלוח.');
    }
    function set(n) { n = Math.max(0, Math.min(100, n)); if (n !== count) { count = n; ctx.sfx('tick'); render(); } }
    function check() {
      if (done) return;
      if (count !== 35) {
        ctx.note(count === 20 ? m('20') + ' משבצות אינן ' + ofm(7, 20) + '. מה שחשוב הוא היחס: ' + m('7')
          + ' חלקים מתוך ' + m('20') + ', כלומר חמש משבצות לכל חלק.'
          : 'צבעתם ' + m(String(count)) + ' משבצות. מחלקים את הלוח ל־' + m('20') + ' חלקים שווים, ' + m('5')
            + ' משבצות בכל חלק (' + m('20 · 5 = 100') + '), ולוקחים ' + m('7') + ' חלקים.', 'warn');
        ctx.sfx('error');
        return;
      }
      if (sel.d !== '0.35' || sel.p !== '35') {
        ctx.note(sel.d && sel.d !== '0.35' ? m(sel.d) + ' איננו ' + m('35') + ' משבצות מתוך ' + m('100')
          + '. עשרוני של מאית נקרא לפי שתי ספרות אחרי הנקודה.'
          : sel.p && sel.p !== '35' ? pc(sel.p) + ' הם ' + m(sel.p) + ' משבצות מתוך ' + m('100') + '. הלוח מראה ' + m('35') + '.'
            : 'הלוח מראה ' + m('35') + ' משבצות. בחרו גם את העשרוני וגם את האחוז ולחצו "בדיקה".', 'warn');
        ctx.sfx('error');
        return;
      }
      done = true;
      ctx.sfx('correct');
      ctx.burst(18);
      ctx.note(m('7 · 5 = 35') + ' ו־' + m('20 · 5 = 100') + ', לכן ' + ofm(7, 20) + ' = ' + ofm(35, 100) + ' = ' + m('0.35')
        + ' = ' + pc(35) + '.', 'good');
      ctx.say('אותה כמות בשלוש צורות: שבר, עשרוני ואחוז.', { mood: 'happy', attn: true });
      ctx.solved();
    }
    wirePicks(box, sel, ctx);
    ctx.button('בדיקה', check, { id: 'chk' });
    ctx.button('איפוס', function () { done = false; set(0); render(); }, { ghost: true });
    wire(ctx.el('grab'), box, 1, 10, function (d) { set(count + d); }, check);
    function at(x, y) {
      var c = Math.max(0, Math.min(9, Math.floor((x - OX) / CS))), r = Math.max(0, Math.min(9, Math.floor((y - OY) / CS)));
      set(r * 10 + c + 1);
    }
    ctx.drag(ctx.el('grab'), { start: at, move: at });
    render();
  }

  /* ---------- scene 2: a percent that is not whole ---------- */
  function rulerScene(ctx) {
    var GX = 110, GY = 20, GS = 18, TX = 40, TW = 322, TY = 236, v = 0, done = false, sel = {}, i, cells = '', ticks = '';
    for (i = 0; i < 100; i++) {
      var x = GX + (i % 10) * GS + 1, y = GY + Math.floor(i / 10) * GS + 1;
      cells += '<rect x="' + x + '" y="' + y + '" width="' + (GS - 2) + '" height="' + (GS - 2) + '" rx="2" fill="' + SOFT
        + '" stroke="' + LINE + '" stroke-width="1"/><rect x="' + x + '" y="' + y + '" width="' + (GS - 2) / 2 + '" height="'
        + (GS - 2) + '" rx="2" fill="' + WARM + '" opacity="0"/>';
    }
    for (i = 0; i <= 50; i += 10) {
      ticks += '<line x1="' + (TX + i / 50 * TW) + '" y1="' + (TY - 6) + '" x2="' + (TX + i / 50 * TW) + '" y2="' + (TY + 6)
        + '" stroke="' + LINE + '" stroke-width="2"/>' + txt(TX + i / 50 * TW, TY + 26, i + '%', 13, INK);
    }
    ctx.draw(focusStyle('grab') + fracSvg(52, 100, 11, 40, 32, INK) + '<g id="cells">' + cells + '</g>'
      + '<line x1="' + TX + '" y1="' + TY + '" x2="' + (TX + TW) + '" y2="' + TY + '" stroke="' + LINE
      + '" stroke-width="6" stroke-linecap="round"/><line id="fill" x1="' + TX + '" y1="' + TY + '" x2="' + TX + '" y2="' + TY
      + '" stroke="' + MAIN + '" stroke-width="6" stroke-linecap="round"/>' + ticks
      + '<circle id="knob" cx="' + TX + '" cy="' + TY + '" r="13" fill="' + INK + '"/>'
      + '<rect id="grab"' + slideAttrs('סרגל האחוז מאפס עד חמישים. חצים משנים חצי אחוז, Page Up ו־Page Down חמישה אחוזים, Enter בודק', 0, 50, 0)
      + ' x="' + (TX - 20) + '" y="' + (TY - 30) + '" width="' + (TW + 40) + '" height="60" fill="transparent" style="touch-action:none"/>');
    var els = [].slice.call(ctx.el('cells').children);
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(2,1fr)">'
      + '<div><b>אחוז</b><span data-v="p" dir="ltr">0%</span></div><div><b>עשרוני</b><span data-v="d" dir="ltr">0</span></div></div>'
      + stepper([['-2', 'הפחת אחוז אחד', '−1'], ['-1', 'הפחת חצי אחוז', '−0.5'], ['1', 'הוסף חצי אחוז', '+0.5'],
        ['2', 'הוסף אחוז אחד', '+1']])
      + pickHtml('d', 'עשרוני', [['0.0275', bdi('0.0275')], ['0.275', bdi('0.275')], ['2.75', bdi('2.75')]]));
    ctx.register('ruler', ctx.el('grab'));
    function render() {
      var p = v / 2, k;
      for (k = 0; k < 100; k++) {
        els[2 * k].setAttribute('fill', p >= k + 1 ? MAIN : SOFT);
        els[2 * k + 1].setAttribute('opacity', p >= k + 0.5 && p < k + 1 ? '1' : '0');
      }
      var kx = TX + p / 50 * TW;
      ctx.el('fill').setAttribute('x2', kx);
      ctx.el('knob').setAttribute('cx', kx);
      ctx.el('grab').setAttribute('aria-valuenow', p);
      box.querySelector('[data-v="p"]').textContent = fmtP(v) + '%';
      box.querySelector('[data-v="d"]').textContent = String(p / 100);
      ctx.caption(m(fmtP(v) + '% = ' + p / 100));
      if (!done) ctx.note('הסרגל על ' + pc(fmtP(v)) + '. חצי משבצת בלוח היא חצי אחוז.');
    }
    function set(n) { n = Math.max(0, Math.min(100, n)); if (n !== v) { v = n; ctx.sfx('tick'); render(); } }
    function check() {
      if (done) return;
      if (v !== 55) {
        ctx.note(v === 54 ? pc(27) + ' קרוב אך לא שווה: הפער הוא ' + pc('0.5') + ', כלומר חצי משבצת מתוך ' + m('100') + '.'
          : v === 56 ? pc(28) + ' גדול מדי באותה חצי משבצת.'
          : 'חשבו: ' + m('100 ÷ 40 = 2.5') + ', כלומר כל ארבעים הוא ' + pc('2.5') + ', וכפול ' + m('11') + ' מקבלים '
            + pc('27.5') + '. הסרגל על ' + pc(fmtP(v)) + '.', 'warn');
        ctx.sfx('error');
        return;
      }
      if (sel.d !== '0.275') {
        ctx.note(sel.d ? m(sel.d) + ' איננו ' + pc('27.5') + '. ' + m('27.5 ÷ 100 = 0.275') + '.' : 'בחרו גם את העשרוני ולחצו "בדיקה".', 'warn');
        ctx.sfx('error');
        return;
      }
      done = true;
      ctx.sfx('correct');
      ctx.burst(18);
      ctx.note(m('11 ÷ 40 = 0.275') + ' ו־' + m('0.275 · 100 = 27.5') + '. לכן ' + ofm(11, 40) + ' = ' + pc('27.5') + '.', 'good');
      ctx.say('אחוז יכול להיות לא שלם: חצי משבצת הוא חלק אמיתי מהאחוז.', { mood: 'happy', attn: true });
      ctx.solved();
    }
    wirePicks(box, sel, ctx);
    ctx.button('בדיקה', check, { id: 'chk2' });
    wire(ctx.el('grab'), box, 1, 10, function (d) { set(v + d); }, check);
    function at(x) { set(Math.round((x - TX) / TW * 100)); }
    ctx.drag(ctx.el('grab'), { start: at, move: at });
    render();
  }

  /* ---------- scene 3: two places ---------- */
  function shiftScene(ctx) {
    var CW = 46, X0 = 86, CY = 40, N = 5;
    var items = [['05', '0.5', '50'], ['005', '0.05', '5'], ['0005', '0.005', '0.5']];
    var stage = 0, s = 0, reduced = false, done = false, i, cs = '';
    for (i = 0; i < N; i++) {
      cs += '<rect x="' + (X0 + i * CW + 2) + '" y="' + CY + '" width="' + (CW - 4) + '" height="56" rx="8" fill="#fff" stroke="'
        + LINE + '" stroke-width="2"/><text id="c' + i + '" x="' + (X0 + i * CW + CW / 2) + '" y="' + (CY + 40)
        + '" font-size="32" text-anchor="middle" font-family="' + FONT + '" fill="' + INK + '">0</text>';
    }
    ctx.draw(focusStyle('grab') + '<g id="strip">' + cs + '<circle id="pt" cx="' + (X0 + CW) + '" cy="' + (CY + 52)
      + '" r="10" fill="' + WARM + '" stroke="' + INK + '" stroke-width="2"/>'
      + txt(201, 150, 'מזיזים שתי ספרות ימינה', 15, INK) + '<g id="res"></g></g><g id="fr"></g>'
      + '<rect id="grab"' + slideAttrs('הנקודה העשרונית. חצים מזיזים אותה עמדה אחת, Enter בודק או מצמצם', 0, 3, 0)
      + ' x="' + X0 + '" y="' + (CY - 6) + '" width="' + N * CW + '" height="84" fill="transparent" style="touch-action:none;cursor:ew-resize"/>');
    function result(d, k) {
      var pad = (d + '00000').slice(0, N), ip = pad.slice(0, 1 + k).replace(/^0+(?=\d)/, ''), fp = pad.slice(1 + k).replace(/0+$/, '');
      return fp ? ip + '.' + fp : ip;
    }
    function render() {
      var it = items[Math.min(stage, 2)], strip = ctx.el('strip'), fr = ctx.el('fr');
      strip.setAttribute('display', stage < 3 ? '' : 'none');
      fr.innerHTML = stage < 3 ? '' : txt(100, 110, '45%', 34, INK) + txt(160, 110, '=', 34, INK)
        + fracSvg(260, 100, reduced ? 9 : 45, reduced ? 20 : 100, 40, reduced ? GOOD : INK)
        + txt(201, 210, reduced ? 'צומצם בחמש' : 'אפשר לצמצם בחמש', 15, INK);
      if (stage < 3) {
        var pad = (it[0] + '00000').slice(0, N);
        for (var k = 0; k < N; k++) {
          var c = ctx.el('c' + k);
          c.textContent = pad[k];
          c.setAttribute('opacity', k < it[0].length ? '1' : '0.35');
        }
        ctx.el('pt').setAttribute('cx', X0 + (1 + s) * CW);
        ctx.el('res').innerHTML = txt(201, 205, result(it[0], s) + '%', 40, MAIN) + txt(201, 235, 'אחרי ההזזה', 13, INK);
        ctx.caption('המרה ' + m(String(stage + 1)) + ' מתוך ' + m('3') + ': ' + m(it[1] + ' → ' + result(it[0], s) + '%'));
      } else ctx.caption(m(reduced ? '45% = 45 ÷ 100 = 9 ÷ 20' : '45% = 45 ÷ 100'));
      ctx.el('grab').setAttribute('aria-valuenow', s);
      if (!done && stage === 3 && !reduced) ctx.note('מ־' + pc(45) + ' בנו ' + ofm(45, 100) + '. לחצו "צמצם בחמש".');
    }
    function move(d) {
      if (done) return;
      if (stage === 3) { ctx.note('עכשיו צריך לצמצם את השבר. לחצו "צמצם בחמש".', 'warn'); return; }
      var n = Math.max(0, Math.min(3, s + d));
      if (n !== s) { s = n; ctx.sfx('tick'); render(); }
    }
    function check() {
      if (done) return;
      var it = items[Math.min(stage, 2)];
      if (stage === 3) { ctx.note('אפשר לחלק במונה ובמכנה בחמש.', 'warn'); ctx.sfx('error'); return; }
      if (s === 2) {
        ctx.sfx('correct');
        ctx.note(m(it[1]) + ' הופך ל־' + pc(it[2]) + '. הזזת שתי ספרות ימינה, כפל במאה.', 'good');
        stage++; s = 0;
        render();
        return;
      }
      ctx.note(s === 0 ? 'עוד לא הזזתם. אחוז הוא ממאה, ולכן מזיזים שתי ספרות.'
        : m(it[1]) + ' הפך ל־' + pc(result(it[0], s)) + '. ' + (s === 1 ? 'זה קטן מדי פי עשרה.' : 'זה גדול מדי פי עשרה.'), 'warn');
      ctx.sfx('error');
    }
    function reduce() {
      if (done) return;
      if (stage < 3) { ctx.note('קודם ממירים את שלושת העשרוניים.', 'warn'); return; }
      if (reduced) { ctx.note('אי אפשר לצמצם עוד: ' + m('9') + ' ו־' + m('20') + ' אינם מתחלקים יחד באותו מספר.'); return; }
      reduced = true; done = true;
      render();
      ctx.sfx('correct');
      ctx.burst(18);
      ctx.note(m('45 ÷ 5 = 9') + ' ו־' + m('100 ÷ 5 = 20') + '. לכן ' + pc(45) + ' = ' + ofm(9, 20) + '.', 'good');
      ctx.say('אחוז לשבר: כותבים מעל מאה, ואז מצמצמים.', { mood: 'happy', attn: true });
      ctx.solved();
    }
    ctx.button('הזז ימינה', function () { move(1); }, { id: 'mr' });
    ctx.button('הזז שמאלה', function () { move(-1); }, { id: 'ml' });
    ctx.button('צמצם בחמש', reduce, { id: 'rd' });
    ctx.button('בדיקה', check, { id: 'chk3' });
    ctx.register('point', ctx.el('grab'));
    wire(ctx.el('grab'), ctx.svg, 1, 1, move, function () { if (stage === 3) reduce(); else check(); });
    function at(x) { if (stage < 3) { var n = Math.max(0, Math.min(3, Math.round((x - X0) / CW) - 1)); move(n - s); } }
    ctx.drag(ctx.el('grab'), { start: at, move: at });
    render();
  }

  /* ---------- scene 4: a division that never ends ---------- */
  function divideScene(ctx) {
    var n = 0, marked = false, done = false, sel = {};
    var B = [['70 ÷ 25 = 2', '20'], ['200 ÷ 25 = 8', '0']], A = [['50 ÷ 9 = 5', '5'], ['50 ÷ 9 = 5', '5'], ['50 ÷ 9 = 5', '5']];
    var decB = ['0', '0.2', '0.28', '0.28'], decA = ['0', '0.5', '0.55', '0.555…'];
    ctx.draw(focusStyle('grab') + fracSvg(105, 48, 7, 25, 30, INK) + fracSvg(300, 48, 5, 9, 30, INK) + '<g id="rows"></g>'
      + '<rect id="grab"' + slideAttrs('שלבי החילוק. חצים מקדמים או מחזירים שלב, Enter או Space מקדמים', 0, 3, 0)
      + ' x="10" y="95" width="382" height="195" fill="transparent" style="touch-action:none;cursor:ew-resize"/>');
    var box = ctx.extra(
      pickHtml('a', 'חמש תשיעיות', [['rep', 'חוזר'], ['fin', 'נגמר']])
      + pickHtml('b', 'שבע חלקי עשרים וחמש', [['rep', 'חוזר'], ['fin', 'נגמר']])
      + pickHtml('s', 'משפט', [['approx', 'מספר הספרות שאנו רושמים הוא קירוב כשהחילוק לא נגמר'],
        ['exact', 'חמש תשיעיות הן בדיוק ' + bdi('0.55')], ['finite', 'שבע חלקי עשרים וחמש הם רק קירוב']]));
    function rows(list, c, k) {
      var out = '';
      for (var j = 0; j < Math.min(k, list.length); j++) {
        var y = 130 + j * 34, hot = marked && list === A;
        out += txt(c - 50, y, list[j][0], 14, INK) + txt(c + 40, y, 'שארית', 14, hot ? WARM : INK)
          + txt(c + 78, y, list[j][1], hot ? 18 : 14, hot ? WARM : INK);
      }
      return out;
    }
    function render() {
      ctx.el('rows').innerHTML = rows(B, 105, n) + rows(A, 300, n)
        + txt(105, 255, decB[Math.min(n, 3)], 22, MAIN) + txt(300, 255, decA[Math.min(n, 3)], 22, MAIN)
        + (n >= 2 ? txt(105, 280, 'נגמר', 14, GOOD) : '') + (n >= 2 ? txt(300, 280, 'שארית חוזרת', 14, WARM) : '');
      ctx.el('grab').setAttribute('aria-valuenow', n);
      ctx.caption(m(n ? '5 ÷ 9 = ' + decA[Math.min(n, 3)] : '5 ÷ 9 = ?'));
      if (!done) ctx.note(n < 2 ? 'לחצו "שלב הבא" כדי לראות מה קורה לשארית.' : 'השוו את השאריות בשני החילוקים.');
    }
    function setN(k) { k = Math.max(0, Math.min(3, k)); if (k !== n) { n = k; ctx.sfx('tick'); render(); } }
    function check() {
      if (done) return;
      if (n < 2) { ctx.note('קדמו לפחות שני שלבים וראו מה קורה לשארית.', 'warn'); return; }
      var bad = sel.a !== 'rep' ? (sel.a === 'fin' ? 'בשלב הבא יש שוב שארית ' + m('5') + ': ' + ofm(5, 9) + ' לא נגמר.' : '')
        : sel.b !== 'fin' ? (sel.b === 'rep' ? ofm(7, 25) + ' נגמר: בשלב השני השארית היא ' + m('0') + ', וזה ' + m('0.28') + '.' : '')
        : sel.s !== 'approx' ? (sel.s === 'exact' ? 'בשלב הבא יש שוב ' + m('5') + '; זה לא נגמר. ' + pc(55) + ' קטן מדי באחד חלקי ' + m('180') + '.'
          : sel.s === 'finite' ? ofm(7, 25) + ' שווה בדיוק ' + m('0.28') + ', כי השארית היא ' + m('0') + '.' : '') : 'ok';
      if (bad !== 'ok') {
        ctx.note(bad || 'בחרו בכל שלוש הקבוצות ולחצו "בדיקה".', 'warn');
        ctx.sfx('error');
        return;
      }
      done = true;
      ctx.sfx('correct');
      ctx.burst(18);
      ctx.note('השארית ' + m('5') + ' חוזרת, ולכן ' + m('0.55') + ' הוא קירוב. קודם מצמצמים: ' + ofm(6, 9) + ' = ' + ofm(2, 3)
        + ' = ' + m('0.666…') + ', וגם ' + ofm(3, 12) + ' = ' + ofm(1, 4) + ' = ' + m('0.25') + ' נגמר.', 'good');
      ctx.say('קירוב אינו שווה לערך המדויק.', { mood: 'happy', attn: true });
      ctx.solved();
    }
    wirePicks(box, sel, ctx);
    ctx.button('שלב הבא', function () { setN(n + 1); }, { id: 'nx' });
    ctx.button('אותה שארית', function () {
      if (n < 2) { ctx.note('קדמו עוד שלב כדי להשוות שאריות.', 'warn'); return; }
      marked = true; render();
      ctx.note('בשלב ' + m('1') + ' ובשלב ' + m('2') + ' השארית היא ' + m('5') + '. אותה שארית, לכן אותו חילוק חוזר ללא סוף.');
    }, { ghost: true });
    ctx.button('עגל ל־0.55', function () {
      ctx.note('בשלב הבא יש שוב ' + m('5') + '; זה לא נגמר. ' + pc(55) + ' קטן מדי באחד חלקי ' + m('180') + ', כי ' + m('5 ÷ 9 − 0.55')
        + ' אינו אפס.', 'warn');
    }, { ghost: true });
    ctx.button('בדיקה', check, { id: 'chk4' });
    ctx.register('rows', ctx.el('grab'));
    wire(ctx.el('grab'), ctx.svg, 1, 1, function (d) { setN(n + d); }, function () { setN(n + 1); });
    function at(x) { setN(Math.round((x - 20) / 362 * 3)); }
    ctx.drag(ctx.el('grab'), { start: at, move: at });
    render();
  }

  /** A quiz drawing: a stacked fraction (or percent) beside a question mark. */
  function quizDraw(n, d, tail, pre) {
    return function (ctx) {
      ctx.draw((pre ? txt(100, 70, pre, 34, INK) : '') + fracSvg(pre ? 235 : 150, 52, n, d, 38, INK)
        + txt(pre ? 310 : 235, 64, tail, 34, WARM, 'start'));
    };
  }
  var W = [402, 110];

  var steps = [
    {
      mode: 'intro',
      tA: 'אותה כמות בשלוש צורות',
      sub: 'שבר, עשרוני ואחוז הם שלוש כתיבות של אותה כמות. כאן מתרגלים בגרירה, בכפתורי המסך או במקלדת: Tab, Enter, רווח וחצים.',
      tip: 'שלום, אני אליהו. אותה כמות אפשר לכתוב כשבר, כעשרוני וכאחוז. בוא נבנה את כל השלישיות.',
      emoji: '🔢',
      eq: m('0.35 = 35%'),
      art: fracHtml(35, 100) + ' <span style="font-family:' + FONT + ';font-size:22px">= 0.35 = 35%</span>',
      note: 'אליהו יראה לוח של מאה משבצות, אחוז שאינו שלם, הזזת שתי ספרות וחילוק שאינו נגמר.',
      cue: 'לחצו כדי להתחיל',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'מאה משבצות',
      sub: 'צבעו ' + ofm(7, 20) + ' מהלוח בגרירה על הלוח, בכפתורי המסך או במקלדת: חצים, Page Up ו־Page Down, Home ו־End. בחרו עשרוני ואחוז ולחצו "בדיקה" (Enter או רווח).',
      tip: 'הלוח הוא ' + m('100') + ' משבצות. חשבו כמה משבצות שוות לכל חלק מתוך ' + m('20') + '.',
      cue: 'צבעו את הלוח ובחרו עשרוני ואחוז',
      cueDone: 'השלישייה מושלמת. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 270],
      alt: 'לוח של עשר על עשר משבצות, ולידו השבר שבע חלקי עשרים',
      nudge: { target: 'grid', text: 'גררו על הלוח, או לחצו על הכפתורים שמתחתיו.' },
      setup: gridScene
    },
    {
      mode: 'quiz',
      tA: 'משבר לאחוז',
      sub: 'כתבו את השבר שבציור כאחוז. מרחיבים למכנה ' + m('100') + '.',
      tip: 'כמה פעמים ' + m('25') + ' נכנס ב־' + m('100') + '? באותו מספר מכפילים גם את המונה.',
      btn: 'המשך ←',
      aspect: W,
      alt: 'השבר שבע חלקי עשרים וחמש',
      setup: quizDraw(7, 25, '= ?%'),
      win: 'נכון. מרחיבים למכנה מאה והמונה גדל באותו גורם.',
      wrongSay: 'הרחיבו למכנה מאה, וכפלו את המונה באותו מספר.',
      opts: [
        { t: m('28%'), c: true, f: m('25 · 4 = 100') + ', לכן ' + m('7 · 4 = 28') + ' ו־' + ofm(7, 25) + ' = ' + ofm(28, 100) + ' = ' + pc(28) + '.' },
        { t: m('0.28%'), f: m('0.28') + ' שווה ל־' + pc(28) + '. שכחתם להזיז שתי ספרות; ' + pc('0.28') + ' הוא פחות מחצי משבצת.' },
        { t: m('7%'), f: ofm(7, 25) + ' איננו ' + pc(7) + '. קודם מרחיבים למכנה ' + m('100') + ': ' + m('7 · 4') + ' חלקי ' + m('25 · 4') + ' = ' + ofm(28, 100) + '.' },
        { t: m('18%'), f: 'חישבתם ' + m('25 − 7 = 18') + '. אחוז לא מתקבל מחיסור המונה מהמכנה אלא מהרחבה למאה.' }
      ],
      hints: ['חפשו מספר שמכפילים בו את ' + m('25') + ' ומקבלים ' + m('100') + '.', 'מה קורה למונה ' + m('7') + ' כשמכפילים ב־' + m('4') + '?']
    },
    {
      mode: 'scene',
      tA: 'אחוז שאינו שלם',
      sub: 'מצאו את ערך ' + ofm(11, 40) + ' באחוזים: גררו את הסרגל, לחצו על כפתורי המסך או השתמשו במקלדת: חצים, Page Up ו־Page Down. בחרו עשרוני ולחצו "בדיקה".',
      tip: 'הסרגל זז בחצאי אחוז. חצי משבצת בלוח היא חצי אחוז.',
      cue: 'הגיעו לערך הנכון ובחרו עשרוני',
      cueDone: 'מצאתם אחוז לא שלם. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 276],
      alt: 'לוח מאה משבצות שמתמלא בחצאי משבצות, סרגל אחוז מאפס עד חמישים, והשבר אחד־עשר חלקי ארבעים',
      nudge: { target: 'ruler', text: 'הזיזו את העיגול השחור בגרירה או בכפתורי המסך.' },
      setup: rulerScene
    },
    {
      mode: 'scene',
      tA: 'הזזת שתי ספרות',
      sub: 'המירו ' + m('0.5') + ', ' + m('0.05') + ' ו־' + m('0.005') + ' לאחוז, ואז צמצמו ' + pc(45) + '. גררו את הנקודה, השתמשו בכפתורי המסך או במקלדת: חץ ימינה ושמאלה, Enter או רווח.',
      tip: 'אחוז הוא ממאה: מזיזים את הנקודה העשרונית שתי ספרות ימינה.',
      cue: 'המירו שלושה עשרוניים וצמצמו',
      cueDone: 'כל ההמרות נכונות. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 260],
      alt: 'חמש ספרות עם נקודה עשרונית שאפשר להזיז, ואחר כך השבר ארבעים וחמישה חלקי מאה',
      nudge: { target: 'point', text: 'גררו את הנקודה הכתומה, או לחצו "הזז ימינה".' },
      setup: shiftScene
    },
    {
      mode: 'quiz',
      tA: 'עשרוני ואחוז',
      sub: 'איזה אחוז שווה ל־' + m('0.5') + '?',
      tip: 'הזיזו שתי ספרות ימינה, או חשבו כמה משבצות מתוך מאה הן חצי.',
      btn: 'המשך ←',
      win: 'נכון. חצי הוא חמישים משבצות מתוך מאה.',
      wrongSay: 'חצי מהלוח הוא חמישים משבצות. מה האחוז?',
      opts: [
        { t: m('50%'), c: true, f: m('0.5 · 100 = 50') + ', או חמישה חלקים מתוך עשרה, שהם חמישים מתוך מאה.' },
        { t: m('0.5%'), f: pc('0.5') + ' הוא חצי אחוז, כלומר ' + m('0.005') + ', ולא ' + m('0.5') + '.' },
        { t: m('5%'), f: pc(5) + ' הוא ' + m('0.05') + '. הזזתם רק עמדה אחת.' },
        { t: m('500%'), f: pc(500) + ' הוא ' + m('5') + '. הזזתם שלוש עמדות במקום שתיים.' }
      ],
      hints: ['כמה משבצות מתוך מאה הן חצי לוח?', 'מזיזים את הנקודה שתי ספרות ימינה.']
    },
    {
      mode: 'quiz',
      tA: 'מאחוז לשבר מצומצם',
      sub: 'כתבו את ' + pc(45) + ' כשבר מצומצם. בציור: ' + pc(45) + ' כשבר.',
      tip: 'אחוז הוא ' + m('45') + ' חלקי ' + m('100') + '. ואז מחפשים מספר שמחלק את שניהם.',
      btn: 'המשך ←',
      aspect: W,
      alt: 'ארבעים וחמישה אחוז שווה לשבר שאותו צריך למצוא',
      setup: quizDraw('?', '?', '', '45% ='),
      win: 'נכון. מחלקים מונה ומכנה בחמש.',
      wrongSay: 'חלקו גם את המונה וגם את המכנה באותו מספר.',
      opts: [
        { t: ofm(9, 20), c: true, f: ofm(45, 100) + ', ומחלקים בחמש: ' + m('45 ÷ 5 = 9') + ' ו־' + m('100 ÷ 5 = 20') + '.' },
        { t: ofm(45, 10), f: 'מחקתם אפס. כך מתקבל ' + m('4.5') + ', פי עשרה מהערך.' },
        { t: ofm(9, 100), f: 'חילקתם רק את המונה בחמש. גם המכנה חייב להתחלק בחמש, ואז מקבלים ' + m('20') + '.' },
        { t: ofm(4, 5), f: 'צמצמתם מעבר לדרוש. ' + ofm(4, 5) + ' הוא ' + m('0.8') + ' = ' + pc(80) + '.' }
      ],
      hints: ['כתבו ' + pc(45) + ' כ־' + m('45') + ' חלקי ' + m('100') + '.', 'באיזה מספר מתחלקים גם ' + m('45') + ' וגם ' + m('100') + '?']
    },
    {
      mode: 'scene',
      tA: 'חילוק שאינו נגמר',
      sub: 'השוו ' + ofm(7, 25) + ' עם ' + ofm(5, 9) + '. קדמו שלבים בכפתורי המסך, בגרירה על אזור החילוק או ב־Enter ובחיצים, וסמנו מי חוזר, מי נגמר ומה נכון.',
      tip: 'חילוק ארוך: אם שארית חוזרת, הספרות חוזרות. אם השארית אפס, החילוק נגמר.',
      cue: 'קדמו שלבים וענו על שלוש השאלות',
      cueDone: 'ההבחנה נכונה. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 290],
      alt: 'שני חילוקים ארוכים זה לצד זה: שבע חלקי עשרים וחמש נגמר, וחמש חלקי תשע חוזר',
      nudge: { target: 'rows', text: 'לחצו "שלב הבא" והשוו את השאריות.' },
      setup: divideScene
    },
    {
      mode: 'quiz',
      tA: 'קירוב מול ערך מדויק',
      sub: 'איזו טענה על ' + ofm(5, 9) + ' נכונה?',
      tip: 'שימו לב מה קורה לשארית בחילוק ' + m('5 ÷ 9') + '.',
      btn: 'לסיכום ←',
      aspect: W,
      alt: 'השבר חמש חלקי תשע',
      setup: quizDraw(5, 9, '= ?'),
      win: 'נכון. החילוק לא נגמר, ולכן ' + m('0.55') + ' הוא רק קירוב.',
      wrongSay: 'חלקו שוב וראו אם השארית חוזרת.',
      opts: [
        { t: m('0.555…') + ', ו־' + m('0.55') + ' הוא קירוב בלבד', c: true, f: m('5 ÷ 9') + ' לא נגמר, כי במכנה ' + m('9') + ' יש גורם ' + m('3') + '. ההפרש מ־' + m('0.55') + ' הוא אחד חלקי ' + m('180') + '.' },
        { t: 'שווה בדיוק ל־' + m('0.55'), f: m('0.55') + ' הוא ' + ofm(55, 100) + ' = ' + ofm(11, 20) + ', וזה אינו ' + ofm(5, 9) + '. ההפרש הוא אחד חלקי ' + m('180') + '.' },
        { t: 'שווה בדיוק ל־' + m('0.56'), f: 'גם ' + m('0.56') + ' הוא קירוב, ואף גדול מהערך ' + m('0.555…') + '.' },
        { t: 'מסתיים אחרי שלוש ספרות', f: 'אחרי ' + m('0.555') + ' מתקבלת שוב אותה שארית ' + m('5') + ', ולכן הספרות חוזרות.' }
      ],
      hints: [m('5 ÷ 9') + ': מה השארית אחרי כל ספרה?', 'שארית שחוזרת אומרת שהספרות חוזרות, ואז העשרוני לא נגמר.']
    },
    {
      mode: 'finish',
      tA: 'סיימתם את השלישיות השקולות',
      sub: 'שבר, עשרוני ואחוז הם שלוש כתיבות של אותה כמות.',
      tip: 'כל הכבוד. עכשיו אתם יודעים לעבור בין שלוש הצורות, ולהבדיל בין קירוב לערך מדויק.',
      cue: 'אפשר לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'אותה כמות נכתבת כשבר, כעשרוני וכאחוז. מזיזים שתי ספרות ומצמצמים כשחוזרים לשבר. קירוב אינו שווה לערך המדויק.',
      formula: m('7 ÷ 25 = 0.28 = 28%')
    }
  ];

  /* ---------- bonus: the triple machine ---------- */
  var TERM = [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [1, 20], [7, 20], [9, 20], [1, 25], [3, 25], [1, 50], [7, 50], [3, 8], [1, 8], [7, 40]];
  var KIND = [[1, 3], [1, 9], [1, 6], [1, 11], [6, 9], [3, 12], [7, 25], [5, 9], [3, 8]];
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function ends(n, d) {
    var q = d / gcd(n, d);
    while (q % 2 === 0) q /= 2;
    while (q % 5 === 0) q /= 5;
    return q === 1;
  }
  function digits(n, d) {
    var r = n, out = '';
    for (var i = 0; i < 4; i++) { r *= 10; out += Math.floor(r / d); r %= d; if (!r) return '0.' + out; }
    return '0.' + out + '…';
  }

  window.NoamGame.boot({
    slug: 'percent-representations-grade8',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'משבר לאחוז', math: '7 ÷ 25 = 28%' },
      { step: 5, name: 'עשרוני ואחוז', math: '0.5 = 50%' },
      { step: 6, name: 'מאחוז לשבר מצומצם', math: '45% → 9 ÷ 20' },
      { step: 8, name: 'קירוב מול ערך מדויק', math: '5 ÷ 9 ≈ 0.55' }
    ],
    bonus: {
      label: 'מכונת השלישיות 🔢',
      closeLabel: 'סגור את המכונה',
      hint: 'בחרו תשובה ולחצו "בדיקה", או תרגיל חדש.',
      setup: function (box, ctx) {
        var ex = null, val = 0, picked = '';
        box.innerHTML = '<div class="bTitle">מכונת השלישיות</div>'
          + '<div class="bSub">שבר ← עשרוני ← אחוז. כפתורי מסך, Tab, Enter, רווח וחצים.</div>'
          + '<div class="bChip" data-ex dir="rtl"></div><div data-ui></div>'
          + '<div class="bForms" data-sol dir="ltr" hidden></div><div data-msg role="status" aria-live="polite" style="font-weight:700"></div>'
          + '<button type="button" class="bDice" data-chk>בדיקה</button><button type="button" class="bDice" data-new>תרגיל חדש</button>';
        var chip = box.querySelector('[data-ex]'), ui = box.querySelector('[data-ui]'), sol = box.querySelector('[data-sol]');
        var msg = box.querySelector('[data-msg]');
        function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
        function draw() {
          var n = ex.n, d = ex.d;
          msg.textContent = '';
          sol.hidden = true;
          if (ex.t === 'term') {
            chip.innerHTML = 'המירו את ' + fracHtml(n, d) + ' לאחוז';
            ui.innerHTML = stepper([['-10', 'הפחת עשרה', '−10'], ['-1', 'הפחת אחד', '−1'], ['-0.5', 'הפחת חצי', '−0.5'],
              ['0.5', 'הוסף חצי', '+0.5'], ['1', 'הוסף אחד', '+1'], ['10', 'הוסף עשרה', '+10']])
              + '<div dir="ltr" style="text-align:center;font-family:' + FONT + ';font-size:22px" data-val></div>';
            [].forEach.call(ui.querySelectorAll('[data-d]'), function (b) {
              b.addEventListener('click', function () {
                val = Math.max(0, Math.min(100, val + Number(b.getAttribute('data-d'))));
                ui.querySelector('[data-val]').textContent = val + '%';
                ctx.sfx('tick');
              });
            });
            ui.querySelector('[data-val]').textContent = val + '%';
          } else {
            chip.innerHTML = 'הכתיבה העשרונית של ' + fracHtml(n, d) + ' נגמרת או חוזרת?';
            ui.innerHTML = pickHtml('k', 'בחרו', [['fin', 'נגמרת'], ['rep', 'חוזרת']]);
            var sel = {};
            wirePicks(ui, sel, ctx);
            ui.addEventListener('click', function () { picked = sel.k || ''; });
          }
        }
        function fresh() {
          ctx.sfx('click');
          var term = Math.random() < 0.6;
          var p = term ? pick(TERM) : pick(KIND);
          ex = { t: term ? 'term' : 'kind', n: p[0], d: p[1] };
          val = 0; picked = '';
          draw();
        }
        function check() {
          var n = ex.n, d = ex.d, pct = n * 100 / d, ok, how;
          if (ex.t === 'term') {
            ok = val === pct;
            how = m(n + ' ÷ ' + d + ' = ' + pct / 100) + ' ← ' + m(pct / 100 + ' · 100 = ' + pct + '%');
          } else {
            if (!picked) { msg.textContent = 'בחרו קודם נגמרת או חוזרת.'; return; }
            var fin = ends(n, d);
            ok = picked === (fin ? 'fin' : 'rep');
            how = m(n + ' ÷ ' + d + ' = ' + digits(n, d)) + (fin ? ' נגמר.' : ' חוזר.')
              + (n === 1 && d === 3 ? ' ' + m('33%') + ' הוא קירוב, וההפרש הוא ' + ofm(1, 300) + '.' : '')
              + (gcd(n, d) > 1 ? ' קודם מצמצמים: ' + ofm(n / gcd(n, d), d / gcd(n, d)) + '.' : '');
          }
          msg.style.color = ok ? GOOD : '#c2234b';
          msg.textContent = ok ? 'נכון!' : 'עוד לא. הנה הפתרון.';
          sol.innerHTML = '<div dir="rtl">' + how.replace(/\u2066/g, '<bdi dir="ltr">').replace(/\u2069/g, '</bdi>') + '</div>';
          sol.hidden = false;
          ctx.sfx(ok ? 'correct' : 'error');
        }
        box.querySelector('[data-chk]').addEventListener('click', check);
        box.querySelector('[data-new]').addEventListener('click', fresh);
        fresh();
      }
    }
  });
}());
