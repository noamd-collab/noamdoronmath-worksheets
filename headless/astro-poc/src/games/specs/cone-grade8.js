/** חרוט עם אליהו: גובה מאונך, שליש מהגליל, ונפח החרוט. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var BAD = '#b91c1c';
  var MINUS = '\u2212';
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function bdi(text) { return '<bdi class="math" dir="ltr">' + text + '</bdi>'; }
  function attrs(el, values) { Object.keys(values).forEach(function (key) { el.setAttribute(key, values[key]); }); }
  function txt(id, x, y, text, size, anchor, fill) {
    return '<text id="' + id + '" x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 15) + '" fill="' + (fill || PAL.ink) + '">' + text + '</text>';
  }
  /** Draw a focus ring inside a slider group; shown only while it has focus. */
  function ringOn(node) {
    var ring = node.querySelector('.ring');
    node.addEventListener('focus', function () { ring.setAttribute('visibility', 'visible'); });
    node.addEventListener('blur', function () { ring.setAttribute('visibility', 'hidden'); });
  }
  function handleMarkup(id, label, lo, hi, value) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + lo + '" aria-valuemax="' + hi + '" aria-valuenow="' + value + '" style="cursor:grab;outline:none">'
      + '<circle r="30" fill="transparent"/><circle class="ring" r="24" fill="none" stroke="' + PAL.warm + '" stroke-width="4" visibility="hidden"/>'
      + '<circle r="9" fill="#fff" stroke="' + PAL.main + '" stroke-width="4"/></g>';
  }
  function wireKeys(el, get, set, lo, hi, plus, minus, press) {
    el.addEventListener('keydown', function (event) {
      var k = event.key;
      if (k === 'Home') { event.preventDefault(); set(lo); return; }
      if (k === 'End') { event.preventDefault(); set(hi); return; }
      if (press && (k === 'Enter' || k === ' ' || k === 'Spacebar')) { event.preventDefault(); press(); return; }
      var change = plus.indexOf(k) >= 0 ? 1 : minus.indexOf(k) >= 0 ? -1 : 0;
      if (!change) return;
      event.preventDefault(); set(get() + change);
    });
  }
  function reasonButton(text, id) {
    return '<button type="button" id="' + id + '" aria-pressed="false" style="min-width:44px;min-height:48px;padding:8px 12px;text-align:start">' + text + '</button>';
  }
  var CONE_ALT = 'חתך מרכזי של חרוט: קודקוד S, מרכז הבסיס O, רדיוס 3, קו משופע 5 וקטע מאונך SO באורך 4';
  /** A still drawing of the cone's central section, for the quiz questions. */
  function coneFigure(ctx) {
    ctx.draw('<path d="M201 28 L81 188 L321 188 Z" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="3"/>'
      + '<line x1="201" y1="28" x2="201" y2="188" stroke="' + PAL.dark + '" stroke-width="3" stroke-dasharray="7 5"/>'
      + '<path d="M201 176 H213 V188" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + '<line x1="201" y1="188" x2="321" y2="188" stroke="' + PAL.good + '" stroke-width="4"/>'
      + txt('fS', 201, 20, 'S') + txt('fO', 188, 206, 'O') + txt('fh', 182, 112, 'SO = 4', 15, 'end')
      + txt('fr', 262, 208, 'r = 3') + txt('fl', 280, 100, 'ℓ = 5', 15, 'start')
      + '<text x="201" y="238" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-size="13" fill="' + PAL.ink + '">חתך מרכזי, לא בסיס החרוט</text>');
  }
  /* ---------- scene 1: which segment is the height ---------- */
  function heightScene(ctx) {
    var dist = 3, confirmed = false;
    ctx.draw('<path d="M201 28 L81 188 L321 188 Z" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="3"/>'
      + '<line x1="81" y1="188" x2="321" y2="188" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + '<line id="seg" stroke="' + PAL.warm + '" stroke-width="5"/>'
      + '<path id="rightAngle" d="M201 176 H213 V188" fill="none" stroke="' + PAL.ink + '" stroke-width="2" visibility="hidden"/>'
      + txt('lS', 201, 20, 'S') + txt('lO', 186, 208, 'O', 15, 'end') + txt('lD', 0, 214, 'D') + txt('lSeg', 0, 0, '', 15, 'start')
      + handleMarkup('dHandle', 'הנקודה D על רדיוס הבסיס: חצים קרוב ורחוק, Home למרכז, Enter לאישור', 0, 3, 3)
      + '<text x="201" y="244" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-size="13" fill="' + PAL.ink + '">חתך מרכזי, לא בסיס החרוט</text>');
    var node = ctx.el('dHandle');
    ringOn(node);
    function paint() {
      var x = 201 + 40 * dist;
      attrs(ctx.el('seg'), { x1: 201, y1: 28, x2: x, y2: 188 });
      node.setAttribute('transform', 'translate(' + x + ' 188)');
      attrs(node, { 'aria-valuenow': dist, 'aria-valuetext': 'D במרחק ' + dist + ' ס״מ מהמרכז' + (dist === 0 ? ', זה המרכז O' : '') });
      ctx.el('rightAngle').setAttribute('visibility', dist === 0 ? 'visible' : 'hidden');
      attrs(ctx.el('lD'), { x: x + (dist === 0 ? 14 : 0), y: 214 });
      var mid = (201 + x) / 2;
      attrs(ctx.el('lSeg'), { x: dist === 0 ? 192 : mid + 8, y: 112 });
      ctx.el('lSeg').setAttribute('text-anchor', dist === 0 ? 'end' : 'start');
      ctx.el('lSeg').textContent = dist === 3 ? 'ℓ = 5' : dist === 0 ? 'h = 4' : 'SD';
      ctx.caption(dist === 0 ? m('D = O') + ': הקטע SD מאונך למישור הבסיס' : m('OD = ' + dist) + ' ס״מ');
    }
    function setDist(value) {
      dist = clamp(Math.round(value), 0, 3); confirmed = false; paint();
      ctx.note(dist === 0 ? 'D במרכז O. עכשיו אשר שזה הגובה.' : 'D לא במרכז. הקטע SD משופע ואינו הגובה. קרב את D אל O.');
    }
    function confirm() {
      if (dist !== 0) { ctx.note('בחרת קטע משופע. ' + m('h') + ' הוא המרחק המאונך מהקודקוד למישור הבסיס. הזז את D למרכז המסומן O.', 'bad'); return; }
      confirmed = true;
      ctx.note(m('h = 4') + ' ס״מ. הקו המשופע ' + m('5') + ' ס״מ אינו ' + m('h') + '. הגובה מאונך למישור הבסיס.', 'good');
      ctx.solved();
    }
    ctx.drag(node, { start: function () {}, move: function (x) { var next = clamp(Math.round((x - 201) / 40), 0, 3); if (next !== dist) setDist(next); } });
    wireKeys(node, function () { return dist; }, setDist, 0, 3, ['ArrowRight', 'ArrowUp'], ['ArrowLeft', 'ArrowDown'], confirm);
    ctx.button('קרב למרכז', function () { setDist(dist - 1); }, { id: 'near', ghost: true });
    ctx.button('הרחק מהמרכז', function () { setDist(dist + 1); }, { id: 'far', ghost: true });
    ctx.button('אשר את הגובה', confirm, { id: 'confirmH', target: 'confirmH' });
    ctx.register('dHandle', node);
    paint();
    ctx.note('D מתחיל על שפת הבסיס. גרור אותו, או השתמש בכפתורים ובחיצים, ומצא איפה הקטע מאונך.');
  }
  /* ---------- scene 2: three portions ---------- */
  function portionsScene(ctx) {
    var n = 0, reason = -1;
    ctx.draw('<path d="M100 50 L40 170 L160 170 Z" fill="' + PAL.warmSoft + '" stroke="' + PAL.warm + '" stroke-width="3"/>'
      + '<ellipse cx="100" cy="170" rx="60" ry="9" fill="' + PAL.warmSoft + '" stroke="' + PAL.warm + '" stroke-width="2"/>'
      + '<g id="cyl" tabindex="0" role="slider" aria-label="מנות חרוט בגליל: חצים מוסיפים או מורידים מנה" aria-valuemin="0" aria-valuemax="3" aria-valuenow="0" style="outline:none">'
      + '<rect x="250" y="50" width="120" height="120" fill="#fff" stroke="' + PAL.main + '" stroke-width="3"/>'
      + '<rect id="liquid" x="252" y="170" width="116" height="0" fill="' + PAL.warm + '" opacity="0.75"/>'
      + '<line x1="250" y1="90" x2="370" y2="90" stroke="' + PAL.line + '" stroke-dasharray="4 4"/><line x1="250" y1="130" x2="370" y2="130" stroke="' + PAL.line + '" stroke-dasharray="4 4"/>'
      + '<rect class="ring" x="244" y="44" width="132" height="132" fill="none" stroke="' + PAL.warm + '" stroke-width="4" visibility="hidden"/></g>'
      + txt('pC', 100, 196, 'חרוט: מנה אחת', 14) + txt('pY', 310, 196, 'גליל', 14)
      + txt('pR', 100, 220, 'r = 3, h = 4', 14) + txt('pR2', 310, 220, 'r = 3, h = 4', 14)
      + txt('pV', 310, 244, '', 18, 'middle', PAL.dark)
      + '<text x="200" y="26" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-size="13" fill="' + PAL.ink + '">אותו בסיס ואותו גובה</text>');
    var cyl = ctx.el('cyl'); ringOn(cyl);
    var box = ctx.extra('<div id="portionTable" style="font-size:14px;text-align:center"></div>'
      + '<div id="reasonBox" hidden style="margin-top:8px"><div style="font-weight:700;margin-bottom:6px">למה בדיוק שלוש מנות?</div>'
      + '<div style="display:flex;flex-direction:column;gap:8px">'
      + reasonButton('אותו בסיס ואותו גובה: נפח החרוט הוא שליש מנפח הגליל', 'reasonA')
      + reasonButton('כל חרוט הוא שליש מכל גליל', 'reasonB') + '</div></div>');
    function paint() {
      var level = 40 * n;
      attrs(ctx.el('liquid'), { y: 170 - level, height: level });
      attrs(cyl, { 'aria-valuenow': n, 'aria-valuetext': n + ' מנות, נפח ' + (12 * n) + 'π סמ״ק' });
      ctx.el('pV').textContent = (12 * n) + 'π';
      var rows = '';
      for (var i = 1; i <= n; i++) rows += '<tr><td style="padding:3px 10px">' + bdi(String(i)) + '</td><td style="padding:3px 10px">' + bdi((12 * i) + 'π') + '</td></tr>';
      box.querySelector('#portionTable').innerHTML = n ? '<table style="margin:auto;border-collapse:collapse"><caption>טבלת מנות</caption><thead><tr><th style="padding:3px 10px">מנות חרוט</th><th style="padding:3px 10px">נפח בגליל, סמ״ק</th></tr></thead><tbody>' + rows + '</tbody></table>' : 'עוד לא נוספה מנה. נפח חרוט מלא הוא ' + bdi('12π') + ' סמ״ק.';
      box.querySelector('#reasonBox').hidden = n < 3;
      ctx.caption('נפח הגליל: ' + m('π · 3² · 4 = 36π'));
    }
    function setN(value) {
      n = clamp(Math.round(value), 0, 3); reason = -1; paint();
      box.querySelectorAll('#reasonBox button').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      ctx.note(n < 3 ? 'מנות חרוט בגליל: ' + m(String(n)) + '. כל מנה היא חרוט מלא, ומוסיפה ' + m('12π') + ' סמ״ק.' : 'שלוש מנות מילאו את הגליל. עכשיו בחר את הנימוק המדויק.', n === 3 ? 'good' : undefined);
    }
    function choose(index) {
      reason = index;
      box.querySelectorAll('#reasonBox button').forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === index)); });
      if (index === 0) { ctx.note('נכון: ' + m('36π ÷ 3 = 12π') + '. הכלל תקף כשהבסיס והגובה שווים. זו המחשה של הכלל, לא הוכחה לכל החרוטים.', 'good'); ctx.solved(); }
      else ctx.note('היחס מובטח רק אם גם הבסיס וגם הגובה שווים.', 'bad');
    }
    box.querySelector('#reasonA').addEventListener('click', function () { choose(0); });
    box.querySelector('#reasonB').addEventListener('click', function () { choose(1); });
    wireKeys(cyl, function () { return n; }, setN, 0, 3, ['ArrowRight', 'ArrowUp'], ['ArrowLeft', 'ArrowDown']);
    ctx.button('הוסף מנה אחת של חרוט מלא', function () { setN(n + 1); }, { id: 'addPortion', target: 'addPortion' });
    ctx.button('החסר מנה', function () { setN(n - 1); }, { id: 'subPortion', ghost: true });
    ctx.button('אפס', function () { setN(0); }, { id: 'resetPortion', ghost: true });
    paint();
    ctx.note('לחץ על הוסף מנה, או התמקד בגליל והשתמש בחצים. אין צורך בגרירה או באנימציה.');
  }
  /* ---------- scene 3: build the height ---------- */
  function buildScene(ctx) {
    var h = 3;
    ctx.draw('<g id="coneArt"></g>' + handleMarkup('hHandle', 'גובה החרוט: חצים מעלה והורדה, Home וEnd לקצוות, Enter לבדיקה', 1, 9, h)
      + txt('hLab', 0, 0, '', 16, 'start') + txt('rLab', 201, 262, 'r = 2', 15)
      + '<text x="80" y="30" direction="rtl" text-anchor="start" font-family="Heebo, sans-serif" font-size="13" fill="' + PAL.ink + '">יעד: נפח ' + '12π' + ' סמ״ק</text>');
    var node = ctx.el('hHandle'); ringOn(node);
    var box = ctx.extra('<div class="sceneStrip" style="display:block"><b>שטח הבסיס הקבוע</b> <span dir="ltr">B = π · 2² = 4π</span> סמ״ר</div>'
      + '<div class="sceneStrip" style="margin-top:8px;display:block"><b>הנפח עכשיו</b> <span id="vLine" dir="ltr"></span> סמ״ק</div>');
    function paint() {
      var top = 240 - 20 * h;
      ctx.el('coneArt').innerHTML = '<path d="M201 ' + top + ' L151 240 L251 240 Z" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="3"/>'
        + '<ellipse cx="201" cy="240" rx="50" ry="9" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="2"/>'
        + '<line x1="201" y1="' + top + '" x2="201" y2="240" stroke="' + PAL.dark + '" stroke-width="2" stroke-dasharray="6 4"/>';
      node.setAttribute('transform', 'translate(201 ' + top + ')');
      attrs(node, { 'aria-valuenow': h, 'aria-valuetext': 'גובה ' + h + ' ס״מ, נפח ' + vText() });
      attrs(ctx.el('hLab'), { x: 222, y: (top + 240) / 2 + 5 });
      ctx.el('hLab').textContent = 'h = ' + h;
      box.querySelector('#vLine').textContent = '4π · ' + h + ' ÷ 3 = ' + vText();
      ctx.caption(m('V = 4π · h ÷ 3'));
    }
    function vText() {
      var total = 4 * h;
      return total % 3 === 0 ? (total / 3) + 'π' : total + 'π ÷ 3';
    }
    function setH(value) {
      h = clamp(Math.round(value), 1, 9); paint();
      ctx.note('גובה ' + m(String(h)) + ' ס״מ. לחץ על בדוק נפח כשאתה מוכן.');
    }
    function check() {
      if (h === 9) { ctx.note(m('4π · 9 ÷ 3 = 12π') + ' סמ״ק. הגעת ליעד.', 'good'); ctx.solved(); }
      else if (h === 3) ctx.note('זה היה נותן ' + m('12π') + ' בגליל. בחרוט יש גם חילוק בשלוש, ולכן כרגע רק ' + m('4π') + ' סמ״ק.', 'bad');
      else ctx.note('כרגע ' + m('V = 4π · ' + h + ' ÷ 3') + '. כדי להגיע ל־' + m('12π') + ' כפול את ' + m('12') + ' בשלוש, ואז חלק בשטח הבסיס ' + m('4') + '.', 'bad');
    }
    function pixels() { return 20; }
    var startScreen = 0, startValue = 0, startScale = 1;
    ctx.drag(node, {
      start: function (x, y) { var mt = ctx.svg.getScreenCTM(); startScreen = mt.b * x + mt.d * y + mt.f; startScale = mt.d; startValue = h; },
      move: function (x, y) { var mt = ctx.svg.getScreenCTM(); var now = mt.b * x + mt.d * y + mt.f; var next = clamp(Math.round(startValue + (startScreen - now) / (pixels() * startScale)), 1, 9); if (next !== h) setH(next); }
    });
    wireKeys(node, function () { return h; }, setH, 1, 9, ['ArrowUp', 'ArrowRight'], ['ArrowDown', 'ArrowLeft'], check);
    ctx.button('הגדל גובה', function () { setH(h + 1); }, { id: 'hUp', ghost: true });
    ctx.button('הקטן גובה', function () { setH(h - 1); }, { id: 'hDown', ghost: true });
    ctx.button('בדוק נפח', check, { id: 'checkV', target: 'checkV' });
    ctx.register('hHandle', node);
    paint();
    ctx.note('הרדיוס קבוע. שנה רק את הגובה בגרירה, בכפתורים או בחצים.');
  }
  var steps = [
    { mode: 'intro', tA: 'חרוט וגליל', sub: 'אותו בסיס, אותו גובה, אבל לא אותו נפח.', tip: 'שלום, אני אליהו. נבדוק מה מציבים בנוסחה ומה לא.',
      eq: m('V = B · h ÷ 3'), emoji: '🔺', note: 'האם קו ארוך יותר בהכרח מתאים להצבה במקום h? נבדוק עם כפתורים, מקלדת או גרירה.', cue: 'מוכן לבדוק?', btn: 'בואו נבדוק ←' },
    { mode: 'scene', tA: 'מהו הגובה?', sub: 'חרוט ישר: רדיוס ' + m('3') + ', קו משופע ' + m('5') + '. הזז את D לאורך הרדיוס בגרירה, בכפתורים או בחיצים, ואשר את הגובה ב־Enter.', tip: 'הגובה מאונך למישור הבסיס ונוגע במרכז O.',
      aspect: [402, 252], alt: CONE_ALT.replace('וקטע מאונך SO באורך 4', 'ונקודה D שזזה לאורך רדיוס הבסיס'), cue: 'הזז את D אל המרכז ואשר', cueDone: 'מצאת את הגובה. אפשר להמשיך ←', btn: 'המשך ←', nudge: { target: 'confirmH', text: 'קרב את D למרכז O ואז אשר.' }, setup: heightScene },
    { mode: 'quiz', tA: 'מה מציבים במקום h?', sub: 'בחרוט ' + m('r = 3') + ' ס״מ, ' + m('SO = 4') + ' ס״מ ו־' + m('ℓ = 5') + ' ס״מ. הקטע SO מאונך למישור הבסיס. איזה מספר מציבים במקום ' + m('h') + '?',
      tip: 'חפש את סימון הזווית הישרה.', btn: 'המשך ←', win: 'נכון. הגובה הוא הקטע המאונך.', wrongSay: 'לא כל קו בחרוט הוא הגובה.',
      aspect: [402, 252], alt: CONE_ALT, setup: coneFigure,
      opts: [
        { t: m('4') + ' ס״מ', c: true, f: 'נכון. זהו הגובה המאונך SO.' },
        { t: m('5') + ' ס״מ', f: 'זה הקו המשופע ' + m('ℓ') + ', לא הגובה.' },
        { t: m('3') + ' ס״מ', f: 'זה הרדיוס במישור הבסיס. הוא שייך לחישוב שטח הבסיס.' },
        { t: m('6') + ' ס״מ', f: 'זה הקוטר, פעמיים הרדיוס. אינו המרחק מהקודקוד למישור הבסיס.' }
      ], hints: ['חפש את סימון הזווית הישרה.', m('h') + ' ניצב למישור הבסיס.'] },
    { mode: 'scene', tA: 'שלוש מנות שוות', sub: 'לחרוט ולגליל אותו בסיס ואותו גובה: ' + m('r = 3') + ', ' + m('h = 4') + '. הוסף שלוש מנות בכפתורים או בחיצים, ובחר נימוק.', tip: 'בכל מנה החרוט מתמלא מחדש. הטבלה מראה כמה נפח נוסף.',
      aspect: [402, 252], alt: 'חרוט וגליל בעלי אותו בסיס ואותו גובה; הגליל מתמלא בשלוש מנות של חרוט מלא', cue: 'הוסף שלוש מנות ובחר נימוק', cueDone: 'ראית את הכלל. אפשר להמשיך ←', btn: 'המשך ←', nudge: { target: 'addPortion', text: 'הוסף מנה, ועוד מנה, ועוד מנה.' }, setup: portionsScene },
    { mode: 'quiz', tA: 'יחס הנפחים', sub: 'לגליל ולחרוט אותו בסיס ואותו גובה. נפח הגליל ' + m('54π') + ' סמ״ק. מה נפח החרוט?',
      tip: 'כמה מנות חרוט מילאו את הגליל?', btn: 'המשך ←', win: 'נכון. החרוט הוא שליש מהגליל.', wrongSay: 'בדוק את הגורם בין הגליל לחרוט.',
      opts: [
        { t: m('18π') + ' סמ״ק', c: true, f: 'נכון: ' + m('54π ÷ 3 = 18π') + '.' },
        { t: m('54π') + ' סמ״ק', f: 'זה נפח הגליל. שוויון בסיס וגובה אינו שוויון נפחים; חסר חילוק בשלוש.' },
        { t: m('27π') + ' סמ״ק', f: 'השתמשת במחצית, כמו בשטח משולש. בחרוט הגורם הוא שליש.' },
        { t: m('162π') + ' סמ״ק', f: 'הכפלת בשלוש בכיוון ההפוך. נפח החרוט קטן מנפח הגליל.' }
      ], hints: ['כמה מנות חרוט מילאו את הגליל?', 'חלק את נפח הגליל בשלוש.'] },
    { mode: 'scene', tA: 'בונים נפח מבוקש', sub: 'הרדיוס קבוע ' + m('2') + ' ס״מ. שנה את הגובה בגרירה, בכפתורים או בחיצים כך שהנפח יהיה ' + m('12π') + ' סמ״ק, ובדוק.', tip: 'הנפח הוא שטח בסיס כפול גובה, וחלקי שלוש.',
      aspect: [402, 270], alt: 'חרוט ברדיוס 2 וידית בקודקוד לשינוי הגובה בין 1 ל־9 ס״מ', cue: 'מצא גובה שנותן נפח 12π ובדוק', cueDone: 'בנית את הנפח המבוקש. אפשר להמשיך ←', btn: 'המשך ←', nudge: { target: 'checkV', text: 'שנה גובה ולחץ על בדוק נפח.' }, setup: buildScene },
    { mode: 'quiz', tA: 'חישוב נפח', sub: 'לחרוט ' + m('r = 3') + ' ס״מ ו־' + m('h = 4') + ' ס״מ. מה נפחו?',
      tip: 'קודם שטח בסיס, אחר כך גובה וחלקי שלוש.', btn: 'המשך ←', win: 'נכון. שטח הבסיס כפול הגובה וחלקי שלוש.', wrongSay: 'חשב שלב אחרי שלב.',
      aspect: [402, 252], alt: CONE_ALT, setup: coneFigure,
      opts: [
        { t: m('12π') + ' סמ״ק', c: true, f: 'נכון: ' + m('B = π · 3² = 9π') + ', ואז ' + m('9π · 4 ÷ 3 = 12π') + '.' },
        { t: m('36π') + ' סמ״ק', f: 'חישבת גליל בעל אותו בסיס וגובה. שכחת לחלק בשלוש.' },
        { t: m('4π') + ' סמ״ק', f: 'השתמשת ב־' + m('3') + ' במקום ב־' + m('3²') + ' בשטח הבסיס. רדיוס אינו שטח בסיס.' },
        { t: m('15π') + ' סמ״ק', f: 'הצבת את הקו המשופע ' + m('5') + ' במקום ' + m('h = 4') + '. יש להשתמש בגובה המאונך.' }
      ], hints: ['חשב קודם שטח בסיס.', 'רדיוס בריבוע, כפול גובה, חלקי שלוש.'] },
    { mode: 'quiz', tA: 'קוטר אינו רדיוס', sub: 'קוטר בסיסו של חרוט הוא ' + m('4') + ' ס״מ, וגובהו ' + m('6') + ' ס״מ. מה נפחו?',
      tip: 'קודם מצא רדיוס.', btn: 'לסיכום ←', win: 'נכון. חצית את הקוטר ואז חישבת.', wrongSay: 'בדוק מה הצבת כרדיוס.',
      opts: [
        { t: m('8π') + ' סמ״ק', c: true, f: 'נכון: ' + m('r = 4 ÷ 2 = 2') + ', ' + m('V = π · 2² · 6 ÷ 3 = 8π') + '.' },
        { t: m('32π') + ' סמ״ק', f: 'השתמשת בקוטר ' + m('4') + ' כאילו היה רדיוס. יש לחצות קוטר לפני העלאה בריבוע.' },
        { t: m('24π') + ' סמ״ק', f: 'הרדיוס נכון אך חסר גורם השליש. זו תוצאת הגליל.' },
        { t: m('4π') + ' סמ״ק', f: 'השתמשת ברדיוס בלי ריבוע: ' + m('2 · 6 ÷ 3') + '. שטח הבסיס הוא ' + m('4π') + ', לא ' + m('2π') + '.' }
      ], hints: ['הקוטר הוא פעמיים הרדיוס.', 'קודם מצא ' + m('r') + ', ורק אחר כך חשב שטח בסיס.'] },
    { mode: 'finish', tA: 'סיימת את החרוט', sub: 'בחרנו בסיס עגול וגובה מאונך; חישבנו שטח בסיס והכפלנו בגובה ובשליש.', tip: 'כל הכבוד. הגובה המאונך והשליש הם מה שמבדיל חרוט מגליל.', cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      setup: function (ctx) { ctx.el('finalEq').style.whiteSpace = 'normal'; },
      finalLead: 'אלה הכללים שגילית:', formula: 'שטח בסיס: ' + m('B = π · r²') + ' · נפח חרוט: ' + m('V = B · h ÷ 3') + ' · גליל: ' + m('V = B · h') }
  ];
  window.NoamGame.boot({
    slug: 'cone-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'בחירת גובה מאונך', math: 'h = SO' },
      { step: 4, name: 'חרוט כשליש מגליל', math: 'V = 54π ÷ 3 = 18π' },
      { step: 6, name: 'הצבה בנוסחת נפח', math: 'V = π · r² · h ÷ 3' },
      { step: 7, name: 'מקוטר לרדיוס', math: 'r = d ÷ 2' }
    ],
    bonus: {
      label: 'מכונת נפחי חרוט', closeLabel: 'סגור את המכונה', hint: 'חשב את המקדם של ' + m('π') + ' ובדוק.',
      setup: function (box, ctx) {
        var kind = 0, a = 2, b = 6, guess = 0, answer = 0, tried = false;
        box.innerHTML = '<div class="bTitle">מכונת נפחי חרוט</div><div class="bSub" data-question></div><div class="bChip" data-chip dir="ltr"></div>'
          + '<div class="stepper" dir="ltr"><div class="unit"><button type="button" data-d="-10" aria-label="הקטן את התשובה בעשר" style="min-width:48px;min-height:48px">' + MINUS + '10</button><button type="button" data-d="-1" aria-label="הקטן את התשובה באחד" style="min-width:48px;min-height:48px">' + MINUS + '1</button>'
          + '<bdi class="var math" data-guess dir="ltr"></bdi><button type="button" data-d="1" aria-label="הגדל את התשובה באחד" style="min-width:48px;min-height:48px">+1</button><button type="button" data-d="10" aria-label="הגדל את התשובה בעשר" style="min-width:48px;min-height:48px">+10</button></div></div>'
          + '<div class="bForms" data-forms hidden></div><div class="bOk" data-ok role="status" hidden></div>'
          + '<button type="button" class="bDice" data-check style="min-width:44px;min-height:48px">בדוק</button><button type="button" class="bDice" data-show style="min-width:44px;min-height:48px">הצג פתרון</button><button type="button" class="bDice" data-new style="min-width:44px;min-height:48px">תרגיל חדש ↻</button>';
        function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
        function refresh() {
          box.querySelector('[data-guess]').textContent = guess + (kind === 2 ? '' : 'π');
          box.querySelector('[data-chip]').textContent = guess + (kind === 2 ? '' : 'π');
          box.querySelector('[data-ok]').hidden = true; box.querySelector('[data-forms]').hidden = true;
        }
        function solution() {
          if (kind === 0) return 'r = ' + a + ', h = ' + b + ': V = π · ' + a + '² · ' + b + ' ÷ 3 = ' + answer + 'π';
          if (kind === 1) return 'r = ' + a + ' ÷ 2 = ' + (a / 2) + ': V = π · ' + (a / 2) + '² · ' + b + ' ÷ 3 = ' + answer + 'π';
          return 'h = 3 · ' + a + ' ÷ ' + (b * b) + ' = ' + answer;
        }
        function randomise() {
          kind = Math.floor(Math.random() * 3); guess = 0; tried = false;
          var q = box.querySelector('[data-question]');
          if (kind === 0) { a = 1 + Math.floor(Math.random() * 6); b = pick([3, 6, 9, 12]); answer = a * a * b / 3; q.innerHTML = 'מצא את נפח החרוט: רדיוס ' + bdi(String(a)) + ' ס״מ וגובה ' + bdi(String(b)) + ' ס״מ. התשובה כמכפלה של ' + bdi('π') + ' בסמ״ק.'; }
          else if (kind === 1) { a = pick([2, 4, 6, 8, 10]); b = pick([3, 6, 9, 12]); answer = (a / 2) * (a / 2) * b / 3; q.innerHTML = 'מצא את נפח החרוט: קוטר ' + bdi(String(a)) + ' ס״מ וגובה ' + bdi(String(b)) + ' ס״מ. התשובה כמכפלה של ' + bdi('π') + ' בסמ״ק.'; }
          else { var r = pick([1, 2, 3, 4]); var hh = pick([3, 6, 9, 12, 15]); a = r * r * hh / 3; b = r; answer = hh; q.innerHTML = 'נפח חרוט הוא ' + bdi(a + 'π') + ' סמ״ק והרדיוס ' + bdi(String(r)) + ' ס״מ. מצא את הגובה בס״מ.'; }
          refresh();
        }
        box.querySelectorAll('[data-d]').forEach(function (bt) { bt.addEventListener('click', function () { guess = clamp(guess + Number(bt.getAttribute('data-d')), 0, 400); refresh(); }); });
        box.querySelector('[data-check]').addEventListener('click', function () {
          tried = true;
          var correct = guess === answer, note = box.querySelector('[data-ok]'); note.hidden = false; note.style.color = correct ? PAL.good : BAD;
          var msg = 'עוד לא. בדוק שטח בסיס, גובה וחילוק בשלוש.';
          if (correct) msg = 'נכון! חישבת נכון את הנפח.';
          else if (kind === 2 && guess === a / (b * b)) msg = 'חילקת בשטח הבסיס אבל שכחת לפצות על גורם השליש; כופלים תחילה את הנפח בשלוש.';
          else if (kind === 0 && guess === a * a * b) msg = 'שכחת לחלק בשלוש. זה נפח הגליל.';
          else if (kind === 1 && guess === a * a * b / 3) msg = 'השתמשת בקוטר כאילו הוא רדיוס. חצה אותו לפני העלאה בריבוע.';
          else if (kind === 1 && guess === a * a * b) msg = 'שתי טעויות: קוטר במקום רדיוס, ושכחת חילוק בשלוש.';
          note.textContent = msg;
          ctx.sfx(correct ? 'correct' : 'error');
        });
        box.querySelector('[data-show]').addEventListener('click', function () {
          var f = box.querySelector('[data-forms]');
          if (!tried) { var n = box.querySelector('[data-ok]'); n.hidden = false; n.style.color = BAD; n.textContent = 'נסה קודם בעצמך ואז הצג פתרון.'; return; }
          f.innerHTML = bdi(solution()) + ' ' + (kind === 2 ? 'ס״מ' : 'סמ״ק'); f.hidden = false;
        });
        box.querySelector('[data-new]').addEventListener('click', randomise); randomise();
      }
    }
  });
}());
