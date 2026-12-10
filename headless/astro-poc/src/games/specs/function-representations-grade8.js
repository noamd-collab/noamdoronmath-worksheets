/** שולחן ההתאמות — מעבר בין ארבעה ייצוגים של פונקציה קווית, כיתה ח׳. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402;
  var GOOD = '#16734d';
  var WARM = '#f59e0b';
  var GRID = '#d8e8e8';
  function n(v) { return v < 0 ? '−' + Math.abs(v) : String(v); }
  function T(x, y, v, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 14) + '" fill="' + (colour || PAL.ink) + '">' + v + '</text>';
  }
  function H(x, y, v, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '" direction="rtl" font-family="Heebo, sans-serif" font-size="' + (size || 13) + '" font-weight="700" fill="' + (colour || PAL.ink) + '">' + v + '</text>';
  }
  function lin(a, b) {
    var s = 'y = ' + (a === 0 ? '' : (a === 1 ? '' : a) + 'x');
    return a === 0 ? 'y = ' + b : (b === 0 ? s : s + ' + ' + b);
  }
  /** טבלת SVG: כותרת גולמית, כותרות עמודות, שורות ותגי התאמה. */
  function table(ctx, titleSvg, heads, rows, marks) {
    var cw = 294 / heads.length, out = titleSvg + '<rect x="54" y="28" width="294" height="28" rx="7" fill="' + PAL.soft + '"/>';
    function cx(i) { return 54 + (i + 0.5) * cw; }
    heads.forEach(function (h, i) { out += /[א-ת]/.test(h) ? H(cx(i), 47, h, 12) : T(cx(i), 47, h, 12); });
    rows.forEach(function (r, k) {
      var y = 62 + k * 34, c = marks[k] === true ? GOOD : marks[k] === false ? WARM : PAL.line;
      out += '<rect x="54" y="' + y + '" width="294" height="28" rx="8" fill="' + (marks[k] === true ? '#e9f9ef' : '#fff') + '" stroke="' + c + '" stroke-width="' + (marks[k] == null ? 1 : 2.5) + '"/>';
      r.forEach(function (cell, i) { out += T(cx(i), y + 20, cell, 15); });
    });
    ctx.draw(out);
  }
  /** שורות ערך עם כפתורי ±1 ו־±5 וחיצים. on(vals, activeRow, acted). */
  function rowsUI(ctx, o) {
    var vals = o.rows.map(function (r) { return r.v; }), act = 0, ST = [-5, -1, 1, 5];
    var h = '<div class="sceneStrip" style="gap:6px;padding:8px"><b>' + o.title + '</b>' + (o.pre || '');
    o.rows.forEach(function (r, i) {
      h += '<div data-row="' + i + '" dir="ltr" style="display:flex;gap:5px;align-items:center;justify-content:center"><button type="button" data-sel dir="auto" style="min-width:86px;min-height:44px">' + r.lab + '</button>';
      ST.forEach(function (d, k) {
        if (k === 2) h += '<bdi class="var math" data-v style="min-width:40px;text-align:center"></bdi>';
        h += '<button type="button" data-d="' + d + '" aria-label="' + (d < 0 ? 'הקטן ' : 'הגדל ') + r.al + ' ב־' + Math.abs(d) + '" style="min-width:44px;min-height:44px">' + (d < 0 ? n(d) : '+' + d) + '</button>';
      });
      h += '</div>';
    });
    var box = ctx.extra(h + '<div>' + o.hint + '</div></div>');
    var els = box.querySelectorAll('[data-row]');
    function paint(acted) {
      els.forEach(function (el, i) {
        el.querySelector('[data-v]').textContent = n(vals[i]);
        el.querySelector('[data-sel]').setAttribute('aria-pressed', String(i === act));
      });
      o.on(vals, act, acted);
    }
    function bump(i, d) {
      if (!o.rows[i]) return;
      vals[i] = Math.max(o.rows[i].min, Math.min(o.rows[i].max, vals[i] + d));
      act = i; ctx.sfx('tick'); paint(true);
    }
    box.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'), row = b && b.closest('[data-row]');
      if (!row) return;
      var i = Number(row.getAttribute('data-row'));
      if (b.hasAttribute('data-d')) bump(i, Number(b.getAttribute('data-d')));
      else { act = i; paint(false); }
    });
    box.addEventListener('keydown', function (ev) {
      var row = ev.target.closest && ev.target.closest('[data-row]');
      if (!row) return;
      var i = Number(row.getAttribute('data-row')), k = ev.key;
      if (k === 'ArrowUp' || k === 'ArrowDown') {
        ev.preventDefault();
        var j = (i + (k === 'ArrowDown' ? 1 : els.length - 1)) % els.length;
        act = j; els[j].querySelector('[data-sel]').focus(); paint(false);
      } else if (k === 'ArrowRight' || k === 'ArrowLeft') {
        ev.preventDefault(); bump(i, k === 'ArrowRight' ? 1 : -1);
      }
    });
    paint(false);
    return { box: box, vals: vals, paint: paint };
  }
  var KEYS = 'בכפתורים: ±1 ו־±5 משנים את הערך. במקלדת: Tab עובר בין כפתורים, Enter או רווח מפעילים, חץ למעלה או למטה עובר שורה, חץ ימינה מגדיל ב־1 וחץ שמאלה מקטין ב־1.';

  /* סצנה 1: ממילים לטבלה ולנוסחה */
  function wordsScene(ctx) {
    var ok = [30, 36, 42], fOK = false, done = false, cur = [20, 20, 20];
    function render(vals, act) {
      cur = vals.slice();
      var marks = vals.map(function (v, i) { return v === ok[i]; });
      table(ctx, H(201, 18, 'מנוי: 30 דמי הצטרפות ועוד 6 לכל חודש', 13, PAL.dark), ['x · חודשים', 'y · מחיר'],
        [[0, vals[0]], [1, vals[1]], [2, vals[2]]].map(function (r) { return r.map(n); }), marks);
      var good = marks[0] && marks[1] && marks[2];
      ctx.caption('הפלט ב־' + m('x = ' + act) + ' הוא ' + m(n(vals[act])));
      if (good) {
        ctx.note('כל שלוש השורות נכונות: ' + m('30, 36, 42') + '. ' + (fOK ? 'ובחרתם נוסחה מתאימה.' : 'עכשיו בחרו את הנוסחה.'), 'good');
        if (fOK && !done) { done = true; ctx.sfx('correct'); ctx.burst(12); ctx.solved(); }
      } else if (marks[act]) ctx.note('השורה ' + m('x = ' + act) + ' נכונה. בדקו גם את שאר השורות.', 'good');
      else ctx.note('בשורה ' + m('x = ' + act) + ' חשבו: 30 ועוד 6 כפול ' + m(String(act)) + '. כרגע רשום ' + m(n(vals[act])) + '.');
    }
    rowsUI(ctx, { title: 'מלאו את הפלט בכל שורה', hint: KEYS, on: render,
      rows: [0, 1, 2].map(function (x) { return { lab: 'x = ' + x, al: 'הפלט בשורה x = ' + x, v: 20, min: 0, max: 60 }; }) });
    var fo = [
      { t: 'y = 30x + 6', f: 'ב־' + m('x = 0') + ' מקבלים ' + m('6') + ', אבל בטבלה הפלט הוא ' + m('30') + '. החלפתם בין השיפוע לערך ההתחלתי.' },
      { t: 'y = 6x + 30', c: true },
      { t: 'y = 36x', f: 'חיברתם את 30 ו־6 לקצב אחד. ב־' + m('x = 0') + ' מקבלים ' + m('0') + ' ולא ' + m('30') + '.' }
    ];
    fo.forEach(function (o, i) {
      var b = ctx.button('בחרו ' + m(o.t), function () {
        if (o.c) {
          fOK = true; ctx.sfx('click');
          ctx.note('נכון: ' + m('y = 6x + 30') + '. ב־' + m('x = 0') + ' הפלט 30, ובכל חודש נוסף עולים 6.', 'good');
          render(cur, 0);
        } else { ctx.sfx('error'); ctx.note(o.f); }
      }, { id: 'wf' + i, ghost: !o.c });
      b.style.minHeight = '44px';
    });
    ctx.register('wf1', ctx.el('wf1'));
  }

  /* סצנה 2: מטבלה לנוסחה */
  function tableToFormula(ctx) {
    var G = [5, 8, 11], done = false;
    function render(v, act) {
      var a = v[0], b = v[1], marks = [0, 1, 2].map(function (x) { return a * x + b === G[x]; });
      table(ctx, T(201, 20, lin(a, b), 16, PAL.dark), ['x', 'בטבלה', 'הנוסחה שלכם', 'התאמה'],
        [0, 1, 2].map(function (x) { return [String(x), String(G[x]), String(a * x + b), marks[x] ? '=' : '≠']; }), marks);
      ctx.caption('שיפוע ' + m(String(a)) + ' · חיתוך ' + m(String(b)));
      if (marks[0] && marks[1] && marks[2]) {
        ctx.note('נכון: הפרש קבוע ' + m('3') + ' וערך התחלתי ' + m('5') + ', לכן ' + m('y = 3x + 5') + '.', 'good');
        if (!done) { done = true; ctx.sfx('correct'); ctx.burst(12); ctx.solved(); }
      } else if (!marks[0]) ctx.note('בשורה ' + m('x = 0') + ' הנוסחה שלכם נותנת ' + m(String(b)) + ' ובטבלה כתוב ' + m('5') + '. הערך ההתחלתי הוא הפלט ב־' + m('x = 0') + '.');
      else ctx.note('הערך ההתחלתי מתאים. בטבלה הפלט גדל ב־' + m('3') + ' בכל שורה, ואצלכם ב־' + m(String(a)) + '.');
    }
    var ui = rowsUI(ctx, { title: 'בנו את הנוסחה מהשיפוע והחיתוך', hint: KEYS, on: render,
      rows: [{ lab: 'שיפוע', al: 'השיפוע', v: 1, min: 0, max: 9 }, { lab: 'חיתוך', al: 'החיתוך', v: 0, min: 0, max: 9 }] });
    ctx.register('slopeRows', ui.box);
  }

  /* סצנה 3: מגרף לטבלה */
  function graphScene(ctx) {
    var x = 1, seen = {}, tOK = false, done = false, T3 = [-5, -2, 1];
    function px(v) { return 60 + (v + 1) * 85; }
    function py(v) { return 30 + (5 - v) * 21; }
    var g = '<rect x="28" y="22" width="346" height="248" rx="10" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>', i;
    for (i = -1; i <= 2; i++) g += '<line x1="' + px(i) + '" y1="30" x2="' + px(i) + '" y2="261" stroke="' + GRID + '"/>' + T(px(i), 283, n(i), 11);
    for (i = -6; i <= 5; i++) g += '<line x1="40" y1="' + py(i) + '" x2="362" y2="' + py(i) + '" stroke="' + GRID + '"/>' + (i % 2 === 0 ? T(px(0) - 8, py(i) + 4, n(i), 10, PAL.ink, 'end') : '');
    g += '<path d="M36 ' + py(0) + ' H366 M' + px(0) + ' 262 V26" stroke="' + PAL.ink + '" stroke-width="2" fill="none"/>'
      + '<path d="M' + px(-1) + ' ' + py(-5) + ' L' + px(2) + ' ' + py(4) + '" stroke="' + PAL.main + '" stroke-width="4" stroke-linecap="round" fill="none"/>'
      + '<circle cx="' + px(0) + '" cy="' + py(-2) + '" r="5" fill="' + GOOD + '" stroke="#fff" stroke-width="2"/>' + T(px(0) + 30, py(-2) + 16, '(0, −2)', 12, GOOD)
      + '<circle cx="' + px(2) + '" cy="' + py(4) + '" r="5" fill="' + GOOD + '" stroke="#fff" stroke-width="2"/>' + T(px(2) - 26, py(4) - 9, '(2, 4)', 12, GOOD)
      + '<style>#gHandle:focus-visible .hd{stroke:#b45309;stroke-width:6}</style>'
      + '<g id="gHandle" tabindex="0" role="slider" aria-valuemin="-1" aria-valuemax="2" aria-valuenow="1" style="cursor:grab"><circle r="30" fill="transparent"/><circle class="hd" r="10" fill="' + WARM + '" stroke="#fff" stroke-width="3"/></g>';
    ctx.draw(g);
    var handle = ctx.el('gHandle');
    function check() {
      var ys = [3 * -1 - 2, -2, 1];
      return ui.vals[0] === T3[0] && ui.vals[1] === T3[1] && ui.vals[2] === T3[2] && ys.length === 3;
    }
    function pos(acted) {
      var y = 3 * x - 2;
      handle.setAttribute('transform', 'translate(' + px(x) + ' ' + py(y) + ')');
      handle.setAttribute('aria-valuenow', String(x));
      handle.setAttribute('aria-label', 'נקודה על הישר: x ' + n(x) + ', y ' + n(y) + '. חצים משנים את x');
      if (acted) seen[x] = true;
      ctx.caption('הנקודה: ' + m('(' + n(x) + ', ' + n(y) + ')'));
      status();
    }
    function status() {
      tOK = check();
      if (seen[0] && seen[2] && tOK) {
        ctx.note('קראתם את ' + m('(0, −2)') + ' ו־' + m('(2, 4)') + ': שיפוע ' + m('(4 − (−2)) ÷ 2 = 3') + '. הטבלה ' + m('−5, −2, 1') + ' נכונה.', 'good');
        if (!done) { done = true; ctx.sfx('correct'); ctx.burst(12); ctx.solved(); }
      } else if (!(seen[0] && seen[2])) ctx.note('העבירו את הנקודה אל ' + m('x = 0') + ' ואל ' + m('x = 2') + ' וקראו את הפלט שלהן.');
      else ctx.note('הישר עולה ' + m('3') + ' בכל צעד ימינה. מצאו מהגרף את הפלט ב־' + m('x = −1, 0, 1') + ' והשלימו את הטבלה.');
    }
    function mv(d) { x = Math.max(-1, Math.min(2, x + d)); ctx.sfx('tick'); pos(true); }
    var ui = rowsUI(ctx, {
      title: 'הזיזו את הנקודה על הישר ואז השלימו את הטבלה',
      pre: '<div dir="ltr" style="display:flex;gap:8px;justify-content:center"><button type="button" data-mv="-1" aria-label="הזז את הנקודה צעד שמאלה על הישר" style="min-width:48px;min-height:44px">←</button><button type="button" data-mv="1" aria-label="הזז את הנקודה צעד ימינה על הישר" style="min-width:48px;min-height:44px">→</button></div>',
      hint: 'הנקודה זזה בגרירה, בכפתורי החיצים או בחיצי המקלדת כשהיא ממוקדת. ' + KEYS,
      on: function () { if (ui) status(); },
      rows: [-1, 0, 1].map(function (v) { return { lab: 'x = ' + n(v), al: 'הפלט בשורה x = ' + n(v), v: 0, min: -9, max: 9 }; })
    });
    ui.box.querySelectorAll('[data-mv]').forEach(function (b) { b.addEventListener('click', function () { mv(Number(b.getAttribute('data-mv'))); }); });
    handle.addEventListener('keydown', function (ev) {
      var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
      if (d) { ev.preventDefault(); mv(d); }
    });
    ctx.drag(handle, { move: function (sx) { var nx = Math.max(-1, Math.min(2, Math.round((sx - 60) / 85) - 1)); if (nx !== x) { x = nx; pos(true); } }, end: function () { pos(false); } });
    pos(false);
    ctx.register('gHandle', handle);
  }

  /* סצנה 4: בדיקת התאמה בכמה שורות */
  function compareScene(ctx) {
    var checked = {}, done = false, order = [1, 0, 2];
    function fa(x) { return 2 * x + 3; }
    function fb(x) { return x + 4; }
    var box = ctx.extra('<div class="sceneStrip" style="gap:7px;padding:8px"><b>בחרו שורה לבדיקה</b>'
      + '<div dir="ltr" style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap">'
      + [0, 1, 2].map(function (x) { return '<button type="button" data-x="' + x + '" aria-label="בדקו את השורה x שווה ' + x + '" style="min-width:84px;min-height:44px">x = ' + x + '</button>'; }).join('')
      + '</div><div>בכפתורים או במקלדת: Tab עובר בין השורות, Enter או רווח בודקים, וחיצים עוברים בין הכפתורים. אין גרירה בסצנה הזו.</div></div>');
    var btns = box.querySelectorAll('[data-x]');
    function render() {
      var rows = [0, 1, 2].map(function (x) {
        return checked[x] ? [String(x), String(fa(x)), String(fb(x)), fa(x) === fb(x) ? '=' : '≠'] : [String(x), '?', '?', '·'];
      });
      var marks = [0, 1, 2].map(function (x) { return checked[x] ? fa(x) === fb(x) : null; });
      table(ctx, H(201, 18, 'האם שתי הנוסחאות מתארות אותה פונקציה?', 13, PAL.dark), ['x', 'y = 2x + 3', 'y = x + 4', 'התאמה'], rows, marks);
      var cnt = 0, diff = false;
      [0, 1, 2].forEach(function (x) { if (checked[x]) { cnt++; if (fa(x) !== fb(x)) diff = true; } });
      ctx.caption('נבדקו ' + m(String(cnt)) + ' שורות');
      if (cnt >= 2 && diff) {
        ctx.note('יש שורה שבה הפלטים שונים: ' + m('x = 0') + ' נותן ' + m('3') + ' ו־' + m('4') + ', ' + m('x = 2') + ' נותן ' + m('7') + ' ו־' + m('6') + '. הנוסחאות מסכימות רק ב־' + m('x = 1') + ', לכן אינן אותה פונקציה.', 'good');
        if (!done) { done = true; ctx.sfx('correct'); ctx.burst(12); ctx.solved(); }
      } else if (cnt === 0) ctx.note('בדקו שורה. בשורה אחת לא מספיק כדי להחליט.');
      else if (!diff) ctx.note('בשורה ' + m('x = 1') + ' שתיהן נותנות ' + m('5') + '. שורה אחת מסכימה עדיין לא מוכיחה שהן זהות. בדקו שורה נוספת.');
      else ctx.note('בשורה הזו הפלטים שונים, לכן אין התאמה. בדקו עוד שורה כדי לראות את התמונה כולה.');
    }
    function check(x) { checked[x] = true; ctx.sfx('tick'); render(); }
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { check(Number(b.getAttribute('data-x'))); });
      b.addEventListener('keydown', function (ev) {
        var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
        if (d) { ev.preventDefault(); btns[(i + d + 3) % 3].focus(); }
      });
    });
    ctx.button('בדיקת שורות: הוסיפו את השורה הבאה', function () {
      for (var k = 0; k < 3; k++) if (!checked[order[k]]) { check(order[k]); return; }
    }, { id: 'nextRow' }).style.minHeight = '44px';
    render();
    ctx.register('rowChecks', box);
  }

  function opts(list, k) {
    return list.map(function (o, i) { var r = { t: m(o[0]), f: o[1] }; if (i === k) r.c = true; return r; });
  }
  var steps = [
    {
      mode: 'intro', tA: 'שולחן ההתאמות', sub: 'מילים, טבלה, גרף ונוסחה: ארבע דרכות לאותה פונקציה.',
      tip: 'שלום, אני אליהו. אותה פונקציה יכולה להופיע במילים, בטבלה, בגרף ובנוסחה.',
      emoji: '🔁', eq: m('y = 4x + 12'),
      art: '<svg viewBox="0 0 360 110" width="100%" role="img" aria-label="ארבעה ייצוגים של מונית: מילים, טבלה, גרף ונוסחה">'
        + '<rect x="6" y="10" width="80" height="88" rx="12" fill="#fff" stroke="#9dcac7" stroke-width="2"/><text x="46" y="38" text-anchor="middle" font-family="Heebo,sans-serif" font-size="12" fill="#123b3b">מילים</text><text x="46" y="62" text-anchor="middle" font-family="Heebo,sans-serif" font-size="11" fill="#123b3b">12 בכניסה</text><text x="46" y="80" text-anchor="middle" font-family="Heebo,sans-serif" font-size="11" fill="#123b3b">4 לק״מ</text>'
        + '<rect x="94" y="10" width="80" height="88" rx="12" fill="#fff" stroke="#9dcac7" stroke-width="2"/><text x="134" y="34" text-anchor="middle" font-family="Heebo,sans-serif" font-size="12" fill="#123b3b">טבלה</text><text x="134" y="56" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="13" fill="#123b3b">0 → 12</text><text x="134" y="74" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="13" fill="#123b3b">1 → 16</text><text x="134" y="92" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="13" fill="#123b3b">2 → 20</text>'
        + '<rect x="182" y="10" width="80" height="88" rx="12" fill="#fff" stroke="#9dcac7" stroke-width="2"/><text x="222" y="34" text-anchor="middle" font-family="Heebo,sans-serif" font-size="12" fill="#123b3b">גרף</text><path d="M196 86 L250 48" stroke="#008b87" stroke-width="3"/><circle cx="196" cy="86" r="4" fill="#f59e0b"/>'
        + '<rect x="270" y="10" width="84" height="88" rx="12" fill="#e0f2f1" stroke="#159b91" stroke-width="2"/><text x="312" y="38" text-anchor="middle" font-family="Heebo,sans-serif" font-size="12" fill="#123b3b">נוסחה</text><text x="312" y="68" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="14" fill="#123b3b">4x + 12</text></svg>',
      note: 'דוגמה פתורה: מונית עם 12 שקלים בכניסה ועוד 4 לכל ק״מ. הנוסחה ' + m('y = 4x + 12') + '. בטבלה ' + m('x = 0') + ' נותן ' + m('12') + ', ' + m('x = 1') + ' נותן ' + m('16') + ', ' + m('x = 2') + ' נותן ' + m('20') + '. הגרף ישר שחותך את ציר y ב־12 ועולה 4 לכל צעד ימינה. בכל סצנה תוכלו לפעול בכפתורים, במקלדת ובמקומות הרלוונטיים גם בגרירה.',
      cue: 'ארבעה ייצוגים, פונקציה אחת.', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'ממילים לטבלה ולנוסחה', sub: 'מנוי: 30 שקלים דמי הצטרפות ועוד 6 שקלים לכל חודש. מלאו טבלה ובחרו נוסחה.',
      tip: 'קצב השינוי הוא כמה הפלט גדל כשהקלט גדל ב־1. הערך ההתחלתי הוא הפלט ב־x = 0.',
      cue: 'מלאו שלוש שורות ובחרו נוסחה, בכפתורים או במקלדת.', cueDone: 'הטבלה והנוסחה מתאימות. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 170], alt: 'טבלה עם עמודות חודשים ומחיר לשלוש שורות, כאשר x שווה אפס, אחד ושתיים, והמחירים ניתנים לשינוי בכפתורים.', setup: wordsScene
    },
    {
      mode: 'quiz', tA: 'ממילים לנוסחה', sub: 'דמי כניסה 30 שקלים ועוד 6 שקלים לכל חודש. איזו נוסחה מתארת את המחיר ' + m('y') + ' אחרי ' + m('x') + ' חודשים?',
      tip: 'הערך ההתחלתי הוא מה שמשלמים בלי שום חודש. קצב השינוי הוא מה שמוסיפים בכל חודש.', btn: 'המשך ←',
      win: 'נכון: 6 לכל חודש הוא השיפוע ו־30 הוא הערך ההתחלתי.', wrongSay: 'הציבו x = 0 ובדקו אם מקבלים את דמי הכניסה.',
      hints: ['מה משלמים כש־x = 0?', 'מה מוסיפים בכל חודש נוסף?', 'הכלל הוא קצב כפול x ועוד ערך התחלתי.'],
      opts: opts([
        ['y = 30x + 6', 'החלפתם בין השיפוע לחיתוך. ב־x = 0 מקבלים 6, ולא 30.'],
        ['y = 6x + 30', 'נכון: ב־x = 0 הפלט 30, ובכל חודש עולים 6.'],
        ['y = 36x', 'חיברתם את שני המספרים. אין כאן קצב אחד, יש קצב 6 וערך התחלתי 30.'],
        ['y = 6x − 30', 'סימן החיתוך שגוי. דמי כניסה מוסיפים לתשלום ואינם מפחיתים.']
      ], 1)
    },
    {
      mode: 'scene', tA: 'מטבלה לנוסחה', sub: 'בטבלה: ' + m('x = 0') + ' נותן ' + m('5') + ', ' + m('x = 1') + ' נותן ' + m('8') + ', ' + m('x = 2') + ' נותן ' + m('11') + '. בנו את הנוסחה.',
      tip: 'בדקו את ההפרש בין שורות סמוכות. הוא קבוע, והוא השיפוע. הפלט ב־x = 0 הוא החיתוך.',
      cue: 'קבעו שיפוע וחיתוך בכפתורים או בחיצים עד שכל שורה מתאימה.', cueDone: 'כל שלוש השורות מתאימות. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 170], alt: 'טבלה נתונה של שלוש שורות לצד עמודה של הנוסחה שבניתם, עם סימן שוויון או שונות בכל שורה.', setup: tableToFormula
    },
    {
      mode: 'quiz', tA: 'מטבלה לנוסחה', sub: 'בטבלה ' + m('0 → 5') + ', ' + m('1 → 8') + ', ' + m('2 → 11') + '. איזו נוסחה מתאימה?',
      tip: 'חשבו הפרש בין שני פלטים סמוכים, ואז הסתכלו על השורה x = 0.', btn: 'המשך ←',
      win: 'נכון: ההפרש 3, והפלט ב־x = 0 הוא 5.', wrongSay: 'בדקו את הנוסחה בשורה x = 0 לפני הכול.',
      hints: ['חשבו 8 − 5.', 'הפלט ב־x = 0 הוא הערך ההתחלתי.', 'השיפוע הוא 3 והחיתוך הוא 5.'],
      opts: opts([
        ['y = 5x + 3', 'ב־x = 0 מקבלים 3, ובטבלה 5. החלפתם שיפוע וחיתוך.'],
        ['y = 3x + 5', 'נכון: ב־x = 0 מקבלים 5, ובכל שורה הפלט גדל ב־3.'],
        ['y = 3x + 8', 'הערך 8 נמצא בשורה x = 1, ואינו הערך ההתחלתי.'],
        ['y = 8x − 3', 'ב־x = 0 מקבלים −3, וההפרש בטבלה הוא 3 ולא 8.']
      ], 1)
    },
    {
      mode: 'scene', tA: 'מגרף לנוסחה ולטבלה', sub: 'הישר עובר דרך ' + m('(0, −2)') + ' ו־' + m('(2, 4)') + '. קראו נקודות והשלימו את הטבלה.',
      tip: 'שיפוע הוא שינוי הפלט חלקי שינוי הקלט בין שתי נקודות על הישר.',
      cue: 'הזיזו נקודה בגרירה, בכפתורים או בחיצים, ואז השלימו את הטבלה.', cueDone: 'קראתם את שתי הנקודות והטבלה נכונה. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 290], alt: 'גרף של ישר עולה העובר בנקודות אפס מינוס שתיים וגם שתיים ארבע, ועליו נקודה שאפשר להזיז בגרירה, בכפתורים ובחיצים.', setup: graphScene
    },
    {
      mode: 'quiz', tA: 'מגרף לנוסחה', sub: 'ישר עובר דרך ' + m('(0, −2)') + ' ו־' + m('(2, 4)') + '. מהי הנוסחה שלו?',
      tip: 'חשבו שיפוע: שינוי ב־y חלקי שינוי ב־x. החיתוך הוא ה־y של הנקודה עם x = 0.', btn: 'המשך ←',
      win: 'נכון: השיפוע 3 והחיתוך −2.', wrongSay: 'בדקו כיוון עלייה וגם את הסימן של הערך ב־x = 0.',
      hints: ['הנקודה (0, −2) נותנת את החיתוך.', 'השינוי ב־y הוא 4 − (−2) = 6.', '6 ÷ 2 = 3, לכן y = 3x − 2.'],
      opts: opts([
        ['y = 3x + 2', 'סימן החיתוך שגוי. הישר חותך את ציר y מתחת לאפס, ב־−2.'],
        ['y = 2x − 2', 'קראתם את x = 2 כשיפוע. השיפוע הוא שינוי y חלקי שינוי x, כלומר 6 ÷ 2 = 3.'],
        ['y = 3x − 2', 'נכון: ב־x = 0 מקבלים −2, ובכל צעד ימינה הפלט עולה 3.'],
        ['y = −2x + 3', 'החלפתם שיפוע וחיתוך והסימנים שגויים. הישר עולה, ולכן השיפוע חיובי.']
      ], 2)
    },
    {
      mode: 'scene', tA: 'האם שני ייצוגים מתאימים?', sub: 'האם ' + m('y = 2x + 3') + ' ו־' + m('y = x + 4') + ' מתארות אותה פונקציה? בדקו שורות.',
      tip: 'התאמה בשורה אחת אינה מספיקה. כדי להחליט בודקים לפחות שתי שורות.',
      cue: 'בדקו לפחות שתי שורות, בכפתורי השורות או בכפתור הבדיקה, ומצאו שורה שבה הן נבדלות.', cueDone: 'מצאתם שורה שבה הפלטים נבדלים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 170], alt: 'טבלה של שלוש שורות עם הפלטים של שתי נוסחאות. בכל שורה שנבדקה מופיע סימן שוויון או שונות.', setup: compareScene
    },
    {
      mode: 'quiz', tA: 'בדיקה בכמה שורות', sub: 'בטבלה ' + m('0 → 1') + ', ' + m('1 → 4') + ', ' + m('2 → 7') + '. כל נוסחה כאן מתאימה בשורה אחת. איזו מתאימה בכולן?',
      tip: 'בדקו כל נוסחה בשורה x = 0 ובשורה נוספת. נוסחה שנכשלת בשורה אחת נפסלת.', btn: 'לסיכום ←',
      win: 'נכון: רק y = 3x + 1 מתאימה בכל שלוש השורות.', wrongSay: 'בדקו גם שורה אחרת, לא רק את x = 1.',
      hints: ['בדקו את x = 0 בכל נוסחה.', 'נוסחה שלא נותנת 1 ב־x = 0 נפסלת.', 'הפרש הפלטים בטבלה הוא 3.'],
      opts: opts([
        ['y = 4x', 'מתאימה ב־x = 1 (4), אבל נכשלת ב־x = 0: מקבלים 0 במקום 1.'],
        ['y = 3x + 1', 'נכון: 1, 4 ו־7 בשלוש השורות.'],
        ['y = 2x + 2', 'מתאימה ב־x = 1 (4), אבל נכשלת ב־x = 0: מקבלים 2 במקום 1.'],
        ['y = x + 3', 'מתאימה ב־x = 1 (4), אבל נכשלת ב־x = 0: מקבלים 3 במקום 1.']
      ], 1)
    },
    {
      mode: 'finish', tA: 'ארבעה ייצוגים, פונקציה אחת', sub: 'עברתם בין מילים, טבלה, גרף ונוסחה, ובדקתם התאמה בכמה שורות.',
      tip: 'כל הכבוד! כשעוברים בין ייצוגים בודקים שורה ב־x = 0 ועוד שורה אחת לפחות.',
      cue: 'אפשר לנסות את בונוס החניון או לשחק שוב.', btn: 'שחקו שוב ↻',
      finalLead: 'השיפוע הוא שינוי הפלט כשהקלט גדל ב־1, והחיתוך הוא הפלט ב־x = 0:',
      formula: m('y = mx + b') + ' · מילים ↔ טבלה ↔ גרף ↔ נוסחה'
    }
  ];
  function bonusParking(box, ctx) {
    var done = false;
    function ax(v) { return 40 + v * 100; }
    function ay(v) { return 130 - v * 5; }
    var svg = '<svg viewBox="0 0 402 150" width="100%" role="img" aria-label="גרף מדרגות של חניון: עד שעה 8 שקלים, עד שעתיים 16 שקלים, עד שלוש שעות 24 שקלים. בשעה אחת הנקודה המלאה על 8 והחלולה על 16">'
      + '<path d="M36 130 H350 M40 134 V10" stroke="' + PAL.ink + '" stroke-width="2" fill="none"/>';
    [[0, 1, 8], [1, 2, 16], [2, 3, 24]].forEach(function (s) {
      svg += '<path d="M' + ax(s[0]) + ' ' + ay(s[2]) + ' H' + ax(s[1]) + '" stroke="' + PAL.main + '" stroke-width="4"/>'
        + '<circle cx="' + ax(s[1]) + '" cy="' + ay(s[2]) + '" r="5" fill="' + PAL.main + '"/>'
        + '<circle cx="' + ax(s[0]) + '" cy="' + ay(s[2]) + '" r="5" fill="#fff" stroke="' + PAL.main + '" stroke-width="2.5"/>'
        + T(ax(s[1]), 146, String(s[1]), 11) + T(32, ay(s[2]) + 4, String(s[2]), 10, PAL.ink, 'end');
    });
    svg += '</svg>';
    box.innerHTML = '<div class="bTitle">גרף מדרגות של חניון</div><div class="bSub">נקודה מלאה שייכת לגרף, נקודה חלולה אינה שייכת.</div>' + svg
      + '<div class="bSub">מה המחיר בדיוק בשעה אחת?</div><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap" dir="ltr">'
      + [[8, 'ay'], [12, 'ay'], [16, 'ay']].map(function (o) { return '<button type="button" data-p="' + o[0] + '" style="min-width:64px;min-height:44px">' + o[0] + '</button>'; }).join('')
      + '</div><div class="bOk" role="status" aria-live="polite" data-fb></div>';
    var fbk = box.querySelector('[data-fb]'), bs = box.querySelectorAll('[data-p]');
    var say = { 8: 'נכון: הנקודה המלאה ב־(1, 8) שייכת לגרף, ולכן בדיוק בשעה אחת משלמים 8.', 12: 'אין כאן ערך בינוני. הגרף קופץ מ־8 ל־16, ובדיוק בשעה אחת המחיר הוא ערך אחד.', 16: 'הנקודה ב־(1, 16) חלולה, ולכן אינה שייכת לגרף. בדיוק בשעה אחת המחיר 8.' };
    bs.forEach(function (b, i) {
      b.addEventListener('click', function () {
        var v = Number(b.getAttribute('data-p'));
        fbk.textContent = say[v]; ctx.sfx(v === 8 ? 'correct' : 'error');
        if (v === 8 && !done) { done = true; ctx.burst(10); }
      });
      b.addEventListener('keydown', function (ev) {
        var d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
        if (d) { ev.preventDefault(); bs[(i + d + 3) % 3].focus(); }
      });
    });
  }
  window.NoamGame.boot({
    slug: 'function-representations-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'ממילים לנוסחה', math: 'y = 6x + 30' },
      { step: 4, name: 'מטבלה לנוסחה', math: 'y = 3x + 5' },
      { step: 6, name: 'מגרף לנוסחה', math: 'y = 3x − 2' },
      { step: 8, name: 'בדיקה בכמה שורות', math: 'y = 3x + 1' }
    ],
    bonus: {
      label: 'בונוס: גרף מדרגות', closeLabel: 'סגירת הבונוס',
      hint: 'בדקו איזו נקודה שייכת לגרף בשעה אחת.', setup: bonusParking
    }
  });
}());
