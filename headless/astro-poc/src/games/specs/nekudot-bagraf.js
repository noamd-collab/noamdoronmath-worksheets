/** נושא 31 (כיתה ז׳): נקודות על גרף ברביע הראשון; דף לימוד: /patterns-and-graphs-grade-7. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 300, L = 52, R = 372, T = 34, B = 254;
  var GRID = '#d3deef', GOOD = '#1d7a46', BAD = '#b4233d';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function pr(a, b) { return '(' + a + ', ' + b + ')'; }
  function tx(x, y, text, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '" direction="ltr" font-family="Heebo,sans-serif" font-weight="700" font-size="'
      + (size || 12) + '" fill="' + (colour || PAL.ink) + '">' + text + '</text>';
  }
  function dot(x, y, colour, r) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 5) + '" fill="#fff" stroke="' + colour + '" stroke-width="3"/>';
  }

  /* Shared board: first quadrant, a movable handle, four arrow buttons and the arrow keys. */
  function board(ctx, c) {
    var dx = (R - L) / c.nx, dy = (B - T) / c.ny;
    var cx = c.start[0], cy = c.start[1];
    var hd, lay, extra;
    function px(i) { return L + i * dx; }
    function py(j) { return B - j * dy; }
    var out = '<style>.nbH:focus-visible .nbDot{stroke:#b45309;stroke-width:6}.nbH{cursor:grab}'
      + '.nbBar{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:8px}'
      + '.nbBar button,#sceneRow button{min-width:44px;min-height:44px;padding:8px 14px;white-space:normal}'
      + '.nbBar button{border:2px solid ' + PAL.line + ';border-radius:10px;background:#fff;color:' + PAL.ink + ';font:700 17px Heebo,sans-serif;cursor:pointer}'
      + '.nbBar button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #b45309;outline-offset:3px}'
      + '.nbHelp{text-align:center;font-weight:700;font-size:13px;padding:0 8px 8px}</style>'
      + '<rect x="' + L + '" y="' + T + '" width="' + (R - L) + '" height="' + (B - T) + '" fill="#fff"/>';
    var i, j;
    for (i = 0; i <= c.nx; i++) {
      out += '<line x1="' + px(i) + '" y1="' + T + '" x2="' + px(i) + '" y2="' + B + '" stroke="' + GRID + '" stroke-width="1"/>'
        + tx(px(i), B + 17, String(i * c.ux), 12);
    }
    for (j = 0; j <= c.ny; j++) {
      out += '<line x1="' + L + '" y1="' + py(j) + '" x2="' + R + '" y2="' + py(j) + '" stroke="' + GRID + '" stroke-width="1"/>'
        + tx(L - 8, py(j) + 4, String(j * c.uy), 12, PAL.ink, 'end');
    }
    out += '<path d="M' + L + ' ' + B + ' H' + (R + 16) + ' M' + L + ' ' + B + ' V' + (T - 16) + '" fill="none" stroke="' + PAL.ink + '" stroke-width="2.4"/>'
      + '<path d="M' + (R + 8) + ' ' + (B - 5) + ' L' + (R + 16) + ' ' + B + ' L' + (R + 8) + ' ' + (B + 5)
      + ' M' + (L - 5) + ' ' + (T - 8) + ' L' + L + ' ' + (T - 16) + ' L' + (L + 5) + ' ' + (T - 8) + '" fill="none" stroke="' + PAL.ink + '" stroke-width="2.4"/>'
      + '<text x="212" y="290" text-anchor="middle" direction="rtl" font-family="Heebo,sans-serif" font-weight="700" font-size="13" fill="' + PAL.main + '">' + c.xName + '</text>'
      + '<text x="' + (L + 70) + '" y="14" text-anchor="middle" direction="rtl" font-family="Heebo,sans-serif" font-weight="700" font-size="13" fill="' + PAL.main + '">' + c.yName + '</text>'
      + '<g id="nbLay"></g>'
      + '<g id="nbH" class="nbH" tabindex="0" role="button" aria-label="' + c.label + '"><circle r="27" fill="transparent"/>'
      + '<circle class="nbDot" r="10" fill="' + PAL.warm + '" stroke="' + PAL.ink + '" stroke-width="2.5"/></g>';
    ctx.draw(out);
    hd = ctx.el('nbH');
    lay = ctx.el('nbLay');
    var dirs = c.ruler
      ? [['L', '←', 'שמאלה', -1, 0], ['R', '→', 'ימינה', 1, 0]]
      : [['L', '←', 'שמאלה', -1, 0], ['R', '→', 'ימינה', 1, 0], ['U', '↑', 'למעלה', 0, 1], ['D', '↓', 'למטה', 0, -1]];
    extra = ctx.extra('<div class="nbBar" dir="ltr">' + dirs.map(function (d) {
      return '<button type="button" data-dx="' + d[3] + '" data-dy="' + d[4] + '" aria-label="הזז ' + d[2] + ' צעד אחד">' + d[1] + '</button>';
    }).join('') + '</div><div class="nbHelp">גרירה, כפתורי החיצים, או מקלדת: Tab אל הסמן, חיצים להזזה, Enter או רווח לבדיקה</div>');
    function render() {
      hd.setAttribute('transform', 'translate(' + px(cx) + ' ' + py(cy) + ')');
      hd.setAttribute('aria-label', c.label + ', הסמן ב־' + (cx * c.ux) + ' ו־' + (cy * c.uy) + '; חיצים להזזה; Enter או רווח לבדיקה');
      lay.innerHTML = c.layer(cx, cy);
      ctx.caption(c.cap(cx, cy));
    }
    function set(nx, ny) {
      cx = clamp(nx, 0, c.nx);
      if (!c.ruler) cy = clamp(ny, 0, c.ny);
      render();
    }
    var KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    extra.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        ctx.sfx('tick');
        set(cx + Number(b.getAttribute('data-dx')), cy + Number(b.getAttribute('data-dy')));
      });
    });
    hd.addEventListener('keydown', function (e) {
      if (KEYS[e.key]) {
        e.preventDefault();
        if (c.ruler && KEYS[e.key][0] === 0) return;
        ctx.sfx('tick');
        set(cx + KEYS[e.key][0], cy + KEYS[e.key][1]);
      } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.act(); }
    });
    ctx.drag(hd, {
      move: function (x, y) { set(Math.round((x - L) / dx), Math.round((B - y) / dy)); },
      end: function () { c.act(); }
    });
    ctx.register('nbBar', extra);
    // The scene's layer() reads the board through its own bd variable, which is
    // assigned only after this function returns. The first paint therefore runs
    // again from the scene right after `bd = board(...)`.
    try { render(); } catch (e) { /* layer() may need bd before it is assigned */ }
    return { get: function () { return [cx * c.ux, cy * c.uy]; }, render: render, act: c.act, px: px, py: py };
  }

  /* Scene 1: place a point on three targets in order. */
  function sceneOne(ctx) {
    var goals = [[4, 3], [0, 5], [6, 0]], k = 0, done = false, bd;
    bd = board(ctx, {
      nx: 10, ny: 10, ux: 1, uy: 1, start: [0, 0], xName: 'x · ימינה', yName: 'y · למעלה', label: 'סמן הנקודה',
      layer: function () { return ''; },
      cap: function (x, y) { return done ? 'שלוש הנקודות במקום' : 'מטרה ' + (k + 1) + ': ' + m(pr(goals[k][0], goals[k][1])) + ' · הסמן: ' + m(pr(x, y)); },
      act: function () {
        if (done) return;
        var p = bd.get(), g = goals[k];
        if (p[0] === g[0] && p[1] === g[1]) {
          ctx.sfx('correct'); ctx.burst(10);
          if (k === 2) {
            done = true;
            ctx.note('נכון: ' + m(pr(6, 0)) + ' נמצאת על ציר x. שלוש הנקודות במקום.', 'good');
            ctx.solved(); bd.render();
          } else {
            ctx.note('נכון, ' + m(pr(g[0], g[1])) + '. המטרה הבאה: ' + m(pr(goals[k + 1][0], goals[k + 1][1])) + '.', 'good');
            k++; bd.render();
          }
        } else if (p[0] === g[1] && p[1] === g[0] && g[0] !== g[1]) {
          ctx.sfx('error');
          if (g[0] === 0) ctx.note('על ציר x אין גובה; ' + m(pr(0, 5)) + ' נמצאת על ציר y, 5 יחידות מעל הראשית.');
          else if (g[1] === 0) ctx.note('בנקודה שבה y = 0 לא עולים. ' + m(pr(6, 0)) + ' נמצאת על ציר x, 6 יחידות מימין לראשית.');
          else ctx.note('החלפת בין השיעורים. קודם x — ימינה, ואחר כך y — למעלה. ' + m(pr(3, 4)) + ' הוא 3 ימינה ו־4 למעלה, ו־' + m(pr(4, 3)) + ' היא נקודה אחרת.');
        } else {
          ctx.sfx('error');
          ctx.note('הסמן ב־' + m(pr(p[0], p[1])) + ' והמטרה ' + m(pr(g[0], g[1])) + ': קודם ' + g[0] + ' ימינה, ואחר כך ' + g[1] + ' למעלה.');
        }
      }
    });
    bd.render();
    ctx.button('בדוק את המיקום', function () { bd.act(); }, { id: 'nbCheck', target: 'nbCheck' });
    ctx.note('הזיזו את הסמן אל המטרה: קודם ימינה לפי x, ואחר כך למעלה לפי y. אפשר לגרור, ללחוץ על החיצים או להשתמש במקלדת.');
  }

  /* Scene 2: read a story graph and find where the descent starts. */
  function sceneTwo(ctx) {
    var data = [[0, 2], [2, 8], [4, 8], [6, 4]], done = false, bd;
    function check() {
      if (done) return;
      var p = bd.get();
      if (p[0] === 4 && p[1] === 8) {
        done = true; ctx.sfx('correct'); ctx.burst(12);
        ctx.note('נכון: ב־' + m(pr(4, 8)) + ' המפלס עוצר, ואחרי דקה 4 הוא יורד ל־4 ליטר בדקה 6.', 'good');
        ctx.solved();
      } else if (p[0] === 2 && p[1] === 8) {
        ctx.sfx('error'); ctx.note('בדקות 2 עד 4 המפלס נשאר 8 — גרף קבוע. הירידה מתחילה אחרי דקה 4.');
      } else if (p[0] === 0 && p[1] === 2) {
        ctx.sfx('error'); ctx.note('זו נקודת ההתחלה, ושם המפלס עולה. חפשו את המקום שאחריו y קטן.');
      } else if (p[0] === 6 && p[1] === 4) {
        ctx.sfx('error'); ctx.note('זה סוף הירידה. השאלה היא מתי הירידה מתחילה: בנקודה האחרונה לפני שהערך קטן.');
      } else {
        ctx.sfx('error'); ctx.note('הסמן ב־' + m(pr(p[0], p[1])) + ' אינו נקודה של הגרף. קו רשת אחד בציר y שווה 2 ליטר, לא 1; קודם x ימינה ואחר כך y למעלה.');
      }
    }
    bd = board(ctx, {
      nx: 6, ny: 6, ux: 1, uy: 2, start: [0, 1], xName: 'x · זמן בדקות', yName: 'y · ליטרים', label: 'סמן על גרף מפלס המים',
      layer: function () {
        var s = '<polyline points="' + data.map(function (d) { return bd.px(d[0]) + ',' + bd.py(d[1] / 2); }).join(' ')
          + '" fill="none" stroke="' + PAL.main + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
        data.forEach(function (d) { s += dot(bd.px(d[0]), bd.py(d[1] / 2), PAL.main, 5); });
        return s;
      },
      cap: function (x, y) { return 'הסמן: ' + m(pr(x, y * 2)) + ' · דקה ' + m(x) + ', ' + m(y * 2) + ' ליטר'; },
      act: check
    });
    bd.render();
    ctx.button('בדוק', check, { id: 'nbCheck2', target: 'nbCheck2' });
    ctx.note('מפלס המים במיכל: קראו את הסקאלה — כל קו אופקי הוא 2 ליטר. הזיזו את הסמן לנקודה שבה הירידה מתחילה, ולחצו "בדוק".');
  }

  /* Scene 3: plot a story graph point by point. */
  function sceneThree(ctx) {
    var goals = [[2, 6], [3, 6], [6, 0]], placed = [[0, 0]], done = false, bd;
    var tells = ['אחרי 2 שעות היא ב־6 ק״מ מהבית.', 'היא נחה שעה: אותו מרחק, שעה אחת אחר כך.', 'בשלוש השעות הבאות היא חוזרת הביתה, כלומר 0 ק״מ.'];
    function put() {
      if (done) return;
      var p = bd.get(), prev = placed[placed.length - 1], g = goals[placed.length - 1];
      if (p[0] <= prev[0]) {
        ctx.sfx('error');
        ctx.note('קראת את הסיפור משמאל לימין: הזמן x תמיד גדל מנקודה לנקודה. הנקודה הקודמת בשעה ' + m(prev[0]) + ', והסמן בשעה ' + m(p[0]) + '.');
      } else if (p[0] === g[0] && p[1] === g[1]) {
        placed.push(g); ctx.sfx('correct'); ctx.burst(8);
        if (placed.length === 4) {
          done = true;
          ctx.note('קטע ראשון עולה, שני קבוע, שלישי יורד. ירידה פירושה ש־y קטן, ו־0 הוא עדיין לא שלילי.', 'good');
          ctx.solved();
        } else ctx.note('נכון, ' + m(pr(g[0], g[1])) + '. ' + tells[placed.length - 1]);
        bd.render();
      } else if (p[0] === g[1] && p[1] === g[0] && g[0] !== g[1]) {
        ctx.sfx('error');
        ctx.note('החלפת בין השיעורים. קודם x — ימינה, ואחר כך y — למעלה. ' + m(pr(p[0], p[1])) + ' הוא נקודה אחרת מ־' + m(pr(g[0], g[1])) + '.');
      } else {
        ctx.sfx('error');
        ctx.note('הנקודה הבאה היא ' + m(pr(g[0], g[1])) + '. ' + tells[placed.length - 1]);
      }
    }
    bd = board(ctx, {
      nx: 6, ny: 8, ux: 1, uy: 1, start: [0, 0], xName: 'x · שעות', yName: 'y · ק״מ מהבית', label: 'סמן להצבת נקודה',
      layer: function () {
        var s = '<polyline points="' + placed.map(function (d) { return bd.px(d[0]) + ',' + bd.py(d[1]); }).join(' ')
          + '" fill="none" stroke="' + PAL.main + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
        placed.forEach(function (d) { s += dot(bd.px(d[0]), bd.py(d[1]), PAL.main, 5); });
        if (done) {
          ['עולה', 'קבוע', 'יורד'].forEach(function (name, q) {
            var a = placed[q], b = placed[q + 1];
            s += '<text x="' + ((bd.px(a[0]) + bd.px(b[0])) / 2) + '" y="' + ((bd.py(a[1]) + bd.py(b[1])) / 2 - 12)
              + '" text-anchor="middle" direction="rtl" font-family="Heebo,sans-serif" font-weight="700" font-size="14" fill="' + GOOD + '">' + name + '</text>';
          });
        }
        return s;
      },
      cap: function (x, y) { return done ? 'עולה · קבוע · יורד' : 'נקודה ' + placed.length + ' מתוך 3 · הסמן: ' + m(pr(x, y)); },
      act: put
    });
    bd.render();
    ctx.button('הצב נקודה', put, { id: 'nbPut', target: 'nbPut' });
    ctx.note('הסיפור: דנה יוצאת באופניים, ב־2 שעות מגיעה ל־6 ק״מ מהבית, נחה שעה, ובשלוש השעות הבאות חוזרת הביתה. הנקודה ' + m(pr(0, 0)) + ' נתונה. הציבו את שלוש הנקודות לפי הסדר.');
  }

  /* Scene 4: a vertical ruler reads two graphs at once. */
  function sceneFour(ctx) {
    var done = false, bd;
    function va(x) { return x + 2; }
    function vb(x) { return 2 * x; }
    function pick(which) {
      if (done) return;
      var x = bd.get()[0];
      if (x !== 2) {
        ctx.sfx('error');
        ctx.note('קודם מזיזים את הסרגל לנקודה שבה שני הגרפים נפגשים. ב־x = ' + x + ' גרף A הוא ' + va(x) + ' וגרף B הוא ' + vb(x) + ', והם עדיין לא שווים.');
      } else if (which === 'B') {
        done = true; ctx.sfx('correct'); ctx.burst(12);
        ctx.note('נכון. הם נפגשים ב־' + m(pr(2, 4)) + '. לפני כן A גבוה יותר (ב־x = 0: 2 לעומת 0), ואחרי כן B גבוה יותר (ב־x = 4: 8 לעומת 6).', 'good');
        ctx.solved();
      } else {
        ctx.sfx('error');
        ctx.note('גרף A היה גבוה יותר רק לפני הנקודה. הזיזו את הסרגל ל־x = 4: גרף A הוא 6 וגרף B הוא 8, לכן אחרי המפגש B גבוה יותר.');
      }
    }
    bd = board(ctx, {
      nx: 6, ny: 6, ux: 1, uy: 2, ruler: true, start: [0, 6], xName: 'x · שעות', yName: 'y · ערך', label: 'סרגל אנכי',
      layer: function (x) {
        var s = '', lines = [[va, PAL.main], [vb, '#b45309']];
        lines.forEach(function (ln) {
          var pts = [0, 2, 4, 6].map(function (v) { return bd.px(v) + ',' + bd.py(ln[0](v) / 2); }).join(' ');
          s += '<polyline points="' + pts + '" fill="none" stroke="' + ln[1] + '" stroke-width="4" stroke-linecap="round"/>';
        });
        s += tx(bd.px(6) + 4, bd.py(4) - 8, 'A', 15, PAL.main, 'start') + tx(bd.px(6) - 12, bd.py(6) + 16, 'B', 15, '#b45309', 'start');
        s += '<line x1="' + bd.px(x) + '" y1="' + T + '" x2="' + bd.px(x) + '" y2="' + B + '" stroke="' + PAL.ink + '" stroke-width="2" stroke-dasharray="5 4"/>'
          + dot(bd.px(x), bd.py(va(x) / 2), PAL.main, 5) + dot(bd.px(x), bd.py(vb(x) / 2), '#b45309', 5);
        return s;
      },
      cap: function (x) { return 'x = ' + m(x) + ' · גרף A: ' + m(va(x)) + ' · גרף B: ' + m(vb(x)); },
      act: function () {
        var x = bd.get()[0];
        if (x === 2) ctx.note('כאן שני הגרפים באותו גובה: ' + m(pr(2, 4)) + '. עכשיו בחרו איזה גרף גבוה יותר אחרי הנקודה.');
        else ctx.note('קראו את שני הערכים על הסרגל. עדיין לא נפגשו.');
      }
    });
    bd.render();
    ctx.button('אחרי המפגש גבוה יותר: גרף A', function () { pick('A'); }, { id: 'nbA', target: 'nbA' });
    ctx.button('אחרי המפגש גבוה יותר: גרף B', function () { pick('B'); }, { id: 'nbB' });
    ctx.note('גררו את הסרגל, או השתמשו בכפתורי ← → או בחיצי ימינה ושמאלה. מצאו היכן שני הגרפים נפגשים, ואז בחרו בכפתור.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'נקודות על גרף עם אליהו',
      sub: 'נקודה ברביע הראשון היא זוג סדור: קודם ימינה, אחר כך למעלה. נמקם נקודות, נקרא גרף של סיפור, נשרטט ונשווה.',
      tip: 'שלום, אני אליהו. קודם x ימינה, ואחר כך y למעלה, וקוראים את הסקאלה לפני כל ערך.',
      emoji: '📍', eq: m('(3, 5)'),
      note: 'ברביע הראשון שני המספרים אפס או חיוביים. בכל סצנה אפשר לגרור, ללחוץ על כפתורי החיצים או להשתמש במקלדת.',
      cue: 'מוכנים למקם נקודות?', btn: 'נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מקמים נקודה',
      sub: 'הזיזו את הסמן לשלוש המטרות לפי הסדר. גרירה, כפתורי ← → ↑ ↓, או מקלדת: Tab לסמן וחיצים; Enter או רווח לבדיקה.',
      tip: 'קודם הזוג: המספר הראשון הוא ימינה, והשני הוא למעלה.',
      aspect: [W, H], alt: 'רביע ראשון עם צירים x ו־y מאפס עד עשר וסמן שניתן להזיז למטרות ארבע שלוש, אפס חמש ושש אפס',
      cue: 'מקמו את שלוש המטרות', cueDone: 'שלוש הנקודות במקום. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'nbBar', text: 'ימינה לפי x, ואז למעלה לפי y. אפשר גם בכפתורים.' }, setup: sceneOne
    },
    {
      mode: 'quiz', tA: 'קוראים זוג סדור',
      sub: 'נקודה נמצאת 3 רווחים ימינה מהראשית ו־5 רווחים למעלה, וכל רווח שווה יחידה אחת. מהו הזוג הסדור?',
      tip: 'קודם x — ימינה, ואחר כך y — למעלה.', btn: 'המשך ←',
      win: 'נכון: קודם ימינה, אחר כך למעלה.', wrongSay: 'בדקו איזה מספר מתאר תנועה ימינה ואיזה מתאר גובה.',
      opts: [
        { t: m('(3, 5)'), c: true, f: 'קודם x (ימינה) ואחר כך y (למעלה): ' + m('(3, 5)') + '.' },
        { t: m('(5, 3)'), f: 'החלפת בין x ל־y. 5 הוא הגובה, ולכן הוא השני בזוג.' },
        { t: m('(3, 0)'), f: 'התעלמת מהגובה. הנקודה גבוהה מהציר, לכן y אינו אפס.' },
        { t: m('(8, 8)'), f: 'חיברת ' + m('3 + 5') + ' כאילו שני המספרים הם אותו כיוון. כל כיוון נקרא בנפרד.' }
      ],
      hints: ['ימינה היא x ולמעלה היא y.', 'כותבים את x ראשון.', 'ימינה 3, למעלה 5.']
    },
    {
      mode: 'quiz', tA: 'נקודה על ציר',
      sub: 'איפה נמצאת הנקודה ' + m('(0, 6)') + '?',
      tip: 'שאלו כמה זזים ימינה כש־x הוא אפס.', btn: 'המשך ←',
      win: 'נכון: x = 0 אומר שלא זזים ימינה, והנקודה על ציר y.', wrongSay: 'בדקו כמה צעדים ימינה, ורק אחר כך כמה למעלה.',
      opts: [
        { t: 'על ציר y, 6 יחידות מעל הראשית', c: true, f: 'x = 0 אומר שלא זזים ימינה. הנקודה על ציר y.' },
        { t: 'על ציר x, 6 יחידות מימין לראשית', f: 'בלבלת בין הצירים. על ציר x הגובה y הוא אפס.' },
        { t: 'בראשית הצירים', f: 'בראשית שני המספרים אפס, ' + m('(0, 0)') + '. כאן y = 6.' },
        { t: '6 ימינה ו־6 למעלה', f: 'זו ' + m('(6, 6)') + '. בנקודה שלנו x = 0.' }
      ],
      hints: ['המספר הראשון הוא כמה זזים ימינה.', 'אפס צעדים ימינה: נשארים על הציר האנכי.']
    },
    {
      mode: 'scene', tA: 'קוראים גרף של סיפור',
      sub: 'גרף מפלס המים במיכל. באיזו דקה המפלס מתחיל לרדת? הזיזו את הסמן לנקודה ולחצו "בדוק". גרירה, כפתורי חיצים או מקלדת.',
      tip: 'קראו את הסקאלה: קו רשת אחד בציר y שווה 2 ליטר. חפשו איפה y מתחיל לקטון.',
      aspect: [W, H], alt: 'גרף מפלס המים: x דקות מאפס עד שש, y ליטרים מאפס עד שנים עשר; הנקודות אפס שתיים, שתיים שמונה, ארבע שמונה, שש ארבע',
      cue: 'מצאו היכן הירידה מתחילה', cueDone: 'מצאתם את תחילת הירידה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'nbBar', text: 'כל צעד למעלה הוא 2 ליטר. מצאו את הנקודה האחרונה לפני הירידה.' }, setup: sceneTwo
    },
    {
      mode: 'quiz', tA: 'ירידה בגרף',
      sub: 'בגרף מפלס המים המפלס הוא 8 ליטר בדקה 4 ו־4 ליטר בדקה 6. מה קרה בין דקה 4 לדקה 6?',
      tip: 'חשבו את ההפרש בין שני הערכים, וקראו משמאל לימין.', btn: 'המשך ←',
      win: 'נכון: ' + m('8 − 4 = 4') + ', והגרף יורד משמאל לימין.', wrongSay: 'ערך ושינוי הם דברים שונים. מה היה לפני ומה אחרי?',
      opts: [
        { t: 'המפלס ירד ב־4 ליטר', c: true, f: m('8 − 4 = 4') + '. הגרף יורד משמאל לימין.' },
        { t: 'המפלס ירד ל־8 ליטר', f: '8 הוא הערך בדקה 4, לא השינוי. מדקה 4 לדקה 6 הוא ירד מ־8 ל־4, כלומר ב־4.' },
        { t: 'המפלס עלה ב־4 ליטר', f: 'הגרף לא עולה בקטע הזה. הקו יורד משמאל לימין.' },
        { t: 'המפלס ירד ב־2 ליטר', f: '2 הוא השינוי בכל דקה (4 ליטר בשתי דקות). השאלה על כל הקטע.' }
      ],
      hints: ['חסרו את הערך החדש מהערך הישן.', 'ירד ב־ פירושו השינוי, ירד ל־ פירושו הערך החדש.']
    },
    {
      mode: 'scene', tA: 'משרטטים גרף מסיפור',
      sub: 'דנה יוצאת באופניים: ב־2 שעות מגיעה ל־6 ק״מ, נחה שעה, ובשלוש השעות הבאות חוזרת הביתה. הציבו נקודה אחר נקודה. גרירה, כפתורי חיצים או מקלדת; Enter או רווח להצבה.',
      tip: 'הזמן x גדל בכל נקודה. ק״מ מהבית הוא y.',
      aspect: [W, H], alt: 'רשת עם x שעות מאפס עד שש ו־y ק״מ מאפס עד שמונה; הנקודה אפס אפס נתונה והמשחק מציב עוד שלוש נקודות וקו שמחבר אותן',
      cue: 'הציבו שלוש נקודות לפי הסדר', cueDone: 'הגרף שורטט. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'nbPut', text: 'הזיזו את הסמן לנקודה הבאה ולחצו "הצב נקודה".' }, setup: sceneThree
    },
    {
      mode: 'quiz', tA: 'קוראים את הסקאלה',
      sub: 'בגרף כל רווח בציר y שווה 5 יחידות וכל רווח בציר x שווה 5 יחידות. נקודה נמצאת 2 רווחים ימינה ו־3 רווחים למעלה. מהו הזוג הסדור?',
      tip: 'כל ציר נקרא בנפרד, ואז מכפילים בסקאלה.', btn: 'המשך ←',
      win: 'נכון: ' + m('2 × 5 = 10') + ' ו־' + m('3 × 5 = 15') + '.', wrongSay: 'ספרתם רווחים, אבל כל רווח שווה 5 יחידות.',
      opts: [
        { t: m('(10, 15)'), c: true, f: m('2 × 5 = 10') + ' ו־' + m('3 × 5 = 15') + '.' },
        { t: m('(2, 3)'), f: 'ספרת רווחים ושכחת שכל רווח שווה 5. הכפל את מספר הרווחים בסקאלה.' },
        { t: m('(15, 10)'), f: 'החלפת בין x ל־y. קודם x — ימינה.' },
        { t: m('(5, 5)'), f: 'חיברת ' + m('2 + 3 = 5') + ' ואחר כך כפלת. כל ציר נקרא בנפרד ואז מכפילים בסקאלה.' }
      ],
      hints: ['כל רווח שווה 5 יחידות.', 'ימינה: ' + m('2 × 5') + '. למעלה: ' + m('3 × 5') + '.']
    },
    {
      mode: 'scene', tA: 'משווים שני גרפים',
      sub: 'שני קווים באותה מערכת צירים. הזיזו את הסרגל האנכי כדי למצוא היכן הם נפגשים, ואז בחרו איזה גרף גבוה יותר אחרי הנקודה. גרירה, כפתורי ← →, או חיצי ימינה ושמאלה.',
      tip: 'קראו את שני הערכים על הסרגל. איפה הם שווים?',
      aspect: [W, H], alt: 'שני גרפים ישרים: A דרך אפס שתיים ושש שמונה, ו־B דרך אפס אפס ושש שתים עשרה; הם נפגשים בשתיים ארבע; סרגל אנכי נע לאורך x',
      cue: 'מצאו את נקודת המפגש ובחרו גרף', cueDone: 'השוויתם נכון. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'nbBar', text: 'הזיזו את הסרגל עד ששני הערכים שווים.' }, setup: sceneFour
    },
    {
      mode: 'quiz', tA: 'מה אפשר בגרף של הרביע הראשון?',
      sub: 'איזו נקודה אינה יכולה להופיע בגרף ברביע הראשון?',
      tip: 'ברביע הראשון שני הערכים אפס או חיוביים.', btn: 'המשך ←',
      win: 'נכון: x שלילי אינו ברביע הראשון.', wrongSay: 'בדקו אם יש מספר שלילי בזוג.',
      opts: [
        { t: m('(−2, 3)'), c: true, f: 'x שלילי, וברביע הראשון שני הערכים אפס או חיוביים.' },
        { t: m('(4, 0)'), f: 'אפשרית: בנקודה על ציר x הגובה אפס, והיא עדיין בגרף.' },
        { t: m('(0, 0)'), f: 'אפשרית: זו הראשית.' },
        { t: m('(5, 7)'), f: 'אפשרית: שני הערכים חיוביים.' }
      ],
      hints: ['חפשו סימן מינוס.', 'אפס מותר, שלילי אסור.']
    },
    {
      mode: 'quiz', tA: 'ממשיכים חוקיות בטבלה',
      sub: 'בטבלה: x = 1, 2, 3 מתאים ל־y = 3, 5, 7. מהי הנקודה שמתאימה ל־x = 4 לפי אותה חוקיות?',
      tip: 'בדקו בכמה y גדל בכל צעד.', btn: 'לסיכום ←',
      win: 'נכון: y גדל ב־2 בכל צעד, ' + m('7 + 2 = 9') + '.', wrongSay: 'חפשו את ההפרש בין ערכי y סמוכים.',
      opts: [
        { t: m('(4, 9)'), c: true, f: m('7 + 2 = 9') + '. גם ' + m('2 × 4 + 1 = 9') + '.' },
        { t: m('(4, 8)'), f: 'הוספת 1 במקום 2. ההפרש בטבלה הוא 2.' },
        { t: m('(9, 4)'), f: 'החלפת בין x ל־y. x הוא 4.' },
        { t: m('(4, 11)'), f: 'הוספת 4 במקום 2. ההפרש הוא בין y סמוכים, לא ערך x.' }
      ],
      hints: [m('5 − 3 = 2') + '.', 'מוסיפים לערך האחרון, 7, את ההפרש.']
    },
    {
      mode: 'finish', tA: 'סיימתם נקודות על גרף',
      sub: 'מיקמתם נקודות, קראתם גרף של סיפור, שרטטתם והשוויתם שני גרפים.',
      tip: 'כל הכבוד! קודם ימינה, אחר כך למעלה, ותמיד קוראים את הסקאלה.',
      cue: 'אפשר לשחק שוב', btn: 'משחק חדש ↻', finalLead: 'הכלל:',
      formula: 'נקודה ברביע הראשון היא ' + m('(x, y)') + ': קודם ימינה, אחר כך למעלה. בגרף קוראים משמאל לימין: y גדל — עולה, y נשאר — קבוע, y קטן — יורד. וקוראים תמיד את הסקאלה לפני הערך.'
    }
  ];

  window.NoamGame.boot({
    slug: 'nekudot-bagraf', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'זוג סדור: x ואז y', math: '(3, 5)' },
      { step: 3, name: 'נקודה על ציר', math: '(0, 6)' },
      { step: 5, name: 'ירידה בגרף: ערך מול שינוי', math: '8 − 4 = 4' },
      { step: 7, name: 'קריאת סקאלה', math: '2 × 5 = 10' },
      { step: 9, name: 'נקודות ברביע הראשון', math: '(−2, 3)' },
      { step: 10, name: 'המשך חוקיות בטבלה', math: '7 + 2 = 9' }
    ]
  });
}());
