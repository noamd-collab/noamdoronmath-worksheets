/** התיכון ליתר: אמצע היתר שווה־מרחק משלושת קודקודי המשולש הישר־זווית. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 330;
  var A = { x: 80, y: 250 }, B = { x: 80, y: 70 }, C = { x: 320, y: 250 };
  var INK = PAL.ink, MAIN = PAL.main, DARK = PAL.dark, SOFT = PAL.soft, LINE = PAL.line;
  var GOOD = '#1d7a46', WARM = '#f59e0b', WARM_SOFT = '#fdf0d8', BAD = '#b91c1c';

  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
  function numberText(value) { return value < 0 ? '−' + Math.abs(value) : String(value); }
  function pointAt(value) {
    var ratio = value / 10;
    return { x: B.x + (C.x - B.x) * ratio, y: B.y + (C.y - B.y) * ratio };
  }
  function tickMark(x, y, dx, dy, colour) {
    return '<line x1="' + (x - dx) + '" y1="' + (y - dy) + '" x2="' + (x + dx) + '" y2="' + (y + dy)
      + '" stroke="' + colour + '" stroke-width="3" stroke-linecap="round"/>';
  }
  function label(x, y, text, colour, size) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 16) + '" fill="' + (colour || INK) + '" text-anchor="middle">' + text + '</text>';
  }
  function triangleBase(hypotenuse) {
    var M = pointAt(5), medianM = { x: (A.x + M.x) / 2, y: (A.y + M.y) / 2 };
    return '<style>#medianHandle:focus-visible{outline:none}#medianHandle:focus-visible .handleDot{stroke:' + WARM + ';stroke-width:6}</style>'
      + '<path d="M' + A.x + ' ' + A.y + ' L' + B.x + ' ' + B.y + ' L' + C.x + ' ' + C.y + ' Z" fill="' + SOFT
      + '" fill-opacity=".56" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<path d="M' + (A.x + 18) + ' ' + A.y + ' L' + (A.x + 18) + ' ' + (A.y - 18) + ' L' + A.x + ' ' + (A.y - 18)
      + '" fill="none" stroke="' + INK + '" stroke-width="2.2"/>'
      + '<line id="leftHalf" x1="' + B.x + '" y1="' + B.y + '" x2="' + M.x + '" y2="' + M.y + '" stroke="' + LINE + '" stroke-width="4" stroke-linecap="round"/>'
      + '<line id="rightHalf" x1="' + M.x + '" y1="' + M.y + '" x2="' + C.x + '" y2="' + C.y + '" stroke="' + LINE + '" stroke-width="4" stroke-linecap="round"/>'
      + '<line id="medianLine" x1="' + A.x + '" y1="' + A.y + '" x2="' + M.x + '" y2="' + M.y + '" stroke="' + MAIN + '" stroke-width="4" stroke-linecap="round" stroke-dasharray="8 6"/>'
      + '<circle cx="' + A.x + '" cy="' + A.y + '" r="5" fill="' + INK + '"/><circle cx="' + B.x + '" cy="' + B.y + '" r="5" fill="' + INK + '"/><circle cx="' + C.x + '" cy="' + C.y + '" r="5" fill="' + INK + '"/>'
      + label(A.x - 18, A.y + 22, 'A') + label(B.x - 18, B.y - 8, 'B') + label(C.x + 18, C.y + 21, 'C')
      + label((B.x + C.x) / 2 + 19, (B.y + C.y) / 2 - 22, 'BC = ' + hypotenuse, INK, 15)
      + '<circle id="midpointDot" cx="' + M.x + '" cy="' + M.y + '" r="7" fill="' + MAIN + '" stroke="#fff" stroke-width="2.5"/>'
      + '<text id="midpointLabel" x="' + (M.x + 14) + '" y="' + (M.y - 10) + '" direction="ltr" font-family="Secular One, sans-serif" font-size="16" fill="' + MAIN + '">M</text>'
      + '<g id="equalMarks" display="none" stroke="' + GOOD + '" fill="' + GOOD + '">'
      + tickMark((B.x + M.x) / 2, (B.y + M.y) / 2, 7, -9, GOOD) + tickMark((M.x + C.x) / 2, (M.y + C.y) / 2, 7, -9, GOOD)
      + tickMark(medianM.x, medianM.y, 9, 7, GOOD)
      + label(122, 119, 'BM = ' + (hypotenuse / 2), GOOD, 13) + label(276, 230, 'CM = ' + (hypotenuse / 2), GOOD, 13)
      + label(132, 189, 'AM = ' + (hypotenuse / 2), GOOD, 13) + '</g>';
  }

  function movableMedianScene(ctx, options) {
    var position = options.start, centered = false, proofDone = !options.proof, solved = false;
    var sliderHandle, controls, livePosition;
    var proofMarkup = options.proof ? '<div class="sceneStrip" data-proof-box style="gap:8px;padding:10px 8px">'
      + '<b>איזה נימוק מצדיק את שלושת האורכים?</b>'
      + '<button type="button" data-proof="correct" style="min-height:44px">M אמצע BC, ובמשולש ישר־זווית התיכון ליתר הוא חצי היתר: ' + m('AM = 9') + '.</button>'
      + '<button type="button" data-proof="height" style="min-height:44px">AM הוא גובה, ולכן הוא תמיד חצי מהיתר.</button>'
      + '<button type="button" data-proof="any" style="min-height:44px">כל תיכון בכל משולש שווה למחצית הצלע שאליה הוא מגיע.</button></div>' : '';
    function render() {
      var M = pointAt(position), isMiddle = position === 5, median = ctx.el('medianLine');
      ctx.el('leftHalf').setAttribute('x2', M.x); ctx.el('leftHalf').setAttribute('y2', M.y);
      ctx.el('rightHalf').setAttribute('x1', M.x); ctx.el('rightHalf').setAttribute('y1', M.y);
      median.setAttribute('x2', M.x); median.setAttribute('y2', M.y);
      median.setAttribute('stroke', isMiddle ? GOOD : MAIN);
      median.setAttribute('stroke-dasharray', isMiddle ? '' : '8 6');
      ctx.el('midpointDot').setAttribute('cx', M.x); ctx.el('midpointDot').setAttribute('cy', M.y);
      ctx.el('midpointDot').setAttribute('fill', isMiddle ? GOOD : MAIN);
      ctx.el('midpointLabel').setAttribute('x', M.x + 14); ctx.el('midpointLabel').setAttribute('y', M.y - 10);
      ctx.el('midpointLabel').setAttribute('fill', isMiddle ? GOOD : MAIN);
      ctx.el('equalMarks').setAttribute('display', isMiddle ? 'inline' : 'none');
      sliderHandle.setAttribute('transform', 'translate(' + M.x + ' ' + M.y + ')');
      sliderHandle.setAttribute('aria-valuenow', String(position));
      sliderHandle.setAttribute('aria-valuetext', 'מיקום ' + position + ' מתוך 10; חץ ימינה או למטה מקרב אל C');
      livePosition.textContent = String(position);
      controls.querySelectorAll('[data-proof]').forEach(function (buttonNode) { buttonNode.disabled = !isMiddle; });
      if (isMiddle) {
        ctx.caption(m('BM = CM = ' + (options.hypotenuse / 2) + ' · AM = ' + (options.hypotenuse / 2)));
        if (options.proof) ctx.note('מצוין: M באמצע היתר, ולכן ' + m('BM = CM = 9') + '. בחר עכשיו את הנימוק שמסביר גם למה ' + m('AM = 9') + '.', 'good');
        else ctx.note('מצאת את אמצע היתר ' + m('BC = 10') + '. התיכון ' + m('AM') + ' שווה למחצית היתר: ' + m('AM = 5') + '.', 'good');
      } else {
        ctx.caption('הזז את M לאורך היתר עד ששני החלקים יהיו שווים');
        if (position < 5) ctx.note('M קרובה מדי ל־B. הזז אותה לאורך היתר לכיוון C; חפש שני חלקים שווים.');
        else ctx.note('M עברה את האמצע ומתקרבת מדי ל־C. הזז אותה בחזרה לכיוון B.');
      }
    }
    function setPosition(value, acted) {
      if (solved) return;
      position = clamp(Math.round(value), 0, 10);
      centered = position === 5;
      render();
      if (centered && acted && !options.proof && !solved) {
        solved = true; ctx.sfx('correct'); ctx.burst(15); ctx.solved();
        ctx.say('בדיוק באמצע. במשולש ישר־זווית, התיכון ליתר שווה למחצית היתר.', { mood: 'happy', attn: true });
      } else if (centered && acted && proofDone && !solved) {
        solved = true; ctx.sfx('correct'); ctx.burst(15); ctx.solved();
      }
    }
    controls = ctx.extra('<div class="sceneStrip" style="gap:8px;padding:10px 8px">'
      + '<b>מיקום M על BC</b><div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
      + '<button type="button" data-shift="-1" aria-label="הזז את M צעד אחד לכיוון B" style="min-width:44px;min-height:44px">←</button>'
      + '<bdi class="var math" data-position aria-live="polite" style="min-width:36px">' + position + '</bdi>'
      + '<button type="button" data-shift="1" aria-label="הזז את M צעד אחד לכיוון C" style="min-width:44px;min-height:44px">→</button>'
      + '</div></div><div style="font-size:12px;color:' + INK + '">בגרירה, בכפתורים או בחיצים. בחר את הנקודה והזז אותה לאורך היתר.</div></div>'
      + proofMarkup);
    livePosition = controls.querySelector('[data-position]');
    ctx.register('medianControls', controls);
    controls.querySelectorAll('[data-shift]').forEach(function (buttonNode) {
      buttonNode.addEventListener('click', function () { setPosition(position + Number(buttonNode.getAttribute('data-shift')), true); });
    });
    controls.querySelectorAll('[data-proof]').forEach(function (buttonNode) {
      buttonNode.addEventListener('click', function () {
        if (position !== 5 || solved) return;
        var answer = buttonNode.getAttribute('data-proof');
        if (answer === 'correct') {
          proofDone = true;
          ctx.note('נימוק מלא: M אמצע BC, לכן ' + m('BM = CM = 9') + '; במשולש ישר־זווית התיכון ליתר שווה למחציתו, ולכן ' + m('AM = 9') + '.', 'good');
          if (centered && !solved) { solved = true; ctx.sfx('correct'); ctx.burst(15); ctx.solved(); }
        } else if (answer === 'height') {
          ctx.sfx('error'); ctx.note('AM הוא תיכון אל אמצע היתר, לא גובה. השוויון נובע ממשפט התיכון ליתר במשולש ישר־זווית.');
        } else {
          ctx.sfx('error'); ctx.note('לא כל תיכון שווה למחצית הצלע. צריך גם משולש ישר־זווית, ו־M חייבת להיות אמצע היתר.');
        }
      });
    });
    ctx.draw(triangleBase(options.hypotenuse)
      + '<g id="medianHandle" tabindex="0" role="slider" aria-label="נקודת האמצע M על היתר BC; הזז בעזרת החיצים"'
      + ' aria-valuemin="0" aria-valuemax="10" aria-valuenow="' + position + '" aria-valuetext="מיקום ' + position
      + ' מתוך 10; חץ ימינה או למטה מקרב אל C" style="cursor:grab" transform="translate(' + pointAt(position).x + ' ' + pointAt(position).y + ')">'
      + '<circle cx="0" cy="0" r="40" fill="transparent"/><circle class="handleDot" cx="0" cy="0" r="10" fill="' + MAIN + '" stroke="#fff" stroke-width="3"/></g>');
    sliderHandle = ctx.el('medianHandle');
    sliderHandle.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (!delta) return;
      event.preventDefault(); setPosition(position + delta, true);
    });
    ctx.drag(sliderHandle, {
      move: function (x, y) {
        var vx = C.x - B.x, vy = C.y - B.y;
        var projected = ((x - B.x) * vx + (y - B.y) * vy) / (vx * vx + vy * vy) * 10;
        setPosition(projected, false);
      },
      end: function () { setPosition(position, true); }
    });
    render();
  }

  function converseScene(ctx) {
    var answered = false;
    ctx.draw('<path d="M' + A.x + ' ' + A.y + ' L' + C.x + ' ' + C.y + ' L200 130 Z" fill="' + SOFT
      + '" fill-opacity=".58" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<line x1="' + A.x + '" y1="' + A.y + '" x2="' + C.x + '" y2="' + C.y + '" stroke="' + GOOD + '" stroke-width="4"/>'
      + '<line x1="200" y1="130" x2="200" y2="' + A.y + '" stroke="' + MAIN + '" stroke-width="4"/>'
      + '<circle cx="' + A.x + '" cy="' + A.y + '" r="5" fill="' + INK + '"/><circle cx="' + C.x + '" cy="' + C.y
      + '" r="5" fill="' + INK + '"/><circle cx="200" cy="' + A.y + '" r="7" fill="' + WARM + '" stroke="#fff" stroke-width="2.5"/>'
      + label(A.x - 16, A.y + 20, 'A') + label(C.x + 17, C.y + 20, 'B') + label(200, 119, 'C') + label(200, A.y + 21, 'M')
      + tickMark(140, A.y, 4, -11, GOOD) + tickMark(260, A.y, 4, -11, GOOD)
      + label(137, A.y - 12, 'AM', GOOD, 14) + label(263, A.y - 12, 'BM', GOOD, 14)
      + label(211, 192, 'CM', MAIN, 14));
    ctx.caption('M אמצע AB · ' + m('CM = AM = BM'));
    ctx.note('נתון: M אמצע AB, ו־' + m('CM = AM = BM') + '. האם זה מבטיח שזווית C ישרה? בחר תשובה ונימוק.');
    var yesButton = ctx.button('כן — הזווית ב־C ישרה', function () {
      if (answered) return;
      answered = true;
      ctx.note('נכון. M אמצע AB, לכן ' + m('AM = BM = AB ÷ 2') + '. אם גם ' + m('CM') + ' שווה למחצית AB, המשפט ההפוך נותן זווית ישרה מול AB — ב־C.', 'good');
      ctx.sfx('correct'); ctx.burst(14); ctx.solved();
    }, { id: 'converseYes', target: 'converseYes' });
    var noButton = ctx.button('לא — השוויון לא מספיק', function () {
      if (answered) return;
      ctx.sfx('error');
      ctx.note('דווקא זהו תנאי המשפט ההפוך: M אמצע AB וגם ' + m('CM = AB ÷ 2') + '. לכן המשולש ישר־זווית ב־C.');
    }, { id: 'converseNo', ghost: true, target: 'converseNo' });
    yesButton.style.minWidth = '190px'; yesButton.style.minHeight = '48px';
    noButton.style.minWidth = '190px'; noButton.style.minHeight = '48px';
  }

  function bonusMachine(box, ctx) {
    var hyp = 10, guess = 0;
    box.innerHTML = '<div class="bTitle">מכונת חצאי היתר</div>'
      + '<div class="bSub">הגרל יתר זוגי בין 8 ל־20, חשב את מחציתו, ותן דוגמה ליישום במשולש ישר־זווית.</div>'
      + '<div class="bChip" data-hypotenuse dir="ltr"></div>'
      + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr"><bdi class="math var">חצי היתר</bdi>'
      + '<button type="button" data-delta="-1" aria-label="הקטן את התשובה" style="min-width:44px;min-height:44px">−</button>'
      + '<bdi class="var math" data-guess aria-live="polite" style="min-width:36px">0</bdi>'
      + '<button type="button" data-delta="1" aria-label="הגדל את התשובה" style="min-width:44px;min-height:44px">+</button></div></div>'
      + '<div class="bForms" data-forms dir="ltr" hidden></div><div class="bOk" data-ok role="status" aria-live="polite" hidden></div>'
      + '<button type="button" class="bDice" data-check style="min-height:44px">בדוק את החישוב</button>'
      + '<button type="button" class="bDice" data-roll style="min-height:44px">הגרל יתר חדש</button>';
    var questionNode = box.querySelector('[data-hypotenuse]');
    var guessNode = box.querySelector('[data-guess]');
    var formsNode = box.querySelector('[data-forms]');
    var okNode = box.querySelector('[data-ok]');
    function refresh() {
      questionNode.textContent = 'יתר BC = ' + hyp;
      guessNode.textContent = String(guess);
      formsNode.hidden = true; okNode.hidden = true;
    }
    box.querySelectorAll('[data-delta]').forEach(function (buttonNode) {
      buttonNode.addEventListener('click', function () {
        guess = clamp(guess + Number(buttonNode.getAttribute('data-delta')), 0, 10);
        ctx.sfx('click'); refresh();
      });
    });
    box.querySelector('[data-check]').addEventListener('click', function () {
      var answer = hyp / 2, correct = guess === answer;
      okNode.hidden = false;
      okNode.textContent = correct ? 'נכון. בדוגמה זו, אם M אמצע היתר במשולש ישר־זווית, אורך התיכון הוא אותו חצי.'
        : 'עוד ניסיון: חלק את אורך היתר בשתיים; אל תכפיל ואל תשתמש בגובה.';
      okNode.style.color = correct ? GOOD : BAD;
      ctx.sfx(correct ? 'correct' : 'error');
      formsNode.hidden = !correct;
      if (correct) formsNode.innerHTML = '<div>BC = ' + hyp + ' · ' + hyp + ' ÷ 2 = ' + answer + '</div>'
        + '<div>יישום: במשולש ישר־זווית ABC, אם M אמצע BC, אז AM = BM = CM = ' + answer + '.</div>';
    });
    box.querySelector('[data-roll]').addEventListener('click', function () {
      hyp = 8 + 2 * Math.floor(Math.random() * 7); guess = 0; ctx.sfx('click'); refresh();
    });
    refresh();
  }

  var steps = [
    {
      mode: 'intro', tA: 'התיכון ליתר', sub: 'במשולש ישר־זווית, אמצע היתר שווה־מרחק מכל שלושת הקודקודים.',
      tip: 'שלום, אני אליהו. במשולש ישר־זווית, התיכון ליתר מגיע לאמצע היתר — ויש לו תכונה מפתיעה.',
      emoji: '📐', eq: m('AM = BM = CM = BC ÷ 2'),
      note: 'אם הזווית ב־' + m('A') + ' ישרה ו־' + m('M') + ' אמצע היתר ' + m('BC') + ', אז התיכון ' + m('AM') + ' שווה למחצית היתר. המשפט ההפוך יופיע בהמשך.',
      cue: 'נבדוק איפה נמצא האמצע', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מוצאים את אמצע היתר',
      sub: 'הזז את M לאורך היתר עד ששני החלקים שווים. בגרירה, בכפתורים או בחיצים.',
      tip: 'היתר הוא הצלע שמול הזווית הישרה. מקם את M בדיוק באמצעו, ואז בדוק מהו אורך התיכון.',
      aspect: [W, H], alt: 'משולש ישר־זווית ABC, התיכון AM מגיע לנקודה M שאפשר להזיז לאורך היתר BC, וסימוני אמצע מופיעים במקום הנכון',
      cue: 'מקם את M באמצע BC', cueDone: 'M באמצע. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'medianControls', text: 'הזז את M בגרירה, בכפתורים או בחיצים עד שתגיע בדיוק לאמצע היתר.' },
      setup: function (ctx) { movableMedianScene(ctx, { hypotenuse: 10, start: 3, proof: false }); }
    },
    {
      mode: 'quiz', tA: 'התיכון הוא 7 ס״מ. מהו היתר?',
      sub: 'המשולש ישר־זווית ו־' + m('M') + ' אמצע היתר. אורך התיכון הוא ' + m('7') + ' ס״מ.',
      tip: 'התיכון הוא חצי מהיתר. כדי למצוא את היתר, הכפל את אורך התיכון בשתיים.',
      btn: 'המשך ←', win: 'בדיוק. אם המחצית היא 7 ס״מ, האורך כולו הוא 14 ס״מ.',
      wrongSay: 'התיכון הוא מחצית היתר, לא היתר כולו. חשוב איזו פעולה מחזירה את השלם.',
      opts: [
        { t: m('7') + ' ס״מ', f: 'זהו אורך התיכון הנתון, לא אורך היתר שלם.' },
        { t: m('3.5') + ' ס״מ', f: 'חילקת את התיכון לשתיים. כדי לעבור ממחצית לשלם צריך להכפיל.' },
        { t: m('14') + ' ס״מ', c: true, f: 'נכון: ' + m('BC = 2 · 7 = 14') + ' ס״מ, כי התיכון שווה למחצית היתר.' },
        { t: m('49') + ' ס״מ', f: 'ריבעת את אורך התיכון. כאן משתמשים ביחס של פי שניים, לא בריבוע.' }
      ],
      hints: ['התיכון ליתר הוא חצי מאורך היתר.', 'כדי לעבור מחצי לשלם, מכפילים בשתיים.'],
    },
    {
      mode: 'scene', tA: 'יתר באורך 18',
      sub: 'מקם את M באמצע היתר BC = 18 בגרירה, בכפתורים או בחיצים, ואז בחר את הנימוק הנכון.',
      tip: 'אחרי שתמקם את M, נסמן את שני חצאי היתר ואת AM. חשוב להבחין בין תיכון לגובה.',
      aspect: [W, H], alt: 'משולש ישר־זווית ABC עם יתר 18, נקודת אמצע M ניתנת להזזה ותיכון AM; אורכי תשע מוצגים לאחר הגעה לאמצע',
      cue: 'מקם M באמצע ונמק מדוע שלושת האורכים הם 9', cueDone: 'האמצע והנימוק נכונים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'medianControls', text: 'הזז תחילה את M לאמצע. אחר כך בחר נימוק על פי המשפט המתאים.' },
      setup: function (ctx) { movableMedianScene(ctx, { hypotenuse: 18, start: 7, proof: true }); }
    },
    {
      mode: 'quiz', tA: 'מה נדרש במשפט התיכון ליתר?',
      sub: 'בחר את התנאים שמאפשרים להסיק שהתיכון שווה למחצית היתר.',
      tip: 'בדוק גם את סוג המשולש וגם לאיזו נקודה התיכון מגיע.',
      btn: 'המשך ←', win: 'נכון. צריך משולש ישר־זווית ותיכון שמסתיים באמצע היתר.',
      wrongSay: 'המשפט הישיר אינו נכון לכל משולש או לכל קטע אל צלע.',
      opts: [
        { t: 'המשולש ישר־זווית, והתיכון מגיע לאמצע היתר', c: true, f: 'בדיוק. הזווית הישרה קובעת את התנאי, ואמצע היתר הוא נקודת המפגש של התיכון.' },
        { t: 'המשולש ישר־זווית, והקטע הוא גובה לצלע כלשהי', f: 'גובה יוצא מקודקוד וניצב לצלע; המשפט עוסק בתיכון שמגיע לאמצע היתר.' },
        { t: 'כל משולש, כל עוד הקטע מגיע לאמצע צלע', f: 'תיכון אכן מגיע לאמצע צלע, אך השוויון למחצית מתקיים במשפט הישיר במשולש ישר־זווית מול היתר.' },
        { t: 'כל משולש שבו תיכון כלשהו שווה למחצית הצלע', f: 'זה לא תנאי מספיק למשפט הישיר; יש לוודא זווית ישרה ואת הצלע המתאימה.' }
      ],
      hints: ['התיכון מוגדר לפי אמצע צלע, אבל איזה סוג משולש נחוץ למשפט הישיר?', 'הצלע שמולה נמצאת הזווית הישרה נקראת היתר.']
    },
    {
      mode: 'scene', tA: 'המשפט ההפוך',
      sub: 'M אמצע AB, ונתון CM = AM = BM. בחר אם ניתן להסיק שזווית C ישרה, והסבר.',
      tip: 'הפעם מתחילים משוויון אורכים. בדוק אם התיכון לצלע שווה למחצית הצלע כולה.',
      aspect: [W, H], alt: 'משולש ABC עם M באמצע AB, והאורכים AM, BM ו־CM שווים; צריך למיין אם הזווית מול AB ישרה',
      cue: 'האם השוויון מבטיח זווית ישרה ב־C?', cueDone: 'המשפט ההפוך זוהה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'converseYes', text: 'אם M אמצע AB ו־CM שווה לחצי AB, בדוק מה אומר המשפט ההפוך.' },
      setup: converseScene
    },
    {
      mode: 'quiz', tA: 'AB = 20 ו־M אמצע',
      sub: 'אם ' + m('CM = 10') + ', מה ניתן להסיק על המשולש ABC?',
      tip: 'M אמצע AB, לכן חצי AB הוא 10. השווה את CM למחצית AB והשתמש במשפט ההפוך.',
      btn: 'המשך ←', win: 'נכון. התיכון לצלע AB שווה למחציתה, ולכן הזווית שמולה ישרה.',
      wrongSay: 'הקטע CM הוא תיכון ל־AB. בדוק אם אורכו שווה למחצית AB.',
      opts: [
        { t: 'הזווית ב־M ישרה', f: 'המשפט ההפוך מזהה זווית בקודקוד שמול הצלע AB, לא ב־M.' },
        { t: 'המשולש שווה־צלעות', f: 'שלושה אורכים אינם שווים כאן; נתון רק ש־AB=20 ו־CM=10.' },
        { t: 'אין מידע על זווית ישרה', f: 'יש מידע מספיק: M אמצע AB ולכן ' + m('AM = BM = 10') + ', וגם ' + m('CM = 10') + '.' },
        { t: 'הזווית ב־C ישרה', c: true, f: 'נכון: ' + m('CM = AM = BM = AB ÷ 2') + '. לפי המשפט ההפוך, הזווית שמול AB, כלומר C, ישרה.' }
      ],
      hints: ['אם M אמצע AB, כמה שווה כל חצי כאשר AB = 20?', 'בדוק אם CM שווה למחצית AB; אז משתמשים במשפט ההפוך.']
    },
    {
      mode: 'quiz', tA: 'התיכון הוא 6. מהו היתר?',
      sub: 'המשולש ישר־זווית והתיכון מגיע לאמצע היתר. בחר את אורך היתר.',
      tip: 'היתר הוא פי שניים מהתיכון. אל תבלבל בין החצי לשלם.',
      btn: 'לסיכום ←', win: 'מצוין. התיכון 6 הוא חצי היתר, ולכן היתר 12.',
      wrongSay: 'התיכון כבר מייצג מחצית. כדי לקבל את כל היתר, הכפל בשתיים.',
      opts: [
        { t: m('3'), f: 'חילקת את התיכון בשתיים, אבל צריך למצוא את השלם.' },
        { t: m('12'), c: true, f: 'נכון: ' + m('BC = 2 · 6 = 12') + '. התיכון אינו היתר עצמו.' },
        { t: m('6'), f: 'זהו אורך התיכון הנתון; היתר שלם ארוך ממנו פי שניים.' },
        { t: m('18'), f: 'חיברת את התיכון פעמיים וחצי. היחס הוא פי שניים בלבד.' }
      ],
      hints: ['התיכון שווה למחצית היתר.', 'השלם מורכב משני חצאים שווים.']
    },
    {
      mode: 'finish', tA: 'גילית את משפט התיכון ליתר',
      sub: 'זיהוי היתר, יחס של פי שניים, התנאי של זווית ישרה וגם המשפט ההפוך.',
      tip: 'כל הכבוד. זכרו: התיכון הוא תיכון משום שהוא מגיע לאמצע, והוא אינו גובה.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻', finalLead: 'במשולש ישר־זווית, ואם M אמצע היתר:',
      formula: m('AM = BM = CM = BC ÷ 2') + ' · המשפט ההפוך: תיכון לצלע ששווה למחציתה יוצר זווית ישרה מולה.'
    }
  ];

  window.NoamGame.boot({
    slug: 'hypotenuse-median', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'יחס תיכון ויתר', math: '14 = 2 · 7' },
      { step: 4, name: 'תנאי המשפט הישיר', math: '∠A = 90°' },
      { step: 6, name: 'המשפט ההפוך', math: 'CM = AB ÷ 2' },
      { step: 7, name: 'חישוב היתר', math: '12 = 2 · 6' }
    ],
    bonus: {
      label: 'מכונת חצאי היתר', closeLabel: 'סגור את המכונה',
      hint: 'הגרל יתר זוגי בין 8 ל־20, חשב מחצית ותן דוגמה.', setup: bonusMachine
    }
  });
}());
