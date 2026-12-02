/** נושא 51 — זוויות חד־צדדיות עם אליהו; דף לימוד: /co-interior-angles-grade-9. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 350, DEG = Math.PI / 180;
  var INK = PAL.ink, BLUE = '#1d4ed8', ORANGE = '#b45309', GOOD = '#166534', BAD = '#b91c1c';
  var CONTROL = 'min-width:44px;min-height:48px;padding:8px;border:2px solid ' + PAL.line
    + ';border-radius:10px;background:#fff;color:' + INK + ';font:700 15px Heebo,sans-serif;cursor:pointer';
  var FOCUS = '<style>.coHandle:focus-visible{outline:none}.coHandle:focus-visible .focusRing{stroke:#a16207;stroke-width:5}'
    + '#sceneExtra button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #1d4ed8;outline-offset:3px}</style>';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function round(v) { return Math.round(v * 100) / 100; }
  function polar(x, y, r, angle) {
    return { x: round(x + r * Math.cos(angle * DEG)), y: round(y - r * Math.sin(angle * DEG)) };
  }
  function attrs(node, values) {
    Object.keys(values).forEach(function (key) { node.setAttribute(key, String(values[key])); });
  }
  function txt(id, x, y, value, size, colour) {
    return '<text id="' + id + '" x="' + x + '" y="' + y + '" direction="ltr" text-anchor="middle"'
      + ' font-family="Heebo,sans-serif" font-weight="700" font-size="' + (size || 16) + '" fill="' + (colour || INK) + '">' + value + '</text>';
  }
  function sector(x, y, radius, start, span) {
    var p = polar(x, y, radius, start), q = polar(x, y, radius, start + span);
    return 'M' + x + ' ' + y + ' L' + p.x + ' ' + p.y + ' A' + radius + ' ' + radius + ' 0 '
      + (span > 180 ? '1' : '0') + ' 0 ' + q.x + ' ' + q.y + ' Z';
  }
  function wedge(id, center, start, span, colour, radius) {
    return '<path id="' + id + '" d="' + sector(center.x, center.y, radius || 25, start, span)
      + '" fill="' + colour + '" fill-opacity=".20" stroke="' + colour + '" stroke-width="2" pointer-events="none"/>';
  }
  function arrowMark(y) {
    return '<path d="M340 ' + (y - 6) + ' L348 ' + y + ' L340 ' + (y + 6)
      + ' M351 ' + (y - 6) + ' L359 ' + y + ' L351 ' + (y + 6) + '" fill="none" stroke="' + GOOD + '" stroke-width="2.5"/>';
  }
  function geometry(theta, top, bottom) {
    var half = (bottom - top) / 2, cot = Math.cos(theta * DEG) / Math.sin(theta * DEG);
    return { P: { x: round(201 + half * cot), y: top }, Q: { x: round(201 - half * cot), y: bottom }, theta: theta };
  }
  function baseFigure(g, tau, parallel) {
    var p = polar(g.P.x, g.P.y, 53, g.theta), q = polar(g.Q.x, g.Q.y, 49, g.theta + 180);
    var leftY = round(g.Q.y - (24 - g.Q.x) * Math.tan(tau * DEG));
    var rightY = round(g.Q.y - (378 - g.Q.x) * Math.tan(tau * DEG));
    return '<line x1="24" y1="' + g.P.y + '" x2="378" y2="' + g.P.y + '" stroke="' + INK + '" stroke-width="3"/>'
      + '<line id="lowerLine" x1="24" y1="' + leftY + '" x2="378" y2="' + rightY + '" stroke="' + INK + '" stroke-width="3"/>'
      + '<line x1="' + p.x + '" y1="' + p.y + '" x2="' + q.x + '" y2="' + q.y + '" stroke="' + BLUE + '" stroke-width="3"/>'
      + '<circle cx="' + g.P.x + '" cy="' + g.P.y + '" r="4" fill="' + INK + '"/>'
      + '<circle cx="' + g.Q.x + '" cy="' + g.Q.y + '" r="4" fill="' + INK + '"/>'
      + txt('lineA', 34, g.P.y - 12, 'a', 18) + txt('lineB', 34, leftY - 12, 'b', 18)
      + '<g id="parallelMarks" opacity="' + (parallel ? '1' : '0') + '">' + arrowMark(g.P.y) + arrowMark(g.Q.y) + '</g>';
  }
  function handle(id, lo, hi, current, label) {
    return '<g id="' + id + '" class="coHandle" tabindex="0" role="slider" aria-label="' + label
      + '" aria-valuemin="' + lo + '" aria-valuemax="' + hi + '" aria-valuenow="' + current + '" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="focusRing" r="21" fill="none" stroke="' + BLUE + '" stroke-width="3"/>'
      + '<circle r="5" fill="' + BLUE + '"/></g>';
  }
  function deltas(prefix, noun) {
    return '<div dir="ltr" style="display:grid;grid-template-columns:repeat(4,minmax(44px,1fr));gap:8px;width:100%;max-width:360px;margin:8px auto">'
      + [-5, -1, 1, 5].map(function (d) {
        return '<button type="button" id="' + prefix + (d < 0 ? 'Minus' : 'Plus') + Math.abs(d) + '" data-delta="' + d
          + '" aria-label="' + (d < 0 ? 'הקטן' : 'הגדל') + ' את ' + noun + ' ב־' + Math.abs(d) + ' מעלות" style="' + CONTROL + '">'
          + (d < 0 ? '−' : '+') + Math.abs(d) + '°</button>';
      }).join('') + '</div>';
  }
  function keyChange(event, setValue, current, low, high, confirm) {
    var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (delta) { event.preventDefault(); setValue(current + delta); }
    else if (event.key === 'Home') { event.preventDefault(); setValue(low); }
    else if (event.key === 'End') { event.preventDefault(); setValue(high); }
    else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); confirm(); }
  }
  function finishScene(ctx, message) {
    ctx.note(message, 'good'); ctx.sfx('correct'); ctx.burst(12); ctx.solved();
    ctx.say('מצוין. השתמשת במיקום הזוויות ובנתונים, לא רק במראה השרטוט.', { mood: 'happy', attn: true });
  }

  /* Spatial partner selection. */
  function partnerScene(ctx) {
    ctx.svg.setAttribute('role', 'group');
    var g = geometry(65, 95, 215), picked = 1, done = false;
    var spots = [polar(g.Q.x, g.Q.y, 58, 32.5), polar(g.Q.x, g.Q.y, 58, 122.5), polar(g.Q.x, g.Q.y, 58, 302.5)];
    var aSpot = polar(g.P.x, g.P.y, 59, 302.5);
    var names = ['B: בין הישרים ובאותו צד של החותך כמו A', 'C: בין הישרים ובצד הנגדי של החותך', 'D: מחוץ לתחום שבין הישרים'];
    ctx.draw(FOCUS + '<rect x="24" y="95" width="354" height="120" fill="' + PAL.soft + '" fill-opacity=".45"/>'
      + baseFigure(g, 0, true) + wedge('sectorA', g.P, 245, 115, ORANGE)
      + wedge('sectorB', g.Q, 0, 65, BLUE) + wedge('sectorC', g.Q, 65, 115, BLUE)
      + wedge('sectorD', g.Q, 245, 115, BLUE)
      + txt('angleA', aSpot.x, aSpot.y, 'A = 115°', 16, ORANGE)
      + spots.map(function (p, i) { return txt('candidate' + i, p.x, p.y - 27, ['B', 'C', 'D'][i], 19, BLUE); }).join('')
      + handle('pairHandle', 0, 2, picked, 'עדשת בחירת הזווית; גרירה או חיצים מחליפים מועמד, Enter או רווח בודקים'));
    var box = ctx.extra('<div style="display:grid;grid-template-columns:repeat(3,minmax(44px,1fr));gap:8px;margin:8px 0">'
      + ['B', 'C', 'D'].map(function (name, i) {
        return '<button type="button" id="partner' + name + '" data-partner="' + i + '" aria-pressed="false" style="' + CONTROL + '">בחר ' + name + '</button>';
      }).join('') + '</div><div id="partnerStatus" role="status" aria-live="polite" style="font-size:14px;text-align:center"></div>');
    var lens = ctx.el('pairHandle');
    function place(index) {
      if (done) return;
      picked = clamp(Math.round(index), 0, 2);
      attrs(lens, { transform: 'translate(' + spots[picked].x + ' ' + spots[picked].y + ')', 'aria-valuenow': picked, 'aria-valuetext': names[picked] });
      box.querySelector('#partnerStatus').textContent = 'נבחרה ' + names[picked];
      box.querySelectorAll('[data-partner]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-partner')) === picked));
      });
    }
    function check() {
      if (done) return;
      if (picked === 0) {
        attrs(ctx.el('sectorB'), { fill: GOOD, stroke: GOOD, 'fill-opacity': '.38' });
        ctx.caption(m('115° + 65° = 180°'));
        done = true;
        finishScene(ctx, 'A ו־B נמצאות בשתי נקודות חיתוך שונות, בין הישרים ובאותו צד של החותך. לכן הן חד־צדדיות פנימיות. כיוון שהישרים מקבילים, סכומן ' + m('180°') + '.');
      } else if (picked === 1) {
        ctx.sfx('error'); ctx.note('C פנימית, אבל בצד הנגדי של החותך. A ו־C הן מתחלפות ושוות במקבילים; כאן מחפשים בת־זוג באותו צד, שסכומה עם A הוא ' + m('180°') + '.');
      } else {
        ctx.sfx('error'); ctx.note('D נמצאת מחוץ לתחום שבין הישרים. A ו־D מתאימות ושוות במקבילים, אבל אינן חד־צדדיות פנימיות.');
      }
    }
    box.querySelectorAll('[data-partner]').forEach(function (b) {
      b.setAttribute('aria-label', 'בחר ובדוק את זווית ' + ['B', 'C', 'D'][Number(b.getAttribute('data-partner'))]);
      b.addEventListener('click', function () { place(Number(b.getAttribute('data-partner'))); check(); });
    });
    lens.addEventListener('keydown', function (e) { keyChange(e, place, picked, 0, 2, check); });
    ctx.drag(lens, {
      move: function (x, y) {
        var best = 0, distance = Infinity;
        spots.forEach(function (p, i) {
          var d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
          if (d < distance) { distance = d; best = i; }
        });
        place(best);
      },
      end: check
    });
    ctx.register('partnerControls', box); place(picked);
    ctx.caption('התחום הצבוע הוא בין שני הישרים המקבילים');
    ctx.note('בחר בת־זוג ל־A: גם פנימית וגם באותו צד של החותך. גרור את העדשה ושחרר, לחץ על כפתור, או השתמש בחיצים וב־Enter או ברווח.');
  }

  /* Angle assembly at a common vertex. */
  function assemblyScene(ctx) {
    ctx.svg.setAttribute('role', 'group');
    var g = geometry(56, 55, 140), guess = 60, done = false;
    var pivot = { x: 201, y: 282 }, radius = 81;
    var aLab = polar(g.P.x, g.P.y, 48, 298), bLab = polar(g.Q.x, g.Q.y, 44, 28);
    ctx.draw(FOCUS + baseFigure(g, 0, true) + wedge('givenAlpha', g.P, 236, 124, ORANGE, 23)
      + wedge('unknownBeta', g.Q, 0, 56, BLUE, 23)
      + txt('givenText', aLab.x, aLab.y, '124°', 17, ORANGE) + txt('unknownText', bLab.x, bLab.y, 'β = ?', 17, BLUE)
      + '<path d="' + sector(pivot.x, pivot.y, radius + 5, 0, 180) + '" fill="#f8fafc" stroke="' + INK + '" stroke-width="2" stroke-dasharray="5 5"/>'
      + wedge('copyAlpha', pivot, 0, 124, ORANGE, radius) + wedge('copyBeta', pivot, 124, guess, BLUE, radius)
      + '<line id="betaRay" x1="201" y1="282" x2="120" y2="282" stroke="' + BLUE + '" stroke-width="3"/>'
      + txt('alphaCopyLabel', 231, 234, '124°', 17, ORANGE) + txt('betaCopyLabel', 324, 211, 'β = 60°', 17, BLUE)
      + txt('straightLabel', 201, 322, '180°', 18, INK)
      + handle('assemblyHandle', 20, 80, guess, 'גודל הזווית המועתקת ביתא; גרירה או חיצים משנים במעלה אחת, Enter או רווח בודקים'));
    var box = ctx.extra('<div style="text-align:center;font-size:14px">למטה: העתק של הזוויות לקודקוד משותף; המסגרת המקווקוות היא זווית שטוחה.</div>'
      + deltas('assembly', 'הניחוש לביתא') + '<div id="assemblyStatus" role="status" aria-live="polite" style="text-align:center;font-weight:700"></div>');
    var slider = ctx.el('assemblyHandle');
    function renderGuess(value) {
      if (done) return;
      guess = clamp(Math.round(value), 20, 80);
      var endpoint = polar(pivot.x, pivot.y, radius, 124 + guess);
      attrs(ctx.el('copyBeta'), { d: sector(pivot.x, pivot.y, radius, 124, guess), stroke: guess === 56 ? GOOD : BLUE });
      attrs(ctx.el('betaRay'), { x2: endpoint.x, y2: endpoint.y });
      attrs(slider, { transform: 'translate(' + endpoint.x + ' ' + endpoint.y + ')', 'aria-valuenow': guess,
        'aria-valuetext': 'ביתא ' + guess + ' מעלות; הסכום עם 124 הוא ' + (124 + guess) + ' מעלות' });
      ctx.el('betaCopyLabel').textContent = 'β = ' + guess + '°';
      box.querySelector('#assemblyStatus').textContent = 'ניחוש לביתא: ' + guess + ' מעלות; יחד: ' + (124 + guess) + ' מעלות';
      ctx.caption(m('124° + ' + guess + '° = ' + (124 + guess) + '°'));
      ctx.note(guess === 56 ? 'ההעתקים מילאו בדיוק זווית שטוחה. בדוק את החישוב בכפתור או ב־Enter או ברווח.'
        : (guess > 56 ? 'ההעתק הכחול חורג מהזווית השטוחה. הקטן את ביתא.' : 'עדיין נשאר רווח בזווית השטוחה. הגדל את ביתא.'));
    }
    function checkAssembly() {
      if (done) return;
      if (guess !== 56) {
        ctx.sfx('error'); ctx.note('הישרים בשרטוט העליון מקבילים, והזוויות פנימיות באותו צד של החותך. צריך סכום ' + m('180°') + '; הניחוש שלך נותן ' + m((124 + guess) + '°') + '.');
        return;
      }
      done = true;
      finishScene(ctx, 'ההעתקים ממחישים את סכום הזוויות; הנתון של ישרים מקבילים ומיקום הזוג מצדיק את הכלל. ' + m('β = 180° − 124° = 56°') + '.');
    }
    box.querySelectorAll('[data-delta]').forEach(function (b) {
      b.addEventListener('click', function () { renderGuess(guess + Number(b.getAttribute('data-delta'))); });
    });
    slider.addEventListener('keydown', function (e) { keyChange(e, renderGuess, guess, 20, 80, checkAssembly); });
    ctx.drag(slider, {
      move: function (x, y) {
        var angle = Math.atan2(pivot.y - y, x - pivot.x) / DEG;
        if (angle < 0) angle += 360;
        renderGuess(angle - 124);
      },
      end: checkAssembly
    });
    var checkButton = ctx.button('בדוק: האם שתי הזוויות יוצרות 180 מעלות?', checkAssembly, { id: 'assemblyCheck', target: 'assemblyCheck' });
    checkButton.style.minHeight = '48px'; checkButton.setAttribute('aria-label', 'בדוק את סכום הזוויות המועתקות');
    ctx.register('assemblyControls', box); renderGuess(guess);
  }

  /* Converse: adjustable lower line and proof. */
  function converseScene(ctx) {
    ctx.svg.setAttribute('role', 'group');
    var g = geometry(70, 95, 205), tilt = 10, done = false;
    var aLab = polar(g.P.x, g.P.y, 51, 305);
    ctx.draw(FOCUS + baseFigure(g, tilt, false) + wedge('converseAlpha', g.P, 250, 110, ORANGE)
      + wedge('converseBeta', g.Q, tilt, 70 - tilt, BLUE)
      + txt('converseAText', aLab.x, aLab.y, 'α = 110°', 16, ORANGE)
      + txt('converseBText', 246, 181, 'β = 60°', 16, BLUE)
      + txt('converseSum', 201, 299, '110° + 60° = 170°', 19)
      + handle('converseHandle', -15, 15, tilt, 'הטיית הישר b במעלות; גרירה או חיצים משנים, Enter או רווח בודקים את הסכום'));
    var box = ctx.extra(deltas('converse', 'הטיית הישר התחתון')
      + '<div id="converseStatus" role="status" aria-live="polite" style="text-align:center;font-weight:700"></div>'
      + '<div style="display:grid;gap:8px;margin-top:8px"><button type="button" id="converseProve" disabled style="' + CONTROL + '">'
      + 'שתי הזוויות פנימיות באותו צד וסכומן 180 מעלות; לפי המשפט ההפוך, הישרים מקבילים.</button>'
      + '<button type="button" id="converseLooks" style="' + CONTROL + '">מספיק שהישרים נראים מקבילים בשרטוט.</button></div>');
    var slider = ctx.el('converseHandle'), proofButton = box.querySelector('#converseProve');
    proofButton.setAttribute('aria-label', 'הוכח מקבילות בעזרת סכום זוויות חד־צדדיות פנימיות');
    function setTilt(value) {
      if (done) return;
      tilt = clamp(Math.round(value), -15, 15);
      var endpoint = polar(g.Q.x, g.Q.y, 140, tilt), beta = 70 - tilt;
      var leftY = round(g.Q.y - (24 - g.Q.x) * Math.tan(tilt * DEG));
      attrs(ctx.el('lowerLine'), { y1: leftY, y2: round(g.Q.y - (378 - g.Q.x) * Math.tan(tilt * DEG)) });
      attrs(ctx.el('lineB'), { y: leftY - 12 });
      attrs(ctx.el('converseBeta'), { d: sector(g.Q.x, g.Q.y, 25, tilt, beta) });
      ctx.el('converseBText').textContent = 'β = ' + beta + '°';
      ctx.el('converseSum').textContent = '110° + ' + beta + '° = ' + (110 + beta) + '°';
      attrs(slider, { transform: 'translate(' + endpoint.x + ' ' + endpoint.y + ')', 'aria-valuenow': tilt,
        'aria-valuetext': 'הטיית הישר ' + tilt + ' מעלות; ביתא ' + beta + ' מעלות; סכום החד־צדדיות ' + (110 + beta) + ' מעלות' });
      proofButton.disabled = tilt !== 0;
      proofButton.setAttribute('aria-disabled', String(tilt !== 0));
      box.querySelector('#converseStatus').textContent = 'הטיה: ' + tilt + ' מעלות; סכום: ' + (110 + beta) + ' מעלות';
      ctx.caption(m('α + β = ' + (180 - tilt) + '°'));
      ctx.note(tilt === 0 ? 'הסכום הוא בדיוק ' + m('180°') + '. כעת בחר נימוק מלא להוכחת מקבילות; מראה בלבד אינו הוכחה.'
        : 'הזוויות הן פנימיות באותו צד, אבל הסכום כרגע אינו ' + m('180°') + '. כוון את הישר בגרירה, בכפתורים או בחיצים.');
    }
    function inspectSum() {
      if (done) return;
      if (tilt !== 0) { ctx.sfx('error'); ctx.note('הסכום הוא ' + m((180 - tilt) + '°') + ', ולכן התנאי למקבילות אינו מתקיים. המשך לכוון.'); }
      else ctx.note('הסכום נכון. המקבילות עדיין צריכה נימוק: הפעל את כפתור המשפט ההפוך.');
    }
    box.querySelectorAll('[data-delta]').forEach(function (b) {
      b.addEventListener('click', function () { setTilt(tilt + Number(b.getAttribute('data-delta'))); });
    });
    proofButton.addEventListener('click', function () {
      if (done || tilt !== 0) return;
      done = true; ctx.el('parallelMarks').setAttribute('opacity', '1');
      finishScene(ctx, 'במישור, חותך פוגש שני ישרים שונים בשתי נקודות שונות. α ו־β פנימיות באותו צד, ו־' + m('110° + 70° = 180°') + '. לכן, לפי המשפט ההפוך של זוויות חד־צדדיות פנימיות, ' + m('a ∥ b') + '.');
    });
    box.querySelector('#converseLooks').addEventListener('click', function () {
      if (done) return;
      ctx.sfx('error'); ctx.note('מראה השרטוט אינו נתון. צריך שתי זוויות חד־צדדיות פנימיות בשתי נקודות חיתוך, שסכומן בדיוק ' + m('180°') + ', ולהשתמש במשפט ההפוך.');
    });
    slider.addEventListener('keydown', function (e) { keyChange(e, setTilt, tilt, -15, 15, inspectSum); });
    ctx.drag(slider, {
      move: function (x, y) { setTilt(Math.atan2(g.Q.y - y, Math.max(1, x - g.Q.x)) / DEG); },
      end: inspectSum
    });
    ctx.register('converseControls', box); setTilt(tilt);
  }

  function quizFigure(theta, tau, upper, lower, adjacent) {
    return function (ctx) {
      ctx.svg.setAttribute('role', 'img');
      var g = geometry(theta, 85, 205), aLab = polar(g.P.x, g.P.y, 59, 270 + theta / 2);
      var bLab = polar(g.Q.x, g.Q.y, 59, (theta + tau) / 2);
      var svg = baseFigure(g, tau, false) + wedge('quizAlpha', g.P, theta + 180, 180 - theta, ORANGE)
        + txt('quizAText', aLab.x, aLab.y, upper, 17, ORANGE);
      if (adjacent) {
        var eLab = polar(g.P.x, g.P.y, 55, theta / 2);
        svg += wedge('quizAdjacent', g.P, 0, theta, BLUE) + txt('quizEText', eLab.x, eLab.y, adjacent, 17, BLUE);
      } else {
        svg += wedge('quizBeta', g.Q, tau, theta - tau, BLUE) + txt('quizBText', bLab.x, bLab.y, lower, 17, BLUE);
      }
      ctx.draw(svg);
    };
  }

  var steps = [
    {
      mode: 'intro', tA: 'זוויות חד־צדדיות עם אליהו',
      sub: 'בין שני ישרים, באותו צד של חותך: סכום במקום שוויון, ואיך מוכיחים מקבילות.',
      tip: 'שלום, אני אליהו. נזהה זוג פנימי באותו צד של החותך, נרכיב זווית שטוחה, ואז נשתמש במשפט ההפוך.',
      eq: m('α + β = 180°'),
      note: 'במישור, כשחותך פוגש שני ישרים מקבילים בשתי נקודות שונות, זוויות חד־צדדיות פנימיות משלימות ל־' + m('180°') + '. גם להפך: אם זוג כזה משלים ל־' + m('180°') + ', שני הישרים מקבילים.',
      cue: 'קודם מזהים את המיקום, אחר כך מחשבים', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'עדשת החיפוש: פנימיות ובאותו צד',
      sub: 'גרור את העדשה אל בת־הזוג של A ושחרר; אפשר גם בכפתורים או בחיצים ואז Enter או רווח.',
      tip: 'הצבע הבהיר מסמן את התחום שבין שני הישרים המקבילים. חפש זווית פנימית באותו צד של החותך כמו A.',
      aspect: [W, H], alt: 'שני ישרים מקבילים וחותך. A פנימית מימין בקודקוד העליון. B פנימית באותו צד בקודקוד התחתון, C פנימית בצד הנגדי, D חיצונית. עדשה נגררת בוחרת מועמד.',
      cue: 'בחר בת־זוג פנימית באותו צד', cueDone: 'המיקום והסכום זוהו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'partnerControls', text: 'חפש זווית בין הישרים ובאותו צד של החותך כמו A. כפתורי B, C, D פועלים גם במקלדת.' }, setup: partnerScene
    },
    {
      mode: 'quiz', tA: 'מחשבים בת־זוג, לא מעתיקים זווית',
      sub: 'הישרים מקבילים. שתי הזוויות המסומנות חד־צדדיות פנימיות; אחת ' + m('128°') + '. מהי השנייה?',
      tip: 'הן בשתי נקודות חיתוך, בין הישרים ובאותו צד. במקבילים הסכום הוא 180 מעלות, לא שוויון.',
      aspect: [W, 310], alt: 'שני ישרים מקבילים וחותך; זווית פנימית עליונה מימין 128 מעלות, והפנימית התחתונה באותו צד מסומנת ביתא.',
      setup: quizFigure(52, 0, '128°', 'β = ?'), btn: 'המשך ←',
      win: 'נכון. זוויות חד־צדדיות פנימיות במקבילים משלימות ל־180 מעלות.',
      wrongSay: 'בדוק את הסכום: מה צריך להוסיף ל־128 כדי לקבל 180?',
      opts: [
        { t: m('128°'), f: 'זו העתקה של הזווית הנתונה. שוויון מתאים למתאימות ולמתחלפות במקבילים, אך כאן הסכום צריך להיות 180 מעלות.' },
        { t: m('62°'), f: 'בדיקת חיבור נותנת ' + m('128° + 62° = 190°') + '. הסכום הנדרש הוא 180 מעלות.' },
        { t: m('52°'), c: true, f: 'נכון: ' + m('180° − 128° = 52°') + ', ואכן ' + m('128° + 52° = 180°') + '.' },
        { t: m('232°'), f: 'חיסרת מ־360 במקום מ־180: ' + m('360° − 128° = 232°') + '. כאן נדרשת זווית שטוחה, לא סיבוב שלם.' }
      ],
      hints: ['בזוג חד־צדדיות פנימיות במקבילים מחפשים סכום, לא שוויון.', 'חשב ' + m('180° − 128°') + ' ואמת בחיבור.']
    },
    {
      mode: 'scene', tA: 'מרכיבים זווית שטוחה',
      sub: 'קבע את ביתא בהעתק התחתון: בגרירת קצה הזווית, בכפתורים או בחיצים; Enter או רווח בודקים.',
      tip: 'למעלה נתון זוג חד־צדדיות פנימיות במקבילים. למטה מעתיקים אותן לקודקוד משותף כדי להמחיש את הסכום.',
      aspect: [W, H], alt: 'למעלה זוג חד־צדדיות פנימיות במקבילים: 124 מעלות וביתא לא ידועה. למטה העתק של 124 מעלות וצמוד אליו מד ניחוש כחול לביתא, עם מסגרת חצי מעגל של 180 מעלות.',
      cue: 'מצא ביתא כך שההעתקים ימלאו בדיוק חצי מעגל', cueDone: 'הסכום 180 והחישוב נכונים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'assemblyControls', text: 'אם ההעתק הכחול חורג מחצי המעגל, הקטן אותו בגרירה, בכפתורים או בחיצים. בדוק בכפתור או ב־Enter.' }, setup: assemblyScene
    },
    {
      mode: 'quiz', tA: 'סכום זוויות הופך למשוואה',
      sub: 'שני ישרים מקבילים וחותך יוצרים חד־צדדיות פנימיות שמידותיהן במעלות הן ' + m('3x + 12') + ' ו־' + m('2x + 18') + '. מהו ' + m('x') + '?',
      tip: 'חבר את שני הביטויים והשווה ל־180. אחרי הפתרון בדוק ששתי הזוויות חיוביות וקטנות מ־180 מעלות.',
      aspect: [W, 310], alt: 'שתי זוויות פנימיות באותו צד של חותך בין מקבילים, מסומנות שלוש איקס ועוד שתים עשרה ושתיים איקס ועוד שמונה עשרה.',
      setup: quizFigure(78, 0, '3x + 12', '2x + 18'), btn: 'המשך ←',
      win: 'נכון. סכום הביטויים 180, ומתקבל x שווה 30. הזוויות הן 102 ו־78 מעלות.',
      wrongSay: 'לא משווים את הזוויות זו לזו. מחברים את שני הביטויים ומשווים ל־180.',
      opts: [
        { t: m('x = 6'), f: 'השווית ' + m('3x + 12 = 2x + 18') + '. זה נותן שתי זוויות של 30 מעלות וסכום 60, ולא 180.' },
        { t: m('x = 30'), c: true, f: m('3x + 12 + 2x + 18 = 180') + ', לכן ' + m('5x + 30 = 180') + ', ' + m('5x = 150') + ', ' + m('x = 30') + '. בדיקה: ' + m('102° + 78° = 180°') + '.' },
        { t: m('x = 36'), f: 'השמטת את הקבועים 12 ו־18. בהצבת 36 מקבלים ' + m('120° + 90° = 210°') + ', לא 180.' },
        { t: m('x = 150'), f: '150 הוא הערך של ' + m('5x') + ', לא של x. צריך לחלק בחמש. בהצבת 150 מתקבלות מידות 462 ו־318 מעלות, שאינן זוויות הפנים המתוארות.' }
      ],
      hints: ['כתוב סכום: ' + m('(3x + 12) + (2x + 18) = 180') + '.', 'כנס איברים: ' + m('5x + 30 = 180') + '. חיסור 30 ואחריו חלוקה בחמש נותנים את x.']
    },
    {
      mode: 'scene', tA: 'מכוונים ישר — ומוכיחים מקבילות',
      sub: 'הזז את קצה הישר התחתון בגרירה, בכפתורים או בחיצים. Enter או רווח בודקים סכום; אחר כך בחר נימוק.',
      tip: 'אין נתון של מקבילות. נשתמש בחד־צדדיות פנימיות ובסכום המדויק כדי להוכיח שהישרים מקבילים.',
      aspect: [W, H], alt: 'חותך קבוע פוגש ישר עליון וישר תחתון שניתן לסובב. הזווית העליונה 110 מעלות, והתחתונה משתנה עם סיבוב הישר. סכומן מוצג, ויש לבחור הוכחה לפי המשפט ההפוך.',
      cue: 'השג סכום 180 ובחר נימוק מלא', cueDone: 'המקבילות הוכחה במשפט ההפוך. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'converseControls', text: 'כוון את הישר עד שהסכום הוא 180 בדיוק, ואז הפעל את כפתור הנימוק של המשפט ההפוך.' }, setup: converseScene
    },
    {
      mode: 'quiz', tA: 'מנתון זוויות למסקנה על ישרים',
      sub: 'במישור, חותך פוגש שני ישרים שונים בשתי נקודות שונות. שתי זוויות חד־צדדיות פנימיות הן ' + m('104°') + ' ו־' + m('76°') + '. מה אפשר להסיק?',
      tip: 'הפעם המקבילות אינה נתונה. בדוק את המיקום ואת סכום הזוויות, והשתמש במשפט ההפוך.',
      aspect: [W, 310], alt: 'שני ישרים בלי סימון מקבילות וחותך. זוויות פנימיות באותו צד בשתי נקודות החיתוך הן 104 ו־76 מעלות.',
      setup: quizFigure(76, 0, '104°', '76°'), btn: 'המשך ←',
      win: 'נכון. סכום חד־צדדיות פנימיות הוא 180 מעלות, ולכן לפי המשפט ההפוך הישרים מקבילים.',
      wrongSay: 'אין צורך שהזוויות יהיו שוות. תנאי המשפט ההפוך הוא זוג חד־צדדיות פנימיות שסכומן 180.',
      opts: [
        { t: 'הישרים אינם מקבילים כי הזוויות אינן שוות', f: 'חד־צדדיות פנימיות אינן חייבות להיות שוות. כאן ' + m('104° + 76° = 180°') + ', וזה התנאי למקבילות.' },
        { t: 'הישרים מקבילים כי הזוויות צמודות באותה נקודה', f: 'הזוויות הנתונות בשתי נקודות חיתוך שונות, ולכן אינן צמודות באותה נקודה. הנימוק הנכון הוא המשפט ההפוך לחד־צדדיות פנימיות.' },
        { t: 'אי אפשר להסיק דבר בלי נתון מראש שהישרים מקבילים', f: 'במשפט ההפוך מתחילים מסכום הזוויות ומסיקים מקבילות; אין צורך לקבל אותה מראש.' },
        { t: 'הישרים מקבילים: החד־צדדיות הפנימיות משלימות ל־180 מעלות', c: true, f: 'נכון: החותך יוצר זוג פנימי באותו צד בשתי נקודות שונות, ו־' + m('104° + 76° = 180°') + '. לפי המשפט ההפוך, ' + m('a ∥ b') + '.' }
      ],
      hints: ['חשב את הסכום של 104 ו־76.', 'אם זוג חד־צדדיות פנימיות משלים ל־180 מעלות, המשפט ההפוך מוכיח מקבילות.']
    },
    {
      mode: 'quiz', tA: '180 מעלות — אבל לא הזוג הנדרש',
      sub: 'חותך פוגש את הישרים ' + m('a') + ' ו־' + m('b') + '. באותה נקודת חיתוך עם a יש שתי זוויות צמודות ' + m('118°') + ' ו־' + m('62°') + '. האם זה מוכיח ' + m('a ∥ b') + '?',
      tip: 'בדוק איפה נמדדו הזוויות. סכום 180 לבדו אינו מספיק: המשפט ההפוך דורש חד־צדדיות פנימיות בשתי נקודות שונות.',
      aspect: [W, 310], alt: 'חותך פוגש שני ישרים בלי סימון מקבילות. ליד נקודת החיתוך העליונה בלבד מסומנות שתי זוויות צמודות 118 ו־62 מעלות; אין מידת זווית בנקודת החיתוך התחתונה.',
      setup: quizFigure(62, 12, '118°', '', '62°'), btn: 'לסיכום ←',
      win: 'נכון. זוויות צמודות על ישר משלימות ל־180 תמיד; הן אינן מעידות על הישר השני.',
      wrongSay: 'לא כל זוג שסכומו 180 מתאים למשפט ההפוך. צריך שתי נקודות חיתוך, פנימיות ואותו צד של החותך.',
      opts: [
        { t: 'כן, כל שתי זוויות שסכומן 180 מוכיחות מקבילות', f: 'סכום 180 ללא תנאי מיקום אינו מספיק. זוויות צמודות באותה נקודה נותנות סכום כזה גם כש־a ו־b אינם מקבילים.' },
        { t: 'לא, זהו זוג צמוד באותה נקודה ולא זוג חד־צדדיות פנימיות', c: true, f: 'נכון: ' + m('118° + 62° = 180°') + ', אבל שתי הזוויות צמודות באותה נקודת חיתוך. נדרש זוג פנימי באותו צד, אחת ליד a והשנייה ליד b; אין כאן מידע על הזווית ליד b.' },
        { t: 'כן, כי 118 ו־62 הן זוויות שוות', f: m('118° ≠ 62°') + '. הן משלימות, לא שוות; ומיקומן באותה נקודה אינו מאפשר הוכחת מקבילות.' },
        { t: 'לא, כי זוויות צמודות צריכות להשלים ל־360 מעלות', f: 'המסקנה שלא הוכחה מקבילות נכונה, אך הנימוק שגוי. זוויות צמודות שהשוקיים האחרות שלהן קרניים נגדיות משלימות ל־180; 360 הוא סיבוב שלם.' }
      ],
      hints: ['האם הזוויות נמצאות ליד שני ישרים שונים, או באותה נקודת חיתוך?', 'סכום 180 של זוג צמוד נובע מקו ישר. בלי זוג חד־צדדיות פנימיות בשתי נקודות שונות, אין הוכחת מקבילות.']
    },
    {
      mode: 'finish', tA: 'זיהית, השלמת והוכחת',
      sub: 'חד־צדדיות פנימיות: מיקום מדויק, סכום 180 במקבילים, ומשפט הפוך עם כל התנאים.',
      tip: 'כל הכבוד. קודם שואלים איפה הזוויות, ואז אם מקבילות נתונה או שצריך להוכיח אותה. מתאימות ומתחלפות שוות במקבילים; חד־צדדיות פנימיות משלימות.',
      cue: 'אפשר לשחק שוב ולנמק בכל שלב', btn: 'שחק שוב ↻',
      finalLead: 'במישור, לזוג חד־צדדיות פנימיות הנוצר מחותך ושני ישרים שונים בשתי נקודות שונות:',
      formula: m('a ∥ b ⇔ α + β = 180°') + ' · שתי הזוויות בין הישרים, באותו צד של החותך. זוג צמוד באותה נקודה אינו מספיק להוכחת מקבילות.'
    }
  ];

  window.NoamGame.boot({
    slug: 'same-side-interior-angles-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'השלמת חד־צדדיות במקבילים', math: '128° + 52° = 180°' },
      { step: 4, name: 'בניית משוואת סכום זוויות', math: '5x + 30 = 180 ⇒ x = 30' },
      { step: 6, name: 'הוכחת מקבילות במשפט ההפוך', math: '104° + 76° = 180° ⇒ a ∥ b' },
      { step: 7, name: 'בדיקת מיקום ותנאי המשפט', math: '118° + 62° = 180°' }
    ]
  });
}());
