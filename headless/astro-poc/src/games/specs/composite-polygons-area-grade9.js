/** שטחי מצולעים מורכבים: פירוק, חור משולש והשלמת שתי פינות. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 330;
  var GOOD = '#1d7a46', ORANGE = '#9a3412', AMBER = '#ffedd5';

  function clamp(value, low, high) { return Math.max(low, Math.min(high, Math.round(value))); }
  function attrs(node, values) {
    Object.keys(values).forEach(function (key) { node.setAttribute(key, String(values[key])); });
  }
  function label(id, x, y, value, size, colour) {
    return '<text id="' + id + '" x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 17) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function heb(id, x, y, value) {
    return '<text id="' + id + '" x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-weight="700" font-size="14" fill="' + PAL.ink + '">' + value + '</text>';
  }
  function handle(id, name, low, high, value) {
    return '<g class="compositeHandle" id="' + id + '" tabindex="0" role="slider" aria-label="' + name + '" aria-orientation="vertical"'
      + ' aria-valuemin="' + low + '" aria-valuemax="' + high + '" aria-valuenow="' + value + '" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="dot" r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function focusStyle() {
    return '<style>.compositeHandle:focus-visible{outline:none}.compositeHandle:focus-visible .dot{stroke:#b45309;stroke-width:7}</style>';
  }
  function controls(ctx, prefix, name, start) {
    var box = ctx.extra('<div class="sceneStrip" style="padding:10px;gap:8px;flex-wrap:wrap">'
      + '<b>' + name + '</b><div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
      + '<button type="button" id="' + prefix + 'Minus" aria-label="הקטן את ' + name + ' באחת" style="min-width:44px;min-height:44px">−</button>'
      + '<bdi data-value class="var math" aria-live="polite" style="min-width:36px">' + start + '</bdi>'
      + '<button type="button" id="' + prefix + 'Plus" aria-label="הגדל את ' + name + ' באחת" style="min-width:44px;min-height:44px">+</button>'
      + '</div></div><span style="font-size:13px">גרירה או כפתורים; בחיצים מזיזים, Enter או רווח מאשרים.</span>'
      + '<span data-live role="status" aria-live="polite" style="width:100%"></span></div>');
    ctx.register(prefix + 'Controls', box);
    return box;
  }
  /** The drawing, visible buttons and keyboard all call the same setter/checker. */
  function wire(ctx, cfg) {
    var node = ctx.el(cfg.id);
    cfg.box.querySelector('#' + cfg.prefix + 'Minus').addEventListener('click', function () { cfg.set(cfg.get() - 1); });
    cfg.box.querySelector('#' + cfg.prefix + 'Plus').addEventListener('click', function () { cfg.set(cfg.get() + 1); });
    node.addEventListener('keydown', function (event) {
      var delta = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[event.key];
      if (delta) { event.preventDefault(); cfg.set(cfg.get() + delta); }
      else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); cfg.set(event.key === 'Home' ? cfg.low : cfg.high);
      } else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); cfg.check(); }
    });
    ctx.drag(node, {
      move: function (x, y) { cfg.set(cfg.fromPoint(x, y)); },
      end: function () { cfg.set(cfg.get()); }
    });
    var confirm = ctx.button(cfg.button, cfg.check, { id: cfg.prefix + 'Check', target: cfg.prefix + 'Check' });
    confirm.style.minHeight = '48px'; confirm.style.minWidth = '44px';
    confirm.setAttribute('aria-label', cfg.button);
    return node;
  }
  function readout(node, box, value, text, x, y) {
    attrs(node, { transform: 'translate(' + x + ' ' + y + ')', 'aria-valuenow': value, 'aria-valuetext': text });
    box.querySelector('[data-value]').textContent = String(value);
    box.querySelector('[data-live]').textContent = text;
  }
  function success(ctx, text) {
    ctx.note(text, 'good'); ctx.sfx('correct'); ctx.burst(12); ctx.solved();
  }

  function splitHall(ctx) {
    // Rectangle 8 by 4; triangular roof of base 8 and perpendicular height 3.
    var cut = 2, complete = false, unit = 32, left = 60, bottom = 280;
    function gx(value) { return left + unit * value; }
    function gy(value) { return bottom - unit * value; }
    var points = gx(0) + ',' + gy(0) + ' ' + gx(8) + ',' + gy(0) + ' ' + gx(8) + ',' + gy(4)
      + ' ' + gx(3) + ',' + gy(7) + ' ' + gx(0) + ',' + gy(4);
    ctx.draw(focusStyle()
      + '<defs><clipPath id="hallClip"><polygon points="' + points + '"/></clipPath></defs>'
      + '<polygon points="' + points + '" fill="' + AMBER + '"/>'
      + '<rect id="hallLower" x="' + left + '" width="256" fill="' + PAL.soft + '" clip-path="url(#hallClip)"/>'
      + '<polygon points="' + points + '" fill="none" stroke="' + PAL.ink + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<line x1="' + gx(3) + '" y1="' + gy(7) + '" x2="' + gx(3) + '" y2="' + gy(4) + '" stroke="' + ORANGE + '" stroke-width="2" stroke-dasharray="5 4"/>'
      + '<path d="M' + gx(3) + ' ' + (gy(4) - 12) + ' h12 v12" fill="none" stroke="' + ORANGE + '" stroke-width="2"/>'
      + '<line id="hallCut" x1="60" x2="316" stroke="' + PAL.main + '" stroke-width="3" stroke-dasharray="7 4"/>'
      + label('hallBase', 188, 310, '8') + label('hallWall', 35, 221, '4') + label('hallHeight', 180, 112, '3', 17, ORANGE)
      + label('hallAreaLower', 232, 229, '', 22) + label('hallAreaUpper', 135, 129, '', 18)
      + handle('hallHandle', 'גובה קו הפירוק מהבסיס; למעלה מגדיל ולמטה מקטין; Enter או רווח בודקים', 1, 6, cut));
    var box = controls(ctx, 'hall', 'גובה קו הפירוק בסנטימטרים', cut), knob;
    function renderHall() {
      var clean = cut === 4, cutY = gy(cut);
      attrs(ctx.el('hallLower'), { y: cutY, height: cut * unit });
      // Above the seam, endpoints lie on the sloping roof, not on the walls.
      var roofRatio = Math.max(0, cut - 4) / 3;
      attrs(ctx.el('hallCut'), { x1: gx(3 * roofRatio), x2: gx(8 - 5 * roofRatio), y1: cutY, y2: cutY, stroke: clean ? GOOD : PAL.main });
      ctx.el('hallAreaLower').textContent = clean ? '32' : '';
      ctx.el('hallAreaUpper').textContent = clean ? '12' : '';
      readout(knob, box, cut, 'גובה הקו ' + cut + ' ס״מ; ' + (clean ? 'מלבן ומשולש ללא חפיפה' : 'עדיין אין פירוק למלבן ולמשולש'), gx(3), cutY);
      ctx.caption(clean ? m('8 · 4 + 8 · 3 ÷ 2 = 32 + 12 = 44') : 'מקם את הקו במפגש הקירות והגג');
      ctx.note(clean ? 'הקו נותן מלבן ומשולש, בלי חפיפה ובלי חלק שנשמט. אשר את הפירוק.'
        : 'הקירות בגובה 4 ס״מ. בגובה אחר אחד החלקים אינו מלבן; הזז את קו הפירוק אל תחילת הגג.');
    }
    function setHall(value) { if (complete) return; cut = clamp(value, 1, 6); renderHall(); }
    function checkHall() {
      if (complete) return;
      if (cut !== 4) { ctx.sfx('error'); ctx.note('הקו אינו בתחילת הגג. הפירוק המבוקש חייב לתת מלבן שלם ומשולש שלם, ללא חפיפה.'); return; }
      complete = true;
      success(ctx, 'פירוק נכון: מלבן ' + m('8 · 4 = 32') + ' סמ״ר, וגג משולש עם גובה ניצב: ' + m('8 · 3 ÷ 2 = 12') + ' סמ״ר. יחד ' + m('44') + ' סמ״ר.');
      ctx.say('מצוין. מחברים שטחים של חלקים שמכסים בדיוק את הצורה ואינם חופפים.', { mood: 'happy' });
    }
    knob = wire(ctx, { id: 'hallHandle', prefix: 'hall', box: box, get: function () { return cut; }, set: setHall,
      low: 1, high: 6, fromPoint: function (x, y) { return (bottom - y) / unit; }, check: checkHall, button: 'אשר פירוק למלבן ולמשולש' });
    renderHall();
  }

  function triangularCourtyard(ctx) {
    // The right-triangular hole remains strictly inside a 12 by 8 rectangle.
    var height = 5, complete = false, unit = 25, left = 50, bottom = 270;
    function gx(value) { return left + unit * value; }
    function gy(value) { return bottom - unit * value; }
    ctx.draw(focusStyle()
      + '<rect x="50" y="70" width="300" height="200" rx="0" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<polygon id="courtHole" fill="#fff" stroke="' + ORANGE + '" stroke-width="3" stroke-dasharray="6 3"/>'
      + '<path d="M150 208 h12 v12" fill="none" stroke="' + ORANGE + '" stroke-width="2"/>'
      + label('courtWidth', 200, 304, '12') + label('courtTall', 27, 176, '8')
      + label('courtBase', 200, 245, 'b = 4', 17, ORANGE) + label('courtHeight', 116, 170, '', 16, ORANGE)
      + heb('courtHoleName', 265, 110, 'חור משולש')
      + handle('courtHandle', 'גובה החור במטרים; למעלה מגדיל ולמטה מקטין; Enter או רווח בודקים', 1, 5, height));
    var box = controls(ctx, 'court', 'גובה החור במטרים', height), knob;
    function renderCourt() {
      var holeArea = 4 * height / 2, net = 96 - holeArea;
      attrs(ctx.el('courtHole'), { points: gx(4) + ',' + gy(2) + ' ' + gx(8) + ',' + gy(2) + ' ' + gx(4) + ',' + gy(2 + height) });
      attrs(ctx.el('courtHeight'), { y: gy(2 + height / 2) + 5 });
      ctx.el('courtHeight').textContent = 'h = ' + height;
      readout(knob, box, height, 'גובה החור ' + height + ' מטרים; שטח החור ' + holeArea + ' מ״ר; השטח שנותר ' + net + ' מ״ר', gx(4), gy(2 + height));
      ctx.caption(m('12 · 8 − 4 · ' + height + ' ÷ 2 = 96 − ' + holeArea + ' = ' + net));
      ctx.note('המטרה: חצר בשטח 90 מ״ר. שטח המלבן 96 מ״ר; החור כולו בתוכו. שנה את גובה החור ואז בדוק.');
    }
    function setCourt(value) { if (complete) return; height = clamp(value, 1, 5); renderCourt(); }
    function checkCourt() {
      if (complete) return;
      var holeArea = 4 * height / 2, net = 96 - holeArea;
      if (net !== 90) {
        ctx.sfx('error'); ctx.note('נשארו ' + m(String(net)) + ' מ״ר. צריך להסיר בדיוק ' + m('96 − 90 = 6') + ' מ״ר; כופלים בסיס בגובה ונוטלים מחצית.'); return;
      }
      complete = true;
      success(ctx, 'נכון: גובה החור ' + m('3') + ' מטרים נותן שטח משולש ' + m('4 · 3 ÷ 2 = 6') + ' מ״ר. מחסרים שטח משטח: ' + m('96 − 6 = 90') + ' מ״ר.');
      ctx.say('החור חסר מהחצר. מחסרים את שטחו, לא רק את אחת מצלעותיו.', { mood: 'happy' });
    }
    knob = wire(ctx, { id: 'courtHandle', prefix: 'court', box: box, get: function () { return height; }, set: setCourt,
      low: 1, high: 5, fromPoint: function (x, y) { return (bottom - y) / unit - 2; }, check: checkCourt, button: 'בדוק חצר בשטח 90 מ״ר' });
    renderCourt();
  }

  function completeHexagon(ctx) {
    // Rectangle 10 by 7, less opposite right-triangular corners: 3 by 2 and 4 by 3.
    var top = 5, complete = false, unit = 25, left = 60, bottom = 280;
    function gx(value) { return left + unit * value; }
    function gy(value) { return bottom - unit * value; }
    var points = gx(0) + ',' + gy(0) + ' ' + gx(6) + ',' + gy(0) + ' ' + gx(10) + ',' + gy(3)
      + ' ' + gx(10) + ',' + gy(7) + ' ' + gx(3) + ',' + gy(7) + ' ' + gx(0) + ',' + gy(5);
    ctx.draw(focusStyle()
      + '<rect id="hexEnvelope" x="60" width="250" fill="' + AMBER + '" fill-opacity=".45" stroke="' + ORANGE + '" stroke-width="2" stroke-dasharray="6 4"/>'
      + '<polygon points="' + points + '" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<g id="hexMissing" visibility="hidden">'
      + '<polygon points="60,105 135,105 60,155" fill="' + AMBER + '" stroke="' + ORANGE + '" stroke-width="2" stroke-dasharray="5 3"/>'
      + '<polygon points="210,280 310,280 310,205" fill="' + AMBER + '" stroke="' + ORANGE + '" stroke-width="2" stroke-dasharray="5 3"/>'
      + '<path d="M60 117 h12 v-12 M298 280 v-12 h12" fill="none" stroke="' + ORANGE + '" stroke-width="2"/>'
      + label('hexLegA', 98, 93, '3', 16, ORANGE) + label('hexLegB', 42, 136, '2', 16, ORANGE)
      + label('hexLegC', 260, 306, '4', 16, ORANGE) + label('hexLegD', 331, 246, '3', 16, ORANGE)
      + label('hexAreaA', 84, 124, '3', 15, ORANGE) + label('hexAreaB', 287, 261, '6', 17, ORANGE) + '</g>'
      + label('hexWidth', 180, 323, '10') + label('hexTopLabel', 340, 130, '', 17, ORANGE)
      + heb('hexBodyName', 178, 195, 'המשושה המקורי')
      + handle('hexHandle', 'גובה המלבן המשלים בסנטימטרים; למעלה מגדיל; Enter או רווח משלימים ומחסרים', 4, 9, top));
    var box = controls(ctx, 'hex', 'גובה המלבן המשלים בסנטימטרים', top), knob;
    function renderHex() {
      attrs(ctx.el('hexEnvelope'), { y: gy(top), height: top * unit });
      attrs(ctx.el('hexTopLabel'), { y: gy(top) + 7 });
      ctx.el('hexTopLabel').textContent = 'H = ' + top;
      readout(knob, box, top, 'גובה המלבן המשלים ' + top + ' ס״מ; הגובה הכולל הנתון של המשושה הוא 7 ס״מ', gx(7), gy(top));
      ctx.caption(m('S = 10 · H − S₁ − S₂'));
      ctx.note(top < 7 ? 'המלבן נמוך מדי: הוא אינו מכסה את כל המשושה. הגובה הכולל הנתון הוא 7 ס״מ.'
        : top > 7 ? 'המלבן גבוה מדי: נוסף גם פס מעבר לשתי הפינות. חפש את המלבן התוחם ברוחב 10 ובגובה 7 ס״מ.'
          : 'המלבן התוחם נכון. אשר השלמה, ואז נחסר את שתי הפינות המשולשות שאינן חלק מהמשושה.');
    }
    function setHex(value) { if (complete) return; top = clamp(value, 4, 9); renderHex(); }
    function checkHex() {
      if (complete) return;
      if (top !== 7) { ctx.sfx('error'); ctx.note('כדי שחסרות רק שתי פינות משולשות, המלבן חייב להיות ברוחב 10 ובגובה הכולל הנתון 7 ס״מ.'); return; }
      complete = true;
      ctx.el('hexMissing').setAttribute('visibility', 'visible');
      ctx.caption(m('10 · 7 − 3 · 2 ÷ 2 − 4 · 3 ÷ 2 = 70 − 3 − 6 = 61'));
      box.querySelector('[data-live]').textContent = 'הושלם מלבן: 70 סמ״ר. פינות חסרות: 3 ו־6 סמ״ר. שטח המשושה: 61 סמ״ר.';
      success(ctx, 'השלמנו למלבן ' + m('70') + ' סמ״ר. הפינות הן משולשים ישרי־זווית שניצביהם ' + m('3, 2') + ' ו־' + m('4, 3')
        + ' ס״מ. מחסרים את שתיהן, ללא חפיפה: ' + m('70 − 3 − 6 = 61') + ' סמ״ר.');
      ctx.say('שתי פינות חסרות, לא אחת. השלם לצורה מוכרת וחסר את כל התוספות.', { mood: 'happy' });
    }
    knob = wire(ctx, { id: 'hexHandle', prefix: 'hex', box: box, get: function () { return top; }, set: setHex,
      low: 4, high: 9, fromPoint: function (x, y) { return (bottom - y) / unit; }, check: checkHex, button: 'השלם את שתי הפינות וחסר' });
    renderHex();
  }

  var steps = [
    {
      mode: 'intro', tA: 'שטחים של מצולעים מורכבים עם אליהו',
      sub: 'שלושה מסלולים: פירוק, חיסור חור והשלמה לצורה גדולה.',
      tip: 'שלום, אני אליהו. לא חייבים נוסחה חדשה לכל מצולע. נמצא בתוכו מלבנים ומשולשים, או נשלים ונחסר.',
      emoji: '⬡', eq: m('S = S₁ + S₂ − S₃'),
      note: 'מחברים חלקים שאינם חופפים ומכסים בדיוק את הצורה. חורים ותוספות להשלמה מחסרים. כל אורכי החישוב חייבים להיות באותה יחידה.',
      cue: 'נבנה חשבון שטחים מתוך השרטוט', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'אולם מחומש: איפה מפרקים?',
      sub: 'גרור את קו הפירוק, השתמש בכפתורים או בחיצים. אשר בכפתור, ב־Enter או ברווח כשהחלקים הם מלבן ומשולש.',
      tip: 'נתון מלבן ברוחב 8 ובגובה 4 ס״מ; מעליו גג משולש שבסיסו כל צלע המלבן העליונה וגובהו הניצב 3 ס״מ. אין חפיפה בין הפנים.',
      aspect: [W, H], alt: 'אולם מחומש ברוחב שמונה, קירות בגובה ארבע וגג משולש בגובה ניצב שלוש סנטימטרים. קו אופקי נשלט מחלק את הצורה.',
      cue: 'מצא פירוק נקי ואשר אותו', cueDone: 'מלבן ומשולש: יחד 44 סמ״ר. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'hallControls', text: 'מקם את הקו בגובה הקירות, ואז אשר. אפשר גם בכפתורים ובמקלדת.' }, setup: splitHall
    },
    {
      mode: 'quiz', tA: 'אולם חדש: מחברים בלי לספור פעמיים',
      sub: 'מלבן ברוחב 10 ובגובה 5 ס״מ, ומעל צלעו העליונה משולש שבסיסו 10 וגובהו המאונך לבסיס 4 ס״מ. הפנים אינם חופפים. מה השטח הכולל?',
      tip: 'חשב את המלבן ואת המשולש בנפרד. הבסיס המשותף הוא קטע, ואין לו שטח שמוסיפים שוב.',
      btn: 'המשך ←', win: 'נכון. חיברת את שני השטחים, ולא שכחת שהגג הוא חצי מכפלת בסיס וגובה.',
      wrongSay: 'המלבן והגג מכסים בדיוק את האולם. חשב כל אחד, ואז חבר.',
      opts: [
        { t: m('90') + ' סמ״ר', f: 'זהו ' + m('10 · 5 + 10 · 4 = 90') + '. חישבת את הגג כמו מלבן; במשולש נוטלים מחצית.' },
        { t: m('70') + ' סמ״ר', c: true, f: 'נכון: ' + m('10 · 5 + 10 · 4 ÷ 2 = 50 + 20 = 70') + ' סמ״ר. הפנים אינם חופפים ולכן השטחים מתחברים.' },
        { t: m('50') + ' סמ״ר', f: 'זהו שטח המלבן בלבד: ' + m('10 · 5 = 50') + '. חסר הגג, ששטחו 20 סמ״ר.' },
        { t: m('20') + ' סמ״ר', f: 'זהו שטח הגג בלבד: ' + m('10 · 4 ÷ 2 = 20') + '. יש להוסיף גם את המלבן, ששטחו 50 סמ״ר.' }
      ],
      hints: ['חלק ראשון הוא מלבן; חלק שני הוא משולש עם בסיס וגובה ניצבים.', 'חשב ' + m('10 · 5') + ' וגם מחצית של ' + m('10 · 4') + ', ואז חבר.']
    },
    {
      mode: 'scene', tA: 'חצר עם חור משולש',
      sub: 'שנה את גובה החור בגרירה, בכפתורים או בחיצים. השאר 90 מ״ר ואשר בכפתור, ב־Enter או ברווח.',
      tip: 'החצר החיצונית היא מלבן 12 על 8 מטרים. החור ישר־זווית ונמצא כולו בתוך המלבן; ניצביו הם בסיס 4 וגובה משתנה, שניהם במטרים.',
      aspect: [W, H], alt: 'מלבן שנים עשר על שמונה מטרים עם חור משולש ישר זווית פנימי. בסיס החור ארבעה מטרים וגובהו נשלט בין אחד לחמישה.',
      cue: 'כוון את החור והשאר 90 מ״ר', cueDone: '96 פחות 6: החצר היא 90 מ״ר. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'courtControls', text: 'המלבן 96 מ״ר. כדי להשאיר 90, צריך חור בשטח 6 מ״ר. שנה את הגובה ואשר.' }, setup: triangularCourtyard
    },
    {
      mode: 'quiz', tA: 'חור חדש: מחסרים שטח ולא אורך',
      sub: 'מלבן 14 על 9 מטרים. בתוכו חור משולש ישר־זווית, כולו פנימי, שניצביו 6 ו־4 מטרים. מה שטח המשטח שנותר?',
      tip: 'הניצבים הם בסיס וגובה מאונכים. חשב את שטח החור לפני החיסור.',
      btn: 'המשך ←', win: 'נכון. החור המשולש הוא 12 מ״ר, ומחסרים אותו מ־126 מ״ר.',
      wrongSay: 'החור אינו חלק מהמשטח, ושטח המשולש הוא מחצית מכפלת ניצביו.',
      opts: [
        { t: m('138') + ' מ״ר', f: 'חיברת את החור: ' + m('126 + 12 = 138') + '. מכיוון שהוא חסר, מחסרים את שטחו.' },
        { t: m('102') + ' מ״ר', f: 'חיסרת מלבן במקום משולש: ' + m('126 − 6 · 4 = 102') + '. שטח החור הוא מחצית המכפלה, כלומר 12 מ״ר.' },
        { t: m('114') + ' מ״ר', c: true, f: 'נכון: ' + m('14 · 9 − 6 · 4 ÷ 2 = 126 − 12 = 114') + ' מ״ר; החור כולו בתוך המלבן.' },
        { t: m('120') + ' מ״ר', f: 'חיסרת את האורך 6 מהשטח 126. אלה יחידות שונות: צריך לחסר את שטח החור, שהוא 12 מ״ר.' }
      ],
      hints: ['חשב את המלבן ואת המשולש בנפרד, באותה יחידת שטח.', 'המלבן הוא ' + m('126') + ' מ״ר; החור הוא מחצית של ' + m('6 · 4') + '.']
    },
    {
      mode: 'scene', tA: 'משושה: משלימים שתי פינות',
      sub: 'מקם את גבול המלבן בגרירה, בכפתורים או בחיצים. אשר השלמה וחיסור בכפתור, ב־Enter או ברווח; שתי הפינות יוצגו מיד.',
      tip: 'נתון משושה שנוצר ממלבן 10 על 7 ס״מ בהסרת פינות מנוגדות: משולשים ישרי־זווית עם ניצבים 3 ו־2, ו־4 ו־3 ס״מ. הפינות אינן חופפות.',
      aspect: [W, H], alt: 'משושה בעל שתי צלעות משופעות בפינות מנוגדות, בתוך מלבן משלים נשלט. לאחר התאמת הגובה לשבע מופיעות שתי הפינות המשולשות החסרות.',
      cue: 'מצא את המלבן התוחם וחסר את שתי הפינות', cueDone: '70 פחות 3 פחות 6: המשושה הוא 61 סמ״ר. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'hexControls', text: 'כוון את גובה המלבן ל־7 ס״מ. אשר כדי לראות ולחסר את שתי הפינות.' }, setup: completeHexagon
    },
    {
      mode: 'quiz', tA: 'שתי פינות: שתי הפחתות',
      sub: 'מצולע מתקבל ממלבן 12 על 8 ס״מ בהסרת שתי פינות מנוגדות שאינן חופפות. כל פינה היא משולש ישר־זווית: ניצבי הראשונה 4 ו־3 ס״מ, וניצבי השנייה 6 ו־2 ס״מ. מה שטח המצולע?',
      tip: 'כל פינה נמדדת בניצבים המאונכים שלה. חשב את שתיהן וחסר את הסכום מהמלבן.',
      btn: 'המשך ←', win: 'נכון. כל פינה היא 6 סמ״ר, ויש לחסר את שתיהן.',
      wrongSay: 'אל תשמיט פינה, ואל תחשב משולש כמו מלבן. שתי הפינות הוסרו.',
      opts: [
        { t: m('90') + ' סמ״ר', f: 'חיסרת רק פינה אחת: ' + m('96 − 6 = 90') + '. גם הפינה השנייה, בשטח 6 סמ״ר, חסרה.' },
        { t: m('72') + ' סמ״ר', f: 'חיסרת מכפלות ניצבים שלמות: ' + m('96 − 12 − 12 = 72') + '. כל פינה משולשת היא מחצית המכפלה.' },
        { t: m('108') + ' סמ״ר', f: 'הוספת את הפינות: ' + m('96 + 6 + 6 = 108') + '. הן הוסרו מהמלבן ולכן מחסרים אותן.' },
        { t: m('84') + ' סמ״ר', c: true, f: 'נכון: ' + m('12 · 8 − 4 · 3 ÷ 2 − 6 · 2 ÷ 2 = 96 − 6 − 6 = 84') + ' סמ״ר. אין חפיפה בין שתי הפינות.' }
      ],
      hints: ['שטח המלבן הוא 96 סמ״ר. מצא בנפרד את שטח כל פינה.', 'שתי מכפלות הניצבים שוות 12, ולכן כל משולש הוא 6 סמ״ר. חסר שני שטחים.']
    },
    {
      mode: 'quiz', tA: 'פירוק, חור ויחידות יחד',
      sub: 'לוח מורכב ממלבן 10 על 6 ס״מ וגג משולש מעליו, ללא חפיפת פנים, שבסיסו כל הצלע העליונה באורך 10 וגובהו הניצב 4 ס״מ. חור מלבני 2 על 3 ס״מ נמצא כולו בתוך המלבן. מה שטח הלוח שנותר, כולל היחידה?',
      tip: 'חבר את המלבן והגג, חסר את החור. התוצאה נמדדת בסנטימטרים רבועים, לא בסנטימטרים.',
      btn: 'לסיכום ←', win: 'מצוין. בחרת גם חישוב נכון וגם יחידת שטח נכונה.',
      wrongSay: 'בדוק את המחצית במשולש, את החיסור של החור ואת יחידת התוצאה.',
      opts: [
        { t: m('74') + ' ס״מ', f: 'המספר נכון, אבל ס״מ הם יחידת אורך. כפל אורכים בסנטימטרים נותן סמ״ר.' },
        { t: m('86') + ' סמ״ר', f: 'הוספת את החור: ' + m('60 + 20 + 6 = 86') + '. החור הוסר ולכן צריך לחסר את 6 הסמ״ר שלו.' },
        { t: m('74') + ' סמ״ר', c: true, f: 'נכון: ' + m('10 · 6 + 10 · 4 ÷ 2 − 2 · 3 = 60 + 20 − 6 = 74') + ' סמ״ר. הפנים אינם חופפים והחור כולו פנימי.' },
        { t: m('94') + ' סמ״ר', f: 'לא נטלת מחצית בגג: ' + m('60 + 40 − 6 = 94') + '. גג משולש הוא 20 סמ״ר, לא 40.' }
      ],
      hints: ['כתוב שלושה שטחים נפרדים: מלבן, גג וחור. רק החור מקבל סימן חיסור.', 'מתקבל ' + m('60 + 20 − 6') + '. יחידות שטח הן סמ״ר.']
    },
    {
      mode: 'finish', tA: 'לכל חלק יש מקום בחשבון השטח',
      sub: 'פירקת מצולע, חיסרת חור והשלמת שתי פינות — בלי לאבד או לספור שטח פעמיים.',
      tip: 'כל הכבוד! בחר צורות מוכרות, בדוק כיסוי בלי חפיפה, השתמש בגובה ניצב ושמור על יחידות שטח.',
      cue: 'אפשר לתרגל שוב או לחזור לדף הנושא', btn: 'שחק שוב ↻',
      finalLead: 'מחברים חלקים המכסים בדיוק את המצולע בלי חפיפה; מחסרים חורים ותוספות להשלמה. כל האורכים באותה יחידה.',
      formula: 'מלבן: ' + m('S = a · b') + ' · משולש: ' + m('S = b · h ÷ 2') + ' עם גובה ניצב לבסיס · משטח מורכב: ' + m('S = S₁ + S₂ − S₃')
    }
  ];

  window.NoamGame.boot({
    slug: 'composite-polygons-area-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'פירוק למלבן ולמשולש ללא חפיפה', math: '50 + 20 = 70' },
      { step: 4, name: 'חיסור שטח חור משולש', math: '126 − 12 = 114' },
      { step: 6, name: 'השלמה וחיסור שתי פינות', math: '96 − 6 − 6 = 84' },
      { step: 7, name: 'שילוב שטחים ובדיקת יחידות', math: '60 + 20 − 6 = 74' }
    ]
  });
}());
