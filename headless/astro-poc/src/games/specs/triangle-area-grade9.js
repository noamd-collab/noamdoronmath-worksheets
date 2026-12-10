/** כיתה ט׳ נושא 27 וכיתה ז׳ נושא 19: שטח משולש — בסיס וגובה, ומרובע שאלכסוניו מאונכים. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 330, GOOD = '#1d7a46', WARM = '#b45309';

  function clamp(value, low, high) { return Math.max(low, Math.min(high, Math.round(value))); }
  function attrs(node, values) {
    Object.keys(values).forEach(function (key) { node.setAttribute(key, String(values[key])); });
  }
  function label(id, x, y, value, size, colour) {
    return '<text id="' + id + '" x="' + x + '" y="' + y + '" direction="ltr" text-anchor="middle"'
      + ' font-family="Heebo, sans-serif" font-weight="700" font-size="' + (size || 18) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function slider(id, title, low, high, value, orientation) {
    return '<g id="' + id + '" class="taHandle" tabindex="0" role="slider" aria-label="' + title + '"'
      + ' aria-valuemin="' + low + '" aria-valuemax="' + high + '" aria-valuenow="' + value + '"'
      + ' aria-orientation="' + orientation + '" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="taDot" r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function controlBox(ctx, title, minusId, plusId, minusLabel, plusLabel, help) {
    // Group (rather than img) exposes the focusable SVG slider to assistive technology.
    ctx.svg.setAttribute('role', 'group');
    return ctx.extra('<style>.taHandle:focus-visible{outline:none}.taHandle:focus-visible .taDot{stroke:#b45309;stroke-width:6}'
      + '#sceneExtra button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #b45309;outline-offset:3px}'
      + '#sceneExtra .taControls{display:flex;justify-content:center;align-items:center;gap:10px;flex-wrap:wrap}'
      + '#sceneExtra .taControls button{min-width:48px;min-height:48px;border:2px solid var(--main);border-radius:10px;background:#fff;color:var(--ink);font:inherit}'
      + '#sceneExtra .taStatus{padding:8px;text-align:center;overflow-wrap:anywhere}</style>'
      + '<div class="taStatus"><b>' + title + '</b></div><div class="taControls" dir="ltr">'
      + '<button type="button" id="' + minusId + '" aria-label="' + minusLabel + '">−</button>'
      + '<bdi data-value class="math" aria-live="polite" style="min-width:56px"></bdi>'
      + '<button type="button" id="' + plusId + '" aria-label="' + plusLabel + '">+</button></div>'
      + '<div class="taStatus">' + help + '</div><div class="taStatus" data-status role="status" aria-live="polite"></div>');
  }
  function sceneButton(ctx, id, title, action, ghost) {
    var node = ctx.button(title, action, { id: id, target: id, ghost: !!ghost });
    node.style.minHeight = '48px'; node.style.minWidth = '48px';
    node.style.maxWidth = '100%'; node.style.whiteSpace = 'normal';
    node.setAttribute('aria-label', title);
    return node;
  }
  function keyboardSlider(node, getValue, setValue, low, high, confirm, vertical) {
    node.addEventListener('keydown', function (event) {
      var delta = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
      // For a horizontal geometric position, down/right advance, up/left retreat.
      if (!vertical) delta = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
      if (delta) { event.preventDefault(); setValue(getValue() + delta); }
      else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); setValue(event.key === 'Home' ? low : high);
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault(); confirm();
      }
    });
  }
  function completed(ctx, message) {
    ctx.note(message, 'good'); ctx.sfx('correct'); ctx.solved();
  }

  function perpendicularScene(ctx) {
    // A=(0,0), B=(12,0), C=(6,8): AC=BC=10, altitude=8, area=48.
    var foot = 2, done = false, x0 = 80, bottom = 245, cx = 200, cy = 85;
    ctx.draw('<polygon points="80,245 320,245 200,85" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<line x1="80" y1="245" x2="320" y2="245" stroke="' + PAL.main + '" stroke-width="4"/>'
      + '<line id="taCandidate" x1="200" y1="85" x2="120" y2="245" stroke="' + WARM + '" stroke-width="3" stroke-dasharray="6 4"/>'
      + '<path id="taRightAngle" d="M200 230 h15 v15" fill="none" stroke="' + GOOD + '" stroke-width="2.5" visibility="hidden"/>'
      + label('taA', 64, 267, 'A') + label('taB', 337, 267, 'B') + label('taC', 200, 61, 'C')
      + label('taDLabel', 120, 283, 'D') + label('taBaseLabel', 200, 312, 'AB = 12')
      + label('taSideLabel', 127, 159, 'AC = 10', 15) + label('taHeightLabel', 241, 172, '', 17, GOOD)
      + slider('taFoot', 'נקודת D על הבסיס; חיצים מזיזים, Enter או Space בודקים מאונכות', 0, 12, foot, 'horizontal'));
    var handle = ctx.el('taFoot');
    var box = controlBox(ctx, 'מיקום D מן הקודקוד A, בס״מ', 'taFootMinus', 'taFootPlus',
      'הזז את D סנטימטר אחד שמאלה', 'הזז את D סנטימטר אחד ימינה',
      'גרור את D, השתמש בכפתורי − ו־+, או בחר בידית עם Tab והזז בחיצים. Enter או Space בידית, או כפתור הבדיקה, בודקים את הגובה.');
    ctx.register('taFootControls', box);
    function renderFoot() {
      var dx = x0 + 20 * foot, perpendicular = foot === 6;
      attrs(handle, { transform: 'translate(' + dx + ' ' + bottom + ')', 'aria-valuenow': foot,
        'aria-valuetext': 'מרחק AD הוא ' + foot + ' סנטימטרים; ' + (perpendicular ? 'CD מאונך לבסיס' : 'CD אינו מאונך לבסיס') });
      attrs(ctx.el('taCandidate'), { x2: dx, stroke: perpendicular ? GOOD : WARM });
      attrs(ctx.el('taDLabel'), { x: dx });
      ctx.el('taRightAngle').setAttribute('visibility', perpendicular ? 'visible' : 'hidden');
      ctx.el('taHeightLabel').textContent = perpendicular ? 'h = 8' : '';
      box.querySelector('[data-value]').textContent = String(foot);
      box.querySelector('[data-status]').textContent = perpendicular ? 'CD מאונך ל־AB. בדוק כדי לאשר את הגובה.' : 'הקטע CD משופע; עדיין אינו הגובה לבסיס AB.';
      ctx.caption(m('AB = 12') + ' · ' + (perpendicular ? m('CD = 8') : 'חפש קטע מאונך לבסיס'));
    }
    function setFoot(value) { if (done) return; foot = clamp(value, 0, 12); renderFoot(); }
    function checkFoot() {
      if (done) return;
      if (foot !== 6) {
        ctx.sfx('error'); ctx.note('CD אינו מאונך ל־AB. אורך של קטע משופע אינו הגובה לבסיס הזה. הזז את D עד שיופיע סימון זווית ישרה.'); return;
      }
      done = true;
      ctx.caption(m('S = 12 · 8 ÷ 2 = 48'));
      completed(ctx, 'נכון: CD יוצא מהקודקוד C ומאונך ל־AB. הגובה הוא 8 ס״מ, לא הצלע AC שאורכה 10 ס״מ. שטח המשולש הוא ' + m('48') + ' סמ״ר.');
      box.querySelector('[data-status]').textContent = 'גובה מאונך אושר; שטח המשולש 48 סמ״ר.';
    }
    box.querySelector('#taFootMinus').addEventListener('click', function () { setFoot(foot - 1); });
    box.querySelector('#taFootPlus').addEventListener('click', function () { setFoot(foot + 1); });
    sceneButton(ctx, 'taFootCheck', 'בדוק: האם CD הוא הגובה לבסיס AB?', checkFoot);
    keyboardSlider(handle, function () { return foot; }, setFoot, 0, 12, checkFoot, false);
    ctx.drag(handle, { move: function (x) { setFoot((x - x0) / 20); }, end: checkFoot });
    renderFoot();
    ctx.note('כל המידות בס״מ. הבסיס AB הוא 12 והמרחק המאונך מ־C לישר AB הוא 8. מקם את D כך ש־CD אכן יהיה הגובה; קטע משופע לא מתאים.');
  }

  function externalHeightScene(ctx) {
    // A=(0,0), B=(9,0), C=(-3,h), D=(-3,0); angle A is obtuse for every h>0.
    var height = 3, done = false, bottom = 245;
    ctx.draw('<line x1="60" y1="245" x2="140" y2="245" stroke="' + WARM + '" stroke-width="2.5" stroke-dasharray="6 4"/>'
      + '<polygon id="taObtuseBody" points="140,245 320,245 80,185" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<line x1="140" y1="245" x2="320" y2="245" stroke="' + PAL.main + '" stroke-width="4"/>'
      + '<line id="taOutsideHeight" x1="80" y1="185" x2="80" y2="245" stroke="' + GOOD + '" stroke-width="3" stroke-dasharray="6 4"/>'
      + '<path d="M80 230 h15 v15" fill="none" stroke="' + GOOD + '" stroke-width="2.5"/>'
      + label('taOutsideA', 140, 277, 'A') + label('taOutsideB', 335, 265, 'B')
      + label('taOutsideC', 80, 160, 'C') + label('taOutsideD', 80, 280, 'D')
      + label('taOutsideBase', 232, 311, 'AB = 9') + label('taExtension', 110, 222, '3', 15, WARM)
      + label('taOutsideHLabel', 48, 212, 'h = 3', 15, GOOD)
      + slider('taHeight', 'הגובה החיצוני CD בסנטימטרים; למעלה מגדיל, למטה מקטין; Enter או Space בודקים שטח', 2, 8, height, 'vertical'));
    var handle = ctx.el('taHeight');
    var box = controlBox(ctx, 'גובה חיצוני CD בס״מ — יעד השטח: 27 סמ״ר', 'taHeightMinus', 'taHeightPlus',
      'הקטן את הגובה החיצוני בסנטימטר', 'הגדל את הגובה החיצוני בסנטימטר',
      'גרור את C למעלה או למטה, שנה גובה בכפתורים, או בחר בידית עם Tab והשתמש בחיצים. Enter או Space, או כפתור הבדיקה, בודקים את השטח.');
    ctx.register('taHeightControls', box);
    function renderHeight() {
      var top = bottom - 20 * height, area = 9 * height / 2;
      attrs(ctx.el('taObtuseBody'), { points: '140,245 320,245 80,' + top });
      attrs(ctx.el('taOutsideHeight'), { y1: top });
      attrs(ctx.el('taOutsideC'), { y: top - 25 });
      attrs(ctx.el('taOutsideHLabel'), { y: (top + bottom) / 2 + 5 });
      ctx.el('taOutsideHLabel').textContent = 'h = ' + height;
      attrs(handle, { transform: 'translate(80 ' + top + ')', 'aria-valuenow': height,
        'aria-valuetext': 'גובה חיצוני ' + height + ' סנטימטרים; שטח ' + area + ' סנטימטרים רבועים; D מחוץ לקטע AB' });
      box.querySelector('[data-value]').textContent = String(height);
      box.querySelector('[data-status]').textContent = 'השטח כעת ' + area + ' סמ״ר. D על המשך הבסיס, משמאל ל־A; אורך AB נשאר 9 ס״מ.';
      ctx.caption(m('S = 9 · ' + height + ' ÷ 2 = ' + area));
    }
    function setHeight(value) { if (done) return; height = clamp(value, 2, 8); renderHeight(); }
    function checkHeight() {
      if (done) return;
      var area = 9 * height / 2;
      if (area !== 27) {
        ctx.sfx('error'); ctx.note('השטח כרגע ' + m(String(area)) + ' סמ״ר, ולא 27. כדי לחלץ גובה מן השטח: כופלים את השטח בשתיים ואז מחלקים בבסיס 9. אין להוסיף לבסיס את AD.'); return;
      }
      done = true;
      ctx.caption(m('h = 2 · 27 ÷ 9 = 6'));
      completed(ctx, 'מצאת גובה חיצוני של 6 ס״מ. CD יוצא מ־C ומאונך לישר AB, גם כאשר D על המשך הבסיס. בחישוב משתמשים ב־AB בלבד: ' + m('9 · 6 ÷ 2 = 27') + ' סמ״ר.');
      box.querySelector('[data-status]').textContent = 'אושר: גובה חיצוני 6 ס״מ נותן שטח 27 סמ״ר; הבסיס הוא AB ולא DB.';
    }
    box.querySelector('#taHeightMinus').addEventListener('click', function () { setHeight(height - 1); });
    box.querySelector('#taHeightPlus').addEventListener('click', function () { setHeight(height + 1); });
    sceneButton(ctx, 'taHeightCheck', 'בדוק: האם השטח הוא 27 סמ״ר?', checkHeight);
    keyboardSlider(handle, function () { return height; }, setHeight, 2, 8, checkHeight, true);
    ctx.drag(handle, { move: function (x, y) { setHeight((bottom - y) / 20); }, end: checkHeight });
    renderHeight();
    ctx.note('במודל הזה המשולש קהה בזווית A: C נמצא משמאל ל־A ומעל הישר AB. נתון ' + m('AB = 9') + ' ס״מ ושטח יעד 27 סמ״ר. חשב את הגובה החיצוני ואז קבע אותו בשרטוט.');
  }

  function equalAreaScene(ctx) {
    // Shared base 12, apex constrained to y=6: every nondegenerate triangle has area 36.
    var position = 6, insideSeen = false, outsideSeen = false, done = false;
    ctx.draw('<line x1="40" y1="125" x2="362" y2="125" stroke="' + WARM + '" stroke-width="2" stroke-dasharray="7 5"/>'
      + '<line x1="40" y1="245" x2="362" y2="245" stroke="' + PAL.line + '" stroke-width="2" stroke-dasharray="7 5"/>'
      + '<polygon points="80,245 320,245 140,125" fill="none" stroke="' + WARM + '" stroke-width="2.5" stroke-dasharray="7 5"/>'
      + '<polygon id="taMovingTriangle" points="80,245 320,245 200,125" fill="' + PAL.soft + '" fill-opacity=".7" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<line x1="80" y1="245" x2="320" y2="245" stroke="' + PAL.main + '" stroke-width="4"/>'
      + '<line id="taSharedH" x1="200" y1="125" x2="200" y2="245" stroke="' + GOOD + '" stroke-width="3" stroke-dasharray="5 4"/>'
      + '<path id="taSharedRight" d="M200 230 h15 v15" fill="none" stroke="' + GOOD + '" stroke-width="2.5"/>'
      + label('taSharedA', 80, 281, 'A') + label('taSharedB', 320, 281, 'B')
      + label('taReferenceC', 140, 65, 'C₀', 17, WARM) + label('taMovingC', 200, 101, 'C')
      + label('taSharedD', 200, 269, 'D') + label('taSharedBase', 200, 311, 'AB = 12')
      + label('taSharedHeight', 232, 189, 'h = 6', 16, GOOD)
      + label('taParallelTop', 332, 83, 'ℓ ∥ AB', 15, WARM)
      + slider('taApex', 'מיקום הקודקוד C על ישר מקביל לבסיס; חיצים מזיזים, Enter או Space רושמים מדידה', -1, 13, position, 'horizontal'));
    var handle = ctx.el('taApex');
    var box = controlBox(ctx, 'מיקום C ביחס ל־A, בס״מ — הגובה תמיד 6', 'taApexMinus', 'taApexPlus',
      'הזז את C סנטימטר שמאלה על הישר המקביל', 'הזז את C סנטימטר ימינה על הישר המקביל',
      'גרור את C לאורך הישר המקביל, השתמש בכפתורים או בחיצים לאחר Tab לידית. Home מעביר לקצה השמאלי. Enter או Space בידית, או כפתור מדידה, רושמים תצפית.');
    ctx.register('taApexControls', box);
    function renderApex() {
      var x = 80 + 20 * position, external = position < 0 || position > 12;
      attrs(ctx.el('taMovingTriangle'), { points: '80,245 320,245 ' + x + ',125' });
      attrs(ctx.el('taSharedH'), { x1: x, x2: x });
      attrs(ctx.el('taSharedRight'), { d: 'M' + x + ' 230 h15 v15' });
      attrs(ctx.el('taMovingC'), { x: x }); attrs(ctx.el('taSharedD'), { x: x });
      attrs(ctx.el('taSharedHeight'), { x: x + (position > 10 ? -34 : 34) });
      attrs(handle, { transform: 'translate(' + x + ' 125)', 'aria-valuenow': position,
        'aria-valuetext': 'מיקום ' + position + ' סנטימטרים יחסית ל־A; גובה ' + (external ? 'חיצוני' : 'על הבסיס') + ' 6; שטח 36 סנטימטרים רבועים' });
      box.querySelector('[data-value]').textContent = String(position);
      box.querySelector('[data-status]').textContent = 'שטח 36 סמ״ר בכל מיקום. מדידה עם גובה פנימי: ' + (insideSeen ? 'נרשמה' : 'טרם נרשמה')
        + '. מדידה עם גובה חיצוני: ' + (outsideSeen ? 'נרשמה' : 'טרם נרשמה') + '.';
      ctx.caption(m('S = 12 · 6 ÷ 2 = 36'));
    }
    function setApex(value) { if (done) return; position = clamp(value, -1, 13); renderApex(); }
    function recordArea() {
      if (done) return;
      if (position > 0 && position < 12) insideSeen = true;
      else if (position < 0 || position > 12) outsideSeen = true;
      else { ctx.note('כאן D בקצה הבסיס. לצורך ההשוואה רשום מדידה בתוך הקטע AB וגם מחוץ לקטע.'); return; }
      renderApex(); ctx.sfx('click');
      ctx.note(insideSeen && outsideSeen ? 'שתי המדידות נרשמו: 36 סמ״ר גם עם גובה פנימי וגם עם גובה חיצוני. עכשיו בחר נימוק מלא.'
        : 'נרשמה מדידה בשטח 36 סמ״ר. הזז את C למיקום שבו הגובה ' + (insideSeen ? 'חיצוני' : 'פנימי') + ' ורשום מדידה נוספת.');
    }
    function explainEqualArea() {
      if (done) return;
      if (!insideSeen || !outsideSeen) { ctx.note('ראשית רשום שתי מדידות: אחת כאשר D בתוך AB ואחת כאשר D מחוץ ל־AB. רק אחר כך הסבר את השוויון.'); return; }
      done = true;
      completed(ctx, 'נימוק מלא: לשני המשולשים אותו בסיס AB, וקודקודיהם C ו־C₀ נמצאים על אותו ישר המקביל ל־AB. לכן המרחק המאונך לבסיס שווה — 6 ס״מ — ושניהם בשטח ' + m('12 · 6 ÷ 2 = 36') + ' סמ״ר. אין צורך בחפיפה.');
      box.querySelector('[data-status]').textContent = 'ההשוואה והנימוק הושלמו: בסיס משותף וגובה שווה, גם כשהגובה חיצוני.';
    }
    box.querySelector('#taApexMinus').addEventListener('click', function () { setApex(position - 1); });
    box.querySelector('#taApexPlus').addEventListener('click', function () { setApex(position + 1); });
    sceneButton(ctx, 'taRecordArea', 'רשום מדידה במיקום הנוכחי', recordArea);
    sceneButton(ctx, 'taEqualReason', 'אותו בסיס וקודקודים על ישר מקביל: הגבהים והשטחים שווים', explainEqualArea);
    sceneButton(ctx, 'taCongruentReason', 'אותו שטח מוכיח שהמשולשים חופפים', function () {
      if (done) return; ctx.sfx('error'); ctx.note('שטח שווה אינו מבטיח חפיפה. הקודקוד יכול לנוע לאורך הישר המקביל: הצלעות משתנות, אבל הבסיס והגובה נשארים קבועים.');
    }, true);
    keyboardSlider(handle, function () { return position; }, setApex, -1, 13, recordArea, false);
    ctx.drag(handle, { move: function (x) { setApex((x - 80) / 20); }, end: recordArea });
    renderApex();
    ctx.note('AB הוא בסיס משותף באורך 12 ס״מ. נתון שהישר שעליו C נע מקביל ל־AB ומרוחק ממנו 6 ס״מ. המשולש המקווקו הוא משולש להשוואה. רשום מדידה עם D בתוך AB ומדידה עם D מחוצה לו.');
  }

  function diagonalsScene(ctx) {
    // AC = 10 fixed (horizontal), BD = d vertical, crossing at O at a right angle; area = 10 * d / 2.
    var d = 3, done = false, cy = 165, ox = 180;
    ctx.draw('<rect id="taBox" x="100" y="135" width="200" height="60" fill="none" stroke="' + WARM + '" stroke-width="2" stroke-dasharray="7 5"/>'
      + '<polygon id="taQuad" points="100,165 180,135 300,165 180,195" fill="' + PAL.soft + '" fill-opacity=".8" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<line x1="100" y1="165" x2="300" y2="165" stroke="' + PAL.main + '" stroke-width="3"/>'
      + '<line id="taDiagBD" x1="180" y1="135" x2="180" y2="195" stroke="' + GOOD + '" stroke-width="3"/>'
      + '<path d="M168 165 v-12 h12" fill="none" stroke="' + GOOD + '" stroke-width="2.5"/>'
      + label('taQA', 82, 170, 'A', 17) + label('taQC', 318, 170, 'C', 17)
      + label('taQB', 206, 126, 'B', 17) + label('taQD', 206, 214, 'D', 17)
      + label('taQAC', 200, 316, 'AC = 10', 16) + label('taQBD', 232, 168, 'BD = 3', 15, GOOD)
      + slider('taDiag', 'אורך האלכסון BD בסנטימטרים; למעלה מגדיל, למטה מקטין; Enter או Space בודקים שטח', 2, 12, d, 'vertical'));
    var handle = ctx.el('taDiag');
    var box = controlBox(ctx, 'אורך BD בס״מ — יעד השטח: 30 סמ״ר', 'taDiagMinus', 'taDiagPlus',
      'הקטן את BD בסנטימטר', 'הגדל את BD בסנטימטר',
      'גרור את B, השתמש בכפתורי − ו־+, או Tab לידית וחיצים. Enter, Space או כפתור הבדיקה בודקים.');
    ctx.register('taDiagControls', box);
    function renderDiag() {
      var half = 10 * d, area = 5 * d;
      attrs(ctx.el('taQuad'), { points: '100,165 180,' + (cy - half) + ' 300,165 180,' + (cy + half) });
      attrs(ctx.el('taBox'), { y: cy - half, height: 2 * half });
      attrs(ctx.el('taDiagBD'), { y1: cy - half, y2: cy + half });
      attrs(ctx.el('taQB'), { y: cy - half - 9 }); attrs(ctx.el('taQD'), { y: cy + half + 19 });
      ctx.el('taQBD').textContent = 'BD = ' + d;
      attrs(handle, { transform: 'translate(' + ox + ' ' + (cy - half) + ')', 'aria-valuenow': d,
        'aria-valuetext': 'd = ' + d + '; שטח = ' + area });
      box.querySelector('[data-value]').textContent = String(d);
      box.querySelector('[data-status]').textContent = 'השטח כעת ' + area + ' סמ״ר.';
      ctx.caption(m('S = 10 · ' + d + ' ÷ 2 = ' + area));
    }
    function setD(value) { if (done) return; d = clamp(value, 2, 12); renderDiag(); }
    function checkD() {
      if (done) return;
      if (5 * d !== 30) {
        ctx.sfx('error'); ctx.note('השטח כעת ' + m('10 · ' + d + ' ÷ 2 = ' + (5 * d)) + ', לא 30. אלכסון = פעמיים השטח חלקי האלכסון הידוע.'); return;
      }
      done = true;
      ctx.caption(m('d = 2 · 30 ÷ 10 = 6'));
      completed(ctx, 'נכון: BD = 6 ס״מ. ' + m('10 · 6 ÷ 2 = 30') + ' סמ״ר, חצי מהמלבן החוסם 10 על 6 ששטחו 60.');
      box.querySelector('[data-status]').textContent = 'אושר: BD = 6 נותן שטח 30 סמ״ר.';
    }
    box.querySelector('#taDiagMinus').addEventListener('click', function () { setD(d - 1); });
    box.querySelector('#taDiagPlus').addEventListener('click', function () { setD(d + 1); });
    sceneButton(ctx, 'taDiagCheck', 'בדוק: האם השטח 30?', checkD);
    keyboardSlider(handle, function () { return d; }, setD, 2, 12, checkD, true);
    ctx.drag(handle, { move: function (x, y) { setD((cy - y) / 10); }, end: checkD });
    renderDiag();
    ctx.note('השטח הוא חצי מהמלבן החוסם המקווקו. שנו את BD עד שהשטח 30 סמ״ר.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'שטח משולש — בסיס וגובה עם אליהו',
      sub: 'בוחרים גובה מתאים, מחשבים גם כשהוא חיצוני, ומשווים שטחים בלי להניח חפיפה.',
      tip: 'שלום, אני אליהו. הבסיס והגובה הם זוג: הגובה יוצא מהקודקוד שמול הבסיס ומאונך לישר שעליו הבסיס נמצא.',
      eq: m('S = b · h ÷ 2'),
      note: 'הגובה יכול להגיע לבסיס או להמשכו. מידות הבסיס והגובה באותה יחידת אורך; השטח ביחידות ריבועיות. נתרגל גם מציאת בסיס או גובה מנתון שטח.',
      cue: 'מחפשים מאונכות, לא צלע שנראית מתאימה', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'איזה קטע באמת גובה?',
      sub: 'מקמו את D בגרירה, בכפתורים או בחיצים עד ש־CD מאונך ל־AB. Enter או Space בידית מאשרים את הבחירה.',
      tip: 'הצלע AC היא 10 ס״מ, אבל היא אינה הגובה לבסיס AB. חפשו סימון זווית ישרה בין CD ובין הבסיס.',
      aspect: [W, H], alt: 'משולש ABC בעל בסיס 12 סנטימטרים, גובה 8 וצלע AC באורך 10. נקודת D נעה על AB; הקטע CD נעשה גובה רק כשהוא מאונך לבסיס.',
      cue: 'הזיזו את D ובדקו מאונכות', cueDone: 'הגובה המתאים אושר. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'taFootControls', text: 'חיצים או כפתורים מזיזים את D. כש־CD מאונך, בדקו באמצעות Enter, Space או כפתור הבדיקה.' },
      setup: perpendicularScene
    },
    {
      mode: 'quiz', tA: 'צלע משופעת אינה גובה',
      sub: 'במשולש ABC: ' + m('AB = 15') + ' ס״מ. D בתוך AB, ' + m('CD ⟂ AB') + ', ' + m('CD = 8') + ' ס״מ ו־' + m('AC = 10') + ' ס״מ. מה השטח?',
      tip: 'הבסיס הנבחר הוא AB. השתמשו ב־CD, שיוצא מהקודקוד C ומאונך לבסיס הזה.',
      btn: 'המשך ←', win: 'נכון. 15 כפול הגובה 8, ואז מחצית: 60 סמ״ר.',
      wrongSay: 'בדקו שבחרתם בגובה המאונך לבסיס וגם לקחתם חצי מהמכפלה.',
      opts: [
        { t: m('75') + ' סמ״ר', f: 'השתמשתם בצלע AC: ' + m('15 · 10 ÷ 2 = 75') + '. AC אינה הגובה לבסיס AB; הגובה הוא CD באורך 8.' },
        { t: m('120') + ' סמ״ר', f: 'זו מכפלת הבסיס והגובה: ' + m('15 · 8 = 120') + '. שטח המשולש הוא מחציתה.' },
        { t: m('60') + ' סמ״ר', c: true, f: 'CD מאונך לבסיס AB ולכן הוא הגובה המתאים: ' + m('15 · 8 ÷ 2 = 60') + ' סמ״ר.' },
        { t: m('23') + ' סמ״ר', f: 'חיברתם אורכים: ' + m('15 + 8 = 23') + '. חיבור בסיס וגובה אינו חישוב שטח; צריך מכפלה ואחריה מחצית.' }
      ],
      hints: ['איזה קטע מאונך ל־AB ויוצא מהקודקוד שמולו?', 'השתמשו בגובה 8: כופלים אותו בבסיס 15 ומחלקים את המכפלה בשתיים.']
    },
    {
      mode: 'scene', tA: 'הגובה יוצא מחוץ למשולש',
      sub: 'נתון בסיס 9 ס״מ ושטח יעד 27 סמ״ר. מצאו וקבעו גובה בגרירה, בכפתורים או בחיצים; Enter או Space בודקים.',
      tip: 'במשולש קהה הגובה לבסיס הזה חיצוני. D נמצאת על המשך AB. כדי לחלץ גובה משטח, כופלים את השטח בשתיים ומחלקים בבסיס.',
      aspect: [W, H], alt: 'משולש ABC קהה בזווית A, בסיס AB באורך 9. C ו־D משמאל ל־A, CD מאונך לישר AB. C נע למעלה ולמטה כדי למצוא גובה משטח 27.',
      cue: 'קבעו גובה חיצוני שנותן שטח 27', cueDone: 'הגובה החיצוני נמצא ונבדק. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'taHeightControls', text: 'חשבו: פעמיים השטח חלקי הבסיס. כפתורי הגובה או חץ למעלה יזיזו את C.' },
      setup: externalHeightScene
    },
    {
      mode: 'quiz', tA: 'האם מוסיפים את ההמשך לבסיס?',
      sub: 'במשולש ABC קהה בזווית A: ' + m('AB = 10') + ' ס״מ. D על המשך AB מעבר ל־A, ' + m('AD = 4') + ' ס״מ, ' + m('CD ⟂ AB') + ' ו־' + m('CD = 6') + ' ס״מ. מה שטח ABC?',
      tip: 'הגובה יכול להיות חיצוני, אבל הבסיס נשאר הקטע AB — לא הקטע DB.',
      btn: 'המשך ←', win: 'נכון. גם בגובה חיצוני משתמשים בבסיס המקורי: השטח 30 סמ״ר.',
      wrongSay: 'D על המשך הבסיס. CD הוא הגובה, אך AD אינו נוסף לאורך AB בנוסחת שטח ABC.',
      opts: [
        { t: m('30') + ' סמ״ר', c: true, f: 'CD הוא הגובה לבסיס AB גם כש־D מחוץ למשולש: ' + m('10 · 6 ÷ 2 = 30') + ' סמ״ר.' },
        { t: m('42') + ' סמ״ר', f: 'הוספתם את AD לבסיס: ' + m('(10 + 4) · 6 ÷ 2 = 42') + '. זהו שטח המשולש DBC, לא שטח ABC.' },
        { t: m('12') + ' סמ״ר', f: 'השתמשתם ב־AD במקום ב־AB: ' + m('4 · 6 ÷ 2 = 12') + '. זהו שטח המשולש ADC, שאינו המשולש המבוקש.' },
        { t: m('60') + ' סמ״ר', f: 'כפלתם בסיס בגובה אך לא לקחתם מחצית: ' + m('10 · 6 = 60') + '. הגובה החיצוני אינו מבטל את החילוק בשתיים.' }
      ],
      hints: ['הביטו בשם המשולש המבוקש: ABC. מהו הבסיס שלו?', 'כופלים את AB באורך 10 בגובה CD באורך 6 ולוקחים מחצית; לא מוסיפים את AD.']
    },
    {
      mode: 'scene', tA: 'מרובע שאלכסוניו מאונכים',
      sub: 'ב־ABCD האלכסונים AC ו־BD מאונכים. שנו את BD בגרירה, בכפתורים או בחיצים עד שהשטח 30. Enter או Space בודקים.',
      tip: 'המלבן המקווקו חוסם את המרובע ושטחו d₁ כפול d₂. שטח המרובע חצי ממנו.',
      aspect: [W, H], alt: 'מרובע ABCD שאלכסוניו AC באורך 10 ו־BD נחתכים בזווית ישרה, בתוך מלבן מקווקו. BD משתנה.',
      cue: 'קבעו אורך BD שנותן שטח 30', cueDone: 'אורך האלכסון נמצא ונבדק. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'taDiagControls', text: 'פעמיים השטח חלקי AC. כפתורי − ו־+ או חצים מזיזים את B.' },
      setup: diagonalsScene
    },
    {
      mode: 'quiz', tA: 'שטח מרובע לפי אלכסונים',
      sub: 'במרובע האלכסונים ' + m('14') + ' ו־' + m('6') + ' ס״מ מאונכים זה לזה. מה שטחו?',
      tip: 'מכפלת האלכסונים היא שטח המלבן החוסם. המרובע הוא חצי ממנו.',
      btn: 'המשך ←', win: 'נכון. 14 כפול 6 הם 84, וחצי מזה 42 סמ״ר.',
      wrongSay: 'כופלים את האלכסונים ומחלקים בשתיים פעם אחת.',
      opts: [
        { t: m('84') + ' סמ״ר', f: 'זו מכפלת האלכסונים ' + m('14 · 6 = 84') + ', שטח המלבן החוסם. שטח המרובע הוא חצי ממנה.' },
        { t: m('42') + ' סמ״ר', c: true, f: 'נכון: ' + m('14 · 6 ÷ 2 = 42') + ' סמ״ר.' },
        { t: m('20') + ' סמ״ר', f: 'חיברתם ' + m('14 + 6 = 20') + '. חיבור אורכים אינו נותן שטח.' },
        { t: m('21') + ' סמ״ר', f: 'חילקתם בשתיים פעמיים. מחלקים פעם אחת: ' + m('84 ÷ 2 = 42') + '.' }
      ],
      hints: ['מה שטח המלבן החוסם?', 'קחו חצי מ־84.']
    },
    {
      mode: 'quiz', tA: 'שטח מעוין',
      sub: 'במעוין האלכסונים ' + m('10') + ' ו־' + m('24') + ' ס״מ והצלע ' + m('13') + ' ס״מ. מה שטחו? (אלכסוני מעוין מאונכים.)',
      tip: 'בשטח לפי אלכסונים משתמשים בשני האלכסונים, לא בצלע.',
      btn: 'המשך ←', win: 'נכון. 10 כפול 24 הם 240, וחצי מזה 120 סמ״ר.',
      wrongSay: 'השתמשו בשני האלכסונים ובחצי.',
      opts: [
        { t: m('240') + ' סמ״ר', f: 'זו מכפלת האלכסונים; השטח הוא חצי: ' + m('120') + '.' },
        { t: m('130') + ' סמ״ר', f: m('13 · 10') + ' משתמש בצלע ובאלכסון. בשטח לפי אלכסונים משתמשים בשני האלכסונים.' },
        { t: m('120') + ' סמ״ר', c: true, f: 'נכון: ' + m('10 · 24 ÷ 2 = 120') + ' סמ״ר.' },
        { t: m('34') + ' סמ״ר', f: m('10 + 24 = 34') + ' הוא חיבור אורכים, לא שטח.' }
      ],
      hints: ['השתמשו בשני האלכסונים.', 'חצי מ־10 כפול 24.']
    },
    {
      mode: 'quiz', tA: 'מוצאים אלכסון מנתון שטח',
      sub: 'שטח מרובע שאלכסוניו מאונכים הוא ' + m('60') + ' סמ״ר ואחד האלכסונים ' + m('8') + ' ס״מ. מה אורך האלכסון השני?',
      tip: 'מכפלת האלכסונים היא פעמיים השטח.',
      btn: 'המשך ←', win: 'נכון. פעמיים 60 הם 120; חלקי 8 נותן 15 ס״מ.',
      wrongSay: 'כופלים את השטח בשתיים ואז מחלקים באלכסון הידוע.',
      opts: [
        { t: m('7.5') + ' ס״מ', f: m('60 ÷ 8 = 7.5') + ' שוכח להכפיל את השטח בשתיים.' },
        { t: m('30') + ' ס״מ', f: m('60 ÷ 2 = 30') + ' מתעלם מהאלכסון הנתון.' },
        { t: m('52') + ' ס״מ', f: m('60 − 8') + ' אינה פעולה לבידוד אלכסון; אי אפשר לחסר אורך משטח.' },
        { t: m('15') + ' ס״מ', c: true, f: 'נכון: ' + m('2 · 60 ÷ 8 = 15') + '. בדיקה: ' + m('8 · 15 ÷ 2 = 60') + '.' }
      ],
      hints: ['פעמיים השטח הוא המכפלה.', 'חלקו 120 ב־8.']
    },
    {
      mode: 'quiz', tA: 'משולש מול מרובע',
      sub: 'משולש בסיסו ' + m('10') + ' וגובהו ' + m('8') + '. מרובע אלכסוניו המאונכים ' + m('10') + ' ו־' + m('8') + '. איזה משפט נכון?',
      tip: 'בשתי הצורות מחשבים מכפלה של שתי מידות ומחלקים בשתיים.',
      btn: 'המשך ←', win: 'נכון. בשניהם 10 כפול 8 חלקי 2: 40 סמ״ר.',
      wrongSay: 'חשבו את שני השטחים בנפרד ואז השוו.',
      opts: [
        { t: 'שטח המרובע כפול משטח המשולש', f: '80 הוא שטח המלבן החוסם; שטח המרובע הוא חצי ממנו, 40.' },
        { t: 'שטח המשולש גדול יותר', f: 'בשניהם מחלקים בשתיים: 40 מול 40.' },
        { t: 'השטחים שווים, 40 סמ״ר כל אחד', c: true, f: 'נכון: ' + m('10 · 8 ÷ 2 = 40') + ' בשניהם.' },
        { t: 'אי אפשר להשוות בלי לדעת את הצלעות', f: 'בכל צורה די בשתי מידות: בסיס וגובה, או שני אלכסונים.' }
      ],
      hints: ['חשבו כל שטח לחוד.', 'בשניהם 80 ÷ 2.']
    },
    {
      mode: 'scene', tA: 'הצורה משתנה, השטח לא',
      sub: 'הזיזו את C בגרירה, בכפתורים או בחיצים על הישר המקביל לבסיס. רשמו שתי מדידות עם Enter, Space או הכפתור, ואז נמקו.',
      tip: 'אותו בסיס וקודקודים על ישר מקביל לבסיס נותנים אותו גובה. בדקו גם מיקום שבו הגובה חיצוני; אין צורך שהמשולשים יהיו חופפים.',
      aspect: [W, H], alt: 'שני משולשים חולקים את AB באורך 12. הקודקודים C ו־C₀ על ישר מקביל לבסיס במרחק 6. C נע אופקית והגובה נשאר 6 גם מחוץ לבסיס.',
      cue: 'רשמו מדידה פנימית וחיצונית ובחרו נימוק', cueDone: 'שתי המדידות והנימוק אושרו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'taApexControls', text: 'רשמו מדידה בתוך הבסיס, העבירו את C שמאלה מעבר ל־A ורשמו שוב. אחר כך בחרו נימוק.' },
      setup: equalAreaScene
    },
    {
      mode: 'quiz', tA: 'מוצאים בסיס מנתון שטח',
      sub: 'שטח משולש הוא ' + m('48') + ' סמ״ר. הגובה המאונך לבסיס הנבחר הוא ' + m('8') + ' ס״מ. מה אורך הבסיס הזה?',
      tip: 'מכפלת הבסיס והגובה היא פעמיים שטח המשולש. מצאו קודם את המכפלה ואז חלקו בגובה.',
      btn: 'המשך ←', win: 'נכון. פעמיים 48 הם 96; חלקי הגובה 8 נותן בסיס 12 ס״מ.',
      wrongSay: 'נוסחת המשולש כוללת מחצית. כדי לחלץ בסיס, כופלים שטח בשתיים ומחלקים בגובה.',
      opts: [
        { t: m('6') + ' ס״מ', f: 'חישבתם ' + m('48 ÷ 8 = 6') + ' ושכחתם להכפיל את השטח בשתיים. בסיס 6 וגובה 8 נותנים שטח 24, לא 48.' },
        { t: m('384') + ' ס״מ', f: 'כפלתם שטח בגובה: ' + m('48 · 8 = 384') + '. למציאת בסיס צריך לחלק את פעמיים השטח בגובה.' },
        { t: m('40') + ' ס״מ', f: 'חיסרתם גובה משטח: ' + m('48 − 8 = 40') + '. זו אינה הפעולה שמבודדת בסיס, וגם אי אפשר לחסר יחידות אורך מיחידות שטח.' },
        { t: m('12') + ' ס״מ', c: true, f: 'נכון: ' + m('b = 2 · 48 ÷ 8 = 12') + ' ס״מ. בדיקה בנוסחת השטח: ' + m('12 · 8 ÷ 2 = 48') + ' סמ״ר.' }
      ],
      hints: ['הכפילו את שני אגפי נוסחת השטח בשתיים כדי לקבל בסיס כפול גובה.', 'פעמיים השטח הוא 96. חלקו 96 בגובה 8 כדי לקבל את הבסיס.']
    },
    {
      mode: 'quiz', tA: 'אותו שטח — באילו תנאים?',
      sub: 'משולשים ABC ו־ABD חולקים את הבסיס AB. C ו־D נמצאים על אותו ישר המקביל ל־AB ומרוחק ממנו מרחק חיובי. מה בהכרח נכון?',
      tip: 'המרחק המאונך בין ישרים מקבילים קבוע. לכן לשני המשולשים אותו גובה לבסיס המשותף.',
      btn: 'לסיכום ←', win: 'נכון. בסיס משותף וגבהים שווים מבטיחים שטחים שווים — לא חפיפה או היקפים שווים.',
      wrongSay: 'תנועת הקודקוד על הישר המקביל שומרת על הגובה, אבל לא חייבת לשמור על אורכי הצלעות.',
      opts: [
        { t: 'המשולשים בהכרח חופפים', f: 'לא בהכרח. אורכי הצלעות יכולים להשתנות כשהקודקוד נע לאורך הישר המקביל. שטח שווה אינו מספיק להוכחת חפיפה.' },
        { t: 'שטחי המשולשים שווים', c: true, f: 'נכון. הבסיס AB משותף, והגבהים שווים למרחק המאונך הקבוע בין שני הישרים המקבילים. לכן מחצית בסיס כפול גובה שווה בשניהם.' },
        { t: 'היקפי המשולשים בהכרח שווים', f: 'הבסיס והגובה נשמרים, אך הצלעות המשופעות יכולות להשתנות. למשל במודל בסיס 12 וגובה 6, קודקוד מעל האמצע וקודקוד מעל קצה נותנים היקפים שונים.' },
        { t: 'אי אפשר לקבוע דבר בלי לדעת את הצלעות המשופעות', f: 'אפשר לקבוע שוויון שטחים: די בבסיס המשותף ובגובה השווה. אורכי הצלעות המשופעות אינם נחוצים להשוואת השטחים.' }
      ],
      hints: ['האם הזזת קודקוד על ישר מקביל משנה את המרחק המאונך לבסיס?', 'בכל משולש השטח הוא מחצית בסיס כפול גובה; כאן שני הגורמים זהים בשניהם.']
    },
    {
      mode: 'finish', tA: 'בסיס וגובה — זוג מנצח',
      sub: 'בחרתם גובה מאונך, חישבתם עם גובה חיצוני, חילצתם מידות, חישבתם שטח לפי אלכסונים והשוויתם שטחים.',
      tip: 'כל הכבוד. תמיד התאימו את הגובה לבסיס הנבחר. אותו שטח אינו מחייב אותה צורה או אותו היקף.',
      cue: 'אפשר לחזור ולחקור שוב', btn: 'שחקו שוב ↻',
      finalLead: 'במשולש לא מנוון, b הוא הבסיס ו־h הוא המרחק המאונך מהקודקוד שמולו לישר הבסיס; שניהם חיוביים ונמדדים באותה יחידה. השטח ביחידות ריבועיות.',
      formula: m('S = b · h ÷ 2') + ' · ' + m('b = 2S ÷ h') + ' · ' + m('h = 2S ÷ b')
        + ' · בסיסים שווים וגבהים מתאימים שווים מבטיחים שטחים שווים, גם בגובה חיצוני.'
        + ' · במרובע שאלכסוניו מאונכים: ' + m('S = d₁ · d₂ ÷ 2') + '.'
    }
  ];

  window.NoamGame.boot({
    slug: 'triangle-area-grade9',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'בחירת גובה מאונך וחישוב שטח', math: '15 · 8 ÷ 2 = 60' },
      { step: 4, name: 'חישוב עם גובה חיצוני', math: '10 · 6 ÷ 2 = 30' },
      { step: 6, name: 'שטח מרובע שאלכסוניו מאונכים', math: 'S = d₁ · d₂ ÷ 2' },
      { step: 7, name: 'שטח מעוין לפי אלכסונים', math: '10 · 24 ÷ 2 = 120' },
      { step: 8, name: 'חילוץ אלכסון משטח', math: 'd₂ = 2S ÷ d₁' },
      { step: 9, name: 'השוואת משולש ומרובע לפי שטח', math: '10 · 8 ÷ 2 = 40' },
      { step: 11, name: 'חילוץ בסיס או גובה משטח', math: 'b = 2S ÷ h' },
      { step: 12, name: 'השוואת שטחים לפי בסיס וגובה', math: 'b₁ = b₂, h₁ = h₂ ⇒ S₁ = S₂' }
    ]
  });
}());
