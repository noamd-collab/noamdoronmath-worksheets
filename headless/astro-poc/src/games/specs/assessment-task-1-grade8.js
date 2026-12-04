/**
 * משימת הערכה 1 (כיתה ח׳) — תחנות עם כרטיס אבחון.
 *
 * ארבע תחנות מייצגות: פיתגורס, שינוי באחוזים, מעגל וזוויות בין מקבילים.
 * בכל תחנה בוחרים קודם כלי (כרטיס), ורק אחר כך מחשבים בעזרת מדרגות ערך.
 * כל אינטראקציה עובדת בגרירה, בכפתורי מסך ובמקלדת.
 * כיסוי חלקי: יחס, קנה מידה ומשוואות נשארים לדפי העבודה.
 */
(function () {
  'use strict';
  var NG = window.NoamGame;
  var P = NG.palette;
  var INK = P.ink, MAIN = P.main, SOFT = P.soft, LINE = P.line;
  var WARM = '#f59e0b', BAD = '#c2410c', GOOD = '#1d7a46';
  var FONT = 'Secular One, sans-serif';
  var W = 402;
  /** Real minus sign for everything the reader sees. */
  function N(s) { return String(s).replace(/-/g, '\u2212'); }
  /** Isolated mathematics with a real minus. */
  function M(s) { return NG.m(N(s)); }
  /** LTR SVG text. */
  function T(x, y, str, size, fill, anchor, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + fill
      + '" text-anchor="' + (anchor || 'middle') + '" direction="ltr" font-family="' + FONT + '">' + N(str) + '</text>';
  }
  /** Hebrew SVG text. */
  function HT(x, y, str, size, fill, anchor, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + fill
      + '" text-anchor="' + (anchor || 'middle') + '" font-family="Heebo, sans-serif" font-weight="700">' + str + '</text>';
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  var FOCUS = '<style>.vh:focus{outline:none}.vh:focus-visible rect.vr{stroke:' + INK + ';stroke-width:4}</style>';

  /* ---------- the diagnostic-card station, shared by the four scenes ---------- */
  var SX0 = 71, SX1 = 331, SY = 192;
  function station(cfg) {
    return function (ctx) {
      var stage = 0, cur = cfg.start, done = false, valBtns = [];
      function vx() { return SX0 + (SX1 - SX0) * (cur - cfg.lo) / (cfg.hi - cfg.lo); }
      function paint() {
        var s = FOCUS + cfg.draw();
        s += '<line x1="20" y1="148" x2="382" y2="148" stroke="' + LINE + '" stroke-width="2"/>';
        s += HT(201, 168, stage === 0 ? 'שלב 1: בחרו כלי' : cfg.ask, 14, stage === 0 ? WARM : MAIN, 'middle');
        if (stage > 0) {
          s += '<g id="val" class="vh" tabindex="0" role="slider" aria-valuemin="' + cfg.lo + '" aria-valuemax="' + cfg.hi
            + '" aria-valuenow="' + cur + '" aria-label="' + cfg.label + '" style="cursor:ew-resize">'
            + '<rect id="valH" x="' + (SX0 - 10) + '" y="' + (SY - 34) + '" width="' + (SX1 - SX0 + 20) + '" height="58" rx="12" fill="transparent"/>'
            + '<line x1="' + SX0 + '" y1="' + (SY + 18) + '" x2="' + SX1 + '" y2="' + (SY + 18) + '" stroke="' + LINE + '" stroke-width="4" stroke-linecap="round"/>'
            + '<rect id="valR" class="vr" x="' + (vx() - 44) + '" y="' + (SY - 24) + '" width="88" height="40" rx="10" fill="' + MAIN + '" stroke="#fff" stroke-width="2"/>'
            + T(vx(), SY + 4, cfg.fmt(cur), 20, '#fff', 'middle', 'valT') + '</g>';
        }
        ctx.draw(s);
        if (stage > 0) {
          ctx.el('val').addEventListener('keydown', onKey);
          ctx.drag(ctx.el('val'), { move: function (x) { setVal(Math.round(cfg.lo + (x - SX0) / (SX1 - SX0) * (cfg.hi - cfg.lo))); } });
          ctx.register('val', ctx.el('val'));
        }
      }
      function showVal() {
        var x = vx();
        ctx.el('valR').setAttribute('x', x - 44);
        ctx.el('valT').setAttribute('x', x);
        ctx.el('valT').textContent = N(cfg.fmt(cur));
        ctx.el('val').setAttribute('aria-valuenow', cur);
        ctx.caption(cfg.cap(cur));
      }
      function setVal(n) {
        n = clamp(n, cfg.lo, cfg.hi);
        if (n !== cur) { cur = n; ctx.sfx('tick'); showVal(); }
      }
      function onKey(e) {
        var k = e.key, d = 0;
        if (k === 'ArrowRight' || k === 'ArrowUp') d = 1;
        else if (k === 'ArrowLeft' || k === 'ArrowDown') d = -1;
        else if (k === 'PageUp') d = 10;
        else if (k === 'PageDown') d = -10;
        else if (k === 'Home') { e.preventDefault(); setVal(cfg.lo); return; }
        else if (k === 'End') { e.preventDefault(); setVal(cfg.hi); return; }
        else if (k === 'Enter' || k === ' ') { e.preventDefault(); check(); return; }
        else return;
        e.preventDefault();
        setVal(cur + d);
      }
      function check() {
        if (stage === 0 || done) return;
        if (cur === cfg.answer) {
          done = true; ctx.sfx('correct'); ctx.burst(16);
          ctx.note(cfg.good, 'good');
          ctx.say(cfg.say, { mood: 'happy', attn: true });
          ctx.solved();
        } else {
          ctx.sfx('error');
          ctx.note(cfg.wrong(cur), 'bad');
        }
      }
      function pickTool(t) {
        if (stage > 0) return;
        if (!t.ok) { ctx.sfx('error'); ctx.note(t.f, 'bad'); return; }
        stage = 1; ctx.sfx('correct');
        paint(); showVal();
        valBtns.forEach(function (b) { b.hidden = false; b.style.display = ''; });
        ctx.note(t.f + ' עכשיו מחשבים: ' + cfg.how, 'good');
      }
      cfg.tools.forEach(function (t, i) {
        ctx.button(t.label, function () { pickTool(t); }, { target: i === 0 ? 'tool0' : undefined });
      });
      [['\u221210', -10, 'm10'], ['\u22121', -1, 'm1'], ['+1', 1, 'p1'], ['+10', 10, 'p10']].forEach(function (o) {
        var b = ctx.button(o[0], function () { setVal(cur + o[1]); }, { ghost: true, target: o[2] });
        b.hidden = true; b.style.display = 'none'; valBtns.push(b);
      });
      var cb = ctx.button('בדיקה', check, { target: 'chk' });
      cb.hidden = true; cb.style.display = 'none'; valBtns.push(cb);
      paint();
      ctx.note('קודם בוחרים כרטיס כלי (כפתור, או Tab ו־Enter). רק אחר כך מחשבים.');
    };
  }

  /* ---------- scene 1: Pythagoras (find the hypotenuse) ---------- */
  var pyth = station({
    lo: 0, hi: 30, start: 5, label: 'אורך היתר בסנטימטרים. מזיזים בגרירה, בכפתורי מינוס עשר, מינוס אחד, פלוס אחד ופלוס עשר, או בחיצים',
    fmt: function (v) { return String(v); }, cap: function (v) { return M('c = ' + v); },
    ask: 'שלב 2: אורך היתר',
    how: 'מזיזים את הערך עד שמקבלים את אורך היתר, ובודקים.',
    answer: 10,
    draw: function () {
      return '<polygon points="90,126 210,126 90,36" fill="' + SOFT + '" stroke="' + INK + '" stroke-width="2.5"/>'
        + '<rect x="90" y="110" width="16" height="16" fill="none" stroke="' + INK + '" stroke-width="2"/>'
        + T(150, 142, '8', 16, MAIN, 'middle') + T(78, 84, '6', 16, MAIN, 'end') + T(164, 74, '?', 20, WARM, 'start')
        + HT(300, 70, 'היתר מול הזווית הישרה', 13, WARM, 'middle');
    },
    tools: [
      { label: 'מחברים ריבועי ניצבים', ok: true, f: 'נכון. היתר מול הזווית הישרה, ולכן מחברים את ריבועי שני הניצבים.' },
      { label: 'מחסרים ריבועים', ok: false, f: 'מחסרים רק כשמחפשים ניצב. כאן היתר הוא הנעלם, אז מה עושים לשני הריבועים?' },
      { label: 'מחברים את אורכי הניצבים', ok: false, f: 'חיבור אורכים אינו משפט פיתגורס. היתר מוצאים מחיבור הריבועים ואחר כך שורש.' }
    ],
    wrong: function (v) {
      if (v === 14) return 'חיברת את הניצבים: ' + M('6 + 8 = 14') + '. אבל מחברים ריבועים ומוציאים שורש.';
      if (v === 28) return 'זה הסכום ' + M('6 + 8') + ' כפול שתיים. חבר ' + M('6²') + ' ו־' + M('8²') + ' ואז הוצא שורש.';
      return 'בדוק: ' + M('6² + 8² = 36 + 64 = 100') + '. איזה מספר בריבוע נותן ' + M('100') + '?';
    },
    good: 'נכון. ' + M('6² + 8² = 36 + 64 = 100') + ' ו־' + M('√100 = 10') + ' ס״מ.',
    say: 'קודם זיהינו את היתר, אחר כך חיברנו ריבועים. זה סדר העבודה.'
  });

  /* ---------- scene 2: percentage changes as multipliers ---------- */
  var pct = station({
    lo: 250, hi: 450, start: 350, label: 'המחיר הסופי בשקלים. מזיזים בגרירה, בכפתורי מינוס עשר, מינוס אחד, פלוס אחד ופלוס עשר, או בחיצים',
    fmt: function (v) { return String(v); }, cap: function (v) { return M('300 · ? = ' + v); },
    ask: 'שלב 2: המחיר הסופי בשקלים',
    how: 'מחיר התחלה 300 ₪ כפול המכפיל המשותף.',
    answer: 396,
    draw: function () {
      return T(55, 80, '300', 22, INK, 'middle') + HT(55, 102, 'שקלים', 11, MAIN, 'middle')
        + '<path d="M 90 76 L 125 76" stroke="' + MAIN + '" stroke-width="3"/>' + T(150, 70, '+20%', 20, GOOD, 'middle')
        + '<path d="M 175 76 L 210 76" stroke="' + MAIN + '" stroke-width="3"/>' + T(240, 70, '+10%', 20, GOOD, 'middle')
        + '<path d="M 268 76 L 303 76" stroke="' + MAIN + '" stroke-width="3"/>' + T(345, 80, '?', 26, WARM, 'middle')
        + HT(201, 30, 'השינוי השני חל על המחיר החדש', 13, WARM, 'middle');
    },
    tools: [
      { label: 'מכפילים: אחד נקודה שתיים כפול אחד נקודה אחד', ok: true, f: 'נכון. כל שינוי באחוזים הוא מכפיל, ושני שינויים ברצף מכפילים זה בזה.' },
      { label: 'מחברים את האחוזים', ok: false, f: 'השינוי השני חל על מחיר חדש, לא על המחיר המקורי. מחברים אחוזים רק כשכולם על אותו בסיס. מה עושים עם שני מכפילים?' },
      { label: 'מכפילים רק במכפיל הראשון', ok: false, f: 'יש שני שינויים ברצף. כל אחד מהם הוא מכפיל, ולכן צריך את שניהם.' }
    ],
    wrong: function (v) {
      if (v === 390) return 'חיברת ' + M('20% + 10% = 30%') + '. אבל ' + M('1.2 · 1.1 = 1.32') + ', ולא ' + M('1.3') + '.';
      if (v === 360) return 'החלת רק את ' + M('+20%') + ': ' + M('300 · 1.2 = 360') + '. חסר השינוי השני.';
      if (v === 330) return 'החלת רק את ' + M('+10%') + ': ' + M('300 · 1.1 = 330') + '. חסר השינוי הראשון.';
      return 'בדוק: ' + M('300 · 1.2 = 360') + ', ואז ' + M('360 · 1.1') + '.';
    },
    good: 'נכון. ' + M('1.2 · 1.1 = 1.32') + ' ו־' + M('300 · 1.32 = 396') + ' ₪. העלייה הכוללת היא ' + M('32%') + ', לא ' + M('30%') + '.',
    say: 'שינוי באחוזים הוא מכפיל, ושינויים ברצף מכפילים זה בזה.'
  });

  /* ---------- scene 3: circle (diameter first, then circumference) ---------- */
  var circ = station({
    lo: 0, hi: 100, start: 20, label: 'המקדם של π בהיקף. מזיזים בגרירה, בכפתורי מינוס עשר, מינוס אחד, פלוס אחד ופלוס עשר, או בחיצים',
    fmt: function (v) { return v + 'π'; }, cap: function (v) { return M('P = ' + v + 'π'); },
    ask: 'שלב 2: היקף המעגל במקדם π',
    how: 'היקף שווה שתיים π כפול הרדיוס.',
    answer: 14,
    draw: function () {
      return '<circle cx="110" cy="78" r="56" fill="' + SOFT + '" stroke="' + INK + '" stroke-width="2.5"/>'
        + '<line x1="54" y1="78" x2="166" y2="78" stroke="' + WARM + '" stroke-width="3"/>'
        + T(110, 68, '14', 16, WARM, 'middle')
        + HT(290, 60, 'קוטר 14 ס״מ', 15, MAIN, 'middle') + HT(290, 90, 'מחפשים את ההיקף', 13, WARM, 'middle');
    },
    tools: [
      { label: 'רדיוס הוא חצי הקוטר', ok: true, f: 'נכון. הנוסחאות משתמשות ברדיוס, ולכן קודם ' + M('r = 14 ÷ 2 = 7') + '.' },
      { label: 'משתמשים בקוטר כרדיוס', ok: false, f: 'הקוטר עובר דרך כל המעגל, והרדיוס הוא חציו. מה צריך לעשות לקוטר לפני ששמים בנוסחה?' },
      { label: 'מחשבים שטח', ok: false, f: 'השאלה היא על היקף, כלומר אורך הקו שסביב המעגל. שטח הוא מדידה אחרת.' }
    ],
    wrong: function (v) {
      if (v === 28) return 'שמת את הקוטר ' + M('14') + ' במקום הרדיוס: ' + M('2π · 14 = 28π') + '. הרדיוס הוא ' + M('7') + '.';
      if (v === 49) return 'זה השטח ' + M('π · 7² = 49π') + ', לא ההיקף.';
      if (v === 7) return 'זה הרדיוס בלבד. ההיקף הוא ' + M('2π · 7') + '.';
      return 'בדוק: ' + M('2 · π · 7') + '. כמה זה כפול ' + M('π') + '?';
    },
    good: 'נכון. ' + M('r = 7') + ' ולכן ' + M('P = 2π · 7 = 14π') + ' ס״מ. כשהקוטר הוא ' + M('14') + ', היקף הוא ' + M('14π') + ', כלומר קוטר כפול ' + M('π') + '.',
    say: 'קודם רדיוס, אחר כך נוסחה. הקוטר הוא כפול הרדיוס.'
  });

  /* ---------- scene 4: angles between parallel lines ---------- */
  var ang = station({
    lo: 0, hi: 90, start: 30, label: 'הערך של x במעלות. מזיזים בגרירה, בכפתורי מינוס עשר, מינוס אחד, פלוס אחד ופלוס עשר, או בחיצים',
    fmt: function (v) { return String(v); }, cap: function (v) { return M('x = ' + v); },
    ask: 'שלב 2: מצאו את x',
    how: 'משווים את שני הביטויים ופותרים.',
    answer: 20,
    draw: function () {
      return '<line x1="30" y1="45" x2="372" y2="45" stroke="' + INK + '" stroke-width="2.5"/>'
        + '<line x1="30" y1="105" x2="372" y2="105" stroke="' + INK + '" stroke-width="2.5"/>'
        + '<line x1="153" y1="10" x2="107" y2="140" stroke="' + MAIN + '" stroke-width="2.5"/>'
        + '<path d="M 130 45 L 143 45" stroke="' + WARM + '" stroke-width="2"/>'
        + T(66, 68, '(3x \u2212 10)\u00B0', 15, GOOD, 'middle') + T(184, 99, '(x + 30)\u00B0', 15, GOOD, 'middle')
        + HT(310, 34, 'ישרים מקבילים', 12, MAIN, 'middle') + HT(310, 128, 'הזוויות בצדדים מנוגדים של הישר החותך', 11, WARM, 'middle');
    },
    tools: [
      { label: 'מתחלפות הן שוות', ok: true, f: 'נכון. הזוויות בין המקבילים ובצדדים מנוגדים של החותך הן מתחלפות, ולכן שוות.' },
      { label: 'חד־צדדיות הן שוות', ok: false, f: 'הזוויות כאן בצדדים מנוגדים של החותך, לא באותו צד. ובכלל, חד־צדדיות אינן שוות. מה הקשר ביניהן?' },
      { label: 'חד־צדדיות משלימות ל־180°', ok: false, f: 'זה נכון לזוויות חד־צדדיות, אבל הזוויות בציור בצדדים מנוגדים של החותך, כלומר מתחלפות.' }
    ],
    wrong: function (v) {
      if (v === 40) return 'סכמת את הביטויים ל־' + M('180°') + ': ' + M('4x + 20 = 180') + '. אבל מתחלפות שוות ולא משלימות.';
      if (v === 50) return 'זה גודל הזווית ' + M('x + 30') + ' אחרי ש־' + M('x = 20') + '... המבוקש הוא ' + M('x') + ' עצמו. כמה זה ' + M('x') + '?';
      return 'פתור ' + M('3x − 10 = x + 30') + ': ' + M('2x = 40') + '. כמה זה ' + M('x') + '?';
    },
    good: 'נכון. ' + M('3x − 10 = x + 30') + ' ולכן ' + M('2x = 40') + ' ו־' + M('x = 20') + '. הזווית היא ' + M('50°') + ' בשני הביטויים.',
    say: 'מתחלפות שוות, ולכן משווים. אחר כך בודקים בהצבה.'
  });

  /* ---------- steps ---------- */
  var steps = [
    {
      mode: 'intro', tA: 'משימת הערכה 1 עם אליהו',
      sub: 'משימת הערכה היא ארבע תחנות. בכל אחת קודם בוחרים כלי, אחר כך מחשבים. אפשר לענות בכפתורים, בגרירה או במקלדת.',
      tip: 'שלום, אני אליהו. משימת הערכה היא ארבע תחנות. בכל אחת קודם בוחרים כלי, אחר כך מחשבים.',
      emoji: '🧰', eq: M('9² + 12² = 15²'),
      note: 'ארבעה כלים: פיתגורס, מכפיל באחוזים, רדיוס במעגל וסוג זווית בין מקבילים. זה תרגול מייצג, לא כל החומר.',
      cue: 'לחץ כדי להתחיל', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'תחנה 1: פיתגורס',
      sub: 'משולש ישר זווית עם ניצבים ' + M('6') + ' ו־' + M('8') + '. בחרו כרטיס כלי בכפתורים (או Tab ו־Enter), ואז הזיזו את הערך בגרירה, בכפתורים או בחיצים ולחצו "בדיקה".',
      tip: 'היתר הוא מול הזווית הישרה. מה עושים לשני הריבועים?',
      cue: 'בחרו כלי, חשבו ובדקו', cueDone: 'נכון. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 250], alt: 'משולש ישר זווית עם ניצבים שש ושמונה ויתר לא ידוע, וכרטיסי כלים לבחירה',
      nudge: { target: 'tool0', text: 'בחרו כרטיס כלי. היתר הוא מול הזווית הישרה.' },
      setup: pyth
    },
    {
      mode: 'quiz', tA: 'ניצבים ', tM: '9', tB: ' ו־12 ס״מ. מה אורך היתר?',
      sub: 'קודם מזהים את היתר, ואחר כך בוחרים: מחברים או מחסרים ריבועים.',
      tip: 'בחישוב היתר מחברים את ריבועי הניצבים ומוציאים שורש.',
      btn: 'המשך ←', win: 'נכון. ' + M('9² + 12² = 81 + 144 = 225') + ' ו־' + M('√225 = 15') + ' ס״מ.',
      wrongSay: 'היתר הוא מול הזווית הישרה. מה עושים לשני הריבועים?',
      opts: [
        { t: '15 ס״מ', c: true, f: M('81 + 144 = 225') + ' ו־' + M('√225 = 15') + '.' },
        { t: '21 ס״מ', f: 'חיברת את הניצבים ' + M('9 + 12 = 21') + '. מחברים ריבועים ומוציאים שורש.' },
        { t: '225 ס״מ', f: 'שכחת את השורש. ' + M('225') + ' הוא ריבוע היתר, ואורכו ' + M('√225') + '.' },
        { t: 'כ־7.9 ס״מ', f: 'חיסרת ריבועים: ' + M('√(144 − 81) ≈ 7.9') + '. כשמחפשים יתר מחברים.' }
      ],
      hints: ['איזה צלע מול הזווית הישרה?', M('9² + 12²') + ' ואחר כך שורש.']
    },
    {
      mode: 'scene', tA: 'תחנה 2: שינוי באחוזים',
      sub: 'מחיר ' + M('300') + ' ₪ עלה ב־' + M('20%') + ' ואז ב־' + M('10%') + '. בחרו כרטיס כלי בכפתורים (או Tab ו־Enter), ואז הזיזו את המחיר בגרירה, בכפתורי המדרגות או בחיצים.',
      tip: 'כל שינוי באחוזים הוא מכפיל. מה קורה כששני שינויים באים ברצף?',
      cue: 'בחרו כלי, חשבו ובדקו', cueDone: 'נכון. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 250], alt: 'מחיר שלוש מאות שקלים שעולה בעשרים אחוז ואחר כך בעשרה אחוז, ומחיר סופי לא ידוע',
      nudge: { target: 'tool0', text: 'בחרו כרטיס כלי. שינוי באחוזים הוא מכפיל.' },
      setup: pct
    },
    {
      mode: 'quiz', tA: 'מחיר ', tM: '200', tB: ' ₪ עלה ב־10% ואחר כך ב־30% מהמחיר החדש. מה המחיר הסופי?',
      sub: 'כל שינוי הוא מכפיל, ושני שינויים ברצף מכפילים זה בזה.',
      tip: 'המכפילים הם ' + M('1.1') + ' ו־' + M('1.3') + '. מה עושים איתם?',
      btn: 'המשך ←', win: 'נכון. ' + M('200 · 1.1 · 1.3 = 286') + ' ₪, עלייה של ' + M('43%') + '.',
      wrongSay: 'השינוי השני חל על מחיר חדש. מה עושים עם שני המכפילים?',
      opts: [
        { t: '286 ₪', c: true, f: M('200 · 1.1 · 1.3 = 200 · 1.43 = 286') + '.' },
        { t: '280 ₪', f: 'חיברת ' + M('10% + 30% = 40%') + '. השינוי השני הוא על מחיר חדש, ולכן מכפילים.' },
        { t: '260 ₪', f: 'החלת רק את ' + M('30%') + ': ' + M('200 · 1.3 = 260') + '. חסר השינוי של ' + M('10%') + '.' },
        { t: '220 ₪', f: 'החלת רק את ' + M('10%') + ': ' + M('200 · 1.1 = 220') + '. חסר השינוי של ' + M('30%') + '.' }
      ],
      hints: ['איזה מכפיל מתאים לעלייה של ' + M('10%') + '?', M('1.1 · 1.3') + ' ואחר כך כפול ' + M('200') + '.']
    },
    {
      mode: 'scene', tA: 'תחנה 3: מעגל',
      sub: 'קוטר המעגל הוא ' + M('14') + ' ס״מ. בחרו כרטיס כלי בכפתורים (או Tab ו־Enter), ואז הזיזו את המקדם של π בגרירה, בכפתורי המדרגות או בחיצים.',
      tip: 'הנוסחאות של מעגל משתמשות ברדיוס. מה עושים עם הקוטר?',
      cue: 'בחרו כלי, חשבו ובדקו', cueDone: 'נכון. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 250], alt: 'מעגל עם קוטר ארבעה עשר סנטימטרים שמחפשים את היקפו',
      nudge: { target: 'tool0', text: 'בחרו כרטיס כלי. קודם מוצאים רדיוס.' },
      setup: circ
    },
    {
      mode: 'quiz', tA: 'קוטר מעגל הוא ', tM: '10', tB: ' ס״מ. מה שטחו?',
      sub: 'קודם רדיוס מהקוטר, ואחר כך מציבים בנוסחת השטח.',
      tip: 'שטח מעגל הוא ' + M('πr²') + '. מה ערך ' + M('r') + ' כאן?',
      btn: 'המשך ←', win: 'נכון. ' + M('r = 5') + ' ולכן ' + M('S = π · 5² = 25π') + ' סמ״ר.',
      wrongSay: 'השטח הוא ' + M('πr²') + ' ברדיוס. מה הרדיוס, וכמה זה בריבוע?',
      opts: [
        { t: M('25π') + ' סמ״ר', c: true, f: M('r = 5') + ' ו־' + M('5² = 25') + ', ולכן ' + M('25π') + '.' },
        { t: M('100π') + ' סמ״ר', f: 'העלית את הקוטר בריבוע: ' + M('10² = 100') + '. בנוסחה מעלים בריבוע את הרדיוס.' },
        { t: M('10π') + ' סמ״ר', f: 'זה ההיקף ' + M('2π · 5 = 10π') + ', לא השטח.' },
        { t: M('5π') + ' סמ״ר', f: 'העלית את הרדיוס בחזקה ראשונה ולא בריבוע. השטח הוא ' + M('π · 5²') + '.' }
      ],
      hints: ['קוטר הוא פעמיים רדיוס.', M('π · r · r') + ' כשהרדיוס הוא ' + M('5') + '.']
    },
    {
      mode: 'scene', tA: 'תחנה 4: זוויות בין מקבילים',
      sub: 'שני ישרים מקבילים וישר חותך. בחרו כרטיס כלי בכפתורים (או Tab ו־Enter), ואז הזיזו את הערך של x בגרירה, בכפתורי המדרגות או בחיצים.',
      tip: 'קודם מזהים איזה סוג זוויות יש בציור, ורק אחר כך כותבים משוואה.',
      cue: 'בחרו כלי, חשבו ובדקו', cueDone: 'נכון. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 250], alt: 'שני ישרים מקבילים עם ישר חותך, ושתי זוויות מתחלפות שמסומנות בביטויים אלגבריים',
      nudge: { target: 'tool0', text: 'בחרו כרטיס כלי. איזה סוג זוויות בציור?' },
      setup: ang
    },
    {
      mode: 'quiz', tA: 'ישרים מקבילים. זווית אחת היא ', tM: '115°', tB: '. מה הזווית החד־צדדית הפנימית אליה?',
      sub: 'חד־צדדיות פנימיות בין מקבילים משלימות זו את זו.',
      tip: 'זווית חד־צדדית אינה שווה ל־' + M('115°') + '. מה סכומן?',
      btn: 'לסיכום ←', win: 'נכון. ' + M('180° − 115° = 65°') + '.',
      wrongSay: 'חד־צדדיות משלימות. לכמה מעלות?',
      opts: [
        { t: M('65°'), c: true, f: M('180° − 115° = 65°') + '.' },
        { t: M('115°'), f: 'חד־צדדיות משלימות ל־' + M('180°') + ', הן אינן שוות. השווים הם מתחלפות ומתאימות.' },
        { t: M('25°'), f: 'חיסרת ' + M('90°') + ' מהזווית: ' + M('115° − 90° = 25°') + '. משלימים ל־' + M('180°') + '.' },
        { t: M('245°'), f: 'חיסרת מ־' + M('360°') + ': ' + M('360° − 115° = 245°') + '. בין מקבילים משלימים ל־' + M('180°') + '.' }
      ],
      hints: ['חד־צדדיות פנימיות משלימות ל־' + M('180°') + '.', M('180° − 115°') + '. כמה זה?']
    },
    {
      mode: 'finish', tA: 'סיימת את משימת ההערכה',
      sub: 'דוח התחנות מראה אילו כלים חזקים ואילו כדאי לחזק. זה תרגול מייצג, לא כל החומר. המשיכו לדפי העבודה בשלוש רמות.',
      tip: 'כל הכבוד. בכל משימה קודם בוחרים כלי, אחר כך מחשבים.',
      cue: 'אפשר לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'כלל ארבע התחנות: כלי קודם, חישוב אחר כך. למשל:',
      formula: M('9² + 12² = 15²')
    }
  ];
  window.NoamGame.boot({
    slug: 'assessment-task-1-grade8',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'פיתגורס: זיהוי יתר וחיבור ריבועים', math: '9² + 12² = 15²' },
      { step: 4, name: 'שינוי באחוזים כמכפיל', math: '200 · 1.1 · 1.3 = 286' },
      { step: 6, name: 'מעגל: רדיוס ושטח', math: 'S = π · 5² = 25π' },
      { step: 8, name: 'זוויות חד־צדדיות בין מקבילים', math: '180° − 115° = 65°' }
    ],
    bonus: {
      label: 'מכונה מעורבת 🧰',
      closeLabel: 'סגור את המכונה',
      hint: 'בחרו תרגיל, חשבו בראש ולחצו "הצג פתרון". אפשר להשתמש ב־Tab וב־Enter.',
      setup: function (box, ctx) {
        var items = [
          { q: 'יתר 13, ניצב 5. ניצב שני?', a: '13² − 5² = 169 − 25 = 144, ולכן ניצב 12', w: 'מחסרים כשמחפשים ניצב.' },
          { q: 'אחרי עלייה של 25% המחיר 150. מחיר מקורי?', a: '150 ÷ 1.25 = 120', w: 'מחלקים במכפיל כדי לחזור אחורה.' },
          { q: 'היקף 12π. שטח?', a: 'r = 6, S = π · 6² = 36π', w: 'מהיקף מוצאים רדיוס, ואחר כך שטח.' },
          { q: 'מתחלפות 3x ו־x + 40. מהי הזווית?', a: '3x = x + 40, x = 20, הזווית 60°', w: 'מתחלפות שוות ולכן משווים.' }
        ];
        var i = 0, open = false;
        box.innerHTML = '<div class="bTitle">מכונה מעורבת</div>'
          + '<div class="bSub">ארבעה כלים, תרגיל אחד בכל פעם.</div>'
          + '<div class="bChip" data-q></div>'
          + '<div class="bForms" data-a dir="ltr" hidden></div>'
          + '<div class="bSub" data-w hidden></div>'
          + '<button type="button" class="bDice" data-next>🎲 תרגיל הבא</button>'
          + '<button type="button" class="bDice" data-show>הצג פתרון</button>';
        var qq = box.querySelector('[data-q]'), aa = box.querySelector('[data-a]'), ww = box.querySelector('[data-w]');
        function draw() {
          var it = items[i];
          qq.textContent = it.q;
          aa.textContent = N(it.a);
          ww.textContent = it.w;
          aa.hidden = !open; ww.hidden = !open;
        }
        box.querySelector('[data-next]').addEventListener('click', function () { i = (i + 1) % items.length; open = false; ctx.sfx('click'); draw(); });
        box.querySelector('[data-show]').addEventListener('click', function () { open = !open; ctx.sfx(open ? 'correct' : 'click'); draw(); });
        draw();
      }
    }
  });
}());
