/** נושא 13: המעוין — מוכיחים עם אליהו. דף הלימוד: /rhombus-grade-9. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 360, H = 330, DEG = Math.PI / 180;
  var GOOD = '#166534', ORANGE = '#b45309', BLUE = '#1d4ed8';

  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
  function attrs(ctx, id, values) {
    var node = ctx.el(id);
    Object.keys(values).forEach(function (key) { node.setAttribute(key, String(values[key])); });
  }
  function points(vertices) {
    return vertices.map(function (p) { return p.x + ',' + p.y; }).join(' ');
  }
  function segment(ctx, id, p, q) { attrs(ctx, id, { x1: p.x, y1: p.y, x2: q.x, y2: q.y }); }
  function labelMarkup(id, size, colour) {
    return '<text id="' + id + '" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="'
      + (size || 16) + '" fill="' + (colour || PAL.ink) + '"></text>';
  }
  function label(ctx, id, x, y, value) {
    attrs(ctx, id, { x: x, y: y }); ctx.el(id).textContent = value;
  }
  function handleMarkup(id, name, low, high, value) {
    return '<g id="' + id + '" class="rh-handle" tabindex="0" role="slider" aria-label="' + name
      + '" aria-valuemin="' + low + '" aria-valuemax="' + high + '" aria-valuenow="' + value
      + '" aria-orientation="horizontal" style="cursor:grab">'
      + '<circle r="40" fill="transparent" style="pointer-events:all"/>'
      + '<circle class="rh-dot" r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3" style="pointer-events:none"/></g>';
  }
  function focusStyle() {
    return '<style>.rh-handle:focus-visible{outline:none}.rh-handle:focus-visible .rh-dot{stroke:#f59e0b;stroke-width:7}</style>';
  }
  function quadMarkup(diagonalBD) {
    var out = focusStyle()
      + '<polygon id="rhFill1" fill="#dbeafe" fill-opacity=".7"/>'
      + '<polygon id="rhFill2" fill="#fef3c7" fill-opacity=".7"/>'
      + '<polygon id="rhQuad" fill="none" stroke="' + PAL.ink + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<line id="rhAC" stroke="' + BLUE + '" stroke-width="3"/>';
    if (diagonalBD) out += '<line id="rhBD" stroke="' + PAL.dark + '" stroke-width="2.5" stroke-dasharray="6 4"/>';
    ['A', 'B', 'C', 'D'].forEach(function (key) { out += labelMarkup('rhLabel' + key, 17); });
    return out;
  }
  function controls(ctx, prefix, name, minusName, plusName, initial, instructions) {
    ctx.svg.setAttribute('role', 'group');
    var box = ctx.extra('<style>.rh-controls{display:flex;flex-direction:column;gap:8px;text-align:center;line-height:1.7}'
      + '.rh-controls .rh-stepper{display:flex;gap:8px;align-items:center;justify-content:center}'
      + '.rh-controls button{min-width:48px;min-height:48px;border:2px solid ' + PAL.main + ';border-radius:12px;background:#fff;color:' + PAL.dark + ';font:700 18px Heebo,sans-serif}'
      + '.rh-controls button:focus-visible{outline:3px solid #b45309;outline-offset:3px}'
      + '.rh-controls bdi{min-width:58px}.rh-controls .rh-help{font-size:13px}</style>'
      + '<div class="rh-controls"><b>' + name + '</b><div class="rh-stepper" dir="ltr">'
      + '<button type="button" id="' + prefix + 'Minus" aria-label="' + minusName + '">−</button>'
      + '<bdi id="' + prefix + 'Value" dir="ltr" class="math" aria-live="polite">' + initial + '</bdi>'
      + '<button type="button" id="' + prefix + 'Plus" aria-label="' + plusName + '">+</button></div>'
      + '<div class="rh-help">' + instructions + '</div></div>');
    ctx.register(prefix + 'Controls', box);
    return box;
  }
  function proofButton(ctx, id, text, onClick, ghost) {
    var button = ctx.button(text, onClick, { id: id, target: id, ghost: !!ghost });
    button.setAttribute('aria-label', text);
    button.style.minHeight = '48px'; button.style.minWidth = '44px';
    button.style.maxWidth = '100%'; button.style.whiteSpace = 'normal';
    return button;
  }
  /** Every slider uses the same set operation for drag, native buttons and keys. */
  function bindSlider(ctx, cfg) {
    var handle = ctx.el(cfg.id);
    ctx.el(cfg.prefix + 'Minus').addEventListener('click', function () { cfg.set(cfg.get() - cfg.step); });
    ctx.el(cfg.prefix + 'Plus').addEventListener('click', function () { cfg.set(cfg.get() + cfg.step); });
    handle.addEventListener('keydown', function (event) {
      var key = event.key;
      if (key === 'ArrowRight' || key === 'ArrowUp') { event.preventDefault(); cfg.set(cfg.get() + cfg.step); }
      else if (key === 'ArrowLeft' || key === 'ArrowDown') { event.preventDefault(); cfg.set(cfg.get() - cfg.step); }
      else if (key === 'Home' || key === 'End') { event.preventDefault(); cfg.set(key === 'Home' ? cfg.min : cfg.max); }
      else if (key === 'Enter' || key === ' ') { event.preventDefault(); cfg.inspect(); }
    });
    ctx.drag(handle, { move: function (x, y) { cfg.set(cfg.project(x, y)); }, end: cfg.inspect });
  }
  function sliderReadout(ctx, id, prefix, value, text, low, high) {
    attrs(ctx, id, { 'aria-valuenow': value, 'aria-valuetext': text });
    ctx.el(prefix + 'Value').textContent = text;
    ctx.el(prefix + 'Minus').disabled = value === low;
    ctx.el(prefix + 'Plus').disabled = value === high;
  }
  function success(ctx, note, speech) {
    ctx.note(note, 'good'); ctx.sfx('correct'); ctx.solved();
    ctx.say(speech, { mood: 'happy', attn: true }); ctx.burst(12);
  }
  /** Sides stay equal while the vertex angle changes; triangles show the SSS proof. */
  function bisectorScene(ctx) {
    var alpha = 60, proved = false;
    var vertices, baseX, sidePixels = 120;
    ctx.draw(quadMarkup(false)
      + '<g id="rhAngleProof" display="none"><path id="rhArc1" fill="none" stroke="' + BLUE + '" stroke-width="3"/>'
      + '<path id="rhArc2" fill="none" stroke="' + ORANGE + '" stroke-width="3"/>'
      + labelMarkup('rhHalf1', 14, BLUE) + labelMarkup('rhHalf2', 14, ORANGE) + '</g>'
      + labelMarkup('rhEqualSides', 17) + labelMarkup('rhAngleValue', 15)
      + handleMarkup('rhAngleHandle', 'קודקוד D במעוין: חיצים משנים את זווית A בעשר מעלות; Enter או רווח בודקים, ואז בוחרים נימוק בכפתור', 60, 120, alpha));
    controls(ctx, 'rhAngle', 'זווית A; ארבע הצלעות נשארות באורך 6', 'הקטן את זווית A בעשר מעלות', 'הגדל את זווית A בעשר מעלות', '60°',
      'גרור את D, או השתמש בכפתורי מינוס ופלוס. בחיצים: ימינה או למעלה מגדילים, שמאלה או למטה מקטינים. Enter או רווח בודקים את הזווית; Tab מגיע לנימוקים, ו־Enter או רווח בוחרים.');
    function polar(p, radius, degrees) {
      return { x: p.x + radius * Math.cos(degrees * DEG), y: p.y - radius * Math.sin(degrees * DEG) };
    }
    function arcPath(p, from, to) {
      var u = polar(p, 28, from), v = polar(p, 28, to);
      return 'M' + u.x + ' ' + u.y + ' A28 28 0 0 0 ' + v.x + ' ' + v.y;
    }
    function renderAngle() {
      var offset = sidePixels * Math.cos(alpha * DEG), height = sidePixels * Math.sin(alpha * DEG);
      var minimum = Math.min(0, offset), width = sidePixels + Math.abs(offset);
      baseX = (W - width) / 2 - minimum;
      vertices = [
        { x: baseX, y: 252 }, { x: baseX + sidePixels, y: 252 },
        { x: baseX + sidePixels + offset, y: 252 - height }, { x: baseX + offset, y: 252 - height }
      ];
      attrs(ctx, 'rhQuad', { points: points(vertices) });
      attrs(ctx, 'rhFill1', { points: points([vertices[0], vertices[1], vertices[2]]) });
      attrs(ctx, 'rhFill2', { points: points([vertices[0], vertices[3], vertices[2]]) });
      segment(ctx, 'rhAC', vertices[0], vertices[2]);
      ['A', 'B', 'C', 'D'].forEach(function (key, i) {
        label(ctx, 'rhLabel' + key, vertices[i].x + (i === 0 || i === 3 ? -17 : 17), vertices[i].y + (i < 2 ? 20 : -13), key);
      });
      attrs(ctx, 'rhAngleHandle', { transform: 'translate(' + vertices[3].x + ' ' + vertices[3].y + ')' });
      sliderReadout(ctx, 'rhAngleHandle', 'rhAngle', alpha, alpha + '°', 60, 120);
      label(ctx, 'rhEqualSides', 180, 306, 'AB = BC = CD = DA = 6');
      label(ctx, 'rhAngleValue', 180, 43, '∠BAD = ' + alpha + '°');
      attrs(ctx, 'rhAngleProof', { display: proved ? 'inline' : 'none' });
      attrs(ctx, 'rhArc1', { d: arcPath(vertices[0], 0, alpha / 2) });
      attrs(ctx, 'rhArc2', { d: arcPath(vertices[0], alpha / 2, alpha) });
      var p1 = polar(vertices[0], 52, alpha / 4), p2 = polar(vertices[0], 63, alpha * 3 / 4);
      label(ctx, 'rhHalf1', p1.x, p1.y, (alpha / 2) + '°');
      label(ctx, 'rhHalf2', p2.x, p2.y, (alpha / 2) + '°');
      ctx.caption(m('AB = AD · BC = DC · AC = AC'));
      if (proved) ctx.note('ההוכחה נשארת נכונה גם כשמשנים את הצורה: המשולשים ABC ו־ADC חופפים לפי צלע־צלע־צלע. לכן AC חוצה את זוויות A ו־C. כאן חצי זווית A הוא ' + m((alpha / 2) + '°') + '.', 'good');
      else ctx.note('זהו מעוין נתון: כל הצלעות שוות. כוון את זווית A ל־' + m('80°') + ', ואז בחר נימוק לחציית הזווית על ידי AC. מראה השרטוט אינו הוכחה.');
    }
    function setAngle(value) { alpha = clamp(Math.round(value / 10) * 10, 60, 120); renderAngle(); }
    function inspectAngle() {
      if (proved) return;
      if (alpha !== 80) ctx.note('המטרה כרגע היא ' + m('80°') + '. שנה את הזווית בגרירה, בכפתורים או בחיצים.');
      else ctx.note('הזווית היא ' + m('80°') + '. עכשיו בחר נימוק של חפיפת המשולשים משני צדי AC.');
    }
    proofButton(ctx, 'rhBisectorProof', 'צלע־צלע־צלע: ' + m('AB = AD') + ', ' + m('BC = DC') + ', ו־' + m('AC') + ' משותפת', function () {
      if (proved) return;
      if (alpha !== 80) { inspectAngle(); return; }
      proved = true; renderAngle();
      success(ctx, 'המשולשים ABC ו־ADC חופפים לפי צלע־צלע־צלע. לכן ' + m('∠BAC = ∠CAD = 40°') + '. באותה חפיפה, גם זווית C נחצית.', 'מצוין. השוויון של חצאי הזווית נובע מחפיפה, לא ממדידה.');
    });
    proofButton(ctx, 'rhBisectorLooks', 'AC נראה באמצע הזווית, ולכן הוא חוצה אותה', function () {
      if (!proved) { ctx.sfx('error'); ctx.note('מראה או מדידה אינם הוכחה. במעוין יש שתי זוגות צלעות שוות ואלכסון משותף; השתמש בחפיפה לפי צלע־צלע־צלע.'); }
    }, true);
    bindSlider(ctx, {
      id: 'rhAngleHandle', prefix: 'rhAngle', get: function () { return alpha; }, set: setAngle,
      step: 10, min: 60, max: 120, inspect: inspectAngle,
      project: function (x, y) { return Math.atan2(252 - y, x - baseX) / DEG; }
    });
    renderAngle();
  }
  /** Move a candidate P along AC; congruence at its midpoint makes adjacent angles equal. */
  function perpendicularScene(ctx) {
    var position = 3, proved = false;
    var A = { x: 68, y: 175 }, B = { x: 180, y: 91 }, C = { x: 292, y: 175 }, D = { x: 180, y: 259 };
    ctx.draw(quadMarkup(true)
      + '<line id="rhCandidate" stroke="' + ORANGE + '" stroke-width="3"/>'
      + '<path id="rhRightMark" fill="none" stroke="' + GOOD + '" stroke-width="3" display="none"/>'
      + '<circle cx="180" cy="175" r="4" fill="' + PAL.ink + '"/>'
      + labelMarkup('rhOLabel', 14) + labelMarkup('rhPLabel', 14, ORANGE)
      + labelMarkup('rhHalvesLabel', 16) + labelMarkup('rhBPLabel', 14, ORANGE)
      + handleMarkup('rhMiddleHandle', 'נקודה P על AC: חיצים משנים את AP ביחידה; Enter או רווח בודקים, ואז בוחרים נימוק בכפתור', 1, 7, position));
    controls(ctx, 'rhMiddle', 'אורך AP; האלכסון AC באורך 8', 'הזז את P יחידה אחת לכיוון A', 'הזז את P יחידה אחת לכיוון C', '3',
      'גרור את P על AC, או השתמש בכפתורים. חץ ימינה או למעלה מזיז לכיוון C, וחץ שמאלה או למטה לכיוון A. Enter או רווח בודקים את המיקום. Tab לנימוקים; Enter או רווח לבחירה.');
    function renderMiddle() {
      var P = { x: A.x + position * 28, y: A.y };
      attrs(ctx, 'rhQuad', { points: points([A, B, C, D]) });
      attrs(ctx, 'rhFill1', { points: points([A, B, P]) });
      attrs(ctx, 'rhFill2', { points: points([C, B, P]) });
      segment(ctx, 'rhAC', A, C); segment(ctx, 'rhBD', B, D); segment(ctx, 'rhCandidate', B, P);
      label(ctx, 'rhLabelA', 48, 181, 'A'); label(ctx, 'rhLabelB', 180, 64, 'B');
      label(ctx, 'rhLabelC', 312, 181, 'C'); label(ctx, 'rhLabelD', 180, 284, 'D');
      label(ctx, 'rhOLabel', 195, 199, 'O'); label(ctx, 'rhPLabel', P.x, 157, position === 4 ? 'P = O' : 'P');
      label(ctx, 'rhHalvesLabel', 180, 314, 'AP = ' + position + ' · PC = ' + (8 - position));
      label(ctx, 'rhBPLabel', 271, 54, 'AB = BC = 5');
      attrs(ctx, 'rhMiddleHandle', { transform: 'translate(' + P.x + ' ' + P.y + ')' });
      sliderReadout(ctx, 'rhMiddleHandle', 'rhMiddle', position, String(position), 1, 7);
      attrs(ctx, 'rhRightMark', { d: 'M195 175 V160 H180', display: proved && position === 4 ? 'inline' : 'none' });
      ctx.caption('ABCD מעוין נתון; O מפגש האלכסונים. הקטע הכתום הוא BP.');
      if (position !== 4) ctx.note('P עדיין אינה O: ' + m('AP ≠ PC') + '. מקם את P באמצע AC. האלכסון BD מקווקו; BP הכתום אינו אלכסון כל עוד P אינה O.');
      else if (proved) ctx.note('P היא O. המשולשים ABO ו־CBO חופפים לפי צלע־צלע־צלע; הזוויות ב־O שוות וגם צמודות. לכן ' + m('∠AOB = ∠BOC = 90°') + ', והאלכסונים מאונכים.', 'good');
      else ctx.note('P היא O: ' + m('AO = OC = 4') + '. במעוין יש ' + m('AB = CB') + ', ו־BO משותפת. החפיפה נותנת שתי זוויות שוות ב־O. מה משלימים כדי להוכיח מאונכות?');
    }
    function setMiddle(value) { position = clamp(Math.round(value), 1, 7); renderMiddle(); }
    function inspectMiddle() {
      if (position !== 4) ctx.note('כדי להגיע ל־O צריך ' + m('AP = PC = 4') + '. המשך בגרירה, בכפתורים או בחיצים.');
      else if (!proved) ctx.note('האמצע נמצא. כעת בחר נימוק שמסביר למה שתי הזוויות השוות ב־O הן דווקא ישרות.');
    }
    proofButton(ctx, 'rhPerpendicularProof', 'החפיפה נותנת זוויות שוות; ' + m('A, O, C') + ' על ישר, לכן השוות גם צמודות וכל אחת ' + m('90°'), function () {
      if (proved) return;
      if (position !== 4) { inspectMiddle(); return; }
      proved = true; renderMiddle();
      success(ctx, 'במעוין, האלכסונים חוצים זה את זה, ולכן ' + m('AO = OC') + '. עם ' + m('AB = CB') + ' ו־BO משותפת מתקבלת חפיפה. זוויות שוות וצמודות מסתכמות ב־' + m('180°') + ', לכן כל אחת ' + m('90°') + ' ו־' + m('AC ⟂ BD') + '.', 'בדיוק. חפיפה נותנת שוויון, והקו הישר נותן תשעים מעלות.');
    });
    proofButton(ctx, 'rhPerpendicularEqual', 'כל שתי זוויות שוות הן זוויות ישרות', function () {
      if (!proved) { ctx.sfx('error'); ctx.note('שוויון לבדו אינו מספיק: גם שתי זוויות של ' + m('40°') + ' שוות. כאן הן גם צמודות על הישר AC, וסכומן ' + m('180°') + '.'); }
    }, true);
    bindSlider(ctx, {
      id: 'rhMiddleHandle', prefix: 'rhMiddle', get: function () { return position; }, set: setMiddle,
      step: 1, min: 1, max: 7, inspect: inspectMiddle,
      project: function (x) { return (x - A.x) / 28; }
    });
    renderMiddle();
  }
  /** A true parallelogram, with one adjacent side varying along a fixed 70-degree ray. */
  function sufficientScene(ctx) {
    var side = 4, proved = false, fixedSide = 6, scale = 25, angle = 70;
    var A = { x: 55, y: 266 }, vertices;
    ctx.draw(quadMarkup(true)
      + labelMarkup('rhOpposite1', 15, BLUE) + labelMarkup('rhOpposite2', 15, ORANGE)
      + labelMarkup('rhFixedAngle', 15) + labelMarkup('rhShapeName', 17)
      + handleMarkup('rhSideHandle', 'צלע AD במקבילית: חיצים משנים את אורכה ביחידה; Enter או רווח בודקים, ואז בוחרים הוכחה בכפתור', 3, 7, side));
    controls(ctx, 'rhSide', 'אורך AD; המקביליות נשמרת וזווית A היא 70°', 'קצר את AD ביחידה', 'הארך את AD ביחידה', '4',
      'גרור את D לאורך הקרן, או שנה את AD בכפתורים. חץ ימינה או למעלה מאריך, שמאלה או למטה מקצר. Enter או רווח בודקים. Tab מגיע לכפתורי ההוכחה; Enter או רווח בוחרים נימוק.');
    function renderSide() {
      var offset = side * scale * Math.cos(angle * DEG), height = side * scale * Math.sin(angle * DEG);
      vertices = [A, { x: A.x + fixedSide * scale, y: A.y },
        { x: A.x + fixedSide * scale + offset, y: A.y - height }, { x: A.x + offset, y: A.y - height }];
      attrs(ctx, 'rhQuad', { points: points(vertices) });
      attrs(ctx, 'rhFill1', { points: points([vertices[0], vertices[1], vertices[2]]) });
      attrs(ctx, 'rhFill2', { points: points([vertices[0], vertices[3], vertices[2]]) });
      segment(ctx, 'rhAC', vertices[0], vertices[2]); segment(ctx, 'rhBD', vertices[1], vertices[3]);
      ['A', 'B', 'C', 'D'].forEach(function (key, i) {
        label(ctx, 'rhLabel' + key, vertices[i].x + (i === 0 || i === 3 ? -17 : 17), vertices[i].y + (i < 2 ? 18 : -13), key);
      });
      attrs(ctx, 'rhSideHandle', { transform: 'translate(' + vertices[3].x + ' ' + vertices[3].y + ')' });
      sliderReadout(ctx, 'rhSideHandle', 'rhSide', side, String(side), 3, 7);
      label(ctx, 'rhOpposite1', 180, 308, 'AB = CD = 6');
      label(ctx, 'rhOpposite2', 180, 35, 'AD = BC = ' + side);
      label(ctx, 'rhFixedAngle', 97, 242, '70°');
      label(ctx, 'rhShapeName', 180, 60, side === 6 ? 'AB = BC = CD = DA' : 'AB ≠ BC');
      ctx.caption('נתון: ABCD מקבילית · ' + m('∠BAD = 70°'));
      if (side !== 6) ctx.note('במקבילית צלעות נגדיות שוות: ' + m('AB = CD = 6') + ', ו־' + m('AD = BC = ' + side) + '. כדי להוכיח מעוין, השווה זוג צלעות סמוכות: הבא את AD לאורך 6.');
      else if (!proved) ctx.note('כעת יש גם ' + m('AB = AD = 6') + '. חבר את הנתון החדש לתכונת הצלעות הנגדיות במקבילית, ובחר הוכחה.');
      else ctx.note('כל ארבע הצלעות שוות, ולכן זה מעוין. הוא אינו ריבוע: זווית A היא ' + m('70°') + ', ואילו בריבוע כל הזוויות ישרות.', 'good');
    }
    function setSide(value) { side = clamp(Math.round(value), 3, 7); renderSide(); }
    function inspectSide() {
      if (side !== 6) ctx.note('הצלע הסמוכה צריכה להיות שווה ל־AB, שאורכה ' + m('6') + '. שנה את AD.');
      else if (!proved) ctx.note('האורכים מתאימים. בחר הוכחה שמשתמשת במפורש בנתון ש־ABCD מקבילית.');
    }
    proofButton(ctx, 'rhSufficientProof', 'במקבילית ' + m('AB = CD') + ' וגם ' + m('AD = BC') + '; עם ' + m('AB = AD') + ' כל ארבע הצלעות שוות', function () {
      if (proved) return;
      if (side !== 6) { inspectSide(); return; }
      proved = true; renderSide();
      success(ctx, 'הנתון הוא מקבילית. לכן ' + m('AB = CD') + ' ו־' + m('AD = BC') + '. הוספנו ' + m('AB = AD') + ', ומתקבל ' + m('AB = BC = CD = DA = 6') + '. זהו מעוין שאינו ריבוע, כי ' + m('∠A = 70° ≠ 90°') + '.', 'מעולה. זוג סמוכות שוות מספיק בתוך מקבילית, לא בכל מרובע.');
    });
    proofButton(ctx, 'rhSufficientAny', 'שתי צלעות סמוכות שוות מספיקות בכל מרובע', function () {
      if (!proved) { ctx.sfx('error'); ctx.note('לא בכל מרובע. זוג סמוכות שוות אינו קובע את שתי הצלעות האחרות. כאן צריך את הנתון מקבילית, שמבטיח שוויון של כל זוג צלעות נגדיות.'); }
    }, true);
    proofButton(ctx, 'rhSufficientSquare', 'כל הצלעות שוות, ולכן זה בהכרח ריבוע', function () {
      if (!proved) { ctx.sfx('error'); ctx.note('ארבע צלעות שוות מגדירות מעוין, לא בהכרח ריבוע. במודל זווית A נשארת ' + m('70°') + ', ולכן אינה ישרה.'); }
    }, true);
    bindSlider(ctx, {
      id: 'rhSideHandle', prefix: 'rhSide', get: function () { return side; }, set: setSide,
      step: 1, min: 3, max: 7, inspect: inspectSide,
      project: function (x, y) { return ((x - A.x) * Math.cos(angle * DEG) + (A.y - y) * Math.sin(angle * DEG)) / scale; }
    });
    renderSide();
  }

  var steps = [
    {
      mode: 'intro', tA: 'המעוין — מוכיחים עם אליהו',
      sub: 'מארבע צלעות שוות אל חוצי זוויות, אלכסונים מאונכים והוכחות.',
      tip: 'שלום, אני אליהו. היום לא נסתפק בצורה שנראית כמו מעוין; נבנה נימוק לכל תכונה.',
      eq: m('AB = BC = CD = DA'),
      note: 'מעוין הוא מקבילית שכל צלעותיה שוות. אלכסוניו חוצים זה את זה, מאונכים זה לזה, וכל אחד מהם חוצה את הזוויות בקצותיו. ריבוע הוא מעוין מיוחד; לא כל מעוין הוא ריבוע.',
      cue: 'מתחילים מצלעות שוות ומוכיחים', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'אלכסון שחוצה זווית — בזכות חפיפה',
      sub: 'כוון את זווית A ל־80° בגרירה, בכפתורים או בחיצים; Enter או רווח בודקים. אחר כך בחר נימוק לחפיפה.',
      tip: 'ABCD הוא מעוין נתון. האלכסון AC מחלק אותו למשולשים ABC ו־ADC. אילו שלוש צלעות מתאימות שוות?',
      aspect: [W, H], alt: 'מעוין בעל ארבע צלעות באורך 6, קודקוד D נשלט בגרירה בכפתורים ובחיצים ומשנה את זווית A. האלכסון AC מפריד שני משולשים צבעוניים; נימוק חפיפה חושף שתי זוויות שוות.',
      cue: 'זווית A של 80° והוכחת צלע־צלע־צלע', cueDone: 'החפיפה הוכחה: AC חוצה את זוויות A ו־C', btn: 'המשך ←',
      nudge: { target: 'rhAngleControls', text: 'הגדל את זווית A בשני צעדים. אחר כך בחר חפיפה, לא טענה לפי מראה.' },
      setup: bisectorScene
    },
    {
      mode: 'quiz', tA: 'מהו חצי זווית המעוין?',
      sub: 'נתון מעוין ABCD שבו ' + m('∠BAD = 76°') + '. מהי ' + m('∠BAC') + '?',
      tip: 'במעוין האלכסון AC חוצה את זווית A. מחלקים את הזווית הנתונה לשני חלקים שווים.',
      btn: 'המשך ←', win: 'נכון. האלכסון חוצה את הזווית בקצהו, וכל חצי הוא 38 מעלות.',
      wrongSay: 'הזווית הישרה היא במפגש האלכסונים. כאן מבקשים חצי מזווית A.',
      opts: [
        { t: m('76°'), f: 'זו כל זווית BAD. האלכסון AC חוצה אותה, ולכן BAC קטנה פי שניים.' },
        { t: m('38°'), c: true, f: 'במעוין AC חוצה את זווית A: ' + m('76 ÷ 2 = 38') + ', ולכן ' + m('∠BAC = 38°') + '.' },
        { t: m('52°'), f: 'זה חצי הזווית הסמוכה B: ' + m('(180 − 76) ÷ 2 = 52') + '. בשאלה מבקשים את חצי זווית A.' },
        { t: m('90°'), f: 'האלכסונים מאונכים במפגשם, אך BAC היא זווית בקודקוד A, לא במפגש האלכסונים.' }
      ],
      hints: ['במעוין, AC חוצה את הזוויות בקצות A ו־C.', 'כל זווית A היא 76 מעלות. חשב ' + m('76 ÷ 2') + '.']
    },
    {
      mode: 'scene', tA: 'למה האלכסונים מאונכים?',
      sub: 'מקם את P באמצע AC בגרירה, בכפתורים או בחיצים. Enter או רווח בודקים; אחר כך בחר נימוק לזווית ישרה.',
      tip: 'במעוין האלכסונים חוצים זה את זה. כשהנקודה P מגיעה ל־O, יש שתי צלעות שוות ו־BO משותפת למשולשים ABO ו־CBO.',
      aspect: [W, H], alt: 'מעוין ABCD שאלכסונו AC באורך 8 ואלכסונו BD מקווקו. P נעה על AC בגרירה, בכפתורים או בחיצים. הקטע BP מחלק שני משולשים; כשהיא באמצע, P היא O והחפיפה מסבירה מאונכות.',
      cue: 'אמצע AC, חפיפה ושתי זוויות שוות וצמודות', cueDone: 'הוכחת שהאלכסונים מאונכים', btn: 'המשך ←',
      nudge: { target: 'rhMiddleControls', text: 'הבא את AP ל־4. שוויון הזוויות צריך גם את העובדה שהן צמודות על ישר.' },
      setup: perpendicularScene
    },
    {
      mode: 'quiz', tA: 'האלכסונים בונים משולש ישר־זווית',
      sub: 'במעוין ABCD, הנקודה O היא מפגש האלכסונים. נתון ' + m('∠ABO = 34°') + '. מהי ' + m('∠BAO') + '?',
      tip: 'האלכסונים מאונכים, ולכן AOB הוא משולש ישר־זווית ב־O. סכום שתי הזוויות האחרות הוא 90 מעלות.',
      btn: 'המשך ←', win: 'נכון. תשעים ועוד שלושים וארבע ועוד חמישים ושש הם מאה ושמונים.',
      wrongSay: 'חשב במשולש AOB: הזווית ב־O היא ישרה. אין נתון שהזוויות ב־A וב־B שוות.',
      opts: [
        { t: m('34°'), f: 'העתקת את הזווית ב־B. AOB אינו בהכרח משולש שווה־שוקיים; הזוויות החדות משלימות ל־90 מעלות.' },
        { t: m('68°'), f: 'זהו כפל של 34, שנותן את כל זווית ABC כי BD חוצה אותה. מבקשים כאן BAO.' },
        { t: m('146°'), f: 'השלמת את 34 ל־180 בלי להפחית את הזווית הישרה ב־O. זו אינה הזווית השלישית במשולש.' },
        { t: m('56°'), c: true, f: 'במעוין ' + m('AC ⟂ BD') + ', לכן ' + m('∠AOB = 90°') + '. במשולש AOB: ' + m('180 − 90 − 34 = 56') + ' מעלות.' }
      ],
      hints: ['הנקודות A ו־O נמצאות על AC, ו־B ו־O על BD. מה הזווית במפגש האלכסונים?', 'אחרי הזווית הישרה נשארות 90 מעלות לשתי הזוויות החדות: ' + m('90 − 34') + '.']
    },
    {
      mode: 'scene', tA: 'תנאי מספיק — רק בתוך מקבילית',
      sub: 'הארך את AD ל־6 בגרירה, בכפתורים או בחיצים. Enter או רווח בודקים; אחר כך הוכח שכל הצלעות שוות.',
      tip: 'כאן ABCD מקבילית נתונה. שוויון של זוג צלעות סמוכות, יחד עם שוויון הצלעות הנגדיות, יספיק למעוין.',
      aspect: [W, H], alt: 'מקבילית אמיתית בזווית A קבועה של 70 מעלות, AB ו־CD באורך 6. D נעה על קרן בגרירה, בכפתורים או בחיצים ומשנה יחד את AD ו־BC. כשהאורך 6, ארבע הצלעות שוות אך הזווית אינה ישרה.',
      cue: 'השווה סמוכות והשתמש בנתון מקבילית', cueDone: 'מעוין הוכח; הזווית 70° שוללת ריבוע', btn: 'המשך ←',
      nudge: { target: 'rhSideControls', text: 'הגדל את AD בשתי יחידות, ואז חבר את שוויון הסמוכות לשוויון הנגדיות במקבילית.' },
      setup: sufficientScene
    },
    {
      mode: 'quiz', tA: 'עוד דרך להוכיח מעוין',
      sub: 'נתון ש־ABCD מקבילית. איזה נתון נוסף מספיק כדי להוכיח שהיא מעוין?',
      tip: 'הנתון מקבילית כבר מבטיח שהאלכסונים חוצים זה את זה. מאונכות שלהם תאפשר להוכיח צלעות סמוכות שוות.',
      btn: 'המשך ←', win: 'נכון. במקבילית, אלכסונים מאונכים הם תנאי מספיק למעוין.',
      wrongSay: 'אל תסתפק בתכונה שכבר קיימת בכל מקבילית, ואל תחליף תכונת מעוין בתכונת מלבן.',
      opts: [
        { t: 'האלכסונים שווים: ' + m('AC = BD'), f: 'במקבילית שוויון האלכסונים מבטיח מלבן, לא בהכרח מעוין. מלבן עם צלעות 4 ו־6 הוא דוגמה נגדית.' },
        { t: 'האלכסונים מאונכים: ' + m('AC ⟂ BD'), c: true, f: 'במקבילית O אמצע שני האלכסונים. אם הם מאונכים, המשולשים AOB ו־COB חופפים לפי צלע־זווית־צלע: ' + m('AO = CO') + ', BO משותפת, ושתי הזוויות ב־O ישרות. לכן ' + m('AB = CB') + '; סמוכות שוות במקבילית מבטיחות מעוין.' },
        { t: 'זוג צלעות נגדיות שוות: ' + m('AB = CD'), f: 'זה כבר נכון בכל מקבילית, גם במקבילית שאינה מעוין. צריך תנאי שמקשר גם בין שתי צלעות סמוכות.' },
        { t: 'זווית אחת ישרה: ' + m('∠A = 90°'), f: 'מקבילית עם זווית ישרה היא מלבן. בלי שוויון סמוכות, אין הכרח שהיא מעוין.' }
      ],
      hints: ['בכל מקבילית האלכסונים חוצים זה את זה. השתמש גם בתכונה החדשה.', 'חצאי AC שווים, BO משותפת ושתי הזוויות ב־O ישרות. חפיפה נותנת ' + m('AB = CB') + '.']
    },
    {
      mode: 'quiz', tA: 'מעוין, אבל לא ריבוע',
      sub: 'נתון מעוין שאלכסוניו באורך ' + m('12') + ' ס״מ ו־' + m('16') + ' ס״מ. מה אפשר לקבוע בוודאות?',
      tip: 'בריבוע האלכסונים שווים. במעוין הם מאונכים וחוצים, אבל אינם חייבים להיות שווים.',
      btn: 'לסיכום ←', win: 'נכון. זהו מעוין שאינו ריבוע: האלכסונים שונים באורכם.',
      wrongSay: 'כל ריבוע הוא מעוין, אבל מעוין אינו בהכרח ריבוע. השתמש בהבדל בין אורכי האלכסונים.',
      opts: [
        { t: 'המעוין אינו ריבוע', c: true, f: 'נתון שהוא מעוין, אך ' + m('12 ≠ 16') + '. בריבוע האלכסונים שווים, ולכן המעוין הזה אינו ריבוע.' },
        { t: 'זה בהכרח ריבוע, כי כל הצלעות שוות', f: 'ארבע צלעות שוות מספיקות למעוין. לריבוע דרוש תנאי נוסף, וכאן שוויון האלכסונים דווקא נשלל.' },
        { t: 'זה לא מעוין, כי האלכסונים שונים', f: 'אלכסוני מעוין אינם חייבים להיות שווים. מאונכות וחצייה מתאימות למעוין גם כשהאורכים שונים.' },
        { t: 'אי אפשר לדעת אם הוא ריבוע', f: 'דווקא אפשר לשלול ריבוע: אלכסונים שווים הם תכונה הכרחית בריבוע, ו־12 ו־16 אינם שווים.' }
      ],
      hints: ['איזו תכונה של אלכסונים חייבת להתקיים בכל ריבוע?', 'שוויון האלכסונים בריבוע מחייב שני אורכים זהים, אבל כאן ' + m('12 ≠ 16') + '.']
    },
    {
      mode: 'finish', tA: 'המעוין — עכשיו עם הוכחות',
      sub: 'הצלעות, החפיפה והנתונים קובעים; השרטוט לבדו לא קובע.',
      tip: 'כל הכבוד. חפיפה הוכיחה חציית זוויות, זוויות שוות וצמודות הוכיחו מאונכות, ותנאי מספיק נבדק בתוך מקבילית.',
      finalLead: 'התכונות והתנאים שצריך לזכור:',
      formula: 'במעוין ABCD: ' + m('AB = BC = CD = DA') + ', ' + m('AC ⟂ BD') + '; כל אלכסון חוצה את הזוויות בקצותיו, ושניהם חוצים זה את זה.\nבמקבילית: זוג סמוכות שוות, או אלכסונים מאונכים, מספיקים למעוין.\nמאונכות אלכסונים לבדה במרובע כללי אינה מספיקה. מעוין אינו בהכרח ריבוע; במעוין, זווית ישרה או אלכסונים שווים מספיקים גם לריבוע.',
      cue: 'אפשר לחזור ולבנות את ההוכחות', btn: 'שחקו שוב ↻'
    }
  ];

  window.NoamGame.boot({
    slug: 'rhombus-properties-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חישוב זווית באמצעות חוצה זווית', math: '76 ÷ 2 = 38' },
      { step: 4, name: 'שימוש במאונכות האלכסונים', math: '180 − 90 − 34 = 56' },
      { step: 6, name: 'הוכחת מעוין מתוך מקבילית', math: 'AC ⟂ BD ⇒ AB = BC' },
      { step: 7, name: 'הבחנה בין מעוין לריבוע', math: '12 ≠ 16' }
    ]
  });
}());
