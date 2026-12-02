/** בעיות מילוליות קצרות: מגדירים משתנה, פותרים ומפרשים עם יחידות. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 242;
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

  function modelScene(ctx) {
    var equations = ['3 + x + 5 = 29', '3x + 5 = 29', '3x + 5x = 29', '3x + 5 = 24'];
    var descriptions = [
      'חיברו במקום להכפיל',
      'שלוש מחברות ועוד תיק',
      'הוסיפו מחיר תיק לכל x',
      'החסירו 5 רק מצד אחד'
    ];
    var selected = 0, solved = false;
    var centers = [{ x: 105, y: 116 }, { x: 297, y: 116 }, { x: 105, y: 190 }, { x: 297, y: 190 }];
    var art = '<style>.modelChoice:focus-visible rect{stroke:' + PAL.warm + ';stroke-width:4}</style>'
      + svgHeb(201, 24, 'בחרו את המשוואה המתאימה לסיפור', 14, PAL.dark)
      + '<rect x="38" y="35" width="326" height="42" rx="12" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>'
      + svgMath(201, 63, 'x = מחיר מחברת אחת;  3x + 5 = 29', 16, PAL.dark);
    equations.forEach(function (eq, i) {
      art += '<g id="model' + i + '" class="modelChoice" tabindex="0" role="button" aria-label="אפשרות '
        + (i + 1) + ': ' + descriptions[i] + '; ' + eq + '; חצים בוחרים, Enter בודק" aria-pressed="false"'
        + ' transform="translate(' + centers[i].x + ' ' + centers[i].y + ')" style="cursor:pointer">'
        + '<rect x="-86" y="-32" width="172" height="64" rx="12" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
        + svgHeb(0, -7, descriptions[i], 12, MUTED)
        + svgMath(0, 17, eq, 15, PAL.ink) + '</g>';
    });
    ctx.draw(art);
    var buttons = [];
    equations.forEach(function (_, i) {
      buttons.push(ctx.button('משוואה ' + ['א׳', 'ב׳', 'ג׳', 'ד׳'][i], function () { commit(i); }, {
        id: 'modelButton' + i, ghost: i !== 1
      }));
    });
    function paintSelection() {
      equations.forEach(function (_, i) {
        var node = ctx.el('model' + i);
        var rect = node.querySelector('rect');
        rect.setAttribute('stroke', i === selected ? PAL.warm : PAL.line);
        rect.setAttribute('stroke-width', i === selected ? '3.5' : '2');
        node.setAttribute('aria-pressed', String(i === selected));
      });
    }
    function select(i) {
      selected = (i + equations.length) % equations.length;
      paintSelection();
    }
    function commit(i) {
      if (solved) return;
      select(i);
      if (i === 1) {
        solved = true;
        ctx.caption(m('3x + 5 = 29'));
        ctx.note('בדיוק: x הוא מחיר מחברת אחת. שלוש מחברות עולות 3x, ומוסיפים פעם אחת את מחיר התיק, 5 ₪.', 'good');
        ctx.sfx('correct'); ctx.burst(12); ctx.solved();
      } else {
        ctx.sfx('error');
        if (i === 0) ctx.note('שלוש מחברות באותו מחיר הן 3 כפול x, לא 3 ועוד x. את התיק מוסיפים פעם אחת.');
        else if (i === 2) ctx.note('x מייצג מחיר מחברת בלבד. מחיר התיק הוא 5 ₪ קבועים, ולכן אינו מתווסף לכל מחברת.');
        else ctx.note('משוואה שומרת על השוויון: אם מחסירים 5, צריך להחסיר אותו משני האגפים. בשלב הזה בונים את הקשר המקורי.');
      }
    }
    equations.forEach(function (_, i) {
      var node = ctx.el('model' + i);
      node.addEventListener('focus', function () { select(i); });
      node.addEventListener('click', function () { commit(i); });
      node.addEventListener('keydown', function (event) {
        var next = i;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = i + 1;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = i - 1;
        else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); commit(selected); return; }
        else return;
        event.preventDefault(); select(next); ctx.el('model' + selected).focus();
      });
    });
    buttons.forEach(function (b, i) { b.setAttribute('aria-label', 'בדיקת משוואה ' + ['א׳', 'ב׳', 'ג׳', 'ד׳'][i]); });
    paintSelection();
    ctx.caption('הקשר הנתון: 3 מחברות באותו מחיר ועוד תיק ב־5 ₪ עולים 29 ₪.');
    ctx.note('בחרו בכפתור או התמקדו באפשרות והשתמשו בחצים; הקישו Enter כדי לבדוק.');
  }

  function solveScene(ctx) {
    var stage = 0;
    var equationNode;
    var equations = ['3x + 5 = 29', '3x = 24', 'x = 8'];
    ctx.draw('<rect id="solveKey" tabindex="0" role="button" aria-label="המשוואה ' + equations[0] + '; חץ ימינה מבצע את הצעד הבא" x="42" y="40" width="318" height="168" rx="18" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
      + '<style>#solveKey:focus-visible{stroke:' + PAL.warm + ';stroke-width:4}</style>'
      + svgHeb(201, 68, 'שומרים על שוויון בשני האגפים', 15, PAL.dark)
      + '<text id="solveEquation" x="201" y="120" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="29" font-weight="700" fill="' + PAL.main + '"></text>'
      + svgHeb(201, 190, 'כל פעולה בכפתור או במקלדת', 12, MUTED));
    equationNode = ctx.el('solveEquation');
    function render() {
      equationNode.textContent = equations[stage];
      ctx.el('solveKey').setAttribute('aria-label', 'המשוואה ' + equations[stage] + '; חץ ימינה מבצע את הצעד הבא');
      ctx.caption(m(equations[stage]));
    }
    function action(kind) {
      if (stage === 2) return;
      if (stage === 0 && kind === 'subtract') {
        stage = 1; render(); ctx.sfx('tick');
        ctx.note('נכון: החסרנו 5 משני האגפים, ולכן נשאר 3x = 24. עכשיו נבודד את x.');
      } else if (stage === 1 && kind === 'divide') {
        stage = 2; render();
        ctx.note('פתרון מלא: חילקנו את שני האגפים ב־3, ולכן x = 8. שמרנו על שוויון בכל צעד.', 'good');
        ctx.sfx('correct'); ctx.burst(12); ctx.solved();
      } else if (stage === 0) {
        ctx.sfx('error');
        ctx.note('קודם מסירים את התוספת הקבועה 5 משני האגפים. חילוק לפני כן דורש לחלק כל איבר, ולא רק את 3x.');
      } else {
        ctx.sfx('error');
        ctx.note('כבר התקבל 3x = 24. עכשיו חלקו את שני האגפים ב־3; חיסור 5 נוסף ישנה את הפתרון.');
      }
    }
    ctx.button('החסירו 5 משני האגפים', function () { action('subtract'); }, { id: 'subtract5' });
    ctx.button('חלקו את שני האגפים ב־3', function () { action('divide'); }, { id: 'divide3', ghost: true });
    ctx.el('solveKey').addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault(); action(stage === 0 ? 'subtract' : 'divide');
      }
    });
    ctx.register('solveControls', ctx.el('solveEquation'));
    render();
    ctx.note('התחילו בהסרת 5 משני האגפים, ואז חלקו ב־3. בחרו בכפתורים או התמקדו במשוואה והשתמשו בחץ ימינה; אפשר גם להקיש Enter.');
  }

  function contextScene(ctx) {
    var done = false;
    ctx.draw('<rect x="42" y="29" width="318" height="75" rx="16" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
      + svgHeb(201, 53, 'בדיקת הצבה בסיפור', 14, PAL.dark)
      + svgMath(201, 83, '3 · 8 + 5 = 24 + 5 = 29', 19, PAL.main)
      + '<path d="M102 126 H300" stroke="' + PAL.line + '" stroke-width="3" stroke-linecap="round"/>'
      + '<circle cx="102" cy="126" r="9" fill="' + PAL.warm + '"/><circle cx="300" cy="126" r="9" fill="' + PAL.warm + '"/>'
      + svgHeb(201, 157, 'התוצאה צריכה לומר מה המחיר ובאיזו יחידה', 13, MUTED)
      + '<rect id="contextKey" tabindex="0" role="button" aria-label="בחרו פירוש; חצים בוחרים, Enter בודק" x="42" y="29" width="318" height="145" rx="16" fill="transparent" stroke="transparent" pointer-events="none"/>'
      + '<style>#contextKey:focus-visible{stroke:' + PAL.warm + ';stroke-width:4}</style>');
    ctx.caption(m('3 · 8 + 5 = 29'));
    function choose(which) {
      if (done) return;
      if (which === 'unit') {
        done = true;
        ctx.note('נכון: ההצבה מחזירה את סך הקנייה ל־29 ₪, ו־x מייצג מחיר של מחברת אחת. לכן התשובה היא 8 ₪ למחברת.', 'good');
        ctx.sfx('correct'); ctx.burst(12); ctx.solved();
      } else {
        ctx.sfx('error');
        if (which === 'count') ctx.note('8 הוא מחיר, לא מספר המחברות. מספר המחברות כבר נתון: 3.');
        else if (which === 'total') ctx.note('24 ₪ הוא רק מחיר שלוש המחברות יחד. צריך לפרש את x, המחיר של מחברת אחת.');
        else ctx.note('5 ₪ הוא מחיר התיק, לא מחיר מחברת. x מייצג מחיר של מחברת אחת.');
      }
    }
    var labels = ['8 ₪ למחברת', '8 מחברות', '24 ₪ לכל הקנייה', '5 ₪ למחברת'];
    var choices = ['unit', 'count', 'total', 'fee'];
    var selected = 0, buttons = [];
    function setSelected(index) {
      selected = (index + choices.length) % choices.length;
      buttons.forEach(function (button, i) {
        button.style.outline = i === selected ? '3px solid ' + PAL.warm : 'none';
        button.style.outlineOffset = i === selected ? '2px' : '0';
        button.setAttribute('aria-pressed', String(i === selected));
      });
      ctx.el('contextKey').setAttribute('aria-label', 'אפשרות נבחרת: ' + labels[selected] + '; חצים מחליפים, Enter בודק');
    }
    labels.forEach(function (label, i) {
      buttons.push(ctx.button(label, function () { setSelected(i); choose(choices[i]); }, { id: ['contextUnit', 'contextCount', 'contextTotal', 'contextFee'][i], ghost: i !== 0 }));
    });
    ctx.el('contextKey').addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') { event.preventDefault(); setSelected(selected + 1); }
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') { event.preventDefault(); setSelected(selected - 1); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(choices[selected]); }
    });
    setSelected(0);
    ctx.note('בחרו בכפתור או התמקדו בציור והשתמשו בחצים כדי לעבור בין הפירושים; Enter בודק את הבחירה.');
  }

  function bonusMachine(box, ctx) {
    var quantity = 3, fee = 5, total = 29, guess = 0, rounds = 0;
    box.innerHTML = '<div class="bTitle">מכונת תרגול: מחיר ליחידה</div>'
      + '<div class="bSub">בכל סיבוב יש כמות קבועה, תוספת קבועה ומחיר אחיד ליחידה. מצאו את המחיר והוסיפו יחידה בתשובה.</div>'
      + '<div class="bChip" data-question dir="ltr" aria-live="polite"></div>'
      + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
      + '<button type="button" data-delta="-1" aria-label="הקטינו את המחיר בשקל אחד" style="min-width:44px;min-height:44px">−</button>'
      + '<span class="var math" data-guess role="slider" tabindex="0" aria-label="מחיר ליחידה בשקלים" aria-valuemin="0" aria-valuemax="30" aria-valuenow="0" aria-valuetext="0 שקלים ליחידה" style="min-width:52px;min-height:44px;display:inline-flex;align-items:center;justify-content:center">0</span>'
      + '<button type="button" data-delta="1" aria-label="הגדילו את המחיר בשקל אחד" style="min-width:44px;min-height:44px">+</button></div></div>'
      + '<div class="bForms" data-forms dir="ltr" hidden></div>'
      + '<div class="bOk" data-feedback role="status" aria-live="polite" hidden></div>'
      + '<button type="button" class="bDice" data-check style="min-height:44px">בדקו מחיר ליחידה</button>'
      + '<button type="button" class="bDice" data-roll style="min-height:44px">הגרילו בעיה חדשה</button>';
    var question = box.querySelector('[data-question]');
    var answer = box.querySelector('[data-guess]');
    var forms = box.querySelector('[data-forms]');
    var feedback = box.querySelector('[data-feedback]');
    function draw() {
      question.textContent = quantity + 'x + ' + fee + ' = ' + total + '  (₪)';
      answer.textContent = String(guess);
      answer.setAttribute('aria-valuenow', String(guess));
      answer.setAttribute('aria-valuetext', guess + ' שקלים ליחידה');
      forms.hidden = true; feedback.hidden = true; feedback.textContent = '';
    }
    function adjust(delta) {
      guess = Math.max(0, Math.min(30, guess + delta));
      draw(); ctx.sfx('click');
    }
    box.querySelectorAll('[data-delta]').forEach(function (button) {
      button.addEventListener('click', function () { adjust(Number(button.getAttribute('data-delta'))); });
    });
    answer.addEventListener('keydown', function (event) {
      var delta = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
      if (!delta) return;
      event.preventDefault(); adjust(delta);
    });
    box.querySelector('[data-check]').addEventListener('click', function () {
      feedback.hidden = false;
      if (guess === (total - fee) / quantity) {
        feedback.style.color = GOOD;
        feedback.textContent = 'נכון: זה המחיר בשקלים ליחידה.';
        forms.innerHTML = '<div>הקשר הנתון</div><div>' + quantity + 'x + ' + fee + ' = ' + total + '</div>'
          + '<div>מפחיתים את התוספת: ' + total + ' − ' + fee + ' = ' + (total - fee) + '</div>'
          + '<div>מחלקים בכמות: ' + (total - fee) + ' ÷ ' + quantity + ' = ' + guess + ' ₪ ליחידה</div>';
        forms.hidden = false; ctx.sfx('correct');
      } else {
        feedback.style.color = BAD;
        feedback.textContent = 'בדקו תחילה את התוספת הקבועה, ואז חלקו את היתרה במספר היחידות.';
        ctx.sfx('error');
      }
    });
    box.querySelector('[data-roll]').addEventListener('click', function () {
      var qs = [2, 3, 4, 5];
      quantity = qs[rounds % qs.length];
      fee = 2 + ((rounds * 3 + 1) % 7);
      var unitPrice = 3 + ((rounds * 4 + 2) % 9);
      total = quantity * unitPrice + fee;
      rounds += 1; guess = 0; draw(); ctx.sfx('click');
    });
    draw();
  }

  var steps = [
    {
      mode: 'intro', tA: 'בעיות מילוליות: מתרגמים ופירושים',
      sub: 'מגדירים מהו x, בונים משוואה מהקשר הנתון, פותרים ובודקים יחידות.',
      tip: 'שלום, אני אליהו. נגדיר במפורש מה מייצג x, נתרגם קשר ברור למשוואה, ואז נבדוק שהתשובה מתאימה לסיפור וליחידות.',
      emoji: '📘', eq: m('3x + 5 = 29'),
      note: 'שלוש מחברות באותו מחיר ועוד תיק ב־5 ₪ עולים 29 ₪. המטרה: לגלות את מחיר המחברת, לא לבחור מודל פתוח.',
      cue: 'מגדירים משתנה, כותבים קשר ופותרים', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מה מייצג x ואיזו משוואה מתאימה?',
      sub: 'שלוש מחברות באותו מחיר ועוד תיק ב־5 ₪ עולים 29 ₪. בחרו את הקשר המתאים בכפתור או בחצים.',
      tip: 'תחילה נגדיר x כמחיר של מחברת אחת. שלוש מחברות עולות פי שלושה ממחיר זה, ואז מוסיפים את מחיר התיק פעם אחת.',
      cue: 'בחרו את המשוואה שמתארת את כל הסיפור', cueDone: 'המשתנה והמשוואה מייצגים את הקשר. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'הקשר הנתון הוא שלוש מחברות במחיר x ועוד תיק בחמישה שקלים שווים לעשרים ותשעה שקלים; ארבע אפשרויות למשוואה, ניתנות לבחירה בכפתור או בחצים.',
      nudge: { target: 'modelButton1', text: 'x הוא מחיר מחברת אחת. כמות המחברות יוצרת כפל, ומחיר התיק מתווסף פעם אחת.' }, setup: modelScene
    },
    {
      mode: 'quiz', tA: 'מפרשים את המשתנה', sub: 'במשוואה ' + m('3x + 5 = 29') + ', מה מייצג x?',
      tip: 'המשוואה מתארת שלוש מחברות במחיר אחיד ותיק במחיר קבוע. מהו המחיר הלא־ידוע?', btn: 'המשך ←',
      win: 'נכון: x הוא מחיר של מחברת אחת, ביחידת שקלים למחברת.', wrongSay: 'הפרידו בין מחיר ליחידה לבין מספר פריטים או סך כל העלות.',
      hints: ['הכמות של המחברות כבר ידועה: שלוש.', 'האיבר 3x הוא העלות של שלוש מחברות.', 'לכן x הוא מחיר מחברת אחת, בשקלים.'],
      opts: [
        { t: 'מחיר מחברת אחת, בשקלים', c: true, f: 'נכון: x מייצג מחיר ליחידה, כלומר שקלים למחברת אחת.' },
        { t: 'מספר המחברות בקנייה', f: 'מספר המחברות כבר נתון כ־3. x הוא מחיר היחידה, לא כמות הפריטים.' },
        { t: 'מחיר כל הקנייה, בשקלים', f: 'סך הקנייה מתואר על ידי 3x + 5. x הוא רק מחיר מחברת אחת.' },
        { t: 'מחיר התיק, בשקלים', f: 'מחיר התיק כבר קבוע ונתון: 5 ₪. x מייצג את מחיר המחברת.' }
      ]
    },
    {
      mode: 'scene', tA: 'פותרים ושומרים על השוויון',
      sub: 'התחילו ב־' + m('3x + 5 = 29') + ': הסירו 5 משני האגפים, ואז חלקו ב־3. בחרו בכפתורים או נווטו אליהם עם Tab והקישו Enter.',
      tip: 'כדי לבודד את x, הסירו תחילה את התוספת 5 משני האגפים. אחר כך חלקו את שני האגפים ב־3.',
      cue: 'בצעו את שתי הפעולות בסדר שקול', cueDone: 'הגעתם ל־x = 8 בלי לשנות את השוויון. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משוואה מוצגת בשלושה מצבים: שלוש איקס ועוד חמש שווה עשרים ותשע, שלוש איקס שווה עשרים וארבע, ואיקס שווה שמונה.',
      nudge: { target: 'subtract5', text: 'החסירו 5 משני האגפים, ואז חלקו את שניהם ב־3.' }, setup: solveScene
    },
    {
      mode: 'quiz', tA: 'מחיר ליחידה', sub: 'שלוש מחברות ועוד תיק ב־5 ₪ עולים 29 ₪. מהו מחיר מחברת אחת?',
      tip: 'אחרי שמחסירים את מחיר התיק, נשארת עלות של שלוש מחברות. חלקו את היתרה בשלוש.', btn: 'המשך ←',
      win: 'בדיוק: ' + m('(29 − 5) ÷ 3 = 8') + ', כלומר 8 ₪ למחברת אחת.', wrongSay: 'הפרידו תחילה את המחיר הקבוע, ואז חלקו את יתרת העלות בכמות המחברות.',
      hints: ['מחיר התיק, 5 ₪, הוא תוספת קבועה ולא מחיר מחברת.', 'אחרי שמחסירים 5, עלות המחברות היא 24 ₪.', 'חלקו 24 ₪ בשלוש מחברות כדי למצוא מחיר ליחידה.'],
      opts: [
        { t: '24 ₪ למחברת', f: '24 ₪ היא עלות של שלוש המחברות יחד: ' + m('29 − 5 = 24') + '. צריך לחלק בשלוש.' },
        { t: '10 ₪ למחברת', f: 'אין לעגל את ' + m('29 ÷ 3') + ' ולהתעלם מהתיק. תחילה מסירים 5 ₪, ואז מחלקים את 24 בשלוש.' },
        { t: '6 ₪ למחברת', f: 'כאן חולקה היתרה בארבע, כאילו ארבעת המרכיבים הם פריטים זהים. בפועל יש שלוש מחברות ותיק קבוע.' },
        { t: '8 ₪ למחברת', c: true, f: 'נכון: ' + m('29 − 5 = 24') + ' היא עלות של שלוש מחברות, ו־' + m('24 ÷ 3 = 8') + ' ₪ למחברת.' }
      ]
    },
    {
      mode: 'scene', tA: 'בודקים ומפרשים בהקשר',
      sub: 'הציבו ' + m('x = 8') + ' במשוואה, בדקו שהסכום הוא 29 ₪, ואז בחרו תשובה מלאה בכפתור או בעזרת Tab ו־Enter.',
      tip: 'תשובה מספרית לבדה אינה מספיקה. נבדוק את ההצבה ונאמר מה המספר מייצג ובאיזו יחידה.',
      cue: 'בחרו את הפירוש עם היחידה המתאימה', cueDone: 'ההצבה נכונה והתשובה כוללת מחיר ליחידה. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 200], alt: 'בדיקת הצבה של שמונה במשוואה שלוש כפול שמונה ועוד חמש שווה עשרים ותשע, עם בחירה של פירוש התשובה והיחידה.',
      nudge: { target: 'contextUnit', text: 'x הוא מחיר למחברת אחת. בחרו ניסוח עם שקלים למחברת, לא מספר מחברות או סך הקנייה.' }, setup: contextScene
    },
    {
      mode: 'quiz', tA: 'משוואה חדשה עם יחידות', sub: 'במשוואה ' + m('4x + 6 = 30') + ', x הוא מחיר של פריט אחד בשקלים. מהו x?',
      tip: 'ה־6 הוא תשלום קבוע, וארבע יחידות עולות יחד את היתרה. מצאו את מחיר היחידה.', btn: 'המשך ←',
      win: 'נכון: ' + m('(30 − 6) ÷ 4 = 6') + ', ולכן מחיר היחידה הוא 6 ₪ ליחידה.', wrongSay: 'אל תבלבלו בין הסכום הכולל לבין מחיר ליחידה; הפחיתו את התוספת וחלקו בארבע.',
      hints: ['הפחיתו תחילה את 6 השקלים הקבועים מ־30.', 'היתרה 24 ₪ היא העלות של ארבע יחידות.', 'חלקו 24 בארבע; התוצאה היא שקלים ליחידה.'],
      opts: [
        { t: '24 ₪ ליחידה', f: '24 ₪ היא העלות של כל ארבע היחידות יחד, אחרי הסרת התוספת 6. חלקו בארבע.' },
        { t: '6 ₪ ליחידה', c: true, f: 'נכון: ' + m('30 − 6 = 24') + ', ואז ' + m('24 ÷ 4 = 6') + ' שקלים לכל יחידה.' },
        { t: '6 יחידות', f: '6 הוא התשלום הקבוע במשוואה, לא הכמות ולא מחיר היחידה. x נמדד בשקלים ליחידה.' },
        { t: '30 ₪ ליחידה', f: '30 ₪ הוא הסכום הכולל שבאגף ימין; הוא אינו מחיר של פריט אחד.' }
      ]
    },
    {
      mode: 'quiz', tA: 'מאתרים טעות ביחידות', sub: 'במשוואה ' + m('4x + 6 = 30') + ' תלמיד ענה: „30 מחברות”. מה הטעות?',
      tip: 'בדקו מהי היחידה של 30 באגף ימין, ומה מייצג x. מספר וסוג יחידה חייבים להתאים.', btn: 'לסיכום ←',
      win: 'בדיוק: 30 הוא סך העלות בשקלים, לא מספר מחברות ולא מחיר ליחידה.', wrongSay: 'התאימו בין מה שמייצג x לבין היחידה והמשמעות של 30 במשוואה.',
      hints: ['האגף הימני מתאר סכום כסף כולל.', 'x הוא מחיר של יחידה אחת; הכמות הנתונה היא ארבע.', '30 נמדד בשקלים, לא במחברות.'],
      opts: [
        { t: 'הוא נתן עלות כוללת של 30 ₪ כאילו הייתה כמות של 30 מחברות', c: true, f: 'נכון: 30 מציין את הסכום הכולל בשקלים. הוא אינו מספר הפריטים; x הוא מחיר לפריט אחד.' },
        { t: 'הוא היה צריך להכפיל 4 ב־6 כדי לקבל את מספר המחברות', f: '4 היא כבר הכמות הנתונה, ו־6 הוא תשלום קבוע. 30 הוא הסכום הכולל, לא תוצאת כפל הכמות בתשלום.' },
        { t: 'הוא שכח להוסיף את 6 לצד שמאל', f: 'ה־6 כבר מופיע במשוואה כתוספת קבועה. הטעות בתשובה היא החלפת יחידת שקלים במספר מחברות.' },
        { t: 'הוא מצא את x, אבל כתב מחיר כולל במקום מחיר ליחידה', f: '30 אינו ערך x: זהו הסכום הכולל. x הוא מחיר של יחידה אחת ויש למצוא אותו מתוך המשוואה.' }
      ]
    },
    {
      mode: 'finish', tA: 'מילים → משוואה → תשובה בהקשר',
      sub: 'תרגמתם קשר ברור, פתרתם באופן שקול, ובדקתם את המשמעות והיחידה.',
      tip: 'כל הכבוד! כשיש מחיר אחיד וכמות נתונה, הגדירו מחיר ליחידה, כתבו משוואה, פתרו ובדקו שהיחידה מתאימה.',
      cue: 'אפשר לנסות בעיית תרגול חדשה או לשחק שוב', btn: 'משחק חדש ↻',
      finalLead: 'בכל בעיה קצרה:',
      formula: 'הגדירו x → כתבו קשר נתון → פתרו בשני אגפים → בדקו הקשר ויחידות'
    }
  ];

  window.NoamGame.boot({
    slug: 'word-problems-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'משמעות המשתנה', math: 'x = מחיר ליחידה' },
      { step: 4, name: 'פתרון והפרדת תוספת', math: '(29 − 5) ÷ 3 = 8' },
      { step: 6, name: 'מחיר ליחידה', math: '(30 − 6) ÷ 4 = 6' },
      { step: 7, name: 'פירוש יחידות', math: '₪ כולל ≠ מספר פריטים' }
    ],
    bonus: {
      label: 'מכונת בעיות קצרות', closeLabel: 'סגירת המכונה',
      hint: 'הפרידו תוספת קבועה מהעלות לפי כמות, ופרשו את התשובה ליחידה.', setup: bonusMachine
    }
  });
}());
