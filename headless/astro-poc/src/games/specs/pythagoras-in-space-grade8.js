/** נושא 54: פיתגורס במרחב — בונים משולש ישר־זווית בתוך תיבה, ואז מחשבים. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var P = window.NoamGame.palette;
  var W = 402, H = 350;
  var GOOD = '#1d7a46';
  // Schematic oblique box. Letters: base A B C D, top A2 B2 C2 D2 (shown as A′ B′ C′).
  var V = {
    A: [40, 240], B: [190, 240], C: [280, 180], D: [130, 180],
    A2: [40, 140], B2: [190, 140], C2: [280, 80], D2: [130, 80]
  };
  var NAMES = { A: 'A', B: 'B', C: 'C', A2: 'A′', B2: 'B′', C2: 'C′' };
  var SOLID = [['A', 'B'], ['B', 'C'], ['A', 'A2'], ['B', 'B2'], ['C', 'C2'], ['A2', 'B2'], ['B2', 'C2'], ['A2', 'D2'], ['D2', 'C2']];
  var HIDDEN = [['A', 'D'], ['D', 'C'], ['D', 'D2']];
  var TRACK_L = 50, TRACK_R = 350, TRACK_Y = 312;
  function clamp(n, low, high) { return Math.max(low, Math.min(high, Math.round(n))); }
  function txt(id, x, y, size, anchor, body, colour) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" direction="ltr" text-anchor="' + (anchor || 'middle')
      + '" font-family="Secular One, sans-serif" font-size="' + size + '" fill="' + (colour || P.ink)
      + '" stroke="#fff" stroke-width="4" paint-order="stroke">' + (body || '') + '</text>';
  }
  function seg(a, b, colour, width, dashed) {
    return '<line x1="' + V[a][0] + '" y1="' + V[a][1] + '" x2="' + V[b][0] + '" y2="' + V[b][1] + '" stroke="' + colour
      + '" stroke-width="' + width + '" stroke-linecap="round"' + (dashed ? ' stroke-dasharray="6 5"' : '') + '/>';
  }
  function accessStyle() {
    return '<style>#sceneSvg [role="slider"]:focus-visible{outline:none}#sceneSvg [role="slider"]:focus-visible .ps-focus{stroke:#b45309;stroke-width:5}#sceneExtra button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #b45309;outline-offset:3px}</style>';
  }
  function sceneButton(ctx, id, text, action, ghost) {
    var node = ctx.button(text, action, { id: id, ghost: !!ghost });
    node.setAttribute('tabindex', '0');
    node.setAttribute('aria-label', text);
    node.style.minWidth = '44px';
    node.style.minHeight = '48px';
    node.style.maxWidth = '100%';
    ctx.register(id, node);
    return node;
  }
  function triangleOptions(kind) {
    var nonRight = { pts: ['A', 'C', 'B2'], hyp: null, text: 'משולש A C B′', ok: false,
      f: 'במשולש הזה אין זווית ישרה: אין בו שני קטעים הניצבים זה לזה באותו קודקוד. בלי זווית ישרה אי אפשר להשתמש בפיתגורס. חפשו קודם את הזווית הישרה על הגוף.' };
    if (kind === 'floor') {
      return [
        { pts: ['A', 'B', 'C'], hyp: ['A', 'C'], text: 'משולש ABC על הרצפה, היתר AC', ok: true,
          f: 'נכון: על הרצפה הזווית ב־B ישרה, בין AB ל־BC. היתר AC מולה, ולכן d² = a² + b².' },
        { pts: ['A', 'B', 'C'], hyp: ['A', 'B'], text: 'משולש ABC על הרצפה, היתר AB', ok: false,
          f: 'AB נוגעת ב־B, שבו הזווית ישרה, ולכן היא ניצב. היתר הוא AC, הצלע שמול הזווית הישרה.' },
        nonRight
      ];
    }
    return [
      { pts: ['A', 'C', 'C2'], hyp: ['A', 'C2'], text: 'משולש A C C′, היתר AC′', ok: true,
        f: 'נכון: הקטע CC′ אנכי לרצפה, ולכן ניצב ל־AC. הניצבים הם AC ו־CC′, והיתר הוא האלכסון AC′.' },
      { pts: ['A', 'C', 'C2'], hyp: ['A', 'C'], text: 'משולש A C C′, היתר AC', ok: false,
        f: 'AC נוגעת ב־C, שבו הזווית ישרה, ולכן היא ניצב. היתר הוא AC′, מול הזווית הישרה.' },
      nonRight
    ];
  }
  function boxScene(cfg) {
    return function (ctx) {
      var vals = {}, sel = 0, pick = -1, done = false;
      var opts = triangleOptions(cfg.kind);
      cfg.controls.forEach(function (c) { vals[c.k] = c.init; });
      var fixed = cfg.fixed;
      function all() { var o = {}; Object.keys(fixed).forEach(function (k) { o[k] = fixed[k]; }); Object.keys(vals).forEach(function (k) { o[k] = vals[k]; }); return o; }
      ctx.extra('<div class="sceneStrip"><b>' + cfg.title + '</b><div>' + cfg.help
        + ' אפשר לגרור את הידית הכחולה, ללחוץ על כפתורי הבחירה, ההקטנה וההגדלה, או להשתמש במקלדת: Tab לידית, חיצים לשינוי, Enter או Space לבדיקה.</div></div>');
      ctx.svg.setAttribute('role', 'group');
      ctx.draw(accessStyle() + '<g id="psBox"></g>'
        + '<line x1="' + TRACK_L + '" y1="' + TRACK_Y + '" x2="' + TRACK_R + '" y2="' + TRACK_Y + '" stroke="' + P.line + '" stroke-width="6" stroke-linecap="round"/>'
        + '<g id="psHandle" tabindex="0" role="slider" aria-label="ידית הערך הנבחר" aria-valuemin="0" aria-valuemax="10" aria-valuenow="0" style="cursor:grab">'
        + '<circle r="40" fill="transparent"/><circle class="ps-focus" r="17" fill="none" stroke="transparent" stroke-width="4"/>'
        + '<circle r="10" fill="' + P.main + '" stroke="#fff" stroke-width="3"/></g>');
      var handle = ctx.el('psHandle');
      var selButtons = cfg.controls.map(function (c, i) {
        return sceneButton(ctx, 'ps-sel-' + i, 'בחרו לשינוי: ' + c.label, function () { if (!done) { sel = i; render(); } }, true);
      });
      sceneButton(ctx, 'ps-minus', 'הקטינו את הערך הנבחר באחת', function () { setVal(vals[cfg.controls[sel].k] - 1); }, true);
      sceneButton(ctx, 'ps-plus', 'הגדילו את הערך הנבחר באחת', function () { setVal(vals[cfg.controls[sel].k] + 1); }, true);
      var triButtons = opts.map(function (o, i) {
        return sceneButton(ctx, 'ps-tri-' + i, 'סמנו: ' + o.text, function () { choose(i); }, true);
      });
      sceneButton(ctx, 'ps-check', 'בדקו', check);
      function render() {
        var c = cfg.controls[sel], v = all(), s = '';
        if (pick >= 0) {
          var o = opts[pick];
          s += '<polygon points="' + o.pts.map(function (n) { return V[n].join(','); }).join(' ') + '" fill="' + (o.ok ? '#bfe9cf' : '#fde0b4') + '" fill-opacity=".75"/>';
        }
        HIDDEN.forEach(function (e) { s += seg(e[0], e[1], P.line, 2.5, true); });
        SOLID.forEach(function (e) { s += seg(e[0], e[1], P.ink, 3.5); });
        if (pick >= 0 && opts[pick].hyp) s += seg(opts[pick].hyp[0], opts[pick].hyp[1], opts[pick].ok ? GOOD : '#b45309', 5);
        Object.keys(NAMES).forEach(function (n) {
          s += txt('', V[n][0] + (n === 'A' || n === 'A2' ? -14 : 16), V[n][1] + (n.length > 1 ? -8 : 18), 17, 'middle', NAMES[n]);
        });
        var lab = cfg.lab(v);
        s += txt('', 115, 266, 18, 'middle', lab.a) + txt('', 262, 228, 18, 'middle', lab.b) + txt('', 16, 198, 18, 'middle', lab.h)
          + txt('', 170, 198, 16, 'middle', lab.d) + txt('', 220, 118, 16, 'middle', lab.D);
        s += txt('', 201, 30, 17, 'middle', cfg.eq(v));
        ctx.el('psBox').innerHTML = s;
        var pos = TRACK_L + (v[c.k] - c.min) / (c.max - c.min) * (TRACK_R - TRACK_L);
        handle.setAttribute('transform', 'translate(' + pos + ' ' + TRACK_Y + ')');
        handle.setAttribute('aria-valuemin', String(c.min));
        handle.setAttribute('aria-valuemax', String(c.max));
        handle.setAttribute('aria-valuenow', String(v[c.k]));
        handle.setAttribute('aria-valuetext', c.label + ' ' + v[c.k] + (c.type === 'dim' ? '' : '; ריבועו ' + (v[c.k] * v[c.k])));
        handle.setAttribute('aria-label', 'ידית: ' + c.label);
        selButtons.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === sel)); });
        triButtons.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === pick)); });
        ctx.svg.setAttribute('aria-label', cfg.alt + ' הערך הנבחר: ' + c.label + ' ' + v[c.k] + '.');
        ctx.caption(cfg.cap(v));
      }
      function setVal(n) {
        if (done) return;
        var c = cfg.controls[sel];
        vals[c.k] = clamp(n, c.min, c.max);
        render();
        ctx.note(c.label + ' = ' + m(String(vals[c.k])) + '. ' + cfg.live(all()));
      }
      function choose(i) {
        if (done) return;
        pick = i; render();
        ctx.note('סימנתם: ' + opts[i].text + '. בדקו שיש בו זווית ישרה ושהיתר מולה.');
      }
      function check() {
        if (done) return;
        var v = all(), i;
        for (i = 0; i < cfg.controls.length; i++) {
          var c = cfg.controls[i], ok = c.type === 'len' ? v[c.k] * v[c.k] === c.t(v) : v[c.k] === c.t(v);
          if (!ok) {
            ctx.sfx('error');
            sel = i; render();
            ctx.note(c.type === 'dim' ? 'כוונו את ' + c.label + ' ל־' + m(String(c.t(v))) + ', כפי שנתון.'
              : c.label + ' = ' + m(String(v[c.k])) + ' אינו מתאים. ' + c.tip);
            return;
          }
        }
        if (pick < 0) { ctx.sfx('error'); ctx.note('סמנו קודם את המשולש ישר־הזווית שבתוך הגוף, ורק אז בדקו.'); return; }
        if (!opts[pick].ok) { ctx.sfx('error'); ctx.note(opts[pick].f); return; }
        done = true;
        ctx.note(opts[pick].f + ' ' + cfg.win, 'good');
        ctx.solved();
        ctx.sfx('correct');
        ctx.say(cfg.say, { mood: 'happy' });
      }
      handle.addEventListener('keydown', function (ev) {
        var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
        var c = cfg.controls[sel];
        if (delta) { ev.preventDefault(); setVal(vals[c.k] + delta); }
        else if (ev.key === 'Home') { ev.preventDefault(); setVal(c.min); }
        else if (ev.key === 'End') { ev.preventDefault(); setVal(c.max); }
        else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); check(); }
      });
      ctx.drag(handle, {
        move: function (x) {
          var c = cfg.controls[sel];
          setVal(c.min + (x - TRACK_L) / (TRACK_R - TRACK_L) * (c.max - c.min));
        },
        end: check
      });
      render();
      ctx.note(cfg.start);
    };
  }
  var faceScene = boxScene({
    kind: 'floor', fixed: { h: 12 },
    title: 'אלכסון פאה: הרצפה של התיבה',
    help: 'כוונו את מקצועות הבסיס a ו־b ל־6 ול־8, בחרו את המשולש בתוך הרצפה, וכוונו את האלכסון d.',
    controls: [
      { k: 'a', label: 'מקצוע a', type: 'dim', min: 1, max: 12, init: 3, t: function () { return 6; } },
      { k: 'b', label: 'מקצוע b', type: 'dim', min: 1, max: 12, init: 4, t: function () { return 8; } },
      { k: 'd', label: 'אלכסון הבסיס d', type: 'len', min: 1, max: 15, init: 5, t: function (v) { return v.a * v.a + v.b * v.b; },
        tip: 'מרבעים את הניצבים ומחברים: ריבוע d חייב להיות שווה לסכום הריבועים.' }
    ],
    lab: function (v) { return { a: 'a = ' + v.a, b: 'b = ' + v.b, h: '', d: 'd = ' + v.d, D: '' }; },
    eq: function (v) { return 'a² + b² = ' + (v.a * v.a + v.b * v.b) + '   d² = ' + (v.d * v.d); },
    cap: function (v) { return 'היעד: ' + m('d² = a² + b²') + '. כרגע ' + m(v.a + '² + ' + v.b + '² = ' + (v.a * v.a + v.b * v.b)) + ' ו־' + m('d² = ' + v.d * v.d) + '.'; },
    live: function (v) { return 'סכום ריבועי הבסיס ' + m(String(v.a * v.a + v.b * v.b)) + ', וריבוע d ' + m(String(v.d * v.d)) + '.'; },
    alt: 'תיבה סכמטית. על הרצפה משולש ישר־זווית ABC עם זווית ישרה ב־B; האלכסון AC הוא היתר.',
    start: 'בתיבה מחפשים משולש ישר־זווית "נסתר". הרצפה היא מלבן: מצאו את הזווית הישרה בין שתי צלעות שנפגשות.',
    win: 'כך ' + m('d² = 6² + 8² = 36 + 64 = 100') + ', ולכן ' + m('d = 10') + '.',
    say: 'מצאת את המשולש על הרצפה. עכשיו נעלה אותו לגובה!'
  });
  var spaceScene = boxScene({
    kind: 'space', fixed: { a: 6, b: 8, d: 10 },
    title: 'אלכסון התיבה: משולש שני',
    help: 'לבסיס 6 · 8 כבר יש d = 10. כוונו את הגובה h ל־24, סמנו את המשולש השני וכוונו את האלכסון D.',
    controls: [
      { k: 'h', label: 'גובה h', type: 'dim', min: 1, max: 30, init: 10, t: function () { return 24; } },
      { k: 'D', label: 'אלכסון התיבה D', type: 'len', min: 1, max: 30, init: 10, t: function (v) { return v.d * v.d + v.h * v.h; },
        tip: 'הניצבים הם d = 10 והגובה h. מחברים את הריבועים של שניהם, ולא את האורכים.' }
    ],
    lab: function (v) { return { a: '6', b: '8', h: 'h = ' + v.h, d: 'd = 10', D: 'D = ' + v.D }; },
    eq: function (v) { return '10² + h² = ' + (100 + v.h * v.h) + '   D² = ' + (v.D * v.D); },
    cap: function (v) { return 'היעד: ' + m('D² = d² + h²') + '. כרגע ' + m('10² + ' + v.h + '² = ' + (100 + v.h * v.h)) + ' ו־' + m('D² = ' + v.D * v.D) + '.'; },
    live: function (v) { return 'סכום הריבועים ' + m(String(100 + v.h * v.h)) + ', וריבוע D ' + m(String(v.D * v.D)) + '.'; },
    alt: 'תיבה סכמטית עם בסיס 6 ו־8, אלכסון בסיס AC באורך 10 וגובה. המשולש A C C′ ישר־זווית ב־C; היתר שלו הוא אלכסון התיבה AC′.',
    start: 'האלכסון AC כבר חושב. הוא אופקי על הרצפה, והקטע CC′ אנכי, כך שביניהם יש זווית ישרה.',
    win: 'כך ' + m('D² = 10² + 24² = 100 + 576 = 676') + ', ולכן ' + m('D = 26') + '. בקצרה: ' + m('D² = a² + b² + h² = 36 + 64 + 576') + '.',
    say: 'אלכסון התיבה הוא 26. שני משולשים ישרי־זווית ברצף!'
  });
  var irrationalScene = boxScene({
    kind: 'space', fixed: { a: 2, b: 3, h: 6 },
    title: 'לא מעגלים באמצע',
    help: 'בתיבה 2 · 3 · 6 מצאו קודם את ריבוע אלכסון הבסיס, בלי לעגל, ואחר כך את D. סמנו את המשולש השני.',
    controls: [
      { k: 'q', label: 'ריבוע אלכסון הבסיס', type: 'dim', min: 1, max: 40, init: 5, t: function () { return 13; } },
      { k: 'D', label: 'אלכסון התיבה D', type: 'len', min: 1, max: 12, init: 5, t: function (v) { return v.q + 36; },
        tip: 'ממשיכים עם הריבוע 13 כפי שהוא: מוסיפים 6², ואז לוקחים שורש.' }
    ],
    lab: function (v) { return { a: '2', b: '3', h: '6', d: 'd² = ' + v.q, D: 'D = ' + v.D }; },
    eq: function (v) { return 'd² = 4 + 9 = 13   D² = ' + (v.q + 36) + '   (D = ' + v.D + ')'; },
    cap: function (v) { return 'כרגע ' + m('d² = ' + v.q) + ', ' + m('d² + 6² = ' + (v.q + 36)) + ' ו־' + m('D² = ' + v.D * v.D) + '.'; },
    live: function (v) { return m('d² + 6² = ' + (v.q + 36)) + ', וריבוע D ' + m(String(v.D * v.D)) + '.'; },
    alt: 'תיבה סכמטית 2 · 3 · 6. ריבוע אלכסון הבסיס אינו ריבוע שלם, ובכל זאת ממשיכים איתו למשולש A C C′ שהיתר שלו AC′.',
    start: 'אלכסון הבסיס אינו מספר שלם. אין צורך לעגל אותו: מחזיקים את הריבוע ומוסיפים את ריבוע הגובה.',
    win: 'כך ' + m('d² = 4 + 9 = 13') + ', ואז ' + m('D² = 13 + 36 = 49') + ' ולכן ' + m('D = 7') + '.',
    say: 'ריבוע ביניים אחד, ובסוף מספר שלם. עבודה נקייה!'
  });
  var missingScene = boxScene({
    kind: 'space', fixed: { a: 12, b: 16, D: 29 },
    title: 'מחפשים מקצוע חסר',
    help: 'בבסיס 12 · 16 האלכסון בתיבה הוא 29. כוונו את d ואחר כך את הגובה h, וסמנו את המשולש.',
    controls: [
      { k: 'd', label: 'אלכסון הבסיס d', type: 'len', min: 1, max: 30, init: 10, t: function () { return 400; },
        tip: 'בבסיס ' + '12 · 16' + ': מחברים את ריבועי המקצועות ולוקחים שורש.' },
      { k: 'h', label: 'גובה h', type: 'len', min: 1, max: 30, init: 10, t: function (v) { return 841 - v.d * v.d; },
        tip: 'כאן היתר ידוע (29), ולכן h² מתקבל מחיסור: ריבוע היתר פחות ריבוע d.' }
    ],
    lab: function (v) { return { a: '12', b: '16', h: 'h = ' + v.h, d: 'd = ' + v.d, D: 'D = 29' }; },
    eq: function (v) { return 'd² + h² = ' + (v.d * v.d + v.h * v.h) + '   29² = 841'; },
    cap: function (v) { return 'היעד: ' + m('h² = 29² − d²') + '. כרגע ' + m('d² + h² = ' + (v.d * v.d + v.h * v.h)) + ', והיעד ' + m('841') + '.'; },
    live: function (v) { return m('d² + h² = ' + (v.d * v.d + v.h * v.h)) + ' לעומת ' + m('29² = 841') + '.'; },
    alt: 'תיבה סכמטית עם בסיס 12 ו־16 ואלכסון תיבה 29. המשולש A C C′ ישר־זווית ב־C; היתר שלו 29, ואחד הניצבים הוא אלכסון הבסיס.',
    start: 'הפעם היתר ידוע (29) ודרוש ניצב. קודם מוצאים את אלכסון הבסיס, ואז מחסרים.',
    win: 'כך ' + m('d = 20') + ' ו־' + m('h² = 29² − 20² = 841 − 400 = 441') + ', ולכן ' + m('h = 21') + '.',
    say: 'חיסור ריבועים מצא את הגובה: 21.'
  });
  var steps = [
    {
      mode: 'intro', tA: 'פיתגורס במרחב — הסרגל הארוך בקופסה',
      sub: 'קופסת מתנה 3 · 4 · 12 ס״מ. מה אורך הסרגל הארוך ביותר שנכנס בה?',
      tip: 'שלום, אני אליהו. הסרגל הארוך ביותר הוא אלכסון התיבה. נחפש משולש ישר־זווית בתוך הקופסה. קודם נשערו מספר.',
      emoji: '🎁', eq: m('D² = a² + b² + h²'),
      note: 'שערו אורך לפני החישוב. אלכסון הוא קטע ישר, לא דרך לאורך הקצוות. נבנה בתוך התיבה משולש ישר־זווית, ואז נחשב.',
      cue: 'נבנה משולש בתוך הגוף ונחשב', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'אלכסון פאה — המשולש על הרצפה',
      sub: 'בונים משולש בתוך התיבה. בחרו ערך בכפתורים, שנו בגרירה, בכפתורי הקטנה והגדלה או בחיצים; Enter או Space לבדיקה.',
      tip: 'הרצפה מלבן. בין AB ל־BC הזווית ישרה, והיתר AC הוא אלכסון הרצפה.',
      aspect: [W, H], alt: 'תיבה סכמטית עם משולש ישר־זווית ABC על הרצפה; AC הוא האלכסון.',
      cue: 'כוונו 6 ו־8, סמנו משולש וחשבו d', cueDone: 'אלכסון הבסיס חושב: d = 10', btn: 'המשך ←',
      nudge: { target: 'ps-tri-0', text: 'סמנו את המשולש שעל הרצפה והיתר AC, וכוונו את d כך שריבועו 100.' }, setup: faceScene
    },
    {
      mode: 'scene', tA: 'אלכסון התיבה — משולש שני',
      sub: 'מוסיפים גובה 24. בחרו ערך בכפתורים, שנו בגרירה, בכפתורים או בחיצים, וסמנו את המשולש השני.',
      tip: 'AC מונח על הרצפה ו־CC′ אנכי. ביניהם זווית ישרה, והיתר הוא AC′.',
      aspect: [W, H], alt: 'תיבה סכמטית עם משולש ישר־זווית A C C′ שהיתר שלו הוא אלכסון התיבה AC′.',
      cue: 'כוונו h = 24, סמנו משולש וחשבו D', cueDone: 'אלכסון התיבה חושב: D = 26', btn: 'המשך ←',
      nudge: { target: 'ps-tri-0', text: 'סמנו את המשולש A C C′ עם היתר AC′, וכוונו את D כך שריבועו 676.' }, setup: spaceScene
    },
    {
      mode: 'quiz', tA: 'אלכסון התיבה 6 · 8 · 24',
      sub: 'במשולש ישר־זווית בתוך תיבה שמקצועותיה ' + m('6, 8, 24') + ' ס״מ: מה אורך אלכסון התיבה?',
      tip: 'אלכסון הבסיס קודם, אחר כך אלכסון התיבה. מחברים ריבועים.',
      btn: 'המשך ←', win: 'נכון. 36 ועוד 64 ועוד 576 הם 676; השורש הוא 26.',
      wrongSay: 'אלכסון הוא קטע, לא דרך לאורך הקצוות; ריבועים מחברים.',
      opts: [
        { t: m('26') + ' ס״מ', c: true, f: 'נכון: ' + m('D² = 6² + 8² + 24² = 36 + 64 + 576 = 676') + ', ולכן ' + m('D = 26') + '.' },
        { t: m('38') + ' ס״מ', f: 'זהו הסכום ' + m('6 + 8 + 24 = 38') + '. אלכסון הוא קטע ישר ולא דרך לאורך הקצוות; ריבועים מחברים, אורכים לא.' },
        { t: m('10') + ' ס״מ', f: 'זהו אלכסון הבסיס בלבד. עצרתם אחרי המשולש הראשון ושכחתם את הגובה 24.' },
        { t: m('√124') + ' ס״מ', f: 'חישבתם ' + m('36 + 64 + 24 = 124') + ' ושכחתם לרבע את 24. הגובה נכנס כ־' + m('24² = 576') + '.' }
      ],
      hints: ['חפשו משולש ישר־זווית: אלכסון הבסיס והגובה הם הניצבים.', 'היתר מחפשים בחיבור ריבועים: ' + m('D² = d² + h²') + '.']
    },
    {
      mode: 'scene', tA: 'אלכסון לא שלם — לא מעגלים',
      sub: 'תיבה 2 · 3 · 6. בחרו ערך בכפתורים, שנו בגרירה, בכפתורים או בחיצים, וסמנו משולש.',
      tip: 'ריבוע אלכסון הבסיס הוא 13 ואינו ריבוע שלם. ממשיכים איתו כמו שהוא.',
      aspect: [W, H], alt: 'תיבה סכמטית 2 · 3 · 6 עם משולש A C C′. ריבוע אלכסון הבסיס אינו ריבוע שלם.',
      cue: 'מצאו d² = 13 ואז D', cueDone: 'D חושב בלי עיגול: D = 7', btn: 'המשך ←',
      nudge: { target: 'ps-tri-0', text: 'כוונו d² = 13, אחר כך D = 7, וסמנו את המשולש הנכון.' }, setup: irrationalScene
    },
    {
      mode: 'quiz', tA: 'אלכסון התיבה 2 · 3 · 6',
      sub: 'בתיבה שמקצועותיה ' + m('2, 3, 6') + ' ס״מ: מה אלכסון התיבה?',
      tip: 'ממשיכים עם ריבוע אלכסון הבסיס ולא מעגלים. אחר כך מוסיפים את ריבוע הגובה.',
      btn: 'המשך ←', win: 'נכון. 4 ועוד 9 ועוד 36 הם 49; השורש הוא 7.',
      wrongSay: 'חברו את הריבועים של שלושת המקצועות ואחר כך קחו שורש.',
      opts: [
        { t: m('7') + ' ס״מ', c: true, f: 'נכון: ' + m('D² = 4 + 9 + 36 = 49') + ', ולכן ' + m('D = 7') + '.' },
        { t: m('11') + ' ס״מ', f: 'זהו הסכום ' + m('2 + 3 + 6 = 11') + '. אלכסון אינו דרך לאורך הקצוות, והיתר קצר מסכום המקצועות.' },
        { t: m('√13') + ' ס״מ', f: 'זהו אלכסון הבסיס בלבד: ' + m('d² = 4 + 9 = 13') + '. עדיין צריך לחבר ' + m('6² = 36') + '.' },
        { t: m('√78') + ' ס״מ', f: 'כפלתם ' + m('13 · 6 = 78') + ' במקום לחבר ריבועים. במשפט פיתגורס מחברים ' + m('13 + 36') + '.' }
      ],
      hints: ['אלכסון הבסיס בריבוע: ' + m('d² = 2² + 3²') + '.', 'הוסיפו את ' + m('6²') + ' ולא את ' + m('6') + '.']
    },
    {
      mode: 'scene', tA: 'מחפשים מקצוע חסר',
      sub: 'בסיס 12 · 16 ואלכסון תיבה 29. בחרו ערך בכפתורים, שנו בגרירה, בכפתורים או בחיצים, וסמנו משולש.',
      tip: 'כאן היתר ידוע, ולכן הגובה הוא ניצב: מחסרים מריבוע היתר.',
      aspect: [W, H], alt: 'תיבה סכמטית עם בסיס 12 ו־16 ואלכסון תיבה 29. מחפשים את הגובה במשולש A C C′.',
      cue: 'מצאו d = 20 ואז h', cueDone: 'המקצוע החסר חושב: h = 21', btn: 'המשך ←',
      nudge: { target: 'ps-tri-0', text: 'כוונו d = 20, אחר כך h כך ש־h² = 841 − 400, וסמנו את המשולש.' }, setup: missingScene
    },
    {
      mode: 'quiz', tA: 'מקצוע חסר: 12 · 16 ואלכסון 29',
      sub: 'בבסיס ' + m('12 · 16') + ' ובאלכסון תיבה ' + m('29') + ' ס״מ: מה גובה התיבה?',
      tip: 'אלכסון הבסיס הוא 20. את הגובה מחפשים בחיסור ריבועים.',
      btn: 'המשך ←', win: 'נכון. 841 פחות 400 הם 441; השורש הוא 21.',
      wrongSay: 'כשחסר ניצב מחסרים ריבועים מריבוע היתר.',
      opts: [
        { t: m('21') + ' ס״מ', c: true, f: 'נכון: ' + m('h² = 29² − 20² = 841 − 400 = 441') + ', ולכן ' + m('h = 21') + '.' },
        { t: m('√1241') + ' ס״מ', f: 'חיברתם ' + m('841 + 400 = 1241') + ', אבל חיפשתם ניצב. ניצב מקבלים בחיסור מריבוע היתר.' },
        { t: m('13') + ' ס״מ', f: 'חיסרתם אורכים: ' + m('29 − 16 = 13') + '. משפט פיתגורס פועל על ריבועים.' },
        { t: m('20') + ' ס״מ', f: 'זהו אלכסון הבסיס. הוא כבר אורך ומשמש ניצב, לא הגובה.' }
      ],
      hints: ['קודם אלכסון הבסיס: ' + m('√(12² + 16²)') + '.', 'ואז ' + m('h² = 29² − d²') + '.']
    },
    {
      mode: 'quiz', tA: 'חרוט — משולש ישר־זווית נסתר',
      sub: 'בחרוט רדיוס הבסיס ' + m('5') + ' והגובה ' + m('12') + ' ס״מ. מה אורך היוצר, הקו מהקדקוד אל שפת הבסיס?',
      tip: 'הגובה והרדיוס ניצבים זה לזה. היוצר הוא היתר של המשולש הזה.',
      btn: 'לסיכום ←', win: 'נכון. 25 ועוד 144 הם 169; היוצר הוא 13.',
      wrongSay: 'היוצר הוא היתר: מחברים ריבועים של הרדיוס והגובה.',
      opts: [
        { t: m('13') + ' ס״מ', c: true, f: 'נכון: ' + m('l² = 5² + 12² = 25 + 144 = 169') + ', ולכן ' + m('l = 13') + '.' },
        { t: m('17') + ' ס״מ', f: 'זהו הסכום ' + m('5 + 12 = 17') + '. היתר קצר מסכום הניצבים; מחברים ריבועים.' },
        { t: m('√119') + ' ס״מ', f: 'חיסרתם ' + m('144 − 25 = 119') + ', אבל היוצר הוא יתר. יתר מחפשים בחיבור ריבועים.' },
        { t: m('12') + ' ס״מ', f: 'זהו הגובה, ולא היוצר. היוצר הוא הצלע שמול הזווית הישרה, ארוכה מכל ניצב.' }
      ],
      hints: ['שרטטו משולש: רדיוס וגובה הם ניצבים.', 'היתר: ' + m('l² = r² + h²') + '.']
    },
    {
      mode: 'finish', tA: 'בונים משולש ישר־זווית בתוך הגוף ואז מחשבים',
      sub: 'קודם מזהים את הזווית הישרה והיתר. יתר מחפשים בחיבור ריבועים, ניצב בחיסור מריבוע היתר, ולבסוף שורש. דפי עבודה: noamdoronmath.co.il/worksheets?grade=8&topic=54',
      tip: 'כל הכבוד! בנית משולש בתוך הגוף ולא הצבת סתם בנוסחה.',
      cue: 'אפשר לשחק שוב ולתרגל', btn: 'שחקו שוב ↻', finalLead: 'בתיבה עם מקצועות a, b, h:',
      formula: m('d² = a² + b²') + ' · ' + m('D² = a² + b² + h²')
    }
  ];
  window.NoamGame.boot({
    slug: 'pythagoras-in-space-grade8',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 3, name: 'אלכסון תיבה: שני משולשים ישרי־זווית', math: '√(6² + 8² + 24²) = 26' },
      { step: 5, name: 'המשך עם ריבוע בלי לעגל', math: '√(13 + 36) = 7' },
      { step: 7, name: 'מקצוע חסר בחיסור ריבועים', math: 'h² = 29² − 20² = 441' },
      { step: 8, name: 'יוצר בחרוט', math: '√(5² + 12²) = 13' }
    ]
  });
}());
