(function () {
  'use strict';
  var m = window.NoamGame.m;
  var P = window.NoamGame.palette;
  var INK = P.ink, MAIN = P.main, SOFT = P.soft, LINE = P.line;
  var WARM = '#f59e0b', WARM_SOFT = '#fdf0d8', GOOD = '#1d7a46', GOOD_SOFT = '#e9f9ef';
  var BAD = '#c2234b', BAD_SOFT = '#fde8ec';
  var W = 402;
  var FOCUS = '<style>.fk:focus-visible{outline:3px solid ' + MAIN + ';outline-offset:2px}.fk{cursor:pointer}</style>';

  function key(e, map) {
    var k = e.key === ' ' ? 'Space' : e.key;
    if (map[k]) { e.preventDefault(); map[k](); }
  }
  function fmt(n) { return String(n).replace('-', '−'); }
  function txt(id, x, y, size, fill, s) {
    return '<text id="' + id + '" x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + fill
      + '" text-anchor="middle" font-family="Secular One, sans-serif">' + s + '</text>';
  }

  /* ---------- סצנה 1: פותחים חבילות ---------- */
  function packScene(ctx) {
    var conn = { x: false, n: false };
    var kinds = ['x', 'n'];
    var cx = { x: [48, 244], n: [132, 328] };
    var html = FOCUS
      + '<circle cx="201" cy="44" r="26" fill="' + MAIN + '"/>' + txt('mul', 201, 53, 28, '#fff', '2');
    [0, 1].forEach(function (p) {
      var x0 = 14 + p * 196;
      html += '<rect x="' + x0 + '" y="120" width="178" height="120" rx="14" fill="none" stroke="' + LINE
        + '" stroke-width="2.5" stroke-dasharray="7 5"/>'
        + '<text x="' + (x0 + 89) + '" y="142" font-size="14" fill="' + INK + '" text-anchor="middle">חבילה ' + (p ? 'ב' : 'א') + '</text>';
    });
    kinds.forEach(function (k) {
      [0, 1].forEach(function (p) {
        var label = k === 'x' ? 'x' : '3';
        html += '<g class="fk" id="card_' + k + p + '" data-k="' + k + '" data-p="' + p + '" tabindex="0" role="button"'
          + ' aria-label="הכרטיס ' + label + ' בחבילה ' + (p ? 'ב' : 'א') + '">'
          + '<rect id="r_' + k + p + '" x="' + (cx[k][p] - 36) + '" y="154" width="72" height="68" rx="10" fill="#fff" stroke="' + MAIN + '" stroke-width="2.5"/>'
          + txt('t_' + k + p, cx[k][p], 197, 28, INK, label) + '</g>';
      });
    });
    kinds.forEach(function (k) {
      [0, 1].forEach(function (p) {
        html += '<line id="ar_' + k + p + '" x1="201" y1="72" x2="' + cx[k][p] + '" y2="150" stroke="' + WARM
          + '" stroke-width="3.5" stroke-linecap="round" opacity="0"/>';
      });
    });
    html += '<g id="hd" style="cursor:grab"><circle id="hdc" cx="201" cy="86" r="22" fill="' + WARM + '" stroke="' + INK + '" stroke-width="2"/>'
      + txt('hdt', 201, 93, 18, INK, '▼') + '</g>';
    ctx.draw(html);
    var hd = ctx.el('hd');
    var hx = 201, hy = 86;
    function nearest(x, y) {
      var best = null, bd = 74;
      kinds.forEach(function (k) {
        if (conn[k]) return;
        [0, 1].forEach(function (p) {
          var d = Math.hypot(x - cx[k][p], y - 188);
          if (d < bd) { bd = d; best = k; }
        });
      });
      return best;
    }
    function moveHd(x, y) {
      ctx.el('hdc').setAttribute('cx', x); ctx.el('hdc').setAttribute('cy', y);
      ctx.el('hdt').setAttribute('x', x); ctx.el('hdt').setAttribute('y', y + 7);
    }
    ctx.drag(hd, {
      move: function (x, y) { hx = Math.max(20, Math.min(W - 20, x)); hy = Math.max(20, Math.min(270, y)); moveHd(hx, hy); },
      end: function () {
        var k = nearest(hx, hy);
        moveHd(201, 86);
        if (k) connect(k); else ctx.note('גרור את הכדור הכתום אל כרטיס ' + m('x') + ' או אל כרטיס ' + m('3') + ', או השתמש בכפתורים.');
      }
    });
    function render() {
      kinds.forEach(function (k) {
        [0, 1].forEach(function (p) {
          var on = conn[k];
          ctx.el('ar_' + k + p).setAttribute('opacity', on ? '1' : '0');
          ctx.el('r_' + k + p).setAttribute('fill', on ? WARM_SOFT : '#fff');
          ctx.el('t_' + k + p).textContent = on ? (k === 'x' ? '2x' : '6') : (k === 'x' ? 'x' : '3');
        });
      });
      bx.disabled = conn.x; bn.disabled = conn.n;
      if (conn.x && conn.n) {
        ctx.caption(m('2x + 6 = 14'));
        ctx.note('שני החיצים חוברו: ' + m('2(x + 3) = 2x + 6') + '. עכשיו ' + m('2x + 6 = 14') + ', ' + m('2x = 8') + ', ' + m('x = 4') + '. בדיקה: ' + m('2(4 + 3) = 14') + '.', 'good');
        ctx.solved();
      } else if (conn.x) {
        ctx.caption(m('2(x + 3) = 2x + 3 ?'));
        ctx.note('כפלת רק את ' + m('x') + '. גם ' + m('3') + ' נמצא בחבילה, ולכן ' + m('2 · 3 = 6') + '. עם ' + m('x = 1') + ': משמאל ' + m('2 · 4 = 8') + ', ומימין ' + m('2x + 3 = 5') + '.', 'bad');
      } else if (conn.n) {
        ctx.caption(m('2(x + 3) = x + 6 ?'));
        ctx.note('כפלת רק את ' + m('3') + '. גם ' + m('x') + ' מוכפל ב־' + m('2') + ': ' + m('2 · x = 2x') + '.', 'bad');
      } else {
        ctx.caption(m('2(x + 3) = 14'));
        ctx.note('חבר את המכפיל ' + m('2') + ' לשני האיברים בחבילה, ' + m('x') + ' וגם ' + m('3') + '.');
      }
    }
    function connect(k) {
      if (conn[k]) return;
      conn[k] = true;
      ctx.sfx(conn.x && conn.n ? 'correct' : 'click');
      if (conn.x && conn.n) ctx.burst(16);
      render();
    }
    var bx = ctx.button('כפול את x', function () { connect('x'); }, { id: 'mulX', target: 'mulX' });
    var bn = ctx.button('כפול את 3', function () { connect('n'); }, { id: 'mulN', target: 'mulN' });
    ctx.button('התחל מחדש', function () {
      conn.x = false; conn.n = false; ctx.sfx('click'); render();
    }, { ghost: true, id: 'mulReset' });
    kinds.forEach(function (k) {
      [0, 1].forEach(function (p) {
        var g = ctx.el('card_' + k + p);
        g.addEventListener('click', function () { connect(k); });
        g.addEventListener('keydown', function (e) {
          var other = ctx.el('card_' + (k === 'x' ? 'n' : 'x') + p);
          key(e, {
            Enter: function () { connect(k); }, Space: function () { connect(k); },
            ArrowLeft: function () { other.focus(); }, ArrowRight: function () { other.focus(); }
          });
        });
      });
    });
    render();
  }

  /* ---------- סצנה 2: פותרים צעד אחר צעד ---------- */
  var SOLVE = [
    { top: '3(x − 1) = 9', ask: 'פתח את הסוגריים.', c: 1,
      opts: ['3x − 1 = 9', '3x − 3 = 9', '3x + 3 = 9'],
      fb: [
        'כפלת רק את ' + m('x') + '. גם ' + m('−1') + ' בחבילה, ולכן ' + m('3 · (−1) = −3') + '.',
        '',
        m('3 · (−1) = −3') + ', לא ' + m('+3') + '. כפל של חיובי בשלילי נותן שלילי.'],
      ok: 'פתיחה נכונה: ' + m('3(x − 1) = 3x − 3') + '.' },
    { top: '3x − 3 = 9', ask: 'הוסף ' + m('3') + ' לשני האגפים.', c: 0,
      opts: ['3x = 12', '3x = 6', '3x = 9'],
      fb: [
        '',
        'הורדת ' + m('3') + ' במקום להוסיף. כדי לבטל ' + m('−3') + ' מוסיפים ' + m('3') + ', ומקבלים ' + m('9 + 3 = 12') + '.',
        'הוספת ' + m('3') + ' רק באגף אחד. צריך להוסיף בשני האגפים: ' + m('9 + 3 = 12') + '.'],
      ok: m('3x − 3 + 3 = 3x') + ' ו־' + m('9 + 3 = 12') + '.' },
    { top: '3x = 12', ask: 'חלק את שני האגפים ב־' + m('3') + '.', c: 2,
      opts: ['x = 12', 'x = 36', 'x = 4'],
      fb: [
        m('3x') + ' פירושו שלוש פעמים ' + m('x') + '. מחלקים ב־' + m('3') + ' בשני האגפים, ולא עוצרים.',
        'כפלת ב־' + m('3') + ' במקום לחלק. ' + m('3x') + ' הוא כבר כפל, והפעולה ההפוכה היא חילוק.',
        ''],
      ok: m('12 ÷ 3 = 4') + ', כלומר ' + m('x = 4') + '.' },
    { top: '3(x − 1) = 9,  x = 4', ask: 'בדוק בהצבה במשוואה המקורית.', c: 0,
      opts: ['3(4 − 1) = 9  →  9 = 9', '3 · 4 − 1 = 11', '12 = 9'],
      fb: [
        '',
        'ההצבה חישבה בלי הסוגריים. המכפיל ' + m('3') + ' חל על ' + m('4 − 1') + ', לא רק על ' + m('4') + '.',
        'חישבת ' + m('3 · 4') + ' ושכחת להחסיר ' + m('1') + ' בתוך הסוגריים לפני הכפל.'],
      ok: m('3(4 − 1) = 3 · 3 = 9') + '. הבדיקה במשוואה המקורית, עם הסוגריים, תופסת גם טעות בפתיחה.' }
  ];

  function solveScene(ctx) {
    var step = 0, sel = 0, finished = false, trail = [SOLVE[0].top];
    var CY = [100, 162, 224];
    var html = FOCUS
      + '<rect id="topBox" x="30" y="14" width="342" height="60" rx="14" fill="' + SOFT + '" stroke="' + MAIN + '" stroke-width="2.5" stroke-dasharray="7 5"/>'
      + txt('eqTop', 201, 54, 26, INK, '');
    [0, 1, 2].forEach(function (i) {
      html += '<g class="fk" id="oc' + i + '" tabindex="0" role="button" aria-label="אפשרות ' + (i + 1) + '"><rect id="ocr' + i + '" x="40" y="' + CY[i]
        + '" width="322" height="50" rx="12" fill="#fff" stroke="' + LINE + '" stroke-width="2.5"/>'
        + txt('ct' + i, 201, CY[i] + 33, 22, INK, '') + '</g>';
    });
    ctx.draw(html);
    function render() {
      var S = SOLVE[Math.min(step, SOLVE.length - 1)];
      ctx.el('eqTop').textContent = finished ? 'x = 4' : S.top;
      [0, 1, 2].forEach(function (i) {
        var r = ctx.el('ocr' + i), g = ctx.el('oc' + i);
        ctx.el('ct' + i).textContent = finished ? '' : S.opts[i];
        g.style.display = finished ? 'none' : '';
        g.setAttribute('tabindex', finished ? '-1' : '0');
        g.setAttribute('aria-label', 'אפשרות ' + (i + 1) + ' מתוך 3: ' + S.opts[i] + (i === sel ? ', מסומנת' : ''));
        r.setAttribute('stroke', i === sel ? MAIN : LINE);
        r.setAttribute('fill', i === sel ? WARM_SOFT : '#fff');
        r.setAttribute('stroke-width', i === sel ? '4' : '2.5');
      });
      ctx.caption(m(trail.join('  →  ')));
      [prevB, nextB, pickB].forEach(function (b) { b.disabled = finished; });
    }
    function setSel(i, focus) {
      sel = (i + 3) % 3; ctx.sfx('tick'); render();
      if (focus) ctx.el('oc' + sel).focus();
    }
    function choose(i) {
      if (finished) return;
      var S = SOLVE[step];
      if (i !== S.c) {
        ctx.sfx('error');
        ctx.note('נסה שוב: ' + S.fb[i], 'bad');
        return;
      }
      ctx.sfx('correct');
      step += 1;
      if (step >= SOLVE.length) {
        finished = true;
        trail.push('3(4 − 1) = 9');
        render();
        ctx.burst(18);
        ctx.note(S.ok + ' דרך אחרת: לחלק קודם ב־' + m('3') + ' ומקבלים ' + m('x − 1 = 3') + '. שתי המשוואות ' + m('3(x − 1) = 9') + ' ו־' + m('x − 1 = 3') + ' שקולות.', 'good');
        ctx.solved();
        return;
      }
      trail.push(S.opts[i]);
      sel = 0;
      render();
      ctx.note('נכון! ' + S.ok + ' עכשיו: ' + SOLVE[step].ask, 'good');
    }
    [0, 1, 2].forEach(function (i) {
      var g = ctx.el('oc' + i);
      var sy = 0, cy = 0;
      ctx.drag(g, {
        start: function (x, y) { sy = y; cy = 0; sel = i; render(); },
        move: function (x, y) {
          cy = Math.max(-CY[i] + 20, Math.min(10, y - sy));
          g.setAttribute('transform', 'translate(0 ' + cy + ')');
        },
        end: function () {
          g.removeAttribute('transform');
          if (CY[i] + cy < 70) choose(i);
        }
      });
      g.addEventListener('keydown', function (e) {
        key(e, {
          ArrowDown: function () { setSel(i + 1, true); }, ArrowRight: function () { setSel(i + 1, true); },
          ArrowUp: function () { setSel(i - 1, true); }, ArrowLeft: function () { setSel(i - 1, true); },
          Enter: function () { sel = i; choose(i); }, Space: function () { sel = i; choose(i); }
        });
      });
    });
    var prevB = ctx.button('אפשרות קודמת', function () { setSel(sel - 1, false); }, { id: 'solvePrev' });
    var nextB = ctx.button('אפשרות הבאה', function () { setSel(sel + 1, false); }, { id: 'solveNext' });
    var pickB = ctx.button('בחר באפשרות המסומנת', function () { choose(sel); }, { id: 'solvePick', target: 'pick' });
    ctx.button('התחל מחדש', function () {
      step = 0; sel = 0; finished = false; trail = [SOLVE[0].top];
      ctx.sfx('click'); render();
      ctx.note('פתח את הסוגריים: בחר את המשוואה השקולה הבאה.');
    }, { ghost: true, id: 'solveReset' });
    render();
    ctx.note('פתח את הסוגריים: בחר את המשוואה השקולה הבאה. גרור כרטיס למעלה, או השתמש בכפתורים ובחיצים.');
  }

  /* ---------- סצנה 3: שקילות ---------- */
  var PAIRS = [
    { e: [
        { t: '2(x + 3) = 14', s: function (x) { return '2(' + x + ' + 3)'; }, L: function (x) { return 2 * (x + 3); }, R: 14 },
        { t: '2x + 6 = 14', s: function (x) { return '2 · ' + x + ' + 6'; }, L: function (x) { return 2 * x + 6; }, R: 14 }],
      eq: true,
      wrong: 'הסוגריים נפתחו נכון, ופתיחה נכונה לא משנה את הפתרון. בשתיהן ' + m('x = 4') + '.',
      ok: 'בשתיהן ' + m('x = 4') + '. אותו פתרון, ולכן שקולות.' },
    { e: [
        { t: '2(x + 3) = 14', s: function (x) { return '2(' + x + ' + 3)'; }, L: function (x) { return 2 * (x + 3); }, R: 14 },
        { t: '2x + 3 = 14', s: function (x) { return '2 · ' + x + ' + 3'; }, L: function (x) { return 2 * x + 3; }, R: 14 }],
      eq: false,
      wrong: 'שקילות היא אותו פתרון. הראשונה נותנת ' + m('x = 4') + ', והשנייה ' + m('2x = 11') + ', כלומר ' + m('x = 5.5') + '. בהצבת ' + m('x = 4') + ' בשנייה: ' + m('2 · 4 + 3 = 11') + ', לא ' + m('14') + '.',
      ok: 'הראשונה: ' + m('x = 4') + '. השנייה: ' + m('x = 5.5') + '. פתרונות שונים, ולכן לא שקולות.' },
    { e: [
        { t: '3(x − 1) = 9', s: function (x) { return '3(' + x + ' − 1)'; }, L: function (x) { return 3 * (x - 1); }, R: 9 },
        { t: 'x − 1 = 3', s: function (x) { return x + ' − 1'; }, L: function (x) { return x - 1; }, R: 3 }],
      eq: true,
      wrong: 'חילקנו את שני האגפים ב־' + m('3') + ', וזה לא משנה את הפתרון. בשתיהן ' + m('x = 4') + '.',
      ok: 'בשתיהן ' + m('x = 4') + '. חלוקה בשני האגפים שומרת על השקילות.' },
    { e: [
        { t: '3(x − 1) = 9', s: function (x) { return '3(' + x + ' − 1)'; }, L: function (x) { return 3 * (x - 1); }, R: 9 },
        { t: '3x − 1 = 9', s: function (x) { return '3 · ' + x + ' − 1'; }, L: function (x) { return 3 * x - 1; }, R: 9 }],
      eq: false,
      wrong: 'בדוק ' + m('x = 4') + ': משמאל ' + m('3(4 − 1) = 9') + ', ובשנייה ' + m('3 · 4 − 1 = 11') + ', לא ' + m('9') + '.',
      ok: 'הראשונה: ' + m('x = 4') + '. השנייה: ' + m('3x = 10') + ', כלומר ' + m('x = 3⅓') + '. פתרונות שונים, ולכן לא שקולות.' }
  ];

  function equivScene(ctx) {
    var pi = 0, x = 0, status = 'new', allDone = false;
    var X0 = 31, DX = 42.5;
    var html = FOCUS;
    [0, 1].forEach(function (i) {
      html += '<rect x="' + (14 + i * 190) + '" y="12" width="184" height="50" rx="12" fill="' + SOFT + '" stroke="' + LINE + '" stroke-width="2"/>'
        + txt('e' + i, 106 + i * 190, 45, 19, INK, '');
    });
    html += '<line x1="' + X0 + '" y1="130" x2="' + (X0 + 8 * DX) + '" y2="130" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>';
    for (var i = 0; i <= 8; i++) {
      html += '<line x1="' + (X0 + i * DX) + '" y1="122" x2="' + (X0 + i * DX) + '" y2="138" stroke="' + INK + '" stroke-width="2"/>'
        + txt('tk' + i, X0 + i * DX, 160, 15, INK, String(i));
    }
    [0, 1].forEach(function (i) {
      html += '<rect id="row' + i + '" x="14" y="' + (182 + i * 62) + '" width="374" height="52" rx="12" fill="#fff" stroke="' + LINE + '" stroke-width="2"/>'
        + txt('rt' + i, 201, 215 + i * 62, 21, INK, '');
    });
    html += '<g class="fk" id="mk" tabindex="0" role="slider" aria-label="ערך x על הציר" aria-valuemin="0" aria-valuemax="8" aria-valuenow="0" style="cursor:ew-resize">'
      + '<circle id="mkc" cx="' + X0 + '" cy="130" r="14" fill="' + INK + '" stroke="#fff" stroke-width="3"/>'
      + '<rect id="mkg" x="' + (X0 - 22) + '" y="108" width="44" height="44" fill="transparent"/></g>';
    ctx.draw(html);
    function cur() { return PAIRS[pi]; }
    function holds(e) { return e.L(x) === e.R; }
    function refutes() { var e = cur().e; return holds(e[0]) !== holds(e[1]); }
    function render() {
      var e = cur().e;
      e.forEach(function (q, i) {
        ctx.el('e' + i).textContent = q.t;
        var L = q.L(x), ok = L === q.R;
        ctx.el('rt' + i).textContent = q.s(fmt(x)) + ' = ' + fmt(L) + (ok ? '  ✓' : ' ≠ ' + q.R + '  ✗');
        ctx.el('row' + i).setAttribute('fill', ok ? GOOD_SOFT : '#fff');
        ctx.el('row' + i).setAttribute('stroke', ok ? GOOD : LINE);
        ctx.el('rt' + i).setAttribute('fill', ok ? GOOD : INK);
      });
      var n = (holds(e[0]) ? 1 : 0) + (holds(e[1]) ? 1 : 0);
      ctx.el('mkc').setAttribute('fill', n === 2 ? GOOD : n === 1 ? WARM : INK);
      ctx.el('mkc').setAttribute('cx', X0 + x * DX);
      ctx.el('mkg').setAttribute('x', X0 + x * DX - 22);
      ctx.el('mk').setAttribute('aria-valuenow', String(x));
      ctx.caption(m('x = ' + x));
      var open = status !== 'done';
      minusB.disabled = x <= 0; plusB.disabled = x >= 8;
      yesB.disabled = !open; noB.disabled = !open;
      nextB.disabled = open || pi >= PAIRS.length - 1;
    }
    function setX(v) {
      v = Math.max(0, Math.min(8, v));
      if (v === x) return;
      x = v; ctx.sfx('tick');
      if (status === 'needCounter' && refutes()) { finishPair(true); return; }
      render();
    }
    function finishPair(byCounter) {
      status = 'done';
      ctx.sfx('correct'); ctx.burst(14);
      render();
      var P0 = cur();
      ctx.note((P0.eq ? '' : 'דוגמה נגדית: ב־' + m('x = ' + x) + ' משוואה אחת מתקיימת והשנייה לא. ') + P0.ok, 'good');
      if (pi >= PAIRS.length - 1) {
        allDone = true;
        ctx.solved();
      }
    }
    function classify(guess) {
      if (status === 'done') return;
      var P0 = cur();
      if (guess !== P0.eq) { ctx.sfx('error'); ctx.note('נסה שוב: ' + P0.wrong, 'bad'); return; }
      if (P0.eq || refutes()) { finishPair(false); return; }
      status = 'needCounter';
      ctx.sfx('click');
      ctx.note('נכון, הן לא שקולות. עכשיו הראה למה: הזז את הסמן ל־' + m('x') + ' שבו משוואה אחת מתקיימת והשנייה לא.', 'warn');
      render();
    }
    ctx.drag(ctx.el('mk'), {
      move: function (px) { setX(Math.round((px - X0) / DX)); }
    });
    ctx.el('mk').addEventListener('keydown', function (e) {
      key(e, {
        ArrowRight: function () { setX(x + 1); }, ArrowUp: function () { setX(x + 1); },
        ArrowLeft: function () { setX(x - 1); }, ArrowDown: function () { setX(x - 1); }
      });
    });
    var minusB = ctx.button('−1', function () { setX(x - 1); }, { id: 'xMinus' });
    var plusB = ctx.button('+1', function () { setX(x + 1); }, { id: 'xPlus' });
    var yesB = ctx.button('שקולות', function () { classify(true); }, { id: 'eqYes', target: 'yes' });
    var noB = ctx.button('לא שקולות', function () { classify(false); }, { id: 'eqNo' });
    var nextB = ctx.button('הזוג הבא ←', function () {
      if (status !== 'done' || pi >= PAIRS.length - 1) return;
      pi += 1; x = 0; status = 'new'; ctx.sfx('click'); render(); intro();
    }, { ghost: true, id: 'pairNext' });
    minusB.setAttribute('aria-label', 'הקטן את x ב־1');
    plusB.setAttribute('aria-label', 'הגדל את x ב־1');
    function intro() {
      ctx.note('זוג ' + (pi + 1) + ' מתוך ' + PAIRS.length + '. הזז את הסמן וראה לאילו ' + m('x') + ' כל משוואה מתקיימת, ואז בחר: שקולות או לא.');
    }
    render(); intro();
  }

  /* ---------- סצנה 4: מוצאים את הטעות ---------- */
  var FIX = ['5x + 7 = 30', '5x + 10 = 30', 'x + 10 = 30'];
  var FIXFB = [
    m('5 · 2 = 10') + ', לא ' + m('7') + '. המכפיל ' + m('5') + ' מוכפל ב־' + m('2') + '.',
    '',
    'גם ' + m('x') + ' מוכפל ב־' + m('5') + '. ' + m('5 · x = 5x') + ', לא ' + m('x') + '.'];

  function errorScene(ctx) {
    var phase = 0, row = 0, seen = { bad: false, good: false };
    var RY = [70, 126, 182];
    var lines = ['5x + 2 = 30', '5x = 28', 'x = 5.6'];
    var fixed = ['5x + 10 = 30', '5x = 20', 'x = 4'];
    var html = FOCUS;
    [0, 1, 2].forEach(function (i) {
      html += '<rect id="rw' + i + '" x="64" y="' + RY[i] + '" width="280" height="46" rx="12" fill="#fff" stroke="' + LINE + '" stroke-width="2.5"/>'
        + txt('rl' + i, 204, RY[i] + 31, 23, INK, lines[i])
        + '<text x="360" y="' + (RY[i] + 31) + '" font-size="15" fill="' + INK + '">' + (i + 1) + '</text>';
    });
    html += '<g class="fk" id="pm" tabindex="0" role="slider" aria-label="סמן אדום על שורות הפתרון" aria-valuemin="1" aria-valuemax="3" aria-valuenow="1" style="cursor:ns-resize">'
      + '<circle id="pmc" cx="30" cy="' + (RY[0] + 23) + '" r="16" fill="' + BAD + '" stroke="#fff" stroke-width="3"/>'
      + txt('pmt', 30, RY[0] + 29, 16, '#fff', '▶')
      + '<rect id="pmg" x="6" y="' + (RY[0] + 1) + '" width="48" height="44" fill="transparent"/></g>';
    ctx.draw(html);
    function place() {
      ctx.el('pmc').setAttribute('cy', RY[row] + 23);
      ctx.el('pmt').setAttribute('y', RY[row] + 29);
      ctx.el('pmg').setAttribute('y', RY[row] + 1);
      ctx.el('pm').setAttribute('aria-valuenow', String(row + 1));
      [0, 1, 2].forEach(function (i) {
        var on = phase === 0 && i === row;
        ctx.el('rw' + i).setAttribute('stroke', on ? BAD : phase > 0 && i === 0 && phase === 1 ? BAD : LINE);
        ctx.el('rw' + i).setAttribute('fill', phase >= 2 ? GOOD_SOFT : on ? BAD_SOFT : '#fff');
        ctx.el('rl' + i).textContent = phase >= 2 ? fixed[i] : lines[i];
      });
    }
    function setRow(v) { row = (v + 3) % 3; ctx.sfx('tick'); place(); }
    function show() {
      var p0 = phase === 0;
      [prevB, nextB, markB].forEach(function (b) { b.style.display = p0 ? '' : 'none'; });
      fixB.forEach(function (b) { b.style.display = phase === 1 ? '' : 'none'; });
      subB.forEach(function (b) { b.style.display = phase === 2 ? '' : 'none'; });
      ctx.el('pm').style.display = p0 ? '' : 'none';
      place();
    }
    function mark() {
      if (phase !== 0) return;
      if (row !== 0) {
        ctx.sfx('error');
        ctx.note('נסה שוב: ' + (row === 1
          ? m('5x = 28') + ' נובע נכון מהשורה שלפניה. הטעות קרתה קודם.'
          : m('x = 5.6') + ' הוא תוצאה נכונה של חלוקת ' + m('28') + ' ב־' + m('5') + '. הטעות קרתה קודם.'), 'bad');
        return;
      }
      phase = 1; ctx.sfx('correct');
      show();
      ctx.caption(m('5(x + 2) = 30'));
      ctx.note('נכון! בשורה הראשונה כפלו רק את ' + m('x') + ' ב־' + m('5') + '. בחר את הפתיחה הנכונה של ' + m('5(x + 2)') + '.', 'good');
    }
    function fix(i) {
      if (phase !== 1) return;
      if (i !== 1) { ctx.sfx('error'); ctx.note('נסה שוב: ' + FIXFB[i], 'bad'); return; }
      phase = 2; ctx.sfx('correct'); show();
      ctx.note('נכון: ' + m('5(x + 2) = 5x + 10') + '. הפתרון הנכון הוא ' + m('x = 4') + '. עכשיו הצב במקור את שני הערכים.', 'good');
    }
    function sub(good) {
      if (phase !== 2) return;
      ctx.sfx(good ? 'correct' : 'click');
      seen[good ? 'good' : 'bad'] = true;
      var parts = [];
      if (seen.bad) parts.push(m('5(5.6 + 2) = 5 · 7.6 = 38') + ', לא ' + m('30') + ', ולכן ' + m('5.6') + ' אינו פתרון.');
      if (seen.good) parts.push(m('5(4 + 2) = 5 · 6 = 30') + ', ולכן ' + m('x = 4') + ' הוא הפתרון.');
      ctx.note(parts.join(' '), seen.good && seen.bad ? 'good' : 'warn');
      if (seen.good && seen.bad) {
        ctx.burst(16);
        ctx.solved();
      }
    }
    ctx.drag(ctx.el('pm'), {
      move: function (px, py) {
        var best = 0;
        RY.forEach(function (y, i) { if (Math.abs(py - (y + 23)) < Math.abs(py - (RY[best] + 23))) best = i; });
        if (best !== row) { row = best; ctx.sfx('tick'); place(); }
      }
    });
    ctx.el('pm').addEventListener('keydown', function (e) {
      key(e, {
        ArrowDown: function () { setRow(row + 1); }, ArrowUp: function () { setRow(row - 1); },
        Enter: mark, Space: mark
      });
    });
    var prevB = ctx.button('שורה קודמת', function () { setRow(row - 1); }, { id: 'rowPrev' });
    var nextB = ctx.button('שורה הבאה', function () { setRow(row + 1); }, { id: 'rowNext' });
    var markB = ctx.button('זו השורה הפגומה', mark, { id: 'rowMark', target: 'mark' });
    var fixB = FIX.map(function (t, i) {
      return ctx.button(m(t), function () { fix(i); }, { id: 'fix' + i });
    });
    var subB = [
      ctx.button('הצב ' + m('x = 5.6') + ' במקור', function () { sub(false); }, { id: 'sub56' }),
      ctx.button('הצב ' + m('x = 4') + ' במקור', function () { sub(true); }, { id: 'sub4' })
    ];
    ctx.caption(m('5(x + 2) = 30'));
    ctx.note('התלמיד פתר ' + m('5(x + 2) = 30') + ' בשלוש שורות. הזז את הסמן האדום אל השורה הראשונה שבה נפלה הטעות.');
    show();
  }

  var steps = [
    {
      mode: 'intro',
      tA: 'סוגריים הם חבילה', tM: '2(x + 3)', tB: ' = ?',
      sub: 'פותחים את החבילה, פותרים ובודקים.',
      tip: 'שלום, אני אליהו. בוא נראה מה מסתתר בתוך סוגריים.',
      emoji: '📦',
      eq: m('2(x + 3) = 2x + 6'),
      note: 'המכפיל מגיע לכל מה שבתוך החבילה. בסוף נבדוק בהצבה ונלמד מהי שקילות.',
      cue: 'לחץ כדי להתחיל',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'פותחים חבילות',
      sub: 'חבר את המכפיל לשני האיברים בחבילה: גרור את הכדור הכתום, לחץ על הכפתורים, או עבור בטאב ולחץ Enter על כרטיס.',
      tip: 'במשוואה ' + m('2(x + 3) = 14') + ' יש שתי חבילות. חבר את ' + m('2') + ' גם אל ' + m('x') + ' וגם אל ' + m('3') + '.',
      cue: 'חבר את המכפיל לשני האיברים',
      cueDone: 'שני החיצים חוברו. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, 270],
      alt: 'שתי חבילות זהות, בכל אחת כרטיס x וכרטיס 3, והמכפיל 2 מעליהן שמחברים בחץ לכל כרטיס',
      nudge: { target: 'mulX', text: 'לחץ על "כפול את x", או גרור את הכדור הכתום אל כרטיס.' },
      setup: packScene
    },
    {
      mode: 'quiz',
      tA: 'פתור את המשוואה: ', tM: '2(x + 5) = 18',
      sub: 'פתח סוגריים, פתור, ובדוק במשוואה המקורית.',
      tip: 'פתח את הסוגריים קודם. המכפיל ' + m('2') + ' חל על ' + m('x') + ' וגם על ' + m('5') + '.',
      btn: 'המשך ←',
      win: 'יפה. פתחת, פתרת ובדקת: ' + m('2(4 + 5) = 18') + '.',
      wrongSay: 'בדוק את התשובה בהצבה במשוואה המקורית.',
      opts: [
        { t: 'x = 4', c: true, f: m('2x + 10 = 18') + ', ' + m('2x = 8') + ', ' + m('x = 4') + '. בדיקה: ' + m('2(4 + 5) = 18') + '.' },
        { t: 'x = 6.5', f: 'כפלת רק את ' + m('x') + ' ופתרת ' + m('2x + 5 = 18') + '. בדיקה: ' + m('2(6.5 + 5) = 23') + ', לא ' + m('18') + '.' },
        { t: 'x = 13', f: 'הורדת ' + m('5') + ' מ־' + m('18') + ' ושכחת לחלק ב־' + m('2') + '. בדיקה: ' + m('2(13 + 5) = 36') + '.' },
        { t: 'x = 9', f: 'חילקת את ' + m('18') + ' ב־' + m('2') + ' ושכחת להוריד ' + m('5') + '. בדיקה: ' + m('2(9 + 5) = 28') + '.' }
      ],
      hints: [
        'פתיחה: ' + m('2(x + 5) = 2x + ?') + '. כפול את שני האיברים.',
        m('2x + 10 = 18') + '. עכשיו הורד ' + m('10') + ' משני האגפים, ואחר כך חלק.'
      ]
    },
    {
      mode: 'scene',
      tA: 'פותרים צעד אחר צעד',
      sub: 'בכל שלב בחר את המשוואה השקולה הבאה: גרור כרטיס למעלה, השתמש בכפתורים, או בחיצים ו־Enter.',
      tip: 'נפתור את ' + m('3(x − 1) = 9') + ' יחד, ונסיים בבדיקה במשוואה המקורית.',
      cue: 'פתור את כל ארבעת הצעדים',
      cueDone: 'פתרת ובדקת. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, 290],
      alt: 'משוואה בראש הלוח ומתחתיה שלושה כרטיסי בחירה של המשוואה הבאה',
      nudge: { target: 'pick', text: 'סמן אפשרות בחיצים ולחץ "בחר באפשרות המסומנת".' },
      setup: solveScene
    },
    {
      mode: 'quiz',
      tA: 'פתור את המשוואה: ', tM: '3(x − 2) = 15',
      sub: 'שים לב לסימן המינוס בתוך הסוגריים.',
      tip: 'בפתיחה: ' + m('3 · (−2)') + ' נותן מספר שלילי.',
      btn: 'המשך ←',
      win: 'נכון. ' + m('3(7 − 2) = 15') + '.',
      wrongSay: 'הצב את התשובה במשוואה המקורית ובדוק.',
      opts: [
        { t: 'x = 7', c: true, f: m('3x − 6 = 15') + ', ' + m('3x = 21') + ', ' + m('x = 7') + '. בדיקה: ' + m('3(7 − 2) = 15') + '.' },
        { t: 'x = 5', f: 'חילקת ב־' + m('3') + ' ושכחת להוסיף ' + m('2') + '. בדיקה: ' + m('3(5 − 2) = 9') + '.' },
        { t: 'x = 3', f: 'כתבת ' + m('3x + 6 = 15') + ' (שגיאת סימן בפתיחה). בדיקה: ' + m('3(3 − 2) = 3') + '.' },
        { t: 'x = 5⅔', f: 'כפלת רק את ' + m('x') + ' ופתרת ' + m('3x − 2 = 15') + '. בדיקה: ' + m('3(5⅔ − 2) = 17 − 6 = 11') + '.' }
      ],
      hints: [
        m('3 · (−2) = −6') + '. כך ' + m('3(x − 2) = 3x − 6') + '.',
        'עכשיו ' + m('3x − 6 = 15') + '. הוסף ' + m('6') + ' לשני האגפים, ואחר כך חלק.'
      ]
    },
    {
      mode: 'scene',
      tA: 'שקילות: אותו פתרון?',
      sub: 'הזז את הסמן על ציר הערכים בגרירה, בכפתורים או בחיצים, ובחר: שקולות או לא שקולות.',
      tip: 'משוואות שקולות כשיש להן אותו פתרון. הזז את הסמן וראה מתי כל אחת מתקיימת.',
      cue: 'סווג את ארבעת הזוגות',
      cueDone: 'סיווגת את כל הזוגות. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, 250],
      alt: 'שתי משוואות, ציר ערכים של x מאפס עד שמונה, וטבלה שמראה את ערכי שני האגפים בכל משוואה',
      nudge: { target: 'yes', text: 'הזז את הסמן, ואז לחץ על "שקולות" או "לא שקולות".' },
      setup: equivScene
    },
    {
      mode: 'quiz',
      tA: 'איזו משוואה שקולה ל־', tM: '4(x + 1) = 20',
      sub: 'שקולה פירושו אותו פתרון, ' + m('x = 4') + '.',
      tip: 'פתח את הסוגריים נכון, ואל תשנה את האגף הימני.',
      btn: 'המשך ←',
      win: 'נכון. פתיחה נכונה שומרת על אותו פתרון.',
      wrongSay: 'בדוק אם ' + m('x = 4') + ' פותר את המשוואה שבחרת.',
      opts: [
        { t: '4x + 4 = 20', c: true, f: 'פתיחה נכונה, ופתרון ' + m('x = 4') + ' כמו במקור.' },
        { t: '4x + 1 = 20', f: 'כפלת רק את ' + m('x') + '. הפתרון ' + m('x = 4¾') + ', לא ' + m('4') + '.' },
        { t: 'x + 4 = 20', f: 'חיברת במקום לכפול. הפתרון ' + m('x = 16') + ', לא ' + m('4') + '.' },
        { t: '4x + 4 = 24', f: 'פתיחה נכונה, אבל שינית את ' + m('20') + ' ל־' + m('24') + '. הפתרון ' + m('x = 5') + ': ' + m('4(5 + 1) = 24') + ', לא ' + m('20') + '.' }
      ],
      hints: [
        'מצא את הפתיחה של ' + m('4(x + 1)') + ': כפול את שני האיברים.',
        'הצב ' + m('x = 4') + ' בכל משוואה ובדוק.'
      ]
    },
    {
      mode: 'quiz',
      tA: 'דנה אמרה: ', tM: '2(x + 3) = 14', tB: ' ו־' + m('2x + 3 = 14') + ' שקולות',
      sub: 'לדבריה, בשתיהן יש ' + m('2x') + '.',
      tip: 'שקילות היא אותו פתרון, לא מראה דומה.',
      btn: 'המשך ←',
      win: 'בדיוק. שקילות היא אותו פתרון.',
      wrongSay: 'פתור כל משוואה בנפרד והשווה את הפתרונות.',
      opts: [
        { t: 'לא: הפתרון של הראשונה ' + m('x = 4') + ', ושל השנייה ' + m('x = 5.5'), c: true, f: m('2x + 6 = 14') + ' נותן ' + m('x = 4') + ', ו־' + m('2x + 3 = 14') + ' נותן ' + m('2x = 11') + ', כלומר ' + m('x = 5.5') + '.' },
        { t: 'כן, כי בשתיהן יש ' + m('2x'), f: 'מראה דומה אינו שקילות. שקילות היא אותו פתרון.' },
        { t: 'כן, כי בשתיהן מופיע ' + m('14'), f: 'אותו אגף ימני אינו מספיק. בהצבת ' + m('x = 4') + ' בשנייה מתקבל ' + m('2 · 4 + 3 = 11') + '.' },
        { t: 'לא: הפתרון של הראשונה ' + m('x = 7'), f: m('7') + ' הוא ערך ' + m('x + 3') + ', לא של ' + m('x') + '. לכן ' + m('x = 4') + '.' }
      ],
      hints: [
        'פתור כל אחת: ' + m('2x + 6 = 14') + ' ו־' + m('2x + 3 = 14') + '.',
        'הצב ' + m('x = 4') + ' בשנייה.'
      ]
    },
    {
      mode: 'scene',
      tA: 'מוצאים את הטעות',
      sub: 'הזז את הסמן האדום בגרירה, בכפתורים או בחיצים, ולחץ Enter על השורה הפגומה.',
      tip: 'התלמיד פתר ' + m('5(x + 2) = 30') + ' ונתקע. מצא איפה נפלה הטעות, תקן ובדוק בהצבה.',
      cue: 'סמן את השורה הפגומה, תקן ובדוק',
      cueDone: 'מצאת, תיקנת ובדקת. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, 250],
      alt: 'שלוש שורות של פתרון תלמיד וסמן אדום שמזיזים אל השורה הפגומה',
      nudge: { target: 'mark', text: 'סמן שורה בחיצים ולחץ "זו השורה הפגומה".' },
      setup: errorScene
    },
    {
      mode: 'quiz',
      tA: 'האם זה פתרון? ', tM: '3(x + 4) = 21',
      sub: 'תלמיד טוען ש־' + m('x = 7') + ' הוא פתרון. מה נכון?',
      tip: 'הצב במשוואה המקורית, עם הסוגריים.',
      btn: 'לסיכום ←',
      win: 'נכון. הבדיקה האמיתית היא במקור.',
      wrongSay: 'חשב את ' + m('3(7 + 4)') + ' עם הסוגריים.',
      opts: [
        { t: 'לא פתרון: ' + m('3(7 + 4) = 33') + ', לא ' + m('21') + '. הפתרון הוא ' + m('x = 3'), c: true, f: m('3x + 12 = 21') + ', ' + m('3x = 9') + ', ' + m('x = 3') + '. בדיקה: ' + m('3(3 + 4) = 21') + '.' },
        { t: 'פתרון, כי ' + m('21 ÷ 3 = 7'), f: m('21 ÷ 3 = 7') + ' נותן את ' + m('x + 4') + ', לא את ' + m('x') + '. אחרי הורדת ' + m('4') + ' מתקבל ' + m('x = 3') + '.' },
        { t: 'לא פתרון, כי ' + m('3 · 7 + 4 = 25'), f: 'ההצבה חישבה בלי הסוגריים. המכפיל ' + m('3') + ' חל על ' + m('7 + 4') + '.' },
        { t: 'פתרון: שני האגפים ' + m('21'), f: 'האגף השמאלי אחרי הצבת ' + m('7') + ' הוא ' + m('33') + ', לא ' + m('21') + '.' }
      ],
      hints: [
        'חשב קודם מה שבתוך הסוגריים: ' + m('7 + 4') + '.',
        'כפול את התוצאה ב־' + m('3') + ' והשווה ל־' + m('21') + '.'
      ]
    },
    {
      mode: 'finish',
      tA: 'סיימת את המשוואות עם הסוגריים',
      sub: 'דוגמה: ' + m('2(x + 3) = 14 → 2x + 6 = 14 → x = 4') + ', בדיקה ' + m('2(4 + 3) = 14') + '.',
      tip: 'כל הכבוד. פותחים, פותרים, בודקים.',
      cue: 'אפשר לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'מה שלמדת:',
      formula: 'פותחים סוגריים: ' + m('a(b + c) = ab + ac') + '. פותרים, ובודקים במשוואה המקורית. משוואות שקולות כשיש להן אותו פתרון.'
    }
  ];

  window.NoamGame.boot({
    slug: 'mishvaot-sograyim',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'פתרון משוואה עם סוגריים', math: '2(x + 5) = 18' },
      { step: 4, name: 'מינוס בתוך הסוגריים', math: '3(x − 2) = 15' },
      { step: 6, name: 'משוואה שקולה', math: '4(x + 1) = 20' },
      { step: 7, name: 'שקילות ודוגמה נגדית', math: 'x = 4, x = 5.5' },
      { step: 9, name: 'בדיקה בהצבה במקור', math: '3(x + 4) = 21' }
    ]
  });
}());
