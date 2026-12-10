(function () {
  'use strict';
  var m = window.NoamGame.m;
  var P = window.NoamGame.palette;
  var W = 402, H = 230;
  var GOOD = '#1d7a46', BAD = '#b4233d', MUTED = '#526477';

  function svgNum(x, y, text, size, color) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr"'
      + ' font-family="Secular One,sans-serif" font-size="' + (size || 16) + '" font-weight="700" fill="'
      + (color || P.ink) + '">' + text + '</text>';
  }
  function svgHe(x, y, text, size, color) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl"'
      + ' font-family="Heebo,sans-serif" font-size="' + (size || 13) + '" font-weight="700" fill="'
      + (color || P.ink) + '">' + text + '</text>';
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function variablesScene(ctx) {
    var chosenH = '', chosenC = '';
    var extra = ctx.extra('<div class="sceneStrip" style="gap:10px">'
      + '<b>בחרו יחידה לכל משתנה. כל בחירה נעשית בכפתור או במקלדת.</b>'
      + '<div><b>ל־h מתאים:</b><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">'
      + '<button type="button" id="hHours" aria-pressed="false" style="min-height:44px;min-width:112px">שעות</button>'
      + '<button type="button" id="hShekels" aria-pressed="false" style="min-height:44px;min-width:112px">שקלים</button></div></div>'
      + '<div><b>ל־C מתאים:</b><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">'
      + '<button type="button" id="cShekels" aria-pressed="false" style="min-height:44px;min-width:112px">שקלים</button>'
      + '<button type="button" id="cHours" aria-pressed="false" style="min-height:44px;min-width:112px">שעות</button></div></div>'
      + '<button type="button" id="checkVariables" style="min-height:44px">בדקו יחידות</button></div>');
    ctx.draw('<rect x="27" y="24" width="348" height="180" rx="18" fill="#fff" stroke="' + P.line + '" stroke-width="2"/>'
      + svgHe(201, 57, 'מודדים השכרת אופניים', 17, P.dark)
      + svgNum(112, 112, 'h', 24, P.main) + svgHe(112, 140, 'זמן השכרה', 13, MUTED)
      + svgNum(290, 112, 'C', 24, P.main) + svgHe(290, 140, 'עלות כוללת', 13, MUTED)
      + svgHe(201, 179, 'משתנה, יחידה והקשר', 13, P.dark));
    function paint() {
      extra.querySelector('#hHours').setAttribute('aria-pressed', String(chosenH === 'hours'));
      extra.querySelector('#hShekels').setAttribute('aria-pressed', String(chosenH === 'shekels'));
      extra.querySelector('#cShekels').setAttribute('aria-pressed', String(chosenC === 'shekels'));
      extra.querySelector('#cHours').setAttribute('aria-pressed', String(chosenC === 'hours'));
    }
    extra.querySelector('#hHours').addEventListener('click', function () { chosenH = 'hours'; paint(); ctx.note('נבחרו שעות ל־h. כעת קבעו גם את יחידת העלות C.'); });
    extra.querySelector('#hShekels').addEventListener('click', function () { chosenH = 'shekels'; paint(); ctx.note('שימו לב: h מייצג זמן, לא כסף. אפשר לשנות את הבחירה.'); });
    extra.querySelector('#cShekels').addEventListener('click', function () { chosenC = 'shekels'; paint(); ctx.note('נבחרו שקלים ל־C. כעת קבעו גם את יחידת הזמן h.'); });
    extra.querySelector('#cHours').addEventListener('click', function () { chosenC = 'hours'; paint(); ctx.note('שימו לב: C היא עלות, ולכן יחידתה כסף ולא זמן. אפשר לשנות את הבחירה.'); });
    extra.querySelector('#checkVariables').addEventListener('click', function () {
      if (chosenH !== 'hours' || chosenC !== 'shekels') {
        ctx.sfx('error');
        ctx.note('התאימו בין מה שהמשתנה מתאר ליחידה: h הוא מספר שעות ההשכרה, ו־C היא העלות בשקלים.');
        return;
      }
      ctx.sfx('correct');
      ctx.caption(m('h') + ' נמדד בשעות; ' + m('C') + ' נמדד בשקלים.');
      ctx.note('נכון: קלט המודל הוא זמן בשעות, והפלט הוא עלות כוללת בשקלים. יחידות עוזרות לבדוק אם כלל מתאים.', 'good');
      ctx.solved();
    });
    ctx.register('unitChoices', extra);
    ctx.note('התחילו בבחירת משמעות ויחידה לכל משתנה. כפתורים על המסך ומקלדת זמינים לכל פעולה.');
  }

  function modelScene(ctx) {
    var base = 10, rate = 4, complete = false;
    function draw() {
      var data = [0, 1, 2].map(function (h) { return base + rate * h; });
      ctx.draw('<rect x="26" y="20" width="350" height="188" rx="16" fill="#fff" stroke="' + P.line + '" stroke-width="1.5"/>'
        + svgHe(201, 47, 'התאימו מודל לנתוני מסלול A', 15, P.dark)
        + svgHe(115, 78, 'שעות', 13, MUTED) + svgHe(290, 78, 'עלות בשקלים', 13, MUTED)
        + '<line x1="55" y1="88" x2="347" y2="88" stroke="' + P.line + '" stroke-width="1.5"/>'
        + [0, 1, 2].map(function (h, i) {
          var y = 120 + i * 34;
          return svgNum(115, y, String(h), 17, P.ink) + svgNum(290, y, String(data[i]), 17, P.main)
            + (i < 2 ? '<line x1="55" y1="' + (y + 12) + '" x2="347" y2="' + (y + 12) + '" stroke="#e3ebef" stroke-width="1"/>' : '');
        }).join('')
        + svgHe(201, 197, 'בכל שעה נוספת העלות גדלה בקצב קבוע', 12, MUTED));
      var b = ctx.el('baseRead'), r = ctx.el('rateRead');
      b.textContent = String(base); b.setAttribute('aria-valuenow', String(base)); b.setAttribute('aria-valuetext', base + ' שקלים דמי פתיחה');
      r.textContent = String(rate); r.setAttribute('aria-valuenow', String(rate)); r.setAttribute('aria-valuetext', rate + ' שקלים לכל שעה');
      ctx.caption('תחזית המודל: ' + m('C_A = ' + base + ' + ' + rate + 'h'));
    }
    function update(which, delta) {
      if (which === 'base') base = clamp(base + delta, 0, 20);
      else rate = clamp(rate + delta, 0, 10);
      draw();
      ctx.note('בדקו את שלוש השורות: ב־0 שעות העלות היא דמי הפתיחה, וכל תוספת של שעה משנה אותה לפי הקצב.');
    }
    var extra = ctx.extra('<div class="sceneStrip" style="gap:8px">'
      + '<b>כוונו את דמי הפתיחה ואת העלות לכל שעה; השתמשו בכפתורים או בחיצי המקלדת.</b>'
      + '<div class="stepper"><div class="unit" dir="ltr">'
      + '<button type="button" id="baseMinus" aria-label="הפחיתו שקל מדמי הפתיחה" style="min-width:44px;min-height:44px">−</button>'
      + '<span id="baseRead" class="var math" role="spinbutton" tabindex="0" aria-label="דמי פתיחה בשקלים" aria-valuemin="0" aria-valuemax="20" aria-valuenow="10" style="min-width:44px;min-height:44px">10</span>'
      + '<button type="button" id="basePlus" aria-label="הוסיפו שקל לדמי הפתיחה" style="min-width:44px;min-height:44px">+</button><b dir="rtl">דמי פתיחה</b></div>'
      + '<div class="unit" dir="ltr"><button type="button" id="rateMinus" aria-label="הפחיתו שקל אחד לכל שעה" style="min-width:44px;min-height:44px">−</button>'
      + '<span id="rateRead" class="var math" role="spinbutton" tabindex="0" aria-label="שקלים לכל שעת השכרה" aria-valuemin="0" aria-valuemax="10" aria-valuenow="4" style="min-width:44px;min-height:44px">4</span>'
      + '<button type="button" id="ratePlus" aria-label="הוסיפו שקל אחד לכל שעה" style="min-width:44px;min-height:44px">+</button><b dir="rtl">לכל שעה</b></div></div>'
      + '<button type="button" id="fitModel" style="min-height:44px">בדקו מול הנתונים</button></div>');
    [['baseMinus', 'base', -1], ['basePlus', 'base', 1], ['rateMinus', 'rate', -1], ['ratePlus', 'rate', 1]].forEach(function (entry) {
      extra.querySelector('#' + entry[0]).addEventListener('click', function () { update(entry[1], entry[2]); });
    });
    function keyStep(id, which) {
      extra.querySelector('#' + id).addEventListener('keydown', function (event) {
        var d = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1
          : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
        if (!d) return;
        event.preventDefault(); update(which, d);
      });
    }
    keyStep('baseRead', 'base'); keyStep('rateRead', 'rate');
    extra.querySelector('#fitModel').addEventListener('click', function () {
      if (base !== 12 || rate !== 5) {
        ctx.sfx('error');
        if (base !== 12) ctx.note('התצפית ב־0 שעות היא 12 ₪, לכן דמי הפתיחה חייבים להיות 12. אל תכניסו את הקצב לערך ההתחלתי.');
        else ctx.note('ההפרש בין השורות הוא 5 שקלים לכל שעה: זה קצב השינוי, לא דמי הפתיחה.');
        return;
      }
      if (complete) return;
      complete = true; ctx.sfx('correct');
      ctx.note('התאמה מצוינת: ' + m('C_A = 12 + 5h') + '. המספר 12 הוא עלות התחלתית בשקלים; 5 הוא תוספת של שקלים לכל שעה.', 'good');
      ctx.caption('המודל מתאים לשלוש התצפיות: ' + m('12, 17, 22') + ' עבור ' + m('h = 0, 1, 2'));
      ctx.solved();
    });
    ctx.register('modelControls', extra);
    draw();
    ctx.note('התחילו מהנתון של אפס שעות, ואז השתמשו בהפרש בין שורות סמוכות. כפתורים וחיצי מקלדת משנים את אותם ערכים.');
  }

  function compareScene(ctx) {
    var h = 4, solved = false;
    function priceA() { return 12 + 5 * h; }
    function priceB() { return 7 + 6 * h; }
    function answer() { return priceA() < priceB() ? 'A' : priceA() > priceB() ? 'B' : 'tie'; }
    function render() {
      ctx.draw('<rect x="25" y="20" width="352" height="188" rx="16" fill="#fff" stroke="' + P.line + '" stroke-width="1.5"/>'
        + svgHe(201, 48, 'משווים באותו מספר שעות', 15, P.dark)
        + svgHe(106, 84, 'מסלול A', 13, P.main) + svgHe(296, 84, 'מסלול B', 13, '#b45309')
        + svgNum(106, 123, String(priceA()), 26, P.main) + svgNum(296, 123, String(priceB()), 26, '#b45309')
        + svgHe(106, 150, 'שקלים', 12, MUTED) + svgHe(296, 150, 'שקלים', 12, MUTED)
        + svgHe(201, 188, 'שעות נבחרות: ' + h, 13, P.dark));
      var read = extra.querySelector('#hoursRead');
      read.textContent = String(h); read.setAttribute('aria-valuenow', String(h));
      read.setAttribute('aria-valuetext', h + ' שעות');
      ctx.caption('A: ' + m('12 + 5 × ' + h + ' = ' + priceA()) + ' · B: ' + m('7 + 6 × ' + h + ' = ' + priceB()));
    }
    function change(delta) {
      h = clamp(h + delta, 0, 10); render();
      ctx.note('השוו עלות כוללת באותו משך. בהחלפת מספר השעות, איזה מסלול זול יותר או שמא יש שוויון?');
    }
    var extra = ctx.extra('<div class="sceneStrip" style="gap:8px">'
      + '<b>בחרו משך, השוו את שתי העלויות, וסמנו את הזולה יותר או שוויון. בכפתורים או בחיצי המקלדת.</b>'
      + '<div class="stepper"><div class="unit" dir="ltr">'
      + '<button type="button" id="hoursMinus" aria-label="הפחיתו שעת השכרה" style="min-width:44px;min-height:44px">−</button>'
      + '<span id="hoursRead" class="var math" role="spinbutton" tabindex="0" aria-label="מספר שעות להשוואה" aria-valuemin="0" aria-valuemax="10" aria-valuenow="4" style="min-width:44px;min-height:44px">4</span>'
      + '<button type="button" id="hoursPlus" aria-label="הוסיפו שעת השכרה" style="min-width:44px;min-height:44px">+</button><b dir="rtl">שעות</b></div></div>'
      + '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">'
      + '<button type="button" id="chooseA" style="min-height:44px;min-width:100px">A זולה יותר</button>'
      + '<button type="button" id="chooseTie" style="min-height:44px;min-width:100px">אותו מחיר</button>'
      + '<button type="button" id="chooseB" style="min-height:44px;min-width:100px">B זולה יותר</button></div></div>');
    extra.querySelector('#hoursMinus').addEventListener('click', function () { change(-1); });
    extra.querySelector('#hoursPlus').addEventListener('click', function () { change(1); });
    extra.querySelector('#hoursRead').addEventListener('keydown', function (event) {
      var d = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
      if (!d) return;
      event.preventDefault(); change(d);
    });
    function compare(choice) {
      if (choice !== answer()) {
        ctx.sfx('error');
        var exact = 'ב־' + h + ' שעות, A עולה ' + priceA() + ' ₪ ו־B עולה ' + priceB() + ' ₪. השוו את הסכומים הכוללים, לא רק את דמי הפתיחה או את הקצב.';
        ctx.note(exact);
        return;
      }
      if (solved) return;
      solved = true; ctx.sfx('correct');
      var msg = choice === 'tie' ? 'ב־' + h + ' שעות שתי התוכניות עולות ' + priceA() + ' ₪.'
        : 'נכון: ב־' + h + ' שעות מסלול ' + choice + ' זול יותר. השוו את הסכום הכולל בשתי התוכניות.';
      ctx.note(msg + ' נקודת ההשוואה משתנה עם מספר השעות.', 'good');
      ctx.solved();
    }
    extra.querySelector('#chooseA').addEventListener('click', function () { compare('A'); });
    extra.querySelector('#chooseTie').addEventListener('click', function () { compare('tie'); });
    extra.querySelector('#chooseB').addEventListener('click', function () { compare('B'); });
    ctx.register('compareControls', extra);
    render();
    ctx.note('בחרו מספר שעות והשוו את שני הסכומים הכוללים; כפתורים וחיצי מקלדת זמינים.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'מודלים מספרים סיפור — וגם מניחים הנחות',
      sub: 'נבדוק איזו דרך לתאר מחיר השכרת אופניים מתאימה לנתונים, ואיפה כדאי להיזהר בתחזית.',
      tip: 'שלום, אני אליהו. מודל טוב מסביר נתונים — וגם אומר מה הוא מניח.',
      emoji: '🚲', eq: m('h = 0, 1, 2 → C = 12, 17, 22'),
      art: '<svg viewBox="0 0 360 126" width="100%" role="img" aria-label="טבלת דוגמה למסלול A: אפס שעות עולות 12 שקלים, שעה אחת 17 שקלים, ושעתיים 22 שקלים">'
        + '<rect x="16" y="12" width="328" height="102" rx="14" fill="#fff" stroke="#9ab8a7" stroke-width="2"/>'
        + '<text x="180" y="38" text-anchor="middle" direction="rtl" font-family="Heebo,sans-serif" font-size="14" font-weight="700" fill="#214b37">מסלול A · טבלת דוגמה</text>'
        + '<text x="104" y="68" text-anchor="middle" direction="rtl" font-family="Heebo,sans-serif" font-size="12" fill="#526477">שעות</text>'
        + '<text x="256" y="68" text-anchor="middle" direction="rtl" font-family="Heebo,sans-serif" font-size="12" fill="#526477">עלות בשקלים</text>'
        + '<text x="104" y="96" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="17" fill="#173c2b">0 · 1 · 2</text>'
        + '<text x="256" y="96" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="17" fill="#173c2b">12 · 17 · 22</text></svg>',
      note: 'בכל שעה נוספת התצפית גדלה בחמישה שקלים, אך צריך לבדוק מה מייצג העלות ההתחלתית ומה תקף מעבר לנתונים. בסצנות משתמשים בכפתורים ובמקלדת; בסצנה השנייה גם בחיצים.',
      cue: 'נגדיר משתנים ויחידות לפני שבוחרים כלל', btn: 'מתחילים ←'
    },
    {
      mode: 'scene', tA: 'מה מודדים, ובאילו יחידות?',
      sub: 'בתרחיש ההשכרה, הגדירו h כמשך ההשכרה ו־C כעלות הכוללת. בחרו בכפתורים שעל המסך או במקלדת.',
      tip: 'קודם מחליטים מה כל משתנה מתאר. h הוא זמן; C הוא כסף ששולם.',
      cue: 'התאימו משמעות ויחידה לכל משתנה', cueDone: 'המשתנים והיחידות מתאימים להקשר. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'שני משתנים להשכרת אופניים: h מציין את זמן ההשכרה ו־C את העלות הכוללת; יש להתאים יחידות.',
      nudge: { target: 'unitChoices', text: 'בחרו שעות עבור h ושקלים עבור C, ואז בדקו. אפשר להשתמש בכפתורי המסך ובמקלדת.' }, setup: variablesScene
    },
    {
      mode: 'quiz', tA: 'מה אומרים המספרים במודל A?',
      sub: 'נתוני הדוגמה: ' + m('0 → 12, 1 → 17, 2 → 22') + ' (שעות → שקלים). בחרו פירוש נכון למקדמים.',
      tip: 'השוו את העלות באפס שעות להפרש בין שורות. אלה תפקידים שונים.', btn: 'המשך ←',
      win: 'נכון. 12 הוא דמי הפתיחה, ו־5 שקלים לכל שעה הוא קצב השינוי.',
      wrongSay: 'הפרידו בין ערך התחלתי לבין השינוי בכל שעה; בדקו גם את היחידות.',
      opts: [
        { t: '12 שקלים לכל שעה; 5 שקלים בהתחלה', f: 'החלפתם בין המקדמים. ב־0 שעות המחיר 12, ואילו כל שעה מוסיפה 5.' },
        { t: '12 שעות בהתחלה; 5 שקלים סך הכול', f: 'המספרים אינם שעות: 12 ו־5 מתארים רכיבי עלות, לא משך השכרה.' },
        { t: '12 שקלים דמי פתיחה; 5 שקלים לכל שעה', c: true, f: 'נכון: ' + m('C_A = 12 + 5h') + '. 12 נמדד בשקלים ו־5 בשקלים לכל שעה.' },
        { t: '12 שקלים לכל שעה; 5 שעות דמי פתיחה', f: 'היחידות אינן מתאימות. תשלום פתיחה הוא 12 שקלים; הקצב הוא 5 שקלים לשעה.' }
      ],
      hints: ['בדקו מה קורה כשהזמן הוא אפס.', 'הפרש העלות בין שעות עוקבות הוא קצב השינוי.', 'ב־0 שעות העלות 12; המעבר מ־12 ל־17 מוסיף 5 שקלים לשעה.']
    },
    {
      mode: 'scene', tA: 'בונים כלל שמתאים לתצפיות',
      sub: 'כוונו דמי פתיחה וקצב לשעה כך שהכלל יחזיר 12, 17 ו־22 שקלים ב־0, 1 ו־2 שעות. כפתורים וחיצי מקלדת פועלים יחד.',
      tip: 'הנתון של אפס שעות מגלה את דמי הפתיחה. ההפרש בין שורות מגלה את הקצב.',
      cue: 'התאימו את שני המקדמים ובדקו מול כל הנתונים', cueDone: 'המודל מסביר את שלוש התצפיות. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'טבלת שלוש שורות להשכרת אופניים, עם שעות 0, 1 ו־2; יש להתאים דמי פתיחה וקצב כך שהעלויות יהיו 12, 17 ו־22.',
      nudge: { target: 'modelControls', text: 'הציבו דמי פתיחה 12 וקצב 5 שקלים לכל שעה. כוונו בכפתורים או בחיצי המקלדת.' }, setup: modelScene
    },
    {
      mode: 'quiz', tA: 'תחזית בתוך המודל',
      sub: 'אם מסלול A פועל לפי ' + m('C_A = 12 + 5h') + ', מה תהיה העלות ב־4 שעות?',
      tip: 'דמי הפתיחה משולמים פעם אחת; הוסיפו ארבע פעמים את התוספת השעתית.', btn: 'המשך ←',
      win: 'בדיוק: דמי הפתיחה ועוד ארבע תוספות של חמישה שקלים נותנים 32 שקלים.',
      wrongSay: 'שמרו את דמי הפתיחה פעם אחת, והכפילו את הקצב במספר השעות.',
      opts: [
        { t: m('32 ₪'), c: true, f: 'נכון: ' + m('12 + 5 × 4 = 32') + ' שקלים.' },
        { t: m('20 ₪'), f: 'זה רק החלק המשתנה ' + m('5 × 4') + '; הוסיפו גם 12 שקלים דמי פתיחה.' },
        { t: m('48 ₪'), f: 'הכפלתם את דמי הפתיחה בארבע. דמי פתיחה משולמים פעם אחת, והקצב מוכפל בשעות.' },
        { t: m('17 ₪'), f: '17 שקלים היא העלות בשעה אחת. בארבע שעות יש ארבע תוספות של חמישה שקלים.' }
      ],
      hints: ['התחילו מ־12 שקלים, לא מאפס.', 'חשבו את רכיב השעות: ' + m('5 × 4') + '.', 'חברו ' + m('12 + 20') + ' וכתבו גם יחידת מידה.']
    },
    {
      mode: 'scene', tA: 'אותו זמן, שתי תוכניות',
      sub: 'מסלול A: ' + m('12 + 5h') + '; מסלול B: ' + m('7 + 6h') + '. בחרו שעות, חשבו את שתי העלויות, וסמנו מה זול יותר או שווה.',
      tip: 'עלות פתיחה נמוכה לא מבטיחה שהתוכנית זולה יותר אחרי כמה שעות. השוו סכומים באותו משך.',
      cue: 'בחרו משך, השוו את העלויות ובחרו A, שוויון או B', cueDone: 'השוויתם נכון את שתי התוכניות בהקשר. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'השוואת שתי תוכניות השכרת אופניים: A מתחילה ב־12 שקלים ומוסיפה 5 לשעה; B מתחילה ב־7 ומוסיפה 6 לשעה. מספר השעות מתכוונן.',
      nudge: { target: 'compareControls', text: 'בחרו מספר שעות והשוו את המחירים הכוללים. השתמשו בכפתורים או בחיצי המקלדת, ואז סמנו את הזולה יותר או שוויון.' }, setup: compareScene
    },
    {
      mode: 'quiz', tA: 'מתי התוכניות עולות אותו דבר?',
      sub: 'פתרו את נקודת השוויון של ' + m('12 + 5h = 7 + 6h') + ', ואז חשבו את המחיר המשותף.',
      tip: 'העבירו את ההפרש בין דמי הפתיחה להשוואה בין התוספות השעתיות.', btn: 'המשך ←',
      win: 'נכון: אחרי 5 שעות שתי התוכניות עולות 37 שקלים. לפני ואחרי נקודת השוויון, הזולה יותר מתחלפת.',
      wrongSay: 'בדקו את השוויון בשני הצדדים, ואחר כך הציבו את מספר השעות כדי לקבל מחיר.',
      opts: [
        { t: 'אחרי 2 שעות, במחיר 22 ₪', f: 'ב־2 שעות A עולה 22, אבל B עולה 19; אלה אינם מחירים שווים.' },
        { t: 'אחרי 5 שעות, במחיר 37 ₪', c: true, f: 'נכון: ' + m('12 + 5 × 5 = 7 + 6 × 5 = 37') + ' שקלים.' },
        { t: 'אחרי 7 שעות, במחיר 42 ₪', f: 'ב־7 שעות A עולה 47 ו־B עולה 49; השוויון התרחש מוקדם יותר.' },
        { t: 'אחרי 5 שעות, במחיר 35 ₪', f: 'מספר השעות נכון, אך שכחתם שדמי הפתיחה מתווספים: ' + m('12 + 25 = 37') + '.' }
      ],
      hints: ['השוו בין דמי הפתיחה: מסלול A מתחיל ב־5 שקלים יותר.', 'בכל שעה A מוסיף שקל אחד פחות מ־B.', 'צריך 5 שעות כדי לקזז הפרש התחלתי של 5 שקלים; הציבו ' + m('h = 5') + '.']
    },
    {
      mode: 'quiz', tA: 'מה המודל לא מבטיח?',
      sub: 'מודל ליניארי מתאים לנתוני התעריף שתוארו. איזו מסקנה זהירה ונכונה?',
      tip: 'מודל מתאר הנחות מסוימות. הוא לא יודע על תנאים שלא נכללו בו.', btn: 'לסיכום ←',
      win: 'בדיוק. תחזית אמינה תלויה בתחום שבו התעריף אכן קבוע, ובפרטים שנכללו במודל.',
      wrongSay: 'אל תהפכו התאמה לנתונים להבטחה לכל מצב. בדקו את תחום השימוש ואת העמלות שלא נכללו.',
      opts: [
        { t: 'התעריף נשאר כך לכל מספר שעות ולכל חברה', f: 'זו ודאות יתר. התעריף עשוי להשתנות, ולהשכרה עשויים להיות גבולות או תנאים נוספים.' },
        { t: 'המודל מניח תעריף קבוע בתחום המתאים; הוא אינו כולל עמלות או תנאים שלא תוארו', c: true, f: 'נכון: המודל הוא קירוב לפי ההנחות. כדאי לבדוק את תחום התעריף, מגבלת זמן, הנחות ודמי נזק.' },
        { t: 'אם הנתונים מתאימים, מוכח שאין עמלות נוספות', f: 'היעדר עמלות במשוואה אינו ראיה שאין כאלה במציאות; פשוט לא הכנסנו אותן למודל.' },
        { t: 'אפשר להשתמש במודל רק בשעה אחת בדיוק', f: 'המודל יכול לתאר יותר מערך אחד, אך תחזית מחוץ לטווח הנתונים דורשת הצדקה ובדיקה.' }
      ],
      hints: ['מה לא מופיע במשוואת העלות?', 'האם נתוני דוגמה מוכיחים שהתעריף לא משתנה לעולם?', 'ציינו את הנחת התעריף הקבוע, את תחום השימוש ואת התנאים שאינם כלולים.']
    },
    {
      mode: 'finish', tA: 'בניתם, בדקתם והערכתם מודל',
      sub: 'התחלתם ממשתנים ויחידות, התאמתם כלל לנתונים, השתמשתם בו להשוואה, ואז בדקתם את גבולותיו.',
      tip: 'כל הכבוד! מודל הוא כלי לחשיבה, לא הבטחה שהמציאות תמיד תפעל בדיוק לפיו.',
      cue: 'אפשר לשחק שוב ולבדוק את ההנחות', btn: 'משחק חדש ↻',
      finalLead: 'בונוס אקראי לא נבנה: כאן עיקר הלמידה הוא להצדיק מודל והנחות מתוך אותו תרחיש, לא לחשב זוג מספרים מנותק מהקשר.',
      formula: 'הקשר ויחידות → התאמה לנתונים → השוואה → תחום והנחות'
    }
  ];

  window.NoamGame.boot({
    slug: 'math-literacy-modeling-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'פירוש מקדמים ויחידות', math: '12 + 5h' },
      { step: 4, name: 'תחזית מתוך מודל', math: '12 + 5 × 4 = 32' },
      { step: 6, name: 'השוואת תוכניות', math: '12 + 5h = 7 + 6h' },
      { step: 7, name: 'הנחות ומגבלות', math: 'תחום שימוש · עמלות · תנאים' }
    ]
  });
}());
