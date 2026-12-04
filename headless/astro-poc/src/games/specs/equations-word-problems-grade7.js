/** שאלות מילוליות ומשוואות (ז׳): נעלם עם יחידה, אגף לכל צד, פתרון בשני האגפים, בדיקה בסיפור. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var HEB = /[\u0590-\u05FF]/;
  var GOOD = '#1d7a46', MUTED = '#596579';
  var W = 402;
  function svgMath(x, y, text, size, color, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr"'
      + ' font-family="Secular One, sans-serif" font-size="' + (size || 18) + '" font-weight="700" fill="'
      + (color || PAL.ink) + '">' + text + '</text>';
  }
  function svgHeb(x, y, text, size, color, anchor, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '" direction="rtl"'
      + ' font-family="Heebo, sans-serif" font-size="' + (size || 14) + '" font-weight="700" fill="'
      + (color || PAL.ink) + '">' + text + '</text>';
  }
  var FOCUS = '<style>svg [tabindex]:focus-visible{outline:3px solid ' + PAL.warm + ';outline-offset:2px}</style>';
  function navKeys(ev) {
    var k = ev.key;
    var d = (k === 'ArrowLeft' || k === 'ArrowDown') ? 1 : (k === 'ArrowRight' || k === 'ArrowUp') ? -1 : 0;
    if (!d) return;
    var list = [].slice.call(ev.currentTarget.parentNode.querySelectorAll('button:not(:disabled)'));
    var i = list.indexOf(ev.currentTarget);
    if (i < 0) return;
    ev.preventDefault();
    list[(i + d + list.length) % list.length].focus();
  }
  function rowBtn(ctx, label, fn, o) {
    var b = ctx.button(label, fn, o || {});
    if (!HEB.test(label)) b.dir = 'ltr';
    b.addEventListener('keydown', navKeys);
    return b;
  }
  function clearRow(ctx) { ctx.el('sceneRow').innerHTML = ''; }
  function isEnter(ev) { return ev.key === 'Enter' || ev.key === ' '; }
  function setT(node, x, y) { node.setAttribute('transform', 'translate(' + x + ' ' + y + ')'); }
  function getT(node) {
    var t = node.getAttribute('transform').match(/-?[\d.]+/g);
    return { x: Number(t[0]), y: Number(t[1]) };
  }

  /* ---------- סצנה 1: סיפור לשני אגפים ---------- */
  function balanceScene(ctx) {
    var TXT = ['2x', '+ 3', 'x', '+ 9'];
    var HOME = [0, 0, 1, 1];
    var NAMES = ['שירה', 'יעל'];
    var FB = [
      m('2x') + ' הן שתי הקופסאות של שירה, ולכן הן בכף שלה.',
      m('+ 3') + ' הם שלושת העטים הבודדים של שירה, ולכן בכף שלה.',
      m('x') + ' היא הקופסה האחת של יעל, ולכן בכף שלה.',
      m('+ 9') + ' שייך ליעל: אלה תשעת העטים הבודדים שלה.'
    ];
    var hx = [57, 153, 249, 345], hy = 195;
    var slots = [[56, 152], [250, 346]];
    var placed = [-1, -1, -1, -1], count = [0, 0], sel = 0, tgt = 0, left = 4;
    var art = FOCUS;
    NAMES.forEach(function (n, i) {
      art += '<rect id="pan' + i + '" x="' + (i ? 208 : 14) + '" y="40" width="180" height="116" rx="14" fill="' + PAL.soft + '" stroke="' + PAL.line + '" stroke-width="2" stroke-dasharray="6 4"/>'
        + svgHeb(i ? 298 : 104, 60, 'הכף של ' + n, 13, MUTED);
    });
    TXT.forEach(function (t, i) {
      art += '<g id="c' + i + '" tabindex="0" role="button" aria-label="כרטיס ' + t + '. Enter או רווח מניחים אותו בכף הנבחרת, חצים מחליפים כף." transform="translate(' + hx[i] + ' ' + hy + ')" style="cursor:grab">'
        + '<rect id="cr' + i + '" x="-38" y="-27" width="76" height="54" rx="10" fill="#fff" stroke="' + PAL.main + '" stroke-width="2"/>'
        + svgMath(0, 8, t, 22, PAL.ink) + '</g>';
    });
    ctx.draw(art);
    function paint() {
      [0, 1, 2, 3].forEach(function (i) {
        var r = ctx.el('cr' + i);
        r.setAttribute('stroke', placed[i] >= 0 ? GOOD : (i === sel ? PAL.warm : PAL.main));
        r.setAttribute('stroke-width', (i === sel && placed[i] < 0) ? '4' : '2');
      });
      [0, 1].forEach(function (s) {
        ctx.el('pan' + s).setAttribute('stroke', s === tgt && left ? PAL.warm : PAL.line);
      });
    }
    function nextCard(from) {
      for (var k = 1; k <= 4; k++) { var j = (from + k) % 4; if (placed[j] < 0) return j; }
      return -1;
    }
    function place(i, side) {
      var node = ctx.el('c' + i);
      if (i < 0 || placed[i] >= 0) return;
      if (side !== HOME[i]) {
        setT(node, hx[i], hy);
        ctx.sfx('error'); ctx.note(FB[i]); return;
      }
      var sl = slots[side][count[side]++];
      setT(node, sl, 112);
      placed[i] = side; left--;
      node.setAttribute('tabindex', '-1');
      ctx.sfx('correct');
      var n = nextCard(i);
      if (left) {
        sel = n; ctx.note('נכון. ' + FB[i], 'good');
        ctx.el('c' + n).focus();
      } else {
        ctx.caption(m('2x + 3 = x + 9'));
        ctx.note('לשני האגפים אותו מספר עטים: ' + m('2x + 3 = x + 9') + '. הצבה: ' + m('x = 6') + ' נותן ' + m('2 · 6 + 3 = 15') + ' וגם ' + m('6 + 9 = 15') + ', כלומר 15 משני הצדדים.', 'good');
        ctx.burst(14); ctx.solved();
      }
      paint();
    }
    [0, 1, 2, 3].forEach(function (i) {
      var c = ctx.el('c' + i);
      c.addEventListener('focus', function () { if (placed[i] < 0) { sel = i; paint(); } });
      c.addEventListener('keydown', function (ev) {
        var k = ev.key;
        if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
          ev.preventDefault(); tgt = (k === 'ArrowLeft' || k === 'ArrowUp') ? 0 : 1; paint();
          ctx.note('הכף הנבחרת: ' + NAMES[tgt] + '. Enter מניח את הכרטיס בה.');
        } else if (isEnter(ev)) { ev.preventDefault(); sel = i; place(i, tgt); }
      });
      var off = { dx: 0, dy: 0 }, moved = false;
      ctx.drag(c, {
        start: function (x, y) {
          if (placed[i] >= 0) return;
          var p = getT(c); off.dx = p.x - x; off.dy = p.y - y; moved = false; sel = i; paint();
        },
        move: function (x, y) {
          if (placed[i] >= 0) return;
          moved = true; setT(c, x + off.dx, y + off.dy);
        },
        end: function () {
          if (placed[i] >= 0 || !moved) return;
          var p = getT(c);
          if (p.y < 170) place(i, p.x < 201 ? 0 : 1); else setT(c, hx[i], hy);
          if (placed[i] < 0) setT(c, hx[i], hy);
        }
      });
    });
    rowBtn(ctx, 'בחרו כרטיס', function () {
      var n = nextCard(sel); if (n >= 0) { sel = n; paint(); ctx.note('נבחר הכרטיס ' + m(TXT[n]) + '. עכשיו בחרו כף.'); }
    }, { id: 'pickCard', ghost: true });
    NAMES.forEach(function (n, s) {
      rowBtn(ctx, 'כף של ' + n, function () { tgt = s; place(sel, s); paint(); }, { id: 'panBtn' + s, target: s ? undefined : 'panBtn0' });
    });
    paint();
    ctx.caption(m('x') + ' = מספר העטים בקופסה');
    ctx.note('גררו כל כרטיס לכף שלו, או בחרו כרטיס בכפתור ואז כף. במקלדת: Tab לכרטיס, חצים מחליפים כף, Enter מניח.');
  }

  /* ---------- סצנה 2: פותרים בשני האגפים ---------- */
  function solveScene(ctx) {
    var EQ = ['5x − 2 = 3x + 6', '2x − 2 = 6', '2x = 8', 'x = 4'];
    var LAB = ['', 'הורידו 3x משני האגפים', 'הוסיפו 2 לשני האגפים', 'חלקו את שני האגפים ב־2'];
    var CARD = ['הורידו 3x', 'הוסיפו 2', 'חלקו ב־2'];
    var MV = [
      [null,
        'נכון מתמטית: ' + m('5x = 3x + 8') + '. אבל קודם מורידים את קבוצת ה־x הקטנה, 3x, משני האגפים.',
        'חילוק ב־2 חייב לחול על כל איבר: ' + m('2.5x − 1 = 1.5x + 3') + '. עדיף קודם לרכז את x.'],
      ['כבר הורדנו את 3x. עכשיו מוסיפים 2 לשני האגפים כדי להיפטר מהמינוס 2.',
        null,
        'חילוק ב־2 עכשיו נותן ' + m('x − 1 = 3') + '. עדיף קודם להוסיף 2 לשני האגפים.'],
      ['אין כבר 3x בשני האגפים. נשאר רק לחלק.',
        'הוספת 2 תיתן ' + m('2x + 2 = 10') + ' ותרחיק אותנו מ־x. חלקו את שני האגפים ב־2.',
        null]
    ];
    var cur = 0, checked = false;
    var cx = [67, 201, 335], cy = 277;
    var art = FOCUS + svgHeb(201, 22, 'מה שעושים לאגף אחד עושים גם לשני.', 13, MUTED) + '<g id="hist"></g>';
    CARD.forEach(function (t, i) {
      art += '<g id="ac' + i + '" tabindex="0" role="button" aria-label="' + LAB[i + 1] + '. גררו לשוויון, או Enter או רווח; חצים עוברים בין הכרטיסים." transform="translate(' + cx[i] + ' ' + cy + ')" style="cursor:grab">'
        + '<rect x="-56" y="-27" width="112" height="54" rx="10" fill="#fff" stroke="' + PAL.main + '" stroke-width="2"/>'
        + svgHeb(0, 6, t, 14, PAL.ink) + '</g>';
    });
    ctx.draw(art);
    function render() {
      var h = '';
      for (var s = 0; s <= cur; s++) {
        var y = 64 + s * 34;
        h += svgMath(130, y, EQ[s], 20, s === cur ? (checked ? GOOD : PAL.main) : MUTED);
        if (s) h += svgHeb(392, y - 4, LAB[s], 11.5, MUTED, 'end');
      }
      if (checked) {
        h += svgMath(201, 214, '5 · 4 − 2 = 18', 18, GOOD) + svgMath(201, 240, '3 · 4 + 6 = 18', 18, GOOD);
      }
      ctx.el('hist').innerHTML = h;
      ctx.caption(m(EQ[cur]));
      var cb = ctx.el('chk'); if (cb) cb.disabled = cur < 3 || checked;
    }
    function act(i) {
      if (cur === 3) { ctx.note('הגעתם ל־' + m('x = 4') + '. עכשיו מציבים בשני האגפים.'); return; }
      var op = MV[cur][i];
      if (cur !== i) { ctx.sfx('error'); ctx.note(op); return; }
      cur++; render(); ctx.sfx('tick');
      ctx.note('צעד נכון: ' + LAB[cur] + '. המשוואה עכשיו ' + m(EQ[cur]) + '.', 'good');
      if (cur === 3) ctx.note('הגעתם ל־' + m('x = 4') + '. עכשיו חוזרים לסיפור ובודקים: לחצו על "הציבו בשני האגפים".', 'good');
    }
    [0, 1, 2].forEach(function (i) {
      var c = ctx.el('ac' + i);
      c.addEventListener('keydown', function (ev) {
        var k = ev.key;
        var d = (k === 'ArrowLeft' || k === 'ArrowDown') ? 1 : (k === 'ArrowRight' || k === 'ArrowUp') ? -1 : 0;
        if (d) { ev.preventDefault(); ctx.el('ac' + ((i + d + 3) % 3)).focus(); }
        else if (isEnter(ev)) { ev.preventDefault(); act(i); }
      });
      var off = { dx: 0, dy: 0 }, moved = false;
      ctx.drag(c, {
        start: function (x, y) { off.dx = cx[i] - x; off.dy = cy - y; moved = false; },
        move: function (x, y) { moved = true; setT(c, x + off.dx, y + off.dy); },
        end: function () {
          var p = getT(c);
          setT(c, cx[i], cy);
          if (!moved || p.y < 235) act(i);
        }
      });
    });
    rowBtn(ctx, LAB[1], function () { act(0); }, { id: 'op0', target: 'op0' });
    rowBtn(ctx, LAB[2], function () { act(1); }, { id: 'op1', ghost: true });
    rowBtn(ctx, LAB[3], function () { act(2); }, { id: 'op2', ghost: true });
    rowBtn(ctx, 'הציבו בשני האגפים', function () {
      if (cur < 3 || checked) return;
      checked = true; render();
      ctx.note('בדיקה: ' + m('5 · 4 − 2 = 18') + ' וגם ' + m('3 · 4 + 6 = 18') + '. שני האגפים שווים, ולכן ' + m('x = 4') + ' נכון.', 'good');
      ctx.sfx('correct'); ctx.burst(14); ctx.solved();
    }, { id: 'chk' });
    rowBtn(ctx, 'התחלה מחדש', function () {
      if (checked) return;
      cur = 0; render(); ctx.note('התחלנו מחדש מהמשוואה ' + m(EQ[0]) + '.');
    }, { id: 'rst', ghost: true });
    render();
    ctx.note('גררו כרטיס פעולה אל המשוואה, או לחצו על כפתור. במקלדת: Tab, חצים, Enter או רווח.');
  }

  /* ---------- סצנה 3: טבלה, משוואה ותשובה בסיפור ---------- */
  function tableScene(ctx) {
    var v = 0, phase = 0, X0 = 40, DX = 16.1;
    var EQO = [
      { t: '40 + 5x = 10 + 7x', c: true, f: 'נכון: לרונית 40 ועוד 5 לכל שבוע, לעמית 10 ועוד 7 לכל שבוע. ' + m('30 = 2x') + ', ' + m('x = 15') + '.' },
      { t: '40x + 5 = 10x + 7', f: 'החלפת בין הסכום ההתחלתי לחיסכון השבועי. x מוכפל בחיסכון לשבוע, לא ב־40.' },
      { t: '40 + 5x = 7x', f: 'שכחת את ה־10 של עמית. אגף ימין כולל את כל מה ששייך לעמית.' },
      { t: '40 + 5x = 10 − 7x', f: 'עמית חוסך ולא מוציא. הסכום שלו גדל: ' + m('10 + 7x') + '.' }
    ];
    var ANS = [
      { t: '15 שבועות', f: '15 הוא ערך x, מספר השבועות. השאלה הייתה כמה כסף יהיה לכל אחד.' },
      { t: '115 ₪ לכל אחד', c: true, f: 'נכון: ' + m('40 + 5 · 15 = 115') + ' וגם ' + m('10 + 7 · 15 = 115') + '.' },
      { t: '75 ₪ לכל אחד', f: '75 הוא רק מה שרונית חסכה, ' + m('5 · 15') + '. צריך להוסיף את ה־40 שהיו לה.' },
      { t: '105 ₪ לכל אחד', f: '105 הוא רק מה שעמית חסך, ' + m('7 · 15') + '. צריך להוסיף את ה־10 שהיו לו.' }
    ];
    var art = FOCUS + '<line x1="30" y1="46" x2="372" y2="46" stroke="' + PAL.line + '" stroke-width="4" stroke-linecap="round"/>';
    [0, 5, 10, 15, 20].forEach(function (n) {
      art += svgMath(X0 + n * DX + 8, 86, String(n), 12, MUTED);
    });
    art += '<g id="hnd" tabindex="0" role="slider" aria-label="מספר השבועות x" aria-valuemin="0" aria-valuemax="20" aria-valuenow="0" style="cursor:grab">'
      + '<circle r="22" fill="' + PAL.warm + '" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + '<text id="hv" y="6" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="18" font-weight="700" fill="' + PAL.ink + '">0</text></g>'
      + svgHeb(45, 118, 'שבוע', 12, MUTED) + svgHeb(145, 118, 'רונית', 12, MUTED) + svgHeb(255, 118, 'עמית', 12, MUTED) + svgHeb(355, 118, 'שווה?', 12, MUTED)
      + svgMath(45, 138, 'x', 13, MUTED) + svgMath(145, 138, '40 + 5x', 13, MUTED) + svgMath(255, 138, '10 + 7x', 13, MUTED)
      + svgMath(45, 176, '0', 24, PAL.ink, 'tx') + svgMath(145, 176, '40', 24, PAL.ink, 'tr') + svgMath(255, 176, '10', 24, PAL.ink, 'ta') + svgMath(355, 176, '✗', 24, PAL.ink, 'te');
    ctx.draw(art);
    var hnd = ctx.el('hnd');
    function setV(n) {
      v = Math.max(0, Math.min(20, n));
      setT(hnd, X0 + v * DX + 8, 46);
      var r = 40 + 5 * v, a = 10 + 7 * v, eq = r === a;
      ctx.el('hv').textContent = String(v);
      ctx.el('tx').textContent = String(v); ctx.el('tr').textContent = String(r); ctx.el('ta').textContent = String(a);
      var e = ctx.el('te'); e.textContent = eq ? '✓' : '✗'; e.setAttribute('fill', eq ? GOOD : PAL.ink);
      hnd.setAttribute('aria-valuenow', String(v));
    }
    function check() {
      if (phase !== 0) return;
      var r = 40 + 5 * v, a = 10 + 7 * v;
      if (r === a) {
        phase = 1; ctx.sfx('correct');
        hnd.setAttribute('tabindex', '-1');
        ctx.note('בשבוע ' + m('15') + ' לשניהם ' + m('115') + ' ₪. עכשיו בחרו משוואה שמתארת את הסיפור.', 'good');
        renderRow();
      } else {
        ctx.sfx('error');
        ctx.note(r > a ? 'רונית עדיין מקדימה (' + m(r + ' > ' + a) + '). הגדילו את x.' : 'עמית כבר עבר את רונית (' + m(a + ' > ' + r) + '). הקטינו את x.');
      }
    }
    function renderRow() {
      clearRow(ctx);
      if (phase === 0) {
        rowBtn(ctx, '−', function () { setV(v - 1); }, { id: 'dec' }).setAttribute('aria-label', 'הקטינו את x באחד');
        rowBtn(ctx, '+', function () { setV(v + 1); }, { id: 'inc', target: 'inc' }).setAttribute('aria-label', 'הגדילו את x באחד');
        rowBtn(ctx, 'בדקו', check, { id: 'chk', ghost: true });
      } else {
        var list = phase === 1 ? EQO : ANS;
        ctx.caption(phase === 1 ? 'איזו משוואה אומרת שהסכומים שווים?' : 'כמה כסף יהיה לכל אחד?');
        list.forEach(function (o, k) {
          rowBtn(ctx, o.t, function () {
            if (!o.c) { ctx.sfx('error'); ctx.note(o.f); return; }
            ctx.sfx('correct');
            if (phase === 1) { phase = 2; ctx.note(o.f + ' עכשיו עונים על השאלה שנשאלה.', 'good'); renderRow(); }
            else {
              phase = 3; ctx.caption(m('40 + 75 = 115') + ' · ' + m('10 + 105 = 115'));
              ctx.note(o.f + ' התשובה נבדקה בסיפור.', 'good'); ctx.burst(14); ctx.solved(); clearRow(ctx);
            }
          }, { id: 'o' + phase + k, ghost: !o.c });
        });
      }
    }
    hnd.addEventListener('keydown', function (ev) {
      if (phase !== 0) return;
      var k = ev.key;
      if (k === 'ArrowRight' || k === 'ArrowUp') { ev.preventDefault(); setV(v + 1); }
      else if (k === 'ArrowLeft' || k === 'ArrowDown') { ev.preventDefault(); setV(v - 1); }
      else if (isEnter(ev)) { ev.preventDefault(); check(); }
    });
    ctx.drag(hnd, {
      start: function (x) { if (phase === 0) setV(Math.round((x - X0 - 8) / DX)); },
      move: function (x) { if (phase === 0) setV(Math.round((x - X0 - 8) / DX)); },
      end: function () {}
    });
    setV(0); renderRow();
    ctx.caption('לרונית 40 ₪ והיא חוסכת 5 ₪ בשבוע. לעמית 10 ₪ והוא חוסך 7 ₪ בשבוע.');
    ctx.note('גררו את הידית, או לחצו על − ו־+. במקלדת: חצים ימינה ושמאלה מזיזים את x בשבוע אחד, Enter בודק.');
  }

  /* ---------- סצנה 4: האם התשובה הגיונית? ---------- */
  function sanityScene(ctx) {
    var CARDS = [
      { h: 'מספר ילדים בכיתה', v: 'x = 28', fit: true, f: '28 ילדים הוא מספר שלם וחיובי, ולכן מתאים להקשר.', w: 'מספר ילדים בכיתה הוא מספר שלם חיובי. 28 מתאים להקשר.' },
      { h: 'מספר קופסאות שלמות', v: 'x = 3.5', fit: false, f: 'קופסאות שלמות נספרות במספרים שלמים, ולכן 3.5 לא מתאים.', w: 'אי אפשר לקנות 3.5 קופסאות שלמות. לא מתאים להקשר, ולכן בודקים שוב את המשוואה.' },
      { h: 'גילה של דנה', v: 'x = −2', fit: false, f: 'גיל לא יכול להיות שלילי, ולכן לא מתאים.', w: 'גיל לא יכול להיות שלילי. הפתרון נכון למשוואה אבל לא מתאים להקשר.' },
      { h: 'מחיר חולצה בשקלים', v: 'x = 45.5', fit: true, f: 'מחיר יכול להיות עם אגורות, ולכן 45.5 ₪ מתאים.', w: 'מחיר יכול להיות עם אגורות, ולכן זה מתאים להקשר.' }
    ];
    var hx = [105, 297, 105, 297], hy = [40, 40, 104, 104];
    var zx = [104, 298];
    var placed = [-1, -1, -1, -1], zc = [0, 0], choice = [-1, -1, -1, -1], left = 4;
    var art = FOCUS;
    ['לא מתאים להקשר', 'מתאים להקשר'].forEach(function (n, s) {
      art += '<rect id="z' + s + '" x="' + (s ? 208 : 14) + '" y="148" width="180" height="156" rx="14" fill="' + (s ? '#e9f9ef' : '#fdeee4') + '" stroke="' + (s ? GOOD : '#b45309') + '" stroke-width="2" stroke-dasharray="6 4"/>'
        + svgHeb(zx[s], 168, n, 13, s ? GOOD : '#b45309');
    });
    CARDS.forEach(function (c, i) {
      art += '<g id="k' + i + '" tabindex="0" role="button" aria-label="' + c.h + ', ' + c.v + '. חץ ימינה: מתאים. חץ שמאלה: לא מתאים. Enter מאשר." transform="translate(' + hx[i] + ' ' + hy[i] + ')" style="cursor:grab">'
        + '<rect id="kr' + i + '" x="-92" y="-27" width="184" height="54" rx="10" fill="#fff" stroke="' + PAL.main + '" stroke-width="2"/>'
        + svgHeb(0, -7, c.h, 12, MUTED) + svgMath(0, 17, c.v, 17, PAL.ink) + '</g>';
    });
    ctx.draw(art);
    function paint() {
      CARDS.forEach(function (c, i) {
        var r = ctx.el('kr' + i);
        var ch = choice[i];
        r.setAttribute('stroke', placed[i] >= 0 ? GOOD : ch >= 0 ? PAL.warm : PAL.main);
        r.setAttribute('stroke-width', ch >= 0 && placed[i] < 0 ? '4' : '2');
      });
    }
    function put(i, side) {
      if (placed[i] >= 0) return;
      var c = CARDS[i], node = ctx.el('k' + i);
      if ((side === 1) !== c.fit) {
        setT(node, hx[i], hy[i]); choice[i] = -1; paint();
        ctx.sfx('error'); ctx.note(c.w); return;
      }
      var slot = zc[side]++;
      setT(node, zx[side], slot ? 276 : 207);
      node.setAttribute('tabindex', '-1');
      placed[i] = side; left--; paint();
      ctx.sfx('correct');
      if (left) ctx.note(c.f, 'good');
      else {
        ctx.note(c.f + ' כל הכרטיסים מוינו: פתרון נכון למשוואה צריך גם להתאים לסיפור.', 'good');
        ctx.burst(14); ctx.solved();
      }
    }
    CARDS.forEach(function (c, i) {
      var n = ctx.el('k' + i);
      n.addEventListener('keydown', function (ev) {
        var k = ev.key;
        if (k === 'ArrowRight') { ev.preventDefault(); choice[i] = 1; paint(); ctx.note('נבחר: מתאים. Enter מאשר.'); }
        else if (k === 'ArrowLeft') { ev.preventDefault(); choice[i] = 0; paint(); ctx.note('נבחר: לא מתאים. Enter מאשר.'); }
        else if (isEnter(ev)) {
          ev.preventDefault();
          if (choice[i] < 0) ctx.note('קודם בחרו בחץ ימינה "מתאים" או בחץ שמאלה "לא מתאים".'); else put(i, choice[i]);
        }
      });
      var off = { dx: 0, dy: 0 }, moved = false;
      ctx.drag(n, {
        start: function (x, y) { if (placed[i] >= 0) return; var p = getT(n); off.dx = p.x - x; off.dy = p.y - y; moved = false; },
        move: function (x, y) { if (placed[i] >= 0) return; moved = true; setT(n, x + off.dx, y + off.dy); },
        end: function () {
          if (placed[i] >= 0 || !moved) return;
          var p = getT(n);
          if (p.y > 140) put(i, p.x < 201 ? 0 : 1);
          if (placed[i] < 0) setT(n, hx[i], hy[i]);
        }
      });
    });
    var nm = ['ילדים', 'קופסאות', 'גיל', 'מחיר'];
    CARDS.forEach(function (c, i) {
      rowBtn(ctx, nm[i] + ': מתאים', function () { put(i, 1); }, { id: 'fit' + i, ghost: i > 0 });
      rowBtn(ctx, nm[i] + ': לא מתאים', function () { put(i, 0); }, { id: 'nofit' + i, ghost: true });
    });
    ctx.caption('האם כל פתרון מתאים להקשר?');
    ctx.note('גררו כל כרטיס לאזור, או לחצו על כפתור. במקלדת: Tab לכרטיס, חץ ימינה "מתאים", חץ שמאלה "לא מתאים", Enter מאשר.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'סיפור הוא משוואה שמחכה',
      sub: 'שלושה דברים: נעלם עם יחידה, אגף לכל אחד, ובדיקה בסיפור.',
      tip: 'שלום, אני אליהו. בכל סיפור מגדירים נעלם, כותבים אגף לכל אחד, פותרים ואז חוזרים לסיפור.',
      emoji: '⚖️', eq: m('2x + 3 = x + 9'),
      note: 'לשירה 2 קופסאות עטים ועוד 3 עטים. ליעל קופסה אחת ועוד 9 עטים. לשתיהן אותו מספר. ' + m('x = 6') + '. בדיקה: ' + m('2 · 6 + 3 = 15') + ' וגם ' + m('6 + 9 = 15') + '. כל שלב אפשר לבצע בגרירה, בכפתורים או במקלדת.',
      cue: 'לחצו כדי להתחיל', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'סיפור לשני אגפים',
      sub: 'לשירה 2 קופסאות עטים זהות ועוד 3 עטים. ליעל קופסה אחת כזו ועוד 9 עטים. לשתיהן אותו מספר עטים. גררו כרטיסים, או השתמשו בכפתורים ובמקלדת.',
      tip: 'אגף שמאל שייך לאדם הראשון ואגף ימין לשני. אפשר לגרור, ללחוץ על כפתור, או להשתמש ב־Tab, חצים ו־Enter.',
      cue: 'הניחו את ארבעת הכרטיסים בכפות', cueDone: 'המשוואה נבנתה. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 240], alt: 'שתי כפות מאזניים, של שירה ושל יעל, וארבעה כרטיסים: 2x, פלוס 3, x ופלוס 9.',
      nudge: { target: 'panBtn0', text: '2x ו־3 שייכים לשירה. x ו־9 שייכים ליעל.' }, setup: balanceScene
    },
    {
      mode: 'quiz', tA: 'פותרים משוואה מסיפור',
      sub: 'פי 3 ממספר, ועוד 4, שווה למספר עצמו ועוד 18. מהו המספר?',
      tip: 'כתבו משוואה: ' + m('3x + 4 = x + 18') + '. מורידים x ו־4 משני האגפים ואז מחלקים.', btn: 'המשך ←',
      win: 'נכון: 2x = 14, ולכן x = 7. בדיקה: 25 משני הצדדים.',
      wrongSay: 'בדקו מה עושים לשני האגפים, ואל תעצרו לפני החילוק.',
      hints: ['כותבים ' + m('3x + 4 = x + 18') + '.', 'מורידים x ו־4 משני האגפים.', 'מקבלים ' + m('2x = 14') + '. עוד צעד אחד.'],
      opts: [
        { t: '7', c: true, f: 'נכון: מורידים x ו־4 משני האגפים: ' + m('2x = 14') + ', ואז ' + m('x = 7') + '. בדיקה: ' + m('3 · 7 + 4 = 25') + ' ו־' + m('7 + 18 = 25') + '.' },
        { t: '11', f: 'העברת את 4 עם סימן לא נכון: ' + m('3x = x + 22') + '. בדיקה: ' + m('3 · 11 + 4 = 37') + ' ו־' + m('11 + 18 = 29') + ', לא שווים.' },
        { t: '14', f: 'עצרת ב־' + m('2x = 14') + '. צריך לחלק את שני האגפים ב־2.' },
        { t: '9', f: 'חילקת 18 ב־2 והתעלמת מה־4. בדיקה: ' + m('3 · 9 + 4 = 31') + ' ו־' + m('9 + 18 = 27') + ', לא שווים.' }
      ]
    },
    {
      mode: 'scene', tA: 'פותרים בשני האגפים',
      sub: 'פותרים ' + m('5x − 2 = 3x + 6') + ' בשלושה צעדים לפי הסדר. גררו כרטיס פעולה למשוואה, או לחצו על כפתור.',
      tip: 'קודם מורידים את קבוצת ה־x הקטנה, אחר כך את המספר החופשי, ואז מחלקים. מקלדת: Tab, חצים, Enter או רווח.',
      cue: 'הגיעו ל־x ואז הציבו', cueDone: 'x = 4 נבדק בשני האגפים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 310], alt: 'המשוואה 5x פחות 2 שווה 3x ועוד 6, והצעדים על שני האגפים עד x שווה 4.',
      nudge: { target: 'op0', text: 'התחילו בהורדת 3x משני האגפים.' }, setup: solveScene
    },
    {
      mode: 'quiz', tA: 'מנויים בחדר כושר',
      sub: 'מנוי א׳: 30 ₪ דמי הצטרפות ועוד 2 ₪ לכל כניסה. מנוי ב׳: 10 ₪ דמי הצטרפות ועוד 4 ₪ לכל כניסה. ' + m('x') + ' הוא מספר הכניסות. איזו משוואה אומרת שהעלות זהה?',
      tip: 'כל מנוי: דמי הצטרפות ועוד מחיר כניסה כפול מספר הכניסות. אגף לכל מנוי.', btn: 'המשך ←',
      win: 'נכון: אגף לכל מנוי, ושניהם שווים.',
      wrongSay: 'בדקו איזה מספר מוכפל ב־x, ואיזה אגף שייך לאיזה מנוי.',
      hints: ['מחיר הכניסה מוכפל ב־x.', 'דמי ההצטרפות מתווספים פעם אחת.', 'אגף אחד לכל מנוי, ובין האגפים סימן שוויון.'],
      opts: [
        { t: '30 + 2x = 10 + 4x', c: true, f: 'נכון: דמי הצטרפות ועוד מחיר לכניסה כפול מספר הכניסות. שני האגפים שווים.' },
        { t: '30x + 2 = 10x + 4', f: 'החלפת בין דמי ההצטרפות למחיר הכניסה. x מוכפל במחיר הכניסה, לא בדמי ההצטרפות.' },
        { t: '30 + 2x + 10 + 4x = 0', f: 'זה מחבר את שני המנויים, והסכום לא יכול להיות 0. מחפשים מתי שני המנויים עולים אותו הדבר.' },
        { t: '2x + 4x = 30 + 10', f: 'חיברת את מחירי הכניסה בצד אחד ואת דמי ההצטרפות בצד שני, וזה לא מתאר שני מנויים שעלותם שווה.' }
      ]
    },
    {
      mode: 'quiz', tA: 'אחרי כמה כניסות?',
      sub: 'המשך המנויים: ' + m('30 + 2x = 10 + 4x') + '. אחרי כמה כניסות העלות זהה?',
      tip: 'מורידים 2x ו־10 משני האגפים, ואז מחלקים.', btn: 'המשך ←',
      win: 'נכון: x = 10, ובשני המנויים משלמים 50 ₪.',
      wrongSay: 'בדקו אם סיימתם לחלק, ואיזה איבר מורידים משני האגפים.',
      hints: ['מורידים 2x משני האגפים.', 'מורידים גם 10 משני האגפים.', 'מקבלים ' + m('20 = 2x') + '. נשאר לחלק.'],
      opts: [
        { t: '10 כניסות', c: true, f: 'נכון: ' + m('20 = 2x') + ', ' + m('x = 10') + '. בדיקה: ' + m('30 + 20 = 50') + ' ו־' + m('10 + 40 = 50') + '.' },
        { t: '20 כניסות', f: m('20 = 2x') + '. עדיין צריך לחלק ב־2.' },
        { t: '5 כניסות', f: 'חילקת 20 ב־4, כלומר השתמשת רק במחיר של מנוי ב׳. מורידים 2x משני האגפים ומקבלים 2x.' },
        { t: '40 כניסות', f: 'חיברת 30 ועוד 10. מורידים 10 משני האגפים, לא מוסיפים.' }
      ]
    },
    {
      mode: 'scene', tA: 'טבלה, משוואה ותשובה',
      sub: 'לרונית 40 ₪ והיא חוסכת 5 ₪ בשבוע. לעמית 10 ₪ והוא חוסך 7 ₪ בשבוע. מתי יהיה להם אותו סכום? הזיזו את x בגרירה, בכפתורים או בחצים.',
      tip: 'מזיזים את x עד שהסכומים שווים, כותבים משוואה, ועונים על מה שנשאל.',
      cue: 'מצאו x, בחרו משוואה ואז תשובה', cueDone: 'המשוואה והתשובה נבדקו. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 200], alt: 'ציר שבועות מ־0 עד 20 וטבלה: סכום רונית, סכום עמית, והאם הם שווים.',
      nudge: { target: 'inc', text: 'הגדילו את x ובדקו מי מקדים.' }, setup: tableScene
    },
    {
      mode: 'quiz', tA: 'פותרים ובודקים',
      sub: 'פתרו: ' + m('5x − 2 = 3x + 6') + '.',
      tip: 'מורידים 3x משני האגפים, מוסיפים 2 לשני האגפים, ואז מחלקים.', btn: 'המשך ←',
      win: 'נכון: x = 4. בדיקה: 18 משני הצדדים.',
      wrongSay: 'בדקו אם מוסיפים או מחסירים, ואם סיימתם לחלק.',
      hints: ['מורידים 3x משני האגפים.', 'כדי לבטל מינוס 2, מוסיפים 2.', 'מקבלים ' + m('2x = 8') + '.'],
      opts: [
        { t: 'x = 4', c: true, f: 'נכון: מורידים 3x ומוסיפים 2: ' + m('2x = 8') + ', ' + m('x = 4') + '. בדיקה: ' + m('5 · 4 − 2 = 18') + ' ו־' + m('3 · 4 + 6 = 18') + '.' },
        { t: 'x = 2', f: 'חיסרת 2 במקום להוסיף: ' + m('6 − 2 = 4') + '. כדי לבטל מינוס 2 מוסיפים 2 לשני האגפים.' },
        { t: 'x = 8', f: 'עצרת ב־' + m('2x = 8') + '. צריך לחלק ב־2.' },
        { t: 'x = 1', f: 'חיברת 5x ו־3x במקום להוריד: ' + m('8x = 8') + '. מורידים את 3x משני האגפים.' }
      ]
    },
    {
      mode: 'scene', tA: 'האם התשובה הגיונית?',
      sub: 'פתרון נכון למשוואה חייב גם להתאים לסיפור. מיינו כל תוצאה: מתאימה או לא מתאימה להקשר.',
      tip: 'שאלו: האם x יכול להיות שלם? שלילי? עם אגורות? מקלדת: חץ ימינה מתאים, חץ שמאלה לא מתאים, Enter מאשר.',
      cue: 'מיינו את ארבעת הכרטיסים', cueDone: 'כל התוצאות מוינו. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 310], alt: 'ארבעה כרטיסי תוצאה ושני אזורים: מתאים להקשר ולא מתאים להקשר.',
      nudge: { target: 'fit0', text: 'בדקו מה x מייצג: ילדים, קופסאות, גיל או מחיר.' }, setup: sanityScene
    },
    {
      mode: 'quiz', tA: 'מסקנה מפתרון שלילי',
      sub: 'בבעיה על מספר ספרים בארון, המשוואה ' + m('2x + 5 = x + 3') + ' נתנה ' + m('x = −2') + '. בדיקה: ' + m('2 · (−2) + 5 = 1') + ' וגם ' + m('−2 + 3 = 1') + '. מה המסקנה?',
      tip: 'הפתרון נכון למשוואה. עכשיו שואלים אם הוא מתאים לסיפור.', btn: 'המשך ←',
      win: 'נכון: הפתרון נכון למשוואה, אבל הסיפור דורש מספר שלם לא שלילי.',
      wrongSay: 'בדקו אם הפתרון נכון למשוואה, ואם הוא מתאים להקשר.',
      hints: ['x הוא מספר ספרים.', 'האם יכולים להיות מינוס שניים ספרים?', 'כשהפתרון לא מתאים, בודקים את הנתונים והמשוואה.'],
      opts: [
        { t: 'אין פתרון מתאים לסיפור: מספר ספרים לא יכול להיות שלילי, ולכן בודקים שוב את הנתונים והמשוואה', c: true, f: 'נכון: הפתרון נכון למשוואה, אבל הסיפור דורש מספר שלם לא שלילי.' },
        { t: 'יש 2 ספרים', f: 'הסימן לא ניתן להתעלמות. 2 לא מקיים את המשוואה: ' + m('2 · 2 + 5 = 9') + ' ו־' + m('2 + 3 = 5') + '.' },
        { t: 'יש מינוס 2 ספרים, כי המשוואה נפתרה נכון', f: 'נכון שהמשוואה נפתרה נכון, אבל בסיפור x הוא מספר חפצים, ולכן לא יכול להיות שלילי.' },
        { t: 'צריך להחליף ל־2 כי הפתרון תמיד חיובי', f: 'אין חוק כזה. לפעמים הפתרון שלילי, והשאלה היא אם הוא מתאים להקשר.' }
      ]
    },
    {
      mode: 'quiz', tA: 'איזה סיפור מתאים?',
      sub: 'איזה סיפור מתאים למשוואה ' + m('4x − 6 = 2x + 10') + '?',
      tip: 'קראו כל איבר: ' + m('4x') + ' הוא פי 4, ' + m('2x') + ' הוא פי 2, והסימנים הם חלק מהסיפור.', btn: 'לסיכום ←',
      win: 'נכון: x = 8 מקיים: 26 משני הצדדים.',
      wrongSay: 'בדקו כל איבר: כפל או חיבור, פלוס או מינוס, ואם x מופיע.',
      hints: ['פי 4 הוא כפל.', 'בצד ימין יש ועוד 10.', 'בצד ימין מופיע גם x, פי 2.'],
      opts: [
        { t: 'פי 4 ממספר פחות 6 שווה לפי 2 מאותו מספר ועוד 10', c: true, f: 'נכון: כל איבר במשוואה מתאים לחלק במשפט. ' + m('x = 8') + ' מקיים: ' + m('32 − 6 = 26') + ' ו־' + m('16 + 10 = 26') + '.' },
        { t: 'פי 4 ממספר פחות 6 שווה לפי 2 מאותו מספר פחות 10', f: 'בצד ימין כתוב ועוד 10, לא פחות 10.' },
        { t: 'המספר ועוד 4 פחות 6 שווה למספר ועוד 2 ועוד 10', f: 'פי 4 הוא כפל, ' + m('4x') + ', לא חיבור של 4.' },
        { t: 'פי 4 ממספר פחות 6 שווה ל־2 ועוד 10', f: 'בצד ימין חסר ה־x. ' + m('2x') + ' פירושו פי 2 מהמספר, לא המספר 2.' }
      ]
    },
    {
      mode: 'finish', tA: 'מסיפור למשוואה ובחזרה',
      sub: 'הגדרתם נעלם, בניתם אגף לכל צד, פתרתם בשני האגפים ובדקתם בסיפור.',
      tip: 'כל הכבוד! תמיד חוזרים לסיפור: מציבים, בודקים ועונים על מה שנשאל, עם יחידה.',
      cue: 'אפשר לתרגל שוב', btn: 'משחק חדש ↻',
      finalLead: 'בכל שאלה מילולית:',
      formula: 'סיפור → נעלם עם יחידה → משוואה (אגף לכל צד) → פתרון בשני האגפים → בדיקה בסיפור ותשובה עם יחידה'
    }
  ];
  window.NoamGame.boot({
    slug: 'equations-word-problems-grade7', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'פתרון משוואה מסיפור', math: '3x + 4 = x + 18' },
      { step: 4, name: 'בניית משוואה עם נעלם בשני האגפים', math: '30 + 2x = 10 + 4x' },
      { step: 5, name: 'פתרון ובדיקה בשני האגפים', math: '20 = 2x' },
      { step: 7, name: 'פתרון משוואה עם הפחתה', math: '5x − 2 = 3x + 6' },
      { step: 9, name: 'התאמת הפתרון להקשר', math: 'x = −2' },
      { step: 10, name: 'התאמת סיפור למשוואה', math: '4x − 6 = 2x + 10' }
    ]
  });
}());
