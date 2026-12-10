/** חילוק מספרים מכוונים: אותם חוקי סימנים כמו בכפל, ובדיקה תמיד בכפל. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var MUTED = '#475569', WARMDARK = '#92580a', BAD = '#b91c1c';
  var LRI = '\u2066', PDI = '\u2069';
  var MINUS = '\u2212', DOT = ' \u00B7 ', DIV = ' \u00F7 ';

  function num(v) { return v < 0 ? MINUS + Math.abs(v) : String(v); }
  function par(v) { return v < 0 ? '(' + MINUS + Math.abs(v) + ')' : String(v); }
  function iso(text) { return LRI + text + PDI; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function mathText(x, y, label, size, colour, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 14)
      + '" fill="' + (colour || PAL.ink) + '" text-anchor="middle">' + label + '</text>';
  }
  function hebText(x, y, label, size, colour, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" direction="rtl" font-family="Heebo, sans-serif" font-size="' + (size || 14)
      + '" font-weight="700" fill="' + (colour || MUTED) + '" text-anchor="middle">' + label + '</text>';
  }
  function handleMarkup(id, max, label) {
    return '<style>#' + id + ':focus-visible .handleRing{stroke:' + PAL.dark + ';stroke-width:3}</style>'
      + '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="0" aria-valuemax="' + max + '" aria-valuenow="0" style="cursor:grab">'
      + '<rect class="handleRing" x="-30" y="-30" width="60" height="60" rx="12" fill="transparent"/>'
      + '<circle r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function btnStyle(extra) {
    return 'min-height:56px;min-width:56px;border:2px solid ' + PAL.main + ';border-radius:12px;background:' + PAL.soft
      + ';color:' + PAL.dark + ';font-family:Secular One,sans-serif;font-size:22px;' + (extra || '');
  }
  function paint(b, on) {
    b.setAttribute('aria-pressed', String(on));
    b.style.background = on ? PAL.warmSoft : PAL.soft;
    b.style.borderColor = on ? WARMDARK : PAL.main;
  }
  /* shared keyboard and drag wiring for a slider handle with stops 0..max */
  function wire(ctx, h, max, x0, dx, get, go) {
    h.addEventListener('keydown', function (event) {
      var k = event.key;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].indexOf(k) < 0) return;
      event.preventDefault();
      if (k === 'ArrowLeft' || k === 'ArrowDown') go(clamp(get() - 1, 0, max), true);
      else if (k === 'ArrowRight' || k === 'ArrowUp') go(clamp(get() + 1, 0, max), true);
      else go(k === 'Home' ? 0 : max, true);
    });
    ctx.drag(h, {
      move: function (x) { go(clamp(Math.round((x - x0) / dx), 0, max), false); },
      end: function () { go(get(), true); }
    });
  }

  /* ---------- scene 1: counting the minus signs in 36 : 9 ---------- */
  var PX = [75, 160, 245, 330], PY = 128;
  var LAB = ['+ +', '+ ' + MINUS, MINUS + ' +', MINUS + ' ' + MINUS];
  function countScene(ctx) {
    var neg = [false, false], found = {}, checked = false, done = false;
    var html = '<path d="M' + PX[0] + ' ' + PY + ' H' + PX[3] + '" stroke="' + PAL.line + '" stroke-width="3" stroke-linecap="round"/>'
      + mathText(201, 44, '', 24, PAL.ink, 'sE') + hebText(201, 80, 'הגודל תמיד 36 ÷ 9 = 4', 15, MUTED);
    PX.forEach(function (x, i) { html += mathText(x, PY + 38, LAB[i], 15, MUTED); });
    ctx.draw(html + handleMarkup('hS', 3, 'מצב הסימנים: מחולק ומחלק, ארבעה מצבים; הזז בגרירה, בכפתורים או בחיצים'));
    var box = ctx.extra('<div dir="ltr" style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap">'
      + '<button type="button" data-chip="0" style="' + btnStyle() + '"></button>'
      + '<button type="button" data-chip="1" style="' + btnStyle() + '"></button></div>'
      + '<div class="sceneStrip" style="margin-top:10px"><div dir="rtl"><b>מספר המינוסים</b><span data-count>0</span></div></div>');
    ctx.register('chips', box);
    var chips = box.querySelectorAll('[data-chip]'), h = ctx.el('hS');
    function pos() { return (neg[0] ? 2 : 0) + (neg[1] ? 1 : 0); }
    function render() {
      var n = (neg[0] ? 1 : 0) + (neg[1] ? 1 : 0);
      var q = n % 2 ? -4 : 4;
      chips[0].textContent = neg[0] ? MINUS + '36' : '36';
      chips[1].textContent = neg[1] ? MINUS + '9' : '9';
      chips[0].setAttribute('aria-label', 'המחולק, כרגע ' + (neg[0] ? 'שלילי' : 'חיובי') + '. לחיצה הופכת את הסימן');
      chips[1].setAttribute('aria-label', 'המחלק, כרגע ' + (neg[1] ? 'שלילי' : 'חיובי') + '. לחיצה הופכת את הסימן');
      paint(chips[0], neg[0]); paint(chips[1], neg[1]);
      box.querySelector('[data-count]').textContent = String(n);
      ctx.el('sE').textContent = iso(par(neg[0] ? -36 : 36) + DIV + par(neg[1] ? -9 : 9) + ' = ' + (checked ? num(q) : '?'));
      h.setAttribute('transform', 'translate(' + PX[pos()] + ' ' + PY + ')');
      h.setAttribute('aria-valuenow', String(pos()));
      h.setAttribute('aria-valuetext', LAB[pos()].replace(MINUS, '-').replace(MINUS, '-'));
    }
    function go(i, acted) { neg[0] = i >= 2; neg[1] = i % 2 === 1; checked = false; if (acted) ctx.sfx('tick'); render(); }
    chips.forEach(function (c, i) {
      c.addEventListener('click', function () { neg[i] = !neg[i]; checked = false; ctx.sfx('tick'); render(); });
    });
    wire(ctx, h, 3, PX[0], 85, pos, go);
    ctx.button('בדוק את הסימן', function () {
      checked = true; render();
      var n = (neg[0] ? 1 : 0) + (neg[1] ? 1 : 0);
      if (n % 2) {
        ctx.sfx('error');
        ctx.note('יש ' + m(String(n)) + ' מינוס אחד, מספר אי־זוגי, ולכן המנה ' + m(MINUS + '4') + ' שלילית. חפש את המצבים שבהם המנה חיובית: זוגי של מינוסים.');
        return;
      }
      found[n] = true;
      ctx.note('מספר זוגי של מינוסים: פלוס. בדיקה בכפל: ' + m('4' + DOT + par(neg[1] ? -9 : 9) + ' = ' + num(neg[0] ? -36 : 36)) + '.', 'good');
      if (found[0] && found[2] && !done) { done = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
      else ctx.note('מצאת מצב אחד עם מנה חיובית. יש עוד אחד: ' + (n === 0 ? 'שני מינוסים' : 'אפס מינוסים') + '. בדוק גם אותו.', 'good');
    }, { id: 'checkSign', target: 'checkSign' });
    render();
    ctx.note('הפוך את הסימנים בלחיצה על המספרים, בהזזת הידית או בחיצים. מצא את שני המצבים שנותנים מנה חיובית.');
  }

  /* ---------- scene 2: the minus sign that moves around a fraction ---------- */
  function fracScene(ctx) {
    var neg = [false, true, false], seen = {}, seenPos = false, done = false;
    var NAMES = ['לפני השבר', 'במונה', 'במכנה'];
    ctx.draw(mathText(150, 100, '', 44, PAL.ink, 'fP')
      + mathText(201, 78, '', 34, PAL.ink, 'fN') + '<path d="M165 92 H237" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + mathText(201, 126, '', 34, PAL.ink, 'fD') + mathText(201, 168, '', 22, PAL.dark, 'fV'));
    var box = ctx.extra('<div dir="rtl" style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">'
      + NAMES.map(function (n, i) {
        return '<button type="button" data-slot="' + i + '" aria-pressed="false" style="' + btnStyle('font-family:Heebo,sans-serif;font-size:16px;padding:0 12px') + '"></button>';
      }).join('') + '</div>');
    ctx.register('slots', box);
    var slots = box.querySelectorAll('[data-slot]');
    function render() {
      var n = neg.filter(Boolean).length, val = n % 2 ? -0.75 : 0.75;
      slots.forEach(function (b, i) {
        b.textContent = NAMES[i] + (neg[i] ? ': מינוס' : ': בלי');
        paint(b, neg[i]);
      });
      ctx.el('fP').textContent = neg[0] ? MINUS : '';
      ctx.el('fN').textContent = neg[1] ? MINUS + '3' : '3';
      ctx.el('fD').textContent = neg[2] ? MINUS + '4' : '4';
      ctx.el('fV').textContent = iso('= ' + num(val));
      ctx.caption('מספר המינוסים: ' + m(String(n)) + ' · ' + (n % 2 ? 'הערך שלילי' : 'הערך חיובי'));
      if (n === 1) {
        seen[neg.indexOf(true)] = true;
        ctx.note('מינוס אחד, בכל מקום שהוא: הערך ' + m(MINUS + '0.75') + '. שלוש צורות שוות ל־' + m(MINUS + '3 ÷ 4') + ' (נמצאו ' + m(String(Object.keys(seen).length)) + ' מתוך ' + m('3') + ').', 'good');
      } else if (n === 2 && !neg[0]) {
        seenPos = true;
        ctx.note('מינוס במונה וגם במכנה: שני מינוסים, ולכן הערך חיובי ' + m('0.75') + '. זה לא אותו מספר כמו ' + m(MINUS + '0.75') + '.', 'good');
      } else {
        ctx.note(n === 0 ? 'אין מינוס: הערך חיובי. הדלק מינוס במקום אחד.' : 'ספור את המינוסים: ' + m(String(n)) + '. ' + (n % 2 ? 'מספר אי־זוגי, שלילי.' : 'מספר זוגי, חיובי.'));
      }
      if (Object.keys(seen).length === 3 && seenPos && !done) { done = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
    }
    slots.forEach(function (b, i) {
      b.addEventListener('click', function () { neg[i] = !neg[i]; ctx.sfx('tick'); render(); });
    });
    render();
  }

  /* ---------- scene 3: who divides -12, and what about zero ---------- */
  var DV = [-6, -4, -3, -2, -1, 0, 1, 2, 3, 4, 6], DX0 = 40, DXS = 32, DY = 170;
  function zeroScene(ctx) {
    var idx = 8, found3 = false, foundZero = false, done = false;
    var html = '<path d="M' + DX0 + ' ' + DY + ' H' + (DX0 + 10 * DXS) + '" stroke="' + PAL.line + '" stroke-width="3" stroke-linecap="round"/>';
    DV.forEach(function (d, i) {
      html += '<line x1="' + (DX0 + i * DXS) + '" y1="' + (DY - 6) + '" x2="' + (DX0 + i * DXS) + '" y2="' + (DY + 6) + '" stroke="' + (d ? PAL.ink : BAD) + '" stroke-width="' + (d ? 1 : 3) + '"/>'
        + mathText(DX0 + i * DXS, DY + 28, num(d), 12, d ? MUTED : BAD);
    });
    ctx.draw(html + mathText(201, 40, '', 25, PAL.ink, 'zE') + hebText(201, 78, 'בדיקה בכפל', 14, MUTED)
      + mathText(201, 108, '', 19, PAL.dark, 'zC') + hebText(201, 138, 'בחר את המחלק', 13, MUTED)
      + handleMarkup('hZ', 10, 'המחלק; הזז בגרירה, בכפתורים או בחיצים'));
    var box = ctx.extra('<div class="stepper" dir="ltr" style="align-self:stretch"><div class="unit" dir="ltr"><bdi class="math var" dir="ltr">b</bdi>'
      + '<button type="button" data-delta="-1" aria-label="המחלק הקודם">' + MINUS + '</button>'
      + '<bdi class="var math" dir="ltr" data-value aria-live="polite" style="min-width:34px">0</bdi>'
      + '<button type="button" data-delta="1" aria-label="המחלק הבא">+</button></div></div>'
      + '<div data-why hidden dir="rtl" style="display:none;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:8px"></div>');
    ctx.register('zeroControls', box);
    var h = ctx.el('hZ'), why = box.querySelector('[data-why]');
    function render(acted) {
      var d = DV[idx], q = -12 / d, atZero = d === 0;
      h.setAttribute('transform', 'translate(' + (DX0 + idx * DXS) + ' ' + DY + ')');
      h.setAttribute('aria-valuenow', String(idx));
      h.setAttribute('aria-valuetext', String(d));
      box.querySelector('[data-value]').textContent = num(d);
      var zc = ctx.el('zC'), ze = ctx.el('zE');
      ze.textContent = iso(MINUS + '12' + DIV + par(d) + ' = ' + (atZero ? '?' : num(q)));
      zc.textContent = iso(atZero ? '? ' + DOT.trim() + ' 0 = ' + MINUS + '12' : num(q) + DOT + par(d) + ' = ' + MINUS + '12');
      zc.setAttribute('fill', atZero ? BAD : PAL.dark);
      if (atZero) {
        if (acted) foundZero = true;
        ctx.note('אי אפשר: כל מספר כפול ' + m('0') + ' נותן ' + m('0') + ', לא ' + m(MINUS + '12') + '. אין מנה. לחץ על למה אין מנה.');
      } else if (q === 3) {
        if (acted) found3 = true;
        ctx.note('בדיוק: ' + m(MINUS + '12' + DIV + par(d) + ' = 3') + '. מינוס אחד במחלק ומינוס במחולק: שני מינוסים, מנה חיובית. עכשיו עבור לאפס.', 'good');
      } else {
        ctx.note('המנה ' + m(num(q)) + ' (' + (q < 0 ? 'מינוס אחד' : 'שני מינוסים') + '). בדיקה: ' + m(num(q) + DOT + par(d) + ' = ' + MINUS + '12') + '. חפש מחלק שנותן מנה ' + m('3') + '.');
      }
    }
    function go(i, acted) { idx = i; if (acted) ctx.sfx('tick'); render(acted); }
    box.querySelectorAll('[data-delta]').forEach(function (b) {
      b.addEventListener('click', function () { go(clamp(idx + Number(b.getAttribute('data-delta')), 0, 10), true); });
    });
    wire(ctx, h, 10, DX0, DXS, function () { return idx; }, go);
    var reasons = [
      ['כל מספר כפול 0 הוא 0', true],
      ['אפס לא מספר', false],
      ['המנה גדולה מדי', false]
    ];
    why.innerHTML = reasons.map(function (r, i) {
      return '<button type="button" data-r="' + i + '" style="' + btnStyle('font-family:Heebo,sans-serif;font-size:15px;padding:0 10px') + '">' + r[0] + '</button>';
    }).join('');
    why.querySelectorAll('[data-r]').forEach(function (b) {
      b.addEventListener('click', function () {
        var ok = reasons[Number(b.getAttribute('data-r'))][1];
        if (!ok) { ctx.sfx('error'); ctx.note('לא זו הסיבה. חפש מה קורה כשמכפילים מספר כלשהו ב־' + m('0') + '.'); return; }
        ctx.note('נכון. אם ' + m(MINUS + '12' + DIV + '0') + ' היה ' + m('c') + ', אז ' + m('c' + DOT + '0') + ' היה צריך להיות ' + m(MINUS + '12') + ', אבל זה תמיד ' + m('0') + '.', 'good');
        if (found3 && !done) { done = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
        else if (!found3) ctx.note('נכון! עוד מטרה: מצא מחלק שנותן מנה ' + m('3') + '.', 'good');
      });
    });
    ctx.button('למה אין מנה?', function () {
      if (DV[idx] !== 0 || !foundZero) { ctx.note('קודם עבור עם הידית אל ' + m('0') + ', ואז לחץ שוב.'); return; }
      why.style.display = 'flex'; why.hidden = false;
      ctx.note('בחר את הסיבה הנכונה.');
    }, { id: 'whyBtn', target: 'whyBtn' });
    render(false);
  }

  var steps = [
    {
      mode: 'intro', tA: 'חילוק מספרים מכוונים', sub: 'חילוק הוא ההפך של כפל.',
      tip: 'שלום, אני אליהו. חילוק הוא ההפך של כפל, ולכן חוקי הסימנים זהים. ולפני שמחלקים, בודקים.',
      emoji: '➗', eq: '(−24) ÷ 6 = −4',
      note: 'קודם הגודל, אחר כך הסימן, ותמיד בודקים בכפל. אפשר לשחק בגרירה, בכפתורים או במקלדת.',
      cue: 'מוכן לספור מינוסים?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'סופרים מינוסים', sub: 'הפוך את סימני המחולק והמחלק בלחיצה, בגרירת הידית או בחיצים, ולחץ על בדוק את הסימן.',
      tip: 'הגודל כאן תמיד ' + m('36 ÷ 9 = 4') + '. מספר המינוסים קובע את הסימן.',
      aspect: [402, 180], alt: 'ציר בן ארבעה מצבים של סימני מחולק ומחלק, עם הביטוי שלושים ושש חלקי תשע',
      cue: 'מצא את שני המצבים עם מנה חיובית', cueDone: 'אפס מינוסים או שניים: פלוס. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'chips', text: 'לחץ על המספרים כדי להפוך את הסימנים, ואז על בדוק את הסימן.' }, setup: countScene
    },
    {
      mode: 'quiz', tA: 'כמה יוצא ', tM: '(−48) ÷ 6', tB: '?', sub: 'קודם הגודל, אחר כך הסימן.',
      tip: 'חשב קודם ' + m('48 ÷ 6') + ', ואז ספור מינוסים.', btn: 'המשך ←',
      win: 'נכון. מינוס אחד, ולכן המנה שלילית.', wrongSay: 'בדוק את הגודל ואת הסימן, ואז בדוק בכפל.',
      opts: [
        { t: m(MINUS + '8'), c: true, f: 'נכון: ' + m('48 ÷ 6 = 8') + ', ויש מינוס אחד. בדיקה: ' + m('(' + MINUS + '8)' + DOT + '6 = ' + MINUS + '48') + '.' },
        { t: m('8'), f: 'איבדת את הסימן. במחולק יש מינוס אחד והמחלק חיובי, ולכן המנה שלילית.' },
        { t: m(MINUS + '42'), f: 'חיסרת ' + m('48 − 6') + ' במקום לחלק. צריך לחשב ' + m('48 ÷ 6') + '.' },
        { t: m(MINUS + '288'), f: 'כפלת ' + m('48 · 6') + ' במקום לחלק.' }
      ],
      hints: ['חשב את הגודל לבד, בלי הסימן.', 'כמה פעמים ' + m('6') + ' נכנס ב־' + m('48') + '.', 'מינוס אחד נותן מנה שלילית.']
    },
    {
      mode: 'quiz', tA: 'כמה יוצא ', tM: '54 ÷ (−9)', tB: '?', sub: 'המינוס במחלק.',
      tip: 'המינוס במחלק נספר בדיוק כמו מינוס במחולק.', btn: 'המשך ←',
      win: 'נכון. מינוס אחד במחלק נותן מנה שלילית.', wrongSay: 'בדוק את הפעולה: חילוק, לא חיסור.',
      opts: [
        { t: m(MINUS + '6'), c: true, f: 'נכון: ' + m('54 ÷ 9 = 6') + ', מינוס אחד, ולכן ' + m(MINUS + '6') + '. בדיקה: ' + m('(' + MINUS + '6)' + DOT + '(' + MINUS + '9) = 54') + '.' },
        { t: m('6'), f: 'התעלמת מהמינוס במחלק. מינוס אחד נותן מנה שלילית.' },
        { t: m(MINUS + '45'), f: 'חיסרת ' + m('54 − 9') + ' והשארת מינוס. חילוק שואל כמה פעמים ' + m('9') + ' נכנס ב־' + m('54') + '.' },
        { t: m('63'), f: 'חישבת ' + m('54 − (' + MINUS + '9)') + ' במקום לחלק. בחילוק לא מחסרים ולא מחברים.' }
      ],
      hints: ['חשב ' + m('54 ÷ 9') + '.', 'כמה מינוסים יש בתרגיל?', 'מינוס אחד: המנה שלילית.']
    },
    {
      mode: 'scene', tA: 'שבר עם מינוס זז', sub: 'הדלק וכבה מינוס לפני השבר, במונה ובמכנה, בלחיצה על הכפתורים או במקלדת עם Tab ו־Enter.',
      tip: 'מינוס אחד שלילי, בכל מקום שהוא. שני מינוסים נותנים פלוס.',
      aspect: [402, 190], alt: 'שבר שלושה חלקי ארבעה עם משבצות מינוס לפני השבר, במונה ובמכנה, והערך שלו',
      cue: 'מצא שלוש צורות של מינוס שלושה חלקי ארבעה, ואז את מינוס במונה ובמכנה', cueDone: 'מצאת הכול. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'slots', text: 'לחץ על כפתור כדי להדליק מינוס במקום אחד, וראה את הערך.' }, setup: fracScene
    },
    {
      mode: 'quiz', tA: 'איזה ערך שווה ל־', tM: '(−3)⁄(−4)', tB: '?', sub: 'ספור את המינוסים בשבר.',
      tip: 'מינוס במונה ומינוס במכנה: כמה מינוסים יש.', btn: 'המשך ←',
      win: 'נכון. שני מינוסים מבטלים זה את זה.', wrongSay: 'ספור את המינוסים ושמור על הגודל.',
      opts: [
        { t: m('3⁄4'), c: true, f: 'נכון: שני מינוסים, ולכן השבר חיובי: ' + m('3 ÷ 4 = 0.75') + '.' },
        { t: m(MINUS + '3⁄4'), f: 'הרמת רק מינוס אחד. יש שני מינוסים, במונה ובמכנה, והם מבטלים זה את זה.' },
        { t: m('4⁄3'), f: 'הפכת את השבר. הגודל נשאר שלושה חלקי ארבעה.' },
        { t: m(MINUS + '4⁄3'), f: 'הפכת את השבר וגם שמרת מינוס. שתי הטעויות יחד.' }
      ],
      hints: ['ספור כמה מינוסים כתובים.', 'שני מינוסים: מספר זוגי.', 'הגודל הוא ' + m('3 ÷ 4') + ', והסימן חיובי.']
    },
    {
      mode: 'quiz', tA: 'איזה שבר אינו שווה ל־', tM: MINUS + '5⁄8', tB: '?', sub: 'מחפשים את זה שיש בו מספר זוגי של מינוסים.',
      tip: 'שלוש הצורות עם מינוס אחד שוות לאותו מספר שלילי.', btn: 'המשך ←',
      win: 'נכון. שני מינוסים נותנים ערך חיובי.', wrongSay: 'שאל כמה מינוסים יש בכל שבר.',
      opts: [
        { t: m('(' + MINUS + '5)⁄(' + MINUS + '8)'), c: true, f: 'נכון, זה אינו שווה: שני מינוסים נותנים ' + m('5⁄8') + ', חיובי, ולא ' + m(MINUS + '5⁄8') + '.' },
        { t: m('(' + MINUS + '5)⁄8'), f: 'מינוס אחד במונה: הוא כן שווה ל־' + m(MINUS + '5⁄8') + ', ולכן הוא לא התשובה.' },
        { t: m('5⁄(' + MINUS + '8)'), f: 'מינוס אחד במכנה: הוא כן שווה ל־' + m(MINUS + '5⁄8') + '.' },
        { t: m(MINUS + '(5⁄8)'), f: 'מינוס לפני השבר: זה בדיוק ' + m(MINUS + '5⁄8') + ', לכן הוא כן שווה.' }
      ],
      hints: ['חפש את השבר עם שני מינוסים.', 'מינוס אחד בכל מקום נותן שלילי.', 'שני מינוסים נותנים חיובי, ולכן שונה.']
    },
    {
      mode: 'scene', tA: 'מי מחלק? ומה עם האפס', sub: 'בחר מחלק בגרירה, בכפתורים או בחיצים. מצא מנה ' + m('3') + ', ואז בקר באפס.',
      tip: 'בדוק כל מנה בכפל. באפס הבדיקה נשברת.',
      aspect: [402, 210], alt: 'חילוק של מינוס שתים עשרה במחלק על ציר מינוס שש עד שש כולל אפס, ומתחתיו בדיקת הכפל',
      cue: 'מצא מנה שלוש, בקר באפס ובחר את הסיבה', cueDone: 'אי אפשר לחלק באפס. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'zeroControls', text: 'לחץ על המינוס והפלוס כדי לעבור בין המחלקים, ועקוב אחרי בדיקת הכפל.' }, setup: zeroScene
    },
    {
      mode: 'quiz', tA: 'כמה יוצא ', tM: '(−56) ÷ (−7) ÷ (−2)', tB: '?', sub: 'משמאל לימין.',
      tip: 'חשב צעד אחד בכל פעם, ושמור על הסימן.', btn: 'המשך ←',
      win: 'נכון. שלושה מינוסים, מספר אי־זוגי.', wrongSay: 'חלק משמאל לימין, ובדוק את הסימן בכל צעד.',
      opts: [
        { t: m(MINUS + '4'), c: true, f: 'נכון: ' + m('(' + MINUS + '56) ÷ (' + MINUS + '7) = 8') + ', ואז ' + m('8 ÷ (' + MINUS + '2) = ' + MINUS + '4') + '. שלושה מינוסים.' },
        { t: m('4'), f: 'ספרת שני מינוסים. בתרגיל יש שלושה, מספר אי־זוגי, ולכן המנה שלילית.' },
        { t: m(MINUS + '16'), f: 'כפלת ' + m('8 · (' + MINUS + '2)') + ' במקום לחלק את ' + m('8') + ' ב־' + m(MINUS + '2') + '.' },
        { t: m('6'), f: 'חיסרת ' + m('8 − 2') + ' במקום לחלק.' }
      ],
      hints: ['חשב קודם ' + m('(' + MINUS + '56) ÷ (' + MINUS + '7)') + '.', 'ואז חלק את התוצאה ב־' + m(MINUS + '2') + '.', 'ספור כמה מינוסים יש בסך הכול.']
    },
    {
      mode: 'quiz', tA: 'מהי המנה ', tM: '(−12) ÷ 0', tB: '?', sub: 'בדוק בכפל.',
      tip: 'אם יש מנה, כפל שלה ב־' + m('0') + ' צריך לתת ' + m(MINUS + '12') + '.', btn: 'המשך ←',
      win: 'נכון. אין מספר כזה, ולכן המנה לא מוגדרת.', wrongSay: 'כפול כל מספר ב־' + m('0') + ' ובדוק מה יוצא.',
      opts: [
        { t: 'לא מוגדרת', c: true, f: 'נכון: אין מספר שכפול ' + m('0') + ' נותן ' + m(MINUS + '12') + ', כי כל מספר כפול ' + m('0') + ' הוא ' + m('0') + '.' },
        { t: m('0'), f: m('0' + DOT + '0 = 0') + ', לא ' + m(MINUS + '12') + '. בדיקה בכפל נכשלת.' },
        { t: m(MINUS + '12'), f: m(MINUS + '12' + DOT + '0 = 0') + ', לא ' + m(MINUS + '12') + '.' },
        { t: m('12'), f: m('12' + DOT + '0 = 0') + ' ולא ' + m(MINUS + '12') + '.' }
      ],
      hints: ['חילוק נבדק בכפל.', 'מה נותן כל מספר כפול ' + m('0') + '.', 'אין מספר שנותן ' + m(MINUS + '12') + '.']
    },
    {
      mode: 'quiz', tA: 'מצא את ', tM: 'x', tB: ': x ÷ (−4) = −7', sub: 'מחלק קשור לכפל.',
      tip: 'חילוק הפוך לכפל: ' + m('x') + ' הוא המנה כפול המחלק.', btn: 'לסיכום ←',
      win: 'נכון. כפל הוא ההפך של חילוק.', wrongSay: 'השתמש בכפל: מנה כפול מחלק.',
      opts: [
        { t: m('28'), c: true, f: 'נכון: ' + m('x = (' + MINUS + '7)' + DOT + '(' + MINUS + '4) = 28') + '. בדיקה: ' + m('28 ÷ (' + MINUS + '4) = ' + MINUS + '7') + '.' },
        { t: m(MINUS + '28'), f: 'כפלת את הגדלים, אבל שכחת ששני מינוסים נותנים פלוס.' },
        { t: m(MINUS + '11'), f: 'חיברת ' + m(MINUS + '7 + (' + MINUS + '4)') + ' במקום לכפול.' },
        { t: m('1.75'), f: 'חילקת ' + m('(' + MINUS + '7) ÷ (' + MINUS + '4)') + ' במקום להשתמש בהפוך, כפל.' }
      ],
      hints: ['אם ' + m('x ÷ b = c') + ', אז ' + m('c' + DOT + 'b = x') + '.', 'כפול ' + m(MINUS + '7') + ' ב־' + m(MINUS + '4') + '.', 'שני מינוסים: פלוס.']
    },
    {
      mode: 'finish', tA: 'סיימת את חילוק המספרים המכוונים', sub: 'סימנים זהים נותנים פלוס, שונים נותנים מינוס.',
      tip: 'כל הכבוד. קודם הגודל, אחר כך הסימן, ותמיד בודקים בכפל.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'סימנים זהים: פלוס. סימנים שונים: מינוס. אי אפשר לחלק באפס.',
      formula: '(−24) ÷ 6 = −4 כי (−4) · 6 = −24. השבר (−3)⁄4 שווה ל־3⁄(−4) ול־−3⁄4, אבל (−3)⁄(−4) = 3⁄4.'
    }
  ];

  window.NoamGame.boot({
    slug: 'dividing-signed-numbers-grade7', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חילוק מספר שלילי במספר חיובי', math: '(−48) ÷ 6 = −8' },
      { step: 3, name: 'חילוק במחלק שלילי', math: '54 ÷ (−9) = −6' },
      { step: 5, name: 'שבר עם שני מינוסים', math: '(−3)⁄(−4) = 3⁄4' },
      { step: 6, name: 'צורות שוות של שבר שלילי', math: '5⁄(−8) = −5⁄8' },
      { step: 8, name: 'חילוק שרשרת עם סימנים', math: '(−56) ÷ (−7) ÷ (−2) = −4' },
      { step: 9, name: 'חילוק באפס', math: '(−12) ÷ 0' },
      { step: 10, name: 'מציאת מחולק חסר', math: 'x ÷ (−4) = −7' }
    ]
  });
}());
