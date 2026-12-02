/** קנה מידה: יחידות, כיוון המעבר, יחס תוכנית : מציאות, אורך ושטח. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var X0 = 36, X1 = 366, SR = 74;
  var BS = 'min-height:44px;min-width:44px;padding:6px 14px;border:2px solid ' + PAL.main + ';border-radius:12px;background:' + PAL.soft
    + ';color:' + PAL.dark + ';font:inherit;font-weight:700;cursor:pointer';
  var CSS = '<style>.sg button[aria-pressed=true]{background:' + PAL.main + '!important;color:#fff!important}'
    + '.sg button:focus-visible,.sg input:focus-visible{outline:3px solid ' + PAL.warm + ';outline-offset:2px}'
    + '.sg button:disabled,.sg input:disabled{opacity:.6;cursor:default}'
    + '.sg input{min-height:44px;width:96px;border:2px solid ' + PAL.line + ';border-radius:10px;text-align:center;font:inherit;font-size:18px;direction:ltr}</style>';
  var HELP = ' אפשר לגרור את הידית, ללחוץ על הכפתורים או להשתמש במקלדת: Tab, חיצים, Home, End, Enter ו־Space.';

  function R(v) { return Math.round(v * 10000) / 10000; }
  function eq(a, b, t) { return Math.abs(a - b) < (t || 0.05); }
  function b(t) { return '<bdi dir="ltr">' + t + '</bdi>'; }
  function T(x, y, s, size, fill, dir, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" text-anchor="middle" direction="' + (dir || 'rtl')
      + '" font-family="Heebo, Secular One, sans-serif" font-size="' + size + '" font-weight="700" fill="' + fill + '">' + s + '</text>';
  }
  function grp(g) {
    return '<div role="group" aria-label="' + g.l + '" style="margin-top:10px"><div style="font-weight:800;font-size:14px;margin-bottom:6px">' + g.l
      + '</div><div style="display:flex;flex-wrap:wrap;gap:8px">' + g.o.map(function (o) {
        return '<button type="button" style="' + BS + '" data-g="' + g.id + '" data-v="' + o[0] + '"' + (g.sets ? '' : ' aria-pressed="false"') + '>' + o[1] + '</button>';
      }).join('') + '</div></div>';
  }
  function numb(s) {
    return '<div role="group" aria-label="' + s.l + '" style="margin-top:10px"><div style="font-weight:800;font-size:14px;margin-bottom:6px">' + s.l
      + '</div><div dir="ltr" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">'
      + '<button type="button" style="' + BS + '" data-n="' + s.id + '" data-d="-1" aria-label="הקטן: ' + s.l + '">−</button>'
      + '<input type="number" inputmode="decimal" step="any" min="0" data-i="' + s.id + '" aria-label="' + s.l + ', שדה מספר">'
      + '<button type="button" style="' + BS + '" data-n="' + s.id + '" data-d="1" aria-label="הגדל: ' + s.l + '">+</button>'
      + '<span dir="rtl" style="font-weight:700">' + s.u + '</span></div></div>';
  }
  function slide(s) {
    var ty = s.b + 44, h = T(392, s.b + 16, s.l, 13, PAL.ink, 'rtl').replace('text-anchor="middle"', 'text-anchor="end"')
      + T(36, s.b + 16, '', 14, PAL.dark, 'ltr', 'vt_' + s.id).replace('text-anchor="middle"', 'text-anchor="start"')
      + '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + ty + '" y2="' + ty + '" stroke="' + PAL.line + '" stroke-width="6" stroke-linecap="round"/>';
    for (var t = s.min; t <= s.max + 1e-9; t += s.tk) {
      var x = X0 + (t - s.min) / (s.max - s.min) * (X1 - X0);
      h += '<line x1="' + x + '" x2="' + x + '" y1="' + (ty - 6) + '" y2="' + (ty + 6) + '" stroke="' + PAL.ink + '"/>';
    }
    return h + T(X0, s.b + 68, String(s.min), 12, PAL.ink, 'ltr') + T(X1, s.b + 68, String(s.max), 12, PAL.ink, 'ltr')
      + '<g id="h_' + s.id + '" tabindex="0" role="slider" aria-orientation="horizontal" aria-label="' + s.l + '" aria-valuemin="' + s.min + '" aria-valuemax="' + s.max
      + '"><rect class="hr" x="-28" y="-28" width="56" height="56" rx="14" fill="transparent"/><circle r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }

  /* סצנה כללית: קבוצות בחירה, שדות מספר עם ידית, ובדיקה מפורשת. */
  function mk(c) {
    return function (ctx) {
      var sel = {}, val = {}, locked = false, hs = {}, ins = {}, S = {}, G = {};
      var rows = c.s.filter(function (s) { return !s.nh; });
      c.s.forEach(function (s) { S[s.id] = s; });
      c.g.forEach(function (g) { G[g.id] = g; });
      var html = '<style>g[role=slider]{cursor:grab}g[role=slider]:focus{outline:none}g[role=slider]:focus-visible .hr{stroke:' + PAL.ink
        + ';stroke-width:3;fill:rgba(245,158,11,.25)}</style>' + c.d();
      rows.forEach(function (s, i) { s.b = c.th + SR * i; html += slide(s); });
      ctx.draw(html);
      var box = ctx.extra(CSS + '<div class="sg">' + c.g.map(grp).join('') + c.s.map(numb).join('') + '</div>');
      ctx.register('ctl', box);
      function upd() { ctx.caption(c.cap(sel, val, m)); }
      function setV(s, v, src) {
        if (locked || isNaN(v)) return;
        v = R(Math.max(0, v)); val[s.id] = v;
        if (!s.nh) {
          var q = Math.max(s.min, Math.min(s.max, v)), h = hs[s.id];
          h.setAttribute('transform', 'translate(' + (X0 + (q - s.min) / (s.max - s.min) * (X1 - X0)) + ' ' + (s.b + 44) + ')');
          h.setAttribute('aria-valuenow', q);
          h.setAttribute('aria-valuetext', v + ' ' + s.u);
          ctx.el('vt_' + s.id).textContent = v + ' ' + s.u;
        }
        if (src !== 'in') ins[s.id].value = v;
        upd();
      }
      box.querySelectorAll('[data-g]').forEach(function (bt) {
        bt.addEventListener('click', function () {
          if (locked) return;
          var id = bt.getAttribute('data-g'), v = bt.getAttribute('data-v');
          if (G[id].sets) setV(S[G[id].sets], Number(v));
          else {
            sel[id] = v;
            box.querySelectorAll('[data-g="' + id + '"]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === bt)); });
            upd();
          }
          ctx.sfx('tick');
        });
      });
      box.querySelectorAll('[data-i]').forEach(function (inp) {
        ins[inp.getAttribute('data-i')] = inp;
        inp.addEventListener('input', function () { setV(S[inp.getAttribute('data-i')], parseFloat(inp.value), 'in'); });
      });
      box.querySelectorAll('[data-n]').forEach(function (bt) {
        bt.addEventListener('click', function () {
          var s = S[bt.getAttribute('data-n')];
          setV(s, val[s.id] + Number(bt.getAttribute('data-d')) * s.st);
          ctx.sfx('tick');
        });
      });
      rows.forEach(function (s) {
        var h = ctx.el('h_' + s.id);
        hs[s.id] = h;
        h.addEventListener('keydown', function (e) {
          var d = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 })[e.key], v = val[s.id];
          if (e.key === 'Home') v = s.min; else if (e.key === 'End') v = s.max; else if (d) v += d * s.st; else return;
          e.preventDefault();
          setV(s, Math.max(s.min, Math.min(s.max, v)));
        });
        ctx.drag(h, {
          move: function (x) {
            if (locked) return;
            var v = s.min + Math.round((x - X0) / (X1 - X0) * (s.max - s.min) / s.st) * s.st;
            setV(s, Math.max(s.min, Math.min(s.max, v)));
          }
        });
      });
      c.s.forEach(function (s) { val[s.id] = s.v0; });
      c.s.forEach(function (s) { setV(s, s.v0, 'init'); });
      var chk = ctx.button('בדוק', function () {
        if (locked) return;
        var e = c.chk(sel, val);
        if (e) { ctx.sfx('error'); ctx.note(e); return; }
        locked = true;
        box.querySelectorAll('button,input').forEach(function (x) { x.disabled = true; });
        rows.forEach(function (s) { hs[s.id].setAttribute('tabindex', '-1'); hs[s.id].setAttribute('aria-disabled', 'true'); });
        chk.setAttribute('aria-disabled', 'true');
        ctx.note(c.win, 'good'); ctx.sfx('correct'); ctx.burst(14); ctx.solved();
      }, { id: 'chk', target: 'chk' });
      chk.style.minHeight = '44px'; chk.style.minWidth = '44px';
      upd(); ctx.note(c.hint);
    };
  }

  var tag = function (x, y, plan) {
    return '<rect x="' + (x - 59) + '" y="' + y + '" width="118" height="68" rx="10" fill="' + PAL.warmSoft + '" stroke="' + PAL.warm + '" stroke-width="2"/>'
      + T(x, y + 22, 'תוכנית : מציאות', 12, PAL.ink, 'rtl') + T(x, y + 52, plan, 24, PAL.ink, 'ltr');
  };
  var DIR = { id: 'dir', l: 'כיוון המעבר', o: [['pr', 'מתוכנית למציאות'], ['rp', 'ממציאות לתוכנית']] };

  var sceneA = mk({
    th: 130,
    d: function () {
      return '<rect x="50" y="26" width="190" height="84" rx="6" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="3"/>'
        + T(145, 74, 'סלון בתוכנית', 14, PAL.dark) + T(145, 18, '7 ס״מ', 16, PAL.ink) + tag(321, 34, '1 : 80');
    },
    g: [DIR, { id: 'op', l: 'הפעולה', o: [['m', b('× 80')], ['d', b('÷ 80')]] }],
    s: [{ id: 'a', l: 'אורך הצלע במציאות', u: 'מ׳', min: 0, max: 8, st: 0.1, tk: 1, v0: 0 }],
    cap: function (s, v, m) {
      return (s.op === 'm' ? m('7 × 80 = 560') + ' ס״מ · ' : s.op === 'd' ? m('7 ÷ 80 = 0.0875') + ' ס״מ · ' : '') + 'הצעה: ' + m(String(v.a)) + ' מ׳';
    },
    hint: 'בחר כיוון ופעולה, ואז קבע את האורך במטרים. ' + m('1 : 80') + ' אומר שס״מ בתוכנית הוא ' + m('80') + ' ס״מ במציאות.',
    chk: function (s, v) {
      if (s.dir !== 'pr') return 'בחר מעבר מתוכנית למציאות: ' + m('7') + ' ס״מ נמדדו בתוכנית, ומחפשים אורך במציאות.';
      if (!s.op) return 'בחר פעולה: כפל או חילוק ב־' + m('80') + '.';
      if (s.op === 'd') return 'חילקת ב־80: ' + m('7 ÷ 80 = 0.0875') + ' ס״מ. בתוכנית מוקטנת אורך המציאות צריך להיות גדול יותר.';
      if (eq(v.a, 560, 0.5)) return 'הכפל נכון, אבל התוצאה ' + m('560') + ' היא בס״מ. חלק ב־' + m('100') + ' כדי לקבל מטרים.';
      if (!eq(v.a, 5.6)) return 'ההצעה ' + m(String(v.a)) + ' מ׳ לא מתאימה. חשב ' + m('7 × 80') + ' בס״מ, ואז המר למטרים.';
      return null;
    },
    win: 'נכון: ' + m('7 × 80 = 560') + ' ס״מ; ' + m('560 ÷ 100 = 5.6') + ' מ׳. הכיוון, הפעולה והערך עם יחידה נבדקו.'
  });

  var sceneB = mk({
    th: 120,
    d: function () {
      return '<line x1="60" y1="62" x2="340" y2="62" stroke="' + PAL.main + '" stroke-width="8" stroke-linecap="round"/>'
        + T(200, 44, 'קיר במציאות: 4.8 מ׳', 16, PAL.ink) + T(200, 104, 'תוכנית : מציאות — 1 : 80', 14, PAL.dark);
    },
    g: [{ id: 'conv', l: 'המרת יחידה', o: [['1', 'המר ' + b('4.8') + ' מ׳ לס״מ']] }, DIR, { id: 'op', l: 'הפעולה', o: [['m', b('× 80')], ['d', b('÷ 80')]] }],
    s: [{ id: 'p', l: 'אורך הקטע בתוכנית', u: 'ס״מ', min: 0, max: 12, st: 0.5, tk: 1, v0: 0 }],
    cap: function (s, v, m) { return (s.conv ? m('4.8 × 100 = 480') + ' ס״מ · ' : '') + 'הצעה: ' + m(String(v.p)) + ' ס״מ'; },
    hint: 'קודם המר את הקיר לס״מ, ואז בחר כיוון ופעולה, וקבע את אורך הקטע בתוכנית.',
    chk: function (s, v) {
      if (!s.conv) return s.op === 'd' ? 'חילקת ' + m('4.8') + ' כאילו כבר נמדד בס״מ, וזה נותן ' + m('0.06') + '. קודם המר: ' + m('4.8 × 100 = 480') + ' ס״מ.' : 'קודם כתוב את שתי המידות באותן יחידות: המר את המטרים לס״מ.';
      if (s.dir !== 'rp') return 'הקיר נתון במציאות ומחפשים אורך בתוכנית, ולכן בוחרים מעבר ממציאות לתוכנית.';
      if (!s.op) return 'בחר פעולה: כפל או חילוק ב־' + m('80') + '.';
      if (s.op === 'm') return 'כפלת. התוכנית מוקטנת, ולכן קטע התוכנית צריך להיות קצר מהקיר.';
      if (!eq(v.p, 6, 0.25)) return 'ההצעה ' + m(String(v.p)) + ' ס״מ לא מתאימה. חשב ' + m('480 ÷ 80') + '.';
      return null;
    },
    win: 'נכון: ' + m('4.8 × 100 = 480') + ' ס״מ; ' + m('480 ÷ 80 = 6') + ' ס״מ בתוכנית.'
  });

  var sceneC = mk({
    th: 130,
    d: function () {
      return '<rect x="150" y="24" width="40" height="14" rx="4" fill="' + PAL.main + '"/>' + T(170, 18, 'תוכנית: 5 ס״מ', 14, PAL.ink)
        + '<rect x="60" y="62" width="280" height="14" rx="4" fill="' + PAL.warm + '"/>' + T(200, 56, 'מציאות: 6 מ׳', 14, PAL.ink)
        + T(200, 108, 'האיור אינו בקנה מידה', 13, PAL.dark);
    },
    g: [{ id: 'conv', l: 'איחוד יחידות', o: [['1', 'המר ' + b('6') + ' מ׳ לס״מ']] },
      { id: 'first', l: 'סדר היחס', o: [['p', 'תוכנית : מציאות'], ['r', 'מציאות : תוכנית']] },
      { id: 'sug', l: 'הצעות למכנה', sets: 'n', o: [['1.2', b('1.2')], ['12', b('12')], ['120', b('120')], ['600', b('600')]] }],
    s: [{ id: 'n', l: 'המכנה', u: '', nh: 1, st: 1, v0: 1 }],
    cap: function (s, v, m) {
      return (s.conv ? m('6 × 100 = 600') + ' ס״מ · ' : '') + 'היחס שלך: ' + (s.first === 'r' ? m(v.n + ' : 1') : m('1 : ' + v.n));
    },
    hint: 'אחד יחידות, בחר מה בצד הראשון, והזן את המכנה. התבקשת תוכנית : מציאות.',
    chk: function (s, v) {
      var n = v.n;
      if (!s.conv) return n === 1.2 ? 'ערבבת ס״מ ומטרים: ' + m('5 : 6') + ' בלי איחוד יחידות. קודם המר ' + m('6') + ' מ׳ לס״מ.' : 'קודם אחד יחידות: ' + m('6') + ' מ׳ הם ' + m('600') + ' ס״מ.';
      if (!s.first) return 'בחר את סדר היחס: מה בצד הראשון.';
      if (s.first === 'r' && eq(n, 120, 0.001)) return 'החלפת סדר: ' + m('120 : 1') + ' הוא מציאות : תוכנית. כאן המציאות גדולה מהתוכנית, ומבקשים תוכנית : מציאות.';
      if (eq(n, 1.2, 0.001)) return 'ערבבת ס״מ ומטרים לפני צמצום. אחרי איחוד: ' + m('5 : 600') + '.';
      if (n === 600) return m('600') + ' ס״מ מתאימים לכל ' + m('5') + ' ס״מ בתוכנית, לא לס״מ אחד. חלק את שני האיברים ב־' + m('5') + '.';
      if (s.first === 'r') return 'בחרת סדר מציאות : תוכנית, אבל התבקשת תוכנית : מציאות.';
      if (!eq(n, 120, 0.001)) return 'צמצם ' + m('5 : 600') + ' כך שהאיבר של התוכנית יהיה ' + m('1') + ': חלק את שני האיברים ב־' + m('5') + '.';
      return null;
    },
    win: 'נכון: ' + m('5 : 600 = 1 : 120') + ' אחרי חילוק שני האיברים ב־' + m('5') + '.'
  });

  var sceneD = mk({
    th: 130,
    d: function () {
      return '<rect x="40" y="26" width="200" height="70" rx="8" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="3"/>'
        + '<ellipse cx="140" cy="62" rx="45" ry="16" fill="' + PAL.warm + '"/>' + T(140, 18, 'תמונה: חרק של 9 ס״מ', 14, PAL.ink)
        + T(140, 118, 'הצילום מוגדל', 13, PAL.dark) + tag(321, 28, '30 : 1');
    },
    g: [{ id: 'dir', l: 'מה גדול יותר', o: [['big', 'התמונה גדולה מהמציאות'], ['small', 'התמונה קטנה מהמציאות']] },
      { id: 'op', l: 'הפעולה', o: [['d', b('÷ 30')], ['m', b('× 30')]] }],
    s: [{ id: 'r', l: 'אורך החרק במציאות', u: 'ס״מ', min: 0, max: 10, st: 0.1, tk: 1, v0: 0 }],
    cap: function (s, v, m) { return 'הצעה: ' + m(String(v.r)) + ' ס״מ'; },
    hint: m('30 : 1') + ' הוא תוכנית : מציאות. בחר מי גדול יותר, ואז פעולה וערך.',
    chk: function (s, v) {
      if (s.dir !== 'big') return 'בסדר תוכנית : מציאות, ' + m('30 : 1') + ' אומר ש־' + m('30') + ' ס״מ בתמונה מייצגים ס״מ אחד במציאות. התמונה גדולה מהמציאות.';
      if (!s.op) return 'בחר פעולה: כפל או חילוק ב־' + m('30') + '.';
      if (s.op === 'm' || eq(v.r, 270, 1)) return m('30 : 1') + ' מתאר הגדלה בתמונה, ולכן במעבר למציאות מחלקים. הכפל נותן ' + m('270') + ' ס״מ, גדול מהחרק האמיתי.';
      if (!eq(v.r, 0.3)) return 'ההצעה ' + m(String(v.r)) + ' ס״מ לא מתאימה. חשב ' + m('9 ÷ 30') + '.';
      return null;
    },
    win: 'נכון: ' + m('9 ÷ 30 = 0.3') + ' ס״מ במציאות. הגדלה היא לא תוכנית מוקטנת.'
  });

  var sceneE = mk({
    th: 150,
    d: function () {
      return '<rect x="60" y="34" width="90" height="60" rx="4" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="3"/>'
        + T(105, 26, '3 ס״מ', 14, PAL.ink) + T(40, 68, '2 ס״מ', 14, PAL.ink
) + T(105, 116, 'חדר בתוכנית', 13, PAL.dark) + tag(321, 40, '1 : 50');
    },
    g: [{ id: 'f', l: 'גורם הגדלת השטח', o: [['50', b('50')], ['100', b('100')], ['2500', b('2500')], ['10000', b('10000')]] },
      { id: 'c', l: 'המרה מסמ״ר למ״ר', o: [['100', b('÷ 100')], ['10000', b('÷ 10000')]] }],
    s: [{ id: 'l', l: 'הצלע של 2 ס״מ במציאות', u: 'מ׳', min: 0, max: 4, st: 0.1, tk: 1, v0: 0 },
      { id: 'w', l: 'הצלע של 3 ס״מ במציאות', u: 'מ׳', min: 0, max: 4, st: 0.1, tk: 1, v0: 0 }],
    cap: function (s, v, m) { return 'המלבן שהצעת: ' + m(v.l + ' × ' + v.w) + ' מ׳'; },
    hint: 'קבע את שתי הצלעות במטרים, בחר את גורם השטח ואת ההמרה לפי יחידות השטח.',
    chk: function (s, v) {
      if (!eq(v.l, 1) || !eq(v.w, 1.5)) return 'שתי הצלעות מוכפלות ב־' + m('50') + ': ' + m('2 × 50 = 100') + ' ס״מ הם ' + m('1') + ' מ׳, ו־' + m('3 × 50 = 150') + ' ס״מ הם ' + m('1.5') + ' מ׳.';
      if (!s.f) return 'בחר את גורם הגדלת השטח.';
      if (s.f === '50') return 'כפלת רק ממד אחד ב־' + m('50') + ': ' + m('6 × 50 = 300') + ' סמ״ר. גם האורך וגם הרוחב גדלים פי ' + m('50') + '.';
      if (s.f === '100') return m('100') + ' הוא גורם ההמרה בין מטר לס״מ באורך, לא גורם ההגדלה של שטח. כל ממד גדל פי ' + m('50') + ': ' + m('50 × 50 = 2500') + '.';
      if (s.f === '10000') return m('10000') + ' הוא יחס יחידות השטח, לא גורם ההגדלה. גורם ההגדלה הוא ' + m('50 × 50 = 2500') + '.';
      if (!s.c) return 'בחר את ההמרה מסמ״ר למ״ר.';
      if (s.c === '100') return 'המרת סמ״ר למ״ר בחילוק ב־' + m('100') + ' נותנת ' + m('150') + ' מ״ר, שטח גדול מדי לחדר. ביחידות שטח מחלקים ב־' + m('10000') + '.';
      return null;
    },
    win: 'נכון: ' + m('1 × 1.5 = 1.5') + ' מ״ר. מסלול יחידות: שטח בתוכנית ' + m('6') + ' סמ״ר; ' + m('6 × 2500 = 15000') + ' סמ״ר; ' + m('15000 ÷ 10000 = 1.5') + ' מ״ר.'
  });

  function ok(t, c, f) { return { t: t, c: c, f: f }; }
  var steps = [
    {
      mode: 'intro', tA: 'החדר צריך להיכנס לדף', sub: 'קנה מידה הוא יחס בין תוכנית למציאות.',
      tip: 'שלום, אני אליהו. קודם מאחדים יחידות, ורק אחר כך בוחרים כיוון.', emoji: '🗺️', eq: m('1 : 60'),
      note: 'תוכנית : מציאות. ביחס ' + m('1 : 60') + ', סנטימטר אחד בתוכנית מייצג ' + m('60') + ' ס״מ במציאות.' + HELP,
      cue: 'מוכן לעבוד עם קנה מידה?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מתוכנית למציאות', sub: 'צלע הסלון בתוכנית היא ' + m('7') + ' ס״מ, בקנה מידה ' + m('1 : 80') + '. מצא את אורכה במטרים.' + HELP,
      tip: 'בתוכנית מוקטנת אורך המציאות גדול יותר. חשב בס״מ והמר למטרים.',
      aspect: [402, 204], alt: 'צלע סלון של 7 ס״מ בתוכנית, קנה מידה 1 : 80, וסרגל להצעת אורך במטרים בין 0 ל־8',
      cue: 'בחר כיוון ופעולה, קבע ערך ולחץ על בדוק', cueDone: 'הסלון מדויק. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'ctl', text: 'בחר כיוון ופעולה, והזז את הידית או הקלד ערך.' }, setup: sceneA
    },
    {
      mode: 'quiz', tA: 'אורך אמיתי', sub: 'בתוכנית ' + m('1 : 50') + ' אורך חדר הוא ' + m('8') + ' ס״מ. מה אורכו במציאות במטרים?',
      tip: 'זהה את כיוון המעבר, חשב בס״מ והמר בסוף.', btn: 'המשך ←',
      win: 'בדיוק. כפל לפי קנה המידה, ואז המרה למטרים.', wrongSay: 'בדוק את הכיוון ואת ההמרה לפי יחידות.',
      opts: [
        ok(m('4') + ' מ׳', 1, m('8 × 50 = 400') + ' ס״מ; ' + m('400 ÷ 100 = 4') + ' מ׳.'),
        ok(m('400') + ' מ׳', 0, 'מצאת ' + m('400') + ' ס״מ אבל קראת להם מטרים. צריך להמיר.'),
        ok(m('0.0016') + ' מ׳', 0, 'חילקת ב־' + m('50') + ' במקום לכפול. התוכנית מוקטנת, ולכן המציאות גדולה יותר.'),
        ok(m('0.4') + ' מ׳', 0, m('400') + ' ס״מ הם ' + m('4') + ' מ׳ ולא ' + m('0.4') + '. מטר הוא ' + m('100') + ' ס״מ.')
      ],
      hints: ['זהה את כיוון המעבר: מתוכנית למציאות.', 'חשב תחילה בס״מ.', 'המר למטרים בסוף: מחלקים ב־' + m('100') + '.']
    },
    {
      mode: 'scene', tA: 'ממציאות לתוכנית', sub: 'קיר באורך ' + m('4.8') + ' מ׳ מופיע בתוכנית ' + m('1 : 80') + '. מצא את קטע התוכנית בס״מ.' + HELP,
      tip: 'המר קודם את המטרים לס״מ, ואז חלק ב־80.',
      aspect: [402, 194], alt: 'קיר של 4.8 מ׳ וסרגל להצעת אורך בתוכנית בין 0 ל־12 ס״מ בצעדי חצי',
      cue: 'המר, בחר כיוון ופעולה, קבע ערך ולחץ על בדוק', cueDone: 'הקיר בתוכנית. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'ctl', text: 'קודם כפתור ההמרה לס״מ, ואז כיוון ופעולה.' }, setup: sceneB
    },
    {
      mode: 'quiz', tA: 'אורך בתוכנית', sub: 'קיר באורך ' + m('4.8') + ' מ׳ מופיע בתוכנית ' + m('1 : 80') + '. מה אורכו בתוכנית בס״מ?',
      tip: 'כתוב שתי מידות באותן יחידות, ובמעבר לתוכנית מוקטנת מחלקים.', btn: 'המשך ←',
      win: 'נכון. המרה לס״מ ואז חילוק ב־80.', wrongSay: 'בדוק יחידות ואת כיוון הפעולה.',
      opts: [
        ok(m('6') + ' ס״מ', 1, m('4.8') + ' מ׳ = ' + m('480') + ' ס״מ; ' + m('480 ÷ 80 = 6') + ' ס״מ.'),
        ok(m('0.06') + ' ס״מ', 0, 'חילקת את המספר במטרים בלי להמיר לס״מ.'),
        ok(m('38400') + ' ס״מ', 0, m('480 × 80') + ' הוא כפל בכיוון הלא נכון. בתוכנית מוקטנת הקטע קצר מהקיר.'),
        ok(m('60') + ' ס״מ', 0, 'טעות בגורם עשר. בדיקה: ' + m('60 × 80 = 4800') + ' ס״מ ולא ' + m('480') + '.')
      ],
      hints: ['כתוב שתי מידות באותן יחידות.', 'במעבר אל תוכנית מוקטנת מחלקים.', m('4.8') + ' מ׳ הם ' + m('480') + ' ס״מ.']
    },
    {
      mode: 'scene', tA: 'מוצאים יחס', sub: 'גדר: ' + m('5') + ' ס״מ בתוכנית ו־' + m('6') + ' מ׳ במציאות. מצא את קנה המידה.' + HELP,
      tip: 'קודם אחד יחידות, ואז כתוב את היחס בסדר תוכנית : מציאות.',
      aspect: [402, 130], alt: 'פס של 5 ס״מ בתוכנית ופס של 6 מ׳ במציאות; האיור אינו בקנה מידה',
      cue: 'אחד יחידות, בחר סדר ומכנה ולחץ על בדוק', cueDone: 'היחס נכון. עוד שער קצר ←', btn: 'המשך ←',
      nudge: { target: 'ctl', text: 'המר את המטרים לס״מ לפני שמצמצמים.' }, setup: sceneC
    },
    {
      mode: 'scene', tA: 'הגדלה ולא תוכנית', sub: 'צילום מוגדל ביחס ' + m('30 : 1') + ': חרק של ' + m('9') + ' ס״מ בתמונה. מצא את אורכו במציאות.' + HELP,
      tip: m('30 : 1') + ' אומר שהתמונה גדולה מהמציאות, ולכן מחלקים.' ,
      aspect: [402, 204], alt: 'צילום מוגדל של חרק באורך 9 ס״מ בתמונה, יחס 30 : 1, וסרגל להצעת אורך במציאות',
      cue: 'בחר כיוון ופעולה, קבע ערך ולחץ על בדוק', cueDone: 'ההגדלה הובנה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'ctl', text: 'שאל: מה גדול יותר, התמונה או המציאות?' }, setup: sceneD
    },
    {
      mode: 'quiz', tA: 'מציאת קנה מידה', sub: m('5') + ' ס״מ בתוכנית מייצגים ' + m('6') + ' מ׳ במציאות. מה קנה המידה בסדר תוכנית : מציאות?',
      tip: 'אחד יחידות ואז חלק את שני האיברים באורך בתוכנית.', btn: 'המשך ←',
      win: 'מצוין. יחס אחרי איחוד יחידות ובסדר הנכון.', wrongSay: 'בדוק יחידות, סדר ומה נשאר לס״מ אחד.',
      opts: [
        ok(m('1 : 120'), 1, m('6') + ' מ׳ = ' + m('600') + ' ס״מ; ' + m('5 : 600') + ' מצטמצם ב־' + m('5') + ' ל־' + m('1 : 120') + '.'),
        ok(m('1 : 1.2'), 0, 'צמצמת ' + m('5 : 6') + ' בלי לאחד יחידות.'),
        ok(m('120 : 1'), 0, 'זה סדר הפוך, מציאות : תוכנית. התבקשת תוכנית : מציאות.'),
        ok(m('1 : 600'), 0, m('600') + ' ס״מ מתאימים לכל ' + m('5') + ' ס״מ בתוכנית, לא לס״מ אחד. חלק ב־' + m('5') + '.')
      ],
      hints: ['אחד יחידות.', 'כתוב את היחס בסדר הנתון: תוכנית : מציאות.', 'חלק את שני האיברים באורך בתוכנית.']
    },
    {
      mode: 'scene', tA: 'שני ממדים', sub: 'חדר ' + m('2') + ' ס״מ על ' + m('3') + ' ס״מ בתוכנית ' + m('1 : 50') + '. מצא צלעות ושטח במציאות.' + HELP,
      tip: 'גם האורך וגם הרוחב גדלים פי 50, ולכן השטח גדל פי 2500.',
      aspect: [402, 298], alt: 'מלבן 2 על 3 ס״מ בתוכנית 1 : 50 ושני סרגלים להצעת אורך ורוחב במטרים בין 0 ל־4',
      cue: 'קבע צלעות, גורם שטח והמרה ולחץ על בדוק', cueDone: 'השטח נכון. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'ctl', text: 'קבע כל צלע בנפרד, ואז בחר את גורם השטח.' }, setup: sceneE
    },
    {
      mode: 'quiz', tA: 'שטח אמיתי', sub: 'בתוכנית ' + m('1 : 50') + ' חדר מלבני במידות ' + m('2') + ' ס״מ על ' + m('3') + ' ס״מ. מה שטחו במציאות במ״ר?',
      tip: 'אפשר לחשב כל צלע במטרים. בשטח ההמרה אחרת מבאורך.', btn: 'לסיכום ←',
      win: 'נכון. שטח הוא מכפלת שני ממדים.', wrongSay: 'בדוק כמה ממדים הוגדלו ובאיזו יחידה השטח.',
      opts: [
        ok(m('1.5') + ' מ״ר', 1, 'המידות ' + m('1') + ' מ׳ ו־' + m('1.5') + ' מ׳. לחלופין ' + m('6 × 2500 = 15000') + ' סמ״ר, שהם ' + m('1.5') + ' מ״ר.'),
        ok(m('0.03') + ' מ״ר', 0, m('6 × 50 = 300') + ' סמ״ר. שכחת להגדיל את הממד השני.'),
        ok(m('150') + ' מ״ר', 0, 'חילקת ' + m('15000') + ' ב־' + m('100') + '. בשטח ההמרה היא ב־' + m('10000') + '.'),
        ok(m('15000') + ' מ״ר', 0, 'המספר ' + m('15000') + ' הוא בסמ״ר ולא במ״ר. עוד לא בוצעה המרת יחידה.')
      ],
      hints: ['חשב כל צלע במטרים תחילה.', 'שטח הוא מכפלת שני ממדים.', 'לא משתמשים בהמרת אורך להמרת שטח.']
    },
    {
      mode: 'finish', tA: 'סיימת את קנה המידה', sub: 'תוכנית : מציאות, תמיד באותן יחידות.',
      tip: 'כל הכבוד. זכור: ' + m('30 : 1') + ' הוא צילום מוגדל ולא תוכנית מוקטנת.', cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'מה לוקחים איתנו:',
      formula: m('1 : n') + ' — מתוכנית למציאות כופלים ב־' + m('n') + ', ובחזרה מחלקים. בשטח: ' + m('n × n') + '. וגם: ' + m('30 : 1') + ' הוא הגדלה.'
    }
  ];

  window.NoamGame.boot({
    slug: 'scale-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'תוכנית למציאות', math: '8 × 50 = 400' },
      { step: 4, name: 'מציאות לתוכנית', math: '480 ÷ 80 = 6' },
      { step: 7, name: 'יחס אחרי איחוד יחידות', math: '5 : 600 = 1 : 120' },
      { step: 9, name: 'שטח בשני ממדים', math: '6 × 2500 = 15000' }
    ],
    bonus: {
      label: 'מכונת התוכניות', closeLabel: 'סגור את המכונה', hint: 'בחר סוג בעיה, פתור והזן ערך.',
      setup: function (box, ctx) {
        var kinds = [['re', 'אורך במציאות'], ['pl', 'אורך בתוכנית'], ['ra', 'מציאת יחס'], ['ar', 'שטח'], ['mg', 'הגדלה']];
        var G = {
          re: [[8, 50], [6, 100], [4, 250], [3, 25000]], pl: [[4.8, 80], [6, 200], [9, 300], [2.4, 60]],
          ra: [[5, 6], [4, 8], [2, 10], [3, 9]], ar: [[2, 3, 50], [4, 5, 100], [2, 2, 200], [3, 4, 50]],
          mg: [[9, 30], [12, 40], [8, 20], [5, 50]]
        };
        var kind = 're', cur = null;
        var BB = BS + ';margin:4px';
        box.innerHTML = CSS + '<div class="sg"><div class="bTitle">מכונת התוכניות</div><div role="group" aria-label="סוג הבעיה">'
          + kinds.map(function (k) { return '<button type="button" style="' + BB + '" data-k="' + k[0] + '" aria-pressed="false">' + k[1] + '</button>'; }).join('')
          + '</div><div data-q style="margin:10px 0;font-weight:700;line-height:1.6"></div>'
          + '<div dir="ltr" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input type="number" step="any" data-a aria-label="התשובה, שדה מספר"><span dir="rtl" data-u style="font-weight:700"></span></div>'
          + '<div role="status" aria-live="polite" data-r style="margin:8px 0;line-height:1.6"></div>'
          + '<button type="button" style="' + BB + '" data-c>בדוק</button><button type="button" style="' + BB + '" data-new>תרגיל חדש ↻</button></div>';
        function gen() {
          var a = G[kind][Math.floor(Math.random() * 4)], x = a[0], y = a[1], q, ans, u, sol, p;
          if (kind === 're') {
            p = y > 1000; ans = R(p ? x * y / 100000 : x * y / 100); u = p ? 'ק״מ' : 'מ׳';
            q = 'בתוכנית ' + b(x) + ' ס״מ וקנה המידה ' + b('1 : ' + y) + '. מה האורך במציאות?';
            sol = b(x + ' × ' + y + ' = ' + R(x * y)) + ' ס״מ, ואחר כך המרה: ' + b(ans) + ' ' + u + '.';
          } else if (kind === 'pl') {
            ans = R(x * 100 / y); u = 'ס״מ';
            q = 'במציאות ' + b(x) + ' מ׳ וקנה המידה ' + b('1 : ' + y) + '. מה האורך בתוכנית?';
            sol = b(x) + ' מ׳ = ' + b(R(x * 100)) + ' ס״מ; ' + b(R(x * 100) + ' ÷ ' + y + ' = ' + ans) + ' ס״מ.';
          } else if (kind === 'ra') {
            ans = R(y * 100 / x); u = 'המכנה n ביחס 1 : n';
            q = b(x) + ' ס״מ בתוכנית מייצגים ' + b(y) + ' מ׳ במציאות. מהו n?';
            sol = b(y) + ' מ׳ = ' + b(y * 100) + ' ס״מ; ' + b(x + ' : ' + y * 100 + ' = 1 : ' + ans) + '.';
          } else if (kind === 'ar') {
            var s2 = a[2]; ans = R(x * y * s2 * s2 / 10000); u = 'מ״ר';
            q = 'בתוכנית מלבן ' + b(x + ' × ' + y) + ' ס״מ, קנה מידה ' + b('1 : ' + s2) + '. מה שטחו במציאות?';
            sol = b(x * y) + ' סמ״ר; ' + b(x * y + ' × ' + s2 * s2 + ' = ' + R(x * y * s2 * s2)) + ' סמ״ר; ' + b('÷ 10000 = ' + ans) + ' מ״ר.';
          } else {
            ans = R(x / y); u = 'ס״מ';
            q = 'בצילום מוגדל ' + b(y + ' : 1') + ' אורך החרק בתמונה ' + b(x) + ' ס״מ. מה אורכו במציאות?';
            sol = b(x + ' ÷ ' + y + ' = ' + ans) + ' ס״מ.';
          }
          cur = { ans: ans, sol: sol };
          box.querySelector('[data-q]').innerHTML = q;
          box.querySelector('[data-u]').textContent = u;
          box.querySelector('[data-a]').value = '';
          box.querySelector('[data-r]').textContent = '';
        }
        var tips = { re: 'כופלים בקנה המידה ואז ממירים יחידה.', pl: 'ממירים לס״מ ואז מחלקים.', ra: 'מאחדים יחידות ומחלקים באורך התוכנית.', ar: 'מכפילים בריבוע קנה המידה וממירים ב־10000.', mg: 'בהגדלה מחלקים.' };
        box.querySelectorAll('[data-k]').forEach(function (bt) {
          bt.addEventListener('click', function () {
            kind = bt.getAttribute('data-k'); ctx.sfx('tick');
            box.querySelectorAll('[data-k]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === bt)); });
            gen();
          });
        });
        box.querySelector('[data-k="re"]').setAttribute('aria-pressed', 'true');
        box.querySelector('[data-new]').addEventListener('click', function () { ctx.sfx('click'); gen(); });
        box.querySelector('[data-c]').addEventListener('click', function () {
          var v = parseFloat(box.querySelector('[data-a]').value), r = box.querySelector('[data-r]');
          if (isNaN(v)) { r.textContent = 'הקלד מספר ואז בדוק.'; return; }
          if (Math.abs(v - cur.ans) < 0.00005) { r.innerHTML = 'נכון! ' + cur.sol; ctx.sfx('correct'); return; }
          ctx.sfx('error');
          r.textContent = (Math.abs(R(v * 100) - cur.ans) < 0.00005 || Math.abs(R(v / 100) - cur.ans) < 0.00005) ? 'בדוק את המרת היחידה: מטר הוא 100 ס״מ.' : 'לא מדויק. ' + tips[kind];
        });
        gen();
      }
    }
  });
}());
