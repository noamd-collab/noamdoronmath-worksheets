/** מילוליות: בוחרים נעלם, כותבים ביטוי לכל גודל, בונים שוויון, פותרים וחוזרים לסיפור. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var HEB = /[\u0590-\u05FF]/;
  var GOOD = '#1d7a46', BAD = '#a32632', MUTED = '#596579';
  var W = 402;
  function svgMath(x, y, text, size, color, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr"'
      + ' font-family="Secular One, sans-serif" font-size="' + (size || 18) + '" font-weight="700" fill="'
      + (color || PAL.ink) + '">' + text + '</text>';
  }
  function svgHeb(x, y, text, size, color) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl"'
      + ' font-family="Heebo, sans-serif" font-size="' + (size || 14) + '" font-weight="700" fill="'
      + (color || PAL.ink) + '">' + text + '</text>';
  }
  var FOCUS = '<style>svg [tabindex]:focus-visible{outline:3px solid ' + PAL.warm + ';outline-offset:2px}</style>';
  /** חצים מעבירים מיקוד בין הכפתורים הפעילים בשורה. */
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

  /* ---------- סצנה 1: תג x ---------- */
  function chooseScene(ctx) {
    var names = ['חיסכון בחודש הראשון', 'חיסכון בחודש השני'];
    var top = [38, 104], CH = 56;
    var phase = 0, pick = -1, sel = 0;
    var EXPR = [
      [
        { t: '12x', f: '12x הוא פי 12, ולא יותר ב־12. „יותר ב־12” הוא חיבור.' },
        { t: 'x + 12', c: true, f: 'נכון: בחודש השני חסכו 12 ₪ יותר, ולכן x + 12.' },
        { t: 'x − 12', f: 'x − 12 הוא פחות ב־12. בחודש השני חסכו יותר מבראשון.' }
      ],
      [
        { t: 'x + 12', f: 'x הוא כבר החודש השני, הגדול. הראשון קטן ממנו ב־12, ולכן לא x + 12.' },
        { t: '12x', f: '12x הוא פי 12. קטן ב־12 הוא חיסור.' },
        { t: 'x − 12', c: true, f: 'נכון: החודש הראשון קטן ב־12 מהשני, ולכן x − 12.' }
      ]
    ];
    var EQ = [
      [
        { t: 'x + (x + 12) = 74', c: true, f: 'נכון: סכום שני החודשים הוא 74.' },
        { t: 'x · (x + 12) = 74', f: 'הסיפור מדבר על סכום החיסכונות, לא על מכפלה. מחברים את שני הגדלים.' },
        { t: 'x + 12 = 74', f: 'זה רק החודש השני. 74 הוא סכום שני החודשים, ולא החודש השני לבדו.' }
      ],
      [
        { t: 'x − 12 = 74', f: 'x − 12 הוא החודש הראשון בלבד. 74 הוא הסכום של שני החודשים.' },
        { t: 'x + (x − 12) = 74', c: true, f: 'נכון: החודש השני x, הראשון x − 12, וסכומם 74.' },
        { t: 'x + (x + 12) = 74', f: 'כאן x הוא החודש השני, והראשון קטן ב־12. הביטוי הראשון הוא x − 12.' }
      ]
    ];
    var art = FOCUS + svgHeb(201, 22, 'חסכו 74 ₪ בשני חודשים. בחודש השני חסכו 12 ₪ יותר.', 13, MUTED);
    names.forEach(function (n, i) {
      art += '<g id="card' + i + '" tabindex="0" role="button" aria-label="' + n
        + '. Enter או רווח מניחים עליו את תג x. חצים מחליפים בין הכרטיסים." style="cursor:pointer">'
        + '<rect id="cardRect' + i + '" x="30" y="' + top[i] + '" width="342" height="' + CH + '" rx="12" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
        + svgHeb(201, top[i] + 22, n, 14, PAL.ink) + svgMath(201, top[i] + 46, '?', 17, PAL.main, 'cardSub' + i) + '</g>';
    });
    art += '<g id="xTag" tabindex="0" role="button" aria-label="תג x. גררו אותו לכרטיס, או השתמשו בחצים ו־Enter, או בכפתורים שמתחת." transform="translate(201 214)" style="cursor:grab">'
      + '<circle r="27" fill="' + PAL.warm + '" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + '<text y="9" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="26" font-weight="700" fill="' + PAL.ink + '">x</text></g>';
    ctx.draw(art);
    var tag = ctx.el('xTag');
    function setTag(x, y) { tag.setAttribute('transform', 'translate(' + x + ' ' + y + ')'); }
    function paintSel() {
      [0, 1].forEach(function (i) {
        var r = ctx.el('cardRect' + i);
        var on = phase === 0 ? i === sel : i === pick;
        r.setAttribute('stroke', on ? (phase === 0 ? PAL.warm : GOOD) : PAL.line);
        r.setAttribute('stroke-width', on ? '4' : '2');
      });
    }
    function place(i) {
      if (phase !== 0) return;
      pick = i; phase = 1; sel = i;
      setTag(335, top[i] + CH / 2);
      tag.setAttribute('tabindex', '-1');
      ctx.el('cardSub' + i).textContent = 'x';
      ctx.el('cardSub' + (1 - i)).textContent = '?';
      paintSel(); ctx.sfx('click');
      if (i === 1) {
        ctx.note('גם זה עובד, אבל הביטוי לחודש הראשון יהיה ' + m('x − 12') + '. נוח יותר לבחור את הגודל הקטן ולתאר את הגדול בחיבור.');
      } else {
        ctx.note('בחירה נוחה: x הוא החיסכון בחודש הראשון. עכשיו כתבו ביטוי לחודש השני.');
      }
      renderRow();
    }
    function renderRow() {
      clearRow(ctx);
      if (phase === 0) {
        rowBtn(ctx, 'תג x על החודש הראשון', function () { place(0); }, { id: 'tagFirst', target: 'tagFirst' });
        rowBtn(ctx, 'תג x על החודש השני', function () { place(1); }, { id: 'tagSecond', ghost: true });
      } else if (phase === 1) {
        ctx.caption(m('x') + ' = ' + names[pick]);
        EXPR[pick].forEach(function (o, k) {
          rowBtn(ctx, o.t, function () {
            if (!o.c) { ctx.sfx('error'); ctx.note(o.f); return; }
            phase = 2;
            ctx.el('cardSub' + (1 - pick)).textContent = o.t;
            ctx.sfx('correct');
            ctx.note(o.f + ' עכשיו בחרו משפט שוויון.', 'good');
            renderRow();
          }, { id: 'expr' + k, ghost: !o.c });
        });
      } else if (phase === 2) {
        ctx.caption(m('x') + ' + ' + m(EXPR[pick][pick === 0 ? 1 : 2].t));
        EQ[pick].forEach(function (o, k) {
          rowBtn(ctx, o.t, function () {
            if (!o.c) { ctx.sfx('error'); ctx.note(o.f); return; }
            phase = 3;
            ctx.caption(m(o.t));
            ctx.note(o.f + ' פתרון: ' + m('2x = 62') + ' ' + m('x = 31') + ', החודש השני 43 ₪. בדיקה בסיפור: ' + m('31 + 43 = 74') + ' ✓', 'good');
            ctx.sfx('correct'); ctx.burst(14); ctx.solved();
            clearRow(ctx);
          }, { id: 'eq' + k, ghost: !o.c });
        });
      }
    }
    function keys(ev) {
      if (phase !== 0) return;
      var k = ev.key;
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
        ev.preventDefault(); sel = 1 - sel; paintSel(); ctx.el('card' + sel).focus();
      } else if (isEnter(ev)) { ev.preventDefault(); place(sel); }
    }
    tag.addEventListener('keydown', keys);
    [0, 1].forEach(function (i) {
      var c = ctx.el('card' + i);
      c.addEventListener('keydown', keys);
      c.addEventListener('focus', function () { if (phase === 0) { sel = i; paintSel(); } });
      c.addEventListener('click', function () { place(i); });
    });
    ctx.drag(tag, {
      start: function (x, y) { if (phase === 0) setTag(x, y); },
      move: function (x, y) { if (phase === 0) setTag(Math.max(30, Math.min(372, x)), Math.max(30, Math.min(220, y))); },
      end: function () {
        if (phase !== 0) return;
        var t = tag.getAttribute('transform').match(/-?[\d.]+/g);
        var y = Number(t[1]);
        var hit = -1;
        [0, 1].forEach(function (i) { if (Math.abs(y - (top[i] + CH / 2)) < 40) hit = i; });
        if (hit >= 0) place(hit); else setTag(201, 214);
      }
    });
    ctx.register('tagFirst', ctx.el('xTag'));
    paintSel();
    renderRow();
    ctx.caption('מניחים את תג x על אחד משני הגדלים.');
    ctx.note('גררו את התג לכרטיס, או בחרו בכפתור. במקלדת: Tab לתג, חצים להחלפת כרטיס, Enter להנחה.');
  }

  /* ---------- סצנה 2: ביטוי לכל גודל ---------- */
  function slotsScene(ctx) {
    var slotNames = ['דן', 'רון', 'אורי'];
    var slotDesc = ['לדן x ₪', 'לרון 3 ₪ פחות מדן', 'לאורי פי 3 מדן'];
    var exprs = ['x', 'x − 3', '3x', 'x + 3', 'x ÷ 3', '3 − x'];
    var correctFor = [0, 1, 2];
    var sx = [67, 201, 335], cx = [67, 201, 335, 67, 201, 335], cy = [168, 168, 168, 226, 226, 226];
    var FB = [
      { 0: '', 1: 'דן הוא הגודל שבחרנו כנעלם, ולכן הביטוי שלו הוא x בלבד. הביטוי הזה מתאר מישהו אחר.' },
      {
        0: 'שני אנשים שונים לא יכולים שניהם להיות x. את רון כותבים לפי x של דן.',
        2: 'קטן ב־3 הוא x − 3. 3x הוא פי 3.',
        3: 'x + 3 הוא יותר ב־3. לרון יש פחות מדן.',
        4: 'x ÷ 3 הוא קטן פי 3, לא קטן ב־3. קטן ב־3 הוא חיסור.',
        5: '3 − x מחסיר את x מ־3, והסדר הפוך. פחות 3 הוא x − 3.'
      },
      {
        0: 'שני אנשים שונים לא יכולים שניהם להיות x. אורי נכתב לפי x של דן.',
        1: 'x − 3 הוא ביטוי לרון. פי 3 הוא כפל.',
        3: 'x + 3 הוא תוספת. פי 3 הוא כפל: 3x.',
        4: 'x ÷ 3 הוא חילוק. פי 3 הוא כפל, 3x, ולא חילוק.',
        5: '3 − x הוא חיסור. פי 3 הוא כפל: 3x.'
      }
    ];
    var filled = [-1, -1, -1], used = [false, false, false, false, false, false], selSlot = 0, count = 0;
    var art = FOCUS + svgHeb(201, 20, 'לדן x ₪. לרון 3 ₪ פחות. לאורי פי 3 מדן.', 13, MUTED);
    slotNames.forEach(function (n, i) {
      art += '<g id="slot' + i + '" tabindex="0" role="button" aria-label="חריץ ' + n + ': ' + slotDesc[i]
        + '. Enter בוחר את החריץ; חצים מחליפים חריץ." style="cursor:pointer">'
        + '<rect id="slotRect' + i + '" x="' + (sx[i] - 59) + '" y="34" width="118" height="62" rx="12" fill="' + PAL.soft + '" stroke="' + PAL.line + '" stroke-width="2" stroke-dasharray="6 4"/>'
        + svgHeb(sx[i], 54, n, 14, PAL.ink) + svgMath(sx[i], 82, '?', 18, PAL.main, 'slotText' + i) + '</g>';
    });
    art += svgHeb(201, 134, 'כרטיסי ביטוי: גררו לחריץ, או בחרו בכפתור', 12, MUTED);
    exprs.forEach(function (e, i) {
      art += '<g id="ecard' + i + '" tabindex="0" role="button" aria-label="כרטיס ביטוי ' + e
        + '. Enter מניח בחריץ הנבחר; חצים עוברים בין כרטיסים." transform="translate(' + cx[i] + ' ' + cy[i] + ')" style="cursor:grab">'
        + '<rect id="ecardRect' + i + '" x="-52" y="-23" width="104" height="46" rx="10" fill="#fff" stroke="' + PAL.main + '" stroke-width="2"/>'
        + svgMath(0, 7, e, 19, PAL.ink) + '</g>';
    });
    ctx.draw(art);
    function paintSlots() {
      slotNames.forEach(function (_, i) {
        var r = ctx.el('slotRect' + i);
        var ok = filled[i] >= 0;
        r.setAttribute('stroke', ok ? GOOD : (i === selSlot ? PAL.warm : PAL.line));
        r.setAttribute('stroke-width', (ok || i === selSlot) ? '4' : '2');
        r.setAttribute('fill', ok ? '#e9f9ef' : PAL.soft);
      });
    }
    function selectSlot(i) { selSlot = i; paintSlots(); }
    function nextEmpty() { for (var i = 0; i < 3; i++) if (filled[i] < 0) return i; return -1; }
    function put(card, slot) {
      if (used[card] || filled[slot] >= 0) return;
      if (correctFor[slot] === card) {
        filled[slot] = card; used[card] = true; count++;
        ctx.el('slotText' + slot).textContent = exprs[card];
        var node = ctx.el('ecard' + card);
        node.setAttribute('opacity', '.3'); node.setAttribute('tabindex', '-1');
        var b = ctx.el('exprBtn' + card); if (b) b.disabled = true;
        ctx.sfx('correct');
        var n = nextEmpty();
        if (n >= 0) { selSlot = n; ctx.note('נכון: ' + slotNames[slot] + ' = ' + m(exprs[card]) + '. עכשיו החריץ של ' + slotNames[n] + '.', 'good'); }
        else {
          ctx.note('כל הגדלים נכתבו לפי x: דן ' + m('x') + ', רון ' + m('x − 3') + ', אורי ' + m('3x') + '.', 'good');
          ctx.burst(14); ctx.solved();
        }
        paintSlots();
      } else {
        ctx.sfx('error');
        var msg = FB[slot][card] || ('הביטוי ' + exprs[card] + ' לא מתאים לחריץ הזה.');
        ctx.note(msg + (card > 0 || slot > 0 ? '' : ''));
      }
    }
    function drop(card) {
      if (count >= 3 || used[card]) return;
      put(card, selSlot);
    }
    slotNames.forEach(function (_, i) {
      var s = ctx.el('slot' + i);
      s.addEventListener('click', function () { selectSlot(i); });
      s.addEventListener('focus', function () { if (filled[i] < 0) selectSlot(i); });
      s.addEventListener('keydown', function (ev) {
        var k = ev.key;
        var d = (k === 'ArrowLeft' || k === 'ArrowDown') ? 1 : (k === 'ArrowRight' || k === 'ArrowUp') ? -1 : 0;
        if (d) { ev.preventDefault(); var j = (i + d + 3) % 3; selectSlot(j); ctx.el('slot' + j).focus(); }
        else if (isEnter(ev)) { ev.preventDefault(); selectSlot(i); }
      });
    });
    exprs.forEach(function (_, i) {
      var c = ctx.el('ecard' + i);
      c.addEventListener('keydown', function (ev) {
        var k = ev.key;
        var d = (k === 'ArrowLeft' || k === 'ArrowDown') ? 1 : (k === 'ArrowRight' || k === 'ArrowUp') ? -1 : 0;
        if (d) {
          ev.preventDefault();
          for (var s = 1; s <= 6; s++) {
            var j = (i + d * s + 60) % 6;
            if (!used[j]) { ctx.el('ecard' + j).focus(); break; }
          }
        } else if (isEnter(ev)) { ev.preventDefault(); drop(i); }
      });
      var off = { dx: 0, dy: 0 }, moved = false;
      ctx.drag(c, {
        start: function (x, y) { off.dx = cx[i] - x; off.dy = cy[i] - y; moved = false; },
        move: function (x, y) {
          if (used[i]) return;
          moved = true;
          c.setAttribute('transform', 'translate(' + (x + off.dx) + ' ' + (y + off.dy) + ')');
        },
        end: function () {
          var t = c.getAttribute('transform').match(/-?[\d.]+/g);
          var px = Number(t[0]), py = Number(t[1]);
          c.setAttribute('transform', 'translate(' + cx[i] + ' ' + cy[i] + ')');
          if (used[i]) return;
          if (!moved) { drop(i); return; }
          for (var s = 0; s < 3; s++) {
            if (filled[s] < 0 && Math.abs(px - sx[s]) < 60 && Math.abs(py - 65) < 50) { selSlot = s; put(i, s); return; }
          }
        }
      });
    });
    slotNames.forEach(function (n, i) {
      rowBtn(ctx, 'חריץ ' + n, function () { selectSlot(i); }, { id: 'slotBtn' + i, ghost: true });
    });
    exprs.forEach(function (e, i) {
      var b = rowBtn(ctx, e, function () { drop(i); }, { id: 'exprBtn' + i });
      b.setAttribute('aria-label', 'הנח את ' + e + ' בחריץ הנבחר');
    });
    ctx.register('slots', ctx.el('slot1'));
    paintSlots();
    ctx.note('בחרו חריץ (כפתור, מקלדת או נגיעה) ואז כרטיס; או גררו כרטיס לחריץ. במקלדת: Tab, חצים, Enter.');
  }

  /* ---------- סצנה 3: שלבים על האגפים ---------- */
  function stepsScene(ctx) {
    var EQS = { s0: '120 − 4x = 32', a: '120 = 32 + 4x', b: '88 − 4x = 0', s2: '88 = 4x', s3: '22 = x' };
    var MOVES = {
      s0: {
        add: ['a', 'הוספנו 4x לשני האגפים'], sub: ['b', 'החסרנו 32 משני האגפים'],
        div: 'חילוק ב־4 חייב לחול על כל איבר בשני האגפים, ואז מקבלים 30 − x = 8. עדיף לבודד קודם את 4x. מה שעושים לאגף אחד עושים גם לשני.'
      },
      a: {
        sub: ['s2', 'החסרנו 32 משני האגפים'],
        add: 'כבר הוספנו 4x. עכשיו נשאר להעביר את 32: החסירו אותו משני האגפים.',
        div: 'חילוק ב־4 עכשיו מחייב לחלק גם את 32 וגם את 4x. קודם החסירו 32 משני האגפים.'
      },
      b: {
        add: ['s2', 'הוספנו 4x לשני האגפים'],
        sub: 'החסרנו כבר 32. הביטוי 88 − 4x עדיין כולל מינוס 4x. הוסיפו 4x לשני האגפים.',
        div: 'חילוק ב־4 עכשיו לא מבודד את x. הוסיפו תחילה 4x לשני האגפים.'
      },
      s2: {
        div: ['s3', 'חילקנו את שני האגפים ב־4'],
        add: 'כבר 88 = 4x. הוספת 4x תחזיר את המשוואה אחורה. חלקו ב־4.',
        sub: 'החסרת 32 מ־88 = 4x תשנה רק אגף אחד, או תשבש את השוויון. חלקו את שני האגפים ב־4.'
      }
    };
    var cur = 's0', hist = [], done = false;
    function render() {
      var art = svgHeb(201, 24, 'ללנגה 120 ₪. היא קנתה 4 ספרים באותו מחיר ונשארו לה 32 ₪.', 13, MUTED)
        + svgMath(201, 62, '120 − 4x = 32', 22, hist.length ? MUTED : PAL.main);
      var y = 62;
      hist.forEach(function (h, i) {
        y += 20;
        art += svgHeb(201, y, h.op, 12, MUTED);
        y += 28;
        art += svgMath(201, y, EQS[h.to], 22, i === hist.length - 1 ? (done ? GOOD : PAL.main) : MUTED);
      });
      ctx.draw(art);
      ctx.caption(m(EQS[cur]));
    }
    function act(kind) {
      if (done) return;
      var mv = MOVES[cur][kind];
      if (typeof mv === 'string') { ctx.sfx('error'); ctx.note(mv); return; }
      hist.push({ op: mv[1], to: mv[0] }); cur = mv[0];
      render(); ctx.sfx('tick');
      if (cur === 's3') {
        done = true;
        ctx.note('כלומר ' + m('x = 22') + '. שני המסלולים מתקבלים: אפשר גם קודם להעביר את 4x. בדיקה: ' + m('120 − 4 · 22 = 120 − 88 = 32') + ' ✓', 'good');
        ctx.sfx('correct'); ctx.burst(14); ctx.solved();
      } else {
        ctx.note('צעד נכון: ' + mv[1] + '. המשוואה עכשיו ' + m(EQS[cur]) + '.', 'good');
      }
    }
    rowBtn(ctx, 'הוסיפו 4x לשני האגפים', function () { act('add'); }, { id: 'stepAdd', target: 'stepAdd' });
    rowBtn(ctx, 'החסירו 32 משני האגפים', function () { act('sub'); }, { id: 'stepSub', ghost: true });
    rowBtn(ctx, 'חלקו את שני האגפים ב־4', function () { act('div'); }, { id: 'stepDiv', ghost: true });
    rowBtn(ctx, 'התחלה מחדש', function () {
      if (done) return;
      cur = 's0'; hist = []; render(); ctx.note('התחלנו מחדש מהמשוואה ' + m('120 − 4x = 32') + '.');
    }, { id: 'stepReset', ghost: true });
    render();
    ctx.note('בחרו פעולה אחת בכל פעם. כפתורים: Tab ו־Enter או רווח; חצים עוברים בין הכפתורים.');
  }

  /* ---------- סצנה 4: חזרה לסיפור ---------- */
  function storyScene(ctx) {
    var done = false;
    var OPTS = [
      { t: '5.6 מ׳', f: 'x הוא החלק הקצר. השאלה שאלה על החלק הארוך: x + 2.4.' },
      { t: '8 מ׳', c: true, f: 'נכון: החלק הארוך הוא x + 2.4 = 8 מ׳.' },
      { t: '2.4 מ׳', f: '2.4 הוא ההפרש בין שני החלקים, לא אורך החלק הארוך.' },
      { t: '13.6 מ׳', f: '13.6 הוא אורך כל החבל, שני החלקים יחד.' }
    ];
    function draw() {
      var sc = 342 / 13.6, wa = 5.6 * sc, wb = 8 * sc;
      ctx.draw(svgHeb(201, 24, 'חבל של 13.6 מ׳ נחתך לשני חלקים; האחד ארוך מהשני ב־2.4 מ׳.', 13, MUTED)
        + svgHeb(201, 46, 'פתרנו: x = 5.6. מה נשאלנו?', 14, PAL.dark)
        + '<rect x="30" y="68" width="' + wa + '" height="46" rx="10" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="2"/>'
        + '<rect x="' + (30 + wa) + '" y="68" width="' + wb + '" height="46" rx="10" fill="' + (done ? '#e9f9ef' : '#fdf0d8') + '" stroke="' + (done ? GOOD : PAL.warm) + '" stroke-width="2"/>'
        + svgMath(30 + wa / 2, 98, 'x = 5.6', 17, PAL.main)
        + svgMath(30 + wa + wb / 2, 98, done ? 'x + 2.4 = 8' : '?', 17, done ? GOOD : PAL.ink)
        + svgHeb(30 + wa / 2, 136, 'החלק הקצר', 12, MUTED) + svgHeb(30 + wa + wb / 2, 136, 'החלק הארוך', 12, MUTED)
        + (done ? svgMath(201, 176, '5.6 + 8 = 13.6', 22, GOOD) : svgHeb(201, 176, 'בחרו את התשובה לשאלה', 14, MUTED)));
    }
    draw();
    OPTS.forEach(function (o, k) {
      rowBtn(ctx, o.t, function () {
        if (done) return;
        if (!o.c) { ctx.sfx('error'); ctx.note(o.f); return; }
        done = true; draw();
        ctx.caption(m('5.6 + 8 = 13.6'));
        ctx.note(o.f + ' בדיקה בסיפור: ' + m('5.6 + 8 = 13.6') + ' וגם ' + m('8 − 5.6 = 2.4') + ' ✓', 'good');
        ctx.sfx('correct'); ctx.burst(14); ctx.solved();
      }, { id: 'story' + k, ghost: !o.c });
    });
    ctx.caption('x הוא החלק הקצר. מה אורך החלק הארוך?');
    ctx.note('בחרו תשובה בכפתור. במקלדת: Tab, חצים ו־Enter.');
  }

  /* ---------- בונוס: מכונת בעיות סכום ---------- */
  function bonusMachine(box, ctx) {
    var x = 11, k = 6, total = 28, phase = 'x';
    function roll() {
      x = 5 + Math.floor(Math.random() * 16);
      k = 2 + Math.floor(Math.random() * 8);
      total = 2 * x + k;
      phase = 'x';
    }
    box.innerHTML = '<div class="bTitle">מכונת בעיות סכום</div>'
      + '<div class="bSub" data-prompt aria-live="polite"></div>'
      + '<div class="bChip" data-question dir="ltr"></div>'
      + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
      + '<button type="button" data-delta="-1" aria-label="הקטינו באחד" style="min-width:44px;min-height:44px">−</button>'
      + '<input type="number" data-guess min="0" max="80" step="1" value="0" inputmode="numeric" aria-label="התשובה שלכם" style="width:76px;min-height:44px;font-size:18px;text-align:center">'
      + '<button type="button" data-delta="1" aria-label="הגדילו באחד" style="min-width:44px;min-height:44px">+</button></div></div>'
      + '<div class="bForms" data-forms dir="ltr" hidden></div>'
      + '<div class="bOk" data-feedback role="status" aria-live="polite" hidden></div>'
      + '<button type="button" class="bDice" data-check style="min-height:44px">בדקו</button>'
      + '<button type="button" class="bDice" data-roll style="min-height:44px">בעיה חדשה</button>';
    var prompt = box.querySelector('[data-prompt]');
    var question = box.querySelector('[data-question]');
    var input = box.querySelector('[data-guess]');
    var forms = box.querySelector('[data-forms]');
    var feedback = box.querySelector('[data-feedback]');
    function draw() {
      question.textContent = 'x + (x + ' + k + ') = ' + total;
      prompt.textContent = phase === 'x'
        ? 'שני חלקים, האחד ארוך מהשני ב־' + k + '. מצאו את x, הקטן.'
        : 'נכון, x ידוע. עכשיו חזרה לסיפור: מה אורך החלק הגדול, x + ' + k + '?';
      input.value = '0';
      forms.hidden = true; feedback.hidden = true; feedback.textContent = '';
    }
    function say(text, ok) {
      feedback.hidden = false;
      feedback.style.color = ok ? GOOD : BAD;
      feedback.textContent = text;
    }
    function adjust(d) {
      var v = Number(input.value) || 0;
      input.value = String(Math.max(0, Math.min(80, v + d)));
      ctx.sfx('click');
    }
    box.querySelectorAll('[data-delta]').forEach(function (b) {
      b.addEventListener('click', function () { adjust(Number(b.getAttribute('data-delta'))); });
    });
    function check() {
      var v = Number(input.value);
      if (phase === 'x') {
        if (v === x) {
          phase = 'big'; draw(); say('נכון: x = ' + x + '. עכשיו שאלו על הגודל הגדול.', true); ctx.sfx('correct');
        } else if (v === total - k) {
          say('הפחתתם את k, אבל שכחתם לחלק ב־2: 2x = ' + (total - k) + '.', false); ctx.sfx('error');
        } else if (v * 2 === total) {
          say('חילקתם את הסכום ב־2 בלי להחסיר את ' + k + '. קודם: 2x = ' + (total - k) + '.', false); ctx.sfx('error');
        } else {
          say('כתבו 2x + ' + k + ' = ' + total + ', הפחיתו ' + k + ' משני האגפים וחלקו ב־2.', false); ctx.sfx('error');
        }
      } else if (v === x + k) {
        say('נכון: החלק הגדול הוא ' + (x + k) + '.', true);
        forms.innerHTML = '<div>' + x + ' + ' + (x + k) + ' = ' + total + ' ✓</div>';
        forms.hidden = false; ctx.sfx('correct');
      } else if (v === x) {
        say('זה x, החלק הקטן. השאלה על הגדול: x + ' + k + '.', false); ctx.sfx('error');
      } else {
        say('החלק הגדול הוא x + ' + k + ', כאשר x = ' + x + '.', false); ctx.sfx('error');
      }
    }
    box.querySelector('[data-check]').addEventListener('click', check);
    input.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); check(); } });
    box.querySelector('[data-roll]').addEventListener('click', function () { roll(); draw(); ctx.sfx('click'); });
    draw();
  }

  var steps = [
    {
      mode: 'intro', tA: 'בעיה מילולית: מה לא ידוע?',
      sub: 'שלוש שאלות לכל בעיה: מה לא ידוע, ביטוי לכל גודל, ואיזה שוויון.',
      tip: 'שלום, אני אליהו. בכל בעיה מילולית שואלים שלוש שאלות: מה לא ידוע, מהו ביטוי לכל גודל, ואיזה שוויון.',
      emoji: '🪢', eq: m('x + (x + 2.4) = 13.6'),
      note: 'חבל של 13.6 מ׳ נחתך לשני חלקים, האחד ארוך מהשני ב־2.4 מ׳. ' + m('2x = 11.2') + ', ' + m('x = 5.6') + '. החלקים: 5.6 מ׳ ו־8 מ׳. כל שלב אפשר לבצע בכפתורים או במקלדת.',
      cue: 'לחצו כדי להתחיל', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'בוחרים את הנעלם',
      sub: 'חסכו 74 ₪ בשני חודשים; בחודש השני חסכו 12 ₪ יותר. הניחו את תג ' + m('x') + ' בגרירה, בכפתורים או במקלדת.',
      tip: 'בוחרים נעלם אחד וכותבים את השני לפיו. אפשר לגרור את התג, ללחוץ על כפתור, או להשתמש ב־Tab, חצים ו־Enter.',
      cue: 'הניחו תג, בחרו ביטוי ואז משוואה', cueDone: 'הנעלם, הביטוי והמשוואה נבחרו. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 252], alt: 'שני כרטיסים: חיסכון בחודש הראשון וחיסכון בחודש השני, ותג x שמניחים על אחד מהם.',
      nudge: { target: 'tagFirst', text: 'בחרו את הגודל שאפשר לתאר בו את השני בחיבור פשוט.' }, setup: chooseScene
    },
    {
      mode: 'quiz', tA: 'קטן ב־3', sub: 'לדן ' + m('x') + ' ספרים, ולרון 3 פחות. איזה ביטוי מתאר את רון?',
      tip: 'שימו לב לשפה: קטן ב־3 הוא חיסור, וקטן פי 3 הוא חילוק.', btn: 'המשך ←',
      win: 'נכון: קטן ב־3 הוא חיסור, x − 3.', wrongSay: 'חשבו אם הביטוי מוסיף, מכפיל, מחלק או מחסיר.',
      hints: ['„פחות 3” אומר שמורידים 3.', 'אם לדן 10 ספרים, לרון 7. איזה ביטוי נותן 7?', 'x − 3 מתאים: 10 − 3 = 7.'],
      opts: [
        { t: 'x − 3', c: true, f: 'נכון: קטן ב־3 הוא חיסור, כלומר x − 3.' },
        { t: '3x', f: 'זה פי 3, לא פחות 3.' },
        { t: 'x ÷ 3', f: 'זה קטן פי 3, לא קטן ב־3.' },
        { t: 'x + 3', f: 'זה יותר ב־3. כאן צריך פחות.' }
      ]
    },
    {
      mode: 'scene', tA: 'ביטוי לכל גודל',
      sub: 'לדן ' + m('x') + ' ₪, לרון 3 ₪ פחות, ולאורי פי 3 מדן. מלאו שלושה חריצים בגרירה, בכפתורים או במקלדת.',
      tip: 'כל הגדלים נכתבים לפי הנעלם. בחרו חריץ ואז כרטיס, או גררו כרטיס לחריץ.',
      cue: 'מלאו את שלושת החריצים', cueDone: 'כל הגדלים נכתבו לפי x. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 262], alt: 'שלושה חריצים בשם דן, רון ואורי, ושישה כרטיסי ביטוי שמניחים בהם.',
      nudge: { target: 'slots', text: 'דן הוא הנעלם. רון קטן ב־3 ממנו, ואורי פי 3 ממנו.' }, setup: slotsScene
    },
    {
      mode: 'quiz', tA: 'בונים משוואה: כרטיסים',
      sub: 'כרטיס מבוגר 25 ₪ וכרטיס ילד 15 ₪. נקנו 6 כרטיסים ב־130 ₪. ' + m('x') + ' הוא מספר המבוגרים. איזו משוואה מתאימה?',
      tip: 'אם x מבוגרים מתוך 6 כרטיסים, כמה ילדים יש? כתבו מחיר לכל סוג וחברו.', btn: 'המשך ←',
      win: 'נכון: x מבוגרים ו־6 − x ילדים. הפתרון: 10x + 90 = 130, x = 4. בדיקה: 100 + 30 = 130.',
      wrongSay: 'בדקו כמה ילדים יש, ומה מחיר כל סוג כרטיס.',
      hints: ['מספר הילדים הוא 6 פחות מספר המבוגרים.', 'מבוגרים: 25 כפול x. ילדים: 15 כפול מספר הילדים.', 'מחברים את שתי העלויות ושווים ל־130.'],
      opts: [
        { t: '25x + 15x = 130', f: 'כאן הילדים גם x. מספר הילדים הוא 6 − x.' },
        { t: '25x + 15(6 − x) = 130', c: true, f: 'נכון: 10x + 90 = 130, x = 4. בדיקה: 100 + 30 = 130.' },
        { t: '25x + 15(6 + x) = 130', f: '6 + x הם יותר מ־6 כרטיסים. הילדים הם 6 − x.' },
        { t: '40(6 − x) = 130', f: 'המחירים של מבוגר וילד שונים, ולא מחברים אותם.' }
      ]
    },
    {
      mode: 'scene', tA: 'משפט שוויון ופתרון',
      sub: 'ללנגה 120 ₪. היא קנתה 4 ספרים באותו מחיר ונשארו לה 32 ₪: ' + m('120 − 4x = 32') + '. פעלו על שני האגפים.',
      tip: 'מה שעושים לאגף אחד עושים גם לשני. אפשר להעביר 4x קודם, או להחסיר 32 קודם.',
      cue: 'הגיעו ל־x בצעדים נכונים', cueDone: 'הגעתם ל־x = 22. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 250], alt: 'המשוואה 120 פחות 4x שווה 32 והצעדים על שני האגפים עד x שווה 22.',
      nudge: { target: 'stepAdd', text: 'נסו להיפטר מהמינוס: הוסיפו 4x לשני האגפים.' }, setup: stepsScene
    },
    {
      mode: 'quiz', tA: 'נעלם ביחס', sub: 'שני חלקים ביחס 3:5, וסכומם 96. מהו החלק הגדול?',
      tip: 'בוחרים נעלם אחד, יחידה אחת, ומבטאים את שני החלקים לפיה. ואז חוזרים לשאלה.', btn: 'המשך ←',
      win: 'נכון: 3x + 5x = 96, x = 12. החלקים 36 ו־60, והגדול 60.', wrongSay: 'בדקו מה x מייצג ומה נשאל בסוף.',
      hints: ['נסמן ב־x חלק אחד ביחס. הקטן 3x והגדול 5x.', 'מחברים: 3x + 5x = 96.', 'אחרי שמצאתם x, חשבו 5x.'],
      opts: [
        { t: '12', f: 'זה x, ערך היחידה. השאלה על החלק הגדול: 5x.' },
        { t: '36', f: 'זה החלק הקטן, 3x.' },
        { t: '60', c: true, f: 'נכון: x = 12, והחלק הגדול 5x = 60. בדיקה: 36 + 60 = 96.' },
        { t: '48', f: 'חולק ב־2 כאילו החלקים שווים. הם ביחס 3:5.' }
      ]
    },
    {
      mode: 'scene', tA: 'חוזרים לסיפור',
      sub: 'בחבל מצאנו ' + m('x = 5.6') + '. אבל מה נשאלנו? בחרו תשובה ובדקו אותה בסיפור.',
      tip: 'x הוא החלק הקצר. קראו שוב את השאלה לפני שעונים.',
      cue: 'בחרו את אורך החלק הארוך', cueDone: 'התשובה נבדקה בסיפור. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 192], alt: 'חבל שחולק לשני חלקים: החלק הקצר 5.6 מטר והחלק הארוך לא ידוע.',
      nudge: { target: 'scene', text: 'החלק הארוך גדול מ־x ב־2.4.' }, setup: storyScene
    },
    {
      mode: 'quiz', tA: 'נעלם בתנועה',
      sub: 'שני הולכים יוצאים זה לקראת זה ממרחק 30 ק״מ, במהירויות 4 ו־6 קמ״ש. אחרי כמה שעות הם נפגשים? ' + m('x') + ' הוא הזמן.',
      tip: 'דרך היא מהירות כפול זמן. כל הולך עובר דרך, ושתי הדרכים מכסות יחד את המרחק.', btn: 'לסיכום ←',
      win: 'נכון: 4x + 6x = 30, x = 3. הדרכים 12 ו־18, וסכומן 30.', wrongSay: 'בדקו מה סכום הדרכים של שני ההולכים.',
      hints: ['הדרך של הראשון היא 4x, והדרך של השני 6x.', 'ביחד הם עוברים את 30 הק״מ.', 'פתרו 10x = 30.'],
      opts: [
        { t: '7.5 שעות', f: 'חולק 30 ב־4 בלבד. לשני ההולכים יש דרך.' },
        { t: '3 שעות', c: true, f: 'נכון: 4x + 6x = 30, x = 3. הדרכים 12 ו־18.' },
        { t: '5 שעות', f: 'חולק 30 ב־6 בלבד. סכום הדרכים הוא 30.' },
        { t: '24 שעות', f: 'הוכפלו המהירויות: 4 · 6 = 24. הדרך היא מהירות כפול זמן, ומחברים את שתי הדרכים.' }
      ]
    },
    {
      mode: 'finish', tA: 'לא ידוע, ביטוי, שוויון, פתרון',
      sub: 'בחרתם נעלם, כתבתם ביטוי לכל גודל, בניתם שוויון, פתרתם וחזרתם לסיפור.',
      tip: 'כל הכבוד! בכל בעיה: קודם מגדירים מה x מייצג, ובסוף עונים על השאלה שנשאלה.',
      cue: 'אפשר לתרגל בבונוס או לשחק שוב', btn: 'משחק חדש ↻',
      finalLead: 'בכל בעיה מילולית:',
      formula: 'מה לא ידוע → ביטוי לכל גודל → שוויון → פתרון → חזרה לסיפור'
    }
  ];
  window.NoamGame.boot({
    slug: 'word-problems-choosing-unknowns-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'ביטוי לכל גודל', math: 'x − 3' },
      { step: 4, name: 'בניית משוואה מסיפור', math: '25x + 15(6 − x) = 130' },
      { step: 6, name: 'נעלם ביחס וחזרה לסיפור', math: '3x + 5x = 96' },
      { step: 8, name: 'נעלם בתנועה', math: '4x + 6x = 30' }
    ],
    bonus: {
      label: 'מכונת בעיות סכום', closeLabel: 'סגירת המכונה',
      hint: 'מצאו את x, ואז חזרו לסיפור והשיבו על הגודל הגדול.', setup: bonusMachine
    }
  });
}());
