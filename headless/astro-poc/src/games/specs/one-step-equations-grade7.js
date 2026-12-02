/**
 * משוואות חד־שלביות, כיתה ז׳ — an engine game.
 * Inverse operation on both sides, substitution check, and the zero case.
 * Every scene works three ways: drag a card, on-screen buttons, keyboard.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var P = window.NoamGame.palette;
  var INK = P.ink, MAIN = P.main, SOFT = P.soft, LINE = P.line;
  var WARM = '#f59e0b', WS = '#fdf0d8', MN = '−';

  function T(x, y, s, t, f) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + s + '" font-weight="700" font-family="Secular One, sans-serif"'
      + ' text-anchor="middle" fill="' + (f || INK) + '">' + t + '</text>';
  }
  /** Bags of x (n) and unit weights (w), wrapped in rows, centred on a pan. */
  function flow(n, w, cx, py) {
    var it = [], i, rows = [], cur = [], cw = 0, out = '';
    if (!n && !w) return T(cx, py - 12, 22, '0');
    for (i = 0; i < n; i++) it.push(24);
    for (i = 0; i < w; i++) it.push(14);
    it.forEach(function (s) {
      if (cw + s > 112 && cur.length) { rows.push([cur, cw - 2]); cur = []; cw = 0; }
      cur.push(s);
      cw += s + 2;
    });
    rows.push([cur, cw - 2]);
    rows.forEach(function (r, k) {
      var x = cx - r[1] / 2, yb = py - 2 - k * 22;
      r[0].forEach(function (s) {
        if (s === 24) {
          out += '<rect x="' + x + '" y="' + (yb - 20) + '" width="24" height="20" rx="7" fill="' + WS + '" stroke="' + WARM
            + '" stroke-width="1.6"/>' + T(x + 12, yb - 5, 14, 'x');
        } else out += '<rect x="' + x + '" y="' + (yb - 14) + '" width="14" height="14" rx="3" fill="' + MAIN + '"/>';
        x += s + 2;
      });
    });
    return out;
  }
  /** The scale. a: degrees, positive means the left pan is lower. L, R: {b, w} or a text. */
  function bal(a, L, R) {
    var r = a * Math.PI / 180, dx = 100 * Math.cos(r), dy = 100 * Math.sin(r);
    var lx = 201 - dx, ly = 44 + dy, rx = 201 + dx, ry = 44 - dy;
    var out = '<rect x="161" y="134" width="80" height="6" rx="3" fill="' + INK + '"/><rect x="196" y="44" width="10" height="92" rx="3" fill="' + INK + '"/>'
      + '<line x1="' + lx + '" y1="' + ly + '" x2="' + rx + '" y2="' + ry + '" stroke="' + INK + '" stroke-width="8" stroke-linecap="round"/>';
    [[lx, ly, L], [rx, ry, R]].forEach(function (p) {
      var py = p[1] + 60;
      out += '<path d="M' + p[0] + ' ' + p[1] + ' L' + (p[0] - 52) + ' ' + py + ' M' + p[0] + ' ' + p[1] + ' L' + (p[0] + 52) + ' ' + py
        + '" stroke="' + LINE + '" stroke-width="2" fill="none"/><rect x="' + (p[0] - 56) + '" y="' + py + '" width="112" height="7" rx="3" fill="' + MAIN + '"/>'
        + (typeof p[2] === 'string' ? T(p[0], py - 10, 24, p[2]) : flow(p[2].b, p[2].w, p[0], py));
    });
    return out + '<circle cx="201" cy="44" r="9" fill="' + WARM + '" stroke="' + INK + '" stroke-width="2"/>';
  }
  /** A card the pupil can drag, focus and press. */
  function mk(id, t, cx, cy, w, h, al) {
    return '<g id="' + id + '" tabindex="0" role="button" aria-label="' + al + '" transform="translate(' + cx + ' ' + cy
      + ')" style="cursor:grab;outline:none"><rect x="' + (-w / 2) + '" y="' + (-h / 2) + '" width="' + w + '" height="' + h
      + '" rx="12" fill="#fff" stroke="' + MAIN + '" stroke-width="3"/>' + T(0, 7, 20, t) + '</g>';
  }
  /** Drag, Enter/Space and arrows on one card. drop(x, y) and key('go' | -1 | 1) do the work. */
  function wire(ctx, id, hx, hy, drop, key) {
    var g = ctx.el(id), cur = [hx, hy], rc = g.firstChild;
    function put(x, y) { cur = [x, y]; g.setAttribute('transform', 'translate(' + x + ' ' + y + ')'); }
    ctx.drag(g, {
      start: put, move: put,
      end: function () { var p = cur; put(hx, hy); drop(p[0], p[1]); }
    });
    g.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'Enter' || k === ' ') key('go');
      else if (k === 'ArrowLeft' || k === 'ArrowDown') key(-1);
      else if (k === 'ArrowRight' || k === 'ArrowUp') key(1);
      else return;
      e.preventDefault();
    });
    g.addEventListener('focus', function () { rc.setAttribute('stroke', WARM); rc.setAttribute('stroke-width', '7'); });
    g.addEventListener('blur', function () { rc.setAttribute('stroke', MAIN); rc.setAttribute('stroke-width', '3'); });
    return g;
  }
  function btn(ctx, t, fn, al) {
    var b = ctx.button(t, fn);
    b.style.minHeight = '44px';
    b.style.minWidth = '44px';
    if (al) b.setAttribute('aria-label', al);
    return b;
  }
  function paintBal(ctx, a, L, R) {
    var g = ctx.el('bal');
    if (g) g.innerHTML = bal(a, L, R);
  }

  /* ---------- scene 1: the same on both pans (x + 7 = 12) ---------- */
  function scBoth(ctx) {
    var ph = 0, tried = false, busy = false, zone = 1, L = { b: 1, w: 7 }, R = { b: 0, w: 12 };
    var names = ['כף שמאל', 'שתי הכפות', 'כף ימין'], bA, bB, bC, bD;
    var html = '<g id="bal"></g>';
    [0, 1, 2].forEach(function (i) {
      html += '<rect id="z' + i + '" x="' + (12 + i * 129) + '" y="150" width="120" height="58" rx="10" fill="' + SOFT + '" stroke="' + LINE
        + '" stroke-width="2"/>' + T(72 + i * 129, 185, 16, names[i]);
    });
    ctx.draw(html + mk('k', MN + '7', 201, 240, 84, 46, 'כרטיס פעולה, חיסור 7'));
    function hl() {
      [0, 1, 2].forEach(function (i) {
        var e = ctx.el('z' + i);
        e.setAttribute('stroke', i === zone ? WARM : LINE);
        e.setAttribute('stroke-width', i === zone ? '5' : '2');
      });
    }
    function tilt(a, l, r) {
      return ctx.tween(650, function (t) { paintBal(ctx, window.NoamGame.ez(t) * a, l, r); });
    }
    function one(z) {
      var l = z === 0 ? { b: 1, w: 0 } : L, r = z === 0 ? R : { b: 0, w: 5 }, a = z === 0 ? -10 : 10;
      busy = true;
      ctx.busy(true);
      tilt(a, l, r).then(function () {
        ctx.sfx('error');
        ctx.note(z === 0
          ? 'הורדת ' + m('7') + ' רק מהצד השמאלי, אז השוויון נשבר: ' + m('x = 12') + ' כבר לא נכון. מה שעושים לאגף אחד, עושים גם לשני: ' + m('12 ' + MN + ' 7 = 5') + ', ולכן ' + m('x = 5') + '.'
          : 'הורדת ' + m('7') + ' רק מהצד הימני. עכשיו ' + m('x + 7') + ' מול ' + m('5') + ', והמאזניים נטו. מה שעושים לאגף אחד, עושים גם לשני.');
        tried = true;
        return ctx.wait(1700);
      }).then(function () {
        return ctx.tween(500, function (t) { paintBal(ctx, (1 - window.NoamGame.ez(t)) * a, l, r); });
      }).then(function () {
        paintBal(ctx, 0, L, R);
        busy = false;
        ctx.busy(false);
        ctx.note('החזרנו את המשקולות. עכשיו נסה להוריד ' + m('7') + ' משתי הכפות.');
      });
    }
    function both() {
      if (!tried) {
        ctx.sfx('error');
        ctx.note('קודם נסה להוריד ' + m('7') + ' מכף אחת בלבד, ותראה מה קורה לקורה.');
        return;
      }
      busy = true;
      L = { b: 1, w: 0 };
      R = { b: 0, w: 5 };
      ctx.sfx('tick');
      ctx.tween(700, function (t) { paintBal(ctx, 3 * Math.sin(t * Math.PI * 3) * (1 - t), L, R); }).then(function () {
        paintBal(ctx, 0, L, R);
        ctx.caption(m('x + 7 ' + MN + ' 7 = 12 ' + MN + ' 7'));
        ctx.note('הורדת ' + m('7') + ' משתי הכפות, והמאזניים נשארו ישרים: ' + m('x = 5') + '.', 'good');
        ctx.sfx('correct');
        return ctx.wait(2200);
      }).then(function () {
        ph = 1;
        L = { b: 1, w: 3 };
        R = { b: 0, w: 9 };
        paintBal(ctx, 0, L, R);
        ctx.caption(m('x + 3 = 9'));
        ctx.note('משוואה חדשה: ' + m('x + 3 = 9') + '. איזו פעולה מבודדת את ' + m('x') + '?');
        [bA, bB].forEach(function (b) { b.style.display = 'none'; });
        [bC, bD].forEach(function (b) { b.style.display = ''; });
        ['k', 'z0', 'z1', 'z2'].forEach(function (id) { ctx.el(id).style.display = 'none'; });
        ctx.svg.querySelectorAll('text').forEach(function (n) {
          if (n.parentNode === ctx.svg) n.style.display = 'none';
        });
        busy = false;
      });
    }
    function run(z) {
      if (busy || ph) return;
      ctx.sfx('click');
      if (z === 1) both(); else one(z);
    }
    bA = btn(ctx, 'הורד מכף אחת בלבד', function () { run(0); }, 'הורד שבע מכף אחת בלבד');
    bB = btn(ctx, 'הורד משתי הכפות', function () { run(1); }, 'הורד שבע משתי הכפות');
    bC = btn(ctx, MN + '3 משתי הכפות', function () {
      if (busy || ph !== 1) return;
      ph = 2;
      L = { b: 1, w: 0 };
      R = { b: 0, w: 6 };
      paintBal(ctx, 0, L, R);
      ctx.caption(m('x + 3 ' + MN + ' 3 = 9 ' + MN + ' 3'));
      ctx.sfx('correct');
      ctx.burst(18);
      ctx.note('נכון: ' + m('9 ' + MN + ' 3 = 6') + ', ולכן ' + m('x = 6') + '. בדיקה: ' + m('6 + 3 = 9') + ' ✓.', 'good');
      ctx.solved();
    }, 'חיסור שלוש משתי הכפות');
    bD = btn(ctx, '+3 משתי הכפות', function () {
      if (busy || ph !== 1) return;
      ctx.sfx('error');
      ctx.note('חיברת ' + m('3') + ' ונשאר ' + m('x + 6 = 12') + '. x כבר חובר ל־' + m('3') + ', ולכן מבטלים בחיסור: ' + m('9 ' + MN + ' 3 = 6') + '.');
    }, 'חיבור שלוש לשתי הכפות');
    bC.style.display = 'none';
    bD.style.display = 'none';
    wire(ctx, 'k', 201, 240, function (x, y) {
      if (y > 215) return;
      run(x < 137 ? 0 : x < 265 ? 1 : 2);
    }, function (k) {
      if (k === 'go') run(zone);
      else { zone = Math.max(0, Math.min(2, zone + k)); hl(); }
    });
    ctx.register('btnA', bA);
    paintBal(ctx, 0, L, R);
    ctx.caption(m('x + 7 = 12'));
    hl();
    ctx.note('בכף שמאל שק ' + m('x') + ' ושבע משקולות, בכף ימין שתים עשרה. בחר היכן להוריד ' + m('7') + '.');
  }

  /* ---------- scene 2: pick the inverse operation ---------- */
  var EQS = [
    { eq: 'x ' + MN + ' 8 = 5', n: 8, ok: 0, res: 'x ' + MN + ' 8 + 8 = 5 + 8 ⇒ x = 13', chk: '13 ' + MN + ' 8 = 5', fb: [null,
      'x ' + MN + ' 8 אומר שהורדנו 8 מ־x. חיסור נוסף לא מחזיר אותו; כדי לחזור מוסיפים: ' + m('5 + 8 = 13') + '. ' + m('5 ' + MN + ' 8 = ' + MN + '3') + ' הוא היפוך סדר החיסור.',
      'הפעולה ההפוכה לחיסור היא חיבור, לא כפל. ' + m('8 · 5 = 40') + ' לא נותן את x. מוסיפים 8: ' + m('5 + 8 = 13') + '.',
      'חילוק לא מבטל חיסור. מוסיפים ' + m('8') + ' לשני האגפים: ' + m('5 + 8 = 13') + '.'] },
    { eq: '6x = 42', n: 6, ok: 3, res: '6x ÷ 6 = 42 ÷ 6 ⇒ x = 7', chk: '6 · 7 = 42', fb: [
      'אין כאן חיבור. ' + m('6x') + ' פירושו 6 כפול x, ולכן מבטלים בחילוק: ' + m('42 ÷ 6 = 7') + '.',
      'חיסרת ' + m('6') + ', אבל 6x פירושו כפל. כדי לבטל כפל מחלקים: ' + m('42 ÷ 6 = 7') + '.',
      'כפלת ' + m('42 · 6 = 252') + '. כדי לבטל כפל מחלקים, לא מכפילים: ' + m('42 ÷ 6 = 7') + '.', null] },
    { eq: 'x ÷ 5 = 4', n: 5, ok: 2, res: '(x ÷ 5) · 5 = 4 · 5 ⇒ x = 20', chk: '20 ÷ 5 = 4', fb: [
      'אין חיבור במשוואה הזאת. x כבר חולק ב־' + m('5') + ', ולכן מבטלים בכפל: ' + m('4 · 5 = 20') + '.',
      'חיסור לא מבטל חילוק. x כבר חולק ב־' + m('5') + ', ולכן מכפילים: ' + m('4 · 5 = 20') + '.', null,
      'חילקת שוב ב־' + m('5') + ': ' + m('4 ÷ 5 = 0.8') + '. x כבר חולק, ומבטלים בכפל: ' + m('4 · 5 = 20') + '.'] }
  ];
  function scInverse(ctx) {
    var ei = 0, busy = false, xs = [61, 154, 247, 340], ops = ['+', MN, '·', '÷'], bs = [];
    var html = '<rect x="40" y="12" width="322" height="70" rx="14" fill="' + SOFT + '" stroke="' + LINE + '" stroke-width="2"/>'
      + '<text id="et" x="201" y="60" font-size="34" font-weight="700" font-family="Secular One, sans-serif" text-anchor="middle" fill="' + INK + '"></text>'
      + '<rect x="50" y="104" width="302" height="84" rx="12" fill="#fff" stroke="' + WARM + '" stroke-width="3" stroke-dasharray="8 5"/>'
      + T(201, 142, 20, 'שני האגפים') + T(201, 168, 14, 'גרור לכאן או לחץ על כפתור');
    xs.forEach(function (x, i) { html += mk('t' + i, '', x, 236, 80, 48, ''); });
    ctx.draw(html);
    ops.forEach(function (s, i) {
      bs.push(btn(ctx, '', function () { ap(i); }));
    });
    function show() {
      var e = EQS[ei], nm = ['חיבור', 'חיסור', 'כפל', 'חילוק'];
      ctx.el('et').textContent = e.eq;
      ops.forEach(function (s, i) {
        var g = ctx.el('t' + i);
        g.childNodes[1].textContent = s + e.n;
        g.setAttribute('aria-label', 'פעולה, ' + nm[i] + ' ' + e.n + ', בשני האגפים');
        bs[i].textContent = 'בצע ' + s + e.n + ' בשני האגפים';
        bs[i].setAttribute('aria-label', 'בצע ' + nm[i] + ' ' + e.n + ' בשני האגפים');
      });
      ctx.caption(m(e.eq));
    }
    function ap(i) {
      var e = EQS[ei];
      if (busy) return;
      if (i !== e.ok) {
        ctx.sfx('error');
        ctx.note(e.fb[i]);
        return;
      }
      busy = true;
      ctx.sfx('correct');
      ctx.caption(m(e.res));
      ctx.note('נכון! בדיקה: ' + m(e.chk) + ' ✓.', 'good');
      if (ei === 2) {
        ctx.burst(18);
        ctx.solved();
        return;
      }
      ctx.later(function () {
        ei++;
        busy = false;
        ctx.note('');
        show();
      }, 2000);
    }
    ops.forEach(function (s, i) {
      wire(ctx, 't' + i, xs[i], 236, function (x, y) {
        if (y < 200 && x > 40 && x < 362) ap(i);
      }, function (k) {
        if (k === 'go') ap(i);
        else ctx.el('t' + Math.max(0, Math.min(3, i + k))).focus();
      });
    });
    ctx.register('t0', ctx.el('t0'));
    show();
    ctx.note('בחר את הפעולה ההפוכה. פעולה שגויה תחזור למקומה, ואליהו יסביר.');
  }

  /* ---------- scene 3: check by substitution ---------- */
  function scCheck(ctx) {
    var Q = [
      { eq: 'x ' + MN + ' 8 = 5', rhs: 5, f: function (x) { return x - 8; }, lb: function (x) { return x + ' ' + MN + ' 8'; } },
      { eq: '6x = 42', rhs: 42, f: function (x) { return x * 6; }, lb: function (x) { return '6 · ' + x; } }
    ];
    var qi = 0, v = 3, st = 0, on = false, bk, h;
    ctx.draw('<g id="bal"></g><text id="lv" x="201" y="172" font-size="22" font-weight="700" font-family="Secular One, sans-serif" text-anchor="middle" fill="'
      + INK + '"></text><line x1="30" y1="215" x2="372" y2="215" stroke="#94a3b8" stroke-width="8" stroke-linecap="round"/>'
      + '<g id="h" tabindex="0" role="slider" aria-label="ערך x. חצים משנים באחד" aria-valuemin="0" aria-valuemax="30" aria-valuenow="3" style="cursor:grab;outline:none">'
      + '<circle r="30" fill="transparent"/><circle id="hc" r="14" fill="#fff" stroke="' + WARM + '" stroke-width="5"/></g>');
    h = ctx.el('h');
    function refresh() {
      var q = Q[qi], l = q.f(v), d = l - q.rhs, a = d === 0 ? 0 : (d > 0 ? 1 : -1) * Math.min(10, 3 + Math.abs(d) * 1.5);
      h.setAttribute('transform', 'translate(' + (30 + 342 * v / 30) + ' 215)');
      h.setAttribute('aria-valuenow', v);
      h.setAttribute('aria-valuetext', 'x שווה ' + v);
      ctx.el('lv').textContent = 'x = ' + v + '  ⇒  ' + q.lb(v) + ' = ' + l;
      paintBal(ctx, a, String(l), String(q.rhs));
    }
    function set(n) {
      n = Math.max(0, Math.min(30, Math.round(n)));
      if (n === v) return;
      v = n;
      st = 0;
      bk.textContent = 'בדוק';
      ctx.sfx('tick');
      ctx.note('');
      refresh();
    }
    function check() {
      var q = Q[qi], l = q.f(v);
      if (l !== q.rhs) {
        ctx.sfx('error');
        ctx.note('מקבלים ' + m(q.lb(v) + ' = ' + l) + ', וזה ' + (l > q.rhs ? 'יותר' : 'פחות') + ' מ־' + m(String(q.rhs)) + '. '
          + (l > q.rhs ? 'הקטן' : 'הגדל') + ' את ' + m('x') + ' ובדוק שוב.');
        return;
      }
      if (st === 0) {
        st = 1;
        bk.textContent = 'אשר את הבדיקה';
        ctx.sfx('tick');
        ctx.note('המאזניים ישרים. הבדיקה בהצבה: ' + m(q.lb(v) + ' = ' + q.rhs + ' ✓') + '. לחץ "אשר את הבדיקה".', 'good');
        return;
      }
      ctx.sfx('correct');
      if (qi === 0) {
        qi = 1;
        st = 0;
        v = 0;
        bk.textContent = 'בדוק';
        ctx.caption(m('6x = 42'));
        refresh();
        ctx.note('נכון! ' + m('13 ' + MN + ' 8 = 5') + ' ✓. עכשיו ' + m('6x = 42') + ': מצא את הערך שמאזן.', 'good');
        return;
      }
      ctx.burst(18);
      ctx.solved();
      ctx.note('נכון! ' + m('6 · 7 = 42') + ' ✓. בהצבה בודקים ששני האגפים שווים.', 'good');
    }
    btn(ctx, MN + '1', function () { set(v - 1); }, 'הקטן את x באחד');
    btn(ctx, '+1', function () { set(v + 1); }, 'הגדל את x באחד');
    bk = btn(ctx, 'בדוק', check);
    h.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowRight' || k === 'ArrowUp') set(v + 1);
      else if (k === 'ArrowLeft' || k === 'ArrowDown') set(v - 1);
      else if (k === 'Home') set(0);
      else if (k === 'End') set(30);
      else if (k === 'Enter') check();
      else return;
      e.preventDefault();
    });
    h.addEventListener('focus', function () { ctx.el('hc').setAttribute('stroke', INK); ctx.el('hc').setAttribute('stroke-width', '8'); });
    h.addEventListener('blur', function () { ctx.el('hc').setAttribute('stroke', WARM); ctx.el('hc').setAttribute('stroke-width', '5'); });
    ctx.drag(ctx.svg, {
      start: function (x, y) { on = y > 180; if (on) set((x - 30) / 342 * 30); },
      move: function (x) { if (on) set((x - 30) / 342 * 30); }
    });
    ctx.register('btnCheck', bk);
    ctx.caption(m('x ' + MN + ' 8 = 5'));
    refresh();
    ctx.note('כוון את ' + m('x') + ' עד שהמאזניים ישרים, ואז אשר את הבדיקה.');
  }

  /* ---------- scene 4: the zero case ---------- */
  function scZero(ctx) {
    var ei = 0, busy = false, xs = [81, 201, 321], bs = [];
    var Z = [
      { eq: '7x = 0', L: { b: 7, w: 0 }, R: { b: 0, w: 0 }, res: '7x ÷ 7 = 0 ÷ 7 ⇒ x = 0', chk: '7 · 0 = 0', o: [
        { t: 'x = 0', c: 1 },
        { t: 'x = 7', f: 'זה המספר במשוואה, לא הפתרון. בדיקה: ' + m('7 · 7 = 49') + ' ולא ' + m('0') + '.' },
        { t: 'אין פתרון', f: 'יש פתרון. ' + m('0 ÷ 7 = 0') + ', ובדיקה: ' + m('7 · 0 = 0') + '.' }] },
      { eq: 'x + 7 = 7', L: { b: 1, w: 7 }, R: { b: 0, w: 7 }, res: 'x + 7 ' + MN + ' 7 = 7 ' + MN + ' 7 ⇒ x = 0', chk: '0 + 7 = 7', o: [
        { t: 'x = 7', f: 'בדיקה: ' + m('7 + 7 = 14') + ' ולא ' + m('7') + '. מחסרים ' + m('7') + ' משני האגפים: ' + m('7 ' + MN + ' 7 = 0') + '.' },
        { t: 'אין פתרון', f: 'יש פתרון. ' + m('7 ' + MN + ' 7 = 0') + ', ובדיקה: ' + m('0 + 7 = 7') + '.' },
        { t: 'x = 0', c: 1 }] }
    ];
    var html = '<g id="bal"></g><rect x="50" y="150" width="302" height="52" rx="12" fill="#fff" stroke="' + WARM
      + '" stroke-width="3" stroke-dasharray="8 5"/>' + T(201, 183, 18, 'מקום התשובה');
    xs.forEach(function (x, i) { html += mk('a' + i, '', x, 238, 112, 46, ''); });
    ctx.draw(html);
    [0, 1, 2].forEach(function (i) { bs.push(btn(ctx, '', function () { ap(i); })); });
    function show() {
      var e = Z[ei];
      paintBal(ctx, 0, e.L, e.R);
      ctx.caption(m(e.eq));
      e.o.forEach(function (op, i) {
        var g = ctx.el('a' + i);
        g.childNodes[1].textContent = op.t;
        g.setAttribute('aria-label', 'תשובה: ' + op.t);
        bs[i].textContent = op.t;
        bs[i].setAttribute('aria-label', 'בחר תשובה: ' + op.t);
      });
    }
    function ap(i) {
      var e = Z[ei], op = e.o[i];
      if (busy) return;
      if (!op.c) {
        ctx.sfx('error');
        ctx.note(op.f);
        return;
      }
      busy = true;
      ctx.sfx('correct');
      ctx.caption(m(e.res));
      ctx.note('נכון! בדיקה בהצבה: ' + m(e.chk) + ' ✓. ' + m('x = 0') + ' הוא פתרון אחד, ולא "אין פתרון".', 'good');
      if (ei === 1) {
        ctx.burst(18);
        ctx.solved();
        return;
      }
      ctx.later(function () {
        ei++;
        busy = false;
        ctx.note('');
        show();
      }, 2200);
    }
    xs.forEach(function (x, i) {
      wire(ctx, 'a' + i, x, 238, function (px, py) {
        if (py < 212 && px > 40 && px < 362) ap(i);
      }, function (k) {
        if (k === 'go') ap(i);
        else ctx.el('a' + Math.max(0, Math.min(2, i + k))).focus();
      });
    });
    show();
    ctx.note('מה שווה ' + m('x') + '? גרור תשובה למקום התשובה, לחץ על כפתור, או בחר במקלדת.');
  }

  function o(t, f, c) { return c ? { t: t, f: f, c: true } : { t: t, f: f }; }
  function qz(a) {
    a.mode = 'quiz';
    a.btn = a.btn || 'המשך ←';
    return a;
  }
  var HOW = 'גרור כרטיס, לחץ על הכפתורים שמתחת, או השתמש במקלדת: Tab לבחירה, חצים להזזה ו־Enter או רווח לביצוע.';

  var steps = [
    {
      mode: 'intro', tA: 'משוואות חד־שלביות',
      sub: 'פעולה אחת קושרת את x למספר. מבטלים אותה בפעולה ההפוכה, בשני האגפים.',
      tip: 'שלום, אני אליהו. מה שעושים לאגף אחד, עושים גם לשני. בוא נבודד את x.',
      emoji: '⚖️', eq: m('x + 7 = 12'),
      note: 'חיבור הופך לחיסור וכפל הופך לחילוק. אחר כך בודקים בהצבה. הכול עובד בגרירה, בכפתורים או במקלדת.',
      cue: 'לחץ כדי להתחיל', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'אותו דבר לשני הצדדים', sub: HOW,
      tip: 'נסה להוריד ' + m('7') + ' מכף אחת, ואחר כך משתי הכפות, וראה מה קורה לקורה.',
      cue: 'נסה כף אחת, אחר כך שתי כפות ופתור', cueDone: 'פתרת את ' + m('x + 3 = 9') + '. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 270], setup: scBoth,
      alt: 'מאזניים. בכף שמאל שק איקס ושבע משקולות, בכף ימין שתים עשרה משקולות. מתחת שלושה אזורים: כף שמאל, שתי הכפות וכף ימין, וכרטיס חיסור 7'
    },
    qz({
      tA: 'מה עושים באגף השני?',
      sub: 'במשוואה ' + m('x + 7 = 12') + ' חיסרנו ' + m('7') + ' מהאגף השמאלי. מה צריך לעשות כדי שהשוויון יישאר נכון?',
      tip: 'זכור את המאזניים: אותה פעולה בשני האגפים.',
      win: 'נכון. אותה פעולה בשני האגפים שומרת על שוויון.', wrongSay: 'חשוב על שתי הכפות. מה קורה לכף שלא נגענו בה?',
      opts: [
        o('לחסר גם ' + m('7') + ' מהאגף הימני', 'אותה פעולה בשני האגפים שומרת על שוויון: ' + m('12 ' + MN + ' 7 = 5') + '.', true),
        o('להוסיף ' + m('7') + ' לאגף הימני', 'זו פעולה אחרת באגף השני, והאגפים כבר לא שווים: ' + m('12 + 7 = 19') + ' מול x.'),
        o('לא לעשות כלום', 'אז ' + m('x + 7 ' + MN + ' 7 = 12') + ' כבר לא נכון. השוויון נשבר.'),
        o('לחלק את האגף הימני ב־' + m('7'), 'פעולה אחרת באגף האחר משנה את הערך: ' + m('12 ÷ 7') + ' אינו ' + m('12 ' + MN + ' 7') + '.')
      ],
      hints: ['חפש את האפשרות שבה שני האגפים עוברים בדיוק אותה פעולה.', 'חיסרנו ' + m('7') + ' מצד אחד. מה צריך לקרות בצד השני?']
    }),
    {
      mode: 'scene', tA: 'הפעולה ההפוכה', sub: 'בחר את הפעולה שמבטלת את מה שנעשה ל־x. ' + HOW,
      tip: 'חיבור מבטלים בחיסור, חיסור בחיבור, כפל בחילוק וחילוק בכפל. תמיד בשני האגפים.',
      cue: 'פתור את שלוש המשוואות', cueDone: 'שלוש המשוואות נפתרו. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 270], setup: scInverse,
      alt: 'כרטיס משוואה למעלה, אזור שני האגפים באמצע, ומתחת ארבעה כרטיסי פעולה: חיבור, חיסור, כפל וחילוק'
    },
    qz({
      tA: 'פתור: ', tM: 'x + 9 = 15',
      sub: 'בודדים את x ובודקים בהצבה.',
      tip: 'x כבר חובר ל־' + m('9') + '. איך מבטלים חיבור?',
      win: 'נכון. ' + m('15 ' + MN + ' 9 = 6') + '.', wrongSay: 'x חובר ל־' + m('9') + '. מבטלים את הפעולה הזאת בשני האגפים.',
      opts: [
        o('x = 6', 'מחסרים ' + m('9') + ' משני האגפים: ' + m('15 ' + MN + ' 9 = 6') + '. בדיקה: ' + m('6 + 9 = 15') + '.', true),
        o('x = 24', 'חיברת ' + m('9') + ' במקום לחסר. x כבר חובר ל־' + m('9') + ', ולכן מבטלים בחיסור.'),
        o('x = 9', 'זה המספר שבמשוואה, לא הפתרון. בדיקה: ' + m('9 + 9 = 18') + ' ולא ' + m('15') + '.'),
        o('x = ' + MN + '6', 'חיסרת בסדר הפוך (' + m('9 ' + MN + ' 15') + '). מחסרים ' + m('9') + ' מ־' + m('15') + ', ולא להפך.')
      ],
      hints: ['הפעולה ההפוכה לחיבור היא חיסור.', m('15 ' + MN + ' 9') + '.']
    }),
    qz({
      tA: 'פתור: ', tM: 'x ' + MN + ' 8 = 5',
      sub: 'חיסור מבטלים בחיבור, בשני האגפים.',
      tip: 'x − 8 אומר שהורדנו 8 מ־x. כדי לחזור מוסיפים.',
      win: 'נכון. ' + m('5 + 8 = 13') + '.', wrongSay: 'כדי לבטל חיסור מוסיפים לשני האגפים.',
      opts: [
        o('x = ' + MN + '3', 'חיסרת ' + m('8') + ' מ־' + m('5') + ' בסדר הפוך. כדי לבטל חיסור מוסיפים: ' + m('5 + 8 = 13') + '.'),
        o('x = 3', 'חישבת ' + m('8 ' + MN + ' 5 = 3') + '. בדיקה: ' + m('3 ' + MN + ' 8 = ' + MN + '5') + ' ולא ' + m('5') + '.'),
        o('x = 13', 'מוסיפים ' + m('8') + ' לשני האגפים: ' + m('5 + 8 = 13') + '. בדיקה: ' + m('13 ' + MN + ' 8 = 5') + '.', true),
        o('x = 40', 'כפלת ' + m('8 · 5') + '. הפעולה ההפוכה לחיסור היא חיבור, לא כפל.')
      ],
      hints: ['הפעולה ההפוכה לחיסור היא חיבור.', m('5 + 8') + '.']
    }),
    {
      mode: 'scene', tA: 'בדיקה בהצבה', sub: 'כוון את x עד שהמאזניים ישרים. ' + HOW + ' (בסרגל: חצים, Home ו־End).',
      tip: 'מציבים את הערך במשוואה המקורית ובודקים ששני האגפים שווים.',
      cue: 'מצא ערך מאזן ואשר בדיקה, פעמיים', cueDone: 'שתי הבדיקות אושרו. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 250], setup: scCheck,
      alt: 'מאזניים קטנים עם שני אגפים של משוואה ומתחת סרגל ערך x מאפס עד שלושים עם ידית'
    },
    qz({
      tA: 'פתור: ', tM: '6x = 42',
      sub: 'כפל מבטלים בחילוק, בשני האגפים.',
      tip: '6x פירושו 6 כפול x. איך מבטלים כפל?',
      win: 'נכון. ' + m('42 ÷ 6 = 7') + '.', wrongSay: '6x הוא כפל. מבטלים אותו בפעולה ההפוכה.',
      opts: [
        o('x = 36', 'חיסרת ' + m('6') + ' מ־' + m('42') + '. 6x פירושו כפל, ולכן מבטלים בחילוק.'),
        o('x = 48', 'חיברת ' + m('6') + '. הפעולה ההפוכה לכפל היא חילוק.'),
        o('x = 252', 'כפלת ' + m('42 · 6') + '. כדי להשאיר x לבד מחלקים.'),
        o('x = 7', 'מחלקים את שני האגפים ב־' + m('6') + ': ' + m('42 ÷ 6 = 7') + '. בדיקה: ' + m('6 · 7 = 42') + '.', true)
      ],
      hints: ['הפעולה ההפוכה לכפל היא חילוק.', m('42 ÷ 6') + '.']
    }),
    qz({
      tA: 'פתור: ', tM: 'x ÷ 5 = 4',
      sub: 'חילוק מבטלים בכפל, בשני האגפים.',
      tip: 'x כבר חולק ב־5. איך מבטלים חילוק?',
      win: 'נכון. ' + m('4 · 5 = 20') + '.', wrongSay: 'x כבר חולק ב־' + m('5') + '. מבטלים בפעולה ההפוכה.',
      opts: [
        o('x = 0.8', 'חילקת ' + m('4 ÷ 5') + '. x כבר חולק ב־' + m('5') + ', ומבטלים בכפל.'),
        o('x = 20', 'מכפילים את שני האגפים ב־' + m('5') + ': ' + m('4 · 5 = 20') + '. בדיקה: ' + m('20 ÷ 5 = 4') + '.', true),
        o('x = 9', 'חיברת ' + m('5') + ' ל־' + m('4') + '. אין חיבור במשוואה הזאת.'),
        o('x = 1', 'חיסרת ' + m('5 ' + MN + ' 4') + '. הפעולה במשוואה היא חילוק, ולכן ההפוכה כפל.')
      ],
      hints: ['הפעולה ההפוכה לחילוק היא כפל.', m('4 · 5') + '.']
    }),
    {
      mode: 'scene', tA: 'מקרה האפס', sub: 'גם אפס יכול להיות פתרון. ' + HOW,
      tip: 'אפס הוא מספר כמו כל מספר. הצב אותו ובדוק: אם שני האגפים שווים, הוא פתרון.',
      cue: 'פתור את שתי המשוואות', cueDone: 'שתי המשוואות נפתרו. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 270], setup: scZero,
      alt: 'מאזניים עם שבעה שקי איקס בכף אחת וכף ריקה בכף השנייה, ומתחת שלושה כרטיסי תשובה ומקום תשובה'
    },
    qz({
      tA: 'פתור: ', tM: '7x = 0',
      sub: 'יש פתרון אחד. בדוק בהצבה.',
      tip: '7 כפול איזה מספר נותן 0?',
      win: 'נכון. ' + m('0 ÷ 7 = 0') + '.', wrongSay: '7 כפול איזה מספר נותן ' + m('0') + '?',
      opts: [
        o('x = 7', 'זה המספר במשוואה. בדיקה: ' + m('7 · 7 = 49') + ' ולא ' + m('0') + '.'),
        o('אין פתרון', 'יש פתרון. ' + m('0 ÷ 7 = 0') + ', ובדיקה: ' + m('7 · 0 = 0') + '.'),
        o('x = 0', 'מחלקים את שני האגפים ב־' + m('7') + ': ' + m('0 ÷ 7 = 0') + '. בדיקה: ' + m('7 · 0 = 0') + '.', true),
        o('x = ' + MN + '7', 'בדיקה: ' + m('7 · (' + MN + '7) = ' + MN + '49') + ' ולא ' + m('0') + '. התוצאה של ' + m('0 ÷ 7') + ' היא ' + m('0') + '.')
      ],
      hints: ['הפעולה ההפוכה לכפל היא חילוק.', m('0 ÷ 7') + '.'],
      btn: 'לסיכום ←'
    }),
    {
      mode: 'finish', tA: 'סיימת את המשוואות החד־שלביות',
      sub: 'מבצעים את הפעולה ההפוכה בשני האגפים, ובודקים בהצבה: ' + m('x + 7 = 12 ⇒ x = 12 ' + MN + ' 7 = 5') + '.',
      tip: 'כל הכבוד. הפעולה ההפוכה בשני האגפים, ובסוף בדיקה בהצבה.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'הכלל:',
      formula: m('x + a = b ⇒ x = b ' + MN + ' a') + ' · ' + m('ax = b ⇒ x = b ÷ a')
    }
  ];

  window.NoamGame.boot({
    slug: 'one-step-equations-grade7',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'אותה פעולה בשני האגפים', math: 'x + 7 = 12' },
      { step: 4, name: 'משוואת חיבור', math: 'x + 9 = 15 ⇒ x = 6' },
      { step: 5, name: 'משוואת חיסור', math: 'x ' + MN + ' 8 = 5 ⇒ x = 13' },
      { step: 7, name: 'משוואת כפל', math: '6x = 42 ⇒ x = 7' },
      { step: 8, name: 'משוואת חילוק', math: 'x ÷ 5 = 4 ⇒ x = 20' },
      { step: 10, name: 'מקרה האפס', math: '7x = 0 ⇒ x = 0' }
    ]
  });
}());
