/** מפונקציות לגרפים ובחזרה — קדם אנליזה לכיתה ט׳. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402;
  var GRAPH_H = 300;
  var GOOD = '#16734d';
  var WARM = '#f59e0b';
  var GRID = '#d8e8e8';

  function n(v) { return v < 0 ? '−' + Math.abs(v) : String(v); }
  function svgText(x, y, value, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle')
      + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 14)
      + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function svgHeb(x, y, value, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle')
      + '" direction="rtl" font-family="Heebo, sans-serif" font-size="' + (size || 13)
      + '" font-weight="700" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function graphBase() {
    var x0 = 54, x1 = 350, y0 = 156, sx = 74, sy = 24;
    function px(x) { return x0 + (x + 1) * sx; }
    function py(y) { return 252 - (y + 4) * sy; }
    var out = '<rect x="43" y="28" width="315" height="231" rx="10" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>';
    for (var x = -1; x <= 3; x++) out += '<line x1="' + px(x) + '" y1="36" x2="' + px(x) + '" y2="252" stroke="' + GRID + '" stroke-width="1"/>';
    for (var y = -4; y <= 5; y++) out += '<line x1="54" y1="' + py(y) + '" x2="350" y2="' + py(y) + '" stroke="' + GRID + '" stroke-width="1"/>';
    out += '<path d="M48 ' + y0 + ' H358 M' + px(0) + ' 258 V31" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>';
    for (var xt = -1; xt <= 3; xt++) out += svgText(px(xt), 274, n(xt), 11, PAL.ink);
    for (var yt = -4; yt <= 5; yt++) out += svgText(px(0) - 12, py(yt) + 4, n(yt), 10, PAL.ink, 'end');
    out += svgText(365, y0 + 4, 'x', 14, PAL.ink) + svgText(px(0) + 8, 25, 'y', 14, PAL.ink)
      + '<path d="M' + px(-1) + ' ' + py(-3) + ' L' + px(3) + ' ' + py(5) + '" fill="none" stroke="' + PAL.main + '" stroke-width="4" stroke-linecap="round"/>';
    return { html: out, px: px, py: py };
  }
  function functionScene(ctx) {
    var g = graphBase(), x = 0, done = false;
    var controls = ctx.extra('<div class="sceneStrip" style="gap:7px;padding:8px">'
      + '<b>נקודה על הגרף · קלט ואז פלט</b><div dir="ltr" style="font:700 18px Secular One,sans-serif" data-live></div>'
      + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
      + '<button type="button" data-move="-1" aria-label="הזז את הנקודה צעד אחד שמאלה לאורך הגרף" style="min-width:48px;min-height:44px">←</button>'
      + '<bdi class="var math">x</bdi><button type="button" data-move="1" aria-label="הזז את הנקודה צעד אחד ימינה לאורך הגרף" style="min-width:48px;min-height:44px">→</button>'
      + '</div></div><div>בגרירה, בכפתורים או בחיצים. כל צעד לאורך הקו משנה גם את הפלט.</div></div>');
    var readout = controls.querySelector('[data-live]');
    g.html += svgHeb(201, 18, 'כל נקודה על הקו מתאימה לכלל', 12, PAL.dark)
      + '<circle cx="' + g.px(0) + '" cy="' + g.py(-1) + '" r="5" fill="' + GOOD + '" stroke="#fff" stroke-width="2"/>'
      + svgText(g.px(0) + 20, g.py(-1) - 9, '(0, −1)', 12, GOOD)
      + '<circle cx="' + g.px(2) + '" cy="' + g.py(3) + '" r="5" fill="' + GOOD + '" stroke="#fff" stroke-width="2"/>'
      + svgText(g.px(2) - 19, g.py(3) - 9, '(2, 3)', 12, GOOD)
      + '<style>#functionHandle:focus-visible .handleDot{stroke:' + WARM + ';stroke-width:6}</style>'
      + '<g id="functionHandle" tabindex="0" role="slider" aria-label="נקודה נעה על הגרף; חצים ימינה או למעלה מגדילים את הקלט, שמאלה או למטה מקטינים אותו" aria-valuemin="0" aria-valuemax="2" aria-valuenow="0" style="cursor:grab">'
      + '<circle cx="0" cy="0" r="32" fill="transparent"/><circle class="handleDot" cx="0" cy="0" r="10" fill="' + WARM + '" stroke="#fff" stroke-width="3"/></g>';
    ctx.draw(g.html);
    var handle = ctx.el('functionHandle');
    function update(acted) {
      var y = 2 * x - 1;
      handle.setAttribute('transform', 'translate(' + g.px(x) + ' ' + g.py(y) + ')');
      handle.setAttribute('aria-valuenow', String(x));
      handle.setAttribute('aria-valuetext', 'קלט ' + n(x) + ', פלט ' + n(y));
      handle.setAttribute('aria-label', 'נקודה על גרף הפונקציה; קלט ' + n(x) + ', פלט ' + n(y) + '; ימינה או למעלה להגדלה, שמאלה או למטה להקטנה');
      readout.textContent = '(' + n(x) + ', ' + n(y) + ')   f(' + n(x) + ') = ' + n(y);
      ctx.caption('הקלט הוא ' + m('x = ' + n(x)) + ' · הפלט הוא ' + m('f(x) = ' + n(y)));
      if (x === 2) {
        ctx.note('מצאתם את הנקודה ' + m('(2, 3)') + ': הקלט 2 נכנס לכלל והפלט הוא 3. הסדר נשאר (קלט, פלט).', 'good');
        if (acted && !done) { done = true; ctx.sfx('correct'); ctx.burst(12); ctx.solved(); }
      } else ctx.note(x === 0 ? 'זו נקודה נכונה על הקו, ' + m('(0, −1)') + '. עכשיו עברו ימינה לאורך הגרף כדי לבדוק קלט נוסף.'
        : 'המשיכו לאורך הקו: כל קלט מקבל פלט אחד, והנקודה המבוקשת היא ' + m('(2, 3)') + '.');
    }
    function move(delta, acted) { x = Math.max(0, Math.min(2, x + delta)); ctx.sfx('tick'); update(acted); }
    controls.querySelectorAll('[data-move]').forEach(function (b) {
      b.addEventListener('click', function () { move(Number(b.getAttribute('data-move')), true); });
    });
    handle.addEventListener('keydown', function (ev) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
      if (!delta) return; ev.preventDefault(); move(delta, true);
    });
    ctx.drag(handle, {
      move: function (sx) { x = Math.max(0, Math.min(2, Math.round((sx - g.px(0)) / 74))); update(false); },
      end: function () { update(true); }
    });
    update(false);
    ctx.register('functionHandle', handle);
  }
  function tableScene(ctx) {
    var xs = [-1, 0, 2], ys = [-2, 0, 2], active = 0, solved = false;
    var pointXs = [94, 201, 308];
    var box = ctx.extra('<div class="sceneStrip" style="gap:7px;padding:8px">'
      + '<b>בחרו שורת קלט בכפתור. בחצים: למעלה או למטה עוברים שורה; ימינה או שמאלה משנים פלט.</b>'
      + '<div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap">'
      + '<button type="button" data-row="0" style="min-height:44px">שורה x = −1</button>'
      + '<button type="button" data-row="1" style="min-height:44px">שורה x = 0</button>'
      + '<button type="button" data-row="2" style="min-height:44px">שורה x = 2</button></div>'
      + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
      + '<button type="button" data-adjust="-1" aria-label="הקטן את הפלט בשורה הנבחרת באחת" style="min-width:48px;min-height:44px">−</button>'
      + '<bdi class="var math" data-active></bdi>'
      + '<button type="button" data-adjust="1" aria-label="הגדל את הפלט בשורה הנבחרת באחת" style="min-width:48px;min-height:44px">+</button></div></div></div>');
    function render(acted) {
      var good = ys[0] === -3 && ys[1] === -1 && ys[2] === 3;
      var rows = '';
      for (var i = 0; i < 3; i++) {
        var y = 57 + i * 34;
        rows += '<rect x="56" y="' + (y - 20) + '" width="290" height="28" rx="8" fill="' + (i === active ? PAL.soft : '#fff') + '" stroke="' + (i === active ? PAL.main : GRID) + '" stroke-width="' + (i === active ? 2.5 : 1) + '"/>'
          + svgText(120, y, n(xs[i]), 15, PAL.ink) + svgText(278, y, n(ys[i]), 15, PAL.ink);
      }
      var plot = '';
      var baseline = 282;
      for (var j = 0; j < 3; j++) {
        var cy = baseline - (ys[j] + 4) * 12;
        plot += '<circle cx="' + pointXs[j] + '" cy="' + cy + '" r="' + (j === active ? 7 : 5) + '" fill="' + (ys[j] === 2 * xs[j] - 1 ? GOOD : WARM) + '" stroke="#fff" stroke-width="2"/>'
          + svgText(pointXs[j], 302, '(' + n(xs[j]) + ', ' + n(ys[j]) + ')', 10, PAL.ink);
      }
      ctx.draw(svgHeb(201, 20, 'טבלת קלט־פלט', 14, PAL.dark)
        + '<rect x="56" y="26" width="290" height="28" rx="7" fill="' + PAL.soft + '"/>'
        + svgHeb(120, 45, 'x · קלט', 12, PAL.ink) + svgHeb(278, 45, 'f(x) · פלט', 12, PAL.ink)
        + rows + '<line x1="55" y1="174" x2="347" y2="174" stroke="' + PAL.line + '" stroke-width="1.5"/>'
        + svgHeb(201, 190, 'הנקודות המתאימות בטבלה', 11, PAL.dark)
        + '<path d="M61 282 H342 M66 205 V285" fill="none" stroke="' + PAL.ink + '" stroke-width="1.5"/>' + plot
        + '<style>#tableHandle:focus-visible rect{stroke:' + WARM + ';stroke-width:4}</style>'
        + '<g id="tableHandle" tabindex="0" role="slider" aria-label="תא הפלט בשורה הנבחרת; ימינה או שמאלה משנים את הפלט, למעלה או למטה עוברים בין הקלטים" aria-valuemin="-5" aria-valuemax="5" aria-valuenow="' + ys[active] + '">'
        + '<rect x="231" y="' + (22 + active * 34) + '" width="94" height="58" rx="10" fill="none" stroke="transparent" stroke-width="3"/></g>');
      var read = box.querySelector('[data-active]');
      read.textContent = 'x = ' + n(xs[active]) + '  ·  f(x) = ' + n(ys[active]);
      var handle = ctx.el('tableHandle');
      handle.setAttribute('aria-valuenow', String(ys[active]));
      handle.setAttribute('aria-valuetext', 'בקלט ' + n(xs[active]) + ', הפלט בטבלה הוא ' + n(ys[active]));
      handle.setAttribute('aria-label', 'תא הפלט לקלט ' + n(xs[active]) + '; הפלט ' + n(ys[active]) + '; חצים ימינה ושמאלה משנים ערך, למעלה ולמטה עוברים בין שורות');
      handle.addEventListener('keydown', handleKey);
      box.querySelectorAll('[data-row]').forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === active)); });
      ctx.caption('הכלל נבדק בכל שורה: ' + m('f(x) = 2x − 1'));
      if (good) {
      ctx.note('נכון: לכל שורה הפלט תואם לכלל, והנקודות ' + m('(−1, −3), (0, −1), (2, 3)') + ' מתאימות לערכי הטבלה.', 'good');
        if (acted && !solved) { solved = true; ctx.sfx('correct'); ctx.burst(12); ctx.solved(); }
      } else {
        var target = 2 * xs[active] - 1;
        ctx.note(ys[active] === target ? 'השורה הנבחרת תואמת; בדקו גם את שאר השורות. צריך להתאים את שלושת הפלטים.'
          : 'הקלט ' + m('x = ' + n(xs[active])) + ' קבוע. חשבו את הפלט לפי ' + m('2x − 1') + '; אל תחליפו בין קלט לפלט.');
      }
    }
    function select(i) { active = (i + 3) % 3; render(false); }
    function adjust(d) { ys[active] = Math.max(-5, Math.min(5, ys[active] + d)); ctx.sfx('tick'); render(true); }
    box.querySelectorAll('[data-row]').forEach(function (b) { b.addEventListener('click', function () { select(Number(b.getAttribute('data-row'))); }); });
    box.querySelectorAll('[data-adjust]').forEach(function (b) { b.addEventListener('click', function () { adjust(Number(b.getAttribute('data-adjust'))); }); });
    ctx.draw('');
    ctx.el('sceneSvg').setAttribute('viewBox', '0 0 ' + W + ' 310');
    ctx.el('sceneSvg').setAttribute('aria-label', 'טבלת קלט־פלט והנקודות המתאימות לה על גרף');
    // setupScene sets the declared viewBox before setup; redraw the full table as SVG.
    render(false);
    function handleKey(ev) {
      var delta = { ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1 }[ev.key];
      if (delta === undefined) return;
      ev.preventDefault();
      if (ev.key === 'ArrowUp') select(active - 1);
      else if (ev.key === 'ArrowDown') select(active + 1);
      else adjust(delta);
      ctx.el('tableHandle').focus();
    }
    ctx.register('table-controls', box);
  }
  function ruleScene(ctx) {
    var options = ['2x − 1', 'x − 2', '−2x − 1'];
    var selected = 1, solved = false;
    var coords = graphBase();
    var choices = [
      { x: 92, y: 84 }, { x: 310, y: 84 }, { x: 201, y: 166 }
    ];
    function render() {
      var cards = '';
      options.forEach(function (value, i) {
        var p = choices[i];
        cards += '<g id="ruleCard' + i + '"><rect x="' + (p.x - 78) + '" y="' + (p.y - 24) + '" width="156" height="48" rx="12" fill="' + (selected === i ? PAL.soft : '#fff') + '" stroke="' + (selected === i ? PAL.main : PAL.line) + '" stroke-width="' + (selected === i ? 3 : 1.5) + '"/>'
          + svgText(p.x, p.y + 7, value, 19, PAL.ink) + '</g>';
      });
      var handleX = choices[selected].x, handleY = choices[selected].y;
      ctx.draw('<style>#ruleHandle:focus-visible rect{stroke:' + WARM + ';stroke-width:5}</style>'
        + svgHeb(201, 25, 'הקו עובר דרך (0, −1) ו־(2, 3)', 13, PAL.dark)
        + '<path d="M67 141 H338 M201 132 V151" stroke="' + PAL.line + '" stroke-width="2"/>'
        + '<path d="M85 111 L317 59" fill="none" stroke="' + PAL.main + '" stroke-width="4" stroke-linecap="round"/>'
        + '<circle cx="85" cy="111" r="6" fill="' + GOOD + '"/><circle cx="317" cy="59" r="6" fill="' + GOOD + '"/>'
        + svgText(98, 106, '(0, −1)', 11, PAL.ink) + svgText(293, 52, '(2, 3)', 11, PAL.ink)
        + cards + '<g id="ruleHandle" tabindex="0" role="button" aria-label="בחירת כלל; חצים שמאלה וימינה משנים בחירה, אנטר בודק" aria-pressed="false" transform="translate(' + handleX + ' ' + handleY + ')"><rect x="-78" y="-31" width="156" height="62" rx="12" fill="none" stroke="transparent" stroke-width="4"/></g>');
      var currentHandle = ctx.el('ruleHandle');
      currentHandle.setAttribute('aria-label', 'הכלל הנבחר ' + options[selected] + '; חצים שמאלה וימינה משנים בחירה, אנטר מאשר');
      currentHandle.addEventListener('keydown', handleKey);
      ctx.caption('בדקו נקודה אחת: ' + m('x = 0') + ' חייב לתת ' + m('y = −1'));
      ctx.note('בחרו את הכלל שעובר בשתי הנקודות. שיפוע מתאר שינוי בפלט כשקלט גדל; החיתוך הוא הפלט כשהקלט אפס.');
    }
    function choose(index) {
      selected = index; render();
      if (index === 0) {
        if (!solved) { solved = true; ctx.sfx('correct'); ctx.burst(12); ctx.solved(); }
        ctx.note('בדיוק. ' + m('2x − 1') + ' נותן ' + m('−1') + ' כש־' + m('x = 0') + ', ו־' + m('3') + ' כש־' + m('x = 2') + '.', 'good');
      } else {
        ctx.sfx('error');
        ctx.note(index === 1 ? 'הכלל הזה עובר ב־(0, −2), לא ב־(0, −1). קראו את חיתוך ציר y כפלט כשהקלט אפס.'
          : 'הקו יורד כשמתקדמים ימינה, בניגוד לנקודות הנתונות. השיפוע צריך להיות 2, והחיתוך −1.');
      }
    }
    function handleKey(ev) {
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') { ev.preventDefault(); selected = (selected + 1) % 3; render(); ctx.el('ruleHandle').focus(); }
      else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') { ev.preventDefault(); selected = (selected + 2) % 3; render(); ctx.el('ruleHandle').focus(); }
      else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choose(selected); ctx.el('ruleHandle').focus(); }
    }
    ctx.draw('');
    ctx.el('sceneSvg').setAttribute('viewBox', '0 0 ' + W + ' 210');
    render();
    options.forEach(function (value, i) {
      ctx.button('בחרו ' + m(value), function () { choose(i); }, { id: 'ruleChoice' + i, ghost: i !== 0 });
    });
    ctx.register('ruleHandle', ctx.el('ruleHandle'));
  }
  function graphQuiz(ctx) {
    var g = graphBase();
    ctx.draw(svgHeb(201, 19, 'שיפוע 2 · חיתוך ציר y: −1', 13, PAL.dark)
      + '<path d="M' + g.px(-1) + ' ' + g.py(-3) + ' L' + g.px(3) + ' ' + g.py(5) + '" fill="none" stroke="' + PAL.main + '" stroke-width="4"/>'
      + '<circle cx="' + g.px(0) + '" cy="' + g.py(-1) + '" r="6" fill="' + WARM + '" stroke="#fff" stroke-width="2"/>'
      + '<circle cx="' + g.px(2) + '" cy="' + g.py(3) + '" r="6" fill="' + GOOD + '" stroke="#fff" stroke-width="2"/>');
  }

  function bonusMachine(box, ctx) {
    var a = 2, b = -1, x = 0;
    box.innerHTML = '<div class="bTitle">מכונת פונקציות</div>'
      + '<div class="bSub">בחרו קלט בעזרת הכפתורים וראו את הפלט ואת זוג הקלט־פלט.</div>'
      + '<div class="bChip" dir="ltr"><bdi data-rule></bdi></div>'
      + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr"><button type="button" data-x="-1" aria-label="הקטן את הקלט באחת" style="min-width:44px;min-height:44px">−</button>'
      + '<span dir="rtl" style="font:700 13px Heebo,sans-serif">קלט x</span><bdi class="var math" data-xval aria-live="polite"></bdi>'
      + '<button type="button" data-x="1" aria-label="הגדל את הקלט באחת" style="min-width:44px;min-height:44px">+</button></div></div>'
      + '<div class="bForms" dir="ltr" data-calc></div><div class="bOk" role="status" aria-live="polite" data-explain></div>'
      + '<button type="button" class="bDice">הגרילו כלל חדש</button>';
    var rule = box.querySelector('[data-rule]'), xval = box.querySelector('[data-xval]');
    var calc = box.querySelector('[data-calc]'), explain = box.querySelector('[data-explain]');
    function render() {
      var y = a * x + b;
      rule.textContent = 'f(x) = ' + (a === 1 ? '' : a === -1 ? '−' : n(a)) + 'x' + (b < 0 ? ' − ' + Math.abs(b) : ' + ' + b);
      xval.textContent = n(x);
      calc.textContent = 'f(' + n(x) + ') = ' + n(a) + ' × ' + n(x) + (b < 0 ? ' − ' + Math.abs(b) : ' + ' + b) + ' = ' + n(y);
      explain.textContent = 'הקלט ' + m('x = ' + n(x)) + ' מקבל פלט יחיד ' + m('y = ' + n(y)) + '. הזוג הוא ' + m('(' + n(x) + ', ' + n(y) + ')') + '.';
    }
    box.querySelectorAll('[data-x]').forEach(function (button) {
      button.addEventListener('click', function () { x = Math.max(-3, Math.min(3, x + Number(button.getAttribute('data-x')))); ctx.sfx('tick'); render(); });
    });
    box.querySelector('.bDice').addEventListener('click', function () {
      var slopes = [-2, -1, 1, 2]; a = slopes[Math.floor(Math.random() * slopes.length)];
      b = Math.floor(Math.random() * 7) - 3; x = 0; ctx.sfx('click'); render();
    });
    render();
  }

  var steps = [
    {
      mode: 'intro', tA: 'מפונקציות לגרפים ובחזרה', sub: 'כלל, טבלת קלט־פלט וגרף הם דרכים שונות לתאר אותו קשר.',
      tip: 'שלום, אני אליהו. כל קלט נכנס לכלל, וכלל הפונקציה מחזיר פלט יחיד.',
      emoji: '↔', eq: m('f(x) = 2x − 1'),
      art: '<svg viewBox="0 0 360 126" width="100%" role="img" aria-label="כלל הפונקציה, שתי שורות בטבלה וגרף קו מתארים את אותם זוגות קלט ופלט">'
        + '<rect x="8" y="18" width="104" height="83" rx="12" fill="#e0f2f1" stroke="#159b91" stroke-width="2"/><text x="60" y="44" text-anchor="middle" direction="rtl" font-family="Heebo,sans-serif" font-size="13" fill="#123b3b">כלל</text><text x="60" y="75" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="17" fill="#123b3b">2x − 1</text>'
        + '<path d="M119 59 H143" stroke="#159b91" stroke-width="3"/><path d="M138 53 L145 59 L138 65" fill="none" stroke="#159b91" stroke-width="3"/>'
        + '<rect x="151" y="18" width="82" height="83" rx="12" fill="#fff" stroke="#9dcac7" stroke-width="2"/><text x="192" y="43" text-anchor="middle" direction="rtl" font-family="Heebo,sans-serif" font-size="12" fill="#123b3b">x → y</text><text x="192" y="67" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="14" fill="#123b3b">0 → −1</text><text x="192" y="88" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="14" fill="#123b3b">2 → 3</text>'
        + '<path d="M240 59 H264" stroke="#159b91" stroke-width="3"/><path d="M259 53 L266 59 L259 65" fill="none" stroke="#159b91" stroke-width="3"/>'
        + '<rect x="274" y="18" width="78" height="83" rx="12" fill="#fff" stroke="#9dcac7" stroke-width="2"/><path d="M287 82 L338 36" stroke="#008b87" stroke-width="3"/><circle cx="300" cy="71" r="4" fill="#f59e0b"/><circle cx="326" cy="47" r="4" fill="#f59e0b"/></svg>',
      note: 'נבדוק איך אותו קשר מופיע בכלל, בזוגות קלט־פלט, בטבלה ובגרף — בלי לאבד את הסדר: קודם קלט x, אחר כך פלט y.',
      cue: 'קלט נכנס, פלט יוצא — והגרף מציג זוגות.', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'נקודה על הגרף', sub: 'הכלל הוא ' + m('f(x) = 2x − 1') + '. עברו מ־' + m('(0, −1)') + ' לנקודה ' + m('(2, 3)') + '.',
      tip: 'קואורדינטה ראשונה היא הקלט, והשנייה היא הפלט. נתקדם על הקו ונעקוב אחרי שניהם.',
      cue: 'הזיזו בגרירה, בכפתורים או בחיצים לאורך הגרף עד (2, 3).', cueDone: 'הנקודה (2, 3) מתאימה לכלל. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, GRAPH_H], alt: 'גרף הפונקציה f של x שווה שתיים x פחות אחת, נקודות מודגשות אפס מינוס אחת ושתיים שלוש, וסמן נגיש שנע על הקו.',
      nudge: { target: 'functionHandle', text: 'הזיזו את הסמן ימינה או למעלה בכפתורים או בחיצים; כל צעד לאורך הקו בודק קלט אחר.' }, setup: functionScene
    },
    {
      mode: 'quiz', tA: 'מחשבים פלט מהכלל', sub: 'אם ' + m('f(x) = 2x − 1') + ', מהו ' + m('f(2)') + '?',
      tip: 'המספר שבסוגריים הוא הקלט. הציבו אותו במקום x בכלל, ורק אז חשבו את הפלט.', btn: 'המשך ←',
      win: 'נכון: הקלט 2 נכנס לכלל, והפלט הוא 3.', wrongSay: 'אל תחליפו בין הקלט לפלט. הציבו את 2 במקום x ואז חשבו.',
      hints: ['המספר בסוגריים הוא הקלט, כלומר x = 2.', 'הכפילו את הקלט 2 ב־2 ואז הפחיתו 1.', m('2 × 2 − 1 = 3')],
      opts: [
        { t: m('−3'), f: 'הסימן התבלבל: מכפלת שניים חיוביים היא 4, ואז מפחיתים 1 ומקבלים 3.' },
        { t: m('1'), f: 'הפחתתם את 1 מהקלט בלי להכפיל קודם. בכלל צריך לחשב 2 × 2 − 1.' },
        { t: m('3'), c: true, f: 'נכון: ' + m('f(2) = 2 × 2 − 1 = 3') + '. הקלט 2 הפך לפלט 3.' },
        { t: m('4'), f: 'חישבתם רק את ' + m('2 × 2') + ' ושכחתם להפחית 1.' }
      ]
    },
    {
      mode: 'scene', tA: 'טבלה שמספרת כלל', sub: 'מלאו את הפלטים לכלל ' + m('f(x) = 2x − 1') + ' עבור שלושת הקלטים.',
      tip: 'כל שורה היא זוג מסודר: קלט x ופלט f(x). חשבו כל שורה בנפרד, בלי להחליף בין העמודות.',
      cue: 'בחרו שורה; בכפתורים או בחיצים תקנו את הפלט. בדקו את כל שלוש השורות.', cueDone: 'הטבלה ושלוש הנקודות מתאימות לכלל. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 310], alt: 'טבלת קלט ופלט עבור הקלטים מינוס אחת, אפס ושתיים, לצד שלוש נקודות התואמות לערכי הפלט בטבלה.',
      nudge: { target: 'table-controls', text: 'בחרו שורה בכפתור, תקנו את הפלט בפלוס או במינוס, או השתמשו בחיצים כשהסמן ממוקד.' }, setup: tableScene
    },
    {
      mode: 'quiz', tA: 'מה מספר לנו השיפוע והחיתוך?', sub: 'בגרף הקו עולה כש־x גדל; הוא חותך את ציר y ב־' + m('−1') + '.',
      tip: 'השיפוע מתאר כמה הפלט משתנה כשמגדילים את הקלט. חיתוך y הוא הפלט כש־x = 0.', btn: 'המשך ←',
      aspect: [W, 300], alt: 'גרף ישר עולה העובר בנקודות אפס מינוס אחת ושתיים שלוש, עם חיתוך בציר y במינוס אחת.', setup: graphQuiz,
      win: 'בדיוק: השיפוע 2 והחיתוך −1 נותנים את הכלל ' + m('y = 2x − 1') + '.', wrongSay: 'הפרידו בין קצב השינוי לבין הפלט ההתחלתי כש־x = 0.',
      hints: ['החיתוך בציר y הוא הערך כש־x = 0.', 'מהנקודה (0, −1), הפלט גדל ב־4 כש־x גדל ב־2.', 'לכן השיפוע הוא 4 ÷ 2 = 2 והחיתוך הוא −1.'],
      opts: [
        { t: m('y = 2x − 1'), c: true, f: 'נכון: שיפוע 2 וחיתוך y השווה −1 מתארים את הכלל הזה.' },
        { t: m('y = x − 2'), f: 'החיתוך היה −2, והשיפוע 1. בגרף הנתון החיתוך הוא −1 והשיפוע 2.' },
        { t: m('y = −2x − 1'), f: 'החיתוך מתאים, אך סימן השיפוע שגוי: הקו עולה משמאל לימין, לכן השיפוע חיובי.' },
        { t: m('y = 2x + 1'), f: 'השיפוע 2 נכון, אך סימן החיתוך התהפך. הגרף חוצה y ב־−1.' }
      ]
    },
    {
      mode: 'scene', tA: 'חזרה מהגרף לכלל', sub: 'הקו עובר דרך ' + m('(0, −1)') + ' ו־' + m('(2, 3)') + '. בחרו את הכלל שמתאים לשתיהן.',
      tip: 'בדקו מה קורה כשהקלט אפס; לאחר מכן ודאו שהפלט גדל כשמתקדמים ימינה. בחירה שגויה לא פותרת את הסצנה.',
      cue: 'בחרו כלל בכפתורים או בחיצים; אנטר מאשר את הכלל הנבחר.', cueDone: 'זיהיתם את הכלל לפי שתי נקודות בדיקה. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 210], alt: 'שתי נקודות קלט פלט על קו עולה; שלוש אפשרויות לכלל מוצגות בסמן שניתן לבחור בכפתורים, בחיצים ובאנטר.',
      nudge: { target: 'ruleHandle', text: 'בדקו איזה כלל נותן פלט מינוס אחת בקלט אפס, וגם פלט שלוש בקלט שתיים.' }, setup: ruleScene
    },
    {
      mode: 'quiz', tA: 'איזה קשר הוא פונקציה?', sub: 'בפונקציה, לכל קלט x יש פלט יחיד. איזו רשימת זוגות מקיימת זאת?',
      tip: 'חפשו האם אותו קלט מופיע עם שני פלטים שונים. קלט יכול להופיע שוב רק אם הפלט נשאר אותו פלט.', btn: 'המשך ←',
      win: 'נכון: לכל קלט ברשימה יש פלט יחיד. זהו הרעיון שמגדיר פונקציה.', wrongSay: 'בדקו את הקלטים החוזרים: האם אחד מהם מקבל שתי תוצאות שונות?',
      hints: ['עברו על המספר הראשון בכל זוג; זהו הקלט.', 'אם קלט חוזר, השוו את שני הפלטים שלו.', 'רק קשר עם פלט יחיד לכל קלט הוא פונקציה.'],
      opts: [
        { t: m('(0, 1), (0, 2), (1, 3)'), f: 'הקלט 0 מופיע עם שני פלטים שונים, 1 ו־2. לכן זה אינו קשר של פונקציה.' },
        { t: m('(1, 2), (2, 3), (2, 4)'), f: 'הקלט 2 מקבל גם 3 וגם 4. לפונקציה אסור לתת שני פלטים לאותו קלט.' },
        { t: m('(−1, 0), (0, 0), (−1, 1)'), f: 'הקלט −1 מקבל כאן שני פלטים שונים, 0 ו־1, ולכן הקשר אינו פונקציה.' },
        { t: m('(−1, −3), (0, −1), (2, 3)'), c: true, f: 'נכון: לכל אחד משלושת הקלטים מופיע פלט יחיד, ולכן זה קשר פונקציונלי.' }
      ]
    },
    {
      mode: 'quiz', tA: 'מצא את היפוך הקואורדינטות', sub: 'עבור ' + m('f(x) = 2x − 1') + ', תלמיד יודע ש־' + m('f(−1) = −3') + ' אך רושם נקודה שבה הפלט הוא הקלט.',
      tip: 'זוג מסודר נכתב בסדר (קלט, פלט). הערך בתוך f( ) מופיע ראשון, והתוצאה מופיעה שנייה.', btn: 'לסיכום ←',
      win: 'נכון: הקלט −1 נכתב ראשון והפלט −3 שני; הסדר בזוג הוא תמיד (x, y).', wrongSay: 'אל תהפכו בין המספר שבסוגריים לבין תוצאת הכלל. הזוג מתחיל בקלט.',
      hints: ['מהו הקלט שבתוך הסוגריים של f?', 'הקלט מופיע במקום הראשון בזוג; אחריו כותבים את הפלט.', 'הנקודה הנכונה היא (−1, −3), לא (−3, −1).'],
      opts: [
        { t: m('(−3, −1)'), f: 'כאן הוחלפו המקומות: −3 הוא הפלט, אבל הוא נכתב ראשון. זוג נקודה מתחיל בקלט.' },
        { t: 'הנקודה היא ' + m('(−1, −3)') + ' — קלט ואז פלט', c: true, f: 'נכון: ' + m('x = −1') + ' הוא הקלט הראשון, ו־' + m('y = −3') + ' הפלט השני.' },
        { t: 'שני המספרים יכולים להחליף מקום', f: 'הסדר אינו חופשי: זוג מסודר מציג קודם קלט ואחר כך פלט; החלפה משנה את הנקודה.' },
        { t: m('(−1, 3)'), f: 'הקלט הראשון נכון, אך הפלט צריך להיות −3 לפי כלל הפונקציה, לא 3.' }
      ]
    },
    {
      mode: 'finish', tA: 'כלל, טבלה וגרף — אותו קשר', sub: 'חיברתם קלט ופלט: כלל הפונקציה, זוגות, ערכי טבלה ונקודות בגרף.',
      tip: 'כל הכבוד! בכל ייצוג שאלו: מהו הקלט, איזה פלט יחיד הוא מקבל, והאם הזוג מתאים לכלל?',
      cue: 'אפשר לנסות את מכונת הפונקציות או לשחק שוב.', btn: 'שחקו שוב ↻',
      finalLead: 'פונקציה נותנת לכל קלט פלט יחיד. שמרו על אותו קשר כשעוברים בין ייצוגים:',
      formula: m('f(x) = y') + ' · כלל ↔ טבלת קלט־פלט ↔ זוגות ↔ גרף'
    }
  ];

  window.NoamGame.boot({
    slug: 'precalculus-functions-graphs-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'הצבה בכלל פונקציה', math: 'f(2) = 3' },
      { step: 4, name: 'קריאת שיפוע וחיתוך', math: 'y = 2x − 1' },
      { step: 6, name: 'קלט ופלט יחידים', math: 'x → y' },
      { step: 7, name: 'סדר זוג קלט־פלט', math: '(x, y)' }
    ],
    bonus: {
      label: 'מכונת פונקציות', closeLabel: 'סגירת המכונה',
      hint: 'בחרו קלט, עקבו אחר הכלל וראו את הפלט ואת זוג הקלט־פלט.', setup: bonusMachine
    }
  });
}());
