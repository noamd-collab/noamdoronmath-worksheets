/** מפשטים ואז פותרים: כינוס איברים דומים לפני פתרון משוואה (כיתה ז׳). */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  function mathText(x, y, text, size, color, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 22) + '" fill="' + (color || PAL.ink) + '">' + text + '</text>';
  }
  function hebrewText(x, y, text, size, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-size="'
      + (size || 16) + '" fill="' + PAL.ink + '">' + text + '</text>';
  }

  /* סצנת מיון: כרטיסים אל מגשים. גרירה, כפתורי מסך ומקלדת. */
  function sortScene(cfg) {
    return function (ctx) {
      var cards = cfg.cards, bins = cfg.bins;
      var selected = -1, placed = 0, busy = false, counts = {}, confirmBtn = null, finished = false;
      var cw = cfg.cw, ch = cfg.ch;
      var svgParts = hebrewText(201, 20, cfg.title, 16);
      bins.forEach(function (b) {
        counts[b.id] = 0;
        svgParts += '<rect id="bin_' + b.id + '" x="' + b.x + '" y="' + cfg.binY + '" width="' + b.w + '" height="' + cfg.binH
          + '" rx="14" fill="' + (b.warm ? PAL.warmSoft : PAL.soft) + '" stroke="' + (b.warm ? PAL.warm : PAL.line) + '" stroke-width="2"/>'
          + hebrewText(b.x + b.w / 2, cfg.binY + 20, b.label, 15);
      });
      cards.forEach(function (c, k) {
        c.k = k;
        svgParts += '<g id="card' + k + '" transform="translate(' + c.x + ' ' + c.y + ')" tabindex="0" role="button" aria-pressed="false" aria-label="בחר את הכרטיס ' + c.label + '" style="cursor:grab">'
          + '<rect id="cardBorder' + k + '" width="' + cw + '" height="' + ch + '" rx="12" fill="#fff" stroke="' + PAL.main + '" stroke-width="2"/>'
          + mathText(cw / 2, ch / 2 + 8, c.label, cfg.font, PAL.ink).replace('<text ', '<text style="pointer-events:none" ')
          + '</g>';
      });
      svgParts += hebrewText(201, cfg.H - 10, '', 15, 'binLabel');
      ctx.draw(svgParts);
      ctx.caption(m(cfg.eq));
      ctx.note(cfg.start);
      function mark() {
        cards.forEach(function (c, j) {
          var sel = j === selected;
          ctx.el('cardBorder' + j).setAttribute('stroke', sel ? PAL.dark : c.done ? PAL.good : PAL.main);
          ctx.el('cardBorder' + j).setAttribute('stroke-width', sel ? '4' : '2');
          ctx.el('card' + j).setAttribute('aria-pressed', String(sel));
        });
      }
      function selectCard(k) {
        if (busy || cards[k].done || finished) return;
        selected = k;
        mark();
        ctx.sfx('click');
        ctx.note('בחרת ' + m(cards[k].label) + '. ' + cfg.ask);
      }
      function finish() {
        finished = true;
        ctx.set({ sorted: placed });
        ctx.caption(m(cfg.result));
        ctx.note(cfg.done, 'good');
        ctx.sfx('correct');
        ctx.burst(12);
        if (cfg.confirmLabel) { confirmBtn.disabled = false; ctx.note(cfg.done + ' לחץ על "' + cfg.confirmLabel + '".', 'good'); }
        else ctx.solved();
      }
      function place(k, binId) {
        if (busy || finished) return;
        if (k < 0) { ctx.note('קודם בחר כרטיס, בלחיצה או במקלדת. אחר כך בחר יעד.'); return; }
        var c = cards[k];
        if (c.bin !== binId) {
          ctx.sfx('error');
          ctx.note(c.wrong[binId] || c.wrong.any);
          return;
        }
        busy = true;
        ctx.busy(true);
        var el = ctx.el('card' + k);
        var tx = c.x, ty = c.y, sc = 1;
        if (!cfg.stay) {
          var b = bins.filter(function (q) { return q.id === binId; })[0];
          sc = cfg.ps;
          var n = counts[binId];
          tx = b.x + 8 + (n % cfg.pc) * (cw * sc + 6);
          ty = cfg.binY + 30 + Math.floor(n / cfg.pc) * (ch * sc + 6);
        }
        counts[binId] += 1;
        ctx.tween(350, function (t) {
          var e = window.NoamGame.ez(t);
          el.setAttribute('transform', 'translate(' + (c.x + (tx - c.x) * e) + ' ' + (c.y + (ty - c.y) * e) + ') scale(' + (1 + (sc - 1) * e) + ')');
        }).then(function () {
          c.done = true;
          placed += 1;
          selected = -1;
          el.setAttribute('tabindex', '-1');
          el.setAttribute('aria-disabled', 'true');
          el.style.cursor = 'default';
          if (cfg.stay) {
            var lab = bins.filter(function (q) { return q.id === binId; })[0].short;
            el.insertAdjacentHTML('beforeend', '<text x="' + (cw / 2) + '" y="' + (ch + 16) + '" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-size="14" fill="' + PAL.good + '" style="pointer-events:none">' + lab + '</text>');
          }
          mark();
          busy = false;
          ctx.busy(false);
          if (placed === cards.length) finish();
          else { ctx.note((c.ok || 'מיון נכון.') + ' בחר את הכרטיס הבא.', 'good'); ctx.sfx('tick'); }
          var nxt = cards.filter(function (q) { return !q.done; })[0];
          if (nxt && !cfg.stay) ctx.el('card' + nxt.k).focus();
        });
      }
      function hit(x, y) {
        var r = null;
        bins.forEach(function (b) { if (x >= b.x && x <= b.x + b.w && y >= cfg.binY - 10 && y <= cfg.binY + cfg.binH + 10) r = b.id; });
        return r;
      }
      cards.forEach(function (c, k) {
        var g = ctx.el('card' + k);
        var ox = 0, oy = 0, lx = 0, ly = 0, moved = false;
        g.addEventListener('click', function () { if (!moved) selectCard(k); });
        g.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); selectCard(k); }
          var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
          if (d) {
            ev.preventDefault();
            for (var t = 1; t <= cards.length; t++) {
              var j = (k + d * t + cards.length * 2) % cards.length;
              if (!cards[j].done) { ctx.el('card' + j).focus(); selectCard(j); break; }
            }
          }
        });
        ctx.drag(g, {
          start: function (x, y) { if (busy || c.done || finished) return; ox = x; oy = y; lx = x; ly = y; moved = false; selected = k; mark(); },
          move: function (x, y) {
            if (c.done || busy) return;
            lx = x; ly = y;
            if (Math.abs(x - ox) + Math.abs(y - oy) > 6) moved = true;
            g.setAttribute('transform', 'translate(' + (c.x + x - ox) + ' ' + (c.y + y - oy) + ')');
          },
          end: function () {
            if (c.done || busy) return;
            g.setAttribute('transform', 'translate(' + c.x + ' ' + c.y + ')');
            var target = moved ? hit(lx, ly) : null;
            if (target) place(k, target);
            else if (moved) ctx.note('גררת את ' + m(c.label) + ' אל מחוץ למגשים. אפשר גם ללחוץ על כפתור מסך.');
            else selectCard(k);
            window.setTimeout(function () { moved = false; }, 0);
          }
        });
      });
      bins.forEach(function (b, i) {
        ctx.button(b.btn, function () { place(selected, b.id); }, { id: cfg.id + 'Bin' + i, target: i === 0 ? cfg.id + 'Bin0' : undefined, ghost: i > 0 });
      });
      if (cfg.confirmLabel) {
        confirmBtn = ctx.button(cfg.confirmLabel, function () {
          if (!finished) return;
          ctx.sfx('correct');
          ctx.solved();
        }, { id: cfg.id + 'Ok' });
        confirmBtn.disabled = true;
      }
      ctx.button('התחל מחדש', function () {
        if (busy) return;
        if (finished && cfg.confirmLabel === undefined) return;
        placed = 0; selected = -1; finished = false;
        bins.forEach(function (b) { counts[b.id] = 0; });
        cards.forEach(function (c, j) {
          c.done = false;
          var el = ctx.el('card' + j);
          el.setAttribute('transform', 'translate(' + c.x + ' ' + c.y + ')');
          el.setAttribute('tabindex', '0');
          el.removeAttribute('aria-disabled');
          el.style.cursor = 'grab';
          var extra = el.querySelector('text[fill="' + PAL.good + '"]');
          if (extra) extra.parentNode.removeChild(extra);
        });
        if (confirmBtn) confirmBtn.disabled = true;
        mark();
        ctx.caption(m(cfg.eq));
        ctx.note(cfg.start);
        ctx.sfx('click');
      }, { id: cfg.id + 'Reset', ghost: true });
      mark();
    };
  }

  var bagsScene = sortScene({
    id: 's1', title: 'שקי איקס ועוד כרטיס אחד', H: 250, binY: 128, binH: 108, cw: 108, ch: 56, font: 26, ps: 0.8, pc: 2,
    eq: '2x + 3x + 1 = 16',
    start: 'צרף את ' + m('2x') + ' ואת ' + m('3x') + ' לערימת ' + m('5x') + '. לא כל כרטיס שייך לשם. בחר כרטיס או גרור. במקלדת: Tab לכרטיס, Enter או רווח בוחרים, וחיצים עוברים בין הכרטיסים.',
    ask: 'לאן הוא שייך?',
    cards: [
      { label: '2x', bin: 'x', x: 20, y: 44, wrong: { any: 'המספר החופשי אינו איבר איקס.', n: m('2x') + ' הוא איבר עם ' + m('x') + '. הוא מצטרף לערימת האיקסים, לא למספרים.' }, ok: m('2x') + ' הוא ' + m('2') + ' שקי ' + m('x') + '.' },
      { label: '3x', bin: 'x', x: 147, y: 44, wrong: { any: 'ל־' + m('3x') + ' יש איקס.', n: m('3x') + ' הוא איבר איקס, ולכן מצטרף ל־' + m('2x') + '.' }, ok: m('3x') + ' מצטרף ל־' + m('2x') + ': ' + m('2x + 3x = 5x') + '.' },
      { label: '+1', bin: 'n', x: 274, y: 44, wrong: { any: m('1') + ' אינו איבר איקס.', x: m('5x') + ' ו־' + m('1') + ' אינם איברים דומים. ב־' + m('x = 3') + ' מתקבל ' + m('5 · 3 + 1 = 16') + ', אבל ' + m('6 · 3 = 18') + '. מכנסים רק איברים עם אותו משתנה.' }, ok: m('+1') + ' נשאר מספר חופשי.' }
    ],
    bins: [
      { id: 'x', x: 14, w: 186, label: 'ערימת האיקסים', short: '', btn: 'צרף לערימת האיקסים' },
      { id: 'n', x: 206, w: 182, label: 'מספרים חופשיים', short: '', btn: 'אל המספרים', warm: true }
    ],
    result: '5x + 1 = 16',
    done: 'התקבלה המשוואה ' + m('5x + 1 = 16') + ': שני האיברים הדומים התאחדו, והמספר נשאר לבד.',
    confirmLabel: 'מאוחד'
  });

  var traysScene = sortScene({
    id: 's2', title: 'איברי איקס או מספרים?', H: 330, binY: 176, binH: 140, cw: 100, ch: 52, font: 24, ps: 0.8, pc: 2,
    eq: '4x + 3 − 2x + 5 + x − 1 = 22',
    start: 'מיין כל כרטיס למגש. הסימן נשאר עם הכרטיס. בחר כרטיס, ואז כפתור מגש או גרירה.',
    ask: 'לאיזה מגש?',
    cards: [
      { label: '4x', bin: 'x', x: 14, y: 36, wrong: { any: 'בדוק אם יש איקס.', n: m('4x') + ' הוא איבר איקס.' }, ok: 'מיון נכון.' },
      { label: '+3', bin: 'n', x: 134, y: 36, wrong: { any: 'בדוק אם יש איקס.', x: m('3') + ' הוא מספר חופשי, לא איבר איקס. אי אפשר לצרף אותו למקדם של ' + m('x') + '.' }, ok: 'מיון נכון.' },
      { label: '−2x', bin: 'x', x: 254, y: 36, wrong: { any: 'בדוק אם יש איקס.', n: m('−2x') + ' הוא איבר איקס, והמינוס שלו נשאר איתו.' }, ok: 'המינוס נשאר עם הכרטיס: ' + m('−2x') + '.' },
      { label: '+5', bin: 'n', x: 14, y: 100, wrong: { any: 'בדוק אם יש איקס.', x: m('5') + ' הוא מספר חופשי. הוא שייך למגש המספרים.' }, ok: 'מיון נכון.' },
      { label: 'x', bin: 'x', x: 134, y: 100, wrong: { any: 'בדוק אם יש איקס.', n: 'ל־' + m('x') + ' ללא מספר כתוב יש מקדם ' + m('1') + '. הוא איבר איקס: ' + m('x = 1x') + '.' }, ok: 'המקדם של ' + m('x') + ' הוא ' + m('1') + '.' },
      { label: '−1', bin: 'n', x: 254, y: 100, wrong: { any: 'בדוק אם יש איקס.', x: m('−1') + ' הוא מספר בלי איקס. שמור את המינוס ומיין למספרים.' }, ok: 'המינוס נשאר: ' + m('−1') + '.' }
    ],
    bins: [
      { id: 'x', x: 12, w: 186, label: 'איברי איקס', short: '', btn: 'למגש איברי איקס' },
      { id: 'n', x: 204, w: 186, label: 'המספרים', short: '', btn: 'למגש המספרים', warm: true }
    ],
    result: '3x + 7 = 22',
    done: 'כינסת: ' + m('4x − 2x + x = 3x') + ' ו־' + m('3 + 5 − 1 = 7') + '. המשוואה המפושטת היא ' + m('3x + 7 = 22') + '.',
    confirmLabel: 'כתבתי: 3x + 7 = 22'
  });

  var vanishScene = sortScene({
    id: 's4', title: 'כמה פתרונות יש?', H: 312, binY: 186, binH: 90, cw: 220, ch: 46, font: 19, stay: true, ps: 1, pc: 1,
    eq: '0x + 4 = 9',
    start: 'כנס את האיברים בכל כרטיס, ואז סווג: אין פתרון, פתרון אחד או אינסוף פתרונות.',
    ask: 'מה הסיווג אחרי הכינוס?',
    cards: [
      { label: '3x + 2x − 5x + 4 = 9', bin: 'none', x: 91, y: 32, wrong: { any: 'כנס קודם: ' + m('3x + 2x − 5x = 0x') + '. נשארת ' + m('4 = 9') + '.', one: 'כנס קודם. ' + m('3x + 2x − 5x = 0') + ', ונשארת ' + m('4 = 9') + ', שקר. אין ערך של ' + m('x') + ' שמתאים. זה לא ' + m('x = 0') + '.', inf: 'אינסוף פתרונות מתקבל כשנשארת אמירה נכונה כמו ' + m('4 = 4') + '. כאן נשארה ' + m('4 = 9') + '.' }, ok: m('4 = 9') + ' שקר, אין פתרון.' },
      { label: '4x + x − 5x + 4 = 4', bin: 'inf', x: 91, y: 84, wrong: { any: 'כנס קודם: ' + m('4x + x − 5x = 0x') + '. נשארת ' + m('4 = 4') + '.', none: m('4x + x − 5x = 0') + ', ונשארת ' + m('4 = 4') + ', וזו אמירה נכונה. לכן לא "אין פתרון".', one: 'ה־' + m('x') + ' התבטל, ונשארה ' + m('4 = 4') + ', נכון לכל ' + m('x') + '. זה לא פתרון אחד.' }, ok: m('4 = 4') + ' נכון לכל ' + m('x') + ': אינסוף פתרונות.' },
      { label: '2x + 3x + 1 = 16', bin: 'one', x: 91, y: 136, wrong: { any: 'כנס קודם: ' + m('2x + 3x = 5x') + '.', none: 'כאן ה־' + m('x') + ' לא מתבטל: ' + m('5x + 1 = 16') + ', ולכן ' + m('x = 3') + '.', inf: m('5x + 1 = 16') + ' נכון רק עבור ' + m('x = 3') + ', ולא לכל ' + m('x') + '.' }, ok: m('5x + 1 = 16') + ', ' + m('x = 3') + '.' }
    ],
    bins: [
      { id: 'none', x: 10, w: 120, label: 'אין פתרון', short: 'אין פתרון', btn: 'אין פתרון', warm: true },
      { id: 'one', x: 141, w: 120, label: 'פתרון אחד', short: 'פתרון אחד', btn: 'פתרון אחד' },
      { id: 'inf', x: 272, w: 120, label: 'אינסוף פתרונות', short: 'אינסוף פתרונות', btn: 'אינסוף פתרונות', warm: true }
    ],
    result: '4 = 9',
    done: 'סיווגת נכון. כשה־' + m('x') + ' מתבטל, בודקים אם נשארה אמירה נכונה או שקרית.'
  });

  /* סצנת סדר הצעדים: בכל שלב בוחרים את הצעד הבא. גרירה, כפתורים ומקלדת. */
  function orderScene(ctx) {
    var S = [
      { q: 'כנס את האיברים הדומים באגף שמאל.', opts: [
        ['6x = 16', false, 'חיברת ' + m('5x') + ' עם ' + m('1') + ' ל־' + m('6x') + '. אלה אינם איברים דומים. ב־' + m('x = 3') + ': ' + m('5 · 3 + 1 = 16') + ' אבל ' + m('6 · 3 = 18') + '.'],
        ['5x + 1 = 16', true, 'נכון: ' + m('2x + 3x = 5x') + ', והמספר ' + m('1') + ' נשאר.'],
        ['5x + 1 = 16 − 1', false, 'שינית רק אגף אחד. מה שעושים לאגף אחד עושים גם לשני, ובינתיים רק כינסנו.']
      ] },
      { q: 'הורד ' + m('1') + ' משני האגפים.', opts: [
        ['5x = 17', false, 'הוספת ' + m('1') + ' במקום להוריד. כדי לבטל ' + m('+ 1') + ' מחסרים ' + m('1') + '.'],
        ['5x = 16', false, 'הורדת ' + m('1') + ' רק מהאגף השמאלי. צריך להוריד גם מ־' + m('16') + ': ' + m('16 − 1 = 15') + '.'],
        ['5x = 15', true, 'נכון: ' + m('5x + 1 − 1 = 5x') + ' ו־' + m('16 − 1 = 15') + '.']
      ] },
      { q: 'חלק את שני האגפים ב־' + m('5') + '.', opts: [
        ['x = 3', true, 'נכון: ' + m('15 ÷ 5 = 3') + '.'],
        ['x = 75', false, 'כפלת ' + m('15') + ' ב־' + m('5') + '. הפעולה ההפוכה לכפל היא חילוק.'],
        ['x = 10', false, 'חיסרת ' + m('5') + ' מ־' + m('15') + '. ' + m('5x') + ' פירושו ' + m('5') + ' כפול ' + m('x') + ', ולכן מחלקים.']
      ] },
      { q: 'בדוק בהצבה ' + m('x = 3') + ' במשוואה המקורית.', opts: [
        ['2 + 3 + 1 = 6', false, 'שכחת לכפול: ' + m('2x') + ' הוא ' + m('2 · 3') + ', לא ' + m('2') + '.'],
        ['6 + 9 + 1 = 15', false, 'סכום שגוי: ' + m('6 + 9 = 15') + ', ועוד ' + m('1') + ' נותן ' + m('16') + '.'],
        ['6 + 9 + 1 = 16', true, 'נכון: ' + m('2 · 3 = 6') + ', ' + m('3 · 3 = 9') + ', ושלושת המספרים נותנים ' + m('16') + '.']
      ] }
    ];
    var st = 0, sel = 0, done = false, cur = '2x + 3x + 1 = 16';
    var svgParts = hebrewText(201, 20, 'המשוואה עכשיו', 15)
      + mathText(201, 54, cur, 26, PAL.dark, 'curEq')
      + '<rect x="16" y="66" width="370" height="26" rx="10" fill="' + PAL.soft + '" stroke="' + PAL.line + '" stroke-dasharray="5 4"/>'
      + hebrewText(201, 84, 'גרור כרטיס למעלה אל אזור השלב הבא', 14);
    for (var i = 0; i < 3; i++) {
      svgParts += '<g id="oc' + i + '" tabindex="0" role="button" aria-label="" aria-pressed="false" style="cursor:grab">'
        + '<rect id="ocr' + i + '" x="16" y="' + (104 + i * 58) + '" width="370" height="50" rx="12" fill="#fff" stroke-width="2"/>'
        + mathText(201, 137 + i * 58, '', 22, PAL.ink, 'oct' + i).replace('<text ', '<text style="pointer-events:none" ') + '</g>';
    }
    ctx.draw(svgParts);
    function paint() {
      ctx.el('curEq').textContent = cur;
      for (var j = 0; j < 3; j++) {
        var o = S[Math.min(st, 3)].opts[j];
        ctx.el('oct' + j).textContent = done ? '' : o[0];
        ctx.el('oc' + j).setAttribute('aria-label', 'אפשרות ' + (j + 1) + ' מתוך 3: ' + o[0]);
        ctx.el('oc' + j).setAttribute('aria-pressed', String(j === sel));
        ctx.el('ocr' + j).setAttribute('stroke', j === sel ? PAL.dark : PAL.main);
        ctx.el('ocr' + j).setAttribute('stroke-width', j === sel ? '4' : '2');
        ctx.el('oc' + j).style.display = done ? 'none' : '';
      }
    }
    function say() { ctx.note('שלב ' + (st + 1) + ' מתוך 4: ' + S[st].q); }
    function choose(j) {
      if (done) return;
      var o = S[st].opts[j];
      sel = j;
      if (!o[1]) { ctx.sfx('error'); ctx.note(o[2]); paint(); return; }
      ctx.sfx('correct');
      if (st < 3) {
        cur = o[0];
        st += 1; sel = 0;
        paint();
        ctx.caption(m(cur));
        ctx.note(o[2] + ' ' + S[st].q, 'good');
      } else {
        done = true;
        paint();
        ctx.caption(m('x = 3'));
        ctx.note(o[2] + ' הפתרון ' + m('x = 3') + ' נכון.', 'good');
        ctx.burst(12);
        ctx.solved();
      }
    }
    function go(d) {
      if (done) return;
      sel = (sel + d + 3) % 3; paint(); ctx.sfx('tick');
      ctx.note('אפשרות ' + (sel + 1) + ' מתוך 3: ' + m(S[st].opts[sel][0]));
    }
    [0, 1, 2].forEach(function (j) {
      var g = ctx.el('oc' + j), y0 = 0, dy = 0;
      g.addEventListener('keydown', function (ev) {
        var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[ev.key];
        if (d) { ev.preventDefault(); go(d); ctx.el('oc' + sel).focus(); }
        else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choose(j); }
      });
      g.addEventListener('focus', function () { if (!done && sel !== j) { sel = j; paint(); } });
      ctx.drag(g, {
        start: function (x, y) { y0 = y; dy = 0; sel = j; paint(); },
        move: function (x, y) { dy = Math.max(-80, Math.min(20, y - y0)); g.setAttribute('transform', 'translate(0 ' + dy + ')'); },
        end: function () {
          g.removeAttribute('transform');
          if (dy <= -24) choose(j); else { ctx.note('אפשרות ' + (j + 1) + ' מתוך 3. גרור אותה למעלה, או לחץ על "בחר באפשרות המסומנת".'); }
        }
      });
    });
    ctx.button('אפשרות קודמת', function () { go(-1); }, { id: 'oP', ghost: true });
    ctx.button('אפשרות הבאה', function () { go(1); }, { id: 'oN', ghost: true, target: 'oN' });
    ctx.button('בחר באפשרות המסומנת', function () { choose(sel); }, { id: 'oC' });
    ctx.button('התחל מחדש', function () {
      if (done) return;
      st = 0; sel = 0; cur = '2x + 3x + 1 = 16'; paint(); ctx.caption(m(cur)); say(); ctx.sfx('click');
    }, { id: 'oR', ghost: true });
    ctx.caption(m(cur));
    paint();
    say();
  }

  function q(tA, tM, sub, tip, win, wrongSay, opts, hints, btn) {
    return { mode: 'quiz', tA: tA, tM: tM, sub: sub, tip: tip, btn: btn || 'המשך ←', win: win, wrongSay: wrongSay, opts: opts, hints: hints };
  }

  var steps = [
    {
      mode: 'intro', tA: 'קודם מכנסים, אחר כך פותרים',
      sub: 'מאחדים איברים דומים באגף, ורק אז פותרים את המשוואה.',
      tip: 'שלום, אני אליהו. במשוואה יש כמה איברים. נלמד לאחד את הדומים לפני שפותרים.',
      emoji: '🧮', eq: m('2x + 3x + 1 = 16'),
      note: 'כל סצנה עובדת בגרירה, בכפתורי המסך או במקלדת: Tab, חיצים, Enter או רווח.',
      cue: 'מוכנים להתחיל', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מאחדים שקי איקס',
      sub: 'צרף את שקי ה־' + m('x') + ' לערימה אחת. בחר כרטיס, ואז כפתור יעד, או גרור. במקלדת: Tab, חיצים ו־Enter.',
      tip: 'שני שקי איקס ועוד שלושה שקי איקס הם חמישה שקים. המספר החופשי לא מצטרף.',
      cue: 'מיין את שלושת הכרטיסים ולחץ מאוחד', cueDone: 'המשוואה ' + '5x + 1 = 16' + '. המשך ←', btn: 'המשך ←',
      aspect: [402, 250], alt: 'שלושה כרטיסים: שתי איקס, שלוש איקס ועוד אחד. ערימה לאיברי איקס ומגש למספרים חופשיים.',
      nudge: { target: 's1Bin0', text: 'בחר כרטיס ואז לחץ על כפתור היעד.' }, setup: bagsScene
    },
    q('פתור אחרי כינוס', 'x + 4x = 15', 'מה הפתרון של המשוואה?', 'ל־x ללא מספר יש מקדם 1.',
      'בדיוק. מכנסים ' + m('1x + 4x = 5x') + ' ואז מחלקים ב־' + m('5') + '.', 'כנס קודם את האיברים הדומים.',
      [
        { t: m('x = 3'), c: true, f: 'נכון: ' + m('1x + 4x = 5x') + ', ' + m('5x = 15') + ', ' + m('x = 3') + '. בדיקה: ' + m('3 + 12 = 15') + '.' },
        { t: m('x = 3.75'), f: 'חילקת ' + m('15') + ' ב־' + m('4') + ', כאילו אין ' + m('x') + ' ראשון. ל־' + m('x') + ' יש מקדם ' + m('1') + ', ולכן סכום המקדמים הוא ' + m('5') + '.' },
        { t: m('x = 11'), f: 'חיסרת ' + m('4') + ' מ־' + m('15') + ', אבל ' + m('4x') + ' אינו ' + m('4') + ' חופשי. מחלקים במקדם.' },
        { t: m('x = 75'), f: 'כפלת ' + m('15') + ' ב־' + m('5') + ' במקום לחלק. הפעולה ההפוכה לכפל היא חילוק.' }
      ],
      ['כמה איקסים יש בסך הכול באגף שמאל?', 'כתוב ' + m('1x + 4x') + '.', m('5x = 15') + '. מה הפעולה ההפוכה לכפל?']),
    {
      mode: 'scene', tA: 'איברים דומים או לא',
      sub: 'מיין שישה כרטיסים לשני מגשים. הסימן נשאר עם הכרטיס. בחר כרטיס, ואז כפתור מגש, או גרור. במקלדת: חיצים ו־Enter.',
      tip: 'איברי איקס במגש אחד, מספרים במגש אחר. ל־x ללא מספר יש מקדם 1.',
      cue: 'מיין את כל ששת הכרטיסים ולחץ על הכפתור', cueDone: 'המשוואה המפושטת מוכנה. המשך ←', btn: 'המשך ←',
      aspect: [402, 330], alt: 'שישה כרטיסי איברים: ארבע איקס, ועוד שלוש, ומינוס שתי איקס, ועוד חמש, איקס, ומינוס אחת. מגש לאיברי איקס ומגש למספרים.',
      nudge: { target: 's2Bin0', text: 'בחר כרטיס ואז לחץ על כפתור המגש.' }, setup: traysScene
    },
    q('כנס ופשט', '6x + 2 − 4x + 5', 'מהי הצורה המצומצמת?', 'כנס איקסים עם איקסים ומספרים עם מספרים, עם הסימנים.',
      'יפה. כינסת רק איברים דומים.', 'בדוק את הסימנים והאיברים הדומים.',
      [
        { t: m('2x + 7'), c: true, f: 'נכון: ' + m('6x − 4x = 2x') + ' ו־' + m('2 + 5 = 7') + '.' },
        { t: m('9x'), f: 'צירפת את כל המספרים למקדם: ' + m('6 − 4 + 2 + 5 = 9') + '. המספרים החופשיים אינם איברי ' + m('x') + '.' },
        { t: m('10x + 7'), f: 'חיברת ' + m('6x + 4x') + ' במקום לחסר ' + m('4x') + '.' },
        { t: m('2x + 3'), f: 'חיסרת ' + m('2 − 5') + ' במקום להוסיף ' + m('2 + 5') + '. שני המספרים חיוביים.' }
      ],
      ['מיין לאיברי איקס ולמספרים.', m('6x − 4x') + ' ו־' + m('2 + 5') + '.', 'המספר החופשי בתשובה הוא ' + m('7') + '.']),
    {
      mode: 'scene', tA: 'סדר הצעדים',
      sub: 'בכל שלב בחר את המשוואה השקולה הבאה. גרור כרטיס למעלה, או בחר בכפתורים. במקלדת: חיצים ו־Enter.',
      tip: 'קודם מכנסים, אחר כך מבצעים את אותה פעולה בשני האגפים, ובסוף בודקים בהצבה.',
      cue: 'בחר נכון בארבעת השלבים', cueDone: 'הפתרון נבדק. המשך ←', btn: 'המשך ←',
      aspect: [402, 282], alt: 'המשוואה שתים איקס ועוד שלוש איקס ועוד אחד שווה שש עשרה, ושלושה כרטיסי אפשרות לצעד הבא.',
      nudge: { target: 'oN', text: 'עבור בין האפשרויות ולחץ על בחר באפשרות המסומנת.' }, setup: orderScene
    },
    q('פתור לפי הסדר', '4x + 2x + 5 = 29', 'מה הפתרון?', 'כנס, הורד ' + '5' + ' משני האגפים, וחלק.',
      'מצוין. ' + m('6x + 5 = 29') + ', ' + m('6x = 24') + ', ' + m('x = 4') + '.', 'כנס קודם את שני איברי האיקס.',
      [
        { t: m('x = 4'), c: true, f: 'נכון: ' + m('6x + 5 = 29') + ', ' + m('6x = 24') + ', ' + m('x = 4') + '. בדיקה: ' + m('16 + 8 + 5 = 29') + '.' },
        { t: m('x = 6'), f: 'התעלמת מ־' + m('2x') + ' וחילקת ' + m('24') + ' ב־' + m('4') + '. בהצבה: ' + m('24 + 12 + 5 = 41') + ' ולא ' + m('29') + '.' },
        { t: m('x = 29 ÷ 11'), f: 'צירפת את ' + m('5') + ' למקדם: ' + m('4 + 2 + 5 = 11') + '. המספר ' + m('5') + ' אינו איבר איקס.' },
        { t: m('x = 144'), f: 'כפלת ' + m('24') + ' ב־' + m('6') + ' במקום לחלק.' }
      ],
      ['כמה איקסים יש ביחד?', m('6x + 5 = 29') + '. מה עושים עם ' + m('5') + '?', m('6x = 24') + '. מחלקים ב־' + m('6') + '.']),
    q('כינוס עם מינוס', '7x − 2x − 3 = 12', 'מה הפתרון?', 'המינוס נשאר עם האיבר שאחריו.',
      'נכון. ' + m('5x − 3 = 12') + ' ואז מוסיפים ' + m('3') + '.', 'בדוק את הסימנים.',
      [
        { t: m('x = 3'), c: true, f: 'נכון: ' + m('5x − 3 = 12') + ', ' + m('5x = 15') + ', ' + m('x = 3') + '. בדיקה: ' + m('21 − 6 − 3 = 12') + '.' },
        { t: m('x ≈ 1.67'), f: 'חיברת ' + m('7 + 2 = 9') + ' במקום לחסר. ' + m('9x = 15') + ' נותן ערך שגוי.' },
        { t: m('x = 1.8'), f: 'חיסרת ' + m('3') + ' במקום להוסיף: ' + m('5x = 9') + '. כדי לבטל ' + m('− 3') + ' מוסיפים ' + m('3') + '.' },
        { t: m('x = 15'), f: 'עצרת ב־' + m('5x = 15') + ' ולא חילקת ב־' + m('5') + '.' }
      ],
      ['חשב ' + m('7x − 2x') + ' קודם.', m('5x − 3 = 12') + '. מוסיפים ' + m('3') + ' לשני האגפים.', m('5x = 15') + '. עוד צעד אחד.']),
    {
      mode: 'scene', tA: 'כשה־x נעלם',
      sub: 'כנס כל משוואה וסווג אותה. בחר כרטיס, ואז כפתור סיווג, או גרור. במקלדת: חיצים ו־Enter.',
      tip: 'אם ה־x מתבטל, בדוק אם נשארה אמירה נכונה או שקרית.',
      cue: 'סווג את שלוש המשוואות', cueDone: 'כל הסיווגים נכונים. המשך ←', btn: 'המשך ←',
      aspect: [402, 312], alt: 'שלוש משוואות שיש לסווג: אין פתרון, פתרון אחד או אינסוף פתרונות.',
      nudge: { target: 's4Bin0', text: 'בחר כרטיס ולחץ על הסיווג.' }, setup: vanishScene
    },
    q('מתי ה־x נעלם', '3x + 2x − 5x + 4 = 9', 'כמה פתרונות יש למשוואה?', 'כנס, ואז בדוק את האמירה שנשארה.',
      'נכון. ' + m('4 = 9') + ' שקר לכל ' + m('x') + '.', 'הצב ערך ובדוק, או כנס את האיקסים.',
      [
        { t: 'אין פתרון', c: true, f: m('3x + 2x − 5x = 0') + ', נשאר ' + m('4 = 9') + ', שקר לכל ' + m('x') + '.' },
        { t: m('x = 5'), f: 'חיסרת ' + m('4') + ' מ־' + m('9') + '. בהצבה: ' + m('15 + 10 − 25 + 4 = 4') + ' ולא ' + m('9') + '.' },
        { t: 'אינסוף פתרונות', f: 'אינסוף פתרונות מתקבל כשנשארת אמירה נכונה כמו ' + m('4 = 4') + '. כאן נשארה ' + m('4 = 9') + '.' },
        { t: m('x = 0'), f: 'בהצבה: ' + m('0 + 0 − 0 + 4 = 4') + ' ולא ' + m('9') + '. כשה־' + m('x') + ' מתבטל, אין ערך מיוחד.' }
      ],
      ['כנס: ' + m('3x + 2x − 5x') + '.', 'מה נשאר אחרי שה־' + m('x') + ' נעלם?', 'האם ' + m('4 = 9') + ' נכון?']),
    {
      mode: 'finish', tA: 'סיימת: מפשטים ואז פותרים',
      sub: 'מכנסים איברים דומים, פותרים בפעולות הפוכות על שני האגפים, ובודקים בהצבה.',
      tip: 'כל הכבוד. עכשיו אתה יודע גם מה קורה כשה־x נעלם.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻', finalLead: 'הכלל שגילית:',
      formula: m('2x + 3x + 1 = 16') + ' ← ' + m('5x + 1 = 16') + ' ← ' + m('5x = 15') + ' ← ' + m('x = 3') + '. בדיקה: ' + m('6 + 9 + 1 = 16')
    }
  ];

  window.NoamGame.boot({
    slug: 'simplify-then-solve-grade7', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'מקדם 1 וכינוס', math: '1x + 4x = 5x' },
      { step: 4, name: 'כינוס איברים דומים', math: '2x + 7' },
      { step: 6, name: 'כינוס ואז פתרון', math: '6x = 24' },
      { step: 7, name: 'כינוס עם סימן מינוס', math: '5x − 3 = 12' },
      { step: 9, name: 'כשהנעלם מתבטל', math: '4 = 9' }
    ]
  });
}());
