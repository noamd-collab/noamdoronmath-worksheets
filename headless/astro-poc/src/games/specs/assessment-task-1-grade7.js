/** משימת הערכה 1 לכיתה ז׳: יומן משלחת — זוויות, ציר מספרים ומערכת צירים. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var MUTED = '#475569', BAD = '#b91c1c';
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function num(v) { return v < 0 ? '−' + Math.abs(v) : String(v); }
  function pair(x, y) { return '(' + x + ', ' + y + ')'; }
  function mt(x, y, label, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 14)
      + '" fill="' + (colour || PAL.ink) + '" text-anchor="' + (anchor || 'middle') + '">' + label + '</text>';
  }
  function ht(x, y, label, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="rtl" font-family="Heebo, sans-serif" font-size="14" font-weight="700" fill="'
      + (colour || PAL.ink) + '" text-anchor="middle">' + label + '</text>';
  }
  var BS = 'min-height:44px;min-width:56px;border:2px solid ' + PAL.main + ';border-radius:12px;background:' + PAL.soft + ';color:' + PAL.dark + ';font-size:20px';
  var FOCUS = '<style>.hd:focus-visible .ring{stroke:' + PAL.dark + ';stroke-width:3}.slot:focus-visible .ring{stroke:' + PAL.dark + ';stroke-width:3}</style>';

  /* ---------- סצנה 1: מד זווית ---------- */
  var CX = 201, CY = 240, R = 150;
  function polar(r, deg) {
    var a = deg * Math.PI / 180;
    return [Math.round((CX + r * Math.cos(a)) * 10) / 10, Math.round((CY - r * Math.sin(a)) * 10) / 10];
  }
  function protractor() {
    var s = '<path d="M' + (CX - R) + ' ' + CY + ' A' + R + ' ' + R + ' 0 0 1 ' + (CX + R) + ' ' + CY + ' Z" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>';
    for (var d = 0; d <= 180; d += 10) {
      var p1 = polar(R, d), p2 = polar(R - (d % 30 === 0 ? 14 : 8), d);
      s += '<line x1="' + p1[0] + '" y1="' + p1[1] + '" x2="' + p2[0] + '" y2="' + p2[1] + '" stroke="' + PAL.ink + '" stroke-width="1"/>';
      if (d % 30 === 0) {
        var pi = polar(R - 28, d), po = polar(R + 13, d);
        s += mt(pi[0], pi[1] + 4, d, 12, PAL.dark) + mt(po[0], po[1] + 4, 180 - d, 12, MUTED);
      }
    }
    s += '<line x1="' + (CX - R - 10) + '" y1="' + CY + '" x2="' + (CX + R + 10) + '" y2="' + CY + '" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<circle cx="' + CX + '" cy="' + CY + '" r="4" fill="' + PAL.ink + '"/>'
      + ht(CX + R - 30, CY + 22, 'שוק') + ht(CX, CY + 22, 'קודקוד')
;
    return s;
  }
  function sceneProtractor(ctx) {
    var targets = [65, 140], phase = 0, angle = 90, cls = null, solved = false, classButtons = [];
    ctx.draw(FOCUS + protractor()
      + '<path id="wedge" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="1.5" opacity="0.9"/>'
      + '<line id="rayLine" x1="' + CX + '" y1="' + CY + '" stroke="' + PAL.main + '" stroke-width="4" stroke-linecap="round"/>'
      + '<g id="aHandle" class="hd" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="180" style="cursor:grab">'
      + '<circle class="ring" r="24" fill="transparent" stroke="none"/><circle r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>');
    var handle = ctx.el('aHandle');
    function target() { return targets[Math.min(phase, 1)]; }
    function paint() {
      var tip = polar(R - 6, angle), w = polar(40, angle);
      ctx.el('rayLine').setAttribute('x2', tip[0]); ctx.el('rayLine').setAttribute('y2', tip[1]);
      ctx.el('wedge').setAttribute('d', 'M' + CX + ' ' + CY + ' L' + (CX + 40) + ' ' + CY + ' A40 40 0 0 0 ' + w[0] + ' ' + w[1] + ' Z');
      handle.setAttribute('transform', 'translate(' + tip[0] + ' ' + tip[1] + ')');
      handle.setAttribute('aria-valuenow', angle);
      handle.setAttribute('aria-valuetext', angle + ' מעלות');
      handle.setAttribute('aria-label', 'קצה הקרן, ' + angle + ' מעלות; חיצים משנים מעלה אחת, עמוד למעלה ולמטה חמש מעלות');
      ctx.caption('מדידה ' + m(String(Math.min(phase + 1, 2))) + ': הצב ' + m(target() + '°') + ' · כרגע: ' + m(angle + '°'));
    }
    function setAngle(v) { angle = clamp(v, 0, 180); ctx.sfx('tick'); paint(); }
    function confirm() {
      if (solved) return;
      var t = target(), kind = t < 90 ? 'חדה' : 'קהה';
      if (cls === null) { ctx.sfx('error'); ctx.note('קודם בחר: ' + m(t + '°') + ' חדה או קהה?'); return; }
      if (cls !== kind) {
        ctx.sfx('error');
        ctx.note(m(t + '°') + (t < 90 ? ' קטנה' : ' גדולה') + ' מ־' + m('90°') + ', ולכן היא ' + kind + '.');
        return;
      }
      if (angle !== t) {
        ctx.sfx('error');
        ctx.note(angle === 180 - t ? m(angle + '°') + ' הוא מהסקאלה השנייה. מתחילים מאפס על השוק.'
          : 'הקרן ב־' + m(angle + '°') + ', היעד ' + m(t + '°') + '. ' + (angle < t ? 'הגדל' : 'הקטן') + ' את הזווית.');
        return;
      }
      phase++; cls = null; classButtons.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      ctx.sfx('correct'); ctx.burst(12);
      if (phase >= 2) { solved = true; paint(); ctx.note('שתי מדידות נכונות.', 'good'); ctx.solved(); return; }
      paint(); ctx.note('נכון. עכשיו הצב ' + m('140°') + ' וסווג.', 'good');
    }
    handle.addEventListener('keydown', function (e) {
      var k = e.key, d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[k];
      if (d) { e.preventDefault(); setAngle(angle + d); }
      else if (k === 'Home') { e.preventDefault(); setAngle(0); }
      else if (k === 'End') { e.preventDefault(); setAngle(180); }
      else if (k === 'Enter') { e.preventDefault(); confirm(); }
    });
    ctx.drag(handle, { move: function (x, y) { angle = clamp(Math.round(Math.atan2(CY - y, x - CX) * 180 / Math.PI), 0, 180); paint(); } });
    [['חדה', 'acute'], ['קהה', 'obtuse']].forEach(function (c) {
      var b = ctx.button(c[0], function () {
        cls = c[0]; classButtons.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); ctx.sfx('click');
      }, { id: 'cls-' + c[1], ghost: true });
      b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'הזווית ' + c[0]); classButtons.push(b);
    });
    [[-5, '−5'], [-1, '−1'], [1, '+1'], [5, '+5']].forEach(function (c) {
      var b = ctx.button(c[1], function () { setAngle(angle + c[0]); }, { id: 'adj' + (c[0] < 0 ? 'M' : 'P') + Math.abs(c[0]), ghost: true });
      b.setAttribute('aria-label', (c[0] < 0 ? 'הקטן ב' : 'הגדל ב') + Math.abs(c[0]) + ' מעלות');
    });
    ctx.button('אשר מדידה', confirm, { id: 'confirmAngle', target: 'confirmAngle' });
    paint(); ctx.note('סווג, הצב את הקרן ואשר: גרירה, כפתורים או מקשי החצים.');
  }

  /* ---------- סצנה 2: צמודות וקודקודיות ---------- */
  function sceneLines(ctx) {
    var CXX = 201, CYY = 150;
    function pt(r, deg) { var a = deg * Math.PI / 180; return [CXX + r * Math.cos(a), CYY - r * Math.sin(a)]; }
    var slots = [
      { id: 'sB', name: 'B, צמודה לזווית ' + 35, deg: 107.5, want: 145, val: null },
      { id: 'sC', name: 'C, קודקודית לזווית ' + 35, deg: 197.5, want: 35, val: null },
      { id: 'sD', name: 'D, צמודה לזווית ' + 35, deg: 287.5, want: 145, val: null }
    ];
    var cards = [35, 145, 55], sel = 0, solvedDone = false, dragVal = null, cardEls = [];
    var l1a = pt(150, 35), l1b = pt(150, 215), l2a = pt(150, 0), l2b = pt(150, 180);
    var html = FOCUS + '<line x1="' + l2a[0] + '" y1="' + l2a[1] + '" x2="' + l2b[0] + '" y2="' + l2b[1] + '" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<line x1="' + l1a[0] + '" y1="' + l1a[1] + '" x2="' + l1b[0] + '" y2="' + l1b[1] + '" stroke="' + PAL.dark + '" stroke-width="3"/>'
      + mt(CXX + 60, CYY - 10, '35°', 15, PAL.dark);
    slots.forEach(function (s) {
      var p = pt(78, s.deg);
      s.x = p[0]; s.y = p[1];
      html += '<g id="' + s.id + '" class="slot" tabindex="0" role="button" transform="translate(' + s.x + ' ' + s.y + ')">'
        + '<circle class="ring" r="26" fill="#fff" stroke="' + PAL.line + '" stroke-width="2.5"/>'
        + '<text id="' + s.id + 't" y="5" direction="ltr" font-family="Secular One, sans-serif" font-size="15" text-anchor="middle" fill="' + MUTED + '">?</text></g>';
    });
    cards.forEach(function (v, i) {
      html += '<g id="card' + i + '" aria-hidden="true" style="cursor:grab" transform="translate(' + (80 + i * 120) + ' 300)">'
        + '<rect x="-34" y="-22" width="68" height="44" rx="10" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="2"/>'
        + mt(0, 5, v + '°', 16, PAL.dark) + '</g>';
    });
    ctx.draw(html);
    var box = ctx.extra('<div dir="ltr" style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">'
      + cards.map(function (v, i) {
        return '<button type="button" id="val' + i + '" data-val="' + v + '" aria-label="הנח ' + v + ' מעלות בזווית הנבחרת" style="min-height:44px;min-width:64px;border:2px solid '
          + PAL.main + ';border-radius:12px;background:' + PAL.soft + ';color:' + PAL.dark + ';font-size:18px">' + v + '°</button>';
      }).join('') + '</div>');
    ctx.register('cards', box);
    function slotEl(i) { return ctx.el(slots[i].id); }
    function paint() {
      slots.forEach(function (s, i) {
        var ok = s.val === s.want, g = slotEl(i), ring = g.querySelector('.ring');
        ring.setAttribute('stroke', i === sel ? PAL.dark : (s.val === null ? PAL.line : (ok ? PAL.good : BAD)));
        ring.setAttribute('stroke-width', i === sel ? '4' : '2.5');
        g.querySelector('text').textContent = s.val === null ? '?' : s.val + '°';
        g.setAttribute('aria-label', 'זווית ' + s.name.replace(/ \d+$/, '') + (s.val === null ? ', ריקה' : ', ' + s.val + ' מעלות') + (i === sel ? ', נבחרה' : ''));
      });
      var left = slots.filter(function (s) { return s.val !== s.want; }).length;
      ctx.caption('זווית נבחרת: ' + m(['B', 'C', 'D'][sel]) + ' · נותרו ' + m(String(left)) + ' להשלים');
    }
    function feedback(i) {
      var s = slots[i], nm = m(['B', 'C', 'D'][i]);
      if (s.val === s.want) { ctx.sfx('correct'); ctx.note(s.want === 145 ? 'נכון: ' + m('180° − 35° = 145°') + '.' : 'נכון: קודקודיות שוות.', 'good'); }
      else {
        ctx.sfx('error');
        if (s.val === 55) ctx.note('צמודות משלימות ל־' + m('180°') + ', לא ל־' + m('90°') + '.');
        else if (s.want === 35) ctx.note(nm + ' מול ' + m('35°') + ': קודקודית, ולכן שווה לה.');
        else ctx.note(nm + ' סמוכה ל־' + m('35°') + ' על קו ישר: ' + m('35° + ? = 180°') + '. צמודות אינן שוות.');
      }
      if (!solvedDone && slots.every(function (x) { return x.val === x.want; })) {
        solvedDone = true; ctx.burst(14); ctx.note('נכון: ' + m('145°') + ', ' + m('35°') + ', ' + m('145°') + '.', 'good'); ctx.solved();
      }
    }
    function place(i, v) { slots[i].val = v; paint(); feedback(i); }
    function choose(i) { sel = (i + 3) % 3; ctx.sfx('tick'); paint(); }
    slots.forEach(function (s, i) {
      var g = slotEl(i);
      g.addEventListener('click', function () { choose(i); });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(i); }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); choose(i + 1); slotEl((i + 1) % 3).focus(); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); choose(i - 1); slotEl((i + 2) % 3).focus(); }
      });
    });
    box.querySelectorAll('[data-val]').forEach(function (b) {
      b.addEventListener('click', function () { place(sel, Number(b.getAttribute('data-val'))); });
    });
    cards.forEach(function (v, i) {
      var el = ctx.el('card' + i), home = 80 + i * 120;
      cardEls.push(el);
      ctx.drag(el, {
        start: function () { dragVal = v; },
        move: function (x, y) { el.setAttribute('transform', 'translate(' + x + ' ' + y + ')'); },
        end: function () {
          var tr = el.getAttribute('transform').match(/translate\(([-\d.]+) ([-\d.]+)\)/), best = -1, bd = 60;
          slots.forEach(function (s, k) { var d = Math.hypot(s.x - Number(tr[1]), s.y - Number(tr[2])); if (d < bd) { bd = d; best = k; } });
          el.setAttribute('transform', 'translate(' + home + ' 300)');
          if (best >= 0) { sel = best; place(best, dragVal); }
        }
      });
    });
    ctx.button('זווית הבאה', function () { choose(sel + 1); }, { id: 'nextAngle', target: 'nextAngle', ghost: true });
    paint(); ctx.note('בחר זווית (כפתור "זווית הבאה", Tab או לחיצה), ואז הנח בה ערך: גרור כרטיס, או לחץ על כפתור הערך.');
  }

  /* ---------- סצנה 3: ציר המפלסים ---------- */
  function sceneLevels(ctx) {
    var AX = 190, pos = 0, phase = 0, done = false;
    function yv(v) { return 20 + (6 - v) * 15; }
    var html = FOCUS + '<rect x="0" y="' + yv(0) + '" width="402" height="' + (350 - yv(0)) + '" fill="' + PAL.soft + '" opacity="0.6"/>'
      + '<line x1="' + AX + '" y1="14" x2="' + AX + '" y2="352" stroke="' + PAL.ink + '" stroke-width="2.5"/>';
    for (var v = -16; v <= 6; v++) {
      html += '<line x1="' + (AX - (v % 2 === 0 ? 8 : 5)) + '" y1="' + yv(v) + '" x2="' + (AX + (v % 2 === 0 ? 8 : 5)) + '" y2="' + yv(v) + '" stroke="' + PAL.ink + '"/>';
      if (v % 2 === 0 || v === 5 || v === -3) html += mt(AX - 22, yv(v) + 4, num(v), 12, MUTED, 'end');
    }
    html += '<line x1="40" y1="' + yv(0) + '" x2="362" y2="' + yv(0) + '" stroke="' + PAL.dark + '" stroke-width="2" stroke-dasharray="6 4"/>'
      + ht(330, yv(0) - 6, 'פני הים', PAL.dark)
      + '<circle cx="' + (AX + 70) + '" cy="' + yv(5) + '" r="9" fill="' + PAL.good + '"/>' + ht(AX + 112, yv(5) + 5, 'נשר') + mt(AX + 150, yv(5) + 5, '+5', 14, PAL.good)
      + '<circle cx="' + (AX + 70) + '" cy="' + yv(-3) + '" r="9" fill="' + MUTED + '"/>' + ht(AX + 128, yv(-3) + 5, 'פתח המערה') + mt(AX + 190, yv(-3) + 5, '−3', 14, MUTED)
      + '<g id="diver" class="hd" tabindex="0" role="slider" aria-valuemin="-16" aria-valuemax="6" style="cursor:grab">'
      + '<circle class="ring" r="24" fill="transparent" stroke="none"/><circle r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/>'
      + '<text y="5" font-size="12" text-anchor="middle" fill="#fff">צ</text></g>';
    ctx.draw(html);
    var diver = ctx.el('diver');
    var box = ctx.extra('<div id="distChoices" dir="ltr" style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap" hidden>'
      + [['2', 'המרחק הוא 2'], ['8', 'המרחק הוא 8'], ['−8', 'המרחק הוא מינוס 8']].map(function (c) {
        return '<button type="button" data-dist="' + c[0] + '" aria-label="' + c[1] + '" style="' + BS + '">' + c[0] + '</button>';
      }).join('') + '</div>');
    ctx.register('dist', box);
    function say() {
      if (phase === 0) ctx.note('הצב את הצוללן בפתח המערה, במפלס ' + m('−3') + '.');
      else if (phase === 1) ctx.note('הצוללן ב־' + m('−3') + ', והנשר ב־' + m('5') + '. בחר את המרחק ביניהם: ספור ' + m('3') + ' צעדים עד האפס ועוד ' + m('5') + '.');
      else if (phase === 2) ctx.note(m('5 − (−3) = 8') + '. עכשיו הורד את הצוללן אל ' + m('−14') + '.');
      else if (pos === -5) ctx.note(m('−14 + 9 = −5') + '. הוא עדיין מתחת לפני הים, אבל רק ' + m('5') + ' מטרים.', 'good');
      else ctx.note('עלה ' + m(String(Math.max(0, pos + 14))) + ' מתוך ' + m('9') + ' צעדים. עלייה מוסיפה לערך.');
    }
    function paint() {
      diver.setAttribute('transform', 'translate(' + AX + ' ' + yv(pos) + ')');
      diver.setAttribute('aria-valuenow', pos);
      diver.setAttribute('aria-valuetext', pos < 0 ? 'מינוס ' + Math.abs(pos) + ' מטרים' : pos + ' מטרים');
      diver.setAttribute('aria-label', 'הצוללן; חיצים למעלה ולמטה משנים צעד אחד, עמוד למעלה ולמטה חמישה צעדים');
      box.querySelector('#distChoices').hidden = phase !== 1;
      ctx.caption('מפלס הצוללן: ' + m(num(pos)));
    }
    function moved() {
      if (phase === 0 && pos === -3) { phase = 1; ctx.sfx('correct'); }
      else if (phase === 2 && pos === -14) { phase = 3; ctx.sfx('correct'); ctx.note('הצוללן ב־' + m('−14') + '. עכשיו עולה ' + m('9') + ' צעדים.'); paint(); return; }
      else if (phase === 3 && pos === -5 && !done) { done = true; paint(); say(); ctx.sfx('correct'); ctx.burst(14); ctx.solved(); return; }
      paint(); say();
    }
    function setPos(v) { pos = clamp(v, -16, 6); ctx.sfx('tick'); moved(); }
    diver.addEventListener('keydown', function (e) {
      var d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key];
      if (d) { e.preventDefault(); setPos(pos + d); }
    });
    ctx.drag(diver, { move: function (x, y) { pos = clamp(Math.round(6 - (y - 20) / 15), -16, 6); paint(); }, end: moved });
    box.querySelectorAll('[data-dist]').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = b.getAttribute('data-dist');
        if (c === '8') { phase = 2; ctx.sfx('correct'); paint(); say(); }
        else { ctx.sfx('error'); ctx.note(c === '2' ? m('−3 + 5 = 2') + ' הוא סכום ולא מרחק. המרחק הוא ' + m('5 − (−3) = 8') + '.' : 'מרחק אינו שלילי. הוא מספר הצעדים, ' + m('8') + '.'); }
      });
    });
    [['up1', 1, 'למעלה 1'], ['down1', -1, 'למטה 1'], ['up5', 5, 'למעלה 5'], ['down5', -5, 'למטה 5']].forEach(function (c) {
      var b = ctx.button(c[2], function () { setPos(pos + c[1]); }, { id: c[0], ghost: true });
      b.setAttribute('aria-label', 'הזז את הצוללן ' + c[2]);
    });
    paint(); say();
  }

  /* ---------- סצנה 4: מלבן במערכת צירים ---------- */
  function sceneRect(ctx) {
    var OX = 41, OY = 290, U = 40;
    function gx(x) { return OX + U * x; }
    function gy(y) { return OY - U * y; }
    var pts = { B: { x: 3, y: 1 }, D: { x: 3, y: 5 } }, sel = 'B', lw = 0, lh = 0, finished = false;
    var html = FOCUS + '<rect x="' + OX + '" y="' + gy(6) + '" width="320" height="240" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>';
    for (var i = 0; i <= 8; i++) html += '<line x1="' + gx(i) + '" y1="' + gy(6) + '" x2="' + gx(i) + '" y2="' + OY + '" stroke="' + PAL.line + '"/>' + mt(gx(i), OY + 18, i, 12, MUTED);
    for (var j = 0; j <= 6; j++) html += '<line x1="' + OX + '" y1="' + gy(j) + '" x2="' + gx(8) + '" y2="' + gy(j) + '" stroke="' + PAL.line + '"/>' + mt(OX - 10, gy(j) + 4, j, 12, MUTED, 'end');
    html += '<line x1="' + OX + '" y1="' + OY + '" x2="' + (gx(8) + 14) + '" y2="' + OY + '" stroke="' + PAL.ink + '" stroke-width="2.5"/>'
      + '<line x1="' + OX + '" y1="' + OY + '" x2="' + OX + '" y2="' + (gy(6) - 14) + '" stroke="' + PAL.ink + '" stroke-width="2.5"/>'
      + mt(gx(8) + 24, OY + 5, 'x', 15) + mt(OX, gy(6) - 22, 'y', 15)
      + '<polygon id="rectPoly" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="3" opacity="0.8" points=""/>'
      + '<circle cx="' + gx(1) + '" cy="' + gy(2) + '" r="8" fill="' + PAL.dark + '"/>' + mt(gx(1) - 14, gy(2) + 18, 'A(1, 2)', 14, PAL.dark)
      + '<circle cx="' + gx(5) + '" cy="' + gy(4) + '" r="8" fill="' + PAL.dark + '"/>' + mt(gx(5) + 8, gy(4) - 14, 'C(5, 4)', 14, PAL.dark);
    ['B', 'D'].forEach(function (k) {
      html += '<g id="pt' + k + '" class="hd" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="8" style="cursor:grab">'
        + '<circle class="ring" r="22" fill="transparent" stroke="none"/><circle r="9" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/>'
        + mt(14, -12, k, 16, PAL.main) + '</g>';
    });
    ctx.draw(html);
    function arrow(k, sym, label) {
      return '<button type="button" data-mv="' + k + '" aria-label="' + label + '" style="' + BS + '">' + sym + '</button>';
    }
    function stepper(axis, label) {
      return '<span style="display:inline-flex;align-items:center;gap:6px" dir="ltr"><span style="font-size:14px" dir="rtl">' + label + '</span>'
        + '<button type="button" data-len="' + axis + '" data-d="-1" aria-label="הקטן את ' + label + '" style="' + BS + '">−</button>'
        + '<bdi class="math" data-lv="' + axis + '" aria-live="polite" style="min-width:24px;text-align:center">0</bdi>'
        + '<button type="button" data-len="' + axis + '" data-d="1" aria-label="הגדל את ' + label + '" style="' + BS + '">+</button></span>';
    }
    var box = ctx.extra('<div dir="ltr" style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">'
      + arrow('Left', '←', 'שמאלה') + arrow('Down', '↓', 'למטה') + arrow('Up', '↑', 'למעלה') + arrow('Right', '→', 'ימינה') + '</div>'
      + '<div style="display:flex;justify-content:center;gap:14px;flex-wrap:wrap;margin-top:10px">' + stepper('w', 'צלע אופקית') + stepper('h', 'צלע אנכית') + '</div>');
    ctx.register('moves', box);
    function isRect() { return pts.B.x === 5 && pts.B.y === 2 && pts.D.x === 1 && pts.D.y === 4; }
    function paint() {
      ['B', 'D'].forEach(function (k) {
        var g = ctx.el('pt' + k);
        g.setAttribute('transform', 'translate(' + gx(pts[k].x) + ' ' + gy(pts[k].y) + ')');
        g.setAttribute('aria-valuenow', pts[k].x);
        g.setAttribute('aria-valuetext', 'הנקודה ' + k + ', x שווה ' + pts[k].x + ', y שווה ' + pts[k].y + (k === sel ? ', נבחרה' : ''));
        g.setAttribute('aria-label', 'הנקודה ' + k + '; חיצים מזיזים צעד אחד');
        g.querySelector('.ring').setAttribute('stroke', k === sel ? PAL.dark : 'none');
      });
      ctx.el('rectPoly').setAttribute('points', isRect() ? [gx(1) + ',' + gy(2), gx(5) + ',' + gy(2), gx(5) + ',' + gy(4), gx(1) + ',' + gy(4)].join(' ') : '');
      box.querySelector('[data-lv="w"]').textContent = lw;
      box.querySelector('[data-lv="h"]').textContent = lh;
      ctx.caption('נבחרה ' + m(sel + pair(pts[sel].x, pts[sel].y)));
    }
    function say() {
      var B = pts.B, D = pts.D;
      if (isRect()) { ctx.note('מלבן! עכשיו מלא את אורכי הצלעות.'); return; }
      if (B.y !== 2) ctx.note(m('B') + ' בגובה של ' + m('A') + ': ' + m('y = 2') + '.');
      else if (B.x !== 5) ctx.note(m('B') + ' מתחת ל־' + m('C') + ': ' + m('x = 5') + '.');
      else if (D.y !== 4) ctx.note(m('D') + ' בגובה של ' + m('C') + ': ' + m('y = 4') + '.');
      else ctx.note(m('D') + ' מעל ' + m('A') + ': ' + m('x = 1') + '.');
    }
    function move(k, key) {
      var p = pts[k];
      if (key === 'Left') p.x = clamp(p.x - 1, 0, 8); if (key === 'Right') p.x = clamp(p.x + 1, 0, 8);
      if (key === 'Up') p.y = clamp(p.y + 1, 0, 6); if (key === 'Down') p.y = clamp(p.y - 1, 0, 6);
      ctx.sfx('tick'); paint(); say();
    }
    box.querySelectorAll('[data-mv]').forEach(function (b) { b.addEventListener('click', function () { move(sel, b.getAttribute('data-mv')); }); });
    box.querySelectorAll('[data-len]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = Number(b.getAttribute('data-d'));
        if (b.getAttribute('data-len') === 'w') lw = clamp(lw + d, 0, 10); else lh = clamp(lh + d, 0, 10);
        ctx.sfx('click'); paint();
      });
    });
    ['B', 'D'].forEach(function (k) {
      var g = ctx.el('pt' + k);
      g.addEventListener('focus', function () { sel = k; paint(); });
      g.addEventListener('keydown', function (e) {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(e.key) < 0) return;
        e.preventDefault(); sel = k; move(k, e.key.slice(5));
      });
      ctx.drag(g, {
        start: function () { sel = k; },
        move: function (x, y) { pts[k].x = clamp(Math.round((x - OX) / U), 0, 8); pts[k].y = clamp(Math.round((OY - y) / U), 0, 6); paint(); },
        end: function () { say(); }
      });
    });
    ctx.button('נקודה אחרת', function () { sel = sel === 'B' ? 'D' : 'B'; ctx.sfx('click'); paint(); }, { id: 'switchPoint', target: 'switchPoint', ghost: true });
    ctx.button('בדוק', function () {
      if (finished) return;
      if (!isRect()) { ctx.sfx('error'); say(); return; }
      if (lw === 4 && lh === 2) { finished = true; ctx.sfx('correct'); ctx.burst(14); ctx.note('נכון: ' + m('5 − 1 = 4') + ' ו־' + m('4 − 2 = 2') + '. אורך צלע הוא הפרש שיעורים.', 'good'); ctx.solved(); }
      else if (lw === 6 || lh === 6) { ctx.sfx('error'); ctx.note('אורך צלע הוא הפרש שיעורים, לא סכום: ' + m('5 − 1 = 4') + ', ולא ' + m('5 + 1 = 6') + '.'); }
      else { ctx.sfx('error'); ctx.note('כל צלע היא הפרש שיעורים: הגדול פחות הקטן.'); }
    }, { id: 'checkRect', target: 'checkRect' });
    paint(); ctx.note('הצב את ' + m('B') + ' ואת ' + m('D') + ' כך שיתקבל מלבן, ואז מלא אורכי צלעות. גרירה, חצים על המסך, או מקשי חצים ו־Tab.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'יומן משלחת', sub: 'ארבע תחנות: זוויות, ציר מספרים ומערכת צירים.',
      tip: 'שלום, אני אליהו. בכל תחנה אפשר לגרור, ללחוץ על כפתורים או להשתמש במקלדת.',
      emoji: '🧭', eq: m('180° − x'), note: 'התרגול הוא לא מבחן.',
      cue: 'מוכן לצאת?', btn: 'יוצאים ←'
    },
    {
      mode: 'scene', tA: 'תחנה 1: מד הזווית', sub: 'סווג, הצב את הקרן ואשר. גרירה, כפתורי ‎−5, −1, +1, +5‎ או חיצים ו־PageUp ו־PageDown; Enter מאשר.',
      tip: 'קודם קובעים אם הזווית חדה או קהה, ורק אז קוראים מהסקאלה שמתחילה באפס על השוק.',
      aspect: [402, 290], alt: 'מד זווית עם שוק קבוע, שתי סקאלות וקרן שאפשר להזיז סביב הקודקוד',
      cue: 'מדוד את שתי הזוויות', cueDone: 'שתי המדידות נכונות. אפשר להמשיך ←', btn: 'המשך ←',
      setup: sceneProtractor
    },
    {
      mode: 'quiz', tA: 'איזו סקאלה?', sub: 'קרן עומדת ליד השוק ונראית חדה. הסקאלה שמתחילה באפס על השוק מראה ' + m('40°') + ', והשנייה ' + m('140°') + '. מה גודל הזווית?',
      tip: 'חדה היא קטנה מ־90 מעלות. מתחילים לספור מהשוק.', btn: 'המשך ←',
      win: 'נכון: חדה, וקוראים מהסקאלה שמתחילה על השוק.', wrongSay: 'קבע קודם אם הזווית חדה או קהה.',
      opts: [
        { t: m('40°'), c: true, f: 'הקרן ליד השוק, לכן הזווית חדה. הסקאלה שמתחילה ב־' + m('0') + ' על השוק נותנת ' + m('40°') + '.' },
        { t: m('140°'), f: 'הקרן נמצאת ליד השוק, לכן הזווית חדה. ' + m('140°') + ' הוא הקריאה מהסקאלה השנייה.' },
        { t: m('50°'), f: 'השלמה ל־' + m('90°') + ' אינה מדידה. קוראים את הסקאלה: ' + m('40°') + '.' },
        { t: m('100°'), f: 'ממוצע שני המספרים אינו מדידה. קוראים סקאלה אחת.' }
      ],
      hints: ['האם הזווית קטנה או גדולה מ־90 מעלות?', 'חדה פירושה שהמספר קטן מ־90.']
    },
    {
      mode: 'scene', tA: 'תחנה 2: צמודות וקודקודיות', sub: 'שני ישרים נחתכים, ואחת הזוויות ' + m('35°') + '. מלא את שלוש האחרות: גרירת כרטיס, כפתורי הערכים או מקלדת (Tab, חצים, Enter).',
      tip: 'צמודה משלימה ל־180. קודקודית שווה.',
      aspect: [402, 330], alt: 'שני ישרים נחתכים בארבע זוויות; אחת ידועה, ושלוש ריקות להשלמה',
      cue: 'השלם את שלוש הזוויות', cueDone: 'כל הזוויות נכונות. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'cards', text: 'בחר זווית, ואז לחץ על ערך.' }, setup: sceneLines
    },
    {
      mode: 'quiz', tA: 'זווית צמודה', sub: 'שתי זוויות צמודות. אחת מהן ' + m('35°') + '. מה גודל השנייה?',
      tip: 'צמודות יוצרות קו ישר.', btn: 'המשך ←',
      win: 'נכון: צמודות משלימות ל־180 מעלות.', wrongSay: 'צמודות יוצרות קו ישר: כמה מעלות יש בו?',
      opts: [
        { t: m('145°'), c: true, f: m('180° − 35° = 145°') + '.' },
        { t: m('55°'), f: 'צמודות יוצרות קו ישר ולכן משלימות ל־' + m('180°') + ', לא ל־' + m('90°') + '.' },
        { t: m('35°'), f: 'זוויות צמודות אינן שוות. זוויות קודקודיות הן ששוות.' },
        { t: m('135°'), f: 'טעות חישוב: ' + m('180 − 35 = 145') + ', לא ' + m('135') + '.' }
      ],
      hints: ['צמודות ביחד יוצרות קו ישר.', 'קו ישר הוא ' + m('180°') + '.']
    },
    {
      mode: 'quiz', tA: 'זווית קודקודית', sub: 'שני ישרים נחתכים. אחת הזוויות ' + m('112°') + '. מה גודל הזווית הקודקודית לה?',
      tip: 'קודקודיות נמצאות זו מול זו.', btn: 'המשך ←',
      win: 'נכון: קודקודיות שוות.', wrongSay: 'קודקודיות הן זוג מנוגד. מה הקשר ביניהן?',
      opts: [
        { t: m('112°'), c: true, f: 'זוויות קודקודיות שוות.' },
        { t: m('68°'), f: 'זו הצמודה: ' + m('180° − 112° = 68°') + '. שאלו על הקודקודית.' },
        { t: m('248°'), f: 'אין צורך לחסר מ־' + m('360°') + '. קודקודית שווה לנתונה.' },
        { t: m('22°'), f: 'חיסור ' + m('90°') + ' אינו קשור. קודקודית שווה.' }
      ],
      hints: ['הזווית הקודקודית נמצאת מול הנתונה.', 'באיזה יחס נמצאות שתי זוויות קודקודיות?']
    },
    {
      mode: 'scene', tA: 'תחנה 3: מפלסים על הציר', sub: 'גרור את הצוללן, לחץ על כפתורי למעלה ולמטה, או השתמש בחצים וב־PageUp וב־PageDown.',
      tip: 'המרחק בין שני מפלסים הוא הגדול פחות הקטן.',
      aspect: [402, 360], alt: 'ציר אנכי עם פני הים באפס, נשר במפלס חמש, פתח מערה במינוס שלוש וצוללן נגרר',
      cue: 'הצב, מצא מרחק ועלה מהעומק', cueDone: 'התחנה הושלמה. אפשר להמשיך ←', btn: 'המשך ←',
      setup: sceneLevels
    },
    {
      mode: 'quiz', tA: 'מרחק על הציר', sub: 'מה המרחק בין ' + m('−3') + ' ל־' + m('5') + ' על ציר המספרים?',
      tip: 'מרחק הוא הגדול פחות הקטן.', btn: 'המשך ←',
      win: 'נכון: ' + m('5 − (−3) = 8') + '.', wrongSay: 'ספור צעדים: עד האפס ואחר כך הלאה.',
      opts: [
        { t: m('8'), c: true, f: m('5 − (−3) = 5 + 3 = 8') + '. שלושה צעדים עד האפס ועוד חמישה.' },
        { t: m('2'), f: m('−3 + 5 = 2') + ' זה סכום, לא מרחק. המרחק הוא ' + m('5 − (−3) = 8') + '.' },
        { t: m('−8'), f: 'מרחק אינו שלילי; הוא מספר הצעדים.' },
        { t: m('15'), f: 'המרחק אינו מכפלה. ' + m('5 · 3 = 15') + ' אינו מספר הצעדים; הצעדים הם ' + m('3 + 5 = 8') + '.' }
      ],
      hints: ['כמה צעדים מ־' + m('−3') + ' עד האפס?', 'ועוד כמה מהאפס עד ' + m('5') + '?']
    },
    {
      mode: 'quiz', tA: 'עלייה מהעומק', sub: 'צוללן נמצא ב־' + m('−14') + ' (מתחת לפני הים) ועולה ' + m('9') + ' מטרים. איפה הוא עכשיו?',
      tip: 'עלייה מוסיפה לערך.', btn: 'המשך ←',
      win: 'נכון: ' + m('−14 + 9 = −5') + '.', wrongSay: 'עלייה מוסיפה, והמפלס הנוכחי הוא נקודת ההתחלה.',
      opts: [
        { t: m('−5'), c: true, f: m('−14 + 9 = −5') + '. עדיין מתחת לפני הים, אבל חמישה מטרים בלבד.' },
        { t: m('−23'), f: 'זו ירידה של ' + m('9') + '. עלייה מוסיפה: ' + m('−14 + 9') + '.' },
        { t: m('5'), f: 'הצוללן עדיין מתחת לפני הים. התעלמת מהסימן.' },
        { t: m('−9'), f: 'התעלמת מהעומק ההתחלתי ' + m('−14') + '.' }
      ],
      hints: ['עלייה היא תנועה למעלה בציר.', 'חשב ' + m('−14 + 9') + '.']
    },
    {
      mode: 'scene', tA: 'תחנה 4: מלבן המפה', sub: 'הצב את ' + m('B') + ' ואת ' + m('D') + ' כך שיתקבל מלבן: גרירה, חצים על המסך או מקלדת. אחר כך מלא אורכי צלעות.',
      tip: 'לוקחים x של קודקוד אחד ו־y של השני.',
      aspect: [402, 330], alt: 'מערכת צירים עם נקודות A ו־C קודקודים נגדיים של מלבן, ושתי נקודות נגררות B ו־D',
      cue: 'השלם את המלבן', cueDone: 'המלבן הושלם. אפשר להמשיך ←', btn: 'המשך ←',
      setup: sceneRect
    },
    {
      mode: 'quiz', tA: 'שני קודקודים נחסרים', sub: 'שני קודקודים נגדיים של מלבן שצלעותיו מקבילות לצירים: ' + m('(1, 2)') + ' ו־' + m('(5, 4)') + '. מהם שני הקודקודים האחרים?',
      tip: 'לוקחים x של אחד עם y של השני.', btn: 'המשך ←',
      win: 'נכון: ' + m('(1, 4)') + ' ו־' + m('(5, 2)') + '.', wrongSay: 'בדוק גם את הסדר וגם את התאמת השיעורים.',
      opts: [
        { t: m('(1, 4)') + ' ו־' + m('(5, 2)'), c: true, f: 'לוקחים x של קודקוד אחד עם y של השני, וכך מתקבלים שני הקודקודים.' },
        { t: m('(2, 1)') + ' ו־' + m('(4, 5)'), f: 'החלפת x ו־y בכל נקודה. בזוג סדור קודם x ואחר כך y.' },
        { t: m('(2, 5)') + ' ו־' + m('(4, 1)'), f: 'חיבור שיעורים אינו בונה מלבן. משתמשים בשיעורים הקיימים.' },
        { t: m('(1, 4)') + ' ו־' + m('(4, 2)'), f: 'הראשונה נכונה, השנייה שגויה, ולכן זה לא מלבן. השנייה ' + m('(5, 2)') + '.' }
      ],
      hints: ['בכל צלע אופקית ה־y קבוע, ובכל אנכית ה־x קבוע.', 'קודקוד חדש מקבל x מקודקוד אחד ו־y מהאחר.']
    },
    {
      mode: 'quiz', tA: 'שטח המלבן', sub: 'מה שטח המלבן עם הקודקודים מהשאלה הקודמת? האורכים הם ' + m('5 − 1') + ' ו־' + m('4 − 2') + '.',
      tip: 'שטח הוא מכפלת שתי הצלעות.', btn: 'לסיכום ←',
      win: 'נכון: ' + m('4 · 2 = 8') + '.', wrongSay: 'חשב את שתי הצלעות ואחר כך מכפלה.',
      opts: [
        { t: m('8'), c: true, f: m('4 · 2 = 8') + '.' },
        { t: m('6'), f: 'חיברת ' + m('4 + 2') + '. שטח הוא מכפלה.' },
        { t: m('12'), f: 'זה ההיקף: ' + m('(4 + 2) · 2 = 12') + '. שאלו על השטח.' },
        { t: m('20'), f: 'הכפלת שיעורים ' + m('5 · 4') + '. השטח משתמש באורכי הצלעות.' }
      ],
      hints: ['מצא את אורכי שתי הצלעות.', 'צלעות: ' + m('4') + ' ו־' + m('2') + '.']
    },
    {
      mode: 'finish', tA: 'סיימת את יומן המשלחת', sub: 'עברת ארבע תחנות: זוויות, ציר מספרים ומערכת צירים.',
      tip: 'כל הכבוד. הנה הכללים מכל התחנות.', cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'הכללים שלקחת איתך:',
      formula: m('180° − x') + ' — צמודות; קודקודיות שוות; מרחק על ציר: גדול פחות קטן; אורך צלע: הפרש שיעורים.'
    }
  ];
  window.NoamGame.boot({
    slug: 'assessment-task-1-grade7', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'בחירת סקאלה במד זווית', math: '40°' },
      { step: 4, name: 'זוויות צמודות', math: '180° − 35° = 145°' },
      { step: 5, name: 'זוויות קודקודיות', math: '112° = 112°' },
      { step: 7, name: 'מרחק על ציר המספרים', math: '5 − (−3) = 8' },
      { step: 8, name: 'חיבור מספר מכוון', math: '−14 + 9 = −5' },
      { step: 10, name: 'קודקודי מלבן במערכת צירים', math: '(1, 4), (5, 2)' },
      { step: 11, name: 'שטח מלבן מהפרשי שיעורים', math: '4 · 2 = 8' }
    ]
  });
}());
