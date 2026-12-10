/** מערכות — מידול: שני תנאים בסיפור הופכים לשתי משוואות בשני נעלמים, פותרים בהצבה ובודקים בהקשר. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var GOOD = '#1d7a46', BAD = '#a32632', MUTED = '#596579';

  function svgMath(x, y, text, size, color) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr"'
      + ' font-family="Secular One, sans-serif" font-size="' + (size || 19) + '" font-weight="700" fill="'
      + (color || PAL.ink) + '">' + text + '</text>';
  }
  function svgHeb(x, y, text, size, color) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl"'
      + ' font-family="Heebo, sans-serif" font-size="' + (size || 14) + '" font-weight="700" fill="'
      + (color || PAL.ink) + '">' + text + '</text>';
  }

  /** Every control: at least 44 by 44, a visible focus ring, and arrow keys move between siblings. */
  function bigButtons(list) {
    list.forEach(function (b, i) {
      b.style.minHeight = '44px';
      b.style.minWidth = '44px';
      b.addEventListener('focus', function () { b.style.outline = '3px solid ' + PAL.warm; b.style.outlineOffset = '2px'; });
      b.addEventListener('blur', function () { b.style.outline = ''; b.style.outlineOffset = ''; });
      b.addEventListener('keydown', function (ev) {
        var d = (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') ? 1
          : (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') ? -1 : 0;
        if (!d) return;
        ev.preventDefault();
        list[(i + d + list.length) % list.length].focus();
      });
    });
  }

  /* ---------- scene 1: define the unknowns, fill the table ---------- */
  function sortScene(ctx) {
    var cards = [
      { t: 'נמכרו 30 כוסות בסך הכול', short: '30 כוסות', slot: 0 },
      { t: 'כוס תפוזים עולה 8 ₪ וכוס לימונדה 6 ₪', short: '8 ₪ ו־6 ₪', slot: 1 },
      { t: 'הקופה הכניסה 204 ₪ בסך הכול', short: '204 ₪', slot: 2 }
    ];
    var slots = [
      { name: 'כמות כוללת', x: 272 },
      { name: 'מחיר לכוס', x: 141 },
      { name: 'סכום כסף', x: 10 }
    ];
    var SW = 120, SY = 34, SH = 66, CY = 116, CH = 56, CS = 61;
    var wrongNotes = [
      ['', 'המספר 30 סופר כוסות, לא שקלים. מחיר לכוס הוא מספר שקלים לכל סוג משקה.', '30 כוסות אינן סכום כסף. סכום הכסף מחשבים מכמות כפול מחיר.'],
      ['שמונה ושישה שקלים הם מחירים של כוס אחת, לא מספר הכוסות.', '', 'מחיר של כוס אחת אינו הסכום הכולל. הסכום הכולל מחברים מכמות כפול מחיר, לכל משקה.'],
      ['204 ₪ הם כסף ולא כוסות. אילו 204 היו כמות, לא היינו צריכים את המחירים.', '204 ₪ הוא סכום הקופה כולה, לא מחיר של כוס אחת.', '']
    ];
    var placed = [-1, -1, -1];
    var filled = [-1, -1, -1];
    var sel = 0, slotSel = 0, done = false, kb = false;
    var drag = { x0: 0, y0: 0, lx: 0, ly: 0, moved: false };
    var buttons = [];

    function firstFree(from) {
      for (var k = 0; k < cards.length; k++) {
        var i = (from + k) % cards.length;
        if (placed[i] < 0) return i;
      }
      return -1;
    }
    function slotAt(x, y) {
      for (var k = 0; k < slots.length; k++) {
        if (x >= slots[k].x && x <= slots[k].x + SW && y >= SY - 8 && y <= SY + SH + 24) return k;
      }
      return -1;
    }
    function render() {
      var art = '<style>.cardG:focus-visible rect{stroke:' + PAL.warm + ';stroke-width:4}.cardG{outline:none}</style>'
        + svgHeb(201, 20, 'גררו כל כרטיס לתא, או בחרו כרטיס ולחצו על כפתור', 13, PAL.dark);
      slots.forEach(function (s, k) {
        var isSel = !done && slotSel === k;
        art += '<rect x="' + s.x + '" y="' + SY + '" width="' + SW + '" height="' + SH + '" rx="12" fill="'
          + (filled[k] >= 0 ? '#e9f9ef' : '#fff') + '" stroke="' + (isSel ? PAL.warm : (filled[k] >= 0 ? GOOD : PAL.line))
          + '" stroke-width="' + (isSel ? 3.5 : 2) + '"/>'
          + svgHeb(s.x + SW / 2, SY + 20, s.name, 12.5, MUTED);
        art += filled[k] >= 0 ? svgHeb(s.x + SW / 2, SY + 48, cards[filled[k]].short, 14, GOOD)
          : svgHeb(s.x + SW / 2, SY + 48, '?', 18, PAL.line);
      });
      cards.forEach(function (c, i) {
        var y = CY + CS * i;
        var isPlaced = placed[i] >= 0;
        art += '<g id="card' + i + '" class="cardG"' + (isPlaced ? '' : ' tabindex="0" role="button" style="cursor:grab"')
          + ' aria-label="כרטיס ' + (i + 1) + ': ' + c.t + (isPlaced ? '; הוצב' : '; חצים בוחרים כרטיס ותא, Enter מציב') + '">'
          + '<rect x="10" y="' + y + '" width="382" height="' + CH + '" rx="12" fill="' + (isPlaced ? '#eef0fb' : '#fff')
          + '" stroke="' + (!isPlaced && sel === i ? PAL.main : PAL.line) + '" stroke-width="' + (!isPlaced && sel === i ? 3.5 : 2) + '"/>'
          + svgHeb(201, y + 34, c.t + (isPlaced ? '  ✓' : ''), 14, isPlaced ? MUTED : PAL.ink) + '</g>';
      });
      ctx.draw(art);
      cards.forEach(function (c, i) {
        if (placed[i] >= 0) return;
        var g = ctx.el('card' + i);
        g.addEventListener('click', function () { select(i); });
        g.addEventListener('keydown', function (ev) { onKey(ev, i); });
        ctx.drag(g, {
          start: function (x, y) { drag.x0 = x; drag.y0 = y; drag.lx = x; drag.ly = y; drag.moved = false; sel = i; },
          move: function (x, y) {
            drag.lx = x; drag.ly = y;
            if (Math.abs(x - drag.x0) + Math.abs(y - drag.y0) > 6) drag.moved = true;
            g.setAttribute('transform', 'translate(' + (x - drag.x0) + ' ' + (y - drag.y0) + ')');
          },
          end: function () {
            var k = slotAt(drag.lx, drag.ly);
            if (drag.moved && k >= 0) place(i, k);
            else select(i);
          }
        });
      });
      if (kb && !done && sel >= 0) { var f = ctx.el('card' + sel); if (f && f.focus) f.focus(); }
    }
    function select(i) {
      if (done || placed[i] >= 0) { render(); return; }
      sel = i; ctx.sfx('tick'); render();
    }
    function place(i, k) {
      if (done || placed[i] >= 0) return;
      if (cards[i].slot !== k) {
        ctx.sfx('error');
        ctx.note(wrongNotes[i][k], 'bad');
        render();
        return;
      }
      placed[i] = k; filled[k] = i;
      var nextFree = firstFree(i + 1);
      sel = nextFree;
      ctx.sfx('correct');
      if (nextFree < 0) {
        done = true;
        render();
        ctx.caption(m('t + l = 30') + '   ' + m('8t + 6l = 204'));
        ctx.note('הטבלה מלאה: t הוא מספר כוסות התפוזים ו־l מספר כוסות הלימונדה. מהכמות הכוללת מקבלים ' + m('t + l = 30')
          + ', ומסכום הכסף, מחיר כפול כמות לכל משקה, מקבלים ' + m('8t + 6l = 204') + '. שני תנאים, שתי משוואות.', 'good');
        ctx.burst(12); ctx.solved();
      } else {
        render();
        ctx.note('נכון. נשארו עוד כרטיסים: בחרו כרטיס וגררו אותו, או השתמשו בכפתורים.', 'good');
      }
    }
    function onKey(ev, i) {
      kb = true;
      if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
        ev.preventDefault();
        var d = ev.key === 'ArrowRight' ? 1 : -1;
        for (var k = 1; k <= cards.length; k++) {
          var j = (i + d * k + cards.length * 3) % cards.length;
          if (placed[j] < 0) { sel = j; break; }
        }
        render();
      } else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
        ev.preventDefault();
        slotSel = (slotSel + (ev.key === 'ArrowDown' ? 1 : -1) + slots.length) % slots.length;
        render();
      } else if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        place(sel, slotSel);
      }
    }
    ['כמות', 'מחיר', 'סכום'].forEach(function (name, k) {
      buttons.push(ctx.button('שים בתא ' + name, function () { kb = false; if (sel >= 0) place(sel, k); }, {
        id: 'put' + k, target: k === 0 ? 'putQty' : undefined, ghost: k !== 0
      }));
    });
    buttons.push(ctx.button('הכרטיס הבא', function () { kb = false; var j = firstFree(sel + 1); if (j >= 0) select(j); }, { id: 'nextCard', ghost: true }));
    bigButtons(buttons);
    render();
    ctx.note('גררו כרטיס לתא. אפשר גם ללחוץ על כפתור, או להתמקד בכרטיס עם Tab, לבחור עם חצים ימינה ושמאל, לבחור תא עם חצים למעלה ולמטה ולהקיש Enter.');
  }

  /* ---------- scene 2: solve by substitution ---------- */
  function solveScene(ctx) {
    var lines = ['t = 30 − l', '8(30 − l) + 6l = 204', '240 − 2l = 204', '2l = 36', 'l = 18', 't = 30 − 18 = 12'];
    var labels = [
      'בדדו את t במשוואה הראשונה', 'הציבו את t במשוואה השנייה', 'פתחו סוגריים וצמצמו',
      'העבירו אגפים', 'חלקו את שני האגפים ב־2', 'חשבו את t'
    ];
    var order = [3, 0, 5, 1, 4, 2];
    var okNotes = [
      'בדדנו: ' + m('t = 30 − l') + '. כל t בסיפור שווה כעת ל־30 פחות מספר כוסות הלימונדה.',
      'הצבנו ' + m('30 − l') + ' במקום t, אבל רק במשוואה השנייה. עכשיו יש משוואה בנעלם אחד.',
      'פתחנו סוגריים: ' + m('8 · 30 = 240') + ' ו־' + m('−8l + 6l = −2l') + '. התקבל ' + m('240 − 2l = 204') + '.',
      'הוספנו 2l והפחתנו 204 בשני האגפים: ' + m('240 − 204 = 2l') + ', ולכן ' + m('2l = 36') + '. שמרנו על השוויון.',
      'חילקנו את שני האגפים ב־2: ' + m('l = 18') + '. יש 18 כוסות לימונדה.',
      'מציבים את l בביטוי שבדדנו: ' + m('t = 30 − 18 = 12') + '. יש 12 כוסות תפוזים.'
    ];
    var early = [
      '',
      'קודם צריך ביטוי ל־t. בדדו אותו מהמשוואה הראשונה.',
      'עוד אין סוגריים לפתוח. קודם מציבים את t במשוואה השנייה.',
      'קודם פתחו סוגריים וצמצמו, ורק אחר כך מעבירים אגפים.',
      'חילוק ב־2 מתאים רק אחרי ש־' + m('2l = 36') + '. קודם העבירו אגפים.',
      'כדי לחשב את t צריך קודם את l. חלקו את שני האגפים ב־2.'
    ];
    var stage = 0, sel = 0;
    var buttons = [];
    function render() {
      var art = '<rect id="solveKey" tabindex="0" role="group" aria-label="צעדי הפתרון; חצים בוחרים פעולה, Enter מבצע" x="6" y="6" width="390" height="248" rx="16" fill="#fff" stroke="'
        + PAL.line + '" stroke-width="2"/><style>#solveKey:focus-visible{stroke:' + PAL.warm + ';stroke-width:4}#solveKey{outline:none}</style>'
        + svgMath(201, 34, 't + l = 30', 19, MUTED) + svgMath(201, 62, '8t + 6l = 204', 19, MUTED);
      for (var i = 0; i < stage; i++) {
        art += svgMath(201, 94 + i * 26, lines[i], i === stage - 1 ? 22 : 18, i === stage - 1 ? PAL.main : PAL.ink);
      }
      if (stage === 0) art += svgHeb(201, 140, 'בחרו את הצעד הראשון', 14, MUTED);
      ctx.draw(art);
      ctx.el('solveKey').addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') { ev.preventDefault(); sel = (sel + 1) % labels.length; paintSel(); }
        else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') { ev.preventDefault(); sel = (sel + labels.length - 1) % labels.length; paintSel(); }
        else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); act(sel); }
      });
      ctx.caption(stage === 0 ? m('t + l = 30') + '   ' + m('8t + 6l = 204') : m(lines[stage - 1]));
    }
    function paintSel() {
      buttons.forEach(function (b, i) {
        var a = order[i];
        b.style.boxShadow = a === sel ? '0 0 0 3px ' + PAL.warm : '';
        b.setAttribute('aria-pressed', String(a === sel));
      });
      ctx.note('הצעד הנבחר: ' + labels[sel] + '. הקישו Enter כדי לבצע.');
    }
    function act(a) {
      if (stage >= lines.length) return;
      if (a === stage) {
        stage += 1; sel = Math.min(stage, labels.length - 1);
        render();
        if (stage === lines.length) {
          ctx.note(okNotes[a] + ' הפתרון: ' + m('t = 12') + ' ו־' + m('l = 18') + '.', 'good');
          ctx.sfx('correct'); ctx.burst(12); ctx.solved();
        } else {
          ctx.sfx('tick');
          ctx.note(okNotes[a], 'good');
        }
      } else if (a < stage) {
        ctx.sfx('error');
        ctx.note('הצעד הזה כבר בוצע. ' + okNotes[a]);
      } else {
        ctx.sfx('error');
        ctx.note(early[a]);
      }
    }
    order.forEach(function (a) {
      buttons.push(ctx.button(labels[a], function () { sel = a; act(a); }, { id: 'step' + a, target: a === 0 ? 'isolate' : undefined, ghost: a !== 0 }));
    });
    bigButtons(buttons);
    render();
    ctx.note('פותרים בהצבה: בחרו בכל צעד כפתור לפי הסדר. אפשר גם להתמקד במסגרת עם Tab, לבחור פעולה עם חצים ולהקיש Enter.');
  }

  /* ---------- scene 3: check in context ---------- */
  function checkScene(ctx) {
    var c1 = false, c2 = false, done = false;
    var buttons = [];
    function render() {
      var art = svgHeb(201, 24, 'בדיקה בשתי המשוואות ובסיפור', 14, PAL.dark)
        + '<rect x="30" y="38" width="342" height="48" rx="12" fill="#fff" stroke="' + (c1 ? GOOD : PAL.line) + '" stroke-width="2"/>'
        + svgMath(201, 69, c1 ? '12 + 18 = 30  ✓' : 't + l = 30  ?', 19, c1 ? GOOD : MUTED)
        + '<rect x="30" y="96" width="342" height="48" rx="12" fill="#fff" stroke="' + (c2 ? GOOD : PAL.line) + '" stroke-width="2"/>'
        + svgMath(201, 127, c2 ? '8 · 12 + 6 · 18 = 96 + 108 = 204  ✓' : '8t + 6l = 204  ?', c2 ? 15 : 19, c2 ? GOOD : MUTED)
        + svgHeb(201, 176, done ? 'התשובה בהקשר: 12 כוסות תפוזים ו־18 כוסות לימונדה' : 'אחרי שבדקתם בשתיהן, בחרו ניסוח עם יחידות', 13, done ? GOOD : MUTED);
      ctx.draw(art);
    }
    function check(which) {
      if (which === 1) c1 = true; else c2 = true;
      render(); ctx.sfx('tick');
      if (c1 && c2) ctx.note('הזוג מתאים לשתי המשוואות: ' + m('12 + 18 = 30') + ' ו־' + m('8 · 12 + 6 · 18 = 204') + '. עכשיו בחרו ניסוח שאומר מה כל מספר מייצג.');
      else ctx.note(which === 1 ? 'הצבה בראשונה מתאימה: ' + m('12 + 18 = 30') + '. זה עדיין לא מספיק, בדקו גם בשנייה.' : 'הצבה בשנייה מתאימה: ' + m('96 + 108 = 204') + '. זה עדיין לא מספיק, בדקו גם בראשונה.');
    }
    function choose(k) {
      if (done) return;
      if (!(c1 && c2)) {
        ctx.sfx('error');
        ctx.note('קודם בדקו את שני התנאים. הצבה במשוואה אחת בלבד אינה בדיקה: זוג יכול להתאים לאחת ולא לשנייה.');
        return;
      }
      if (k === 0) {
        done = true; render();
        ctx.note('נכון: כל נעלם עם משמעות ויחידה: ' + m('t = 12') + ' כוסות תפוזים ו־' + m('l = 18') + ' כוסות לימונדה. הבדיקה בסיפור: 30 כוסות ו־204 ₪.', 'good');
        ctx.sfx('correct'); ctx.burst(12); ctx.solved();
      } else {
        ctx.sfx('error');
        if (k === 1) ctx.note('כאן התפקידים הוחלפו. ב־18 כוסות תפוזים ו־12 כוסות לימונדה הסכום הוא ' + m('144 + 72 = 216') + ', לא 204.');
        else if (k === 2) ctx.note('12 ו־18 הם מספרי כוסות, לא שקלים. סכום הכסף הוא 204 ₪, וקיבלנו אותו מ־' + m('96 + 108') + '.');
        else ctx.note('שני מספרים בלי יחידה ובלי הסבר אינם תשובה לסיפור. צריך לומר מה כל מספר מייצג, ואילו כוסות.');
      }
    }
    buttons.push(ctx.button('בדקו במשוואה הראשונה', function () { check(1); }, { id: 'check1', target: 'check1', ghost: true }));
    buttons.push(ctx.button('בדקו במשוואה השנייה', function () { check(2); }, { id: 'check2', ghost: true }));
    ['12 כוסות תפוזים ו־18 כוסות לימונדה', '18 כוסות תפוזים ו־12 כוסות לימונדה', '12 ₪ לתפוזים ו־18 ₪ ללימונדה', 'התשובה היא 12 ו־18'].forEach(function (label, k) {
      buttons.push(ctx.button(label, function () { choose(k); }, { id: 'phrase' + k, ghost: k !== 0 }));
    });
    bigButtons(buttons);
    render();
    ctx.note('בדקו בכפתורים בשתי המשוואות, ואז בחרו ניסוח. עוברים בין הכפתורים עם Tab או עם חצים, ומפעילים עם Enter או רווח.');
  }

  /* ---------- bonus: problem machine ---------- */
  function bonusMachine(box, ctx) {
    function b(text) { return '<bdi dir="ltr">' + text + '</bdi>'; }
    var problems = [
      {
        story: '25 מטבעות של 5 ₪ ושל 10 ₪ שווים יחד 190 ₪. נסמן f מטבעות של 5 ₪ ו־t מטבעות של 10 ₪.',
        opts: [
          { h: b('f + t = 190') + ' ו־' + b('5f + 10t = 25'), f: 'הוחלפו הכמות והסכום: 25 הוא מספר מטבעות ו־190 הוא שקלים.' },
          { h: b('f + t = 25') + ' ו־' + b('15(f + t) = 190'), f: 'המטבעות שווים 5 ו־10, לא סכום אחד של 15 לכל מטבע. כל סוג מקבל מחיר משלו.' },
          { h: b('f + t = 25') + ' ו־' + b('5f + 10t = 190'), c: true, f: 'נכון.' }
        ],
        sol: b('f = 12') + ', ' + b('t = 13') + '. בדיקה: ' + b('12 + 13 = 25') + ' ו־' + b('60 + 130 = 190') + '. 12 מטבעות של 5 ₪ ו־13 מטבעות של 10 ₪.'
      },
      {
        story: 'להיקף של מלבן 36 ס״מ, והאורך ארוך ב־4 ס״מ מהרוחב. נסמן l אורך ו־w רוחב.',
        opts: [
          { h: b('l + w = 36') + ' ו־' + b('l = w + 4'), f: 'היקף הוא סכום כל ארבע הצלעות, ' + b('2l + 2w') + '. הביטוי ' + b('l + w') + ' הוא חצי היקף.' },
          { h: b('l · w = 36') + ' ו־' + b('l = w + 4'), f: 'מכפלה של אורך ברוחב היא שטח ולא היקף.' },
          { h: b('2l + 2w = 36') + ' ו־' + b('l = w + 4'), c: true, f: 'נכון.' }
        ],
        sol: b('w = 7') + ', ' + b('l = 11') + '. בדיקה: ' + b('2 · 11 + 2 · 7 = 36') + ' ו־' + b('11 = 7 + 4') + '. אורך 11 ס״מ ורוחב 7 ס״מ.'
      }
    ];
    var at = 0, solved = false;
    box.innerHTML = '<div class="bTitle">מכונת בעיות: בוחרים מערכת ובודקים</div>'
      + '<div class="bSub" data-story></div>'
      + '<div data-opts style="display:flex;flex-direction:column;gap:8px"></div>'
      + '<div class="bOk" data-feedback role="status" aria-live="polite" hidden></div>'
      + '<button type="button" class="bDice" data-next style="min-height:44px;min-width:44px">הבעיה הבאה</button>';
    var story = box.querySelector('[data-story]');
    var opts = box.querySelector('[data-opts]');
    var fb = box.querySelector('[data-feedback]');
    var list = [];
    function show() {
      var p = problems[at];
      solved = false; fb.hidden = true; fb.innerHTML = '';
      story.textContent = p.story;
      opts.innerHTML = '';
      list = [];
      p.opts.forEach(function (o) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bDice';
        btn.style.minHeight = '44px';
        btn.style.minWidth = '44px';
        btn.innerHTML = o.h;
        btn.addEventListener('click', function () {
          if (solved) return;
          fb.hidden = false;
          if (o.c) {
            solved = true; fb.style.color = GOOD; fb.innerHTML = 'נכון, זו המערכת המתאימה. ' + p.sol; ctx.sfx('correct');
          } else {
            fb.style.color = BAD; fb.innerHTML = o.f; ctx.sfx('error');
          }
        });
        opts.appendChild(btn);
        list.push(btn);
      });
      bigButtons(list);
    }
    box.querySelector('[data-next]').addEventListener('click', function () { at = (at + 1) % problems.length; show(); ctx.sfx('click'); });
    show();
  }

  var steps = [
    {
      mode: 'intro', tA: 'מערכות: מתרגמים סיפור לשתי משוואות',
      sub: 'שני דברים לא ידועים ושני תנאים בסיפור. מסמנים נעלמים, כותבים משוואה לכל תנאי, פותרים ובודקים.',
      tip: 'שלום, אני אליהו. בקיוסק מכרו 30 כוסות, תפוזים ב־8 ₪ ולימונדה ב־6 ₪, ובקופה 204 ₪. נגלה כמה מכל משקה.',
      emoji: '🍊', eq: m('t + l = 30') + '   ' + m('8t + 6l = 204'),
      note: 'בקיוסק נמכרו 30 כוסות, כוס תפוזים ב־8 ₪ וכוס לימונדה ב־6 ₪, ובסך הכול נכנסו 204 ₪. t הוא מספר כוסות התפוזים ו־l מספר כוסות הלימונדה. כל פעולה במשחק אפשרית בכפתורים ובמקלדת.',
      cue: 'שני נעלמים, שני תנאים, שתי משוואות', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מגדירים נעלמים וממלאים טבלה',
      sub: 'סווגו שלושה משפטים מהסיפור לתא כמות, מחיר או סכום כסף. גררו, או השתמשו בכפתורים ובמקלדת: Tab, חצים ו־Enter.',
      tip: 'לכל משפט בסיפור יש תפקיד: כמות כוסות, מחיר של כוס או סכום כסף. נמלא את הטבלה לפני שכותבים משוואות.',
      cue: 'מקמו את שלושת הכרטיסים בתאים הנכונים', cueDone: 'הטבלה מלאה ושתי המשוואות מוכנות. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 300], alt: 'טבלה עם שלושה תאים: כמות כוללת, מחיר לכוס וסכום כסף. מתחתיה שלושה כרטיסי משפט מהסיפור שיש לשבץ בתאים, בגרירה, בכפתורים או במקלדת.',
      nudge: { target: 'putQty', text: 'בחרו כרטיס ולחצו על התא שלו. 30 כוסות הן כמות, לא כסף.' }, setup: sortScene
    },
    {
      mode: 'quiz', tA: 'בוחרים מערכת לסיפור', sub: 'בקיוסק 30 כוסות, תפוזים ב־8 ₪ ולימונדה ב־6 ₪, ובסך הכול 204 ₪. איזו מערכת מתארת את שני התנאים?',
      tip: 'כתבו משוואה לכל תנאי: אחת לכמות הכוסות ואחת לסכום הכסף. בדקו שכל מספר במקומו.', btn: 'המשך ←',
      win: 'נכון: משוואה אחת לכמות ואחת לסכום הכסף.', wrongSay: 'בדקו מה מייצג כל מספר: 30 כוסות ו־204 ₪ הם שני תנאים נפרדים.',
      hints: ['יש שני תנאים, ולכן צריך שתי משוואות.', 'משוואת הכמות סוכמת כוסות. משוואת הכסף מכפילה כל כמות במחיר שלה.', 'סכום הכסף הוא ' + m('8t + 6l') + ', ו־204 הוא התוצאה.'],
      opts: [
        { t: m('t + l = 30') + ' ו־' + m('8t + 6l = 204'), c: true, f: 'נכון: כמות הכוסות ' + m('t + l = 30') + ', וסכום הכסף ' + m('8t + 6l = 204') + '. הזוג ' + m('(12, 18)') + ' מתאים לשתיהן.' },
        { t: m('t + l = 204') + ' ו־' + m('8t + 6l = 30'), f: 'הוחלפו הכמות והסכום: 204 הוא סכום כסף ולא מספר כוסות, ו־30 הוא מספר כוסות ולא שקלים.' },
        { t: m('14(t + l) = 204'), f: 'המחירים 8 ו־6 שונים, ולכן אי אפשר לחבר אותם למחיר אחד של 14 לכוס. כל משקה מקבל משוואה לפי המחיר שלו, והמשוואה האחת גם אינה מתארת את 30 הכוסות.' },
        { t: m('t + l = 30') + ' ו־' + m('t · l = 204'), f: 'סכום הכסף הוא מחיר כפול כמות לכל משקה ואחר כך חיבור, ' + m('8t + 6l') + '. כפל הכמויות t · l אינו סכום כסף.' }
      ]
    },
    {
      mode: 'scene', tA: 'פותרים בהצבה',
      sub: 'בצעו את הצעדים לפי הסדר, ובכל צעד שמרו על שוויון. בחרו בכפתורים, או התמקדו במסגרת, בחרו עם חצים והקישו Enter.',
      tip: 'מבודדים נעלם אחד מהמשוואה הפשוטה, מציבים אותו בשנייה ונשארת משוואה בנעלם אחד. כל צעד נעשה בשני האגפים.',
      cue: 'בצעו את ששת הצעדים בסדר הנכון', cueDone: 'התקבלו ' + m('l = 18') + ' ו־' + m('t = 12') + '. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 260], alt: 'צעדי פתרון של המערכת בהצבה. מתחילים ב־t ועוד l שווה שלושים וב־שמונה t ועוד שש l שווה מאתיים וארבע, ומגיעים ל־l שווה שמונה עשר ול־t שווה שנים עשר.',
      nudge: { target: 'isolate', text: 'התחילו בבידוד t מהמשוואה הראשונה: ' + m('t = 30 − l') + '.' }, setup: solveScene
    },
    {
      mode: 'quiz', tA: 'מנסחים את "גדול ב־"', sub: 'בכיתה 32 תלמידים, והבנות ב־6 יותר מהבנים. נסמן b בנים ו־g בנות. כמה בנים וכמה בנות?',
      tip: 'המשפט "ב־6 יותר" אומר מי הגדול. כתבו שתי משוואות, פתרו בהצבה ובדקו בשתיהן.', btn: 'המשך ←',
      win: 'נכון: ' + m('b + g = 32') + ' ו־' + m('g = b + 6') + ', ולכן 13 בנים ו־19 בנות.', wrongSay: 'בדקו את שני התנאים: הסכום 32, והבנות יותר מהבנים ב־6.',
      hints: ['משוואה אחת לסכום: ' + m('b + g = 32') + '. משוואה שנייה לפער.', 'הבנות הן הגדולות: ' + m('g = b + 6') + '.', 'מציבים: ' + m('b + (b + 6) = 32') + ', ולכן ' + m('2b = 26') + '.'],
      opts: [
        { t: '13 בנים ו־19 בנות', c: true, f: 'נכון: ' + m('13 + 19 = 32') + ' ו־' + m('19 = 13 + 6') + '. הזוג מתאים לשתי המשוואות.' },
        { t: '19 בנים ו־13 בנות', f: 'הסכום 32 מתקיים, אבל הוחלף מי הגדול: כאן הבנים יותר מהבנות ב־6, וההפך מהסיפור.' },
        { t: '26 בנים ו־6 בנות', f: 'כאן נלקח ' + m('32 − 6 = 26') + ' כמספר הבנים. הפער בין 26 ל־6 הוא 20, לא 6.' },
        { t: '16 בנים ו־22 בנות', f: 'חילקו את 32 ב־2 והוסיפו 6 רק לבנות בלי להחסיר מהבנים. הסכום ' + m('16 + 22 = 38') + ', לא 32.' }
      ]
    },
    {
      mode: 'scene', tA: 'בודקים בהקשר',
      sub: 'בדקו את הזוג בשתי המשוואות, ואז בחרו ניסוח מלא עם יחידות. הכול בכפתורים: Tab, חצים, Enter או רווח.',
      tip: 'גם אחרי שפתרנו בודקים: מציבים בשתי המשוואות, ואז אומרים מה כל מספר מייצג ובאיזו יחידה.',
      cue: 'בדקו בשתי המשוואות ובחרו את הניסוח המלא', cueDone: 'הזוג מתאים לשני התנאים והתשובה כוללת יחידות. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 200], alt: 'בדיקה של שתים עשרה כוסות תפוזים ושמונה עשרה כוסות לימונדה בשתי המשוואות, ובחירה של ניסוח עם יחידות.',
      nudge: { target: 'check1', text: 'הציבו בשתי המשוואות, לא רק באחת, ואחר כך בחרו את הניסוח עם כוסות.' }, setup: checkScene
    },
    {
      mode: 'quiz', tA: 'פותרים בעיית כרטיסים', sub: 'נמכרו 40 כרטיסים: כרטיס מבוגר 12 ₪ וכרטיס ילד 7 ₪, ובסך הכול 380 ₪. נסמן a מבוגרים ו־c ילדים. כמה מכל סוג?',
      tip: 'כתבו משוואה לכמות ומשוואה לכסף, הציבו, ובדקו את הזוג בשתיהן. זוג שמתאים לאחת בלבד אינו פתרון.', btn: 'המשך ←',
      win: 'נכון: ' + m('12 · 20 + 7 · 20 = 240 + 140 = 380') + ', ולכן 20 מבוגרים ו־20 ילדים.', wrongSay: 'כל האפשרויות מסכמות ל־40 כרטיסים. בדקו את סכום הכסף של כל אחת.',
      hints: ['המערכת: ' + m('a + c = 40') + ' ו־' + m('12a + 7c = 380') + '.', 'מבודדים ' + m('c = 40 − a') + ' ומציבים: ' + m('12a + 280 − 7a = 380') + '.', 'מקבלים ' + m('5a = 100') + ', ולכן ' + m('a = 20') + '.'],
      opts: [
        { t: '20 מבוגרים ו־20 ילדים', c: true, f: 'נכון: ' + m('a + c = 20 + 20 = 40') + ' ו־' + m('240 + 140 = 380') + '. הזוג מתאים לשתי המשוואות.' },
        { t: '25 מבוגרים ו־15 ילדים', f: 'הסכום 40 מתקיים, אבל ' + m('300 + 105 = 405') + ', לא 380. יש יותר מדי מבוגרים.' },
        { t: '28 מבוגרים ו־12 ילדים', f: 'הסכום 40 מתקיים, אבל ' + m('336 + 84 = 420') + ', לא 380. זוג שמתאים למשוואה אחת בלבד אינו פתרון.' },
        { t: '15 מבוגרים ו־25 ילדים', f: 'הסכום 40 מתקיים, אבל ' + m('180 + 175 = 355') + ', פחות מ־380. יש יותר מדי ילדים.' }
      ]
    },
    {
      mode: 'quiz', tA: 'מפרשים פתרון שלילי', sub: 'ב־10 מטבעות של 3 ₪ ושל 5 ₪ יש 20 ₪. נסמן a מטבעות של 3 ₪ ו־c של 5 ₪. הפתרון האלגברי של ' + m('a + c = 10') + ' ו־' + m('3a + 5c = 20') + ' הוא ' + m('a = 15') + ' ו־' + m('c = −5') + '. מה זה אומר?',
      tip: 'הפתרון פותר את המשוואות, אבל סיפור אמיתי מציב מגבלה. בדקו אם מספר מטבעות יכול להיות שלילי.', btn: 'לסיכום ←',
      win: 'נכון: מספר מטבעות אינו שלילי, ולכן הפתרון אינו מתאים לסיפור. בודקים את הנתונים או הניסוח.', wrongSay: 'אל תשנו את הפתרון כדי שיתאים. בדקו מה אומר המספר המינוס על הסיפור.',
      hints: ['בדקו בהצבה: ' + m('3 · 15 + 5 · (−5) = 20') + ', הפתרון אכן פותר את המשוואות.', 'כמות מטבעות היא מספר שלם אי־שלילי.', 'עשרה מטבעות של לפחות 3 ₪ שווים לפחות 30 ₪, יותר מ־20 ₪.'],
      opts: [
        { t: 'הפתרון אינו מתאים לסיפור: מספר מטבעות אינו שלילי, ולכן בודקים את הנתונים או הניסוח', c: true, f: 'נכון: עשרה מטבעות של לפחות 3 ₪ שווים לפחות 30 ₪, ולא 20 ₪. האלגברה נכונה, אבל אין מצב כזה בסיפור, ולכן בודקים את הנתונים.' },
        { t: 'נקבע ' + m('c = 0') + ' ומתעלמים מהמינוס', f: 'זו התעלמות מהפתרון בלי בדיקה. עם ' + m('c = 0') + ' מקבלים 10 מטבעות של 3 ₪, כלומר 30 ₪ ולא 20 ₪.' },
        { t: m('−5') + ' מטבעות הם חוב של חמישה מטבעות', f: 'כמות של חפצים אינה חוב. מינוס בכמות מראה שהנתונים אינם מתאימים לסיפור, לא שיש חוב.' },
        { t: 'מעגלים ל־0 כדי שהסיפור יתאים', f: 'עיגול משנה את הפתרון כדי שיתאים. אם מציבים ' + m('c = 0') + ' ו־' + m('a = 10') + ', התנאי השני נשבר: 30 ₪ ולא 20 ₪.' }
      ]
    },
    {
      mode: 'finish', tA: 'מסיפור למערכת, לפתרון ולתשובה',
      sub: 'סימנתם נעלמים, כתבתם משוואה לכל תנאי, פתרתם בהצבה ובדקתם בהקשר.',
      tip: 'כל הכבוד! בכל בעיה עם שני נעלמים ושני תנאים: סמנו נעלמים, כתבו משוואה לכל תנאי, פתרו, בדקו בשתי המשוואות ובסיפור, וענו עם יחידות.',
      cue: 'אפשר לנסות את מכונת הבעיות או לשחק שוב', btn: 'משחק חדש ↻',
      finalLead: 'בכל בעיה מילולית עם שני נעלמים:',
      formula: 'סמנו נעלמים → משוואה לכל תנאי → פתרו בהצבה → בדקו בשתי המשוואות ובסיפור → ענו עם יחידות'
    }
  ];

  window.NoamGame.boot({
    slug: 'systems-word-problems-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'בחירת מערכת לסיפור', math: 't + l = 30; 8t + 6l = 204' },
      { step: 4, name: 'ניסוח "גדול ב־" והצבה', math: 'b + g = 32; g = b + 6' },
      { step: 6, name: 'פתרון ובדיקה בשתי משוואות', math: '12a + 7c = 380' },
      { step: 7, name: 'פירוש פתרון שלילי', math: 'c = −5' }
    ],
    bonus: {
      label: 'מכונת בעיות', closeLabel: 'סגירת המכונה',
      hint: 'בחרו לכל בעיה את המערכת המתאימה ובדקו את הפתרון.', setup: bonusMachine
    }
  });
}());
