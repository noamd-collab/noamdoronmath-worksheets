/** נושא 14, כיתה ט׳ — הריבוע כמפגש מלבן ומעוין. דף לימוד: /square-grade-9. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 350, DEG = Math.PI / 180;
  var GOOD = '#166534', MUTED = '#475569', WARM = '#b45309';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function attrs(node, values) {
    Object.keys(values).forEach(function (key) { node.setAttribute(key, String(values[key])); });
  }
  function label(x, y, value, size, colour) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="'
      + (size || 17) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function movingHandle(id, name, lo, hi, value, isButton) {
    return '<g id="' + id + '" tabindex="0" role="' + (isButton ? 'button' : 'slider') + '" aria-label="' + name + '"'
      + (isButton ? '' : ' aria-valuemin="' + lo + '" aria-valuemax="' + hi + '" aria-valuenow="' + value + '"')
      + ' style="cursor:grab"><circle r="40" fill="transparent" style="pointer-events:all"/>'
      + '<circle class="sqDot" r="10" fill="#fff" stroke="' + PAL.main + '" stroke-width="4" style="pointer-events:none"/></g>';
  }
  function focusStyle() {
    return '<style>#sceneSvg [tabindex]:focus-visible{outline:none}#sceneSvg [tabindex]:focus-visible .sqDot{stroke:#a16207;stroke-width:7}'
      + '#sceneExtra button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #a16207;outline-offset:3px}'
      + '#sceneExtra button,#sceneRow button{min-width:44px;min-height:44px;white-space:normal}'
      + '#sceneExtra .sqControls{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:10px 0}'
      + '#sceneExtra .sqUnit{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center}'
      + '#sceneExtra .sqRead{font-size:14px;line-height:1.8;text-align:center;overflow-wrap:anywhere}'
      + '</style>';
  }
  function controlUnit(key, name, symbol) {
    return '<div class="sqUnit" dir="ltr"><button type="button" id="sq-' + key + '-minus" data-key="' + key + '" data-delta="-1" aria-label="הקטן את ' + name + '">−</button>'
      + '<bdi class="math" data-value="' + key + '" aria-live="polite" style="min-width:62px;text-align:center">' + symbol + '</bdi>'
      + '<button type="button" id="sq-' + key + '-plus" data-key="' + key + '" data-delta="1" aria-label="הגדל את ' + name + '">+</button></div>';
  }
  function actionButton(ctx, id, text, handler) {
    var buttonNode = ctx.button(text, handler, { id: id, target: id });
    buttonNode.setAttribute('aria-label', text);
    buttonNode.style.minHeight = '48px';
    buttonNode.style.minWidth = '44px';
    return buttonNode;
  }
  function keyboardSlider(handle, read, change, check, lo, hi, increment) {
    handle.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (delta) { event.preventDefault(); event.stopPropagation(); change(read() + delta * increment); }
      else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); event.stopPropagation(); change(event.key === 'Home' ? lo : hi);
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault(); event.stopPropagation(); check();
      }
    });
  }

  /* A=(110,270), B=A+(120,0), D=A+30b(cos α,−sin α), C=B+D−A.
     Opposite sides remain parallel by construction; no classification by appearance. */
  function intersectionScene(ctx) {
    ctx.svg.setAttribute('role', 'group');
    var b = 6, alpha = 60, sawRectangle = false, sawRhombus = false, completed = false;
    ctx.draw('<polygon id="sqPara" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<path id="sqCorner" fill="none" stroke="' + WARM + '" stroke-width="3"/>'
      + '<text id="sqA" direction="ltr" font-size="17" text-anchor="middle">A</text>'
      + '<text id="sqB" direction="ltr" font-size="17" text-anchor="middle">B</text>'
      + '<text id="sqC" direction="ltr" font-size="17" text-anchor="middle">C</text>'
      + '<text id="sqD" direction="ltr" font-size="17" text-anchor="middle">D</text>'
      + label(170, 307, 'AB = CD = 4', 17)
      + movingHandle('sqBuildHandle', 'קודקוד D: ימין ושמאל משנים צלע; מעלה ומטה משנים זווית; Enter או רווח בודקים', 0, 0, 0, true));
    var controls = ctx.extra(focusStyle() + '<div class="sqControls">' + controlUnit('side', 'אורך הצלע ביחידה אחת', 'b')
      + controlUnit('angle', 'הזווית בחמש עשרה מעלות', 'α') + '</div>'
      + '<div class="sqRead" data-square-status role="status" aria-live="polite"></div>'
      + '<div class="sqRead" data-square-visits aria-live="polite"></div>'
      + '<div class="sqRead">בגרירה של D משנים את הצלע והזווית יחד. בכפתורים משנים כל נתון בנפרד. בפוקוס על D: ימין ושמאל לצלע, מעלה ומטה לזווית; Enter או רווח לבדיקה.</div>');
    ctx.register('sqBuildControls', controls);
    var handle = ctx.el('sqBuildHandle');
    function update(acted) {
      var dx = 30 * b * Math.cos(alpha * DEG), dy = 30 * b * Math.sin(alpha * DEG);
      var points = [{ x: 110, y: 270 }, { x: 230, y: 270 }, { x: 230 + dx, y: 270 - dy }, { x: 110 + dx, y: 270 - dy }];
      ctx.el('sqPara').setAttribute('points', points.map(function (p) { return p.x + ',' + p.y; }).join(' '));
      ['A', 'B', 'C', 'D'].forEach(function (key, i) {
        attrs(ctx.el('sq' + key), { x: points[i].x + (i === 0 || i === 3 ? -18 : 18), y: points[i].y + (i < 2 ? 21 : -15), fill: PAL.ink });
      });
      attrs(handle, { transform: 'translate(' + points[3].x + ' ' + points[3].y + ')',
        'aria-label': 'קודקוד D, צלע b באורך ' + b + ', זווית A בגודל ' + alpha + ' מעלות. ימין ושמאל משנים צלע; מעלה ומטה זווית; Enter או רווח בודקים' });
      var r = 24;
      ctx.el('sqCorner').setAttribute('d', alpha === 90 ? 'M134 270 V246 H110'
        : 'M134 270 A24 24 0 0 0 ' + (110 + r * Math.cos(alpha * DEG)) + ' ' + (270 - r * Math.sin(alpha * DEG)));
      var isRectangle = alpha === 90, isRhombus = b === 4;
      if (acted && isRectangle && !isRhombus) sawRectangle = true;
      if (acted && isRhombus && !isRectangle) sawRhombus = true;
      controls.querySelector('[data-value="side"]').textContent = 'b = ' + b;
      controls.querySelector('[data-value="angle"]').textContent = 'α = ' + alpha + '°';
      controls.querySelector('[data-square-status]').textContent = isRectangle && isRhombus ? 'ריבוע: ארבע צלעות שוות וארבע זוויות ישרות.'
        : isRectangle ? 'מלבן שאינו ריבוע: הזוויות ישרות, אבל הצלעות הסמוכות אינן שוות.'
        : isRhombus ? 'מעוין שאינו ריבוע: הצלעות שוות, אבל הזוויות אינן ישרות.' : 'מקבילית: עדיין אין גם צלעות שוות וגם זוויות ישרות.';
      controls.querySelector('[data-square-visits]').textContent = 'ביקור במלבן שאינו ריבוע: ' + (sawRectangle ? 'הושלם' : 'טרם הושלם')
        + ' · ביקור במעוין שאינו ריבוע: ' + (sawRhombus ? 'הושלם' : 'טרם הושלם');
      [['side', b, 2, 6], ['angle', alpha, 60, 90]].forEach(function (row) {
        controls.querySelector('#sq-' + row[0] + '-minus').disabled = completed || row[1] === row[2];
        controls.querySelector('#sq-' + row[0] + '-plus').disabled = completed || row[1] === row[3];
      });
      ctx.caption(m('AB = CD = 4') + ' · ' + m('AD = BC = ' + b) + ' · ' + m('∠A = ∠C = ' + alpha + '°'));
    }
    function setShape(key, value) {
      if (completed) return;
      if (key === 'side') b = clamp(Math.round(value), 2, 6);
      else alpha = clamp(Math.round(value / 15) * 15, 60, 90);
      update(true);
    }
    function check() {
      if (completed) return;
      if (!sawRectangle || !sawRhombus) {
        ctx.note('לפני החיבור, בדוק שני מצבים נפרדים: מלבן עם b שונה מ־4 וזווית 90, ומעוין עם b שווה 4 וזווית שאינה 90. אחר כך חבר את שני התנאים.');
      } else if (b !== 4 || alpha !== 90) {
        ctx.note('כבר ראית כל תכונה בנפרד. כעת דרושות שתיהן יחד: ' + m('b = 4') + ' וגם ' + m('α = 90°') + '.');
      } else {
        completed = true; update(false);
        ctx.note('הוכחה: זו מקבילית לפי הבנייה. זווית ישרה עושה אותה מלבן; צלעות סמוכות שוות עושות אותה מעוין. לכן היא ריבוע — גם מלבן וגם מעוין.', 'good');
        ctx.sfx('correct'); ctx.solved();
        ctx.say('חיברת שתי תכונות. לא כל מלבן ולא כל מעוין הוא ריבוע; צריך את שניהם יחד.', { mood: 'happy', attn: true });
      }
    }
    controls.querySelectorAll('[data-delta]').forEach(function (buttonNode) {
      buttonNode.addEventListener('click', function () {
        var key = buttonNode.getAttribute('data-key'), delta = Number(buttonNode.getAttribute('data-delta'));
        setShape(key, (key === 'side' ? b : alpha) + delta * (key === 'side' ? 1 : 15));
      });
    });
    handle.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault(); event.stopPropagation(); setShape('side', b + (event.key === 'ArrowRight' ? 1 : -1));
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault(); event.stopPropagation(); setShape('angle', alpha + (event.key === 'ArrowUp' ? 15 : -15));
      } else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); check(); }
    });
    ctx.drag(handle, {
      move: function (x, y) {
        if (completed) return;
        var dx = x - 110, dy = 270 - y;
        b = clamp(Math.round(Math.hypot(dx, dy) / 30), 2, 6);
        alpha = clamp(Math.round(Math.atan2(dy, dx) / DEG / 15) * 15, 60, 90);
        update(true);
      }, end: check
    });
    actionButton(ctx, 'sq-build-check', 'בדוק את חיבור התכונות', check);
    update(false);
    ctx.note('ראשית בקר במלבן שאינו ריבוע ובמעוין שאינו ריבוע, בכל סדר. לבסוף בנה את מפגש התכונות ובדוק. הנתון הקבוע הוא: זו מקבילית.');
  }

  /* In a given square ABCD, the ray from A meets the boundary at E.
     Its angle θ to AB varies; E=C exactly when θ=45°, not merely when it looks diagonal. */
  function bisectorScene(ctx) {
    ctx.svg.setAttribute('role', 'group');
    var theta = 30, completed = false;
    ctx.draw('<path d="M90 270 H290 V70 H90 Z" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<path d="M110 270 V250 H90" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + '<path d="M90 270 L290 70" fill="none" stroke="' + PAL.line + '" stroke-width="2" stroke-dasharray="6 5"/>'
      + '<line id="sqRay" x1="90" y1="270" stroke="' + WARM + '" stroke-width="4"/>'
      + '<path id="sqArcOne" fill="none" stroke="' + WARM + '" stroke-width="3"/>'
      + '<path id="sqArcTwo" fill="none" stroke="' + PAL.main + '" stroke-width="3"/>'
      + label(70, 293, 'A') + label(310, 293, 'B') + label(310, 57, 'C') + label(70, 57, 'D')
      + label(201, 326, '∠BAD = 90°', 18)
      + movingHandle('sqRayHandle', 'קצה הקרן E: הזז בחיצים או בגרירה; Enter או רווח בודקים חציית זווית', 0, 90, theta, false));
    var controls = ctx.extra(focusStyle() + '<div class="sqControls">' + controlUnit('ray', 'זווית הקרן בחמש עשרה מעלות', 'θ') + '</div>'
      + '<div class="sqRead" data-ray-read role="status" aria-live="polite"></div>'
      + '<div class="sqRead">נתון מראש: ABCD ריבוע. גרור את E על שפת הריבוע, השתמש בכפתורי הזווית או בחיצים בקפיצות של 15 מעלות. Enter או רווח על הידית בודקים; Tab מוביל גם לכפתור הבדיקה.</div>');
    ctx.register('sqRayControls', controls);
    var handle = ctx.el('sqRayHandle');
    function refresh() {
      var c = Math.cos(theta * DEG), s = Math.sin(theta * DEG);
      var length = 200 / Math.max(c, s), ex = 90 + length * c, ey = 270 - length * s;
      attrs(ctx.el('sqRay'), { x2: ex, y2: ey, stroke: theta === 45 ? GOOD : WARM });
      attrs(handle, { transform: 'translate(' + ex + ' ' + ey + ')', 'aria-valuenow': theta,
        'aria-valuetext': 'הזווית ליד AB היא ' + theta + ' מעלות, וליד AD היא ' + (90 - theta) + ' מעלות' });
      var x1 = 90 + 32 * c, y1 = 270 - 32 * s, x2 = 90 + 50 * c, y2 = 270 - 50 * s;
      ctx.el('sqArcOne').setAttribute('d', theta === 0 ? '' : 'M122 270 A32 32 0 0 0 ' + x1 + ' ' + y1);
      ctx.el('sqArcTwo').setAttribute('d', theta === 90 ? '' : 'M' + x2 + ' ' + y2 + ' A50 50 0 0 0 90 220');
      controls.querySelector('[data-value="ray"]').textContent = 'θ = ' + theta + '°';
      controls.querySelector('[data-ray-read]').textContent = 'הזווית ליד AB: ' + theta + ' מעלות; ליד AD: ' + (90 - theta)
        + ' מעלות. ' + (theta === 45 ? 'הקרן מגיעה ל־C ושני החלקים שווים.' : 'הקרן אינה אלכסון AC ושני החלקים אינם שווים.');
      controls.querySelector('#sq-ray-minus').disabled = completed || theta === 0;
      controls.querySelector('#sq-ray-plus').disabled = completed || theta === 90;
      ctx.caption(m('∠BAE = ' + theta + '°') + ' · ' + m('∠EAD = ' + (90 - theta) + '°'));
    }
    function setTheta(value) {
      if (completed) return;
      theta = clamp(Math.round(value / 15) * 15, 0, 90); refresh();
    }
    function check() {
      if (completed) return;
      if (theta !== 45) {
        ctx.note('חציית זווית מחייבת שני חלקים שווים, לא רק קרן פנימית. כאן ' + m(theta + '° ≠ ' + (90 - theta) + '°') + '.');
        return;
      }
      completed = true; refresh();
      ctx.note('בריבוע כל הצלעות שוות, ולכן הוא מעוין ואלכסוניו חוצים את הזוויות. הזווית הישרה ב־A מתחלקת: ' + m('90° ÷ 2 = 45°')
        + '. הקרן היא כעת האלכסון AC.', 'good');
      ctx.sfx('correct'); ctx.solved();
      ctx.say('האלכסון לא סתם נמצא בתוך הזווית: בריבוע הוא חוצה אותה לשני חלקים של 45 מעלות.', { mood: 'happy', attn: true });
    }
    controls.querySelectorAll('[data-delta]').forEach(function (buttonNode) {
      buttonNode.addEventListener('click', function () { setTheta(theta + Number(buttonNode.getAttribute('data-delta')) * 15); });
    });
    keyboardSlider(handle, function () { return theta; }, setTheta, check, 0, 90, 15);
    ctx.drag(handle, { move: function (x, y) { setTheta(Math.atan2(270 - y, x - 90) / DEG); }, end: check });
    actionButton(ctx, 'sq-ray-check', 'בדוק אם הקרן חוצה את הזווית', check);
    refresh(); ctx.note('כוון את הקרן כך ששני חלקי הזווית הישרה יהיו שווים. אל תסיק לפי מראה בלבד; בדוק את שני הערכים.');
  }

  /* Equal perpendicular diagonals AC=BD=10 are fixed, BO=DO=5.
     O moves along AC; B,D follow O. Only AO=OC=5 makes both diagonals bisect each other. */
  function missingConditionScene(ctx) {
    ctx.svg.setAttribute('role', 'group');
    var t = 3, examined = false, completed = false;
    ctx.draw('<polygon id="sqCounterQuad" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<line x1="81" y1="180" x2="321" y2="180" stroke="' + PAL.main + '" stroke-width="3"/>'
      + '<line id="sqBD" y1="60" y2="300" stroke="' + PAL.dark + '" stroke-width="3"/>'
      + '<path id="sqPerp" fill="none" stroke="' + WARM + '" stroke-width="2.5"/>'
      + label(60, 187, 'A') + label(342, 187, 'C')
      + '<text id="sqCounterB" y="44" direction="ltr" text-anchor="middle" font-size="17">B</text>'
      + '<text id="sqCounterD" y="327" direction="ltr" text-anchor="middle" font-size="17">D</text>'
      + '<text id="sqAO" y="209" direction="ltr" text-anchor="middle" font-size="15"></text>'
      + '<text id="sqOC" y="209" direction="ltr" text-anchor="middle" font-size="15"></text>'
      + label(201, 20, 'AC = BD = 10', 17)
      + movingHandle('sqMeetHandle', 'מפגש האלכסונים O: הזז בגרירה או בחיצים; Enter או רווח בודקים את הנתונים', 2, 8, t, false));
    var controls = ctx.extra(focusStyle() + '<div class="sqControls">' + controlUnit('meet', 'המרחק AO ביחידה אחת', 'AO') + '</div>'
      + '<div class="sqRead" data-meet-fixed>נתונים קבועים: האלכסונים שווים ומאונכים; BO ו־DO שווים ל־5.</div>'
      + '<div class="sqRead" data-meet-read role="status" aria-live="polite"></div>'
      + '<div class="sqRead" data-counter-read aria-live="polite"></div>'
      + '<div class="sqRead">תחילה בדוק את הדוגמה שאינה ריבוע. אחר כך גרור את O, שנה AO בכפתורים או בחיצים, והשלם את התנאי החסר. Enter או רווח על הידית, או כפתור הבדיקה, בודקים.</div>');
    ctx.register('sqMeetControls', controls);
    var handle = ctx.el('sqMeetHandle');
    function refresh() {
      var x = 81 + 24 * t;
      ctx.el('sqCounterQuad').setAttribute('points', '81,180 ' + x + ',60 321,180 ' + x + ',300');
      attrs(ctx.el('sqBD'), { x1: x, x2: x });
      ctx.el('sqPerp').setAttribute('d', 'M' + (x + 16) + ' 180 V164 H' + x);
      attrs(ctx.el('sqCounterB'), { x: x, fill: PAL.ink }); attrs(ctx.el('sqCounterD'), { x: x, fill: PAL.ink });
      attrs(ctx.el('sqAO'), { x: (81 + x) / 2, fill: PAL.ink }); ctx.el('sqAO').textContent = 'AO = ' + t;
      attrs(ctx.el('sqOC'), { x: (x + 321) / 2, fill: PAL.ink }); ctx.el('sqOC').textContent = 'OC = ' + (10 - t);
      attrs(handle, { transform: 'translate(' + x + ' 180)', 'aria-valuenow': t,
        'aria-valuetext': 'AO שווה ' + t + ', OC שווה ' + (10 - t) + '; BO ו־DO שווים 5; ' + (t === 5 ? 'שני האלכסונים נחצים' : 'AC אינו נחצה') });
      controls.querySelector('[data-value="meet"]').textContent = 'AO = ' + t;
      controls.querySelector('[data-meet-read]').textContent = 'AO = ' + t + ', OC = ' + (10 - t) + '. '
        + (t === 5 ? 'כעת שני האלכסונים חוצים זה את זה; בתוספת שוויון ומאונכות, זה ריבוע.' : 'BD נחצה, אך AC אינו נחצה. זו דוגמה נגדית לטענה ששוויון ומאונכות לבדם מספיקים.');
      controls.querySelector('[data-counter-read]').textContent = examined ? 'הדוגמה הנגדית נבדקה; כעת יש להוסיף חצייה הדדית.' : 'הדוגמה הנגדית טרם נבדקה: לחץ בדיקה כאשר AO ו־OC שונים.';
      controls.querySelector('#sq-meet-minus').disabled = completed || t === 2;
      controls.querySelector('#sq-meet-plus').disabled = completed || t === 8;
      ctx.caption(m('AO = ' + t) + ' · ' + m('OC = ' + (10 - t)) + ' · ' + m('BO = DO = 5'));
    }
    function setT(value) { if (!completed) { t = clamp(Math.round(value), 2, 8); refresh(); } }
    function check() {
      if (completed) return;
      if (t !== 5) {
        examined = true; refresh();
        ctx.note('הדוגמה הנגדית מאומתת: ' + m('AC = BD = 10') + ' והאלכסונים מאונכים, אבל ' + m('AO ≠ OC')
          + '. בריבוע האלכסונים חייבים לחצות זה את זה, ולכן זה אינו ריבוע. כעת מצא גם חצייה הדדית.', 'good');
      } else if (!examined) {
        ctx.note('לפני ההוכחה, בדוק את מה שחסר: הזז את O כך ש־AO ו־OC לא יהיו שווים, ולחץ בדיקה. אחר כך חזור לאמצע.');
      } else {
        completed = true; refresh();
        ctx.note('הוכחה מלאה במרובע הפשוט ABCD: שני האלכסונים חוצים זה את זה, לכן זו מקבילית. הם שווים, לכן היא מלבן; הם מאונכים, לכן היא מעוין. מכאן — ריבוע.', 'good');
        ctx.sfx('correct'); ctx.solved();
        ctx.say('שלושה תנאים יחד: חצייה הדדית, שוויון ומאונכות. בלי החצייה הדוגמה הנגדית הפריכה את הטענה.', { mood: 'happy', attn: true });
      }
    }
    controls.querySelectorAll('[data-delta]').forEach(function (buttonNode) {
      buttonNode.addEventListener('click', function () { setT(t + Number(buttonNode.getAttribute('data-delta'))); });
    });
    keyboardSlider(handle, function () { return t; }, setT, check, 2, 8, 1);
    ctx.drag(handle, { move: function (x) { setT((x - 81) / 24); }, end: check });
    actionButton(ctx, 'sq-meet-check', 'בדוק את נתוני השרטוט', check);
    refresh(); ctx.note('השרטוט הוא מרובע פשוט וקמור. לא נתון שהוא מקבילית. תחילה בדוק מדוע שוויון ומאונכות אינם מספיקים.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'הריבוע — מחברים תכונות עם אליהו',
      sub: 'כיתה ט׳: ריבוע הוא גם מלבן וגם מעוין. מוכיחים לפי נתונים, לא לפי מראה.',
      tip: 'שלום, אני אליהו. כדי להוכיח ריבוע נחבר תכונות, נחקור אלכסון, ונבדוק תנאי שנוטים לשכוח.',
      emoji: '◇', eq: 'ריבוע = מלבן שהוא גם מעוין',
      note: 'ארבע צלעות שוות וארבע זוויות ישרות. אלכסוני ריבוע שווים, מאונכים, חוצים זה את זה וחוצים את זוויותיו. כל התנאים יופיעו בהוכחות.',
      cue: 'נחבר שתי משפחות לריבוע אחד', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'שתי תכונות, מפגש אחד',
      sub: 'בקר במלבן שאינו ריבוע ובמעוין שאינו ריבוע, ואז בנה ריבוע. גרור D, השתמש בכפתורים או בחיצים; Enter או רווח בודקים.',
      tip: 'השרטוט נשאר מקבילית. הצלע הקבועה היא 4; שנה את הצלע הסמוכה ואת הזווית, ובדוק מתי שני התנאים מתקיימים יחד.',
      aspect: [W, H], alt: 'מקבילית ABCD עם צלע בסיס 4, צלע סמוכה b וזווית A משתנות. קודקוד D נגרר ונגיש למקלדת; הנתונים והמשפחה מתעדכנים.',
      cue: 'שני ביקורים נפרדים, ואז חיבור ובדיקה', cueDone: 'הוכחת שזה גם מלבן וגם מעוין', btn: 'המשך ←',
      nudge: { target: 'sqBuildControls', text: 'למלבן בחר זווית 90 וצלע שאינה 4; למעוין בחר צלע 4 וזווית 60. לבסוף חבר: 4 וגם 90.' }, setup: intersectionScene
    },
    {
      mode: 'quiz', tA: 'איזה נתון נוסף מספיק?',
      sub: 'נתון: ABCD מלבן. איזה נתון נוסף מבטיח שהוא ריבוע?',
      tip: 'במלבן הזוויות כבר ישרות. חפש נתון שמבטיח גם ארבע צלעות שוות.',
      btn: 'המשך ←', win: 'נכון. במלבן הצלעות הנגדיות שוות; אם גם שתי צלעות סמוכות שוות, כל ארבע הצלעות שוות.',
      wrongSay: 'אל תוסיף תכונה שכבר קיימת בכל מלבן. צריך להבטיח גם את תכונת המעוין.',
      opts: [
        { t: m('AC = BD'), f: 'האלכסונים שווים בכל מלבן. גם מלבן עם צלעות 4 ו־6 מקיים זאת, ואינו ריבוע.' },
        { t: m('AB = BC'), c: true, f: 'במלבן ' + m('AB = CD') + ' וגם ' + m('BC = AD') + '. הנתון ' + m('AB = BC') + ' משווה את כל ארבע הצלעות; עם הזוויות הישרות זה ריבוע.' },
        { t: 'האלכסונים חוצים זה את זה', f: 'זה כבר נכון בכל מלבן, גם כשצלעותיו הסמוכות שונות. החצייה לבדה אינה מספקת שוויון צלעות.' },
        { t: 'השרטוט נראה בעל ארבע צלעות שוות', f: 'מראה השרטוט אינו נתון גיאומטרי. צריך שוויון מוכח או נתון, למשל שוויון שתי צלעות סמוכות במלבן.' }
      ],
      hints: ['איזה חלק מהגדרת הריבוע כבר מובטח משום שזה מלבן?', 'הצלעות הנגדיות שוות במלבן; שוויון זוג צלעות סמוכות מחבר את שני הזוגות.']
    },
    {
      mode: 'scene', tA: 'מתי קרן היא אלכסון חוצה זווית?',
      sub: 'נתון ריבוע. כוון קרן מן A עד ששני חלקי הזווית שווים. גרור E, השתמש בכפתורים או בחיצים; Enter או רווח בודקים.',
      tip: 'הזווית ב־A ישרה, אבל לא כל קרן בתוכה חוצה אותה. בריבוע האלכסון חוצה את הזווית מפני שהריבוע הוא גם מעוין.',
      aspect: [W, H], alt: 'ריבוע ABCD נתון, קרן AE מסתובבת בתוך הזווית הישרה A. שתי הזוויות משלימות ל־90; כששתיהן 45, E מגיעה לקודקוד C.',
      cue: 'השווה את שני חלקי הזווית ובדוק', cueDone: 'האלכסון AC חוצה את הזווית ל־45 ו־45', btn: 'המשך ←',
      nudge: { target: 'sqRayControls', text: 'שתי הזוויות מסתכמות ב־90. חפש 45 בכל חלק; כפתור הפלוס מגדיל ב־15 מעלות.' }, setup: bisectorScene
    },
    {
      mode: 'quiz', tA: 'הנעלם בתוך חצי הזווית',
      sub: 'נתון: ABCD ריבוע ו־AC אלכסון. ' + m('∠BAC = (2x + 5)°') + '. מהו ' + m('x') + '?',
      tip: 'האלכסון חוצה זווית ישרה של ריבוע לשתי זוויות של 45 מעלות. השווה את הביטוי לחצי הזווית.',
      btn: 'המשך ←', win: 'נכון. חצי הזווית הוא 45; פותרים 2x ועוד 5 שווה 45 ומקבלים x שווה 20.',
      wrongSay: 'בדוק אם השתמשת בחצי הזווית או בזווית השלמה, ואז פתר את המשוואה בשני צעדים.',
      opts: [
        { t: m('42.5'), f: 'זו תוצאת ' + m('2x + 5 = 90') + '. אבל AC חוצה את הזווית, ולכן הזווית BAC היא 45 מעלות בלבד.' },
        { t: m('40'), f: 'חיסרת 5 מ־45, אך קיבלת ' + m('2x = 40') + ', לא ' + m('x = 40') + '. צריך עוד לחלק בשתיים.' },
        { t: m('20'), c: true, f: m('2x + 5 = 45') + ', לכן ' + m('2x = 40') + ' ו־' + m('x = 20') + '. בדיקה: ' + m('2 · 20 + 5 = 45') + '.' },
        { t: m('10'), f: 'כאן חילקת פעם נוספת בשתיים. הצבה נותנת ' + m('2 · 10 + 5 = 25') + ', שאינו חצי הזווית הישרה.' }
      ],
      hints: ['הריבוע הוא מעוין, ולכן AC חוצה את הזווית A. הזווית כולה היא 90 מעלות.', 'פתור ' + m('2x + 5 = 45') + ': תחילה חסר 5, ואחר כך חלק בשתיים.']
    },
    {
      mode: 'scene', tA: 'תנאי חסר: הדוגמה הנגדית',
      sub: 'האלכסונים שווים ומאונכים — האם זה מספיק? בדוק, ואז הוסף חצייה הדדית בגרירה, בכפתורים או בחיצים. Enter או רווח בודקים.',
      tip: 'לא נתון שהמרובע מקבילית. אף שהאלכסונים שווים ומאונכים, אחד מהם עדיין אינו נחצה. בדוק זאת לפני שתתקן.',
      aspect: [W, H], alt: 'מרובע קמור ABCD עם AC ו־BD שווים ל־10 ומאונכים. O אמצע BD אבל נע לאורך AC; רק כש־AO ו־OC שווים ל־5 מתקבלת חצייה הדדית וריבוע.',
      cue: 'בדוק דוגמה נגדית, השלם תנאי, והוכח', cueDone: 'חצייה הדדית, שוויון ומאונכות — הוכחה מלאה', btn: 'המשך ←',
      nudge: { target: 'sqMeetControls', text: 'לחץ בדיקה כשהחצאים 3 ו־7. אחר כך הזז את O לאמצע: 5 ו־5, ובדוק שוב.' }, setup: missingConditionScene
    },
    {
      mode: 'quiz', tA: 'מה הופך את הטענה להוכחה?',
      sub: 'נתון מרובע פשוט ABCD שאלכסוניו שווים ומאונכים. איזה נתון נוסף מבטיח שהוא ריבוע?',
      tip: 'הדוגמה הנגדית הראתה ששוויון ומאונכות אינם מספיקים במרובע כללי. צריך קודם להבטיח מקבילית.',
      btn: 'המשך ←', win: 'נכון. חצייה הדדית מבטיחה מקבילית; שוויון מוסיף מלבן ומאונכות מוסיפה מעוין. יחד מקבלים ריבוע.',
      wrongSay: 'בדוק ששני האלכסונים נחצים, לא רק אחד מהם, ואל תשתמש במראה כתנאי.',
      opts: [
        { t: 'שני האלכסונים חוצים זה את זה', c: true, f: 'אלכסונים שחוצים זה את זה מבטיחים מקבילית. במקבילית, אלכסונים שווים מבטיחים מלבן ומאונכים מבטיחים מעוין. לכן זה ריבוע.' },
        { t: 'אלכסון אחד בלבד נחצה במפגש', f: 'בדוגמה הנגדית BO שווה DO, אבל AO שונה מ־OC. אלכסון אחד נחצה, ועדיין אין ריבוע; דרושה חצייה של שניהם.' },
        { t: 'שני האלכסונים ארוכים מ־8 ס״מ', f: 'גם בדוגמה הנגדית שני האלכסונים באורך 10 ס״מ. גודל מוחלט אינו מבטיח חצייה הדדית או ריבוע.' },
        { t: 'המרובע מצויר כשהוא עומד על קודקוד', f: 'סיבוב השרטוט אינו משנה תכונות. גם ריבוע וגם מרובע שאינו ריבוע יכולים להיות מצוירים כך.' }
      ],
      hints: ['איזה תנאי על האלכסונים מוכיח שהמרובע הוא מקבילית?', 'לא די בחציית אלכסון אחד. דרוש ' + m('AO = OC') + ' וגם ' + m('BO = DO') + '.']
    },
    {
      mode: 'quiz', tA: 'ארבעה חצאי אלכסונים שווים',
      sub: 'נתון: ABCD ריבוע, ו־O מפגש האלכסונים. בס״מ: ' + m('AO = 3x + 1') + ', ' + m('BO = 5x − 7') + '. בחר את ' + m('x') + ' ואת אורך האלכסון ' + m('AC') + '.',
      tip: 'בריבוע האלכסונים שווים וגם חוצים זה את זה. לכן AO ו־BO שווים, אבל AC הוא פעמיים AO.',
      btn: 'לסיכום ←', win: 'נכון. שני חצאי האלכסונים שווים ל־13 ס״מ, ולכן האלכסון השלם AC הוא 26 ס״מ.',
      wrongSay: 'ראשית השווה את החצאים כדי למצוא x, ואז חזור לאורך האלכסון השלם. אל תבלבל בין חצי לשלם.',
      opts: [
        { t: m('x = 4') + ', ' + m('AC = 13') + ' ס״מ', f: 'הנעלם נכון, אבל 13 הוא AO, מחצית AC. בריבוע O הוא אמצע AC, ולכן האלכסון הוא פי שניים.' },
        { t: m('x = 8') + ', ' + m('AC = 50') + ' ס״מ', f: 'בהעברת אגפים מתקבל ' + m('2x = 8') + ', לא ' + m('x = 8') + '. בהצבת 8 החצאים הם 25 ו־33, ולכן אינם שווים.' },
        { t: m('x = 2') + ', ' + m('AC = 14') + ' ס״מ', f: 'בהצבת 2 מתקבל ' + m('AO = 7') + ' ו־' + m('BO = 3') + '. החצאים אינם שווים, בניגוד לתכונות הריבוע.' },
        { t: m('x = 4') + ', ' + m('AC = 26') + ' ס״מ', c: true, f: m('3x + 1 = 5x − 7') + ' נותן ' + m('2x = 8') + ', ולכן ' + m('x = 4') + '. אז ' + m('AO = BO = 13') + ' ו־' + m('AC = 2 · 13 = 26') + ' ס״מ.' }
      ],
      hints: ['שוויון האלכסונים וחצייתם בריבוע נותנים שוויון גם בין AO ו־BO.', 'פתור ' + m('3x + 1 = 5x − 7') + ', הצב ב־AO, ואז הכפל את החצי בשתיים.']
    },
    {
      mode: 'finish', tA: 'הריבוע — הוכחה ולא ניחוש',
      sub: 'חיברת מלבן ומעוין, חקרת אלכסון, תיקנת תנאי חסר וחישבת חצאי אלכסונים.',
      tip: 'כל הכבוד. בריבוע משתמשים בתכונות של שתי המשפחות. בהוכחה ההפוכה לא שוכחים את כל התנאים.',
      cue: 'אפשר לשחק שוב או לחזור לדף הלימוד', btn: 'שחק שוב ↻',
      finalLead: 'לוקחים לדף הריבוע: /square-grade-9. הכללים שהוכחת:',
      formula: 'ריבוע הוא גם מלבן וגם מעוין. במרובע פשוט: אלכסונים שחוצים זה את זה, שווים ומאונכים מבטיחים ריבוע. בריבוע עם מפגש O: '
        + m('AC = BD') + ' · ' + m('AC ⟂ BD') + ' · ' + m('AO = BO = CO = DO') + ' · ' + m('∠BAC = ∠CAD = 45°')
    }
  ];
  window.NoamGame.boot({
    slug: 'square-properties-grade9',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'חיבור תנאי מלבן ומעוין', math: 'AB = BC' },
      { step: 4, name: 'אלכסון הריבוע כחוצה זווית', math: '2x + 5 = 45' },
      { step: 6, name: 'תנאים מספיקים והפרכת טענה חסרה', math: 'AO = OC, BO = DO, AC = BD, AC ⟂ BD' },
      { step: 7, name: 'שוויון חצאי אלכסונים וחישוב השלם', math: 'x = 4, AC = 26' }
    ]
  });
}());
