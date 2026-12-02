/** גיאומטריה אנליטית: נקודות, אמצע, מרחק ושיפוע. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 374, UNIT = 28, OX = 201, OY = 198;
  var MUTED = '#526078';
  function num(value) { return value < 0 ? '−' + Math.abs(value) : String(value); }
  function pair(x, y) { return '(' + num(x) + ', ' + num(y) + ')'; }
  function px(x) { return OX + x * UNIT; }
  function py(y) { return OY - y * UNIT; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function label(x, y, text, colour, size, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 14)
      + '" font-weight="700" fill="' + (colour || PAL.ink) + '" text-anchor="' + (anchor || 'middle') + '">' + text + '</text>';
  }
  function grid(id, span) {
    var html = '<defs><clipPath id="' + id + '"><rect x="41" y="38" width="320" height="320"/></clipPath></defs>'
      + '<rect x="41" y="38" width="320" height="320" rx="8" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>';
    for (var i = -span; i <= span; i++) {
      if (i !== 0) {
        html += '<line x1="' + px(i) + '" y1="38" x2="' + px(i) + '" y2="358" stroke="' + PAL.line + '" stroke-width=".8"/>'
          + '<line x1="41" y1="' + py(i) + '" x2="361" y2="' + py(i) + '" stroke="' + PAL.line + '" stroke-width=".8"/>';
      }
    }
    html += '<path d="M41 ' + OY + ' H375 M' + OX + ' 358 V24" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + label(386, OY + 5, 'x', PAL.ink, 17) + label(OX + 10, 25, 'y', PAL.ink, 17)
      + label(OX - 11, OY + 18, '0', MUTED, 12, 'end');
    for (var t = -span; t <= span; t++) {
      if (t !== 0) html += label(px(t), OY + 17, num(t), MUTED, 11) + label(OX - 8, py(t) + 4, num(t), MUTED, 11, 'end');
    }
    return html;
  }
  function pointMark(x, y, letter, colour) {
    return '<circle cx="' + px(x) + '" cy="' + py(y) + '" r="7" fill="' + colour + '" stroke="#fff" stroke-width="2.5"/>'
      + label(px(x) + 13, py(y) - 10, letter, colour, 16, 'start');
  }
  function sceneOne(ctx) {
    var bx = 4, by = 4, done = false;
    var base = grid('deltaGrid', 5);
    ctx.draw(base + '<path id="deltaLegs" fill="none" stroke="' + PAL.dark + '" stroke-width="3" stroke-dasharray="6 4"/>'
      + '<line id="deltaSeg" stroke="' + PAL.main + '" stroke-width="3"/>'
      + pointMark(1, 2, 'A', PAL.good)
      + '<g id="deltaHandle" tabindex="0" role="button" aria-label="נקודה בי; הזז בעזרת מקשי החצים" style="cursor:grab">'
      + '<circle r="30" fill="transparent"/><circle r="8" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>');
    var controls = ctx.extra('<div class="sceneStrip"><b>הקואורדינטות וההפרשים</b><div dir="ltr" style="font-family:Secular One,sans-serif;font-size:18px" data-readout></div></div>'
      + '<div class="stepper" dir="ltr" aria-label="הזזת נקודה בי">'
      + [['Left', '←', 'שמאלה'], ['Right', '→', 'ימינה'], ['Up', '↑', 'למעלה'], ['Down', '↓', 'למטה']].map(function (a) {
        return '<button type="button" data-move="' + a[0] + '" aria-label="הזז את הנקודה בי ' + a[2] + ' ביחידה אחת">' + a[1] + '</button>';
      }).join('') + '</div>');
    var handle = ctx.el('deltaHandle');
    function update(acted) {
      handle.setAttribute('transform', 'translate(' + px(bx) + ' ' + py(by) + ')');
      handle.setAttribute('aria-label', 'נקודה בי ' + m(pair(bx, by)) + '; הזז בעזרת מקשי החצים');
      ctx.el('deltaLegs').setAttribute('d', 'M' + px(1) + ' ' + py(2) + ' H' + px(bx) + ' V' + py(by));
      ctx.el('deltaSeg').setAttribute('x1', px(1)); ctx.el('deltaSeg').setAttribute('y1', py(2));
      ctx.el('deltaSeg').setAttribute('x2', px(bx)); ctx.el('deltaSeg').setAttribute('y2', py(by));
      controls.querySelector('[data-readout]').textContent = 'A' + pair(1, 2) + '   B' + pair(bx, by) + '   Δx=' + num(bx - 1) + '   Δy=' + num(by - 2);
      ctx.caption('הפרשי הקואורדינטות: ' + m('Δx = ' + num(bx - 1)) + ' · ' + m('Δy = ' + num(by - 2)));
      if (bx === 5 && by === 5) {
        ctx.note('מצאת: מ־' + m('x = 1') + ' ל־' + m('x = 5') + ' יש ' + m('Δx = 4') + '; מ־' + m('y = 2') + ' ל־' + m('y = 5') + ' יש ' + m('Δy = 3') + '.', 'good');
        if (acted && !done) { done = true; ctx.sfx('correct'); ctx.burst(12); ctx.solved(); }
      } else if (bx === 5) ctx.note('הכיוון האופקי כבר נכון: ' + m('Δx = 4') + '. כעת העלה את ' + m('y') + ' מ־' + m('4') + ' ל־' + m('5') + '.');
      else if (by === 5) ctx.note('הכיוון האנכי כבר נכון: ' + m('Δy = 3') + '. כעת הזז ימינה עד ' + m('x = 5') + '.');
      else if (bx === 2 && by === 5) ctx.note('הנקודה הגיעה לגובה הנכון, אבל צריך להשלים גם את התנועה האופקית עד ' + m('x = 5') + '.');
      else ctx.note('הפרש אופקי הוא שינוי ב־' + m('x') + '; הפרש אנכי הוא שינוי ב־' + m('y') + '. כוון אל ' + m('B(5, 5)') + '.');
    }
    function move(key, acted) {
      if (key === 'Left') bx = clamp(bx - 1, -5, 5);
      if (key === 'Right') bx = clamp(bx + 1, -5, 5);
      if (key === 'Up') by = clamp(by + 1, -5, 5);
      if (key === 'Down') by = clamp(by - 1, -5, 5);
      ctx.sfx('tick'); update(acted);
    }
    controls.querySelectorAll('[data-move]').forEach(function (b) { b.addEventListener('click', function () { move(b.getAttribute('data-move'), true); }); });
    handle.addEventListener('keydown', function (ev) {
      var keys = { ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down' };
      if (!keys[ev.key]) return;
      ev.preventDefault(); move(keys[ev.key], true);
    });
    ctx.drag(handle, { move: function (x, y) { bx = clamp(Math.round((x - OX) / UNIT), -5, 5); by = clamp(Math.round((OY - y) / UNIT), -5, 5); update(false); }, end: function () { update(true); } });
    update(false);
  }
  function distanceScene(ctx) {
    ctx.draw(grid('distanceGrid', 5) + '<path d="M' + px(1) + ' ' + py(1) + ' H' + px(4) + ' V' + py(5) + '" fill="none" stroke="' + PAL.dark + '" stroke-width="3" stroke-dasharray="6 4"/>'
      + '<line x1="' + px(1) + '" y1="' + py(1) + '" x2="' + px(4) + '" y2="' + py(5) + '" stroke="' + PAL.main + '" stroke-width="4"/>'
      + pointMark(1, 1, 'A', PAL.good) + pointMark(4, 5, 'B', PAL.main)
      + label(282, py(1) + 19, '3', PAL.dark, 14) + label(px(4) + 17, 105, '4', PAL.dark, 14));
    ctx.caption('ניצבים באורך ' + m('3') + ' ו־' + m('4') + '; חשב את אורך הקטע ' + m('AB'));
    ctx.note('המשולש ישר־הזווית הוא מסוג ' + m('3–4–5') + '. מרחק הוא אורך, ולכן אינו שלילי.');
    var complete = false;
    function choose(v) {
      if (v === 5) {
        ctx.note('נכון: היתר הוא ' + m('5') + '. זהו אורך הקטע, לא מרחק מכוון, ולכן התשובה חיובית.', 'good');
        if (!complete) { complete = true; ctx.sfx('correct'); ctx.burst(12); ctx.solved(); }
      } else if (v === 4) { ctx.sfx('error'); ctx.note('בחרת באורך הניצב האנכי. המרחק בין הקצוות הוא היתר, לא אחת הצלעות.'); }
      else { ctx.sfx('error'); ctx.note('שלוש וארבע הן הניצבים. חפש את אורך היתר במשולש ' + m('3–4–5') + '; מרחק אינו שלילי.'); }
    }
    [4, 5, 7].forEach(function (v) { ctx.button(m(String(v)) + ' יחידות', function () { choose(v); }, { id: 'distance' + v, ghost: v !== 5, target: 'distance' + v }); });
  }
  function midpointScene(ctx) {
    var x = 2, y = 2, descending = false, done = false;
    ctx.draw(grid('midpointGrid', 5) + '<line x1="' + px(1) + '" y1="' + py(5) + '" x2="' + px(5) + '" y2="' + py(1) + '" stroke="' + PAL.dark + '" stroke-width="4"/>'
      + pointMark(1, 5, 'A', PAL.good) + pointMark(5, 1, 'B', PAL.main)
      + '<g id="midHandle" tabindex="0" role="button" aria-label="נקודה אם; הזז בעזרת מקשי החצים" style="cursor:grab"><circle r="30" fill="transparent"/><circle r="8" fill="' + PAL.warm + '" stroke="#fff" stroke-width="3"/></g>');
    var box = ctx.extra('<div class="sceneStrip"><b>מיקום הנקודה והכיוון של הקו</b><div dir="ltr" style="font-family:Secular One,sans-serif;font-size:18px" data-readout></div></div>'
      + '<div class="stepper" dir="ltr" aria-label="הזזת נקודת האמצע">'
      + [['Left', '←', 'שמאלה'], ['Right', '→', 'ימינה'], ['Up', '↑', 'למעלה'], ['Down', '↓', 'למטה']].map(function (a) {
        return '<button type="button" data-move="' + a[0] + '" aria-label="הזז את אם ' + a[2] + ' ביחידה אחת">' + a[1] + '</button>';
      }).join('') + '</div>');
    var handle = ctx.el('midHandle');
    function update(acted) {
      handle.setAttribute('transform', 'translate(' + px(x) + ' ' + py(y) + ')');
      handle.setAttribute('aria-label', 'נקודה אם ' + m(pair(x, y)) + '; הזז בעזרת מקשי החצים');
      box.querySelector('[data-readout]').textContent = 'A(1, 5)   B(5, 1)   M' + pair(x, y) + (descending ? '   הקו יורד' : '   בחר כיוון');
      ctx.caption('אמצע הקטע: ' + m('((1 + 5) ÷ 2, (5 + 1) ÷ 2)') + ' = ' + m('(3, 3)'));
      if (x === 3 && y === 3 && descending) {
        ctx.note('נכון: ' + m('Δy = 1 − 5 = −4') + ' ו־' + m('Δx = 5 − 1 = 4'), 'good');
        if (acted && !done) { done = true; ctx.sfx('correct'); ctx.burst(12); ctx.solved(); }
      } else if (x === 3 && y === 3) ctx.note('מצאת את האמצע ' + m('(3, 3)') + '. הקו יורד כי ' + m('Δy < 0') + ' כשהולכים ימינה; בחר „יורד”.');
      else if (descending) ctx.note('הקו אכן יורד: ' + m('Δy = −4') + ' כש־' + m('Δx = 4') + '. עכשיו מקם את אם בדיוק באמצע.');
      else ctx.note('חשב את ממוצע שיעורי ' + m('x') + ' ואת ממוצע שיעורי ' + m('y') + ', ואז בחר אם הקו עולה או יורד.');
    }
    function move(key) {
      if (key === 'Left') x = clamp(x - 1, -5, 5);
      if (key === 'Right') x = clamp(x + 1, -5, 5);
      if (key === 'Up') y = clamp(y + 1, -5, 5);
      if (key === 'Down') y = clamp(y - 1, -5, 5);
      ctx.sfx('tick'); update(true);
    }
    box.querySelectorAll('[data-move]').forEach(function (b) { b.addEventListener('click', function () { move(b.getAttribute('data-move')); }); });
    handle.addEventListener('keydown', function (ev) {
      var keys = { ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down' };
      if (!keys[ev.key]) return;
      ev.preventDefault(); move(keys[ev.key]);
    });
    ctx.drag(handle, { move: function (sx, sy) { x = clamp(Math.round((sx - OX) / UNIT), -5, 5); y = clamp(Math.round((OY - sy) / UNIT), -5, 5); update(false); }, end: function () { update(true); } });
    ctx.button('הקו יורד', function (b) { descending = true; b.setAttribute('aria-pressed', 'true'); update(true); }, { id: 'chooseDown', ghost: true, target: 'chooseDown' });
    ctx.button('הקו עולה', function () { descending = false; ctx.sfx('error'); ctx.note('כאן הקו יורד: כשמתקדמים ימינה מ־' + m('x = 1') + ' ל־' + m('x = 5') + ', יורדים מ־' + m('y = 5') + ' ל־' + m('y = 1') + '.'); }, { id: 'chooseUp', ghost: true });
    update(false);
  }
  var steps = [
    {
      mode: 'intro', tA: 'מסע במישור הקואורדינטות', sub: 'נמצא אמצע, אורך ושיפוע של קטעים בין נקודות.',
      tip: 'שלום, אני אליהו. במישור כל נקודה מספרת לנו קודם את המרחק האופקי ואז את האנכי.',
      emoji: '📍', eq: m('(x, y)'),
      note: 'נכיר ארבעה כלים: קוראים נקודה, מחשבים אמצע, מודדים מרחק ומוצאים שיפוע.',
      cue: 'מוכנים לצאת לדרך?', btn: 'מתחילים ←'
    },
    {
      mode: 'scene', tA: 'מה השתנה בין הנקודות?', sub: 'A' + m('(1, 2)') + ' קבועה. הזז את B אל ' + m('(5, 5)') + ' ומצא את ההפרשים.',
      tip: 'הפרידו בין התנועה האופקית לשינוי בגובה: כל אחד שייך לקואורדינטה אחרת.',
      aspect: [W, H], alt: 'רשת קואורדינטות עם נקודה איי באחת שתיים ונקודה בי הניתנת להזזה; מוצגים הפרשי איקס ווואי',
      cue: 'הזיזו את הנקודה בגרירה, בכפתורים או בחיצים עד B(5, 5).', cueDone: 'מצאתם Δx = 4 ו־Δy = 3. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'deltaHandle', text: 'אפשר להזיז את בי ימינה ולמעלה בכפתורים, בחיצים או בגרירה.' }, setup: sceneOne
    },
    {
      mode: 'quiz', tA: 'איפה אמצע הקטע?', sub: 'מצאו את האמצע בין ' + m('(2, 4)') + ' ל־' + m('(6, 8)') + '.',
      tip: 'חשבו בנפרד את ממוצע שיעורי איקס ואת ממוצע שיעורי וואי.', btn: 'המשך ←',
      win: 'נכון: אמצע מתקבל מממוצע שני שיעורי איקס וממוצע שני שיעורי וואי.', wrongSay: 'אל תחברו את כל המספרים יחד; חשבו ממוצע לכל ציר בנפרד.',
      opts: [
        { t: m('(4, 6)'), c: true, f: m('(2 + 6) ÷ 2 = 4') + ' וגם ' + m('(4 + 8) ÷ 2 = 6') + '.' },
        { t: m('(8, 12)'), f: 'חיברת את שיעורי הקצוות אך שכחת לחלק כל סכום בשתיים.' },
        { t: m('(4, 4)'), f: 'שיעור איקס נכון, אך גם שיעור וואי הוא ממוצע: ' + m('(4 + 8) ÷ 2') + '.' },
        { t: m('(6, 4)'), f: 'המספרים חושבו בערך, אך הסדר התחלף. קודם ממוצע איקס, אחר כך ממוצע וואי.' }
      ],
      hints: ['חשבו שני ממוצעים נפרדים, אחד לכל קואורדינטה.', m('(2 + 6) ÷ 2') + ' נותן את שיעור האיקס.', 'ממוצעי הקואורדינטות הם ארבע ושש, לפי הסדר.' ]
    },
    {
      mode: 'scene', tA: 'המרחק הוא אורך', sub: 'בקטע AB ההפרש האופקי הוא ' + m('3') + ' והאנכי ' + m('4') + '. מצאו את אורך היתר.',
      tip: 'המרחק בין שתי נקודות הוא אורך הקטע הישר. במשולש ישר־זווית אפשר להיעזר בשלשה מוכרת.',
      aspect: [W, H], alt: 'קטע בין נקודות במישור עם משולש ישר זווית שניצביו שלוש וארבע',
      cue: 'בחרו את אורך היתר; מרחק אינו שלילי.', cueDone: 'היתר באורך חמש יחידות. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'distance5', text: 'זהו משולש ישר־זווית בעל ניצבים שלוש וארבע; חפשו את היתר.' }, setup: distanceScene
    },
    {
      mode: 'quiz', tA: 'מה השיפוע?', sub: 'בין ' + m('(1, 1)') + ' ל־' + m('(3, 5)') + ', מהו השיפוע?',
      tip: 'שיפוע הוא השינוי בוואי חלקי השינוי באיקס, באותו סדר בין הנקודות.', btn: 'המשך ←',
      win: 'מצוין: עלייה של ארבע ביחס לריצה של שתיים נותנת שיפוע שתיים.', wrongSay: 'בדקו מי המונה ומי המחלק, וחשבו את שני ההפרשים באותו סדר.',
      opts: [
        { t: m('−2'), f: 'הגודל נכון, אבל סימן השינוי חיובי: שתי הנקודות עולות כשמתקדמים ימינה.' },
        { t: m('4'), f: 'זהו השינוי בוואי בלבד. חלקו אותו גם בשינוי באיקס.' },
        { t: m('½'), f: 'הפכתם את היחס. בשיפוע מחלקים שינוי וואי בשינוי איקס.' },
        { t: m('2'), c: true, f: m('(5 − 1) ÷ (3 − 1) = 4 ÷ 2 = 2') + '.' }
      ],
      hints: ['מצאו תחילה את שני ההפרשים בין הנקודות.', m('Δy = 5 − 1 = 4') + ' ו־' + m('Δx = 3 − 1 = 2') + '.', 'חלקו את שינוי וואי בשינוי איקס: ארבע חלקי שתיים.' ]
    },
    {
      mode: 'scene', tA: 'אמצע על קו יורד', sub: 'A' + m('(1, 5)') + ' ו־B' + m('(5, 1)') + ' מחוברות. בחרו כיוון ומקמו את M באמצע.',
      tip: 'סימן השינוי באנכית יחסית להתקדמות ימינה מלמד אם הקו עולה או יורד.',
      aspect: [W, H], alt: 'קו יורד בין אחת חמש לחמש אחת; נקודה אם ניתנת להזזה אל האמצע שלוש שלוש',
      cue: 'בחרו „יורד” והזיזו את M אל (3, 3) בגרירה, בכפתורים או בחיצים.', cueDone: 'הקו יורד והאמצע הוא M(3, 3). הצלחתם! ←', btn: 'המשך ←',
      nudge: { target: 'chooseDown', text: 'הקו יורד: הולכים ימינה והערך האנכי קטן. לאחר מכן מקמו את הנקודה באמצע.' }, setup: midpointScene
    },
    {
      mode: 'quiz', tA: 'באיזה רביע הנקודה?', sub: 'הנקודה היא ' + m('(−2, 4)') + '.',
      tip: 'הסימן של איקס קובע ימין או שמאל; הסימן של וואי קובע למעלה או למטה.', btn: 'המשך ←',
      win: 'בדיוק: איקס שלילי הוא שמאלה, וואי חיובי הוא למעלה.', wrongSay: 'קראו כל סימן בנפרד ואל תחליפו בין הצירים.',
      opts: [
        { t: 'רביע שני', c: true, f: 'איקס שלילי ווואי חיובי מציבים את הנקודה ברביע השני.' },
        { t: 'רביע ראשון', f: 'ברביע הראשון שני השיעורים חיוביים; כאן איקס שלילי.' },
        { t: 'רביע שלישי', f: 'ברביע השלישי שני השיעורים שליליים; כאן וואי חיובי.' },
        { t: 'רביע רביעי', f: 'ברביע הרביעי איקס חיובי ווואי שלילי; כאן הסימנים הפוכים.' }
      ],
      hints: ['הסימן הראשון הוא שלילי והשני חיובי.', 'שלילי באיקס פירושו שמאלה; חיובי בוואי פירושו למעלה.', 'שמאלה ולמעלה נמצאים ברביע השני.' ]
    },
    {
      mode: 'quiz', tA: 'מה קורה כשההפרש האופקי אפס?', sub: 'אם ' + m('Δx = 0') + ', מה נכון על הקו והשיפוע?',
      tip: 'דמיינו שתי נקודות שנמצאות זו מעל זו, בלי תנועה ימינה או שמאלה.', btn: 'לסיכום ←',
      win: 'נכון: קו אנכי דורש חלוקה באפס, ולכן השיפוע אינו מוגדר.', wrongSay: 'זכרו שהשיפוע מחלק את שינוי וואי בשינוי איקס.',
      opts: [
        { t: 'הקו אופקי והשיפוע אפס', f: 'קו אופקי מתקבל כאשר דווקא ' + m('Δy = 0') + ', לא כאשר אין שינוי באיקס.' },
        { t: 'הקו אנכי והשיפוע אינו מוגדר', f: 'נכון: אין תנועה אופקית, ולכן הקו אנכי; חלוקה באפס אינה מוגדרת.', c: true },
        { t: 'הקו אנכי והשיפוע אפס', f: 'הכיוון האנכי נכון, אבל שיפוע אפס מתאים לקו אופקי.' },
        { t: 'הקו עולה והשיפוע אחת', f: 'בלי שינוי באיקס אין יחס מספרי מוגדר; הקו אנכי.' }
      ],
      hints: ['שיפוע מחושב על ידי חלוקת שינוי וואי בשינוי איקס.', m('Δx = 0') + ' פירושו שאין תזוזה ימינה או שמאלה.', 'הקו אנכי, וחלוקה באפס אינה מוגדרת.' ]
    },
    {
      mode: 'finish', tA: 'סיימתם מסע במישור', sub: 'נקודות, אמצע, מרחק ושיפוע — הכלים שלכם למישור הקואורדינטות.',
      tip: 'כל הכבוד! חיברתם בין זוגות סדורים לבין התכונות של הקווים והקטעים שהם יוצרים.', cue: 'אפשר להפעיל את מכונת התרגול או לשחק שוב.', btn: 'משחק חדש ↻',
      finalLead: 'ארבעה כללים לזכור:',
      formula: m('(x, y)') + ' · אמצע הוא ממוצע הקואורדינטות · שיפוע: ' + m('Δy ÷ Δx') + ' · מרחק ' + m('≥ 0')
    }
  ];
  var pairs = [
    { ax: -2, ay: 0, bx: 2, by: 4 },
    { ax: 1, ay: -3, bx: 5, by: 1 },
    { ax: -3, ay: 4, bx: 3, by: -2 },
    { ax: -2, ay: -4, bx: 2, by: 4 },
    { ax: -2, ay: 1, bx: 4, by: 1 }
  ];
  function bonus(box) {
    box.innerHTML = '<div class="bTitle">מכונת האמצע והשיפוע</div><div class="bSub">גלגלו זוג נקודות חדש; בכל סיבוב מוצגים החישובים.</div>'
      + '<div class="bForms" data-points></div><div class="stepper" dir="ltr"><div class="unit"><bdi class="math var">Δx</bdi><bdi class="var math" data-dx></bdi></div>'
      + '<div class="unit"><bdi class="math var">Δy</bdi><bdi class="var math" data-dy></bdi></div></div>'
      + '<div class="bChip" data-mid></div><div class="bOk" data-slope></div><button type="button" class="bDice">גלגלו זוג חדש</button>';
    var index = 0;
    function render() {
      var p = pairs[index], dx = p.bx - p.ax, dy = p.by - p.ay;
      var mx = (p.ax + p.bx) / 2, my = (p.ay + p.by) / 2;
      box.querySelector('[data-points]').textContent = 'A' + pair(p.ax, p.ay) + '   B' + pair(p.bx, p.by) + ' · ממוצע לכל ציר בנפרד';
      box.querySelector('[data-dx]').textContent = num(dx);
      box.querySelector('[data-dy]').textContent = num(dy);
      box.querySelector('[data-mid]').textContent = 'M' + pair(mx, my);
      box.querySelector('[data-slope]').textContent = 'שיפוע: ' + m('Δy ÷ Δx') + ' = ' + m(num(dy) + ' ÷ ' + num(dx) + ' = ' + num(dy / dx));
    }
    box.querySelector('.bDice').addEventListener('click', function () { index = (index + 1) % pairs.length; render(); });
    render();
  }
  window.NoamGame.boot({
    slug: 'analytic-geometry-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'אמצע קטע', math: 'ממוצעי x ו־y' },
      { step: 4, name: 'שיפוע', math: 'Δy ÷ Δx' },
      { step: 6, name: 'קריאת סימני נקודה', math: '(−2, 4)' },
      { step: 7, name: 'קו אנכי ושיפוע', math: 'Δx = 0' }
    ],
    bonus: { label: 'מכונת תרגול', closeLabel: 'סגור תרגול', hint: 'גלגלו זוג נקודות וחפשו את האמצע והשיפוע.', setup: bonus }
  });
}());
