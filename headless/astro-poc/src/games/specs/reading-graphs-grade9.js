/** קריאת גרפים — קוראים צירים, נקודות ומגמות בהקשר. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402;
  var H = 270;
  var GOOD = '#1d7a46';
  var BAD = '#b4233d';
  var GRID = '#d9e6eb';

  function svgText(x, y, text, size, color, anchor) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle')
      + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 14)
      + '" fill="' + (color || PAL.ink) + '">' + text + '</text>';
  }
  function svgHebrew(x, y, text, size, color, anchor) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle')
      + '" direction="rtl" font-family="Heebo, sans-serif" font-size="' + (size || 14)
      + '" font-weight="700" fill="' + (color || PAL.ink) + '">' + text + '</text>';
  }

  function pointScene(ctx, cfg) {
    var left = 80, right = 344, top = 53, bottom = 218;
    var dx = (right - left) / 4, dy = (bottom - top) / 6;
    var xIndex = 0, yIndex = 0;
    var handle, readout;
    function px(x) { return left + x * dx; }
    function py(y) { return bottom - y * dy; }
    function actualX(x) { return x * cfg.xStep; }
    function actualY(y) { return cfg.yBase + y * cfg.yStep; }
    function coordinateText() { return '(' + actualX(xIndex) + ', ' + actualY(yIndex) + ')'; }
    function marker() {
      handle.setAttribute('transform', 'translate(' + px(xIndex) + ' ' + py(yIndex) + ')');
      handle.setAttribute('aria-label', 'סמן הנקודה בגרף; כעת ' + coordinateText()
        + '; חץ ימינה או שמאלה משנה את x, וחץ למעלה או למטה משנה את y');
      readout.textContent = coordinateText();
    }
    function currentReading() {
      return 'x = ' + actualX(xIndex) + ', y = ' + actualY(yIndex);
    }
    function updateMessage() {
      marker();
      if (actualX(xIndex) === cfg.goalX && actualY(yIndex) === cfg.goalY) {
        ctx.caption(m(coordinateText()));
        ctx.note(cfg.correctNote, 'good');
        if (!ctx.get('pointSolved')) {
          ctx.set({ pointSolved: true });
          ctx.sfx('correct'); ctx.burst(12); ctx.solved();
        }
      } else {
        ctx.set({ pointSolved: false });
        ctx.caption(m(currentReading()));
        var targetX = cfg.goalX, targetY = cfg.goalY;
        if (actualX(xIndex) !== targetX) {
          ctx.note('בדקו את ערך x: ' + m(String(targetX)) + ' ' + cfg.xUnit
            + ' הוא המקום המבוקש. הגובה לבדו לא קובע את x.');
        } else if (actualY(yIndex) !== targetY) {
          ctx.note('ה־x כבר במקום הנכון. קראו את גובה הנקודה לפי ציר y: צריך להיות '
            + m(String(targetY)) + ' ' + cfg.yUnit + '.');
        } else ctx.note('המשיכו להזיז את הסמן עד ש־x ו־y יתאימו יחד.');
      }
    }
    function commit(nextX, nextY) {
      xIndex = Math.max(0, Math.min(4, nextX));
      yIndex = Math.max(0, Math.min(6, nextY));
      updateMessage();
    }

    var out = '<style>#pointHandle:focus-visible circle:first-child{stroke:' + PAL.warm
      + ';stroke-width:4}#pointHandle{cursor:grab}</style>'
      + svgHebrew(201, 23, cfg.heading, 15, PAL.ink)
      + svgHebrew(201, 43, cfg.scaleLine, 12, PAL.main)
      + '<g stroke="' + GRID + '" stroke-width="1">';
    for (var yi = 0; yi <= 6; yi++) {
      var gy = py(yi);
      out += '<line x1="' + left + '" y1="' + gy + '" x2="' + right + '" y2="' + gy + '"/>';
    }
    for (var xi = 0; xi <= 4; xi++) {
      var gx = px(xi);
      out += '<line x1="' + gx + '" y1="' + top + '" x2="' + gx + '" y2="' + bottom + '"/>';
    }
    out += '</g><g stroke="' + PAL.ink + '" stroke-width="2.2" fill="none">'
      + '<path d="M' + left + ' ' + (top - 3) + ' V' + bottom + ' H' + right + '"/>'
      + '<path d="M' + (right - 6) + ' ' + (bottom - 4) + ' L' + right + ' ' + bottom + ' L' + (right - 6) + ' ' + (bottom + 4) + '"/>'
      + '<path d="M' + (left - 4) + ' ' + (top + 6) + ' L' + left + ' ' + top + ' L' + (left + 4) + ' ' + (top + 6) + '"/></g>';
    for (var yTick = 0; yTick <= 6; yTick++) {
      out += svgText(left - 22, py(yTick) + 5, String(actualY(yTick)), 12, PAL.ink, 'end');
    }
    for (var xTick = 0; xTick <= 4; xTick++) {
      out += svgText(px(xTick), bottom + 18, String(actualX(xTick)), 12, PAL.ink);
    }
    out += '<text x="22" y="138" transform="rotate(-90 22 138)" text-anchor="middle" direction="rtl"'
      + ' font-family="Heebo, sans-serif" font-size="12" font-weight="700" fill="' + PAL.ink + '">'
      + cfg.yName + ' (' + cfg.yUnit + ')</text>';
    out += svgHebrew(201, 258, cfg.xName + ' (' + cfg.xUnit + ')', 12, PAL.ink);
    if (cfg.data) {
      var pts = cfg.data.map(function (value, i) { return px(i) + ',' + py((value - cfg.yBase) / cfg.yStep); }).join(' ');
      out += '<polyline points="' + pts + '" fill="none" stroke="' + PAL.main + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
      cfg.data.forEach(function (value, i) {
        out += '<circle cx="' + px(i) + '" cy="' + py((value - cfg.yBase) / cfg.yStep)
          + '" r="5" fill="#fff" stroke="' + PAL.main + '" stroke-width="3"/>';
      });
    }
    out += '<g id="pointHandle" tabindex="0" role="button" aria-label="סמן הנקודה בגרף"'
      + ' style="cursor:grab"><circle cx="0" cy="0" r="30" fill="#ffffff" fill-opacity=".02" stroke="' + PAL.main + '" stroke-width="2"/>'
      + '<circle cx="0" cy="0" r="11" fill="' + PAL.warm + '" stroke="' + PAL.ink + '" stroke-width="2.5"/>'
      + '<path d="M-17 0 H17 M0 -17 V17" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/></g>';
    ctx.draw(out);
    handle = ctx.el('pointHandle');
    var extra = ctx.extra('<div class="sceneStrip" style="gap:8px;padding:8px 10px">'
      + '<b>מיקום הסמן</b><div id="pointReadout" role="status" aria-live="polite"><bdi class="math" dir="ltr" data-coords></bdi></div>'
      + '<div class="stepper" dir="ltr">'
      + '<div class="unit"><button type="button" id="point-x-dec" aria-label="הקטן את x ב־' + cfg.xStep + ' ' + cfg.xUnit + '">−</button>'
      + '<b>x · ' + cfg.xUnit + '</b><button type="button" id="point-x-inc" aria-label="הגדל את x ב־' + cfg.xStep + ' ' + cfg.xUnit + '">+</button></div>'
      + '<div class="unit"><button type="button" id="point-y-dec" aria-label="הקטן את y ב־' + cfg.yStep + ' ' + cfg.yUnit + '">−</button>'
      + '<b>y · ' + cfg.yUnit + '</b><button type="button" id="point-y-inc" aria-label="הגדל את y ב־' + cfg.yStep + ' ' + cfg.yUnit + '">+</button></div></div>'
      + '<b>בגרירה, בכפתורים או בחיצים</b></div>');
    readout = extra.querySelector('[data-coords]');
    ['x-dec', 'x-inc', 'y-dec', 'y-inc'].forEach(function (action) {
      extra.querySelector('#point-' + action).addEventListener('click', function () {
        var nx = xIndex, ny = yIndex;
        if (action === 'x-dec') nx--; else if (action === 'x-inc') nx++;
        else if (action === 'y-dec') ny--; else ny++;
        ctx.sfx('click'); commit(nx, ny);
      });
    });
    handle.addEventListener('keydown', function (event) {
      var nx = xIndex, ny = yIndex;
      if (event.key === 'ArrowRight') nx++;
      else if (event.key === 'ArrowLeft') nx--;
      else if (event.key === 'ArrowUp') ny++;
      else if (event.key === 'ArrowDown') ny--;
      else return;
      event.preventDefault();
      ctx.sfx('tick'); commit(nx, ny);
    });
    ctx.drag(handle, {
      start: function () {},
      move: function (x, y) {
        commit(Math.round((x - left) / dx), Math.round((bottom - y) / dy));
      },
      end: function () { updateMessage(); }
    });
    ctx.register('point-controls', extra);
    marker();
    ctx.caption(m(coordinateText()));
    ctx.note('הזיזו את הסמן לנקודה המבוקשת. קודם קוראים את x, ואז את הגובה y.');
  }

  function trendScene(ctx) {
    var labels = ['עולה', 'קבוע', 'יורד'];
    var centers = [67, 201, 335];
    var expected = [0, 1, 2];
    var assigned = [-1, -1, -1];
    var selected = 0;
    var cards = [];
    var readout;
    function segmentLabel(i) {
      var coords = [['(0, 1)', '(2, 5)'], ['(0, 4)', '(2, 4)'], ['(0, 6)', '(2, 2)']][i];
      return 'קטע ' + (i + 1) + '; נקודות ' + coords[0] + ' ו־' + coords[1]
        + '; חץ שמאלה לעולה, חץ למעלה לקבוע, חץ ימינה ליורד';
    }
    function render() {
      cards.forEach(function (card, i) {
        var category = assigned[i];
        var x = category < 0 ? 201 : centers[category];
        card.setAttribute('transform', 'translate(' + x + ' ' + (91 + i * 55) + ')');
        card.setAttribute('aria-label', segmentLabel(i) + (category < 0 ? '; טרם מוין' : '; סווג: ' + labels[category]));
        var path = card.querySelector('[data-line]');
        path.setAttribute('stroke', category < 0 ? PAL.main : category === expected[i] ? GOOD : BAD);
        card.querySelector('[data-dot]').setAttribute('fill', category === expected[i] ? GOOD : PAL.warm);
      });
      var done = assigned.every(function (value, i) { return value === expected[i]; });
      if (done) {
        readout.textContent = 'עולה · קבוע · יורד';
        ctx.caption('קטע יורד: ' + m('6 → 2') + ' ועדיין חיובי');
        ctx.note('נכון: עלייה פירושה y גדל, קטע אופקי משאיר את y קבוע, וירידה מ־10 ל־6 משאירה את y חיובי.', 'good');
        if (!ctx.get('trendSolved')) {
          ctx.set({ trendSolved: true }); ctx.sfx('correct'); ctx.burst(12); ctx.solved();
        }
      } else {
        ctx.set({ trendSolved: false });
        var wrong = assigned.findIndex(function (value, i) { return value >= 0 && value !== expected[i]; });
        if (wrong >= 0) {
          var explain = [
            'בקטע 1 הקו עולה משמאל לימין, לכן ערך y גדל.',
            'בקטע 2 הקו אופקי: y נשאר 4, לכן המגמה קבועה.',
            'בקטע 3 הקו יורד, אך הוא עובר מ־6 ל־2; שני הערכים חיוביים.'
          ][wrong];
          ctx.note(explain + ' אפשר לבחור שוב קטגוריה ולתקן.');
        } else ctx.note('בחרו קטע ואז קטגוריה, או גררו קטע לכותרת המתאימה. בחיצים: שמאלה עולה, למעלה קבוע, ימינה יורד.');
        readout.textContent = assigned.map(function (value, i) { return 'קטע ' + (i + 1) + ': ' + (value < 0 ? '—' : labels[value]); }).join(' · ');
      }
    }
    function commit(i, category) {
      if (i < 0 || i > 2 || category < 0 || category > 2) return;
      selected = i; assigned[i] = category;
      ctx.sfx(assigned[i] === expected[i] ? 'tick' : 'error');
      render();
    }
    var out = '<style>.trend-card:focus-visible rect{stroke:' + PAL.warm + ';stroke-width:4}</style>'
      + svgHebrew(67, 27, 'עולה', 15, PAL.main)
      + svgHebrew(201, 27, 'קבוע', 15, PAL.main)
      + svgHebrew(335, 27, 'יורד', 15, PAL.main)
      + '<g fill="none" stroke="' + GRID + '" stroke-width="1.3" stroke-dasharray="4 4">'
      + '<path d="M67 39 V246 M201 39 V246 M335 39 V246"/></g>';
    for (var i = 0; i < 3; i++) {
      var y = 91 + i * 55;
      var d = i === 0 ? 'M-30 16 L30 -16' : i === 1 ? 'M-30 0 H30' : 'M-30 -16 L30 16';
      out += '<g id="trendSegment' + i + '" class="trend-card" tabindex="0" role="button" aria-label="' + segmentLabel(i) + '"'
        + ' transform="translate(201 ' + y + ')" style="cursor:grab">'
        + '<rect x="-50" y="-30" width="100" height="60" rx="14" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
        + '<path data-line d="' + d + '" fill="none" stroke="' + PAL.main + '" stroke-width="5" stroke-linecap="round"/>'
        + '<circle data-dot cx="0" cy="0" r="5" fill="' + PAL.warm + '" stroke="#fff" stroke-width="1.5"/></g>';
    }
    ctx.draw(out);
    cards = [ctx.el('trendSegment0'), ctx.el('trendSegment1'), ctx.el('trendSegment2')];
    var extra = ctx.extra('<div class="sceneStrip" style="gap:8px;padding:8px 10px">'
      + '<b>בחרו קטע, ואז סווגו אותו בכפתורים או בחיצים</b>'
      + '<div style="display:flex;gap:7px;justify-content:center;flex-wrap:wrap">'
      + '<button type="button" id="segment-select-0" aria-label="בחרו קטע 1" style="min-height:44px">קטע 1</button>'
      + '<button type="button" id="segment-select-1" aria-label="בחרו קטע 2" style="min-height:44px">קטע 2</button>'
      + '<button type="button" id="segment-select-2" aria-label="בחרו קטע 3" style="min-height:44px">קטע 3</button></div>'
      + '<div style="display:flex;gap:7px;justify-content:center;flex-wrap:wrap">'
      + '<button type="button" id="trend-0" aria-label="סווגו כעולה" style="min-height:44px">עולה</button>'
      + '<button type="button" id="trend-1" aria-label="סווגו כקבוע" style="min-height:44px">קבוע</button>'
      + '<button type="button" id="trend-2" aria-label="סווגו כיורד" style="min-height:44px;min-width:48px">יורד</button></div>'
      + '<div id="trendReadout" role="status" aria-live="polite"></div><b>בגרירה, בכפתורים או בחיצים</b></div>');
    readout = extra.querySelector('#trendReadout');
    [0, 1, 2].forEach(function (i) {
      extra.querySelector('#segment-select-' + i).addEventListener('click', function () { selected = i; ctx.sfx('click'); });
    });
    [0, 1, 2].forEach(function (category) {
      extra.querySelector('#trend-' + category).addEventListener('click', function () { commit(selected, category); });
    });
    cards.forEach(function (card, i) {
      card.addEventListener('focus', function () { selected = i; });
      card.addEventListener('click', function () { selected = i; });
      card.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowLeft') { event.preventDefault(); commit(i, 0); }
        else if (event.key === 'ArrowUp') { event.preventDefault(); commit(i, 1); }
        else if (event.key === 'ArrowRight') { event.preventDefault(); commit(i, 2); }
        else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selected = i; }
      });
      var dropX = 201;
      ctx.drag(card, {
        start: function () { selected = i; dropX = assigned[i] < 0 ? 201 : centers[assigned[i]]; },
        move: function (x) { dropX = x; card.setAttribute('transform', 'translate(' + x + ' ' + (91 + i * 55) + ')'); },
        end: function () { commit(i, dropX < 134 ? 0 : dropX < 268 ? 1 : 2); }
      });
    });
    ctx.register('trend-controls', extra);
    render();
  }

  function bonusGraph(box, ctx) {
    var trends = ['עולה', 'קבוע', 'יורד'];
    var scale = 2;
    var trend = 0;
    var sequence = 0;
    box.innerHTML = '<div class="bTitle">מעבדת גרפים קטנה</div>'
      + '<div class="bSub">כל קו רשת בציר y שווה ליחידות שמופיעות כאן. קראו את הקו משמאל לימין והחליטו מה המגמה.</div>'
      + '<div class="stepper" dir="ltr"><div class="unit"><button type="button" data-scale="-1" aria-label="הקטינו את יחידות y לקו רשת אחד">−</button>'
      + '<b>יחידות לכל קו</b><span class="var math" data-scale-readout></span><button type="button" data-scale="1" aria-label="הגדילו את יחידות y לקו רשת אחד">+</button></div></div>'
      + '<div class="bChip" data-bgraph role="img" aria-label="גרף קטן"></div>'
      + '<div class="bSub" data-bscale></div><div class="bChip" data-question>מה המגמה?</div>'
      + '<div class="bForms" data-choices></div><div class="bOk" data-feedback role="status" aria-live="polite"></div>'
      + '<button type="button" class="bDice" data-roll>הגרף הבא ↻</button>';
    var graph = box.querySelector('[data-bgraph]');
    var scaleReadout = box.querySelector('[data-scale-readout]');
    var scaleCopy = box.querySelector('[data-bscale]');
    var choices = box.querySelector('[data-choices]');
    var feedback = box.querySelector('[data-feedback]');
    function values() { return trend === 0 ? [1, 2, 3] : trend === 1 ? [2, 2, 2] : [4, 3, 2]; }
    function render() {
      var vals = values();
      var left = 46, top = 14, bottom = 116, stepY = 20.4, xs = [75, 135, 195];
      var out = '<svg viewBox="0 0 242 140" width="100%" role="img" aria-label="גרף קו; כל קו אופקי בציר y שווה '
        + scale + ' יחידות">';
      for (var i = 0; i <= 4; i++) {
        var yy = bottom - i * stepY;
        out += '<line x1="' + left + '" y1="' + yy + '" x2="' + 214 + '" y2="' + yy + '" stroke="' + GRID + '" stroke-width="1"/>'
          + '<text x="39" y="' + (yy + 4) + '" text-anchor="end" direction="ltr" font-family="Secular One, sans-serif" font-size="10" fill="' + PAL.ink + '">' + (i * scale) + '</text>';
      }
      xs.forEach(function (x, k) {
        out += '<line x1="' + x + '" y1="' + top + '" x2="' + x + '" y2="' + bottom + '" stroke="' + GRID + '" stroke-width="1"/>'
          + '<text x="' + x + '" y="131" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="10" fill="' + PAL.ink + '">' + k + '</text>';
      });
      out += '<path d="M' + left + ' ' + top + ' V' + bottom + ' H214" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>';
      var points = vals.map(function (v, j) { return xs[j] + ',' + (bottom - v * stepY); }).join(' ');
      out += '<polyline points="' + points + '" fill="none" stroke="' + PAL.main + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
      vals.forEach(function (v, j) {
        out += '<circle cx="' + xs[j] + '" cy="' + (bottom - v * stepY) + '" r="4" fill="#fff" stroke="' + PAL.main + '" stroke-width="2.5"/>';
      });
      out += '</svg>';
      graph.innerHTML = out;
      graph.setAttribute('aria-label', 'גרף קו; כל קו רשת בציר y שווה ' + scale + ' יחידות');
      scaleReadout.textContent = String(scale);
      scaleCopy.textContent = 'סקאלת y מפורשת: כל רווח בין קווי הרשת הוא ' + scale + ' יחידות.';
      choices.innerHTML = '';
      trends.forEach(function (label, i) {
        var button = document.createElement('button');
        button.type = 'button'; button.className = 'opt heb'; button.style.minHeight = '44px';
        button.textContent = label; button.setAttribute('data-choice', String(i));
        button.setAttribute('aria-label', 'בחרו מגמה: ' + label);
        button.addEventListener('click', function () {
          if (i === trend) {
            feedback.textContent = 'נכון. משווים את ערך y בין הנקודות משמאל לימין: הקו ' + label + '.';
            feedback.style.color = GOOD; ctx.sfx('correct');
          } else {
            feedback.textContent = 'לא הפעם. הביטו אם ערכי y גדלים, נשארים שווים, או קטנים משמאל לימין.';
            feedback.style.color = BAD; ctx.sfx('error');
          }
        });
        choices.appendChild(button);
      });
      feedback.textContent = '';
    }
    box.querySelectorAll('[data-scale]').forEach(function (button) {
      button.addEventListener('click', function () {
        scale = Math.max(1, Math.min(3, scale + Number(button.getAttribute('data-scale'))));
        ctx.sfx('click'); render();
      });
    });
    box.querySelector('[data-roll]').addEventListener('click', function () {
      trend = Math.floor(Math.random() * 3);
      scale = Math.floor(Math.random() * 3) + 1;
      sequence++;
      ctx.sfx('click'); render();
      box.setAttribute('data-roll-number', String(sequence));
    });
    trend = Math.floor(Math.random() * 3);
    scale = Math.floor(Math.random() * 3) + 1;
    render();
  }

  var steps = [
    {
      mode: 'intro', tA: 'קריאת גרפים', sub: 'קוראים צירים וסקאלה, מאתרים נקודה, ומפרשים מגמה לפי ההקשר.',
      tip: 'שלום! נבדוק יחד מה מספר לנו גרף של טמפרטורה לאורך שעות.',
      emoji: '📈', eq: m('x = t  ·  y = T'),
      art: '<svg viewBox="0 0 360 150" width="100%" role="img" aria-label="גרף טמפרטורה עולה ואז יורדת מעט, עם צירי שעות ומעלות">'
        + '<path d="M48 22 V119 H324" fill="none" stroke="#123b52" stroke-width="3"/>'
        + '<path d="M48 103 L112 81 L176 58 L240 69 L304 35" fill="none" stroke="#008b9a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
        + '<circle cx="176" cy="58" r="7" fill="#f59e0b" stroke="#123b52" stroke-width="2"/>'
        + '<text x="181" y="48" direction="ltr" font-family="Secular One, sans-serif" font-size="17" fill="#123b52">(2, 18)</text>'
        + '<text x="48" y="137" direction="ltr" font-family="Heebo, sans-serif" font-size="13" fill="#123b52">שעות</text>'
        + '<text x="24" y="22" direction="rtl" font-family="Heebo, sans-serif" font-size="13" fill="#123b52">°C</text></svg>',
      note: 'בציר x מופיעות שעות; בציר y מופיעה טמפרטורה במעלות צלזיוס. גובה הנקודה מציין את ערך y.',
      cue: 'בגרירה, בכפתורים או בחיצים — נתחיל לקרוא נקודה', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מאתרים נקודה בגרף',
      sub: 'קרבו את הסמן לנקודה שבה עברו 2 שעות והטמפרטורה 18 מעלות.',
      tip: 'קודם מצאו x = 2 שעות על הציר האופקי, ואז בדקו שהגובה הוא y = 18 מעלות.',
      cue: 'הציבו את הסמן בנקודה המבוקשת', cueDone: 'קראתם נכון את שתי הקואורדינטות. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'גרף טמפרטורה לפי שעות: ציר x משעות אפס עד ארבע, ציר y ממעלות עשר עד עשרים ושתיים, וסמן שניתן להזיז לנקודה שתיים, שמונה עשרה',
      nudge: { target: 'point-controls', text: 'הזיזו את הסמן עד x שווה שתיים ו־y שווה שמונה עשרה. אפשר לגרור, ללחוץ על הכפתורים או להשתמש בחיצים.' },
      setup: function (ctx) {
        pointScene(ctx, {
          heading: 'טמפרטורה לאורך שעות', scaleLine: 'כל קו אופקי: 2 מעלות',
          xName: 'שעות', yName: 'טמפרטורה', xUnit: 'שעות', yUnit: 'מעלות',
          xStep: 1, yBase: 10, yStep: 2, goalX: 2, goalY: 18, data: [10, 14, 18, 16, 20],
          correctNote: 'נכון: אחרי 2 שעות נמדדו 18 מעלות. ה־x נקרא על הציר האופקי וה־y לפי הגובה.'
        });
      }
    },
    {
      mode: 'quiz', tA: 'מה אומר הגובה?', sub: 'בנקודה המסומנת בגרף הטמפרטורה, מה מייצג הגובה שלה?',
      tip: 'גובה של נקודה בגרף קשור לציר האנכי. בדקו איזו אות מסמנת אותו.', btn: 'המשך ←',
      win: 'בדיוק. הגובה נותן את ערך y; בציור הזה זו הטמפרטורה.', wrongSay: 'אל תחליפו בין המקום לרוחב ובין הגובה: קראו את ציר y.',
      opts: [
        { t: 'כמה שעות עברו', f: 'זה הערך על ציר x, שנקרא לרוחב; הוא לא גובה הנקודה.' },
        { t: 'המרחק בין שתי נקודות', f: 'הגובה עצמו אינו מרחק בין נקודות. קראו את ערך הציר האנכי.' },
        { t: 'ערך ציר y', c: true, f: 'נכון: הגובה מתאים לערך של ציר y, כאן הטמפרטורה בנקודה.' },
        { t: 'קצב השינוי בכל שעה', f: 'קצב מתאר שינוי לאורך זמן. גובה נקודה יחידה הוא ערך y.' }
      ],
      hints: ['ציר x אופקי, וציר y אנכי.', 'הגובה נמדד בכיוון ציר y.', 'כאן y מציין את הטמפרטורה במעלות.']
    },
    {
      mode: 'scene', tA: 'מזהים מגמה',
      sub: 'מיינו את שלושת קטעי הגרף: עולה, קבוע או יורד. שימו לב שערך 6 עדיין חיובי.',
      tip: 'עקבו אחרי כל קו משמאל לימין. קו יורד יכול להישאר מעל אפס.',
      cue: 'סווגו את שלושת הקטעים', cueDone: 'כל שלוש המגמות זוהו. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 270], alt: 'שלושה קטעי גרף: הראשון עולה, השני אופקי וקבוע, והשלישי יורד מערך שש לערך שתיים; אפשר למיין לכותרות עולה, קבוע, יורד',
      nudge: { target: 'trend-controls', text: 'בחרו כל קטע וסווגו אותו בכפתור; אפשר גם לגרור לכותרת או להשתמש בחצים כשהקטע ממוקד.' },
      setup: trendScene
    },
    {
      mode: 'quiz', tA: 'מה מספר קו ישר עולה?', sub: 'גרף מרחק–זמן הוא קו ישר שעולה בקצב קבוע. מה פירוש הדבר?',
      tip: 'השוו את השינוי במרחק לשינוי בזמן. קו ישר מצביע על שינוי אחיד.', btn: 'המשך ←',
      win: 'נכון. המרחק גדל באותו שיעור לכל יחידת זמן.', wrongSay: 'הבחינו בין מרחק לבין קצב: קו עולה אומר שהמרחק גדל.',
      opts: [
        { t: 'המרחק קטן באותו שיעור', f: 'קו יורד היה מראה מרחק קטן. כאן הגרף עולה.' },
        { t: 'המרחק גדל באותו שיעור לכל יחידת זמן', c: true, f: 'נכון: קו ישר עולה פירושו מרחק גדל בקצב קבוע לאורך הזמן.' },
        { t: 'המרחק נשאר קבוע', f: 'מרחק קבוע היה מופיע כקו אופקי, לא כקו עולה.' },
        { t: 'המהירות בהכרח גדלה כל הזמן', f: 'קו ישר עולה מתאר מרחק שגדל בקצב קבוע, לא קצב שהולך וגדל.' }
      ],
      hints: ['ציר x מציין זמן וציר y מציין מרחק.', 'קו עולה פירושו שערך y גדל כשמתקדמים בזמן.', 'קו ישר פירושו שהשינוי במרחק קבוע לכל יחידת זמן.']
    },
    {
      mode: 'scene', tA: 'קוראים לפי הסקאלה',
      sub: 'כל קו רשת שווה 2 יחידות בכל ציר. הציבו את הסמן בנקודה x = 4, y = 8.',
      tip: 'ספרו קווי רשת, לא יחידות בודדות: כל מעבר בין קווים מוסיף 2.',
      cue: 'מצאו את x = 4 ואת הגובה y = 8', cueDone: 'השתמשתם נכון בסקאלה של 2 יחידות לקו. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'רשת גרף שבה כל קו שווה שתי יחידות בשני הצירים; סמן מתכוונן לנקודה ארבע, שמונה',
      nudge: { target: 'point-controls', text: 'כל צעד בכפתור או בחץ הוא שני יחידות. הציבו x = 4 ו־y = 8.' },
      setup: function (ctx) {
        pointScene(ctx, {
          heading: 'רשת עם סקאלה מפורשת', scaleLine: 'כל קו רשת: 2 יחידות',
          xName: 'x', yName: 'y', xUnit: 'יחידות', yUnit: 'יחידות',
          xStep: 2, yBase: 0, yStep: 2, goalX: 4, goalY: 8,
          correctNote: 'נכון: הסמן נמצא ב־' + m('(4, 8)') + '. ספרתם שני צעדי רשת ב־x וארבעה צעדים בגובה y.'
        });
      }
    },
    {
      mode: 'quiz', tA: 'איזה משתנה בלתי תלוי?', sub: 'בגרף מרחק–זמן, מה מציבים בדרך כלל על ציר x, המשתנה הבלתי תלוי?',
      tip: 'המשתנה הבלתי תלוי הוא זה שמתקדם לאורך הציר האופקי ומשמש להשוואה.', btn: 'המשך ←',
      win: 'נכון: הזמן הוא המשתנה הבלתי תלוי, והמרחק נמדד מולו.', wrongSay: 'שאלו מה אנחנו בוחרים להתקדם בו: הזמן או המרחק שנמדד.',
      opts: [
        { t: 'הזמן; המרחק משתנה ביחס אליו', c: true, f: 'נכון. הזמן על x הוא המשתנה הבלתי תלוי; המרחק על y תלוי בזמן.' },
        { t: 'המרחק; הזמן תלוי בו', f: 'בגרף מרחק–זמן רגיל, מציבים זמן על x ואת המרחק על y.' },
        { t: 'המהירות תמיד על ציר x', f: 'ציר x כאן מתאר זמן. מהירות עשויה להיות קצב, אך אינה המשתנה הנתון בציר הזה.' },
        { t: 'אין משתנה בלתי תלוי בגרף', f: 'בגרף מרחק–זמן הזמן הוא המשתנה הבלתי תלוי, והמרחק נמדד לאורך הדרך.' }
      ],
      hints: ['המשתנה הבלתי תלוי מופיע בדרך כלל על הציר האופקי.', 'בגרף מרחק–זמן, הזמן הוא נקודת ההשוואה.', 'הזמן על x; המרחק על y.']
    },
    {
      mode: 'quiz', tA: 'ירידה אינה ערך שלילי', sub: 'בקטע גרף y יורד מ־12 ל־7. האם ערך y נעשה שלילי?',
      tip: 'בדקו את ערך y בסוף הקטע מול אפס. כיוון הירידה והסימן הם דברים שונים.', btn: 'לסיכום ←',
      win: 'בדיוק. y ירד, אבל 7 עדיין גדול מאפס ולכן חיובי.', wrongSay: 'ירידה מתארת שינוי בכיוון; הסימן נקבע לפי המיקום ביחס לאפס.',
      opts: [
        { t: 'כן, כל ירידה היא שלילית', f: 'ירידה אינה אומרת שהערך שלילי. צריך לבדוק אם הקו עבר מתחת לאפס.' },
        { t: 'כן, כי הערך בסוף קטן יותר', f: 'ערך קטן יותר יכול עדיין להיות חיובי. כאן 7 גדול מאפס.' },
        { t: 'אי אפשר לדעת בלי לדעת את x', f: 'כדי לבדוק אם y שלילי משווים אותו לאפס; x אינו משנה את סימן y.' },
        { t: 'לא; הערך הסופי 7 חיובי', c: true, f: 'נכון: y ירד מ־12 ל־7, אך 7 נשאר מעל אפס ולכן חיובי.' }
      ],
      hints: ['ירידה פירושה שהערך קטן יותר, לא בהכרח קטן מאפס.', m('7 > 0') + '.', 'הסימן נקבע לפי המיקום ביחס לקו ' + m('y = 0') + ', לא לפי כיוון הקו.']
    },
    {
      mode: 'finish', tA: 'סיימתם לקרוא גרפים',
      sub: 'קראתם צירים וסקאלה, איתרתם נקודה, זיהיתם מגמה והפרדתם בין ערך לקצב.',
      tip: 'כל הכבוד! בכל גרף בדקו תחילה כותרת, יחידות וסקאלה.', cue: 'אפשר להמשיך לתרגול הבונוס או לשחק שוב', btn: 'משחק חדש ↻',
      finalLead: 'כלל הקריאה:',
      formula: 'בדקו כותרת ויחידות ← קראו x ואז y ← קבעו מגמה והקשר'
    }
  ];

  window.NoamGame.boot({
    slug: 'reading-graphs-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'קריאת צירים', math: 'y' },
      { step: 4, name: 'פירוש מגמה וקצב', math: 'מרחק–זמן' },
      { step: 6, name: 'משתנה בלתי תלוי', math: 'x' },
      { step: 7, name: 'ערך לעומת כיוון ירידה', math: '12 → 7' }
    ],
    bonus: {
      label: 'מעבדת גרפים', closeLabel: 'סגור את המעבדה', hint: 'שנו את יחידות הסקאלה וקראו את המגמה.',
      setup: bonusGraph
    }
  });
}());
