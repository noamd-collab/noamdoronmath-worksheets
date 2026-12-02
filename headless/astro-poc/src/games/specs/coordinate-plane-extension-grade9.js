/** נושא 32: מערכת הצירים — העמקה; דף לימוד: /coordinate-plane-applications-grade-9. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 342, OX = 201, OY = 174, UNIT = 28;
  var MUTED = '#526078', GOOD = '#1d7a46', CUT = '#b45309';
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function num(v) { return v < 0 ? '−' + Math.abs(v) : String(v); }
  function pair(x, y) { return '(' + num(x) + ', ' + num(y) + ')'; }
  function px(x) { return OX + UNIT * x; }
  function py(y) { return OY - UNIT * y; }
  function label(x, y, value, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" text-anchor="' + (anchor || 'middle')
      + '" font-family="Heebo,sans-serif" font-weight="700" font-size="' + (size || 14) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function line(x1, y1, x2, y2, colour, dash, id) {
    return '<line' + (id ? ' id="' + id + '"' : '') + ' x1="' + px(x1) + '" y1="' + py(y1) + '" x2="' + px(x2) + '" y2="' + py(y2)
      + '" stroke="' + (colour || PAL.main) + '" stroke-width="3"' + (dash ? ' stroke-dasharray="6 4"' : '') + '/>';
  }
  function mark(x, y, letter, dx, dy) {
    return '<circle cx="' + px(x) + '" cy="' + py(y) + '" r="6" fill="' + PAL.ink + '" stroke="#fff" stroke-width="2"/>'
      + label(px(x) + (dx || 0), py(y) + (dy || -13), letter, 15);
  }
  function grid() {
    var out = '<style>.cpHandle:focus-visible{outline:none}.cpHandle:focus-visible .cpDot{stroke:#f59e0b;stroke-width:6}'
      + '.cpControls{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:8px}'
      + '.cpControls button,#sceneRow button{min-width:44px;min-height:44px;padding:8px 12px;white-space:normal}'
      + '.cpControls button{border:2px solid ' + PAL.line + ';border-radius:10px;background:#fff;color:' + PAL.ink + ';font:700 15px Heebo,sans-serif;cursor:pointer}'
      + '.cpControls button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #b45309;outline-offset:3px}'
      + '.cpReadout{padding:8px;font-weight:700;text-align:center;line-height:1.7;overflow-wrap:anywhere}'
      + '.cpControls button[aria-pressed="true"]{border-color:' + PAL.main + ';background:' + PAL.soft + '}</style>'
      + '<rect x="40" y="28" width="322" height="292" rx="10" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>';
    for (var i = -5; i <= 5; i++) {
      if (i !== 0) out += '<line x1="' + px(i) + '" y1="28" x2="' + px(i) + '" y2="320" stroke="' + PAL.line + '" stroke-width=".7"/>'
        + '<line x1="40" y1="' + py(i) + '" x2="362" y2="' + py(i) + '" stroke="' + PAL.line + '" stroke-width=".7"/>';
    }
    out += '<path d="M40 ' + OY + ' H374 M' + OX + ' 320 V18" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + label(384, OY + 5, 'x', 18) + label(OX + 12, 19, 'y', 18) + label(OX - 10, OY + 16, '0', 11, MUTED);
    for (var t = -5; t <= 5; t++) {
      if (t) out += label(px(t), OY + 15, num(t), 10, MUTED) + label(OX - 8, py(t) + 4, num(t), 10, MUTED, 'end');
    }
    return out;
  }
  function handleMarkup(id, name, slider) {
    return '<g id="' + id + '" class="cpHandle" tabindex="0" role="' + (slider ? 'slider' : 'button')
      + '" aria-label="' + name + '"' + (slider ? ' aria-valuemin="1" aria-valuemax="3" aria-valuenow="1"' : '')
      + ' style="cursor:grab"><circle r="40" fill="transparent"/><circle class="cpDot" r="9" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function directions(prefix) {
    return '<div class="cpControls" dir="ltr" aria-label="כפתורי הזזת הנקודה">'
      + [['Left', '←', 'שמאלה'], ['Right', '→', 'ימינה'], ['Up', '↑', 'למעלה'], ['Down', '↓', 'למטה']].map(function (a) {
        return '<button type="button" id="' + prefix + a[0] + '" data-move="' + a[0] + '" aria-label="הזז את הנקודה ' + a[2] + ' ביחידה אחת">' + a[1] + '</button>';
      }).join('') + '</div>';
  }
  function bindPoint(ctx, node, box, getPoint, setPoint, check) {
    var keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    function move(key) {
      var p = getPoint(), delta = keys[key];
      setPoint(clamp(p.x + delta[0], -4, 4), clamp(p.y + delta[1], -4, 4));
    }
    box.querySelectorAll('[data-move]').forEach(function (b) {
      b.addEventListener('click', function () { move('Arrow' + b.getAttribute('data-move')); });
    });
    node.addEventListener('keydown', function (event) {
      if (keys[event.key]) { event.preventDefault(); move(event.key); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); check(); }
    });
    ctx.drag(node, {
      move: function (x, y) { setPoint(clamp(Math.round((x - OX) / UNIT), -4, 4), clamp(Math.round((OY - y) / UNIT), -4, 4)); },
      end: check
    });
  }

  // Scene 1: completing an axis-aligned rectangle is a coordinate constraint, not a slope task.
  function rectangleScene(ctx) {
    var x = -1, y = 1, done = false;
    ctx.draw(grid() + '<path id="cpRect" fill="' + PAL.soft + '" fill-opacity=".6" stroke="' + PAL.main + '" stroke-width="3"/>'
      + mark(-4, -2, 'A', -15, 18) + mark(3, -2, 'B', 15, 18) + mark(3, 3, 'C', 15, -10)
      + '<text id="cpDLabel" direction="ltr" font-family="Heebo,sans-serif" font-size="15" font-weight="700" fill="' + PAL.main + '">D</text>'
      + handleMarkup('cpRectHandle', 'נקודה די; הזזה בחיצים ובדיקה ב־Enter או ברווח', false));
    var box = ctx.extra('<div class="cpReadout">נתון: <bdi dir="ltr">A(−4, −2), B(3, −2), C(3, 3)</bdi></div>'
      + '<div class="cpReadout" id="cpRectReadout" role="status" aria-live="polite"></div>' + directions('cpRect'));
    var node = ctx.el('cpRectHandle');
    function render() {
      ctx.el('cpRect').setAttribute('d', 'M' + px(-4) + ' ' + py(-2) + ' L' + px(3) + ' ' + py(-2) + ' L' + px(3) + ' ' + py(3) + ' L' + px(x) + ' ' + py(y) + ' Z');
      node.setAttribute('transform', 'translate(' + px(x) + ' ' + py(y) + ')');
      node.setAttribute('aria-label', 'נקודה די, איקס ' + num(x) + ', וואי ' + num(y) + '; חיצים להזזה; Enter או רווח לבדיקה');
      ctx.el('cpDLabel').setAttribute('x', px(x) - 20); ctx.el('cpDLabel').setAttribute('y', py(y) - 10);
      box.querySelector('#cpRectReadout').textContent = 'D' + m(pair(x, y)) + ' · ' + (x === -4 ? 'AD אנכי' : 'ל־AD עדיין אין איקס משותף')
        + ' · ' + (y === 3 ? 'CD אופקי' : 'ל־CD עדיין אין וואי משותף');
      ctx.caption('קטע אנכי: איקס קבוע. קטע אופקי: וואי קבוע.');
    }
    function setPoint(nx, ny) { if (done) return; x = nx; y = ny; render(); }
    function check() {
      if (done) return;
      if (x === -4 && y === 3) {
        done = true;
        ctx.note('נכון: ל־A ול־D אותו איקס, ול־C ול־D אותו וואי. לכן ' + m('D(−4, 3)') + ' ברביע השני, וארבעת הקטעים יוצרים מלבן. רוחבו ' + m('3 − (−4) = 7') + ' וגובהו ' + m('3 − (−2) = 5') + '.', 'good');
        ctx.solved(); ctx.sfx('correct');
      } else {
        ctx.note('כדי להשלים מלבן שצלעותיו מקבילות לצירים, D צריכה את האיקס של A ואת הוואי של C. המיקום הנוכחי הוא ' + m(pair(x, y)) + '.');
        ctx.sfx('error');
      }
    }
    bindPoint(ctx, node, box, function () { return { x: x, y: y }; }, setPoint, check);
    var checkButton = ctx.button('בדוק את השלמת המלבן', check, { id: 'cpRectCheck', target: 'cpRectCheck' });
    checkButton.setAttribute('aria-label', 'בדוק אם די משלימה מלבן שצלעותיו מקבילות לצירים');
    render();
    ctx.note('הזז את D בגרירה או בכפתורי הכיוון; אפשר גם Tab אל הנקודה ואז חיצים. Enter, רווח או כפתור הבדיקה מאשרים. שחרור הגרירה גם בודק.');
  }

  // Scene 3: independently reflect the same point across each coordinate axis.
  function reflectionScene(ctx) {
    var x = 1, y = 1, axis = 'y', seen = { x: false, y: false }, done = false;
    ctx.draw(grid() + line(-3, 2, 1, 1, PAL.main, true, 'cpMirrorLink')
      + '<line id="cpMirrorAxis" stroke="' + CUT + '" stroke-width="4" opacity=".85"/>'
      + mark(-3, 2, 'P', -16, -12)
      + '<text id="cpQLabel" direction="ltr" font-family="Heebo,sans-serif" font-size="15" font-weight="700" fill="' + PAL.main + '">Q</text>'
      + handleMarkup('cpMirrorHandle', 'נקודה קיו; הזזה בחיצים ובדיקה ב־Enter או ברווח', false));
    var box = ctx.extra('<div class="cpReadout">נקודת המקור קבועה: <bdi dir="ltr">P(−3, 2)</bdi>. כל שיקוף מתחיל שוב ממנה.</div>'
      + '<div class="cpControls"><button type="button" id="cpAxisY" aria-pressed="true">שיקוף בציר y</button>'
      + '<button type="button" id="cpAxisX" aria-pressed="false">שיקוף בציר x</button></div>'
      + '<div class="cpReadout" id="cpMirrorReadout" role="status" aria-live="polite"></div>' + directions('cpMirror'));
    var node = ctx.el('cpMirrorHandle');
    function render() {
      node.setAttribute('transform', 'translate(' + px(x) + ' ' + py(y) + ')');
      node.setAttribute('aria-label', 'נקודה קיו, איקס ' + num(x) + ', וואי ' + num(y) + '; שיקוף בציר ' + axis + '; חיצים להזזה; Enter או רווח לבדיקה');
      ctx.el('cpQLabel').setAttribute('x', px(x) + 14); ctx.el('cpQLabel').setAttribute('y', py(y) - 12);
      ctx.el('cpMirrorLink').setAttribute('x2', px(x)); ctx.el('cpMirrorLink').setAttribute('y2', py(y));
      var a = ctx.el('cpMirrorAxis');
      a.setAttribute('x1', axis === 'y' ? px(0) : 40); a.setAttribute('x2', axis === 'y' ? px(0) : 362);
      a.setAttribute('y1', axis === 'y' ? 28 : py(0)); a.setAttribute('y2', axis === 'y' ? 320 : py(0));
      box.querySelector('#cpAxisY').setAttribute('aria-pressed', String(axis === 'y'));
      box.querySelector('#cpAxisX').setAttribute('aria-pressed', String(axis === 'x'));
      box.querySelector('#cpMirrorReadout').textContent = 'Q' + m(pair(x, y)) + ' · שיקוף בציר ' + axis
        + ' · הושלמו ' + (Number(seen.x) + Number(seen.y)) + ' מתוך 2';
      ctx.caption(axis === 'y' ? 'בשיקוף בציר y: וואי נשאר, איקס מחליף סימן.' : 'בשיקוף בציר x: איקס נשאר, וואי מחליף סימן.');
    }
    function setPoint(nx, ny) { if (done) return; x = nx; y = ny; render(); }
    function chooseAxis(value) {
      if (done) return;
      axis = value; x = 1; y = 1; render();
      ctx.note('המקור נשאר ' + m('P(−3, 2)') + '. כעת מקם את Q בשיקוף שלו בציר ' + value + '.');
    }
    function check() {
      if (done) return;
      var tx = axis === 'y' ? 3 : -3, ty = axis === 'y' ? 2 : -2;
      if (x !== tx || y !== ty) {
        ctx.note(axis === 'y' ? 'שיקוף בציר y משאיר את וואי שווה 2 ומחליף את סימן האיקס. חפש נקודה באותו גובה ובצד השני של הציר.'
          : 'שיקוף בציר x משאיר את איקס שווה מינוס 3 ומחליף את סימן הוואי. חפש נקודה מתחת למקור, באותו איקס.');
        ctx.sfx('error'); return;
      }
      seen[axis] = true; render();
      if (seen.x && seen.y) {
        done = true;
        ctx.note('שני השיקופים נכונים: בציר y מתקבלת ' + m('(3, 2)') + ' ובציר x מתקבלת ' + m('(−3, −2)') + '. בכל שיקוף נשמר המרחק מהציר ומשתנה רק הסימן של הקואורדינטה המאונכת לו.', 'good');
        ctx.solved(); ctx.sfx('correct');
      } else {
        ctx.note('נכון: ' + m(pair(tx, ty)) + '. כדי להשלים את החקירה, בחר את הציר האחר ושקף שוב את P המקורית, לא את Q.', 'good');
        ctx.sfx('correct');
      }
    }
    box.querySelector('#cpAxisY').addEventListener('click', function () { chooseAxis('y'); });
    box.querySelector('#cpAxisX').addEventListener('click', function () { chooseAxis('x'); });
    bindPoint(ctx, node, box, function () { return { x: x, y: y }; }, setPoint, check);
    ctx.button('בדוק את השיקוף הנוכחי', check, { id: 'cpMirrorCheck', target: 'cpMirrorCheck' });
    render();
    ctx.note('גרור את Q או השתמש בכפתורי הכיוון; Tab אל הנקודה וחיצים גם עובדים. Enter, רווח או כפתור הבדיקה מאשרים. בחר כל ציר בכפתור שלו ובדוק את שני השיקופים.');
  }

  // Scene 5: a constrained moving notch changes two polygon vertices, revealing the removed area.
  function notchScene(ctx) {
    var t = 1, done = false;
    ctx.draw(grid() + '<rect x="' + px(-3) + '" y="' + py(2) + '" width="' + (6 * UNIT) + '" height="' + (4 * UNIT)
      + '" fill="none" stroke="' + MUTED + '" stroke-width="2" stroke-dasharray="5 4"/>'
      + '<path id="cpPolygon" fill="' + PAL.soft + '" fill-opacity=".7" stroke="' + PAL.main + '" stroke-width="3"/>'
      + '<path id="cpCut" fill="#fef3c7" stroke="' + CUT + '" stroke-width="2" stroke-dasharray="5 4"/>'
      + mark(-3, -2, 'A', -15, 18) + mark(3, -2, 'B', 15, 18) + mark(-3, 2, 'D', -15, -12) + mark(3, 2, 'C', 15, -12)
      + '<circle id="cpFDot" r="6" fill="' + CUT + '"/><text id="cpFLabel" direction="ltr" font-family="Heebo,sans-serif" font-size="15" font-weight="700" fill="' + CUT + '">F</text>'
      + '<text id="cpELabel" direction="ltr" font-family="Heebo,sans-serif" font-size="15" font-weight="700" fill="' + PAL.main + '">E</text>'
      + handleMarkup('cpNotchHandle', 'גודל החיתוך בפינה; חיצים לשינוי, Enter או רווח לבדיקה', true));
    var box = ctx.extra('<div class="cpReadout">מלבן חיצוני: <bdi dir="ltr">A(−3, −2), B(3, −2), C(3, 2), D(−3, 2)</bdi>.</div>'
      + '<div class="cpReadout" id="cpNotchReadout" role="status" aria-live="polite"></div>'
      + '<div class="cpControls"><button type="button" id="cpCutLess" aria-label="הקטן את שני ניצבי החיתוך ביחידה אחת">חיתוך קטן יותר −</button>'
      + '<button type="button" id="cpCutMore" aria-label="הגדל את שני ניצבי החיתוך ביחידה אחת">חיתוך גדול יותר +</button></div>');
    var node = ctx.el('cpNotchHandle');
    function render() {
      var ex = 3 - t, fy = 2 - t, removed = t * t / 2;
      ctx.el('cpPolygon').setAttribute('d', 'M' + px(-3) + ' ' + py(-2) + ' L' + px(3) + ' ' + py(-2) + ' L' + px(3) + ' ' + py(fy) + ' L' + px(ex) + ' ' + py(2) + ' L' + px(-3) + ' ' + py(2) + ' Z');
      ctx.el('cpCut').setAttribute('d', 'M' + px(ex) + ' ' + py(2) + ' L' + px(3) + ' ' + py(2) + ' L' + px(3) + ' ' + py(fy) + ' Z');
      node.setAttribute('transform', 'translate(' + px(ex) + ' ' + py(2) + ')');
      node.setAttribute('aria-valuenow', String(t));
      node.setAttribute('aria-valuetext', 'כל ניצב בחיתוך באורך ' + t + '; שטח שנגרע ' + removed + '; שטח שנותר ' + (24 - removed));
      node.setAttribute('aria-label', 'גודל החיתוך ' + t + '; חץ שמאלה או למעלה מגדיל, ימינה או למטה מקטין; Enter או רווח לבדיקה');
      ctx.el('cpELabel').setAttribute('x', px(ex) - 5); ctx.el('cpELabel').setAttribute('y', py(2) - 15);
      ctx.el('cpFDot').setAttribute('cx', px(3)); ctx.el('cpFDot').setAttribute('cy', py(fy));
      ctx.el('cpFLabel').setAttribute('x', px(3) + 14); ctx.el('cpFLabel').setAttribute('y', py(fy) - 6);
      box.querySelector('#cpNotchReadout').textContent = 'E' + m(pair(ex, 2)) + ' · F' + m(pair(3, fy))
        + ' · שני ניצבי החיתוך: ' + t + ' · שטח שנגרע: ' + removed + ' · שטח שנותר: ' + (24 - removed);
      ctx.caption('שטח המלבן ' + m('6 × 4 = 24') + '; שטח המשולש שנגרע ' + m(num(t) + ' × ' + num(t) + ' ÷ 2 = ' + num(removed)) + '.');
    }
    function setCut(value) { if (done) return; t = clamp(Math.round(value), 1, 3); render(); }
    function check() {
      if (done) return;
      if (t === 2) {
        done = true;
        ctx.note('נכון: ' + m('E(1, 2), F(3, 0)') + '. במשולש CEF ניצב אופקי וניצב אנכי, כל אחד באורך 2, ולכן שטחו ' + m('2 × 2 ÷ 2 = 2') + '. שטח המצולע ABFED הוא ' + m('24 − 2 = 22') + ' יחידות ריבועיות.', 'good');
        ctx.solved(); ctx.sfx('correct');
      } else {
        ctx.note('המטרה היא מצולע ששטחו 22 יחידות ריבועיות. המלבן החיצוני הוא 24, ולכן צריך לגרוע משולש ששטחו 2. שנה את שני הניצבים יחד.');
        ctx.sfx('error');
      }
    }
    box.querySelector('#cpCutLess').addEventListener('click', function () { setCut(t - 1); });
    box.querySelector('#cpCutMore').addEventListener('click', function () { setCut(t + 1); });
    node.addEventListener('keydown', function (event) {
      var delta = { ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1 }[event.key];
      if (delta) { event.preventDefault(); setCut(t + delta); }
      else if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); setCut(event.key === 'Home' ? 1 : 3); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); check(); }
    });
    ctx.drag(node, { move: function (x) { setCut(3 - (x - OX) / UNIT); }, end: check });
    ctx.button('בדוק שהשטח שנותר הוא 22', check, { id: 'cpNotchCheck', target: 'cpNotchCheck' });
    render();
    ctx.note('גרור את E לאורך הצלע העליונה, או השתמש בכפתורי גודל החיתוך. במקלדת: Tab אל הידית, שמאלה או למעלה מגדילים; ימינה או למטה מקטינים. Enter, רווח או כפתור הבדיקה מאשרים. F נע יחד עם E.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'מערכת הצירים — העמקה עם אליהו',
      sub: 'נקודות ברביעים, צלעות מקבילות לצירים, שיקופים ושטח לפי קודקודים.',
      tip: 'שלום, אני אליהו. הפעם הקואורדינטות הן הוראות בנייה: נשלים צורה, נשקף נקודה ונחשב שטח על הרשת.',
      emoji: '▦', eq: m('(x, y)'),
      note: 'כל מרווח ברשת הוא יחידה אחת. קודם קוראים איקס, אחר כך וואי. נקודה על אחד הצירים אינה שייכת לשום רביע.',
      cue: 'מוכנים לבנות מתוך נתונים?', btn: 'נתחיל ←'
    },
    {
      mode: 'scene', tA: 'הקודקוד החסר של המלבן',
      sub: 'מקם את D כך ש־ABCD יהיה מלבן שצלעותיו מקבילות לצירים. גרירה, כפתורים או חיצים; Enter או רווח לבדיקה.',
      tip: 'D חייבת להיות מעל A ובאותו גובה כמו C. לא מסתמכים על המראה: בדוק איקס משותף ווואי משותף.',
      aspect: [W, H], alt: 'רשת עם A במינוס ארבע מינוס שתיים, B בשלוש מינוס שתיים ו־C בשלוש שלוש; קודקוד D נייד משלים מלבן.',
      cue: 'השלם את הקודקוד ובדוק את שני התנאים', cueDone: 'הקואורדינטות יצרו מלבן. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'cpRectCheck', text: 'D צריכה את האיקס של A ואת הוואי של C; הזז ובדוק.' }, setup: rectangleScene
    },
    {
      mode: 'quiz', tA: 'באיזה רביע נמצא הקודקוד?',
      sub: 'נקודה ' + m('K(−5, −2)') + ' אינה על אף ציר. באיזה רביע היא נמצאת?',
      tip: 'שני הסימנים שליליים. קבע שמאל או ימין לפי איקס, ולמעלה או למטה לפי וואי.', btn: 'המשך ←',
      win: 'נכון. שמאלה ולמטה מציבים את K ברביע השלישי.', wrongSay: 'אל תחליף בין סדר הקואורדינטות: איקס שלילי ווואי שלילי.',
      opts: [
        { t: 'רביע ראשון', f: 'ברביע הראשון שני השיעורים חיוביים, ואילו כאן שניהם שליליים.' },
        { t: 'רביע שלישי', c: true, f: m('x < 0, y < 0') + ' פירושם שמאלה ולמטה: הרביע השלישי.' },
        { t: 'רביע שני', f: 'ברביע השני איקס שלילי אבל וואי חיובי. כאן וואי שלילי.' },
        { t: 'רביע רביעי', f: 'ברביע הרביעי איקס חיובי ווואי שלילי. כאן גם איקס שלילי.' }
      ],
      hints: ['איקס שלילי מציב את הנקודה משמאל לציר האנכי.', 'וואי שלילי מציב אותה מתחת לציר האופקי. שלילי ושלילי הם שמאלה ולמטה.']
    },
    {
      mode: 'scene', tA: 'אותה נקודה, שני שיקופים',
      sub: 'שקף את P המקורית בכל ציר בנפרד. בחר ציר, הזז בגרירה, בכפתורים או בחיצים ובדוק ב־Enter או ברווח.',
      tip: 'בשיקוף בציר y רק איקס מחליף סימן; בשיקוף בציר x רק וואי מחליף סימן. P עצמה אינה זזה.',
      aspect: [W, H], alt: 'נקודת המקור P במינוס שלוש שתיים, ציר שיקוף מודגש ו־Q ניידת; שני כפתורים מחליפים בין הצירים.',
      cue: 'בדוק שיקוף נכון של P בכל אחד משני הצירים', cueDone: 'שני השיקופים אושרו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'cpMirrorCheck', text: 'בחר ציר, שמור קואורדינטה אחת והחלף את הסימן של השנייה.' }, setup: reflectionScene
    },
    {
      mode: 'quiz', tA: 'שיקוף אחד ואז עוד אחד',
      sub: 'משקפים את ' + m('P(−4, 3)') + ' בציר y, ואז משקפים את התוצאה בציר x. מהן הקואורדינטות הסופיות?',
      tip: 'כאן השיקופים מתבצעים ברצף: תחילה איקס מחליף סימן, ואז וואי.', btn: 'המשך ←',
      win: 'נכון. אחרי שני השיקופים שני הסימנים התחלפו, והנקודה ברביע הרביעי.', wrongSay: 'עקוב אחרי שני השיקופים לפי הסדר; לא די לבצע רק אחד מהם.',
      opts: [
        { t: m('(4, 3)'), f: 'זו התוצאה אחרי השיקוף הראשון בציר y בלבד. השיקוף השני משנה את וואי למינוס 3.' },
        { t: m('(−4, −3)'), f: 'זו תוצאת שיקוף המקור בציר x בלבד. השיקוף הראשון אמור לשנות גם את איקס.' },
        { t: m('(4, −3)'), c: true, f: m('(−4, 3) → (4, 3) → (4, −3)') + '. בכל ציר מתחלף סימן אחד.' },
        { t: m('(−4, 3)'), f: 'זו נקודת המקור. שיקוף בשני צירים שונים אינו מבטל את שני שינויי הסימן.' }
      ],
      hints: ['לאחר השיקוף בציר y מתקבלת הנקודה ארבע שלוש.', 'עכשיו שקף את ארבע שלוש בציר x: איקס נשאר ארבע ווואי מחליף סימן.']
    },
    {
      mode: 'scene', tA: 'חיתוך פינה לפי קודקודים',
      sub: 'שנה את הפינה החתוכה עד ששטח ABFED יהיה 22. גרירה, כפתורים או חיצים; Enter או רווח לבדיקה.',
      tip: 'המלבן החיצוני שצלעותיו מקבילות לצירים קבוע. המשולש CEF ישר־זווית ב־C, כי ניצביו אופקי ואנכי.',
      aspect: [W, H], alt: 'מלבן חיצוני ברוחב שש ובגובה ארבע על מערכת צירים. פינה ימנית עליונה חתוכה במשולש בעל ניצבים שווים, וידית E משנה את שני הניצבים.',
      cue: 'בחר חיתוך שגורע בדיוק 2 יחידות ריבועיות', cueDone: 'השטח שנותר הוא 22. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'cpNotchCheck', text: 'למצולע שנותר דרוש שטח 22 מתוך 24. הגדל את החיתוך כך ששטח המשולש יהיה 2.' }, setup: notchScene
    },
    {
      mode: 'quiz', tA: 'שטח משולש מהקואורדינטות',
      sub: 'למשולש קודקודים ' + m('A(−4, −1), B(2, −1), C(−4, 3)') + '. מהו שטחו ביחידות ריבועיות?',
      tip: 'AB אופקי ו־AC אנכי, ולכן הם ניצבים. מצא את אורכיהם לפי הפרשי שיעורים ואז קח חצי מהמכפלה.', btn: 'המשך ←',
      win: 'נכון. ניצבים באורך שש וארבע נותנים שטח שתים עשרה.', wrongSay: 'השטח אינו סכום אורכים או שטח המלבן המלא. זהו חצי ממכפלת הבסיס והגובה.',
      opts: [
        { t: m('24'), f: 'זהו שטח המלבן עם אותן צלעות. במשולש צריך מחצית: ' + m('24 ÷ 2 = 12') + '.' },
        { t: m('10'), f: 'זהו סכום שני הניצבים ' + m('6 + 4') + ', לא שטח. שטח הוא חצי מכפלתם.' },
        { t: m('6'), f: 'זהו אורך הבסיס בלבד. צריך להכפיל גם בגובה ארבע ולקחת מחצית.' },
        { t: m('12'), c: true, f: m('AB = 2 − (−4) = 6') + ' ו־' + m('AC = 3 − (−1) = 4') + '. הניצבים מאונכים, לכן ' + m('S = 6 × 4 ÷ 2 = 12') + '.' }
      ],
      hints: ['ל־A ול־B אותו וואי; ל־A ול־C אותו איקס. לכן הזווית ב־A ישרה.', 'אורך הבסיס שש, והגובה ארבע. שטח משולש הוא חצי ממכפלתם.']
    },
    {
      mode: 'quiz', tA: 'מצולע חדש: מלבן פחות פינה',
      sub: 'מחברים לפי הסדר את ' + m('A(−2, −2), B(4, −2), F(4, 1), E(2, 3), D(−2, 3)') + ' וחוזרים ל־A. מה השטח ביחידות ריבועיות?',
      tip: 'השלם למלבן שקודקודו החסר C הוא ארבע שלוש. גרע את המשולש ישר־הזווית CEF בלבד.', btn: 'לסיכום ←',
      win: 'נכון. המלבן הוא שלושים, הפינה החתוכה היא שתיים, ונותרו עשרים ושמונה.', wrongSay: 'מצא את רוחב המלבן ואת גובהו, ואז חשב בנפרד את המשולש החסר.',
      opts: [
        { t: m('28'), c: true, f: 'רוחב המלבן ' + m('4 − (−2) = 6') + ' וגובהו ' + m('3 − (−2) = 5') + ', לכן שטחו 30. הפינה בעלת ניצבים ' + m('4 − 2 = 2') + ' ו־' + m('3 − 1 = 2') + ' מאונכים, לכן ' + m('S = 30 − 2 × 2 ÷ 2 = 28') + '.' },
        { t: m('30'), f: 'זהו שטח המלבן החיצוני. שכחת לגרוע את משולש הפינה ששטחו שתיים.' },
        { t: m('26'), f: 'גרעת ריבוע של שתיים כפול שתיים. חסר רק משולש, ששטחו חצי מארבע.' },
        { t: m('32'), f: 'הוספת את שטח המשולש החסר במקום לחסר אותו מהמלבן.' }
      ],
      hints: ['המלבן החיצוני משתרע מאיקס מינוס שתיים עד ארבע, ומוואי מינוס שתיים עד שלוש.', 'המלבן הוא שש כפול חמש; גרע משולש ישר־זווית ששני ניצביו באורך שתיים.']
    },
    {
      mode: 'finish', tA: 'בנית, שיקפת וחישבת',
      sub: 'מזוגות סדורים אפשר להסיק רביע, כיוון צלעות ושטח — בתנאי שמשתמשים בנתונים.',
      tip: 'כל הכבוד! צורה לא מוכיחה את עצמה לפי המראה. קואורדינטות משותפות מאמתות כיוונים, וסימנים קובעים את השיקוף.',
      cue: 'אפשר לחזור ולחקור שוב', btn: 'משחק חדש ↻', finalLead: 'הכללים לחקירה על מערכת צירים:',
      formula: 'צלע אופקית: וואי קבוע; אנכית: איקס קבוע. שיקוף בציר y: ' + m('(x, y) → (−x, y)')
        + '; בציר x: ' + m('(x, y) → (x, −y)') + '. שטח מצולע: מלבן חיצוני פחות שטחים חסרים; במשולש ' + m('S = b × h ÷ 2') + ', כאשר הגובה מאונך לבסיס.'
    }
  ];
  window.NoamGame.boot({
    slug: 'coordinate-plane-extension-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'זיהוי רביע לפי סימני קואורדינטות', math: '(−5, −2)' },
      { step: 4, name: 'שיקוף נקודה בשני צירים', math: '(−4, 3) → (4, −3)' },
      { step: 6, name: 'שטח משולש לפי קודקודים', math: '6 × 4 ÷ 2 = 12' },
      { step: 7, name: 'שטח מצולע בהשלמה למלבן', math: '30 − 2 = 28' }
    ]
  });
}());
