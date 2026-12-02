/** משוואות רציונליות — תחום, שקילות ובדיקת מועמד. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 270;

  function mathText(x, y, text, size, color) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr"'
      + ' font-family="Secular One, sans-serif" font-size="' + (size || 19) + '" fill="' + (color || PAL.ink) + '">' + text + '</text>';
  }
  function hebText(x, y, text, size, color) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl"'
      + ' font-family="Heebo, sans-serif" font-size="' + (size || 15) + '" font-weight="700" fill="' + (color || PAL.ink) + '">' + text + '</text>';
  }
  function fraction(x, y, top, bottom, color, size) {
    var c = color || PAL.main, fs = size || 20;
    return mathText(x, y - 12, top, fs, c)
      + '<line x1="' + (x - 56) + '" y1="' + y + '" x2="' + (x + 56) + '" y2="' + y + '" stroke="' + c + '" stroke-width="2.5" stroke-linecap="round"/>'
      + mathText(x, y + 27, bottom, fs, c);
  }

  /** A button-driven choice with the same selection/commit update via arrows. */
  function choiceScene(ctx, cfg) {
    var selected = 1;
    var finished = false;
    var tileCenters = [[103, 112], [299, 112], [103, 193], [299, 193]];
    var art = cfg.art;
    art += '<style>#choiceKeys:focus-visible{outline:none}#choiceKeys:focus-visible rect{stroke:' + PAL.warm + ';stroke-width:4}'
      + '.choiceTile.selected rect{stroke:' + PAL.warm + ';stroke-width:3.5}</style>';
    cfg.options.forEach(function (o, i) {
      var p = tileCenters[i];
      art += '<g id="choiceTile' + i + '" class="choiceTile' + (i === selected ? ' selected' : '') + '">'
        + '<rect x="' + (p[0] - 84) + '" y="' + (p[1] - 27) + '" width="168" height="54" rx="12" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
        + mathText(p[0], p[1] + 7, o.svg, o.size || 18, PAL.ink) + '</g>';
    });
    art += '<g id="choiceKeys" tabindex="0" role="radiogroup" aria-label="בחירת תשובה. חיצים משנים בחירה, ואנטר בודק">'
      + '<rect x="6" y="7" width="390" height="254" rx="16" fill="transparent" stroke="transparent" stroke-width="2"/></g>';
    ctx.draw(art);
    var handle = ctx.el('choiceKeys');
    var buttons = [];
    function update(index, commit) {
      if (finished) return;
      selected = (index + cfg.options.length) % cfg.options.length;
      cfg.options.forEach(function (_, i) {
        var tile = ctx.el('choiceTile' + i);
        tile.setAttribute('class', 'choiceTile' + (i === selected ? ' selected' : ''));
        buttons[i].setAttribute('aria-pressed', String(i === selected));
      });
      if (!commit) return;
      var option = cfg.options[selected];
      if (option.correct) {
        finished = true;
        ctx.caption(cfg.successMath);
        ctx.note(cfg.success, 'good');
        ctx.sfx('correct'); ctx.burst(14); ctx.solved();
      } else {
        ctx.note(option.feedback);
        ctx.sfx('error');
      }
    }
    cfg.options.forEach(function (o, i) {
      var b = ctx.button(o.button, function () { update(i, true); }, { id: 'choiceBtn' + i, ghost: i !== 0 });
      b.dir = 'ltr'; b.style.minWidth = '84px'; b.style.minHeight = '48px';
      b.setAttribute('aria-pressed', String(i === selected));
      buttons.push(b);
    });
    handle.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); update(selected - 1, false); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); update(selected + 1, false); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); update(selected, true); }
    });
    ctx.caption(cfg.caption);
    ctx.note(cfg.prompt);
    ctx.register('choiceKeys', handle);
  }

  function domainScene(ctx) {
    var art = hebText(201, 22, 'שומרי התחום: מה מאפס את המכנה?', 15, PAL.dark)
      + fraction(201, 70, 'x + 1', 'x − 2', PAL.main, 19) + mathText(315, 77, '= 2', 19, PAL.ink);
    choiceScene(ctx, {
      art: art,
      caption: 'תחום ההגדרה נקבע מהמכנה המקורי, לפני שמתחילים לפתור.',
      prompt: 'בחרו איזה ערך חייבים להוציא מן התחום. השתמשו בכפתור או בחיצים ואנטר.',
      successMath: m('x ≠ 2'),
      success: 'נכון. המכנה x − 2 מתאפס ב־x = 2, ולכן הערך הזה אסור. שלושת הערכים האחרים אינם מאפסים את המכנה.',
      options: [
        { button: 'x = 2', svg: 'x = 2', correct: true },
        { button: 'x = −2', svg: 'x = −2', feedback: 'בדקו את הסימן: x − 2 = 0 מתקבל ב־x = 2, לא ב־x = −2.' },
        { button: 'x = 0', svg: 'x = 0', feedback: 'המונה אינו קובע את הערך האסור. הציבו 0 במכנה x − 2: הוא שווה −2, לא אפס.' },
        { button: 'x = 1', svg: 'x = 1', feedback: 'הזזה של יחידה אינה מאפסת את x − 2. רק x = 2 נותן מכנה אפס.' }
      ]
    });
  }

  function equivalentScene(ctx) {
    var art = hebText(201, 24, 'כופלים את שני האגפים באותו מכנה', 15, PAL.dark)
      + fraction(98, 82, 'x + 1', 'x − 2', PAL.main, 18) + mathText(198, 89, '= 2', 18, PAL.ink)
      + mathText(300, 89, 'x ≠ 2', 16, PAL.warm);
    choiceScene(ctx, {
      art: art,
      caption: 'כבר קבענו x ≠ 2, לכן מותר לכפול במכנה x − 2.',
      prompt: 'בחרו את המשוואה שמתקבלת מכפל שני האגפים במכנה. כפתורים או חיצים ואנטר.',
      successMath: m('x + 1 = 2(x − 2)'),
      success: 'בדיוק. כפלנו את שני אגפי המשוואה ב־x − 2; באגף שמאל נשאר x + 1 ובאגף ימין מתקבל 2(x − 2).',
      options: [
        { button: 'x + 1 = 2(x − 2)', svg: 'x + 1 = 2(x − 2)', size: 16, correct: true },
        { button: 'x + 1 = 2x − 2', svg: 'x + 1 = 2x − 2', size: 16, feedback: 'כפלתם רק חלק מאגף ימין: יש להכפיל את 2 בכל המכנה x − 2, ולכן מתקבל 2(x − 2).' },
        { button: '2(x + 1) = 2(x − 2)', svg: '2(x + 1) = 2(x − 2)', size: 15, feedback: 'באגף שמאל המונה כבר x + 1; הכפל במכנה מבטל את המכנה, ולא מוסיף גורם 2 למונה.' },
        { button: 'x + 1 = 2x + 4', svg: 'x + 1 = 2x + 4', size: 16, feedback: 'שמרו על הסימן: 2 כפול (x − 2) הוא 2x − 4, לא 2x + 4.' }
      ]
    });
  }

  function checkScene(ctx) {
    var art = hebText(201, 22, 'בדקו את המועמד במשוואה המקורית', 15, PAL.dark)
      + mathText(91, 57, 'x = 5', 18, PAL.main)
      + fraction(91, 100, '5 + 1', '5 − 2', PAL.main, 17)
      + mathText(176, 107, '= 2', 17, PAL.ink)
      + mathText(286, 57, 'x = 2', 18, PAL.warm)
      + fraction(286, 100, '2 + 1', '2 − 2', PAL.warm, 17)
      + hebText(286, 150, 'מכנה אפס', 13, PAL.warm);
    choiceScene(ctx, {
      art: art,
      caption: 'מועמד חייב לקיים את המשוואה המקורית וגם להיות בתחום.',
      prompt: 'בחרו את הבדיקה המלאה. לחצו על כפתור או נווטו בחיצים ואנטר.',
      successMath: m('6 ÷ 3 = 2') + '; ' + m('x = 2') + ' אסור',
      success: 'נכון: בהצבת x = 5 מתקבל 6 חלקי 3, כלומר 2 — אגף ימין. x = 2 אינו מועמד חוקי: הוא מאפס את המכנה במשוואה המקורית.',
      options: [
        { button: 'x = 5 תקף; x = 2 אסור', svg: '5 תקף; 2 אסור', size: 15, correct: true },
        { button: 'x = 2 תקף כי התקבל בפתרון', svg: '2 תקף כי התקבל', size: 15, feedback: 'פתרון אלגברי אינו מבטל את תחום ההגדרה: ב־x = 2 המכנה המקורי מתאפס ולכן הביטוי אינו מוגדר.' },
        { button: 'מספיק לבדוק אחרי הכפל', svg: 'רק המשוואה החדשה', size: 15, feedback: 'צריך לחזור למשוואה המקורית: כפל במכנה עלול להכניס ערך שאסור בו, כמו x = 2.' },
        { button: 'x = 5 אסור כי המונה 6', svg: '5 אסור כי 6 במונה', size: 15, feedback: 'מונה שאינו אפס אינו בעיה. ב־x = 5 המכנה הוא 3, והמנה 6 חלקי 3 שווה ל־2.' }
      ]
    });
  }

  function bonusSetup(box, ctx) {
    var tasks = [
      { a: 1, b: 2, k: 2, answer: 5 },
      { a: 1, b: -1, k: 2, answer: -1 },
      { a: 2, b: -1, k: 3, answer: -0.5 },
      { a: -1, b: 2, k: 3, answer: 2.5 },
      { a: 0, b: 2, k: 3, answer: 3 }
    ];
    var taskIndex = 0, guess = 0;
    box.innerHTML = '<div class="bTitle">מכונת משוואות עם תחום</div>'
      + '<div class="bSub">פתרו את המשוואה, בדקו שהמועמד אינו הערך האסור, ואז בדקו את תשובתכם. אפשר להשתמש בכפתורים ובמקלדת.</div>'
      + '<div class="bChip" data-bonus-equation dir="ltr"></div>'
      + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr"><b>ניחוש x</b>'
      + '<button type="button" id="bonusMinus" aria-label="הקטן את הניחוש בחצי">−</button>'
      + '<bdi class="var math" id="bonusGuess" aria-live="polite">0</bdi>'
      + '<button type="button" id="bonusPlus" aria-label="הגדל את הניחוש בחצי">+</button></div></div>'
      + '<div class="bForms" data-bonus-work dir="ltr"></div>'
      + '<div class="bOk" id="bonusResult" role="status" aria-live="polite"></div>'
      + '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">'
      + '<button type="button" class="bOk" id="bonusCheck" style="min-height:44px;padding:8px 16px">בדקו תשובה</button>'
      + '<button type="button" class="bDice" id="bonusRoll">תרגיל חדש</button></div>';
    var equation = box.querySelector('[data-bonus-equation]');
    var work = box.querySelector('[data-bonus-work]');
    var status = box.querySelector('#bonusResult');
    function fmt(n) { return Number.isInteger(n) ? String(n).replace('-', '−') : String(n).replace('-', '−'); }
    function render() {
      var t = tasks[taskIndex];
      var top = 'x ' + (t.a < 0 ? '− ' + fmt(-t.a) : '+ ' + fmt(t.a));
      var bottom = 'x ' + (t.b < 0 ? '+ ' + fmt(-t.b) : '− ' + fmt(t.b));
      equation.innerHTML = '<div style="display:inline-flex;align-items:center;gap:10px;direction:ltr">'
        + '<span style="display:inline-flex;flex-direction:column;align-items:center;line-height:1.15"><bdi>' + top + '</bdi>'
        + '<span style="width:100%;border-top:2px solid currentColor"></span><bdi>' + bottom + '</bdi></span>'
        + '<bdi>= ' + t.k + '</bdi></div>';
      box.querySelector('#bonusGuess').textContent = fmt(guess);
      work.innerHTML = '<div>תחום: x ≠ ' + fmt(t.b) + '</div><div>אחרי כפל במכנה: x + ' + fmt(t.a) + ' = ' + t.k + '(x − ' + fmt(t.b) + ')</div>';
      status.textContent = '';
    }
    box.querySelector('#bonusMinus').addEventListener('click', function () {
      guess = Math.max(-6, Math.round((guess - 0.5) * 2) / 2); ctx.sfx('click'); render();
    });
    box.querySelector('#bonusPlus').addEventListener('click', function () {
      guess = Math.min(8, Math.round((guess + 0.5) * 2) / 2); ctx.sfx('click'); render();
    });
    box.querySelector('#bonusCheck').addEventListener('click', function () {
      var t = tasks[taskIndex];
      if (guess === t.answer && guess !== t.b) {
        status.textContent = 'נכון: x = ' + fmt(guess) + ' בתחום, ומקיים את המשוואה.';
        status.style.color = '#1d7a46'; ctx.sfx('correct');
      } else if (guess === t.b) {
        status.textContent = 'הניחוש מאפס את המכנה ולכן אסור. בדקו את תחום ההגדרה.';
        status.style.color = '#b4233d'; ctx.sfx('error');
      } else {
        status.textContent = 'עוד לא. כופלו את שני האגפים במכנה, פתרו, ואז בדקו את התחום.';
        status.style.color = '#b4233d'; ctx.sfx('error');
      }
    });
    box.querySelector('#bonusRoll').addEventListener('click', function () {
      taskIndex = (taskIndex + 1 + Math.floor(Math.random() * (tasks.length - 1))) % tasks.length;
      guess = 0; ctx.sfx('click'); render();
    });
    render();
  }

  var steps = [
    {
      mode: 'intro', tA: 'משוואות רציונליות', sub: 'תחום קודם, משוואה שקולה אחר כך, ובדיקת המועמד במקור.',
      tip: 'שלום, אני אליהו. נפתור משוואה עם משתנה במכנה. קודם בודקים איפה מותר להציב.',
      emoji: '÷', eq: m('(x + 1) ÷ (x − 2) = 2'),
      art: '<svg viewBox="0 0 360 140" width="100%" role="img" aria-label="איקס ועוד אחת מעל קו שבר ואיקס פחות שתיים מתחתיו, שווה שתיים">'
        + hebText(180, 22, 'המשוואה המקורית', 14, PAL.dark) + fraction(110, 76, 'x + 1', 'x − 2', PAL.main, 22)
        + mathText(235, 83, '= 2', 22, PAL.ink) + '</svg>',
      note: 'כל ערך שמאפס מכנה אסור. אחרי שמוצאים מועמד, חוזרים למשוואה המקורית ובודקים שהוא מוגדר ומקיים אותה.',
      cue: 'קודם בודקים איפה מותר להציב', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'שומרי התחום', sub: 'זהו את הערך האסור. בחרו בכפתור או השתמשו בחיצים וב־Enter.',
      tip: 'המכנה הוא x − 2. מצאו איזה ערך הופך אותו לאפס; אפשר לבחור בכפתור או לנווט בחיצים ולאשר ב־Enter.',
      cue: 'סמנו את הערך שמאפס את המכנה', cueDone: 'התחום מוגדר: x ≠ 2. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'המשוואה איקס ועוד אחת מעל איקס פחות שתיים שווה שתיים; בוחרים איזה ערך מאפס את המכנה בין ארבע אפשרויות.',
      nudge: { target: 'choiceKeys', text: 'המכנה מתאפס כאשר x פחות 2 שווה לאפס. בחרו בכפתור, או נווטו בחיצים ואשרו ב־Enter.' }, setup: domainScene
    },
    {
      mode: 'quiz', tA: 'ערך אסור במכנה', sub: 'במשוואה ' + m('(x + 1) ÷ (x − 2) = 2') + ', מה חייבים לרשום בתחום?',
      tip: 'פתרו את x − 2 = 0. המונה אינו קובע אם המנה מוגדרת.', btn: 'המשך ←',
      win: 'נכון. המכנה מתאפס ב־x = 2, ולכן x = 2 אינו בתחום.', wrongSay: 'התמקדו במכנה בלבד: מצאו מתי x − 2 שווה לאפס.',
      hints: ['השוו את המכנה לאפס: x − 2 = 0.', 'הוסיפו 2 לשני האגפים.', 'מתקבל x = 2, ולכן x ≠ 2 בתחום.'],
      opts: [
        { t: m('x ≠ 2'), c: true, f: 'בדיוק: x = 2 מאפס את המכנה x − 2, ולכן הוא הערך היחיד האסור כאן.' },
        { t: m('x ≠ −2'), f: 'הסימן התהפך בטעות. x − 2 = 0 נותן x = 2, לא −2.' },
        { t: m('x ≠ 0'), f: 'בדקו את המכנה: בהצבת x = 0 מתקבל −2, שאינו אפס. הערך האסור הוא 2.' },
        { t: 'כל x מותר', f: 'תחום אינו כל המספרים: ב־x = 2 המכנה מתאפס והמשוואה אינה מוגדרת.' }
      ]
    },
    {
      mode: 'scene', tA: 'כפל שקול', sub: 'בחרו משוואה שמתקבלת מכפל שני האגפים ב־x − 2. כפתורים או חיצים ו־Enter.',
      tip: 'כבר ידוע ש־x אינו 2, ולכן המכנה אינו אפס. כופלים את שני האגפים באותו גורם.',
      cue: 'בנו משוואה שקולה בלי לשנות אגף אחד בלבד', cueDone: 'הכפל השקול נכון. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'המשוואה הרציונלית והמגבלה איקס אינו 2; בוחרים בין ארבע תוצאות של כפל שני אגפי המשוואה במכנה.',
      nudge: { target: 'choiceKeys', text: 'המכנה מתבטל באגף שמאל; באגף ימין יש להכפיל את 2 בכל x פחות 2.' }, setup: equivalentScene
    },
    {
      mode: 'quiz', tA: 'פותרים את המשוואה השקולה', sub: 'פתרו: ' + m('x + 1 = 2x − 4') + '.',
      tip: 'אספו את איברי x באגף אחד ואת המספרים באגף השני; שימו לב לסימנים.', btn: 'המשך ←',
      win: 'נכון: מחסרים x ומוסיפים 4, ומקבלים x = 5.', wrongSay: 'בדקו את העברת האיברים: x + 1 = 2x − 4.',
      hints: ['הוסיפו 4 לשני האגפים: x + 5 = 2x.', 'החסירו x משני האגפים.', 'מתקבל x = 5. עדיין צריך לבדוק אותו במשוואה המקורית.'],
      opts: [
        { t: m('x = −5'), f: 'בעת העברת −4 לאגף שמאל מוסיפים 4, ולכן מתקבל x + 5 = 2x ואז x = 5.' },
        { t: m('x = 3'), f: 'הקבוע באגף ימין הוא −4; כשמעבירים אותו שמאלה הוא נהיה +4, לא +2.' },
        { t: m('x = 5'), c: true, f: 'נכון: x + 1 = 2x − 4 מוביל ל־x + 5 = 2x ולכן x = 5.' },
        { t: m('x = 6'), f: 'בדקו: הצבה ב־x + 1 = 2x − 4 נותנת 7 מול 8, לכן 6 אינו פתרון.' }
      ]
    },
    {
      mode: 'scene', tA: 'בודקים את המועמד', sub: 'חזרו למשוואה המקורית. בחרו את הבדיקה שמאשרת רק פתרון חוקי.',
      tip: 'הציבו x = 5 במונה ובמכנה. בנוסף בדקו את הערך האסור x = 2; משוואה חדשה לבדה אינה מספיקה.',
      cue: 'בדקו הצבה במקור וגם את תחום ההגדרה', cueDone: 'x = 5 מקיים את המקור; x = 2 נשאר אסור. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'בדיקת x שווה חמש נותנת שש מעל שלוש ושווה שתיים; בדיקת x שווה שתיים נותנת מכנה אפס.',
      nudge: { target: 'choiceKeys', text: 'ב־x = 5 המנה היא שש חלקי שלוש; ב־x = 2 המכנה מתאפס. בחרו את המסקנה המלאה.' }, setup: checkScene
    },
    {
      mode: 'quiz', tA: 'איזה מועמד מתקבל?', sub: 'הפתרון האלגברי הוא ' + m('x = 5') + ', והתחום דורש ' + m('x ≠ 2') + '.',
      tip: 'מועמד תקף אם אינו הערך האסור וגם מקיים את המשוואה המקורית.', btn: 'המשך ←',
      win: 'נכון: 5 אינו 2, והצבתו במשוואה המקורית נותנת 6 חלקי 3, כלומר 2.', wrongSay: 'בדקו גם את התחום וגם את המשוואה המקורית, לא רק את הפתרון האלגברי.',
      hints: ['האם המועמד מאפס את המכנה x − 2?', 'הציבו 5: המונה 6 והמכנה 3.', '6 חלקי 3 שווה 2, לכן x = 5 תקף.'],
      opts: [
        { t: m('x = 2'), f: 'x = 2 מאפס את המכנה המקורי, ולכן אינו פתרון מותר גם אם הופיע בדרך האלגברית.' },
        { t: 'אין פתרון', f: 'יש פתרון: x = 5 אינו הערך האסור, ובהצבה מתקבלת מנה 6 חלקי 3 ששווה ל־2.' },
        { t: m('x = −2'), f: '−2 אינו הערך האסור, אך אינו פותר את המשוואה: המנה היא 1 חלקי 4, לא 2.' },
        { t: m('x = 5'), c: true, f: 'נכון: 5 אינו 2, ובהצבה מתקבל (5 + 1) חלקי (5 − 2), כלומר 6 חלקי 3 = 2.' }
      ]
    },
    {
      mode: 'quiz', tA: 'צייד הטעות', sub: 'תלמיד פתר את המשוואה החדשה וקיבל ' + m('x = 2') + '. מה המסקנה הנכונה?',
      tip: 'אל תסתפקו באלגברה אחרי כפל במכנה. בדקו אם התוצאה חוקית במשוואה המקורית.', btn: 'לסיכום ←',
      win: 'בדיוק. x = 2 מאפס את המכנה המקורי ולכן המשוואה אינה מוגדרת שם; זהו פתרון זר שיש לפסול.', wrongSay: 'השוו את המועמד לתחום ההגדרה שמצאתם בתחילת הדרך.',
      hints: ['מה קורה למכנה x − 2 כשמציבים x = 2?', 'כפל במכנה תקף רק כשאותו מכנה אינו אפס.', 'אם המכנה מתאפס, הערך אינו יכול להיות פתרון של המשוואה המקורית.'],
      opts: [
        { t: 'להשאיר אותו, כי התקבל באלגברה', f: 'האלגברה אינה מרחיבה את תחום המקור. חייבים לפסול ערך שמאפס את המכנה.' },
        { t: 'לבדוק רק במשוואה החדשה', f: 'המשוואה החדשה נוצרה מכפל במכנה; יש לבדוק במשוואה המקורית כדי לגלות ערכים אסורים.' },
        { t: 'להחליף את התחום ל־x ≠ −2', f: 'תחום נקבע מהמכנה x − 2, שמתאפס ב־x = 2. הסימן אינו משתנה.' },
        { t: 'לפסול: x = 2 מאפס מכנה', c: true, f: 'נכון: x − 2 = 0 כאשר x = 2, לכן הביטוי המקורי אינו מוגדר והמועמד נפסל.' }
      ]
    },
    {
      mode: 'finish', tA: 'שלושה צעדים לפתרון בטוח', sub: 'תחום, משוואה שקולה, בדיקה במשוואה המקורית.',
      tip: 'כל הכבוד. תחום ההגדרה הוא חלק מהפתרון, לא הערת שוליים.', cue: 'אפשר לתרגל משוואה חדשה או לשחק שוב', btn: 'שחקו שוב ↻',
      finalLead: 'לפני כפל במכנה מזהים ערכים אסורים; בסוף בודקים כל מועמד במשוואה המקורית.',
      formula: m('x ≠ 2;  x + 1 = 2(x − 2);  x = 5') + ' — הפתרון החוקי'
    }
  ];

  window.NoamGame.boot({
    slug: 'rational-equations-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'תחום מתוך המכנה', math: 'x − 2 = 0' },
      { step: 4, name: 'פתרון משוואה שקולה', math: 'x + 1 = 2x − 4' },
      { step: 6, name: 'בדיקת מועמד', math: '6 ÷ 3 = 2' },
      { step: 7, name: 'פסילת פתרון זר', math: 'x = 2 ⇒ x − 2 = 0' }
    ],
    bonus: {
      label: 'מכונת תרגול', closeLabel: 'סגירת התרגול',
      hint: 'פתרו, רשמו תחום, ובדקו שהמועמד חוקי.', setup: bonusSetup
    }
  });
}());
