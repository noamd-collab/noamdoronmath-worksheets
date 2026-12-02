/**
 * בעיות תנועה: דרך, מהירות וזמן — an engine game.
 *
 * The idea: s = v × t, v = s : t, t = s : v, always after the units match.
 * Two travellers on one road close a gap by the SUM of their speeds when they
 * come towards each other and by the DIFFERENCE when they go the same way.
 * On a position-time graph the final place is not the distance travelled.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var P = window.NoamGame.palette;
  var INK = P.ink, MAIN = P.main, SOFT = P.soft, LINE = P.line;
  var WARM = '#f59e0b', WARM_SOFT = '#fdf0d8', GOOD = '#1d7a46', MUTED = '#475569', RED = '#c2410c';
  var W = 402;
  var FONT = 'Secular One, sans-serif';
  var MINUS = '\u2212', TIMES = '\u00D7', DIV = ' : ';

  function fmt(n) { return String(Math.round(n * 100) / 100); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function bdi(t) { return '<bdi class="math" dir="ltr">' + t + '</bdi>'; }
  function btnCss() {
    return 'min-height:44px;min-width:44px;border:2px solid ' + MAIN + ';border-radius:12px;background:' + SOFT
      + ';color:' + P.dark + ';font-size:15px;font-weight:700;padding:0 10px;cursor:pointer';
  }
  var FOCUS = '<style>#sceneSvg [tabindex]:focus-visible{outline:none}#sceneSvg [tabindex]:focus-visible circle+circle{stroke:'
    + WARM + ';stroke-width:5}#sceneExtra button:focus-visible,#sceneExtra input:focus-visible,#bonus button:focus-visible{outline:3px solid #b45309;outline-offset:2px}'
    + '#sceneExtra button,#bonus button{min-height:44px;min-width:44px}</style>';

  /** Clock text for a number of hours after 08:00. */
  function clock(t) {
    var mins = Math.round(t * 60);
    var hh = 8 + Math.floor(mins / 60), mm = mins % 60;
    return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
  }

  /** A draggable, focusable slider handle: a big transparent disc and a visible dot. */
  function handle(id, label, color, max) {
    return '<g id="' + id + '" style="cursor:grab" tabindex="0" role="slider" aria-label="' + label
      + '" aria-valuemin="0" aria-valuemax="' + max + '" aria-valuenow="0">'
      + '<circle r="26" fill="transparent"/>'
      + '<circle r="10" fill="' + color + '" stroke="#fff" stroke-width="2.5"/></g>';
  }

  /** Buttons and a range input for stepping a value. */
  function controls(minusLabel, plusLabel, max, sliderLabel) {
    return '<div class="sceneStrip" style="margin-top:8px;display:flex;align-items:center;gap:8px;padding:10px;direction:ltr">'
      + '<button type="button" data-d="-1" aria-label="' + minusLabel + '" style="' + btnCss() + '">' + MINUS + '</button>'
      + '<input type="range" min="0" max="' + max + '" step="1" value="0" aria-label="' + sliderLabel + '" style="flex:1;min-height:44px;accent-color:' + MAIN + '">'
      + '<button type="button" data-d="1" aria-label="' + plusLabel + '" style="' + btnCss() + '">+</button></div>';
  }

  /** Readout strip: cells [label, id] shown as label above a value. */
  function readout(cells) {
    var h = '<div class="sceneStrip" style="display:flex;flex-wrap:wrap;gap:6px;justify-content:space-around;padding:8px 10px;text-align:center;font-weight:700">';
    cells.forEach(function (c) {
      h += '<div style="min-width:70px"><div style="font-size:12px;color:' + MUTED + '">' + c[0] + '</div>'
        + '<div class="math" dir="ltr" data-r="' + c[1] + '" style="font-family:' + FONT + ';font-size:18px">0</div></div>';
    });
    return h + '</div>';
  }

  /** Wire drag, keyboard, buttons and slider to one stepped value. */
  function wire(ctx, box, h, o) {
    var sl = box.querySelector('input');
    ctx.drag(h, { move: function (x) { o.set(Math.round(o.ix(x))); } });
    h.addEventListener('keydown', function (e) {
      var d = 0;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') d = 1;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') d = -1;
      else if (e.key === 'Home') { e.preventDefault(); o.set(0); return; }
      else if (e.key === 'End') { e.preventDefault(); o.set(o.max); return; }
      else return;
      e.preventDefault();
      o.set(o.get() + d);
    });
    box.querySelectorAll('[data-d]').forEach(function (b) {
      b.addEventListener('click', function () { o.set(o.get() + Number(b.getAttribute('data-d'))); });
    });
    sl.addEventListener('input', function () { o.set(Number(sl.value)); });
    return sl;
  }

  function put(box, id, txt) { box.querySelector('[data-r="' + id + '"]').textContent = txt; }

  /* ---------- scene 1: the hour bar, minutes to hours ---------- */
  function unitsScene(ctx) {
    var X0 = 30, SW = 34.2, k = 0, done = false, i;
    function px(n) { return X0 + SW * n; }
    var out = FOCUS + '<text x="201" y="22" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-size="14" font-weight="700" fill="' + INK + '">שעה אחת = 60 דקות, עשרה חלקים של 6 דקות</text>';
    for (i = 0; i < 10; i++) {
      out += '<rect id="sg' + i + '" x="' + px(i) + '" y="36" width="' + SW + '" height="34" fill="#fff" stroke="' + LINE + '" stroke-width="1.5"/>';
    }
    out += '<g font-family="' + FONT + '" font-size="10" fill="' + MUTED + '" direction="ltr" text-anchor="middle">';
    for (i = 0; i <= 10; i++) out += '<text x="' + px(i) + '" y="84">' + (i * 6) + '</text>';
    out += '</g><line id="kl" y1="70" y2="96" stroke="' + WARM + '" stroke-width="2" stroke-dasharray="4 3"/>'
      + handle('hk', 'סמן הדקות. חצים ימינה ושמאלה מוסיפים ומורידים 6 דקות', WARM, 10);
    ctx.draw(out);
    var gH = ctx.el('hk'), line = ctx.el('kl');
    var box = ctx.extra(readout([['דקות', 'min'], ['שעות', 'hr']]) + controls('הורד 6 דקות', 'הוסף 6 דקות', 10, 'דקות בתוך השעה'));
    ctx.register('units', box);
    var sl;
    function render() {
      var mins = k * 6, hrs = k / 10;
      for (i = 0; i < 10; i++) ctx.el('sg' + i).setAttribute('fill', i < k ? WARM_SOFT : '#fff');
      gH.setAttribute('transform', 'translate(' + px(k) + ' 108)');
      line.setAttribute('x1', px(k)); line.setAttribute('x2', px(k));
      gH.setAttribute('aria-valuenow', String(k));
      gH.setAttribute('aria-valuetext', mins + ' דקות');
      put(box, 'min', String(mins)); put(box, 'hr', String(hrs));
      sl.value = String(k);
      ctx.caption(m(mins + DIV + '60 = ' + hrs));
      if (done) return;
      if (k === 0) ctx.note('סמן 12 דקות על סרגל השעה. כל חלק הוא 6 דקות.');
      else ctx.note(m(mins) + ' דקות הן ' + m(mins + DIV + '60 = ' + hrs) + ' שעה. עכשיו חפש את 12 דקות.');
    }
    function setK(v) {
      v = clamp(v, 0, 10);
      if (v === k) return;
      k = v;
      ctx.sfx('tick');
      render();
      if (k === 2 && !done) {
        done = true;
        ctx.sfx('correct');
        ctx.burst(16);
        ctx.note('נכון. ' + m('12' + DIV + '60 = 0.2') + ' שעה, לא ' + m('0.12') + '. בדיקה: ' + m('60 ' + TIMES + ' 0.2 = 12') + ' ק״מ, ולא ' + m('7.2')
          + '. וגם: שעה ו־12 דקות הן ' + m('1.2') + ' שעות, ו־' + m('60 ' + TIMES + ' 1.2 = 72') + ' ק״מ.', 'good');
        ctx.say('בשעה יש 60 דקות. דקות מחלקים ב־' + m('60') + ' כדי לקבל שעות.', { mood: 'happy', attn: true });
        ctx.solved();
      }
    }
    sl = wire(ctx, box, gH, { max: 10, get: function () { return k; }, set: setK, ix: function (x) { return (x - X0) / SW; } });
    render();
  }

  /**
   * Two travellers on one road and a time marker. c = {D, dk, tmax, tu, tl, a(t), b(t),
   * note(t, a, b, gap), meetN, label}. Positions are in km from the left end.
   */
  function roadScene(ctx, c) {
    var X0 = 30, SW = 342, n = 0, done = false, N = c.tmax * 4, i;
    function dx(d) { return X0 + SW * d / c.D; }
    function tx(j) { return X0 + SW * j / N; }
    var out = FOCUS + '<rect x="' + X0 + '" y="40" width="' + SW + '" height="10" rx="5" fill="' + SOFT + '"/>'
      + '<rect x="' + X0 + '" y="80" width="' + SW + '" height="10" rx="5" fill="' + SOFT + '"/>'
      + '<line id="tA" x1="' + X0 + '" y1="45" x2="' + X0 + '" y2="45" stroke="' + MAIN + '" stroke-width="4" stroke-linecap="round"/>'
      + '<line id="tB" x1="' + X0 + '" y1="85" x2="' + X0 + '" y2="85" stroke="' + WARM + '" stroke-width="4" stroke-linecap="round"/>'
      + '<g font-family="' + FONT + '" font-size="10" fill="' + MUTED + '" direction="ltr" text-anchor="middle">';
    for (i = 0; i <= c.D; i += c.dk) out += '<text x="' + dx(i) + '" y="112">' + i + '</text>';
    out += '</g><text x="201" y="126" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-size="11" fill="' + MUTED + '">מרחק מהנקודה הראשונה, בק״מ</text>'
      + '<line x1="' + X0 + '" y1="160" x2="' + (X0 + SW) + '" y2="160" stroke="' + INK + '" stroke-width="2"/>'
      + '<g font-family="' + FONT + '" font-size="10" fill="' + MUTED + '" direction="ltr" text-anchor="middle">';
    for (i = 0; i <= c.tmax; i++) {
      out += '<line x1="' + tx(i * 4) + '" y1="154" x2="' + tx(i * 4) + '" y2="166" stroke="' + INK + '" stroke-width="1.5"/>'
        + '<text x="' + tx(i * 4) + '" y="182">' + c.tl(i) + '</text>';
    }
    out += '</g><text x="201" y="200" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-size="11" fill="' + MUTED + '">' + c.tu + '</text>'
      + '<g id="gA"><circle r="10" fill="' + MAIN + '" stroke="#fff" stroke-width="2"/><text y="-14" text-anchor="middle" font-family="Heebo, sans-serif" font-size="13" font-weight="700" fill="' + INK + '">א</text></g>'
      + '<g id="gB"><circle r="10" fill="' + WARM + '" stroke="#fff" stroke-width="2"/><text y="26" text-anchor="middle" font-family="Heebo, sans-serif" font-size="13" font-weight="700" fill="' + INK + '">ב</text></g>'
      + handle('ht', 'סמן הזמן. חצים ימינה ושמאלה מזיזים רבע שעה', RED, N);
    ctx.draw(out);
    var gA = ctx.el('gA'), gB = ctx.el('gB'), gT = ctx.el('ht'), tA = ctx.el('tA'), tB = ctx.el('tB');
    var box = ctx.extra(readout([['השעה', 'clk'], ['מקום א', 'a'], ['מקום ב', 'b'], ['הפער', 'gap']])
      + controls('רבע שעה אחורה', 'רבע שעה קדימה', N, 'הזמן בצעדים של רבע שעה'));
    ctx.register('road', box);
    var sl;
    function render() {
      var t = n / 4, a = c.a(t), b = c.b(t), gap = Math.abs(a - b);
      gA.setAttribute('transform', 'translate(' + dx(a) + ' 45)');
      gB.setAttribute('transform', 'translate(' + dx(b) + ' 85)');
      tA.setAttribute('x2', dx(a)); tB.setAttribute('x2', dx(b));
      gT.setAttribute('transform', 'translate(' + tx(n) + ' 160)');
      gT.setAttribute('aria-valuenow', String(n));
      gT.setAttribute('aria-valuetext', c.tl(t) + ', ' + fmt(t) + ' שעות');
      put(box, 'clk', c.tl(t)); put(box, 'a', fmt(a)); put(box, 'b', fmt(b)); put(box, 'gap', fmt(gap));
      sl.value = String(n);
      ctx.caption(m(c.cap(t, a, b, gap)));
      if (!done || n !== c.meetN) ctx.note(c.note(t, a, b, gap));
    }
    function setN(v) {
      v = clamp(v, 0, N);
      if (v === n) return;
      n = v;
      ctx.sfx('tick');
      render();
      if (n === c.meetN && !done) {
        done = true;
        ctx.sfx('correct');
        ctx.burst(18);
        ctx.note(c.win, 'good');
        ctx.say(c.say, { mood: 'happy', attn: true });
        ctx.solved();
      }
    }
    sl = wire(ctx, box, gT, { max: N, get: function () { return n; }, set: setN, ix: function (x) { return (x - X0) / SW * N / (N / N); } });
    render();
  }

  function meetScene(ctx) {
    roadScene(ctx, {
      D: 70, dk: 10, tmax: 5, tu: 'שעות מרגע היציאה', meetN: 20,
      tl: function (h) { return fmt(h); },
      a: function (t) { return 6 * t; },
      b: function (t) { return 70 - 8 * t; },
      cap: function (t, a, b, gap) { return '70 ' + MINUS + ' 14 ' + TIMES + ' ' + fmt(t) + ' = ' + fmt(gap); },
      note: function (t, a, b, gap) {
        if (t === 0) return 'שניהם יוצאים יחד, זה לקראת זה. המרחק ביניהם ' + m('70') + ' ק״מ. הזז את סמן הזמן ועקוב אחרי הפער.';
        return 'אחרי ' + m(fmt(t)) + ' שעות הפער הוא ' + m('70 ' + MINUS + ' 14 ' + TIMES + ' ' + fmt(t) + ' = ' + fmt(gap))
          + '. בכל שעה הוא קטן ב־' + m('6 + 8 = 14') + ', לא ב־' + m('8 ' + MINUS + ' 6') + '.';
      },
      win: 'נפגשו אחרי ' + m('70' + DIV + '14 = 5') + ' שעות. א עבר ' + m('6 ' + TIMES + ' 5 = 30') + ' ק״מ, ב עבר ' + m('8 ' + TIMES + ' 5 = 40') + ' ק״מ, ו־' + m('30 + 40 = 70') + '.',
      say: 'זה לקראת זה, מחברים את המהירויות: ' + m('6 + 8 = 14') + ' ק״מ בכל שעה.'
    });
  }

  function chaseScene(ctx) {
    roadScene(ctx, {
      D: 60, dk: 10, tmax: 4, tu: 'השעון, בשעות ובדקות', meetN: 10,
      tl: function (h) { return typeof h === 'number' && h % 1 === 0 && arguments.length === 1 && h <= 4 && h >= 0 ? clock(h) : clock(h); },
      a: function (t) { return 12 * t; },
      b: function (t) { return t < 1 ? 0 : 20 * (t - 1); },
      cap: function (t, a, b, gap) { return t < 1 ? '12 ' + TIMES + ' ' + fmt(t) + ' = ' + fmt(a) : '12 ' + MINUS + ' 8 ' + TIMES + ' ' + fmt(t - 1) + ' = ' + fmt(gap); },
      note: function (t, a, b, gap) {
        if (t < 1) return 'א יצא ב־' + m('08:00') + ' ב־' + m('12') + ' קמ״ש. ב עוד לא יצא. עד ' + m('09:00') + ' נוצר פער של ' + m('12') + ' ק״מ.';
        if (t === 1) return 'ב יוצא עכשיו ב־' + m('20') + ' קמ״ש. הפער ' + m('12') + ' ק״מ. הוא קטן בכל שעה ב־' + m('20 ' + MINUS + ' 12 = 8') + ' ולא ב־' + m('20 + 12') + '.';
        return 'ב נוסע ' + m(fmt(t - 1)) + ' שעות. הפער ' + m('12 ' + MINUS + ' 8 ' + TIMES + ' ' + fmt(t - 1) + ' = ' + fmt(gap)) + ' ק״מ. הזז עד שהפער יתאפס.';
      },
      win: 'ב משיג את א ב־' + m('10:30') + '. הפער ' + m('12') + ' ק״מ, מהירות הצמצום ' + m('20 ' + MINUS + ' 12 = 8') + ', זמן ' + m('12' + DIV + '8 = 1.5')
        + ' שעות. המפגש ' + m('20 ' + TIMES + ' 1.5 = 30') + ' ק״מ מהנקודה, בדיקה: ' + m('12 ' + TIMES + ' 2.5 = 30') + '.',
      say: 'באותו כיוון מחסרים מהירויות, ומחשבים קודם את הפער שנוצר ליוצא המאוחר.'
    });
  }

  /* ---------- scene 4: position-time graph of a hiker ---------- */
  function pos(t) { return t <= 1 ? 20 * t : t <= 1.5 ? 20 : 50 - 20 * t; }
  function dist(t) { return t <= 1 ? 20 * t : t <= 1.5 ? 20 : 20 * t - 10; }

  function graphScene(ctx) {
    var L = 44, R = 382, T = 14, B = 268, n = 0, done = false, N = 10, i;
    function px(t) { return L + (R - L) * t / 2.5; }
    function py(p) { return B - (B - T) * p / 20; }
    var out = FOCUS + '<rect x="' + L + '" y="' + T + '" width="' + (R - L) + '" height="' + (B - T) + '" fill="#fff" stroke="' + LINE + '"/>'
      + '<g font-family="' + FONT + '" font-size="10" fill="' + MUTED + '" direction="ltr">';
    for (i = 0; i <= 5; i++) {
      out += '<line x1="' + px(i / 2) + '" y1="' + T + '" x2="' + px(i / 2) + '" y2="' + B + '" stroke="' + LINE + '" stroke-width="0.8"/>'
        + '<text x="' + px(i / 2) + '" y="' + (B + 14) + '" text-anchor="middle">' + (i / 2) + '</text>';
    }
    for (i = 0; i <= 4; i++) {
      out += '<line x1="' + L + '" y1="' + py(i * 5) + '" x2="' + R + '" y2="' + py(i * 5) + '" stroke="' + LINE + '" stroke-width="0.8"/>'
        + '<text x="' + (L - 6) + '" y="' + (py(i * 5) + 3.5) + '" text-anchor="end">' + (i * 5) + '</text>';
    }
    out += '</g><polyline points="' + px(0) + ',' + py(0) + ' ' + px(1) + ',' + py(20) + ' ' + px(1.5) + ',' + py(20) + ' ' + px(2.5) + ',' + py(0)
      + '" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<line id="vl" y1="' + B + '" stroke="' + WARM + '" stroke-width="2" stroke-dasharray="5 4"/>'
      + '<text x="' + (L + 4) + '" y="' + (T + 12) + '" direction="rtl" font-family="Heebo, sans-serif" font-size="11" fill="' + MUTED + '">מקום, בק״מ</text>'
      + '<text x="' + R + '" y="' + (B + 28) + '" text-anchor="end" direction="rtl" font-family="Heebo, sans-serif" font-size="11" fill="' + MUTED + '">זמן, בשעות</text>'
      + handle('hg', 'סמן הזמן על הגרף. חצים ימינה ושמאלה מזיזים רבע שעה', WARM, N);
    ctx.draw(out);
    var gH = ctx.el('hg'), vl = ctx.el('vl');
    var box = ctx.extra(readout([['הזמן', 't'], ['המקום', 'p'], ['הדרך שנעשתה', 'd']])
      + controls('רבע שעה אחורה', 'רבע שעה קדימה', N, 'הזמן בצעדים של רבע שעה'));
    ctx.register('graph', box);
    var sl;
    function render() {
      var t = n / 4, p = pos(t), d = dist(t);
      gH.setAttribute('transform', 'translate(' + px(t) + ' ' + py(p) + ')');
      vl.setAttribute('x1', px(t)); vl.setAttribute('x2', px(t)); vl.setAttribute('y2', py(p));
      gH.setAttribute('aria-valuenow', String(n));
      gH.setAttribute('aria-valuetext', fmt(t) + ' שעות, מקום ' + fmt(p) + ', דרך ' + fmt(d));
      put(box, 't', fmt(t)); put(box, 'p', fmt(p)); put(box, 'd', fmt(d));
      sl.value = String(n);
      ctx.caption(m('p = ' + fmt(p) + ', s = ' + fmt(d)));
      if (done && n === N) return;
      if (t === 0) ctx.note('המטייל יוצא מנקודת ההתחלה. הזז את הסמן וראה שני מספרים שונים: המקום והדרך שנעשתה.');
      else if (t <= 1) ctx.note('הולך קדימה ב־' + m('20') + ' קמ״ש. המקום והדרך שווים: ' + m(fmt(d)) + '.');
      else if (t <= 1.5) ctx.note('עומד. הגרף אופקי: המקום ' + m('20') + ' והדרך ' + m('20') + ' לא משתנים.');
      else ctx.note('חוזר. המקום קטן ל־' + m(fmt(p)) + ', אבל הדרך ממשיכה לגדול ל־' + m(fmt(d)) + '. חזרה גם היא דרך.');
    }
    function setN(v) {
      v = clamp(v, 0, N);
      if (v === n) return;
      n = v;
      ctx.sfx('tick');
      render();
      if (n === N && !done) {
        done = true;
        ctx.sfx('correct');
        ctx.burst(18);
        ctx.note('בסוף: מקום ' + m('0') + ' כי חזר להתחלה, אבל דרך ' + m('40') + ' ק״מ בתוך ' + m('2.5') + ' שעות. מהירות ממוצעת: ' + m('40' + DIV + '2.5 = 16') + ' קמ״ש.', 'good');
        ctx.say('מהירות ממוצעת היא דרך כוללת חלקי זמן כולל, כולל העצירה.', { mood: 'happy', attn: true });
        ctx.solved();
      }
    }
    sl = wire(ctx, box, gH, { max: N, get: function () { return n; }, set: setN, ix: function (x) { return (x - L) / (R - L) * N; } });
    render();
  }

  function opt(t, f, c) { var o = { t: t, f: f }; if (c) o.c = true; return o; }

  var steps = [
    {
      mode: 'intro',
      tA: 'בעיות תנועה',
      tM: 's = v × t',
      sub: 'דרך, מהירות וזמן: מתי שני נוסעים נפגשים ואיך מחשבים מהירות ממוצעת.',
      tip: 'שלום, אני אליהו. אני וחבר יוצאים זה לקראת זה על אותה דרך. מתי ניפגש? נבנה ציר ונראה.',
      emoji: '🚶',
      eq: m('s = v ' + TIMES + ' t'),
      note: 'דרך = מהירות כפול זמן. לפני שמחשבים, מוודאים שהיחידות מתאימות: קמ״ש עם שעות.',
      cue: 'לחץ כדי להתחיל',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'דקות הופכות לשעות',
      sub: 'סמן 12 דקות על סרגל השעה: גרור את הסמן הכתום, לחץ על הכפתורים או על הסרגל, או התמקד בסמן ב־Tab והשתמש בחצים.',
      tip: 'בשעה יש 60 דקות, לא 100. חלק את הדקות ב־' + m('60') + '.',
      cue: 'סמן 12 דקות',
      cueDone: 'יפה. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, 140],
      alt: 'סרגל של שעה אחת מחולק לעשרה חלקים של שש דקות, עם סמן שמזיזים',
      nudge: { target: 'units', text: 'הזז את הסמן בגרירה, בכפתורים או בחצים.' },
      setup: unitsScene
    },
    {
      mode: 'quiz',
      tA: 'דקות וקמ״ש',
      sub: 'נהג נסע 45 דקות במהירות 80 קמ״ש. כמה ק״מ עבר?',
      tip: 'קודם הופכים את הדקות לשעות, ואז מכפילים: ' + m('s = v ' + TIMES + ' t') + '.',
      btn: 'המשך ←',
      win: 'נכון. 45 דקות הן ' + m('0.75') + ' שעה, ו־' + m('80 ' + TIMES + ' 0.75 = 60') + '.',
      wrongSay: 'בדוק קודם את היחידות: הזמן חייב להיות בשעות.',
      opts: [
        opt(m('60') + ' ק״מ', m('45' + DIV + '60 = 0.75') + ' שעה, ו־' + m('80 ' + TIMES + ' 0.75 = 60') + '.', true),
        opt(m('3,600') + ' ק״מ', 'הכפלת ' + m('45 ' + TIMES + ' 80') + ' בלי להפוך דקות לשעות. קמ״ש הולך עם שעות.'),
        opt(m('36') + ' ק״מ', 'חישבת 45 דקות כ־' + m('0.45') + ' שעה. בשעה 60 דקות, ולכן ' + m('45' + DIV + '60 = 0.75') + '.'),
        opt(m('125') + ' ק״מ', 'חיברת ' + m('45 + 80') + '. דרך היא מכפלה של מהירות וזמן, לא סכום.')
      ],
      hints: ['קמ״ש מודד ק״מ בשעה, אז הזמן צריך להיות בשעות.', 'חשב ' + m('45' + DIV + '60') + ' ואז הכפל ב־' + m('80') + '.']
    },
    {
      mode: 'scene',
      tA: 'זה לקראת זה',
      sub: 'שני נוסעים יוצאים זה לקראת זה מדרך של 70 ק״מ, במהירויות 6 ו־8 קמ״ש. הזז את סמן הזמן בגרירה, בכפתורי רבע שעה או בחצים עד שייפגשו.',
      tip: 'בכל שעה המרחק ביניהם קטן בשתי המהירויות יחד. עקוב אחרי הפער.',
      cue: 'הזז את הזמן עד המפגש',
      cueDone: 'נפגשו. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, 210],
      alt: 'דרך של שבעים ק״מ עם שני נוסעים מתקרבים, וציר זמן עם סמן שמזיזים',
      nudge: { target: 'road', text: 'הזז את הזמן בכפתורים, בחצים או בגרירה.' },
      setup: meetScene
    },
    {
      mode: 'quiz',
      tA: 'מתי ייפגשו?',
      sub: 'שתי מכוניות יוצאות זו לקראת זו מדרך של 150 ק״מ, במהירויות 50 ו־70 קמ״ש. מתי ייפגשו?',
      tip: 'מהירות הצמצום היא סכום המהירויות. אחר כך ' + m('t = s' + DIV + 'v') + '.',
      btn: 'המשך ←',
      win: 'נכון. ' + m('150' + DIV + '120 = 1.25') + ' שעות, כלומר שעה ורבע.',
      wrongSay: 'זו תנועה זה לקראת זה. מה קורה למרחק בכל שעה?',
      opts: [
        opt('אחרי ' + m('1.25') + ' שעות, שעה ורבע', 'הצמצום הוא ' + m('50 + 70 = 120') + ' קמ״ש, ו־' + m('150' + DIV + '120 = 1.25') + '.', true),
        opt(m('7.5') + ' שעות', 'חיסרת מהירויות: ' + m('150' + DIV + '20') + '. כשנעים זה לקראת זה, המרחק קטן ב־' + m('50 + 70') + ' בכל שעה.'),
        opt('שעה ו־25 דקות', 'קראת את ' + m('1.25') + ' כשעה ו־25 דקות. רבע שעה הוא 15 דקות, ולכן ' + m('1.25') + ' שעות הן שעה ו־15 דקות.'),
        opt(m('3') + ' שעות', 'חישבת ' + m('150' + DIV + '50') + ', כלומר רק את המכונית הראשונה. השנייה גם מתקרבת.')
      ],
      hints: ['בכל שעה המרחק קטן ב־' + m('50') + ' ובעוד ' + m('70') + '.', 'חשב ' + m('150' + DIV + '120') + '.']
    },
    {
      mode: 'scene',
      tA: 'באותו כיוון',
      sub: 'רוכב א יוצא ב־08:00 ב־12 קמ״ש, ורוכב ב יוצא ב־09:00 מאותה נקודה ב־20 קמ״ש. הזז את השעון בגרירה, בכפתורי רבע שעה או בחצים עד ש־ב משיג את א.',
      tip: 'קודם מחשבים את הפער שנוצר ל־א בזמן שב עוד לא יצא. אחר כך מחסרים מהירויות.',
      cue: 'מצא מתי ב משיג את א',
      cueDone: 'השגת אותו. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, 210],
      alt: 'שני רוכבים באותו כיוון על דרך אחת, א יוצא קודם, וציר שעון עם סמן שמזיזים',
      nudge: { target: 'road', text: 'הזז את השעון בכפתורים, בחצים או בגרירה.' },
      setup: chaseScene
    },
    {
      mode: 'quiz',
      tA: 'מי משיג את מי?',
      sub: 'רכב א נוסע ב־40 קמ״ש. חצי שעה אחר כך יוצא רכב ב מאותה נקודה ב־60 קמ״ש. אחרי כמה זמן מיציאת ב הוא ישיג את א?',
      tip: 'פער = ' + m('40 ' + TIMES + ' 0.5') + '. אחר כך מחלקים בהפרש המהירויות.',
      btn: 'המשך ←',
      win: 'נכון. הפער ' + m('20') + ' ק״מ, הצמצום ' + m('60 ' + MINUS + ' 40 = 20') + ', וזמן ' + m('20' + DIV + '20 = 1') + ' שעה.',
      wrongSay: 'באותו כיוון, ויש יתרון זמן. מה הפער ברגע שב יוצא?',
      opts: [
        opt('שעה אחת', 'פער ' + m('40 ' + TIMES + ' 0.5 = 20') + ' ק״מ, צמצום ' + m('20') + ' קמ״ש, ו־' + m('20' + DIV + '20 = 1') + '.', true),
        opt(m('0.2') + ' שעה', 'חיברת מהירויות: ' + m('20' + DIV + '100') + '. באותו כיוון ב "תופס" רק את ההפרש ' + m('60 ' + MINUS + ' 40') + '.'),
        opt(m('0.5') + ' שעה', 'לקחת רק את חצי השעה והתעלמת מהפער של ' + m('20') + ' ק״מ שצריך לסגור.'),
        opt('שעה וחצי', m('1.5') + ' שעות הן מרגע היציאה של א. נשאלת על הזמן מיציאת ב, ולכן ' + m('1.5 ' + MINUS + ' 0.5 = 1') + '.')
      ],
      hints: ['כמה ק״מ עבר א בחצי שעה לפני שב יצא?', 'הפער חלקי ' + m('60 ' + MINUS + ' 40') + '.']
    },
    {
      mode: 'scene',
      tA: 'גרף מקום וזמן',
      sub: 'מטייל הולך 20 ק״מ בשעה, עומד חצי שעה וחוזר בשעה. הזז את הסמן על הגרף עד הסוף: בגרירה, בכפתורי רבע שעה או בחצים.',
      tip: 'שים לב לשני המספרים: המקום והדרך שנעשתה. הם לא תמיד שווים.',
      cue: 'הגע לסוף הגרף',
      cueDone: 'אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, 300],
      alt: 'גרף מקום מול זמן של מטייל: עולה לעשרים, עומד חצי שעה, וחוזר לאפס, עם סמן שמזיזים',
      nudge: { target: 'graph', text: 'הזז את הסמן בכפתורים, בחצים או בגרירה.' },
      setup: graphScene
    },
    {
      mode: 'quiz',
      tA: 'מהירות ממוצעת',
      sub: 'המטייל הלך 40 ק״מ וחזר לנקודת ההתחלה תוך 2.5 שעות, כולל עצירה. מהי המהירות הממוצעת?',
      tip: 'מהירות ממוצעת = דרך כוללת : זמן כולל. המקום הסופי לא נכנס.',
      btn: 'לסיכום ←',
      win: 'נכון. ' + m('40' + DIV + '2.5 = 16') + ' קמ״ש.',
      wrongSay: 'איזה מספר מודד את הדרך, ואיזה את הזמן כולו?',
      opts: [
        opt(m('16') + ' קמ״ש', 'דרך כוללת ' + m('40') + ' ק״מ, זמן כולל ' + m('2.5') + ' שעות: ' + m('40' + DIV + '2.5 = 16') + '.', true),
        opt(m('0') + ' קמ״ש', 'השתמשת במקום הסופי ' + m('0') + '. מהירות ממוצעת היא לפי הדרך שנעשתה, ' + m('40') + ' ק״מ.'),
        opt(m('20') + ' קמ״ש', 'חילקת ' + m('40' + DIV + '2') + ' בלי חצי השעה של העצירה. העצירה היא חלק מהזמן הכולל.'),
        opt(m('40') + ' קמ״ש', m('40') + ' הוא הדרך הכוללת, לא מהירות. צריך לחלק ב־' + m('2.5') + ' שעות.')
      ],
      hints: ['כמה ק״מ הלך המטייל בסך הכול, בהליכה ובחזרה?', 'חלק את הדרך הכוללת בזמן הכולל, כולל העצירה.']
    },
    {
      mode: 'finish',
      tA: 'סיימת: בעיות תנועה',
      sub: 'עכשיו אתה יודע להפוך דקות לשעות, לצמצם מרחק זה לקראת זה ובאותו כיוון, ולחשב מהירות ממוצעת מגרף.',
      tip: 'דרך = מהירות כפול זמן. זה לקראת זה מחברים מהירויות, באותו כיוון מחסרים אותן.',
      cue: 'אפשר לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'החוק שגילית:',
      formula: m('s = v ' + TIMES + ' t')
    }
  ];

  var PRACTICE = [
    { q: 'רוכב יצא ב־09:15 והגיע ב־10:45 אחרי 36 ק״מ. מהי מהירותו?', o: ['24', '36', '18'], ok: '1.5 שעות, ' + bdi('36' + DIV + '1.5 = 24') + ' קמ״ש.', no: 'הזמן בין 09:15 ל־10:45 הוא שעה וחצי, ' + bdi('1.5') + ' שעות. חלק בו את 36.' },
    { q: 'נוסעים 2 שעות ו־20 דקות ב־30 קמ״ש. כמה ק״מ?', o: ['70', '60', '66'], ok: '20 דקות הן שליש שעה, ' + bdi('2⅓ ' + TIMES + ' 30 = 70') + '.', no: '20 דקות הן ' + bdi('20' + DIV + '60') + ' שעה, לא ' + bdi('0.2') + ' ולא אפס.' },
    { q: 'זה לקראת זה על דרך של 90 ק״מ, במהירויות 4 ו־5 קמ״ש. כמה ק״מ מהראשון נפגשים?', o: ['40', '50', '10'], ok: bdi('90' + DIV + '9 = 10') + ' שעות, ו־' + bdi('4 ' + TIMES + ' 10 = 40') + '.', no: 'חבר מהירויות: ' + bdi('90' + DIV + '9 = 10') + ' שעות, ואז הכפל במהירות של הראשון, 4.' }
  ];

  window.NoamGame.boot({
    slug: 'motion-problems-grade8',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'המרת יחידות', math: 's = v \u00D7 t' },
      { step: 4, name: 'זה לקראת זה', math: 'v1 + v2' },
      { step: 6, name: 'באותו כיוון', math: 'v2 \u2212 v1' },
      { step: 8, name: 'גרף מקום וזמן', math: 'v = s : t' }
    ],
    bonus: {
      label: 'תרגול תנועה 🚴',
      closeLabel: 'סגור את התרגול',
      hint: 'שלוש בעיות קצרות. בחר תשובה בכפתורים או במקלדת.',
      setup: function (box, ctx) {
        var i = 0, answered = false;
        box.innerHTML = '<div class="bTitle">תרגול תנועה</div><div class="bSub" data-q></div>'
          + '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center" data-o></div>'
          + '<div class="bOk" data-ok role="status" hidden></div>'
          + '<button type="button" class="bDice" data-next style="min-height:44px;min-width:44px">שאלה הבאה</button>';
        var q = box.querySelector('[data-q]'), ob = box.querySelector('[data-o]'), ok = box.querySelector('[data-ok]');
        function draw() {
          var p = PRACTICE[i];
          answered = false;
          ok.hidden = true;
          q.textContent = (i + 1) + '. ' + p.q;
          ob.innerHTML = '';
          p.o.forEach(function (v, k) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'bDice';
            b.style.cssText = 'min-height:44px;min-width:60px';
            b.textContent = v;
            b.addEventListener('click', function () {
              if (answered) return;
              ok.hidden = false;
              if (k === 0) { answered = true; ctx.sfx('correct'); ok.innerHTML = 'נכון. ' + p.ok; } else { ctx.sfx('error'); ok.innerHTML = p.no; }
            });
            ob.appendChild(b);
          });
        }
        box.querySelector('[data-next]').addEventListener('click', function () {
          i = (i + 1) % PRACTICE.length;
          ctx.sfx('click');
          draw();
        });
        draw();
      }
    }
  });
}());
