/**
 * משחק שורש הצלע — an engine game for grade 7, topic 7 (square root).
 *
 * The idea: the square root of A is the side of a square whose area is A. A non-square area is
 * trapped between two neighbouring perfect squares; fractions and decimals take the root of
 * every part; and a root of a sum is not a sum of roots.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 330;
  var MUTED = '#475569', BAD = '#b91c1c';
  var MINUS = '\u2212', SQ = '\u221A';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function mt(x, y, label, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 16)
      + '" fill="' + (colour || PAL.ink) + '" text-anchor="' + (anchor || 'middle') + '">' + label + '</text>';
  }
  function ht(x, y, label, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="rtl" font-family="Heebo, sans-serif" font-size="' + (size || 13)
      + '" font-weight="700" fill="' + (colour || MUTED) + '" text-anchor="' + (anchor || 'middle') + '">' + label + '</text>';
  }
  function line(x1, y1, x2, y2, col, w, op) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + col + '" stroke-width="' + w + '"'
      + (op ? ' opacity="' + op + '"' : '') + '/>';
  }
  function grid(gx, gy, u, cells) {
    var s = '';
    for (var g = 0; g <= cells; g++) {
      s += line(gx + g * u, gy - cells * u, gx + g * u, gy, PAL.line, 0.7, '.6') + line(gx, gy - g * u, gx + cells * u, gy - g * u, PAL.line, 0.7, '.6');
    }
    return s;
  }
  function stepperHtml(id, label, minusLabel, plusLabel, start) {
    return '<div class="stepper" dir="ltr" style="align-self:stretch"><div class="unit" dir="ltr">'
      + '<bdi class="math var" dir="ltr">' + label + '</bdi>'
      + '<button type="button" id="' + id + 'Minus" aria-label="' + minusLabel + '">' + MINUS + '</button>'
      + '<bdi class="var math" dir="ltr" id="' + id + 'V" style="min-width:44px" aria-live="polite">' + start + '</bdi>'
      + '<button type="button" id="' + id + 'Plus" aria-label="' + plusLabel + '">+</button></div></div>';
  }
  function handleHtml(id, label, lo, hi) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + lo + '" aria-valuemax="' + hi
      + '" aria-valuenow="' + lo + '" style="cursor:grab">'
      + '<rect x="-30" y="-30" width="60" height="60" rx="12" fill="transparent"/>'
      + '<circle r="10" fill="' + PAL.dark + '" stroke="#fff" stroke-width="3"/></g>';
  }
  /** Arrow keys, Home and End on a slider handle. */
  function wireKeys(handle, lo, hi, get, set) {
    handle.addEventListener('keydown', function (event) {
      var k = event.key, v = get();
      if (k === 'ArrowRight' || k === 'ArrowUp') v += 1;
      else if (k === 'ArrowLeft' || k === 'ArrowDown') v -= 1;
      else if (k === 'Home') v = lo;
      else if (k === 'End') v = hi;
      else return;
      event.preventDefault();
      set(clamp(v, lo, hi), true);
    });
  }
  function wireStep(box, id, get, set, lo, hi) {
    box.querySelector('#' + id + 'Minus').addEventListener('click', function () { set(clamp(get() - 1, lo, hi), true); });
    box.querySelector('#' + id + 'Plus').addEventListener('click', function () { set(clamp(get() + 1, lo, hi), true); });
  }
  function syncStep(box, id, text, v, lo, hi) {
    box.querySelector('#' + id + 'V').textContent = text;
    box.querySelector('#' + id + 'Minus').disabled = v <= lo;
    box.querySelector('#' + id + 'Plus').disabled = v >= hi;
  }
  function done(ctx) { ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }

  /* ---------- scene 1: from area to side ---------- */
  var U1 = 23, GX = 20, GY = 306;
  function sideScene(ctx) {
    var n = 5, completed = false;
    ctx.draw(grid(GX, GY, U1, 12) + '<g id="sdDyn"></g>' + handleHtml('sdHandle', 'פינת הריבוע; שנה את הצלע בעזרת מקשי החצים', 1, 12));
    var handle = ctx.el('sdHandle');
    var box = ctx.extra(stepperHtml('sd', 'n', 'הקטן את הצלע באחד', 'הגדל את הצלע באחד', n));
    ctx.register('sdControls', box);
    function update(acted) {
      var v = n * n;
      ctx.el('sdDyn').innerHTML = '<rect x="' + GX + '" y="' + (GY - n * U1) + '" width="' + (n * U1) + '" height="' + (n * U1) + '" fill="' + PAL.soft
        + '" stroke="' + PAL.main + '" stroke-width="2.5"/>' + mt(GX + n * U1 / 2, GY + 17, 'n = ' + n, 14, PAL.dark)
        + ht(350, 70, 'שטח היעד', 13, MUTED) + mt(350, 94, '144', 20, PAL.dark)
        + mt(350, 140, n + ' · ' + n + ' = ' + v, 15, v === 144 ? PAL.good : PAL.ink);
      handle.setAttribute('transform', 'translate(' + (GX + n * U1) + ' ' + (GY - n * U1) + ')');
      handle.setAttribute('aria-valuenow', String(n));
      handle.setAttribute('aria-valuetext', 'צלע ' + n + ', שטח ' + v);
      syncStep(box, 'sd', String(n), n, 1, 12);
      ctx.caption('שטח היעד: ' + m('144') + ' · כרגע: ' + m(n + '² = ' + v));
      if (n === 12) {
        ctx.note('נכון: ' + m(SQ + '144 = 12') + ', כי ' + m('12 · 12 = 144') + '. השורש הוא אורך הצלע.', 'good');
        if (acted && !completed) { completed = true; done(ctx); }
      } else {
        ctx.note(m(n + '² = ' + v) + (v < 144 ? ' קטן מ־' : ' גדול מ־') + m('144') + (v < 144 ? ': הגדל את הצלע.' : ': הקטן את הצלע.'));
      }
    }
    function setN(v, acted) { n = v; ctx.sfx('tick'); update(acted); }
    wireStep(box, 'sd', function () { return n; }, setN, 1, 12);
    wireKeys(handle, 1, 12, function () { return n; }, setN);
    ctx.drag(handle, {
      move: function (x, y) { n = clamp(Math.round(((x - GX) + (GY - y)) / 2 / U1), 1, 12); update(false); },
      end: function () { update(true); }
    });
    update(false);
  }

  /* ---------- scene 2: between two squares ---------- */
  var LX0 = 30, LDX = 34.2, LY = 170;
  function betweenScene(ctx) {
    var L = 5, k = 0, completed = false, s = line(LX0, LY, LX0 + 10 * LDX, LY, PAL.ink, 3);
    for (var i = 0; i <= 10; i++) {
      s += line(LX0 + i * LDX, LY - 7, LX0 + i * LDX, LY + 7, PAL.ink, 1.5) + mt(LX0 + i * LDX, LY + 26, (6 + i / 10).toFixed(1), 11, MUTED);
    }
    s += line(LX0 + 0.708 * 10 * LDX, LY - 40, LX0 + 0.708 * 10 * LDX, LY, PAL.main, 2) + mt(LX0 + 7.08 * LDX, LY - 46, SQ + '45', 16, PAL.dark);
    ctx.draw(s + '<g id="btDyn"></g>' + handleHtml('btHandle', 'אומדן לעשירית; שנה אותו בעזרת מקשי החצים', 0, 10));
    var handle = ctx.el('btHandle');
    var box = ctx.extra(stepperHtml('lo', 'L', 'הקטן את השלם התחתון', 'הגדל את השלם התחתון', L)
      + stepperHtml('es', 'e', 'הקטן את האומדן בעשירית', 'הגדל את האומדן בעשירית', '6.0'));
    ctx.register('btControls', box);
    function update(acted) {
      var T = 60 + k, a = L * L, b = (L + 1) * (L + 1), e2 = T * T / 100, n2 = (T + 1) * (T + 1) / 100, okL = a < 45 && 45 < b;
      ctx.el('btDyn').innerHTML = mt(201, 40, a + ' < 45 < ' + b, 20, okL ? PAL.good : BAD)
        + mt(201, 236, (T / 10).toFixed(1) + '² = ' + e2.toFixed(2), 15, e2 <= 45 ? PAL.good : BAD)
        + mt(201, 262, (T / 10 + 0.1).toFixed(1) + '² = ' + n2.toFixed(2), 15, n2 > 45 ? PAL.good : BAD);
      handle.setAttribute('transform', 'translate(' + (LX0 + k * LDX) + ' ' + LY + ')');
      handle.setAttribute('aria-valuenow', String(k));
      handle.setAttribute('aria-valuetext', 'אומדן ' + (T / 10).toFixed(1));
      syncStep(box, 'lo', String(L), L, 5, 7);
      syncStep(box, 'es', (T / 10).toFixed(1), k, 0, 10);
      ctx.caption('מטרה: ' + m('L') + ' תוחם את ' + m('45') + ' ואומדן לעשירית · כרגע ' + m('L = ' + L + ', e = ' + (T / 10).toFixed(1)));
      if (L === 7) ctx.note(m('7² = 49') + ' גדול מ־' + m('45') + '. הקטן את ' + m('L') + '.');
      else if (L === 5) ctx.note(m('5² = 25') + ' ו־' + m('6² = 36') + ', שניהם קטנים מ־' + m('45') + '. הגדל את ' + m('L') + '.');
      else if (T === 67) {
        ctx.note('בדיוק: ' + m('6.7² = 44.89') + ' קטן מ־' + m('45') + ' ו־' + m('6.8² = 46.24') + ' גדול מ־' + m('45') + ', לכן ' + m(SQ + '45 ≈ 6.7') + '.', 'good');
        if (acted && !completed) { completed = true; done(ctx); }
      } else ctx.note(e2 > 45 ? 'האומדן בריבוע גדול מ־' + m('45') + ': הזז שמאלה.' : 'האומדן בריבוע קטן מ־' + m('45') + ' והעשירית הבאה עדיין לא עוברת אותו: הזז ימינה.');
    }
    function setL(v) { L = v; ctx.sfx('tick'); update(true); }
    function setK(v, acted) { k = v; ctx.sfx('tick'); update(acted); }
    wireStep(box, 'lo', function () { return L; }, setL, 5, 7);
    wireStep(box, 'es', function () { return k; }, setK, 0, 10);
    wireKeys(handle, 0, 10, function () { return k; }, setK);
    ctx.drag(handle, {
      move: function (x) { k = clamp(Math.round((x - LX0) / LDX), 0, 10); update(false); },
      end: function () { update(true); }
    });
    update(false);
  }

  /* ---------- scene 3: decimals and fractions ---------- */
  var U3 = 22;
  function partsScene(ctx) {
    var t = 3, nu = 2, de = 3, completed = false;
    ctx.draw(grid(GX, GY, U3, 10) + '<g id="ptDyn"></g>' + handleHtml('ptHandle', 'צלע הריבוע בעשיריות; שנה בעזרת מקשי החצים', 1, 12));
    var handle = ctx.el('ptHandle');
    var box = ctx.extra(stepperHtml('rr', 'r', 'הקטן את הצלע בעשירית', 'הגדל את הצלע בעשירית', '0.3')
      + stepperHtml('nu', 'מונה', 'הקטן את המונה', 'הגדל את המונה', nu) + stepperHtml('de', 'מכנה', 'הקטן את המכנה', 'הגדל את המכנה', de));
    ctx.register('ptControls', box);
    function update(acted) {
      var area = (t * t / 100).toFixed(2), okR = t === 8, okF = nu * nu * 16 === 9 * de * de;
      ctx.el('ptDyn').innerHTML = '<rect x="' + GX + '" y="' + (GY - t * U3) + '" width="' + (t * U3) + '" height="' + (t * U3) + '" fill="' + PAL.soft
        + '" stroke="' + PAL.main + '" stroke-width="2.5"/>' + mt(GX + t * U3 / 2, GY + 17, 'r = ' + (t / 10).toFixed(1), 14, PAL.dark)
        + ht(348, 70, 'שטח היעד', 13, MUTED) + mt(348, 94, '0.64', 20, PAL.dark)
        + mt(348, 130, 'r² = ' + area, 15, okR ? PAL.good : PAL.ink) + mt(348, 190, '(' + nu + '\u2044' + de + ')² =', 14, PAL.ink)
        + mt(348, 212, nu * nu + '\u2044' + de * de, 15, okF ? PAL.good : PAL.ink);
      handle.setAttribute('transform', 'translate(' + (GX + t * U3) + ' ' + (GY - t * U3) + ')');
      handle.setAttribute('aria-valuenow', String(t));
      handle.setAttribute('aria-valuetext', 'צלע ' + (t / 10).toFixed(1) + ', שטח ' + area);
      syncStep(box, 'rr', (t / 10).toFixed(1), t, 1, 12);
      syncStep(box, 'nu', String(nu), nu, 1, 10);
      syncStep(box, 'de', String(de), de, 1, 10);
      ctx.caption('מטרה א: שטח ' + m('0.64') + ' · מטרה ב: ' + m(SQ + '(9⁄16)') + ' · כרגע ' + m('r = ' + (t / 10).toFixed(1) + ', ' + nu + '\u2044' + de));
      if (okR && okF) {
        ctx.note('נכון: ' + m('0.8 · 0.8 = 0.64') + ', ולכן ' + m(SQ + '0.64 = 0.8') + '. וגם ' + m(SQ + '9 = 3') + ' ו־' + m(SQ + '16 = 4') + ', לכן ' + m(SQ + '(9⁄16) = 3⁄4') + '.', 'good');
        if (acted && !completed) { completed = true; done(ctx); }
      } else if (t === 1) ctx.note(m('0.1 · 0.1 = 0.01') + ', קטן מדי. נסה צלע גדולה יותר.');
      else if (t === 8 || t === 4) ctx.note(t === 8 ? 'צלע ' + m('0.8') + ' נותנת ' + m('0.64') + '. עכשיו מצא מונה ומכנה ל־' + m(SQ + '(9⁄16)') + '.'
        : m('0.4 · 0.4 = 0.16') + '. קרוב, אבל צריך ' + m('0.64') + '.');
      else ctx.note(m('r² = ' + area) + (t * t < 64 ? ' קטן מ־' : ' גדול מ־') + m('0.64') + '. השורש של שבר: ' + m(SQ) + ' על המונה וגם על המכנה.');
    }
    function setT(v, acted) { t = v; ctx.sfx('tick'); update(acted); }
    wireStep(box, 'rr', function () { return t; }, setT, 1, 12);
    wireStep(box, 'nu', function () { return nu; }, function (v, a) { nu = v; ctx.sfx('tick'); update(a); }, 1, 10);
    wireStep(box, 'de', function () { return de; }, function (v, a) { de = v; ctx.sfx('tick'); update(a); }, 1, 10);
    wireKeys(handle, 1, 12, function () { return t; }, setT);
    ctx.drag(handle, {
      move: function (x, y) { t = clamp(Math.round(((x - GX) + (GY - y)) / 2 / U3), 1, 12); update(false); },
      end: function () { update(true); }
    });
    update(false);
  }

  /* ---------- scene 4: true or false ---------- */
  var CLAIMS = [
    { s: SQ + '36 = \u00B16', v: false, f: 'הסימן ' + m(SQ) + ' מציין את המספר האי־שלילי: ' + m(SQ + '36 = 6') + '.' },
    { s: SQ + '(9+16) = ' + SQ + '9+' + SQ + '16', v: false, f: 'קודם מחברים בתוך השורש: ' + m(SQ + '25 = 5') + '. סכום השורשים הוא ' + m('3 + 4 = 7') + '. שורש של סכום אינו מתפצל.' },
    { s: SQ + '(' + MINUS + '4) = ' + MINUS + '2', v: false, f: m('(' + MINUS + '2) · (' + MINUS + '2) = 4') + ', לא ' + m(MINUS + '4') + '. אין מספר שבריבועו שלילי, ולכן אין ערך.' },
    { s: '7 < ' + SQ + '50 < 8', v: true, f: m('49 < 50 < 64') + ', ולכן ' + m('7 < ' + SQ + '50 < 8') + '.' }
  ];
  function claimScene(ctx) {
    var st = [0, 0, 0, 0], completed = false, s = '<rect x="6" y="6" width="190" height="318" rx="12" fill="' + PAL.warmSoft + '" stroke="' + BAD + '" stroke-width="1.5"/>'
      + '<rect x="206" y="6" width="190" height="318" rx="12" fill="' + PAL.goodSoft + '" stroke="' + PAL.good + '" stroke-width="1.5"/>'
      + ht(301, 28, 'נכון', 15, PAL.good) + ht(101, 28, 'לא נכון', 15, BAD);
    CLAIMS.forEach(function (c, i) {
      s += '<g id="cl' + i + '" tabindex="0" role="button" aria-label="טענה ' + (i + 1) + '. חץ ימינה או 1 נכון, חץ שמאלה או 2 לא נכון" style="cursor:grab">'
        + '<rect x="-84" y="-26" width="168" height="52" rx="10" fill="#fff" stroke="' + PAL.dark + '" stroke-width="2" stroke-dasharray="5 3"/>'
        + mt(0, 6, c.s, 14, PAL.ink) + '</g>';
    });
    ctx.draw(s);
    var html = '';
    CLAIMS.forEach(function (c, i) {
      html += '<div dir="ltr" style="display:flex;gap:8px;align-items:center;justify-content:center;margin:4px 0"><bdi class="math" dir="ltr" style="min-width:150px">' + c.s
        + '</bdi><button type="button" id="cT' + i + '" style="min-height:44px;min-width:70px">נכון</button><button type="button" id="cF' + i
        + '" style="min-height:44px;min-width:70px">לא נכון</button></div>';
    });
    var box = ctx.extra(html);
    ctx.register('clControls', box);
    function place(i) {
      var g = ctx.el('cl' + i), x = st[i] === 1 ? 301 : st[i] === 2 ? 101 : 201;
      g.setAttribute('transform', 'translate(' + x + ' ' + (68 + i * 66) + ')');
      g.firstChild.setAttribute('stroke-dasharray', st[i] ? '0' : '5 3');
      g.firstChild.setAttribute('stroke', st[i] ? ((st[i] === 1) === CLAIMS[i].v ? PAL.good : BAD) : PAL.dark);
    }
    function classify(i, val) {
      st[i] = val ? 1 : 2; place(i);
      var ok = val === CLAIMS[i].v;
      ctx.sfx(ok ? 'tick' : 'error');
      var all = st.every(function (x, j) { return x && (x === 1) === CLAIMS[j].v; });
      if (all) {
        ctx.note('כל ארבע הטענות מסווגות נכון: שלוש שגויות ואחת נכונה. ' + CLAIMS[3].f, 'good');
        if (!completed) { completed = true; done(ctx); }
      } else if (ok) ctx.note('נכון. ' + CLAIMS[i].f, 'good');
      else ctx.note((i === 3 ? 'הטענה נכונה: ' : 'הטענה שגויה. ') + CLAIMS[i].f);
    }
    CLAIMS.forEach(function (c, i) {
      var g = ctx.el('cl' + i);
      place(i);
      box.querySelector('#cT' + i).addEventListener('click', function () { classify(i, true); });
      box.querySelector('#cF' + i).addEventListener('click', function () { classify(i, false); });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === '1') { e.preventDefault(); classify(i, true); }
        else if (e.key === 'ArrowLeft' || e.key === '2') { e.preventDefault(); classify(i, false); }
      });
      ctx.drag(g, {
        move: function (x) { g.setAttribute('transform', 'translate(' + clamp(x, 90, 312) + ' ' + (68 + i * 66) + ')'); },
        end: function () { var x = +g.getAttribute('transform').replace(/[^\d. ]/g, ' ').trim().split(/\s+/)[0]; classify(i, x >= 201); }
      });
    });
    ctx.caption('סווג כל טענה: גרור, לחץ על הכפתורים או השתמש במקלדת');
    ctx.note('חץ ימינה או 1 = נכון, חץ שמאלה או 2 = לא נכון.');
  }

  function q(tM, sub, tip, win, wrong, opts, hints, btn) {
    return { mode: 'quiz', tA: 'כמה יוצא', tM: tM, tB: '?', sub: sub, tip: tip, btn: btn || 'המשך ←', win: win, wrongSay: wrong, opts: opts, hints: hints };
  }
  function sc(tA, sub, tip, alt, cue, cueDone, nudge, setup) {
    return { mode: 'scene', tA: tA, sub: sub, tip: tip, aspect: [W, H], alt: alt, cue: cue, cueDone: cueDone, btn: 'המשך ←', nudge: nudge, setup: setup };
  }

  var steps = [
    {
      mode: 'intro', tA: 'שורש הצלע', sub: 'השורש הריבועי הוא אורך הצלע של ריבוע לפי השטח שלו.',
      tip: 'שלום, אני אליהו. נחזור משטח של ריבוע אל הצלע שלו.', emoji: '🟩', eq: m(SQ + '49 = 7'),
      note: 'כי ' + m('7 · 7 = 49') + '. השורש אינו חצי מהמספר: ' + m(SQ + '36 = 6') + ', לא ' + m('18') + '.',
      cue: 'מוכן למצוא צלעות?', btn: 'בוא נתחיל ←'
    },
    sc('מהשטח אל הצלע', 'שנה את הצלע עד שהשטח הוא ' + m('144') + '. אפשר לגרור, ללחוץ על הכפתורים או להשתמש בחיצים.',
      'שטח ריבוע הוא צלע כפול צלע. חפש צלע שמגיעה ל־' + m('144') + '.',
      'רשת של שתים עשרה על שתים עשרה משבצות ובה ריבוע שצלעו n, עם ידית בפינה העליונה הימנית',
      'בנה ריבוע ששטחו 144', 'מצאת את הצלע של שטח 144. אפשר להמשיך ←',
      { target: 'sdControls', text: 'לחץ על הפלוס כדי להגדיל את הצלע.' }, sideScene),
    q(SQ + '144', 'מחפשים את אורך הצלע של ריבוע ששטחו ' + m('144') + '.', 'איזה מספר כפול עצמו נותן ' + m('144') + '?',
      'נכון. שתים עשרה על שתים עשרה.', 'בדוק אם המספר כפול עצמו נותן ' + m('144') + '.', [
        { t: m('12'), c: true, f: m('12 · 12 = 144') + ', ולכן ' + m(SQ + '144 = 12') + '.' },
        { t: m('72'), f: 'חילקת את ' + m('144') + ' בשתיים. השורש אינו חצי מהמספר, ' + m('72 · 72 = 5184') + '.' },
        { t: m('14'), f: m('14 · 14 = 196') + ', גדול מ־' + m('144') + '. בדוק את המספר בין ' + m('11') + ' ל־' + m('13') + '.' },
        { t: m('11'), f: m('11 · 11 = 121') + ', קטן מ־' + m('144') + '. הריבוע הבא הוא ' + m('12 · 12 = 144') + '.' }
      ], ['חפש מספר שכפול בעצמו נותן ' + m('144') + '.', 'נסה מספרים בין ' + m('10') + ' ל־' + m('13') + '.', m('12 · 12') + ' הוא ' + m('144') + '.']),
    sc('בין שני ריבועים', 'בחר שלם תחתון ' + m('L') + ' ואומדן לעשירית. אפשר לגרור, ללחוץ על הכפתורים או להשתמש בחיצים.',
      m('45') + ' אינו ריבוע שלם, לכן תוחמים אותו בין שני ריבועים שלמים עוקבים.',
      'ישר מספרים מ־6 עד 7 עם סימון שורש 45 וידית לאומדן בעשיריות',
      'תחום את שורש 45 ואמוד לעשירית', 'תחמת ואמדת את שורש 45. אפשר להמשיך ←',
      { target: 'btControls', text: 'בחר את השלם התחתון ואז הזז את האומדן.' }, betweenScene),
    q(SQ + '75', 'בין אילו שני מספרים שלמים עוקבים נמצא הערך?', 'מצא שני ריבועים שלמים עוקבים שתוחמים את ' + m('75') + '.',
      'נכון. הריבועים תוחמים את המספר.', 'בדוק את ' + m('8²') + ' ו־' + m('9²') + '.', [
        { t: 'בין ' + m('8') + ' ל־' + m('9'), c: true, f: m('8² = 64 < 75 < 81 = 9²') + ', ולכן השורש בין ' + m('8') + ' ל־' + m('9') + '.' },
        { t: 'בין ' + m('7') + ' ל־' + m('8'), f: m('8² = 64') + ' עדיין קטן מ־' + m('75') + ', לכן השורש גדול מ־' + m('8') + '.' },
        { t: 'בין ' + m('9') + ' ל־' + m('10'), f: m('9² = 81') + ' כבר גדול מ־' + m('75') + ', לכן השורש קטן מ־' + m('9') + '.' },
        { t: 'בין ' + m('37') + ' ל־' + m('38'), f: 'חילקת את ' + m('75') + ' בשתיים. שורש לא מחלקים ב־' + m('2') + ', ו־' + m('37² = 1369') + '.' }
      ], ['חשב ריבועים של ' + m('7') + ', ' + m('8') + ' ו־' + m('9') + '.', 'חפש ריבוע קטן מ־' + m('75') + ' וריבוע גדול ממנו.', m('64 < 75 < 81') + '.']),
    q(SQ + 'A', 'שטח ריבוע הוא ' + m('200') + ' סמ״ר. בין אילו שני שלמים נמצאת הצלע?', 'תחום את ' + m('200') + ' בין שני ריבועים עוקבים.',
      'נכון. הצלע בין ארבע עשרה לחמש עשרה.', 'בדוק את ' + m('14²') + ' ו־' + m('15²') + '.', [
        { t: 'בין ' + m('14') + ' ל־' + m('15'), c: true, f: m('14² = 196 < 200 < 225 = 15²') + '.' },
        { t: 'בין ' + m('13') + ' ל־' + m('14'), f: m('14² = 196') + ' עדיין קטן מ־' + m('200') + ', לכן הצלע גדולה מ־' + m('14') + '.' },
        { t: 'בין ' + m('15') + ' ל־' + m('16'), f: m('15² = 225') + ' כבר גדול מ־' + m('200') + '.' },
        { t: 'בין ' + m('100') + ' ל־' + m('101'), f: 'חילקת את השטח בשתיים. ' + m('100² = 10000') + ', הרבה מעבר ל־' + m('200') + '.' }
      ], ['הצלע בריבוע נותנת את השטח.', 'נסה ' + m('14') + ' ו־' + m('15') + '.', m('196 < 200 < 225') + '.']),
    sc('שברים ועשרוניים', 'מצא צלע לשטח ' + m('0.64') + ' ומונה ומכנה לשבר. אפשר לגרור, ללחוץ על הכפתורים או להשתמש בחיצים.',
      'רשת של מאה משבצות היא שלם אחד. השורש של שבר פועל על המונה ועל המכנה.',
      'רשת של עשר על עשר משבצות ובה ריבוע שצלעו r בעשיריות, ושני מספרים לשבר',
      'מצא r ושבר', 'מצאת את הצלע והשבר. אפשר להמשיך ←',
      { target: 'ptControls', text: 'שנה את r עד ששטח הריבוע הוא 0.64.' }, partsScene),
    q(SQ + '(25⁄49)', 'חשב את השורש של השבר.', 'הוצא שורש מהמונה וגם מהמכנה.',
      'נכון. שורש על כל חלק.', 'הוצא שורש משני החלקים.', [
        { t: m('5⁄7'), c: true, f: m(SQ + '25 = 5') + ' ו־' + m(SQ + '49 = 7') + ', לכן ' + m('5⁄7') + '.' },
        { t: m('5⁄49'), f: 'הוצאת שורש רק מהמונה. צריך גם מהמכנה: ' + m(SQ + '49 = 7') + '.' },
        { t: m('25⁄7'), f: 'הוצאת שורש רק מהמכנה. צריך גם מהמונה: ' + m(SQ + '25 = 5') + '.' },
        { t: m('7⁄5'), f: 'הפכת מונה ומכנה. השבר ' + m('25⁄49') + ' קטן מ־' + m('1') + ', ו־' + m('7⁄5') + ' גדול מ־' + m('1') + '.' }
      ], ['מה השורש של ' + m('25') + '?', 'ומה השורש של ' + m('49') + '?', 'המונה ' + m('5') + ' והמכנה ' + m('7') + '.']),
    q(SQ + '0.36', 'מחפשים מספר שכפול בעצמו נותן ' + m('0.36') + '.', 'חשוב על מיקום הנקודה העשרונית.',
      'נכון. שש עשיריות.', 'בדוק כמה יוצא כשמכפילים את המספר בעצמו.', [
        { t: m('0.6'), c: true, f: m('0.6 · 0.6 = 0.36') + '.' },
        { t: m('0.06'), f: m('0.06 · 0.06 = 0.0036') + ', קטן מדי.' },
        { t: m('0.18'), f: 'חילקת ב־' + m('2') + '. ' + m('0.18 · 0.18 = 0.0324') + '.' },
        { t: m('6'), f: m('6 · 6 = 36') + ', לא ' + m('0.36') + '. מיקום הנקודה העשרונית חשוב.' }
      ], ['נסה ' + m('0.6') + ' כפול ' + m('0.6') + '.', 'שלושים ושש מאיות הן ' + m('0.36') + '.', m('0.6 · 0.6') + ' הוא ' + m('0.36') + '.']),
    sc('נכון או לא נכון', 'סווג ארבע טענות על שורש. אפשר לגרור, ללחוץ על הכפתורים או להשתמש במקלדת.',
      'בדוק כל טענה בעזרת חישוב ולא בעזרת תחושה.',
      'ארבעה כרטיסי טענה ושני אזורים, נכון ולא נכון',
      'סווג את כל הטענות', 'סיווגת נכון את כל הטענות. אפשר להמשיך ←',
      { target: 'clControls', text: 'לחץ על נכון או על לא נכון ליד כל טענה.' }, claimScene),
    q(SQ + '(16+9)', 'חשב את השורש של הסכום.', 'קודם מחשבים בתוך השורש.',
      'נכון. קודם מחברים, אחר כך שורש.', 'שורש של סכום אינו סכום שורשים.', [
        { t: m('5'), c: true, f: m('16 + 9 = 25') + ' ו־' + m(SQ + '25 = 5') + '.' },
        { t: m('7'), f: 'חיברת ' + m(SQ + '16 + ' + SQ + '9 = 4 + 3') + '. שורש של סכום אינו סכום השורשים.' },
        { t: m('25'), f: 'חיברת נכון אבל שכחת להוציא שורש: ' + m(SQ + '25 = 5') + '.' },
        { t: m('12'), f: 'כפלת ' + m('4 · 3') + '. התרגיל הוא שורש של סכום.' }
      ], ['חבר קודם את המספרים בתוך השורש.', m('16 + 9') + ' הוא ' + m('25') + '.', m(SQ + '25') + ' הוא ' + m('5') + '.']),
    q(SQ + '30', 'איזה משפט נכון?', 'העלה את ' + m('5.5') + ' בריבוע והשווה ל־' + m('30') + '.',
      'נכון. הריבוע של 5.5 גדול מ־30.', 'בדוק מה הריבוע של ' + m('5.5') + '.', [
        { t: m(SQ + '30 < 5.5'), c: true, f: m('5.5² = 30.25') + ' גדול מ־' + m('30') + ', לכן ' + m(SQ + '30 < 5.5') + '.' },
        { t: m(SQ + '30 > 5.5'), f: 'אם הערך היה גדול מ־' + m('5.5') + ', הריבוע היה גדול מ־' + m('30.25') + ', ו־' + m('30') + ' קטן מכך.' },
        { t: m(SQ + '30 = 15'), f: m('15 · 15 = 225') + '. ' + m('15') + ' הוא חצי מ־' + m('30') + ', לא שורש.' },
        { t: m(SQ + '30 < 5'), f: m('5² = 25') + ' קטן מ־' + m('30') + ', לכן ' + m(SQ + '30') + ' גדול מ־' + m('5') + '.' }
      ], ['חשב ' + m('5.5 · 5.5') + '.', 'השווה את התוצאה ל־' + m('30') + '.', m('30.25 > 30') + '.'], 'לסיכום ←'),
    {
      mode: 'finish', tA: 'סיימת את שורש הצלע', sub: 'השורש הוא הצלע, ואם המספר אינו ריבוע שלם תוחמים אותו.',
      tip: 'כל הכבוד. עכשיו אתה יודע לחשב, לתחום ולבדוק טענות על שורש.', cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'שורש ריבועי הוא המספר האי־שלילי שבריבועו נותן את המספר. אם אינו ריבוע שלם: ' + m('8² = 64 < 75 < 81 = 9²') + ', ולכן ' + m('8 < ' + SQ + '75 < 9') + '.',
      formula: m(SQ + '(a²) = a (a ≥ 0)') + ' · ' + m(SQ + '(9+16) = 5, ' + SQ + '9+' + SQ + '16 = 7')
    }
  ];

  window.NoamGame.boot({
    slug: 'shoresh-hatsela', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'שורש של ריבוע שלם', math: '√144 = 12' },
      { step: 4, name: 'אומדן בין שני שלמים', math: '8 < √75 < 9' },
      { step: 5, name: 'צלע לפי שטח', math: '14² < 200 < 15²' },
      { step: 7, name: 'שורש של שבר', math: '√(25⁄49) = 5⁄7' },
      { step: 8, name: 'שורש של עשרוני', math: '√0.36 = 0.6' },
      { step: 10, name: 'שורש של סכום', math: '√(16+9) = 5' },
      { step: 11, name: 'בדיקת טענות על שורש', math: '√30 < 5.5' }
    ]
  });
}());
