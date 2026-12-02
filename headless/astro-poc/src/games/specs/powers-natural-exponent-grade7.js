/**
 * מפעל החזקות — an engine game for grade 7, topic 6 (powers with a natural exponent).
 * Base and exponent, the minus and the brackets, and the order of operations.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 330;
  var MUTED = '#475569', NEG = '#c2410c';
  var MINUS = '\u2212';
  var SUP = ['\u2070', '\u00B9', '\u00B2', '\u00B3', '\u2074', '\u2075'];
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function pw(a, k) { var r = 1; for (var i = 0; i < k; i++) r *= a; return r; }
  function sg(v) { return v < 0 ? MINUS + Math.abs(v) : String(v); }
  function rep(b, n) { var a = []; for (var i = 0; i < n; i++) a.push(b); return a.join('\u00B7'); }
  function mt(x, y, label, size, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 16)
      + '" fill="' + (colour || PAL.ink) + '" text-anchor="middle">' + label + '</text>';
  }
  function ht(x, y, label, size, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="rtl" font-family="Heebo, sans-serif" font-size="' + (size || 13)
      + '" font-weight="700" fill="' + (colour || MUTED) + '" text-anchor="middle">' + label + '</text>';
  }
  function stp(id, label, minusL, plusL, start) {
    return '<div class="stepper" dir="ltr" id="' + id + 'Box" style="align-self:stretch"><div class="unit" dir="ltr">'
      + '<bdi class="math var" dir="ltr">' + label + '</bdi>'
      + '<button type="button" id="' + id + 'Minus" aria-label="' + minusL + '">' + MINUS + '</button>'
      + '<bdi class="var math" dir="ltr" data-value style="min-width:44px" aria-live="polite">' + start + '</bdi>'
      + '<button type="button" id="' + id + 'Plus" aria-label="' + plusL + '">+</button></div></div>';
  }
  function axHtml(o) {
    return '<line x1="' + o.x0 + '" y1="' + o.y + '" x2="' + (o.x0 + (o.hi - o.lo) * o.dx) + '" y2="' + o.y + '" stroke="' + PAL.line
      + '" stroke-width="4" stroke-linecap="round"/>' + mt(o.x0 - 40, o.y + 5, o.lab, 17, PAL.dark)
      + '<g id="' + o.id + 'H" tabindex="0" role="slider" aria-label="' + o.aria + '" aria-valuemin="' + o.lo + '" aria-valuemax="' + o.hi
      + '" aria-valuenow="' + o.lo + '" style="cursor:grab"><rect x="-22" y="-22" width="44" height="44" rx="10" fill="transparent"/>'
      + '<circle r="10" fill="' + PAL.dark + '" stroke="#fff" stroke-width="3"/></g>';
  }
  /** Wires handle (drag + keys) and stepper buttons of one axis; returns its sync function. */
  function axWire(ctx, box, o) {
    var h = ctx.el(o.id + 'H');
    var sub = box.querySelector('#' + o.id + 'Box');
    function put(v, acted) { o.set(clamp(v, o.lo, o.hi), acted); }
    h.addEventListener('keydown', function (e) {
      var k = e.key, v = o.get();
      if (k === 'ArrowRight' || k === 'ArrowUp') v += 1;
      else if (k === 'ArrowLeft' || k === 'ArrowDown') v -= 1;
      else if (k === 'Home') v = o.lo;
      else if (k === 'End') v = o.hi;
      else return;
      e.preventDefault();
      put(v, true);
    });
    sub.querySelector('#' + o.id + 'Minus').addEventListener('click', function () { put(o.get() - 1, true); });
    sub.querySelector('#' + o.id + 'Plus').addEventListener('click', function () { put(o.get() + 1, true); });
    ctx.drag(h, {
      move: function (x) { var v = clamp(Math.round((x - o.x0) / o.dx) + o.lo, o.lo, o.hi); if (v !== o.get()) o.set(v, false); },
      end: function () { o.set(o.get(), true); }
    });
    return function () {
      var v = o.get();
      h.setAttribute('transform', 'translate(' + (o.x0 + (v - o.lo) * o.dx) + ' ' + o.y + ')');
      h.setAttribute('aria-valuenow', String(v));
      h.setAttribute('aria-valuetext', o.lab + ' = ' + v);
      sub.querySelector('[data-value]').textContent = String(v);
      sub.querySelector('#' + o.id + 'Minus').disabled = v <= o.lo;
      sub.querySelector('#' + o.id + 'Plus').disabled = v >= o.hi;
    };
  }
  /* ---------- scene 1: factor tree ---------- */
  function factorScene(ctx) {
    var b = 2, n = 2, done = false;
    var N = { id: 'fn', lab: 'n', lo: 1, hi: 5, x0: 60, dx: 70, y: 28, aria: 'המעריך n; שנה בחיצים', get: function () { return n; }, set: function (v, a) { n = v; ctx.sfx('tick'); upd(a); } };
    var B = { id: 'fb', lab: 'b', lo: 2, hi: 5, x0: 60, dx: 93, y: 300, aria: 'הבסיס b; שנה בחיצים', get: function () { return b; }, set: function (v, a) { b = v; ctx.sfx('tick'); upd(a); } };
    ctx.draw('<g id="fDyn"></g>' + axHtml(N) + axHtml(B));
    var box = ctx.extra(stp('fn', 'n', 'הקטן את המעריך באחד', 'הגדל את המעריך באחד', n) + stp('fb', 'b', 'הקטן את הבסיס באחד', 'הגדל את הבסיס באחד', b));
    ctx.register('fControls', box);
    var sN = axWire(ctx, box, N), sB = axWire(ctx, box, B);
    function upd(acted) {
      var v = pw(b, n), s = '';
      for (var i = 0; i < n; i++) {
        var cx = 60 + 70 * i;
        s += '<rect x="' + (cx - 22) + '" y="76" width="44" height="44" rx="8" fill="' + (i % 2 ? PAL.soft : PAL.warmSoft) + '" stroke="' + PAL.main + '" stroke-width="2"/>' + mt(cx, 106, b, 20, PAL.dark);
        if (i < n - 1) s += mt(cx + 35, 106, '\u00B7', 22, MUTED);
      }
      s += mt(201, 160, b + SUP[n] + ' = ' + rep(b, n) + ' = ' + v, 17, PAL.dark)
        + ht(201, 205, 'השוואה אפורה: זה לא כפל הבסיס במעריך', 12, MUTED) + mt(201, 228, b + '\u00B7' + n + ' = ' + (b * n), 16, MUTED);
      ctx.el('fDyn').innerHTML = s;
      sN(); sB();
      ctx.caption('המטרה: ' + m('3\u2074') + ' · כרגע: ' + m('b = ' + b + ', n = ' + n));
      if (b === 3 && n === 4) {
        ctx.note(m('3\u2074 = 3\u00B73\u00B73\u00B73 = 81') + '. ארבעה גורמים של ' + m('3') + ', לא ' + m('3\u00B74 = 12') + '.', 'good');
        if (acted && !done) { done = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
      } else {
        ctx.note(m(b + SUP[n] + ' = ' + v) + ' ולא ' + m(b + '\u00B7' + n + ' = ' + (b * n)) + '. המעריך סופר גורמים.');
      }
    }
    upd(false);
  }
  /* ---------- scene 2: where is the minus ---------- */
  function minusScene(ctx) {
    var b = 1, n = 2, done = false;
    var B = { id: 'mb', lab: 'b', lo: 1, hi: 5, x0: 60, dx: 70, y: 292, aria: 'הבסיס b; שנה בחיצים', get: function () { return b; }, set: function (v, a) { b = v; ctx.sfx('tick'); upd(); } };
    var N = { id: 'mn', lab: 'n', lo: 2, hi: 5, x0: 60, dx: 93, y: 342, aria: 'המעריך n; שנה בחיצים', get: function () { return n; }, set: function (v, a) { n = v; ctx.sfx('tick'); upd(); } };
    ctx.draw('<rect x="8" y="6" width="188" height="84" rx="12" fill="' + PAL.warmSoft + '" stroke="' + NEG + '" stroke-width="1.5"/>'
      + '<rect x="206" y="6" width="188" height="84" rx="12" fill="' + PAL.goodSoft + '" stroke="' + PAL.good + '" stroke-width="1.5"/>'
      + '<line x1="20" y1="190" x2="382" y2="190" stroke="' + PAL.ink + '" stroke-width="1.6"/>' + ht(360, 184, 'קו האפס', 11, MUTED)
      + '<g id="mDyn"></g>' + axHtml(B) + axHtml(N));
    var box = ctx.extra(stp('mb', 'b', 'הקטן את b באחד', 'הגדל את b באחד', b) + stp('mn', 'n', 'הקטן את n באחד', 'הגדל את n באחד', n));
    ctx.register('mControls', box);
    var sB = axWire(ctx, box, B), sN = axWire(ctx, box, N);
    function bar(x, v, col) {
      var hh = Math.round(6 * Math.log(Math.abs(v) + 1) / Math.LN2);
      return '<rect x="' + x + '" y="' + (v < 0 ? 190 : 190 - hh) + '" width="60" height="' + hh + '" fill="' + col + '"/>'
        + mt(x + 30, v < 0 ? 190 + hh + 15 : 190 - hh - 5, sg(v), 14, col);
    }
    function upd() {
      var p = pw(b, n), r = n % 2 ? -p : p;
      ctx.el('mDyn').innerHTML = mt(102, 32, MINUS + b + SUP[n], 22, NEG) + mt(102, 58, MINUS + '(' + rep(b, n) + ') = ' + sg(-p), 13)
        + mt(300, 32, '(' + MINUS + b + ')' + SUP[n], 22, PAL.good) + mt(300, 58, '= ' + sg(r), 15)
        + bar(72, -p, NEG) + bar(270, r, PAL.good);
      sB(); sN();
      ctx.caption('המטרה: ' + m('b = 5, n = 2') + ' · כרגע: ' + m('b = ' + b + ', n = ' + n));
      ctx.note('n זוגי: חיובי / אי־זוגי: שלילי. כרגע ' + m('n = ' + n) + ' הוא ' + (n % 2 ? 'אי־זוגי' : 'זוגי') + '.');
    }
    function pick(right) {
      if (b !== 5 || n !== 2) { ctx.sfx('error'); ctx.note('קודם קבע ' + m('b = 5') + ' ו־' + m('n = 2') + '. כרגע ' + m('b = ' + b + ', n = ' + n) + '.'); return; }
      if (!right) { ctx.sfx('error'); ctx.note('בלי סוגריים החזקה שייכת ל־' + m('5') + ' בלבד: ' + m(MINUS + '(5\u00B75) = ' + MINUS + '25') + ', מתחת לאפס. הכרטיס הימני גדול יותר.'); return; }
      ctx.note('נכון: ' + m('(' + MINUS + '5)\u00B2 = 25') + ' חיובי, ו־' + m(MINUS + '5\u00B2 = ' + MINUS + '25') + ' שלילי.', 'good');
      if (!done) { done = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
    }
    ctx.button('הכרטיס הימני גדול יותר', function () { pick(true); }, { id: 'pickRight', target: 'pickRight' });
    ctx.button('הכרטיס השמאלי גדול יותר', function () { pick(false); }, { id: 'pickLeft', target: 'pickLeft' });
    upd();
  }
  /* ---------- scene 3: order of operations ---------- */
  var SX = [70, 201, 332], SY = 100, HY = 255;
  var CARDS = [{ t: mt(0, 7, '2\u00B3', 22, PAL.dark), v: '2\u00B3 = 8', n: '2\u00B3' }, { t: mt(0, 7, '3\u00B2', 22, PAL.dark), v: '3\u00B2 = 9', n: '3\u00B2' },
    { t: ht(0, 6, 'חיבור', 17, PAL.dark), v: '8 + 9 = 17', n: 'חיבור' }];
  function orderScene(ctx) {
    var occ = [-1, -1, -1], at = [-1, -1, -1], pos = [null, null, null], sel = -1, tgt = 0, done = false;
    var s = '<g id="oDyn"></g>';
    CARDS.forEach(function (c, i) {
      s += '<g id="cd' + i + '" tabindex="0" role="button" aria-label="קלף ' + c.n + '; Enter לבחירה" style="cursor:grab">'
        + '<rect id="cr' + i + '" x="-45" y="-26" width="90" height="52" rx="10" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="2"/>' + c.t + '</g>';
    });
    ctx.draw(s);
    function say(t, tone) { ctx.note(t, tone); }
    function free() { for (var k = 0; k < 3; k++) if (occ[k] < 0) return k; return 0; }
    function render() {
      var d = '';
      for (var k = 0; k < 3; k++) {
        d += '<rect x="' + (SX[k] - 58) + '" y="' + (SY - 38) + '" width="116" height="76" rx="12" fill="none" stroke="' + (sel >= 0 && tgt === k ? NEG : PAL.line)
          + '" stroke-width="' + (sel >= 0 && tgt === k ? 3 : 1.5) + '" stroke-dasharray="6 4"/>' + ht(SX[k], SY - 46, 'צעד ' + (k + 1), 12, MUTED);
        if (occ[k] >= 0) d += mt(SX[k], SY + 32, CARDS[occ[k]].v, 13, PAL.ink);
      }
      d += ht(201, 195, 'חזקות ← כפל וחילוק ← חיבור וחיסור', 12, MUTED);
      ctx.el('oDyn').innerHTML = d;
      CARDS.forEach(function (c, i) {
        var p = pos[i] || (at[i] >= 0 ? [SX[at[i]], SY - 6] : [SX[i], HY]);
        ctx.el('cd' + i).setAttribute('transform', 'translate(' + p[0] + ' ' + p[1] + ')');
        ctx.el('cr' + i).setAttribute('stroke', sel === i ? NEG : PAL.main);
        ctx.el('cr' + i).setAttribute('stroke-width', sel === i ? '4' : '2');
      });
      ctx.caption('המטרה: ' + m('2\u00B3 + 3\u00B2') + ' · סדר: ' + m(occ.map(function (o) { return o < 0 ? '_' : CARDS[o].n; }).join(' ; ')));
    }
    function place(c, k) {
      if (c === 2 && (k !== 2 || occ[0] < 0 || occ[1] < 0)) { ctx.sfx('error'); say('קודם חזקות: ' + m('2\u00B3') + ' ו־' + m('3\u00B2') + ' עדיין לא חושבו.'); return; }
      if (c < 2 && k === 2) { ctx.sfx('error'); say('המשבצת האחרונה שמורה לחיבור. החזקות מחושבות קודם, בשני הצעדים הראשונים.'); return; }
      if (at[c] >= 0) occ[at[c]] = -1;
      if (occ[k] >= 0) at[occ[k]] = -1;
      occ[k] = c; at[c] = k; sel = -1; ctx.sfx('tick');
      if (occ[0] >= 0 && occ[1] >= 0 && occ[2] === 2) {
        say(m('2\u00B3 = 8') + ', ' + m('3\u00B2 = 9') + ', ואז ' + m('8 + 9 = 17') + '. חזקות קודם.', 'good');
        if (!done) { done = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
      } else say('הנחת ' + m(CARDS[c].n) + ' בצעד ' + (k + 1) + '.');
      render();
    }
    function choose(c) { sel = c; tgt = free(); ctx.sfx('click'); say('נבחר ' + m(CARDS[c].n) + '. משבצת יעד: צעד ' + (tgt + 1) + '. חצים או כפתור מחליפים משבצת, Enter מניח.'); render(); }
    CARDS.forEach(function (c, i) {
      var el = ctx.el('cd' + i);
      el.addEventListener('keydown', function (e) {
        var k = e.key;
        if ((k === 'Enter' || k === ' ') && sel !== i) choose(i);
        else if (k === 'Enter') place(i, tgt);
        else if (sel === i && k === 'ArrowRight') { tgt = Math.min(2, tgt + 1); render(); }
        else if (sel === i && k === 'ArrowLeft') { tgt = Math.max(0, tgt - 1); render(); }
        else if (sel === i && k === 'Escape') { sel = -1; say('הבחירה בוטלה.'); render(); }
        else return;
        e.preventDefault();
      });
      ctx.drag(el, {
        start: function (x, y) { sel = i; pos[i] = [x, y]; render(); },
        move: function (x, y) { pos[i] = [x, y]; render(); },
        end: function () {
          var p = pos[i], best = 0;
          pos[i] = null;
          if (p && p[1] < 190) {
            for (var k = 1; k < 3; k++) if (Math.abs(SX[k] - p[0]) < Math.abs(SX[best] - p[0])) best = k;
            place(i, best);
          } else render();
        }
      });
    });
    CARDS.forEach(function (c, i) { ctx.button('בחר קלף ' + c.n, function () { choose(i); }, { id: 'sel' + i, target: i === 0 ? 'oControls' : undefined }); });
    ctx.button('העבר למשבצת הבאה', function () { if (sel < 0) { say('קודם בחר קלף.'); return; } tgt = (tgt + 1) % 3; render(); }, { id: 'nextSlot' });
    ctx.button('הנח במשבצת', function () { if (sel < 0) { say('קודם בחר קלף.'); return; } place(sel, tgt); }, { id: 'putCard' });
    ctx.button('נקה הכול', function () { occ = [-1, -1, -1]; at = [-1, -1, -1]; sel = -1; say('הלוח נוקה.'); render(); }, { id: 'clearAll' });
    say('בחר קלף וקבע לו צעד: בגרירה, בכפתורים או במקלדת.');
    render();
  }
  function Q(tM, sub, tip, win, wrong, o, hints, btn) {
    return {
      mode: 'quiz', tA: 'כמה יוצא', tM: tM, tB: '?', sub: sub, tip: tip, btn: btn || 'המשך ←', win: win, wrongSay: wrong, hints: hints,
      opts: o.map(function (x, i) { return { t: m(x[0]), c: i === 0, f: x[1] }; })
    };
  }
  var steps = [
    {
      mode: 'intro', tA: 'מפעל החזקות', sub: 'חזקה היא כפל חוזר של הבסיס.',
      tip: 'שלום, אני אליהו. נבנה חזקות מגורמים ונגלה מה עושים המעריך והסוגריים.',
      emoji: '\u26A1', eq: m('3\u2074 = 3\u00B73\u00B73\u00B73'),
      note: 'הבסיס ' + m('3') + ' הוא הגורם החוזר, והמעריך ' + m('4') + ' אומר כמה פעמים. המשחק עובד בגרירה, בכפתורי המסך ובמקלדת.',
      cue: 'מוכן לפתוח את המפעל?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'עץ הכפלה', sub: 'קבע ' + m('b = 3') + ' ו־' + m('n = 4') + ' בגרירה, בכפתורי פלוס ומינוס או בחיצי המקלדת.',
      tip: 'המעריך סופר גורמים. גרור את הידית, לחץ על הכפתורים או השתמש בחיצים, Home ו־End.',
      aspect: [W, H], alt: 'שתי ידיות על שני צירים: מעריך n למעלה ובסיס b למטה, ובאמצע n קוביות שבכל אחת הבסיס',
      cue: 'בנה את 3 בחזקת 4', cueDone: 'בנית ' + m('3\u2074 = 81') + '. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'fControls', text: 'הגדל את n בפלוס וראה כמה גורמים נוספים.' }, setup: factorScene
    },
    Q('2\u2075', 'כמה גורמים של 2 יש כאן?', 'כתוב חמישה גורמים של ' + m('2') + ' וכפול.', 'נכון. חמישה גורמים של 2.', 'בדוק מה הבסיס, וכמה פעמים הוא גורם.', [
      ['32', m('2\u2075 = 2\u00B72\u00B72\u00B72\u00B72 = 32') + ': חמישה גורמים של ' + m('2') + '.'],
      ['10', 'כפלת ' + m('2') + ' ב־' + m('5') + '. המעריך אומר כמה פעמים ' + m('2') + ' מופיע כגורם, לא במה מכפילים.'],
      ['25', 'החלפת בין הבסיס למעריך וחישבת ' + m('5\u00B2') + '.'],
      ['64', 'זה ' + m('2\u2076') + ': ספרת שישה גורמים במקום חמישה.']
    ], ['הבסיס הוא ' + m('2') + ' והמעריך ' + m('5') + '.', 'כתוב ' + m('2') + ' חמש פעמים בכפל.', m('2\u00B72 = 4') + ', ואז ' + m('4\u00B72 = 8') + ', והמשך.']),
    Q('3\u2074', 'ארבעה גורמים של 3.', 'חשב צעד אחר צעד: ' + m('3\u00B73') + ' קודם.', 'נכון. כפל חוזר, לא חיבור.', 'בדוק אם כפלת או חיברת, ומה הבסיס.', [
      ['81', m('3\u00B73 = 9') + ', ' + m('9\u00B73 = 27') + ', ' + m('27\u00B73 = 81') + '.'],
      ['12', 'חיברת ' + m('3') + ' ארבע פעמים או כפלת ' + m('3\u00B74') + '. חזקה היא כפל חוזר.'],
      ['64', 'חישבת ' + m('4\u00B3') + '. החלפת בין הבסיס ' + m('3') + ' למעריך ' + m('4') + '.'],
      ['27', 'זה ' + m('3\u00B3') + ': עצרת אחרי שלושה גורמים, ויש ארבעה.']
    ], ['הבסיס הוא ' + m('3') + ', המעריך ' + m('4') + '.', m('3\u00B73 = 9') + '.', m('9\u00B73 = 27') + ', ועוד גורם אחד.']),
    {
      mode: 'scene', tA: 'איפה המינוס', sub: 'קבע ' + m('b = 5') + ' ו־' + m('n = 2') + ' בגרירה, בכפתורים או בחיצים, ובחר איזה כרטיס גדול יותר.',
      tip: 'הסוגריים קובעים אם המינוס נכנס לבסיס. כל ציר זז בחיצים, Home ו־End, או בכפתורי פלוס ומינוס.',
      aspect: [W, 375], alt: 'שני כרטיסים: מינוס בי בחזקת אן משמאל, וסוגריים מינוס בי בחזקת אן מימין, ומתחתם פסים ביחס לקו האפס',
      cue: 'קבע b = 5, n = 2 ובחר את הכרטיס הגדול', cueDone: 'בחרת נכון. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'mControls', text: 'שנה את ' + m('n') + ' וראה מתי הפס הימני יורד מתחת לאפס.' }, setup: minusScene
    },
    Q(MINUS + '5\u00B2', 'בלי סוגריים. למי שייכת החזקה?', 'המינוס אינו בתוך החזקה.', 'נכון. החזקה שייכת ל־5 בלבד.', 'בדוק למי שייכת החזקה ומה הסימן.', [
      [MINUS + '25', 'החזקה שייכת ל־' + m('5') + ' בלבד: ' + m(MINUS + '(5\u00B75) = ' + MINUS + '25') + '.'],
      ['25', 'זה ' + m('(' + MINUS + '5)\u00B2') + '. בלי סוגריים המינוס נשאר בחוץ.'],
      [MINUS + '10', 'כפלת ' + m('5') + ' ב־' + m('2') + ' ושמרת מינוס. המעריך ' + m('2') + ' אומר ' + m('5\u00B75') + '.'],
      ['10', 'כפלת ' + m('5\u00B72') + ' וגם התעלמת מהמינוס. שתי הטעויות שגויות.']
    ], ['האם המינוס בתוך סוגריים?', 'בלי סוגריים: ' + m(MINUS + '(5\u00B2)') + '.', m('5\u00B2 = 25') + ', ואז שמים מינוס.']),
    Q('(' + MINUS + '2)\u00B3', 'שלושה גורמים, וכולם ' + m(MINUS + '2') + '.', 'כפול שני גורמים ואז עוד אחד.', 'נכון. מעריך אי־זוגי נותן שלילי.', 'בדוק את הסימן ואת הכפל.', [
      [MINUS + '8', m('(' + MINUS + '2)(' + MINUS + '2) = 4') + ', ו־' + m('4\u00B7(' + MINUS + '2) = ' + MINUS + '8') + '. מעריך אי־זוגי נותן שלילי.'],
      ['8', 'שלושה גורמים שליליים נותנים שלילי: מספר אי־זוגי של מינוסים משאיר מינוס.'],
      [MINUS + '6', 'כפלת ' + m(MINUS + '2') + ' ב־' + m('3') + '. המעריך אינו מכפיל.'],
      ['6', 'כפלת ' + m('2\u00B73') + ' והתעלמת מהסימן ומהמעריך.']
    ], ['כתוב ' + m(MINUS + '2') + ' שלוש פעמים בכפל.', m('(' + MINUS + '2)(' + MINUS + '2)') + ' קודם.', m('4\u00B7(' + MINUS + '2)') + '.']),
    {
      mode: 'scene', tA: 'סדר פעולות', sub: 'סדר את החישוב של ' + m('2\u00B3 + 3\u00B2') + ': גרור קלף למשבצת, או בחר בכפתורים או בחיצים וב־Enter.',
      tip: 'חזקות קודם, חיבור בסוף. במקלדת: Enter בוחר קלף, חיצים בוחרים משבצת, Enter מניח, Esc מבטל.',
      aspect: [W, H], alt: 'שלוש משבצות צעד מסודרות משמאל לימין ומתחתן שלושה קלפים: שתי חזקות וחיבור',
      cue: 'סדר: שתי החזקות ואז החיבור', cueDone: 'סידרת נכון. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'oControls', text: 'בחר קלף וקבע לו משבצת.' }, setup: orderScene
    },
    Q('5\u00B2' + MINUS + '4\u00B2', 'כל חזקה מחושבת לפני החיסור.', 'חשב כל חזקה לחוד.', 'נכון. 25 פחות 16.', 'בדוק את סדר הפעולות.', [
      ['9', m('25 ' + MINUS + ' 16 = 9') + '.'],
      ['1', 'חישבת ' + m('(5' + MINUS + '4)\u00B2 = 1') + '. כאן כל חזקה מחושבת לפני החיסור.'],
      ['2', 'חישבת ' + m('10 ' + MINUS + ' 8') + ': כפלת בסיס ב־' + m('2') + '. המעריך אינו מספר שמכפילים בו.'],
      ['41', 'חיברת ' + m('25 + 16') + ' במקום לחסר. שים לב לסימן הפעולה.']
    ], [m('5\u00B2') + ' לחוד.', m('4\u00B2') + ' לחוד.', 'ורק אז חסר.'], 'לסיכום ←'),
    Q('2\u00B3+3\u00B2', 'חזקות לפני חיבור.', 'חשב כל חזקה לפני שמחברים.', 'נכון. 8 ועוד 9.', 'בדוק מה מחשבים קודם.', [
      ['17', m('8 + 9 = 17') + '.'],
      ['25', 'חישבת ' + m('(2+3)\u00B2 = 25') + '. אין כאן חיבור בתוך החזקה; כל חזקה לחוד.'],
      ['12', 'חישבת ' + m('2\u00B73 + 3\u00B72') + '. חזקה היא כפל חוזר של אותו מספר, לא כפל בין הבסיס למעריך.'],
      ['5', 'חיברת בסיסים בלבד, ' + m('2+3') + ', והתעלמת מהמעריכים.']
    ], [m('2\u00B3') + ' לחוד.', m('3\u00B2') + ' לחוד.', 'ואז חבר: ' + m('8 + 9') + '.'], 'לסיכום ←'),
    {
      mode: 'finish', tA: 'סיימת את מפעל החזקות', sub: 'חזקה היא כפל חוזר, והסוגריים קובעים את הסימן.',
      tip: 'כל הכבוד. עכשיו אתה יודע מה עושים המעריך, הסוגריים וסדר הפעולות.', cue: 'אפשר לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'חזקה היא כפל חוזר. המעריך אומר כמה פעמים הבסיס מופיע כגורם, חזקות מחושבות לפני חיבור, והמינוס בתוך הסוגריים הוא חלק מהבסיס:',
      formula: m('b\u207F = b\u00B7b\u00B7\u2026\u00B7b')
    }
  ];
  window.NoamGame.boot({
    slug: 'powers-natural-exponent-grade7', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חזקה כמכפלה חוזרת', math: '2⁵ = 32' },
      { step: 3, name: 'בסיס ומעריך', math: '3⁴ = 81' },
      { step: 5, name: 'מינוס מחוץ לחזקה', math: '−5² = −25' },
      { step: 6, name: 'בסיס שלילי ומעריך אי־זוגי', math: '(−2)³ = −8' },
      { step: 8, name: 'חזקות לפני חיסור', math: '5²−4² = 9' },
      { step: 9, name: 'סדר פעולות עם חזקות', math: '2³+3² = 17' }
    ]
  });
}());
