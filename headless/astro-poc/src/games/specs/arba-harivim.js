/** ארבעת הרביעים: סימני השיעורים קובעים רביע; שיקוף בציר מחליף סימן אחד. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 360, H = 360, U = 30, O = 180, BAD = '#b91c1c', MUTED = '#475569';
  var QCOL = ['#dbeafe', '#fef3c7', '#fce7f3', '#dcfce7'];

  function num(v) { return v < 0 ? '−' + Math.abs(v) : String(v); }
  function pair(x, y) { return '(' + num(x) + ', ' + num(y) + ')'; }
  function px(v) { return O + U * v; }
  function py(v) { return O - U * v; }
  function clamp(v) { return Math.max(-5, Math.min(5, v)); }
  function quad(x, y) { return x > 0 && y > 0 ? 1 : x < 0 && y > 0 ? 2 : x < 0 && y < 0 ? 3 : 4; }
  function tx(x, y, label, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 14)
      + '" fill="' + (colour || PAL.ink) + '" text-anchor="' + (anchor || 'middle') + '">' + label + '</text>';
  }
  function dot(x, y, label, colour) {
    return '<circle cx="' + px(x) + '" cy="' + py(y) + '" r="6" fill="' + colour + '" stroke="#fff" stroke-width="2"/>'
      + tx(px(x) + 12, py(y) - 9, label, 15, colour);
  }
  function grid() {
    var h = '<rect x="30" y="30" width="150" height="150" fill="' + QCOL[1] + '"/><rect x="180" y="30" width="150" height="150" fill="' + QCOL[0]
      + '"/><rect x="30" y="180" width="150" height="150" fill="' + QCOL[2] + '"/><rect x="180" y="180" width="150" height="150" fill="' + QCOL[3] + '"/>'
      + '<rect x="30" y="30" width="300" height="300" fill="none" stroke="' + PAL.line + '" stroke-width="1.5"/>';
    for (var t = -5; t <= 5; t++) {
      if (t !== 0) {
        h += '<line x1="' + px(t) + '" y1="30" x2="' + px(t) + '" y2="330" stroke="' + PAL.line + '" stroke-width="0.8"/>'
          + '<line x1="30" y1="' + py(t) + '" x2="330" y2="' + py(t) + '" stroke="' + PAL.line + '" stroke-width="0.8"/>'
          + tx(px(t), O + 15, num(t), 11, MUTED) + tx(O - 7, py(t) + 4, num(t), 11, MUTED, 'end');
      }
    }
    return h + '<path d="M22 180 H342 M180 338 V20" stroke="' + PAL.ink + '" stroke-width="2" fill="none"/>'
      + tx(352, 185, 'x', 16) + tx(192, 14, 'y', 16)
      + tx(255, 80, 'I', 30, '#93a3b8') + tx(105, 80, 'II', 30, '#93a3b8') + tx(105, 255, 'III', 30, '#93a3b8') + tx(255, 255, 'IV', 30, '#93a3b8');
  }
  var ARROWS = [['Left', '←', 'שמאלה'], ['Right', '→', 'ימינה'], ['Up', '↑', 'למעלה'], ['Down', '↓', 'למטה']];
  var BTN = 'min-height:44px;min-width:44px;width:56px;border:2px solid ' + PAL.main + ';border-radius:12px;background:' + PAL.soft
    + ';color:' + PAL.dark + ';font-size:23px';

  /* סצנה כללית: נקודה אחת שמניחים ובודקים; c.check מחזיר {ok, msg} */
  function pointScene(ctx, c) {
    var x = c.x0 || 0, y = c.y0 || 0, i = 0, placed = [], done = false;
    ctx.draw(grid() + '<g id="lay"></g><style>#hd:focus-visible .ring{stroke:' + PAL.dark + ';stroke-width:3}</style>'
      + '<g id="hd" tabindex="0" role="button" aria-label="הנקודה הנגררת; חיצים מזיזים, אנטר בודק" style="cursor:grab">'
      + '<rect class="ring" x="-30" y="-30" width="60" height="60" rx="12" fill="transparent"/><circle r="9" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>');
    var hd = ctx.el('hd'), lay = ctx.el('lay');
    var box = ctx.extra('<div class="sceneStrip"><b data-task></b><bdi class="math" dir="ltr" data-pair aria-live="polite" style="font-size:20px"></bdi></div>'
      + (c.top || '') + '<div dir="ltr" style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:10px">'
      + ARROWS.map(function (a) {
        return '<button type="button" id="mv' + a[0] + '" data-mv="' + a[0] + '" aria-label="' + a[2] + ' ברווח אחד" style="' + BTN + '">' + a[1] + '</button>';
      }).join('') + '</div>');
    ctx.register('moves', box);
    function paint() {
      hd.setAttribute('transform', 'translate(' + px(x) + ' ' + py(y) + ')');
      hd.setAttribute('aria-label', 'הנקודה ' + m(pair(x, y)) + '; חיצים מזיזים, אנטר בודק');
      lay.innerHTML = c.layer(x, y, i, placed);
      box.querySelector('[data-pair]').textContent = pair(x, y);
      box.querySelector('[data-task]').innerHTML = done ? c.fin : c.task(i);
      ctx.caption('הנקודה: ' + m(pair(x, y)));
    }
    function check() {
      if (done) return;
      var r = c.check(x, y, i);
      if (r.ok) {
        placed.push([x, y]); i++; ctx.sfx('correct'); ctx.note(r.msg, 'good');
        if (i >= c.n) { done = true; ctx.burst(14); ctx.solved(); }
      } else { ctx.sfx('error'); ctx.note(r.msg); }
      paint();
    }
    function move(k) {
      if (k === 'Left') x = clamp(x - 1);
      if (k === 'Right') x = clamp(x + 1);
      if (k === 'Up') y = clamp(y + 1);
      if (k === 'Down') y = clamp(y - 1);
      ctx.sfx('tick'); paint();
    }
    box.querySelectorAll('[data-mv]').forEach(function (b) { b.addEventListener('click', function () { move(b.getAttribute('data-mv')); }); });
    hd.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); check(); return; }
      if (e.key.indexOf('Arrow') === 0) { e.preventDefault(); move(e.key.slice(5)); }
    });
    ctx.drag(hd, {
      move: function (a, b) { x = clamp(Math.round((a - O) / U)); y = clamp(Math.round((O - b) / U)); paint(); }
    });
    ctx.button('בדוק', check, { id: 'chk', target: 'chk' });
    paint();
    ctx.note(c.start);
    return { box: box, paint: paint };
  }
  function placedDots(p, col) {
    return p.map(function (a) { return '<circle cx="' + px(a[0]) + '" cy="' + py(a[1]) + '" r="6" fill="' + col + '" stroke="#fff" stroke-width="2"/>'; }).join('');
  }
  var ROM = ['I', 'II', 'III', 'IV'];

  function quadScene(ctx) {
    pointScene(ctx, {
      n: 4, start: 'גרור, לחץ על החצים או הזז במקשי החצים. אנטר או כפתור בדוק מאשרים.',
      task: function (i) { return 'הנח נקודה ברביע ' + m(ROM[i]); }, fin: 'ארבע נקודות, אחת בכל רביע',
      layer: function (x, y, i, p) { return placedDots(p, PAL.dark); },
      check: function (x, y, i) {
        if (x === 0 || y === 0) return { ok: false, msg: 'הנקודה על ציר, לא ברביע. שני השיעורים חייבים להיות שונים מאפס.' };
        var q = quad(x, y), s = 'הסימנים: ' + m('x ' + (x > 0 ? '+' : '−') + ', y ' + (y > 0 ? '+' : '−'));
        if (q === i + 1) return { ok: true, msg: 'נכון! ' + s + ' הם רביע ' + m(ROM[i]) + '.' };
        return { ok: false, msg: s + ' הם רביע ' + m(ROM[q - 1]) + '. הרביעים נגד כיוון השעון מימין למעלה: I, II שמאל למעלה, III שמאל למטה, IV ימין למטה.' };
      }
    });
  }
  function axisScene(ctx) {
    var tasks = [['y', 'מתחת לראשית'], ['x', 'מימין לראשית']];
    pointScene(ctx, {
      n: 2, x0: 2, y0: 2, start: 'הנח את הנקודה על הציר המבוקש. בדוק באנטר או בכפתור.',
      task: function (i) { return 'הנח נקודה על ציר ' + m(tasks[i][0]) + ' ' + tasks[i][1]; }, fin: 'שתי נקודות על הצירים',
      layer: function (x, y, i, p) { return placedDots(p, PAL.dark); },
      check: function (x, y, i) {
        if (i === 0) {
          if (x === 0 && y < 0) return { ok: true, msg: m('x = 0') + ' → על ציר ' + m('y') + '. אין רביע.' };
          if (x === 0) return { ok: false, msg: y === 0 ? 'זו הראשית. צריך נקודה מתחת לה.' : 'הנקודה על ציר ' + m('y') + ', אבל מעל הראשית. ' + m('y') + ' צריך להיות שלילי.' };
          if (y === 0) return { ok: false, msg: m('y = 0') + ' אומר על ציר ' + m('x') + '. לציר ' + m('y') + ' צריך ' + m('x = 0') + '.' };
          return { ok: false, msg: 'אף שיעור אינו אפס, לכן זה רביע ' + m(ROM[quad(x, y) - 1]) + '. על ציר ' + m('y') + ' השיעור ' + m('x') + ' הוא אפס.' };
        }
        if (y === 0 && x > 0) return { ok: true, msg: m('y = 0') + ' → על ציר ' + m('x') + '. אין רביע.' };
        if (y === 0) return { ok: false, msg: x === 0 ? 'זו הראשית. צריך נקודה מימין לה.' : 'הנקודה על ציר ' + m('x') + ', אבל משמאל. ' + m('x') + ' צריך להיות חיובי.' };
        if (x === 0) return { ok: false, msg: m('x = 0') + ' אומר על ציר ' + m('y') + '. לציר ' + m('x') + ' צריך ' + m('y = 0') + '.' };
        return { ok: false, msg: 'אף שיעור אינו אפס, לכן זה רביע ' + m(ROM[quad(x, y) - 1]) + '. על ציר ' + m('x') + ' השיעור ' + m('y') + ' הוא אפס.' };
      }
    });
  }
  function mirrorScene(ctx) {
    var ax = 'x', api, btns;
    api = pointScene(ctx, {
      n: 2, x0: 4, y0: -3, start: 'בחר ציר מראה והנח את Q בשיקוף של P המקורית.',
      top: '<div dir="rtl" style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:10px">'
        + ['x', 'y'].map(function (a) {
          return '<button type="button" id="ax' + a + '" data-ax="' + a + '" aria-pressed="' + (a === 'x') + '" style="min-height:44px;min-width:44px;padding:0 14px;border:2px solid '
            + PAL.main + ';border-radius:12px;background:' + PAL.soft + ';color:' + PAL.dark + ';font-weight:700">שיקוף בציר ' + a + '</button>';
        }).join('') + '</div>',
      task: function (i) { return 'שקף את ' + m('P(4, −3)') + ' בציר ' + m(i ? 'y' : 'x'); }, fin: 'שני השיקופים נכונים',
      layer: function (x, y, i, p) {
        var line = ax === 'x' ? '<path d="M22 180 H342" stroke="' + PAL.main + '" stroke-width="5" opacity=".55"/>' : '<path d="M180 338 V20" stroke="' + PAL.main + '" stroke-width="5" opacity=".55"/>';
        return line + '<line x1="' + px(4) + '" y1="' + py(-3) + '" x2="' + px(x) + '" y2="' + py(y) + '" stroke="' + PAL.dark + '" stroke-width="2" stroke-dasharray="5 4"/>'
          + placedDots(p, PAL.dark) + dot(4, -3, 'P', BAD) + tx(px(x) + 14, py(y) + 22, 'Q', 15, PAL.dark);
      },
      check: function (x, y, i) {
        var need = i ? 'y' : 'x', ans = i ? [-4, -3] : [4, 3];
        if (ax !== need) return { ok: false, msg: 'עכשיו צריך שיקוף בציר ' + m(need) + '. בחר אותו בכפתור.' };
        if (x === ans[0] && y === ans[1]) {
          return { ok: true, msg: 'נכון! ' + m(pair(4, -3) + ' → ' + pair(ans[0], ans[1])) + (i ? ': משתנה רק סימן ' + m('x') + '.' : ': משתנה רק סימן ' + m('y') + '.') };
        }
        if (x === -3 && y === 4) return { ok: false, msg: 'החלפת מקומות בין ' + m('x') + ' ל־' + m('y') + ' אינה שיקוף. שני השיעורים נשארים במקומם.' };
        if (x === -4 && y === 3) return { ok: false, msg: 'החלפת את שני הסימנים, וזה שני שיקופים. בציר אחד משתנה סימן אחד בלבד.' };
        if (x === (i ? 4 : -4) && y === -3) return { ok: false, msg: 'זה השיקוף בציר ' + m(i ? 'x' : 'y') + '. בציר ' + m(need) + ' ' + (i ? m('y') : m('x')) + ' נשאר.' };
        return { ok: false, msg: 'המרחק מהציר נשמר ורק הצד משתנה. שקף את ' + m('P') + ' המקורית, לא את ' + m('Q') + '.' };
      }
    });
    btns = api.box.querySelectorAll('[data-ax]');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        ax = b.getAttribute('data-ax'); ctx.sfx('click');
        btns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        api.paint();
      });
    });
  }
  function shapeScene(ctx) {
    var base = [[-5, 1], [-2, 1], [-2, 4]], nm = ['A', 'B', 'C'];
    var fx = false, fy = false, finished = false, lastX = 300, lastY = 300;
    ctx.draw(grid() + '<polygon points="' + base.map(function (b) { return px(b[0]) + ',' + py(b[1]); }).join(' ')
      + '" fill="none" stroke="' + MUTED + '" stroke-width="2" stroke-dasharray="6 4"/><g id="lay"></g>'
      + '<g id="mh" style="cursor:grab" aria-hidden="true"><circle r="18" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="3"/>'
      + '<path d="M-8 0 H8 M-4 -5 L-9 0 L-4 5 M4 -5 L9 0 L4 5" stroke="' + PAL.dark + '" stroke-width="2" fill="none"/></g>');
    var lay = ctx.el('lay'), mh = ctx.el('mh');
    var box = ctx.extra('<div class="sceneStrip"><b>קודקודים</b><bdi class="math" dir="ltr" data-list aria-live="polite" style="font-size:15px"></bdi></div>');
    ctx.register('mirrors', box);
    function cur(b) { return [fx ? -b[0] : b[0], fy ? -b[1] : b[1]]; }
    function paint() {
      var pts = base.map(cur);
      lay.innerHTML = '<polygon points="' + pts.map(function (p) { return px(p[0]) + ',' + py(p[1]); }).join(' ')
        + '" fill="' + PAL.main + '" fill-opacity=".35" stroke="' + PAL.dark + '" stroke-width="3"/>'
        + pts.map(function (p, k) { return dot(p[0], p[1], nm[k], PAL.dark); }).join('');
      box.querySelector('[data-list]').textContent = pts.map(function (p, k) { return nm[k] + pair(p[0], p[1]); }).join('  ');
      ctx.caption('המשולש ברביע ' + m(ROM[quad(pts[0][0], pts[0][1]) - 1]));
    }
    function reflect(a) {
      if (finished) { ctx.note('המשולש כבר ברביע ' + m('IV') + '. שיקוף נוסף יחזיר אותו אחורה, לכן נבלם. לחץ התחל מחדש כדי לנסות שוב.'); return; }
      if (a === 'y') fx = !fx; else fy = !fy;
      ctx.sfx('tick'); paint();
      if (fx && fy) {
        finished = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved();
        ctx.note('נכון! ' + m('A(5, −1), B(2, −1), C(2, −4)') + ': שני השיקופים החליפו את שני הסימנים.', 'good');
      } else ctx.note(a === 'y' ? 'שיקוף בציר ' + m('y') + ': רק סימן ' + m('x') + ' התהפך. עוד שיקוף בציר השני.' : 'שיקוף בציר ' + m('x') + ': רק סימן ' + m('y') + ' התהפך. עוד שיקוף בציר השני.');
    }
    ctx.button('שקף בציר x', function () { reflect('x'); }, { id: 'rx', target: 'rx' });
    ctx.button('שקף בציר y', function () { reflect('y'); }, { id: 'ry', target: 'ry' });
    ctx.button('התחל מחדש', function () { fx = fy = finished = false; ctx.sfx('click'); paint(); ctx.note('המשולש חזר לרביע ' + m('II') + '.'); }, { id: 'rs', ghost: true });
    document.addEventListener('keydown', function (e) {
      if (!box.isConnected || e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key.toLowerCase();
      if (k === 'x' || k === 'y') reflect(k);
    });
    mh.setAttribute('transform', 'translate(300 300)');
    ctx.drag(mh, {
      move: function (a, b) { lastX = Math.max(30, Math.min(330, a)); lastY = Math.max(30, Math.min(330, b)); mh.setAttribute('transform', 'translate(' + lastX + ' ' + lastY + ')'); },
      end: function () {
        if (Math.abs(lastY - O) < 40) reflect('x'); else if (Math.abs(lastX - O) < 40) reflect('y');
        lastX = 300; lastY = 300; mh.setAttribute('transform', 'translate(300 300)');
      }
    });
    paint();
    ctx.note('גרור את המראה אל ציר, לחץ על הכפתורים או הקש ' + m('X') + ' או ' + m('Y') + '.');
  }

  function qz(tA, sub, tip, opts, win, wrongSay, hints, btn) {
    return { mode: 'quiz', tA: tA, sub: sub, tip: tip, btn: btn || 'המשך ←', opts: opts, win: win, wrongSay: wrongSay, hints: hints };
  }
  var sceneBase = { mode: 'scene', aspect: [W, H], btn: 'המשך ←' };
  function scene(o) { for (var k in sceneBase) o[k] = sceneBase[k]; return o; }

  var steps = [
    {
      mode: 'intro', tA: 'ארבעת הרביעים', sub: 'שני הצירים מחלקים את המישור לארבעה אזורים.',
      tip: 'שלום, אני אליהו. נגלה איך סימני x ו־y קובעים באיזה רביע הנקודה.',
      emoji: '🧭', eq: m('(x, y)'),
      note: 'הרביעים נספרים נגד כיוון השעון, מימין למעלה: ' + m('I') + ', ' + m('II') + ', ' + m('III') + ', ' + m('IV') + '.',
      cue: 'מוכן לחלק את המישור?', btn: 'בוא נתחיל ←'
    },
    scene({
      tA: 'לכל רביע נקודה', sub: 'הנח נקודה בכל רביע לפי הסדר: גרירה, חצים על המסך או מקשי החצים, ואז בדוק.',
      tip: 'שים לב לסימנים של שני השיעורים. נקודה על ציר אינה ברביע.',
      alt: 'מערכת צירים מנקודה מינוס חמש עד חמש עם ארבעה רביעים ממוספרים ונקודה נגררת',
      cue: 'הנח נקודה בכל רביע', cueDone: 'ארבע נקודות במקום. אפשר להמשיך ←',
      nudge: { target: 'moves', text: 'לחץ על החצים כדי להזיז את הנקודה, ואז על בדוק.' }, setup: quadScene
    }),
    qz('באיזה רביע הנקודה?', 'הנקודה ' + m('(−7, 4)') + '. באיזה רביע היא נמצאת?', 'בדוק את הסימן של כל שיעור.', [
      { t: 'רביע ' + m('II'), c: true, f: 'נכון: ' + m('x < 0') + ' ו־' + m('y > 0') + ' פירושם שמאלה ולמעלה.' },
      { t: 'רביע ' + m('I'), f: 'ברביע ' + m('I') + ' שני השיעורים חיוביים, וכאן ' + m('x') + ' שלילי.' },
      { t: 'רביע ' + m('III'), f: 'ברביע ' + m('III') + ' גם ' + m('y') + ' שלילי, וכאן ' + m('y = 4') + ' חיובי.' },
      { t: 'רביע ' + m('IV'), f: 'ברביע ' + m('IV') + ' ' + m('x') + ' חיובי ו־' + m('y') + ' שלילי, וכאן ההפך.' }
    ], 'בדיוק. שמאלה ולמעלה.', 'בדוק את הסימן של כל אחד מהשיעורים.',
    ['קודם הסתכל על ' + m('x') + ': שלילי פירושו שמאלה.', m('y') + ' חיובי פירושו למעלה.', 'שמאל־למעלה הוא הרביע השני.']),
    qz('איזו נקודה ברביע ' + 'IV' + '?', 'נקודה נמצאת ברביע ' + m('IV') + '. איזו מהנקודות יכולה להיות היא?', 'ברביע ' + m('IV') + ' ימינה ולמטה.', [
      { t: m('(3, −5)'), c: true, f: 'נכון: ' + m('x') + ' חיובי ו־' + m('y') + ' שלילי הם ימינה ולמטה.' },
      { t: m('(−2, −3)'), f: 'זה רביע ' + m('III') + ': ' + m('x') + ' שלילי וגם ' + m('y') + ' שלילי.' },
      { t: m('(−6, 1)'), f: 'זה רביע ' + m('II') + ': ' + m('x') + ' שלילי ו־' + m('y') + ' חיובי.' },
      { t: m('(4, 2)'), f: 'זה רביע ' + m('I') + ': שני השיעורים חיוביים.' }
    ], 'נכון. ימין ולמטה.', 'הרביעים נגד כיוון השעון: ימין־למטה הוא האחרון.',
    ['ברביע ' + m('IV') + ' ימינה ואז למטה.', m('x') + ' חיובי ו־' + m('y') + ' שלילי.', 'חפש זוג שבו הראשון חיובי והשני שלילי.']),
    scene({
      tA: 'על הצירים', sub: 'הנח נקודה על ציר ' + m('y') + ' מתחת לראשית, ואחר כך על ציר ' + m('x') + ' מימין לראשית. אפשר בגרירה, בחצים או במקלדת.',
      tip: 'כששיעור אחד הוא אפס, הנקודה על ציר ולא ברביע.',
      alt: 'מערכת צירים עם נקודה נגררת, שמניחים על ציר איקס או על ציר וואי',
      cue: 'הנח נקודה על כל ציר', cueDone: 'שתי הנקודות על הצירים. אפשר להמשיך ←',
      nudge: { target: 'moves', text: 'קרא איזה שיעור צריך להיות אפס, והזז לשם את הנקודה.' }, setup: axisScene
    }),
    qz('איזו נקודה בלי רביע?', 'איזו מהנקודות אינה שייכת לאף רביע?', 'חפש שיעור שהוא אפס.', [
      { t: m('(0, −5)'), c: true, f: m('x = 0') + ', לכן הנקודה על ציר ' + m('y') + ' ואינה בשום רביע.' },
      { t: m('(−1, −1)'), f: 'זה רביע ' + m('III') + ': שני השיעורים שליליים.' },
      { t: m('(5, −6)'), f: 'זה רביע ' + m('IV') + ': ' + m('x') + ' חיובי ו־' + m('y') + ' שלילי.' },
      { t: m('(−4, 2)'), f: 'זה רביע ' + m('II') + ': ' + m('x') + ' שלילי ו־' + m('y') + ' חיובי.' }
    ], 'נכון. אפס אינו חיובי ואינו שלילי.', 'חפש זוג שבו אחד השיעורים אפס.',
    ['בדוק אם יש בזוגות שיעור שהוא אפס.', 'נקודה על ציר אינה ברביע.', 'רק באחת האפשרויות ' + m('x = 0') + '.']),
    scene({
      tA: 'שיקוף נקודה', sub: 'בחר ציר מראה והנח את ' + m('Q') + ' בשיקוף של ' + m('P(4, −3)') + '. תמיד משקפים את ' + m('P') + ' המקורית.',
      tip: 'שיקוף בציר מחליף סימן אחד בלבד. המרחק מהציר נשמר.',
      alt: 'נקודה קבועה פי בריבוע הרביעי, ציר מראה מודגש ונקודה נגררת קיו עם קו מקווקו אליה',
      cue: 'שקף את P בציר x ואחר כך בציר y', cueDone: 'שני השיקופים נכונים. אפשר להמשיך ←',
      nudge: { target: 'moves', text: 'בציר x משתנה רק סימן y. הזז את Q לשם.' }, setup: mirrorScene
    }),
    qz('שיקוף בציר x', 'משקפים את ' + m('(4, −3)') + ' בציר ' + m('x') + '. מה הנקודה המתקבלת?', 'ציר ' + m('x') + ' הוא המראה, ולכן ' + m('x') + ' נשאר.', [
      { t: m('(4, 3)'), c: true, f: 'נכון: בשיקוף בציר ' + m('x') + ' משתנה רק סימן ' + m('y') + '.' },
      { t: m('(−4, −3)'), f: 'זה שיקוף בציר ' + m('y') + ': משתנה ' + m('x') + ' ולא ' + m('y') + '.' },
      { t: m('(−4, 3)'), f: 'החלפת את שני הסימנים, וזה שני שיקופים ולא אחד.' },
      { t: m('(−3, 4)'), f: 'הוחלפו מקומות ' + m('x') + ' ו־' + m('y') + '. זה אינו שיקוף בציר.' }
    ], 'נכון. רק y החליף סימן.', 'בציר x ה־x נשאר במקומו.',
    ['בדוק איזה שיעור נשאר כשהמראה היא ציר ' + m('x') + '.', 'הנקודה נשארת באותו מקום ימינה או שמאלה.', 'רק סימן ' + m('y') + ' מתהפך.']),
    scene({
      tA: 'משקפים צורה', sub: 'שקף את המשולש עד שיגיע לרביע ' + m('IV') + '. גרור את המראה אל ציר, לחץ על הכפתורים או הקש ' + m('X') + ' ו־' + m('Y') + '.',
      tip: 'שני שיקופים, אחד בכל ציר, מחליפים את שני הסימנים.',
      alt: 'משולש איי בי סי ברביע השני, עם תמונה משוקפת בצבע מלא וצורה מקורית מקווקוות',
      cue: 'הבא את המשולש לרביע IV', cueDone: 'המשולש ברביע IV. אפשר להמשיך ←',
      nudge: { target: 'rx', text: 'לחץ על שקף בציר x ואז על שקף בציר y.' }, setup: shapeScene
    }),
    qz('שיקוף בציר y', 'משקפים את ' + m('(−6, −2)') + ' בציר ' + m('y') + '. באיזה רביע התוצאה?', 'בציר ' + m('y') + ' רק ' + m('x') + ' משנה סימן.', [
      { t: 'רביע ' + m('IV'), c: true, f: 'נכון: ' + m('(−6, −2) → (6, −2)') + ', ' + m('x') + ' חיובי ו־' + m('y') + ' שלילי.' },
      { t: 'רביע ' + m('I'), f: 'זה היה מתקבל רק אם שני הסימנים מתהפכים: ' + m('(6, 2)') + '. בציר ' + m('y') + ' משתנה רק ' + m('x') + '.' },
      { t: 'רביע ' + m('II'), f: 'זו התוצאה בשיקוף בציר ' + m('x') + ': ' + m('(−6, 2)') + '.' },
      { t: 'רביע ' + m('III'), f: 'זה הרביע של הנקודה המקורית. אחרי שיקוף בציר ' + m('y') + ' כבר ' + m('x') + ' חיובי.' }
    ], 'מצוין. x החליף סימן.', 'חשב את הנקודה החדשה ואז קבע רביע.',
    ['כתוב את הנקודה החדשה.', 'שיקוף בציר ' + m('y') + ' מחליף את סימן ' + m('x') + ' בלבד.', m('(6, −2)') + ': ימינה ולמטה.'], 'לסיכום ←'),
    {
      mode: 'finish', tA: 'סיימת את ארבעת הרביעים', sub: 'הסימנים קובעים רביע, ושיקוף בציר מחליף סימן אחד.',
      tip: 'כל הכבוד. עכשיו אתה יודע לקרוא רביעים ולשקף נקודות.', cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'הכלל שלקחת איתך:',
      formula: m('I (+, +), II (−, +), III (−, −), IV (+, −)') + ' · שיקוף בציר ' + m('x') + ': ' + m('(x, −y)') + ' · בציר ' + m('y') + ': ' + m('(−x, y)') + '. נקודה על ציר אינה ברביע.'
    }
  ];

  window.NoamGame.boot({
    slug: 'arba-harivim', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'קביעת רביע לפי סימנים', math: '(−, +)' },
      { step: 3, name: 'נקודה ברביע IV', math: '(+, −)' },
      { step: 5, name: 'נקודה על ציר', math: 'x = 0' },
      { step: 7, name: 'שיקוף בציר x', math: '(x, −y)' },
      { step: 9, name: 'שיקוף בציר y', math: '(−x, y)' }
    ]
  });
}());
