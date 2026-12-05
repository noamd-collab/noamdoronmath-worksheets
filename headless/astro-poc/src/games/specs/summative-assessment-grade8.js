/**
 * הערכה מסכמת (כיתה ח׳) — מבחן בבניין.
 *
 * ארבע תחנות (אלגברה, ישרים, הסתברות, גאומטריה). בכל תחנה בונים "דרך פתרון"
 * מכרטיסי שלבים ואחר כך עונים על שאלה. הדרך נבנית בגרירה, בכפתורי "הקדם" ו"אחר",
 * או במקלדת (חיצים למעלה ולמטה על הכרטיס). כיסוי חלקי בלבד.
 */
(function () {
  'use strict';
  var NG = window.NoamGame;
  var P = NG.palette;
  var INK = P.ink, MAIN = P.main, SOFT = P.soft, LINE = P.line;
  var WARM = '#b45309', BAD = '#c2410c', GOOD = '#1d7a46';
  var FONT = 'Secular One, sans-serif';
  var W = 402, TOP = 12, PITCH = 54, CH = 46;
  /** Real minus sign for everything the reader sees. */
  function N(s) { return String(s).replace(/-/g, '\u2212'); }
  /** Isolated mathematics with a real minus. */
  function M(s) { return NG.m(N(s)); }
  /** Fraction written with the fraction-slash character. */
  function F(a, b) { return a + '\u2044' + b; }
  function T(x, y, str, size, fill, anchor) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + fill
      + '" text-anchor="' + (anchor || 'middle') + '" direction="ltr" font-family="' + FONT + '">' + N(str) + '</text>';
  }
  function HT(x, y, str, size, fill, anchor) {
    var he = /[\u0590-\u05FF]/.test(String(str));
    var a = anchor || 'middle';
    // Hebrew is RTL: text-anchor="end" pins the *left* edge, so a right-aligned
    // label would run out of the card. Anchor the start (right edge) instead.
    if (he && a === 'end') a = 'start';
    return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + fill
      + '" text-anchor="' + a + '" direction="' + (he ? 'rtl' : 'ltr') + '" font-family="Heebo, sans-serif" font-weight="700">' + str + '</text>';
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  var DOMAINS = ['אלגברה', 'ישרים', 'הסתברות', 'גאומטריה'];
  /** Path points per station: 2 first try, 1 second try, 0 when the solution was shown. */
  var pathPts = [null, null, null, null];

  /* ---------- the solution-path builder (all four stations) ---------- */
  function pathScene(cfg) {
    return function (ctx) {
      var n = cfg.cards.length, order = cfg.start.slice(), sel = 0, wrongs = 0, done = false;
      var s = '<style>.cd:focus{outline:none}.cd:focus-visible rect.bx{stroke:' + WARM + ';stroke-width:5}</style>';
      cfg.cards.forEach(function (c, i) {
        s += '<g id="c' + i + '" class="cd" tabindex="0" role="button" aria-pressed="false" style="cursor:grab">'
          + '<rect class="bx" x="14" y="0" width="374" height="' + CH + '" rx="10" fill="' + SOFT + '" stroke="' + LINE + '" stroke-width="2"/>'
          + HT(376, 15, c.l, 12, MAIN, 'end')
          + T(201, 36, c.m, c.sz || 16, INK, 'middle') + '</g>';
      });
      ctx.draw(s);
      function layout() {
        cfg.cards.forEach(function (c, i) {
          var pos = order.indexOf(i), g = ctx.el('c' + i), r = g.querySelector('rect');
          g.setAttribute('transform', 'translate(0 ' + (TOP + pos * PITCH) + ')');
          g.setAttribute('aria-pressed', String(i === sel));
          g.setAttribute('aria-label', 'מקום ' + (pos + 1) + ' מתוך ' + n + ': ' + c.l + '. חצי מעלה ומטה מזיזים את הכרטיס');
          r.setAttribute('fill', done ? '#e4f4ea' : (i === sel ? '#fff4e0' : SOFT));
          r.setAttribute('stroke', done ? GOOD : (i === sel ? WARM : LINE));
        });
      }
      function place(idx, to) {
        var from = order.indexOf(idx);
        to = clamp(to, 0, n - 1);
        if (done || from === to) return;
        order.splice(from, 1); order.splice(to, 0, idx);
        sel = idx; ctx.sfx('tick'); layout();
        ctx.note('הכרטיס "' + cfg.cards[idx].l + '" במקום ' + (to + 1) + ' מתוך ' + n + '.');
      }
      function check() {
        if (done) return;
        var k, first = -1;
        for (k = 0; k < n; k++) { if (order[k] !== k) { first = k; break; } }
        if (first < 0) {
          done = true; pathPts[cfg.d] = wrongs === 0 ? 2 : 1; sel = -1; layout();
          ctx.sfx('correct'); ctx.burst(16);
          ctx.note(cfg.ok + ' דרך: ' + pathPts[cfg.d] + ' מתוך 2 נקודות.', 'good');
          ctx.say(cfg.say, { mood: 'happy', attn: true });
          ctx.solved();
          return;
        }
        wrongs++; ctx.sfx('error');
        if (wrongs >= 2) {
          done = true; pathPts[cfg.d] = 0; sel = -1;
          order = cfg.cards.map(function (c, i) { return i; }); layout();
          ctx.note('הדרך המלאה מוצגת עכשיו. התחנה מסומנת "לא נשלט", ודרך: 0 מתוך 2 נקודות. ' + cfg.full, 'bad');
          ctx.solved();
          return;
        }
        ctx.note(cfg.cards[order[first]].why + ' (טעות ' + wrongs + ' מתוך 2, אחריה תוצג הדרך המלאה.)', 'bad');
      }
      cfg.cards.forEach(function (c, i) {
        var g = ctx.el('c' + i);
        g.addEventListener('focus', function () { if (!done) { sel = i; layout(); } });
        g.addEventListener('keydown', function (e) {
          var k = e.key;
          if (k === 'ArrowUp') { e.preventDefault(); place(i, order.indexOf(i) - 1); }
          else if (k === 'ArrowDown') { e.preventDefault(); place(i, order.indexOf(i) + 1); }
          else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (!done) { sel = i; layout(); } }
        });
        ctx.drag(g, {
          start: function () { if (!done) { sel = i; layout(); } },
          move: function (x, y) { if (sel === i) place(i, Math.floor((y - TOP) / PITCH)); }
        });
        ctx.register('card' + i, g);
      });
      ctx.button('הקדם ↑', function () { if (sel >= 0) place(sel, order.indexOf(sel) - 1); }, { ghost: true, target: 'up' });
      ctx.button('אחר ↓', function () { if (sel >= 0) place(sel, order.indexOf(sel) + 1); }, { ghost: true, target: 'down' });
      ctx.button('בדוק את הדרך', check, { target: 'chk' });
      layout();
      ctx.note('בחר כרטיס (לחיצה או Tab), ואז גרור אותו, לחץ "הקדם" ו"אחר", או השתמש בחיצים למעלה ולמטה.');
    };
  }

  var s1 = pathScene({
    d: 0, start: [2, 0, 3, 1],
    cards: [
      { l: 'פותחים סוגריים', m: '3x - 6 + 5 = 2x + 9', why: 'הכרטיס הזה לא פותח את הסוגריים, ולכן הוא לא יכול לפתוח. קודם מכפילים ' + M('3(x - 2)') + ' ומקבלים ' + M('3x - 6') + '.' },
      { l: 'מכנסים איברים דומים', m: '3x - 1 = 2x + 9', why: 'כינוס ' + M('-6 + 5 = -1') + ' אפשרי רק אחרי שהסוגריים נפתחו. הקדם את פתיחת הסוגריים.' },
      { l: 'מעבירים אגפים', m: 'x = 10', why: 'התשובה ' + M('x = 10') + ' באה אחרי הכינוס, לא לפניו. כל שלב נשען על הקודם.' },
      { l: 'בדיקה בהצבה', m: '3·8 + 5 = 29 = 2·10 + 9', sz: 14, why: 'בדיקה בהצבה היא תמיד האחרונה, כי היא צריכה את ' + M('x = 10') + '.' }
    ],
    ok: 'הדרך נכונה: פתיחה, כינוס, העברה והצבה. בהצבה יוצא ' + M('29') + ' בשני האגפים.',
    full: 'סדר נכון: ' + M('3x - 6 + 5 = 2x + 9') + ', אחר כך ' + M('3x - 1 = 2x + 9') + ', אחר כך ' + M('x = 10') + ', ובסוף הצבה.',
    say: 'דרך מסודרת מראה הבנה, וההצבה סוגרת את העניין.'
  });
  var s2 = pathScene({
    d: 1, start: [3, 1, 0, 2],
    cards: [
      { l: 'קוראים שתי נקודות רשת', m: '(0, 1)  ,  (2, 5)', why: 'עוד לא קראנו נקודות על צמתי הרשת. בלי שתי נקודות אין שיפוע. מתחילים ב־' + M('(0, 1)') + ' וב־' + M('(2, 5)') + '.' },
      { l: 'שיפוע: Δy ÷ Δx', m: 'm = 4 ÷ 2 = 2', why: 'השיפוע הוא שינוי הגובה חלקי שינוי הרוחב, ' + M('4 ÷ 2') + ', ולא ההפך. והוא מחושב מהנקודות, ולכן אחריהן.' },
      { l: 'חיתוך עם ציר y', m: 'b = 1', why: 'החיתוך נקרא מהנקודה ' + M('(0, 1)') + ' שעל ציר ' + M('y') + ', ולכן הוא בא אחרי השיפוע ולפני המשוואה.' },
      { l: 'כותבים משוואה', m: 'y = 2x + 1', why: 'המשוואה ' + M('y = 2x + 1') + ' מורכבת משיפוע וחיתוך, ולכן היא האחרונה.' }
    ],
    ok: 'הדרך נכונה. בדיקה: ב־' + M('x = 2') + ' מקבלים ' + M('2·2 + 1 = 5') + ', והנקודה ' + M('(2, 5)') + ' על הישר.',
    full: 'סדר נכון: שתי נקודות רשת, שיפוע ' + M('4 ÷ 2 = 2') + ', חיתוך ' + M('1') + ', ואז ' + M('y = 2x + 1') + '.',
    say: 'שיפוע הוא שינוי גובה חלקי שינוי רוחב, בסדר הזה.'
  });
  var s3 = pathScene({
    d: 2, start: [1, 3, 0, 2],
    cards: [
      { l: 'ראשון אדום (3 מתוך 5)', m: F(3, 5), why: 'ההסתברות לכדור הראשון באה ראשונה, כי המכנה של השני תלוי בה.' },
      { l: 'שני אדום, בלי החזרה', m: F(2, 4), why: 'בלי החזרה נשארו 4 כדורים ו־2 אדומים, אבל אפשר לכתוב זאת רק אחרי הכדור הראשון.' },
      { l: 'כופלים', m: F(3, 5) + ' · ' + F(2, 4) + ' = ' + F(6, 20), why: 'כפל בא אחרי ששני הגורמים כתובים. אי אפשר לכפול לפני שיש מה לכפול.' },
      { l: 'מצמצמים', m: F(6, 20) + ' = ' + F(3, 10), why: 'צמצום הוא השלב האחרון: ' + M(F(6, 20)) + ' מצטמצם ל־' + M(F(3, 10)) + ' רק אחרי הכפל.' }
    ],
    ok: 'הדרך נכונה. בלי החזרה התוצאה ' + M(F(3, 10)) + '. עם החזרה היא הייתה ' + M(F(9, 25)) + '.',
    full: 'סדר נכון: ' + M(F(3, 5)) + ', אחר כך ' + M(F(2, 4)) + ', כפל ' + M(F(6, 20)) + ', וצמצום ל־' + M(F(3, 10)) + '.',
    say: 'בלי החזרה המכנה קטן, וזה מה ששונה מעם החזרה.'
  });
  var s4 = pathScene({
    d: 3, start: [3, 0, 2, 1],
    cards: [
      { l: 'סכום הזוויות הוא 180°', m: '(2x + 10) + (x + 20) + (3x - 30) = 180', sz: 12, why: 'קודם כותבים משוואה לסכום הזוויות. בלי משוואה אי אפשר לכנס.' },
      { l: 'מכנסים: 10 + 20 − 30 = 0', m: '6x = 180', why: 'כינוס ' + M('6x = 180') + ' בא רק אחרי שכתבנו את המשוואה.' },
      { l: 'פותרים', m: 'x = 30', why: 'הפתרון ' + M('x = 30') + ' בא אחרי הכינוס ' + M('6x = 180') + '.' },
      { l: 'מחשבים ובודקים את הזוויות', m: '70° + 50° + 60° = 180°', why: 'חישוב הזוויות ובדיקת הסכום הם האחרונים, כי צריך את ' + M('x = 30') + '.' }
    ],
    ok: 'הדרך נכונה. הזוויות הן ' + M('70°') + ', ' + M('50°') + ' ו־' + M('60°') + ', וסכומן ' + M('180°') + '.',
    full: 'סדר נכון: משוואת הסכום, ' + M('6x = 180') + ', ' + M('x = 30') + ', ואז הזוויות ' + M('70°') + ', ' + M('50°') + ', ' + M('60°') + '.',
    say: 'בדיקת הסכום ב־180 מוכיחה שהפתרון נכון.'
  });

  /** Where points were lost, shown at the end of the last station. */
  function summaryScene(ctx) {
    s4(ctx);
    var base = ctx.note;
    ctx.note = function (text, tone) {
      var parts = pathPts.map(function (p, i) {
        return DOMAINS[i] + ': ' + (p === null ? 'עוד לא' : p + ' מתוך 2');
      });
      base(text + (tone === 'good' || /לא נשלט/.test(text) ? ' איפה איבדתי נקודות בדרך? ' + parts.join(' · ') + '.' : ''), tone);
    };
  }

  var steps = [
    {
      mode: 'intro', tA: 'מבחן בבניין', tM: N('3(x - 2) + 5'), tB: ' = 2x + 9',
      sub: 'ארבע תחנות: אלגברה, ישרים, הסתברות וגאומטריה. בכל אחת בונים דרך פתרון ועונים על שאלה.',
      tip: 'שלום, אני אליהו. במבחן מסכם הדרך מראה הבנה, ולכן נבנה אותה מכרטיסים. אפשר בגרירה, בכפתורי המסך או במקלדת.',
      emoji: '📝', eq: M('3(x - 2) + 5 = 2x + 9'),
      note: 'ארבע שאלות מייצגות אינן מחליפות מבחן של 14 שאלות. הדפים להדפסה נשארים הכיסוי המלא.',
      cue: 'לחץ כדי להתחיל', btn: 'לתחנה הראשונה ←'
    },
    {
      mode: 'scene', tA: 'תחנה 1: אלגברה',
      sub: 'סדרו את שלבי הפתרון של ' + M('3(x - 2) + 5 = 2x + 9') + '. גרירה, כפתורי הקדם ואחר, או חיצים למעלה ולמטה על הכרטיס. אחר כך "בדוק את הדרך".',
      tip: 'קודם פותחים סוגריים, אחר כך מכנסים, מעבירים אגפים ובודקים בהצבה.',
      cue: 'סדר את הכרטיסים ובדוק', cueDone: 'הדרך נבנתה. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 232], alt: 'ארבעה כרטיסי שלבים של פתרון משוואה, מסודרים אנכית, ואפשר להחליף ביניהם',
      nudge: { target: 'down', text: 'בחר כרטיס ולחץ אחר או הקדם, או גרור אותו.' },
      setup: s1
    },
    {
      mode: 'quiz', tA: 'פתרו ', tM: N('3(x - 2) + 5 = 2x + 9'), tB: '.',
      sub: 'עכשיו התשובה. אפשר להיעזר בשלבים שבנית.',
      tip: 'פתחו סוגריים נכון: כל איבר בסוגריים מוכפל ב־3.',
      btn: 'המשך ←', win: 'נכון. ' + M('3x - 6 + 5 = 3x - 1') + ', ואז ' + M('x = 10') + '.',
      wrongSay: 'הצב את התשובה במשוואה ובדוק אם שני האגפים שווים.',
      opts: [
        { t: 'x = 10', c: true, f: M('3x - 1 = 2x + 9') + ' ולכן ' + M('x = 10') + '. הצבה: ' + M('3·8 + 5 = 29') + ' ו־' + M('2·10 + 9 = 29') + '.' },
        { t: 'x = 6', f: 'לא הכפלת את ' + M('-2') + ' ב־' + M('3') + ': כתבת ' + M('3x - 2 + 5') + ' במקום ' + M('3x - 6 + 5') + '.' },
        { t: 'x = 20', f: 'הפכת את סימן ה־' + M('5') + ' וקיבלת ' + M('3x - 11 = 2x + 9') + '. ' + M('-6 + 5') + ' הוא ' + M('-1') + '.' },
        { t: 'x = -10', f: 'הגעת ל־' + M('-10 = -x') + ' וכתבת ' + M('x = -10') + '. חלוקה ב־' + M('-1') + ' נותנת ' + M('x = 10') + '.' }
      ],
      hints: ['כמה זה ' + M('3(x - 2)') + '?', M('3x - 1 = 2x + 9') + '. העבר את ' + M('2x') + ' ואת ' + M('-1') + '.']
    },
    {
      mode: 'scene', tA: 'תחנה 2: ישרים',
      sub: 'בנו את הדרך לישר שעובר ב־' + M('(0, 1)') + ' וב־' + M('(2, 5)') + '. גרירה, כפתורים או חיצים. נקודות נקראות רק מצמתי רשת.',
      tip: 'שתי נקודות, שיפוע, חיתוך, ואז משוואה.',
      cue: 'סדר את הכרטיסים ובדוק', cueDone: 'הדרך נבנתה. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 232], alt: 'ארבעה כרטיסי שלבים למציאת משוואת ישר משתי נקודות, מסודרים אנכית',
      nudge: { target: 'down', text: 'בחר כרטיס ולחץ אחר או הקדם, או גרור אותו.' },
      setup: s2
    },
    {
      mode: 'quiz', tA: 'ישר עובר ב־', tM: N('(0, 1)'), tB: ' וב־(2, 5). מהי משוואתו?',
      sub: 'שיפוע הוא שינוי בגובה חלקי שינוי ברוחב.',
      tip: 'הנקודה ' + M('(0, 1)') + ' נמצאת על ציר ' + M('y') + '.',
      btn: 'המשך ←', win: 'נכון. שיפוע ' + M('4 ÷ 2 = 2') + ', חיתוך ' + M('1') + '.',
      wrongSay: 'הצב את ' + M('x = 2') + ' במשוואה שבחרת ובדוק אם יוצא ' + M('5') + '.',
      opts: [
        { t: 'y = 2x + 1', c: true, f: M('m = 4 ÷ 2 = 2') + ', חיתוך ' + M('1') + '. הצבה: ' + M('2·2 + 1 = 5') + '.' },
        { t: 'y = 0.5x + 1', f: 'הפכת את יחס השיפוע: ' + M('2 ÷ 4') + ' במקום ' + M('4 ÷ 2') + '. הגובה בחלק העליון.' },
        { t: 'y = 4x + 1', f: 'לקחת רק את שינוי הגובה ' + M('4') + ' בלי לחלק בשינוי הרוחב ' + M('2') + '. הצבה: ' + M('4·2 + 1 = 9') + ', לא ' + M('5') + '.' },
        { t: 'y = 2x + 5', f: 'לקחת את ' + M('5') + ' מהנקודה ' + M('(2, 5)') + ' שאינה על ציר ' + M('y') + '. החיתוך הוא ' + M('1') + '.' }
      ],
      hints: ['מה השיפוע בין שתי הנקודות?', 'החיתוך הוא ערך ' + M('y') + ' כש־' + M('x = 0') + '.']
    },
    {
      mode: 'scene', tA: 'תחנה 3: הסתברות',
      sub: 'בשק 3 כדורים אדומים ו־2 כחולים. מוציאים שניים בלי החזרה. סדרו את הדרך בגרירה, בכפתורים או בחיצים.',
      tip: 'בלי החזרה אחרי הכדור הראשון נשארים 4 כדורים בשק.',
      cue: 'סדר את הכרטיסים ובדוק', cueDone: 'הדרך נבנתה. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 232], alt: 'ארבעה כרטיסי שלבים לחישוב הסתברות לשני כדורים אדומים בלי החזרה, מסודרים אנכית',
      nudge: { target: 'down', text: 'בחר כרטיס ולחץ אחר או הקדם, או גרור אותו.' },
      setup: s3
    },
    {
      mode: 'quiz', tA: 'שק עם 3 אדומים ו־2 כחולים. מוציאים שניים בלי החזרה. מה ההסתברות ששניהם אדומים?',
      sub: 'ההסתברות של הכדור השני תלויה במה שנשאר בשק.',
      tip: 'אחרי כדור אדום ראשון נשארו 4 כדורים, ובהם 2 אדומים.',
      btn: 'המשך ←', win: 'נכון. ' + M(F(3, 5) + ' · ' + F(2, 4) + ' = ' + F(3, 10)) + '.',
      wrongSay: 'כמה כדורים נשארו בשק אחרי שהוצא הראשון?',
      opts: [
        { t: F(3, 10), c: true, f: M(F(3, 5) + ' · ' + F(2, 4) + ' = ' + F(6, 20) + ' = ' + F(3, 10)) + '.' },
        { t: F(9, 25), f: 'זה החישוב עם החזרה: ' + M(F(3, 5) + ' · ' + F(3, 5)) + '. כאן בלי החזרה, המכנה השני הוא ' + M('4') + '.' },
        { t: F(3, 5), f: 'חישבת רק את הכדור הראשון. צריך להכפיל גם בהסתברות השנייה.' },
        { t: F(2, 5), f: 'ספרת את הכחולים: ' + M(F(2, 5)) + ' היא ההסתברות לכדור כחול, לא ששניהם אדומים.' }
      ],
      hints: ['כמה כדורים אדומים נשארו אחרי הראשון?', 'הכפל את שתי ההסתברויות.']
    },
    {
      mode: 'scene', tA: 'תחנה 4: גאומטריה',
      sub: 'זוויות משולש: ' + M('2x + 10') + ', ' + M('x + 20') + ', ' + M('3x - 30') + '. סדרו את הדרך בגרירה, בכפתורים או בחיצים.',
      tip: 'סכום הזוויות במשולש הוא 180 מעלות. מתחילים במשוואה.',
      cue: 'סדר את הכרטיסים ובדוק', cueDone: 'הדרך נבנתה. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 232], alt: 'ארבעה כרטיסי שלבים לפתרון זוויות משולש לפי סכום 180 מעלות, מסודרים אנכית',
      nudge: { target: 'down', text: 'בחר כרטיס ולחץ אחר או הקדם, או גרור אותו.' },
      setup: summaryScene
    },
    {
      mode: 'quiz', tA: 'זוויות משולש: ', tM: N('2x + 10'), tB: ', x + 20, 3x − 30. מהו x?',
      sub: 'סכום הזוויות במשולש הוא 180°.',
      tip: 'כנסו את האיברים עם x ואת המספרים בנפרד.',
      btn: 'לסיכום ←', win: 'נכון. ' + M('6x = 180') + ' ולכן ' + M('x = 30') + '.',
      wrongSay: 'חשב את שלוש הזוויות וחבר: האם הסכום 180?',
      opts: [
        { t: 'x = 30', c: true, f: M('2x + x + 3x = 6x') + ', ' + M('10 + 20 - 30 = 0') + ', ' + M('6x = 180') + '. הזוויות: ' + M('70°') + ', ' + M('50°') + ', ' + M('60°') + '.' },
        { t: 'x = 20', f: 'חילקת ' + M('180 ÷ 9') + ', אבל סכום המקדמים הוא ' + M('2 + 1 + 3 = 6') + '.' },
        { t: 'x = 36', f: 'חילקת ' + M('180 ÷ 5') + ' ושכחת מקדם. סכום המקדמים הוא ' + M('6') + '.' },
        { t: 'x = 60', f: M('60°') + ' היא הזווית ' + M('3x - 30') + ', לא הערך של ' + M('x') + '. ' + M('x = 30') + '.' }
      ],
      hints: ['כתוב משוואה: סכום שלוש הזוויות שווה 180.', M('10 + 20 - 30') + ' הוא כמה?']
    },
    {
      mode: 'finish', tA: 'סיימת את המבחן',
      sub: 'דרך ואחר כך תשובה. ארבע תחנות מייצגות אינן כיסוי מלא, והטבלה מראה איפה כדאי להמשיך לתרגל.',
      tip: 'כל הכבוד. במבחן כתבו דרך, כי היא מראה הבנה וגם מקבלת ניקוד.',
      cue: 'אפשר לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'כלל המבחן: כותבים דרך, ואז תשובה. למשל:',
      formula: M('6x = 180  →  x = 30')
    }
  ];
  window.NoamGame.boot({
    slug: 'summative-assessment-grade8',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'משוואה עם סוגריים', math: N('3(x - 2) + 5 = 2x + 9') },
      { step: 4, name: 'משוואת ישר משתי נקודות', math: N('y = 2x + 1') },
      { step: 6, name: 'הסתברות בלי החזרה', math: F(3, 5) + ' · ' + F(2, 4) },
      { step: 8, name: 'זוויות משולש ומשוואה', math: N('6x = 180') }
    ],
    bonus: {
      label: 'חלוקה ביחס 🧮',
      closeLabel: 'סגור את הבונוס',
      hint: 'חלקו 600 שקלים ביחס 1 : 2 : 3. קודם בחרו כמה חלקים יש בסך הכול.',
      setup: function (box, ctx) {
        box.innerHTML = '<div class="bTitle">חלוקה ביחס</div>'
          + '<div class="bSub">600 שקלים מתחלקים ביחס <span dir="ltr">1 : 2 : 3</span>. כמה חלקים יש בסך הכול?</div>'
          + '<div class="bForms" style="display:flex;gap:8px;justify-content:center">'
          + '<button type="button" class="bDice" data-p="5" style="min-width:48px;min-height:48px">5</button>'
          + '<button type="button" class="bDice" data-p="6" style="min-width:48px;min-height:48px">6</button>'
          + '<button type="button" class="bDice" data-p="7" style="min-width:48px;min-height:48px">7</button></div>'
          + '<div class="bSub" data-out aria-live="polite"></div>';
        var out = box.querySelector('[data-out]');
        Array.prototype.forEach.call(box.querySelectorAll('[data-p]'), function (b) {
          b.addEventListener('click', function () {
            var p = Number(b.getAttribute('data-p'));
            if (p === 6) {
              ctx.sfx('correct');
              out.innerHTML = 'נכון: שישה חלקים. חלק אחד הוא ' + M('600 ÷ 6 = 100') + ', ולכן ' + M('100') + ', ' + M('200') + ', ' + M('300') + ' ₪.';
            } else {
              ctx.sfx('error');
              out.innerHTML = p === 5 ? 'חיברת ' + M('1 + 2 + 2') + ' או דילגת על חלק. סכום החלקים הוא ' + M('1 + 2 + 3 = 6') + '.' : 'ספרת חלק מיותר. סכום החלקים הוא ' + M('1 + 2 + 3 = 6') + '.';
            }
          });
        });
      }
    }
  });
}());
