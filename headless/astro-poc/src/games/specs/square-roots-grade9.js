/** שורשים בכיתה ט׳ — אומדן, שורש ראשי ופישוט גורם ריבועי. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 268;
  var INK = PAL.ink, MAIN = PAL.main, DARK = PAL.dark, SOFT = PAL.soft, LINE = PAL.line;
  var GOOD = '#1d7a46', WARM = '#f59e0b', BAD = '#b91c1c';

  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
  function label(x, y, text, size, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 15) + '" font-weight="700" fill="' + (colour || INK) + '" text-anchor="middle">' + text + '</text>';
  }
  function gridSvg(x, y, cols, rows, cw, ch) {
    var out = '<rect x="' + x + '" y="' + y + '" width="' + (cols * cw) + '" height="' + (rows * ch) + '" rx="8" fill="' + SOFT + '" stroke="' + MAIN + '" stroke-width="3"/>', i;
    for (i = 1; i < cols; i++) out += '<line x1="' + (x + i * cw) + '" y1="' + y + '" x2="' + (x + i * cw) + '" y2="' + (y + rows * ch) + '" stroke="' + LINE + '" stroke-width="2"/>';
    for (i = 1; i < rows; i++) out += '<line x1="' + x + '" y1="' + (y + i * ch) + '" x2="' + (x + cols * cw) + '" y2="' + (y + i * ch) + '" stroke="' + LINE + '" stroke-width="2"/>';
    return out;
  }
  function numberLineScene(ctx) {
    var index = 2, solved = false, handle, readout, controls;
    var left = 50, right = 352, span = right - left;
    var targetX = left + span * (Math.sqrt(20) - 4); // √20 ≈ 4.47, between 4 and 5.
    function xFor(i) { return left + span * i / 10; }
    ctx.draw('<style>#rootHandle:focus-visible .handleDot{stroke:' + WARM + ';stroke-width:5}</style>'
      + '<rect x="47" y="111" width="305" height="54" rx="16" fill="' + SOFT + '" opacity=".68"/>'
      + '<line x1="' + left + '" y1="139" x2="' + right + '" y2="139" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>'
      + '<line x1="' + left + '" y1="126" x2="' + left + '" y2="153" stroke="' + INK + '" stroke-width="3"/>'
      + '<line x1="' + (left + span / 2) + '" y1="130" x2="' + (left + span / 2) + '" y2="149" stroke="' + LINE + '" stroke-width="2"/>'
      + '<line x1="' + right + '" y1="126" x2="' + right + '" y2="153" stroke="' + INK + '" stroke-width="3"/>'
      + '<line x1="' + targetX + '" y1="91" x2="' + targetX + '" y2="177" stroke="' + WARM + '" stroke-width="3" stroke-dasharray="5 5"/>'
      + label(left, 183, '4', 18) + label(left + span / 2, 183, '4.5', 15) + label(right, 183, '5', 18)
      + label(targetX, 78, '√20', 18, WARM)
      + '<g id="rootHandle" tabindex="0" role="slider" aria-label="סמן את השורש בין 4 ל־5; הזז בחיצי המקלדת או בגרירה"'
      + ' aria-valuemin="4" aria-valuemax="5" aria-valuenow="4.2" aria-valuetext="הערכה 4.2 בין 4 ל־5" style="cursor:grab">'
      + '<circle cx="0" cy="0" r="32" fill="transparent"/><circle class="handleDot" cx="0" cy="0" r="9" fill="' + MAIN + '" stroke="#fff" stroke-width="3"/></g>'
      + '<text x="201" y="224" direction="ltr" font-family="Heebo, sans-serif" font-size="13" fill="' + INK + '" text-anchor="middle">16 &lt; 20 &lt; 25</text>');
    controls = ctx.extra('<div class="sceneStrip" style="gap:8px;padding:9px 8px"><b>מיקום משוער על הישר</b>'
      + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
      + '<button type="button" data-root-step="-1" aria-label="הזז את הסמן עשירית שמאלה" style="min-width:44px;min-height:44px">←</button>'
      + '<bdi class="var math" data-root-value aria-live="polite" style="min-width:45px">4.2</bdi>'
      + '<button type="button" data-root-step="1" aria-label="הזז את הסמן עשירית ימינה" style="min-width:44px;min-height:44px">→</button>'
      + '</div></div><div style="font-size:12px">בגרירה, בכפתורים או בחיצים. סמנו איפה נמצא השורש בין הריבועים הסמוכים.</div></div>');
    readout = controls.querySelector('[data-root-value]');
    handle = ctx.el('rootHandle');
    ctx.register('rootHandle', handle);
    function render(acted) {
      var value = 4 + index / 10, x = xFor(index);
      handle.setAttribute('transform', 'translate(' + x + ' 139)');
      handle.setAttribute('aria-valuenow', value.toFixed(1));
      handle.setAttribute('aria-valuetext', 'הערכה ' + value.toFixed(1) + ' בין 4 ל־5');
      readout.textContent = value.toFixed(1);
      if (index === 5) {
        ctx.caption(m('4 < √20 < 5') + ' · ' + m('4.5') + ' הוא אומדן לעשירית');
        ctx.note('נכון: ' + m('4² = 16 < 20 < 25 = 5²') + ', לכן ' + m('√20') + ' בין 4 ל־5. לעשירית: ' + m('4.45² = 19.8025 < 20 < 20.7025 = 4.55²') + ', כלומר ' + m('√20 ≈ 4.5') + '.', 'good');
        if (acted && !solved) {
          solved = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved();
          ctx.say('יפה! הריבועים 16 ו־25 תוחמים את 20, ולכן השורש בין 4 ל־5.', { mood: 'happy', attn: true });
        }
      } else {
        ctx.caption(m('16 < 20 < 25'));
        ctx.note(index < 5 ? 'הסמן עדיין קרוב מדי ל־4. ' + m('20') + ' גדול מ־' + m('16') + ', לכן השורש גדול מ־4. לעשירית, ' + m('4.45² = 19.8025 < 20') + ', לכן אפשר להתקדם עד 4.5.'
          : 'הסמן עבר את האומדן. ' + m('4.55² = 20.7025 > 20') + ', לכן השורש קטן מ־4.55; חזרו אחורה ל־4.5.');
      }
    }
    function commit(next, acted) {
      if (solved) return;
      index = clamp(Math.round(next), 0, 10);
      render(acted);
      ctx.sfx(index === 5 ? 'correct' : 'tick');
    }
    controls.querySelectorAll('[data-root-step]').forEach(function (buttonNode) {
      buttonNode.addEventListener('click', function () { commit(index + Number(buttonNode.getAttribute('data-root-step')), true); });
    });
    handle.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (!delta) return;
      event.preventDefault(); commit(index + delta, true);
    });
    ctx.drag(handle, {
      move: function (x) { if (!solved) commit((x - left) / span * 10, false); },
      end: function () { if (index === 5) commit(index, true); }
    });
    render(false);
  }

  function factorScene(ctx) {
    var answered = false;
    ctx.draw(gridSvg(111, 38, 3, 4, 60, 40) + label(201, 28, '12 = 4 · 3', 17, MAIN)
      + label(201, 225, '4 × 3 = 12', 14, INK));
    var options = ctx.extra('<div class="sceneStrip" style="gap:8px;padding:9px"><b>איזה פישוט תקין?</b>'
      + '<div style="display:grid;grid-template-columns:1fr;gap:7px">'
      + '<button type="button" data-factor="split" style="min-height:46px">' + '√12 = √9 + √3' + '</button>'
      + '<button type="button" data-factor="right" style="min-height:46px">' + '√12 = √(4 · 3) = 2√3' + '</button>'
      + '<button type="button" data-factor="sum" style="min-height:46px">' + '√12 = 3 + √3' + '</button>'
      + '</div><div style="font-size:12px">בחרו בכפתורים או עברו ביניהם במקלדת. אין לפצל שורש של סכום.</div></div>');
    options.querySelectorAll('[data-factor]').forEach(function (buttonNode) {
      buttonNode.addEventListener('click', function () {
        if (answered) return;
        var choice = buttonNode.getAttribute('data-factor');
        if (choice === 'right') {
          answered = true;
          ctx.note('נכון: ' + m('12 = 4 · 3') + ', ולכן ' + m('√12 = √4 · √3 = 2√3') + '. הוצאנו מהשורש גורם ריבועי.', 'good');
          ctx.caption(m('√12 = √(4 · 3) = 2√3'));
          ctx.sfx('correct'); ctx.burst(14); ctx.solved();
          ctx.say('מצוין. מפרקים למכפלה שיש בה גורם ריבועי שלם.', { mood: 'happy' });
        } else {
          ctx.sfx('error');
          if (choice === 'split') ctx.note('שורש של סכום אינו שווה לסכום השורשים: ' + m('√(9 + 3) = √12 ≈ 3.46') + ', אבל ' + m('√9 + √3 ≈ 4.73') + '. כאן צריך פירוק למכפלה.');
          else ctx.note('המספר 3 הוא שורש של 9, לא של 4. מצאו בתוך 12 גורם ריבועי: ' + m('4 · 3') + '.');
        }
      });
    });
    ctx.note('ב־12 יש גורם ריבועי שלם. בחרו פירוק למכפלה, לא סכום של שורשים.');
  }

  function principalRootScene(ctx) {
    var answered = false;
    ctx.draw(gridSvg(111, 35, 6, 6, 30, 30) + label(201, 24, '36', 17, MAIN)
      + label(201, 240, '6 × 6 = 36', 14, INK));
    ctx.caption(m('6 · 6 = 36'));
    var plus = ctx.button('√36 = 6 — השורש הראשי', function () {
      if (answered) return;
      answered = true;
      ctx.note('נכון. הסימון ' + m('√36') + ' מציין את השורש הראשי, שאינו שלילי: ' + m('√36 = 6') + '. למשוואה ' + m('x² = 36') + ' יש גם פתרון ' + m('−6') + ', אבל הוא אינו ערך ' + m('√36') + '.', 'good');
      ctx.caption(m('√36 = 6'));
      ctx.sfx('correct'); ctx.burst(14); ctx.solved();
    }, { id: 'rootPositive', target: 'rootPositive' });
    var minus = ctx.button('√36 = −6', function () {
      if (answered) return;
      ctx.sfx('error');
      ctx.note('−6 אכן מקיים ' + m('x² = 36') + ', אך שורש ריבועי ראשי מוגדר כאי־שלילי. לכן ' + m('√36 = 6') + '.');
    }, { ghost: true, id: 'rootNegative', target: 'rootNegative' });
    [plus, minus].forEach(function (buttonNode) { buttonNode.style.minWidth = '190px'; buttonNode.style.minHeight = '48px'; });
    ctx.note('שטח הריבוע הוא 36. בחרו מהו השורש הריבועי הראשי, והבחינו בין סימון שורש לפתרונות משוואה.');
  }

  function bonusMachine(box, ctx) {
    var number = 16, target = 4, guess = 0, exact = true, previous = null;
    box.innerHTML = '<div class="bTitle">מכונת השורשים</div>'
      + '<div class="bSub">מצאו שורש שלם או בין אילו שני מספרים עוקבים נמצא השורש. המספרים תמיד בין 4 ל־100.</div>'
      + '<div class="bChip" data-number dir="ltr"></div>'
      + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr"><b class="math">הערך</b>'
      + '<button type="button" data-guess-step="-1" aria-label="הקטן את התשובה" style="min-width:44px;min-height:44px">−</button>'
      + '<bdi class="var math" data-guess aria-live="polite" style="min-width:38px">0</bdi>'
      + '<button type="button" data-guess-step="1" aria-label="הגדל את התשובה" style="min-width:44px;min-height:44px">+</button></div></div>'
      + '<div class="bForms" data-forms dir="ltr" hidden></div><div class="bOk" data-ok role="status" aria-live="polite" hidden></div>'
      + '<button type="button" class="bDice" data-check>בדיקת תשובה</button>'
      + '<button type="button" class="bDice" data-roll>הגרלת תרגיל חדש</button>';
    var numberNode = box.querySelector('[data-number]');
    var guessNode = box.querySelector('[data-guess]');
    var formsNode = box.querySelector('[data-forms]');
    var okNode = box.querySelector('[data-ok]');
    function makeQuestion() {
      exact = Math.random() < 0.45;
      if (exact) {
        var k = 2 + Math.floor(Math.random() * 9);
        number = k * k; target = k;
      } else {
        var base = 2 + Math.floor(Math.random() * 8);
        var offset = 1 + Math.floor(Math.random() * (2 * base));
        number = base * base + offset; target = base;
      }
      if (number === previous) makeQuestion();
      previous = number;
      guess = 0;
    }
    function refresh() {
      numberNode.textContent = '√' + number;
      guessNode.textContent = String(guess);
      formsNode.hidden = true; okNode.hidden = true;
      okNode.textContent = '';
    }
    box.querySelectorAll('[data-guess-step]').forEach(function (buttonNode) {
      buttonNode.addEventListener('click', function () {
        guess = clamp(guess + Number(buttonNode.getAttribute('data-guess-step')), 0, 12);
        ctx.sfx('click'); refresh();
      });
    });
    box.querySelector('[data-check]').addEventListener('click', function () {
      var correct = guess === target;
      okNode.hidden = false;
      if (correct) {
        okNode.textContent = exact ? 'נכון — זהו שורש שלם.' : 'נכון — מצאתם את המספר השלם שמתחת לשורש.';
        formsNode.innerHTML = exact
          ? '<div>√' + number + ' = ' + target + ' כי ' + target + ' · ' + target + ' = ' + number + '</div>'
          : '<div>' + target + '² = ' + (target * target) + ' &lt; ' + number + ' &lt; ' + ((target + 1) * (target + 1)) + ' = ' + (target + 1) + '²</div>'
            + '<div>' + target + ' &lt; √' + number + ' &lt; ' + (target + 1) + '</div>';
        formsNode.hidden = false; okNode.style.color = GOOD; ctx.sfx('correct');
      } else {
        okNode.textContent = exact ? 'בדקו איזה מספר שלם כפול עצמו נותן את המספר.' : 'השוו לריבועים העוקבים; המספר צריך להיות בין השורשים שלהם.';
        okNode.style.color = BAD; ctx.sfx('error');
      }
    });
    box.querySelector('[data-roll]').addEventListener('click', function () {
      makeQuestion(); ctx.sfx('click'); refresh();
    });
    makeQuestion(); refresh();
  }

  var steps = [
    {
      mode: 'intro', tA: 'שורשים ריבועיים', sub: 'מהקשר בין שטח של ריבוע לאורך הצלע שלו — אל אומדן, פישוט ומשמעות השורש הראשי.',
      tip: 'שלום, אני אליהו. אם שטח ריבוע ידוע, איזה אורך צלע מתאים לו? נבדוק גם איך מעריכים שורש שאינו שלם.',
      emoji: '◻️', eq: m('√A = s'),
      note: 'נשתמש בריבועים שלמים סמוכים, נוציא גורם ריבועי ממכפלה, ונזכור ששורש ריבועי ראשי הוא אי־שלילי.',
      cue: 'מתחילים באומדן בין שני ריבועים', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'אומדים את √20', sub: 'מקמו את השורש בין 4 ל־5, לעשירית הקרובה. בגרירה, בכפתורים או בחיצים.',
      tip: 'השוו את 20 לריבועים 16 ו־25. אחר כך מקמו את √20 על הישר, לעשירית הקרובה (4.5); אפשר בגרירה, בכפתורים או בחיצי המקלדת.',
      aspect: [W, H], alt: 'ישר מספרים מ־4 עד 5, עם סמן נגיש להזזה, סימון משוער של √20 והקשר 16 קטן מ־20 קטן מ־25',
      cue: 'מקמו את √20 בין 4 ל־5', cueDone: 'האומדן נמצא בין הריבועים הסמוכים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'rootHandle', text: 'הזיזו את הסמן אל 4.5 (אומדן לעשירית) בגרירה, בכפתורים או בחיצים.' },
      setup: numberLineScene
    },
    {
      mode: 'quiz', tA: 'שורש שלם', sub: 'מהו השורש הריבועי הראשי של ' + m('49') + '?',
      tip: 'חפשו את המספר החיובי שכאשר מעלים אותו בריבוע מתקבל 49.',
      btn: 'המשך ←', win: 'נכון: שבע כפול שבע הם 49, ולכן השורש הראשי הוא 7.',
      wrongSay: 'בדקו איזה מספר כפול עצמו שווה ל־49; השורש הראשי אינו שלילי.',
      opts: [
        { t: m('−7'), f: '−7 הוא פתרון נוסף של המשוואה ' + m('x² = 49') + ', אך השורש הראשי אינו שלילי.' },
        { t: m('49'), f: '49 הוא המספר שבתוך השורש, לא השורש שלו.' },
        { t: m('7'), c: true, f: 'נכון: ' + m('7² = 49') + ', והשורש הראשי הוא אי־שלילי.' },
        { t: m('6'), f: 'בדקו: ' + m('6² = 36') + ', לא 49.' }
      ],
      hints: ['איזה מספר שלם כפול עצמו נותן 49?', 'השוו את הריבועים של 6 ושל 7; בחרו בשורש שאינו שלילי.']
    },
    {
      mode: 'scene', tA: 'מוציאים גורם ריבועי', sub: 'בחרו פירוק נכון בכפתורים או במקלדת; את √12 אפשר לכתוב כמכפלה.',
      tip: 'כדי לפשט שורש, חפשו מתחתיו מכפלה שבה גורם אחד הוא ריבוע שלם. אל תפצלו שורש של סכום.',
      aspect: [W, H], alt: 'מלבן בן שתים עשרה יחידות שמייצג מכפלה של ארבע ושלוש; נבחר פישוט נכון מתוך שלושה כפתורים',
      cue: 'מצאו גורם ריבועי בתוך 12', cueDone: 'נכון: הוצאנו את השורש של 4 מתוך המכפלה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'scene', text: 'בחרו בפירוק למכפלה עם הגורם הריבועי 4; לא ניתן לפצל שורש של סכום.' },
      setup: factorScene
    },
    {
      mode: 'quiz', tA: 'בין אילו שלמים נמצא √30?', sub: 'היעזרו בריבועים שלמים סמוכים.',
      tip: 'השוו 30 ל־25 ול־36. איזה זוג ריבועים תוחם אותו?',
      btn: 'המשך ←', win: 'בדיוק: ' + m('25 < 30 < 36') + ', לכן ' + m('5 < √30 < 6') + '.',
      wrongSay: 'רבעו את המספרים העוקבים שבחרתם ובדקו אם הריבועים תוחמים את 30.',
      opts: [
        { t: m('4 < √30 < 5'), f: 'הריבועים הם 16 ו־25; גם ' + m('30 > 25') + ', לכן השורש גדול מ־5.' },
        { t: m('5 < √30 < 6'), c: true, f: 'נכון: ' + m('5² = 25 < 30 < 36 = 6²') + '.', },
        { t: m('6 < √30 < 7'), f: '6 בריבוע הוא 36, שכבר גדול מ־30; לכן השורש קטן מ־6.' },
        { t: m('7 < √30 < 8'), f: '7 בריבוע הוא 49, גדול מ־30; הריבועים הסמוכים נמוכים יותר.' }
      ],
      hints: ['איזה שני ריבועים שלמים נמצאים משני צדי 30?', 'ריבועי 5 ו־6 הם 25 ו־36.']
    },
    {
      mode: 'scene', tA: 'השורש הראשי של 36', sub: 'התאימו את שטח הריבוע לצלע ובחרו תשובה בכפתורים; אפשר לנווט ביניהם במקלדת.',
      tip: 'למשוואה ' + m('x² = 36') + ' יש שני פתרונות. הסימון ' + m('√36') + ' מציין דווקא את השורש הראשי, שאינו שלילי.',
      aspect: [W, H], alt: 'ריבוע מחולק ל־36 יחידות ושטחו 36; צריך לבחור אם השורש הראשי הוא 6 או מינוס 6',
      cue: 'בחרו את השורש הריבועי הראשי', cueDone: 'נכון: השורש הראשי הוא 6, לא מינוס 6. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'rootPositive', text: 'המשוואה x² = 36 כוללת שני סימנים, אך √36 מסמן רק את השורש הראשי הלא־שלילי.' },
      setup: principalRootScene
    },
    {
      mode: 'quiz', tA: 'פישוט שורש של מכפלה', sub: 'פשטו את ' + m('√50') + ' בעזרת הגורם הריבועי 25.',
      tip: 'כתבו ' + m('50 = 25 · 2') + '. השורש של 25 הוא מספר שלם.',
      btn: 'המשך ←', win: 'מצוין: ' + m('√50 = √25 · √2 = 5√2') + '.',
      wrongSay: 'ב־50 מסתתר הגורם הריבועי 25. חשבו את השורש שלו והשאירו את 2 בתוך השורש.',
      opts: [
        { t: m('25√2'), f: '25 הוא הגורם שמתחת לשורש, אבל צריך להוציא את השורש שלו: ' + m('√25 = 5') + '.' },
        { t: m('5 + √2'), f: 'פישוט גורם ריבועי נותן מכפלה, לא סכום: ' + m('√(25 · 2) = 5√2') + '.' },
        { t: m('5√2'), c: true, f: 'נכון: ' + m('√50 = √(25 · 2) = 5√2') + '.' },
        { t: m('√25 + √2'), f: 'אין לפצל שורש של סכום; כאן הפירוק הוא למכפלה ' + m('25 · 2') + '.' }
      ],
      hints: ['פרקו את 50 למכפלה שבה אחד הגורמים הוא ריבוע שלם.', 'הוציאו את ' + m('√25 = 5') + '; הגורם 2 נשאר בתוך השורש.']
    },
    {
      mode: 'quiz', tA: 'שורש של סכום?', sub: 'איזו קביעה נכונה לגבי ' + m('√(4 + 5)') + '?',
      tip: 'קודם מחברים בתוך השורש. אל תחליפו שורש של סכום בסכום השורשים.',
      btn: 'לסיכום ←', win: 'נכון: כאן מחברים תחילה, ' + m('√(4 + 5) = √9 = 3') + '. אין כלל שמפצל שורש של סכום.',
      wrongSay: 'השורש אינו מתפצל על חיבור. חשבו תחילה את מה שבתוך השורש.',
      opts: [
        { t: m('√(4 + 5) = √4 + √5'), f: 'שורש של סכום אינו שווה בדרך כלל לסכום השורשים. כאן מחשבים ' + m('√9 = 3') + '.' },
        { t: m('√(4 + 5) = 9'), f: '4 ועוד 5 הם 9, אבל עדיין צריך להוציא שורש: ' + m('√9 = 3') + '.' },
        { t: m('√(4 + 5) = 2 + 3'), f: '2 ועוד 3 הם 5, אך תחילה ' + m('4 + 5 = 9') + ' ואז ' + m('√9 = 3') + '.' },
        { t: m('√(4 + 5) = 3'), c: true, f: 'נכון: ' + m('4 + 5 = 9') + ' ואז ' + m('√9 = 3') + '. המספרים במקרה נותנים שורש שלם; אין לפצל את הסכום.' }
      ],
      hints: ['חשבו תחילה את הסכום שבתוך השורש.', 'אחרי שמקבלים 9, מהו השורש הראשי של 9?']
    },
    {
      mode: 'finish', tA: 'יודעים לעבוד עם שורשים', sub: 'אומדן בין ריבועים, שורשים שלמים, גורם ריבועי והשורש הראשי.',
      tip: 'כל הכבוד. שורש ראשי אינו שלילי, ופירוק לגורמים אינו מתיר לפצל שורש של סכום.',
      cue: 'אפשר לתרגל עוד או לשחק שוב', btn: 'שחקו שוב ↻',
      finalLead: 'שורש של מכפלה אפשר לפשט; אין פיצול שורש של סכום, כמו בדוגמה הנגדית. ' + m('x² = a') + ' נותנת שני פתרונות כש־a חיובי, אחד כש־a = 0 ואף פתרון כש־a שלילי. לדוגמה ' + m('√((−3)²) = √9 = 3 = |−3|') + ':',
      formula: m('√(x²) = |x|') + ' · ' + m('√(9 + 16) = 5') + ' · ' + m('√9 + √16 = 7'),
    }
  ];

  window.NoamGame.boot({
    slug: 'square-roots-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'זיהוי שורש שלם', math: '√49 = 7' },
      { step: 4, name: 'אומדן בין ריבועים', math: '5² < 30 < 6²' },
      { step: 6, name: 'פירוק גורם ריבועי', math: '√50 = 5√2' },
      { step: 7, name: 'שורש של סכום', math: '√(4 + 5) = 3' }
    ],
    bonus: {
      label: 'תרגול שורשים', closeLabel: 'סגירת התרגול',
      hint: 'מצאו שורש שלם או תחמו שורש בין שני שלמים עוקבים.', setup: bonusMachine
    }
  });
}());
