/** אינטרפולציה ואקסטרפולציה — מעריכים בין מדידות ובודקים סבירות מחוץ להן. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402;
  var GOOD = '#1d7a46';
  var BAD = '#b4233d';
  var GRID = '#d9e6eb';
  var ZONE = '#e2ecff';
  var BTN = 'min-height:44px;min-width:44px';
  function sg(n) { return n < 0 ? '\u2212' + (-n) : String(n); }
  function svgText(x, y, text, size, color, anchor) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle')
      + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 13)
      + '" fill="' + (color || PAL.ink) + '">' + text + '</text>';
  }
  function svgHebrew(x, y, text, size, color, anchor) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle')
      + '" direction="rtl" font-family="Heebo, sans-serif" font-size="' + (size || 14)
      + '" font-weight="700" fill="' + (color || PAL.ink) + '">' + text + '</text>';
  }
  /* ---------- סצנה 1: מסווגים יום לפי הטווח ---------- */
  function classifyScene(ctx) {
    var days = [6, 2, 9, 12];
    var expected = [0, 1, 0, 1];
    var names = ['אינטרפולציה', 'אקסטרפולציה'];
    var explain = [
      'יום 6 נמצא בין יום 4 ליום 10, לכן זו אינטרפולציה.',
      'יום 2 קודם למדידה הראשונה ביום 4, לכן זו אקסטרפולציה.',
      'יום 9 נמצא בין יום 4 ליום 10, לכן זו אינטרפולציה.',
      'יום 12 אחרי המדידה האחרונה ביום 10, לכן זו אקסטרפולציה.'
    ];
    var assigned = [-1, -1, -1, -1];
    var selected = 0;
    var cards = [];
    var selectButtons = [];
    var readout;
    var cx = [100, 302];
    var rows = [150, 200, 250, 300];
    function dayX(d) { return 30 + d * 24.4; }
    function label(i) {
      return 'כרטיס יום ' + days[i] + '; חץ שמאלה לאינטרפולציה, חץ ימינה לאקסטרפולציה';
    }
    function render() {
      cards.forEach(function (card, i) {
        var c = assigned[i];
        var x = c < 0 ? 201 : cx[c];
        card.setAttribute('transform', 'translate(' + x + ' ' + rows[i] + ')');
        var ok = c === expected[i];
        card.setAttribute('aria-label', label(i) + (c < 0 ? '; טרם סווג' : '; סווג: ' + names[c] + (ok ? ', נכון' : ', לא נכון')));
        card.querySelector('[data-box]').setAttribute('stroke', c < 0 ? PAL.line : ok ? GOOD : BAD);
        card.querySelector('[data-mark]').textContent = c < 0 ? '' : ok ? '\u2713' : '\u2717';
        card.querySelector('[data-mark]').setAttribute('fill', ok ? GOOD : BAD);
      });
      selectButtons.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === selected)); b.style.outline = i === selected ? '3px solid ' + PAL.warm : ''; });
      var done = assigned.every(function (v, i) { return v === expected[i]; });
      if (done) {
        readout.textContent = 'כל ארבעת הימים סווגו נכון';
        ctx.caption('בין ' + m('4') + ' ל־' + m('10') + ': אינטרפולציה');
        ctx.note('נכון: ימים 6 ו־9 נמצאים בין המדידות, וימים 2 ו־12 מחוץ להן.', 'good');
        if (!ctx.get('classDone')) { ctx.set({ classDone: true }); ctx.sfx('correct'); ctx.burst(12); ctx.solved(); }
      } else {
        ctx.set({ classDone: false });
        var wrong = -1;
        assigned.forEach(function (v, i) { if (wrong < 0 && v >= 0 && v !== expected[i]) wrong = i; });
        if (wrong >= 0) ctx.note(explain[wrong] + ' אפשר לסווג שוב ולתקן.');
        else ctx.note('בחרו כרטיס יום וסווגו אותו בכפתור, בגרירה לצד או בחיצים כשהכרטיס ממוקד.');
        readout.textContent = days.map(function (d, i) {
          return 'יום ' + d + ': ' + (assigned[i] < 0 ? '—' : names[assigned[i]]);
        }).join(' · ');
      }
    }
    function commit(i, c) {
      if (i < 0 || i > 3 || c < 0 || c > 1) return;
      selected = i; assigned[i] = c;
      ctx.sfx(c === expected[i] ? 'tick' : 'error');
      render();
    }
    var out = '<style>.cls-card:focus-visible rect{stroke:' + PAL.warm + ';stroke-width:4}.cls-card{cursor:grab}</style>'
      + svgHebrew(201, 20, 'ספר של מאיה: מדידות ביום 4 וביום 10', 14, PAL.ink)
      + '<rect x="' + dayX(4) + '" y="34" width="' + (dayX(10) - dayX(4)) + '" height="30" fill="' + ZONE + '"/>'
      + svgHebrew(dayX(7), 31, 'בין המדידות', 11, PAL.main)
      + '<path d="M26 64 H380" stroke="' + PAL.ink + '" stroke-width="2.2"/>';
    for (var d = 0; d <= 14; d += 2) out += svgText(dayX(d), 84, String(d), 11, PAL.ink);
    out += '<circle cx="' + dayX(4) + '" cy="64" r="6" fill="' + PAL.warm + '" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + '<circle cx="' + dayX(10) + '" cy="64" r="6" fill="' + PAL.warm + '" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + svgText(dayX(4), 52, '60', 12, PAL.ink) + svgText(dayX(10), 52, '150', 12, PAL.ink)
      + svgHebrew(201, 100, 'ימים על הציר: 2, 6, 9, 12 — לאן שייך כל אחד?', 12, PAL.main)
      + svgHebrew(100, 128, names[0], 14, PAL.main) + svgHebrew(302, 128, names[1], 14, PAL.main)
      + '<path d="M201 112 V324" stroke="' + GRID + '" stroke-width="1.5" stroke-dasharray="4 4"/>';
    for (var i = 0; i < 4; i++) {
      out += '<g id="clsCard' + i + '" class="cls-card" tabindex="0" role="button" aria-label="' + label(i) + '" transform="translate(201 ' + rows[i] + ')">'
        + '<rect data-box x="-62" y="-22" width="124" height="44" rx="12" fill="#fff" stroke="' + PAL.line + '" stroke-width="2.5"/>'
        + svgHebrew(-8, 6, 'יום ' + days[i], 15, PAL.ink)
        + '<text data-mark x="38" y="7" text-anchor="middle" font-size="18" font-weight="700" fill="' + GOOD + '"></text></g>';
    }
    ctx.draw(out);
    cards = [0, 1, 2, 3].map(function (i) { return ctx.el('clsCard' + i); });
    var extra = ctx.extra('<div class="sceneStrip" style="gap:8px;padding:8px 10px">'
      + '<b>בחרו יום, ואז סווגו אותו בכפתורים, בגרירה או בחיצים</b>'
      + '<div style="display:flex;gap:7px;justify-content:center;flex-wrap:wrap">'
      + days.map(function (d, i) { return '<button type="button" id="cls-select-' + i + '" aria-label="בחרו את יום ' + d + '" aria-pressed="false" style="' + BTN + '">יום ' + d + '</button>'; }).join('')
      + '</div><div style="display:flex;gap:7px;justify-content:center;flex-wrap:wrap">'
      + '<button type="button" id="cls-0" aria-label="סווגו כאינטרפולציה" style="' + BTN + '">אינטרפולציה</button>'
      + '<button type="button" id="cls-1" aria-label="סווגו כאקסטרפולציה" style="' + BTN + '">אקסטרפולציה</button></div>'
      + '<div id="clsReadout" role="status" aria-live="polite"></div></div>');
    readout = extra.querySelector('#clsReadout');
    selectButtons = [0, 1, 2, 3].map(function (i) {
      var b = extra.querySelector('#cls-select-' + i);
      b.addEventListener('click', function () { selected = i; ctx.sfx('click'); render(); });
      return b;
    });
    [0, 1].forEach(function (c) {
      extra.querySelector('#cls-' + c).addEventListener('click', function () { commit(selected, c); });
    });
    cards.forEach(function (card, i) {
      card.addEventListener('focus', function () { selected = i; });
      card.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowLeft') { ev.preventDefault(); commit(i, 0); }
        else if (ev.key === 'ArrowRight') { ev.preventDefault(); commit(i, 1); }
        else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); selected = i; render(); }
      });
      var dropX = 201;
      ctx.drag(card, {
        start: function () { selected = i; dropX = assigned[i] < 0 ? 201 : cx[assigned[i]]; },
        move: function (x) { dropX = x; card.setAttribute('transform', 'translate(' + x + ' ' + rows[i] + ')'); },
        end: function () { commit(i, dropX < 201 ? 0 : 1); }
      });
    });
    ctx.register('cls-controls', extra);
    render();
  }
  /* ---------- סצנות 2 ו־3: סמן שעות על קו הנר ---------- */
  function probeScene(ctx, c) {
    var left = 46, right = 372, top = 40, bottom = 214;
    var hour = c.start;
    var handle, readout;
    function px(h) { return left + (h - c.hmin) / (c.hmax - c.hmin) * (right - left); }
    function py(v) { return bottom - (v - c.vmin) / (c.vmax - c.vmin) * (bottom - top); }
    function marker() {
      var v = c.val(hour);
      handle.setAttribute('transform', 'translate(' + px(hour) + ' ' + py(v) + ')');
      handle.setAttribute('aria-label', 'סמן השעות; שעה ' + hour + ', גובה ' + sg(v)
        + ' ס״מ; חץ ימינה או שמאלה משנה את השעה');
      readout.textContent = 'שעה ' + hour + ': גובה ' + sg(v) + ' ס״מ';
    }
    function update() {
      marker();
      var v = c.val(hour);
      ctx.caption('h = ' + m(String(hour)) + '  ·  y = ' + m(sg(v)));
      c.check(hour, v);
    }
    function commit(h) {
      hour = Math.max(c.hmin, Math.min(c.hmax, h));
      update();
    }
    var out = '<style>#probeHandle:focus-visible circle:first-child{stroke:' + PAL.warm + ';stroke-width:4}#probeHandle{cursor:grab}</style>'
      + svgHebrew(201, 20, c.heading, 14, PAL.ink);
    if (c.zone) {
      out += '<rect x="' + px(c.zone[0]) + '" y="' + top + '" width="' + (px(c.zone[1]) - px(c.zone[0])) + '" height="' + (bottom - top) + '" fill="' + ZONE + '"/>'
        + svgHebrew((px(c.zone[0]) + px(c.zone[1])) / 2, top + 14, 'טווח המדידות', 11, PAL.main);
    }
    out += '<g stroke="' + GRID + '" stroke-width="1">';
    for (var v = c.vmin; v <= c.vmax; v += c.ytick) out += '<line x1="' + left + '" y1="' + py(v) + '" x2="' + right + '" y2="' + py(v) + '"/>';
    out += '</g>';
    if (c.vmin < 0) {
      out += '<line x1="' + left + '" y1="' + py(0) + '" x2="' + right + '" y2="' + py(0) + '" stroke="' + BAD + '" stroke-width="2" stroke-dasharray="6 3"/>'
        + svgHebrew(right - 4, py(0) - 4, 'גובה אפס — הנר נגמר', 11, BAD, 'end');
    }
    out += '<path d="M' + left + ' ' + (top - 4) + ' V' + bottom + ' H' + (right + 4) + '" fill="none" stroke="' + PAL.ink + '" stroke-width="2.2"/>';
    for (var vt = c.vmin; vt <= c.vmax; vt += c.ytick) out += svgText(left - 6, py(vt) + 4, sg(vt), 11, PAL.ink, 'end');
    for (var h = c.hmin; h <= c.hmax; h += c.tick) out += svgText(px(h), bottom + 16, String(h), 11, PAL.ink);
    out += svgHebrew(201, bottom + 34, 'שעות', 12, PAL.ink)
      + '<text x="14" y="127" transform="rotate(-90 14 127)" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-size="12" font-weight="700" fill="' + PAL.ink + '">גובה הנר (ס״מ)</text>';
    var xa = c.hmin, xb = c.hmax;
    out += '<polyline points="' + px(xa) + ',' + py(c.val(xa)) + ' ' + px(xb) + ',' + py(c.val(xb)) + '" fill="none" stroke="' + PAL.main + '" stroke-width="3" stroke-dasharray="' + (c.zone ? '7 5' : '0') + '"/>'
      + '<line x1="' + px(2) + '" y1="' + py(c.val(2)) + '" x2="' + px(6) + '" y2="' + py(c.val(6)) + '" stroke="' + PAL.main + '" stroke-width="5" stroke-linecap="round"/>'
      + '<circle cx="' + px(2) + '" cy="' + py(18) + '" r="6" fill="#fff" stroke="' + PAL.main + '" stroke-width="3"/>'
      + '<circle cx="' + px(6) + '" cy="' + py(10) + '" r="6" fill="#fff" stroke="' + PAL.main + '" stroke-width="3"/>'
      + svgText(px(2) + 4, py(18) - 10, '(2, 18)', 12, PAL.ink, 'start')
      + svgText(px(6) + 4, py(10) - 10, '(6, 10)', 12, PAL.ink, 'start')
      + '<g id="probeHandle" tabindex="0" role="button" aria-label="סמן השעות"><circle cx="0" cy="0" r="26" fill="#ffffff" fill-opacity=".02" stroke="' + PAL.main + '" stroke-width="2"/>'
      + '<circle cx="0" cy="0" r="10" fill="' + PAL.warm + '" stroke="' + PAL.ink + '" stroke-width="2.5"/></g>';
    ctx.draw(out);
    handle = ctx.el('probeHandle');
    var extra = ctx.extra('<div class="sceneStrip" style="gap:8px;padding:8px 10px">'
      + '<b>מיקום הסמן</b><div id="probeReadout" role="status" aria-live="polite"></div>'
      + '<div class="stepper" dir="ltr"><div class="unit"><button type="button" id="probe-dec" aria-label="שעה אחת אחורה" style="' + BTN + '">\u2212</button>'
      + '<b>שעות</b><button type="button" id="probe-inc" aria-label="שעה אחת קדימה" style="' + BTN + '">+</button></div></div>'
      + (c.endButton ? '<button type="button" id="candle-end" style="' + BTN + '">הנר נגמר</button>' : '')
      + '<b>בגרירה, בכפתורים או בחיצים</b></div>');
    readout = extra.querySelector('#probeReadout');
    extra.querySelector('#probe-dec').addEventListener('click', function () { ctx.sfx('click'); commit(hour - 1); });
    extra.querySelector('#probe-inc').addEventListener('click', function () { ctx.sfx('click'); commit(hour + 1); });
    if (c.endButton) extra.querySelector('#candle-end').addEventListener('click', function () { c.endButton(hour); });
    handle.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight') commit(hour + 1);
      else if (ev.key === 'ArrowLeft') commit(hour - 1);
      else return;
      ev.preventDefault(); ctx.sfx('tick');
    });
    ctx.drag(handle, {
      start: function () {},
      move: function (x) { commit(Math.round(c.hmin + (x - left) / (right - left) * (c.hmax - c.hmin))); },
      end: function () { update(); }
    });
    ctx.register(c.key, extra);
    update();
  }
  function rateScene(ctx) {
    probeScene(ctx, {
      key: 'probe-controls', heading: 'נר: 18 ס״מ בשעה 2, 10 ס״מ בשעה 6',
      hmin: 2, hmax: 6, tick: 1, vmin: 8, vmax: 20, ytick: 2, start: 3,
      val: function (h) { return 22 - 2 * h; },
      check: function (h, v) {
        if (h === 5) {
          ctx.note('נכון: הקצב ' + m('(10 \u2212 18) \u00F7 4 = \u22122') + ' ס״מ לשעה. שעה 5 היא שעה לפני 6: ' + m('10 + 2 = 12') + '. מהצד השני: ' + m('18 \u2212 3 \u00D7 2 = 12') + '.', 'good');
          if (!ctx.get('rateDone')) { ctx.set({ rateDone: true }); ctx.sfx('correct'); ctx.burst(12); ctx.solved(); }
        } else {
          ctx.set({ rateDone: false });
          ctx.note('הקו יורד ' + m('2') + ' ס״מ בכל שעה (קצב ' + m('\u22122') + '). בשעה ' + h + ' הגובה ' + m(sg(v)) + '. חפשו את שעה 5, שעה אחת לפני המדידה האחרונה.');
        }
      }
    });
  }
  function trustScene(ctx) {
    probeScene(ctx, {
      key: 'trust-controls', heading: 'מעבר לטווח המדידות: מתי הקו מפסיק להיות הגיוני',
      hmin: 0, hmax: 14, tick: 2, vmin: -6, vmax: 24, ytick: 6, start: 6, zone: [2, 6],
      val: function (h) { return 22 - 2 * h; },
      check: function (h, v) {
        if (h === 11) ctx.note('הקו מראה ' + m('0') + ' בשעה 11: ' + m('18 \u2212 2 \u00D7 9 = 0') + '. הנר נגמר. לחצו על הכפתור "הנר נגמר".');
        else if (v < 0) ctx.note('הקו מראה ' + m(sg(v)) + ', אבל נר לא יכול להיות שלילי; הוא נגמר קודם. חזרו אחורה עד הגובה אפס.', 'bad');
        else if (h > 6) ctx.note('מחוץ לטווח המדידות זו אקסטרפולציה: הקו מראה ' + m(sg(v)) + ', אך אין ידיעה שהקצב נשמר. המשיכו שעה אחר שעה.');
        else ctx.note('בתוך הטווח המסומן זו אינטרפולציה. צעדו ימינה מעבר לשעה 6 וראו לאן הקו מגיע.');
      },
      endButton: function (h) {
        if (h === 11) {
          ctx.note('נכון: בשעה 11 הגובה ' + m('0') + ' והנר נגמר. אחרי כן הקו נותן ערכים שליליים שאינם אפשריים בנר.', 'good');
          if (!ctx.get('trustDone')) { ctx.set({ trustDone: true }); ctx.sfx('correct'); ctx.burst(12); ctx.solved(); }
        } else if (h < 11) {
          ctx.sfx('error');
          ctx.note('בשעה ' + h + ' הגובה ' + m(String(22 - 2 * h)) + ' ס״מ, והנר עדיין דולק. הזיזו את הסמן ימינה.', 'bad');
        } else {
          ctx.sfx('error');
          ctx.note('בשעה ' + h + ' הקו כבר שלילי; הנר נגמר קודם. חזרו אחורה לשעה שבה הגובה בדיוק אפס.', 'bad');
        }
      }
    });
  }
  /* ---------- בונוס: תרגול אקראי ---------- */
  function bonusPractice(box, ctx) {
    var q, cls = -1, guess = 0, sequence = 0;
    function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
    function gen() {
      var r = 0, dx = rnd(2, 4), x1 = rnd(1, 5), y1, y2, type, x;
      while (r === 0) r = rnd(-3, 4);
      if (r > 0) { y1 = rnd(2, 10); y2 = y1 + r * dx; } else { y2 = rnd(2, 8); y1 = y2 - r * dx; }
      var x2 = x1 + dx;
      type = Math.random() < 0.5 ? 0 : 1;
      if (type === 0) x = rnd(x1 + 1, x2 - 1);
      else if (Math.random() < 0.5) x = x2 + rnd(1, 3);
      else x = x1 - rnd(1, x1);
      q = { x1: x1, y1: y1, x2: x2, y2: y2, r: r, x: x, type: type, v: y1 + r * (x - x1) };
      cls = -1; guess = 0;
    }
    function render() {
      box.innerHTML = '<div class="bTitle">תרגול מדידות</div>'
        + '<div class="bSub">סווגו את הנקודה, הזינו ערך בכפתורי + ו־\u2212 ולחצו על בדיקה. הקצב תמיד מספר שלם.</div>'
        + '<div class="bChip">שעה ' + m(String(q.x1)) + ': ' + m(String(q.y1)) + ' · שעה ' + m(String(q.x2)) + ': ' + m(String(q.y2)) + '</div>'
        + '<div class="bChip">מה הערך בשעה ' + m(String(q.x)) + '?</div>'
        + '<div class="bForms"><button type="button" class="opt heb" data-cls="0" style="' + BTN + '">אינטרפולציה</button>'
        + '<button type="button" class="opt heb" data-cls="1" style="' + BTN + '">אקסטרפולציה</button></div>'
        + '<div class="stepper" dir="ltr"><div class="unit"><button type="button" data-g="-1" aria-label="הקטינו את הערך ב־1" style="' + BTN + '">\u2212</button>'
        + '<b>ערך</b><span class="var math" data-gv role="status" aria-live="polite"></span><button type="button" data-g="1" aria-label="הגדילו את הערך ב־1" style="' + BTN + '">+</button></div></div>'
        + '<button type="button" class="opt heb" data-check style="' + BTN + '">בדקו</button>'
        + '<div class="bOk" data-fb role="status" aria-live="polite"></div>'
        + '<button type="button" class="bDice" data-roll style="' + BTN + '">שאלה הבאה \u21BB</button>';
      var gv = box.querySelector('[data-gv]');
      var fb = box.querySelector('[data-fb]');
      function paintValues() {
        gv.textContent = sg(guess);
        box.querySelectorAll('[data-cls]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-cls')) === cls));
          b.style.outline = Number(b.getAttribute('data-cls')) === cls ? '3px solid ' + PAL.warm : '';
        });
      }
      box.querySelectorAll('[data-cls]').forEach(function (b) {
        b.addEventListener('click', function () { cls = Number(b.getAttribute('data-cls')); ctx.sfx('click'); paintValues(); });
      });
      box.querySelectorAll('[data-g]').forEach(function (b) {
        b.addEventListener('click', function () {
          guess = Math.max(-30, Math.min(60, guess + Number(b.getAttribute('data-g'))));
          ctx.sfx('click'); paintValues();
        });
      });
      box.querySelector('[data-check]').addEventListener('click', function () {
        if (cls < 0) { fb.textContent = 'קודם סווגו: האם הנקודה בין המדידות או מחוצה להן?'; fb.style.color = BAD; return; }
        var k = q.x - q.x1, dx = q.x2 - q.x1;
        var text = (cls === q.type ? 'סיווג נכון. ' : 'הסיווג שונה: זו ' + (q.type === 0 ? 'אינטרפולציה' : 'אקסטרפולציה') + '. ')
          + 'קצב: ' + m('(' + q.y2 + ' \u2212 ' + q.y1 + ') \u00F7 ' + dx + ' = ' + sg(q.r)) + '. '
          + 'חישוב: ' + m(q.y1 + ' + (' + sg(q.r) + ') \u00D7 (' + sg(k) + ') = ' + sg(q.v)) + '. ';
        if (guess !== q.v) text += 'הערך שהזנתם, ' + m(sg(guess)) + ', שונה מהתוצאה. ';
        if (q.v < 0) text += 'אזהרה: התוצאה שלילית, וייתכן שהמצב המתואר כבר נגמר.';
        else if (q.type === 1) text += 'מחוץ לטווח המדידות זו הערכה זהירה בלבד.';
        var ok = guess === q.v && cls === q.type;
        fb.textContent = '';
        fb.insertAdjacentHTML('beforeend', text);
        fb.style.color = ok ? GOOD : BAD;
        ctx.sfx(ok ? 'correct' : 'error');
      });
      box.querySelector('[data-roll]').addEventListener('click', function () {
        sequence++; gen(); ctx.sfx('click'); render(); box.setAttribute('data-roll-number', String(sequence));
      });
      paintValues();
    }
    gen();
    render();
  }
  function tempRow(h, v) { return 'שעה ' + m(String(h)) + ': ' + m(v + '\u00B0'); }
  var steps = [
    {
      mode: 'intro', tA: 'אינטרפולציה ואקסטרפולציה',
      sub: 'מאיה מדדה כמה עמודים קראה בספר. נלמד להעריך בין מדידות, ולבדוק אם אפשר להאמין להערכה מחוץ להן.',
      tip: 'שלום! בין מדידות אנחנו מעריכים, ומחוץ להן אנחנו מנחשים בזהירות.',
      emoji: '📏', eq: m('(y\u2082 \u2212 y\u2081) \u00F7 (x\u2082 \u2212 x\u2081)'),
      art: '<svg viewBox="0 0 360 150" width="100%" role="img" aria-label="ציר ימים עם שתי מדידות: ביום 4 קראה מאיה 60 עמודים וביום 10 קראה 150 עמודים">'
        + '<path d="M30 110 H335" stroke="#0c2340" stroke-width="3"/>'
        + '<rect x="95" y="30" width="146" height="80" fill="#e2ecff"/>'
        + '<circle cx="95" cy="110" r="8" fill="#f59e0b" stroke="#0c2340" stroke-width="2"/>'
        + '<circle cx="241" cy="110" r="8" fill="#f59e0b" stroke="#0c2340" stroke-width="2"/>'
        + '<text x="95" y="132" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="15" fill="#0c2340">4</text>'
        + '<text x="241" y="132" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="15" fill="#0c2340">10</text>'
        + '<text x="95" y="22" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="15" fill="#0c2340">60</text>'
        + '<text x="241" y="22" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="15" fill="#0c2340">150</text></svg>',
      note: 'ביום 4 קראה מאיה ' + m('60') + ' עמודים, וביום 10 קראה ' + m('150') + '. הקצב ' + m('90 \u00F7 6 = 15') + ', ולכן ביום 6: ' + m('60 + 2 \u00D7 15 = 90') + '.',
      cue: 'בכפתורים, בגרירה או במקלדת — נתחיל לסווג ימים', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'בתוך הטווח או מחוצה לו',
      sub: 'סווגו כל יום: אינטרפולציה (בין יום 4 ליום 10) או אקסטרפולציה (מחוץ להן). אפשר בכפתורים, בגרירה או במקלדת.',
      tip: 'שאלו את עצמכם: האם היום נמצא בין שתי המדידות, או לפני הראשונה או אחרי האחרונה?',
      cue: 'סווגו את ארבעת הימים', cueDone: 'כל ארבעת הימים סווגו נכון. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 330], alt: 'ציר ימים מאפס עד ארבעה עשר עם מדידות ביום 4 ובעשרה, ואזור מסומן בין המדידות; ארבעה כרטיסי ימים 6, 2, 9 ו־12 למיון לאינטרפולציה או לאקסטרפולציה',
      nudge: { target: 'cls-controls', text: 'בחרו יום ולחצו על אינטרפולציה או אקסטרפולציה. אפשר גם לגרור כרטיס, או ללחוץ חץ שמאלה או ימינה כשהכרטיס ממוקד.' },
      setup: classifyScene
    },
    {
      mode: 'scene', tA: 'חיישן קצב',
      sub: 'נר היה בגובה 18 ס״מ בשעה 2 ו־10 ס״מ בשעה 6. הציבו את הסמן בשעה 5 וקראו את הגובה. אפשר בכפתורי + ו־\u2212, בגרירה או בחיצים.',
      tip: 'קודם מחשבים קצב: כמה הגובה משתנה בכל שעה? אחר כך מחפשים את שעה 5 על הקו.',
      cue: 'הציבו את הסמן בשעה 5', cueDone: 'קראתם 12 ס״מ בשעה 5. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 270], alt: 'גרף קו יורד של גובה נר בין שעה שתיים לשעה שש, מגובה שמונה עשר לגובה עשרה, וסמן שניתן להזיז בצעדי שעה',
      nudge: { target: 'probe-controls', text: 'לחצו על + או \u2212 עד שהסמן בשעה 5, או גררו אותו, או השתמשו בחצים כשהסמן ממוקד.' },
      setup: rateScene
    },
    {
      mode: 'quiz', tA: 'בוחרים מדידות מקיפות',
      sub: 'טבלת טמפרטורות: ' + tempRow(1, 12) + ' · ' + tempRow(3, 18) + ' · ' + tempRow(6, 21) + ' · ' + tempRow(8, 27) + '. מה הטמפרטורה בשעה 4?',
      tip: 'לוקחים את המדידה הקרובה לפני שעה 4 ואת הקרובה אחרי. אחר כך מחשבים קצב ביניהן.', btn: 'המשך ←',
      win: 'בדיוק: בין שעה 3 לשעה 6 הקצב 1, ולכן בשעה 4 הטמפרטורה 19.',
      wrongSay: 'לאינטרפולציה לוקחים את המדידה הקרובה לפני ואת הקרובה אחרי.',
      opts: [
        { t: m('21\u00B0'), f: 'לקחתם את שעות 1 ו־3 (קצב 3), אבל הן אינן מקיפות את שעה 4. לאינטרפולציה לוקחים את המדידה הקרובה לפני ואת הקרובה אחרי.' },
        { t: m('19\u00B0'), c: true, f: 'נכון: בין 3 ל־6 הקצב ' + m('(21 \u2212 18) \u00F7 3 = 1') + ', ולכן ' + m('18 + 1 = 19') + '.' },
        { t: m('15\u00B0'), f: 'לקחתם את שעות 6 ו־8 (קצב 3) וחזרתם שעתיים אחורה מ־21. שתי המדידות האלה אינן מקיפות את שעה 4.' },
        { t: m('19.5\u00B0'), f: 'לקחתם אמצע בין 18 ל־21, אבל 4 אינו באמצע בין 3 ל־6.' }
      ],
      hints: ['שעה 4 נמצאת בין שעה 3 לשעה 6.', 'הקצב בין המדידות ' + m('(21 \u2212 18) \u00F7 (6 \u2212 3)') + '.', 'מהשעה 3 עברה שעה אחת: ' + m('18 + 1 \u00D7 1') + '.']
    },
    {
      mode: 'quiz', tA: 'אינטרפולציה בחישוב',
      sub: 'מפלס מים: 5 ס״מ בדקה 2, ו־11 ס״מ בדקה 5. מה המפלס בדקה 4?',
      tip: 'חשבו קצב לדקה, ואז כמה דקות עברו מהמדידה הראשונה.', btn: 'המשך ←',
      win: 'נכון: הקצב 2 לדקה, ועברו שתי דקות מדקה 2, לכן 9.',
      wrongSay: 'חשבו קצב ואז הכפילו אותו במספר הדקות שעברו מהמדידה.',
      opts: [
        { t: m('8'), f: 'לקחתם אמצע בין 5 ל־11, אבל דקה 4 אינה באמצע בין דקה 2 לדקה 5.' },
        { t: m('7'), f: 'הוספתם את הקצב פעם אחת בלבד (5 + 2). כמה דקות עברו מהמדידה?' },
        { t: m('9'), c: true, f: 'נכון: הקצב ' + m('(11 \u2212 5) \u00F7 3 = 2') + ', ולכן ' + m('5 + 2 \u00D7 2 = 9') + '.' },
        { t: m('13'), f: 'המשכתם קדימה מ־11 במקום לחזור לדקה 4. דקה 4 נמצאת בין המדידות.' }
      ],
      hints: ['הקצב ' + m('(11 \u2212 5) \u00F7 (5 \u2212 2)') + '.', 'מדקה 2 עד דקה 4 עברו שתי דקות.', m('5 + 2 \u00D7 2') + '.']
    },
    {
      mode: 'scene', tA: 'מתי מפסיקים להאמין',
      sub: 'חזרה לנר: 18 ס״מ בשעה 2 ו־10 ס״מ בשעה 6. המשיכו את הקו מעבר לטווח המדידות עד שהוא מגיע לאפס, ואז לחצו "הנר נגמר". אפשר בכפתורים, בגרירה או בחיצים.',
      tip: 'האזור הכחול והכיתוב "טווח המדידות" מסמנים איפה יש מדידות אמיתיות. מחוצה לו הקו הוא רק ניחוש.',
      cue: 'הגיעו לשעה 11 ולחצו "הנר נגמר"', cueDone: 'מצאתם מתי הנר נגמר. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 270], alt: 'גרף קו יורד של גובה נר בשעות אפס עד ארבע עשרה; אזור המדידות בין שעה שתיים לשש מסומן בתווית, קו אפס מסומן, וסמן שניתן להזיז גם מעבר לטווח',
      nudge: { target: 'trust-controls', text: 'הזיזו את הסמן ימינה בכפתור + או בחץ עד שהגובה אפס, ואז לחצו על "הנר נגמר".' },
      setup: trustScene
    },
    {
      mode: 'quiz', tA: 'אקסטרפולציה — מה סביר?',
      sub: 'לפי הקו של הנר (18 ס״מ בשעה 2, 10 ס״מ בשעה 6), מה גובה הנר אחרי 12 שעות, ומה סביר?',
      tip: 'חשבו מה הקו נותן בשעה 12, ואז שאלו אם נר יכול להיות בגובה כזה.', btn: 'המשך ←',
      win: 'נכון: הקו נותן שלילי, אבל הנר נגמר בשעה 11 ולכן גובהו 0.',
      wrongSay: 'בדקו אם ערך הקו אפשרי במציאות.',
      opts: [
        { t: m('\u22122') + ' ס״מ', f: 'זה מה שהקו מראה, אבל גובה של נר לא יכול להיות שלילי; הוא נגמר.' },
        { t: m('2') + ' ס״מ', f: 'זה הגובה בשעה 10, לא בשעה 12.' },
        { t: m('26') + ' ס״מ', f: 'הוספתם 2 לשעה במקום להפחית. הנר נשרף, הוא לא גבוה יותר.' },
        { t: m('0') + ' ס״מ, הנר כבר נגמר', c: true, f: 'נכון: הקו נותן ' + m('\u22122') + ', אבל נר אינו שלילי. הוא נגמר בשעה 11: ' + m('18 \u2212 2 \u00D7 9 = 0') + '.' }
      ],
      hints: ['בשעה 12 עברו 10 שעות מהמדידה בשעה 2.', m('18 \u2212 2 \u00D7 10') + '.', 'האם נר יכול להיות בגובה שלילי?']
    },
    {
      mode: 'quiz', tA: 'כשהקצב משתנה',
      sub: 'טמפרטורה: ' + tempRow(0, 10) + ' · ' + tempRow(2, 16) + ' · ' + tempRow(4, 18) + ' · ' + tempRow(8, 34) + '. מה הטמפרטורה בשעה 6?',
      tip: 'הקצב לא היה אחיד בכל הטווח. השתמשו בשתי המדידות שמקיפות את שעה 6.', btn: 'לסיכום ←',
      win: 'נכון: בין שעה 4 לשעה 8 הקצב 4, ולכן בשעה 6: 26.',
      wrongSay: 'לוקחים את המדידות הקרובות משני הצדדים, לא את כל הטווח.',
      opts: [
        { t: m('28\u00B0'), f: 'חישבתם קצב ממוצע כולל ' + m('(34 \u2212 10) \u00F7 8 = 3') + ' ו־' + m('10 + 6 \u00D7 3 = 28') + '. הקצב השתנה בין הקטעים.' },
        { t: m('20\u00B0'), f: 'הוספתם 2 שעות בלי להכפיל בקצב: 18 + 2.' },
        { t: m('30\u00B0'), f: 'ירדתם צעד אחד בלבד מ־34 (34 \u2212 4). שעה 6 נמצאת שעתיים לפני שעה 8, לא שעה אחת.' },
        { t: m('26\u00B0'), c: true, f: 'נכון: הקצב בין 4 ל־8 הוא ' + m('(34 \u2212 18) \u00F7 4 = 4') + ', ולכן ' + m('18 + 2 \u00D7 4 = 26') + '.' }
      ],
      hints: ['שעה 6 נמצאת בין שעה 4 לשעה 8.', 'הקצב בקטע הזה ' + m('(34 \u2212 18) \u00F7 4') + '.', m('18 + 2 \u00D7 4') + '.']
    },
    {
      mode: 'finish', tA: 'סיימתם את מסע המדידות',
      sub: 'סיווגתם נקודות, חישבתם קצב, העריכתם בין מדידות ובדקתם מתי המשך הקו אינו הגיוני.',
      tip: 'כל הכבוד! בין מדידות מחשבים קצב. מעבר להן בודקים אם ההמשך הגיוני.',
      cue: 'אפשר להמשיך לתרגול הבונוס או לשחק שוב', btn: 'משחק חדש ↻',
      finalLead: 'כלל ההערכה:',
      formula: 'חשבו קצב בין שתי מדידות מקיפות ← ערך = ערך ראשון + קצב × מרחק ← מחוץ לטווח בדקו שהתוצאה הגיונית'
    }
  ];
  window.NoamGame.boot({
    slug: 'interpolation-extrapolation-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 3, name: 'בחירת מדידות מקיפות', math: '18 + 1 = 19' },
      { step: 4, name: 'אינטרפולציה בקצב קבוע', math: '5 + 2 \u00D7 2 = 9' },
      { step: 6, name: 'סבירות באקסטרפולציה', math: '18 \u2212 2 \u00D7 9 = 0' },
      { step: 7, name: 'שינוי קצב בין קטעים', math: '18 + 2 \u00D7 4 = 26' }
    ],
    bonus: {
      label: 'תרגול מדידות', closeLabel: 'סגרו את התרגול', hint: 'סווגו, הזינו ערך ובדקו את הקצב.',
      setup: bonusPractice
    }
  });
}());
