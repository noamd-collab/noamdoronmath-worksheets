/** נושא 40: הוכחת ז.ז, התאמת קודקודים וחישובים — לא הגדלה לפי מראה. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var GOOD = '#166534', BAD = '#b91c1c', WARM = '#b45309';
  var DEG = Math.PI / 180;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function attrs(node, values) {
    Object.keys(values).forEach(function (key) { node.setAttribute(key, String(values[key])); });
  }
  function txt(id, x, y, value, size, colour) {
    return '<text id="' + id + '" x="' + x + '" y="' + y + '" direction="ltr" text-anchor="middle"'
      + ' font-family="Secular One,sans-serif" font-size="' + (size || 16) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function pathTriangle(id, pts, colour, dashed) {
    return '<polygon id="' + id + '" points="' + pts.map(function (p) { return p.x + ',' + p.y; }).join(' ')
      + '" fill="' + PAL.soft + '" fill-opacity=".7" stroke="' + colour + '" stroke-width="3"'
      + (dashed ? ' stroke-dasharray="7 5"' : '') + ' stroke-linejoin="round"/>';
  }
  function points(pts) { return pts.map(function (p) { return p.x + ',' + p.y; }).join(' '); }
  function fraction(numerator, denominator) {
    return '<span class="aaFraction" dir="ltr"><span>' + m(numerator) + '</span><span>' + m(denominator) + '</span></span>';
  }
  function sceneStyle() {
    return '<style>.aaHandle:focus-visible{outline:none}.aaHandle:focus-visible .aaDot{stroke:#b45309;stroke-width:7}'
      + '.aaControls{gap:8px;padding:10px 8px}.aaControls button{min-width:44px;min-height:44px}'
      + '.aaControls button:focus-visible{outline:3px solid #b45309;outline-offset:3px}'
      + '.aaFraction{display:inline-flex;flex-direction:column;align-items:stretch;vertical-align:middle;line-height:1.2;margin:0 4px;text-align:center}'
      + '.aaFraction>span{padding:2px 5px}.aaFraction>span:first-child{border-bottom:2px solid currentColor}</style>';
  }
  function handleMarkup(id, label, lo, hi, value) {
    return '<g id="' + id + '" class="aaHandle" tabindex="0" role="slider" aria-label="' + label
      + '" aria-valuemin="' + lo + '" aria-valuemax="' + hi + '" aria-valuenow="' + value
      + '" aria-valuetext="מוכן לשינוי" style="cursor:grab"><circle r="40" fill="transparent"/>'
      + '<circle class="aaDot" r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  /** Only SVG attributes change on movement; handlers are attached once. */
  function wireHandle(ctx, node, cfg) {
    node.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (delta) { event.preventDefault(); cfg.set(cfg.get() + delta * cfg.step); }
      else if (event.key === 'Home') { event.preventDefault(); cfg.set(cfg.lo); }
      else if (event.key === 'End') { event.preventDefault(); cfg.set(cfg.hi); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); cfg.check(); }
    });
    ctx.drag(node, { move: function (x, y) { cfg.set(cfg.project(x, y)); } });
  }
  function controls(ctx, prefix, title, smaller, larger, change, check) {
    var box = ctx.extra('<div class="sceneStrip aaControls"><b>' + title + '</b>'
      + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
      + '<button type="button" id="' + prefix + 'Minus" aria-label="' + smaller + '">−</button>'
      + '<bdi class="var math" id="' + prefix + 'Value" dir="ltr" aria-live="polite" style="min-width:64px"></bdi>'
      + '<button type="button" id="' + prefix + 'Plus" aria-label="' + larger + '">+</button></div></div>'
      + '<div id="' + prefix + 'Readout" role="status" aria-live="polite" style="width:100%"></div>'
      + '<div style="font-size:13px;width:100%">אפשר לגרור את הידית, להשתמש בכפתורים, או להתמקד בידית עם Tab ולשנות בחיצים. Enter או Space בודקים.</div></div>');
    box.querySelector('#' + prefix + 'Minus').addEventListener('click', function () { change(-1); });
    box.querySelector('#' + prefix + 'Plus').addEventListener('click', function () { change(1); });
    var checkButton = ctx.button('בדוק ונמק', check, { id: prefix + 'Check', target: prefix + 'Check' });
    checkButton.style.minWidth = '160px'; checkButton.style.minHeight = '48px';
    checkButton.setAttribute('aria-label', 'בדוק את ' + title + ' והצג נימוק');
    ctx.register(prefix + 'Controls', box);
    return box;
  }
  function setControl(box, prefix, label) {
    box.querySelector('#' + prefix + 'Value').textContent = label;
  }
  function success(ctx, message) {
    ctx.note(message, 'good'); ctx.sfx('correct'); ctx.solved();
    ctx.say('מצוין. הבדיקה מבוססת על הנתונים ועל נימוק, לא על מראה השרטוט.', { mood: 'happy', attn: true });
  }

  function correspondenceScene(ctx) {
    var orderIndex = 0, completed = false, orders = ['DEF', 'EFD', 'FDE'];
    // Exact 35°, 65°, 80° triangles, reflected and translated; not measured from a drawing.
    var ac = 130 * Math.sin(65 * DEG) / Math.sin(80 * DEG);
    var left = [{ x: 45, y: 190 }, { x: 175, y: 190 }, { x: 45 + ac * Math.cos(35 * DEG), y: 190 - ac * Math.sin(35 * DEG) }];
    var right = [{ x: 230, y: 80 }, { x: 360, y: 80 }, { x: 230 + ac * Math.cos(35 * DEG), y: 80 + ac * Math.sin(35 * DEG) }];
    var named = { E: right[0], F: right[1], D: right[2] };
    var angles = { E: 35, F: 65, D: 80 }, sourceAngles = [35, 65, 80];
    var svg = sceneStyle() + '<g id="aaLinks" fill="none" stroke-width="2" stroke-dasharray="5 5">'
      + '<line id="aaLink0"/><line id="aaLink1"/><line id="aaLink2"/></g>'
      + pathTriangle('aaLeft', left, PAL.ink) + pathTriangle('aaRight', right, PAL.main)
      + txt('aaA', 45, 215, 'A · 35°', 15) + txt('aaB', 175, 215, 'B · 65°', 15)
      + txt('aaC', left[2].x, left[2].y - 20, 'C · ?', 15)
      + txt('aaE', 230, 57, 'E · 35°', 15) + txt('aaF', 350, 57, 'F · 65°', 15)
      + txt('aaD', right[2].x, right[2].y + 27, 'D · ?', 15)
      + '<line x1="70" y1="295" x2="332" y2="295" stroke="' + PAL.line + '" stroke-width="6"/>'
      + txt('order0', 70, 350, 'DEF', 18) + txt('order1', 201, 350, 'EFD', 18) + txt('order2', 332, 350, 'FDE', 18)
      + handleMarkup('aaOrderHandle', 'סדר הקודקודים המתאימים ל־A B C; גרירה או חיצים משנים סדר, Enter או Space בודקים', 0, 2, orderIndex);
    ctx.draw(svg);
    var orderHandle = ctx.el('aaOrderHandle');
    var box = controls(ctx, 'aaOrder', 'סדר התאמת הקודקודים', 'עבור לסדר הקודם', 'עבור לסדר הבא', function (delta) { setOrder(orderIndex + delta); }, checkOrder);
    function renderOrder() {
      var order = orders[orderIndex], matches = 0;
      attrs(orderHandle, { transform: 'translate(' + (70 + 131 * orderIndex) + ' 295)', 'aria-valuenow': orderIndex,
        'aria-valuetext': 'A מתאים ל־' + order[0] + ', B ל־' + order[1] + ', C ל־' + order[2] + '; Enter או Space לבדיקה' });
      order.split('').forEach(function (name, i) {
        var same = sourceAngles[i] === angles[name];
        if (same) matches += 1;
        attrs(ctx.el('aaLink' + i), { x1: left[i].x, y1: left[i].y, x2: named[name].x, y2: named[name].y, stroke: same ? GOOD : BAD });
      });
      setControl(box, 'aaOrder', order);
      box.querySelector('#aaOrderReadout').innerHTML = 'התאמה מוצעת: ' + m('A ↔ ' + order[0] + ' · B ↔ ' + order[1] + ' · C ↔ ' + order[2])
        + '. נמצאו ' + m(String(matches)) + ' זוגות זוויות שוות.';
      ctx.caption('נתון: ' + m('∠A = ∠E = 35°') + ' וגם ' + m('∠B = ∠F = 65°') + '.');
      if (!completed) ctx.note('בחר סדר לפי הזוויות הנתונות, לא לפי ימין ושמאל. השלם גם את הזוויות החסרות לסכום של 180 מעלות.');
    }
    function setOrder(value) {
      if (completed) return;
      orderIndex = clamp(Math.round(value), 0, 2); renderOrder();
    }
    function checkOrder() {
      if (completed) return;
      if (orderIndex === 1) {
        completed = true;
        ctx.el('aaC').textContent = 'C · 80°'; ctx.el('aaD').textContent = 'D · 80°';
        success(ctx, 'נימוק מלא: שתי זוויות מתאימות שוות בשני משולשים, לכן לפי ז.ז ' + m('△ABC ∼ △EFD')
          + '. השלישיות שוות: ' + m('180° − 35° − 65° = 80°') + '. סדר האותיות קובע גם ' + m('AB ↔ EF, BC ↔ FD, CA ↔ DE') + '.');
      } else {
        ctx.sfx('error'); ctx.note('הסדר הזה מחבר זוויות שונות. A חייב להתאים ל־E כי שניהם 35 מעלות; B ל־F כי שניהם 65 מעלות. שתי ההתאמות קובעות את הסדר.');
      }
    }
    wireHandle(ctx, orderHandle, { lo: 0, hi: 2, step: 1, get: function () { return orderIndex; }, set: setOrder,
      check: checkOrder, project: function (x) { return (x - 70) / 131; } });
    renderOrder();
  }

  function parallelSectionScene(ctx) {
    var numerator = 2, completed = false;
    // AB=12, AC=15, BC=18; coordinates follow the cosine rule, all in one scale.
    var B = { x: 60, y: 300 }, C = { x: 348, y: 300 };
    var horizontal = (12 * 12 + 18 * 18 - 15 * 15) / (2 * 18);
    var A = { x: B.x + 16 * horizontal, y: B.y - 16 * Math.sqrt(12 * 12 - horizontal * horizontal) };
    function at(p, n) { return { x: A.x + (p.x - A.x) * n / 6, y: A.y + (p.y - A.y) * n / 6 }; }
    ctx.draw(sceneStyle() + pathTriangle('sectionBig', [A, B, C], PAL.ink)
      + '<polygon id="sectionSmall" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="3"/>'
      + '<line id="sectionDE" stroke="' + GOOD + '" stroke-width="4"/>'
      + '<path id="sectionArrow" fill="none" stroke="' + GOOD + '" stroke-width="3"/>'
      + '<path d="M192 294 l8 6 l-8 6" fill="none" stroke="' + GOOD + '" stroke-width="3"/>'
      + txt('sectionA', A.x, A.y - 19, 'A', 19) + txt('sectionB', 43, 323, 'B', 19) + txt('sectionC', 367, 323, 'C', 19)
      + txt('sectionAB', 67, 211, 'AB = 12', 14) + txt('sectionAC', 290, 183, 'AC = 15', 14)
      + txt('sectionBC', 210, 328, 'BC = 18', 15)
      + txt('sectionD', 0, 0, 'D', 17, PAL.main) + txt('sectionE', 0, 0, 'E', 17, PAL.main)
      + txt('sectionAD', 0, 0, '', 14, PAL.main) + txt('sectionAE', 0, 0, 'AE = x', 14, PAL.main)
      + handleMarkup('aaSectionHandle', 'נקודה D על AB; היא מזיזה גם את E על AC ושומרת DE מקביל ל־BC. חיצים משנים בשישית, Enter או Space בודקים', 1, 5, numerator));
    var sectionHandle = ctx.el('aaSectionHandle');
    var box = controls(ctx, 'aaSection', 'מיקום D בשישיות של AB', 'קרב את D אל A בשישית אחת', 'קרב את D אל B בשישית אחת',
      function (delta) { setSection(numerator + delta); }, checkSection);
    function renderSection() {
      var D = at(B, numerator), E = at(C, numerator), centreX = (D.x + E.x) * 0.5;
      attrs(ctx.el('sectionSmall'), { points: points([A, D, E]) });
      attrs(ctx.el('sectionDE'), { x1: D.x, y1: D.y, x2: E.x, y2: E.y });
      attrs(ctx.el('sectionArrow'), { d: 'M' + (centreX - 4) + ' ' + (D.y - 6) + ' l8 6 l-8 6' });
      attrs(ctx.el('sectionD'), { x: D.x - 20, y: D.y + 6 });
      attrs(ctx.el('sectionE'), { x: E.x + 18, y: E.y + 6 });
      attrs(ctx.el('sectionAD'), { x: (A.x + D.x) * 0.5 - 32, y: (A.y + D.y) * 0.5 - 4 });
      ctx.el('sectionAD').textContent = 'AD = ' + (2 * numerator);
      attrs(ctx.el('sectionAE'), { x: (A.x + E.x) * 0.5 + 33, y: (A.y + E.y) * 0.5 - 3 });
      attrs(sectionHandle, { transform: 'translate(' + D.x + ' ' + D.y + ')', 'aria-valuenow': numerator,
        'aria-valuetext': numerator + ' שישיות של AB; AD באורך ' + (2 * numerator) + ' סנטימטרים, AE לא ידוע. Enter או Space לבדיקה' });
      setControl(box, 'aaSection', String(numerator));
      box.querySelector('#aaSectionReadout').innerHTML = 'נתון שהישרים מקבילים, D בתוך AB ו־E בתוך AC. כעת ' + m('AD = ' + (2 * numerator))
        + ' ס״מ. המשימה: ' + m('AD = 8') + ' ס״מ. פרופורציה: ' + fraction(String(2 * numerator), '12') + ' = ' + fraction('x', '15') + '.';
      ctx.caption(m('DE ∥ BC') + ' · זווית A משותפת וזוויות מתאימות שוות, לכן ' + m('△ADE ∼ △ABC') + '.');
      if (!completed) ctx.note('הקטע המקביל נע בלי לשנות את הזוויות. מקם את D כך שהקטע AD יהיה 8 ס״מ, ואז בדוק את הפרופורציה.');
    }
    function setSection(value) {
      if (completed) return;
      numerator = clamp(Math.round(value), 1, 5); renderSection();
    }
    function checkSection() {
      if (completed) return;
      if (numerator === 4) {
        completed = true; ctx.el('sectionAE').textContent = 'AE = 10';
        success(ctx, 'D בתוך AB ו־E בתוך AC, ונתון ' + m('DE ∥ BC') + '. לכן ' + m('△ADE ∼ △ABC') + ' לפי ז.ז. '
          + 'הצלעות המתאימות הן AD עם AB ו־AE עם AC. מהפרופורציה מתקבל ' + m('12x = 8 · 15 = 120')
          + ', ולכן ' + m('x = 10') + ' ס״מ. גם ' + m('DE = 12') + ' ס״מ.');
      } else {
        ctx.sfx('error'); ctx.note('כרגע ' + m('AD = ' + (2 * numerator)) + ' ס״מ, לא 8. הזז את D; כל שישית של AB מוסיפה 2 ס״מ ל־AD. אין למדוד את הציור.');
      }
    }
    wireHandle(ctx, sectionHandle, { lo: 1, hi: 5, step: 1, get: function () { return numerator; }, set: setSection,
      check: checkSection, project: function (x, y) {
        var vx = B.x - A.x, vy = B.y - A.y;
        return 6 * ((x - A.x) * vx + (y - A.y) * vy) / (vx * vx + vy * vy);
      } });
    renderSection();
  }

  function areaToPerimeterScene(ctx) {
    var ratio = 1, completed = false;
    var small = [{ x: 60, y: 165 }, { x: 168, y: 165 }, { x: 60, y: 120 }];
    function image(k) { return [{ x: 60, y: 300 }, { x: 60 + 108 * k, y: 300 }, { x: 60, y: 300 - 45 * k }]; }
    ctx.draw(sceneStyle() + pathTriangle('measureSmall', small, PAL.ink)
      + pathTriangle('measurePrediction', image(ratio), PAL.main, true)
      + '<polygon points="' + points(image(1.5)) + '" fill="none" stroke="' + WARM + '" stroke-width="4" stroke-linejoin="round"/>'
      + '<path d="M60 152 h13 v13 M60 287 h13 v13" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + '<path d="M153 165 Q153 161 155 159 M200 300 Q200 294 203 291" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + txt('measureA', 44, 188, 'A', 17) + txt('measureB', 181, 188, 'B', 17) + txt('measureC', 44, 110, 'C', 17)
      + txt('measureD', 44, 323, 'D', 17) + txt('measureE', 231, 323, 'E', 17) + txt('measureF', 44, 223, 'F', 17)
      + txt('measure5', 43, 143, '5', 15) + txt('measure12', 111, 186, '12', 15) + txt('measure13', 122, 129, '13', 15)
      + txt('measureSmallArea', 295, 129, 'S₁ = 30', 18) + txt('measureSmallP', 295, 157, 'P₁ = 30', 18)
      + txt('measureBigArea', 295, 255, 'S₂ = 67.5', 18, WARM) + txt('measureBigP', 295, 283, 'P₂ = ?', 18, WARM)
      + '<line x1="70" y1="370" x2="332" y2="370" stroke="' + PAL.line + '" stroke-width="6"/>'
      + txt('measureLow', 70, 421, '0.5', 16) + txt('measureMid', 201, 421, '1.25', 16) + txt('measureHigh', 332, 421, '2', 16)
      + handleMarkup('aaRatioHandle', 'יחס משוער מהמשולש הקטן לגדול; חיצים משנים ברבע, Enter או Space בודקים', 0.5, 2, ratio));
    var ratioHandle = ctx.el('aaRatioHandle');
    var box = controls(ctx, 'aaRatio', 'יחס דמיון משוער', 'הקטן את היחס ברבע', 'הגדל את היחס ברבע',
      function (delta) { setRatio(ratio + delta * 0.25); }, checkRatio);
    function renderRatio() {
      attrs(ctx.el('measurePrediction'), { points: points(image(ratio)) });
      attrs(ratioHandle, { transform: 'translate(' + (70 + (ratio - 0.5) * 262 / 1.5) + ' 370)', 'aria-valuenow': ratio,
        'aria-valuetext': 'יחס משוער ' + ratio + ', שטח מחושב ' + (30 * ratio * ratio) + ' סנטימטרים רבועים; השטח הנתון 67.5. Enter או Space לבדיקה' });
      setControl(box, 'aaRatio', String(ratio));
      box.querySelector('#aaRatioReadout').innerHTML = 'הכתום מציין את המשולש הנתון; המקווקו הוא תחזית לפי היחס שבחרת. '
        + 'שטח התחזית: ' + m('30 · ' + ratio + '² = ' + (30 * ratio * ratio)) + ' סמ״ר. '
        + 'היקף התחזית: ' + m('30 · ' + ratio + ' = ' + (30 * ratio)) + ' ס״מ.';
      ctx.caption('נתון: ' + m('∠A = ∠D = 90°') + ' וגם ' + m('∠B = ∠E') + ', לכן ' + m('△ABC ∼ △DEF') + ' לפי ז.ז.');
      if (!completed) ctx.note('נתוני השטחים קובעים את היחס, לא גודל הציור: שטח קטן 30 וגדול 67.5 סמ״ר. מצא יחס חיובי שנותן את השטח הגדול, ובדוק כדי לחלץ גם את ההיקף.');
    }
    function setRatio(value) {
      if (completed) return;
      ratio = clamp(Math.round(value * 4) / 4, 0.5, 2); renderRatio();
    }
    function checkRatio() {
      if (completed) return;
      if (ratio === 1.5) {
        completed = true; ctx.el('measureBigP').textContent = 'P₂ = 45';
        success(ctx, 'המשולשים דומים לפי שני זוגות הזוויות הנתונים. יחס השטחים הוא ' + m('67.5 ÷ 30 = 2.25')
          + ', ולכן יחס הצלעות החיובי הוא ' + m('k = √2.25 = 1.5') + '. היקף הקטן ' + m('5 + 12 + 13 = 30')
          + ' ס״מ, ולכן היקף הגדול ' + m('30 · 1.5 = 45') + ' ס״מ. שטח תלוי בשני ממדים, והיקף באורכים בלבד.');
      } else {
        ctx.sfx('error'); ctx.note('ביחס שבחרת השטח המחושב ' + m(String(30 * ratio * ratio))
          + ' סמ״ר, לא 67.5. יחס השטחים הוא ריבוע יחס הצלעות; הגדל או הקטן את היחס עד שהשטח המחושב יתאים לנתון.');
      }
    }
    wireHandle(ctx, ratioHandle, { lo: 0.5, hi: 2, step: 0.25, get: function () { return ratio; }, set: setRatio,
      check: checkRatio, project: function (x) { return 0.5 + (x - 70) * 1.5 / 262; } });
    renderRatio();
  }

  var steps = [
    {
      mode: 'intro', tA: 'דמיון זווית־זווית עם אליהו',
      sub: 'קודם מוכיחים ומסדרים התאמה, ורק אז מחשבים צלעות, היקפים ושטחים.',
      tip: 'שלום, אני אליהו. בשני משולשים, שני זוגות של זוויות מתאימות שוות מספיקים לדמיון. סדר האותיות יכוון את כל החישובים.',
      emoji: '△', eq: m('△ABC ∼ △EFD'),
      note: 'אם ' + m('∠A = ∠E') + ' וגם ' + m('∠B = ∠F') + ' בשני משולשים, הם דומים לפי ז.ז. '
        + 'לכן ' + m('AB ↔ EF, BC ↔ FD, CA ↔ DE') + '. זווית אחת שווה או מראה דומה אינם מספיקים.',
      cue: 'נבנה הוכחה וחישוב', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'סדר האותיות הוא חלק מההוכחה',
      sub: 'התאם קודקודים לפי הזוויות הנתונות. גרור את ידית הסדר, השתמש בכפתורים או בחיצים, ואז בדוק עם Enter, Space או הכפתור.',
      tip: 'אל תתאים לפי המיקום בדף. זווית 35 מתאימה לזווית 35, וזווית 65 לזווית 65.',
      aspect: [402, 380], alt: 'שני משולשים בכיוונים שונים: A ו־E בזווית 35 מעלות, B ו־F בזווית 65 מעלות. קווי התאמה משתנים לפי ידית סדר קודקודים נגישה.',
      cue: 'מצא סדר נכון לשני זוגות הזוויות ובדוק', cueDone: 'ז.ז וסדר ההתאמה הוכחו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'aaOrderControls', text: 'בחר סדר קודקודים בעזרת הכפתורים או ידית הסדר, ואז לחץ על בדוק ונמק.' }, setup: correspondenceScene
    },
    {
      mode: 'quiz', tA: 'איזה סדר דמיון מוצדק?',
      sub: 'בשני משולשים נתון ' + m('∠A = 35°, ∠B = 65°, ∠E = 35°, ∠F = 65°') + '. בחר טענת דמיון בסדר נכון.',
      tip: 'האות הראשונה מתאימה לראשונה, השנייה לשנייה והשלישית לשלישית. הזוויות הן הנתונים, לא מיקום הקודקודים.',
      btn: 'המשך ←', win: 'נכון. שני זוגות שווים נותנים ז.ז, והסדר הוא A עם E, B עם F, C עם D.',
      wrongSay: 'בדוק את הזווית בכל זוג אותיות; זווית 35 אינה מתאימה לזווית 65 או 80.',
      opts: [
        { t: m('△ABC ∼ △EDF'), f: 'בסדר הזה B מתאים ל־D. אבל B בזווית 65 מעלות ו־D בזווית 80 מעלות; הסדר אינו נכון.' },
        { t: m('△ABC ∼ △DEF'), f: 'כאן A מתאים ל־D, כלומר 35 מול 80 מעלות. ז.ז מחייב התאמת קודקודים לפי זוויות שוות.' },
        { t: m('△ABC ∼ △EFD'), c: true, f: 'נכון: A עם E בזווית 35, ו־B עם F בזווית 65. לפי ז.ז המשולשים דומים; C ו־D משלימים שניהם ל־80 מעלות.' },
        { t: m('△ABC ∼ △FED'), f: 'כאן A מתאים ל־F ו־B ל־E, כלומר 35 עם 65 ולהפך. אלה זוויות שונות ולכן סדר ההתאמה שגוי.' }
      ],
      hints: ['מצא תחילה לאיזה קודקוד מתאימה הזווית של A.', 'A מתאים ל־E ו־B ל־F. הזווית השלישית בכל משולש היא ' + m('180° − 35° − 65° = 80°') + '.']
    },
    {
      mode: 'scene', tA: 'מקביל בתוך משולש — פרופורציה מדויקת',
      sub: 'D בתוך AB ו־E בתוך AC, ונתון DE מקביל ל־BC. גרור את D, השתמש בכפתורים או בחיצים עד AD = 8; בדוק עם Enter, Space או הכפתור.',
      tip: 'המקבילות מבטיחה זוויות מתאימות שוות. חשוב להשוות חלק לצלע השלמה המתאימה, לא לערבב חלק עם שארית.',
      aspect: [402, 360], alt: 'משולש ABC שאורכי צלעותיו 12, 15 ו־18. D נעה על AB ו־E על AC באותו יחס; הקטע DE נשאר מקביל ל־BC. ידית D וכפתורים שולטים ביחס.',
      cue: 'מקם AD באורך 8 ובדוק את הפרופורציה', cueDone: 'הפרופורציה נתנה AE באורך 10. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'aaSectionControls', text: 'כל שישית של AB היא שני סנטימטרים. הזז עד AD = 8, ואז בדוק.' }, setup: parallelSectionScene
    },
    {
      mode: 'quiz', tA: 'הנעלם הוא השארית, לא הצלע השלמה',
      sub: 'במשולש ABC, הנקודות D ו־E נמצאות בתוך AB ו־AC בהתאמה, ונתון ' + m('DE ∥ BC') + '. '
        + 'נתון ' + m('AD = 6, DB = 3, AE = 8, EC = x') + ' בס״מ. מהו ' + m('x') + '?',
      tip: 'AB מורכבת מ־AD ו־DB, ו־AC מורכבת מ־AE ו־EC. השתמש בז.ז ובפרופורציה של צלעות מתאימות.',
      btn: 'המשך ←', win: 'בדיוק. הצלע השלמה AC היא 12 ס״מ; השארית EC היא 4 ס״מ.',
      wrongSay: 'הנעלם נמצא ב־EC בלבד. חשב את AC לפי הדמיון ואז חסר את AE.',
      opts: [
        { t: m('4') + ' ס״מ', c: true, f: 'נכון: AB = 9. לפי ז.ז ADE דומה ל־ABC, ולכן ' + m('6 · (8 + x) = 9 · 8') + '. מתקבל ' + m('48 + 6x = 72') + ', ולכן ' + m('x = 4') + ' ס״מ.' },
        { t: m('12') + ' ס״מ', f: '12 הוא אורך AC כולה: ' + m('8 · 9 ÷ 6 = 12') + '. אבל EC היא השארית, ולכן צריך לחסר ' + m('AE = 8') + '.' },
        { t: m('6') + ' ס״מ', f: 'זהו AD הנתון, לא EC. אין נתון של שוויון הצלעות AB ו־AC; צלעות מתאימות בין המשולשים נמצאות ביחס, לא בהכרח שוות.' },
        { t: m('2') + ' ס״מ', f: '2 הוא היחס ' + m('AD ÷ DB = 6 ÷ 3') + ', לא אורך. היחס בין החלקים המתאימים נותן ' + m('8 ÷ x = 2') + ', ולכן השארית 4 ס״מ.' }
      ],
      hints: ['חשב את הצלע השלמה: ' + m('AB = 6 + 3 = 9') + '. המקבילות והזווית המשותפת נותנות ז.ז.',
        'היחס מהמשולש הקטן לגדול הוא ' + m('9 ÷ 6 = 1.5') + '. לכן ' + m('AC = 8 · 1.5 = 12') + '; חסר ממנה את AE.']
    },
    {
      mode: 'scene', tA: 'השטח נתון — מחלצים יחס והיקף',
      sub: 'המשולשים דומים לפי הזוויות הנתונות. גרור את ידית היחס, השתמש בכפתורים או בחיצים כדי להתאים את השטח המחושב ל־67.5; בדוק עם Enter, Space או הכפתור.',
      tip: 'הפעם לא נתון יחס הצלעות. יחס השטחים הוא ריבוע היחס, ולכן נצטרך יחס חיובי שהריבוע שלו מתאים למדידות.',
      aspect: [402, 450], alt: 'משולש קטן ישר זווית שצלעותיו 5, 12 ו־13, שטחו 30 והיקפו 30. משולש גדול דומה נתון בכתום בשטח 67.5; תחזית מקווקוות וידית יחס עוזרות לחלץ את יחס הדמיון וההיקף.',
      cue: 'מצא יחס חיובי שמתאים לשטח הנתון ובדוק', cueDone: 'יחס 1.5 והיקף 45 נמצאו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'aaRatioControls', text: 'השטח צריך להיות 67.5. שנה את היחס ברבעים, השווה את החישוב, ואז בדוק ונמק.' }, setup: areaToPerimeterScene
    },
    {
      mode: 'quiz', tA: 'מצלע מתאימה להיקף',
      sub: 'נתון ' + m('△ABC ∼ △EFD') + ', וצלעות ABC הן ' + m('AB = 6, BC = 8, CA = 10')
        + ' ס״מ. נתון ' + m('EF = 9') + ' ס״מ. מהו היקף EFD?',
      tip: 'סדר הדמיון קובע ש־AB מתאימה ל־EF. יחס ההיקפים שווה ליחס הצלעות המתאימות.',
      btn: 'המשך ←', win: 'נכון. ההיקף 24 מוכפל באותו יחס של הצלעות, 1.5, ולכן מתקבל 36 ס״מ.',
      wrongSay: 'בדוק קודם את זוג הצלעות המתאימות, ואז הכפל את סכום שלוש הצלעות ביחס הדמיון.',
      opts: [
        { t: m('24') + ' ס״מ', f: 'זה היקף ABC: ' + m('6 + 8 + 10 = 24') + '. אבל EF ארוכה פי 1.5 מ־AB, ולכן גם ההיקף גדל פי 1.5.' },
        { t: m('48') + ' ס״מ', f: 'הכפלת את ההיקף פי שניים. הנתונים נותנים יחס ' + m('EF ÷ AB = 9 ÷ 6 = 1.5') + ', לא 2.' },
        { t: m('54') + ' ס״מ', f: 'הכפלת את ההיקף בריבוע היחס: ' + m('24 · 1.5² = 54') + '. הריבוע שייך ליחס שטחים; היקף מוכפל ביחס הצלעות בלבד.' },
        { t: m('36') + ' ס״מ', c: true, f: 'נכון: ' + m('k = 9 ÷ 6 = 1.5') + '. הצלעות בגדול הן 9, 12 ו־15 ס״מ, ולכן היקפו ' + m('9 + 12 + 15 = 36') + ' ס״מ.' }
      ],
      hints: ['AB מתאימה ל־EF לפי סדר האותיות. מצא את הכופל ' + m('9 ÷ 6') + '.', 'יחס ההיקפים הוא יחס הצלעות. הכפל ' + m('6 + 8 + 10 = 24') + ' ב־' + m('1.5') + '.']
    },
    {
      mode: 'quiz', tA: 'משטחים אל צלע במשולש הקטן',
      sub: 'שני משולשים דומים. שטח הקטן ' + m('20') + ' סמ״ר ושטח הגדול ' + m('45')
        + ' סמ״ר. צלע בגדול היא ' + m('18') + ' ס״מ. מה אורך הצלע המתאימה בקטן?',
      tip: 'מצא את השורש החיובי של יחס השטחים. המעבר מהגדול לקטן דורש חילוק ביחס הצלעות.',
      btn: 'לסיכום ←', win: 'נכון. יחס השטחים 2.25 נותן יחס צלעות 1.5; מהגדול לקטן מחלקים ומקבלים 12 ס״מ.',
      wrongSay: 'אל תחלק את הצלע ביחס השטחים. הוצא שורש חיובי, ואז בדוק גם את כיוון המעבר.',
      opts: [
        { t: m('8') + ' ס״מ', f: 'חילקת ביחס השטחים ' + m('45 ÷ 20 = 2.25') + ': ' + m('18 ÷ 2.25 = 8') + '. לצלע צריך את השורש החיובי של 2.25, שהוא 1.5.' },
        { t: m('12') + ' ס״מ', c: true, f: 'נכון: ' + m('k² = 45 ÷ 20 = 2.25') + ', ולכן ' + m('k = 1.5') + ' כי אורכים חיוביים. מהגדול לקטן: ' + m('18 ÷ 1.5 = 12') + ' ס״מ.' },
        { t: m('27') + ' ס״מ', f: 'מצאת יחס צלעות 1.5 אבל כפלת: ' + m('18 · 1.5 = 27') + '. כאן מתחילים בצלע הגדולה וצריך לחלק כדי למצוא את הקטנה.' },
        { t: m('40.5') + ' ס״מ', f: 'גם כפלת במקום לחלק וגם השתמשת ביחס השטחים: ' + m('18 · 2.25 = 40.5') + '. לצלע בקטן מחלקים ביחס הצלעות החיובי 1.5.' }
      ],
      hints: ['יחס השטחים גדול לקטן הוא ' + m('45 ÷ 20 = 2.25') + '. איזה מספר חיובי בריבוע נותן 2.25?',
        m('1.5² = 2.25') + '. הצלע 18 נמצאת בגדול, ולכן הצלע הקטנה היא ' + m('18 ÷ 1.5') + '.']
    },
    {
      mode: 'finish', tA: 'הוכחת, התאמת וחישבת',
      sub: 'ז.ז מצדיק דמיון; סדר הקודקודים שומר על הפרופורציה, ועל ההבדל בין אורך לשטח.',
      tip: 'כל הכבוד. קודם נתונים ומשפט, אחר כך התאמת צלעות, ולבסוף חישוב עם יחס בכיוון הנכון.',
      cue: 'אפשר לחזור למשחק או לתרגל בנושא', btn: 'שחק שוב ↻',
      finalLead: 'בשני משולשים, שני זוגות של זוויות מתאימות שוות מספיקים לדמיון. עבור יחס חיובי מהקטן לגדול:',
      formula: m('k > 0') + ' · צלעות מתאימות והיקפים ' + m('× k') + ' · שטחים ' + m('× k²')
        + ' · משטח לצלע: ' + m('k = √(S₂ ÷ S₁)') + ' · תמיד שומרים על סדר התאמת הקודקודים.'
    }
  ];
  window.NoamGame.boot({
    slug: 'aa-similarity-calculations-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'הוכחת זווית־זווית וסדר קודקודים', math: '△ABC ∼ △EFD' },
      { step: 4, name: 'פרופורציה וחילוץ קטע חסר', math: '6(8 + x) = 9 · 8 ⇒ x = 4' },
      { step: 6, name: 'יחס צלעות והיקפים', math: '24 · 1.5 = 36' },
      { step: 7, name: 'יחס שטחים וכיוון החישוב', math: '18 ÷ √2.25 = 12' }
    ]
  });
}());
