/** מערכות משוואות: פתרון אלגברי בהצבה ובחיבור, עם בדיקה בשתי המשוואות. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402;
  var MUTED = '#475569';
  var C1 = PAL.main, C2 = '#b45309';
  var MINUS = '\u2212', DOT = ' \u00B7 ';

  function num(v) { return v < 0 ? MINUS + Math.abs(v) : String(v); }
  function pair(x, y) { return '(' + num(x) + ', ' + num(y) + ')'; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function term(c, v) { return c === 1 ? v : c === -1 ? MINUS + v : num(c) + v; }
  function eq(a, b, c) {
    return term(a, 'x') + (b < 0 ? ' ' + MINUS + ' ' + term(-b, 'y') : ' + ' + term(b, 'y')) + ' = ' + num(c);
  }
  function mathText(x, y, label, size, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 22) + '" fill="' + (colour || PAL.ink) + '" text-anchor="middle">' + label + '</text>';
  }
  function card(y, label, colour, id) {
    return '<g' + (id ? ' id="' + id + '"' : '') + ' transform="translate(21 ' + y + ')">'
      + '<rect width="360" height="56" rx="12" fill="#fff" stroke="' + colour + '" stroke-width="2.5"/>'
      + mathText(180, 37, label, 24, colour) + '</g>';
  }
  function unit(id, label, aria) {
    return '<div class="unit" dir="ltr"><bdi class="math var" dir="ltr">' + label + '</bdi>'
      + '<button type="button" id="' + id + 'Minus" data-delta="-1" aria-label="הקטן ' + aria + '">\u2212</button>'
      + '<bdi class="var math" dir="ltr" data-value="' + id + '" style="min-width:34px" aria-live="polite">0</bdi>'
      + '<button type="button" id="' + id + 'Plus" data-delta="1" aria-label="הגדל ' + aria + '">+</button></div>';
  }
  function paperBox(ctx, top) {
    var box = ctx.extra((top || '') + '<div data-paper aria-live="polite" style="margin-top:8px;display:flex;flex-direction:column;align-items:center;gap:4px;min-height:48px;font-family:Secular One,sans-serif;font-size:17px"></div>');
    ctx.register('paper', box);
    return box;
  }

  /* A fixed chain of algebra steps. Every step is a button, so it works with a mouse, touch, Tab and Enter or Space. */
  function chain(ctx, paper, defs) {
    var stage = 0, shown = [], finished = false;
    function paint() {
      paper.innerHTML = shown.map(function (t) { return '<bdi class="math" dir="ltr">' + t + '</bdi>'; }).join('');
    }
    function press(k) {
      ctx.sfx('click');
      if (stage >= defs.length) { ctx.note('כבר סיימת ובדקת. אפשר להמשיך.', 'good'); return; }
      if (k <= stage) { ctx.note('את הצעד הזה כבר עשית. המשך לצעד הבא.'); return; }
      if (k > stage + 1) { ctx.sfx('error'); ctx.note('עוד מוקדם. קודם: ' + defs[stage].label + '.'); return; }
      var d = defs[k - 1];
      if (d.guard) {
        var g = d.guard();
        if (g) { ctx.sfx('error'); ctx.note(g); return; }
      }
      stage = k;
      shown = shown.concat(d.lines);
      paint();
      if (d.after) d.after();
      ctx.note(d.note, k === defs.length ? 'good' : undefined);
      if (k === defs.length && !finished) { finished = true; ctx.sfx('correct'); ctx.burst(16); ctx.solved(); }
    }
    defs.forEach(function (d, i) {
      ctx.button(d.label, function () { press(i + 1); }, { id: d.id, target: i === 0 ? 'step1' : undefined });
    });
    return { press: press, stage: function () { return stage; } };
  }

  /* ---------- scene 1: add the equations ---------- */
  function addScene(ctx) {
    var ch = null, Y0 = 170, Y1 = 96;
    ctx.draw('<style>#card2:focus-visible rect{stroke:' + PAL.dark + ';stroke-width:5}</style>'
      + card(28, '3x + y = 14', C1)
      + '<rect x="21" y="96" width="360" height="56" rx="12" fill="none" stroke="' + MUTED + '" stroke-width="2" stroke-dasharray="7 5"/>'
      + '<text x="201" y="130" text-anchor="middle" font-size="15" fill="' + MUTED + '">אזור החיבור</text>'
      + '<g id="card2" tabindex="0" role="button" aria-label="המשוואה השנייה, x פחות y שווה 2. גרור אותה מתחת לראשונה, או הקש Enter או רווח כדי לחבר" transform="translate(21 ' + Y0 + ')" style="cursor:grab">'
      + '<rect width="360" height="56" rx="12" fill="#fff" stroke="' + C2 + '" stroke-width="2.5"/>'
      + mathText(180, 37, 'x \u2212 y = 2', 24, C2) + '</g>');
    var c2 = ctx.el('card2');
    function put(y) { c2.setAttribute('transform', 'translate(21 ' + y + ')'); }
    var paper = paperBox(ctx);
    ch = chain(ctx, paper, [
      { id: 'addStep1', label: 'חבר משוואות', lines: ['(3x + y) + (x \u2212 y) = 14 + 2', '4x = 16'], after: function () { put(Y1); },
        note: 'חיברנו אגף עם אגף: ' + m('y') + ' ו־' + m(MINUS + 'y') + ' התבטלו, ונשארה משוואה אחת: ' + m('4x = 16') + '.' },
      { id: 'addStep2', label: 'חלק ב־4', lines: ['x = 4'], note: 'חילקנו שני אגפים ב־' + m('4') + ': ' + m('x = 4') + '. עוד חסר ' + m('y') + '.' },
      { id: 'addStep3', label: 'מצא את y', lines: ['y = 14 \u2212 3' + DOT + '4 = 2'], note: 'הצבנו ' + m('x = 4') + ' בראשונה: ' + m('12 + y = 14') + ', ולכן ' + m('y = 2') + '.' },
      { id: 'addStep4', label: 'בדוק בשתי המשוואות', lines: ['3' + DOT + '4 + 2 = 14', '4 \u2212 2 = 2'],
        note: 'נכון: ' + m('3 · 4 + 2 = 14') + ' וגם ' + m('4 − 2 = 2') + '. הפתרון הוא הזוג ' + m('(4, 2)') + '.' }
    ]);
    ctx.button('עצור אחרי x = 4', function () {
      ctx.sfx('error');
      ctx.note('עצרת באמצע. ' + m('x = 4') + ' הוא רק חצי מהפתרון. פתרון הוא זוג ' + m('(x, y)') + ', ולכן חייבים למצוא גם את ' + m('y') + '.');
    }, { id: 'addStop', ghost: true });
    function snap() { if (ch.stage() === 0) ch.press(1); }
    c2.addEventListener('keydown', function (ev) {
      var k = ev.key;
      if (k === 'Enter' || k === ' ' || k === 'ArrowUp') { ev.preventDefault(); snap(); }
    });
    var py = Y0;
    ctx.drag(c2, {
      move: function (x, y) { if (ch.stage() > 0) return; py = clamp(y - 28, Y1, Y0); put(py); },
      end: function () { if (ch.stage() === 0) { if (py <= 130) snap(); else { py = Y0; put(Y0); } } }
    });
    ctx.caption('המטרה: ' + m('(x, y)') + ' אחד לשתי המשוואות');
    ctx.note('חבר את שתי המשוואות: גרור את הכתומה מתחת לכחולה, או לחץ על הכפתור, או הקש Enter או רווח כשהכרטיס בפוקוס. אחר כך המשך בכפתורים לפי הסדר.');
  }

  /* ---------- scene 2: match the coefficients ---------- */
  function multScene(ctx) {
    var k = 2, ch = null;
    ctx.draw(card(28, 'x + 2y = 7', C1) + card(110, '', C2, 'multCard')
      + '<text x="201" y="196" text-anchor="middle" font-size="14" fill="' + MUTED + '" id="multHint"></text>');
    var box = paperBox(ctx, '<div class="sceneStrip"><b>מכפיל למשוואה השנייה</b>'
      + '<div class="stepper" dir="ltr">' + unit('mul', 'k', 'את המכפיל') + '</div>'
      + '<input type="range" id="mulRange" min="1" max="4" step="1" value="2" aria-label="מכפיל בין 1 ל־4" style="width:90%;max-width:320px;height:44px;margin:4px auto 0;accent-color:' + C2 + '">'
      + '<bdi class="math" dir="ltr" data-status aria-live="polite" style="font-family:Secular One,sans-serif"></bdi></div>');
    var range = box.querySelector('#mulRange');
    function paintK() {
      var node = ctx.el('multCard');
      node.querySelector('text').textContent = eq(3 * k, k, 11 * k);
      box.querySelector('[data-value="mul"]').textContent = String(k);
      range.value = String(k);
      range.setAttribute('aria-valuetext', 'מכפיל ' + k);
      var locked = ch && ch.stage() > 0;
      box.querySelector('#mulMinus').disabled = locked || k <= 1;
      box.querySelector('#mulPlus').disabled = locked || k >= 4;
      range.disabled = !!locked;
      box.querySelector('[data-status]').textContent = 'מקדם y: ' + k + ' מול 2' + (k === 2 ? ' \u2014 שווים' : '');
      ctx.caption('כופלים את כל המשוואה: ' + m(eq(3 * k, k, 11 * k)));
    }
    function setK(v) { k = clamp(v, 1, 4); ctx.sfx('tick'); paintK(); }
    box.querySelectorAll('[data-delta]').forEach(function (n) {
      n.addEventListener('click', function () { setK(k + Number(n.getAttribute('data-delta'))); });
    });
    range.addEventListener('input', function () { setK(Number(range.value)); });
    ch = chain(ctx, box.querySelector('[data-paper]'), [
      { id: 'mulStep1', label: 'חסר את הראשונה', after: paintK,
        guard: function () {
          if (k === 2) return '';
          return 'עם מכפיל ' + m(String(k)) + ' המשוואה השנייה היא ' + m(eq(3 * k, k, 11 * k)) + '. מקדם ' + m('y') + ' הוא ' + m(String(k)) + ' ובראשונה ' + m('2') + ', אז החיסור נותן ' + m(eq(3 * k - 1, k - 2, 11 * k - 7)) + ' וה־' + m('y') + ' לא נעלם. שנה את המכפיל.';
        },
        lines: ['(6x + 2y) \u2212 (x + 2y) = 22 \u2212 7', '5x = 15'],
        note: 'מקדמי ' + m('y') + ' שווים, ולכן החיסור מבטל אותו: ' + m('5x = 15') + '.' },
      { id: 'mulStep2', label: 'חלק ב־5', lines: ['x = 3'], note: 'חילקנו ב־' + m('5') + ': ' + m('x = 3') + '.' },
      { id: 'mulStep3', label: 'מצא את y ובדוק', lines: ['3 + 2y = 7', 'y = 2', '3 + 2' + DOT + '2 = 7', '3' + DOT + '3 + 2 = 11'],
        note: 'נכון: ' + m('3 + 4 = 7') + ' וגם ' + m('9 + 2 = 11') + '. הפתרון הוא ' + m('(3, 2)') + '.' }
    ]);
    ctx.button('הכפל רק את האגף השמאלי', function () {
      ctx.sfx('error');
      ctx.note('כך מקבלים ' + m('6x + 2y = 11') + ', והיא כבר לא שקולה: בזוג ' + m('(3, 2)') + ' האגף השמאלי הוא ' + m('22') + ' והימני ' + m('11') + '. כופלים את שני האגפים.');
    }, { id: 'mulLeftOnly', ghost: true });
    ctx.register('mult', box);
    paintK();
    ctx.note('בחר מכפיל בכפתורי פלוס ומינוס, בחיצים על הסליידר או בגרירה, כך ש־' + m('y') + ' יתבטל, ואז המשך בכפתורים.');
  }

  /* ---------- scene 3: substitution ---------- */
  function subScene(ctx) {
    ctx.draw(card(28, 'y = 2x \u2212 1', C1) + card(104, 'x + y = 8', C2)
      + '<g id="subPt" visibility="hidden">' + mathText(201, 200, 'הפתרון (3, 5)', 24, PAL.good).replace('direction="ltr"', 'direction="rtl"') + '</g>');
    var paper = paperBox(ctx);
    chain(ctx, paper, [
      { id: 'subStep1', label: 'הצב את y במשוואה השנייה', lines: ['x + (2x \u2212 1) = 8'],
        note: 'במשוואה השנייה החלפנו את ' + m('y') + ' ב־' + m('2x − 1') + ', ונשארה משוואה עם ' + m('x') + ' בלבד.' },
      { id: 'subStep2', label: 'כנס ופתור', lines: ['3x \u2212 1 = 8', '3x = 9', 'x = 3'], note: 'כינסנו ' + m('x + 2x = 3x') + ', הוספנו ' + m('1') + ' לשני האגפים וחילקנו ב־' + m('3') + ': ' + m('x = 3') + '.' },
      { id: 'subStep3', label: 'מצא את y', lines: ['y = 2' + DOT + '3 \u2212 1 = 5'], note: 'את ' + m('y') + ' מחשבים מהמשוואה הראשונה: ' + m('y = 5') + '.' },
      { id: 'subStep4', label: 'בדוק בשתי המשוואות', lines: ['5 = 2' + DOT + '3 \u2212 1', '3 + 5 = 8'],
        after: function () { ctx.el('subPt').setAttribute('visibility', 'visible'); },
        note: 'נכון: ' + m('2 · 3 − 1 = 5') + ' וגם ' + m('3 + 5 = 8') + '. הפתרון הוא ' + m('(3, 5)') + '.' }
    ]);
    ctx.button('הצב את y בתוך המשוואה הראשונה', function () {
      ctx.sfx('error');
      ctx.note('קיבלת ' + m('y = 2x − 1') + ' ושוב ' + m('2x − 1 = 2x − 1') + '. זה נכון תמיד, אבל ריק: אין בו מידע על ' + m('x') + '. הצב במשוואה השנייה.');
    }, { id: 'subSame', ghost: true });
    ctx.caption('מבודדים נעלם ומציבים במשוואה האחרת');
    ctx.note('לחץ על הכפתורים לפי הסדר, או עבור ביניהם ב־Tab והקש Enter או רווח. הצעד הראשון הוא להציב במשוואה השנייה.');
  }

  /* ---------- scene 4: special systems ---------- */
  function specialScene(ctx) {
    var SYS = {
      A: { e1: '2x + 3y = 12', e2: '4x + 6y = 24', lines: ['2' + DOT + '(2x + 3y) = 2' + DOT + '12', '4x + 6y = 24', '(4x + 6y) \u2212 (4x + 6y) = 24 \u2212 24', '0 = 0'], kind: 'inf' },
      B: { e1: '2x + 3y = 12', e2: '4x + 6y = 20', lines: ['2' + DOT + '(2x + 3y) = 2' + DOT + '12', '4x + 6y = 24', '(4x + 6y) \u2212 (4x + 6y) = 20 \u2212 24', '0 = ' + MINUS + '4'], kind: 'none' }
    };
    var cur = 'A', done = { A: false, B: false }, shownOf = { A: false, B: false }, got = { A: false, B: false };
    ctx.draw(card(28, '', C1, 'sp1') + card(104, '', C2, 'sp2'));
    var box = paperBox(ctx, '<div class="sceneStrip"><b>המערכת שנבחרה</b><bdi class="math" data-name dir="ltr" aria-live="polite" style="font-family:Secular One,sans-serif"></bdi></div>');
    ctx.register('sys', box);
    var paper = box.querySelector('[data-paper]');
    var btnA, btnB;
    function paint() {
      ctx.el('sp1').querySelector('text').textContent = SYS[cur].e1;
      ctx.el('sp2').querySelector('text').textContent = SYS[cur].e2;
      box.querySelector('[data-name]').textContent = cur === 'A' ? 'מערכת א' : 'מערכת ב';
      paper.innerHTML = shownOf[cur] ? SYS[cur].lines.map(function (t) { return '<bdi class="math" dir="ltr">' + t + '</bdi>'; }).join('') : '';
      btnA.setAttribute('aria-pressed', String(cur === 'A')); btnB.setAttribute('aria-pressed', String(cur === 'B'));
      btnA.textContent = (got.A ? '\u2713 ' : '') + 'מערכת א׳'; btnB.textContent = (got.B ? '\u2713 ' : '') + 'מערכת ב׳';
      ctx.caption('סיווגת ' + m(String((got.A ? 1 : 0) + (got.B ? 1 : 0))) + ' מתוך ' + m('2') + ' מערכות');
    }
    btnA = ctx.button('מערכת א׳', function () { cur = 'A'; ctx.sfx('click'); paint(); ctx.note('מערכת א׳: בצע כפל וחיסור, ואז סווג.'); }, { id: 'sysA', target: 'sys' });
    btnB = ctx.button('מערכת ב׳', function () { cur = 'B'; ctx.sfx('click'); paint(); ctx.note('מערכת ב׳: בצע כפל וחיסור, ואז סווג.'); }, { id: 'sysB' });
    ctx.button('כפול את הראשונה ב־2 וחסר', function () {
      ctx.sfx('click'); shownOf[cur] = true; paint();
      ctx.note(SYS[cur].kind === 'inf'
        ? 'התקבל ' + m('0 = 0') + ': נכון תמיד. המשוואה השנייה היא כפל של הראשונה.'
        : 'התקבל ' + m('0 = ' + MINUS + '4') + ': שקר. עכשיו סווג את המערכת.');
    }, { id: 'sysCalc' });
    var NAMES = { one: 'פתרון אחד', none: 'אין פתרון', inf: 'אינסוף פתרונות' };
    function verdict(claim) {
      var real = SYS[cur].kind;
      if (!shownOf[cur]) { ctx.sfx('error'); ctx.note('קודם כפול את המשוואה הראשונה ב־' + m('2') + ' וחסר, ואז סווג לפי התוצאה.'); return; }
      if (claim === real) {
        got[cur] = true; ctx.sfx('correct'); paint();
        ctx.note(real === 'inf'
          ? 'נכון: ' + m('0 = 0') + ' אומר שהמשוואות זהות. כל זוג שמתאים לאחת מתאים גם לשנייה, ולכן יש אינסוף פתרונות.'
          : 'נכון: ' + m('0 = ' + MINUS + '4') + ' היא סתירה. שום זוג לא יכול לקיים את שתי המשוואות, ולכן אין פתרון.', 'good');
        if (got.A && got.B && !done.A) { done.A = true; ctx.burst(16); ctx.solved(); }
        return;
      }
      ctx.sfx('error');
      if (claim === 'one') ctx.note('פתרון אחד היה מתקבל מ־' + m('x = 3') + '. כאן שני הנעלמים נעלמו, ונשארה שורה בלי ' + m('x') + ' ובלי ' + m('y') + '.');
      else if (real === 'inf') ctx.note('אין פתרון היה מתקבל מסתירה. כאן התקבל ' + m('0 = 0') + ', שנכון תמיד, ולכן יש אינסוף פתרונות.');
      else ctx.note('אינסוף פתרונות היה מתקבל מ־' + m('0 = 0') + '. כאן התקבל ' + m('0 = ' + MINUS + '4') + ', שאינו נכון אף פעם.');
    }
    ctx.button(NAMES.one, function () { verdict('one'); }, { id: 'verdictOne' });
    ctx.button(NAMES.none, function () { verdict('none'); }, { id: 'verdictNone' });
    ctx.button(NAMES.inf, function () { verdict('inf'); }, { id: 'verdictInf' });
    paint();
    ctx.note('בחר מערכת בכפתורים, בצע כפל וחיסור וסווג לפי התוצאה. הכול עובד גם עם Tab ועם Enter או רווח.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'שתי משוואות, זוג אחד', sub: 'פתרון של מערכת הוא זוג ' + m('(x, y)') + ' שמקיים את שתי המשוואות יחד.',
      tip: 'שלום, אני אליהו. שתי משוואות, זוג אחד. נמצא אותו בלי לצייר.',
      emoji: '🧩', eq: 'שתי משוואות, זוג אחד',
      note: 'דוגמה: ' + m('4x + 3y = 23') + ' ו־' + m('5x − 3y = 22') + '. מחברים: ' + m('9x = 45') + ', ' + m('x = 5') + '. מציבים: ' + m('20 + 3y = 23') + ', ' + m('y = 1') + '. הפתרון ' + m('(5, 1)') + '. בדיקה: ' + m('5 · 5 − 3 = 22') + '.',
      cue: 'מוכן לפתור בעצמך?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מחברים משוואות', sub: m('3x + y = 14') + ' ו־' + m('x − y = 2') + '. חבר אותן בגרירה, בכפתורים או במקלדת, ומצא את הזוג.',
      tip: 'כש־' + m('y') + ' ו־' + m(MINUS + 'y') + ' נפגשים, הם מתבטלים.',
      aspect: [W, 240], alt: 'שתי משוואות: 3x ועוד y שווה 14, ו־x פחות y שווה 2. אפשר לגרור את השנייה מתחת לראשונה או ללחוץ על כפתור החיבור',
      cue: 'חבר, פתור ובדוק בשתי המשוואות', cueDone: 'הזוג נבדק בשתי המשוואות. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'step1', text: 'לחץ על חבר משוואות, או גרור את הכרטיס הכתום למעלה.' }, setup: addScene
    },
    {
      mode: 'quiz', tA: 'פתור בחיבור', sub: m('x + y = 9') + ' ו־' + m('x − y = 3') + '. מצא את הזוג ' + m('(x, y)') + '.',
      tip: 'חבר את שתי המשוואות, מצא את ' + m('x') + ', ואז את ' + m('y') + '. בדוק בשתיהן.', btn: 'המשך ←',
      win: 'בדיוק. חיבור, הצבה ובדיקה.', wrongSay: 'בדוק את הזוג בשתי המשוואות ושים לב לסדר.',
      opts: [
        { t: m('(6, 3)'), c: true, f: 'נכון: ' + m('2x = 12') + ', ' + m('x = 6') + ', ' + m('y = 3') + '. ' + m('6 + 3 = 9') + ' וגם ' + m('6 − 3 = 3') + '.' },
        { t: m('(3, 6)'), f: 'החלפת סדר. בזוג קודם ' + m('x') + '. הבדיקה ' + m('3 − 6 = −3') + ' ולא ' + m('3') + '.' },
        { t: m('(6, 9)'), f: 'מצאת ' + m('x = 6') + ' ולא חישבת ' + m('y') + '; העתקת את הסכום. ' + m('6 − 9 = −3') + ', לא ' + m('3') + '.' },
        { t: m('(9, 0)'), f: 'הזוג מתאים רק ל־' + m('x + y = 9') + '. ב־' + m('x − y = 3') + ' מקבלים ' + m('9 − 0 = 9') + ', לא ' + m('3') + '.' }
      ],
      hints: ['חבר אגף עם אגף: ' + m('y') + ' ו־' + m(MINUS + 'y') + ' מתבטלים.', m('2x = 12') + '. מצא את ' + m('x') + '.', m('x = 6') + '. הצב ב־' + m('x + y = 9') + '.']
    },
    {
      mode: 'scene', tA: 'משווים מקדמים', sub: m('x + 2y = 7') + ' ו־' + m('3x + y = 11') + '. בחר מכפיל לשנייה בכפתורים, בחיצים או בגרירת הסליידר, כך ש־' + m('y') + ' יתבטל.',
      tip: 'המטרה: אותו מקדם ל־' + m('y') + ' בשתי המשוואות, ואז מחסרים.',
      aspect: [W, 220], alt: 'משוואה ראשונה x ועוד 2y שווה 7 וכרטיס שני שמציג את המשוואה 3x ועוד y שווה 11 כפול המכפיל שנבחר',
      cue: 'בחר מכפיל, חסר ופתור', cueDone: 'הזוג נמצא ונבדק. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'mult', text: 'לחץ על פלוס או מינוס, או הזז את הסליידר בחיצים, עד שמקדם y שווה ל־2.' }, setup: multScene
    },
    {
      mode: 'quiz', tA: 'פתור בחיסור', sub: m('2x + y = 11') + ' ו־' + m('x + y = 7') + '. מצא את הזוג.',
      tip: 'מקדמי ' + m('y') + ' שווים. כשהם שווים מחסרים, לא מחברים.', btn: 'המשך ←',
      win: 'מצוין. חיסור נכון שומר על הסימנים.', wrongSay: 'בדוק את הזוג בשתי המשוואות.',
      opts: [
        { t: m('(4, 3)'), c: true, f: 'נכון: ' + m('(2x + y) − (x + y) = 11 − 7') + ' נותן ' + m('x = 4') + ', ואז ' + m('y = 3') + '. ' + m('4 + 3 = 7') + '.' },
        { t: m('(6, 1)'), f: 'חיברת במקום לחסר, ' + m('2x + x') + ' במקום ' + m('2x − x') + '. הבדיקה ' + m('12 + 1 = 13') + ' ולא ' + m('11') + '.' },
        { t: m('(4, 7)'), f: 'מצאת ' + m('x = 4') + ' והעתקת את הסכום כ־' + m('y') + '. הבדיקה ' + m('8 + 7 = 15') + ' ולא ' + m('11') + '.' },
        { t: m('(3, 5)'), f: 'הזוג מתאים רק ל־' + m('2x + y = 11') + '. ב־' + m('x + y = 7') + ' מקבלים ' + m('3 + 5 = 8') + '.' }
      ],
      hints: ['מקדמי ' + m('y') + ' זהים: חסר את המשוואה השנייה מהראשונה.', m('2x − x = x') + ' ו־' + m('11 − 7 = 4') + '.', m('x = 4') + '. הצב ב־' + m('x + y = 7') + '.']
    },
    {
      mode: 'quiz', tA: 'כופלים ואז פותרים', sub: m('3x + 2y = 16') + ' ו־' + m('x − y = 2') + '. איזה זוג מקיים את שתיהן?',
      tip: 'כפול את השנייה ב־' + m('2') + ', את כל האגפים, ואז חבר.', btn: 'המשך ←',
      win: 'נכון. כפלת את שני האגפים.', wrongSay: 'כפל משנה את כל המשוואה. בדוק בשתיהן.',
      opts: [
        { t: m('(4, 2)'), c: true, f: 'נכון: ' + m('2x − 2y = 4') + ' ובחיבור ' + m('5x = 20') + ', ' + m('x = 4') + ', ' + m('y = 2') + '. ' + m('12 + 4 = 16') + '.' },
        { t: m('(3.6, 1.6)'), f: 'כפלת רק את האגף השמאלי: ' + m('2x − 2y = 2') + '. כך ' + m('5x = 18') + '; הזוג לא מתאים: ' + m('10.8 + 3.2 = 14') + ' ולא ' + m('16') + '.' },
        { t: m('(4, 6)'), f: 'בודדת ' + m('y') + ' בסימן שגוי. ' + m('3 · 4 + 2 · 6 = 24') + ', לא ' + m('16') + '.' },
        { t: m('(2, 0)'), f: 'הזוג מתאים רק ל־' + m('x − y = 2') + '. ב־' + m('3x + 2y = 16') + ' מקבלים ' + m('6') + '.' }
      ],
      hints: ['כפול את ' + m('x − y = 2') + ' ב־' + m('2') + ': ' + m('2x − 2y = 4') + '.', 'חבר עם ' + m('3x + 2y = 16') + ': ' + m('y') + ' מתבטל.', m('5x = 20') + '. מצא את ' + m('x') + ' ואז את ' + m('y') + '.']
    },
    {
      mode: 'scene', tA: 'פותרים בהצבה', sub: m('y = 2x − 1') + ' ו־' + m('x + y = 8') + '. הצב בכפתורים לפי הסדר, או עם Tab ו־Enter, ובדוק בשתי המשוואות.',
      tip: 'אחת המשוואות כבר אומרת מה שווה ' + m('y') + '. שים אותו במשוואה השנייה.',
      aspect: [W, 230], alt: 'שתי משוואות: y שווה 2x פחות 1 ו־x ועוד y שווה 8. הפתרון 3 ו־5 יופיע אחרי הבדיקה',
      cue: 'סיים את שרשרת ההצבה ובדוק', cueDone: 'הפתרון נבדק בשתי המשוואות. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'step1', text: 'התחל בהצבת ' + m('y') + ' במשוואה השנייה.' }, setup: subScene
    },
    {
      mode: 'quiz', tA: 'הצבה', sub: m('y = 3x') + ' ו־' + m('x + y = 12') + '. מצא את הזוג.',
      tip: 'הצב ' + m('3x') + ' במקום ' + m('y') + ' במשוואה השנייה.', btn: 'המשך ←',
      win: 'מצוין. הצבה במשוואה השנייה.', wrongSay: 'בדוק את הזוג בשתי המשוואות.',
      opts: [
        { t: m('(3, 9)'), c: true, f: 'נכון: ' + m('x + 3x = 12') + ', ' + m('x = 3') + ', ' + m('y = 9') + '. ' + m('9 = 3 · 3') + ' ו־' + m('3 + 9 = 12') + '.' },
        { t: m('(9, 3)'), f: 'החלפת סדר. בזוג קודם ' + m('x') + '. ב־' + m('y = 3x') + ' מקבלים ' + m('3 ≠ 27') + '.' },
        { t: m('(3, 12)'), f: 'מצאת ' + m('x = 3') + ' והעתקת את הסכום כ־' + m('y') + '. ' + m('12 ≠ 9') + ' ב־' + m('y = 3x') + '.' },
        { t: m('(6, 6)'), f: 'הזוג מתאים רק ל־' + m('x + y = 12') + '. ב־' + m('y = 3x') + ' צריך ' + m('18') + ' ולא ' + m('6') + '.' }
      ],
      hints: ['שים ' + m('3x') + ' במקום ' + m('y') + ' ב־' + m('x + y = 12') + '.', m('4x = 12') + '.', m('x = 3') + '. את ' + m('y') + ' קבל מ־' + m('y = 3x') + '.']
    },
    {
      mode: 'scene', tA: 'מערכות מיוחדות', sub: 'כפול את הראשונה ב־2, חסר, וסווג לפי התוצאה. בכפתורים, ב־Tab או ב־Enter ורווח.',
      tip: 'התוצאה ' + m('0 = 0') + ' נכונה תמיד, והתוצאה ' + m('0 = ' + MINUS + '4') + ' אינה נכונה אף פעם.',
      aspect: [W, 180], alt: 'שתי משוואות של המערכת שנבחרה: 2x ועוד 3y שווה 12, ומשוואה שנייה שמשתנה בין מערכת א למערכת ב',
      cue: 'סווג את שתי המערכות', cueDone: 'סיווגת את שתיהן. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'sys', text: 'בחר מערכת, לחץ על כפל וחיסור וסווג לפי התוצאה.' }, setup: specialScene
    },
    {
      mode: 'quiz', tA: 'כמה פתרונות?', sub: m('3x + y = 5') + ' ו־' + m('6x + 2y = 11') + '. כפול את הראשונה ב־2 וחסר.',
      tip: 'כפול את הראשונה ב־' + m('2') + ' ובדוק מה נשאר אחרי שחוסרים.', btn: 'המשך ←',
      win: 'נכון. סתירה אומרת שאין פתרון.', wrongSay: 'חשב את ' + m('11 − 10') + ' ושים לב מה קורה ל־' + m('x') + ' ול־' + m('y') + '.',
      opts: [
        { t: 'אין פתרון', c: true, f: 'נכון: ' + m('2(3x + y) = 10') + '. החיסור נותן ' + m('0 = 1') + ', סתירה. לכן אין פתרון.' },
        { t: 'אינסוף פתרונות', f: 'אינסוף פתרונות מקבלים מ־' + m('0 = 0') + '. כאן הצד הימני ' + m('11') + ' ולא ' + m('10') + ', ולכן ' + m('0 = 1') + '.' },
        { t: 'פתרון אחד', f: 'פתרון אחד מתקבל כש־' + m('x') + ' או ' + m('y') + ' נשאר. כאן שניהם התבטלו, והמקדמים פרופורציונליים.' },
        { t: m('(1, 2)'), f: 'הזוג מתאים רק ל־' + m('3x + y = 5') + '. ב־' + m('6x + 2y = 11') + ' מקבלים ' + m('10') + '.' }
      ],
      hints: ['כפול את ' + m('3x + y = 5') + ' ב־' + m('2') + ': ' + m('6x + 2y = 10') + '.', 'חסר מ־' + m('6x + 2y = 11') + ' את ' + m('6x + 2y = 10') + '.', 'נשאר ' + m('0 = 1') + '. האם זה נכון?']
    },
    {
      mode: 'quiz', tA: 'מחברת ועט', sub: '' + m('2x + y = 17') + ' ו־' + m('x + y = 11') + ', כש־' + m('x') + ' מחיר מחברת בשקלים ו־' + m('y') + ' מחיר עט. מצא את שני המחירים.',
      tip: 'חסר את המשוואות ומצא את ' + m('x') + ', אחר כך ' + m('y') + '. בדוק בשתיהן.', btn: 'לסיכום ←',
      win: 'נכון. מחברת ב־6 ₪ ועט ב־5 ₪.', wrongSay: 'חשב את שני המחירים ובדוק בשתי המשוואות.',
      opts: [
        { t: m('x = 6, y = 5'), c: true, f: 'נכון: ' + m('(2x + y) − (x + y) = 17 − 11') + ' נותן ' + m('x = 6') + ', ' + m('y = 5') + '. ' + m('12 + 5 = 17') + ' וגם ' + m('6 + 5 = 11') + '.' },
        { t: m('x = 5, y = 6'), f: 'החלפת הנעלמים. ' + m('x') + ' מחיר המחברת: ' + m('2 · 5 + 6 = 16') + ' ולא ' + m('17') + '.' },
        { t: m('x = 6, y = 11'), f: 'עצרת אחרי ' + m('x') + ' והעתקת את הסכום כ־' + m('y') + '. ' + m('12 + 11 = 23') + ', לא ' + m('17') + '.' },
        { t: m('x = 4, y = 9'), f: 'הזוג מתאים רק ל־' + m('2x + y = 17') + '. ב־' + m('x + y = 11') + ' מקבלים ' + m('13') + '.' }
      ],
      hints: ['שתי המשוואות מתארות את אותם מחירים.', m('2x + y') + ' פחות ' + m('x + y') + ' הוא ' + m('x') + '.', m('x = 6') + '. את ' + m('y') + ' קבל מ־' + m('x + y = 11') + '.']
    },
    {
      mode: 'finish', tA: 'סיימת את פתרון המערכות', sub: 'חיבור, השוואת מקדמים והצבה מובילים לאותו זוג.',
      tip: 'כל הכבוד. תמיד בודקים את הזוג בשתי המשוואות.', cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'זוג אחד שמתאים לשתי המשוואות:',
      formula: '(x, y) מקיים את שתי המשוואות'
    }
  ];

  window.NoamGame.boot({
    slug: 'systems-algebraic-solution-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חיבור משוואות', math: '(6, 3)' },
      { step: 4, name: 'חיסור משוואות', math: '(4, 3)' },
      { step: 5, name: 'השוואת מקדמים בכפל', math: '(4, 2)' },
      { step: 7, name: 'הצבה', math: '(3, 9)' },
      { step: 9, name: 'מקרים מיוחדים', math: '0 = 1' },
      { step: 10, name: 'בדיקה בשתי המשוואות', math: '(6, 5)' }
    ],
    bonus: {
      label: 'מחולל המערכות', closeLabel: 'סגור את המחולל', hint: 'בחר שיטה, ואז מצא את הזוג ובדוק אותו בשתי המשוואות.',
      setup: function (box, ctx) {
        var round = Math.floor(Math.random() * 3), sys = null, X = 0, Y = 0;
        box.innerHTML = '<div class="bTitle">מחולל המערכות</div><div class="bSub">בחר שיטה או סיווג, ואז הזן זוג ובדוק אותו בשתי המשוואות.</div>'
          + '<div class="bChip" dir="ltr" data-sys style="display:flex;flex-direction:column;gap:4px;align-items:center;font-size:19px"></div>'
          + '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:8px 0" data-methods></div>'
          + '<div class="stepper" dir="ltr">' + unit('bx', 'x', 'את x') + unit('by', 'y', 'את y') + '</div>'
          + '<div style="text-align:center;margin-top:8px"><button type="button" data-check style="min-height:44px;min-width:44px;padding:0 14px">בדוק את הזוג</button></div>'
          + '<div class="bOk" data-ok hidden aria-live="polite"></div>'
          + '<button type="button" class="bDice" data-roll style="min-height:44px;min-width:44px">מערכת חדשה ↻</button>';
        var ok = box.querySelector('[data-ok]');
        function say(html, good) { ok.hidden = false; ok.style.color = good ? PAL.good : '#b91c1c'; ok.innerHTML = html; }
        function roll() {
          var kind = ['add', 'sub', 'special'][round % 3];
          round += 1;
          var x0 = 1 + Math.floor(Math.random() * 6), y0 = 1 + Math.floor(Math.random() * 6);
          var a = 1 + Math.floor(Math.random() * 3), b = 1 + Math.floor(Math.random() * 3), c = 1 + Math.floor(Math.random() * 3);
          if (kind === 'sub' && c === a) c = a === 3 ? 2 : a + 1;
          var s;
          if (kind === 'add') s = { kind: kind, e1: [a, b, a * x0 + b * y0], e2: [c, -b, c * x0 - b * y0] };
          else if (kind === 'sub') s = { kind: kind, e1: [a, b, a * x0 + b * y0], e2: [c, b, c * x0 + b * y0] };
          else s = { kind: kind, e1: [a, b, a * x0 + b * y0], e2: [2 * a, 2 * b, 2 * (a * x0 + b * y0) + (Math.random() < 0.5 ? 0 : 3)] };
          s.real = kind === 'special' ? (s.e2[2] === 2 * s.e1[2] ? 'inf' : 'none') : kind;
          sys = s; X = 0; Y = 0;
          box.querySelector('[data-sys]').innerHTML = '<span dir="ltr">' + eq(s.e1[0], s.e1[1], s.e1[2]) + '</span><span dir="ltr">' + eq(s.e2[0], s.e2[1], s.e2[2]) + '</span>';
          ok.hidden = true;
          show();
        }
        function show() {
          box.querySelector('[data-value="bx"]').textContent = num(X);
          box.querySelector('[data-value="by"]').textContent = num(Y);
        }
        var methods = [['add', 'חיבור'], ['sub', 'חיסור'], ['none', 'אין פתרון'], ['inf', 'אינסוף פתרונות']];
        methods.forEach(function (p) {
          var b = document.createElement('button');
          b.type = 'button'; b.textContent = p[1]; b.style.minHeight = '44px'; b.style.minWidth = '44px'; b.style.padding = '0 12px';
          b.addEventListener('click', function () {
            ctx.sfx('click');
            if (p[0] === sys.real) {
              say('נכון: ' + p[1] + ' היא הבחירה המתאימה למערכת הזאת.' + (sys.kind === 'special' ? ' המערכת מיוחדת, ולכן אין זוג יחיד לבדוק.' : ' עכשיו הזן את הזוג ובדוק.'), true);
            } else if (sys.kind === 'special') {
              say('המשוואה השנייה כפולה פי 2 בצד שמאל. השווה את הצד הימני ל־' + bdi(String(2 * sys.e1[2])) + ' כדי להבחין בין אין פתרון לאינסוף.');
            } else if (p[0] === 'add' || p[0] === 'sub') {
              say('בשיטה הזאת מקדמי ' + bdi('y') + ' לא ' + (sys.kind === 'add' ? 'שווים' : 'הפוכים') + ': ' + bdi(num(sys.e1[1])) + ' ו־' + bdi(num(sys.e2[1])) + '. בחר את הפעולה שמבטלת את ' + bdi('y') + '.');
            } else {
              say('למערכת הזאת יש פתרון אחד: המקדמים אינם פרופורציונליים. בחר חיבור או חיסור.');
            }
          });
          box.querySelector('[data-methods]').appendChild(b);
        });
        function bdi(t) { return '<bdi class="math" dir="ltr">' + t + '</bdi>'; }
        box.querySelectorAll('[data-delta]').forEach(function (n) {
          n.addEventListener('click', function () {
            var which = n.id.charAt(1);
            var d = Number(n.getAttribute('data-delta'));
            if (which === 'x') X = clamp(X + d, -10, 10); else Y = clamp(Y + d, -10, 10);
            ctx.sfx('tick'); show();
          });
        });
        box.querySelector('[data-check]').addEventListener('click', function () {
          ctx.sfx('click');
          var l1 = sys.e1[0] * X + sys.e1[1] * Y, l2 = sys.e2[0] * X + sys.e2[1] * Y;
          var t1 = l1 === sys.e1[2], t2 = l2 === sys.e2[2];
          var txt = bdi(num(l1) + (t1 ? ' = ' : ' \u2260 ') + num(sys.e1[2])) + ' ו־' + bdi(num(l2) + (t2 ? ' = ' : ' \u2260 ') + num(sys.e2[2])) + '. ';
          if (t1 && t2) { ctx.sfx('correct'); say(txt + 'הזוג ' + bdi(pair(X, Y)) + ' מתאים לשתי המשוואות.', true); }
          else if (sys.kind === 'special') say(txt + 'במערכת מיוחדת אין זוג יחיד. סווג אותה בכפתורים.');
          else say(txt + (t1 || t2 ? 'הזוג מתאים רק לאחת, וזה לא פתרון.' : 'הזוג לא מתאים לאף משוואה.'));
        });
        box.querySelector('[data-roll]').addEventListener('click', function () { ctx.sfx('click'); roll(); });
        roll();
      }
    }
  });
}());
