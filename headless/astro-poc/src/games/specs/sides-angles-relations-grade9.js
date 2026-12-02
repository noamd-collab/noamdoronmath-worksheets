/** יחסי צלעות וזוויות — השוואות בתוך משולש ואי־שוויון המשולש. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 350, DEG = Math.PI / 180;
  var GOOD = '#166534', BAD = '#b91c1c', WARM = '#b45309';

  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
  function dec(value) { return String(Math.round(value * 100) / 100); }
  function attrs(node, values) {
    Object.keys(values).forEach(function (key) { node.setAttribute(key, String(values[key])); });
  }
  function label(id, x, y, value, size, colour) {
    return '<text id="' + id + '" x="' + x + '" y="' + y + '" direction="ltr" text-anchor="middle" font-family="Heebo,sans-serif" font-weight="700" font-size="' + (size || 17) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function handleMarkup(id, name, low, high, value) {
    return '<style>#' + id + ':focus-visible .sa-dot{stroke:#f59e0b;stroke-width:7}#' + id + ':focus-visible{outline:none}</style>'
      + '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + name + '" aria-valuemin="' + low + '" aria-valuemax="' + high + '" aria-valuenow="' + value + '" aria-valuetext="מוכן לשינוי" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="sa-dot" r="10" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function controlsMarkup(key, name, value, minusLabel, plusLabel, extra) {
    return '<style>.sa-controls{display:grid;gap:10px;text-align:center;padding:8px;min-width:0}.sa-controls button{min-width:44px;min-height:44px;white-space:normal}.sa-controls button:focus-visible,.sa-action:focus-visible{outline:3px solid #b45309;outline-offset:3px}.sa-stepper{display:flex;justify-content:center;align-items:center;gap:10px}.sa-readout{display:block;overflow-wrap:anywhere;font-size:15px}.sa-control-value{min-width:48px;font-weight:700}</style>'
      + '<div class="sa-controls" id="' + key + 'Controls"><b>' + name + '</b><div class="sa-stepper" dir="ltr">'
      + '<button type="button" id="' + key + 'Minus" aria-label="' + minusLabel + '">−</button>'
      + '<bdi class="sa-control-value" dir="ltr" id="' + key + 'Value" aria-live="polite">' + value + '</bdi>'
      + '<button type="button" id="' + key + 'Plus" aria-label="' + plusLabel + '">+</button></div>'
      + '<div class="sa-readout" id="' + key + 'Readout" role="status" aria-live="polite"></div>' + (extra || '') + '</div>';
  }
  function action(ctx, id, title, callback) {
    var node = ctx.button(title, callback, { id: id });
    node.classList.add('sa-action');
    node.style.minHeight = '44px'; node.style.minWidth = '44px';
    node.style.maxWidth = '100%'; node.style.whiteSpace = 'normal';
    node.setAttribute('aria-label', title);
    return node;
  }
  function wireSlider(node, low, high, increment, getValue, update, confirm) {
    node.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (delta) { event.preventDefault(); update(getValue() + delta * increment); }
      else if (event.key === 'Home') { event.preventDefault(); update(low); }
      else if (event.key === 'End') { event.preventDefault(); update(high); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); confirm(); }
    });
  }
  function triangleMarkup(prefix) {
    return '<polygon id="' + prefix + 'Triangle" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<path id="' + prefix + 'Arcs" fill="none" stroke="' + WARM + '" stroke-width="2.5"/>'
      + label(prefix + 'A', 0, 0, 'A') + label(prefix + 'B', 0, 0, 'B') + label(prefix + 'C', 0, 0, 'C')
      + label(prefix + 'AC', 0, 0, 'AC', 15) + label(prefix + 'BC', 0, 0, 'BC', 15)
      + label(prefix + 'AB', 0, 0, 'AB', 15);
  }
  function placeTriangle(ctx, prefix, A, B, C) {
    attrs(ctx.el(prefix + 'Triangle'), { points: A.x + ',' + A.y + ' ' + B.x + ',' + B.y + ' ' + C.x + ',' + C.y });
    [[prefix + 'A', A.x - 16, A.y + 20], [prefix + 'B', B.x + 16, B.y + 20],
      [prefix + 'C', C.x, C.y - 20], [prefix + 'AC', (A.x + C.x) * 0.5 - 20, (A.y + C.y) * 0.5],
      [prefix + 'BC', (B.x + C.x) * 0.5 + 22, (B.y + C.y) * 0.5],
      [prefix + 'AB', (A.x + B.x) * 0.5, A.y + 24]].forEach(function (row) {
      attrs(ctx.el(row[0]), { x: row[1], y: row[2] });
    });
  }
  function arc(x, y, radius, start, end) {
    return 'M' + (x + radius * Math.cos(start * DEG)) + ' ' + (y - radius * Math.sin(start * DEG))
      + ' A' + radius + ' ' + radius + ' 0 0 0 ' + (x + radius * Math.cos(end * DEG)) + ' ' + (y - radius * Math.sin(end * DEG));
  }

  // A fixed base of length 8 and height 5. Moving C reverses AC versus BC.
  function movingVertexScene(ctx) {
    var position = 2, complete = false;
    var A = { x: 65, y: 250 }, B = { x: 337, y: 250 };
    ctx.draw(triangleMarkup('mv')
      + '<line x1="133" y1="80" x2="269" y2="80" stroke="' + PAL.line + '" stroke-width="4" stroke-dasharray="5 5"/>'
      + label('mvTrack', 201, 316, 'x: 2 → 6', 16)
      + handleMarkup('vertexHandle', 'מיקום הקודקוד C על המסילה; חיצים משנים, Enter או רווח בודקים', 2, 6, position));
    var handle = ctx.el('vertexHandle');
    var box = ctx.extra(controlsMarkup('vertex', 'מיקום C על המסילה', position,
      'הזז את C צעד אחד שמאלה', 'הזז את C צעד אחד ימינה',
      '<div>גררו את C, השתמשו בכפתורי − ו־+, או בחרו את הידית עם Tab והזיזו בחיצים. Enter או רווח בודקים; אפשר גם ללחוץ על כפתור הבדיקה.</div>'));
    var readout = box.querySelector('#vertexReadout');
    function render() {
      var C = { x: A.x + position * 34, y: 80 };
      var ac = Math.sqrt(position * position + 25), bc = Math.sqrt((8 - position) * (8 - position) + 25);
      var angleA = Math.atan2(5, position) / DEG, angleB = Math.atan2(5, 8 - position) / DEG;
      placeTriangle(ctx, 'mv', A, B, C);
      attrs(ctx.el('mvArcs'), { d: arc(A.x, A.y, 25, 0, angleA) + ' ' + arc(B.x, B.y, 25, 180 - angleB, 180) });
      attrs(handle, { transform: 'translate(' + C.x + ' ' + C.y + ')', 'aria-valuenow': position,
        'aria-valuetext': 'מיקום ' + position + '; AC באורך ' + dec(ac) + ', BC באורך ' + dec(bc) });
      box.querySelector('#vertexValue').textContent = String(position);
      readout.innerHTML = m('AC ≈ ' + dec(ac) + ' · BC ≈ ' + dec(bc) + ' · AB = 8')
        + '<br>' + m('∠A ≈ ' + dec(angleA) + '° · ∠B ≈ ' + dec(angleB) + '°');
      ctx.caption(position < 4 ? m('AC < BC ⇒ ∠B < ∠A') : position > 4 ? m('AC > BC ⇒ ∠B > ∠A') : m('AC = BC ⇒ ∠B = ∠A'));
      if (!complete) ctx.note('הצלע AC נמצאת מול זווית B, והצלע BC מול זווית A. הערכים המעוגלים להמחשה; ההשוואה מחושבת מהמודל. העבירו את C למיקום 6 ובדקו את היפוך הסדר.');
    }
    function change(value) {
      if (complete) return;
      position = clamp(Math.round(value), 2, 6); render();
    }
    function check() {
      if (complete) return;
      if (position !== 6) {
        ctx.note('עדיין לא במיקום 6. במיקום 4 שתי הצלעות שוות; מימינו AC ארוכה יותר. המשיכו עד הקצה הימני ובדקו שוב.');
        return;
      }
      complete = true;
      ctx.note('הסדר התהפך: ' + m('AC = √61 > √29 = BC') + '. באותו משולש, מול AC נמצאת זווית B ומול BC זווית A; לכן ' + m('∠B > ∠A') + '.', 'good');
      ctx.sfx('correct'); ctx.solved();
    }
    box.querySelector('#vertexMinus').addEventListener('click', function () { change(position - 1); });
    box.querySelector('#vertexPlus').addEventListener('click', function () { change(position + 1); });
    wireSlider(handle, 2, 6, 1, function () { return position; }, change, check);
    ctx.drag(handle, { move: function (x) { change((x - A.x) / 34); }, end: check });
    action(ctx, 'vertexCheck', 'בדוק את היפוך סדר הצלעות והזוויות', check);
    ctx.register('vertexControls', box);
    render();
  }

  // A = 45 degrees; changing B changes the side opposite B, not an adjacent side.
  function angleToSideScene(ctx) {
    var beta = 35, picked = '', complete = false;
    var A = { x: 65, y: 250 }, B = { x: 321, y: 250 };
    ctx.draw(triangleMarkup('as') + label('asAngleA', 94, 219, '45°', 15)
      + label('asAngleB', 281, 220, '', 15) + label('asAngleC', 0, 0, '', 15)
      + '<line x1="69" y1="298" x2="329" y2="298" stroke="' + PAL.line + '" stroke-width="5"/>'
      + label('asLow', 69, 326, '35°', 14) + label('asHigh', 329, 326, '75°', 14)
      + handleMarkup('angleOrderHandle', 'זווית B; חיצים משנים בעשר מעלות, Enter או רווח בודקים', 35, 75, beta));
    var handle = ctx.el('angleOrderHandle');
    var box = ctx.extra(controlsMarkup('angleOrder', 'משנים את זווית B; זווית A נשארת 45°', beta + '°',
      'הקטן את זווית B בעשר מעלות', 'הגדל את זווית B בעשר מעלות',
      '<div>גררו את הידית שעל הסקאלה, השתמשו בכפתורים או בחיצים אחרי Tab. קבעו B ל־75°, בחרו צלע ובדקו עם Enter, רווח או כפתור הבדיקה.</div>'
      + '<div class="sa-stepper" role="group" aria-label="בחירת הצלע הארוכה ביותר">'
      + '<button type="button" id="sideAB" aria-label="בחר AB כצלע הארוכה ביותר" aria-pressed="false">AB</button>'
      + '<button type="button" id="sideAC" aria-label="בחר AC כצלע הארוכה ביותר" aria-pressed="false">AC</button>'
      + '<button type="button" id="sideBC" aria-label="בחר BC כצלע הארוכה ביותר" aria-pressed="false">BC</button></div>'
      + '<div id="sideSelection" role="status" aria-live="polite">טרם נבחרה צלע.</div>'));
    function render() {
      var gamma = 135 - beta;
      var ac = 8 * Math.sin(beta * DEG) / Math.sin(gamma * DEG);
      var bc = 8 * Math.sin(45 * DEG) / Math.sin(gamma * DEG);
      var C = { x: A.x + ac * Math.cos(45 * DEG) * 32, y: A.y - ac * Math.sin(45 * DEG) * 32 };
      placeTriangle(ctx, 'as', A, B, C);
      attrs(ctx.el('asArcs'), { d: arc(A.x, A.y, 23, 0, 45) + ' ' + arc(B.x, B.y, 23, 180 - beta, 180) });
      ctx.el('asAngleB').textContent = beta + '°';
      attrs(ctx.el('asAngleC'), { x: C.x, y: C.y + 28 });
      ctx.el('asAngleC').textContent = gamma + '°';
      attrs(handle, { transform: 'translate(' + (69 + (beta - 35) * 6.5) + ' 298)',
        'aria-valuenow': beta, 'aria-valuetext': 'זווית B ' + beta + ' מעלות; זווית C ' + gamma + ' מעלות' });
      box.querySelector('#angleOrderValue').textContent = beta + '°';
      box.querySelector('#angleOrderReadout').innerHTML = m('45° + ' + beta + '° + ' + gamma + '° = 180°')
        + '<br>' + m('AB = 8 · AC ≈ ' + dec(ac) + ' · BC ≈ ' + dec(bc));
      ctx.caption('באחד ובאותו משולש, הצלע שמול הזווית הגדולה ביותר היא הארוכה ביותר.');
      if (!complete) ctx.note('אין כאן שני משולשים להשוואת דמיון. קבעו את B ל־75°: איזו צלע נמצאת מול הזווית הגדולה ביותר?');
    }
    function change(value) {
      if (complete) return;
      beta = clamp(35 + Math.round((value - 35) / 10) * 10, 35, 75); render();
    }
    function check() {
      if (complete) return;
      if (beta !== 75) { ctx.note('קבעו תחילה את זווית B ל־75°. זווית C תשלים את סכום הזוויות ל־180°.'); return; }
      if (!picked) { ctx.note('המיקום נכון. בחרו כעת AB, AC או BC, ואז בדקו שוב.'); return; }
      if (picked !== 'AC') {
        ctx.sfx('error');
        ctx.note(picked === 'AB' ? 'AB נמצאת מול C, שגודלה 60°. B היא 75°, ולכן הצלע שמולה ארוכה יותר.'
          : 'BC נמצאת מול A, שגודלה 45° — הזווית הקטנה ביותר כאן. חפשו את הצלע שמול B.');
        return;
      }
      complete = true;
      ctx.note('נכון: ' + m('∠B = 75° > ∠C = 60° > ∠A = 45°') + ', ולכן ' + m('AC > AB > BC') + '. מסיקים סדר אורכים, לא יחס אורכים מספרי ולא דמיון.', 'good');
      ctx.sfx('correct'); ctx.solved();
    }
    ['AB', 'AC', 'BC'].forEach(function (side) {
      box.querySelector('#side' + side).addEventListener('click', function () {
        if (complete) return;
        picked = side;
        ['AB', 'AC', 'BC'].forEach(function (name) { box.querySelector('#side' + name).setAttribute('aria-pressed', String(name === picked)); });
        box.querySelector('#sideSelection').innerHTML = 'נבחרה הצלע ' + m(picked) + '. לחצו על בדיקה.';
      });
    });
    box.querySelector('#angleOrderMinus').addEventListener('click', function () { change(beta - 10); });
    box.querySelector('#angleOrderPlus').addEventListener('click', function () { change(beta + 10); });
    wireSlider(handle, 35, 75, 10, function () { return beta; }, change, check);
    ctx.drag(handle, { move: function (x) { change(35 + (x - 69) / 6.5); }, end: check });
    action(ctx, 'angleOrderCheck', 'בדוק איזו צלע היא הארוכה ביותר', check);
    ctx.register('angleOrderControls', box);
    render();
  }

  // SSS construction, including the two degenerate boundary cases 2 and 10.
  function inequalityScene(ctx) {
    var length = 10, sawUpper = false, sawLower = false, complete = false;
    var origin = { x: 80, y: 216 }, scale = 22;
    ctx.draw(triangleMarkup('ti')
      + label('tiStatus', 201, 38, '', 16)
      + '<line id="tiBase" y1="216" y2="216" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<line x1="69" y1="292" x2="329" y2="292" stroke="' + PAL.line + '" stroke-width="4"/>'
      + '<line x1="95" y1="292" x2="303" y2="292" stroke="' + GOOD + '" stroke-width="7"/>'
      + '<circle cx="95" cy="292" r="7" fill="#fff" stroke="' + GOOD + '" stroke-width="3"/>'
      + '<circle cx="303" cy="292" r="7" fill="#fff" stroke="' + GOOD + '" stroke-width="3"/>'
      + label('tiMin', 95, 325, '2', 16) + label('tiMax', 303, 325, '10', 16)
      + handleMarkup('inequalityHandle', 'אורך AB; חיצים משנים ביחידה, Enter או רווח בודקים', 1, 11, length));
    var handle = ctx.el('inequalityHandle');
    var box = ctx.extra(controlsMarkup('inequality', 'צלעות קבועות: AC = 6, BC = 4; משנים את AB', length,
      'הקטן את AB ביחידה אחת', 'הגדל את AB ביחידה אחת',
      '<div>בדקו תחילה 10, אחר כך 2 ולבסוף 9. גררו את הידית, השתמשו בכפתורים או בחיצים אחרי Tab. Enter או רווח בודקים, וכך גם כפתור הבדיקה.</div>'
      + '<div id="boundaryVisits" role="status" aria-live="polite"></div>'));
    function progress() {
      box.querySelector('#boundaryVisits').textContent = 'בדיקת הגבול 10: ' + (sawUpper ? 'הושלמה' : 'טרם הושלמה')
        + '; בדיקת הגבול 2: ' + (sawLower ? 'הושלמה' : 'טרם הושלמה') + '.';
    }
    function render() {
      var B = { x: origin.x + length * scale, y: origin.y };
      var valid = length > 2 && length < 10;
      var degenerate = length === 2 || length === 10;
      attrs(ctx.el('tiBase'), { x1: origin.x, x2: B.x, stroke: valid ? PAL.ink : BAD });
      attrs(ctx.el('tiTriangle'), { visibility: valid || degenerate ? 'visible' : 'hidden', fill: valid ? PAL.soft : 'none', stroke: valid ? PAL.ink : BAD });
      ['tiC', 'tiAC', 'tiBC'].forEach(function (id) { attrs(ctx.el(id), { visibility: valid || degenerate ? 'visible' : 'hidden' }); });
      if (valid || degenerate) {
        var projected = (36 + length * length - 16) / (2 * length);
        var height = Math.sqrt(Math.max(0, 36 - projected * projected));
        var C = { x: origin.x + projected * scale, y: origin.y - height * scale };
        placeTriangle(ctx, 'ti', origin, B, C);
        ctx.el('tiAC').textContent = 'AC = 6'; ctx.el('tiBC').textContent = 'BC = 4';
        if (degenerate) {
          attrs(ctx.el('tiAC'), { y: 180 });
          attrs(ctx.el('tiBC'), { y: 265 });
        }
      } else {
        attrs(ctx.el('tiA'), { x: origin.x - 16, y: origin.y + 20 });
        attrs(ctx.el('tiB'), { x: B.x + 16, y: B.y + 20 });
        attrs(ctx.el('tiAB'), { x: (origin.x + B.x) * 0.5, y: origin.y + 24 });
      }
      ctx.el('tiAB').textContent = 'AB = ' + length;
      ctx.el('tiStatus').textContent = valid ? 'משולש אפשרי — שטח חיובי' : degenerate ? 'שלוש נקודות על ישר — לא משולש' : 'לא ניתן לסגור משולש';
      attrs(ctx.el('tiStatus'), { direction: 'rtl', fill: valid ? GOOD : BAD });
      attrs(handle, { transform: 'translate(' + (69 + (length - 1) * 26) + ' 292)', 'aria-valuenow': length,
        'aria-valuetext': 'אורך AB ' + length + '; ' + (valid ? 'משולש אפשרי' : degenerate ? 'מקרה גבול, לא משולש' : 'משולש לא אפשרי') });
      box.querySelector('#inequalityValue').textContent = String(length);
      box.querySelector('#inequalityReadout').innerHTML = m('4 + 6 ' + (10 > length ? '>' : 10 === length ? '=' : '<') + ' ' + length)
        + '<br>' + m('4 + ' + length + ' ' + (4 + length > 6 ? '>' : 4 + length === 6 ? '=' : '<') + ' 6')
        + '<br>' + m('6 + ' + length + ' > 4');
      ctx.caption('למשולש לא־מנוון נדרש ' + m('2 < AB < 10') + '. הקצוות הפתוחים אינם נכללים.');
      if (!complete) ctx.note('אם סכום שתי צלעות שווה לצלע השלישית, אין שטח חיובי ולא מתקבל משולש לא־מנוון. לחצו בדיקה בשני הגבולות, ואחר כך ב־9.');
      progress();
    }
    function change(value) {
      if (complete) return;
      length = clamp(Math.round(value), 1, 11); render();
    }
    function check() {
      if (complete) return;
      if (length === 10) {
        sawUpper = true; progress();
        ctx.note('בגבול העליון ' + m('4 + 6 = 10') + '. הצלע הארוכה שווה לסכום השתיים האחרות: השרטוט קורס לישר. צריך קטן מ־10, לא קטן או שווה.');
      } else if (length === 2) {
        sawLower = true; progress();
        ctx.note('בגבול התחתון ' + m('4 + 2 = 6') + '. שוב מתקבל ישר ולא משולש. לכן צריך גדול מ־2; רק חיוביות של AB אינה מספיקה.');
      } else if (length === 9 && sawUpper && sawLower) {
        complete = true;
        ctx.note('נכון: ' + m('4 + 6 > 9') + ', ' + m('4 + 9 > 6') + ', ' + m('6 + 9 > 4') + '. שלוש הצלעות חיוביות וכל שלושת האי־שוויונות חדים. מתקבל משולש לא־מנוון.', 'good');
        ctx.sfx('correct'); ctx.solved();
      } else if (!sawUpper || !sawLower) {
        ctx.note('לפני הפתרון הסופי, בדקו גם את 10 וגם את 2. שני גבולות שוויון שונים מראים מדוע שני הקצוות פתוחים.');
      } else {
        ctx.note(length <= 2 || length >= 10 ? 'אורך זה אינו מקיים את שני הגבולות החדים. נסו 9.' : 'האורך אפשרי, אבל במשימה זו ביקשנו את 9 לאחר בדיקת הגבולות.');
      }
    }
    box.querySelector('#inequalityMinus').addEventListener('click', function () { change(length - 1); });
    box.querySelector('#inequalityPlus').addEventListener('click', function () { change(length + 1); });
    wireSlider(handle, 1, 11, 1, function () { return length; }, change, check);
    ctx.drag(handle, { move: function (x) { change(1 + (x - 69) / 26); }, end: check });
    action(ctx, 'inequalityCheck', 'בדוק את האורך ושמור את בדיקת הגבול', check);
    ctx.register('inequalityControls', box);
    render();
  }

  var steps = [
    {
      mode: 'intro', tA: 'יחסי צלעות וזוויות עם אליהו',
      sub: 'משווים בתוך משולש: מה נמצא מול מה, ומתי אורכים יכולים בכלל ליצור משולש?',
      tip: 'שלום, אני אליהו. מול הצלע הארוכה יותר נמצאת הזווית הגדולה יותר, ולהפך. אבל קודם צריך לוודא שהמשולש אפשרי.',
      eq: m('AB > AC ⇔ ∠C > ∠B'),
      note: 'הקשר הוא באותו משולש לא־מנוון. הוא נותן סדר, לא יחס מספרי בין צלע לזווית ולא הוכחת דמיון. נבדוק גם שסכום כל שתי צלעות גדול מהשלישית.',
      cue: 'נתחיל במודל שאפשר לשנות', btn: 'מתחילים ←'
    },
    {
      mode: 'scene', tA: 'קודקוד זז — סדר מתהפך',
      sub: 'העבירו את C ממיקום 2 למיקום 6 בגרירה, בכפתורים או בחיצים, ובדקו עם Enter, רווח או כפתור הבדיקה.',
      tip: 'AC מול B ו־BC מול A. כש־C זז ימינה, איזו משתי הצלעות מתארכת ואיזו זווית נעשית גדולה יותר?',
      aspect: [W, H], alt: 'משולש ABC בעל בסיס AB באורך 8 וגובה קבוע 5. C נע אופקית; אורכי AC ו־BC וזוויות A ו־B מתעדכנים. ידית במיקום 2 עד 6.',
      cue: 'קבעו את C במיקום 6 ואמתו את היפוך ההשוואה', cueDone: 'AC ארוכה יותר ולכן B גדולה יותר. אפשר להמשיך.', btn: 'המשך ←',
      nudge: { target: 'vertexControls', text: 'הזיזו את C ימינה בכפתור + או בחיצים עד 6, ואז לחצו בדיקה.' }, setup: movingVertexScene
    },
    {
      mode: 'quiz', tA: 'מסדרים זוויות מנתוני צלעות',
      sub: 'במשולש לא־מנוון ' + m('ABC') + ' נתון ' + m('AB = 11, AC = 8, BC = 6') + '. מה סדר הזוויות מהגדולה לקטנה?',
      tip: 'לא מודדים את השרטוט. מצמידים לכל צלע את הזווית שמולה: AB מול C, AC מול B, BC מול A.',
      btn: 'המשך ←', win: 'נכון. סדר הצלעות קובע את סדר הזוויות שמולן באותו משולש.',
      wrongSay: 'זהו סדר של צלעות מול זוויות, לא סדר של שמות הקודקודים. מצאו תחילה מה מול הצלע 11.',
      opts: [
        { t: m('∠A > ∠B > ∠C'), f: 'הפכת את הסדר. מול A נמצאת BC באורך 6, הקצרה ביותר, ומול C נמצאת AB באורך 11, הארוכה ביותר.' },
        { t: m('∠B > ∠C > ∠A'), f: 'B מול AC באורך 8, אך C מול AB באורך 11. לכן C גדולה מ־B ולא להפך.' },
        { t: m('∠C > ∠B > ∠A'), c: true, f: 'נכון: ' + m('AB = 11 > AC = 8 > BC = 6') + ', ולכן הזוויות שמולן הן ' + m('∠C > ∠B > ∠A') + '. גם ' + m('6 + 8 > 11') + ', כך שהאורכים אפשריים.' },
        { t: m('∠A = ∠B = ∠C'), f: 'שלוש זוויות שוות היו מחייבות שלוש צלעות שוות. כאן כל שלושת האורכים שונים.' }
      ],
      hints: ['הצלע AB אינה נוגעת בקודקוד C, ולכן היא נמצאת מול הזווית C.', 'סדר האורכים הוא ' + m('11 > 8 > 6') + '. העבירו את אותו סדר לזוויות שמול הצלעות.']
    },
    {
      mode: 'scene', tA: 'זווית גדלה — איזו צלע מובילה?',
      sub: 'קבעו את B ל־75° בגרירה, בכפתורים או בחיצים. בחרו צלע ובדקו ב־Enter, ברווח או בכפתור.',
      tip: 'A נשארת 45°. בהתחלה C היא הגדולה ביותר; הגדילו את B ובדקו אם גם הצלע הארוכה ביותר משתנה.',
      aspect: [W, H], alt: 'משולש ABC עם זווית A של 45 מעלות ו־AB באורך 8. סקאלה נגישה משנה B מ־35 עד 75 מעלות; C והצלעות משתנים בהתאם. בחירת צלע נעשית בשלושה כפתורים.',
      cue: 'קבעו B = 75° ובחרו את הצלע הארוכה ביותר', cueDone: 'B הגדולה ביותר; AC שמולה הארוכה ביותר.', btn: 'המשך ←',
      nudge: { target: 'angleOrderControls', text: 'הגדילו את B עד 75°. איזו צלע לא נוגעת בקודקוד B? בחרו אותה ובדקו.' }, setup: angleToSideScene
    },
    {
      mode: 'quiz', tA: 'מהזוויות אל הצלעות',
      sub: 'במשולש ' + m('ABC') + ' נתון ' + m('∠A = 40°, ∠B = 65°, ∠C = 75°') + '. איזו מסקנה בהכרח נכונה?',
      tip: 'סכום הזוויות 180°. סדר הזוויות קובע סדר של צלעות, אבל אינו הופך את יחס המעלות ליחס אורכים.',
      btn: 'המשך ←', win: 'נכון. מול C נמצאת AB, מול B נמצאת AC ומול A נמצאת BC.',
      wrongSay: 'המשפט נותן סדר באותו משולש. הוא לא נותן יחס אורכים השווה ליחס המעלות.',
      opts: [
        { t: m('BC > AC > AB'), f: 'זה הסדר ההפוך: BC מול 40°, הזווית הקטנה ביותר, ו־AB מול 75°, הגדולה ביותר.' },
        { t: m('AB > AC > BC'), c: true, f: m('75° > 65° > 40°') + ', ולכן הצלעות שמול הזוויות הן ' + m('AB > AC > BC') + '. שלוש הזוויות חיוביות וסכומן 180°.' },
        { t: m('AB : BC = 75 : 40'), f: 'יחס אורכי הצלעות אינו שווה ליחס מספרי המעלות. מן המשפט הנלמד נובע רק AB גדול מ־BC.' },
        { t: m('AB = AC'), f: 'צלעות שוות היו נמצאות מול זוויות שוות. כאן AB מול 75° ו־AC מול 65°, שאינן שוות.' }
      ],
      hints: ['מצאו את הצלע שמול 75°; היא אינה נוגעת בקודקוד C.', 'מול C, B, A נמצאות בהתאמה AB, AC, BC. שמרו את סדר הזוויות, בלי להמציא יחס מספרי.']
    },
    {
      mode: 'scene', tA: 'גבולות המשולש — השוויון אינו מספיק',
      sub: 'AC = 6 ו־BC = 4. בדקו את AB = 10, את AB = 2 ולבסוף את AB = 9 בגרירה, בכפתורים או בחיצים ו־Enter או רווח.',
      tip: 'סכום שתי צלעות חייב להיות גדול ממש מהשלישית. גם קצה עליון וגם קצה תחתון עלולים לקרוס לישר.',
      aspect: [W, H], alt: 'מודל בניית משולש מצלעות 6, 4 וצלע AB משתנה. ב־2 וב־10 הקודקודים קולינריים; בין הגבולות מופיע משולש בעל שטח חיובי. סקאלה עם קצוות פתוחים ושלוש בדיקות סכומים.',
      cue: 'שמרו בדיקה בשני הגבולות, ואז בחרו 9', cueDone: 'שני הגבולות הוצאו; 9 מקיים את כל התנאים.', btn: 'המשך ←',
      nudge: { target: 'inequalityControls', text: 'לחצו בדיקה ב־10 וב־2; עברו ל־9 ובדקו שוב. אפשר להשתמש רק בכפתורים או במקלדת.' }, setup: inequalityScene
    },
    {
      mode: 'quiz', tA: 'איזה תחום מאפשר משולש?',
      sub: 'שתי צלעות חיוביות הן ' + m('4') + ' ו־' + m('6') + '. אורך הצלע השלישית הוא ' + m('x') + '. מהו התחום המדויק למשולש לא־מנוון?',
      tip: 'בדקו גם שסכום 4 ו־6 גדול מ־x וגם שסכום 4 ו־x גדול מ־6. בשני הקצוות נדרש אי־שוויון חד.',
      btn: 'המשך ←', win: 'נכון. הצלע השלישית גדולה מהפרש שתי הצלעות וקטנה מסכומן.',
      wrongSay: 'הקצוות 2 ו־10 מייצרים שוויון. זהו קטע ישר, לא משולש בעל שטח חיובי.',
      opts: [
        { t: m('2 ≤ x ≤ 10'), f: 'כללת את שני מקרי השוויון. ב־2 מתקיים 4 ועוד 2 שווה 6; ב־10 מתקיים 4 ועוד 6 שווה 10. שניהם מנוונים.' },
        { t: m('0 < x < 10'), f: 'חסר הגבול התחתון: למשל x שווה 1 חיובי, אך 4 ועוד 1 קטן מ־6, ולכן אינו מאפשר משולש.' },
        { t: m('2 < x < 10'), c: true, f: 'מן ' + m('4 + 6 > x') + ' נקבל ' + m('x < 10') + ', ומן ' + m('4 + x > 6') + ' נקבל ' + m('x > 2') + '. גם ' + m('6 + x > 4') + ' מתקיים בתחום הזה.' },
        { t: m('4 < x < 6'), f: 'אורכים בתחום זה אפשריים, אך זה אינו כל התחום. גם x שווה 3 וגם x שווה 9 מקיימים את שלושת האי־שוויונות.' }
      ],
      hints: ['הגבול העליון הוא סכום הצלעות 4 ו־6, אך אין לכלול שוויון.', 'הגבול התחתון מתקבל מ־' + m('4 + x > 6') + ': ' + m('x > 2') + '.']
    },
    {
      mode: 'quiz', tA: 'טענה אפשרית אינה הוכחת דמיון',
      sub: 'במשולש לא־מנוון ' + m('ABC') + ' נתון ' + m('AB > AC > BC') + '. במשולש לא־מנוון ' + m('DEF') + ' נתון ' + m('DE > DF > EF') + '. האם סדרי הצלעות האלה לבדם מוכיחים דמיון?',
      tip: 'הסדר קובע מי גדולה ממי בכל משולש בנפרד. דמיון דורש מידע נוסף, כגון שוויון זוויות מתאימות.',
      btn: 'לסיכום ←', win: 'בדיוק. אפשר להסיק סדרי זוויות, אך לא שוויון זוויות או יחס דמיון משותף.',
      wrongSay: 'אי־שוויון אינו שוויון. שני משולשים יכולים לשמור על אותו סדר צלעות בלי להיות דומים.',
      opts: [
        { t: 'כן, שלוש צלעות מדורגות באותו סדר ולכן המשולשים דומים', f: 'שלוש השוואות של גדול וקטן אינן שלושה יחסי אורכים שווים. לדוגמה, צלעות 3, 4, 5 לעומת 4, 5, 8 נותנות אותו סדר אך אינן פרופורציונליות.' },
        { t: 'לא בהכרח; נובע רק סדר הזוויות בכל משולש', c: true, f: 'נכון: ' + m('∠C > ∠B > ∠A') + ' וגם ' + m('∠F > ∠E > ∠D') + '. אין נתון שזוויות מתאימות שוות או שהצלעות פרופורציונליות.' },
        { t: 'כן, הזוויות הגדולות בשני המשולשים בהכרח שוות', f: 'הגדולה ביותר במשולש אחד לא בהכרח שווה לגדולה ביותר במשולש אחר. דירוג פנימי אינו קובע מספר מעלות משותף.' },
        { t: 'לא; סדרי הצלעות האלה לא יכולים להתקיים במשולשים', f: 'הם אפשריים: AB באורך 5, AC באורך 4 ו־BC באורך 3 מקיימים אי־שוויון המשולש; כך גם DE באורך 8, DF באורך 5 ו־EF באורך 4.' }
      ],
      hints: ['המשפט על צלע וזווית מופעל בכל משולש בנפרד. האם גדול מ־משמעותו שווה ל־?', 'דוגמה נגדית: ' + m('3, 4, 5') + ' ו־' + m('4, 5, 8') + ' אפשריים ובאותו סדר, אך אין להם יחס אורכים משותף.']
    },
    {
      mode: 'finish', tA: 'סיימתם להשוות ולבדוק אפשרות',
      sub: 'צלע מול זווית, המשפט ההפוך, שני גבולות חדים והבחנה בין סדר לבין דמיון.',
      tip: 'כל הכבוד. השתמשתם בנתונים ובתנאים, ולא במראה השרטוט. סדר הוא מידע חשוב, אבל אינו יחס מספרי.',
      cue: 'אפשר לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'באותו משולש לא־מנוון, ובאורכי צלעות חיוביים:',
      formula: m('AB > AC ⇔ ∠C > ∠B') + ' · לאפשרות משולש: ' + m('a + b > c, a + c > b, b + c > a') + ' · סדר בלבד אינו מוכיח דמיון.'
    }
  ];

  window.NoamGame.boot({
    slug: 'sides-angles-relations-grade9',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'סידור זוויות לפי הצלעות שמולן', math: 'AB > AC > BC ⇒ ∠C > ∠B > ∠A' },
      { step: 4, name: 'סידור צלעות לפי זוויות והימנעות מיחס שגוי', math: '∠C > ∠B > ∠A ⇒ AB > AC > BC' },
      { step: 6, name: 'אי־שוויון המשולש עם שני גבולות חדים', math: '2 < x < 10' },
      { step: 7, name: 'הבחנה בין סדר פנימי להוכחת דמיון', math: '3 < 4 < 5; 4 < 5 < 8' }
    ]
  });
}());
