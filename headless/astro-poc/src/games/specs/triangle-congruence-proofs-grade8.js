/**
 * הוכחות בחפיפת משולשים — אליהו: נימוק לכל שורה, סדר ההתאמה, ומסקנה מהחפיפה.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var INK = PAL.ink, MAIN = PAL.main, SOFT = PAL.soft, LINE = PAL.line;
  var WARM = '#f59e0b', GOOD = '#1d7a46', BAD = '#b91c1c', MUTED = '#475569';
  var BTN = 'min-width:44px;min-height:44px;padding:8px 12px;border-radius:12px;font:inherit;font-weight:700;cursor:pointer;'
    + 'border:2px solid ' + LINE + ';background:#fff;color:' + INK + ';';

  function bdi(t) { return '<bdi dir="ltr">' + t + '</bdi>'; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function svgText(x, y, text, size, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 16)
      + '" font-weight="700" fill="' + (colour || INK) + '" text-anchor="middle">' + text + '</text>';
  }
  function tick(ax, ay, bx, by, n) {
    var dx = bx - ax, dy = by - ay, len = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / len, uy = dy / len, nx = -uy * 8, ny = ux * 8, out = '';
    for (var k = 0; k < n; k++) {
      var cx = (ax + bx) / 2 + ux * (k * 7 - (n - 1) * 3.5), cy = (ay + by) / 2 + uy * (k * 7 - (n - 1) * 3.5);
      out += '<line x1="' + (cx - nx) + '" y1="' + (cy - ny) + '" x2="' + (cx + nx) + '" y2="' + (cy + ny)
        + '" stroke="' + MAIN + '" stroke-width="3.5" stroke-linecap="round"/>';
    }
    return out;
  }
  function seg(a, b, dash) {
    return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"'
      + (dash ? ' stroke-dasharray="8 5"' : '') + '/>';
  }
  function poly(pts) {
    return '<polygon points="' + pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '" fill="' + SOFT + '" stroke="none"/>';
  }
  /* קשת זווית בקודקוד V בין הכיוונים Q ו־R */
  function arc(V, Q, R, r) {
    function u(P) { var dx = P[0] - V[0], dy = P[1] - V[1], d = Math.sqrt(dx * dx + dy * dy) || 1; return [dx / d, dy / d]; }
    var u1 = u(Q), u2 = u(R), cross = u1[0] * u2[1] - u1[1] * u2[0];
    return '<path d="M' + (V[0] + u1[0] * r).toFixed(1) + ' ' + (V[1] + u1[1] * r).toFixed(1) + ' A' + r + ' ' + r + ' 0 0 ' + (cross > 0 ? 1 : 0)
      + ' ' + (V[0] + u2[0] * r).toFixed(1) + ' ' + (V[1] + u2[1] * r).toFixed(1) + '" fill="none" stroke="' + WARM + '" stroke-width="3"/>';
  }
  function keyDir(e) {
    return (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ? -1 : 0;
  }

  /* סצנה 1: נימוק לכל שורה, ואז בחירת המשפט */
  var ROWS1 = [
    { claim: 'AB = AC', ok: 0, o: [['נתון'], ['צלע משותפת', 'AB שייכת רק למשולש ABD. צלע משותפת היא קטע ששייך לשני המשולשים.'],
      ['זוויות קודקודיות', 'זוויות קודקודיות עוסקות בזוויות ולא באורכי צלעות.'], ['נראה שווה בשרטוט', 'נראה שווה אינו נימוק. רק נתון או משפט.']] },
    { claim: 'BD = CD', ok: 0, o: [['נתון'], ['צלע משותפת', 'BD שייכת רק ל־ΔABD ו־CD רק ל־ΔACD. אלה שתי צלעות שונות.'],
      ['מקבילים', 'אין כאן ישרים מקבילים, וגם מקבילים נותנים זוויות ולא אורכים.'], ['נראה שווה בשרטוט', 'נראה שווה אינו נימוק. הנימוק הוא שזה כתוב בנתון.']] },
    { claim: 'AD = AD', ok: 1, o: [['נתון', 'AD = AD אינו נתון. הנתון מציין רק AB = AC ו־BD = CD.'], ['צלע משותפת'],
      ['זוויות קודקודיות', 'אין כאן זוויות. AD היא קטע אחד ששייך לשני המשולשים.'], ['מקבילים', 'לא נתונים ישרים מקבילים, ומקבילים אינם נותנים שוויון של קטע לעצמו.']] },
    { claim: 'ΔABD ≅ ΔACD', ok: 0, o: [['צ.צ.צ'], ['צ.ז.צ', 'אין כאן אף זווית נתונה, ולכן אי אפשר להשתמש בצ.ז.צ. יש שלוש צלעות.'],
      ['ז.צ.ז', 'אין כאן זוויות נתונות, רק שלוש צלעות. ז.צ.ז דורש שתי זוויות.'], ['נראה חופף בשרטוט', 'נראה חופף אינו נימוק. שלוש צלעות שוות בהתאמה הן המשפט.']] }
  ];
  function reasonScene(ctx) {
    ctx.draw(poly([[200, 40], [70, 230], [330, 230]])
      + seg([200, 40], [70, 230]) + seg([200, 40], [330, 230]) + seg([70, 230], [330, 230]) + seg([200, 40], [200, 230], true)
      + tick(200, 40, 70, 230, 1) + tick(200, 40, 330, 230, 1) + tick(70, 230, 200, 230, 2) + tick(200, 230, 330, 230, 2)
      + svgText(200, 30, 'A', 17) + svgText(52, 248, 'B', 17) + svgText(348, 248, 'C', 17) + svgText(200, 252, 'D', 17, MAIN));
    var row = 0, box = ctx.extra('');
    box.hidden = false;
    function render() {
      var h = '<table style="width:100%;border-collapse:collapse;margin-bottom:8px"><tr><th>שורה</th><th>נימוק</th></tr>';
      ROWS1.forEach(function (r, i) {
        h += '<tr style="' + (i === row ? 'background:' + SOFT + ';' : '') + '"><td style="padding:6px;border:1px solid ' + LINE + '">' + (i + 1) + '. ' + bdi(r.claim) + '</td>'
          + '<td style="padding:6px;border:1px solid ' + LINE + ';color:' + GOOD + ';font-weight:700">' + (i < row ? r.o[r.ok][0] : (i === row ? '?' : '')) + '</td></tr>';
      });
      h += '</table>';
      if (row < ROWS1.length) {
        h += '<div role="group" aria-label="נימוקים לשורה ' + (row + 1) + '" style="display:grid;gap:6px;grid-template-columns:repeat(2,1fr)">';
        ROWS1[row].o.forEach(function (o, k) { h += '<button type="button" data-k="' + k + '" style="' + BTN + '">' + o[0] + '</button>'; });
        h += '</div>';
      }
      box.innerHTML = h;
      var bs = [].slice.call(box.querySelectorAll('[data-k]'));
      bs.forEach(function (bt, k) {
        bt.addEventListener('click', function () { choose(k); });
        bt.addEventListener('keydown', function (e) {
          var d = keyDir(e);
          if (!d) return;
          e.preventDefault(); bs[(k + d + bs.length) % bs.length].focus();
        });
      });
    }
    function choose(k) {
      var r = ROWS1[row];
      if (k !== r.ok) { ctx.sfx('error'); ctx.note(r.o[k][1]); return; }
      row++; ctx.sfx('correct'); render();
      if (row === ROWS1.length) {
        ctx.caption(m('ΔABD ≅ ΔACD'));
        ctx.note('שלוש צלעות בהתאמה: ' + m('AB = AC') + ', ' + m('BD = CD') + ', ' + m('AD = AD') + '. לכן צ.צ.צ, וכתובים בסדר ההתאמה ' + m('A↔A, B↔C, D↔D') + '.', 'good');
        ctx.burst(14); ctx.solved();
      } else {
        ctx.note('נכון. ' + (row === 3 ? 'עכשיו, אחרי שלושה נתונים, בוחרים משפט.' : 'עוברים לשורה ' + (row + 1) + '.'), 'good');
        var nb = box.querySelector('[data-k]'); if (nb) nb.focus();
      }
    }
    ctx.register('reasonBank', box);
    ctx.note('נתון: ' + m('AB = AC') + ' ו־' + m('BD = CD') + '. בכל שורה בחרו נימוק, ובסוף בחרו משפט חפיפה.');
    render();
  }

  /* סצנה 2: סדר ההתאמה במקבילית */
  var CH = ['C', 'D', 'A'];
  var MATCH = [2, 1, 0];
  var MSG = [
    [null, 'A↔D לא מתאים: הזווית ∠BAC שווה ל־∠DCA, והיא בקודקוד C. הקודקוד A מתאים ל־C.', 'A↔A לא מתאים: ב־ΔCDA הקודקוד A הוא הקצה השני של AC. הצלע CA מתחילה ב־C, ולכן A מתאים ל־C.'],
    ['B↔C לא מתאים: AB נמצאת בין A ל־B, והצלע השווה לה היא CD, בין C ל־D. לכן B מתאים ל־D.', null, 'B↔A לא מתאים: אז AB תתאים לצלע CA, אבל AB שווה ל־CD ולא ל־CA.'],
    ['C↔C לא מתאים: C חייב להתאים ל־A, כי A↔C והצלע AC משותפת בהיפוך: AC = CA.', 'C↔D לא מתאים: D מתאים ל־B, והקודקוד השלישי של ΔCDA שמתאים ל־C הוא A.', null]
  ];
  function matchScene(ctx) {
    var A = [40, 200], B = [230, 200], C = [360, 60], D = [170, 60];
    ctx.draw(poly([A, B, C, D]) + seg(A, B) + seg(B, C) + seg(C, D) + seg(D, A) + seg(A, C, true)
      + tick(A[0], A[1], B[0], B[1], 1) + tick(D[0], D[1], C[0], C[1], 1) + arc(A, B, C, 36) + arc(C, D, A, 36)
      + svgText(24, 218, 'A', 17) + svgText(246, 220, 'B', 17) + svgText(378, 52, 'C', 17) + svgText(156, 48, 'D', 17)
      + svgText(140, 195, '∠BAC', 13, '#b45309') + svgText(290, 80, '∠DCA', 13, '#b45309'));
    var filled = [-1, -1, -1], active = 0, skip = false, drag = null, box = ctx.extra('');
    box.hidden = false;
    var html = '<div role="group" aria-label="סדר ההתאמה" data-rows style="display:grid;gap:6px">';
    ['A', 'B', 'C'].forEach(function (v, i) {
      html += '<button type="button" data-row="' + i + '" style="' + BTN + 'display:flex;justify-content:space-between;gap:8px;width:100%">'
        + bdi('ΔABC: ' + v + ' ↔') + '<span data-slot></span></button>';
    });
    html += '</div><div role="group" aria-label="קודקודים של ΔCDA" data-cards style="display:flex;gap:8px;justify-content:center;margin-top:8px">';
    CH.forEach(function (c, i) {
      html += '<button type="button" data-card="' + i + '" aria-label="קודקוד ' + c + '" style="' + BTN + 'border-color:' + MAIN + ';background:' + SOFT + ';touch-action:none;cursor:grab;min-width:56px">' + bdi(c) + '</button>';
    });
    box.innerHTML = html + '</div>';
    var rowEls = box.querySelectorAll('[data-row]'), cardEls = box.querySelectorAll('[data-card]');
    function used(c) { return filled.indexOf(c) >= 0; }
    function render() {
      rowEls.forEach(function (el, i) {
        var done = filled[i] >= 0, s = el.querySelector('[data-slot]');
        el.style.borderColor = done ? GOOD : (i === active ? WARM : LINE);
        el.setAttribute('aria-current', i === active ? 'true' : 'false');
        s.textContent = done ? CH[filled[i]] + ' ✓' : (i === active ? 'השורה הפעילה' : 'בחרו קודקוד');
        s.style.color = done ? GOOD : MUTED;
      });
      cardEls.forEach(function (el, i) { el.hidden = used(i); });
    }
    function setActive(i, focus) { active = clamp(i, 0, 2); render(); if (focus) rowEls[active].focus(); }
    function place(r, c) {
      if (filled[r] >= 0) { ctx.note('השורה הזאת כבר מלאה. בחרו שורה אחרת.'); return; }
      if (c !== MATCH[r]) { ctx.sfx('error'); active = r; render(); ctx.note(MSG[r][c]); return; }
      filled[r] = c; ctx.sfx('correct');
      for (var k = 0; k < 3; k++) { if (filled[k] < 0) { active = k; break; } }
      render();
      if (filled.every(function (v) { return v >= 0; })) {
        ctx.caption(m('ΔABC ≅ ΔCDA'));
        ctx.note('AB = CD (נתון), ∠BAC = ∠DCA (מתחלפות בין מקבילים), AC = CA (צלע משותפת). הזווית בין שתי הצלעות: צ.ז.צ, ' + m('ΔABC ≅ ΔCDA') + '.', 'good');
        ctx.burst(14); ctx.solved();
      } else {
        ctx.note('נכון: ' + m(['A', 'B', 'C'][r] + '↔' + CH[c]) + '.', 'good');
      }
    }
    rowEls.forEach(function (el, i) {
      el.addEventListener('click', function () { setActive(i, false); });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive(i + 1, true); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(i - 1, true); }
      });
    });
    cardEls.forEach(function (el, i) {
      el.addEventListener('click', function () { if (skip) { skip = false; return; } place(active, i); });
      el.addEventListener('keydown', function (e) {
        var d = keyDir(e);
        if (!d) return;
        e.preventDefault();
        for (var s = 1; s <= 3; s++) { var j = (i + d * s + 6) % 3; if (!used(j)) { cardEls[j].focus(); break; } }
      });
      el.addEventListener('pointerdown', function (e) { drag = { c: i, x: e.clientX, y: e.clientY, moved: false }; });
    });
    function onMove(e) { if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) drag.moved = true; }
    function onUp(e) {
      var d = drag; drag = null;
      if (!d || !d.moved) return;
      skip = true;
      var t = document.elementFromPoint(e.clientX, e.clientY), row = t && t.closest ? t.closest('[data-row]') : null;
      if (row) { active = Number(row.getAttribute('data-row')); place(active, d.c); }
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    ctx.onTeardown(function () { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); });
    ctx.button('שורה קודמת', function () { setActive(active - 1, false); }, { ghost: true, id: 'mRowPrev' });
    ctx.button('שורה הבאה', function () { setActive(active + 1, false); }, { ghost: true, id: 'mRowNext' });
    ctx.register('matchTable', box);
    ctx.note('מקבילית ABCD, ' + m('AB ∥ DC') + ', ' + m('AB = DC') + ', אלכסון AC. מתאימים את קודקודי ΔABC לקודקודי ΔCDA.');
    render();
  }

  /* סצנה 3: בונים הוכחה בסדר הנכון */
  var ITEMS = [
    { t: '∠BAD = ∠CAD', r: 'נתון: AD חוצה את ∠A' },
    { t: 'AD = AD', r: 'צלע משותפת' },
    { t: '∠ADB = ∠ADC = 90°', r: 'נתון: AD ניצב ל־BC' },
    { t: 'ΔABD ≅ ΔACD', r: 'ז.צ.ז, כי AD בין הזוויות' },
    { t: 'BD = DC, AB = AC', r: 'צלעות מתאימות בחופפים' }
  ];
  function orderScene(ctx) {
    var T = [201, 40], B = [70, 230], C = [332, 230], D = [201, 230];
    ctx.draw(poly([T, B, C]) + seg(T, B) + seg(T, C) + seg(B, C) + seg(T, D, true)
      + arc(T, B, D, 34) + arc(T, D, C, 44)
      + '<path d="M201 212 L219 212 L219 230" fill="none" stroke="' + WARM + '" stroke-width="3"/>'
      + svgText(201, 30, 'A', 17) + svgText(52, 248, 'B', 17) + svgText(350, 248, 'C', 17) + svgText(201, 252, 'D', 17, MAIN));
    var ord = [4, 0, 3, 2, 1], box = ctx.extra(''), solved = false, drag = null;
    box.hidden = false;
    function render(focusAt) {
      var h = '<div role="group" aria-label="שורות ההוכחה" data-list style="display:grid;gap:6px">';
      ord.forEach(function (id, pos) {
        h += '<div data-pos="' + pos + '" style="display:flex;gap:6px;align-items:center">'
          + '<button type="button" data-h="' + pos + '" aria-label="שורה ' + (pos + 1) + ': ' + ITEMS[id].t + ', ' + ITEMS[id].r + '. חיצים למעלה ולמטה מזיזים את השורה" style="' + BTN + 'flex:1;text-align:start;touch-action:none;cursor:grab">'
          + (pos + 1) + '. ' + bdi(ITEMS[id].t) + ' <small>' + ITEMS[id].r + '</small></button>'
          + '<button type="button" data-up="' + pos + '" aria-label="העלה שורה ' + (pos + 1) + '" style="' + BTN + '">▲</button>'
          + '<button type="button" data-dn="' + pos + '" aria-label="הורד שורה ' + (pos + 1) + '" style="' + BTN + '">▼</button></div>';
      });
      box.innerHTML = h + '</div>';
      box.querySelectorAll('[data-up]').forEach(function (b) { b.addEventListener('click', function () { move(Number(b.getAttribute('data-up')), -1, 'up'); }); });
      box.querySelectorAll('[data-dn]').forEach(function (b) { b.addEventListener('click', function () { move(Number(b.getAttribute('data-dn')), 1, 'dn'); }); });
      box.querySelectorAll('[data-h]').forEach(function (b) {
        var pos = Number(b.getAttribute('data-h'));
        b.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowUp') { e.preventDefault(); move(pos, -1, 'h'); }
          else if (e.key === 'ArrowDown') { e.preventDefault(); move(pos, 1, 'h'); }
        });
        b.addEventListener('pointerdown', function (e) { drag = { pos: pos, x: e.clientX, y: e.clientY, moved: false }; });
      });
      if (focusAt) { var f = box.querySelector('[data-' + focusAt[0] + '="' + focusAt[1] + '"]'); if (f) f.focus(); }
    }
    function move(pos, d, kind) {
      var to = pos + d;
      if (to < 0 || to > 4) { ctx.note('השורה כבר בקצה הרשימה.'); render([kind, pos]); return; }
      var t = ord[pos]; ord[pos] = ord[to]; ord[to] = t;
      ctx.sfx('click'); ctx.note('השורה עברה למקום ' + (to + 1) + '.');
      render([kind, to]);
    }
    function onMove(e) { if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) drag.moved = true; }
    function onUp(e) {
      var dg = drag; drag = null;
      if (!dg || !dg.moved) return;
      var t = document.elementFromPoint(e.clientX, e.clientY), row = t && t.closest ? t.closest('[data-pos]') : null;
      if (!row) return;
      var to = Number(row.getAttribute('data-pos')), id = ord.splice(dg.pos, 1)[0];
      ord.splice(to, 0, id); ctx.sfx('click'); render(['h', to]);
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    ctx.onTeardown(function () { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); });
    function check() {
      if (solved) return;
      var cong = ord.indexOf(3), con = ord.indexOf(4);
      if (con < cong) { ctx.sfx('error'); ctx.note('המסקנה BD = DC נובעת רק אחרי החפיפה, לא לפניה. מקמו אותה אחרי השורה ΔABD ≅ ΔACD.'); return; }
      if (cong < 3) { ctx.sfx('error'); ctx.note('החפיפה צריכה שלושה נתונים לפניה: זווית, צלע משותפת וזווית. בנו קודם את שלושתם.'); return; }
      solved = true; ctx.sfx('correct'); ctx.caption(m('ΔABD ≅ ΔACD'));
      ctx.note('ההוכחה בנויה: שלושה נתונים, משפט ז.צ.ז, החפיפה, ואז המסקנה ' + m('BD = DC') + ' ו־' + m('AB = AC') + '.', 'good');
      ctx.burst(14); ctx.solved();
    }
    ctx.button('בדוק את ההוכחה', check, { id: 'orderCheck', target: 'proofOrder' });
    ctx.register('proofOrder', box);
    ctx.note('AD חוצה את ∠A ב־ΔABC וניצב ל־BC בנקודה D. סדרו: שלושה נתונים, החפיפה, המסקנה. כפתורי ▲▼, חיצים או גרירה.');
    render();
  }

  /* סצנה 4: מסקנה מספרית לפי סדר האותיות */
  var FIELDS = [
    { lab: '∠C', ans: 70, max: 180, step: 10, fb: '∠C = 180° − 50° − 60° = 70°. סכום זוויות במשולש הוא 180°.' },
    { lab: '∠R', ans: 70, max: 180, step: 10, fb: 'R מתאימה ל־C, כי ΔABC ≅ ΔPQR בסדר A↔P, B↔Q, C↔R. לכן ∠R = ∠C.' },
    { lab: 'PQ', ans: 7, max: 20, step: 5, fb: 'PQ מתאימה ל־AB, כי P↔A ו־Q↔B. לכן PQ = AB = 7.' }
  ];
  function valuesScene(ctx) {
    ctx.draw(poly([[40, 190], [170, 190], [120, 60]]) + poly([[240, 190], [370, 190], [320, 60]])
      + seg([40, 190], [170, 190]) + seg([170, 190], [120, 60]) + seg([120, 60], [40, 190])
      + seg([240, 190], [370, 190]) + seg([370, 190], [320, 60]) + seg([320, 60], [240, 190])
      + svgText(24, 208, 'A', 17) + svgText(186, 208, 'B', 17) + svgText(120, 48, 'C', 17)
      + svgText(224, 208, 'P', 17) + svgText(386, 208, 'Q', 17) + svgText(320, 48, 'R', 17)
      + svgText(105, 176, '50°', 14, '#b45309') + svgText(150, 176, '60°', 14, '#b45309') + svgText(105, 210, '7', 14, MAIN)
      + svgText(205, 130, '≅', 28, WARM));
    var vals = [0, 0, 0], done = false, box = ctx.extra('');
    box.hidden = false;
    var h = '<div role="group" aria-label="ערכי המסקנה" style="display:grid;gap:8px">';
    FIELDS.forEach(function (f, i) {
      h += '<div dir="ltr" style="display:flex;gap:6px;align-items:center;justify-content:center">'
        + '<b style="min-width:44px">' + f.lab + '</b>'
        + '<button type="button" data-d="' + i + ',' + (-f.step) + '" aria-label="הפחת ' + f.step + ' מ־' + f.lab + '" style="' + BTN + '">\u2212' + f.step + '</button>'
        + '<button type="button" data-d="' + i + ',-1" aria-label="הפחת אחד מ־' + f.lab + '" style="' + BTN + '">\u22121</button>'
        + '<span data-v="' + i + '" role="spinbutton" tabindex="0" aria-label="' + f.lab + '" aria-valuemin="0" aria-valuemax="' + f.max + '" aria-valuenow="0" style="min-width:64px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;border:2px solid ' + LINE + ';border-radius:12px;font-weight:700">0</span>'
        + '<button type="button" data-d="' + i + ',1" aria-label="הוסף אחד ל־' + f.lab + '" style="' + BTN + '">+1</button>'
        + '<button type="button" data-d="' + i + ',' + f.step + '" aria-label="הוסף ' + f.step + ' ל־' + f.lab + '" style="' + BTN + '">+' + f.step + '</button></div>';
    });
    box.innerHTML = h + '</div>';
    function show(i) {
      var s = box.querySelector('[data-v="' + i + '"]');
      s.textContent = vals[i] + (i < 2 ? '°' : ''); s.setAttribute('aria-valuenow', String(vals[i]));
    }
    function bump(i, d) { vals[i] = clamp(vals[i] + d, 0, FIELDS[i].max); ctx.sfx('click'); show(i); }
    box.querySelectorAll('[data-d]').forEach(function (b) {
      b.addEventListener('click', function () { var p = b.getAttribute('data-d').split(','); bump(Number(p[0]), Number(p[1])); });
    });
    box.querySelectorAll('[data-v]').forEach(function (s) {
      var i = Number(s.getAttribute('data-v'));
      s.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); bump(i, 1); }
        else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); bump(i, -1); }
        else if (e.key === 'PageUp') { e.preventDefault(); bump(i, FIELDS[i].step); }
        else if (e.key === 'PageDown') { e.preventDefault(); bump(i, -FIELDS[i].step); }
      });
    });
    ctx.button('בדוק את הערכים', function () {
      if (done) return;
      for (var i = 0; i < 3; i++) {
        if (vals[i] !== FIELDS[i].ans) { ctx.sfx('error'); ctx.note(FIELDS[i].lab + ' עדיין לא נכון. ' + FIELDS[i].fb); return; }
      }
      done = true; ctx.sfx('correct');
      ctx.note('נכון: ' + m('∠C = 70°') + ', ' + m('∠R = 70°') + ', ' + m('PQ = 7') + '. אחרי החפיפה, לפי סדר האותיות.', 'good');
      ctx.burst(14); ctx.solved();
    }, { id: 'valuesCheck', target: 'valueFields' });
    ctx.register('valueFields', box);
    ctx.note(m('ΔABC ≅ ΔPQR') + ', ' + m('∠A = 50°') + ', ' + m('∠B = 60°') + ', ' + m('AB = 7') + '. מלאו ∠C, ∠R ו־PQ בכפתורי ה־+ וה־\u2212 או בחיצי המקלדת.');
    show(0); show(1); show(2);
  }

  var steps = [
    {
      mode: 'intro', tA: 'הוכחות בחפיפת משולשים', sub: 'כותבים הוכחה שורה אחר שורה, ולכל שורה יש נימוק.',
      tip: 'שלום, אני אליהו. משולשים ABD ו־ACD, נתון AB = AC ו־BD = CD. מה עוד שווה, בלי שנתנו לנו?',
      emoji: '📐', eq: m('ΔABD ≅ ΔACD'),
      note: 'הוכחה: נתונים, נימוק לכל שורה, משפט חפיפה, סדר קודקודים נכון, ורק אחרי זה מסקנה. בכל שלב אפשר לפעול בכפתורי המסך, במקלדת (Tab, Enter, רווח, חיצים), ובגרירה היכן שיש.',
      cue: 'לחץ כדי להתחיל', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'נימוק לכל שורה', sub: 'לכל שורה בחרו נימוק, ובסוף משפט חפיפה. לחצו על כפתורי המסך, או במקלדת: Tab, חיצים ו־Enter.',
      tip: 'לכל שורה שואלים: האם זה נתון, או שזה נכון מעצמו? AD שייכת לשני המשולשים.',
      cue: 'נמקו את ארבע השורות', cueDone: 'כל השורות מנומקות. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 270], alt: 'משולש ABC עם הקטע AD מהקודקוד A לאמצע BC, וסימוני שוויון על AB ו־AC ועל BD ו־DC',
      nudge: { target: 'reasonBank', text: 'בחרו נימוק לשורה המסומנת. נראה שווה אינו נימוק.' }, setup: reasonScene
    },
    {
      mode: 'quiz', tA: 'נימוק לצלע משותפת', sub: 'במשולשים ABD ו־ACD מהו הנימוק לשורה ' + m('AD = AD') + '?',
      tip: 'שאלו: מי נתן לנו את השורה הזאת, השאלה או המבנה של השרטוט?', btn: 'המשך ←',
      win: 'נכון. AD שייכת לשני המשולשים, ולכן היא צלע משותפת.', wrongSay: 'הנתון מציין רק AB = AC ו־BD = CD. מה שנכון בלי שנתנו אותו הוא נימוק אחר.',
      opts: [
        { t: 'צלע משותפת', c: true, f: 'AD היא צלע של ΔABD וגם של ΔACD, ולכן היא שווה לעצמה.' },
        { t: 'נתון', f: 'AD = AD אינו נתון. הנתון מציין רק AB = AC ו־BD = CD.' },
        { t: 'זוויות קודקודיות', f: 'אין כאן זוויות. השורה עוסקת באורך של קטע אחד.' },
        { t: 'נראה שווה בשרטוט', f: 'נראה שווה אינו נימוק. רק נתון או משפט.' }
      ],
      hints: ['AD היא צלע של ' + m('ΔABD') + '.', 'AD היא גם צלע של ' + m('ΔACD') + '.', 'קטע ששייך לשני המשולשים נקרא צלע משותפת.']
    },
    {
      mode: 'scene', tA: 'סדר ההתאמה', sub: 'חברו כל קודקוד של ΔABC לקודקוד המתאים ב־ΔCDA. לחצו על כפתור, גררו קודקוד לשורה, או במקלדת: חיצים בין שורות וקודקודים ו־Enter.',
      tip: 'בודקים מה שווה למה: AB שווה ל־CD, והזווית ∠BAC שווה ל־∠DCA. אות מול אות באותו מקום.',
      cue: 'התאימו את שלושת הקודקודים', cueDone: 'ההתאמה נכונה. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 240], alt: 'מקבילית ABCD עם האלכסון AC. AB ו־DC מסומנות שוות, והזוויות BAC ו־DCA מסומנות',
      nudge: { target: 'matchTable', text: 'בחרו שורה ואז קודקוד. A מתאים לקודקוד שבו הזווית השווה.' }, setup: matchScene
    },
    {
      mode: 'quiz', tA: 'איך כותבים את החפיפה?', sub: 'במקבילית ABCD מוכיחים חפיפה בצ.ז.צ עם ' + m('AB = CD') + ', ' + m('∠BAC = ∠DCA') + ', ' + m('AC = CA') + '. איך כותבים את החפיפה?',
      tip: 'הקודקוד A מתאים ל־C, כי הזוויות השוות הן ∠BAC ו־∠DCA.', btn: 'המשך ←',
      win: 'נכון. A↔C, B↔D, C↔A, ולכן ' + m('ΔABC ≅ ΔCDA') + '.', wrongSay: 'התאימו אות מול אות: מי מול מי לפי הצלעות והזוויות השוות.',
      opts: [
        { t: m('ΔABC ≅ ΔCDA'), c: true, f: 'A↔C, B↔D, C↔A. AB↔CD, ∠BAC↔∠DCA, AC↔CA. כל הזוגות שווים.' },
        { t: m('ΔABC ≅ ΔACD'), f: 'כאן B↔C, ולכן AB תתאים ל־AC. אבל AB שווה ל־CD ולא ל־AC.' },
        { t: m('ΔABC ≅ ΔDCA'), f: 'כאן A↔D, אז ∠BAC תתאים ל־∠CDA. אבל השווה לה היא ∠DCA.' },
        { t: m('ΔABC ≅ ΔADC'), f: 'כאן B↔D ו־A↔A, ולכן AB תתאים ל־AD. אבל AB שווה ל־CD.' }
      ],
      hints: ['AB שווה ל־CD, ולכן A ו־B מתאימים ל־C ו־D.', 'הזווית ∠BAC שווה ל־∠DCA, ולכן A מתאים ל־C.', 'A↔C, B↔D, C↔A.']
    },
    {
      mode: 'scene', tA: 'בונים הוכחה', sub: 'סדרו את שורות ההוכחה: שלושה נתונים, החפיפה, המסקנה. כפתורי ▲▼, חיצים למעלה ולמטה על השורה, או גרירה, ואז "בדוק".',
      tip: 'את המסקנה כותבים רק אחרי החפיפה. את החפיפה כותבים אחרי שלושה נתונים.',
      cue: 'סדרו ובדקו את ההוכחה', cueDone: 'ההוכחה בנויה. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 270], alt: 'משולש ABC שבו AD חוצה את זווית A וניצב ל־BC בנקודה D, עם סימון זוויות שוות וזווית ישרה',
      nudge: { target: 'proofOrder', text: 'הזיזו שורות עם ▲▼, ולחצו בדוק. מסקנה אחרונה, חפיפה לפניה.' }, setup: orderScene
    },
    {
      mode: 'quiz', tA: 'מה מותר להסיק?', sub: 'הוכחנו ' + m('ΔABD ≅ ΔACD') + ' בסדר A↔A, B↔C, D↔D. מה מותר להסיק מהחפיפה?',
      tip: 'מסיקים רק על צלעות וזוויות מתאימות, לפי סדר האותיות.', btn: 'המשך ←',
      win: 'נכון. B↔C, ולכן ' + m('∠B = ∠C') + '.', wrongSay: 'בדקו איזו אות מתאימה לאיזו אות בחפיפה שהוכחה.',
      opts: [
        { t: m('∠B = ∠C'), c: true, f: 'B↔C, ולכן הזוויות בקודקודים האלה שוות, כזוויות מתאימות בחופפים.' },
        { t: m('∠B = ∠BAD'), f: 'זוויות אלה שייכות לאותו משולש ואין ביניהן התאמה. ∠BAD מתאימה ל־∠CAD.' },
        { t: m('BD = AD'), f: 'BD מתאימה ל־CD, לא ל־AD. מחפיפה אפשר להסיק רק BD = CD.' },
        { t: m('AB = CD'), f: 'AB מתאימה ל־AC, לא ל־CD. מהחפיפה נובע AB = AC.' }
      ],
      hints: ['כתבו את ההתאמה: A↔A, B↔C, D↔D.', 'מסיקים רק על זוגות מתאימים.', m('B') + ' ו־' + m('C') + ' מתאימים, ולכן ' + m('∠B = ∠C') + '.']
    },
    {
      mode: 'scene', tA: 'מסקנה מספרית', sub: 'ΔABC ≅ ΔPQR. מלאו ערכים לפי סדר האותיות, בכפתורי + ו־\u2212, או במקלדת: Tab לשדה וחיצים, ואז "בדוק".',
      tip: 'קודם מחשבים את הזווית החסרה ב־ΔABC. אחר כך מעבירים לפי האותיות: C↔R ו־A↔P, B↔Q.',
      cue: 'מלאו את שלושת הערכים', cueDone: 'כל הערכים נכונים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 230], alt: 'שני משולשים חופפים ABC ו־PQR. במשולש ABC הזוויות 50 ו־60 מעלות והצלע AB שווה 7',
      nudge: { target: 'valueFields', text: 'התאימו לפי סדר האותיות: C מול R, ו־AB מול PQ.' }, setup: valuesScene
    },
    {
      mode: 'quiz', tA: 'זווית מתאימה', sub: m('ΔABC ≅ ΔDEF') + ', ' + m('∠A = 35°') + ' ו־' + m('∠C = 75°') + '. מה גודל ' + m('∠E') + '?',
      tip: 'קודם מוצאים את ∠B במשולש ABC. אחר כך בודקים איזו אות מתאימה ל־B.', btn: 'לסיכום ←',
      win: 'נכון. ' + m('∠B = 180° − 35° − 75° = 70°') + ', ו־E מתאימה ל־B.', wrongSay: 'חשבו את הזווית החסרה, ואז התאימו אות לפי הסדר.',
      opts: [
        { t: m('70°'), c: true, f: m('∠B = 180° − 35° − 75° = 70°') + ', ו־E↔B, ולכן ' + m('∠E = 70°') + '.' },
        { t: m('75°'), f: 'זו ∠C, והיא שווה ל־∠F. ∠E מתאימה ל־∠B.' },
        { t: m('35°'), f: 'זו ∠A, והיא שווה ל־∠D. ∠E מתאימה ל־∠B.' },
        { t: m('110°'), f: 'חיברת 35° ו־75° ולא חיסרת מ־180°. הזווית השלישית היא 180° פחות הסכום.' }
      ],
      hints: ['סכום זוויות במשולש הוא ' + m('180°') + '.', m('∠B = 180° − 35° − 75°') + '.', 'D↔A, E↔B, F↔C.']
    },
    {
      mode: 'finish', tA: 'כתבת הוכחה שלמה', sub: 'נתון, נימוק, משפט, סדר, מסקנה.',
      tip: 'כל הכבוד. כל שורה קיבלה נימוק, החפיפה נכתבה בסדר מתאים, והמסקנה באה אחריה.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻', finalLead: 'מה שלמדת:',
      formula: m('ΔABD ≅ ΔACD ⇒ ∠B = ∠C')
    }
  ];

  var BONUS = [
    { h: 'AB ∥ CD, לכן ∠BAC = ∠DCA', ok: 0, f: 'זוויות מתחלפות בין מקבילים שוות, כאשר AC חותך.' },
    { h: 'AC ו־BD נחתכים ב־M, לכן ∠AMB = ∠CMD', ok: 1, f: 'שני ישרים נחתכים יוצרים זוויות קודקודיות שוות.' },
    { h: 'AC שייכת לשני המשולשים, לכן AC = AC', ok: 2, f: 'קטע ששייך לשני המשולשים הוא צלע משותפת.' },
    { h: 'כתוב בשאלה AB = DC, לכן AB = DC', ok: 3, f: 'מה שכתוב בשאלה הוא נתון.' }
  ];
  var BOPT = ['מקבילים: מתחלפות', 'זוויות קודקודיות', 'צלע משותפת', 'נתון'];

  window.NoamGame.boot({
    slug: 'triangle-congruence-proofs-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'נימוק לצלע משותפת', math: 'AD = AD' },
      { step: 4, name: 'סדר קודקודים בחפיפה', math: 'ΔABC ≅ ΔCDA' },
      { step: 6, name: 'מסקנה מזוויות מתאימות', math: '∠B = ∠C' },
      { step: 8, name: 'זווית מתאימה לפי סדר האותיות', math: '180° − 35° − 75° = 70°' }
    ],
    bonus: {
      label: 'מכונת נימוקים', closeLabel: 'סגור את המכונה',
      hint: 'מציגים שורה ובוחרים נימוק תקף.',
      setup: function (box, ctx) {
        var cur = 0;
        box.innerHTML = '<div class="bTitle">מכונת נימוקים</div>'
          + '<div class="bSub">מוצגת שורה בהוכחה. בחרו את הנימוק התקף, בלחיצה, ב־Tab ו־Enter.</div>'
          + '<div class="bChip" data-d></div>'
          + '<div data-b style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center"></div>'
          + '<div class="bOk" data-ok role="status" aria-live="polite" hidden></div>'
          + '<button type="button" class="bDice" data-roll style="' + BTN + '">🎲 שורה חדשה</button>';
        var bx = box.querySelector('[data-b]'), ok = box.querySelector('[data-ok]');
        BOPT.forEach(function (t, i) {
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'bDice'; b.textContent = t; b.style.cssText = BTN;
          b.addEventListener('click', function () {
            var good = i === BONUS[cur].ok;
            ok.hidden = false;
            ok.textContent = good ? 'נכון! ' + BONUS[cur].f : 'עוד לא. ' + t + ' אינו הנימוק לשורה הזאת. ' + BONUS[cur].f;
            ok.style.color = good ? GOOD : BAD;
            ctx.sfx(good ? 'correct' : 'error');
          });
          bx.appendChild(b);
        });
        function draw() { box.querySelector('[data-d]').textContent = BONUS[cur].h; ok.hidden = true; }
        box.querySelector('[data-roll]').addEventListener('click', function () {
          var n = Math.floor(Math.random() * BONUS.length);
          cur = n === cur ? (n + 1) % BONUS.length : n;
          ctx.sfx('click'); draw();
        });
        draw();
      }
    }
  });
}());
