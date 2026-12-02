/** המלבן — מוכיחים עם אליהו. נושא 11, דף הנחיתה: /rectangle-grade-9. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 330, GOOD = '#17653a', WARM = '#a34b00';
  var INK = PAL.ink, MAIN = PAL.main, SOFT = PAL.soft;

  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
  function attrs(node, values) {
    Object.keys(values).forEach(function (key) { node.setAttribute(key, String(values[key])); });
  }
  function label(id, x, y, value, size) {
    return '<text id="' + id + '" x="' + x + '" y="' + y + '" direction="ltr" text-anchor="middle"'
      + ' font-family="Secular One,sans-serif" font-size="' + (size || 17) + '" fill="' + INK + '">' + value + '</text>';
  }
  function line(id, colour) {
    return '<line id="' + id + '" stroke="' + colour + '" stroke-width="3"/>';
  }
  function handle(id, name, low, high, value) {
    return '<g id="' + id + '" class="rectHandle" tabindex="0" role="slider" aria-label="' + name + '"'
      + ' aria-valuemin="' + low + '" aria-valuemax="' + high + '" aria-valuenow="' + value + '" style="cursor:grab">'
      + '<circle r="40" fill="transparent" pointer-events="all"/>'
      + '<circle class="rectDot" r="11" fill="' + MAIN + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function polygon(id) {
    return '<polygon id="' + id + '" fill="' + SOFT + '" fill-opacity=".7" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>';
  }
  function corners(prefix, points) {
    return points.map(function (point, i) {
      var name = ['A', 'B', 'C', 'D'][i];
      return label(prefix + name, point.x + (i === 0 || i === 3 ? -20 : 20), point.y + (i < 2 ? 24 : -16), name);
    }).join('');
  }
  function positionLabel(ctx, id, x, y, value) {
    attrs(ctx.el(id), { x: x, y: y }); ctx.el(id).textContent = value;
  }
  function rightMark(x, y, sx, sy) {
    return '<path d="M' + (x + sx * 15) + ' ' + y + ' v' + (sy * 15) + ' h' + (-sx * 15)
      + '" fill="none" stroke="' + GOOD + '" stroke-width="2"/>';
  }
  function sceneStyles() {
    return '<style>.rectHandle:focus-visible{outline:none}.rectHandle:focus-visible .rectDot{stroke:#b45309;stroke-width:7}'
      + '#sceneExtra button,#sceneRow button{min-width:44px;min-height:44px;white-space:normal;line-height:1.5}'
      + '#sceneExtra button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #b45309;outline-offset:3px}'
      + '.rectControls{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:10px 0}'
      + '.rectControls button{border:2px solid ' + MAIN + ';border-radius:12px;background:#fff;color:' + INK + ';padding:8px 12px;font:700 14px Heebo,sans-serif}'
      + '.rectRead{font:700 15px Heebo,sans-serif;text-align:center;line-height:1.8;padding:8px}'
      + '.rectRead bdi{font-family:Secular One,sans-serif}.rectHelp{font:14px Heebo,sans-serif;line-height:1.7;text-align:center}</style>';
  }
  function controls(ctx, markup) { ctx.svg.setAttribute('role', 'group'); return ctx.extra(sceneStyles() + markup); }
  function readout(id) { return '<div id="' + id + '" class="rectRead" role="status" aria-live="polite" aria-atomic="true"></div>'; }
  function btnMarkup(id, text, name) {
    return '<button type="button" id="' + id + '" aria-label="' + (name || text) + '">' + text + '</button>';
  }
  function stepKeys(node, getValue, change, activate) {
    node.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (delta) { event.preventDefault(); change(getValue() + delta); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(); }
    });
  }
  function success(ctx, note) {
    ctx.note(note, 'good'); ctx.sfx('correct'); ctx.solved(); ctx.burst(12);
  }

  /* Scene 1: shear preserves both pairs of parallel sides. Only zero shear is rectangular. */
  function rightAngleScene(ctx) {
    var shear = 40, done = false;
    var basePoints = [{ x: 95, y: 240 }, { x: 295, y: 240 }, { x: 335, y: 100 }, { x: 135, y: 100 }];
    var html = polygon('rectPara') + corners('angleCorner', basePoints)
      + '<g id="rectRightMarks" display="none">' + rightMark(95, 240, 1, -1) + rightMark(295, 240, -1, -1)
      + rightMark(295, 100, -1, 1) + rightMark(95, 100, 1, 1) + '</g>';
    for (var i = 0; i < 4; i++) html += label('rectAngle' + i, 0, 0, '', 15);
    html += handle('rectShearHandle', 'הסטת הצלע העליונה של המקבילית; חיצים משנים בעשר יחידות, Enter או רווח בודקים זווית', -40, 40, shear);
    ctx.draw(html);
    var box = controls(ctx, readout('rectAngleRead') + '<div class="rectControls">'
      + btnMarkup('rect-shear-minus', '← הזז את הצלע העליונה שמאלה', 'הקטן את ההסטה בעשר יחידות')
      + btnMarkup('rect-shear-plus', 'הזז את הצלע העליונה ימינה →', 'הגדל את ההסטה בעשר יחידות') + '</div>'
      + '<div class="rectHelp">גררו את הידית העליונה, השתמשו בכפתורים, או התמקדו בידית עם Tab ושנו בחיצים. Enter או רווח בודקים את הזווית; בכפתורי הנימוק הם בוחרים נימוק.</div>');
    ctx.register('rectAngleControls', box);
    function checkAngle() {
      if (done) return;
      if (shear === 0) ctx.note('הזווית ישרה. עכשיו בחרו את הנימוק שמאפשר להסיק שכל ארבע הזוויות ישרות.', 'good');
      else ctx.note('עדיין לא זווית ישרה. במודל הזווית ישרה בדיוק כאשר ההסטה אפס. המשיכו להזיז, בלי להסתמך על עיגול המדידה.');
    }
    function renderAngle() {
      var points = [{ x: 95, y: 240 }, { x: 295, y: 240 }, { x: 295 + shear, y: 100 }, { x: 95 + shear, y: 100 }];
      ctx.el('rectPara').setAttribute('points', points.map(function (p) { return p.x + ',' + p.y; }).join(' '));
      var alpha = Math.atan2(140, shear) * 180 / Math.PI;
      points.forEach(function (point, i) {
        var angle = i % 2 === 0 ? alpha : 180 - alpha;
        positionLabel(ctx, 'angleCorner' + ['A', 'B', 'C', 'D'][i], point.x + (i === 0 || i === 3 ? -20 : 20), point.y + (i < 2 ? 24 : -16), ['A', 'B', 'C', 'D'][i]);
        positionLabel(ctx, 'rectAngle' + i, point.x + (i === 0 || i === 3 ? 35 : -35), point.y + (i < 2 ? -24 : 34), (shear === 0 ? '' : '≈') + angle.toFixed(shear === 0 ? 0 : 1) + '°');
      });
      attrs(ctx.el('rectShearHandle'), { transform: 'translate(' + (95 + shear) + ' 100)', 'aria-valuenow': shear,
        'aria-valuetext': 'הסטה ' + shear + ' יחידות; הזווית ב־A ' + (shear === 0 ? 'ישרה בדיוק' : 'בקירוב ' + alpha.toFixed(1) + ' מעלות') });
      ctx.el('rectRightMarks').setAttribute('display', shear === 0 ? 'inline' : 'none');
      box.querySelector('#rectAngleRead').innerHTML = 'שני זוגות הצלעות הנגדיות מקבילים תמיד: ' + m('AB ∥ CD, AD ∥ BC')
        + '<br>הסטה: ' + m(String(shear)) + ' · הזוויות השכנות: ' + m(shear === 0 ? '90° + 90° = 180°' : alpha.toFixed(1) + '° + ' + (180 - alpha).toFixed(1) + '° = 180°');
      box.querySelector('#rect-shear-minus').disabled = shear === -40;
      box.querySelector('#rect-shear-plus').disabled = shear === 40;
      ctx.caption('מקבילית עם זווית אחת ישרה היא מלבן');
      checkAngle();
    }
    function changeShear(value) {
      if (done) return;
      shear = clamp(Math.round(value / 10) * 10, -40, 40); renderAngle();
    }
    box.querySelector('#rect-shear-minus').addEventListener('click', function () { changeShear(shear - 10); });
    box.querySelector('#rect-shear-plus').addEventListener('click', function () { changeShear(shear + 10); });
    var movable = ctx.el('rectShearHandle');
    stepKeys(movable, function () { return shear / 10; }, function (v) { changeShear(v * 10); }, checkAngle);
    ctx.drag(movable, { move: function (x) { changeShear(x - 95); }, end: checkAngle });
    ctx.button('במקבילית: שכנות משלימות ל־180°, ונגדיות שוות; לכן כולן 90°', function () {
      if (done) return;
      if (shear !== 0) { checkAngle(); return; }
      done = true;
      success(ctx, 'נימוק מלא: נתונה מקבילית, וזווית A ישרה. הזוויות השכנות לה משלימות ל־' + m('180°')
        + ', ולכן גם הן ' + m('90°') + '; הזווית הנגדית שווה ל־A. כל ארבע הזוויות ישרות — זה מלבן.');
    }, { id: 'rect-angle-proof', target: 'rect-angle-proof' });
    ctx.button('כל מרובע עם זווית אחת ישרה הוא מלבן', function () {
      if (!done) { ctx.sfx('error'); ctx.note('זווית אחת ישרה אינה מספיקה במרובע כללי. כאן נחוץ הנתון שהמרובע מקבילית, כדי להסיק גם על שלוש הזוויות האחרות.'); }
    }, { id: 'rect-angle-wrong', ghost: true });
    renderAngle();
  }

  /* Scene 3: P is a probe, not the intersection. O stays at the true crossing of both diagonals. */
  function diagonalHalvesScene(ctx) {
    var pos = 2, done = false;
    var A = { x: 81, y: 235 }, B = { x: 321, y: 235 }, C = { x: 321, y: 55 }, D = { x: 81, y: 55 };
    ctx.draw(polygon('rectFixed') + corners('halfCorner', [A, B, C, D])
      + rightMark(81, 235, 1, -1) + rightMark(321, 235, -1, -1) + rightMark(321, 55, -1, 1) + rightMark(81, 55, 1, 1)
      + line('rectAC', MAIN) + line('rectBD', WARM)
      + '<circle cx="201" cy="145" r="5" fill="' + INK + '"/>' + label('rectOLabel', 223, 157, 'O', 15)
      + label('rectBaseLength', 201, 282, 'AB = 8, BC = 6', 17)
      + '<g id="rectEqualTicks" display="none" stroke="' + GOOD + '" stroke-width="3">'
      + '<path d="M135 185 l12 16 M255 95 l12 16 M135 105 l12 -16 M255 195 l12 -16"/></g>'
      + label('rectPLabel', 0, 0, 'P', 15)
      + handle('rectProbeHandle', 'נקודה P על אלכסון AC; חיצים משנים עשירית אלכסון, Enter או רווח בודקים את ארבעת החצאים', 0, 10, pos));
    attrs(ctx.el('rectFixed'), { points: '81,235 321,235 321,55 81,55' });
    attrs(ctx.el('rectAC'), { x1: A.x, y1: A.y, x2: C.x, y2: C.y });
    attrs(ctx.el('rectBD'), { x1: B.x, y1: B.y, x2: D.x, y2: D.y });
    var box = controls(ctx, readout('rectHalvesRead') + '<div class="rectControls">'
      + btnMarkup('rect-probe-minus', '← לכיוון A', 'הזז את P צעד אחד לכיוון A')
      + btnMarkup('rect-probe-plus', 'לכיוון C →', 'הזז את P צעד אחד לכיוון C')
      + btnMarkup('rect-mid-check', 'בדוק את ארבעת החצאים') + '</div>'
      + '<div class="rectHelp">גררו את P על האלכסון, הזיזו בכפתורים, או התמקדו בידית עם Tab והשתמשו בחיצים. Enter או רווח בודקים. O היא נקודת המפגש הקבועה; P היא נקודת בדיקה נעה.</div>');
    ctx.register('rectHalfControls', box);
    function renderHalves() {
      var px = A.x + (C.x - A.x) * pos / 10, py = A.y + (C.y - A.y) * pos / 10;
      attrs(ctx.el('rectProbeHandle'), { transform: 'translate(' + px + ' ' + py + ')', 'aria-valuenow': pos,
        'aria-valuetext': 'AP ' + pos + ' סנטימטרים; PC ' + (10 - pos) + ' סנטימטרים' + (pos === 5 ? '; P מתלכדת עם O' : '; P אינה O') });
      positionLabel(ctx, 'rectPLabel', px - 19, py - 16, pos === 5 ? '' : 'P');
      ctx.el('rectEqualTicks').setAttribute('display', pos === 5 ? 'inline' : 'none');
      box.querySelector('#rectHalvesRead').innerHTML = 'נתון מלבן. שני האלכסונים באורך ' + m('10') + ' ס״מ.<br>'
        + m('AP = ' + pos + ', PC = ' + (10 - pos)) + ' · ' + m('BO = DO = 5')
        + (pos === 5 ? '<br>P מתלכדת עם O: ' + m('AO = BO = CO = DO = 5') : '<br>O קבועה במפגש; P עדיין אינה נקודת המפגש.');
      box.querySelector('#rect-probe-minus').disabled = pos === 0;
      box.querySelector('#rect-probe-plus').disabled = pos === 10;
      ctx.caption(m('AC = BD = 10') + ' · במלבן האלכסונים שווים וגם חוצים זה את זה');
      if (!done) ctx.note(pos === 5 ? 'הגעתם למפגש. בדקו כעת את ארבעת החצאים כדי להשלים את ההסבר.' : 'חפשו שני חלקים שווים על AC. כל צעד של P הוא סנטימטר אחד; המפגש O אינו זז.');
    }
    function changeProbe(value) { if (!done) { pos = clamp(Math.round(value), 0, 10); renderHalves(); } }
    function checkHalves() {
      if (done) return;
      if (pos !== 5) { ctx.sfx('error'); ctx.note('P אינה באמצע AC. כדי שהיא תהיה O צריך ' + m('AP = PC = 5') + '.'); return; }
      done = true;
      success(ctx, 'במלבן האלכסונים חוצים זה את זה: ' + m('AO = CO, BO = DO') + '. הם גם שווים: '
        + m('AC = BD = 10') + '. לכן ארבעת החצאים שווים, וכל אחד באורך ' + m('5') + ' ס״מ.');
    }
    box.querySelector('#rect-probe-minus').addEventListener('click', function () { changeProbe(pos - 1); });
    box.querySelector('#rect-probe-plus').addEventListener('click', function () { changeProbe(pos + 1); });
    box.querySelector('#rect-mid-check').addEventListener('click', checkHalves);
    var movable = ctx.el('rectProbeHandle');
    stepKeys(movable, function () { return pos; }, changeProbe, checkHalves);
    ctx.drag(movable, { move: function (x, y) {
      var dx = C.x - A.x, dy = C.y - A.y;
      changeProbe(((x - A.x) * dx + (y - A.y) * dy) * 10 / (dx * dx + dy * dy));
    } });
    renderHalves();
  }

  /* Scene 5: equal diagonals survive an unequal-base symmetric trapezoid. Bisection does not. */
  function sufficientConditionScene(ctx) {
    var inset = 40, counterRecorded = false, done = false;
    ctx.draw(polygon('rectCounterQuad') + corners('counterCorner', [{ x: 61, y: 245 }, { x: 341, y: 245 }, { x: 301, y: 85 }, { x: 101, y: 85 }])
      + line('rectCounterAC', MAIN) + line('rectCounterBD', WARM)
      + '<circle id="rectCounterO" r="5" fill="' + INK + '"/>' + label('rectCounterOLabel', 221, 165, 'O', 15)
      + label('rectBottomBase', 201, 281, 'AB = 14') + label('rectTopBase', 201, 61, 'CD = 10')
      + handle('rectInsetHandle', 'קודקוד C משנה את ההפרש בין הבסיסים; חיצים משנים בעשר יחידות, Enter או רווח מתעדים דוגמה נגדית', 0, 60, inset));
    var box = controls(ctx, readout('rectCounterRead') + '<div class="rectControls">'
      + btnMarkup('rect-inset-minus', '− צמצם את הפרש הבסיסים', 'הקטן את ההסטה בעשר יחידות; הבסיס העליון מתארך')
      + btnMarkup('rect-inset-plus', '+ הגדל את הפרש הבסיסים', 'הגדל את ההסטה בעשר יחידות; הבסיס העליון מתקצר')
      + btnMarkup('rect-counter-record', 'תעד דוגמה נגדית') + '</div>'
      + '<div class="rectHelp">גררו את הקודקוד C, השתמשו בכפתורים, או התמקדו בידית עם Tab והזיזו בחיצים. Enter או רווח מתעדים דוגמה נגדית. לאחר מכן בנו מלבן ובחרו נימוק בכפתור (גם Enter ורווח).</div>');
    ctx.register('rectCounterControls', box);
    function gcd(a, b) { return b ? gcd(b, a % b) : a; }
    function renderCounter() {
      var top = 14 - inset / 10, whole = Math.hypot(14 - inset / 20, 8);
      var ratio = 14 / (14 + top), oy = 245 - 160 * ratio, divisor = gcd(14, top);
      var points = [{ x: 61, y: 245 }, { x: 341, y: 245 }, { x: 341 - inset, y: 85 }, { x: 61 + inset, y: 85 }];
      ctx.el('rectCounterQuad').setAttribute('points', points.map(function (p) { return p.x + ',' + p.y; }).join(' '));
      attrs(ctx.el('rectCounterAC'), { x1: 61, y1: 245, x2: 341 - inset, y2: 85 });
      attrs(ctx.el('rectCounterBD'), { x1: 341, y1: 245, x2: 61 + inset, y2: 85 });
      attrs(ctx.el('rectCounterO'), { cx: 201, cy: oy });
      positionLabel(ctx, 'rectCounterOLabel', 221, oy + 20, 'O');
      points.forEach(function (p, i) {
        positionLabel(ctx, 'counterCorner' + ['A', 'B', 'C', 'D'][i], p.x + (i === 0 || i === 3 ? -20 : 20), p.y + (i < 2 ? 24 : -16), ['A', 'B', 'C', 'D'][i]);
      });
      ctx.el('rectTopBase').textContent = 'CD = ' + top;
      attrs(ctx.el('rectInsetHandle'), { transform: 'translate(' + (341 - inset) + ' 85)', 'aria-valuenow': inset,
        'aria-valuetext': 'הסטה ' + inset + '; בסיס תחתון 14, בסיס עליון ' + top + '; האלכסונים שווים ' + (inset === 0 ? 'וחוצים זה את זה' : 'אבל אינם חוצים זה את זה') });
      box.querySelector('#rectCounterRead').innerHTML = 'בכל המודלים: ' + m('AC = BD ≈ ' + whole.toFixed(2)) + ' יחידות.<br>'
        + 'יחס החלקים במפגש: ' + m('AO : OC = BO : OD = ' + (14 / divisor) + ' : ' + (top / divisor))
        + '<br>' + (counterRecorded ? 'הדוגמה הנגדית תועדה.' : 'תחילה תעדו מודל שבו האלכסונים שווים, אך אין מלבן.')
        + (inset === 0 ? ' כעת שני האלכסונים גם נחצים.' : ' כאן הבסיסים אינם שווים, ולכן אין מקבילית ואין מלבן.');
      box.querySelector('#rect-inset-minus').disabled = inset === 0;
      box.querySelector('#rect-inset-plus').disabled = inset === 60;
      ctx.caption(inset === 0 ? 'חוצים זה את זה ⇒ מקבילית; שווים ⇒ המקבילית היא מלבן' : 'אלכסונים שווים בלבד אינם מבטיחים מלבן');
      if (!done) ctx.note(!counterRecorded ? 'המודל סימטרי, ולכן האלכסונים שווים. כשהבסיסים שונים הם אינם נחצים. תעדו את הדוגמה הנגדית.'
        : inset === 0 ? 'הבסיסים שווים כעת, והאלכסונים שווים וחוצים זה את זה. בחרו נימוק מלא להוכחת המלבן.'
          : 'הדוגמה תועדה. כעת צמצמו את הפרש הבסיסים עד לאפס, ובדקו איזה תנאי נוסף מתקבל.');
    }
    function changeInset(value) { if (!done) { inset = clamp(Math.round(value / 10) * 10, 0, 60); renderCounter(); } }
    function recordCounter() {
      if (done) return;
      if (inset === 0) { ctx.note('כאן יש מלבן, ולכן זו אינה דוגמה נגדית. הגדילו את הפרש הבסיסים כדי לקבל אלכסונים שווים ללא מלבן.'); return; }
      counterRecorded = true; renderCounter();
      ctx.note('תיעדתם דוגמה נגדית: האלכסונים שווים, אך בסיסי המרובע אינם שווים ולכן הוא אינו מקבילית ואינו מלבן. עכשיו בנו מלבן עם בסיסים שווים.', 'good');
    }
    box.querySelector('#rect-inset-minus').addEventListener('click', function () { changeInset(inset - 10); });
    box.querySelector('#rect-inset-plus').addEventListener('click', function () { changeInset(inset + 10); });
    box.querySelector('#rect-counter-record').addEventListener('click', recordCounter);
    var movable = ctx.el('rectInsetHandle');
    stepKeys(movable, function () { return inset / 10; }, function (v) { changeInset(v * 10); }, recordCounter);
    ctx.drag(movable, { move: function (x) { changeInset(341 - x); } });
    ctx.button('האלכסונים חוצים זה את זה וגם שווים — לכן המרובע מלבן', function () {
      if (done) return;
      if (!counterRecorded) { ctx.note('תעדו קודם דוגמה נגדית לשוויון אלכסונים בלבד. ההוכחה צריכה להסביר מה חסר בתנאי הזה.'); return; }
      if (inset !== 0) { ctx.note('במודל הנוכחי האלכסונים שווים אך אינם נחצים. הביאו את ההסטה לאפס לפני בחירת הנימוק.'); return; }
      done = true;
      success(ctx, 'נימוק בשני צעדים: במרובע קמור, אלכסונים שחוצים זה את זה מוכיחים מקבילית. במקבילית, אלכסונים שווים מוכיחים מלבן. השתמשנו בשני התנאים, לא בשוויון בלבד.');
    }, { id: 'rect-proof-enough', target: 'rect-proof-enough' });
    ctx.button('האלכסונים שווים — זה מספיק בכל מרובע', function () {
      if (!done) { ctx.sfx('error'); ctx.note('הדוגמה הנגדית מפריכה זאת: כשהבסיסים שונים עדיין יש אלכסונים שווים, אבל אין מלבן. צריך גם מקבילית, או להוכיח חצייה הדדית.'); }
    }, { id: 'rect-proof-equal-only', ghost: true });
    renderCounter();
  }

  var steps = [
    {
      mode: 'intro', tA: 'המלבן — מוכיחים עם אליהו',
      sub: 'מנתונים למסקנה: זוויות ישרות, אלכסונים שווים וחצייה הדדית.',
      tip: 'שלום, אני אליהו. לא נוכיח לפי המראה: נבדוק מה נתון, מה נובע ממנו, ואיזה תנאי עדיין חסר.',
      eq: m('∠A = ∠B = ∠C = ∠D = 90°'),
      note: 'מלבן הוא מרובע שכל ארבע זוויותיו ישרות. נחקור גם את האלכסונים שלו ונבדיל בין תכונה של מלבן לבין תנאי שמספיק להוכיח מלבן.',
      cue: 'בואו לבנות הוכחה', btn: 'מתחילים ←'
    },
    {
      mode: 'scene', tA: 'מזווית אחת לארבע זוויות ישרות',
      sub: 'נתונה מקבילית. ישרו את הצלע העליונה בגרירה, בכפתורים או בחיצים, ואז בחרו נימוק. Enter ורווח בודקים או מפעילים כפתור.',
      tip: 'המרובע נשאר מקבילית בכל הזזה. הביאו את ההסטה לאפס, ובדקו למה זווית אחת ישרה קובעת את כל האחרות.',
      aspect: [W, H], alt: 'מקבילית ABCD עם צלע עליונה הנעה אופקית. ארבע זוויות מוצגות; בהסטה אפס הן ישרות בדיוק. ידית D וכפתורים שולטים בהסטה.',
      cue: 'בנו זווית ישרה ונמקו מדוע זה מלבן', cueDone: 'כל ארבע הזוויות הוכחו כישרות', btn: 'המשך ←',
      nudge: { target: 'rectAngleControls', text: 'הקטינו את ההסטה עד לאפס. אז בחרו נימוק המשתמש בנתון מקבילית.' }, setup: rightAngleScene
    },
    {
      mode: 'quiz', tA: 'מאלכסון שלם לחצי האלכסון השני',
      sub: 'נתון מלבן ' + m('ABCD') + '. אלכסוניו נפגשים ב־' + m('O') + ', ו־' + m('AC = 18') + ' ס״מ. מהו ' + m('BO') + '?',
      tip: 'האלכסונים במלבן שווים וגם חוצים זה את זה. קודם מצאו את BD, ואחר כך את החצי שלו.',
      btn: 'המשך ←', win: 'נכון: BD שווה ל־AC, ו־O אמצע BD. לכן BO הוא תשעה סנטימטרים.',
      wrongSay: 'יש כאן שני צעדים: שוויון האלכסונים, ואז חצייה. אל תדלגו על אחד מהם.',
      opts: [
        { t: m('18') + ' ס״מ', f: 'זהו אורך BD כולו. O אמצע BD, ולכן BO הוא רק מחציתו.' },
        { t: m('9') + ' ס״מ', c: true, f: 'במלבן ' + m('BD = AC = 18') + '. האלכסונים חוצים זה את זה, ולכן ' + m('BO = 18 ÷ 2 = 9') + ' ס״מ.' },
        { t: m('4.5') + ' ס״מ', f: 'חילקתם לשניים פעמיים. ארבעת החצאים אינם ארבעה חלקים של אלכסון אחד; כל אלכסון נחצה פעם אחת.' },
        { t: m('36') + ' ס״מ', f: 'הכפלתם את האלכסון במקום לחצות אותו. BO הוא חצי BD, ולכן קטן מ־18.' }
      ],
      hints: ['במלבן שני האלכסונים שווים, לכן גם BD באורך 18 ס״מ.', 'O היא אמצע BD. חשבו ' + m('18 ÷ 2') + '.']
    },
    {
      mode: 'scene', tA: 'ארבעה חצאים שווים — שתי תכונות שונות',
      sub: 'במלבן הנתון הזיזו את P אל המפגש O בגרירה, בכפתורים או בחיצים. Enter או רווח בודקים את ארבעת החצאים.',
      tip: 'שוויון האלכסונים וחצייה הדדית פועלים יחד. P נעה לצורך בדיקה, אבל נקודת המפגש O קבועה.',
      aspect: [W, H], alt: 'מלבן ABCD בעל צלעות שמונה ושש ואלכסונים באורך עשר. O במפגש, ו־P נעה על AC. באותו מפגש ארבעת החצאים מסומנים כשווים.',
      cue: 'הביאו את P ל־O ובדקו את הנימוק', cueDone: 'חצייה ושוויון הסבירו את ארבעת האורכים', btn: 'המשך ←',
      nudge: { target: 'rectHalfControls', text: 'הגדילו את AP עד שיהיה שווה ל־PC, ואז הפעילו את בדיקת החצאים.' }, setup: diagonalHalvesScene
    },
    {
      mode: 'quiz', tA: 'משוויון חצאים לאורך אלכסון',
      sub: 'במלבן ' + m('ABCD') + ' האלכסונים נפגשים ב־' + m('O') + '. נתון ' + m('AO = 2x + 1, BO = 3x − 2') + ' בס״מ. מהו אורך ' + m('AC') + '?',
      tip: 'ארבעת החצאים שווים. פתרו AO שווה BO, מצאו את AO, ואז עברו מחצי AC לאלכסון שלם.',
      btn: 'המשך ←', win: 'נכון: x שווה שלוש, כל חצי הוא שבעה, ו־AC באורך ארבעה עשר סנטימטרים.',
      wrongSay: 'בדקו את ההצבה בשני החצאים. בסוף הכפילו את AO בשתיים כדי לקבל AC.',
      opts: [
        { t: m('7') + ' ס״מ', f: 'זהו AO: ' + m('2 · 3 + 1 = 7') + '. אבל AC מכיל שני חצאים כאלה ולכן אורכו 14 ס״מ.' },
        { t: m('10') + ' ס״מ', f: 'אורך זה היה נותן AO שווה 5, כלומר x שווה 2. אז BO שווה 4, ולכן החצאים אינם שווים: ההצבה אינה מתאימה למלבן.' },
        { t: m('14') + ' ס״מ', c: true, f: 'במלבן ' + m('AO = BO') + '. לכן ' + m('2x + 1 = 3x − 2 ⇒ x = 3') + ', ואז ' + m('AO = 7, AC = 2 · 7 = 14') + ' ס״מ.' },
        { t: m('18') + ' ס״מ', f: 'אורך זה היה נותן AO שווה 9, כלומר x שווה 4. אז BO שווה 10, לא 9; לכן אינו מתאים לשוויון החצאים במלבן.' }
      ],
      hints: ['האלכסונים שווים וחוצים זה את זה, לכן AO שווה BO. כתבו ' + m('2x + 1 = 3x − 2') + '.',
        'פתרון המשוואה הוא ' + m('x = 3') + '. חשבו AO, ואז זכרו ' + m('AC = 2 · AO') + '.']
    },
    {
      mode: 'scene', tA: 'שוויון אינו מספיק — בונים דוגמה נגדית',
      sub: 'תעדו מרובע שאינו מלבן למרות אלכסוניו השווים. אחר כך שנו את הבסיסים בגרירה, בכפתורים או בחיצים ובחרו תנאי מספיק. Enter ורווח מפעילים תיעוד או כפתור.',
      tip: 'המודל סימטרי ולכן האלכסונים שווים תמיד. בדקו את החצייה: מה קורה כשהבסיס העליון קצר יותר?',
      aspect: [W, H], alt: 'מרובע סימטרי עם בסיס תחתון ארבעה עשר ובסיס עליון משתנה. האלכסונים שווים, אך המפגש אינו אמצע כשהבסיסים שונים. שינוי C משנה גם את D ומאפשר להגיע למלבן.',
      cue: 'דוגמה נגדית תחילה, ואז הוכחה מלאה', cueDone: 'הבחנתם בין שוויון בלבד לבין תנאי מספיק', btn: 'המשך ←',
      nudge: { target: 'rectCounterControls', text: 'תעדו את המרובע הנוכחי. צמצמו את הפרש הבסיסים לאפס ובחרו נימוק הכולל גם חצייה.' }, setup: sufficientConditionScene
    },
    {
      mode: 'quiz', tA: 'מה אפשר להסיק משוויון בלבד?',
      sub: 'במרובע קמור ' + m('ABCD') + ' נתון רק ' + m('AC = BD') + '. לא נתונה מקבילית ולא נתונה חצייה. איזו טענה נכונה?',
      tip: 'הדוגמה הנגדית שמרה על אלכסונים שווים גם בלי מלבן. מסקנה חייבת להיות נכונה בכל מרובע המקיים את הנתון.',
      btn: 'המשך ←', win: 'נכון. שוויון אלכסונים לבדו אינו מספיק; במקבילית הוא כן תנאי מספיק למלבן.',
      wrongSay: 'זכרו את המודל עם בסיסים שונים: האלכסונים שווים, אבל אין חצייה הדדית או מלבן.',
      opts: [
        { t: 'המרובע בהכרח מלבן', f: 'לא. למשל, בטרפז שווה־שוקיים בעל בסיסים שונים האלכסונים שווים, אך הוא אינו מלבן. שוויון לבדו אינו תנאי מספיק.' },
        { t: 'המרובע בהכרח מקבילית', f: 'שוויון אלכסונים אינו מוכיח מקבילית. חצייה הדדית הייתה מספיקה, אך היא אינה נתונה.' },
        { t: 'מפגש האלכסונים הוא בהכרח אמצע של כל אחד מהם', f: 'לא. במודל עם בסיסים 14 ו־10, יחס החלקים היה ' + m('7 : 5') + ', אף שהאלכסונים היו שווים. שוויון אינו מבטיח חצייה.' },
        { t: 'אי אפשר להוכיח מלבן בלי תנאי נוסף', c: true, f: 'נכון. אפשר להוסיף שהמרובע מקבילית; לחלופין להוכיח ששני האלכסונים חוצים זה את זה, להסיק מקבילית, ואז להשתמש בשוויונם.' }
      ],
      hints: ['מספיקה דוגמה אחת בעלת אלכסונים שווים שאינה מלבן כדי להפריך את המילה בהכרח.', 'שוויון אלכסונים מוכיח מלבן כאשר כבר ידוע שהמרובע מקבילית. כאן הנתון הזה חסר.']
    },
    {
      mode: 'quiz', tA: 'מסלול הוכחה מלא',
      sub: 'במרובע קמור ' + m('ABCD') + ' האלכסונים נפגשים ב־' + m('O') + '. נתון ' + m('AO = OC = BO = OD = 6') + ' ס״מ. איזה נימוק מלא תקף?',
      tip: 'תחילה הוכיחו מקבילית מחצייה הדדית. אחר כך בדקו מה מוסיף שוויון שני האלכסונים.',
      btn: 'לסיכום ←', win: 'נכון. חצייה הדדית מוכיחה מקבילית; אלכסונים שווים מוכיחים שהמקבילית היא מלבן.',
      wrongSay: 'לא מניחים מאונכות או צלעות שוות. השתמשו בשני הנתונים שניתן להסיק מארבעת החצאים.',
      opts: [
        { t: 'האלכסונים חוצים זה את זה, לכן זו מקבילית; שניהם באורך 12, לכן זו מקבילית שהיא מלבן', c: true,
          f: 'נכון: ' + m('AO = OC, BO = OD') + ' נותנים חצייה הדדית ולכן מקבילית. כמו כן ' + m('AC = BD = 6 + 6 = 12') + '; מקבילית בעלת אלכסונים שווים היא מלבן.' },
        { t: 'די בכך ששני האלכסונים באורך 12 כדי להסיק מלבן בכל מרובע', f: 'המסקנה בשאלה אכן מלבן, אך הנימוק הזה חסר. שוויון אלכסונים לבדו אינו מספיק במרובע כללי; יש להשתמש גם בחצייה ההדדית.' },
        { t: 'ארבעת החצאים שווים, לכן האלכסונים מאונכים והמרובע ריבוע', f: 'שוויון החצאים אינו מוכיח מאונכות. מלבן שאינו ריבוע יכול לקיים את הנתונים; לא ניתנה זווית ישרה בין האלכסונים.' },
        { t: 'האלכסונים חוצים זה את זה, לכן כל ארבע הצלעות שוות', f: 'חצייה הדדית מוכיחה מקבילית בלבד, ולא שוויון כל הצלעות. כדי להוכיח כאן מלבן יש להוסיף את שוויון האלכסונים.' }
      ],
      hints: ['כל זוג חצאים על אותו אלכסון שווה. איזה מרובע מובטח כאשר האלכסונים חוצים זה את זה?', 'במקבילית שהתקבלה ' + m('AC = BD = 12') + '. זהו התנאי הנוסף למלבן, לא למאונכות.']
    },
    {
      mode: 'finish', tA: 'המלבן הוכח — לא רק נראה נכון',
      sub: 'בדקתם זוויות, חצאים, משוואה ותנאי מספיק, וגם הפרכתם טענה חסרה.',
      tip: 'כל הכבוד. בכל הוכחה זכרו לכתוב את התנאים: מקבילית עם זווית ישרה, או מקבילית עם אלכסונים שווים.',
      finalLead: 'ארגז הכלים למלבן:',
      formula: 'במלבן: ' + m('∠A = ∠B = ∠C = ∠D = 90°') + '; אם O מפגש האלכסונים, '
        + m('AC = BD, AO = OC = BO = OD') + '.\nמקבילית עם זווית ישרה היא מלבן.\nבמרובע קמור: חצייה הדדית ⇒ מקבילית; במקבילית: אלכסונים שווים ⇒ מלבן.\nשוויון אלכסונים לבדו אינו מספיק במרובע כללי.',
      cue: 'אפשר לחזור ולחזק את ההוכחה', btn: 'שחק שוב ↻'
    }
  ];
  window.NoamGame.boot({
    slug: 'rectangle-properties-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חציית אלכסונים שווים במלבן', math: 'BO = 18 ÷ 2 = 9' },
      { step: 4, name: 'חישוב אלכסון בעזרת שוויון חצאים', math: '2x + 1 = 3x − 2 ⇒ AC = 14' },
      { step: 6, name: 'הפרכת שוויון אלכסונים כתנאי יחיד', math: 'AC = BD' },
      { step: 7, name: 'הוכחת מלבן באמצעות מקבילית', math: 'AO = OC, BO = OD, AC = BD' }
    ]
  });
}());
