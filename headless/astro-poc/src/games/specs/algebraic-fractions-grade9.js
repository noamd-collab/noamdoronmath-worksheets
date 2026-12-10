/** צמצום שברים אלגבריים: גורמים, פירוק ותחום הצבה. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402;
  var H = 320;
  function mathSvg(x, y, text, size, color, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 19)
      + '" fill="' + (color || PAL.ink) + '">' + text + '</text>';
  }
  function hebSvg(x, y, text, size, color) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl"'
      + ' font-family="Heebo, sans-serif" font-size="' + (size || 15) + '" font-weight="700" fill="'
      + (color || PAL.ink) + '">' + text + '</text>';
  }
  function fractionSvg(x, y, top, bottom, color, size) {
    var c = color || PAL.ink;
    return mathSvg(x, y - 10, top, size || 21, c)
      + '<line x1="' + (x - 48) + '" y1="' + y + '" x2="' + (x + 48) + '" y2="' + y
      + '" stroke="' + c + '" stroke-width="2.5" stroke-linecap="round"/>'
      + mathSvg(x, y + 28, bottom, size || 21, c);
  }
  function sceneArt(title, content) {
    return hebSvg(201, 20, title, 15, PAL.dark) + content;
  }
  function buildChoiceScene(ctx, cfg) {
    var selected = 0;
    var moved = false;
    var startX = 0, startY = 0, offX = 0, offY = 0, over = false;
    var options = cfg.options;
    var markup = sceneArt(cfg.artTitle, cfg.art)
      + '<style>#choiceBoard [tabindex]:focus-visible rect{stroke:' + PAL.warm + ';stroke-width:4}#dropTarget{transition:fill .12s,stroke .12s}</style>'
      + '<rect id="dropTarget" x="117" y="112" width="168" height="42" rx="12" fill="#fff" stroke="' + PAL.main + '" stroke-width="2.5" stroke-dasharray="6 4"/>'
      + hebSvg(201, 138, 'גררו תשובה לכאן או בחרו בכפתור', 12, PAL.dark);
    options.forEach(function (option, i) {
      var x = i % 2 === 0 ? 103 : 299;
      var y = i < 2 ? 198 : 276;
      markup += '<g id="choice' + i + '" class="choice-card" transform="translate(' + x + ' ' + y + ')" tabindex="0" role="button"'
        + ' aria-label="אפשרות ' + (i + 1) + ': ' + option.title + '. ' + option.math + '; חצים בוחרים ואנטר בודק" style="cursor:grab;touch-action:none">'
        + '<rect x="-82" y="-31" width="164" height="62" rx="12" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
        + hebSvg(0, -5, option.title, 12, PAL.dark)
        + mathSvg(0, 18, option.math, 14, PAL.ink)
        + '</g>';
    });
    ctx.draw('<g id="choiceBoard">' + markup + '</g>');
    ctx.caption(cfg.caption);
    var target = ctx.el('dropTarget');
    function paintSelection() {
      options.forEach(function (_, i) {
        var rect = ctx.el('choice' + i).querySelector('rect');
        rect.setAttribute('stroke', i === selected ? PAL.warm : PAL.line);
        rect.setAttribute('stroke-width', i === selected ? '3.2' : '2');
        ctx.el('choice' + i).setAttribute('aria-pressed', String(i === selected));
      });
    }
    function commit(index) {
      selected = index;
      paintSelection();
      var choice = options[index];
      if (choice.correct) {
        ctx.note(cfg.success, 'good');
        ctx.caption(cfg.successMath || cfg.caption);
        ctx.sfx('correct');
        ctx.burst(12);
        ctx.solved();
      } else {
        ctx.sfx('error');
        ctx.note(choice.feedback);
      }
    }
    options.forEach(function (option, i) {
      var card = ctx.el('choice' + i);
      card.addEventListener('focus', function () { selected = i; paintSelection(); });
      card.addEventListener('click', function () {
        if (moved) { moved = false; return; }
        commit(i);
      });
      card.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
          event.preventDefault(); selected = (i + 1) % options.length; ctx.el('choice' + selected).focus(); paintSelection();
        } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
          event.preventDefault(); selected = (i + options.length - 1) % options.length; ctx.el('choice' + selected).focus(); paintSelection();
        } else if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault(); commit(i);
        }
      });
      ctx.drag(card, {
        start: function (x, y) {
          selected = i; startX = x; startY = y;
          var tr = card.getAttribute('transform').match(/translate\(([-\d.]+)\s+([-\d.]+)\)/);
          offX = Number(tr[1]) - x; offY = Number(tr[2]) - y; over = false; paintSelection();
        },
        move: function (x, y) {
          if (Math.abs(x - startX) + Math.abs(y - startY) > 8) moved = true;
          card.setAttribute('transform', 'translate(' + (x + offX) + ' ' + (y + offY) + ')');
          over = x >= 112 && x <= 290 && y >= 107 && y <= 160;
          target.setAttribute('fill', over ? PAL.soft : '#fff');
          target.setAttribute('stroke', over ? PAL.main : PAL.line);
        },
        end: function () {
          card.setAttribute('transform', 'translate(' + (i % 2 === 0 ? 103 : 299) + ' ' + (i < 2 ? 198 : 276) + ')');
          target.setAttribute('fill', '#fff'); target.setAttribute('stroke', PAL.main);
          if (moved && over) commit(i);
          if (moved) setTimeout(function () { moved = false; }, 250);
        }
      });
      ctx.button('אפשרות ' + (i + 1), function () { commit(i); }, { id: 'choiceButton' + i, ghost: i !== 0 });
    });
    paintSelection();
    ctx.register('drop-target', target);
    ctx.note(cfg.prompt);
  }
  function firstScene(ctx) {
    var art = hebSvg(104, 45, 'הביטוי הראשון', 12, PAL.dark) + fractionSvg(104, 70, '6x', '9x', PAL.main, 20)
      + hebSvg(298, 45, 'הביטוי השני', 12, PAL.dark) + fractionSvg(298, 70, 'x + 3', 'x', PAL.warm, 17);
    buildChoiceScene(ctx, {
      artTitle: 'בדקו בנפרד כל מנה', art: art,
      caption: 'חפשו גורמים כופליים שלמים, לא אות שמופיעה בתוך סכום.',
      prompt: 'בחרו את ההסבר הנכון לשני הביטויים.',
      success: 'נכון. בראשון מצמצמים את הגורם הכופלי 3x ומקבלים שני שלישים. בשני x אינו גורם של כל המונה, ולכן אין לצמצמו. בשניהם המכנה המקורי מתאפס ב־x = 0.',
      successMath: m('6x ÷ 9x = 2 ÷ 3; x ≠ 0'),
      options: [
        { title: 'מצמצמים רק גורם', math: '6x ÷ 9x = 2 ÷ 3', correct: true },
        { title: 'מצמצמים בכל מונה', math: 'x + 3 → 3', feedback: 'אי אפשר למחוק x מתוך x + 3: זה סכום, לא גורם כופלי של כל המונה.' },
        { title: 'אין צמצום בשניהם', math: '6x ÷ 9x נשאר', feedback: 'ב־6x וב־9x יש גורם כופלי משותף 3x; חלוקה בו נותנת שני שלישים, כאשר x ≠ 0.' },
        { title: 'אין ערך אסור', math: 'x יכול להיות 0', feedback: 'x מאפס את המכנה בשני הביטויים, ולכן x = 0 אסור גם אם צמצמת גורם.' }
      ]
    });
  }
  function factorScene(ctx) {
    var art = hebSvg(201, 43, 'פרקו את המונה לפני צמצום', 13, PAL.dark)
      + fractionSvg(201, 75, 'x² − 9', '(x − 3)(x + 3)', PAL.main, 18);
    buildChoiceScene(ctx, {
      artTitle: 'מהלך מלא ושמירת התחום', art: art,
      caption: 'הביטוי המקורי אוסר כל ערך שמאפס את המכנה.',
      prompt: 'בחרו את הפירוק, הצמצום והתחום הנכונים.',
      success: 'מצוין. מפרקים תחילה את הפרש הריבועים, מצמצמים את הגורם הכופלי x + 3, וזוכרים שהמכנה המקורי התאפס גם ב־x = 3 וגם ב־x = −3.',
      successMath: m('x² − 9 = (x − 3)(x + 3); x ≠ ±3'),
      options: [
        { title: 'פירוק וצמצום', math: 'x² − 9 = (x − 3)(x + 3)', correct: true },
        { title: 'מחיקת איבר', math: 'x² − 9 → x²', feedback: 'לא מצמצמים איבר מתוך הפרש. כתבו תחילה x² − 9 = (x − 3)(x + 3), ורק אז צמצמו גורם משותף.' },
        { title: 'אין תחום אסור', math: 'x ≠ 3 בלבד', feedback: 'המכנה המקורי הוא (x − 3)(x + 3), ולכן גם x = 3 וגם x = −3 מאפסים אותו.' },
        { title: 'תחום אחרי צמצום', math: 'x יכול להיות ±3', feedback: 'הצמצום אינו משנה את תחום הביטוי המקורי: גם x = 3 וגם x = −3 נשארים אסורים.' }
      ]
    });
  }
  function domainScene(ctx) {
    var art = hebSvg(201, 43, 'גורם משותף בביטוי המקורי', 13, PAL.dark)
      + fractionSvg(201, 75, '(x − 4)(x + 2)', 'x − 4', PAL.warm, 17);
    buildChoiceScene(ctx, {
      artTitle: 'תחום לפני ואחרי צמצום', art: art,
      caption: 'אחרי צמצום מתקבל x + 2, אך יש לזכור מאין הגיע הביטוי.',
      prompt: 'בחרו את כלל התחום הנכון.',
      success: 'בדיוק. מצמצמים את הגורם x − 4 ומקבלים x + 2, אבל הערך x = 4 עדיין אסור משום שאיפס את המכנה המקורי.',
      successMath: m('x + 2; x ≠ 4'),
      options: [
        { title: 'שומרים את האיסור', math: 'x ≠ 4', correct: true },
        { title: 'הצמצום מתיר הכול', math: 'כל x מותר', feedback: 'צמצום אינו מחזיר לתחום ערך שאיפס את המכנה המקורי. x = 4 נשאר אסור.' },
        { title: 'אוסרים ערך שגוי', math: 'x ≠ −4', feedback: 'הגורם הוא x − 4. הוא מתאפס כאשר x = 4, לא כאשר x = −4.' },
        { title: 'משאירים גורם', math: 'x(x − 4)', feedback: 'יש גורם כופלי זהה x − 4 במונה ובמכנה; אחרי הצמצום מתקבל x + 2, תוך שמירת x ≠ 4.' }
      ]
    });
  }
  function bonusSetup(box) {
    box.innerHTML = '<div class="bTitle">מעבדת צמצום אקראית</div>'
      + '<div class="bSub">הגורם המשתנה והמספר שמופיע בשני הצדדים ניתנים לצמצום; המכנה לעולם אינו אפס.</div>'
      + '<div class="bChip" id="bonusChip"></div><div class="bForms" id="bonusForms"></div>'
      + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
      + '<button type="button" id="bonusMinus" aria-label="הקטן את הגורם המשותף">−</button>'
      + '<span dir="rtl" style="font:700 13px Heebo,sans-serif">הגורם המשותף</span>'
      + '<bdi class="var" id="bonusMultiplier" aria-live="polite">2</bdi>'
      + '<button type="button" id="bonusPlus" aria-label="הגדל את הגורם המשותף">+</button></div></div>'
      + '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">'
      + '<button type="button" class="bOk" id="bonusCheck">בדוק את הצמצום</button>'
      + '<button type="button" class="bDice" id="bonusRoll">הגרל תרגיל חדש</button></div>'
      + '<div class="bOk" id="bonusFeedback" aria-live="polite"></div>';
    var numerators = [2, 3, 4, 5, 7, 8];
    var denominators = [3, 4, 5, 6, 7, 8, 9];
    var letters = ['x', 'y', 'a', 'b', 't'];
    var a = 2, b = 3, k = 2, letter = 'x';
    var chip = box.querySelector('#bonusChip');
    var forms = box.querySelector('#bonusForms');
    var multi = box.querySelector('#bonusMultiplier');
    var feedback = box.querySelector('#bonusFeedback');
    function roll() {
      var pairs = [];
      numerators.forEach(function (n) { denominators.forEach(function (d) {
        if (n < d && gcd(n, d) === 1) pairs.push([n, d]);
      }); });
      var pair = pairs[Math.floor(Math.random() * pairs.length)];
      a = pair[0]; b = pair[1]; k = 1 + Math.floor(Math.random() * 8);
      letter = letters[Math.floor(Math.random() * letters.length)];
      render();
    }
    function gcd(a0, b0) { return b0 ? gcd(b0, a0 % b0) : a0; }
    function render() {
      chip.textContent = 'גורם משותף: ' + k + ' × ' + letter;
      multi.textContent = String(k);
      var top = a * k + letter;
      var bottom = b * k + letter;
      forms.innerHTML = '<div dir="ltr" style="display:inline-flex;flex-direction:column;align-items:center;line-height:1.2">'
        + '<bdi>' + top + '</bdi><span style="width:100%;border-top:2px solid currentColor"></span><bdi>' + bottom + '</bdi></div>'
        + '<div>אחרי צמצום: <bdi dir="ltr">' + a + ' ÷ ' + b + '</bdi> · בתנאי ש־<bdi dir="ltr">' + letter + ' ≠ 0</bdi></div>';
      feedback.textContent = '';
    }
    box.querySelector('#bonusMinus').addEventListener('click', function () { k = Math.max(1, k - 1); render(); });
    box.querySelector('#bonusPlus').addEventListener('click', function () { k = Math.min(12, k + 1); render(); });
    box.querySelector('#bonusCheck').addEventListener('click', function () {
      feedback.textContent = 'נכון: הגורם המשותף הוא ' + k + ' × ' + letter + '. לאחר חלוקה בו נשארים ' + a + ' ו־' + b + ', והערך ' + letter + ' = 0 עדיין אסור.';
    });
    box.querySelector('#bonusRoll').addEventListener('click', roll);
    render();
  }
  var steps = [
    {
      mode: 'intro', tA: 'צמצום שברים אלגבריים', sub: 'מצמצמים גורמים כופליים, לא איברים מתוך סכום.',
      tip: 'שלום, אני אליהו. שבר הוא מנה של מונה ומכנה; נלמד לצמצם בלי לשנות את הערך ובלי לשכוח ערכים אסורים.',
      emoji: '÷', eq: m('6x ÷ 9x = 2 ÷ 3'),
      art: '<svg viewBox="0 0 360 150" width="100%" role="img" aria-label="שש איקס חלקי תשע איקס מצטמצם לשני שלישים">'
        + hebSvg(90, 23, 'אותו גורם כופלי', 13, PAL.dark) + fractionSvg(90, 74, '6x', '9x', PAL.main, 23)
        + mathSvg(182, 81, '→', 25, PAL.warm) + fractionSvg(276, 74, '2', '3', PAL.main, 23) + '</svg>',
      note: 'כדי לצמצם חייבים לחלק את כל המונה ואת כל המכנה באותו גורם שאינו אפס. אם המונה הוא סכום, מפרקים לגורמים לפני שמחפשים גורם משותף.',
      cue: 'נבדוק כל גורם בנפרד', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'גורם או איבר?', sub: 'בדקו את שני הביטויים ובחרו הסבר בגרירה, בכפתורים או בחיצים. לחיצה על תשובה בודקת אותה.',
      tip: 'ב־6x וב־9x יש גורם כופלי משותף. לעומת זאת, x + 3 הוא סכום: בדקו אם x גורם של כל המונה.',
      cue: 'זהו גורמים ורשמו את תחום ההצבה', cueDone: 'מצאתם את הגורם וגם שמרתם x ≠ 0. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'שני שברים מוצגים עם קו אופקי: שש איקס מעל תשע איקס, ואיקס ועוד שלוש מעל איקס; ארבע אפשרויות לפעולת צמצום ותחום.',
      nudge: { target: 'drop-target', text: 'בחרו תשובה בכפתור, התמקדו בה והקישו אנטר, או גררו אותה למסגרת.' }, setup: firstScene
    },
    {
      mode: 'quiz', tA: 'צמצום גורם משותף', sub: 'המונה ' + m('8y') + ' והמכנה ' + m('12y') + ' מכילים את אותו גורם משתנה.',
      tip: 'חלקו את המונה ואת המכנה באותו גורם. אל תשכחו איזה ערך מאפס את המכנה המקורי.', btn: 'המשך ←',
      aspect: [W, 120], alt: 'המונה שמונה y מעל המכנה שתים עשרה y, וביניהם קו שבר.',
      setup: function (ctx) { ctx.draw(hebSvg(201, 25, 'צמצמו ושמרו את תחום ההצבה', 14, PAL.dark) + fractionSvg(201, 65, '8y', '12y', PAL.main, 23)); },
      win: 'נכון. חילקנו את המונה ואת המכנה בארבע y; המכנה המקורי מחייב y ≠ 0.',
      wrongSay: 'השוו גורמים כופליים ואל תשכחו את הערך שמאפס את המכנה.',
      hints: ['מהו המחלק המשותף הגדול ביותר של 8 ו־12?', 'גם y מצטמצם, אבל רק בתנאי ש־y אינו אפס.'],
      opts: [
        { t: 'שני שלישים, כאשר y אינו אפס', c: true, f: 'נכון: חילוק ב־4y משאיר שני שלישים, והתנאי y ≠ 0 מגיע מהמכנה המקורי.' },
        { t: 'שמונה חלקי שתים עשרה, בלי צמצום', f: 'יש גורם משותף 4y. צמצמו גם את המספרים וגם את הגורם המשתנה, ואז שמרו y ≠ 0.' },
        { t: 'שני שלישים לכל ערך של y', f: 'התוצאה המצומצמת נכונה, אבל y = 0 אסור כי הוא מאפס את המכנה המקורי.' },
        { t: 'שני y שלישים y', f: 'אין משאירים y במונה ובמכנה אחרי חלוקה באותו גורם. התוצאה היא שני שלישים, בתנאי y ≠ 0.' }
      ]
    },
    {
      mode: 'scene', tA: 'מפרקים לפני שמצמצמים', sub: 'בחרו את המהלך השלם בגרירה, בכפתורים או בחיצים; אפשר גם להתמקד בתשובה ולהקיש אנטר.',
      tip: 'זהו הפרש ריבועים במונה. כדי לצמצם x + 3, קודם כתבו את המונה כמכפלת גורמים.',
      cue: 'פרקו, צמצמו ואל תאבדו ערכים אסורים', cueDone: 'הפירוק, הצמצום והתחום נכונים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'מונה איקס בריבוע פחות תשע מעל מכפלת איקס פחות שלוש ואיקס ועוד שלוש; בוחרים פירוק וצמצום ושומרים את שני ערכי האפס.',
      nudge: { target: 'drop-target', text: 'פרקו את ההפרש לריבועים, ואז בחרו תשובה והקישו אנטר או השתמשו בכפתור.' }, setup: factorScene
    },
    {
      mode: 'quiz', tA: 'מותר לבטל את x?', sub: 'המונה הוא ' + m('x + 2') + ' והמכנה הוא ' + m('x') + '.',
      tip: 'גורם משותף חייב לכפול את כל המונה. האם x הוא גורם של הסכום x + 2?', btn: 'המשך ←',
      aspect: [W, 112], alt: 'המונה איקס ועוד שתיים מעל המכנה איקס, עם קו שבר אופקי.',
      setup: function (ctx) { ctx.draw(hebSvg(201, 24, 'בדקו אם x גורם של כל המונה', 14, PAL.dark) + fractionSvg(201, 63, 'x + 2', 'x', PAL.warm, 21)); },
      win: 'נכון. x הוא איבר בסכום, לא גורם משותף של כל המונה; x = 0 נשאר אסור.',
      wrongSay: 'אל תמחקו איבר מתוך סכום. חפשו גורם שמכפיל את כל המונה והמכנה.',
      hints: ['האם אפשר לכתוב את x + 2 כמכפלה שבה x גורם של כל המונה?', 'בדקו את המונה: x ועוד 2 אינו x כפול גורם נוסף.'],
      opts: [
        { t: 'כן, נשאר 2', f: 'זו מחיקה של איבר מתוך סכום. x אינו גורם של כל x + 2, ולכן אי אפשר לצמצם אותו.' },
        { t: 'לא; x הוא איבר בסכום', c: true, f: 'נכון. אין גורם x משותף לכל המונה, ותחום הביטוי עדיין דורש x ≠ 0.' },
        { t: 'כן, אם x חיובי', f: 'סימן x אינו משנה את חוקי הצמצום. צמצום אפשרי רק של גורם כופלי משותף, לא של איבר בסכום.' },
        { t: 'כן, והתוצאה x + 2', f: 'הביטוי x + 2 אינו מצטמצם עם x שבמכנה; x הוא איבר ולא גורם של כל המונה.' }
      ]
    },
    {
      mode: 'scene', tA: 'התחום נשאר מהמקור', sub: 'בדקו את הביטוי לפני ואחרי הצמצום. בחרו תשובה בגרירה, בכפתורים או בחיצים.',
      tip: 'הגורם x − 4 מופיע למעלה ולמטה. אחרי צמצום בדקו איזה ערך אסור בביטוי המקורי.',
      cue: 'שמרו את x = 4 מחוץ לתחום', cueDone: 'הצמצום נכון ו־x = 4 נשאר אסור. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'מונה מכפלת איקס פחות ארבע ואיקס ועוד שתיים, ומכנה איקס פחות ארבע; ארבע אפשרויות לתחום אחרי צמצום.',
      nudge: { target: 'drop-target', text: 'חשבו מה איפס את המכנה המקורי; סמנו את התשובה והקישו אנטר.' }, setup: domainScene
    },
    {
      mode: 'quiz', tA: 'מצמצמים מקדם וחזקה', sub: 'המונה ' + m('10a²') + ' והמכנה ' + m('15a') + ' חולקים גורם מספרי ומשתנה.',
      tip: 'צמצמו את המקדם המשותף, ואז גורם a אחד. תחום ההצבה נקבע לפי המכנה המקורי.', btn: 'המשך ←',
      aspect: [W, 120], alt: 'המונה עשר a בריבוע מעל המכנה חמש עשרה a, בקו שבר.',
      setup: function (ctx) { ctx.draw(hebSvg(201, 25, 'מצאו גורם משותף ושמרו את התחום', 14, PAL.dark) + fractionSvg(201, 65, '10a²', '15a', PAL.main, 23)); },
      win: 'נכון. חילוק ב־5a משאיר 2a חלקי 3, והתנאי a ≠ 0 נשאר מן המכנה המקורי.',
      wrongSay: 'צמצמו רק גורם משותף שלם וזכרו את ערך האפס של המכנה.',
      hints: ['המספר הגדול ביותר שמחלק גם את 10 וגם את 15 הוא 5.', 'ב־a² יש שני גורמי a; צמצום אחד משאיר a במונה.'],
      opts: [
        { t: '2a חלקי 3, כאשר a אינו אפס', c: true, f: 'נכון: חילוק ב־5a נותן 2a חלקי 3; a = 0 אסור בביטוי המקורי.' },
        { t: '2a בריבוע חלקי 3', f: 'צמצום a אחד בלבד משאיר a אחד במונה, כלומר 2a חלקי 3; שומרים a ≠ 0.' },
        { t: '2 חלקי 3, לכל a', f: 'נשאר גורם a במונה, ולכן התוצאה 2a חלקי 3. נוסף לכך a = 0 אסור.' },
        { t: '10a חלקי 15', f: 'אפשר לצמצם עוד בגורם המספרי 5 וגם ב־a. התוצאה המצומצמת היא 2a חלקי 3, כאשר a ≠ 0.' }
      ]
    },
    {
      mode: 'quiz', tA: 'מה הופך צמצום לחוקי?', sub: 'בחרו את התנאי שמצדיק צמצום של מונה ומכנה.',
      tip: 'צמצום הוא חלוקה של שני חלקי המנה באותו גורם שאינו אפס; אסור לבטל איברים מתוך סכום.', btn: 'לסיום ←',
      win: 'בדיוק. צריך אותו גורם כופלי שלם במונה ובמכנה, והוא אינו יכול להיות אפס.',
      wrongSay: 'בדקו אם מדובר בגורם של כל הביטוי, והאם המכנה המקורי יכול להתאפס.',
      hints: ['האם אותו גורם מכפיל את כל המונה וגם את כל המכנה?', 'אם הגורם או המכנה מתאפס, האם החלוקה עדיין מוגדרת?'],
      opts: [
        { t: 'אותו גורם כופלי, והמכנה אינו אפס', c: true, f: 'נכון: מצמצמים רק גורם משותף כופלי, תוך שמירת כל ערכי האפס של המכנה המקורי.' },
        { t: 'אותה אות מופיעה בשני מקומות', f: 'אות שחוזרת אינה מספיקה: היא חייבת להיות גורם כופלי של כל המונה ושל כל המכנה.' },
        { t: 'אפשר למחוק איברים שווים בסכום', f: 'לא מבטלים איברים מתוך סכום. תחילה מפרקים לגורמים ומחפשים גורם כופלי משותף.' },
        { t: 'אחרי הצמצום אין ערכים אסורים', f: 'צמצום אינו משנה את תחום הביטוי המקורי; ערכים שאיפסו את המכנה נשארים אסורים.' }
      ]
    },
    {
      mode: 'finish', tA: 'שלושה צעדים לצמצום בטוח', sub: 'זהו גורם, פרקו אם צריך, ורשמו תחום.',
      tip: 'עשיתם דרך יפה. השאירו את כלל הגורמים ותחום ההצבה איתכם גם בתרגיל הבא.',
      cue: 'מוכנים לתרגול אקראי?', btn: 'תרגלו עוד', finalLead: 'בודקים גורם משותף, מפרקים סכומים לגורמים ושומרים את תחום ההצבה המקורי.',
      formula: 'גורם משותף → צמצום → תחום הצבה',
      note: 'צמצום חוקי מחלק את כל המונה ואת כל המכנה באותו גורם כופלי שאינו אפס. צמצום אינו מתיר ערך שאיפס את המכנה המקורי.',
      emoji: '✓'
    }
  ];
  window.NoamGame.boot({
    slug: 'algebraic-fractions-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'צמצום גורם משותף', math: '8y ÷ 12y' },
      { step: 4, name: 'זיהוי גורם ולא איבר', math: '(x + 2) ÷ x' },
      { step: 6, name: 'צמצום מקדם וחזקה', math: '10a² ÷ 15a' },
      { step: 7, name: 'תנאי לצמצום חוקי', math: 'גורם משותף ≠ 0' }
    ],
    bonus: { label: 'מעבדת תרגול', closeLabel: 'סגירת המעבדה', hint: 'גלגלו גורם שלם חיובי ושמרו על הערכים האסורים.', setup: bonusSetup }
  });
}());
