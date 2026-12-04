/** ציידי ההכללה: בדיקה בדוגמאות, השערה, דוגמה נגדית והוכחה באותיות. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;

  function b(t) { return '<bdi class="math" dir="ltr" style="font-family:Secular One,sans-serif">' + t + '</bdi>'; }
  function svgMath(x, y, text, size, color, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 22) + '" fill="' + (color || PAL.ink) + '">' + text + '</text>';
  }
  function svgHeb(x, y, text, size, color) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-size="'
      + (size || 16) + '" fill="' + (color || PAL.ink) + '">' + text + '</text>';
  }
  var BTN = 'min-width:44px;min-height:44px;';

  /** בורר n: כפתורי פלוס ומינוס ומחוון (גרירה וחיצים). */
  function chooserHtml(max, start) {
    return '<div class="stepper" dir="ltr"><div class="unit">'
      + '<button type="button" data-less style="' + BTN + '" aria-label="הקטן את n">−</button>'
      + '<span class="var math" dir="ltr">n = <span data-val>' + start + '</span></span>'
      + '<button type="button" data-more style="' + BTN + '" aria-label="הגדל את n">+</button></div></div>'
      + '<input type="range" data-range min="1" max="' + max + '" value="' + start
      + '" aria-label="בחר את n בגרירה או בחיצי המקלדת" style="width:100%;min-height:44px;margin-top:6px">';
  }
  function bindChooser(box, max, onChange) {
    var range = box.querySelector('[data-range]');
    var val = box.querySelector('[data-val]');
    var less = box.querySelector('[data-less]');
    var more = box.querySelector('[data-more]');
    function get() { return Number(range.value); }
    function sync() {
      val.textContent = String(get());
      less.disabled = get() <= 1;
      more.disabled = get() >= max;
      onChange(get());
    }
    range.addEventListener('input', sync);
    less.addEventListener('click', function () { range.value = String(Math.max(1, get() - 1)); sync(); });
    more.addEventListener('click', function () { range.value = String(Math.min(max, get() + 1)); sync(); });
    sync();
    return { get: get };
  }

  /* ---------- סצנה 1: טבלת דוגמאות והשערה ---------- */
  function tableScene(ctx) {
    var rows = [1, 2, 4];
    var chosen = false;
    ctx.draw('');
    var box = ctx.extra(chooserHtml(30, 5)
      + '<table dir="ltr" aria-label="טבלת הדוגמאות" style="width:100%;border-collapse:collapse;text-align:center;margin-top:8px;font-size:15px">'
      + '<thead><tr><th>n</th><th>' + b('n, n + 1, n + 2') + '</th><th>' + b('Σ') + '</th><th>' + b('3 · k') + '</th></tr></thead>'
      + '<tbody data-rows></tbody></table>');
    function drawTriple(n) {
      var s = '';
      var vals = [n, n + 1, n + 2];
      for (var i = 0; i < 3; i++) {
        s += '<rect x="' + (18 + i * 92) + '" y="12" width="78" height="46" rx="10" fill="#fff" stroke="' + PAL.main + '" stroke-width="2"/>'
          + svgMath(57 + i * 92, 43, String(vals[i]), 24);
      }
      s += '<rect x="294" y="12" width="90" height="46" rx="10" fill="' + PAL.warmSoft + '" stroke="' + PAL.warm + '" stroke-width="2"/>'
        + svgMath(339, 43, String(3 * n + 3), 24, PAL.dark);
      ctx.draw(s);
    }
    function renderRows() {
      box.querySelector('[data-rows]').innerHTML = rows.map(function (n) {
        var total = 3 * n + 3;
        return '<tr><td style="padding:6px">' + b(String(n)) + '</td><td>' + b(n + ' + ' + (n + 1) + ' + ' + (n + 2)) + '</td><td>'
          + b(String(total)) + '</td><td>' + b('3 · ' + (n + 1)) + '</td></tr>';
      }).join('');
    }
    var chooser = bindChooser(box, 30, drawTriple);
    renderRows();
    function big() { return rows.some(function (n) { return n >= 10; }); }
    ctx.button('הוסף שורה לטבלה', function () {
      var n = chooser.get();
      if (rows.indexOf(n) >= 0) { ctx.note('השורה ' + m('n = ' + n) + ' כבר בטבלה. בחר n אחר.'); ctx.sfx('error'); return; }
      rows.push(n);
      renderRows();
      ctx.sfx('click');
      ctx.set({ rows: rows.length });
      ctx.note(big() ? 'יש כבר שורה עם n גדול. עכשיו בחר השערה.' : 'נוספה שורה. הוסף גם שורה עם ' + m('n ≥ 10') + ', כדי לא לבדוק רק מספרים קטנים.');
    }, { id: 'addRow', target: 'addRow' });
    function hypo(label, id, fn) { ctx.button(label, function () { if (!big()) { ctx.note('קודם הוסף שורה עם ' + m('n ≥ 10') + '. מספרים קטנים בלבד עלולים להטעות.'); ctx.sfx('error'); return; } fn(); }, { id: id, ghost: true }); }
    hypo('השערה: זה מתחלק בהרבה דברים', 'hypVague', function () {
      ctx.sfx('error');
      ctx.note('השערה צריכה להיות מדויקת. מה בדיוק מתחלק, ובמה? אמור איזה מספר מחלק את הסכום.');
    });
    hypo('השערה: הסכום תמיד זוגי', 'hypEven', function () {
      ctx.sfx('error');
      ctx.note('בשורה ' + m('n = 2') + ' הסכום הוא ' + m('2 + 3 + 4 = 9') + ', שהוא אי־זוגי. דוגמה אחת מפריכה את ההשערה הזאת.');
    });
    hypo('השערה: הסכום מתחלק ב־3', 'hypThree', function () {
      if (chosen) return;
      chosen = true;
      ctx.caption(m('n + (n + 1) + (n + 2) = 3 · k ?'));
      ctx.note('השערה מדויקת: בכל השורות הסכום הוא ' + m('3') + ' כפול מספר שלם. אבל דוגמאות מרמזות ואינן מוכיחות. בהמשך נבדוק איך מפריכים ואיך מוכיחים.', 'good');
      ctx.sfx('correct');
      ctx.burst(12);
      ctx.solved();
    });
    ctx.note('הוסף שורות בכפתורים, במחוון או בחיצי המקלדת. אחר כך בחר השערה.');
  }

  /* ---------- סצנה 2: דוגמה נגדית ---------- */
  function counterScene(ctx) {
    var found = false, tested = [];
    var box = ctx.extra(chooserHtml(30, 3)
      + '<table dir="ltr" aria-label="טבלת הבדיקות" style="width:100%;border-collapse:collapse;text-align:center;margin-top:8px;font-size:15px">'
      + '<thead><tr><th>n</th><th>' + b('n + … + (n + 3)') + '</th><th>' + b('Σ') + '</th><th>' + b('Σ mod 4') + '</th></tr></thead>'
      + '<tbody data-rows></tbody></table>');
    function drawFour(n) {
      var s = '';
      for (var i = 0; i < 4; i++) {
        s += '<rect x="' + (12 + i * 70) + '" y="10" width="62" height="42" rx="10" fill="#fff" stroke="' + PAL.main + '" stroke-width="2"/>'
          + svgMath(43 + i * 70, 38, String(n + i), 22);
      }
      s += '<rect x="296" y="10" width="94" height="42" rx="10" fill="' + PAL.warmSoft + '" stroke="' + PAL.warm + '" stroke-width="2"/>'
        + svgMath(343, 38, String(4 * n + 6), 22, PAL.dark);
      ctx.draw(s);
    }
    var chooser = bindChooser(box, 30, drawFour);
    ctx.button('בדוק את n הזה', function () {
      var n = chooser.get();
      var total = 4 * n + 6;
      if (tested.indexOf(n) < 0) tested.push(n);
      box.querySelector('[data-rows]').innerHTML = tested.map(function (k) {
        var t = 4 * k + 6;
        return '<tr style="background:' + PAL.warmSoft + '"><td style="padding:6px">' + b(String(k)) + '</td><td>'
          + b(k + ' + ' + (k + 1) + ' + ' + (k + 2) + ' + ' + (k + 3)) + '</td><td>' + b(String(t)) + '</td><td>' + b(String(t % 4)) + '</td></tr>';
      }).join('');
      ctx.sfx('click');
      if (total % 4 !== 0) {
        found = true;
        ctx.caption(m(n + ' + ' + (n + 1) + ' + ' + (n + 2) + ' + ' + (n + 3) + ' = ' + total));
        ctx.note('מצאת דוגמה נגדית: הסכום ' + m(String(total)) + ' אינו מתחלק ב־' + m('4') + ' (שארית ' + m(String(total % 4)) + '). דוגמה נגדית אחת מפריכה את הטענה. (הטענה לא רק נכשלת פה: ' + m('4n + 6') + ' תמיד נותן שארית ' + m('2') + '.)', 'good');
        ctx.set({ counter: n });
        ctx.sfx('correct');
        ctx.burst(12);
        ctx.solved();
      } else if (!found) {
        ctx.note('הסכום מתחלק ב־' + m('4') + ', אז בדיקה זו לא מפריכה.');
      }
    }, { id: 'testN', target: 'testN' });
    ctx.note('הטענה: "סכום ארבעה מספרים עוקבים מתחלק ב־4". בחר n בכפתורים, במחוון או בחיצים, ונסה להפריך.');
  }

  /* ---------- סצנה 3: הוכחה באותיות ---------- */
  function proofScene(ctx) {
    var cards = [
      { a: 'כותבים באותיות', f: 'n + (n + 1) + (n + 2)' },
      { a: 'מצמצמים', f: '3n + 3' },
      { a: 'מוציאים גורם 3', f: '3(n + 1)' }
    ];
    var order = [1, 2, 0], selected = -1, lastY = 0, grab = 0, done = false;
    function slotY(s) { return 14 + s * 74; }
    var svgParts = '';
    cards.forEach(function (card, id) {
      svgParts += '<g id="pc' + id + '" tabindex="0" role="button" aria-pressed="false" aria-label="כרטיס שלב: ' + card.a + ' ' + m(card.f) + '" style="cursor:grab">'
        + '<rect id="pcr' + id + '" width="334" height="62" rx="12" fill="#fff" stroke="' + PAL.main + '" stroke-width="2"/>'
        + svgHeb(167, 24, card.a, 15) + svgMath(167, 50, card.f, 20) + '</g>';
    });
    for (var s0 = 0; s0 < 3; s0++) svgParts += svgMath(22, slotY(s0) + 38, String(s0 + 1), 22, PAL.dark);
    ctx.draw(svgParts);
    function render(skip) {
      cards.forEach(function (card, id) {
        if (id === skip) return;
        ctx.el('pc' + id).setAttribute('transform', 'translate(50 ' + slotY(order.indexOf(id)) + ')');
      });
    }
    function mark() {
      cards.forEach(function (card, id) {
        ctx.el('pcr' + id).setAttribute('stroke', id === selected ? PAL.dark : PAL.main);
        ctx.el('pcr' + id).setAttribute('stroke-width', id === selected ? '5' : '2');
        ctx.el('pc' + id).setAttribute('aria-pressed', String(id === selected));
      });
    }
    function select(id) { selected = id; mark(); ctx.note('בחרת את הכרטיס "' + cards[id].a + '". הזז אותו בכפתורים, בחיצים או בגרירה.'); }
    function move(id, d) {
      var s = order.indexOf(id), t = s + d;
      if (t < 0 || t > 2) { ctx.note('הכרטיס כבר בקצה.'); return; }
      order[s] = order[t]; order[t] = id;
      render(-1);
      ctx.sfx('tick');
      ctx.note('הכרטיס "' + cards[id].a + '" במקום ' + m(String(t + 1)) + '.');
    }
    cards.forEach(function (card, id) {
      var g = ctx.el('pc' + id);
      g.addEventListener('click', function () { select(id); });
      g.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(id); }
        else if (ev.key === 'ArrowUp') { ev.preventDefault(); selected = id; mark(); move(id, -1); }
        else if (ev.key === 'ArrowDown') { ev.preventDefault(); selected = id; mark(); move(id, 1); }
      });
      ctx.drag(g, {
        start: function (x, y) { select(id); grab = y - slotY(order.indexOf(id)); lastY = y - grab; },
        move: function (x, y) {
          lastY = Math.max(slotY(0) - 10, Math.min(slotY(2) + 10, y - grab));
          g.setAttribute('transform', 'translate(50 ' + lastY + ')');
        },
        end: function () {
          var slot = Math.max(0, Math.min(2, Math.round((lastY - 14) / 74)));
          order.splice(order.indexOf(id), 1);
          order.splice(slot, 0, id);
          render(-1);
        }
      });
    });
    render(-1);
    ctx.button('הזז למעלה', function () { if (selected < 0) { ctx.note('קודם בחר כרטיס.'); return; } move(selected, -1); }, { id: 'cardUp', target: 'cardUp' });
    ctx.button('הזז למטה', function () { if (selected < 0) { ctx.note('קודם בחר כרטיס.'); return; } move(selected, 1); }, { id: 'cardDown' });
    ctx.button('בדוק את הסדר', function () {
      if (done) return;
      if (order[0] === 0 && order[1] === 1 && order[2] === 2) {
        done = true;
        ctx.caption(m('n + (n + 1) + (n + 2) = 3n + 3 = 3(n + 1)'));
        ctx.note('הוכחה מלאה: לכל שלם ' + m('n') + ' הסכום הוא ' + m('3') + ' כפול ' + m('n + 1') + ', ולכן מתחלק ב־' + m('3') + '. זה כבר לא דוגמה אלא כל המקרים.', 'good');
        ctx.sfx('correct');
        ctx.burst(12);
        ctx.solved();
      } else if (order[0] !== 0) {
        ctx.sfx('error');
        ctx.note('פותחים בכתיבת המקרה הכללי באותיות. אי אפשר לצמצם ביטוי שעוד לא כתבנו.');
      } else {
        ctx.sfx('error');
        ctx.note('קודם מצמצמים ל־' + m('3n + 3') + ', ורק אחר כך אפשר להוציא גורם ' + m('3') + '.');
      }
    }, { id: 'checkOrder', target: 'checkOrder' });
    ctx.button('מה אם כותבים n, n + 2, n + 4?', function () {
      ctx.sfx('error');
      ctx.note('זו טעות: ' + m('n, n + 2, n + 4') + ' אינם עוקבים. עבור ' + m('n = 3') + ' מקבלים ' + m('3, 5, 7') + ', והמרחק ביניהם ' + m('2') + '. עוקבים הם ' + m('3, 4, 5') + ', כלומר ' + m('n, n + 1, n + 2') + '.');
    }, { id: 'badCons', ghost: true });
    ctx.note('סדר שלושה כרטיסים: בחר כרטיס (Tab ו־Enter), והזז אותו בכפתורים, בחיצי למעלה ולמטה או בגרירה.');
  }

  /* ---------- סצנה 4: ספירה שיטתית ---------- */
  function countScene(ctx) {
    var pairs = [[1, 12], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
    var marked = [false, false, false, false, false, false];
    var explained = false, announced = false;
    var html = '<div dir="ltr" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">';
    pairs.forEach(function (p, i) {
      html += '<button type="button" data-pair="' + i + '" aria-pressed="false" style="' + BTN + 'font-family:Secular One,sans-serif;font-size:16px">' + p[0] + ' + ' + p[1] + '</button>';
    });
    var box = ctx.extra(html + '</div>');
    function draw() {
      var s = '';
      pairs.forEach(function (p, i) {
        var x = 8 + (i % 3) * 130, y = 8 + Math.floor(i / 3) * 92;
        if (marked[i]) {
          s += '<rect x="' + (x + 4) + '" y="' + (y + 6) + '" width="' + (p[1] * 8) + '" height="' + (p[0] * 8) + '" rx="3" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="2"/>'
            + svgMath(x + 60, y + 82, p[0] + '×' + p[1], 14, PAL.dark);
        } else {
          s += '<rect x="' + (x + 4) + '" y="' + (y + 6) + '" width="100" height="64" rx="8" fill="none" stroke="' + PAL.line + '" stroke-dasharray="5 4"/>';
        }
      });
      ctx.draw(s);
    }
    function check() {
      var count = marked.filter(function (v) { return v; }).length;
      ctx.set({ marked: count });
      if (count === 6 && !announced) {
        announced = true;
        ctx.caption(m('a + b = 13'));
        ctx.note('כל ששת הזוגות סומנו. עכשיו ענה: האם ' + m('7 + 6') + ' הוא מלבן חדש?', 'good');
      }
      if (count === 6 && explained) {
        ctx.note('ספרת שיטתית: ' + m('6') + ' מלבנים. ' + m('7 + 6') + ' הוא אותו מלבן כמו ' + m('6 + 7') + ' בסיבוב.', 'good');
        ctx.sfx('correct');
        ctx.burst(12);
        ctx.solved();
      }
    }
    box.querySelectorAll('[data-pair]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var i = Number(btn.getAttribute('data-pair'));
        marked[i] = !marked[i];
        btn.setAttribute('aria-pressed', String(marked[i]));
        btn.style.background = marked[i] ? PAL.goodSoft : '';
        btn.style.borderColor = marked[i] ? PAL.good : '';
        ctx.sfx('click');
        draw();
        if (!announced) ctx.note('סומנו ' + m(String(marked.filter(function (v) { return v; }).length)) + ' מתוך ' + m('6') + ' זוגות. סכום שתי צלעות סמוכות הוא ' + m('13') + '.');
        check();
      });
    });
    ctx.button('7 + 6 הוא מלבן חדש', function () {
      ctx.sfx('error');
      ctx.note('לא: מלבן ' + m('7 × 6') + ' הוא מלבן ' + m('6 × 7') + ' אחרי סיבוב. אם סופרים את שניהם, מקבלים ' + m('12') + ' ולא ' + m('6') + '.');
    }, { id: 'newRect', ghost: true });
    ctx.button('7 + 6 הוא אותו מלבן כמו 6 + 7', function () {
      explained = true;
      ctx.sfx('click');
      ctx.note('נכון: מחליפים בין האורך לרוחב, והמלבן נשאר אותו מלבן.', 'good');
      check();
    }, { id: 'sameRect', target: 'sameRect' });
    draw();
    ctx.note('סמן כל זוג צלעות סמוכות שסכומן 13 (בלחיצה, ב־Tab ו־Enter). אחר כך ענה על שאלת ההסבר.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'ציידי ההכללה',
      sub: 'בודקים, מנסחים השערה, מפריכים או מוכיחים. אפשר בכפתורים, במחוון או במקלדת.',
      tip: 'היום נחקור כמו מתמטיקאים: נבדוק, ננסח, נפריך או נוכיח.',
      emoji: '🔎', eq: m('n + (n + 1) + (n + 2) = 3(n + 1)'),
      note: 'דוגמאות מרמזות, אבל אינן מוכיחות. דוגמה נגדית אחת מפריכה. אותיות מייצגות את כל המקרים.',
      cue: 'מתחילים לחקור', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'טבלת דוגמאות',
      sub: 'בדוק שלישיות עוקבות: בחר n בכפתורים, במחוון או בחיצים, והוסף שורות.',
      tip: 'הוסף שורות, כולל n גדול, ואחר כך בחר השערה מדויקת.',
      cue: 'הוסף שורה עם n גדול ובחר השערה', cueDone: 'השערה נוסחה. המשך ←', btn: 'המשך ←',
      aspect: [402, 70], alt: 'שלושה מספרים עוקבים n, n ועוד אחד, n ועוד שניים, וסכומם.',
      nudge: { target: 'addRow', text: 'בחר n והוסף שורה לטבלה.' }, setup: tableScene
    },
    {
      mode: 'quiz', tA: 'סכום שלושה עוקבים',
      sub: 'איזה ביטוי מציג את ' + m('n + (n + 1) + (n + 2)') + ' בצורה מצומצמת?',
      tip: 'חבר את האותיות n ואת המספרים בנפרד.', btn: 'המשך ←',
      win: 'נכון. שלוש פעמים n, ועוד ' + m('0 + 1 + 2 = 3') + '.', wrongSay: 'הצב n = 2 ובדוק מול הסכום 2 + 3 + 4.',
      opts: [
        { t: '3(n + 1)', c: true, f: 'נכון: ' + m('3n + 3 = 3(n + 1)') + '. בהצבה ' + m('n = 2') + ' מקבלים ' + m('9') + ', כמו ' + m('2 + 3 + 4') + '.' },
        { t: '3n + 1', f: 'בהצבה ' + m('n = 2') + ' מקבלים ' + m('7') + ', אבל ' + m('2 + 3 + 4 = 9') + '. הקבועים ' + m('0 + 1 + 2') + ' נותנים ' + m('3') + ', לא ' + m('1') + '.' },
        { t: '3n + 2', f: 'בהצבה ' + m('n = 2') + ' מקבלים ' + m('8') + ', אבל הסכום ' + m('9') + '. שכחת שהקבועים ' + m('1') + ' ו־' + m('2') + ' מצטרפים שניהם: ' + m('1 + 2 = 3') + '.' },
        { t: 'n(n + 1)(n + 2)', f: 'כפלת במקום לחבר. בהצבה ' + m('n = 2') + ' מקבלים ' + m('2 · 3 · 4 = 24') + ', והסכום הוא ' + m('9') + '.' }
      ],
      hints: ['חבר בנפרד את שלוש ה־n ואת הקבועים.', 'הקבועים הם ' + m('0') + ', ' + m('1') + ', ' + m('2') + '. מה הסכום שלהם?', 'מקבלים ' + m('3n + 3') + '. איזה גורם משותף יש?']
    },
    {
      mode: 'scene', tA: 'דוגמה נגדית',
      sub: 'הטענה: סכום ארבעה עוקבים מתחלק ב־4. נסה להפריך בכפתורים, במחוון או במקלדת.',
      tip: 'בחר n ובדוק. אם הסכום אינו מתחלק ב־4, מצאת דוגמה נגדית.',
      cue: 'מצא דוגמה נגדית', cueDone: 'דוגמה נגדית אחת מפריכה. המשך ←', btn: 'המשך ←',
      aspect: [402, 62], alt: 'ארבעה מספרים עוקבים וסכומם.',
      nudge: { target: 'testN', text: 'בחר n ולחץ על בדוק.' }, setup: counterScene
    },
    {
      mode: 'quiz', tA: 'הפרכה',
      sub: 'הטענה: "סכום ארבעה עוקבים מתחלק ב־4". מה נכון?',
      tip: 'דוגמה אחת שמפריכה מספיקה. דוגמה שמסכימה אינה מוכיחה.', btn: 'המשך ←',
      win: 'בדיוק. דוגמה נגדית אחת מפריכה טענה כללית.', wrongSay: 'בדוק את הסכום 1 + 2 + 3 + 4.',
      opts: [
        { t: 'הטענה שגויה: ' + m('1 + 2 + 3 + 4 = 10') + ' אינו מתחלק ב־4', c: true, f: 'נכון: ' + m('10 = 2 · 4 + 2') + ', שארית ' + m('2') + '. זו דוגמה נגדית.' },
        { t: m('2 + 3 + 4 + 5 = 14') + ', לכן הטענה נכונה', f: m('14') + ' גם אינו מתחלק ב־' + m('4') + ' (שארית ' + m('2') + '). וגם: דוגמאות לא מוכיחות טענה כללית.' },
        { t: 'אי אפשר להפריך בלי הוכחה כללית', f: 'כדי להפריך מספיקה דוגמה אחת, כמו ' + m('1 + 2 + 3 + 4 = 10') + '. הוכחה כללית נדרשת רק כדי לאשר.' },
        { t: m('10') + ' מתחלק ב־' + m('2') + ', לכן הטענה נכונה', f: 'הטענה היא על חלוקה ב־' + m('4') + ', לא ב־' + m('2') + '. ' + m('10') + ' אינו מתחלק ב־' + m('4') + '.' }
      ],
      hints: ['נסה את n קטן, למשל 1.', 'חשב ' + m('1 + 2 + 3 + 4') + '.', 'האם התוצאה מתחלקת ב־' + m('4') + ' ללא שארית?']
    },
    {
      mode: 'scene', tA: 'הוכחה באותיות',
      sub: 'סדר את שלבי ההוכחה בכפתורים, בחיצי המקלדת או בגרירה.',
      tip: 'כתיבה באותיות, אחר כך צמצום, ואחר כך הוצאת גורם.',
      cue: 'סדר את שלושת השלבים', cueDone: 'ההוכחה מסודרת. המשך ←', btn: 'המשך ←',
      aspect: [402, 238], alt: 'שלושה כרטיסי שלבים: כתיבה באותיות, צמצום, הוצאת גורם 3.',
      nudge: { target: 'cardUp', text: 'בחר כרטיס והזז אותו.' }, setup: proofScene
    },
    {
      mode: 'quiz', tA: 'מכפלה של עוקבים',
      sub: 'מה נכון לגבי ' + m('n(n + 1)') + ' לכל שלם n?',
      tip: 'בין שני מספרים עוקבים אחד תמיד זוגי.', btn: 'המשך ←',
      win: 'נכון. אחד משני עוקבים זוגי, ולכן המכפלה זוגית.', wrongSay: 'נסה כמה ערכי n והסבר למה זה קורה.',
      opts: [
        { t: 'תמיד זוגית', c: true, f: 'נכון: אחד משני עוקבים זוגי, ולכן המכפלה זוגית: ' + m('1 · 2 = 2') + ', ' + m('3 · 4 = 12') + '.' },
        { t: 'תמיד אי־זוגית', f: 'בדיקה אחת מפריכה: ' + m('n = 1') + ' נותן ' + m('1 · 2 = 2') + ', שהוא זוגי.' },
        { t: 'זוגית רק כש־' + m('n') + ' זוגי', f: 'כש־' + m('n = 3') + ' מקבלים ' + m('3 · 4 = 12') + ', והמכפלה זוגית גם ש־' + m('n') + ' אי־זוגי.' },
        { t: 'זוגית רק לפעמים', f: 'בכל זוג עוקבים אחד זוגי. ' + m('n = 1, 2, 3, 4') + ' נותנים ' + m('2, 6, 12, 20') + ': כולם זוגיים, ויש הסבר כללי.' }
      ],
      hints: ['בדוק את n = 1, 2, 3, 4.', 'מי מבין n ו־' + m('n + 1') + ' זוגי?', 'מספר זוגי כפול כל שלם נשאר זוגי.']
    },
    {
      mode: 'scene', tA: 'ספירה שיטתית',
      sub: 'כמה מלבנים עם צלעות שלמות בהיקף 26? סמן זוגות בכפתורים או במקלדת.',
      tip: 'סכום שתי צלעות סמוכות הוא 13. סמן כל זוג פעם אחת.',
      cue: 'סמן את כל ששת הזוגות והסבר', cueDone: 'ספרת שיטתית. המשך ←', btn: 'המשך ←',
      aspect: [402, 190], alt: 'ששה מלבנים עם צלעות שלמות שסכום הצלעות הסמוכות שלהם הוא שלוש עשרה.',
      nudge: { target: 'sameRect', text: 'סמן זוגות, ואז הסבר על שבע ועוד שש.' }, setup: countScene
    },
    {
      mode: 'quiz', tA: 'היקף 26',
      sub: 'כמה מלבנים שונים עם צלעות שלמות בהיקף 26 ס״מ?',
      tip: 'סכום הצלעות הסמוכות 13. מלבן וסיבובו נחשבים אחד.', btn: 'לסיכום ←',
      win: 'נכון. שישה זוגות, מ־' + m('1 + 12') + ' עד ' + m('6 + 7') + '.', wrongSay: 'פרט את הזוגות לפי הצלע הקטנה.',
      opts: [
        { t: '6', c: true, f: 'נכון: ' + m('1 + 12, 2 + 11, 3 + 10, 4 + 9, 5 + 8, 6 + 7') + '. שישה מלבנים.' },
        { t: '12', f: 'ספרת כל סדר כמלבן שונה. ' + m('6 × 7') + ' ו־' + m('7 × 6') + ' הם אותו מלבן.' },
        { t: '13', f: 'ספרת ערכי צלע ' + m('1') + ' עד ' + m('13') + '. אבל כל מלבן הוא זוג צלעות, ו־' + m('13') + ' דורש צלע ' + m('0') + '.' },
        { t: '7', f: 'הוספת ריבוע ' + m('6.5 × 6.5') + ', אבל הצלע ' + m('6.5') + ' אינה שלמה. ' + m('13') + ' אי־זוגי, אז אין ריבוע שלם.' }
      ],
      hints: ['סכום שתי צלעות סמוכות הוא חצי מההיקף.', 'רשום ' + m('1 + 12') + ', ' + m('2 + 11') + ' וכך הלאה.', 'עצור כשהצלע הקטנה מגיעה ל־' + m('6') + '.']
    },
    {
      mode: 'finish', tA: 'סיימת את חקר ההכללה',
      sub: 'בדקת, ניסחת השערה, הפרכת והוכחת.',
      tip: 'כל הכבוד. בכל שלב בחרת: לבדוק, להפריך או להוכיח.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻', finalLead: 'מה שגילית:',
      formula: 'דוגמה נגדית מפריכה, אותיות מוכיחות: ' + m('n + (n + 1) + (n + 2) = 3(n + 1)')
    }
  ];

  var CLAIMS = [
    { text: 'סכום שלושה זוגיים עוקבים מתחלק ב־6', act: 'prove', why: m('2n + (2n + 2) + (2n + 4) = 6n + 6 = 6(n + 1)') + '. נכון לכל n, ולכן מוכיחים.' },
    { text: m('n² + n + 41') + ' ראשוני לכל n', act: 'refute', why: 'ב־' + m('n = 40') + ': ' + m('1600 + 40 + 41 = 1681 = 41 · 41') + '. דוגמה נגדית.' },
    { text: 'סכום חמישה עוקבים מתחלק ב־5', act: 'prove', why: m('n + (n + 1) + (n + 2) + (n + 3) + (n + 4) = 5n + 10 = 5(n + 2)') + '. נכון לכל n.' },
    { text: 'סכום שני עוקבים מתחלק ב־2', act: 'refute', why: m('1 + 2 = 3') + ' אינו מתחלק ב־' + m('2') + '. דוגמה נגדית (הסכום ' + m('2n + 1') + ' אי־זוגי תמיד).' }
  ];

  window.NoamGame.boot({
    slug: 'investigation-generalization-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'הצגת סכום עוקבים באותיות', math: '3(n + 1)' },
      { step: 4, name: 'דוגמה נגדית מפריכה', math: '10 = 2·4 + 2' },
      { step: 6, name: 'נימוק כללי למכפלה', math: 'n(n + 1)' },
      { step: 8, name: 'ספירה שיטתית', math: '2(a + b) = 26' }
    ],
    bonus: {
      label: 'להפריך או להוכיח?', closeLabel: 'סגור את התרגול', hint: 'בחר אם להפריך בדוגמה נגדית או להוכיח באותיות.',
      setup: function (box, ctx) {
        var cur = 0;
        box.innerHTML = '<div class="bTitle">להפריך או להוכיח?</div><div class="bSub">לכל טענה בחר דרך. תרגול חלקי בלבד, לא כיסוי מלא של הנושא.</div>'
          + '<div class="bChip" data-claim style="max-width:100%;padding:8px 10px"></div>'
          + '<button type="button" class="bDice" data-refute style="min-height:44px">להפריך</button>'
          + '<button type="button" class="bDice" data-prove style="min-height:44px">להוכיח</button>'
          + '<div class="bOk" data-bonus-note hidden></div>'
          + '<button type="button" class="bDice" data-next style="min-height:44px">טענה הבאה ↻</button>';
        function show() {
          var el = box.querySelector('[data-claim]');
          el.replaceChildren();
          el.insertAdjacentHTML('beforeend', CLAIMS[cur].text.replace(/\u2066([^\u2069]*)\u2069/g, '<bdi class="math" dir="ltr">$1</bdi>'));
          box.querySelector('[data-bonus-note]').hidden = true;
        }
        function answer(act) {
          var note = box.querySelector('[data-bonus-note]');
          note.hidden = false;
          note.replaceChildren();
          var ok = CLAIMS[cur].act === act;
          var msg = (ok ? 'נכון. ' : 'לא כאן. ') + CLAIMS[cur].why;
          note.insertAdjacentHTML('beforeend', msg.replace(/\u2066([^\u2069]*)\u2069/g, '<bdi class="math" dir="ltr">$1</bdi>'));
          note.style.color = ok ? PAL.good : PAL.ink;
          ctx.sfx(ok ? 'correct' : 'error');
        }
        box.querySelector('[data-refute]').addEventListener('click', function () { answer('refute'); });
        box.querySelector('[data-prove]').addEventListener('click', function () { answer('prove'); });
        box.querySelector('[data-next]').addEventListener('click', function () { cur = (cur + 1) % CLAIMS.length; show(); ctx.sfx('click'); });
        show();
      }
    }
  });
}());
