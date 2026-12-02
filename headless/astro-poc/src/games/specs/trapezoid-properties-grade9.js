/** הטרפז — בסיסים, זוויות, שוקיים, אלכסונים וגובה; כיתה ט׳, נושא 39. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 320, U = 20;
  var GOOD = '#166534', WARM = '#b45309', MUTED = '#475569';

  function clamp(n, low, high) { return Math.max(low, Math.min(high, n)); }
  function attrs(node, values) {
    Object.keys(values).forEach(function (key) { node.setAttribute(key, String(values[key])); });
  }
  function label(id, x, y, value, size, colour) {
    return '<text id="' + id + '" x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 16) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function handle(id, title, low, high, value) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + title + '" aria-orientation="horizontal" aria-valuemin="' + low
      + '" aria-valuemax="' + high + '" aria-valuenow="' + value + '" style="cursor:grab">'
      + '<circle r="40" fill="transparent" pointer-events="all"/><circle class="trapDot" r="10" fill="' + PAL.main + '" stroke="#fff" stroke-width="3" pointer-events="none"/></g>';
  }
  function focusStyle() {
    return '<style>#sceneSvg [role="slider"]:focus-visible{outline:none}#sceneSvg [role="slider"]:focus-visible .trapDot{stroke:#b45309;stroke-width:6}</style>';
  }
  function controlStyle() {
    return '<style>#sceneExtra button,#sceneRow button{min-width:44px;min-height:44px}#sceneExtra button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #b45309;outline-offset:3px}.trapRead{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;text-align:center;margin:10px 0}.trapRead>div{padding:8px;border:1px solid ' + PAL.line + ';border-radius:10px;background:#fff}.trapRead b{display:block;font-size:13px}.trapRead bdi{font-size:16px}.trapHelp{font-size:13px;line-height:1.7;text-align:center;margin:8px 0}</style>';
  }
  function stepper(prefix, title, symbol) {
    return '<div class="stepper" dir="ltr"><div class="unit" dir="ltr" style="gap:7px;padding:6px">'
      + '<bdi class="math var">' + symbol + '</bdi><button type="button" id="' + prefix + 'Minus" aria-label="הקטן את ' + title + '">−</button>'
      + '<bdi class="math var" data-value="' + prefix + '" aria-live="polite" style="min-width:30px"></bdi>'
      + '<button type="button" id="' + prefix + 'Plus" aria-label="הגדל את ' + title + '">+</button></div></div>';
  }
  function buttons(ctx, box, prefix, getValue, setValue, low, high) {
    box.querySelector('#' + prefix + 'Minus').addEventListener('click', function () { setValue(getValue() - 1); });
    box.querySelector('#' + prefix + 'Plus').addEventListener('click', function () { setValue(getValue() + 1); });
    return function () {
      box.querySelector('[data-value="' + prefix + '"]').textContent = String(getValue());
      box.querySelector('#' + prefix + 'Minus').disabled = getValue() === low;
      box.querySelector('#' + prefix + 'Plus').disabled = getValue() === high;
    };
  }
  function keyboard(node, getValue, setValue, low, high, confirm) {
    node.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (delta) { event.preventDefault(); setValue(getValue() + delta); }
      else if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); setValue(event.key === 'Home' ? low : high); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); confirm(); }
    });
  }
  function confirmation(ctx, text, id, action) {
    var buttonNode = ctx.button(text, action, { id: id, target: id });
    buttonNode.setAttribute('aria-label', text);
    buttonNode.style.minHeight = '48px';
    buttonNode.style.maxWidth = '100%';
    buttonNode.style.whiteSpace = 'normal';
    return buttonNode;
  }
  function polygonPoints(t, h, longBase, shortBase) {
    return '60,250 ' + (60 + longBase * U) + ',250 ' + (60 + (t + shortBase) * U) + ',' + (250 - h * U) + ' ' + (60 + t * U) + ',' + (250 - h * U);
  }
  function parallelMarks() {
    return '<g fill="none" stroke="' + GOOD + '" stroke-width="3" pointer-events="none"><path id="bottomParallel" d="M194 244 L201 250 L194 256"/><path id="topParallel"/></g>';
  }
  function drawTrapezoid(ctx, t, h, longBase, shortBase) {
    var top = 250 - h * U, d = 60 + t * U, c = d + shortBase * U;
    attrs(ctx.el('trapBody'), { points: polygonPoints(t, h, longBase, shortBase) });
    attrs(ctx.el('topBase'), { x1: d, y1: top, x2: c, y2: top });
    attrs(ctx.el('topParallel'), { d: 'M' + ((d + c) / 2 - 7) + ' ' + (top - 6) + ' l7 6 l-7 6' });
    attrs(ctx.el('DLabel'), { x: d - 13, y: top - 14 });
    attrs(ctx.el('CLabel'), { x: c + 13, y: top - 14 });
    attrs(ctx.el('shortLabel'), { x: (d + c) / 2, y: top - 37 });
  }
  function baseMarkup(longBase, shortBase) {
    return focusStyle()
      + '<polygon id="trapBody" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<line x1="60" y1="250" x2="' + (60 + longBase * U) + '" y2="250" stroke="' + GOOD + '" stroke-width="4"/>'
      + '<line id="topBase" stroke="' + GOOD + '" stroke-width="4"/>' + parallelMarks()
      + label('ALabel', 45, 275, 'A') + label('BLabel', 75 + longBase * U, 275, 'B')
      + label('CLabel', 290, 110, 'C') + label('DLabel', 90, 110, 'D')
      + label('longLabel', 60 + longBase * U / 2, 296, 'AB = ' + longBase, 17, GOOD)
      + label('shortLabel', 190, 94, 'CD = ' + shortBase, 17, GOOD);
  }
  function angleArc(x, y, from, to) {
    var r = 22, p = Math.PI / 180;
    return 'M' + x + ' ' + y + ' L' + (x + r * Math.cos(from * p)) + ' ' + (y - r * Math.sin(from * p))
      + ' A' + r + ' ' + r + ' 0 0 0 ' + (x + r * Math.cos(to * p)) + ' ' + (y - r * Math.sin(to * p)) + ' Z';
  }

  /* Scene 1: a real horizontal translation of CD; AD is the transversal. */
  function basesAnglesScene(ctx) {
    var t = 2, done = false;
    ctx.draw(baseMarkup(14, 6)
      + '<path id="angleA" fill="#fef3c7" stroke="' + WARM + '" stroke-width="2"/>'
      + '<path id="angleD" fill="#fef3c7" stroke="' + WARM + '" stroke-width="2"/>'
      + label('alphaLabel', 109, 218, '', 16, WARM) + label('deltaLabel', 140, 165, '', 16, WARM)
      + label('rightLabel', 292, 207, '', 13, MUTED)
      + handle('baseHandle', 'הסט הבסיס העליון; חיצים משנים את ההסט, Enter או רווח בודקים', 1, 6, t));
    var node = ctx.el('baseHandle');
    var box = ctx.extra(controlStyle() + stepper('base', 'ההסט של הבסיס העליון', 't')
      + '<div class="trapHelp">הבסיסים הירוקים מקבילים. גרור את ידית הבסיס העליון ימינה, או השתמש בכפתורים ובחיצים. הגדלה היא ימינה או למעלה; הקטנה היא שמאלה או למטה. Enter או רווח בודקים את הבנייה.</div>'
      + '<div class="trapRead"><div><b>זוויות באותה שוק</b><bdi class="math" dir="ltr" data-pair></bdi></div><div><b>הבסיסים נשארים מקבילים</b><bdi class="math" dir="ltr">AB ∥ CD</bdi></div></div>');
    ctx.register('baseControls', box);
    var sync = buttons(ctx, box, 'base', function () { return t; }, setOffset, 1, 6);
    function render() {
      var top = 130, d = 60 + t * U;
      var alpha = Math.atan2(6, t) * 180 / Math.PI;
      var beta = Math.atan2(6, 8 - t) * 180 / Math.PI;
      var aText = t === 6 ? '45°' : alpha.toFixed(1) + '°';
      var dText = t === 6 ? '135°' : (180 - alpha).toFixed(1) + '°';
      drawTrapezoid(ctx, t, 6, 14, 6);
      attrs(node, { transform: 'translate(' + (d + 60) + ' ' + top + ')', 'aria-valuenow': t,
        'aria-valuetext': 'הסט ' + t + ' יחידות; זווית A בקירוב ' + aText + ', זווית D בקירוב ' + dText });
      attrs(ctx.el('angleA'), { d: angleArc(60, 250, 0, alpha) });
      attrs(ctx.el('angleD'), { d: angleArc(d, top, alpha + 180, 360) });
      ctx.el('alphaLabel').textContent = aText;
      attrs(ctx.el('deltaLabel'), { x: d + 35, y: top + 40 });
      ctx.el('deltaLabel').textContent = dText;
      ctx.el('rightLabel').textContent = '∠B ≈ ' + beta.toFixed(1) + '°';
      box.querySelector('[data-pair]').textContent = aText + ' + ' + dText + ' = 180°';
      sync();
      ctx.caption('אותה שוק ' + m('AD') + ': ' + m('∠A + ∠D = 180°'));
      ctx.note(t === 6 ? 'הגעת לבנייה: ההסט והגובה הם 6 יחידות, לכן הזווית ב־A היא בדיוק 45 מעלות. אשר את הבסיסים ואת זוג הזוויות.'
        : 'הזז עד שההסט יהיה 6 והזווית ב־A תהיה 45 מעלות. הזווית ב־D משלימה אותה; הזווית ב־B אינה חייבת להיות שווה לה. הערכים העשרוניים מעוגלים לעשירית מעלה.');
    }
    function setOffset(value) { if (done) return; t = clamp(Math.round(value), 1, 6); render(); }
    function check() {
      if (done) return;
      if (t !== 6) { ctx.sfx('error'); ctx.note('עדיין לא: הבסיסים כבר מקבילים, אבל צריך הסט 6 כדי לבנות זווית של 45 מעלות.'); return; }
      done = true;
      ctx.note('אישור: ' + m('AB ∥ CD') + ', לכן אלה הבסיסים; ' + m('AD') + ' היא שוק החותכת אותם, ולכן ' + m('45° + 135° = 180°') + '. אין מכאן שוויון בין הזוויות ב־A וב־B.', 'good');
      ctx.sfx('correct'); ctx.solved();
      ctx.say('הבסיסים מקבילים, ובאותה שוק הזוויות משלימות. לא הנחנו שהשוקיים שוות.', { mood: 'happy' });
    }
    keyboard(node, function () { return t; }, setOffset, 1, 6, check);
    ctx.drag(node, { move: function (x) { setOffset((x - 120) / U); } });
    confirmation(ctx, 'אשר את הבסיסים ואת הזוויות בבנייה', 'baseConfirm', check);
    render();
  }

  /* Scene 3: AD² and BC², AC² and BD² are calculated from the vertices. */
  function isoscelesScene(ctx) {
    var t = 2, done = false;
    ctx.draw(baseMarkup(14, 6)
      + '<line id="diagAC" stroke="' + PAL.main + '" stroke-width="2.5" stroke-dasharray="6 4"/>'
      + '<line id="diagBD" stroke="' + WARM + '" stroke-width="2.5" stroke-dasharray="6 4"/>'
      + '<path id="legMarks" fill="none" stroke="' + GOOD + '" stroke-width="3"/>'
      + '<line id="axis" x1="200" y1="75" x2="200" y2="257" stroke="' + MUTED + '" stroke-dasharray="3 5" opacity="0"/>'
      + handle('isoHandle', 'מרכוז הבסיס העליון; חיצים מזיזים, Enter או רווח משווים שוקיים ואלכסונים', 1, 7, t));
    var node = ctx.el('isoHandle');
    var box = ctx.extra(controlStyle() + stepper('iso', 'ההסט של הבסיס העליון', 't')
      + '<div class="trapHelp">גרור את הבסיס העליון למרכז, או השתמש בכפתורים ובחיצים. Enter או רווח מפעילים את בדיקת השוקיים והאלכסונים. המספרים הבאים הם ריבועי אורכים, לא האורכים עצמם.</div>'
      + '<div class="trapRead"><div><b>ריבועי השוקיים</b><bdi class="math" dir="ltr" data-legs></bdi></div><div><b>ריבועי האלכסונים</b><bdi class="math" dir="ltr" data-diags></bdi></div></div>');
    ctx.register('isoControls', box);
    var sync = buttons(ctx, box, 'iso', function () { return t; }, setOffset, 1, 7);
    function render() {
      var d = 60 + t * U, c = d + 120, equal = t === 4;
      drawTrapezoid(ctx, t, 6, 14, 6);
      attrs(ctx.el('diagAC'), { x1: 60, y1: 250, x2: c, y2: 130 });
      attrs(ctx.el('diagBD'), { x1: 340, y1: 250, x2: d, y2: 130 });
      attrs(ctx.el('axis'), { opacity: equal ? 0.65 : 0 });
      attrs(ctx.el('legMarks'), { d: equal ? 'M92 185 l16 10 M292 195 l16 -10' : '' });
      attrs(node, { transform: 'translate(' + (d + 60) + ' 130)', 'aria-valuenow': t,
        'aria-valuetext': 'הסט ' + t + ' יחידות; ' + (equal ? 'השוקיים שוות והאלכסונים שווים' : 'השוקיים אינן שוות והאלכסונים אינם שווים') });
      box.querySelector('[data-legs]').textContent = 'AD² = ' + (t * t + 36) + ' ; BC² = ' + ((8 - t) * (8 - t) + 36);
      box.querySelector('[data-diags]').textContent = 'AC² = ' + ((t + 6) * (t + 6) + 36) + ' ; BD² = ' + ((14 - t) * (14 - t) + 36);
      sync();
      ctx.caption(equal ? 'טרפז שווה־שוקיים: ' + m('AD = BC') + ' וגם ' + m('AC = BD') : 'טרפז רגיל: הבסיסים מקבילים, אך השוקיים אינן שוות במודל זה');
      ctx.note(equal ? 'מרכזת: בשתי השוקיים ריבוע האורך 52, ובשני האלכסונים ריבוע האורך 136. לחץ להשוואת האלכסונים ולהסבר.'
        : 'השווה את שתי השוקיים באמצעות מרכוז הבסיס העליון. התבונן גם באלכסונים: שוויונם אינו תכונה של כל טרפז.');
    }
    function setOffset(value) { if (done) return; t = clamp(Math.round(value), 1, 7); render(); }
    function check() {
      if (done) return;
      if (t !== 4) { ctx.sfx('error'); ctx.note('טרם התקבלו שוקיים שוות. הבסיסים מקבילים, אבל התנאי של טרפז שווה־שוקיים עדיין חסר.'); return; }
      done = true;
      ctx.note('בנייה מאומתת: הבסיסים מקבילים ושונים באורכם, והשוקיים שוות. בטרפז שווה־שוקיים זוויות ליד אותו בסיס שוות וגם האלכסונים שווים. כאן ' + m('AD² = BC² = 52') + ' ו־' + m('AC² = BD² = 136') + '.', 'good');
      ctx.sfx('correct'); ctx.solved();
      ctx.say('הפעם יש תנאי נוסף: שוקיים שוות. רק עכשיו מותר להשתמש בתכונות של טרפז שווה־שוקיים.', { mood: 'happy' });
    }
    keyboard(node, function () { return t; }, setOffset, 1, 7, check);
    ctx.drag(node, { move: function (x) { setOffset((x - 120) / U); } });
    confirmation(ctx, 'השווה שוקיים ואלכסונים והסבר', 'isoConfirm', check);
    render();
  }

  /* Scene 5: height changes area; horizontal shear leaves both bases and h fixed. */
  function heightAreaScene(ctx) {
    var t = 3, h = 4, sawSixty = false, sheared = false, done = false;
    ctx.draw(baseMarkup(14, 6)
      + '<line id="heightLine" stroke="' + GOOD + '" stroke-width="3" stroke-dasharray="5 4"/>'
      + '<path id="heightSquare" fill="none" stroke="' + GOOD + '" stroke-width="2"/>'
      + '<line id="heightExtension" x1="60" y1="130" x2="360" y2="130" stroke="' + PAL.line + '" stroke-dasharray="4 5"/>'
      + '<line id="heightGuide" x1="360" y1="110" x2="360" y2="190" stroke="' + PAL.line + '" stroke-width="3"/>'
      + label('heightLabel', 135, 197, '', 16, GOOD)
      + label('legLabel', 78, 183, '', 13, WARM)
      + handle('areaShiftHandle', 'הסט אופקי; חיצים משנים הסט, Enter או רווח בודקים', 1, 7, t)
      + handle('heightHandle', 'גובה ניצב לבסיסים; חיצים משנים גובה, Enter או רווח בודקים', 3, 7, h));
    var shiftNode = ctx.el('areaShiftHandle'), heightNode = ctx.el('heightHandle');
    heightNode.setAttribute('aria-orientation', 'vertical');
    var box = ctx.extra(controlStyle() + '<div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">'
      + stepper('height', 'הגובה הניצב לבסיסים', 'h') + stepper('shear', 'ההסט האופקי', 't') + '</div>'
      + '<div class="trapHelp">גרור את ידית הגובה שבימין למעלה ולמטה, ואת ידית הבסיס העליון ימינה ושמאלה; או השתמש בכפתורים ובחיצים. ימינה או למעלה מגדילים, שמאלה או למטה מקטינים. Enter או רווח בודקים. כל מידה ביחידות אורך.</div>'
      + '<div class="sceneStrip" style="margin-top:8px"><b>שטח: סכום הבסיסים כפול הגובה, מחולק בשתיים</b>'
      + '<div dir="ltr" style="display:flex;gap:10px;align-items:center;justify-content:center;font-size:20px">'
      + '<bdi class="math">S =</bdi><span style="display:inline-flex;flex-direction:column;text-align:center">'
      + '<bdi class="math" data-area-top style="border-bottom:2px solid ' + PAL.ink + ';padding:2px 8px"></bdi><bdi class="math">2</bdi></span>'
      + '<bdi class="math" data-area-result aria-live="polite"></bdi></div></div>'
      + '<div class="trapHelp" data-area-tasks role="status" aria-live="polite"></div>');
    ctx.register('areaControls', box);
    var syncH = buttons(ctx, box, 'height', function () { return h; }, setHeight, 3, 7);
    var syncT = buttons(ctx, box, 'shear', function () { return t; }, setShear, 1, 7);
    function render() {
      var d = 60 + t * U, top = 250 - h * U;
      drawTrapezoid(ctx, t, h, 14, 6);
      attrs(ctx.el('heightLine'), { x1: d, y1: top, x2: d, y2: 250 });
      attrs(ctx.el('heightSquare'), { d: 'M' + d + ' 238 h12 v12' });
      attrs(ctx.el('heightExtension'), { x1: d, y1: top, y2: top });
      attrs(ctx.el('heightLabel'), { x: d + 24, y: (top + 250) / 2 + 5 });
      ctx.el('heightLabel').textContent = 'h = ' + h;
      attrs(ctx.el('legLabel'), { x: (60 + d) / 2 - 16, y: (top + 250) / 2 });
      ctx.el('legLabel').textContent = 'AD ≈ ' + Math.hypot(t, h).toFixed(2);
      attrs(shiftNode, { transform: 'translate(' + (d + 60) + ' ' + top + ')', 'aria-valuenow': t,
        'aria-valuetext': 'הסט אופקי ' + t + ' יחידות; השטח ' + (10 * h) + ' יחידות שטח' });
      attrs(heightNode, { transform: 'translate(360 ' + top + ')', 'aria-valuenow': h,
        'aria-valuetext': 'גובה ' + h + ' יחידות; השטח ' + (10 * h) + ' יחידות שטח' });
      box.querySelector('[data-area-top]').textContent = '(14 + 6) · ' + h;
      box.querySelector('[data-area-result]').textContent = '= ' + (10 * h);
      box.querySelector('[data-area-tasks]').textContent = 'שטח 60 נבנה: ' + (sawSixty ? 'כן' : 'טרם') + ' · הסט 5 באותו שטח נבדק: ' + (sheared ? 'כן' : 'טרם');
      syncH(); syncT();
      ctx.caption(m('S = (AB + CD) · h ÷ 2') + ' · גובה ניצב לבסיסים, לא השוק המשופעת');
      ctx.note(sheared && h === 6 && t === 5 ? 'שינית את ההסט, אבל הבסיסים והגובה נשארו קבועים: השטח עדיין 60. אשר את בדיקת הגובה והשטח.'
        : 'תחילה בנה גובה 6, לקבלת שטח 60. לאחר מכן שנה רק את ההסט ל־5: השוק תשתנה, אך השטח לא. אורך השוק העשרוני מעוגל למאיות.');
    }
    function setHeight(value) {
      if (done) return;
      h = clamp(Math.round(value), 3, 7);
      if (h === 6) sawSixty = true;
      render();
    }
    function setShear(value) {
      if (done) return;
      var previous = t;
      t = clamp(Math.round(value), 1, 7);
      if (sawSixty && h === 6 && previous !== t && t === 5) sheared = true;
      render();
    }
    function check() {
      if (done) return;
      if (!(sawSixty && sheared && h === 6 && t === 5)) {
        ctx.sfx('error'); ctx.note('עדיין חסרה בדיקה: בנה קודם גובה 6, ואחר כך הזז רק את הבסיס העליון להסט 5. בדוק שהשטח נשאר 60.'); return;
      }
      done = true;
      ctx.note('הגובה מסומן בזווית ישרה לבסיס. ' + m('(14 + 6) · 6 ÷ 2 = 60') + ' יחידות שטח. ההסט משנה את השוק ' + m('AD') + ', אבל אינו משנה את הבסיסים או את הגובה, ולכן אינו משנה את השטח. זהו טרפז שאינו שווה־שוקיים.', 'good');
      ctx.sfx('correct'); ctx.solved();
      ctx.say('שטח תלוי בבסיסים ובגובה הניצב. שוק משופעת אינה תחליף לגובה.', { mood: 'happy' });
    }
    keyboard(shiftNode, function () { return t; }, setShear, 1, 7, check);
    keyboard(heightNode, function () { return h; }, setHeight, 3, 7, check);
    ctx.drag(shiftNode, { move: function (x) { setShear((x - 120) / U); } });
    ctx.drag(heightNode, { move: function (x, y) { setHeight((250 - y) / U); } });
    confirmation(ctx, 'בדוק גובה ניצב ושימור השטח', 'areaConfirm', check);
    render();
  }

  var steps = [
    {
      mode: 'intro', tA: 'הטרפז — בסיסים וזוויות עם אליהו',
      sub: 'מפרידים בין תכונות של כל טרפז לתכונות שדורשות שוקיים שוות.',
      tip: 'שלום, אני אליהו. נחקור בסיסים מקבילים, זוויות באותה שוק, אלכסונים וגובה. לא כל טרפז הוא שווה־שוקיים.',
      emoji: '📐', eq: m('AB ∥ CD'),
      note: 'במשחק זה טרפז הוא מרובע קמור עם זוג אחד בלבד של צלעות נגדיות מקבילות. הצלעות המקבילות הן הבסיסים, והאחרות הן השוקיים. בכל המודלים הבסיסים שונים באורכם.',
      cue: 'מוכנים לחקור את הטרפז?', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'הבסיס זז — הזוויות משלימות',
      sub: 'הזז את הבסיס העליון בגרירה, בכפתורים או בחיצים עד שההסט יהיה 6; אשר בכפתור, Enter או רווח.',
      tip: 'הבסיסים הירוקים מקבילים. עקוב אחרי שתי הזוויות בקצות אותה שוק AD, לא אחרי שתי זוויות באותו בסיס.',
      aspect: [W, H], alt: 'טרפז ABCD עם בסיסים מקבילים AB באורך 14 ו־CD באורך 6 וגובה 6. הבסיס העליון נע אופקית. זוויות A ו־D ליד השוק AD מוצגות ומשלימות למאה ושמונים מעלות.',
      cue: 'בנה הסט 6, ואז אשר את הבסיסים ואת זוג הזוויות', cueDone: 'הבסיסים וזוג הזוויות זוהו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'baseControls', text: 'הגדל את ההסט בכפתור הפלוס או בחיצים עד 6, ואז אשר. אפשר גם לגרור את ידית הבסיס העליון.' },
      setup: basesAnglesScene
    },
    {
      mode: 'quiz', tA: 'שתי זוויות — נעלם אחד',
      sub: 'בטרפז קמור ' + m('ABCD') + ', נתון ' + m('AB ∥ CD') + '. הזוויות בקצות השוק ' + m('AD') + ' הן ' + m('∠A = 2x + 10°') + ' ו־' + m('∠D = x + 20°') + '. מהו ' + m('x') + '?',
      tip: 'אלה זוויות חד־צדדיות פנימיות בין הבסיסים המקבילים. סכומן 180 מעלות, גם בלי שוקיים שוות.',
      btn: 'המשך ←', win: 'נכון. מחברים את הביטויים ומקבלים שלוש פעמים x ועוד שלושים שווה מאה ושמונים.',
      wrongSay: 'השתמש בשתי הזוויות של אותה שוק: הסכום הוא 180, לא 90 ולא 360.',
      opts: [
        { t: m('30'), f: 'הצבה נותנת ' + m('70° + 50° = 120°') + ', לא 180 מעלות. צריך לפתור ' + m('3x + 30 = 180') + '.' },
        { t: m('50'), c: true, f: 'נכון: ' + m('3x + 30 = 180') + ', לכן ' + m('3x = 150') + ' ו־' + m('x = 50') + '. בדיקה: ' + m('110° + 70° = 180°') + '.' },
        { t: m('60'), f: 'חילקת 180 בשלוש בלי לחסר את 30. ההצבה נותנת ' + m('130° + 80° = 210°') + ', שאינו הסכום הנדרש.' },
        { t: m('170'), f: 'הצבה נותנת ' + m('∠A = 350°') + ' ו־' + m('∠D = 190°') + ', שאינן זוויות פנימיות של טרפז קמור. צריך לחבר את שני הביטויים, לא לחסר רק 10 מ־180.' }
      ],
      hints: ['השוק AD חותכת שני בסיסים מקבילים; שתי הזוויות הפנימיות באותו צד משלימות לקו ישר.', 'חבר את שני הביטויים: ' + m('(2x + 10) + (x + 20) = 180') + '. חסר 30 וחלק בשלוש.']
    },
    {
      mode: 'scene', tA: 'מתי האלכסונים שווים?',
      sub: 'מרכז את הבסיס העליון בגרירה, בכפתורים או בחיצים עד להסט 4; השווה בכפתור, Enter או רווח.',
      tip: 'התחלנו מטרפז שהשוקיים שלו אינן שוות. מרכוז הבסיס ייתן שוקיים שוות, ואז נבדוק גם את האלכסונים.',
      aspect: [W, H], alt: 'טרפז עם בסיסים באורכים 14 ו־6, גובה 6 ושני אלכסונים מסומנים. הזזת הבסיס העליון למרכז משווה את השוקיים ואת האלכסונים; ריבועי האורכים מחושבים מן הקודקודים.',
      cue: 'מרכז בהסט 4 ובדוק שוקיים ואלכסונים', cueDone: 'טרפז שווה־שוקיים נבנה ואומת. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'isoControls', text: 'ההפרש בין הבסיסים הוא 8. חלק אותו לשני הסטים שווים של 4, ואז הפעל את ההשוואה.' },
      setup: isoscelesScene
    },
    {
      mode: 'quiz', tA: 'האלכסון בטרפז שווה־שוקיים',
      sub: 'בטרפז קמור ' + m('ABCD') + ', הבסיסים ' + m('AB ∥ CD') + ' שונים באורכם ונתון ' + m('AD = BC') + '. אורכי האלכסונים בס״מ: ' + m('AC = 2x + 3') + ', ' + m('BD = 5x − 9') + '. מהו אורך ' + m('AC') + '?',
      tip: 'השוקיים שוות, לכן זה טרפז שווה־שוקיים והאלכסונים שווים. מצא תחילה את x, ואז את האורך המבוקש.',
      btn: 'המשך ←', win: 'נכון. שוויון האלכסונים נותן x שווה ארבע, והאלכסון באורך אחד עשר סנטימטרים.',
      wrongSay: 'השווה את שני ביטויי האלכסונים. אל תעצור בערך x: השאלה מבקשת את AC.',
      opts: [
        { t: m('4') + ' ס״מ', f: 'מצאת ' + m('x = 4') + ', אך זה אינו אורך האלכסון. צריך להציב ב־' + m('AC = 2x + 3') + '.' },
        { t: m('19') + ' ס״מ', f: 'אורך 19 בביטוי AC דורש ' + m('x = 8') + '. אז ' + m('BD = 31') + ', בניגוד לשוויון האלכסונים.' },
        { t: m('11') + ' ס״מ', c: true, f: 'נכון: ' + m('2x + 3 = 5x − 9') + ', לכן ' + m('12 = 3x') + ' ו־' + m('x = 4') + '. שני האורכים הם ' + m('2 · 4 + 3 = 5 · 4 − 9 = 11') + ' ס״מ.' },
        { t: m('7') + ' ס״מ', f: 'אורך 7 בביטוי AC דורש ' + m('x = 2') + '. אז ' + m('BD = 1') + ', ולכן האלכסונים אינם שווים.' }
      ],
      hints: ['טרפז עם שוקיים שוות הוא שווה־שוקיים; בטרפז כזה האלכסונים שווים.', 'פתור ' + m('2x + 3 = 5x − 9') + ', ואחרי שמצאת x הצב ב־' + m('2x + 3') + '.']
    },
    {
      mode: 'scene', tA: 'גובה משנה שטח — הסט אינו משנה',
      sub: 'בנה גובה 6, ואז שנה רק את ההסט ל־5. בגרירה, בכפתורים או בחיצים; בדוק בכפתור, Enter או רווח.',
      tip: 'הגובה הירוק ניצב לבסיסים. נבנה שטח 60, ואז נזיז את הבסיס העליון בלי לשנות בסיסים או גובה.',
      aspect: [W, H], alt: 'טרפז ABCD בעל בסיסים 14 ו־6. גובה ניצב עם סימון זווית ישרה וידית בימין, ושוק משופעת מסומנת. ידית נוספת מזיזה את הבסיס העליון אופקית; שטח בשבר אופקי מתעדכן.',
      cue: 'בנה שטח 60 ובדוק הסט 5 באותו גובה', cueDone: 'הגובה והשטח נבדקו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'areaControls', text: 'הגדל את הגובה ל־6, אחר כך את ההסט ל־5, ולחץ בדוק. גם גרירה וחיצים מפעילים את אותו מודל.' },
      setup: heightAreaScene
    },
    {
      mode: 'quiz', tA: 'יש גם שוק — במה משתמשים?',
      sub: 'בטרפז הבסיסים המקבילים הם ' + m('8') + ' ס״מ ו־' + m('18') + ' ס״מ. המרחק הניצב ביניהם הוא ' + m('6') + ' ס״מ, ואחת השוקיים היא ' + m('10') + ' ס״מ. מה שטח הטרפז?',
      tip: 'המרחק הניצב בין הבסיסים הוא הגובה. אין להשתמש בשוק המשופעת במקום הגובה, ואין צורך בטרפז שווה־שוקיים.',
      btn: 'המשך ←', win: 'נכון. סכום הבסיסים עשרים ושש, כפול גובה שש, ואז מחלקים בשתיים.',
      wrongSay: 'בחר את הגובה הניצב, חבר את שני הבסיסים, ואל תשכח לחלק בשתיים.',
      opts: [
        { t: m('130') + ' סמ״ר', f: 'כפלת בשוק 10 במקום בגובה 6: ' + m('(8 + 18) · 10 ÷ 2 = 130') + '. שוק משופעת אינה המרחק הניצב בין הבסיסים.' },
        { t: m('156') + ' סמ״ר', f: 'חישבת ' + m('(8 + 18) · 6 = 156') + ', אך חסרה החלוקה בשתיים בנוסחת שטח הטרפז.' },
        { t: m('48') + ' סמ״ר', f: 'כפלת רק את הבסיס הקטן בגובה: ' + m('8 · 6 = 48') + '. בטרפז משתמשים בממוצע אורכי שני הבסיסים כפול הגובה.' },
        { t: m('78') + ' סמ״ר', c: true, f: 'נכון: ' + m('(8 + 18) · 6 ÷ 2 = 26 · 6 ÷ 2 = 78') + ' סמ״ר. השוק 10 אינה נדרשת לחישוב.' }
      ],
      hints: ['הגובה הוא 6 ס״מ: הוא נתון כמרחק הניצב בין הבסיסים.', 'חשב את ממוצע הבסיסים: ' + m('(8 + 18) ÷ 2 = 13') + '. כפל אותו בגובה 6.']
    },
    {
      mode: 'quiz', tA: 'מחלצים את הגובה מהשטח',
      sub: 'שטח טרפז הוא ' + m('96') + ' סמ״ר. בסיסיו המקבילים באורכים ' + m('10') + ' ס״מ ו־' + m('14') + ' ס״מ. אחת השוקיים באורך ' + m('10') + ' ס״מ. מהו הגובה הניצב בין הבסיסים?',
      tip: 'ממוצע הבסיסים הוא 12. מצא איזה גובה, כשכופלים אותו ב־12, נותן שטח 96.',
      btn: 'לסיכום ←', win: 'נכון. הגובה שמונה סנטימטרים, ואינו השוק הנתונה שאורכה עשרה.',
      wrongSay: 'הפוך את נוסחת השטח: פעמיים השטח חלקי סכום הבסיסים. השוק הנתונה אינה הגובה.',
      opts: [
        { t: m('8') + ' ס״מ', c: true, f: 'נכון: ' + m('h = 2 · 96 ÷ (10 + 14) = 192 ÷ 24 = 8') + ' ס״מ. בדיקה: ' + m('24 · 8 ÷ 2 = 96') + ' סמ״ר.' },
        { t: m('4') + ' ס״מ', f: 'חילקת את השטח בסכום הבסיסים בלי להכפיל בשתיים. בדיקה נותנת ' + m('24 · 4 ÷ 2 = 48') + ' סמ״ר, רק חצי מהשטח הנתון.' },
        { t: m('12') + ' ס״מ', f: 'זה ממוצע אורכי הבסיסים, לא הגובה. בגובה 12 השטח יהיה ' + m('12 · 12 = 144') + ' סמ״ר.' },
        { t: m('10') + ' ס״מ', f: 'העתקת את אורך השוק. בגובה 10 השטח יהיה ' + m('12 · 10 = 120') + ' סמ״ר, ולא 96.' }
      ],
      hints: ['נוסחת השטח היא ממוצע הבסיסים כפול הגובה: ' + m('96 = 12 · h') + '.', 'חלק את השטח בממוצע הבסיסים: ' + m('h = 96 ÷ 12') + '.']
    },
    {
      mode: 'finish', tA: 'הטרפז — נתונים לפני מסקנות',
      sub: 'בסיסים מקבילים, זוויות באותה שוק, תנאי שוקיים שוות וגובה ניצב לחישוב שטח.',
      tip: 'כל הכבוד. לא כל טרפז שווה־שוקיים: בדוק את הנתונים לפני שתסיק על זוויות ליד בסיס או על אלכסונים.',
      cue: 'אפשר לתרגל בדף הנושא או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'בטרפז קמור ABCD שבסיסיו AB ו־CD מקבילים: הזוויות באותה שוק משלימות. אם גם השוקיים AD ו־BC שוות, הזוויות ליד כל בסיס שוות והאלכסונים שווים. בכל טרפז, h הוא הגובה הניצב בין הבסיסים.',
      formula: m('AB ∥ CD') + ' · ' + m('∠A + ∠D = ∠B + ∠C = 180°') + ' · אם השוקיים שוות: ' + m('AC = BD') + ' · ' + m('S = (AB + CD) · h ÷ 2')
    }
  ];

  window.NoamGame.boot({
    slug: 'trapezoid-properties-grade9',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'זוויות באותה שוק ובסיסים מקבילים', math: '3x + 30 = 180 ; x = 50' },
      { step: 4, name: 'שוקיים שוות ואלכסונים שווים', math: '2x + 3 = 5x − 9 ; AC = 11' },
      { step: 6, name: 'בחירת גובה וחישוב שטח טרפז', math: '(8 + 18) · 6 ÷ 2 = 78' },
      { step: 7, name: 'חילוץ גובה משטח ומבסיסים', math: 'h = 2 · 96 ÷ 24 = 8' }
    ]
  });
}());
