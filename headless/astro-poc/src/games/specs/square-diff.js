/** הפרש ריבועים — לזהות, לפרק ולבדוק בכפל צמוד. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402;
  var BAD = '#b4233d';
  var GOOD = '#1d7a46';
  var SOFT = '#fdf0d8';

  function svgMath(x, y, text, size, color, anchor) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle')
      + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 20)
      + '" fill="' + (color || PAL.ink) + '">' + text + '</text>';
  }
  function svgHebrew(x, y, text, size, color) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl"'
      + ' font-family="Heebo, sans-serif" font-size="' + (size || 15) + '" font-weight="700" fill="'
      + (color || PAL.ink) + '">' + text + '</text>';
  }
  function htmlMath(text) { return '<bdi class="math" dir="ltr">' + text + '</bdi>'; }

  function sortScene(ctx) {
    var expressions = ['x² − 25', 'x² + 25', '(x − 5)²'];
    var lanes = [0, 0, 0];
    var selected = 0;
    var done = false;
    var extra;
    var cards = [];
    var factorButtons = [];
    var factorChoices = [
      { text: '(x − 5)(x + 5)', correct: true },
      { text: '(x − 5)²', correct: false },
      { text: '(x − 25)(x + 1)', correct: false }
    ];
    var out = svgHebrew(201, 23, 'מיינו כל ביטוי לפי התבנית', 16)
      + svgHebrew(100, 51, 'הפרש ריבועים', 14, PAL.main)
      + svgHebrew(302, 51, 'לא התבנית', 14, BAD)
      + '<style>#sortBoard [tabindex]:focus-visible{outline:none}#sortBoard .sort-card:focus-visible rect{stroke:' + PAL.warm + ';stroke-width:4}</style>';
    expressions.forEach(function (expr, i) {
      var y = 91 + i * 59;
      out += '<g id="sortCard' + i + '" class="sort-card" data-sort-card="' + i
        + '" tabindex="0" role="button" aria-label="ביטוי ' + (i + 1) + ': ' + expr
        + '; חץ שמאלה: הפרש ריבועים, חץ ימינה: לא התבנית" style="cursor:grab">'
        + '<rect x="-82" y="-32" width="164" height="64" rx="11" fill="#ffffff" stroke="' + PAL.line + '" stroke-width="2"/>'
        + '<text x="0" y="7" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="19" fill="' + PAL.ink + '">' + expr + '</text></g>';
    });
    ctx.draw('<g id="sortBoard">' + out + '</g>');
    expressions.forEach(function (_, i) { cards.push(ctx.el('sortCard' + i)); });
    extra = ctx.extra('<div class="sceneStrip" style="gap:8px;padding:10px">'
      + '<b>בחר ביטוי ואז סווג אותו — אפשר גם בחיצים</b>'
      + '<div style="display:flex;gap:7px;justify-content:center;flex-wrap:wrap">'
      + '<button type="button" id="sortSelect0" aria-pressed="true" style="min-height:44px;min-width:64px">ביטוי 1</button>'
      + '<button type="button" id="sortSelect1" aria-pressed="false" style="min-height:44px;min-width:64px">ביטוי 2</button>'
      + '<button type="button" id="sortSelect2" aria-pressed="false" style="min-height:44px;min-width:64px">ביטוי 3</button></div>'
      + '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">'
      + '<button type="button" id="sortYes" aria-label="סווג את הביטוי הנבחר כהפרש ריבועים" style="min-height:44px">הפרש ריבועים</button>'
      + '<button type="button" id="sortNo" aria-label="סווג את הביטוי הנבחר כלא הפרש ריבועים" style="min-height:44px">לא התבנית</button></div>'
      + '<div data-pair-box hidden><b>כעת בחרו את זוג הגורמים של ההפרש</b>'
      + '<div data-pair-choices style="display:flex;gap:7px;justify-content:center;flex-wrap:wrap;margin-top:7px"></div></div></div>');
    ctx.register('sort-actions', extra);
    var pairBox = extra.querySelector('[data-pair-box]');
    var pairList = extra.querySelector('[data-pair-choices]');
    var selectButtons = [0, 1, 2].map(function (i) { return extra.querySelector('#sortSelect' + i); });
    factorChoices.forEach(function (choice, i) {
      var button = document.createElement('button');
      button.type = 'button';
      button.id = 'sortPair' + i;
      button.className = 'opt';
      button.style.minHeight = '44px';
      button.style.minWidth = '44px';
      button.textContent = choice.text;
      pairList.appendChild(button);
      factorButtons.push(button);
      button.addEventListener('click', function () {
        if (done || !allSorted()) return;
        if (choice.correct) {
          done = true;
          ctx.caption(m('x² − 25 = (x − 5)(x + 5)'));
          ctx.note('נכון. רק ' + m('x² − 25') + ' הוא הפרש של שני ריבועים, ושורש ' + m('25') + ' הוא ' + m('5') + '.', 'good');
          ctx.sfx('correct'); ctx.burst(14); ctx.solved();
        } else if (i === 1) {
          ctx.note('ריבוע של הפרש הוא תבנית אחרת: ' + m('(x − 5)² = x² − 10x + 25') + '. כאן אין איבר אמצעי.');
          ctx.sfx('error');
        } else {
          ctx.note('בדוק את השורש של ' + m('25') + ': הוא ' + m('5') + ', לא ' + m('25') + '.');
          ctx.sfx('error');
        }
      });
    });
    function laneName(lane) { return lane === 1 ? 'הפרש ריבועים' : lane === -1 ? 'לא התבנית' : 'טרם מוין'; }
    function allSorted() { return lanes.every(function (v) { return v !== 0; }); }
    function markSelected() {
      cards.forEach(function (card, i) {
        var rect = card.querySelector('rect');
        rect.setAttribute('stroke', i === selected ? PAL.warm : PAL.line);
        rect.setAttribute('stroke-width', i === selected ? '3' : '2');
        selectButtons[i].setAttribute('aria-pressed', String(i === selected));
      });
    }
    function refresh() {
      cards.forEach(function (card, i) {
        var x = lanes[i] === 1 ? 100 : lanes[i] === -1 ? 302 : 201;
        card.setAttribute('transform', 'translate(' + x + ' ' + (91 + i * 59) + ')');
        card.setAttribute('aria-label', 'ביטוי ' + (i + 1) + ': ' + expressions[i] + '; סיווג: ' + laneName(lanes[i])
          + '. חץ שמאלה: הפרש ריבועים, חץ ימינה: לא התבנית');
      });
      markSelected();
      pairBox.hidden = !allSorted();
      if (!allSorted()) ctx.note('בחר ביטוי, ואז סווג בכפתורים או בחצים. אפשר גם לגרור כל כרטיס אל אחת משתי העמודות.');
      else if (lanes[0] === 1 && lanes[1] === -1 && lanes[2] === -1) {
        ctx.note('המיון נכון. עכשיו בחר את שני הגורמים הצמודים של ' + m('x² − 25') + '.');
      } else if (lanes[1] === 1) {
        ctx.note('סכום ריבועים אינו הפרש ריבועים: ' + m('x² + 25') + ' כולל פלוס בין הריבועים.');
      } else if (lanes[2] === 1) {
        ctx.note('זה ריבוע של הפרש, לא הפרש של שני ריבועים: ' + m('(x − 5)²') + ' נפתח עם איבר אמצעי.');
      } else if (lanes[0] === -1) {
        ctx.note('דווקא ' + m('x² − 25') + ' הוא ההפרש: ' + m('25 = 5²') + '.');
      } else ctx.note('בדוק שוב: רק ' + m('x² − 25') + ' הוא הפרש של שני ריבועים.');
    }
    function commitLane(index, lane) {
      if (done) return;
      selected = index;
      lanes[index] = lane;
      ctx.sfx('click');
      refresh();
    }
    extra.querySelector('#sortYes').addEventListener('click', function () { commitLane(selected, 1); });
    extra.querySelector('#sortNo').addEventListener('click', function () { commitLane(selected, -1); });
    selectButtons.forEach(function (button, i) {
      button.addEventListener('click', function () { selected = i; ctx.sfx('click'); refresh(); });
    });
    cards.forEach(function (card, i) {
      card.addEventListener('focus', function () { selected = i; markSelected(); });
      card.addEventListener('click', function () { selected = i; markSelected(); });
      card.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowLeft') { event.preventDefault(); commitLane(i, 1); }
        else if (event.key === 'ArrowRight') { event.preventDefault(); commitLane(i, -1); }
        else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selected = i; }
      });
      var lastX = 201;
      ctx.drag(card, {
        start: function () { selected = i; lastX = lanes[i] === 1 ? 100 : lanes[i] === -1 ? 302 : 201; },
        move: function (x) { lastX = x; },
        end: function () { commitLane(i, lastX < 165 ? 1 : lastX > 237 ? -1 : 0); }
      });
    });
    refresh();
  }

  function rootsScene(ctx) {
    var signs = [0, 0];
    var complete = false;
    var slots = [];
    var labels = ['הגורם הראשון', 'הגורם השני'];
    ctx.draw(svgHebrew(201, 28, 'התאם את הריבועים המושלמים לגורמים', 16)
      + '<rect x="36" y="48" width="142" height="54" rx="12" fill="' + PAL.soft + '" stroke="' + PAL.line + '" stroke-width="2"/>'
      + '<rect x="224" y="48" width="142" height="54" rx="12" fill="' + SOFT + '" stroke="' + PAL.warm + '" stroke-width="2"/>'
      + svgMath(107, 82, '9a² = (3a)²', 19, PAL.main) + svgMath(295, 82, '16 = 4²', 19, PAL.main)
      + '<style>#sign0:focus-visible rect,#sign1:focus-visible rect{stroke:' + PAL.main + ';stroke-width:4}</style>'
      + svgMath(135, 139, '(3a', 22, PAL.ink)
      + '<g id="sign0" tabindex="0" role="button" aria-label="הסימן בגורם הראשון; חץ שמאלה למינוס, חץ ימינה לפלוס">'
      + '<rect x="164" y="100" width="72" height="60" rx="9" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/><text id="signText0" x="200" y="139" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="25" fill="' + PAL.main + '">?</text></g>'
      + svgMath(264, 139, '4)', 22, PAL.ink)
      + svgMath(135, 185, '(3a', 22, PAL.ink)
      + '<g id="sign1" tabindex="0" role="button" aria-label="הסימן בגורם השני; חץ שמאלה למינוס, חץ ימינה לפלוס">'
      + '<rect x="164" y="160" width="72" height="60" rx="9" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/><text id="signText1" x="200" y="199" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="25" fill="' + PAL.main + '">?</text></g>'
      + svgMath(264, 185, '4)', 22, PAL.ink)
      + svgHebrew(201, 240, 'בחרו מינוס ופלוס בגורמים צמודים', 15));
    slots = [ctx.el('sign0'), ctx.el('sign1')];
    var extra = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:9px">'
      + '<div><b>סוגר ראשון</b><div style="display:flex;justify-content:center;gap:7px;margin-top:5px">'
      + '<button type="button" id="sign0Minus" aria-label="בחר מינוס בגורם הראשון" style="min-height:44px;min-width:52px">−</button>'
      + '<button type="button" id="sign0Plus" aria-label="בחר פלוס בגורם הראשון" style="min-height:44px;min-width:52px">+</button></div></div>'
      + '<div><b>סוגר שני</b><div style="display:flex;justify-content:center;gap:7px;margin-top:5px">'
      + '<button type="button" id="sign1Minus" aria-label="בחר מינוס בגורם השני" style="min-height:44px;min-width:52px">−</button>'
      + '<button type="button" id="sign1Plus" aria-label="בחר פלוס בגורם השני" style="min-height:44px;min-width:52px">+</button></div></div></div>');
    ctx.register('root-signs', extra);
    function signText(value) { return value === -1 ? '−' : value === 1 ? '+' : '?'; }
    function render() {
      signs.forEach(function (sign, i) {
        ctx.el('signText' + i).textContent = signText(sign);
        slots[i].setAttribute('aria-label', labels[i] + ': ' + (sign ? signText(sign) : 'טרם נבחר') + '; חץ שמאלה למינוס, חץ ימינה לפלוס');
        extra.querySelector('#sign' + i + 'Minus').setAttribute('aria-pressed', String(sign === -1));
        extra.querySelector('#sign' + i + 'Plus').setAttribute('aria-pressed', String(sign === 1));
      });
      if (signs[0] === -1 && signs[1] === 1) {
        ctx.caption(m('(3a − 4)(3a + 4) = 9a² − 16'));
        ctx.note('נכון: הסוגריים צמודים, והסימנים מנוגדים. ' + m('9a² − 16 = (3a − 4)(3a + 4)') + '.', 'good');
        if (!complete) { complete = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
      } else if (signs[0] === 1 && signs[1] === -1) {
        ctx.caption(m('(3a + 4)(3a − 4) = 9a² − 16'));
        ctx.note('המכפלה שוות־ערך, אבל במשימה הסוגר הראשון צריך מינוס והשני פלוס. החלף ביניהם.');
      } else if (signs[0] === 1 && signs[1] === 1) {
        ctx.caption(m('(3a + 4)(3a + 4)'));
        ctx.note('שני סימני פלוס יוצרים איבר אמצעי. צריך גורמים צמודים עם סימנים מנוגדים.');
      } else if (signs[0] === -1 && signs[1] === -1) {
        ctx.caption(m('(3a − 4)(3a − 4)'));
        ctx.note('שני סימני מינוס אינם נותנים את ההפרש המבוקש. גורמים צמודים נבדלים בסימן.');
      } else ctx.note('השתמשו בשורשים ' + m('3a') + ' ו־' + m('4') + ', ובחרו סימן מנוגד בכל סוגר.');
    }
    function commitSign(index, sign) {
      signs[index] = sign;
      ctx.sfx('click');
      render();
    }
    signs.forEach(function (_, i) {
      extra.querySelector('#sign' + i + 'Minus').addEventListener('click', function () { commitSign(i, -1); });
      extra.querySelector('#sign' + i + 'Plus').addEventListener('click', function () { commitSign(i, 1); });
      slots[i].addEventListener('keydown', function (event) {
        if (event.key === 'ArrowLeft') { event.preventDefault(); commitSign(i, -1); }
        else if (event.key === 'ArrowRight') { event.preventDefault(); commitSign(i, 1); }
      });
    });
    render();
  }

  function errorScene(ctx) {
    var fixed = false;
    ctx.draw('<rect x="39" y="30" width="324" height="60" rx="14" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
      + svgHebrew(201, 53, 'תלמיד כתב:', 15) + svgMath(201, 77, 'm² − 64 = (m − 8)²', 23, BAD)
      + svgHebrew(201, 125, 'בחרו תיקון נכון ובדקו בכפל', 16));
    ctx.caption(m('m² − 64 = ?'));
    var options = [
      { id: 'fixConjugates', text: '(m − 8)(m + 8)', correct: true },
      { id: 'fixSquare', text: '(m − 8)²', correct: false },
      { id: 'fixWrongRoot', text: '(m − 64)(m + 1)', correct: false }
    ];
    options.forEach(function (option) {
      ctx.button(m(option.text), function () {
        if (fixed) return;
        if (option.correct) {
          fixed = true;
          ctx.caption(m('(m − 8)(m + 8) = m² + 8m − 8m − 64 = m² − 64'));
          ctx.note('האיברים האמצעיים מתבטלים: ' + m('8m − 8m = 0') + '. לכן המכפלה היא ' + m('m² − 64') + '.', 'good');
          ctx.sfx('correct'); ctx.burst(14); ctx.solved();
        } else if (option.id === 'fixSquare') {
          ctx.note('זו אותה טעות: ' + m('(m − 8)² = m² − 16m + 64') + ', לא ' + m('m² − 64') + '.');
          ctx.sfx('error');
        } else {
          ctx.note('השתמשת ב־' + m('64') + ' במקום בשורש שלו. ' + m('64 = 8²') + ', ולכן הגורמים צריכים להכיל ' + m('8') + '.');
          ctx.sfx('error');
        }
      }, { id: option.id, ghost: !option.correct });
    });
    ctx.note('הטעות: ריבוע של הפרש מוסיף איבר אמצעי. חפש שני גורמים צמודים.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'הפרש ריבועים', sub: 'מזהים שני ריבועים, מפרקים לגורמים ובודקים בכפל.',
      tip: 'שלום, אני אליהו. נגרע ריבוע קטן מתוך ריבוע גדול ונגלה תבנית מיוחדת.',
      emoji: '◩', eq: m('a² − b² = (a − b)(a + b)'),
      art: '<svg viewBox="0 0 360 150" width="100%" role="img" aria-label="ריבוע גדול שממנו נגרע ריבוע קטן">'
        + '<rect x="36" y="18" width="114" height="114" rx="8" fill="#4338ca" stroke="#312e81" stroke-width="3"/>'
        + '<text x="93" y="83" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="25" fill="#fff">a²</text>'
        + '<path d="M171 75 H211 M202 66 L211 75 L202 84" fill="none" stroke="#f59e0b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
        + '<rect x="235" y="18" width="114" height="114" rx="8" fill="#4338ca" stroke="#312e81" stroke-width="3"/>'
        + '<rect x="278" y="77" width="71" height="55" fill="#fff" stroke="#f59e0b" stroke-width="3" stroke-dasharray="5 4"/>'
        + '<text x="288" y="55" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="20" fill="#fff">a² − b²</text>'
        + '<text x="313" y="111" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="17" fill="#b45309">b²</text></svg>',
      note: 'כדי לפרק הפרש ריבועים, שני האיברים צריכים להיות ריבועים מושלמים. השורשים נכנסים לגורמים צמודים: אחד עם מינוס ואחד עם פלוס.',
      cue: 'בגרירה, בכפתורים או בחיצים — נתחיל למיין', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מיון הביטויים',
      sub: 'מיינו את שלושת הביטויים. בחרו כרטיס, ואז סווגו בגרירה, בכפתורים או בחיצים.',
      tip: 'חפש שני ריבועים עם סימן חיסור ביניהם. בחר כל כרטיס וסווג אותו.',
      cue: 'סווגו את כל הביטויים ואז בחרו זוג גורמים', cueDone: 'המיון והפירוק נכונים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 250], alt: 'שלושה כרטיסי ביטויים שאפשר למיין: איקס בריבוע פחות עשרים וחמש, איקס בריבוע ועוד עשרים וחמש, וריבוע של איקס פחות חמש',
      nudge: { target: 'sort-actions', text: 'בחר כרטיס, ואז השתמש בכפתור סיווג או בחץ שמאלה או ימינה. אפשר גם לגרור.' }, setup: sortScene
    },
    {
      mode: 'quiz', tA: 'פרקו את ההפרש', sub: m('y² − 36 = ?'),
      tip: 'מצא את השורש של ' + m('36') + ' ושמור על סימנים מנוגדים.', btn: 'המשך ←',
      win: 'נכון. השורש של 36 הוא 6, והגורמים צמודים.', wrongSay: 'בדוק את השורש של 36 ואת הסימנים בשני הגורמים.',
      opts: [
        { t: '(y − 6)(y + 6)', c: true, f: 'נכון: ' + m('36 = 6²') + ', ולכן ' + m('y² − 36 = (y − 6)(y + 6)') + '.' },
        { t: '(y − 6)²', f: 'זה ריבוע של הפרש. הפתיחה שלו כוללת איבר אמצעי: ' + m('−12y') + '.' },
        { t: '(y − 36)(y + 36)', f: 'לקחת את ' + m('36') + ' עצמו במקום את השורש. ' + m('36²') + ' אינו ' + m('36') + '.' },
        { t: '(y − 6)(y − 6)', f: 'שני מינוסים אינם גורמים צמודים; יופיע איבר אמצעי.' }
      ], hints: ['מצא מספר שריבועו ' + m('36') + '.', m('36 = 6²') + '; שני הסימנים בגורמים צריכים להיות מנוגדים.', 'בדוק בכפל: האיברים האמצעיים צריכים להתבטל.']
    },
    {
      mode: 'scene', tA: 'התאמת שורשים וסימנים',
      sub: 'פרקו את ' + m('9a² − 16') + ' בעזרת השורשים ' + m('3a') + ' ו־' + m('4') + '. בחרו סימנים בכפתורים או בחיצים.',
      tip: 'השורשים הם ' + m('3a') + ' ו־' + m('4') + '. הצב סימן מינוס בסוגר הראשון ופלוס בשני.',
      cue: 'הציבו מינוס ואז פלוס', cueDone: 'הגורמים הצמודים נכונים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 252], alt: 'שני ריבועים מושלמים: תשע איי בריבוע שווה שלוש איי בריבוע, ושש עשרה שווה ארבע בריבוע; שתי תיבות סימן בגורמים',
      nudge: { target: 'root-signs', text: 'בחר מינוס בסוגר הראשון ופלוס בסוגר השני; אפשר להשתמש בחצים כשהתיבה ממוקדת.' }, setup: rootsScene
    },
    {
      mode: 'quiz', tA: 'בדיקת כפל צמודים', sub: 'פתחו את ' + m('(t − 7)(t + 7)') + '.',
      tip: 'כפול כל איבר ובדוק מה קורה לשני האיברים האמצעיים.', btn: 'המשך ←',
      win: 'נכון. האיברים האמצעיים מתבטלים ונשאר הפרש ריבועים.', wrongSay: 'בדוק את המכפלה של הקבועים ואת ביטול האיברים האמצעיים.',
      opts: [
        { t: 't² − 49', c: true, f: m('t·t = t²') + ', והאיברים ' + m('7t') + ' ו־' + m('−7t') + ' מתבטלים. נשאר ' + m('t² − 49') + '.' },
        { t: 't² + 49', f: 'הקבועים מתכפלים ל־' + m('−49') + ', כי ' + m('(−7)·7 = −49') + '.' },
        { t: 't² − 14t + 49', f: 'זו פתיחה של ' + m('(t − 7)²') + '. כאן יש פלוס בגורם השני, ולכן איברי ' + m('t') + ' מתבטלים.' },
        { t: 't² + 14t − 49', f: 'הסימנים באיברים האמצעיים מנוגדים: ' + m('7t − 7t = 0') + ', לא ' + m('14t') + '.' }
      ], hints: ['פתח כל סוגר מול כל איבר בסוגר השני.', m('t·7 = 7t') + ', ואילו ' + m('(−7)·t = −7t') + '.', 'האיברים האמצעיים מתבטלים; מכפלת הקבועים היא ' + m('−49') + '.']
    },
    {
      mode: 'scene', tA: 'מתקנים טעות',
      sub: 'תלמיד כתב ' + m('m² − 64 = (m − 8)²') + '. בחרו תיקון והסבירו מה קורה בכפל.',
      tip: 'ריבוע של הפרש אינו הפרש ריבועים. חפש שני גורמים צמודים.',
      cue: 'בחרו את התיקון שמבטל את האיבר האמצעי', cueDone: 'תיקנתם ובדקתם בכפל. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 165], alt: 'תלמיד כתב שאיי אם בריבוע פחות שישים וארבע שווה לאיי אם פחות שמונה בריבוע; מתחת מוצגות אפשרויות תיקון',
      nudge: { target: 'scene', text: 'בחר את זוג הגורמים שבו מופיעים אותו שורש ומינוס עם פלוס.' }, setup: errorScene
    },
    {
      mode: 'quiz', tA: 'פרקו עם מקדם', sub: m('25p² − q² = ?'),
      tip: 'גם ' + m('25p²') + ' הוא ריבוע מושלם: ' + m('(5p)²') + '.', btn: 'המשך ←',
      win: 'נכון. השורשים הם 5p ו־q, עם סימנים מנוגדים.', wrongSay: 'בדוק את שני השורשים. שים לב: השורש של 25p² הוא 5p.',
      opts: [
        { t: '(5p − q)(5p + q)', c: true, f: m('25p² = (5p)²') + ' ו־' + m('q² = q²') + '; הגורמים הצמודים נותנים את ההפרש.' },
        { t: '(25p − q)(p + q)', f: 'המקדם הראשון אינו נכון: המכפלה מתחילה ב־' + m('25p²') + ' רק אם המקדמים בשני הגורמים מתאימים.' },
        { t: '(5p − q)²', f: 'זה ריבוע של הפרש, לא הפרש ריבועים. יופיע איבר אמצעי ' + m('−10pq') + '.' },
        { t: '(5p − q)(5p − q)', f: 'שני סימני מינוס יוצרים איבר אמצעי. בחר גורמים צמודים עם סימנים שונים.' }
      ], hints: ['כתוב את שני האיברים כריבועים.', m('25p² = (5p)²') + ' וגם ' + m('q² = q²') + '.', 'השאר ' + m('5p') + ' בשני הגורמים, ושים מינוס ופלוס.']
    },
    {
      mode: 'quiz', tA: 'איזה ביטוי אינו תבנית?', sub: 'בחרו את הביטוי שאינו הפרש ריבועים.',
      tip: 'חפש פלוס בין ריבועים או איבר שאינו ריבוע מושלם.', btn: 'לסיכום ←',
      win: 'נכון. סכום ריבועים אינו הפרש ריבועים.', wrongSay: 'הסימן בין הריבועים חשוב. בדוק אם יש פלוס או מינוס.',
      opts: [
        { t: 'n² − 1', f: 'שני האיברים ריבועים והסימן מינוס: ' + m('1 = 1²') + '.', },
        { t: '4r² − 9', f: 'זה הפרש ריבועים: ' + m('4r² = (2r)²') + ' וגם ' + m('9 = 3²') + '.' },
        { t: 'z² + 16', c: true, f: 'אמנם שני האיברים ריבועים, אבל זה סכום: ' + m('z² + 16') + ', לא הפרש.' },
        { t: '16 − k²', f: 'גם זה הפרש ריבועים: ' + m('16 = 4²') + ' ו־' + m('k² = k²') + '.' }
      ], hints: ['בדוק את סימן הפעולה שבין שני הריבועים.', 'סכום ריבועים מסומן בפלוס; הפרש ריבועים מסומן במינוס.', m('z² + 16') + ' הוא סכום ריבועים, לא הפרש.']
    },
    {
      mode: 'finish', tA: 'סיימת את הפרש הריבועים',
      sub: 'זיהית, פירקת ואימתת בכפל את הגורמים הצמודים.',
      tip: 'כל הכבוד. בדוק תמיד שהאיברים האמצעיים מתבטלים.', cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'הכלל שלקחת איתך:', formula: m('a² − b² = (a − b)(a + b)') + ' — הגורמים הצמודים נבדלים בסימן.'
    }
  ];

  window.NoamGame.boot({
    slug: 'square-diff', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'פירוק הפרש ריבועים', math: 'y² − 36' },
      { step: 4, name: 'אימות בכפל צמוד', math: '(t − 7)(t + 7)' },
      { step: 6, name: 'שורש של מקדם ריבועי', math: '25p² − q²' },
      { step: 7, name: 'הבחנה בין סכום להפרש', math: 'z² + 16' }
    ],
    bonus: {
      label: 'מכונת הפרש הריבועים', closeLabel: 'סגור את המכונה',
      hint: 'בנה גורמים צמודים לשני ריבועים מושלמים.',
      setup: function (box, ctx) {
        var roots = [1, 2, 3, 4, 5];
        var a = 3, b = 2, guessA = 1, guessB = 1;
        box.innerHTML = '<div class="bTitle">מכונת הפרש הריבועים</div>'
          + '<div class="bSub">בחרו את השורשים של המקדם ושל המספר, ואז בדקו. כל הערכים הם ריבועים מושלמים.</div>'
          + '<div class="bChip" data-question dir="ltr"></div>'
          + '<div class="stepper" dir="ltr"><div class="unit"><button type="button" data-a="-1" aria-label="הקטן את השורש של המקדם">−</button>'
          + '<b>שורש המקדם</b><span class="var math" data-guess-a>1</span><button type="button" data-a="1" aria-label="הגדל את השורש של המקדם">+</button></div>'
          + '<div class="unit"><button type="button" data-b="-1" aria-label="הקטן את השורש של המספר">−</button>'
          + '<b>שורש המספר</b><span class="var math" data-guess-b>1</span><button type="button" data-b="1" aria-label="הגדל את השורש של המספר">+</button></div></div>'
          + '<div class="bForms" data-forms dir="ltr"></div><div class="bOk" data-status role="status" aria-live="polite"></div>'
          + '<button type="button" class="bDice" data-check>בדקו את הבחירה</button>'
          + '<button type="button" class="bDice" data-roll>תרגיל אקראי חדש ↻</button>';
        var question = box.querySelector('[data-question]');
        var forms = box.querySelector('[data-forms]');
        var status = box.querySelector('[data-status]');
        function draw() {
          question.textContent = a * a + 'x² − ' + b * b;
          box.querySelector('[data-guess-a]').textContent = String(guessA);
          box.querySelector('[data-guess-b]').textContent = String(guessB);
          forms.innerHTML = '<div>הזוג הנכון: (' + a + 'x − ' + b + ')(' + a + 'x + ' + b + ')</div>'
            + '<div>(' + a + 'x − ' + b + ')(' + a + 'x + ' + b + ') = ' + (a * a) + 'x² − ' + (b * b) + '</div>';
        }
        box.querySelectorAll('[data-a]').forEach(function (button) {
          button.addEventListener('click', function () {
            guessA = Math.max(1, Math.min(5, guessA + Number(button.getAttribute('data-a'))));
            ctx.sfx('click'); draw(); status.textContent = '';
          });
        });
        box.querySelectorAll('[data-b]').forEach(function (button) {
          button.addEventListener('click', function () {
            guessB = Math.max(1, Math.min(5, guessB + Number(button.getAttribute('data-b'))));
            ctx.sfx('click'); draw(); status.textContent = '';
          });
        });
        box.querySelector('[data-check]').addEventListener('click', function () {
          var ok = guessA === a && guessB === b;
          status.textContent = ok ? 'בדיוק. שני השורשים נכונים והגורמים צמודים.' : 'בדקו: איזה מספר כפול עצמו נותן כל איבר? זוג הגורמים הנכון מוצג מעל.';
          status.style.color = ok ? GOOD : BAD;
          ctx.sfx(ok ? 'correct' : 'error');
        });
        box.querySelector('[data-roll]').addEventListener('click', function () {
          a = roots[Math.floor(Math.random() * roots.length)];
          b = roots[Math.floor(Math.random() * roots.length)];
          guessA = 1; guessB = 1; status.textContent = '';
          ctx.sfx('click'); draw();
        });
        draw();
      }
    }
  });
}());
