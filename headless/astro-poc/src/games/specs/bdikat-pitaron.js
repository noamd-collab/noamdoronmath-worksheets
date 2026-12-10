/**
 * בודקים פתרון — a number is a solution when both sides of the equation agree.
 *
 * The idea: substitute the candidate in place of x, compute each side by the
 * order of operations, and compare. Negative numbers can be solutions too.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;

  var W = 402, H = 270;
  var P = window.NoamGame.palette;
  var INK = P.ink, MAIN = P.main, SOFT = P.soft, LINE = P.line;
  var WARM = '#f59e0b', WARM_SOFT = '#fdf0d8', GOOD = '#1d7a46', GOOD_SOFT = '#e9f9ef';
  var FONT = 'Secular One, sans-serif';
  var BTN = 'min-height:44px;min-width:44px;font:inherit;font-weight:700;padding:6px 12px;border-radius:12px;'
    + 'border:2px solid ' + LINE + ';background:#fff;color:' + INK + ';cursor:pointer';

  function fmt(n) { return n < 0 ? '\u2212' + (-n) : String(n); }

  /** An SVG text that never gets reordered by RTL. */
  function T(x, y, str, size, fill, anchor, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" font-size="' + size + '"'
      + ' fill="' + fill + '" text-anchor="' + (anchor || 'middle') + '" direction="ltr"'
      + ' font-family="' + FONT + '">' + str + '</text>';
  }
  /** A Hebrew SVG text. */
  function HT(x, y, str, size, fill, anchor, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" font-size="' + size + '"'
      + ' fill="' + fill + '" text-anchor="' + (anchor || 'middle') + '"'
      + ' font-family="Heebo, sans-serif" font-weight="700">' + str + '</text>';
  }
  var FOCUS = '<style>.cd:focus-visible rect,.cd:focus-visible circle{stroke:' + INK + ';stroke-width:4}.cd:focus{outline:none}</style>';

  /** Drag a token; on release it snaps home and drop(x, y) decides what happened. */
  function dragToken(ctx, el, hx, hy, drop) {
    var px = hx, py = hy;
    ctx.drag(el, {
      start: function () { px = hx; py = hy; },
      move: function (x, y) {
        px = x; py = y;
        el.setAttribute('transform', 'translate(' + (x - hx) + ',' + (y - hy) + ')');
      },
      end: function () { el.setAttribute('transform', ''); drop(px, py); }
    });
  }

  /* ---------- step 1: the substitution machine ---------- */
  function machineScene(ctx) {
    var vals = [3, 5, 7], CX = { 3: 90, 5: 201, 7: 312 }, CY = 232;
    var placed = null, tried = {}, nTried = 0, done = false;
    var s = FOCUS
      + '<rect id="slot" x="150" y="28" width="56" height="46" rx="8" fill="#fff" stroke="' + MAIN + '" stroke-width="2.5" stroke-dasharray="5 4"/>'
      + T(178, 62, '', 28, MAIN, 'middle', 'st') + T(214, 62, '+ 4 = 9', 30, INK, 'start')
      + '<rect x="24" y="96" width="170" height="70" rx="10" fill="' + SOFT + '" stroke="' + LINE + '" stroke-width="1.5"/>'
      + HT(109, 114, 'אגף שמאל', 12, INK) + T(109, 148, '', 20, INK, 'middle', 'lv')
      + '<rect x="208" y="96" width="170" height="70" rx="10" fill="' + SOFT + '" stroke="' + LINE + '" stroke-width="1.5"/>'
      + HT(293, 114, 'אגף ימין', 12, INK) + T(293, 148, '', 20, INK, 'middle', 'rv')
      + HT(201, 192, '', 15, GOOD, 'middle', 'vd');
    vals.forEach(function (v) {
      s += '<g class="cd" id="c' + v + '" tabindex="0" role="button" aria-label="כרטיס ' + v + '. Enter או רווח להצבה, Escape להוצאה" style="cursor:grab">'
        + '<rect x="' + (CX[v] - 30) + '" y="' + (CY - 25) + '" width="60" height="50" rx="10" fill="' + WARM_SOFT + '" stroke="' + WARM + '" stroke-width="2"/>'
        + T(CX[v], CY + 10, String(v), 26, INK) + '</g>';
    });
    ctx.draw(s);

    function render() {
      var L = placed == null ? 0 : placed + 4, eq = L === 9;
      ctx.el('st').textContent = placed == null ? '' : String(placed);
      ctx.el('lv').textContent = placed == null ? '' : placed + ' + 4 = ' + L;
      ctx.el('rv').textContent = placed == null ? '' : '9';
      var vd = ctx.el('vd');
      vd.textContent = placed == null ? '' : (eq ? 'שווים: פתרון' : 'לא שווים');
      vd.setAttribute('fill', eq ? GOOD : WARM);
      vals.forEach(function (v) { ctx.el('c' + v).setAttribute('opacity', placed === v ? '0.4' : '1'); });
      ctx.caption(placed == null ? m('x + 4 = 9') : m(L + (eq ? ' = ' : ' \u2260 ') + '9'));
    }
    function place(v) {
      placed = v;
      if (!tried[v]) { tried[v] = 1; nTried++; }
      render();
      if (v === 5) {
        ctx.sfx('correct');
        if (nTried < 2) ctx.note('בהצבת ' + m('5') + ' שני האגפים ' + m('9') + '. עכשיו נסה גם מספר אחר ותראה מה קורה.');
      } else {
        ctx.sfx('error');
        ctx.note('לא מנחשים, מציבים: ' + m(v + ' + 4 = ' + (v + 4)) + ', לא ' + m('9') + '. המספר ' + m(String(v)) + ' אינו פתרון.');
      }
      if (!done && tried[5] && nTried >= 2) {
        done = true;
        ctx.sfx('correct'); ctx.burst(16);
        ctx.note('הצבת ' + m('5') + ' נותנת ' + m('9 = 9') + '. זה פתרון: שני האגפים שווים.', 'good');
        ctx.say('פתרון הוא מספר שמציבים במקום x, ושני האגפים יוצאים שווים.', { mood: 'happy', attn: true });
        ctx.solved();
      }
    }
    function removeCard() { placed = null; ctx.sfx('click'); render(); ctx.note('הכרטיס חזר. בחר מספר להצבה.'); }
    vals.forEach(function (v) {
      var el = ctx.el('c' + v);
      dragToken(ctx, el, CX[v], CY, function (x, y) { if (Math.hypot(x - 178, y - 51) < 70) place(v); });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); place(v); }
        else if (e.key === 'Escape') { e.preventDefault(); removeCard(); }
      });
      ctx.button('הצב ' + m(String(v)), function () { place(v); }, { target: 'put' + v });
    });
    ctx.button('הוצא', removeCard, { ghost: true });
    ctx.register('card5', ctx.el('c5'));
    render();
    ctx.note('גרור כרטיס לחריץ, או לחץ על כפתור "הצב", או עבור בטאב ולחץ Enter.');
  }

  /* ---------- step 3: sliding x along the line ---------- */
  var LX = function (v) { return 30 + 34 * v; };

  function lineScene(ctx) {
    var x = 0, tries = [], done = false;
    var s = FOCUS + T(201, 44, '3x \u2212 2 = 2x + 4', 24, INK) + T(201, 84, '', 22, MAIN, 'middle', 'xv')
      + '<line x1="22" y1="170" x2="380" y2="170" stroke="' + INK + '" stroke-width="2.5" stroke-linecap="round"/>';
    var v;
    for (v = 0; v <= 10; v++) {
      s += '<line x1="' + LX(v) + '" y1="164" x2="' + LX(v) + '" y2="176" stroke="' + INK + '" stroke-width="1.4"/>'
        + T(LX(v), 200, String(v), 12, MAIN);
    }
    s += '<g class="cd" id="mk" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="10" aria-valuenow="0" aria-label="הערך של x. חצים משנים, Enter בודק" style="cursor:ew-resize">'
      + '<circle cx="' + LX(0) + '" cy="170" r="24" fill="transparent"/>'
      + '<circle cx="' + LX(0) + '" cy="170" r="13" fill="' + WARM + '" stroke="#fff" stroke-width="2"/></g>';
    ctx.draw(s);
    var box = ctx.extra('');

    function render() {
      ctx.el('mk').setAttribute('transform', 'translate(' + (LX(x) - LX(0)) + ',0)');
      ctx.el('mk').setAttribute('aria-valuenow', String(x));
      ctx.el('xv').textContent = 'x = ' + x;
      ctx.caption(m('x = ' + x));
    }
    function setX(n) {
      n = Math.max(0, Math.min(10, n));
      if (n !== x) { x = n; ctx.sfx('tick'); render(); }
    }
    function list() {
      var h = '<div style="display:flex;flex-direction:column;gap:4px;font-weight:700">';
      tries.forEach(function (t) {
        h += '<div>' + m('x = ' + t.x) + ': שמאל ' + m(fmt(t.l)) + ' מול ימין ' + m(fmt(t.r)) + ', פער ' + m(fmt(t.r - t.l)) + '</div>';
      });
      box.innerHTML = tries.length ? h + '</div>' : '';
      box.hidden = !tries.length;
    }
    function check() {
      var l = 3 * x - 2, r = 2 * x + 4;
      if (!tries.some(function (t) { return t.x === x; })) { tries.push({ x: x, l: l, r: r }); tries.sort(function (a, b) { return a.x - b.x; }); }
      list();
      ctx.caption(m('3 \u00b7 ' + x + ' \u2212 2 = ' + fmt(l)) + ' מול ' + m('2 \u00b7 ' + x + ' + 4 = ' + fmt(r)));
      if (l === r) {
        if (!done) {
          done = true;
          ctx.sfx('correct'); ctx.burst(18);
          ctx.say('כשהפער הוא אפס, שני האגפים שווים והמספר הוא פתרון.', { mood: 'happy', attn: true });
          ctx.solved();
        }
        ctx.note('שני האגפים ' + m(String(l)) + ', והפער אפס. ' + m('x = ' + x) + ' הוא פתרון.', 'good');
      } else {
        ctx.sfx('error');
        ctx.note('הפער (ימין פחות שמאל) הוא ' + m(fmt(r - l)) + '. ' + (r > l ? 'האגף הימני גדול יותר.' : 'האגף השמאלי גדול יותר.') + ' נסה מספר אחר.');
      }
    }
    ctx.drag(ctx.el('mk'), { move: function (px) { setX(Math.round((px - 30) / 34)); } });
    ctx.el('mk').addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setX(x + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setX(x - 1); }
      else if (e.key === 'Home') { e.preventDefault(); setX(0); }
      else if (e.key === 'End') { e.preventDefault(); setX(10); }
      else if (e.key === 'Enter') { e.preventDefault(); check(); }
    });
    ctx.button('\u2212', function () { setX(x - 1); }, { ghost: true, target: 'xminus' });
    ctx.button('+', function () { setX(x + 1); }, { ghost: true, target: 'xplus' });
    ctx.button('בדוק', check, { target: 'xcheck' });
    ctx.register('mk', ctx.el('mk'));
    render();
    ctx.note('גרור את הסמן, או השתמש בכפתורים, או בחיצים ו־Enter. הצג את שני האגפים ובדוק את הפער.');
  }

  /* ---------- step 5: match numbers to equations ---------- */
  var EA = [1, 3, 2], EB = [6, -2, 1], EC = [8, 7, 11], ES = ['x + 6 = 8', '3x \u2212 2 = 7', '2x + 1 = 11'];
  var ANS = [2, 3, 5];

  function sideText(n, e) {
    var a = EA[e], b = EB[e];
    return (a === 1 ? String(n) : a + ' \u00b7 ' + n) + (b < 0 ? ' \u2212 ' + (-b) : ' + ' + b) + ' = ' + (a * n + b);
  }

  function matchScene(ctx) {
    var RY = [40, 100, 160], TY = 232, TX = { 2: 90, 3: 201, 5: 312 };
    var selN = null, selE = null, last = [null, null, null], solved = [null, null, null], nSolved = 0;
    var s = FOCUS;
    ES.forEach(function (q, i) {
      s += '<rect id="rw' + i + '" x="24" y="' + (RY[i] - 25) + '" width="354" height="50" rx="10" fill="' + SOFT + '" stroke="' + LINE + '" stroke-width="2"/>'
        + T(50, RY[i] + 8, q, 22, INK, 'start') + T(345, RY[i] + 9, '', 24, WARM, 'middle', 'rt' + i);
    });
    [2, 3, 5].forEach(function (n) {
      s += '<g id="t' + n + '"><circle cx="' + TX[n] + '" cy="' + TY + '" r="24" fill="' + WARM_SOFT + '" stroke="' + WARM + '" stroke-width="2" style="cursor:grab"/>'
        + T(TX[n], TY + 9, String(n), 24, INK) + '</g>';
    });
    ctx.draw(s);
    var box = ctx.extra(
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><b>מספר:</b>'
      + [2, 3, 5].map(function (n) { return '<button type="button" data-n="' + n + '" aria-pressed="false" style="' + BTN + '">' + m(String(n)) + '</button>'; }).join('') + '</div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px"><b>משוואה:</b>'
      + ES.map(function (q, i) { return '<button type="button" data-e="' + i + '" aria-pressed="false" style="' + BTN + '">' + m(q) + '</button>'; }).join('') + '</div>'
    );

    function paintSel() {
      [].forEach.call(box.querySelectorAll('button'), function (b) {
        var on = b.getAttribute('data-n') != null ? +b.getAttribute('data-n') === selN : +b.getAttribute('data-e') === selE;
        b.setAttribute('aria-pressed', String(on));
        b.style.background = on ? MAIN : '#fff';
        b.style.color = on ? '#fff' : INK;
      });
    }
    function render() {
      ES.forEach(function (q, i) {
        var t = ctx.el('rt' + i);
        if (!t) return;
        t.textContent = solved[i] != null ? String(solved[i]) : (last[i] != null ? String(last[i]) : '');
        t.setAttribute('fill', solved[i] != null ? GOOD : WARM);
        ctx.el('rw' + i).setAttribute('stroke', solved[i] != null ? GOOD : (selE === i ? MAIN : LINE));
        ctx.el('rw' + i).setAttribute('fill', solved[i] != null ? GOOD_SOFT : SOFT);
      });
      [2, 3, 5].forEach(function (n) { var tn = ctx.el('t' + n); if (tn) tn.setAttribute('opacity', solved.indexOf(n) >= 0 ? '0.35' : '1'); });
      paintSel();
    }
    function confirm(n, e) {
      if (solved[e] != null) { ctx.note('המשוואה הזאת כבר נפתרה.'); return; }
      var l = EA[e] * n + EB[e];
      last[e] = n;
      var both = m(sideText(n, e)) + ' מול ' + m(String(EC[e]));
      if (l === EC[e]) {
        solved[e] = n; nSolved++;
        ctx.sfx('correct');
        ctx.note('מתאים! שמאל ' + both + ': שני האגפים שווים.', 'good');
        if (nSolved === 3) {
          ctx.burst(18);
          ctx.say('כל מספר מתאים רק למשוואה שבה שני האגפים יוצאים שווים.', { mood: 'happy', attn: true });
          ctx.solved();
        }
      } else {
        ctx.sfx('error');
        ctx.note('לא מתאים. שמאל ' + both + ', ולכן ' + m(String(n)) + ' אינו פתרון של ' + m(ES[e]) + '.');
      }
      render();
    }
    function accept() {
      if (selN == null || selE == null) { ctx.note('בחר קודם מספר ואחר כך משוואה, ואז לחץ אשר.'); return; }
      confirm(selN, selE);
    }
    box.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('button') : null;
      if (!b) return;
      ctx.sfx('tick');
      if (b.getAttribute('data-n') != null) selN = +b.getAttribute('data-n'); else selE = +b.getAttribute('data-e');
      render();
    });
    box.addEventListener('keydown', function (ev) {
      var b = ev.target, k = ev.key;
      if (b.getAttribute && b.getAttribute('data-e') != null && (k === 'ArrowDown' || k === 'ArrowUp')) {
        var i = (+b.getAttribute('data-e') + (k === 'ArrowDown' ? 1 : 2)) % 3;
        ev.preventDefault();
        box.querySelector('[data-e="' + i + '"]').focus();
      } else if (k === 'Enter' && ev.shiftKey) { ev.preventDefault(); accept(); }
    });
    [2, 3, 5].forEach(function (n) {
      dragToken(ctx, ctx.el('t' + n), TX[n], TY, function (x, y) {
        [0, 1, 2].forEach(function (i) { if (Math.abs(y - RY[i]) < 30) { selN = n; selE = i; confirm(n, i); } });
      });
    });
    ctx.button('אשר', accept, { target: 'accept' });
    ctx.register('numrow', box);
    render();
    ctx.note('גרור מספר למשוואה, או בחר מספר ומשוואה בכפתורים ולחץ אשר. במקלדת: Tab, Enter, וחיצים בין המשוואות.');
  }

  /* ---------- step 7: both sides, three candidates ---------- */
  function sidesScene(ctx) {
    var C = [2, 3, 4], HX = { 2: 90, 3: 201, 4: 312 }, HY = 190;
    var calc = { 2: {}, 3: {}, 4: {} }, verdict = { 2: null, 3: null, 4: null }, nDone = 0, done = false;
    function lv(c) { return 5 * c - 3; }
    function rv(c) { return 2 * c + 9; }
    var s = FOCUS
      + '<rect x="16" y="14" width="180" height="84" rx="10" fill="' + GOOD_SOFT + '" stroke="' + GOOD + '" stroke-width="2" stroke-dasharray="5 4"/>' + HT(106, 34, 'פתרון', 14, GOOD)
      + '<rect x="206" y="14" width="180" height="84" rx="10" fill="' + WARM_SOFT + '" stroke="' + WARM + '" stroke-width="2" stroke-dasharray="5 4"/>' + HT(296, 34, 'לא פתרון', 14, WARM);
    C.forEach(function (c) {
      s += '<g id="k' + c + '"><circle cx="' + HX[c] + '" cy="' + HY + '" r="22" fill="' + SOFT + '" stroke="' + MAIN + '" stroke-width="2" style="cursor:grab"/>'
        + T(HX[c], HY + 8, String(c), 22, INK) + '</g>';
    });
    ctx.draw(s);
    var rows = '<div style="font-weight:800;text-align:center;margin-bottom:6px">' + m('5x \u2212 3 = 2x + 9') + '</div>';
    C.forEach(function (c) {
      rows += '<div data-c="' + c + '" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px">'
        + '<b dir="ltr" style="min-width:48px">x = ' + c + '</b>'
        + '<button type="button" data-a="L" data-c="' + c + '" style="' + BTN + '">חשב שמאל</button><span data-lv="' + c + '" dir="ltr" style="min-width:28px;font-weight:800">?</span>'
        + '<button type="button" data-a="R" data-c="' + c + '" style="' + BTN + '">חשב ימין</button><span data-rv="' + c + '" dir="ltr" style="min-width:28px;font-weight:800">?</span>'
        + '<button type="button" data-a="S" data-c="' + c + '" style="' + BTN + '">זה פתרון</button>'
        + '<button type="button" data-a="N" data-c="' + c + '" style="' + BTN + '">לא פתרון</button>'
        + '<span data-vd="' + c + '" style="font-weight:800"></span></div>';
    });
    var box = ctx.extra(rows);

    function update() {
      var yes = 0, no = 0;
      C.forEach(function (c) {
        box.querySelector('[data-lv="' + c + '"]').textContent = calc[c].l ? String(lv(c)) : '?';
        box.querySelector('[data-rv="' + c + '"]').textContent = calc[c].r ? String(rv(c)) : '?';
        box.querySelector('[data-vd="' + c + '"]').textContent = verdict[c] == null ? '' : (verdict[c] ? 'פתרון' : 'לא פתרון');
        var ready = calc[c].l && calc[c].r && verdict[c] == null;
        ['S', 'N'].forEach(function (a) {
          var b = box.querySelector('[data-a="' + a + '"][data-c="' + c + '"]');
          b.setAttribute('aria-disabled', String(!ready));
          b.style.opacity = ready ? '1' : '0.5';
        });
        var tk = ctx.el('k' + c);
        if (verdict[c] === true) { tk.setAttribute('transform', 'translate(' + (60 + 45 * yes - HX[c]) + ',' + (66 - HY) + ')'); yes++; }
        else if (verdict[c] === false) { tk.setAttribute('transform', 'translate(' + (252 + 45 * no - HX[c]) + ',' + (66 - HY) + ')'); no++; }
        else tk.setAttribute('transform', '');
      });
      ctx.caption(m('5x \u2212 3 = 2x + 9'));
    }
    function decide(c, yes) {
      var truth = c === 4, pair = m(String(lv(c))) + ' מול ' + m(String(rv(c)));
      if (yes !== truth) {
        ctx.sfx('error');
        ctx.note(yes ? 'לא נכון: ' + pair + ', האגפים שונים ולכן אין שוויון.' : 'לא נכון: בהצבת ' + m('4') + ' שני האגפים ' + m('17') + ', ולכן זה כן פתרון.');
        return;
      }
      verdict[c] = yes; nDone++;
      ctx.sfx('correct');
      ctx.note(yes ? 'נכון: ' + m('17 = 17') + ', שני האגפים שווים.' : 'נכון: ' + pair + ', הם לא שווים.', 'good');
      update();
      if (nDone === 3 && !done) {
        done = true;
        ctx.burst(18);
        ctx.say('בודקים את שני האגפים, ורק כששניהם שווים המספר הוא פתרון.', { mood: 'happy', attn: true });
        ctx.solved();
      }
    }
    function act(a, c) {
      if (verdict[c] != null) return;
      if (a === 'L' || a === 'R') {
        calc[c][a.toLowerCase()] = true; ctx.sfx('tick'); update();
        ctx.note('x = ' + m(String(c)) + ': ' + (a === 'L' ? 'שמאל ' + m('5 \u00b7 ' + c + ' \u2212 3 = ' + lv(c)) : 'ימין ' + m('2 \u00b7 ' + c + ' + 9 = ' + rv(c))) + '.');
        return;
      }
      if (!calc[c].l || !calc[c].r) {
        ctx.sfx('error');
        ctx.note(!calc[c].l && !calc[c].r ? 'עוד לא חישבת אף אגף. חשב גם שמאל וגם ימין לפני שמחליטים.'
          : 'בדקת רק את האגף ה' + (calc[c].l ? 'שמאלי' : 'ימני') + '. צריך לחשב גם את האגף האחר ולהשוות.');
        return;
      }
      decide(c, a === 'S');
    }
    box.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('button') : null;
      if (b) act(b.getAttribute('data-a'), +b.getAttribute('data-c'));
    });
    box.addEventListener('keydown', function (ev) {
      var row = ev.target.closest ? ev.target.closest('[data-c]') : null;
      var k = ev.key.toLowerCase();
      if (row && (k === 's' || k === 'n')) { ev.preventDefault(); act(k.toUpperCase(), +row.getAttribute('data-c')); }
    });
    C.forEach(function (c) {
      dragToken(ctx, ctx.el('k' + c), HX[c], HY, function (x, y) {
        if (y < 120) act(x < 201 ? 'S' : 'N', c);
      });
    });
    ctx.register('rows', box);
    update();
    ctx.note('חשב את שני האגפים של כל מועמד, ואז גרור אותו לתיבה או לחץ על הכפתור. במקלדת: Tab, Enter, והקשים S ו־N.');
  }

  var steps = [
    {
      mode: 'intro',
      tA: 'בודקים אם מספר הוא פתרון', tM: '', tB: '',
      sub: 'פתרון של משוואה הוא מספר שמציבים במקום x וקיבלנו אותו ערך בשני האגפים.',
      tip: 'שלום, אני אליהו. לא מנחשים פתרון: מציבים, מחשבים את שני האגפים ומשווים.',
      emoji: '✅',
      eq: m('x + 4 = 9'),
      note: 'מציבים ' + m('5') + ' ומקבלים ' + m('5 + 4 = 9') + ', ולכן ' + m('5') + ' פתרון. מציבים ' + m('3') + ' ומקבלים ' + m('7') + ', לא ' + m('9') + '.',
      cue: 'לחץ כדי להתחיל',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'מכונת ההצבה',
      sub: 'גרור כרטיס לחריץ, או לחץ על כפתור "הצב", או עבור בטאב ולחץ Enter. נסה לפחות שני מספרים.',
      tip: 'הצב מספר במקום x וראה מה קורה בשני האגפים.',
      cue: 'הצב שני מספרים ומצא את הפתרון',
      cueDone: 'מצאת פתרון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'משוואה x ועוד ארבע שווה תשע עם חריץ ריק במקום x ושלושה כרטיסי מספרים: שלוש, חמש ושבע',
      nudge: { target: 'card5', text: 'גרור כרטיס לחריץ או לחץ על כפתור הצב.' },
      setup: machineScene
    },
    {
      mode: 'quiz',
      tA: 'מי מהמספרים הוא פתרון של ', tM: '2x + 3 = 11', tB: '?',
      sub: 'הצב כל מספר במקום x וחשב את האגף השמאלי.',
      tip: 'הצב כל מועמד: כפול שניים ועוד שלוש. מי נותן אחד עשר?',
      btn: 'המשך ←',
      win: 'נכון. הצבת ארבע נותנת אחד עשר בשני האגפים.',
      wrongSay: 'הצב במקום x וחשב. כפל קודם, ואז חיבור.',
      opts: [
        { t: '3', f: m('2 \u00b7 3 + 3 = 9') + ', ולא ' + m('11') + '. שלוש אינו פתרון.' },
        { t: '4', c: true, f: m('2 \u00b7 4 + 3 = 11') + ', שני האגפים שווים.' },
        { t: '5', f: m('2 \u00b7 5 + 3 = 13') + ', גדול מדי.' },
        { t: '7', f: m('2 \u00b7 7 + 3 = 17') + '. בחרת ' + m('7') + ' כי ' + m('7 + 4 = 11') + ', אבל המשוואה היא ' + m('2x') + ' ולא ' + m('x') + '.' }
      ],
      hints: ['הצב מספר ובדוק אם האגף השמאלי יוצא אחד עשר.', 'נסה את ארבע: ' + m('2 \u00b7 4') + ' ועוד שלוש.']
    },
    {
      mode: 'scene',
      tA: 'מחפשים פתרון',
      sub: 'גרור את הסמן על הציר, או לחץ על הכפתורים, או השתמש בחיצים ו־Enter. מצא איפה הפער נעלם.',
      tip: 'הזז את x ובדוק. הפער בין האגפים יגיד לך אם אתה קרוב.',
      cue: 'מצא x שבו שני האגפים שווים',
      cueDone: 'מצאת. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, 230],
      alt: 'ציר מספרים מאפס עד עשר עם סמן שמייצג את x, ומעליו המשוואה שלוש x פחות שתיים שווה שתיים x ועוד ארבע',
      nudge: { target: 'mk', text: 'גרור את הסמן או לחץ על כפתור פלוס.' },
      setup: lineScene
    },
    {
      mode: 'quiz',
      tA: 'האם ', tM: 'x = 5', tB: ' פתרון של ' + m('3x \u2212 2 = 2x + 4') + '?',
      sub: 'בדוק את שני האגפים בהצבת חמש.',
      tip: 'חשב כל אגף בנפרד ואז השווה.',
      btn: 'המשך ←',
      win: 'נכון. שמאל וימין שונים, ולכן חמש אינו פתרון.',
      wrongSay: 'חשב את שני האגפים בנפרד ואז השווה.',
      opts: [
        { t: 'לא פתרון: שמאל ' + m('13') + ' וימין ' + m('14'), c: true, f: m('3 \u00b7 5 \u2212 2 = 13') + ' ו־' + m('2 \u00b7 5 + 4 = 14') + '. הפתרון הוא ' + m('6') + ', שנותן ' + m('16') + ' בשני האגפים.' },
        { t: 'פתרון: שני האגפים ' + m('13'), f: 'אגף ימין הוא ' + m('2 \u00b7 5 + 4 = 14') + ', לא ' + m('13') + '. בדקת רק אגף אחד.' },
        { t: 'לא פתרון: שמאל ' + m('15') + ' וימין ' + m('14'), f: 'שכחת להפחית שתיים באגף שמאל: ' + m('15 \u2212 2 = 13') + '.' },
        { t: 'פתרון, כי בשמאל יצא מספר בין ' + m('10') + ' ל־' + m('20'), f: 'בודקים אם שני האגפים שווים, לא אם המספר נראה מתאים.' }
      ],
      hints: ['חשב ' + m('3 \u00b7 5 \u2212 2') + ' ואחר כך ' + m('2 \u00b7 5 + 4') + '.', 'אם שני הערכים שונים, זה לא פתרון.']
    },
    {
      mode: 'scene',
      tA: 'איזה מספר מתאים?',
      sub: 'גרור מספר למשוואה, או בחר מספר ומשוואה בכפתורים ולחץ אשר. גם התאמה שגויה תראה את שני האגפים.',
      tip: 'לכל משוואה יש מספר אחד מהשלושה שהוא פתרון שלה. הצב ובדוק.',
      cue: 'התאם מספר לכל שלוש המשוואות',
      cueDone: 'התאמת את כולן. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'שלוש משוואות בשורות ושלושה מספרים בתחתית: שניים, שלושה וחמישה, שצריך להתאים למשוואות',
      nudge: { target: 'numrow', text: 'בחר מספר ומשוואה ולחץ אשר.' },
      setup: matchScene
    },
    {
      mode: 'quiz',
      tA: 'באיזו משוואה ', tM: 'x = 3', tB: ' הוא פתרון?',
      sub: 'הצב שלוש בכל משוואה ובדוק את שני האגפים.',
      tip: 'הצב שלוש בכל אחת מהן וחשב.',
      btn: 'המשך ←',
      win: 'נכון. חמש כפול שלוש פחות ארבע הוא אחד עשר.',
      wrongSay: 'הצב שלוש וחשב את האגף השמאלי. כפל לפני חיסור.',
      opts: [
        { t: '5x \u2212 4 = 11', c: true, f: m('5 \u00b7 3 \u2212 4 = 11') + ', שני האגפים שווים.' },
        { t: '2x + 1 = 9', f: m('2 \u00b7 3 + 1 = 7') + ', לא ' + m('9') + '.' },
        { t: 'x + 6 = 10', f: m('3 + 6 = 9') + ', לא ' + m('10') + '.' },
        { t: '3x = 12', f: m('3 \u00b7 3 = 9') + ', לא ' + m('12') + '. אחד עשר ושתים עשרה היו מתקבלים עבור ' + m('x = 4') + '.' }
      ],
      hints: ['הצב ' + m('x = 3') + ' בכל משוואה בנפרד.', 'במשוואה הראשונה: ' + m('5 \u00b7 3') + ' פחות ארבע.']
    },
    {
      mode: 'scene',
      tA: 'שני אגפים, שלושה מועמדים',
      sub: 'חשב שמאל וימין לכל מועמד, ואז החלט: גרור לתיבה, לחץ על כפתור, או הקש S לפתרון ו־N ללא פתרון.',
      tip: 'אי אפשר להכריע לפני ששני האגפים חושבו.',
      cue: 'הכרע נכון על שלושת המועמדים',
      cueDone: 'הכרעת נכון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, 240],
      alt: 'שתי תיבות, פתרון ולא פתרון, ושלושה מספרים מועמדים: שניים, שלושה וארבעה, שגוררים לתיבה המתאימה',
      nudge: { target: 'rows', text: 'לחץ חשב שמאל וחשב ימין לפני שמחליטים.' },
      setup: sidesScene
    },
    {
      mode: 'quiz',
      tA: 'האם ', tM: 'x = \u22122', tB: ' פתרון של ' + m('3x + 5 = \u22121') + '?',
      sub: 'שים לב לסימן המינוס בהצבה.',
      tip: 'כפול שלוש קודם, ואז חבר חמש.',
      btn: 'המשך ←',
      win: 'נכון. גם מספר שלילי יכול להיות פתרון.',
      wrongSay: 'חשב צעד אחר צעד: שלוש כפול מינוס שתיים, ואז ועוד חמש.',
      opts: [
        { t: 'כן, שני האגפים ' + m('\u22121'), c: true, f: m('3 \u00b7 (\u22122) + 5 = \u22126 + 5 = \u22121') + ', וזה שווה לאגף הימני.' },
        { t: 'לא, כי אגף שמאל ' + m('11'), f: 'חישבת ' + m('3 \u00b7 2 = 6') + ' בלי המינוס. ' + m('3 \u00b7 (\u22122) = \u22126') + '.' },
        { t: 'לא, כי אגף שמאל ' + m('\u221211'), f: 'חיברת חמש בסימן שלילי: ' + m('\u22126 + 5 = \u22121') + ', לא ' + m('\u22126 \u2212 5') + '.' },
        { t: 'לא, כי מספר שלילי אינו יכול להיות פתרון', f: 'מספר שלילי יכול להיות פתרון. כאן ההצבה נותנת שוויון.' }
      ],
      hints: ['שלוש כפול מינוס שתיים הוא מספר שלילי.', 'חשב ' + m('\u22126 + 5') + ' ובדוק אם יצא ' + m('\u22121') + '.']
    },
    {
      mode: 'quiz',
      tA: 'שרה אומרת שהפתרון של ', tM: '2x + 3 = 11', tB: ' הוא ' + m('11') + '. מה נכון?',
      sub: 'הפתרון הוא המספר שמציבים, לא הערך של האגפים.',
      tip: 'הצב אחד עשר ובדוק אם האגף השמאלי נשאר אחד עשר.',
      btn: 'לסיכום ←',
      win: 'נכון. אחד עשר הוא ערך האגף, והפתרון הוא ארבע.',
      wrongSay: 'הצב את המספר שהיא אומרת במקום x ובדוק.',
      opts: [
        { t: 'היא טועה: ' + m('11') + ' הוא ערך האגף, והפתרון הוא ' + m('4'), c: true, f: 'הצבת ' + m('4') + ' נותנת ' + m('2 \u00b7 4 + 3 = 11') + '.' },
        { t: 'היא צודקת: ' + m('11') + ' מופיע במשוואה', f: 'הצבת ' + m('11') + ' נותנת ' + m('2 \u00b7 11 + 3 = 25') + ', לא ' + m('11') + '.' },
        { t: 'היא טועה: הפתרון הוא ' + m('8'), f: m('2 \u00b7 8 + 3 = 19') + ', לא ' + m('11') + '.' },
        { t: 'היא טועה: הפתרון הוא ' + m('14'), f: m('2 \u00b7 14 + 3 = 31') + '. ' + m('14') + ' הוא ' + m('11 + 3') + ', חיבור שאינו הפעולה הנכונה כאן.' }
      ],
      hints: ['הצב ' + m('x = 11') + ' וחשב את האגף השמאלי.', 'איזה מספר נותן ' + m('11') + ' כשכופלים בשתיים ומוסיפים שלוש?']
    },
    {
      mode: 'finish',
      tA: 'סיימת לבדוק פתרונות',
      sub: 'פתרון של משוואה הוא מספר שבהצבתו במקום x שני האגפים שווים. בודקים תמיד את שני האגפים.',
      tip: 'כל הכבוד. עכשיו אתה יודע לבדוק אם מספר הוא פתרון.',
      cue: 'אפשר לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'הצבה שמראה פתרון:',
      formula: m('x + 4 = 9, x = 5: 5 + 4 = 9')
    }
  ];

  window.NoamGame.boot({
    slug: 'bdikat-pitaron',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'הצבה במשוואה', math: '2x + 3 = 11' },
      { step: 4, name: 'בדיקת שני האגפים', math: '3x \u2212 2 = 2x + 4' },
      { step: 6, name: 'איזו משוואה מתאימה', math: '5x \u2212 4 = 11' },
      { step: 8, name: 'פתרון שלילי', math: '3x + 5 = \u22121' },
      { step: 9, name: 'פתרון לעומת ערך אגף', math: '2x + 3 = 11' }
    ]
  });
}());
