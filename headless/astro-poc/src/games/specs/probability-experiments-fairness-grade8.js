/**
 * ניסוי והוגנות — an engine game (grade 8, topic 51).
 * Scene 1: relative frequency from a fixed experiment table vs the calculated probability.
 * Scene 2: ordered pairs without replacement (3 x 3 table, diagonal blocked).
 * Scene 3: a fair game, set by the number of red balls r (the only fair value is 3).
 * Everything is fixed data: nothing depends on a random result or an animation.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402;
  var RED = '#c62828', BLUE = '#1d4ed8', GREEN = '#2e7d32', ORANGE = '#b45309', GREY = '#cbd5e1', MUTED = '#475569', BAD = '#b91c1c';
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }
  function mathText(x, y, label, size, colour, anchor, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 14)
      + '" fill="' + (colour || PAL.ink) + '" text-anchor="' + (anchor || 'middle') + '">' + label + '</text>';
  }
  function hebText(x, y, label, size, colour, anchor, id, weight) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" direction="rtl" font-family="Heebo, sans-serif" font-size="' + (size || 14)
      + '" font-weight="' + (weight || 700) + '" fill="' + (colour || PAL.ink) + '" text-anchor="' + (anchor || 'middle') + '">' + label + '</text>';
  }
  function fracSvg(cx, yBar, numId, denId, n, d, size, colour) {
    return mathText(cx, yBar - 6, String(n), size, colour, 'middle', numId)
      + '<line x1="' + (cx - 26) + '" y1="' + yBar + '" x2="' + (cx + 26) + '" y2="' + yBar + '" stroke="' + colour + '" stroke-width="2.5" stroke-linecap="round"/>'
      + mathText(cx, yBar + size + 2, String(d), size, colour, 'middle', denId);
  }
  function ballSvg(cx, cy, rad, colour, letter) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + rad + '" fill="' + colour + '" stroke="#fff" stroke-width="2"/>'
      + hebText(cx, cy + 4.5, letter, 13, '#fff', 'middle');
  }
  function bdi(text) { return '<bdi class="math" dir="ltr">' + text + '</bdi>'; }
  function btn(id, label, aria, primary) {
    return '<button type="button" id="' + id + '" aria-label="' + aria + '" style="min-height:44px;min-width:44px;padding:0 16px;border:2px solid '
      + (primary ? PAL.main : PAL.line) + ';border-radius:12px;background:' + (primary ? PAL.main : '#fff') + ';color:' + (primary ? '#fff' : PAL.ink)
      + ';font-weight:800;font-size:15px">' + label + '</button>';
  }
  function stepperHtml(prefix, label, aria) {
    return '<div class="stepper" dir="ltr" style="align-self:stretch"><div class="unit" dir="ltr">'
      + '<b style="font-size:13px">' + label + '</b>'
      + '<button type="button" id="' + prefix + 'Minus" aria-label="הפחת ' + aria + '">−</button>'
      + '<bdi class="var math" dir="ltr" data-value aria-live="polite" style="min-width:48px">0</bdi>'
      + '<button type="button" id="' + prefix + 'Plus" aria-label="הוסף ' + aria + '">+</button></div></div>';
  }
  function handleHtml(id, label, lo, hi, val) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + lo + '" aria-valuemax="' + hi
      + '" aria-valuenow="' + val + '" style="cursor:grab">'
      + '<rect x="-30" y="-30" width="60" height="60" rx="15" fill="transparent"/>'
      + '<circle r="13" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  /** Drag, keyboard and buttons all end in the same setter. */
  function hookSlider(ctx, handle, cfg) {
    handle.addEventListener('keydown', function (ev) {
      var v = cfg.get();
      if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') v -= 1;
      else if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') v += 1;
      else if (ev.key === 'Home') v = cfg.lo;
      else if (ev.key === 'End') v = cfg.hi;
      else return;
      ev.preventDefault();
      ctx.sfx('tick');
      cfg.set(v, true);
    });
    ctx.drag(handle, {
      move: function (x) { cfg.set(Math.round((x - cfg.x0) / cfg.step), false); },
      end: function () { cfg.set(cfg.get(), true); }
    });
  }
  function frTxt(n, d) {
    var g = gcd(n, d) || 1;
    return m(String(n / g) + ' ÷ ' + String(d / g));
  }

  /* ---------------- scene 1: experiment against calculation ---------------- */
  var ROWS = [
    { n: 10, k: 4, v: 400, txt: '4 ÷ 10 = 0.4' },
    { n: 40, k: 13, v: 325, txt: '13 ÷ 40 = 0.325' },
    { n: 200, k: 52, v: 260, txt: '52 ÷ 200 = 0.26' }
  ];
  var ROWY = [84, 170, 256];
  function posText(p) { return (p * 0.025).toFixed(3).replace(/0+$/, '').replace(/\.$/, '.0'); }
  function freqScene(ctx) {
    var pos = [0, 0, 0], cur = 0, done = false;
    var X0 = 51, STEP = 15;
    var html = '<line x1="201" y1="46" x2="201" y2="276" stroke="' + GREEN + '" stroke-width="2" stroke-dasharray="6 5"/>'
      + hebText(201, 18, 'ההסתברות המחושבת', 12, GREEN, 'middle') + mathText(201, 34, 'P = 0.25', 12, GREEN);
    var i, t;
    for (i = 0; i < 3; i++) {
      html += hebText(372, ROWY[i] - 30, 'אחרי ' + ROWS[i].n + ' סיבובים: ' + ROWS[i].k + ' אדומים', 13, PAL.ink, 'start', 'lab' + i)
        + '<line x1="' + X0 + '" y1="' + ROWY[i] + '" x2="' + (X0 + 300) + '" y2="' + ROWY[i] + '" stroke="' + PAL.line + '" stroke-width="6" stroke-linecap="round"/>';
      for (t = 0; t <= 20; t += 4) {
        html += '<line x1="' + (X0 + t * STEP) + '" y1="' + (ROWY[i] + 12) + '" x2="' + (X0 + t * STEP) + '" y2="' + (ROWY[i] + 20) + '" stroke="' + MUTED + '" stroke-width="1.5"/>'
          + mathText(X0 + t * STEP, ROWY[i] + 34, posText(t), 11, MUTED);
      }
      html += '<circle id="mk' + i + '" cx="' + X0 + '" cy="' + ROWY[i] + '" r="8" fill="' + GREY + '" stroke="' + MUTED + '" stroke-width="2"/>';
    }
    html += handleHtml('hdl', 'הסמן של השורה הנבחרת על ציר השכיחות היחסית מאפס עד חצי. החיצים מזיזים צעד אחד', 0, 20, 0);
    ctx.draw(html);
    var handle = ctx.el('hdl');
    var box = ctx.extra(stepperHtml('f', 'שכיחות', 'שכיחות יחסית')
      + '<div dir="ltr" style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:8px">'
      + btn('rowPrev', 'שורה קודמת', 'עבור לשורה הקודמת', false) + btn('rowNext', 'שורה הבאה', 'עבור לשורה הבאה', true) + '</div>');
    ctx.register('steps', box);
    var valueEl = box.querySelector('[data-value]');
    function ok(j) { return Math.abs(pos[j] * 25 - ROWS[j].v) <= 12.5; }
    function update(acted) {
      var j, all = true;
      for (j = 0; j < 3; j++) {
        ctx.el('mk' + j).setAttribute('cx', String(X0 + pos[j] * STEP));
        ctx.el('mk' + j).setAttribute('fill', ok(j) ? GREEN : (j === cur ? PAL.main : GREY));
        ctx.el('lab' + j).setAttribute('fill', j === cur ? PAL.dark : PAL.ink);
        if (!ok(j)) all = false;
      }
      handle.setAttribute('transform', 'translate(' + (X0 + pos[cur] * STEP) + ' ' + ROWY[cur] + ')');
      handle.setAttribute('aria-valuenow', String(pos[cur]));
      handle.setAttribute('aria-valuetext', 'שורה ' + (cur + 1) + ' מתוך 3, שכיחות ' + posText(pos[cur]));
      valueEl.textContent = posText(pos[cur]);
      ctx.caption('שורה ' + m(String(cur + 1)) + ' מתוך ' + m('3') + ' · ' + m(String(ROWS[cur].k)) + ' מתוך ' + m(String(ROWS[cur].n)) + ' סיבובים');
      if (all) {
        ctx.note('שלושת הסמנים במקום: ' + m('0.4') + ', ' + m('0.325') + ', ' + m('0.26') + '. ככל שיש יותר סיבובים השכיחות מתקרבת ל־' + m('0.25') + ', אבל אינה חייבת להשתוות לה.', 'good');
        if (acted && !done) { done = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
      } else if (ok(cur)) {
        ctx.note('נכון: ' + m(ROWS[cur].txt) + '. עבור לשורה הבאה בכפתור או לחץ על שורה הבאה.', 'good');
      } else {
        var diff = pos[cur] * 25 - ROWS[cur].v;
        ctx.note('שכיחות יחסית היא מספר הפעמים חלקי מספר הסיבובים: ' + m(ROWS[cur].k + ' ÷ ' + ROWS[cur].n) + '. ' + (pos[cur] === 0 ? 'חשב והזז את הסמן.' : diff > 0 ? 'הסמן גבוה מדי. הזז שמאלה.' : 'הסמן נמוך מדי. הזז ימינה.'));
      }
    }
    function setPos(v, acted) { pos[cur] = clamp(v, 0, 20); update(acted); }
    box.querySelector('#fMinus').addEventListener('click', function () { ctx.sfx('tick'); setPos(pos[cur] - 1, true); });
    box.querySelector('#fPlus').addEventListener('click', function () { ctx.sfx('tick'); setPos(pos[cur] + 1, true); });
    box.querySelector('#rowPrev').addEventListener('click', function () { ctx.sfx('click'); cur = clamp(cur - 1, 0, 2); update(false); });
    box.querySelector('#rowNext').addEventListener('click', function () { ctx.sfx('click'); cur = clamp(cur + 1, 0, 2); update(false); });
    hookSlider(ctx, handle, { lo: 0, hi: 20, x0: X0, step: STEP, get: function () { return pos[cur]; }, set: setPos });
    update(false);
  }

  /* ---------------- scene 2: ordered pairs without replacement ---------------- */
  var GX = 81, GY = 62, CELL = 80, LET = ['A', 'B', 'C'];
  function pairsScene(ctx) {
    var marked = {}, curR = 0, curC = 1, paintMode = true, done = false, lastKey = '';
    var html = hebText(201, 18, 'האסימון הראשון', 14, PAL.ink, 'middle');
    var r, c;
    for (c = 0; c < 3; c++) html += mathText(GX + CELL * c + CELL / 2, 46, LET[c], 17, MUTED);
    for (r = 0; r < 3; r++) {
      html += mathText(GX - 14, GY + CELL * r + CELL / 2 + 6, LET[r], 17, MUTED);
      for (c = 0; c < 3; c++) {
        html += '<rect id="cell' + r + '_' + c + '" x="' + (GX + CELL * c + 3) + '" y="' + (GY + CELL * r + 3) + '" width="' + (CELL - 6)
          + '" height="' + (CELL - 6) + '" rx="10" fill="' + (r === c ? GREY : '#fff') + '" stroke="' + PAL.line + '" stroke-width="1.5"/>'
          + mathText(GX + CELL * c + CELL / 2, GY + CELL * r + CELL / 2 + 7, r === c ? '×' : LET[c] + LET[r], 20, r === c ? MUTED : PAL.ink, 'middle', 'txt' + r + '_' + c);
      }
    }
    html += hebText(32, 40, 'השני', 12, MUTED, 'middle')
      + '<rect id="cursor" x="' + GX + '" y="' + GY + '" width="' + CELL + '" height="' + CELL + '" rx="12" fill="none" stroke="' + PAL.dark + '" stroke-width="4" pointer-events="none"/>'
      + '<rect id="grid" tabindex="0" role="application" aria-label="טבלת הזוגות: שלוש על שלוש" x="' + GX + '" y="' + GY + '" width="' + (CELL * 3)
      + '" height="' + (CELL * 3) + '" rx="10" fill="transparent" style="cursor:grab"/>';
    ctx.draw(html);
    var grid = ctx.el('grid');
    var arrows = [['Left', '←', 'שמאלה'], ['Up', '↑', 'למעלה'], ['Down', '↓', 'למטה'], ['Right', '→', 'ימינה']];
    var box = ctx.extra('<div class="sceneStrip"><b>זוגות שסימנת</b><bdi class="math" dir="ltr" data-n style="font-size:19px">0</bdi></div>'
      + '<div dir="ltr" style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:10px">'
      + arrows.map(function (a) {
        return '<button type="button" id="mv' + a[0] + '" data-mv="' + a[0] + '" aria-label="הזז את הסמן ' + a[2] + '" style="min-height:44px;min-width:44px;width:56px;border:2px solid '
          + PAL.main + ';border-radius:12px;background:' + PAL.soft + ';color:' + PAL.dark + ';font-size:23px">' + a[1] + '</button>';
      }).join('') + '</div>'
      + '<div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:8px">'
      + btn('mark', 'סמן או בטל זוג', 'סמן או בטל את הזוג בתא הנבחר', true) + btn('clear', 'נקה הכול', 'נקה את כל הסימונים', false) + '</div>');
    ctx.register('arrows', box);
    function key(rr, cc) { return rr + '_' + cc; }
    function count() { var n = 0; for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++) if (marked[key(a, b)]) n++; return n; }
    function update(acted, msg) {
      for (var a = 0; a < 3; a++) {
        for (var b = 0; b < 3; b++) {
          var on = !!marked[key(a, b)];
          ctx.el('cell' + a + '_' + b).setAttribute('fill', on ? PAL.main : (a === b ? GREY : '#fff'));
          ctx.el('txt' + a + '_' + b).setAttribute('fill', on ? '#fff' : (a === b ? MUTED : PAL.ink));
        }
      }
      ctx.el('cursor').setAttribute('x', String(GX + CELL * curC));
      ctx.el('cursor').setAttribute('y', String(GY + CELL * curR));
      grid.setAttribute('aria-label', 'טבלת הזוגות. הסמן באסימון ראשון ' + LET[curC] + ' ושני ' + LET[curR]
        + (curR === curC ? ', תא חסום' : marked[key(curR, curC)] ? ', מסומן' : ', לא מסומן') + '. אנטר או רווח מסמנים או מבטלים');
      var n = count();
      box.querySelector('[data-n]').textContent = String(n);
      ctx.caption('סימנת ' + m(String(n)) + ' זוגות מתוך ' + m('6'));
      if (n === 6) {
        ctx.note('נכון: ' + m('AB, AC, BA, BC, CA, CB') + '. זה ' + m('3 × 2 = 6') + ' זוגות סדורים. עם החזרה היו ' + m('3 × 3 = 9') + ', כי בשלב השני נשארו רק שני אסימונים. AB ו־BA הם שני זוגות שונים.', 'good');
        if (acted && !done) { done = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
      } else if (msg) {
        ctx.note(msg);
      } else if (n === 0) {
        ctx.note('מוציאים אסימון, ואז עוד אסימון בלי להחזיר. סמן את כל הזוגות האפשריים: בגרירה, בחיצים ובאנטר או בכפתורים. התאים האפורים חסומים.');
      } else {
        ctx.note('סימנת ' + m(String(n)) + ' זוגות. חפש זוגות שחסרים, ושים לב ש־AB ו־BA הם זוגות שונים.');
      }
    }
    function toggleAt(rr, cc, acted) {
      curR = rr; curC = cc;
      if (rr === cc) { ctx.sfx('error'); update(false, 'האסימון לא חזר לשק, ולכן אי אפשר להוציא את ' + LET[cc] + ' פעמיים. התא הזה חסום.'); return; }
      var k = key(rr, cc);
      if (marked[k]) delete marked[k]; else marked[k] = true;
      update(acted);
    }
    function moveCursor(name) {
      if (name === 'Left') curC = clamp(curC - 1, 0, 2);
      else if (name === 'Right') curC = clamp(curC + 1, 0, 2);
      else if (name === 'Up') curR = clamp(curR - 1, 0, 2);
      else if (name === 'Down') curR = clamp(curR + 1, 0, 2);
      ctx.sfx('tick');
      update(false);
    }
    box.querySelectorAll('[data-mv]').forEach(function (b) {
      b.addEventListener('click', function () { moveCursor(b.getAttribute('data-mv')); });
    });
    box.querySelector('#mark').addEventListener('click', function () { ctx.sfx('click'); toggleAt(curR, curC, true); });
    box.querySelector('#clear').addEventListener('click', function () { ctx.sfx('click'); marked = {}; update(false); });
    grid.addEventListener('keydown', function (ev) {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(ev.key) >= 0) {
        ev.preventDefault(); moveCursor(ev.key.slice(5));
      } else if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault(); ctx.sfx('click'); toggleAt(curR, curC, true);
      }
    });
    function cellAt(x, y) {
      var cc = Math.floor((x - GX) / CELL), rr = Math.floor((y - GY) / CELL);
      if (cc < 0 || cc > 2 || rr < 0 || rr > 2) return null;
      return { r: rr, c: cc };
    }
    function paintCell(p) {
      var k = key(p.r, p.c);
      if (k === lastKey) return;
      lastKey = k;
      curR = p.r; curC = p.c;
      if (p.r === p.c) { update(false); return; }
      if (paintMode) marked[k] = true; else delete marked[k];
      update(false);
    }
    ctx.drag(grid, {
      start: function (x, y) {
        var p = cellAt(x, y);
        if (!p) return;
        paintMode = !marked[key(p.r, p.c)];
        lastKey = '';
        paintCell(p);
      },
      move: function (x, y) { var p = cellAt(x, y); if (p) paintCell(p); },
      end: function () { update(true); }
    });
    update(false);
  }

  /* ---------------- scene 3: a fair game ---------------- */
  function fairScene(ctx) {
    var r = 1, done = false;
    var X0 = 51, STEP = 50, TRACK_Y = 330, i;
    var html = '<g id="balls"></g>'
      + hebText(372, 108, 'מוציאים שני כדורים בלי החזרה', 14, PAL.ink, 'start')
      + mathText(201, 150, '', 16, MUTED, 'middle', 'pairs')
      + hebText(292, 190, 'דנה: אותו צבע', 14, BLUE, 'middle') + hebText(110, 190, 'רועי: צבעים שונים', 14, ORANGE, 'middle')
      + '<g id="dfr">' + fracSvg(292, 232, 'dn', 'dd', 0, 1, 20, BLUE) + '</g>'
      + '<g id="rfr">' + fracSvg(110, 232, 'rn', 'rd', 0, 1, 20, ORANGE) + '</g>'
      + mathText(201, 236, '=', 28, PAL.ink, 'middle', 'eq')
      + hebText(201, 288, '', 12, MUTED, 'middle', 'legend', 600)
      + '<line x1="' + X0 + '" y1="' + TRACK_Y + '" x2="' + (X0 + 6 * STEP) + '" y2="' + TRACK_Y + '" stroke="' + PAL.line + '" stroke-width="6" stroke-linecap="round"/>';
    for (i = 0; i <= 6; i++) {
      html += '<line x1="' + (X0 + i * STEP) + '" y1="' + (TRACK_Y + 12) + '" x2="' + (X0 + i * STEP) + '" y2="' + (TRACK_Y + 20) + '" stroke="' + MUTED + '" stroke-width="1.5"/>'
        + mathText(X0 + i * STEP, TRACK_Y + 38, String(i), 12, MUTED);
    }
    html += handleHtml('hdl', 'מספר הכדורים האדומים בשק. החיצים משנים כדור אחד בכל לחיצה', 0, 6, r);
    ctx.draw(html);
    var handle = ctx.el('hdl');
    var box = ctx.extra(stepperHtml('red', 'כדורים אדומים', 'כדור אדום'));
    ctx.register('steps', box);
    var valueEl = box.querySelector('[data-value]');
    function update(acted) {
      var k, list = [], pairs = (r + 1) * r, same = r * (r - 1), diff = 2 * r, shows = pairs > 0;
      for (k = 0; k < r; k++) list.push(1);
      list.push(0);
      var ballHtml = '';
      list.forEach(function (isRed, idx) { ballHtml += ballSvg(62 + 46 * idx, 62, 16, isRed ? RED : BLUE, isRed ? 'א' : 'כ'); });
      ctx.el('balls').innerHTML = ballHtml;
      handle.setAttribute('transform', 'translate(' + (X0 + r * STEP) + ' ' + TRACK_Y + ')');
      handle.setAttribute('aria-valuenow', String(r));
      handle.setAttribute('aria-valuetext', r + ' אדומים וכדור כחול אחד');
      valueEl.textContent = String(r);
      var dg = shows ? gcd(same, pairs) || 1 : 1, rg = shows ? gcd(diff, pairs) || 1 : 1;
      ctx.el('dn').textContent = shows ? String(same / dg) : '–';
      ctx.el('dd').textContent = shows ? String(pairs / dg) : '–';
      ctx.el('rn').textContent = shows ? String(diff / rg) : '–';
      ctx.el('rd').textContent = shows ? String(pairs / rg) : '–';
      ctx.el('pairs').textContent = shows ? 'זוגות: ' + (r + 1) + ' × ' + r + ' = ' + pairs : '';
      var fair = shows && same === diff;
      ctx.el('eq').textContent = !shows ? '' : fair ? '=' : '≠';
      ctx.el('eq').setAttribute('fill', fair ? GREEN : BAD);
      ctx.caption(m(String(r)) + ' אדומים · ' + m('1') + ' כחול · ' + m(String(r + 1)) + ' כדורים');
      if (!shows) {
        ctx.el('legend').textContent = '';
        ctx.note('בשק כדור אחד בלבד, ואי אפשר להוציא שני כדורים. אין כאן משחק ואין הסתברויות. הוסף כדורים אדומים.');
      } else {
        ctx.el('legend').textContent = 'אותו צבע: ' + same + ' זוגות · צבעים שונים: ' + diff + ' זוגות';
        if (r === 3) {
          ctx.note('הוגן! ' + m('4 × 3 = 12') + ' זוגות סדורים: אותו צבע ' + m('3 × 2 = 6') + ', צבעים שונים ' + m('6') + '. לכל שחקן ' + m('6 ÷ 12 = 1 ÷ 2') + '. הוגן נבדק בחישוב, ולא רק בניסוי.', 'good');
          if (acted && !done) { done = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
        } else if (r === 1) {
          ctx.note('בשק אדום אחד וכחול אחד: שני הכדורים תמיד בצבעים שונים. אותו צבע ' + m('0') + ', ולכן רועי מנצח תמיד. לדנה אין סיכוי, וזה לא הוגן.');
        } else {
          ctx.note('דנה ' + frTxt(same, pairs) + ' ורועי ' + frTxt(diff, pairs) + ': ' + (same > diff ? 'לדנה סיכוי גדול יותר. הפחת אדומים.' : 'לרועי סיכוי גדול יותר. הוסף אדומים.') + ' "אפשר לנצח" אינו אומר "הוגן".');
        }
      }
    }
    function setR(v, acted) { r = clamp(v, 0, 6); update(acted); }
    box.querySelector('#redMinus').addEventListener('click', function () { ctx.sfx('tick'); setR(r - 1, true); });
    box.querySelector('#redPlus').addEventListener('click', function () { ctx.sfx('tick'); setR(r + 1, true); });
    hookSlider(ctx, handle, { lo: 0, hi: 6, x0: X0, step: STEP, get: function () { return r; }, set: setR });
    update(false);
  }

  var steps = [
    {
      mode: 'intro', tA: 'ניסוי והוגנות', sub: 'דנה ורועי משחקים בשק ובמחוג. מי מנצח, ואיך יודעים שהמשחק הוגן? משתמשים בכפתורים, במקלדת או בגרירה.',
      tip: 'שלום, אני אליהו. נבדוק מה קרה בניסוי, מה צריך לקרות בחישוב, ומתי משחק הוגן.',
      emoji: '🎲', eq: m('P = k ÷ n'),
      note: 'שכיחות יחסית היא מה שקרה בניסוי. הסתברות היא מה שצריך לקרות, והיא מחושבת מראש.',
      cue: 'מוכן לבדוק ניסוי?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'ניסוי מול חישוב', sub: 'מחוג עם ארבעה חלקים שווים, אחד אדום. לכל שורה בטבלה סמן על הציר את השכיחות היחסית. הקו המקווקו הוא ההסתברות ' + m('0.25') + '. בגרירה, בכפתורי פלוס ומינוס או בחיצים.',
      tip: 'חלק את מספר האדומים במספר הסיבובים. בכל שורה סמן את התוצאה.',
      aspect: [W, 320], alt: 'שלושה צירים מאפס עד חצי, אחד לכל שורה בטבלת הניסוי, וקו מקווקו בהסתברות 0.25; ידית אחת מזיזה את הסמן של השורה הנבחרת',
      cue: 'סמן את השכיחות היחסית בשלוש השורות', cueDone: 'שלושת הסמנים במקום. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'steps', text: 'לחץ על הפלוס כדי להזיז את הסמן, ועבור בין השורות בכפתורים.' }, setup: freqScene
    },
    {
      mode: 'quiz', tA: 'מה גדל?', sub: 'בטבלה עברנו מ־' + m('10') + ' סיבובים ל־' + m('40') + ' ול־' + m('200') + '. מה גדל ומה נשאר במקומו?',
      tip: 'ההסתברות היא תכונה של המחוג, לא של הניסוי.', btn: 'המשך ←',
      win: 'נכון. מספר הסיבובים גדל, וההסתברות נשארת ' + m('0.25') + '.', wrongSay: 'שאל מה משתנה בין שורה לשורה, ומה נקבע על ידי המחוג.',
      opts: [
        { t: 'ההסתברות גדלה', f: 'ההסתברות ' + m('0.25') + ' נקבעת על ידי המחוג ולא זזה. מה שמשתנה בין השורות הוא הניסוי.' },
        { t: 'מספר הסיבובים גדל וההסתברות לא זזה', c: true, f: 'מספר הסיבובים גדל מ־' + m('10') + ' ל־' + m('200') + ', וההסתברות נשארת ' + m('0.25') + '.' },
        { t: 'השכיחות היחסית גדלה', f: 'השכיחות ירדה: ' + m('0.4') + ', ' + m('0.325') + ', ' + m('0.26') + '. היא התקרבה להסתברות.' },
        { t: 'בסוף השכיחות חייבת להיות בדיוק ' + m('0.25'), f: 'היא מתקרבת, אבל אינה חייבת להשתוות: ' + m('0.26') + ' בניסוי של ' + m('200') + ' סיבובים.' }
      ],
      hints: ['הסתכל על שלוש השורות בטבלה.', 'מה נקבע על ידי המחוג, ומה נקבע על ידי כמות הסיבובים?', 'המחוג לא השתנה בין השורות.']
    },
    {
      mode: 'quiz', tA: 'שכיחות יחסית', sub: 'במחוג הוגן עם ארבעה חלקים שווים, אחד אדום, יצא אדום ' + m('12') + ' פעמים ב־' + m('40') + ' סיבובים. מה השכיחות היחסית?',
      tip: 'מחלקים את מספר הפעמים במספר כל הסיבובים.', btn: 'המשך ←',
      win: 'נכון. ' + m('12 ÷ 40 = 0.3') + '.', wrongSay: 'השכיחות היחסית היא מה שקרה בניסוי הזה.',
      opts: [
        { t: m('0.25'), f: 'זו ההסתברות המחושבת, לא מה שקרה בניסוי.' },
        { t: m('12 ÷ 28 ≈ 0.43'), f: 'המכנה הוא כל הסיבובים (' + m('40') + '), לא הסיבובים שבהם לא יצא אדום.' },
        { t: m('12 ÷ 40 = 0.3'), c: true, f: 'מחלקים את מספר הפעמים במספר הסיבובים: ' + m('12 ÷ 40 = 0.3') + '.' },
        { t: m('40 ÷ 12 ≈ 3.3'), f: 'היחס הפוך: מספר הפעמים הוא המונה.' }
      ],
      hints: ['כמה פעמים יצא אדום, וכמה סיבובים היו בסך הכול?', 'המונה הוא מספר הפעמים. המכנה הוא מספר הסיבובים.', m('12') + ' חלקי ' + m('40') + '.']
    },
    {
      mode: 'scene', tA: 'בלי החזרה', sub: 'בשק שלושה אסימונים A, B, C. מוציאים אחד, ואז עוד אחד בלי להחזיר. סמן את כל הזוגות האפשריים בטבלה. בגרירה, בחיצים ובאנטר או בכפתורים.',
      tip: 'אחרי ההוצאה הראשונה נשארו רק שני אסימונים. התאים האפורים חסומים.',
      aspect: [W, 320], alt: 'טבלה של שלוש שורות ושלוש עמודות: העמודה היא האסימון הראשון והשורה השני; האלכסון חסום; אפשר לסמן את שאר התאים',
      cue: 'סמן את כל הזוגות הסדורים בלי החזרה', cueDone: 'סימנת שישה זוגות. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'arrows', text: 'הזז את הסמן בחצים וסמן זוג באנטר או בכפתור סמן.' }, setup: pairsScene
    },
    {
      mode: 'quiz', tA: 'ארבעה אסימונים', sub: 'בשקית ארבעה אסימונים A, B, C, D. מוציאים שניים בזה אחר זה בלי החזרה. כמה זוגות סדורים אפשריים?',
      tip: 'בשלב הראשון ארבע אפשרויות. כמה נשארו בשלב השני?', btn: 'המשך ←',
      win: 'נכון. ' + m('4 × 3 = 12') + '.', wrongSay: 'ספור כמה אסימונים נשארו בשלב השני.',
      opts: [
        { t: m('16'), f: 'זה עם החזרה: בשלב השני נשארו רק ' + m('3') + ' אסימונים.' },
        { t: m('6'), f: 'AB ו־BA הם שני זוגות שונים כשהסדר נרשם.' },
        { t: m('8'), f: 'מכפילים ' + m('4 × 3') + ', לא מחברים אחד פחות ומוסיפים.' },
        { t: m('12'), c: true, f: 'ארבע אפשרויות בשלב הראשון ושלוש בשני: ' + m('4 × 3 = 12') + '.' }
      ],
      hints: ['כמה אפשרויות יש לאסימון הראשון?', 'אחרי שהוצאנו אחד, כמה אסימונים נשארו?', m('4 × 3') + '.']
    },
    {
      mode: 'quiz', tA: 'שני אדומים', sub: 'בשק שני כדורים אדומים R1 ו־R2 וכדור כחול B. מוציאים שניים בלי החזרה. הזוגות הסדורים: R1R2, R2R1, R1B, R2B, BR1, BR2. מה ההסתברות לשני אדומים?',
      tip: 'ספור כמה מתוך ששת הזוגות הם שני אדומים.', btn: 'המשך ←',
      win: 'נכון. ' + m('2 ÷ 6 = 1 ÷ 3') + '.', wrongSay: 'ספור את הזוגות המתאימים מתוך כל ' + m('6') + ' הזוגות.',
      opts: [
        { t: m('4 ÷ 9'), f: 'זה חישוב כאילו הכדור הראשון חזר. אחרי ההוצאה נשארו פחות עצמים. ספור שוב את המכנה.' },
        { t: m('2 ÷ 3'), f: 'זו רק ההסתברות לאדום בהוצאה הראשונה. צריך גם שהשני יהיה אדום.' },
        { t: m('1 ÷ 2'), f: 'זה רק השלב השני, אחרי שיצא אדום. מונים זוגות סדורים שלמים.' },
        { t: m('1 ÷ 3'), c: true, f: 'שני זוגות, R1R2 ו־R2R1, מתוך ' + m('6') + ': ' + m('2 ÷ 6 = 1 ÷ 3') + '.' }
      ],
      hints: ['כמה זוגות יש בסך הכול?', 'אילו זוגות הם שני אדומים?', 'שני זוגות מתוך שישה.']
    },
    {
      mode: 'scene', tA: 'משחק הוגן', sub: 'בשק r כדורים אדומים וכדור כחול אחד. מוציאים שניים בלי החזרה. דנה מנצחת באותו צבע, רועי בצבעים שונים. קבע את r כך שהמשחק יהיה הוגן. בגרירה, בכפתורים או בחיצים.',
      tip: 'הוגן אומר שלשני השחקנים אותה הסתברות לנצח. השוו את שני השברים.',
      aspect: [W, 372], alt: 'שק עם r כדורים אדומים וכדור כחול אחד, שני שברים של דנה ורועי וידית שקובעת את מספר האדומים',
      cue: 'קבע את מספר האדומים כך שההסתברויות שוות', cueDone: 'המשחק הוגן. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'steps', text: 'לחץ על הפלוס או על המינוס והשווה בין שני השברים.' }, setup: fairScene
    },
    {
      mode: 'quiz', tA: 'מעט סיבובים', sub: 'מחוג הוגן סובב ' + m('10') + ' פעמים, ודנה ניצחה ' + m('7') + ' פעמים. האם המחוג אינו הוגן?',
      tip: 'האם עשר הטלות מספיקות כדי להסיק מסקנה?', btn: 'המשך ←',
      win: 'נכון. מעט סיבובים לא מוכיחים, ובודקים הוגנות בחישוב.', wrongSay: 'שכיחות יחסית מניסוי קצר אינה ההסתברות.',
      opts: [
        { t: 'כן, ' + m('7') + ' מתוך ' + m('10') + ' יותר מחצי', f: 'מעט סיבובים לא מוכיחים. גם מחוג הוגן לא נותן תוצאות שוות בדיוק.' },
        { t: 'בסיבוב הבא רועי בטוח מנצח', f: 'למחוג אין זיכרון. כל סיבוב הוא ניסוי חדש.' },
        { t: 'אי אפשר להסיק; בודקים בחישוב ההסתברויות', c: true, f: 'עשרה סיבובים הם מעט. הוגנות נבדקת בחישוב ההסתברויות.' },
        { t: 'ההסתברות של דנה היא עכשיו ' + m('0.7'), f: 'זה מה שקרה בניסוי הזה, כלומר שכיחות יחסית. ההסתברות היא תכונה של המשחק ולא השתנתה.' }
      ],
      hints: ['כמה סיבובים היו?', 'האם מחוג הוגן חייב לתת תוצאות שוות בדיוק?', 'הוגנות נבדקת בחישוב.']
    },
    {
      mode: 'quiz', tA: 'שתי קוביות', sub: 'דנה מנצחת אם סכום שתי קוביות זוגי, ורועי אם הוא אי זוגי. האם המשחק הוגן?',
      tip: 'ספור צירופים של שתי הקוביות, לא סכומים.', btn: 'לסיכום ←',
      win: 'נכון. ' + m('18') + ' מתוך ' + m('36') + ' לכל אחד.', wrongSay: 'סופרים צירופים שווי סיכוי ומשווים הסתברויות.',
      opts: [
        { t: 'לא, כי יש ' + m('6') + ' סכומים זוגיים ו־' + m('5') + ' אי זוגיים', f: 'סכומים אינם שווי סיכוי. סופרים צירופים מתוך ' + m('36') + '.' },
        { t: 'לא, כי הסכום ' + m('7') + ' הכי נפוץ', f: m('7') + ' הוא אי זוגי, אבל זה סכום אחד. בודקים את כל הצירופים.' },
        { t: 'כן, כי אפשר לנצח בשני המקרים', f: '"אפשר לנצח" אינו "הוגן". צריך הסתברויות שוות.' },
        { t: 'כן: ' + m('18') + ' מתוך ' + m('36') + ' לכל אחד', c: true, f: 'סכום זוגי: ' + m('3 × 3 + 3 × 3 = 18') + ' צירופים, וסכום אי זוגי ' + m('18') + ': חצי לכל אחד.' }
      ],
      hints: ['כמה צירופים יש בשתי קוביות?', 'כמה צירופים נותנים סכום זוגי? זוגי עם זוגי או אי זוגי עם אי זוגי.', m('18') + ' מתוך ' + m('36') + ' לכל שחקן.']
    },
    {
      mode: 'finish', tA: 'סיימת: ניסוי והוגנות', sub: 'בדקנו שלושה דברים: ניסוי אינו הסתברות, בלי החזרה המכנה קטן, והוגן נבדק בחישוב.',
      tip: 'כל הכבוד. בכל משחק בדוק קודם בחישוב מי מנצח בכמה מהזוגות.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'הכלל שלקחת איתך:',
      formula: 'משחק הוגן כשהסתברות דנה שווה להסתברות רועי, ולא כשהתוצאות בניסוי שוות'
    }
  ];

  var BONUS_BAGS = [[2, 2], [3, 2], [4, 1], [1, 3], [3, 3]];

  window.NoamGame.boot({
    slug: 'probability-experiments-fairness-grade8',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'שכיחות יחסית מול הסתברות', math: '4 ÷ 10 = 0.4' },
      { step: 3, name: 'חישוב שכיחות יחסית', math: '12 ÷ 40 = 0.3' },
      { step: 5, name: 'זוגות סדורים בלי החזרה', math: '4 × 3 = 12' },
      { step: 6, name: 'הסתברות בלי החזרה', math: '2 ÷ 6 = 1 ÷ 3' },
      { step: 8, name: 'מעט סיבובים אינם הוכחה', math: '7 ÷ 10 ≠ P' },
      { step: 9, name: 'הוגנות נבדקת בחישוב', math: '18 ÷ 36 = 1 ÷ 2' }
    ],
    bonus: {
      label: 'מכונת המשחקים 🎲', closeLabel: 'סגור את המכונה', hint: 'שק משני צבעים, שני כדורים בלי החזרה: מצא את ההסתברות לאותו צבע.',
      setup: function (box, ctx) {
        var idx = 0, bag, gNum = 0, gDen = 1;
        box.innerHTML = '<div class="bTitle">מכונת המשחקים</div><div class="bSub" data-q></div>'
          + '<svg data-bag viewBox="0 0 402 100" dir="ltr" role="img" aria-label="שק כדורים אדומים וכחולים" style="width:100%;height:auto;display:block"></svg>'
          + stepperHtml('bn', 'מונה', 'מונה').replace(/id="bnMinus"/, 'data-bn="-1"').replace(/id="bnPlus"/, 'data-bn="1"')
          + stepperHtml('bd', 'מכנה', 'מכנה').replace(/id="bdMinus"/, 'data-bd="-1"').replace(/id="bdPlus"/, 'data-bd="1"')
          + '<div class="bOk" data-ok hidden aria-live="polite"></div>'
          + '<button type="button" class="bDice" data-check style="min-height:44px;min-width:44px">בדוק</button>'
          + '<button type="button" class="bDice" data-roll style="min-height:44px;min-width:44px">שק הבא ↻</button>';
        var vals = box.querySelectorAll('[data-value]');
        function showGuess() { vals[0].textContent = String(gNum); vals[1].textContent = String(gDen); }
        function load() {
          bag = BONUS_BAGS[idx % BONUS_BAGS.length];
          var svg = '', i, n = bag[0] + bag[1];
          for (i = 0; i < n; i++) svg += ballSvg(40 + 50 * i, 50, 18, i < bag[0] ? RED : BLUE, i < bag[0] ? 'א' : 'כ');
          box.querySelector('[data-bag]').innerHTML = svg;
          box.querySelector('[data-q]').innerHTML = 'בשק ' + bag[0] + ' אדומים ו־' + bag[1] + ' כחולים. מוציאים שניים בלי החזרה. מה ההסתברות לאותו צבע? בחר מונה ומכנה של זוגות סדורים.';
          gNum = 0; gDen = 1;
          showGuess();
          box.querySelector('[data-ok]').hidden = true;
        }
        box.querySelectorAll('[data-bn]').forEach(function (b) {
          b.addEventListener('click', function () { gNum = clamp(gNum + Number(b.getAttribute('data-bn')), 0, 42); ctx.sfx('click'); showGuess(); });
        });
        box.querySelectorAll('[data-bd]').forEach(function (b) {
          b.addEventListener('click', function () { gDen = clamp(gDen + Number(b.getAttribute('data-bd')), 1, 42); ctx.sfx('click'); showGuess(); });
        });
        box.querySelector('[data-check]').addEventListener('click', function () {
          var n = bag[0] + bag[1], total = n * (n - 1), k = bag[0] * (bag[0] - 1) + bag[1] * (bag[1] - 1);
          var good = gNum * total === k * gDen;
          var okEl = box.querySelector('[data-ok]');
          okEl.hidden = false;
          okEl.textContent = good ? 'נכון! ' + k + ' זוגות מתוך ' + total + (k * 2 === total ? ': המשחק הוגן.' : ': המשחק לא הוגן.')
            : 'נסה שוב: המכנה הוא כל הזוגות הסדורים בלי החזרה, והמונה הוא הזוגות בצבע אחד.';
          okEl.style.color = good ? PAL.good : BAD;
          ctx.sfx(good ? 'correct' : 'error');
        });
        box.querySelector('[data-roll]').addEventListener('click', function () { ctx.sfx('click'); idx++; load(); });
        load();
      }
    }
  });
}());
