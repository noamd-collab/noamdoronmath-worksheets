/** חוקי חזקות — משחק תרגול קצר לכיתה ט׳. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 286;
  var GOOD = '#1d7a46', BAD = '#b91c1c', MUTED = '#64748b';
  var SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸'];

  function sup(n) { return SUP[n] || String(n); }
  function num(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }
  function text(x, y, value, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" text-anchor="' + (anchor || 'middle')
      + '" font-family="Secular One, sans-serif" font-size="' + (size || 22) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function heb(x, y, value, size, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="rtl" text-anchor="middle" font-family="Heebo, sans-serif" font-size="'
      + (size || 14) + '" font-weight="700" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }

  /** A two-choice scene: buttons, arrow keys and a draggable SVG selector share commit(). */
  function choiceScene(ctx, cfg) {
    var picked = 0, done = false;
    var leftX = 96, rightX = 306, trackY = 218;
    var options = cfg.options;
    var svg = '<rect x="24" y="18" width="354" height="72" rx="16" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
      + text(201, 50, cfg.expression, 25, PAL.dark)
      + heb(201, 76, cfg.caption, 14, MUTED);
    options.forEach(function (option, index) {
      var x = index === 0 ? 18 : 229;
      svg += '<rect x="' + x + '" y="114" width="155" height="76" rx="15" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="2"/>'
        + heb(x + 77.5, 137, index === 0 ? 'אפשרות א׳' : 'אפשרות ב׳', 13, MUTED);
      if (option.fraction) {
        svg += text(x + 77.5, 160, '1', 21, PAL.ink)
          + '<line x1="' + (x + 53) + '" y1="166" x2="' + (x + 102) + '" y2="166" stroke="' + PAL.ink + '" stroke-width="2.4" stroke-linecap="round"/>'
          + text(x + 77.5, 185, '8', 21, PAL.ink);
      } else svg += text(x + 77.5, 174, option.display, 24, PAL.ink);
    });
    svg += '<line x1="' + leftX + '" y1="' + trackY + '" x2="' + rightX + '" y2="' + trackY + '" stroke="' + PAL.line + '" stroke-width="6" stroke-linecap="round"/>'
      + '<style>#answerHandle:focus-visible{outline:none}#answerHandle:focus-visible circle:last-child{stroke:#f59e0b;stroke-width:6}</style>'
      + '<g id="answerHandle" tabindex="0" role="slider" aria-label="סמן התשובה; הזז בחיצים או בגרירה" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0" aria-valuetext="מוכן לבחירה" style="cursor:grab">'
      + '<circle r="36" fill="transparent"/><circle r="13" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
    ctx.draw(svg);
    var handle = ctx.el('answerHandle');

    function place(index) {
      picked = index;
      handle.setAttribute('transform', 'translate(' + (index === 0 ? leftX : rightX) + ' ' + trackY + ')');
      handle.setAttribute('aria-valuenow', String(index));
      handle.setAttribute('aria-valuetext', index === 0 ? 'אפשרות א׳' : 'אפשרות ב׳');
    }
    function commit(index) {
      place(index);
      if (done) return;
      if (index === cfg.correct) {
        done = true;
        ctx.sfx('correct');
        ctx.burst(14);
        ctx.note(cfg.success, 'good');
        ctx.say(cfg.win, { mood: 'happy', attn: true });
        ctx.solved();
      } else {
        ctx.sfx('error');
        ctx.note(cfg.wrong[index]);
        ctx.say(cfg.wrongSay, { mood: 'think' });
      }
    }
    options.forEach(function (option, index) {
      var button = ctx.button(option.button, function () { commit(index); }, { id: 'scene-choice-' + index, ghost: index !== cfg.correct });
      button.setAttribute('data-choice-index', String(index));
      button.setAttribute('data-correct', String(index === cfg.correct));
      button.setAttribute('aria-label', option.button);
      ctx.register('choice' + index, button);
    });
    handle.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        commit(event.key === 'ArrowLeft' ? 0 : 1);
      } else if (event.key === 'Home') { event.preventDefault(); commit(0); }
      else if (event.key === 'End') { event.preventDefault(); commit(1); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); commit(picked); }
    });
    ctx.drag(handle, {
      move: function (x) { place(x < (leftX + rightX) / 2 ? 0 : 1); },
      end: function () { commit(picked); }
    });
    place(0);
    ctx.caption(cfg.captionLine);
    ctx.note(cfg.prompt);
  }

  var steps = [
    {
      mode: 'intro',
      tA: 'חוקי חזקות',
      sub: 'אותו בסיס, מעריכים שונים — בוא נראה מה משתנה ומה נשאר.',
      tip: 'שלום, אני אליהו. חזקה מספרת כמה פעמים מכפילים את אותו בסיס בעצמו.',
      emoji: '⚡',
      eq: m('a × a × a = a³'),
      note: 'נבדוק מתי מחברים מעריכים, מתי מכפילים, ומה פירוש מעריך אפס או מעריך שלילי.',
      cue: 'מוכנים לגלות את הכללים?',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'אותו בסיס — מגדל אחד',
      sub: 'בחר את התוצאה. אפשר להזיז את הסמן בגרירה, בכפתורים או בחיצים.',
      tip: 'שני הכרטיסים חולקים בסיס זהה. עקוב אחרי מספר גורמי שתיים בכל כרטיס.',
      cue: 'העבר את הסמן אל הכלל המתאים',
      cueDone: 'המעריכים התחברו. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'שני כרטיסים עם שתיים בחזקת שלוש ושתיים בחזקת ארבע, ושתי תוצאות אפשריות: שתיים בחזקת שבע או ארבע בחזקת שבע. ידית נגישה בגרירה ובחיצים בוחרת תוצאה.',
      nudge: { target: 'choice0', text: 'בדוק איזו תוצאה שומרת על הבסיס ומחברת את המעריכים.' },
      setup: function (ctx) {
        choiceScene(ctx, {
          expression: '2³ · 2⁴', caption: 'כרטיס א׳ וכרטיס ב׳ מתאחדים',
          options: [
            { display: '2⁷', button: 'אפשרות א׳: 2 בחזקת 7' },
            { display: '4⁷', button: 'אפשרות ב׳: 4 בחזקת 7' }
          ],
          correct: 0,
          captionLine: m('2³ · 2⁴ = 2⁷'),
          prompt: 'אותו בסיס נשאר במקום. מחברים את המעריכים: ' + m('3 + 4 = 7') + '.',
          success: 'נכון: הבסיס נשאר 2, והמעריכים מתחברים ל־' + m('7') + '.',
          win: 'יפה! איחדת את המגדלים בלי לשנות את הבסיס.',
          wrong: ['זו התוצאה הנכונה; הסמן כבר נמצא עליה.', 'כאן חיברת את הבסיסים במקום לשמור על בסיס זהה.'],
          wrongSay: 'אל תחבר את הבסיסים. כשזה אותו בסיס, שומרים אותו ומחברים מעריכים.'
        });
      }
    },
    {
      mode: 'quiz',
      tA: 'כפל חזקות עם אותו בסיס',
      sub: 'מהו הפישוט של ' + m('x⁵ · x²') + '?',
      tip: 'הבסיס נשאר ' + m('x') + '. כמה גורמי ' + m('x') + ' יש בסך הכול?',
      btn: 'המשך ←',
      win: 'נכון. בכפל חזקות עם אותו בסיס מחברים את המעריכים.',
      wrongSay: 'שמור על הבסיס וחבר את מספרי המעריכים בלבד.',
      opts: [
        { t: m('x⁷'), c: true, f: 'יש חמש ועוד שתיים חזקות של אותו בסיס: ' + m('x⁵ · x² = x⁷') + '.' },
        { t: m('x¹⁰'), f: 'כפלת את המעריכים. בכפל חזקות עם אותו בסיס מחברים אותם.' },
        { t: m('2x⁷'), f: 'לא מכפילים את הבסיס במקדם. הבסיס ' + m('x') + ' נשאר כפי שהוא.' },
        { t: m('x³'), f: 'חיסור מעריכים שייך למנה, לא למכפלה.' }
      ],
      hints: [
        'כתוב את שתי החזקות כמכפלה של גורמי ' + m('x') + '.',
        'בכפל עם אותו בסיס מחברים: ' + m('5 + 2') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'חזקה של חזקה — שכבות',
      sub: 'בחר את התוצאה. אפשר להזיז את הסמן בגרירה, בכפתורים או בחיצים.',
      tip: 'בכל אחת משלוש השכבות יש ' + m('3²') + '. פרק את השכבות לגורמי שלוש.',
      cue: 'מצא מה קורה למעריכים',
      cueDone: 'כפלת את המעריכים. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'הביטוי שלוש בריבוע בתוך סוגריים בחזקת שלוש, ציור של שלוש שכבות ושתי תוצאות אפשריות: שלוש בחזקת שש או שלוש בחזקת חמש. סמן נגיש בגרירה ובחיצים.',
      nudge: { target: 'choice1', text: 'שלוש שכבות של שלוש בריבוע הן שלושה גורמים של שלוש בריבוע.' },
      setup: function (ctx) {
        choiceScene(ctx, {
          expression: '(3²)³', caption: 'שלוש שכבות; בכל שכבה שני גורמי 3',
          options: [
            { display: '3⁵', button: 'אפשרות א׳: 3 בחזקת 5' },
            { display: '3⁶', button: 'אפשרות ב׳: 3 בחזקת 6' }
          ],
          correct: 1,
          captionLine: m('(3²)³ = 3⁶'),
          prompt: 'שלוש שכבות, ובכל שכבה שני גורמי שלוש: ' + m('2 × 3 = 6') + '.',
          success: 'בדיוק: יש שלוש קבוצות של שני גורמים, ולכן ' + m('(3²)³ = 3⁶') + '.',
          win: 'מעולה. חזקה של חזקה פירושה כפל מעריכים.',
          wrong: ['חיברת את המעריכים. בחזקה של חזקה מכפילים אותם.', 'זו התוצאה הנכונה; בחרת נכון.'],
          wrongSay: 'דמיין שלוש קבוצות שבכל אחת מהן שני גורמי שלוש. כמה גורמים יש יחד?'
        });
      }
    },
    {
      mode: 'quiz',
      tA: 'מהי חזקה באפס?',
      sub: 'חשב את ' + m('5⁰') + '. הבסיס אינו אפס: ' + m('5 ≠ 0') + '.',
      tip: 'כל מספר שאינו אפס בחזקת אפס שווה לאחת. כאן הבסיס הוא חמש.',
      btn: 'המשך ←',
      win: 'נכון. לכל בסיס שאינו אפס, החזקה באפס שווה לאחת.',
      wrongSay: 'חזקה באפס אינה אפס; הבסיס כאן הוא מספר שאינו אפס.',
      opts: [
        { t: m('5'), f: 'העתקת את הבסיס. כלל החזקה באפס נותן אחת, לא את הבסיס.' },
        { t: m('0'), f: 'המעריך הוא אפס, אבל תוצאת החזקה היא אחת כשבסיס אינו אפס.' },
        { t: m('−1'), f: 'לא מופיע כאן סימן שלילי; כל בסיס שאינו אפס בחזקת אפס שווה אחת.' },
        { t: m('1'), c: true, f: 'נכון: ' + m('5⁰ = 1') + ', כי הבסיס חמש אינו אפס.' }
      ],
      hints: [
        'שאל איזו תוצאה משאירה את חוקי החזקות עקביים גם כשמעריך יורד לאפס.',
        'לכל ' + m('a ≠ 0') + ': ' + m('a⁰ = 1') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'מעריך שלילי הופך להופכי',
      sub: 'בחר ייצוג ל־' + m('2⁻³') + ' בגרירה, בכפתורים או בחיצים.',
      tip: 'מעריך שלילי אינו סימן מינוס לתוצאה. הפוך את החזקה החיובית לשבר עם פס שבר.',
      cue: 'הפוך את החזקה למכפלה הופכית',
      cueDone: 'הופכי, לא מספר שלילי. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'שתיים בחזקת מינוס שלוש שווה לאחד חלקי שתיים בחזקת שלוש. פס שבר אופקי מציג אחת מעל שמונה, לצד אפשרות שגויה מינוס שמונה. סמן נגיש בגרירה ובחיצים.',
      nudge: { target: 'choice0', text: 'מעריך שלילי הופך את החזקה למכפלה הופכית. חפש את פס השבר.' },
      setup: function (ctx) {
        choiceScene(ctx, {
          expression: '2⁻³ = 1 ÷ 2³', caption: 'הופכי של שמונה',
          options: [
            { fraction: true, button: 'אפשרות א׳: שבר, אחת מעל קו ומתחתיו שמונה' },
            { display: '−8', button: 'אפשרות ב׳: מינוס שמונה' }
          ],
          correct: 0,
          captionLine: m('2⁻³ = 1 ÷ 2³'),
          prompt: 'שלוש החזקות יוצרות ' + m('2³ = 8') + '. המעריך השלילי נותן הופכי: אחת חלקי שמונה.',
          success: 'נכון: פס השבר מציג אחת מעל שמונה, כלומר אחת חלקי שמונה.',
          win: 'בדיוק. המינוס במעריך הופך את החזקה להופכי.',
          wrong: ['זו התשובה המתאימה; קו השבר מציג הופכי.', 'המעריך השלילי לא הופך את הערך למספר שלילי. הוא הופך אותו להופכי.'],
          wrongSay: 'אל תעביר את המינוס לתוצאה. מעריך שלילי פירושו הופכי של החזקה החיובית.'
        });
      }
    },
    {
      mode: 'quiz',
      tA: 'כאן הבסיסים שונים',
      sub: 'פשט את ' + m('a³ · b³') + '. אין כלל שמחבר את הבסיסים במקרה הזה.',
      tip: 'לכל בסיס יש מעריך שלוש. השתמש בכלל ההפוך: אותו מעריך יכול להיות מחוץ לסוגריים.',
      btn: 'המשך ←',
      win: 'נכון. מעריך משותף לשלושה ול־b מאפשר לכתוב מכפלת בסיסים בחזקת שלוש.',
      wrongSay: 'המעריכים שווים, אבל הבסיסים אינם זהים. הוצא את המעריך המשותף.',
      opts: [
        { t: m('(ab)⁶'), f: 'חיברת את המעריכים אף שהבסיסים שונים. כאן המעריך המשותף נשאר שלוש.' },
        { t: m('(ab)³'), c: true, f: 'נכון: ' + m('a³ · b³ = (ab)³') + '. אותו מעריך שלוש חל על שני הבסיסים.' },
        { t: m('a⁶ · b⁶'), f: 'הכפלת את המעריכים שלא לצורך. בכל בסיס יש חזקה שלוש בלבד.' },
        { t: m('a³ + b³'), f: 'הנקודה מסמנת כפל, לא חיבור. אפשר לכתוב את המכפלה כ־' + m('(ab)³') + '.' }
      ],
      hints: [
        'כתוב כל חזקה כמכפלה של שלושה גורמים.',
        'יש שלושה זוגות של ' + m('a') + ' ו־' + m('b') + '; בכל זוג מתקבל ' + m('ab') + '.'
      ]
    },
    {
      mode: 'quiz',
      tA: 'החזקה השלילית של x',
      sub: 'עבור ' + m('x ≠ 0') + ', למה שווה ' + m('x⁻²') + '?',
      tip: 'הבסיס אינו אפס, לכן מותר לכתוב הופכי. השאר את החזקה החיובית במכנה החזותי.',
      btn: 'לסיכום ←',
      win: 'נכון. מעריך שלילי מייצג הופכי, בתנאי שהבסיס אינו אפס.',
      wrongSay: 'המעריך השלילי לא משנה את הסימן של x. הוא מעביר את החזקה להופכי.',
      opts: [
        { t: m('x²'), f: 'השארת את החזקה כמו שהיא. המעריך השלילי דורש הופכי.' },
        { t: m('−x²'), f: 'המינוס אינו סימן שלילי לפני התוצאה; יש לקחת הופכי.' },
        { t: m('1 ÷ x²'), c: true, f: 'נכון: ' + m('x⁻² = 1 ÷ x²') + ', בתנאי ' + m('x ≠ 0') + '.' },
        { t: m('0'), f: 'מעריך שלילי אינו מאפס את התוצאה. הוא מציין הופכי, וכאן ' + m('x ≠ 0') + '.' }
      ],
      hints: [
        'תחילה הפוך את המעריך לחיובי, ואז הפוך את החזקה.',
        m('x⁻²') + ' הוא ההופכי של ' + m('x²') + '; לכן צריך ' + m('1 ÷ x²') + '.'
      ]
    },
    {
      mode: 'finish',
      tA: 'סיימת את חוקי החזקות',
      sub: 'ארבעה כללים קטנים עוזרים לפשט ביטויים בלי לשנות את משמעותם.',
      tip: 'כל הכבוד! עכשיו אפשר לזהות את הבסיסים, לבחור חוק ולהסביר את התוצאה.',
      cue: 'אפשר לתרגל עוד או לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'הכללים שלקחת איתך:',
      formula: m('aᵐ · aⁿ = aᵐ⁺ⁿ') + ' · ' + m('(aᵐ)ⁿ = aᵐⁿ') + ' · ' + m('a⁰ = 1') + ' · ' + m('a⁻ⁿ = 1 ÷ aⁿ, a ≠ 0')
    }
  ];

  window.NoamGame.boot({
    slug: 'power-rules',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'לזהות בסיס זהה', math: 'x⁵ · x² = x⁷' },
      { step: 4, name: 'להצדיק חזקה אפס', math: '5⁰ = 1' },
      { step: 6, name: 'לבחור חוק ולחשב', math: 'a³ · b³ = (ab)³' },
      { step: 7, name: 'לייצג מעריך שלילי כהופכי', math: 'x⁻² = 1 ÷ x²' }
    ],
    bonus: {
      label: 'מכונת חוקי החזקות 🎲',
      closeLabel: 'סגור את המכונה',
      hint: 'קבל תרגיל אקראי בבסיס 2, 3 או 5, ובחר את התוצאה.',
      setup: function (box, ctx) {
        var task, guess = 0;
        function roll() {
          var base = [2, 3, 5][Math.floor(Math.random() * 3)];
          var a = Math.floor(Math.random() * 5), b = Math.floor(Math.random() * 5);
          var kind = Math.floor(Math.random() * 3);
          if (kind === 0) task = { kind: kind, base: base, a: a, b: b, answer: a + b,
            question: base + sup(a) + ' · ' + base + sup(b) + ' = ' + base + 'ⁿ',
            solution: base + sup(a) + ' · ' + base + sup(b) + ' = ' + base + sup(a + b),
            reason: 'אותו בסיס: מחברים את המעריכים.' };
          else if (kind === 1) task = { kind: kind, base: base, a: a, b: b, answer: a * b,
            question: '(' + base + sup(a) + ')' + sup(b) + ' = ' + base + 'ⁿ',
            solution: '(' + base + sup(a) + ')' + sup(b) + ' = ' + base + sup(a * b),
            reason: 'חזקה של חזקה: מכפילים את המעריכים.' };
          else task = { kind: kind, base: base, a: 0, b: 0, answer: 1,
            question: base + '⁰ = ?', solution: base + '⁰ = 1',
            reason: 'הבסיס הוא ' + base + ', שאינו אפס; לכן חזקה באפס שווה אחת.' };
          guess = 0;
        }
        box.innerHTML = '<div class="bTitle">מכונת חוקי החזקות</div>'
          + '<div class="bSub">תרגיל קצר עם בסיס מתוך 2, 3, 5 ומעריכים בין 0 ל־4. הבסיס אינו אפס.</div>'
          + '<div class="bChip" data-question dir="ltr"></div>'
          + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
          + '<button type="button" data-delta="-1" aria-label="הקטן את התשובה באחת">−</button>'
          + '<bdi class="var math" data-guess aria-live="polite">0</bdi>'
          + '<button type="button" data-delta="1" aria-label="הגדל את התשובה באחת">+</button></div></div>'
          + '<div class="bForms" data-forms dir="ltr" hidden></div>'
          + '<div class="bOk" data-feedback role="status" aria-live="polite" hidden></div>'
          + '<button type="button" class="bDice" data-check>בדוק</button>'
          + '<button type="button" class="bDice" data-roll>תרגיל חדש 🎲</button>';
        var question = box.querySelector('[data-question]');
        var guessNode = box.querySelector('[data-guess]');
        var forms = box.querySelector('[data-forms]');
        var feedback = box.querySelector('[data-feedback]');
        function draw() {
          question.textContent = task.question;
          guessNode.textContent = String(guess);
          forms.hidden = true;
          forms.textContent = '';
          feedback.hidden = true;
          feedback.textContent = '';
        }
        box.querySelectorAll('[data-delta]').forEach(function (button) {
          button.addEventListener('click', function () {
            guess = Math.max(0, Math.min(8, guess + Number(button.getAttribute('data-delta'))));
            guessNode.textContent = String(guess);
            feedback.hidden = true;
            ctx.sfx('click');
          });
        });
        box.querySelector('[data-check]').addEventListener('click', function () {
          var correct = guess === task.answer;
          feedback.hidden = false;
          feedback.style.color = correct ? GOOD : BAD;
          feedback.textContent = correct ? 'נכון. ' + task.reason : 'עדיין לא. ' + task.reason;
          ctx.sfx(correct ? 'correct' : 'error');
          if (correct) {
            forms.hidden = false;
            forms.textContent = task.solution;
          }
        });
        box.querySelector('[data-roll]').addEventListener('click', function () { roll(); draw(); ctx.sfx('click'); });
        roll();
        draw();
      }
    }
  });
}());
