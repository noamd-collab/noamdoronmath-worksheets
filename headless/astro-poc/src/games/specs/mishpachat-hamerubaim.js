/** המקבילית: הגדרה, צלעות וזוויות, אלכסונים חוצים והוכחה. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var DEG = Math.PI / 180;
  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
  function attrs(node, values) { Object.keys(values).forEach(function (key) { node.setAttribute(key, values[key]); }); }
  function arrowDelta(event) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') return 1;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') return -1;
    return 0;
  }
  function svgText(id) { return '<text id="' + id + '" text-anchor="middle" direction="ltr" font-size="16" fill="' + PAL.ink + '"></text>'; }
  function labelAt(ctx, id, x, y, text) { attrs(ctx.el(id), { x: x, y: y }); ctx.el(id).textContent = text; }
  function handleMarkup(id, label, low, high, value) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + low + '" aria-valuemax="' + high + '" aria-valuenow="' + value + '" style="cursor:grab"><circle r="30" fill="transparent" style="pointer-events:all"/><circle r="9" fill="#fff" stroke="' + PAL.main + '" stroke-width="4" style="pointer-events:none"/></g>';
  }
  function stepperUnit(key, label, symbol) {
    return '<div class="unit" dir="ltr"><bdi class="math var" dir="ltr" data-symbol="' + key + '">' + (symbol || key) + '</bdi><button type="button" id="' + key + 'Minus" data-key="' + key + '" data-delta="-1" aria-label="הקטן את ' + label + '" style="min-width:44px;min-height:44px">−</button><bdi class="math var" dir="ltr" data-value="' + key + '" aria-live="polite"></bdi><button type="button" id="' + key + 'Plus" data-key="' + key + '" data-delta="1" aria-label="הגדל את ' + label + '" style="min-width:44px;min-height:44px">+</button></div>';
  }
  function choice(id, text) { return '<button type="button" id="' + id + '" style="min-width:44px;min-height:44px">' + text + '</button>'; }
  function shapeMarkup(id) { return '<polygon id="' + id + '" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3"/>'; }
  function points(ctx, id, vertices) { ctx.el(id).setAttribute('points', vertices.map(function (p) { return p.x + ',' + p.y; }).join(' ')); }
  function showStepper(controls, key, value, low, high, suffix) {
    controls.querySelector('[data-value="' + key + '"]').textContent = value + (suffix || '');
    controls.querySelector('#' + key + 'Minus').disabled = value === low;
    controls.querySelector('#' + key + 'Plus').disabled = value === high;
  }

  /* AB stays parallel to CD; AD is parallel to BC only at topLength = 200. */
  function definitionScene(ctx) {
    var topLength = 160;
    ctx.draw(shapeMarkup('definitionQuad') + ['A', 'B', 'C', 'D'].map(function (key) { return svgText('def' + key); }).join('')
      + handleMarkup('definitionHandle', 'קודקוד C: כפתורים וחיצים משנים את אורך הצלע העליונה', 120, 240, topLength));
    var controls = ctx.extra('<div class="stepper" dir="ltr">' + stepperUnit('top', 'אורך הצלע העליונה', 'CD') + '</div><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">'
      + choice('onePair', 'זוג מקביל אחד מספיק') + choice('bothPairs', 'שני זוגות צלעות נגדיות מקבילות') + '</div>');
    ctx.register('definitionControls', controls);
    function renderDefinition() {
      var vertices = [{ x: 65, y: 250 }, { x: 265, y: 250 }, { x: 105 + topLength, y: 90 }, { x: 105, y: 90 }];
      points(ctx, 'definitionQuad', vertices);
      ['A', 'B', 'C', 'D'].forEach(function (key, i) { labelAt(ctx, 'def' + key, vertices[i].x, vertices[i].y + (i < 2 ? 25 : -20), key); });
      attrs(ctx.el('definitionHandle'), { transform: 'translate(' + (105 + topLength) + ' 90)', 'aria-valuenow': topLength });
      showStepper(controls, 'top', topLength, 120, 240);
      ctx.caption(m('AB ∥ CD') + (topLength === 200 ? ' וגם ' + m('AD ∥ BC') : ' בלבד; הזוג השני אינו מקביל'));
      ctx.note('הגדרה: מקבילית היא מרובע שבו שני זוגות הצלעות הנגדיות מקבילות. התאם את הצלע העליונה למאתיים ובחר את ההגדרה; זוג מקביל אחד אינו מספיק.');
    }
    function setTop(value) { topLength = clamp(Math.round(value / 20) * 20, 120, 240); renderDefinition(); }
    controls.querySelectorAll('[data-delta]').forEach(function (buttonNode) { buttonNode.addEventListener('click', function () { setTop(topLength + Number(buttonNode.getAttribute('data-delta')) * 20); }); });
    controls.querySelector('#onePair').addEventListener('click', function () { ctx.note('זוג מקביל אחד אינו מספיק: גם בטרפז שאינו מקבילית יש זוג כזה. צריך שני זוגות צלעות נגדיות מקבילות.'); });
    controls.querySelector('#bothPairs').addEventListener('click', function () {
      if (topLength !== 200) { ctx.note('הנימוק נכון, אבל בשרטוט עדיין רק זוג אחד מקביל. השלם את הבנייה.'); return; }
      ctx.note('שני זוגות הצלעות הנגדיות מקבילים, לכן זו מקבילית לפי ההגדרה. אין צורך בזווית ישרה או בארבע צלעות שוות.', 'good'); ctx.solved();
    });
    var definitionHandle = ctx.el('definitionHandle');
    definitionHandle.addEventListener('keydown', function (event) { var delta = arrowDelta(event); if (!delta) return; event.preventDefault(); setTop(topLength + 20 * delta); });
    ctx.drag(definitionHandle, { move: function (x) { setTop(x - 105); } });
    renderDefinition();
  }

  /* The four vertices are constructed from two side vectors, never from appearance. */
  function anglesScene(ctx) {
    var sideA = 4, sideB = 5, alpha = 90;
    var topLeft = { x: 0, y: 0 }, scale = 1, baseLeft = { x: 0, y: 0 };
    var html = shapeMarkup('para') + svgText('sideALabel') + svgText('sideBLabel');
    ['A', 'B', 'C', 'D'].forEach(function (key) { html += svgText('angleVertex' + key); });
    for (var index = 0; index < 4; index++) html += '<path id="angleW' + index + '" fill="' + PAL.warmSoft + '" stroke="' + PAL.line + '"/>' + svgText('angleL' + index);
    html += handleMarkup('angleHandle', 'הקודקוד העליון: מעלה ומטה לזווית, ימינה ושמאלה לצלע השנייה', 30, 150, alpha);
    ctx.draw(html);
    var controls = ctx.extra('<div class="stepper" dir="ltr">' + stepperUnit('a', 'הצלע הראשונה') + stepperUnit('b', 'הצלע השנייה') + stepperUnit('alpha', 'הזווית במרווח של חמש עשרה מעלות', 'α') + '</div><div class="sceneStrip" dir="ltr"><bdi class="math" dir="ltr" data-perimeter></bdi></div>');
    ctx.register('angleControls', controls);
    function polar(vertex, radius, angle) { return { x: vertex.x + radius * Math.cos(angle * DEG), y: vertex.y - radius * Math.sin(angle * DEG) }; }
    function updateAngles(acted) {
      var offset = sideB * Math.cos(alpha * DEG), height = sideB * Math.sin(alpha * DEG);
      var minX = Math.min(0, offset), maxX = Math.max(sideA, sideA + offset);
      scale = Math.min(260 / (maxX - minX), 176 / height);
      var x0 = 201 - (maxX - minX) * scale / 2 - minX * scale;
      baseLeft = { x: x0, y: 250 };
      topLeft = { x: x0 + offset * scale, y: 250 - height * scale };
      var corners = [baseLeft, { x: x0 + sideA * scale, y: 250 }, { x: topLeft.x + sideA * scale, y: topLeft.y }, topLeft];
      points(ctx, 'para', corners);
      ['A', 'B', 'C', 'D'].forEach(function (key, i) { labelAt(ctx, 'angleVertex' + key, corners[i].x, corners[i].y + (i < 2 ? 24 : -20), key); });
      var starts = [0, alpha, 180, alpha + 180], values = [alpha, 180 - alpha, alpha, 180 - alpha];
      corners.forEach(function (vertex, i) {
        var from = polar(vertex, 19, starts[i]), to = polar(vertex, 19, starts[i] + values[i]);
        ctx.el('angleW' + i).setAttribute('d', 'M' + vertex.x + ' ' + vertex.y + ' L' + from.x + ' ' + from.y + ' A19 19 0 0 0 ' + to.x + ' ' + to.y + ' Z');
        var labelPos = polar(vertex, 38, starts[i] + values[i] / 2);
        labelAt(ctx, 'angleL' + i, labelPos.x, labelPos.y + 5, values[i] + '°');
      });
      attrs(ctx.el('angleHandle'), { transform: 'translate(' + topLeft.x + ' ' + topLeft.y + ')', 'aria-valuenow': alpha, 'aria-valuetext': alpha + ' מעלות; צלע שנייה ' + sideB });
      labelAt(ctx, 'sideALabel', (corners[2].x + corners[3].x) / 2, topLeft.y - 15, 'a = ' + sideA);
      labelAt(ctx, 'sideBLabel', (baseLeft.x + topLeft.x) / 2 - 28, (baseLeft.y + topLeft.y) / 2, 'b = ' + sideB);
      showStepper(controls, 'a', sideA, 2, 8); showStepper(controls, 'b', sideB, 2, 8); showStepper(controls, 'alpha', alpha, 30, 150, '°');
      controls.querySelector('[data-perimeter]').textContent = 'AB = CD = ' + sideA + ', AD = BC = ' + sideB + '; P = 2(' + sideA + ' + ' + sideB + ') = ' + (2 * (sideA + sideB));
      ctx.caption(m(alpha + '° + ' + (180 - alpha) + '° = 180°') + ' · זוויות נגדיות שוות');
      if (sideA === 6 && sideB === 4 && alpha === 60) {
        ctx.note('נכון: הצלעות הנגדיות שוות, ההיקף עשרים, והזוויות שישים ומאה ועשרים לסירוגין. זו מקבילית שאינה מלבן או מעוין.', 'good');
        if (acted) ctx.solved();
      } else ctx.note('בנה צלעות סמוכות באורכים שש וארבע, וזווית של שישים מעלות. הצלעות הנגדיות שוות תמיד; ההיקף הוא פעמיים סכום שתי הצלעות הסמוכות.');
    }
    function setShape(key, value) {
      if (key === 'a') sideA = clamp(Math.round(value), 2, 8);
      if (key === 'b') sideB = clamp(Math.round(value), 2, 8);
      if (key === 'alpha') alpha = clamp(Math.round(value / 15) * 15, 30, 150);
      updateAngles(true);
    }
    controls.querySelectorAll('[data-delta]').forEach(function (buttonNode) { buttonNode.addEventListener('click', function () {
      var key = buttonNode.getAttribute('data-key'), delta = Number(buttonNode.getAttribute('data-delta'));
      setShape(key, (key === 'a' ? sideA : key === 'b' ? sideB : alpha) + delta * (key === 'alpha' ? 15 : 1));
    }); });
    var handle = ctx.el('angleHandle');
    handle.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); setShape('b', sideB + (event.key === 'ArrowRight' ? 1 : -1)); }
      else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); setShape('alpha', alpha + (event.key === 'ArrowUp' ? 15 : -15)); }
      else if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); setShape('alpha', event.key === 'Home' ? 30 : 150); }
    });
    var dragScale = 1, dragBase = { x: 0, y: 0 };
    ctx.drag(handle, { start: function () { dragScale = scale; dragBase = { x: baseLeft.x, y: baseLeft.y }; }, move: function (x, y) {
      var dx = x - dragBase.x, dy = dragBase.y - y;
      sideB = clamp(Math.round(Math.hypot(dx, dy) / dragScale), 2, 8);
      alpha = clamp(Math.round(Math.atan2(dy, dx) / DEG / 15) * 15, 30, 150);
      updateAngles(true);
    } });
    updateAngles(false);
  }

  /* Four independent half-diagonals: proof is checked against the current state. */
  function diagonalsScene(ctx) {
    var distances = { A: 3, B: 2, C: 2, D: 1 }, selected = 'A', theta = 60;
    var vertices = {}, originX = 201, originY = 175, unit = 25;
    var markup = shapeMarkup('quad') + '<line id="diagAC" stroke="' + PAL.main + '" stroke-width="2.5"/><line id="diagBD" stroke="' + PAL.dark + '" stroke-width="2.5"/>' + svgText('originLabel');
    ['A', 'B', 'C', 'D'].forEach(function (key) { markup += svgText('label' + key) + handleMarkup('h' + key, 'קודקוד ' + key + ': כפתורים וחיצים משנים את המרחק מהמפגש', 1, 5, distances[key]); });
    ctx.draw(markup);
    var controls = ctx.extra('<div dir="ltr" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">' + ['A', 'B', 'C', 'D'].map(function (key) { return '<button type="button" id="choose' + key + '" data-vertex="' + key + '" aria-pressed="false" style="min-width:44px;min-height:44px">' + key + '</button>'; }).join('') + '</div><div class="stepper" dir="ltr">' + stepperUnit('distance', 'המרחק של הקודקוד הנבחר מהמפגש', 'OA') + stepperUnit('theta', 'הזווית בין האלכסונים', 'θ') + '</div><div class="sceneStrip" dir="ltr"><bdi class="math" dir="ltr" data-halves></bdi></div><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">' + choice('proveSAS', 'נמק: צלע־זווית־צלע במשולשים הנגדיים') + choice('proveEqual', 'נמק: האלכסונים שווים') + '</div>');
    ctx.register('diagControls', controls);
    function direction(key) {
      if (key === 'A') return { x: -1, y: 0 };
      if (key === 'C') return { x: 1, y: 0 };
      var sign = key === 'B' ? 1 : -1;
      return { x: sign * Math.cos(theta * DEG), y: -sign * Math.sin(theta * DEG) };
    }
    function bisected() { return distances.A === distances.C && distances.B === distances.D; }
    function drawState() {
      ['A', 'B', 'C', 'D'].forEach(function (key) {
        var ray = direction(key);
        vertices[key] = { x: originX + ray.x * unit * distances[key], y: originY + ray.y * unit * distances[key] };
        attrs(ctx.el('h' + key), { transform: 'translate(' + vertices[key].x + ' ' + vertices[key].y + ')', 'aria-valuenow': distances[key] });
        labelAt(ctx, 'label' + key, vertices[key].x + ray.x * 23, vertices[key].y + ray.y * 23 + 5, key);
        controls.querySelector('[data-vertex="' + key + '"]').setAttribute('aria-pressed', String(selected === key));
      });
      points(ctx, 'quad', ['A', 'B', 'C', 'D'].map(function (key) { return vertices[key]; }));
      attrs(ctx.el('diagAC'), { x1: vertices.A.x, y1: vertices.A.y, x2: vertices.C.x, y2: vertices.C.y });
      attrs(ctx.el('diagBD'), { x1: vertices.B.x, y1: vertices.B.y, x2: vertices.D.x, y2: vertices.D.y });
      labelAt(ctx, 'originLabel', 188, 196, 'O');
      controls.querySelector('[data-symbol="distance"]').textContent = 'O' + selected;
      showStepper(controls, 'distance', distances[selected], 1, 5); showStepper(controls, 'theta', theta, 30, 90, '°');
      controls.querySelector('[data-halves]').textContent = 'OA = ' + distances.A + ', OC = ' + distances.C + ', OB = ' + distances.B + ', OD = ' + distances.D;
      ctx.caption(bisected() ? 'שני האלכסונים חוצים זה את זה: מקבילית' : 'עדיין אין חצייה הדדית');
      ctx.note(bisected() ? 'בחר נימוק: זוויות קודקודיות שוות, ושני זוגות חצאי האלכסונים שווים. אין צורך באלכסונים שווים או מאונכים.' : 'התאם את שני החצאים של כל אלכסון. חציית אלכסון אחד בלבד אינה מספיקה.');
    }
    function setDistance(key, value) { distances[key] = clamp(Math.round(value), 1, 5); selected = key; drawState(); }
    controls.querySelector('#proveSAS').addEventListener('click', function () {
      if (!bisected()) { ctx.note('עדיין אין שני זוגות חצאים שווים. השלם את הבנייה לפני ההוכחה.'); return; }
      ctx.note('המשולשים AOB ו־COD חופפים בצלע־זווית־צלע, וכן AOD ו־COB. מכאן שני זוגות צלעות נגדיות שוות, ולכן המרובע מקבילית.', 'good'); ctx.solved();
    });
    controls.querySelector('#proveEqual').addEventListener('click', function () { ctx.note('שוויון האלכסונים לבדו אינו מבטיח מקבילית, והוא גם אינו נובע מחצייה הדדית. השתמש בחצאים השווים ובזוויות הקודקודיות.'); });
    controls.querySelectorAll('[data-vertex]').forEach(function (chip) { chip.addEventListener('click', function () { selected = chip.getAttribute('data-vertex'); drawState(); }); });
    controls.querySelectorAll('[data-delta]').forEach(function (buttonNode) { buttonNode.addEventListener('click', function () {
      var delta = Number(buttonNode.getAttribute('data-delta'));
      if (buttonNode.getAttribute('data-key') === 'distance') setDistance(selected, distances[selected] + delta);
      else { theta = clamp(theta + delta * 15, 30, 90); drawState(); }
    }); });
    ['A', 'B', 'C', 'D'].forEach(function (key) {
      var handle = ctx.el('h' + key);
      handle.addEventListener('keydown', function (event) {
        if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); setDistance(key, event.key === 'Home' ? 1 : 5); return; }
        var delta = arrowDelta(event); if (!delta) return; event.preventDefault(); setDistance(key, distances[key] + delta);
      });
      ctx.drag(handle, { move: function (x, y) { var ray = direction(key); setDistance(key, ((x - originX) * ray.x + (y - originY) * ray.y) / unit); } });
    });
    drawState();
  }

  var steps = [
    { mode: 'intro', tA: 'המקבילית', sub: 'מגדירים, בונים ומנמקים — בלי לדרוש מלבן או מעוין.', tip: 'נכיר צלעות, זוויות ואלכסונים של מקבילית כללית.', emoji: '▱', eq: m('AB ∥ CD, AD ∥ BC'), note: 'נבדיל בין הגדרה, תכונה ותנאי מספיק; נחשב היקף ונשלים הוכחה.', cue: 'מתחילים במקבילית', btn: 'בוא נתחיל ←' },
    { mode: 'scene', tA: 'הגדרה ותנאי מספיק', sub: 'בנה שני זוגות צלעות נגדיות מקבילות. גרור את הקודקוד או השתמש בכפתורים ובחיצים; אחר כך בחר נימוק בכפתור.', tip: 'זוג מקביל אחד אינו מספיק. הצלע התחתונה באורך מאתיים יחידות שרטוט; התאם את העליונה.', aspect: [402, 330], alt: 'מרובע שקודקודו העליון נע אופקית. סדר הקודקודים מהשמאלי התחתון: A, B, C, D.', cue: 'בנה ובחר את ההגדרה', cueDone: 'בנית מקבילית ונימקת לפי ההגדרה', btn: 'המשך ←', nudge: { target: 'definitionControls', text: 'התאם את אורך הצלע העליונה למאתיים, ובחר שני זוגות מקבילים.' }, setup: definitionScene },
    { mode: 'quiz', tA: 'מה מספיק להוכיח?', sub: 'איזה נתון מספיק כדי להוכיח שמרובע פשוט הוא מקבילית?', tip: 'זוג אחד של צלעות שוות אינו מספיק; גם טרפז שווה־שוקיים יכול לקיים זאת.', btn: 'המשך ←', win: 'שני זוגות צלעות נגדיות שוות הם תנאי מספיק.', wrongSay: 'חפש נתון על שני זוגות הצלעות הנגדיות.', opts: [
      { t: 'שני זוגות הצלעות הנגדיות שוות', c: true, f: 'נכון. אלכסון מחלק לשני משולשים חופפים בצלע־צלע־צלע; זוויות מתחלפות שוות מוכיחות את שני זוגות המקבילים.' },
      { t: 'זוג אחד של צלעות נגדיות שוות', f: 'לא מספיק. בטרפז שווה־שוקיים השוקיים שוות, אך המרובע אינו בהכרח מקבילית.' },
      { t: 'זוג אחד של צלעות נגדיות מקבילות', f: 'לא מספיק. גם טרפז שאינו מקבילית מקיים זאת.' },
      { t: 'האלכסונים שווים', f: 'לא מספיק. גם בטרפז שווה־שוקיים האלכסונים שווים.' }
    ], hints: ['בדוק אם הנתון מבטיח את שני זוגות המקבילים.', 'שוויון זוג צלעות אחד אינו מספיק.', 'שני זוגות נגדיים שווים מאפשרים הוכחה בחפיפת משולשים.'] },
    { mode: 'scene', tA: 'זוויות, צלעות והיקף', sub: 'בנה צלעות סמוכות באורכים ' + m('6, 4') + ' וזווית ' + m('60°') + '. השתמש בגרירה, בכפתורים או בחיצים; בקודקוד: מעלה ומטה לזווית, ימינה ושמאלה לצלע השנייה.', tip: 'צלעות נגדיות שוות, זוויות נגדיות שוות ושכנות משלימות למאה ושמונים מעלות.', aspect: [402, 330], alt: 'מקבילית עם צלעות נגדיות שוות וארבע זוויות מסומנות; אורכי הצלעות והזווית משתנים.', cue: 'בנה את הנתונים וחשב את ההיקף', cueDone: 'בנית מקבילית בהיקף עשרים', btn: 'המשך ←', nudge: { target: 'angleControls', text: 'קבע שש, ארבע ושישים. ההיקף הוא פעמיים סכום הצלעות הסמוכות.' }, setup: anglesScene },
    { mode: 'quiz', tA: 'שלוש הזוויות האחרות', sub: 'במקבילית זווית אחת היא ' + m('70°') + '. מהן האחרות לפי הסדר סביב המרובע?', tip: 'השכנה משלימה לקו ישר והנגדית שווה לנתונה.', btn: 'המשך ←', win: 'נכון: שכנות משלימות ונגדיות שוות.', wrongSay: 'בדוק את השכנה ואת הנגדית.', opts: [
      { t: m('110°, 70°, 110°'), c: true, f: m('180° − 70° = 110°') + '; הנגדית היא שבעים מעלות.' },
      { t: m('70°, 70°, 70°'), f: 'כך הזוויות השכנות אינן משלימות למאה ושמונים מעלות.' },
      { t: m('110°, 110°, 110°'), f: 'הזווית הנגדית חייבת להיות שווה לנתונה.' },
      { t: m('20°, 70°, 20°'), f: 'משלימים למאה ושמונים, לא לתשעים מעלות.' }
    ], hints: ['מצא את השכנה.', 'הנגדית שווה לנתונה.', m('180° − 70° = 110°')] },
    { mode: 'scene', tA: 'אלכסונים חוצים והוכחה', sub: 'התאם את שני החצאים של כל אלכסון בגרירה, בכפתורים או בחיצים, ואז בחר נימוק בכפתור. את הזווית אפשר לשנות בכפתורים.', tip: 'בחצייה הדדית מתקבלים שני זוגות משולשים חופפים: שתי צלעות וזווית קודקודית ביניהן.', aspect: [402, 350], alt: 'האלכסונים AC ו־BD נפגשים בנקודה O. ארבעת חצאי האלכסונים ניתנים לשינוי.', cue: 'בנה חצייה הדדית ובחר נימוק', cueDone: 'הוכחת שהמרובע מקבילית', btn: 'המשך ←', nudge: { target: 'diagControls', text: 'התאם את שני החצאים בכל אלכסון, ואז בחר צלע־זווית־צלע.' }, setup: diagonalsScene },
    { mode: 'quiz', tA: 'צלעות והיקף', sub: 'במקבילית ' + m('ABCD') + ' נתון ' + m('AB = 7, BC = 4') + '. מהו ההיקף?', tip: 'הצלעות הנגדיות שוות, לא בהכרח כל הארבע.', btn: 'המשך ←', win: 'נכון. ההיקף הוא עשרים ושתיים.', wrongSay: 'חשב את כל ארבע הצלעות.', opts: [
      { t: m('22'), c: true, f: m('AB = CD = 7, BC = AD = 4') + ', ולכן ' + m('P = 2(7 + 4) = 22') + '.' },
      { t: m('11'), f: 'זהו סכום שתי צלעות סמוכות בלבד.' },
      { t: m('28'), f: 'אין נתון שכל הצלעות שוות לשבע.' },
      { t: m('16'), f: 'אין נתון שכל הצלעות שוות לארבע.' }
    ], hints: ['השלם את הצלעות הנגדיות.', m('CD = 7, AD = 4'), m('P = 7 + 4 + 7 + 4')] },
    { mode: 'quiz', tA: 'משלימים את ההוכחה', sub: 'במרובע האלכסונים נפגשים ב־' + m('O') + ' ונתון ' + m('OA = OC, OB = OD') + '. מהו הנימוק הנכון למקבילית?', tip: 'חבר בין הנתונים, זוויות קודקודיות, חפיפה וצלעות נגדיות.', btn: 'לסיכום ←', win: 'חפיפה מוכיחה שני זוגות צלעות נגדיות שוות, וזה מספיק.', wrongSay: 'השתמש רק במה שנתון או נובע ממנו.', opts: [
      { t: 'חפיפה בצלע־זווית־צלע בשני זוגות משולשים, ואז שני זוגות צלעות נגדיות שוות', c: true, f: 'הזוויות קודקודיות ושוות. כך חופפים המשולשים AOB ו־COD וגם AOD ו־COB, ומתקבל שוויון שני זוגות הצלעות הנגדיות.' },
      { t: 'האלכסונים מאונכים ולכן זה מעוין', f: 'מאונכות אינה נתונה ואינה נובעת מחצייה הדדית.' },
      { t: 'האלכסונים שווים ולכן זה מלבן', f: 'שוויון האלכסונים אינו נתון ואינו נובע מחצייה הדדית.' },
      { t: 'די בכך שאלכסון אחד נחצה', f: 'צריך ששני האלכסונים יחצו זה את זה, לא רק אחד.' }
    ], hints: ['איזו זווית שווה בנקודת המפגש?', 'זוויות קודקודיות ושני זוגות חצאים שווים נותנים חפיפה.', 'חזור על החפיפה עבור שני זוגות המשולשים הנגדיים.'] },
    { mode: 'finish', tA: 'מכירים את המקבילית', sub: 'מזהים לפי נתונים ומנמקים, לא לפי מראה.', tip: 'הגדרה, תנאים מספיקים, צלעות, זוויות והיקף — כולם מתחברים.', finalLead: 'הכללים שגילית במקבילית:', formula: 'הגדרה: שני זוגות צלעות נגדיות מקבילות.\nתנאי מספיק: שני זוגות צלעות נגדיות שוות, או אלכסונים החוצים זה את זה.\nצלעות וזוויות נגדיות שוות; זוויות שכנות משלימות למאה ושמונים מעלות.\nהיקף: ' + m('P = 2(a + b)') + '.\nאין צורך בזווית ישרה או בכל הצלעות שוות. הרחבת שטחים למרובעים מיוחדים זמינה כרשות בבונוס.', cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻' }
  ];
  window.NoamGame.boot({
    slug: 'mishpachat-hamerubaim', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'הגדרה ותנאי מספיק', math: 'AB = CD, AD = BC' },
      { step: 4, name: 'זוויות המקבילית', math: '70° + 110° = 180°' },
      { step: 6, name: 'צלעות והיקף', math: 'P = 2(a + b)' },
      { step: 7, name: 'הוכחה באמצעות אלכסונים', math: 'OA = OC, OB = OD' }
    ],
    bonus: {
      label: 'רשות: מכונת שטחי המרובעים', closeLabel: 'סגור את המכונה', hint: 'הרחבה בלבד: קבל מעוין או דלתון עם אלכסונים חדשים וחשב את השטח.',
      setup: function (box, ctx) {
        var first = 6, second = 8, guess = 0;
        box.innerHTML = '<style>#finalEq{white-space:pre-line;font-family:Heebo,sans-serif;font-size:15px;line-height:1.6;padding:12px}#finalEq .math{font-family:Secular One,sans-serif}</style>'
          + '<div class="bTitle">מכונת שטחי המרובעים</div><div class="bSub" data-description></div>'
          + '<div class="bChip" data-diagonals dir="ltr"></div>'
          + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr"><button type="button" data-delta="-10" aria-label="הקטן את השטח בעשר">−10</button>'
          + '<button type="button" data-delta="-1" aria-label="הקטן את השטח באחת">−</button><bdi class="math var" dir="ltr" data-guess style="min-width:32px"></bdi>'
          + '<button type="button" data-delta="1" aria-label="הגדל את השטח באחת">+</button><button type="button" data-delta="10" aria-label="הגדל את השטח בעשר">+10</button></div></div>'
          + '<div class="bForms" data-solution hidden></div><div class="bOk" data-message role="status" hidden></div>'
          + '<button type="button" class="bDice" data-check style="min-width:44px">בדוק</button><button type="button" class="bDice" data-roll style="min-width:44px">מרובע חדש ↻</button>';
        function showGuess() {
          box.querySelector('[data-guess]').textContent = guess;
          box.querySelector('[data-solution]').hidden = true;
          box.querySelector('[data-message]').hidden = true;
        }
        function rollArea() {
          first = 2 * (1 + Math.floor(Math.random() * 6));
          second = 2 + Math.floor(Math.random() * 11);
          guess = 0;
          box.querySelector('[data-description]').textContent = (Math.random() < 0.5 ? 'מעוין' : 'דלתון') + ' עם האלכסונים האלה. מה השטח ביחידות שטח?';
          box.querySelector('[data-diagonals]').textContent = 'd₁ = ' + first + ', d₂ = ' + second;
          showGuess();
        }
        box.querySelectorAll('[data-delta]').forEach(function (buttonNode) {
          buttonNode.addEventListener('click', function () { guess = clamp(guess + Number(buttonNode.getAttribute('data-delta')), 0, 144); ctx.sfx('click'); showGuess(); });
        });
        box.querySelector('[data-check]').addEventListener('click', function () {
          var correct = guess === first * second / 2;
          var statusNode = box.querySelector('[data-message]');
          statusNode.hidden = false; statusNode.style.color = correct ? PAL.good : '#b91c1c';
          statusNode.textContent = correct ? 'נכון! לקחת חצי ממכפלת האלכסונים.' : 'נסה שוב: כופלים את האלכסונים ואז לוקחים חצי, ולא מחברים אותם.';
          if (correct) {
            var formsNode = box.querySelector('[data-solution]');
            formsNode.hidden = false;
            formsNode.innerHTML = '<div dir="ltr" style="display:flex;gap:10px;justify-content:center;align-items:center">'
              + '<div style="display:inline-flex;flex-direction:column"><bdi class="math" dir="ltr" style="border-bottom:2px solid ' + PAL.ink + '">' + first + ' · ' + second + '</bdi>'
              + '<bdi class="math" dir="ltr">2</bdi></div><bdi class="math" dir="ltr">= ' + (first * second / 2) + '</bdi></div>';
          }
          ctx.sfx(correct ? 'correct' : 'error');
        });
        box.querySelector('[data-roll]').addEventListener('click', function () { ctx.sfx('click'); rollArea(); });
        rollArea();
      }
    }
  });
}());
