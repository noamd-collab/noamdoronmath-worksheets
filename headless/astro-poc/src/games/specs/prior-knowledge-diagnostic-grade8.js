/** אבחון כניסה לכיתה ח׳: ארבע מיומנויות מייצגות מכיתה ז׳, תחנות תיקון ובונוס קצר. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var BTN = 'min-width:48px;min-height:48px;font-size:20px;border-radius:12px;border:2px solid ' + PAL.main + ';background:#fff;color:' + PAL.main + ';cursor:pointer;font-family:Secular One,sans-serif;padding:4px 14px';
  function mathText(x, y, text, size, color, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 24) + '" fill="' + (color || PAL.ink) + '">' + text + '</text>';
  }
  function heText(x, y, text, size, color) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-size="' + (size || 16)
      + '" font-weight="700" fill="' + (color || PAL.ink) + '">' + text + '</text>';
  }
  function num(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }
  function pair(x, y) { return '(' + num(x) + ', ' + num(y) + ')'; }
  function fr(n, d) {
    return '<bdi dir="ltr" style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 5px;font-family:Secular One,sans-serif;line-height:1.2">'
      + '<span style="padding:0 5px;border-bottom:2px solid currentColor">' + n + '</span><span>' + d + '</span></bdi>';
  }
  /** Peers move focus with the arrow keys. */
  function nav(ctx, ids) {
    ids.forEach(function (id, i) {
      ctx.el(id).addEventListener('keydown', function (ev) {
        var d = ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? -1 : 0;
        if (!d || ev.defaultPrevented) return;
        ev.preventDefault();
        ctx.el(ids[(i + d + ids.length) % ids.length]).focus();
      });
    });
  }
  /** One card: drag it onto the drop area, or click, or Enter/Space. */
  function card(ctx, id, hx, hy, w, h, dropTest, act) {
    var node = ctx.el(id), moved = false, last = { x: 0, y: 0 };
    ctx.drag(node, {
      start: function () { moved = false; },
      move: function (x, y) { moved = true; last = { x: x, y: y }; node.setAttribute('transform', 'translate(' + (x - w / 2) + ' ' + (y - h / 2) + ')'); },
      end: function () {
        node.setAttribute('transform', 'translate(' + hx + ' ' + hy + ')');
        var hit = moved && dropTest(last.x, last.y);
        setTimeout(function () { moved = false; }, 60);
        if (hit) act();
      }
    });
    node.addEventListener('click', function () { if (!moved) act(); });
    node.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); act(); } });
  }
  function cardMarkup(id, x, y, w, h, label, aria, isMath) {
    return '<g id="' + id + '" transform="translate(' + x + ' ' + y + ')" tabindex="0" role="button" aria-label="' + aria + '" style="cursor:grab">'
      + '<rect width="' + w + '" height="' + h + '" rx="12" fill="#fff" stroke="' + PAL.main + '" stroke-width="2"/>'
      + (isMath ? mathText(w / 2, h / 2 + 9, label, 26) : heText(w / 2, h / 2 + 6, label, 17)) + '</g>';
  }

  /* תחנה 1: סדר פעולות */
  function orderScene(ctx) {
    var stage = 0;
    ctx.draw('<rect x="12" y="12" width="378" height="176" rx="16" fill="' + PAL.soft + '" stroke="' + PAL.line + '" stroke-width="2" stroke-dasharray="6 5"/>'
      + heText(201, 36, 'אזור החישוב: גרור לכאן כרטיס פעולה', 13, PAL.dark)
      + mathText(201, 80, '−2 + 3 · (−4)', 28, PAL.ink, 'r1') + mathText(201, 125, '', 28, PAL.dark, 'r2') + mathText(201, 170, '', 28, PAL.good, 'r3')
      + cardMarkup('cMul', 24, 206, 160, 56, 'כפל קודם', 'כרטיס כפל קודם; Enter או רווח מפעילים', false)
      + cardMarkup('cAdd', 218, 206, 160, 56, 'חיבור אחר כך', 'כרטיס חיבור אחר כך; Enter או רווח מפעילים', false));
    function act(kind) {
      if (kind === 'mul') {
        if (stage >= 1) { ctx.note('הכפל כבר נעשה. עכשיו נשאר החיבור.'); return; }
        stage = 1; ctx.el('r2').textContent = '= −2 + (−12)'; ctx.sfx('click');
        ctx.note('כפל קודם: ' + m('3 · (−4) = −12') + '. הסימן נשאר עם המכפלה.');
      } else {
        if (stage === 0) { ctx.sfx('error'); ctx.note('עוד לא. כפל קודם לחיבור. אם מחברים קודם ' + m('−2 + 3') + ', מחברים חלק מהמכפלה.'); return; }
        if (stage === 2) return;
        stage = 2; ctx.el('r3').textContent = '= −14'; ctx.set({ order: 2 });
        ctx.note('חיבור אחר כך: ' + m('−2 + (−12) = −14') + '. שני המחוברים שליליים, לכן הסכום שלילי.', 'good');
        ctx.sfx('correct'); ctx.burst(10); ctx.solved();
      }
    }
    card(ctx, 'cMul', 24, 206, 160, 56, function (x, y) { return y < 190; }, function () { act('mul'); });
    card(ctx, 'cAdd', 218, 206, 160, 56, function (x, y) { return y < 190; }, function () { act('add'); });
    nav(ctx, ['cMul', 'cAdd']);
    ctx.button('כפל קודם', function () { act('mul'); }, { id: 'bMul', target: 'bMul' });
    ctx.button('חיבור אחר כך', function () { act('add'); }, { id: 'bAdd' });
    ctx.caption(m('−2 + 3 · (−4)'));
    ctx.note('דוגמה פתורה. גרור כרטיס לאזור החישוב, או לחץ על הכרטיס או על הכפתור (Tab, Enter או רווח). קודם כפל.');
  }

  /* תחנה 2: כרטיסי איברים */
  function termsScene(ctx) {
    var cards = [{ l: '3x', k: 'x', x: 20 }, { l: '−6', k: 'n', x: 114 }, { l: '+2x', k: 'x', x: 208 }, { l: '+5', k: 'n', x: 302 }];
    var sel = -1, sorted = 0, busy = false, cnt = { x: 0, n: 0 }, ids = [];
    var s = heText(201, 24, 'בחר כרטיס, ואז מגש', 17)
      + '<rect x="12" y="130" width="184" height="180" rx="16" fill="' + PAL.soft + '" stroke="' + PAL.line + '" stroke-width="2"/>'
      + '<rect x="206" y="130" width="184" height="180" rx="16" fill="' + PAL.warmSoft + '" stroke="' + PAL.warm + '" stroke-width="2"/>'
      + heText(104, 157, 'מגש איברי איקס', 15) + heText(298, 157, 'מגש מספרים', 15)
      + mathText(104, 290, '', 19, PAL.dark, 'sumX') + mathText(298, 290, '', 19, PAL.ink, 'sumN');
    cards.forEach(function (c, k) { ids.push('t' + k); s += cardMarkup('t' + k, c.x, 50, 78, 64, c.l, 'כרטיס ' + c.l + '; Enter או רווח לבחירה; אחרי הבחירה חץ שמאלה למגש איקס וחץ ימינה למגש מספרים', true); });
    ctx.draw(s);
    function pick(k) {
      if (busy || cards[k].done) return;
      sel = k;
      cards.forEach(function (c, j) { ctx.el('t' + j).firstChild.setAttribute('stroke', j === k ? PAL.dark : c.done ? PAL.good : PAL.main); ctx.el('t' + j).firstChild.setAttribute('stroke-width', j === k ? '4' : '2'); });
      ctx.sfx('click'); ctx.note('בחרת ' + m(cards[k].l) + '. לאיזה מגש הוא שייך? מגש איקס: חץ שמאלה. מגש מספרים: חץ ימינה.');
    }
    function put(kind) {
      if (busy || sorted === 4) return;
      if (sel < 0) { ctx.note('קודם בחר כרטיס. אחר כך בחר מגש.'); return; }
      var c = cards[sel], k = sel;
      if (c.k !== kind) {
        ctx.sfx('error');
        ctx.note(c.k === 'x' ? m(c.l) + ' הוא איבר עם ' + m('x') + '. הוא לא מצטרף למספרים קבועים.' : m(c.l) + ' הוא מספר קבוע. הסימן שלו נשאר, והוא לא מצטרף לאיברי ' + m('x') + '.');
        return;
      }
      busy = true; ctx.busy(true);
      var node = ctx.el('t' + k), tx = (kind === 'x' ? 20 : 214) + cnt[kind] * 88;
      cnt[kind] += 1;
      ctx.tween(350, function (t) { var e = window.NoamGame.ez(t); node.setAttribute('transform', 'translate(' + (c.x + (tx - c.x) * e) + ' ' + (50 + 132 * e) + ')'); }).then(function () {
        c.done = true; sorted += 1; sel = -1; busy = false; ctx.busy(false);
        node.setAttribute('tabindex', '-1'); node.firstChild.setAttribute('stroke', PAL.good); node.firstChild.setAttribute('stroke-width', '2');
        if (sorted === 4) {
          ctx.el('sumX').textContent = '3x + 2x = 5x'; ctx.el('sumN').textContent = '−6 + 5 = −1';
          ctx.caption(m('3(x − 2) + 2x + 5 = 5x − 1'));
          ctx.note('כינסת רק איברים דומים. ' + m('−6') + ' שמר על המינוס, ולכן ' + m('−6 + 5 = −1') + '.', 'good');
          ctx.sfx('correct'); ctx.burst(12); ctx.solved();
        } else ctx.note('מיון נכון. בחר את הכרטיס הבא.', 'good');
      });
    }
    cards.forEach(function (c, k) {
      var node = ctx.el('t' + k), w = 78, h = 64, last = { x: 0, y: 0 }, moved = false;
      ctx.drag(node, {
        start: function () { moved = false; pick(k); },
        move: function (x, y) { moved = true; last = { x: x, y: y }; node.setAttribute('transform', 'translate(' + (x - w / 2) + ' ' + (y - h / 2) + ')'); },
        end: function () {
          if (!moved || c.done) return;
          node.setAttribute('transform', 'translate(' + c.x + ' 50)');
          if (last.y > 120) put(last.x < 201 ? 'x' : 'n');
          setTimeout(function () { moved = false; }, 60);
        }
      });
      node.addEventListener('click', function () { if (!moved) pick(k); });
      node.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(k); return; }
        var d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        ev.preventDefault();
        if (sel === k) { put(d < 0 ? 'x' : 'n'); return; }
        for (var i = 1; i <= 4; i++) { var j = (k + d * i + 8) % 4; if (!cards[j].done) { ctx.el('t' + j).focus(); break; } }
      });
    });
    ctx.button('למגש איברי ' + m('x'), function () { put('x'); }, { id: 'toX', target: 'toX' });
    ctx.button('למגש המספרים', function () { put('n'); }, { id: 'toN', ghost: true });
    ctx.caption(m('3x − 6 + 2x + 5'));
    ctx.note('כל כרטיס שומר על הסימן שלו. אפשר לגרור כרטיס למגש, ללחוץ על הכרטיס ועל כפתור המגש, או Tab, Enter ואז חיצים.');
  }

  /* תחנה 3: מכנה משותף */
  function barsScene(ctx) {
    var n = 4, done = false, X0 = 30, W = 342;
    function sx(v) { return 40 + (v - 2) * 32.2; }
    ctx.draw(heText(201, 28, 'אחד חלקי ארבע', 15) + heText(201, 98, 'שני שלישים', 15) + '<g id="bars"></g>'
      + '<path d="M40 190 H362" stroke="' + PAL.line + '" stroke-width="6" stroke-linecap="round"/>'
      + '<g id="nh" tabindex="0" role="slider" aria-label="מספר החלקים בכל פס" aria-valuemin="2" aria-valuemax="12" aria-valuenow="4" style="cursor:grab">'
      + '<circle r="30" fill="transparent"/><circle r="14" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>');
    var box = ctx.extra('');
    var node = ctx.el('nh');
    function render() {
      var a = n % 4 === 0, b = n % 3 === 0, g = '', i;
      [[36, 1 / 4, PAL.warm], [106, 2 / 3, PAL.main]].forEach(function (r) {
        g += '<rect x="' + X0 + '" y="' + r[0] + '" width="' + W + '" height="38" rx="6" fill="#fff" stroke="' + PAL.ink + '" stroke-width="2"/>'
          + '<rect x="' + X0 + '" y="' + r[0] + '" width="' + (W * r[1]) + '" height="38" rx="6" fill="' + r[2] + '" fill-opacity=".45"/>';
        for (i = 1; i < n; i++) g += '<path d="M' + (X0 + i * W / n) + ' ' + r[0] + ' v38" stroke="' + PAL.ink + '" stroke-width="1.5"/>';
      });
      ctx.el('bars').innerHTML = g;
      node.setAttribute('transform', 'translate(' + sx(n) + ' 190)');
      node.setAttribute('aria-valuenow', String(n));
      node.setAttribute('aria-valuetext', n + ' חלקים');
      var h = '<div dir="ltr" style="text-align:center;font-size:20px;line-height:2">' + fr(1, 4) + ' = ' + (a ? fr(n / 4, n) : '?') + ' &nbsp; ' + fr(2, 3) + ' = ' + (b ? fr(2 * n / 3, n) : '?');
      if (a && b) h += '<br>' + fr(n / 4, n) + ' + ' + fr(2 * n / 3, n) + ' = ' + fr(n / 4 + 2 * n / 3, n);
      ctx.extra(h + '</div>');
      ctx.caption(m('n = ' + n));
      if (a && b) {
        if (!done) {
          done = true; ctx.set({ common: n });
          ctx.note('בשני הפסים הקווים נופלים בדיוק על קצה המילוי. ' + m('3 + 8 = 11') + ' חלקים מתוך ' + m('12') + '. מחברים רק מונים, והמכנה נשאר.', 'good');
          ctx.sfx('correct'); ctx.burst(12); ctx.solved();
        }
      } else ctx.note('בפס העליון הקצה נופל על קו: ' + (a ? 'כן' : 'לא') + '. בפס התחתון: ' + (b ? 'כן' : 'לא') + '. נדרש מספר חלקים שמתאים לשניהם.');
    }
    function set(v) { n = Math.max(2, Math.min(12, v)); ctx.sfx('tick'); render(); }
    node.addEventListener('keydown', function (ev) {
      var d = ev.key === 'ArrowRight' || ev.key === 'ArrowUp' ? 1 : ev.key === 'ArrowLeft' || ev.key === 'ArrowDown' ? -1 : 0;
      if (d) { ev.preventDefault(); set(n + d); }
    });
    ctx.drag(node, { move: function (x) { var v = Math.round((x - 40) / 32.2) + 2; if (v !== n) set(v); } });
    ctx.button('פחות חלקים', function () { set(n - 1); }, { id: 'fewer', ghost: true });
    ctx.button('יותר חלקים', function () { set(n + 1); }, { id: 'more', target: 'more' });
    box.setAttribute('role', 'status');
    render();
    ctx.note('חלק את שני הפסים לאותו מספר חלקים. גרור את העיגול, השתמש בכפתורים, או Tab אל העיגול וחצים.');
  }

  /* תחנה 4: צירים */
  function planeScene(ctx) {
    var x = 0, y = 0, done = false, O = 201, OY = 150, U = 26, i;
    function px(v) { return O + U * v; }
    function py(v) { return OY - U * v; }
    var g = '';
    for (i = -5; i <= 5; i++) {
      g += '<path d="M' + px(i) + ' ' + py(5) + ' V' + py(-5) + ' M' + px(-5) + ' ' + py(i) + ' H' + px(5) + '" stroke="' + (i ? PAL.line : PAL.ink) + '" stroke-width="' + (i ? 1 : 2.5) + '"/>';
      if (i) g += '<text x="' + px(i) + '" y="' + (OY + 15) + '" text-anchor="middle" direction="ltr" font-size="10" fill="' + PAL.ink + '">' + num(i) + '</text>'
        + '<text x="' + (O - 6) + '" y="' + (py(i) + 4) + '" text-anchor="end" direction="ltr" font-size="10" fill="' + PAL.ink + '">' + num(i) + '</text>';
    }
    ctx.draw(g + '<text x="' + (px(5) + 4) + '" y="' + (OY - 6) + '" font-size="14" fill="' + PAL.ink + '">x</text><text x="' + (O + 8) + '" y="' + (py(5) - 4) + '" font-size="14" fill="' + PAL.ink + '">y</text>'
      + '<g id="pp" tabindex="0" role="button" style="cursor:grab"><circle r="30" fill="transparent"/><circle r="10" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/>'
      + '<text x="14" y="-10" font-size="16" font-weight="700" fill="' + PAL.main + '">P</text></g>');
    var node = ctx.el('pp');
    var keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    var dirs = [['ArrowLeft', '←', 'שמאלה'], ['ArrowRight', '→', 'ימינה'], ['ArrowUp', '↑', 'למעלה'], ['ArrowDown', '↓', 'למטה']];
    var box = ctx.extra('<div dir="ltr" style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' + dirs.map(function (d) {
      return '<button type="button" data-k="' + d[0] + '" aria-label="הזז את P יחידה אחת ' + d[2] + '" style="' + BTN + '">' + d[1] + '</button>';
    }).join('') + '</div>');
    function render() {
      node.setAttribute('transform', 'translate(' + px(x) + ' ' + py(y) + ')');
      node.setAttribute('aria-label', 'הנקודה P, איקס ' + num(x) + ', וואי ' + num(y) + '. חיצים להזזה, Enter או רווח לבדיקה');
      ctx.caption(m('P' + pair(x, y)));
    }
    function go(k) {
      if (done) return;
      x = Math.max(-5, Math.min(5, x + keys[k][0])); y = Math.max(-5, Math.min(5, y + keys[k][1]));
      ctx.sfx('tick'); render();
    }
    function check() {
      if (done) return;
      if (x === -5 && y === -2) {
        done = true;
        ctx.note('נכון. ' + m('x = −5') + ' קודם: 5 שמאלה. ' + m('y = −2') + ' אחר כך: 2 למטה. שני הסימנים שליליים, לכן רביע שלישי.', 'good');
        ctx.sfx('correct'); ctx.burst(12); ctx.solved();
      } else {
        ctx.sfx('error');
        ctx.note((x === -2 && y === -5 ? 'החלפת את הסדר. ' : '') + 'P נמצאת עכשיו ב־' + m(pair(x, y)) + '. צריך 5 שמאלה ו־2 למטה: איקס קודם, אחר כך וואי, והסימנים קובעים צד.');
      }
    }
    box.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { go(b.getAttribute('data-k')); }); });
    node.addEventListener('keydown', function (ev) {
      if (keys[ev.key]) { ev.preventDefault(); go(ev.key); } else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); check(); }
    });
    ctx.drag(node, { move: function (px2, py2) { if (!done) { x = Math.max(-5, Math.min(5, Math.round((px2 - O) / U))); y = Math.max(-5, Math.min(5, Math.round((OY - py2) / U))); render(); } } });
    ctx.button('בדוק את הנקודה', check, { id: 'chk', target: 'chk' });
    render();
    ctx.note('דוגמה פתורה: הזז את P אל ' + m('(−5, −2)') + ', כלומר 5 שמאלה ו־2 למטה. גרור, לחץ על כפתורי הכיוון, או Tab אל P וחצים. Enter, רווח או כפתור הבדיקה בודקים.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'אבחון כניסה לכיתה ח׳', sub: 'מה זוכרים מכיתה ז׳?',
      tip: 'זה לא מבחן. אני רוצה לדעת מה כבר חזק ומה כדאי לחזק.',
      emoji: '🧭', eq: m('−5 + 3 · (−2)'),
      note: 'ארבע שאלות על ארבע מיומנויות מייצגות, ואחרי כל אחת תחנת תיקון קצרה. זה אבחון מדגמי: הוא לא ציון ולא מיפוי מלא של כיתה ז׳. כל פעולה אפשרית בגרירה, בכפתורי המסך או במקלדת: Tab לעבור, Enter או רווח לבחור, חיצים להזיז.',
      cue: 'מוכנים? אפשר להתחיל', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'quiz', tA: 'חשב', tM: '−5 + 3 · (−2)', sub: 'איזו תוצאה נכונה?',
      tip: 'נתחיל בסדר פעולות עם מספרים שליליים. בחר בלחיצה, או Tab ו־Enter.', btn: 'לתחנת התיקון ←',
      win: 'בדיוק. כפל קודם, ואחר כך חיבור עם סימן.', wrongSay: 'בדוק איזו פעולה באה קודם, ומה סימן המכפלה.',
      opts: [
        { t: '−11', c: true, f: 'קודם ' + m('3 · (−2) = −6') + ', ואז ' + m('−5 + (−6) = −11') + '.' },
        { t: '4', f: 'חיברת קודם ' + m('−5 + 3 = −2') + ' ואז כפלת ב־' + m('−2') + '. כפל קודם לחיבור.' },
        { t: '1', f: 'איבדת את סימן המכפלה: ' + m('3 · (−2)') + ' שלילי, לא ' + m('6') + '. אחרת היה ' + m('−5 + 6 = 1') + '.' },
        { t: '11', f: 'הגודל נכון והסימן שגוי. שני המחוברים שליליים, ולכן הסכום שלילי.' }
      ],
      hints: ['איזו פעולה נעשית קודם: חיבור או כפל?', 'חשב קודם את ' + m('3 · (−2)') + ' ובדוק את הסימן.', 'מהי המכפלה? עכשיו חבר אותה ל־' + m('−5') + '.']
    },
    {
      mode: 'scene', tA: 'תחנת תיקון: סדר פעולות', sub: 'כפל קודם, אחר כך חיבור.',
      tip: 'נעבור על דוגמה פתורה. גרור כרטיס, או השתמש בכפתורים.',
      cue: 'אפשר לפתור את הדוגמה, או להמשיך', cueDone: 'סדר הפעולות הושלם ←', btn: 'לשאלה הבאה ←', needDone: false,
      aspect: [402, 270], alt: 'שורת חישוב עם מינוס שלוש כפול מינוס ארבע, אזור גרירה וכרטיסי כפל קודם וחיבור אחר כך.',
      nudge: { target: 'bMul', text: 'לחץ על כפל קודם.' }, setup: orderScene
    },
    {
      mode: 'quiz', tA: 'פתח סוגריים וכנס', tM: '3(x − 2) + 2x + 5', sub: 'מהו הביטוי הפשוט?',
      tip: 'המכפיל שבחוץ פועל על כל איבר בסוגריים.', btn: 'לתחנת התיקון ←',
      win: 'נכון. פילוג על שני האיברים, וכינוס רק של איברים דומים.', wrongSay: 'בדוק את שני האיברים בסוגריים ואת הסימן של כל אחד.',
      opts: [
        { t: '5x − 1', c: true, f: m('3x − 6 + 2x + 5 = 5x − 1') + '. הסימן של ' + m('−6') + ' נשמר.' },
        { t: '5x + 3', f: 'כפלת רק את ' + m('x') + ': קיבלת ' + m('3x − 2') + '. גם ' + m('−2') + ' צריך להיות מוכפל ב־' + m('3') + '.' },
        { t: '5x + 11', f: m('3 · (−2)') + ' הוא ' + m('−6') + ', לא ' + m('+6') + '. סימן שגוי הופך את הסוף ל־' + m('+11') + '.' },
        { t: '6x − 1', f: 'כינוס שגוי: ' + m('3x + 2x') + ' הוא ' + m('5x') + ', לא ' + m('6x') + '. מחברים מקדמים.' }
      ],
      hints: ['כל איבר בסוגריים מוכפל ב־' + m('3') + '.', 'פתח: ' + m('3x') + ' ועוד ' + m('3 · (−2)') + '. מה הסימן?', 'עכשיו כנס ' + m('x') + ' עם ' + m('x') + ' ומספרים עם מספרים.']
    },
    {
      mode: 'scene', tA: 'תחנת תיקון: כרטיסי איברים', sub: 'מיון איברים דומים בלי לאבד סימן.',
      tip: 'כל כרטיס נושא את הסימן שלו. מיין למגש הנכון.',
      cue: 'מיין את ארבעת הכרטיסים, או המשך', cueDone: 'הכינוס הושלם ←', btn: 'לשאלה הבאה ←', needDone: false,
      aspect: [402, 320], alt: 'ארבעה כרטיסי איברים, שלוש איקס, מינוס שש, ועוד שתי איקס, ועוד חמש, ושני מגשים: איברי איקס ומספרים.',
      nudge: { target: 'toX', text: 'בחר כרטיס, ואז מגש.' }, setup: termsScene
    },
    {
      mode: 'quiz', tA: 'חשב: אחד חלקי ארבע ועוד שני שלישים', sub: 'השברים מוצגים מעל. איזו תוצאה נכונה?',
      tip: 'כדי לחבר שברים צריך מכנה משותף.', btn: 'לתחנת התיקון ←',
      win: 'בדיוק. מכנה משותף, ואז חיבור מונים בלבד.', wrongSay: 'בדוק אם הבאת את שני השברים לאותו מכנה.',
      aspect: [402, 110], alt: 'אחד חלקי ארבע ועוד שני חלקי שלוש, כשהמונה מעל המכנה.',
      setup: function (ctx) {
        var t = function (x, y, s) { return mathText(x, y, s, 34); };
        ctx.draw(t(75, 45, '1') + '<path d="M55 58 H95" stroke="' + PAL.ink + '" stroke-width="3"/>' + t(75, 95, '4') + t(150, 72, '+')
          + t(225, 45, '2') + '<path d="M205 58 H245" stroke="' + PAL.ink + '" stroke-width="3"/>' + t(225, 95, '3') + t(300, 72, '= ?'));
      },
      opts: [
        { t: 'אחד עשר חלקי שתים עשרה', c: true, f: 'אחד חלקי ארבע הוא שלושה חלקי שתים עשרה, ושני שלישים הם שמונה חלקי שתים עשרה. ' + m('3 + 8 = 11') + ', והמכנה נשאר ' + m('12') + '.' },
        { t: 'שלושה חלקי שבע', f: 'חיברת מונים ומכנים: ' + m('1 + 2 = 3') + ' ו־' + m('4 + 3 = 7') + '. כך אי אפשר לחבר שברים. קודם מכנה משותף.' },
        { t: 'אחד חלקי שש', f: 'כפלת: שלושה חלקי שתים עשרה כפול שני שלישים הוא שני חלקי שתים עשרה, כלומר אחד חלקי שש. כאן מבקשים חיבור.' },
        { t: 'תשעה חלקי שתים עשרה', f: 'המרת שני שלישים לשישה חלקי שתים עשרה, אבל זה חצי. ' + m('12 ÷ 3 = 4') + ' ו־' + m('2 · 4 = 8') + ', לכן שמונה.' }
      ],
      hints: ['איזה מכנה מתחלק גם ב־' + m('4') + ' וגם ב־' + m('3') + '?', 'הבא שני שברים למכנה ' + m('12') + '.', 'אחרי מכנה משותף, חבר רק את המונים.']
    },
    {
      mode: 'scene', tA: 'תחנת תיקון: מכנה משותף', sub: 'שני פסים באותו אורך, אותו מספר חלקים.',
      tip: 'שנה את מספר החלקים עד שהקצוות נופלים על קווים.',
      cue: 'מצא מספר חלקים משותף, או המשך', cueDone: 'מצאת מכנה משותף ←', btn: 'לשאלה הבאה ←', needDone: false,
      aspect: [402, 230], alt: 'שני פסי שבר שווי אורך, אחד חלקי ארבע ושני שלישים, וסרגל לבחירת מספר החלקים.',
      nudge: { target: 'more', text: 'הגדל את מספר החלקים.' }, setup: barsScene
    },
    {
      mode: 'quiz', tA: 'מצא את הזוג הסדור של P', sub: 'P נמצאת ' + m('4') + ' יחידות ימינה מציר ' + m('y') + ' ו־' + m('3') + ' יחידות מתחת לציר ' + m('x') + '.',
      tip: 'קודם איקס, אחר כך וואי. הסימנים קובעים את הצד.', btn: 'לתחנת התיקון ←',
      win: 'נכון. ימינה חיובי, למטה שלילי, ולכן רביע רביעי.', wrongSay: 'בדוק את הסדר ואת הסימן של כל קואורדינטה.',
      opts: [
        { t: '(4, −3)', c: true, f: 'איקס קודם: ימינה חיובי, ' + m('x = 4') + '. וואי אחר כך: למטה שלילי, ' + m('y = −3') + '. רביע רביעי.' },
        { t: '(−3, 4)', f: 'החלפת סדר. איקס הוא הראשון, ו־' + m('4') + ' ימינה הוא האיקס.' },
        { t: '(4, 3)', f: 'איבדת את הסימן של וואי. הנקודה מתחת לציר ' + m('x') + ', לכן ' + m('y = −3') + '.' },
        { t: '(−4, 3)', f: 'הפכת את שני הסימנים. ' + m('(−4, 3)') + ' היא 4 שמאלה ו־3 למעלה, ברביע שני.' }
      ],
      hints: ['ימינה או שמאלה קובע את האיקס. מה הסימן?', 'מעל או מתחת לציר ' + m('x') + ' קובע את הוואי.', 'כתוב קודם איקס ואז וואי: ' + m('(x, y)') + '.']
    },
    {
      mode: 'scene', tA: 'תחנת תיקון: צירים', sub: 'מוצאים נקודה לפי ימינה, שמאלה, למעלה ולמטה.',
      tip: 'הזז את P בגרירה, בכפתורי כיוון או בחיצים.',
      cue: 'הזז את P ובדוק, או המשך', cueDone: 'הנקודה נמצאה ←', btn: 'לסיכום ←', needDone: false,
      aspect: [402, 300], alt: 'מערכת צירים מאיקס מינוס חמש עד חמש ומוואי מינוס חמש עד חמש, עם נקודה P שאפשר להזיז.',
      nudge: { target: 'chk', text: 'הזז את P ואז בדוק.' }, setup: planeScene
    },
    {
      mode: 'finish', tA: 'סיימת את אבחון הכניסה',
      sub: 'משוב משחקי על ניסיונות ורמזים בארבע מיומנויות מייצגות. לא ציון, ולא מיפוי מלא של כיתה ז׳.',
      tip: 'סיימנו. הנה מה שנראה יציב ומה כדאי לחזק. אפשר גם לפתוח את הבונוס.',
      cue: 'אפשר לתרגל שוב או לפתוח את הבונוס', btn: 'שחק שוב ↻', finalLead: 'כללים לזכור:',
      formula: 'קודם כפל · כל איבר בסוגריים · מכנה משותף · איקס קודם'
    }
  ];

  var bonusItems = [
    { n: 'סדר פעולות', r: 'חוק הסימנים וסדר הפעולות', q: 'חשב ' + m('6 − 2 · (−4)'), a: 2, o: [
      ['−16', 'חיברת קודם: ' + m('(6 − 2) · (−4) = −16') + '. כפל קודם.'],
      ['−2', 'המכפלה ' + m('2 · (−4)') + ' היא ' + m('−8') + '. ' + m('6 − (−8) = 14') + ', לא ' + m('6 − 8') + '.'],
      ['14', m('2 · (−4) = −8') + ' ואז ' + m('6 − (−8) = 14') + '.']] },
    { n: 'פילוג וכינוס', r: 'פילוג וכינוס איברים דומים', q: 'פשט ' + m('5(x − 1) + 2x + 3'), a: 0, o: [
      ['7x − 2', m('5x − 5 + 2x + 3 = 7x − 2') + '.'],
      ['7x + 2', 'כפלת רק את ' + m('x') + ': ' + m('5x − 1') + '. גם ' + m('−1') + ' מוכפל ב־' + m('5') + '.'],
      ['7x + 8', m('5 · (−1) = −5') + ', לא ' + m('+5') + '. אז ' + m('−5 + 3 = −2') + '.']] },
    { n: 'חיבור שברים', r: 'חיבור שברים ומכנה משותף', q: 'חשב: חצי ועוד רבע', a: 1, o: [
      ['שניים חלקי שש', 'חיברת מונים ומכנים. קודם מכנה משותף.'],
      ['שלושה חלקי ארבע', 'חצי הוא שני רבעים, ולכן שני רבעים ועוד רבע הם שלושה רבעים.'],
      ['אחד חלקי שמונה', 'כפלת את המכנים. כאן מחברים, והמכנה המשותף הוא ארבע.']] },
    { n: 'זוג סדור', r: 'זוג סדור ורביעים', q: 'נקודה נמצאת 2 שמאלה מציר ' + m('y') + ' ו־5 מעל ציר ' + m('x') + '. מהו הזוג הסדור?', a: 2, o: [
      ['(5, −2)', 'החלפת סדר וסימן. איקס הוא הראשון: שמאלה שלילי.'],
      ['(2, 5)', 'שמאלה שלילי, לכן ' + m('x = −2') + '.'],
      ['(−2, 5)', 'איקס קודם: שמאלה ' + m('−2') + '. וואי: מעל ' + m('5') + '. רביע שני.']] },
    { n: 'יחס', r: 'יחס וחלוקה', q: 'מחלקים ' + m('40') + ' ש״ח ביחס ' + m('3:5') + '. כמה מקבל הגדול?', a: 0, o: [
      ['25 ש״ח', 'יש ' + m('3 + 5 = 8') + ' חלקים, שווי חלק ' + m('40 ÷ 8 = 5') + '. הגדול: ' + m('5 · 5 = 25') + '.'],
      ['15 ש״ח', 'זה הקטן: ' + m('3 · 5 = 15') + '. שאלו על הגדול.'],
      ['24 ש״ח', 'לקחת שלוש חמישיות מ־40, אבל החלקים הם 3 מתוך 8 כולם.']] },
    { n: 'משוואה', r: 'פתרון משוואה', q: 'פתור ' + m('2x + 7 = 19'), a: 1, o: [
      ['12', m('2x = 12') + ', ועוד צריך לחלק ב־' + m('2') + '.'],
      ['6', m('2x = 19 − 7 = 12') + ', ולכן ' + m('x = 6') + '.'],
      ['13', 'העברת איבר חייבת להפוך סימן: ' + m('2x = 19 − 7') + ', לא ' + m('19 + 7') + '.']] }
  ];

  window.NoamGame.boot({
    slug: 'prior-knowledge-diagnostic-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 1, name: 'סדר פעולות עם סימן', math: '−5 + 3 · (−2)' },
      { step: 3, name: 'פילוג וכינוס', math: '3(x − 2) + 2x + 5' },
      { step: 5, name: 'חיבור שברים', math: '' },
      { step: 7, name: 'זוג סדור ורביע', math: '(4, −3)' }
    ],
    bonus: {
      label: 'בונוס: ששה תחומים', closeLabel: 'סגור את הבונוס', hint: 'ענה על שישה פריטים קצרים ובחר מה לחזק.',
      setup: function (box, ctx) {
        var idx = 0, first = [], tried = false;
        var wrap = document.createElement('div');
        wrap.style.cssText = 'display:flex;flex-direction:column;gap:10px';
        box.appendChild(wrap);
        function show() {
          if (idx >= bonusItems.length) { summary(); return; }
          var it = bonusItems[idx];
          tried = false;
          wrap.innerHTML = '<div class="bTitle">פריט ' + (idx + 1) + ' מתוך ' + bonusItems.length + ': ' + it.n + '</div><div class="bSub">' + it.q.replace(/\u2066([^\u2069]*)\u2069/g, '<bdi dir="ltr">$1</bdi>') + '</div>'
            + '<div id="bOpts" style="display:flex;flex-direction:column;gap:8px"></div><div class="bOk" id="bFb" role="status" aria-live="polite" hidden></div>';
          var list = wrap.querySelector('#bOpts');
          it.o.forEach(function (o, k) {
            var b = document.createElement('button');
            b.type = 'button'; b.dir = /[\u05D0-\u05EA]/.test(o[0]) ? 'rtl' : 'ltr'; b.textContent = o[0];
            b.style.cssText = BTN + ';width:100%';
            b.addEventListener('click', function () {
              var fb = wrap.querySelector('#bFb');
              fb.hidden = false;
              fb.innerHTML = '';
              fb.append(k === it.a ? 'נכון. ' : 'נסה שוב: ');
              o[1].split(/[\u2066\u2069]/).forEach(function (part, j) {
                if (j % 2) { var bd = document.createElement('bdi'); bd.dir = 'ltr'; bd.textContent = part; fb.append(bd); } else fb.append(part);
              });
              fb.style.color = k === it.a ? PAL.good : '#c2234b';
              if (k === it.a) {
                if (first[idx] === undefined) first[idx] = !tried;
                ctx.sfx('correct');
                list.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
                var nx = document.createElement('button');
                nx.type = 'button'; nx.className = 'bDice'; nx.textContent = idx + 1 < bonusItems.length ? 'הפריט הבא ←' : 'לסיכום ←';
                nx.addEventListener('click', function () { idx += 1; show(); });
                wrap.appendChild(nx);
                nx.focus();
              } else { tried = true; first[idx] = false; b.disabled = true; ctx.sfx('error'); }
            });
            list.appendChild(b);
          });
        }
        function summary() {
          var html = '<div class="bTitle">מה כדאי לחזק?</div><div class="bSub">זה משוב על ניסיון ראשון בלבד, לא ציון.</div>';
          bonusItems.forEach(function (it, k) {
            html += '<div style="font-size:14px;line-height:1.6">' + it.n + ': ' + (first[k] ? 'נראה יציב בפריט זה.' : 'מומלץ לחזק: ' + it.r + ' מכיתה ז׳.') + '</div>';
          });
          wrap.innerHTML = html + '<button type="button" class="bDice" id="bAgain">בונוס מההתחלה ↻</button>';
          wrap.querySelector('#bAgain').addEventListener('click', function () { idx = 0; first = []; show(); });
        }
        show();
      }
    }
  });
}());
