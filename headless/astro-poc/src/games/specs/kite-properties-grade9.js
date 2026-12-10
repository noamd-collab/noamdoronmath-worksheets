/** נושא 46: הדלתון — זוגות סמוכים, אלכסון ראשי, זוויות ושטח. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 350;
  var GOOD = '#166534', GOLD = '#b45309', BLUE = '#1d4ed8';

  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
  function attrs(node, values) {
    Object.keys(values).forEach(function (key) { node.setAttribute(key, String(values[key])); });
  }
  function label(x, y, value, colour, size) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="'
      + (size || 18) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function vertex(x, y, name, dx, dy) {
    return '<circle cx="' + x + '" cy="' + y + '" r="4" fill="' + PAL.ink + '"/>' + label(x + dx, y + dy, name);
  }
  function handle(id, name, low, high, value) {
    return '<g id="' + id + '" class="kiteHandle" tabindex="0" role="slider" aria-label="' + name + '" aria-valuemin="' + low
      + '" aria-valuemax="' + high + '" aria-valuenow="' + value + '" aria-valuetext="' + value + '" style="cursor:grab">'
      + '<circle r="40" fill="transparent" style="pointer-events:all"/><circle class="kiteDot" r="10" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function svgStyle() {
    return '<style>.kiteHandle:focus-visible{outline:none}.kiteHandle:focus-visible .kiteDot{stroke:#b45309;stroke-width:6}</style>';
  }
  function panel(ctx, html) {
    return ctx.extra('<style>#sceneExtra button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #b45309;outline-offset:3px}'
      + '#sceneExtra .kiteRead{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;line-height:1.8;padding:8px;font-size:15px}'
      + '#sceneExtra .kiteRead>span{padding:2px 8px;background:#fff;border-radius:8px}'
      + '#sceneExtra .kiteStatus{padding:8px;text-align:center;line-height:1.7;font-size:14px}</style>' + html);
  }
  function control(ctx, id, text, onClick, controlled) {
    var buttonNode = ctx.button(text, onClick, { id: id });
    buttonNode.style.minWidth = '44px'; buttonNode.style.minHeight = '48px';
    buttonNode.style.maxWidth = '100%'; buttonNode.style.whiteSpace = 'normal';
    buttonNode.setAttribute('aria-label', text);
    if (controlled) buttonNode.setAttribute('aria-controls', controlled);
    return buttonNode;
  }
  /** One model-changing route shared by pointer, visible buttons and keyboard. */
  function bindSlider(ctx, id, low, high, getValue, setValue, project, check) {
    var node = ctx.el(id);
    node.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (delta) { event.preventDefault(); setValue(getValue() + delta); }
      else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); setValue(event.key === 'Home' ? low : high);
      } else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); check(); }
    });
    ctx.drag(node, {
      move: function (x, y) { setValue(project(x, y)); },
      end: function () { check(); }
    });
  }
  function tickPath(first, second, twice) {
    var dx = second.x - first.x, dy = second.y - first.y;
    var length = Math.hypot(dx, dy), nx = -dy / length * 7, ny = dx / length * 7;
    var mx = (first.x + second.x) / 2, my = (first.y + second.y) / 2;
    function segment(offset) {
      var x = mx + dx / length * offset, y = my + dy / length * offset;
      return 'M' + (x - nx) + ' ' + (y - ny) + ' L' + (x + nx) + ' ' + (y + ny);
    }
    return segment(twice ? -3 : 0) + (twice ? segment(3) : '');
  }

  /** Scene 1: D slides horizontally; only its mirror position gives two adjacent equal pairs. */
  function sidesScene(ctx) {
    var distance = 2, completed = false;
    var A = { x: 201, y: 55 }, B = { x: 291, y: 145 }, C = { x: 201, y: 295 };
    ctx.draw(svgStyle() + '<polygon id="sidesKite" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<line x1="201" y1="40" x2="201" y2="315" stroke="' + GOLD + '" stroke-width="2" stroke-dasharray="6 5"/>'
      + '<path id="upperTicks" fill="none" stroke="' + BLUE + '" stroke-width="3"/>'
      + '<path id="lowerTicks" fill="none" stroke="' + GOOD + '" stroke-width="3"/>'
      + vertex(A.x, A.y, 'A', 20, -13) + vertex(B.x, B.y, 'B', 22, 6) + vertex(C.x, C.y, 'C', 20, 25)
      + '<text id="sideDLabel" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="18" fill="' + PAL.ink + '">D</text>'
      + handle('kiteSideHandle', 'קודקוד D; החיצים משנים את המרחק מציר הסימטריה, Enter או רווח בודקים', 1, 5, distance));
    var reads = panel(ctx, '<div class="kiteRead" aria-live="polite"><span dir="ltr" data-side-top></span><span dir="ltr" data-side-bottom></span></div>'
      + '<div class="kiteStatus">מרחק D מהקו המקווקו: <bdi dir="ltr" data-side-distance>2</bdi> יחידות. B נמצאת במרחק 3 יחידות ממנו. האורכים המוצגים הם קירובים; השוויון מוכח מהבנייה.</div>');
    ctx.register('kiteSidesControls', reads);
    function drawSides() {
      var D = { x: 201 - 30 * distance, y: 145 }, equalPairs = distance === 3;
      ctx.el('sidesKite').setAttribute('points', [A, B, C, D].map(function (p) { return p.x + ',' + p.y; }).join(' '));
      attrs(ctx.el('kiteSideHandle'), { transform: 'translate(' + D.x + ' ' + D.y + ')', 'aria-valuenow': distance,
        'aria-valuetext': 'מרחק D מהקו: ' + distance + ' יחידות; מרחק B מהקו: 3 יחידות' });
      attrs(ctx.el('sideDLabel'), { x: D.x - 22, y: D.y + 7 });
      ctx.el('upperTicks').setAttribute('d', equalPairs ? tickPath(A, B, false) + tickPath(A, D, false) : '');
      ctx.el('lowerTicks').setAttribute('d', equalPairs ? tickPath(B, C, true) + tickPath(D, C, true) : '');
      reads.querySelector('[data-side-top]').textContent = 'AB ≈ ' + Math.hypot(3, 3).toFixed(2) + ' · AD ≈ ' + Math.hypot(3, distance).toFixed(2);
      reads.querySelector('[data-side-bottom]').textContent = 'BC ≈ ' + Math.hypot(5, 3).toFixed(2) + ' · CD ≈ ' + Math.hypot(5, distance).toFixed(2);
      reads.querySelector('[data-side-distance]').textContent = String(distance);
      ctx.caption(equalPairs ? m('AB = AD · BC = CD · AB ≠ BC') : 'התאם את D לשיקוף של B מעבר לקו המקווקו');
      ctx.note(equalPairs ? 'שני זוגות סמוכים שווים: הזוג העליון נפגש ב־A, והזוג התחתון נפגש ב־C. לחץ על בדיקה או Enter או רווח.'
        : 'הזז את D באותו גובה של B עד ששני המרחקים מהקו יהיו שווים. לא מחפשים צלעות נגדיות שוות.');
    }
    function setDistance(value) {
      if (completed) return;
      distance = clamp(Math.round(value), 1, 5); drawSides();
    }
    function checkSides() {
      if (completed) return;
      if (distance !== 3) {
        ctx.note('עדיין אין שני זוגות שווים. B מרוחקת 3 יחידות מהקו; D צריכה להיות השיקוף שלה במרחק 3 מהצד האחר.'); ctx.sfx('error'); return;
      }
      completed = true;
      ctx.note('נימוק מדויק: D היא שיקוף B מעבר לקו AC, ו־A ו־C על הקו. שיקוף שומר מרחקים, ולכן ' + m('AB = AD') + ' וגם ' + m('BC = CD') + '. שני הזוגות סמוכים; זה דלתון קמור שאינו מעוין.', 'good');
      ctx.sfx('correct'); ctx.solved();
    }
    control(ctx, 'kiteSideMinus', 'קרב את D לקו ביחידה אחת', function () { setDistance(distance - 1); }, 'kiteSideHandle');
    control(ctx, 'kiteSidePlus', 'הרחק את D מהקו ביחידה אחת', function () { setDistance(distance + 1); }, 'kiteSideHandle');
    control(ctx, 'kiteSideCheck', 'בדוק את זוגות הצלעות', checkSides);
    bindSlider(ctx, 'kiteSideHandle', 1, 5, function () { return distance; }, setDistance, function (x) { return (201 - x) / 30; }, checkSides);
    drawSides();
  }

  /** Scene 3: a probe on the principal diagonal becomes the perpendicular bisector's foot. */
  function diagonalsScene(ctx) {
    var position = 2, completed = false;
    ctx.draw(svgStyle() + '<polygon points="201,55 291,145 201,295 111,145" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<line x1="201" y1="55" x2="201" y2="295" stroke="' + GOLD + '" stroke-width="4"/>'
      + '<line x1="111" y1="145" x2="291" y2="145" stroke="' + PAL.line + '" stroke-width="2" stroke-dasharray="6 4"/>'
      + '<path id="probeArms" fill="none" stroke="' + BLUE + '" stroke-width="3"/>'
      + '<path id="probeRightAngle" d="M201 129 H217 V145" fill="none" stroke="' + PAL.ink + '" stroke-width="2" visibility="hidden"/>'
      + '<g id="probeEqualMarks" visibility="hidden" stroke="' + GOOD + '" stroke-width="3"><path d="M153 138 V152 M243 138 V152"/></g>'
      + vertex(201, 55, 'A', 22, -13) + vertex(291, 145, 'B', 22, 7) + vertex(201, 295, 'C', 22, 25) + vertex(111, 145, 'D', -22, 7)
      + label(174, 101, '3', GOLD, 17) + label(174, 231, '5', GOLD, 17)
      + label(143, 178, '3', GOOD, 17) + label(259, 178, '3', GOOD, 17)
      + '<text id="probeLabel" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="16" fill="' + BLUE + '">P</text>'
      + handle('kiteProbeHandle', 'הנקודה P על האלכסון הראשי AC; החיצים משנים את AP, Enter או רווח בודקים', 1, 7, position));
    var reads = panel(ctx, '<div class="kiteRead" aria-live="polite"><span dir="ltr" data-probe-length></span><span dir="ltr">BO = DO = 3 · AO = 3 · OC = 5</span></div>'
      + '<div class="kiteStatus">נתון בבנייה: <bdi dir="ltr">AB = AD</bdi> וגם <bdi dir="ltr">BC = CD</bdi>. האלכסון הראשי <bdi dir="ltr">AC</bdi> מחבר את A ו־C, שבהם נפגשים זוגות הצלעות השוות. O הוא המפגש האמיתי של האלכסונים; מצא אותו בעזרת P.</div>');
    ctx.register('kiteDiagonalControls', reads);
    function drawProbe() {
      var y = 55 + 30 * position, atO = position === 3;
      ctx.el('probeArms').setAttribute('d', 'M111 145 L201 ' + y + ' L291 145');
      attrs(ctx.el('kiteProbeHandle'), { transform: 'translate(201 ' + y + ')', 'aria-valuenow': position,
        'aria-valuetext': 'AP שווה ' + position + ' יחידות; ' + (atO ? 'P במפגש O' : 'P עדיין אינה במפגש') });
      attrs(ctx.el('probeLabel'), { x: 225, y: y + 24 });
      ctx.el('probeLabel').textContent = atO ? 'P = O' : 'P';
      ctx.el('probeRightAngle').setAttribute('visibility', atO ? 'visible' : 'hidden');
      ctx.el('probeEqualMarks').setAttribute('visibility', atO ? 'visible' : 'hidden');
      reads.querySelector('[data-probe-length]').textContent = 'AP = ' + position + ' · PC = ' + (8 - position);
      ctx.caption(atO ? m('AC ⟂ BD · BO = DO = 3 · AO ≠ OC') : 'מקם את P כך ששתי הזרועות הכחולות ייצרו קו ישר מ־D אל B');
      ctx.note(atO ? 'מצאת את המפגש O. רק BD נחצה כאן; AC מחולק ל־3 ול־5. לחץ על בדיקה או Enter או רווח כדי לנמק.'
        : 'P נעה על AC. כשהזרועות PD ו־PB יהיו על BD בקו ישר, P תהיה O. הזז אותה לכיוון המסומן.');
    }
    function setPosition(value) {
      if (completed) return;
      position = clamp(Math.round(value), 1, 7); drawProbe();
    }
    function checkProbe() {
      if (completed) return;
      if (position !== 3) { ctx.note('P אינה במפגש. הנתון ' + m('AO = 3') + ' קובע את המיקום, לא אמצע AC, שנמצא במרחק 4 מ־A.'); ctx.sfx('error'); return; }
      completed = true;
      ctx.note('נימוק: ' + m('AB = AD') + ' ו־' + m('CB = CD') + ', לכן A ו־C נמצאות על האנך האמצעי ל־BD. מכאן AC הוא האנך האמצעי: ' + m('AC ⟂ BD') + ' ו־' + m('BO = DO') + '. אין מסקנה שגם AC נחצה: כאן ' + m('3 ≠ 5') + '.', 'good');
      ctx.sfx('correct'); ctx.solved();
    }
    control(ctx, 'kiteProbeMinus', 'הקטן את AP ביחידה אחת', function () { setPosition(position - 1); }, 'kiteProbeHandle');
    control(ctx, 'kiteProbePlus', 'הגדל את AP ביחידה אחת', function () { setPosition(position + 1); }, 'kiteProbeHandle');
    control(ctx, 'kiteProbeCheck', 'בדוק את האלכסון הראשי ונמק', checkProbe);
    bindSlider(ctx, 'kiteProbeHandle', 1, 7, function () { return position; }, setPosition, function (x, y) { return (y - 55) / 30; }, checkProbe);
    drawProbe();
  }

  /** Scene 5: two triangles share BD; the unequal heights sum to AC. No enclosing rectangle. */
  function areaScene(ctx) {
    var diagonal = 4, completed = false;
    ctx.draw(svgStyle() + '<polygon id="areaUpper" fill="#dbeafe" stroke="' + BLUE + '" stroke-width="3"/>'
      + '<polygon id="areaLower" fill="#dcfce7" stroke="' + GOOD + '" stroke-width="3"/>'
      + '<line x1="201" y1="55" x2="201" y2="295" stroke="' + GOLD + '" stroke-width="3"/>'
      + '<line id="areaBase" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<path d="M201 112 H216 V127" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + vertex(201, 55, 'A', 22, -13) + vertex(201, 295, 'C', 22, 27)
      + '<text id="areaDLabel" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="18" fill="' + PAL.ink + '">D</text>'
      + '<text id="areaBLabel" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="18" fill="' + PAL.ink + '">B</text>'
      + label(227, 147, 'O', PAL.ink, 15) + label(175, 100, '3', GOLD, 17) + label(175, 230, '7', GOLD, 17)
      + '<text id="areaBaseLabel" x="201" y="329" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="18" fill="' + PAL.ink + '"></text>'
      + handle('kiteAreaHandle', 'קודקוד B; שינוי BD מזיז גם את D באופן סימטרי, החיצים משנים אורך ו־Enter או רווח בודקים שטח', 4, 10, diagonal));
    var reads = panel(ctx, '<div class="kiteRead" aria-live="polite"><span dir="ltr" data-area-upper></span><span dir="ltr" data-area-lower></span><span dir="ltr" data-area-total></span></div>'
      + '<div class="kiteStatus">שני המשולשים חולקים את הבסיס <bdi dir="ltr">BD</bdi>. הגבהים אליו הם <bdi dir="ltr">AO = 3</bdi> ו־<bdi dir="ltr">CO = 7</bdi> ס״מ. לכן <bdi dir="ltr">AC = 10</bdi> ס״מ. בנה דלתון ששטחו 40 סמ״ר.</div>');
    ctx.register('kiteAreaControls', reads);
    function drawArea() {
      var left = 201 - 12 * diagonal, right = 201 + 12 * diagonal;
      ctx.el('areaUpper').setAttribute('points', '201,55 ' + right + ',127 ' + left + ',127');
      ctx.el('areaLower').setAttribute('points', '201,295 ' + left + ',127 ' + right + ',127');
      attrs(ctx.el('areaBase'), { x1: left, y1: 127, x2: right, y2: 127 });
      attrs(ctx.el('kiteAreaHandle'), { transform: 'translate(' + right + ' 127)', 'aria-valuenow': diagonal,
        'aria-valuetext': 'BD שווה ' + diagonal + ' סנטימטרים; השטח הכולל ' + (5 * diagonal) + ' סנטימטרים רבועים' });
      attrs(ctx.el('areaDLabel'), { x: left - 22, y: 133 });
      attrs(ctx.el('areaBLabel'), { x: right + 22, y: 133 });
      ctx.el('areaBaseLabel').textContent = 'BD = ' + diagonal;
      reads.querySelector('[data-area-upper]').textContent = 'S₁ = ' + diagonal + ' · 3 ÷ 2 = ' + (1.5 * diagonal);
      reads.querySelector('[data-area-lower]').textContent = 'S₂ = ' + diagonal + ' · 7 ÷ 2 = ' + (3.5 * diagonal);
      reads.querySelector('[data-area-total]').textContent = 'S = ' + (5 * diagonal);
      ctx.caption(m('S = BD · (3 + 7) ÷ 2 = ' + (5 * diagonal)) + ' סמ״ר');
      ctx.note(diagonal === 8 ? 'שני השטחים הם 12 ו־28 סמ״ר. הסכום 40 סמ״ר. לחץ על בדיקה או Enter או רווח.'
        : 'האלכסונים מאונכים ולכן AO ו־CO הם גבהים לבסיס BD. הגדל או הקטן את BD עד שסכום שני השטחים יהיה 40 סמ״ר.');
    }
    function setDiagonal(value) {
      if (completed) return;
      diagonal = clamp(Math.round(value), 4, 10); drawArea();
    }
    function checkArea() {
      if (completed) return;
      if (diagonal !== 8) { ctx.note('עדיין לא 40 סמ״ר: השטח הוא חצי מכפלת BD באורך AC, שהוא 10. לכן כל יחידה של BD מוסיפה 5 סמ״ר.'); ctx.sfx('error'); return; }
      completed = true;
      ctx.note('בדיוק: ' + m('S₁ = 8 · 3 ÷ 2 = 12') + ' ו־' + m('S₂ = 8 · 7 ÷ 2 = 28') + ', ולכן ' + m('S = 12 + 28 = 40') + ' סמ״ר. חיבור הגבהים נותן את האלכסון הראשי: ' + m('AC = 3 + 7 = 10') + '.', 'good');
      ctx.sfx('correct'); ctx.solved();
    }
    control(ctx, 'kiteAreaMinus', 'הקטן את BD בסנטימטר אחד', function () { setDiagonal(diagonal - 1); }, 'kiteAreaHandle');
    control(ctx, 'kiteAreaPlus', 'הגדל את BD בסנטימטר אחד', function () { setDiagonal(diagonal + 1); }, 'kiteAreaHandle');
    control(ctx, 'kiteAreaCheck', 'בדוק שסכום השטחים הוא 40 סמ״ר', checkArea);
    bindSlider(ctx, 'kiteAreaHandle', 4, 10, function () { return diagonal; }, setDiagonal, function (x) { return (x - 201) / 12; }, checkArea);
    drawArea();
  }

  var steps = [
    {
      mode: 'intro', tA: 'הדלתון — חוקרים עם אליהו',
      sub: 'זוגות צלעות סמוכות, אלכסון ראשי, זוג זוויות מתאים ושטח.',
      tip: 'שלום, אני אליהו. נבנה דלתון קמור ונגלה למה האלכסון הראשי מיוחד. לא נסיק תכונות רק לפי מראה.',
      eq: m('AB = AD · BC = CD'),
      note: 'הקודקודים מסודרים A, B, C, D סביב המרובע. תחילה נשלים בנייה של דלתון קמור שאינו מעוין. בדלתון שנבנה שני זוגות הצלעות השוות נפגשים ב־A וב־C; AC הוא האלכסון הראשי. דף הנושא: הדלתון לכיתה ט׳.',
      cue: 'בוא נבדוק מה שווה ומה לא חייב להיות שווה', btn: 'מתחילים ←'
    },
    {
      mode: 'scene', tA: 'בונים שני זוגות סמוכים',
      sub: 'גרור את D, השתמש בכפתורים או בחיצים כשהידית בפוקוס. Enter או רווח, או כפתור הבדיקה, בודקים את הבנייה.',
      tip: 'שני זוגות שווים צריכים להיפגש בקודקודים: AB עם AD, ו־BC עם CD. הזז את D לשיקוף של B.',
      aspect: [W, H], alt: 'מרובע קמור עם A ו־C על קו אנכי, B מימין ו־D הנעה משמאל. סימוני צלעות שוות מופיעים כאשר D היא השיקוף של B.',
      cue: 'התאם את D ואז בדוק את שני הזוגות', cueDone: 'בנית דלתון ונימקת בעזרת שיקוף. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'kiteSidesControls', text: 'B במרחק 3 יחידות מהקו. הזז את D למרחק 3 מהצד האחר ובדוק.' }, setup: sidesScene
    },
    {
      mode: 'quiz', tA: 'שני זוגות — היקף אחד',
      sub: 'בדלתון קמור ABCD נתון ' + m('AB = AD = 5') + ' ס״מ ו־' + m('BC = CD = 8') + ' ס״מ. מה ההיקף?',
      tip: 'כל אחד משני האורכים מופיע פעמיים סביב הדלתון. חבר את כל ארבע הצלעות.',
      btn: 'המשך ←', win: 'נכון. היקף הדלתון כולל שני עותקים מכל זוג צלעות שוות.',
      wrongSay: 'היקף הוא סכום ארבע הצלעות, לא המכפלה שלהן ולא סכום שני אורכים בלבד.',
      opts: [
        { t: m('13') + ' ס״מ', f: 'זהו ' + m('5 + 8') + ': רק צלע אחת מכל זוג. נשארות עוד שתי צלעות שוות להן.' },
        { t: m('40') + ' ס״מ', f: 'זהו ' + m('5 · 8') + '. מכפלת אורכי שני סוגי הצלעות אינה נוסחת היקף של דלתון.' },
        { t: m('26') + ' ס״מ', c: true, f: 'נכון: ' + m('5 + 8 + 8 + 5 = 26') + ' ס״מ, או ' + m('2 · (5 + 8) = 26') + '.' },
        { t: m('20') + ' ס״מ', f: 'זהו ' + m('4 · 5') + '. אין כאן ארבע צלעות שוות: הזוג השני הוא באורך 8 ס״מ.' }
      ],
      hints: ['כתוב לפי הסדר את AB, BC, CD, DA.', 'כל אורך מופיע פעמיים: ' + m('2 · 5 + 2 · 8') + '.']
    },
    {
      mode: 'scene', tA: 'האלכסון הראשי אינו נחצה בהכרח',
      sub: 'גרור את P לאורך AC, השתמש בכפתורים או בחיצים. Enter או רווח, או כפתור הבדיקה, מאשרים ומנמקים את המפגש.',
      tip: 'AC מחבר את קודקודי הזוגות השווים. הוא מאונך ל־BD וחוצה אותו; אין כלל שאומר שגם AC נחצה.',
      aspect: [W, H], alt: 'דלתון קמור סימטרי סביב AC. BO ו־DO באורך 3, AO באורך 3 ו־OC באורך 5. נקודת בדיקה P נעה על AC עם שתי זרועות אל B ואל D.',
      cue: 'מצא את O בלי להפוך אותו לאמצע AC', cueDone: 'האלכסון הראשי והחצייה הנכונה זוהו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'kiteDiagonalControls', text: 'AO הוא 3, לא 4. מקם את P במפגש ובדוק את נימוק האנך האמצעי.' }, setup: diagonalsScene
    },
    {
      mode: 'quiz', tA: 'מה באמת מובטח באלכסונים?',
      sub: 'בדלתון קמור ABCD, ' + m('AB = AD') + ' ו־' + m('BC = CD') + '. האלכסונים נפגשים ב־O. כאן ' + m('AO = 3') + ' ו־' + m('OC = 5') + '. בחר טענה נכונה.',
      tip: 'AC הוא הראשי. הוא האנך האמצעי ל־BD, אבל הנתונים מראים ש־AC עצמו אינו נחצה.',
      btn: 'המשך ←', win: 'נכון. האלכסון הראשי מאונך לשני וחוצה אותו, בלי לחצות את עצמו בהכרח.',
      wrongSay: 'אל תעתיק את תכונות המקבילית או המעוין. בדוק איזה אלכסון נחצה ומה מראים 3 ו־5.',
      opts: [
        { t: m('BO = DO') + ' וגם ' + m('AC ⟂ BD'), c: true, f: 'נכון. A ו־C שוות־מרחק מ־B ומ־D, לכן AC הוא האנך האמצעי ל־BD.' },
        { t: m('AO = OC') + ' וגם ' + m('BO = DO'), f: 'BD אכן נחצה, אך AC לא: נתון ' + m('AO = 3 ≠ 5 = OC') + '. שני האלכסונים אינם חייבים לחצות זה את זה בדלתון.' },
        { t: m('AO = OC') + ' וגם ' + m('AC ⟂ BD'), f: 'המאונכות נכונה, אבל ' + m('AO = OC') + ' סותר את האורכים 3 ו־5. האלכסון הראשי אינו נחצה בהכרח.' },
        { t: m('AC ∥ BD'), f: 'אלה אלכסונים הנפגשים ב־O, ולא ישרים מקבילים. בתנאי הדלתון הנתונים הם מאונכים.' }
      ],
      hints: ['AC מחבר את קודקודי שני הזוגות השווים. איזה אלכסון הוא חוצה?', 'A ו־C נמצאות על האנך האמצעי ל־BD; לכן ' + m('BO = DO') + ' והמפגש ישר.']
    },
    {
      mode: 'scene', tA: 'שטח משני משולשים',
      sub: 'גרור את B כדי לשנות את BD ולשקף גם את D; אפשר גם בכפתורים ובחיצים. Enter או רווח, או כפתור הבדיקה, בודקים את השטח.',
      tip: 'פצל את הדלתון לאורך BD. לשני המשולשים אותו בסיס, וגבהים שונים של 3 ושל 7 ס״מ. חבר את השטחים.',
      aspect: [W, H], alt: 'דלתון המחולק למשולש כחול עליון ולמשולש ירוק תחתון לאורך BD. AC ניצב ל־BD, AO שווה 3 ו־OC שווה 7. הזזת B משנה את הבסיס סימטרית.',
      cue: 'בנה שטח כולל של ארבעים סמ״ר', cueDone: 'שני המשולשים מסתכמים לשטח המבוקש. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'kiteAreaControls', text: 'סכום הגבהים הוא 10. השטח הוא חצי מכפלת 10 באורך BD; מצא BD שנותן 40.' }, setup: areaScene
    },
    {
      mode: 'quiz', tA: 'איזה זוג זוויות נגדיות שווה?',
      sub: 'בדלתון קמור ABCD נתון ' + m('AB = AD') + ' ו־' + m('BC = CD') + ', וכן ' + m('∠A = 80°') + ' ו־' + m('∠C = 40°') + '. מהי ' + m('∠B') + '?',
      tip: 'רק הזוג המתאים B ו־D חייב להיות שווה כאן. סכום ארבע הזוויות במרובע הוא 360 מעלות.',
      btn: 'המשך ←', win: 'נכון. נשארו 240 מעלות לשתי הזוויות השוות B ו־D, ולכן כל אחת היא 120 מעלות.',
      wrongSay: 'A ו־C אינן זוג הזוויות שחייב להיות שווה כאן. חבר את הנתונות וחלק את הסכום שנותר בין B ובין D.',
      opts: [
        { t: m('80°'), f: 'העתקת את הזווית A. בדלתון הזה הזווית B שווה לזווית D, לא בהכרח לזווית A.' },
        { t: m('40°'), f: 'העתקת את הזווית C. אין כאן תנאי שמחייב שוויון בין B לבין C.' },
        { t: m('240°'), f: 'זהו ' + m('360° − 80° − 40°') + ', הסכום של B ושל D יחד, לא הזווית B לבדה. גם זווית של 240 מעלות אינה פנימית בדלתון קמור.' },
        { t: m('120°'), c: true, f: 'נכון: המשולשים ABC ו־ADC חופפים לפי צלע־צלע־צלע, כולל AC המשותפת, לכן ' + m('∠B = ∠D') + '. מכאן ' + m('(360° − 80° − 40°) ÷ 2 = 120°') + '.' }
      ],
      hints: ['זוגות הצלעות והשיתוף של AC נותנים חפיפה בין ABC לבין ADC, ומכאן B ו־D שוות.', 'חסר סכום של ' + m('240°') + ' לשתי הזוויות השוות; קח חצי ממנו.']
    },
    {
      mode: 'quiz', tA: 'מוצאים אלכסון מתוך שטח',
      sub: 'שטח דלתון קמור הוא ' + m('54') + ' סמ״ר. האלכסון הראשי באורך ' + m('12') + ' ס״מ. מה אורך האלכסון האחר?',
      tip: 'האלכסונים מאונכים, לכן השטח הוא חצי מכפלתם. שחזר תחילה את המכפלה המלאה.',
      btn: 'לסיכום ←', win: 'נכון. מכפלת האלכסונים היא 108, ולכן האלכסון האחר הוא 9 ס״מ.',
      wrongSay: 'הנתון 54 הוא שטח, לא מכפלת האלכסונים. צריך תחילה להכפיל בשתיים, ואז לחלק ב־12.',
      opts: [
        { t: m('4.5') + ' ס״מ', f: 'זהו ' + m('54 ÷ 12') + '. שכחת שהשטח הוא רק חצי מכפלת האלכסונים.' },
        { t: m('9') + ' ס״מ', c: true, f: 'נכון: ' + m('2 · 54 = 108') + ', ואז ' + m('108 ÷ 12 = 9') + ' ס״מ. בדיקה: ' + m('12 · 9 ÷ 2 = 54') + ' סמ״ר.' },
        { t: m('108') + ' ס״מ', f: 'זהו ' + m('2 · 54') + ', ערך מכפלת האלכסונים, שיחידותיו סמ״ר. עוד צריך לחלק באורך 12 ס״מ.' },
        { t: m('18') + ' ס״מ', f: 'זהו ' + m('4 · 54 ÷ 12') + '. לקחת פעמיים את האלכסון הנכון; בנוסחה מכפילים את השטח בשתיים רק פעם אחת.' }
      ],
      hints: ['כתוב ' + m('54 = 12 · BD ÷ 2') + '.', 'כפל בשתיים נותן ' + m('108 = 12 · BD') + '; חלק ב־12.']
    },
    {
      mode: 'finish', tA: 'חקרת את הדלתון',
      sub: 'זוגות סמוכים, אלכסון ראשי, זוג זוויות נגדיות מתאים ושטח משני משולשים.',
      tip: 'כל הכבוד. בדלתון חשוב לזהות את הזוגות ואת האלכסון הראשי; לא כל תכונת מעוין או מקבילית עוברת אליו.',
      finalLead: 'בדלתון קמור ABCD עם AB = AD ו־BC = CD, ואם O מפגש האלכסונים:',
      formula: m('AB = AD · BC = CD') + '\nהאלכסון הראשי AC: ' + m('AC ⟂ BD · BO = DO') + '. AC אינו נחצה בהכרח.\nהזוויות המתאימות: ' + m('∠B = ∠D') + '.\nשטח: ' + m('S = AC · BD ÷ 2') + ', כי AO ו־CO הם גבהים לבסיס BD.',
      cue: 'אפשר לשחק שוב ולנמק כל תכונה', btn: 'שחק שוב ↻'
    }
  ];

  window.NoamGame.boot({
    slug: 'kite-properties-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'זוגות צלעות סמוכות והיקף', math: '2 · (5 + 8) = 26' },
      { step: 4, name: 'תכונות האלכסון הראשי', math: 'AC ⟂ BD · BO = DO' },
      { step: 6, name: 'זוג הזוויות הנגדיות המתאים', math: '(360° − 80° − 40°) ÷ 2 = 120°' },
      { step: 7, name: 'שטח וחילוץ אלכסון', math: 'BD = 2 · 54 ÷ 12 = 9' }
    ]
  });
}());
