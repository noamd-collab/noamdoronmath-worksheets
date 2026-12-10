/** אי־שוויונות ריבועיים ופתרון משותף למערכת — כיתה ט׳. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 220;

  function svgMath(x, y, text, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle')
      + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 16)
      + '" font-weight="700" fill="' + (colour || PAL.ink) + '">' + text + '</text>';
  }
  function svgHeb(x, y, text, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle')
      + '" direction="rtl" font-family="Heebo, sans-serif" font-size="' + (size || 14)
      + '" font-weight="700" fill="' + (colour || PAL.ink) + '">' + text + '</text>';
  }
  function num(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }
  function factor(root) { return root === 0 ? 'x' : '(x ' + (root > 0 ? '− ' + root : '+ ' + Math.abs(root)) + ')'; }

  function signMapScene(ctx) {
    var chosenSign = null, chosenEdge = null, solved = false;
    ctx.draw('<rect x="22" y="28" width="358" height="164" rx="18" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
      + svgHeb(201, 53, 'ביטוי ריבועי עם מקדם מוביל חיובי', 14, PAL.dark)
      + '<path d="M78 112 Q201 12 324 112" fill="none" stroke="' + PAL.main + '" stroke-width="4" stroke-linecap="round"/>'
      + '<rect x="154" y="122" width="94" height="14" rx="7" fill="' + PAL.main + '" opacity=".22"/>'
      + '<line x1="70" y1="129" x2="332" y2="129" stroke="' + PAL.ink + '" stroke-width="2.5"/>'
      + '<line x1="154" y1="119" x2="154" y2="140" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + '<line x1="248" y1="119" x2="248" y2="140" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + '<circle cx="154" cy="129" r="7" fill="' + PAL.main + '" stroke="#fff" stroke-width="2"/>'
      + '<circle cx="248" cy="129" r="7" fill="' + PAL.main + '" stroke="#fff" stroke-width="2"/>'
      + svgMath(154, 162, '1', 17, PAL.ink) + svgMath(248, 162, '3', 17, PAL.ink)
      + svgMath(100, 112, '+', 21, PAL.good) + svgMath(201, 112, '−', 21, PAL.main) + svgMath(302, 112, '+', 21, PAL.good)
      + svgHeb(201, 184, 'התחום המבוקש מסומן בין השורשים', 12, PAL.dark));
    var box = ctx.extra('<div class="sceneStrip" style="gap:9px;padding:10px">'
      + '<b>בחרו את הסימן בין השורשים</b><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">'
      + '<button type="button" id="signBetweenNegative" data-sign="negative" aria-pressed="false" style="min-height:48px;min-width:132px">שלילי</button>'
      + '<button type="button" id="signBetweenPositive" data-sign="positive" aria-pressed="false" style="min-height:48px;min-width:132px">חיובי</button></div>'
      + '<b>האם קצות התחום כלולים?</b><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">'
      + '<button type="button" id="boundariesInclude" data-edge="include" aria-pressed="false" style="min-height:48px;min-width:132px">כוללים את 1 ו־3</button>'
      + '<button type="button" id="boundariesExclude" data-edge="exclude" aria-pressed="false" style="min-height:48px;min-width:132px">לא כוללים</button></div>'
      + '<div>בחרו בכפתורים; עברו ביניהם במקלדת והפעילו ב־Enter או ברווח.</div></div>');
    var note = 'השורשים מחלקים את הישר לשלושה מקטעים. חשבו את הסימן ואת השפעת הסימן ≤.';
    function paintButtons(selector, attr, picked) {
      box.querySelectorAll(selector).forEach(function (b) {
        var on = b.getAttribute(attr) === picked;
        b.setAttribute('aria-pressed', String(on));
        b.style.borderColor = on ? PAL.main : PAL.line;
        b.style.background = on ? PAL.soft : '#fff';
      });
    }
    function update() {
      paintButtons('[data-sign]', 'data-sign', chosenSign);
      paintButtons('[data-edge]', 'data-edge', chosenEdge);
      if (chosenSign === 'negative' && chosenEdge === 'include') {
        ctx.caption(m('[1, 3]') + ' · סימן שלילי במקטע הפנימי');
        ctx.note('נכון: לפרבולה הפונה מעלה הביטוי שלילי בין השורשים, ו־≤ כולל גם את נקודות האפס 1 ו־3.', 'good');
        if (!solved) { solved = true; ctx.sfx('correct'); ctx.burst(12); ctx.solved(); }
      } else if (chosenSign === 'positive') {
        ctx.sfx('error');
        ctx.note('הסימן החיובי מופיע מחוץ לשורשים. בין 1 ל־3 הביטוי שלילי, כי הפרבולה פונה מעלה.');
      } else if (chosenEdge === 'exclude') {
        ctx.sfx('error');
        ctx.note('ב־1 וב־3 הביטוי שווה לאפס. הסימן ≤ כולל שוויון, לכן שתי נקודות הקצה שייכות לתחום.');
      } else if (chosenSign === 'negative') {
        ctx.caption(m('(1, 3)') + ' · הסימן מתאים; בדקו את הקצוות');
        ctx.note('הסימן בין השורשים נכון. כעת בדקו אם ≤ כולל גם את שתי נקודות האפס.');
      } else {
        ctx.caption(m('(x − 1)(x − 3) ≤ 0'));
        ctx.note(note);
      }
    }
    box.querySelectorAll('[data-sign]').forEach(function (b) {
      b.addEventListener('click', function () { if (!solved) { chosenSign = b.getAttribute('data-sign'); update(); } });
    });
    box.querySelectorAll('[data-edge]').forEach(function (b) {
      b.addEventListener('click', function () { if (!solved) { chosenEdge = b.getAttribute('data-edge'); update(); } });
    });
    ctx.caption(m('(x − 1)(x − 3) ≤ 0'));
    ctx.note(note);
  }

  function intersectionScene(ctx) {
    var x = 1, y = 2, solved = false;
    var left = 52, right = 350, top = 35, bottom = 252;
    var dx = (right - left) / 4, dy = (bottom - top) / 5;
    function px(v) { return left + v * dx; }
    function py(v) { return bottom - v * dy; }
    ctx.draw('<style>#intersectionHandle:focus-visible circle:first-child{stroke:' + PAL.warm + ';stroke-width:4}</style>'
      + '<rect x="30" y="24" width="342" height="250" rx="16" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>'
      + '<g stroke="' + PAL.line + '" stroke-width="1">'
      + '<path d="M' + px(0) + ' ' + py(0) + ' H' + px(4) + ' M' + px(0) + ' ' + py(1) + ' H' + px(4) + ' M' + px(0) + ' ' + py(2) + ' H' + px(4) + ' M' + px(0) + ' ' + py(3) + ' H' + px(4) + ' M' + px(0) + ' ' + py(4) + ' H' + px(4) + ' M' + px(0) + ' ' + py(5) + ' H' + px(4)
      + ' M' + px(0) + ' ' + py(0) + ' V' + py(5) + ' M' + px(1) + ' ' + py(0) + ' V' + py(5) + ' M' + px(2) + ' ' + py(0) + ' V' + py(5) + ' M' + px(3) + ' ' + py(0) + ' V' + py(5) + ' M' + px(4) + ' ' + py(0) + ' V' + py(5) + '"/></g>'
      + '<path d="M' + px(0) + ' ' + py(1) + ' L' + px(4) + ' ' + py(5) + '" fill="none" stroke="' + PAL.main + '" stroke-width="4" stroke-linecap="round"/>'
      + '<path d="M' + px(0) + ' ' + py(5) + ' L' + px(4) + ' ' + py(1) + '" fill="none" stroke="' + PAL.warm + '" stroke-width="4" stroke-linecap="round"/>'
      + svgMath(103, 84, 'y = x + 1', 14, PAL.main) + svgMath(298, 84, 'y = 5 − x', 14, '#a15c00')
      + svgMath(365, 258, 'x', 13, PAL.ink) + svgMath(43, 31, 'y', 13, PAL.ink)
      + '<circle cx="' + px(2) + '" cy="' + py(3) + '" r="7" fill="' + PAL.good + '" stroke="#fff" stroke-width="2"/>'
      + '<g id="intersectionHandle" tabindex="0" role="group" aria-label="נקודת חיתוך: אפשר לגרור או להשתמש בחיצים; כפתורי תנועה זמינים למטה" style="cursor:grab;touch-action:none" pointer-events="all">'
      + '<circle cx="0" cy="0" r="30" fill="transparent" stroke="' + PAL.main + '" stroke-width="2"/><circle cx="0" cy="0" r="8" fill="' + PAL.main + '" stroke="#fff" stroke-width="2"/></g>'
      + svgMath(px(0), 270, '0', 11, PAL.ink) + svgMath(px(1), 270, '1', 11, PAL.ink) + svgMath(px(2), 270, '2', 11, PAL.ink) + svgMath(px(3), 270, '3', 11, PAL.ink) + svgMath(px(4), 270, '4', 11, PAL.ink));
    var controls = ctx.extra('<div class="sceneStrip" style="gap:8px;padding:8px 10px"><b>הנקודה וערכי שתי הישרות באותו x</b>'
      + '<div id="intersectionReadout" role="status" aria-live="polite" dir="ltr" style="font:700 15px Secular One,sans-serif"></div>'
      + '<div class="stepper" dir="ltr" aria-label="הזזת הנקודה" style="gap:8px">'
      + '<button type="button" data-move="Left" aria-label="הזז שמאלה; הקטן את x">←</button>'
      + '<button type="button" data-move="Right" aria-label="הזז ימינה; הגדל את x">→</button>'
      + '<button type="button" data-move="Up" aria-label="הזז למעלה; הגדל את y">↑</button>'
      + '<button type="button" data-move="Down" aria-label="הזז למטה; הקטן את y">↓</button></div>'
      + '<div>גררו את הנקודה, או השתמשו בכפתורים ובחיצים כשהיא ממוקדת; כל דרך מזיזה אותה באותו צעד.</div></div>');
    var handle = ctx.el('intersectionHandle');
    var readout = controls.querySelector('#intersectionReadout');
    function render(acted) {
    var yA = x + 1, yB = 5 - x;
    handle.setAttribute('transform', 'translate(' + px(x) + ' ' + py(y) + ')');
    handle.setAttribute('aria-label', 'הנקודה (' + x + ', ' + y + '). אפשר לגרור, להשתמש בכפתורי התנועה או בחיצים: ימין ושמאל משנים x, מעלה ומטה משנים y');
    readout.textContent = 'P(' + x + ', ' + y + ') · y₁ = ' + yA + ' · y₂ = ' + yB;
    ctx.caption('ב־' + m('x = ' + x) + ': הישר הראשון נותן ' + m('y = ' + yA) + ', והשני ' + m('y = ' + yB));
    if (x === 2 && y === 3 && yA === yB) {
        ctx.note('נכון: ב־' + m('x = 2') + ' שתי הישרות נותנות ' + m('y = 3') + '. הנקודה ' + m('(2, 3)') + ' נמצאת בשתיהן — זו נקודת החיתוך המשותפת.', 'good');
        if (acted && !solved) { solved = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
      } else if (y === yA && y !== yB) {
        ctx.note('הנקודה מקיימת את הישר הראשון, אך לא את השני: ' + m('y = ' + yB) + ' נדרש בישר השני. פתרון מערכת חייב לקיים את שניהם.');
      } else if (y === yB && y !== yA) {
        ctx.note('הנקודה מקיימת את הישר השני, אך לא את הראשון: ' + m('y = ' + yA) + ' נדרש בישר הראשון. חפשו נקודה משותפת.');
      } else if (yA !== yB) {
        ctx.note('שתי הישרות נותנות כאן ערכי y שונים (' + m(String(yA)) + ' ו־' + m(String(yB)) + '), ולכן אין זו נקודת חיתוך. חפשו x שבו הערכים שווים.');
      } else {
        ctx.note('הערכים של שתי הישרות שווים, אבל הנקודה שבחרתם בגובה אחר. הציבו את ערך y המשותף.');
      }
    }
    function move(direction, acted) {
      if (solved) return;
      if (direction === 'Left') x = Math.max(0, x - 1);
      if (direction === 'Right') x = Math.min(4, x + 1);
      if (direction === 'Up') y = Math.min(5, y + 1);
      if (direction === 'Down') y = Math.max(0, y - 1);
      ctx.sfx('tick'); render(acted);
    }
    controls.querySelectorAll('[data-move]').forEach(function (b) {
      b.addEventListener('click', function () { move(b.getAttribute('data-move'), true); });
    });
    handle.addEventListener('keydown', function (event) {
      var direction = { ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down' }[event.key];
      if (!direction) return;
      event.preventDefault(); move(direction, true);
    });
    var dragging = false, dragOffsetX = 0, dragOffsetY = 0;
    function pointInSvg(event) {
      var svg = handle.ownerSVGElement, point = svg.createSVGPoint();
      point.x = event.clientX; point.y = event.clientY;
      return point.matrixTransform(svg.getScreenCTM().inverse());
    }
    handle.addEventListener('pointerdown', function (event) {
      if (solved) return;
      var point = pointInSvg(event);
      dragOffsetX = px(x) - point.x; dragOffsetY = py(y) - point.y;
      dragging = true; handle.style.cursor = 'grabbing'; event.preventDefault();
      if (handle.setPointerCapture) handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener('pointermove', function (event) {
      if (!dragging || solved) return;
      event.preventDefault();
      var point = pointInSvg(event);
      var nextX = Math.max(0, Math.min(4, Math.round((point.x + dragOffsetX - left) / dx)));
      var nextY = Math.max(0, Math.min(5, Math.round((bottom - point.y - dragOffsetY) / dy)));
      if (nextX !== x || nextY !== y) { x = nextX; y = nextY; ctx.sfx('tick'); render(true); }
    });
    function stopDragging() { dragging = false; handle.style.cursor = 'grab'; }
    handle.addEventListener('pointerup', stopDragging);
    handle.addEventListener('pointercancel', stopDragging);
    handle.addEventListener('lostpointercapture', stopDragging);
    render(false);
  }

  function domainCheckScene(ctx) {
    var answered = false;
    ctx.draw('<rect x="22" y="24" width="358" height="170" rx="18" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
      + svgHeb(201, 51, 'תחום האי־שוויון על ציר x', 14, PAL.dark)
      + '<line x1="65" y1="116" x2="337" y2="116" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<line x1="145" y1="116" x2="257" y2="116" stroke="' + PAL.main + '" stroke-width="14" stroke-linecap="round" opacity=".38"/>'
      + '<circle cx="145" cy="116" r="8" fill="' + PAL.main + '" stroke="#fff" stroke-width="2"/>'
      + '<circle cx="257" cy="116" r="8" fill="' + PAL.main + '" stroke="#fff" stroke-width="2"/>'
      + '<circle cx="201" cy="116" r="7" fill="' + PAL.warm + '" stroke="#fff" stroke-width="2"/>'
      + svgMath(145, 151, '1', 17) + svgMath(201, 151, '2', 17, PAL.dark) + svgMath(257, 151, '3', 17)
      + svgMath(201, 86, 'P = (2, 3)', 17, PAL.ink)
      + svgHeb(201, 180, 'בודקים את x = 2 מול התחום [1, 3]', 12, PAL.dark));
    ctx.caption('נקודת החיתוך ' + m('(2, 3)') + ' · תחום ה־x הוא ' + m('[1, 3]'));
    ctx.note('תחום הפתרון מגביל את ערך x. בדקו את x של נקודת החיתוך; ערך y אינו מחליף את תנאי התחום.');
    ctx.button('מותר בתחום', function () {
      if (answered) return;
      answered = true;
      ctx.note('נכון: ' + m('1 ≤ 2 ≤ 3') + '. ה־x של נקודת החיתוך נמצא בתחום, ולכן הזוג ' + m('(2, 3)') + ' עומד גם באי־שוויון וגם בשתי המשוואות.', 'good');
      ctx.sfx('correct'); ctx.burst(12); ctx.solved();
    }, { id: 'domainValid', target: 'domainValid' });
    ctx.button('לא מותר בתחום', function () {
      if (answered) return;
      ctx.sfx('error');
      ctx.note('כאן בודקים את x ולא את y: ערך ה־x הוא 2, והוא נמצא בין 1 ל־3. לכן נקודת החיתוך מותרת.');
    }, { id: 'domainInvalid', ghost: true, target: 'domainInvalid' });
  }

  function bonusMachine(box) {
    box.innerHTML = '<div class="bTitle">מכונת תחום וסימנים</div>'
      + '<div class="bSub">הגרילו אי־שוויון ריבועי מפורק. בחרו את התחום שבו הוא מתקיים; תחום פתוח אינו כולל שורשים.</div>'
      + '<div class="bChip" data-question dir="ltr" aria-live="polite"></div>'
      + '<div class="bForms" data-choices></div>'
      + '<div class="bOk" data-result role="status" aria-live="polite"></div>'
      + '<div class="stepper" dir="ltr"><button type="button" class="bDice" data-roll>הגרילו אי־שוויון חדש ↻</button></div>';
    var question = box.querySelector('[data-question]');
    var choices = box.querySelector('[data-choices]');
    var result = box.querySelector('[data-result]');
    var rollCount = 0;
    function roll() {
      var roots = [-3, -2, -1, 0, 1, 2, 3];
      var a = roots[Math.floor(Math.random() * roots.length)];
      var b = roots[Math.floor(Math.random() * roots.length)];
      while (b === a) b = roots[Math.floor(Math.random() * roots.length)];
      if (a > b) { var swap = a; a = b; b = swap; }
      var relations = ['<', '≤', '>', '≥'];
      var relation = relations[Math.floor(Math.random() * relations.length)];
      var between = relation === '<' || relation === '≤';
      var inclusive = relation === '≤' || relation === '≥';
      var lo = inclusive ? '[' : '(', hi = inclusive ? ']' : ')';
      var exterior = 'x ' + (inclusive ? '≤ ' : '< ') + num(a) + ' או x ' + (inclusive ? '≥ ' : '> ') + num(b);
      var interval = lo + num(a) + ', ' + num(b) + hi;
      var answers = between
        ? [interval, 'x ' + (inclusive ? '≤ ' : '< ') + num(a) + ' או x ' + (inclusive ? '≥ ' : '> ') + num(b), '(' + num(a) + ', ' + num(b) + ')', '[' + num(a) + ', ' + num(b) + ']']
        : [exterior, interval, 'x < ' + num(a) + ' או x > ' + num(b), '[' + num(a) + ', ' + num(b) + ']'];
      var correct = between ? 0 : 0;
      if (between && !inclusive) answers[3] = '[' + num(a) + ', ' + num(b) + ']';
      if (between && inclusive) answers[2] = '(' + num(a) + ', ' + num(b) + ')';
      if (!between && !inclusive) answers[2] = 'x ≤ ' + num(a) + ' או x ≥ ' + num(b);
      if (!between && inclusive) answers[2] = 'x < ' + num(a) + ' או x > ' + num(b);
      var expression = factor(a) + factor(b) + ' ' + relation + ' 0';
      question.textContent = expression;
      choices.replaceChildren();
      result.textContent = '';
      result.style.color = PAL.good;
      answers.forEach(function (answer, index) {
        var button = document.createElement('button');
        button.type = 'button';
        button.id = 'bonusChoice' + index;
        button.dir = 'ltr';
        button.textContent = answer;
        button.style.cssText = 'min-height:46px;padding:8px 10px;border:2px solid ' + PAL.line + ';border-radius:12px;background:#fff;color:' + PAL.ink + ';font:700 14px "Secular One",sans-serif;cursor:pointer';
        button.addEventListener('click', function () {
          if (index === correct) {
            result.textContent = 'נכון: ' + (between ? 'הסימן מתקיים בין השורשים' : 'הסימן מתקיים מחוץ לשורשים')
              + (inclusive ? ', וכולל את נקודות הקצה.' : ', ואינו כולל את נקודות הקצה.');
            result.style.color = PAL.good; button.style.borderColor = PAL.good;
          } else {
            result.textContent = between
              ? 'בדקו את כיוון הפרבולה הפונה מעלה: עבור סימן ' + relation + ' 0, התחום המבוקש נמצא בין השורשים. בדקו גם אם השוויון כולל את הקצוות.'
              : 'עבור סימן חיובי בפרבולה הפונה מעלה מחפשים מחוץ לשורשים; בדקו אם הקצוות כלולים.';
            result.style.color = '#b4233d'; button.style.borderColor = '#b4233d';
          }
        });
        choices.appendChild(button);
      });
      rollCount++;
      box.setAttribute('data-roll-count', String(rollCount));
    }
    box.querySelector('[data-roll]').addEventListener('click', roll);
    roll();
  }

  var steps = [
    {
      mode: 'intro', tA: 'אי־שוויון, ישרים ונקודה משותפת',
      sub: 'נחבר בין תחום שבו ביטוי ריבועי מתקיים לבין נקודת חיתוך של מערכת.',
      tip: 'שלום, אני אליהו. שורשים מחלקים את הציר למקטעים; מערכת מחפשת זוג משותף.',
      emoji: '⌖', eq: m('(x − 1)(x − 3) ≤ 0'),
      note: 'נמצא היכן הביטוי שלילי, נבדוק מתי מצרפים את השורשים, ואז נוודא שנקודת החיתוך מקיימת את כל התנאים.',
      cue: 'מתחילים במפת הסימנים', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מפת סימנים', sub: 'סמנו את הסימן בין השורשים ואת הקצוות. בחרו בכפתורים; עברו אליהם במקלדת והפעילו ב־Enter או ברווח.',
      tip: 'ביטוי מפורק עם מקדם מוביל חיובי הוא חיובי מחוץ לשורשים ושלילי ביניהם. אפס נמצא בדיוק בשורשים.',
      cue: 'בחרו סימן שלילי בין השורשים והכלילו את הקצוות', cueDone: 'התחום הוא [1, 3]; אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'פרבולה הפונה מעלה חוצה את ציר x בשורשים 1 ו־3; סימן חיובי משני הצדדים ושלילי ביניהם, והקטע בין השורשים מסומן כולל קצוות.',
      nudge: { target: 'scene', text: 'בפרבולה הפונה מעלה הסימן מתחלף בכל שורש; הסימן בין השורשים שלילי, ו־≤ כולל את שתי נקודות האפס.' },
      setup: signMapScene
    },
    {
      mode: 'quiz', tA: 'תחום אי־השוויון', sub: 'פתרו את ' + m('(x − 1)(x − 3) ≤ 0') + '.',
      tip: 'הביטוי שלילי בין השורשים. הסימן ≤ כולל גם את המקומות שבהם הביטוי שווה לאפס.', btn: 'המשך ←',
      win: 'נכון: בין השורשים הביטוי שלילי, ושתי נקודות האפס נכללות בגלל ≤.',
      wrongSay: 'תחום הפתרון הוא קבוצת ערכי x שמתאימים. בדקו גם את סימן המקטע וגם את הקצוות.',
      hints: ['הביטוי מתאפס ב־x = 1 וב־x = 3; הפרבולה פונה מעלה.', 'לכן הסימן שלילי בין השורשים וחיובי מחוץ להם.', '≤ כולל את נקודות האפס, ולכן התחום סגור בקצוות.'],
      opts: [
        { t: m('[1, 3]'), c: true, f: 'נכון: התחום שבין השורשים כולל את 1 ואת 3, כי שם הביטוי שווה לאפס.' },
        { t: m('(−∞, 1] ∪ [3, ∞)'), f: 'זה התחום שמחוץ לשורשים, שבו פרבולה הפונה מעלה חיובית. עבור ≤ 0 מחפשים בין השורשים.' },
        { t: m('(1, 3)'), f: 'התחום הפנימי נכון, אבל חסרים הקצוות: ב־1 וב־3 הביטוי שווה לאפס, ו־≤ כולל שוויון.' },
        { t: m('x ≤ 3'), f: 'שורש 1 הוא גם גבול של התחום. ערכים קטנים מ־1, למשל 0, נותנים מכפלה חיובית ולכן אינם פתרון.' }
      ]
    },
    {
      mode: 'scene', tA: 'נקודת חיתוך משותפת', sub: 'גררו את P או הזיזו אותה בכפתורים ובחיצים כשהיא ממוקדת; כל דרך מבצעת אותו צעד.',
      tip: 'פתרון של מערכת הוא זוג סדור שמקיים את שתי המשוואות. בנקודת החיתוך ערכי y של הישרות שווים.',
      cue: 'גררו את הנקודה או הזיזו אותה בכפתורים ובחיצים עד המפגש', cueDone: 'מצאתם נקודה משותפת לשתי הישרות. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 300], alt: 'גרף עם הישרים y שווה x ועוד אחת ו־y שווה חמש פחות x; נקודה ניתנת לגרירה ולניווט בחיצים, עם כפתורי תנועה, ונקודת החיתוך מסומנת.',
      nudge: { target: 'intersectionHandle', text: 'גררו את הנקודה או שנו את x ואת y בכפתורים או בחיצים. חפשו x שבו שתי הישרות נותנות אותו y, ואז הציבו את הנקודה שם.' },
      setup: intersectionScene
    },
    {
      mode: 'quiz', tA: 'הפתרון המשותף', sub: 'איזה זוג סדור מקיים גם את ' + m('y = x + 1') + ' וגם את ' + m('y = 5 − x') + '?',
      tip: 'הציבו את x = 2 בשתי המשוואות. פתרון המערכת חייב לתת אותו y בשתיהן.', btn: 'המשך ←',
      win: 'בדיוק: כש־x = 2 שתי המשוואות נותנות y = 3, לכן נקודת החיתוך היא (2, 3).',
      wrongSay: 'בדקו כל זוג בשתי המשוואות; נקודה שמקיימת רק אחת מהן אינה פתרון של המערכת.',
      hints: ['פתרון משותף חייב להופיע בשתי הישרות באותו זמן.', 'ב־x = 2, הישר הראשון נותן y = 3.', 'הציבו x = 2 גם בישר השני: גם הוא נותן y = 3.'],
      opts: [
        { t: m('(3, 2)'), f: 'הסדר בזוג הוא (x, y). אם x = 3 ו־y = 2, הישר הראשון דורש y = 4, ולכן הזוג אינו מתאים.' },
        { t: m('(2, 2)'), f: 'ב־x = 2 שתי הישרות דורשות y = 3; y = 2 אינו מקיים אף אחת מהן.' },
        { t: m('(2, 3)'), c: true, f: 'נכון: 3 = 2 + 1 וגם 3 = 5 − 2. הזוג מקיים את שתי המשוואות.' },
        { t: m('(4, 1)'), f: 'ב־x = 4 הישר הראשון נותן y = 5 והשני y = 1. הזוג אמנם על הישר השני, אך לא על הראשון.' }
      ]
    },
    {
      mode: 'scene', tA: 'האם נקודת החיתוך מותרת?', sub: 'בדקו את x של נקודת החיתוך מול תחום הפתרון [1, 3]. בחרו בכפתור; עברו אליו במקלדת והפעילו ב־Enter או ברווח.',
      tip: 'נקודת חיתוך לבדה אינה מספיקה למשימה המשולבת. ה־x שלה חייב להשתייך לתחום האי־שוויון.',
      cue: 'בדקו אם x = 2 נמצא בתחום [1, 3]', cueDone: 'הזוג (2, 3) מותר ועומד בכל התנאים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'נקודת החיתוך P שווה (2, 3) מעל ציר x; התחום הסגור בין 1 ל־3 מודגש, ו־x שווה 2 מסומן בתוכו.',
      nudge: { target: 'domainValid', text: 'בדקו רק את ערך x של P מול שני הקצוות הכלולים; בחרו אם הוא בתחום.' },
      setup: domainCheckScene
    },
    {
      mode: 'quiz', tA: 'למה 1 ו־3 נכללים?', sub: 'מה הסיבה ששורשי ' + m('(x − 1)(x − 3) ≤ 0') + ' שייכים לתחום?',
      tip: 'הציבו כל שורש בביטוי. מה ערכו, ואיזה חלק בסימן ≤ מאפשר זאת?', btn: 'המשך ←',
      win: 'נכון: בשורשים הביטוי שווה לאפס, ו־≤ 0 מתיר גם שוויון.',
      wrongSay: 'השתייכות לתחום נקבעת לפי ערך הביטוי, לא לפי תפקיד הנקודה במערכת.',
      hints: ['ב־x = 1 וגם ב־x = 3 אחד הגורמים שווה לאפס.', 'לכן ערך המכפלה בכל אחד מהשורשים הוא אפס.', 'הסימן ≤ כולל גם אפס, ולכן שני הקצוות נכללים.'],
      opts: [
        { t: 'כי השורשים חיוביים', f: 'הכללת קצה אינה תלויה בכך שהשורש חיובי; היא תלויה אם הסימן כולל שוויון.' },
        { t: 'כי הם פתרונות של המערכת', f: 'המספרים 1 ו־3 הם שורשי הביטוי. הכללתם נובעת מכך שהאי־שוויון הוא ≤ 0.' },
        { t: 'הם אינם נכללים', f: 'בכל שורש המכפלה שווה לאפס; מכיוון ש־0 ≤ 0, השורשים כן נכללים.' },
        { t: 'כי ≤ כולל שוויון והביטוי בהם אפס', c: true, f: 'נכון: ב־1 וב־3 הביטוי מתאפס, ו־≤ 0 כולל את ערך השוויון.' }
      ]
    },
    {
      mode: 'quiz', tA: 'מצאו את טעות הסימן', sub: 'תלמיד כתב שפתרון ' + m('(x − 1)(x − 3) ≤ 0') + ' נמצא מחוץ לשורשים. מה התיקון?',
      tip: 'בדקו לאן פונה הפרבולה, ואז בדקו סימן אחד בין השורשים. אל תחליפו בין הסימן הפנימי לחיצוני.', btn: 'לסיכום ←',
      win: 'נכון: לפרבולה הפונה מעלה הביטוי שלילי בין השורשים וחיובי מחוץ להם.',
      wrongSay: 'סימן שלילי אינו מציין בהכרח צד חיצוני. בדקו ערך לדוגמה בין שני השורשים.',
      hints: ['המקדם המוביל חיובי, לכן הפרבולה פתוחה כלפי מעלה.', 'בין השורשים הגרף מתחת לציר x, ולכן הביטוי שלילי.', 'ל־≤ 0 התחום הפנימי כולל את שני השורשים.'],
      opts: [
        { t: 'הסימן השלילי נמצא בין השורשים; הפתרון [1, 3]', c: true, f: 'נכון: הפרבולה מתחת לציר בין השורשים, והשוויון כולל אותם.' },
        { t: 'הפתרון מחוץ לשורשים, אך פתוח', f: 'מחוץ לשורשים הביטוי חיובי, ולכן זה אינו הפתרון של ≤ 0.' },
        { t: 'הפתרון x ≤ 3 כי רק השורש הגדול קובע', f: 'גם השורש הקטן משנה את הסימן. בין השורשים בלבד הביטוי שלילי; משמאל ל־1 הוא חיובי.' },
        { t: 'הפתרון (1, 3), כי שורשים לעולם אינם נכללים', f: 'שורשים אינם נכללים רק באי־שוויון strict. כאן ≤ כולל את המקומות שבהם הביטוי שווה לאפס.' }
      ]
    },
    {
      mode: 'finish', tA: 'תחום ונקודת חיתוך — יחד',
      sub: 'מפת הסימנים קובעת אילו ערכי x מותרים; הפתרון המשולב הוא זוג משותף שעומד גם בתחום.',
      tip: 'כל הכבוד. חיברתם סימנים בין שורשים, הכללת קצוות, בדיקת שתי משוואות ותחום הפתרון.',
      cue: 'אפשר לתרגל אי־שוויון נוסף או לשחק שוב', btn: 'משחק חדש ↻',
      finalLead: 'בפרבולה הפונה מעלה, הסימן שלילי בין השורשים. בודקים את שני המשוואות וגם את התחום:',
      formula: m('(x − 1)(x − 3) ≤ 0') + ' ⇒ ' + m('x ∈ [1, 3]') + ' · ' + m('P = (2, 3)')
    }
  ];

  window.NoamGame.boot({
    slug: 'quadratic-inequalities-systems-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'תחום בין שורשים', math: '1 ≤ x ≤ 3' },
      { step: 4, name: 'פתרון מערכת משותף', math: '(2, 3)' },
      { step: 6, name: 'שורשים וקצוות', math: 'f(1) = f(3) = 0' },
      { step: 7, name: 'סימן בין השורשים', math: 'f(x) < 0' }
    ],
    bonus: {
      label: 'מכונת תרגול', closeLabel: 'סגירת התרגול',
      hint: 'תרגלו סימן בין שורשים והחליטו אם התחום כולל את נקודות הקצה.',
      setup: bonusMachine
    }
  });
}());
