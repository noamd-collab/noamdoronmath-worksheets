/** נושא 49: מכנים קבועים, כפל בכל האגפים, סימנים והצבה. */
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
      + '<div style="text-align:center;font-size:13px;padding:4px">גררו את הידית, לחצו על כפתורי פחות ויותר, או השתמשו בחיצים. Enter או Space בודקים. Home ו־End מגיעים לקצות הטווח.</div>');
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

  function multiplesScene(ctx) {
    var art = panel(16, 6, 370, 83) + frac(93, 43, 'x + 2', '4') + mt(165, 50, '+')
      + frac(234, 43, 'x − 1', '6') + mt(331, 50, '= 3', 22)
      + ht(201, 112, 'מחפשים את הכפולה המשותפת הקטנה ביותר', 14);
    for (var k = 1; k <= 12; k += 1) {
      var x = 69 + (k - 1) * 27;
      art += mt(x, 136, String(k), 13);
      [4, 6].forEach(function (d, row) {
        art += '<rect id="multiple' + d + '_' + k + '" x="' + (x - 11) + '" y="' + (145 + row * 34)
          + '" width="22" height="26" rx="4" fill="' + (k % d === 0 ? PAL.soft : '#f1f5f9')
          + '" stroke="' + PAL.line + '"/>';
        if (k % d === 0) art += mt(x, 164 + row * 34, '✓', 16, GOOD);
      });
    }
    art += mt(31, 164, '4', 15) + mt(31, 198, '6', 15)
      + ht(201, 232, 'בחרו מכפיל שמבטל את שני המכנים', 14, PAL.ink, 'multipleStatus')
      + inputArt('commonHandle', 1, 12, 1, 'המכפיל המשותף; חיצים משנים ו־Enter או Space בודקים');
    ctx.draw(art);
    attachInput(ctx, {
      id: 'commonHandle', label: 'מכפיל', low: 1, high: 12, start: 1,
      minus: 'הקטן את המכפיל באחת', plus: 'הגדל את המכפיל באחת', checkLabel: 'בדוק מכנה משותף',
      correct: function (v) { return v === 12; },
      render: function (v, done) {
        for (var k = 1; k <= 12; k += 1) [4, 6].forEach(function (d) {
          ctx.el('multiple' + d + '_' + k).setAttribute('stroke', k === v ? WARM : PAL.line);
          ctx.el('multiple' + d + '_' + k).setAttribute('stroke-width', k === v ? '3' : '1');
        });
        ctx.el('multipleStatus').textContent = done ? '12 מחלק את העבודה: 3, 2, וגם 36 באגף ימין' : 'המכפיל הנבחר: ' + v;
        ctx.caption(done ? m('3(x + 2) + 2(x − 1) = 36') : 'סימן אישור ברשת מציין שהמספר מתחלק במכנה של השורה.');
      },
      success: function () {
        ctx.note('בדיוק: ' + m('12 = 3 · 4 = 2 · 6') + '. כופלים כל איבר בשני האגפים: המונים מקבלים גורמים 3 ו־2, וגם ' + m('3 · 12 = 36') + '.', 'good');
        ctx.say('הסרנו את המכנים בלי לשכוח את אגף ימין. הכפל ב־12 אינו אפס ולכן שומר על שקילות.', { mood: 'happy' });
      },
      wrong: function (v) {
        var both = v % 4 === 0 && v % 6 === 0;
        ctx.note(both ? 'זו כפולה משותפת; כאן מחפשים את הקטנה ביותר.'
          : 'המכפיל ' + m(String(v)) + ' אינו מתחלק גם ב־4 וגם ב־6. חפשו עמודה עם אישור בשתי השורות; לא מחברים את המכנים.');
      }
    });
  }

  function signScene(ctx) {
    ctx.draw(panel(16, 6, 370, 51) + mt(201, 38, '2(2x + 1) − 3(x − 4) = 30', 19)
      + ht(201, 79, 'המינוס שייך לכל המונה השני', 14)
      + panel(118, 93, 166, 45) + mt(201, 123, '3(x − 4)', 23, PAL.main, 'signSource')
      + '<path d="M181 139 L110 169 M221 139 L292 169" stroke="' + PAL.main + '" stroke-width="3" fill="none"/>'
      + mt(100, 185, '3 · x', 20, PAL.main, 'signBranchX') + mt(302, 185, '3 · (−4)', 20, PAL.main, 'signBranchN')
      + mt(201, 218, '3x − 12', 23, PAL.dark, 'signExpansion')
      + ht(201, 246, 'נסו גורם, ואז בדקו את שני תוצרי הפילוג', 13, PAL.ink, 'signStatus')
      + inputArt('signHandle', -3, 3, 3, 'גורם חתום לפני הסוגריים; חיצים משנים ו־Enter או Space בודקים'));
    attachInput(ctx, {
      id: 'signHandle', label: 'גורם חתום', low: -3, high: 3, start: 3,
      minus: 'הקטן את הגורם החתום באחת', plus: 'הגדל את הגורם החתום באחת', checkLabel: 'בדוק פתיחת סוגריים',
      correct: function (v) { return v === -3; },
      render: function (v, done) {
        var c = -4 * v;
        ctx.el('signSource').textContent = fmt(v) + '(x − 4)';
        ctx.el('signBranchX').textContent = fmt(v) + ' · x';
        ctx.el('signBranchN').textContent = fmt(v) + ' · (−4)';
        ctx.el('signExpansion').textContent = fmt(v) + 'x ' + (c < 0 ? '− ' + Math.abs(c) : '+ ' + c);
        ctx.el('signStatus').textContent = done ? 'שני האיברים הוכפלו באותו גורם שלילי' : 'התצוגה התחתונה היא ניסוי, לא שינוי במשוואה';
        ctx.caption(done ? m('4x + 2 − 3x + 12 = 30 ⇒ x = 16') : 'למעלה מוצגת המשוואה לאחר כפל ב־6. למטה בודקים רק את פתיחת הסוגריים השניים.');
      },
      success: function () {
        ctx.note('נכון: ' + m('−3(x − 4) = −3x + 12') + '. המינוס לפני השבר חל על כל המונה. מכנסים: ' + m('x + 14 = 30 ⇒ x = 16') + '.', 'good');
        ctx.say('מינוס כפול מינוס נותן פלוס. שני החצים חייבים לשאת את הגורם מינוס שלוש.', { mood: 'happy' });
      },
      wrong: function (v) {
        ctx.note(v === 3 ? 'הגודל 3 נכון, אבל נשמט המינוס שלפני השבר. הגורם החתום צריך להיות ' + m('−3') + '.'
          : 'כפל ב־6 נותן גורם 3 לשבר שמכנהו 2, והמינוס שלפניו הופך את הגורם ל־' + m('−3') + '. הכפילו בו את שני איברי המונה.');
      }
    });
  }

  function substitutionScene(ctx) {
    ctx.draw(panel(16, 6, 370, 86) + frac(91, 43, 'x − 2', '4') + mt(165, 50, '+')
      + frac(240, 43, 'x + 2', '6') + mt(333, 50, '= 4', 22)
      + ht(201, 112, 'מציבים את הניחוש במשוואה המקורית', 14)
      + frac(91, 147, '−2', '4', 39, 'checkA') + mt(165, 155, '+')
      + frac(240, 147, '2', '6', 39, 'checkB') + mt(334, 155, '? 4', 21, PAL.ink, 'checkEq')
      + '<line x1="60" y1="205" x2="350" y2="205" stroke="' + PAL.line + '" stroke-width="5"/>'
      + '<line x1="295" y1="191" x2="295" y2="217" stroke="' + GOOD + '" stroke-width="3"/>'
      + mt(295, 187, '48', 14, GOOD)
      + '<circle id="checkGauge" cx="60" cy="205" r="8" fill="' + PAL.main + '"/>'
      + mt(201, 238, '−2 ≠ 48', 20, PAL.ink, 'checkScaled')
      + inputArt('substituteHandle', 0, 12, 0, 'ערך איקס לבדיקה; חיצים משנים ו־Enter או Space בודקים'));
    attachInput(ctx, {
      id: 'substituteHandle', label: 'ניחוש איקס', low: 0, high: 12, start: 0,
      minus: 'הקטן את איקס באחת', plus: 'הגדל את איקס באחת', checkLabel: 'בדוק הצבה במקור',
      correct: function (v) { return 3 * (v - 2) + 2 * (v + 2) === 48; },
      render: function (v, done) {
        var scaled = 3 * (v - 2) + 2 * (v + 2);
        ctx.el('checkATop').textContent = fmt(v - 2);
        ctx.el('checkBTop').textContent = fmt(v + 2);
        ctx.el('checkEq').textContent = scaled === 48 ? '= 4' : '≠ 4';
        ctx.el('checkGauge').setAttribute('cx', 60 + (scaled + 2) / 60 * 282);
        ctx.el('checkGauge').setAttribute('fill', scaled === 48 ? GOOD : PAL.main);
        ctx.el('checkScaled').textContent = fmt(scaled) + (scaled === 48 ? ' = 48' : ' ≠ 48');
        ctx.caption(done ? m('8 ÷ 4 + 12 ÷ 6 = 2 + 2 = 4')
          : 'המסילה משווה את שני האגפים אחרי כפל ב־12: ' + m('3(x − 2) + 2(x + 2)') + ' מול ' + m('48') + '.');
      },
      success: function () {
        ctx.note('נכון: ' + m('x = 10') + '. במקור המונים הם 8 ו־12, ושני השברים שווים ל־2. לכן ' + m('2 + 2 = 4') + '. המכנים 4 ו־6 קבועים ואינם אפס.', 'good');
        ctx.say('בדיקה היא חישוב של שני האגפים, לא רק מבט בתוצאה אחרי הכפל.', { mood: 'happy' });
      },
      wrong: function (v) {
        var scaled = 5 * v - 2;
        ctx.note('בהצבת ' + m('x = ' + v) + ' מתקבל, אחרי כפל ב־12, ' + m(fmt(scaled)) + ' באגף שמאל מול ' + m('48') + ' בימין. הניחוש אינו פתרון, אבל אינו ערך אסור: המכנים קבועים ולא מתאפסים.');
      }
    });
  }

  var steps = [
    {
      mode: 'intro', tA: 'משוואות עם מכנה מספרי עם אליהו',
      sub: 'מכנים קבועים: בוחרים מכפיל, שומרים על כל האיברים ובודקים הצבה.',
      tip: 'שלום, אני אליהו. כאן הנעלם במונה בלבד. נכפיל את שני אגפי המשוואה במכנה משותף מספרי שאינו אפס.',
      emoji: '÷', eq: m('M · A = M · B, M ≠ 0'),
      note: 'המכנים במשחק הם מספרים קבועים חיוביים. כל איקס ממשי מותר להצבה; לא נחפש ערכים אסורים ולא נפרק לגורמים.',
      cue: 'נפתח מעבדה להסרת מכנים', btn: 'מתחילים ←'
    },
    {
      mode: 'scene', tA: 'רשת המכנים: ארבע ושש',
      sub: 'בחרו מכנה משותף קטן ביותר בגרירה, בכפתורים או בחיצים; Enter או Space בודקים.',
      tip: 'המשוואה היא איקס ועוד 2 חלקי 4, ועוד איקס פחות 1 חלקי 6, שווה 3. חפשו כפולה משותפת לשני המכנים, ואז הכפילו גם את אגף ימין.',
      cue: 'מצאו עמודה עם אישור בשתי שורות המכנים', cueDone: 'כל האיברים הוכפלו. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'שני שברים עם מכנים 4 ו־6. רשת המספרים 1 עד 12 מסמנת כפולות של כל מכנה. ידית וכפתורים בוחרים מכפיל; 12 מבטל את שני המכנים ומכפיל גם את אגף ימין.',
      nudge: { target: 'commonHandle', text: 'חפשו אישור בשתי השורות. גרירה, כפתורים או חיצים משנים את המכפיל; Enter או Space בודקים.' }, setup: multiplesScene
    },
    {
      mode: 'quiz', tA: 'כפל בכל איבר, גם באגף ימין',
      sub: 'נתון: ' + m('(x + 1)') + ' חלקי 6 ועוד ' + m('(x − 2)') + ' חלקי 4 שווה 2. מה מתקבל לאחר כפל שני האגפים ב־12?',
      tip: 'חלקו את 12 בכל מכנה כדי למצוא את גורם המונה. הסוגריים שומרים על כל המונה, וגם המספר 2 מוכפל ב־12.',
      btn: 'המשך ←', win: 'נכון. הגורמים הם 2 ו־3, ואגף ימין הוא 24.', wrongSay: 'יש שלושה חלקים שצריכים את הכפל: השבר הראשון, השבר השני ואגף ימין.',
      opts: [
        { t: m('2(x + 1) + 3(x − 2) = 24'), c: true, f: 'נכון: ' + m('12 ÷ 6 = 2') + ', ' + m('12 ÷ 4 = 3') + ', וגם ' + m('12 · 2 = 24') + '. כל מונה נשאר בסוגריים.' },
        { t: m('2(x + 1) + 3(x − 2) = 2'), f: 'שכחתם את אגף ימין. כפל בשני אגפי המשוואה מחייב ' + m('12 · 2 = 24') + ', לא 2.' },
        { t: m('3(x + 1) + 2(x − 2) = 24'), f: 'הגורמים הוחלפו: לשבר שמכנהו 6 גורם 2, ולשבר שמכנהו 4 גורם 3.' },
        { t: m('2x + 1 + 3x − 2 = 24'), f: 'כפלתם רק את איקס בכל מונה. צריך לכפול גם את הקבועים: ' + m('2x + 2 + 3x − 6 = 24') + '.' }
      ],
      hints: ['חשבו כמה פעמים 6 וכמה פעמים 4 נכנסים ב־12.', 'השאירו את המונים בסוגריים; באגף ימין חשבו ' + m('12 · 2') + '.']
    },
    {
      mode: 'scene', tA: 'מפת פילוג: המינוס פועל פעמיים',
      sub: 'בחרו את הגורם החתום בגרירה, בכפתורים או בחיצים; Enter או Space בודקים את הפילוג.',
      tip: 'במשוואה: שני איקס ועוד 1 חלקי 3, פחות איקס פחות 4 חלקי 2, שווה 5. כפל ב־6 נותן את המשוואה העליונה. מהו הגורם של כל המונה השני?',
      cue: 'התאימו את הגורם החתום לסוגריים השניים', cueDone: 'המינוס חולק לשני האיברים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'המשוואה לאחר כפל ב־6 היא פעמיים הסוגריים שני איקס ועוד אחת, פחות שלוש פעמים הסוגריים איקס פחות ארבע, שווה 30. מפת פילוג עם שני חצים מראה איך גורם חתום מכפיל את איקס ואת מינוס ארבע.',
      nudge: { target: 'signHandle', text: 'הגורם לפני הסוגריים השניים כולל את המינוס. שנו אותו בגרירה, בכפתורים או בחיצים ואשרו ב־Enter או Space.' }, setup: signScene
    },
    {
      mode: 'quiz', tA: 'פותרים עם סימנים וסוגריים',
      sub: 'פתרו: ' + m('(3x − 2)') + ' חלקי 4 פחות ' + m('(x + 1)') + ' חלקי 6 שווה 4.',
      tip: 'כפל ב־12 נותן שלוש פעמים המונה הראשון פחות פעמיים כל המונה השני. פתחו סוגריים וכנסו איברים.',
      btn: 'המשך ←', win: 'נכון. אחרי הכפל מתקבל 7 איקס פחות 8 שווה 48, ולכן איקס שווה 8.',
      wrongSay: 'בדקו את שני הקבועים: מינוס 6 מהמונה הראשון ומינוס 2 מהמונה השני.',
      opts: [
        { t: m('x = −8'), f: 'אחרי הכינוס ' + m('7x − 8 = 48') + ', ולכן ' + m('7x = 56') + ' ולא מינוס 56. הפתרון חיובי.' },
        { t: m('x = 6'), f: 'הצבה במשוואה לאחר הכפל נותנת ' + m('7 · 6 − 8 = 34') + ' ולא 48. פתחו גם את המינוס לפני הסוגריים השניים.' },
        { t: m('x = 8'), c: true, f: m('3(3x − 2) − 2(x + 1) = 48 ⇒ 7x − 8 = 48 ⇒ x = 8') + '. במקור: 22 חלקי 4 פחות 9 חלקי 6 שווה 4.' },
        { t: m('x = 4'), f: 'הצבה נותנת ' + m('7 · 4 − 8 = 20') + ' ולא 48. המספר 4 הוא אגף ימין המקורי, לא ערך הנעלם.' }
      ],
      hints: ['המכנה המשותף הקטן ביותר של 4 ו־6 הוא 12; כופלים גם את 4 שבאגף ימין.', 'אחרי הפילוג: ' + m('9x − 6 − 2x − 2 = 48') + '. כנסו איברים ובודדו את איקס.']
    },
    {
      mode: 'scene', tA: 'מסילת ההצבה: חזרה לשברים המקוריים',
      sub: 'שנו את איקס בגרירה, בכפתורים או בחיצים; Enter או Space בודקים אם שני האגפים שווים.',
      tip: 'המשוואה היא איקס פחות 2 חלקי 4, ועוד איקס ועוד 2 חלקי 6, שווה 4. המסילה משווה ערכים לאחר כפל ב־12, אבל בודקים גם את השברים המקוריים שמעליה.',
      cue: 'מצאו איקס שעבורו שני השברים יחד שווים 4', cueDone: 'ההצבה במקור נכונה. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'המשוואה עם מכנים 4 ו־6, שורת שברים עם מונים המתעדכנים לפי ערך איקס, ומסילת השוואה מדויקת מול 48 לאחר כפל ב־12. איקס ניתן לשינוי בידית, בכפתורים ובמקלדת.',
      nudge: { target: 'substituteHandle', text: 'שנו את איקס בגרירה, בכפתורים או בחיצים עד שהמסילה פוגשת 48. Enter או Space בודקים גם את המקור.' }, setup: substitutionScene
    },
    {
      mode: 'quiz', tA: 'מועמד אינו בהכרח פתרון',
      sub: 'נתון: ' + m('(x − 1)') + ' חלקי 3 ועוד ' + m('(x + 3)') + ' חלקי 2 שווה 6. האם ' + m('x = 5') + ' פתרון?',
      tip: 'הציבו 5 בשני המונים. המכנים קבועים, ולכן 5 מותר להצבה; עכשיו צריך לבדוק שוויון.',
      btn: 'המשך ←', win: 'נכון. המועמד מותר להצבה, אבל אינו מקיים את המשוואה.',
      wrongSay: 'הבדילו בין מותר להצבה לבין פותר את המשוואה: חשבו ארבעה שלישים ועוד ארבע.',
      opts: [
        { t: 'כן, כי ארבעה שלישים ועוד ארבע שווה 6', f: 'ארבעה שלישים ועוד ארבע הם שישה עשר שלישים, לא 6. במכנה 3 המספר 6 הוא שמונה עשר שלישים.' },
        { t: 'לא: אגף שמאל שישה עשר שלישים, לא 6', c: true, f: 'בהצבת 5 מתקבל 4 חלקי 3 ועוד 8 חלקי 2. כלומר ארבעה שלישים ועוד ארבע, שהם שישה עשר שלישים. אגף ימין הוא שמונה עשר שלישים, ולכן אין שוויון.' },
        { t: 'לא, כי איקס שווה 5 מאפס את המכנה', f: 'המכנים הם 3 ו־2, לא ביטויים עם איקס. הם אינם מתאפסים. המועמד נפסל רק בגלל אי־שוויון האגפים.' },
        { t: 'אין פתרון, כי המכנים שונים', f: 'מכנים שונים אינם מונעים פתרון. כפל ב־6 נותן ' + m('2(x − 1) + 3(x + 3) = 36') + ', ולכן ' + m('5x = 29') + '; הפתרון הוא עשרים ותשע חמישיות.' }
      ],
      hints: ['המונים לאחר ההצבה הם 4 ו־8. חשבו כל שבר בנפרד.', 'כתבו גם את ארבע וגם את 6 בשלישים, והשוו את הסכומים.']
    },
    {
      mode: 'quiz', tA: 'משימת סיום: גם פתרון שלילי אפשרי',
      sub: 'פתרו: ' + m('(x + 2)') + ' חלקי 5 פחות ' + m('(x − 1)') + ' חלקי 3 שווה 3.',
      tip: 'כפל ב־15 נותן גורמים 3 ו־5; המינוס חל על כל הסוגריים השניים. בדקו את הפתרון במקור.',
      btn: 'לסיכום ←', win: 'מצוין. איקס שווה מינוס 17; במקור מתקבל מינוס 3 פחות מינוס 6, כלומר 3.',
      wrongSay: 'שמרו על המינוס: מינוס חמש כפול איקס פחות אחת הוא מינוס חמש איקס ועוד חמש.',
      opts: [
        { t: m('x = 17'), f: 'אחרי כינוס ' + m('−2x + 11 = 45') + ', לכן ' + m('−2x = 34') + '. החלוקה במינוס 2 נותנת מינוס 17, לא פלוס 17.' },
        { t: m('x = −22'), f: 'בהצבה אחרי הכפל מתקבל ' + m('−2 · (−22) + 11 = 55') + ' ולא 45. הקבועים לאחר הפילוג הם ' + m('6 + 5 = 11') + '.' },
        { t: m('x = −12'), f: 'בהצבה מתקבל ' + m('−2 · (−12) + 11 = 35') + ' ולא 45. צריך לכפול את אגף ימין ב־15 וגם לשמור על שני הקבועים.' },
        { t: m('x = −17'), c: true, f: m('3(x + 2) − 5(x − 1) = 45 ⇒ −2x + 11 = 45 ⇒ x = −17') + '. במקור: מינוס 15 חלקי 5 פחות מינוס 18 חלקי 3, כלומר ' + m('−3 − (−6) = 3') + '.' }
      ],
      hints: ['המכנה המשותף הקטן ביותר הוא 15; אגף ימין הופך ל־45.', 'פתחו: ' + m('3x + 6 − 5x + 5 = 45') + '. בודדו את איקס ואז חזרו לשברים המקוריים.']
    },
    {
      mode: 'finish', tA: 'הסרת המכנים בלי לאבד איברים', sub: 'מכנה משותף, כפל בכל האגפים, פילוג עם סימנים ובדיקת הצבה.',
      tip: 'כל הכבוד. המכנים קבועים ואינם אפס. הכפל במכנה משותף שאינו אפס שומר על הפתרונות, וההצבה במקור בודקת שלא טעינו בחישוב.',
      cue: 'אפשר לתרגל שוב', btn: 'שחקו שוב ↻', finalLead: 'למכנים מספריים חיוביים d ו־e, ולביטויים A ו־B במונים:',
      formula: m('A ÷ d + B ÷ e = C ⇔ eA + dB = deC') + ' · כופלים את כל האיברים; בדרך כלל נוח לבחור מכנה משותף קטן ביותר.'
    }
  ];
  window.NoamGame.boot({
    slug: 'numerical-denominator-equations-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'כפל כל אגפי המשוואה במכנה משותף', math: '2(x + 1) + 3(x − 2) = 24' },
      { step: 4, name: 'פתיחת סוגריים ושמירת סימנים', math: '7x − 8 = 48 ⇒ x = 8' },
      { step: 6, name: 'בדיקת מועמד במשוואה המקורית', math: '16 ÷ 3 ≠ 6' },
      { step: 7, name: 'פתרון מלא עם מכנים קבועים', math: '−2x + 11 = 45 ⇒ x = −17' }
    ]
  });
}());
