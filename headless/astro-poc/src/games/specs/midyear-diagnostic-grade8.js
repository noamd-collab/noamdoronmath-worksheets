/** נושא 34 (ח׳): אבחון אמצע שנה. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 330, GOOD = '#166534', WARM = '#b45309';
  function fmt(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, Math.round(n))); }
  function mt(x, y, value, size, colour, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" direction="ltr" text-anchor="middle" font-family="Secular One,sans-serif" font-size="'
      + (size || 20) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function ht(x, y, value, size, colour, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" direction="rtl" text-anchor="middle" font-family="Heebo,sans-serif" font-weight="700" font-size="'
      + (size || 14) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function frac(x, y, top, bottom, width, id) {
    var half = width || 47;
    return mt(x, y - 9, top, 19, PAL.dark, id ? id + 'Top' : '')
      + '<line x1="' + (x - half) + '" y1="' + y + '" x2="' + (x + half) + '" y2="' + y
      + '" stroke="' + PAL.dark + '" stroke-width="2.4"/>' + mt(x, y + 25, bottom, 18, PAL.dark);
  }
  function panel(x, y, width, height) {
    return '<rect x="' + x + '" y="' + y + '" width="' + width + '" height="' + height
      + '" rx="12" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>';
  }
  function inputArt(id, low, high, value, label) {
    var art = '<line x1="80" y1="278" x2="322" y2="278" stroke="' + PAL.line + '" stroke-width="5"/>';
    for (var i = low; i <= high; i += 1) {
      var x = 80 + (i - low) / (high - low) * 242;
      art += '<line x1="' + x + '" y1="272" x2="' + x + '" y2="284" stroke="' + PAL.ink + '"/>';
      if (high - low <= 7 || i === low || i === high) art += mt(x, 310, fmt(i), 14);
    }
    return art + '<style>#' + id + ':focus-visible{outline:none}#' + id + ':focus-visible .focusRing{stroke:#b45309;stroke-width:5}</style>'
      + '<g id="' + id + '" tabindex="0" role="slider" aria-orientation="horizontal" aria-label="' + label
      + '" aria-valuemin="' + low + '" aria-valuemax="' + high + '" aria-valuenow="' + value + '" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="focusRing" r="16" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  /** Shared input only. Each scene owns its mathematical model and its success condition. */
  function attachInput(ctx, cfg) {
    var value = cfg.start, done = false, handle = ctx.el(cfg.id);
    var controls = ctx.extra('<style>#sceneExtra button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #b45309;outline-offset:3px}</style>'
      + '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;padding:8px">'
      + '<b>' + cfg.label + '</b><div dir="ltr" style="display:flex;gap:10px;align-items:center">'
      + '<button type="button" data-shift="-1" aria-label="' + cfg.minus + '" style="min-width:48px;min-height:48px">−</button>'
      + '<bdi data-value dir="ltr" aria-live="polite" style="min-width:40px;font-weight:700"></bdi>'
      + '<button type="button" data-shift="1" aria-label="' + cfg.plus + '" style="min-width:48px;min-height:48px">+</button></div></div>'
      + '<div style="text-align:center;font-size:13px;padding:4px">גררו את הידית, לחצו על כפתורי פחות ויותר, או השתמשו בחיצי המקלדת. Enter או Space בודקים. Home ו־End מגיעים לקצות הטווח.</div>');
    var live = controls.querySelector('[data-value]');
    function refresh() {
      handle.setAttribute('transform', 'translate(' + (80 + (value - cfg.low) / (cfg.high - cfg.low) * 242) + ' 278)');
      handle.setAttribute('aria-valuenow', String(value));
      handle.setAttribute('aria-valuetext', cfg.label + ': ' + fmt(value) + (done ? '; הבדיקה הצליחה' : '; Enter או Space לבדיקה'));
      live.textContent = fmt(value);
      cfg.render(value, done);
    }
    function setValue(n) {
      if (done) return;
      value = clamp(n, cfg.low, cfg.high);
      refresh();
    }
    function check() {
      if (done) return;
      if (cfg.correct(value)) {
        done = true;
        refresh();
        cfg.success(value);
        ctx.sfx('correct');
        ctx.solved();
        ctx.burst(12);
      } else { ctx.sfx('error'); cfg.wrong(value); }
    }
    controls.querySelectorAll('[data-shift]').forEach(function (b) {
      b.addEventListener('click', function () { setValue(value + Number(b.getAttribute('data-shift'))); });
    });
    var checkButton = ctx.button(cfg.checkLabel, check, { id: cfg.id + 'Check', target: cfg.id + 'Check' });
    checkButton.style.minWidth = '160px'; checkButton.style.minHeight = '48px';
    checkButton.setAttribute('aria-label', cfg.checkLabel);
    handle.addEventListener('keydown', function (e) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (delta) { e.preventDefault(); setValue(value + delta); }
      else if (e.key === 'Home') { e.preventDefault(); setValue(cfg.low); }
      else if (e.key === 'End') { e.preventDefault(); setValue(cfg.high); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); check(); }
    });
    ctx.drag(handle, {
      move: function (x) { setValue(cfg.low + (x - 80) / 242 * (cfg.high - cfg.low)); },
      end: check
    });
    ctx.register(cfg.id, handle);
    refresh();
  }

  function signScene(ctx) {
    ctx.draw(panel(16, 6, 370, 51) + mt(201, 38, '4(x − 3) − 6(x + 2) = 4', 19)
      + ht(201, 79, 'המינוס שלפני הסוגריים השניים חל גם על 2', 14)
      + panel(118, 93, 166, 45) + mt(201, 123, '6(x + 2)', 23, PAL.main, 'signSource')
      + '<path d="M181 139 L110 169 M221 139 L292 169" stroke="' + PAL.main + '" stroke-width="3" fill="none"/>'
      + mt(100, 185, '6 · x', 20, PAL.main, 'signBranchX') + mt(302, 185, '6 · 2', 20, PAL.main, 'signBranchN')
      + mt(201, 218, '6x + 12', 23, PAL.dark, 'signExpansion')
      + ht(201, 246, 'נסו גורם, ואז בדקו את שני תוצרי הפילוג', 13, PAL.ink, 'signStatus')
      + inputArt('signHandle', -8, 8, 6, 'הגורם החתום לפני הסוגריים השניים; חיצים משנים ו־Enter או Space בודקים'));
    attachInput(ctx, {
      id: 'signHandle', label: 'גורם חתום', low: -8, high: 8, start: 6,
      minus: 'הקטן את הגורם החתום באחת', plus: 'הגדל את הגורם החתום באחת', checkLabel: 'בדוק פתיחת סוגריים',
      correct: function (v) { return v === -6; },
      render: function (v, done) {
        var c = 2 * v;
        ctx.el('signSource').textContent = fmt(v) + '(x + 2)';
        ctx.el('signBranchX').textContent = fmt(v) + ' · x';
        ctx.el('signBranchN').textContent = fmt(v) + ' · 2';
        ctx.el('signExpansion').textContent = fmt(v) + 'x ' + (c < 0 ? '− ' + Math.abs(c) : '+ ' + c);
        ctx.el('signStatus').textContent = done ? 'שני האיברים הוכפלו באותו גורם שלילי' : 'התצוגה התחתונה היא ניסוי, לא שינוי במשוואה';
        ctx.caption(done ? m('4x − 12 − 6x − 12 = 4') : 'מצאו את הגורם שמתאים לביטוי ' + m('−6(x + 2)') + ': המינוס נשאר גם ליד האיבר 2.');
      },
      success: function () {
        ctx.note('נכון: ' + m('−6(x + 2) = −6x − 12') + '. אחרי כינוס: ' + m('−2x − 24 = 4') + '.', 'good');
        ctx.say('המינוס חל על כל מה שבסוגריים, גם על 2.', { mood: 'happy' });
      },
      wrong: function (v) {
        ctx.note(v === 6 ? 'הגודל 6 נכון, אבל נשמט המינוס. הגורם הוא ' + m('−6') + '.'
          : 'הגורם ' + m(fmt(v)) + ' אינו מתאים. הסוגריים השניים מופיעים אחרי מינוס 6; הכפילו בו את x ואת 2.');
      }
    });
  }
  function substitutionScene(ctx) {
    ctx.draw(panel(16, 6, 370, 62) + mt(201, 38, '4(x − 3) − 6(x + 2) ? 4', 20, PAL.ink, 'subEq')
      + ht(201, 58, 'מציבים ערך ובודקים את שני האגפים', 13)
      + mt(201, 108, '4(−17) = −68', 21, PAL.main, 'subA') + mt(201, 148, '−6(−12) = 72', 21, PAL.main, 'subB')
      + mt(201, 195, '−68 + 72 = 4', 23, PAL.dark, 'subSum')
      + ht(201, 238, 'שנו את x עד שהסכום שווה לאגף ימין', 14, PAL.ink, 'subStatus')
      + inputArt('subHandle', -20, -8, -8, 'ערך x לבדיקה; חיצים משנים ו־Enter או Space בודקים'));
    attachInput(ctx, {
      id: 'subHandle', label: 'ניחוש x', low: -20, high: -8, start: -8,
      minus: 'הקטן את x באחת', plus: 'הגדל את x באחת', checkLabel: 'בדוק הצבה במקור',
      correct: function (v) { return 4 * (v - 3) - 6 * (v + 2) === 4; },
      render: function (v, done) {
        var a = 4 * (v - 3), b = -6 * (v + 2), s = a + b;
        ctx.el('subA').textContent = '4(' + fmt(v - 3) + ') = ' + fmt(a);
        ctx.el('subB').textContent = '−6(' + fmt(v + 2) + ') = ' + fmt(b);
        ctx.el('subSum').textContent = fmt(a) + ' + ' + fmt(b) + ' = ' + fmt(s);
        ctx.el('subEq').textContent = '4(x − 3) − 6(x + 2) ' + (s === 4 ? '=' : '≠') + ' 4';
        ctx.caption(done ? m('x = −14') + ': ' + m('−68 + 72 = 4') : 'האגף השמאלי מחושב מחדש בכל שינוי של x.');
      },
      success: function () {
        ctx.note('נכון: ' + m('x = −14') + '. ' + m('−2x − 24 = 4 ⇒ x = −14') + ', וההצבה במקור נותנת ' + m('−68 + 72 = 4') + '.', 'good');
        ctx.say('בדיקה בהצבה במשוואה המקורית תופסת טעויות סימן.', { mood: 'happy' });
      },
      wrong: function (v) {
        var s = 4 * (v - 3) - 6 * (v + 2);
        ctx.note('בהצבת ' + m('x = ' + fmt(v)) + ' האגף השמאלי הוא ' + m(fmt(s)) + ' ולא 4. ' + (s > 4 ? 'הסכום גדול מדי; הקטינו את x.' : 'הסכום קטן מדי; הגדילו את x.'));
      }
    });
  }
  var steps = [
    {
      mode: 'intro', tA: 'אבחון אמצע שנה עם אליהו',
      sub: 'חמש תחנות: סוגריים וסימנים, מציאת טעות, אחוזים, פונקציה וממוצע.',
      tip: 'שלום, אני אליהו. נבדוק כמה נושאים מרכזיים מתחילת השנה. אפשר לעבוד בגרירה, בכפתורי המסך או במקלדת.',
      emoji: '✓', eq: m('4(x − 3) − 6(x + 2) = 4'),
      note: 'זה אבחון חלקי: הוא אינו מכסה את כל חומר הלימוד של חצי השנה, אלא נותן תמונה ראשונית.',
      cue: 'נפתח את האבחון', btn: 'מתחילים ←'
    },
    {
      mode: 'scene', tA: 'פילוג עם מינוס לפני הסוגריים',
      sub: 'בחרו את הגורם בגרירה, בכפתורים או בחיצי המקלדת; Enter או Space בודקים.',
      tip: 'במשוואה ארבע פעמים איקס פחות 3, פחות שש פעמים איקס ועוד 2, שווה 4. מהו הגורם שמכפיל את הסוגריים השניים, כולל המינוס?',
      cue: 'התאימו את הגורם החתום לסוגריים השניים', cueDone: 'המינוס חולק לשני האיברים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'המשוואה ארבע פעמים איקס פחות שלוש, פחות שש פעמים איקס ועוד שתיים, שווה ארבע. מפת פילוג עם שני חצים מראה איך גורם חתום מכפיל את איקס ואת 2. ידית וכפתורים משנים את הגורם.',
      nudge: { target: 'signHandle', text: 'הגורם כולל את המינוס. שנו אותו בגרירה, בכפתורים או בחיצים ואשרו ב־Enter או Space.' }, setup: signScene
    },
    {
      mode: 'quiz', tA: 'מצאו את הטעות בפתרון התלמיד',
      sub: 'תלמיד פתר: ' + m('4(x − 3) − 6(x + 2) = 4') + ' וקיבל ' + m('4x − 12 − 6x + 12 = 4') + '. מה הטעות?',
      tip: 'פתחו את הסוגריים השניים בעצמכם והשוו לשורה של התלמיד, איבר אחרי איבר.',
      btn: 'המשך ←', win: 'נכון. המינוס חל גם על 2, ולכן מתקבל מינוס 12 ולא פלוס 12.', wrongSay: 'השוו את האיבר האחרון: מינוס 6 כפול 2.',
      opts: [
        { t: 'הסימן של האיבר 2 לא הוחלף: צריך להיות ' + m('−12'), c: true, f: 'נכון: ' + m('−6 · 2 = −12') + '. התיקון: ' + m('4x − 12 − 6x − 12 = 4') + '.' },
        { t: 'אגף ימין לא הוכפל במכנה משותף', f: 'במשוואה הזו אין מכנים, ולכן אין צורך בכפל של אגף ימין.' },
        { t: 'אסור לכנס את ' + m('4x') + ' עם ' + m('−6x'), f: 'אלה איברים דומים, ומותר לכנס אותם: ' + m('4x − 6x = −2x') + '. הטעות היא בקבועים.' },
        { t: 'הפילוג של ' + m('4(x − 3)') + ' שגוי', f: 'הפילוג הראשון נכון: ' + m('4x − 12') + '. הטעות בפילוג של הסוגריים השניים.' }
      ],
      hints: ['חשבו ' + m('−6 · x') + ' ו־' + m('−6 · 2') + ' בנפרד.', 'האיבר הקבוע השני צריך להיות שלילי.']
    },
    {
      mode: 'quiz', tA: 'פותרים אחרי התיקון',
      sub: 'פתרו: ' + m('4(x − 3) − 6(x + 2) = 4') + '.',
      tip: 'אחרי הפילוג ' + m('4x − 12 − 6x − 12 = 4') + '. כנסו איברים ובודדו את x.',
      btn: 'המשך ←', win: 'נכון. מתקבל מינוס 2x פחות 24 שווה 4, ולכן x שווה מינוס 14.', wrongSay: 'אחרי הכינוס יש מינוס 2x פחות 24. העבירו אגף וחלקו במינוס 2.',
      opts: [
        { t: m('x = 14'), f: 'מתקבל ' + m('−2x = 28') + ', וחלוקה במינוס 2 נותנת מינוס 14, לא פלוס 14.' },
        { t: m('x = −14'), c: true, f: m('−2x − 24 = 4 ⇒ −2x = 28 ⇒ x = −14') + '. הצבה: ' + m('4(−17) − 6(−12) = −68 + 72 = 4') + '.' },
        { t: m('x = −10'), f: 'הצבה: ' + m('4(−13) − 6(−8) = −52 + 48 = −4') + ' ולא 4. הקבוע אחרי הכינוס הוא מינוס 24.' },
        { t: m('x = −2'), f: 'מינוס 2 הוא המקדם של x ולא הפתרון. צריך לחלק בו את 28.' }
      ],
      hints: ['כנסו: ' + m('4x − 6x = −2x') + ' וגם ' + m('−12 − 12 = −24') + '.', 'העבירו את 24 לאגף ימין: ' + m('−2x = 28') + '.']
    },
    {
      mode: 'scene', tA: 'בדיקת הפתרון בהצבה',
      sub: 'שנו את x בגרירה, בכפתורים או בחיצי המקלדת; Enter או Space בודקים.',
      tip: 'מציבים ערך במשוואה המקורית ומחשבים את שני הפילוגים. חפשו ערך שהסכום שלהם שווה 4.',
      cue: 'מצאו x שמקיים את המשוואה', cueDone: 'ההצבה במקור נכונה. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'המשוואה ארבע פעמים איקס פחות 3, פחות שש פעמים איקס ועוד 2, שווה 4. שורות חישוב מתעדכנות לפי ערך איקס, וידית וכפתורים בוחרים את הערך.',
      nudge: { target: 'subHandle', text: 'שנו את x בגרירה, בכפתורים או בחיצים עד שהסכום שווה 4. Enter או Space בודקים.' }, setup: substitutionScene
    },
    {
      mode: 'quiz', tA: 'אחוזים עולים ויורדים',
      sub: 'מחיר של 200 שקלים עלה ב־' + m('25%') + ' ואז ירד ב־' + m('20%') + '. מה המחיר הסופי?',
      tip: 'חשבו את המחיר אחרי העלייה, ואת העשרים אחוזים חשבו מהמחיר החדש.',
      btn: 'המשך ←', win: 'נכון. המחיר חזר ל־200.', wrongSay: 'העשרים אחוזים נלקחים מהמחיר שאחרי העלייה, לא מ־200.',
      opts: [
        { t: m('210'), f: 'חיברתם ' + m('25% − 20% = 5%') + '. אי אפשר לחבר אחוזים משני בסיסים שונים.' },
        { t: m('160'), f: 'התעלמתם מהעלייה: ' + m('200 · 0.8 = 160') + '.' },
        { t: m('200'), c: true, f: m('200 · 1.25 = 250') + ' וגם ' + m('250 · 0.8 = 200') + '. הירידה נמדדת מהמחיר החדש.' },
        { t: m('230'), f: 'הפחתתם 20 שקלים במקום 20 אחוזים: ' + m('20% · 250 = 50') + '.' }
      ],
      hints: ['אחרי העלייה המחיר הוא ' + m('250') + '.', 'חשבו ' + m('20%') + ' מ־' + m('250') + ' והפחיתו.']
    },
    {
      mode: 'quiz', tA: 'משוואת ישר מתוך שתי נקודות',
      sub: 'ישר עובר דרך ' + m('(0, 3)') + ' ודרך ' + m('(2, 7)') + '. מהי המשוואה שלו?',
      tip: 'שיפוע הוא השינוי בציר y חלקי השינוי בציר x. נקודה על ציר y נותנת את החותך.',
      btn: 'המשך ←', win: 'נכון. השיפוע 2 והחותך 3.', wrongSay: 'חלקו את השינוי ב־y בשינוי ב־x, והשתמשו בנקודה שעל ציר y.',
      opts: [
        { t: m('y = 4x + 3'), f: 'השינוי ב־y הוא 4, אבל x השתנה ב־2. השיפוע הוא ' + m('4 ÷ 2 = 2') + '.' },
        { t: m('y = 2x + 7'), f: 'הצבה של ' + m('x = 0') + ' נותנת 7 ולא 3. החותך הוא ה־y של הנקודה שעל ציר y.' },
        { t: m('y = 3x + 2'), f: 'החלפתם בין השיפוע לחותך. הצבת ' + m('x = 2') + ' נותנת 8 ולא 7.' },
        { t: m('y = 2x + 3'), c: true, f: 'שיפוע ' + m('(7 − 3) ÷ (2 − 0) = 2') + ', חותך 3. בדיקה: ' + m('2 · 2 + 3 = 7') + '.' }
      ],
      hints: ['חשבו ' + m('7 − 3') + ' ו־' + m('2 − 0') + '.', 'הנקודה ' + m('(0, 3)') + ' נותנת את החותך.']
    },
    {
      mode: 'quiz', tA: 'ממוצע וערך חסר',
      sub: 'הממוצע של חמישה מספרים הוא 8. ארבעה מהם: ' + m('4, 6, 7, 9') + '. מהו המספר החמישי?',
      tip: 'ממוצע כפול מספר הנתונים נותן את הסכום הכולל.',
      btn: 'לסיכום ←', win: 'נכון. הסכום הכולל 40, ולכן המספר החמישי הוא 14.', wrongSay: 'חשבו קודם את הסכום הכולל של חמשת המספרים.',
      opts: [
        { t: m('8'), f: 'הממוצע אינו בהכרח אחד המספרים. סכום חמשת המספרים הוא 40.' },
        { t: m('26'), f: '26 הוא סכום ארבעת המספרים הידועים, לא המספר החסר.' },
        { t: m('6.5'), f: 'זה הממוצע של ארבעת המספרים בלבד. הממוצע של החמישה צריך להיות 8.' },
        { t: m('14'), c: true, f: m('5 · 8 = 40') + ' וגם ' + m('40 − 26 = 14') + '. בדיקה: ' + m('(26 + 14) ÷ 5 = 8') + '.' }
      ],
      hints: ['הסכום הכולל הוא ' + m('5 · 8') + '.', 'הפחיתו את ' + m('4 + 6 + 7 + 9') + ' מהסכום.']
    },
    {
      mode: 'finish', tA: 'סיכום האבחון', sub: 'סוגריים וסימנים, בדיקת טעות, אחוזים, משוואת ישר וממוצע.',
      tip: 'כל הכבוד. אבחון זה חלקי: הוא לא בדק אחוזים בהרחבה, גרפים ופונקציות לעומק, והשוואת שני מקורות נתונים. נושאים שהיו קשים כדאי לתרגל במשחקי הנושא.',
      cue: 'אפשר לתרגל שוב', btn: 'שחקו שוב ↻', finalLead: 'כלל מרכזי מהאבחון:',
      formula: m('−a(x + b) = −ax − ab') + ' · המינוס שלפני הסוגריים חל על כל האיברים, ובסוף בודקים בהצבה.'
    }
  ];
  window.NoamGame.boot({
    slug: 'midyear-diagnostic-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'זיהוי טעות סימן בפילוג', math: '−6 · 2 = −12' },
      { step: 3, name: 'פתרון משוואה עם סוגריים', math: '−2x − 24 = 4 ⇒ x = −14' },
      { step: 5, name: 'אחוזים עולים ויורדים', math: '200 · 1.25 · 0.8 = 200' },
      { step: 6, name: 'משוואת ישר משתי נקודות', math: 'y = 2x + 3' },
      { step: 7, name: 'ממוצע וערך חסר', math: '5 · 8 − 26 = 14' }
    ]
  });
}());
