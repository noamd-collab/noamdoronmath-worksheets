/** גורם משותף ומינוס לפני סוגריים: חבילות זהות, מה נשאר בסוגריים, הפיכת סימנים ושקילות בהצבה. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var BAD = '#b91c1c';

  function num(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function mathText(x, y, text, size, color, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 22) + '" fill="' + (color || PAL.ink) + '">' + text + '</text>';
  }
  function hebText(x, y, text, size, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-weight="700" font-size="'
      + (size || 16) + '" fill="' + PAL.ink + '">' + text + '</text>';
  }
  function mathHtml(text) { return '<bdi class="math" dir="ltr" style="font-family:Secular One,sans-serif">' + text + '</bdi>'; }
  function bigBtn(b) { b.style.minWidth = '48px'; b.style.minHeight = '48px'; return b; }

  /* track and slider handle: drag, arrow keys, Home and End, Enter or Space to confirm */
  function sliderMarkup(id, label, min, max, x0, dx, y) {
    var s = '<path d="M' + x0 + ' ' + y + ' H' + (x0 + (max - min) * dx) + '" stroke="' + PAL.line + '" stroke-width="4" stroke-linecap="round"/>';
    for (var i = 0; i <= max - min; i++) s += '<circle cx="' + (x0 + i * dx) + '" cy="' + y + '" r="4" fill="' + PAL.main + '"/>';
    return s + '<style>#' + id + ':focus-visible .ring{stroke:' + PAL.dark + ';stroke-width:3}</style>'
      + '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + min + '" aria-valuemax="' + max
      + '" aria-valuenow="' + min + '" style="cursor:grab"><rect class="ring" x="-28" y="-28" width="56" height="56" rx="12" fill="transparent"/>'
      + '<circle r="12" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function wireSlider(ctx, id, lo, hi, x0, dx, get, go, onEnter) {
    var h = ctx.el(id);
    h.addEventListener('keydown', function (ev) {
      var k = ev.key;
      if (k === 'Enter' || k === ' ') { if (onEnter) { ev.preventDefault(); onEnter(); } return; }
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].indexOf(k) < 0) return;
      ev.preventDefault();
      if (k === 'ArrowLeft' || k === 'ArrowDown') go(clamp(get() - 1, lo, hi), true);
      else if (k === 'ArrowRight' || k === 'ArrowUp') go(clamp(get() + 1, lo, hi), true);
      else go(k === 'Home' ? lo : hi, true);
    });
    ctx.drag(h, {
      move: function (x) { go(clamp(Math.round((x - x0) / dx) + lo, lo, hi), false); },
      end: function () { go(get(), true); }
    });
  }
  function placeSlider(h, x0, dx, lo, v, y) {
    h.setAttribute('transform', 'translate(' + (x0 + (v - lo) * dx) + ' ' + y + ')');
    h.setAttribute('aria-valuenow', String(v));
  }

  /* ---------- scene 1: equal packages ---------- */
  var PK = [1, 2, 3, 6];
  function packScene(ctx) {
    var idx = 0, done = false, X0 = 60, DX = 94, Y = 272;
    var labels = '';
    PK.forEach(function (p, k) { labels += mathText(X0 + k * DX, Y + 46, String(p), 20); });
    ctx.draw(hebText(201, 26, 'מספר החבילות', 17) + mathText(201, 54, '6x + 9', 26)
      + '<g id="cards"></g>' + mathText(201, 214, '', 22, PAL.dark, 'pk') + labels
      + sliderMarkup('hP', 'מספר החבילות: אחת, שתיים, שלוש או שש. אפשר לגרור, ללחוץ על הכפתורים או להשתמש בחיצים. Enter פותח ובודק', 0, 3, X0, DX, Y));
    function cardRow(n, g, y, label, fill, stroke) {
      var whole = n % g === 0 || Math.floor(n / g) * g === n;
      var gap = whole ? 12 : 0, groups = whole ? n / g : 1;
      var total = (n - 1) * 36 + 30 + (groups - 1) * gap, s = (402 - total) / 2, out = '';
      for (var i = 0; i < n; i++) {
        var px = s + i * 36 + (whole ? Math.floor(i / g) * gap : 0);
        out += '<rect x="' + px + '" y="' + y + '" width="30" height="30" rx="6" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2"/>'
          + mathText(px + 15, y + 22, label, 18);
      }
      return out;
    }
    function ok(p) { return 6 % p === 0 && 9 % p === 0; }
    function render() {
      var p = PK[idx], good = ok(p);
      var gOnes = 9 / p;
      ctx.el('cards').innerHTML = cardRow(6, 6 / p, 74, 'x', PAL.soft, good ? PAL.main : BAD)
        + (good ? cardRow(9, gOnes, 120, '1', PAL.warmSoft, PAL.warm) : cardRow(9, 99, 120, '1', PAL.warmSoft, BAD));
      ctx.el('pk').textContent = good ? '6x + 9 = ' + p + '(' + (6 / p) + 'x + ' + (9 / p) + ')' : '6x + 9 = ?';
      placeSlider(ctx.el('hP'), X0, DX, 0, idx, Y);
      ctx.el('hP').setAttribute('aria-valuetext', p + ' חבילות');
      ctx.caption('חבילות = ' + m(String(p)));
    }
    function go(i, acted) { idx = i; if (acted) ctx.sfx('tick'); render(); }
    function check() {
      var p = PK[idx];
      if (!ok(p)) {
        ctx.sfx('error');
        ctx.note('בכל חבילה צריכים להיות מספרים שלמים של ' + m('x') + ' ושל ' + m('1') + '. ' + m('9') + ' אינו מתחלק ב־' + m(String(p)) + '.');
      } else if (p === 1) {
        ctx.sfx('click');
        ctx.note('חבילה אחת תקינה, אבל אפשר לחלק ליותר חבילות. חפש את המספר הגדול ביותר.');
      } else {
        ctx.sfx('correct'); ctx.burst(12);
        ctx.note('פתיחה: ' + m('3 · 2x = 6x') + ' ו־' + m('3 · 3 = 9') + '. שלוש חבילות של ' + m('2x + 3') + ': ' + m('6x + 9 = 3(2x + 3)') + '.', 'good');
        if (!done) { done = true; ctx.solved(); }
      }
    }
    wireSlider(ctx, 'hP', 0, 3, X0, DX, function () { return idx; }, go, check);
    bigBtn(ctx.button('פחות חבילות −', function () { go(clamp(idx - 1, 0, 3), true); }, { id: 'packLess' }));
    bigBtn(ctx.button('יותר חבילות +', function () { go(clamp(idx + 1, 0, 3), true); }, { id: 'packMore' }));
    ctx.button('פתח ובדוק', check, { id: 'packCheck', target: 'packCheck' });
    render();
    ctx.note('חלק את שני הפסים לאותו מספר חבילות זהות. כל חבילה חייבת לכלול מספרים שלמים.');
  }

  /* ---------- scene 2: what is left in the brackets ---------- */
  function leftScene(ctx) {
    var a = 0, b = 0, done = false, X0 = 50, DX = 60, YA = 236, YB = 304;
    ctx.draw(hebText(201, 24, 'הביטוי המקורי', 16) + mathText(201, 60, '4x + 4', 28)
      + mathText(201, 108, '', 26, PAL.dark, 'tpl') + mathText(201, 152, '', 22, PAL.ink, 'exp')
      + hebText(201, 200, 'המקדם של x', 15) + mathText(360, 200, '', 18, PAL.dark, 'vA')
      + sliderMarkup('hA', 'המספר לפני x בסוגריים, מאפס עד חמש', 0, 5, X0, DX, YA)
      + hebText(201, 268, 'המספר הקבוע', 15) + mathText(360, 268, '', 18, PAL.dark, 'vB')
      + sliderMarkup('hB', 'המספר הקבוע בסוגריים, מאפס עד חמש', 0, 5, X0, DX, YB));
    function render() {
      ctx.el('tpl').textContent = '4(' + a + 'x + ' + b + ')';
      ctx.el('exp').textContent = '= ' + (4 * a) + 'x + ' + (4 * b);
      ctx.el('vA').textContent = String(a);
      ctx.el('vB').textContent = String(b);
      placeSlider(ctx.el('hA'), X0, DX, 0, a, YA);
      placeSlider(ctx.el('hB'), X0, DX, 0, b, YB);
      ctx.caption(m('4(' + a + 'x + ' + b + ') = ' + (4 * a) + 'x + ' + (4 * b)));
    }
    function check() {
      if (a === 1 && b === 1) {
        ctx.sfx('correct'); ctx.burst(12);
        ctx.note('הפתיחה חוזרת ל־' + m('4x + 4') + '. כש־' + m('4') + ' מחולק ב־' + m('4') + ' מקבלים ' + m('1') + ': ' + m('4x + 4 = 4(x + 1)') + '.', 'good');
        if (!done) { done = true; ctx.solved(); }
      } else if (a === 1 && b === 0) {
        ctx.sfx('error');
        ctx.note(m('4 · 0 = 0') + ', ולכן ' + m('4(x + 0)') + ' הוא רק ' + m('4x') + '. כש־' + m('4') + ' מחולק ב־' + m('4') + ' מקבלים ' + m('1') + ', לא ' + m('0') + '.');
      } else {
        ctx.sfx('error');
        ctx.note('הפתיחה נותנת ' + m((4 * a) + 'x + ' + (4 * b)) + ', לא ' + m('4x + 4') + '. חלק כל איבר ב־' + m('4') + ' כדי לדעת מה נשאר.');
      }
    }
    function goA(v, acted) { a = v; if (acted) ctx.sfx('tick'); render(); }
    function goB(v, acted) { b = v; if (acted) ctx.sfx('tick'); render(); }
    wireSlider(ctx, 'hA', 0, 5, X0, DX, function () { return a; }, goA, check);
    wireSlider(ctx, 'hB', 0, 5, X0, DX, function () { return b; }, goB, check);
    bigBtn(ctx.button('מקדם x −', function () { goA(clamp(a - 1, 0, 5), true); }, { id: 'aLess', ghost: true }));
    bigBtn(ctx.button('מקדם x +', function () { goA(clamp(a + 1, 0, 5), true); }, { id: 'aMore', ghost: true }));
    bigBtn(ctx.button('קבוע −', function () { goB(clamp(b - 1, 0, 5), true); }, { id: 'bLess', ghost: true }));
    bigBtn(ctx.button('קבוע +', function () { goB(clamp(b + 1, 0, 5), true); }, { id: 'bMore', ghost: true }));
    ctx.button('בדוק', check, { id: 'leftCheck', target: 'leftCheck' });
    render();
    ctx.note('קבע מה בסוגריים כך שהפתיחה תחזור לביטוי המקורי.');
  }

  /* ---------- scene 3: the minus flips every card ---------- */
  function flipScene(ctx) {
    var flipped = 0, merged = false, lastDrag = 0, sx = 0, sy = 0, moved = 0;
    function card(id, x, label, fill, stroke) {
      return '<g transform="translate(' + x + ' 70)"><rect id="r' + id + '" width="80" height="64" rx="12" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2"/>'
        + mathText(40, 42, label, 28, PAL.ink, 't' + id) + '</g>';
    }
    ctx.draw(hebText(201, 28, 'המינוס הופך כל כרטיס בסוגריים', 16)
      + '<g transform="translate(14 70)"><rect width="70" height="64" rx="12" fill="#fff" stroke="' + PAL.main + '" stroke-width="2"/>' + mathText(35, 42, '10', 28) + '</g>'
      + '<rect x="186" y="52" width="204" height="100" rx="16" fill="none" stroke="' + PAL.line + '" stroke-width="3" stroke-dasharray="6 5"/>'
      + card('0', 198, 'x', PAL.soft, PAL.main) + card('1', 298, '−3', PAL.soft, PAL.main)
      + '<g id="mC" transform="translate(104 70)" tabindex="0" role="button" aria-label="כרטיס המינוס. גרור אל הסוגריים, או לחץ Enter או רווח כדי להפוך את הכרטיס הבא" style="cursor:grab">'
      + '<rect width="64" height="64" rx="12" fill="' + PAL.warmSoft + '" stroke="' + PAL.warm + '" stroke-width="3"/>' + mathText(32, 46, '−', 40, PAL.dark) + '</g>'
      + mathText(201, 200, '10 − (x − 3)', 24, PAL.dark, 'ex') + mathText(201, 236, '', 15, PAL.ink, 'ck'));
    var mc = ctx.el('mC');
    function paintCards() {
      var t0 = ctx.el('t0'), t1 = ctx.el('t1');
      t0.textContent = flipped >= 1 ? '−x' : 'x';
      t1.textContent = flipped >= 2 ? '+3' : '−3';
      ctx.el('r0').setAttribute('fill', flipped >= 1 ? PAL.warmSoft : PAL.soft);
      ctx.el('r1').setAttribute('fill', flipped >= 2 ? PAL.warmSoft : PAL.soft);
      mergeBtn.disabled = flipped < 2 || merged;
      flipBtn.disabled = flipped >= 2;
    }
    function flip() {
      if (flipped >= 2) return;
      flipped += 1;
      ctx.sfx('click');
      paintCards();
      if (flipped === 1) ctx.note(m('x') + ' הפך ל־' + m('−x') + '. עכשיו הפוך גם את הכרטיס השני.');
      else ctx.note(m('−(−3) = +3') + '. שני הכרטיסים הפוכים. אפשר לכנס.', 'good');
    }
    function merge() {
      if (flipped < 2 || merged) return;
      merged = true;
      ctx.el('ex').textContent = '10 − x + 3 = 13 − x';
      ctx.el('ck').textContent = 'x = 3:  10 − (3 − 3) = 10  ,  13 − 3 = 10';
      ctx.caption(m('10 − (x − 3) = 13 − x'));
      ctx.note('הצבה ב־' + m('x = 3') + ': ' + m('10 − 0 = 10') + ' וגם ' + m('13 − 3 = 10') + '. הביטוי הסופי הוא ' + m('13 − x') + '.', 'good');
      ctx.sfx('correct'); ctx.burst(12);
      paintCards();
      ctx.solved();
    }
    mc.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); flip(); } });
    mc.addEventListener('click', function () { if (Date.now() - lastDrag > 400) flip(); });
    ctx.drag(mc, {
      start: function (x, y) { sx = x; sy = y; moved = 0; },
      move: function (x, y) {
        moved = Math.max(moved, Math.abs(x - sx) + Math.abs(y - sy));
        mc.setAttribute('transform', 'translate(' + clamp(104 + x - sx, 0, 338) + ' ' + clamp(70 + y - sy, 20, 160) + ')');
      },
      end: function () {
        var t = mc.getAttribute('transform');
        var px = Number(t.replace('translate(', '').split(' ')[0]);
        mc.setAttribute('transform', 'translate(104 70)');
        if (moved > 10) { lastDrag = Date.now(); if (px > 150) flip(); }
      }
    });
    var flipBtn = ctx.button('הפוך את הכרטיס הבא', flip, { id: 'flipNext', target: 'flipNext' });
    var mergeBtn = ctx.button('כנס', merge, { id: 'mergeBtn', ghost: true });
    paintCards();
    ctx.caption(m('10 − (x − 3)'));
    ctx.note('גרור את כרטיס המינוס אל הסוגריים, לחץ על הכפתור, או הקש Enter על כרטיס המינוס.');
  }

  /* ---------- scene 4: equivalent or not ---------- */
  var PAIRS = [
    { a: '3x + 2', b: '2x + 3', f: function (x) { return [3 * x + 2, 2 * x + 3]; } },
    { a: '4x + 8', b: '4(x + 2)', f: function (x) { return [4 * x + 8, 4 * (x + 2)]; } }
  ];
  function testScene(ctx) {
    var pi = 0, x = 1, rows = [], found = false, done = false, X0 = 36, DX = 41, Y = 168;
    var tick = '';
    for (var k = -3; k <= 5; k++) tick += mathText(X0 + (k + 3) * DX, Y + 46, num(k), 15, PAL.ink);
    ctx.draw('<rect x="14" y="12" width="180" height="100" rx="14" fill="' + PAL.soft + '" stroke="' + PAL.line + '"/>'
      + '<rect x="208" y="12" width="180" height="100" rx="14" fill="' + PAL.warmSoft + '" stroke="' + PAL.warm + '"/>'
      + mathText(104, 47, '', 24, PAL.ink, 'eA') + mathText(298, 47, '', 24, PAL.ink, 'eB')
      + mathText(104, 92, '', 28, PAL.dark, 'vA') + mathText(298, 92, '', 28, PAL.ink, 'vB') + tick
      + sliderMarkup('hX', 'ערך x מ-מינוס שלוש עד חמש. אפשר לגרור, ללחוץ על הכפתורים או להשתמש בחיצים. Enter בודק', -3, 5, X0, DX, Y));
    var box = ctx.extra('<table style="width:100%;border-collapse:collapse;text-align:center;font-size:16px" dir="ltr" aria-label="טבלת הערכים שנבדקו">'
      + '<thead><tr><th>' + mathHtml('x') + '</th><th data-ha></th><th data-hb></th></tr></thead><tbody data-rows></tbody></table>');
    function vals() { return PAIRS[pi].f(x); }
    function renderTable() {
      box.querySelector('[data-ha]').innerHTML = mathHtml(PAIRS[pi].a);
      box.querySelector('[data-hb]').innerHTML = mathHtml(PAIRS[pi].b);
      box.querySelector('[data-rows]').innerHTML = rows.map(function (r) {
        var v = PAIRS[pi].f(r), same = v[0] === v[1];
        return '<tr style="background:' + (same ? PAL.goodSoft : PAL.warmSoft) + '"><td style="padding:7px">' + mathHtml(num(r))
          + '</td><td>' + mathHtml(num(v[0])) + '</td><td>' + mathHtml(num(v[1])) + '</td></tr>';
      }).join('');
    }
    function render() {
      var v = vals();
      ctx.el('eA').textContent = PAIRS[pi].a;
      ctx.el('eB').textContent = PAIRS[pi].b;
      ctx.el('vA').textContent = num(v[0]);
      ctx.el('vB').textContent = num(v[1]);
      placeSlider(ctx.el('hX'), X0, DX, -3, x, Y);
      ctx.el('hX').setAttribute('aria-valuetext', String(x));
      ctx.caption(m('x = ' + num(x)));
      renderTable();
      moreBtn.disabled = !found || pi === 1;
      sameBtn.disabled = pi !== 1 || rows.length < 3 || done;
    }
    function go(v, acted) { x = v; if (acted) ctx.sfx('tick'); render(); }
    function check() {
      if (rows.indexOf(x) < 0) rows.push(x);
      var v = vals();
      if (pi === 0) {
        if (v[0] === v[1]) {
          ctx.sfx('error');
          ctx.note('ב־' + m('x = ' + num(x)) + ' שניהם נותנים ' + m(String(v[0])) + ', אבל הצבה אחת אינה הוכחה. נסה ערך אחר.');
        } else {
          found = true;
          ctx.sfx('correct');
          ctx.note('דוגמה נגדית: ב־' + m('x = ' + num(x)) + ' מתקבלים ' + m(num(v[0])) + ' ו־' + m(num(v[1])) + '. דוגמה אחת מפריכה שקילות. עכשיו לחץ על זוג נוסף.', 'good');
        }
      } else if (rows.length < 3) {
        ctx.sfx('click');
        ctx.note('שוב ערכים זהים: ' + m(num(v[0])) + '. בדוק לפחות שלוש הצבות שונות.');
      } else {
        ctx.sfx('click');
        ctx.note('בכל ההצבות הערכים זהים. אפשר לסמן שנראה שקולים.', 'good');
      }
      render();
    }
    wireSlider(ctx, 'hX', -3, 5, X0, DX, function () { return x; }, go, check);
    bigBtn(ctx.button('x −', function () { go(clamp(x - 1, -3, 5), true); }, { id: 'xLess', ghost: true }));
    bigBtn(ctx.button('x +', function () { go(clamp(x + 1, -3, 5), true); }, { id: 'xMore', ghost: true }));
    ctx.button('בדוק', check, { id: 'testCheck', target: 'testCheck' });
    var moreBtn = ctx.button('זוג נוסף', function () {
      pi = 1; rows = []; ctx.sfx('click');
      ctx.note('זה זוג חדש. בדוק לפחות שלוש הצבות שונות ומצא אם יש הבדל.');
      render();
    }, { id: 'nextPair', ghost: true });
    var sameBtn = ctx.button('נראה שקולים', function () {
      done = true; ctx.sfx('correct'); ctx.burst(12);
      ctx.note('נכון, אבל בדיקה בהצבות אינה הוכחה. ההוכחה היא הפתיחה: ' + m('4(x + 2) = 4x + 8') + ' לכל ' + m('x') + '.', 'good');
      render();
      ctx.solved();
    }, { id: 'looksSame', ghost: true });
    render();
    ctx.note('מצא הצבה שנותנת ערכים שונים. אפשר לגרור את הסמן, ללחוץ על הכפתורים או להשתמש בחיצים.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'גורם משותף ומינוס לפני סוגריים',
      sub: 'מפרקים לחבילות זהות והופכים סימנים בסוגריים.',
      tip: 'שלום, אני אליהו. נלמד להוציא גורם משותף ולפתוח סוגריים עם מינוס.',
      emoji: '📦', eq: m('6x + 9 = 3(2x + 3)'),
      note: 'הוצאת גורם משותף היא פתיחת סוגריים בכיוון ההפוך. מינוס לפני סוגריים משנה את הסימן של כל איבר בפנים.',
      cue: 'מוכנים לחבילות', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מפרקים לחבילות זהות',
      sub: 'גרור את הסמן, לחץ על כפתורי פחות ויותר או השתמש בחיצים במקלדת.',
      tip: 'חלק את ' + m('6x + 9') + ' לאותו מספר חבילות, כך שבכל חבילה מספרים שלמים.',
      cue: 'מצא את מספר החבילות הגדול ביותר', cueDone: 'שלוש חבילות של ' + m('2x + 3') + '. המשך ←', btn: 'המשך ←',
      aspect: [402, 330], alt: 'שישה כרטיסי איקס ותשעה כרטיסי אחד מחולקים לחבילות. סמן בוחר מספר חבילות: אחת, שתיים, שלוש או שש.',
      nudge: { target: 'packCheck', text: 'בחר שלוש חבילות ולחץ על פתח ובדוק.' }, setup: packScene
    },
    {
      mode: 'quiz', tA: 'הוצא גורם משותף', tM: '6x + 9',
      sub: 'איזה ביטוי שווה ל־' + m('6x + 9') + ' כשמוציאים את הגורם המשותף הגדול ביותר?',
      tip: 'פתח את הסוגריים של כל אפשרות ובדוק שחוזרים לביטוי המקורי.', btn: 'המשך ←',
      win: 'בדיוק. שלוש הוא הגורם הגדול ביותר, ובסוגריים נשאר מה שמתקבל מחלוקה.', wrongSay: 'פתח את הסוגריים ובדוק מה מתקבל.',
      opts: [
        { t: '3(2x + 3)', c: true, f: 'נכון: ' + m('3 · 2x = 6x') + ' ו־' + m('3 · 3 = 9') + '. בסוגריים ' + m('2') + ' ו־' + m('3') + ' אינם חולקים מחלק משותף.' },
        { t: '3(2x + 9)', f: m('3 · 9 = 27') + ', לא ' + m('9') + '. גם האיבר הקבוע צריך להתחלק ב־' + m('3') + ', ולכן בסוגריים נשאר ' + m('3') + '.' },
        { t: '6(x + 9)', f: m('6 · 9 = 54') + '. ' + m('9') + ' אינו מתחלק ב־' + m('6') + ', ולכן ' + m('6') + ' אינו גורם משותף.' },
        { t: '3(2x + 6)', f: 'הפתיחה נותנת ' + m('6x + 18') + ', לא ' + m('6x + 9') + '. בסוגריים נשאר ' + m('3') + ', לא ' + m('6') + '.' }
      ],
      hints: ['איזה מספר מחלק גם את ' + m('6') + ' וגם את ' + m('9') + '?', 'חלק כל איבר בגורם ובדוק בפתיחה.', 'הגורם הגדול הוא ' + m('3') + '. כמה זה ' + m('9') + ' חלקי ' + m('3') + '?']
    },
    {
      mode: 'scene', tA: 'מה נשאר בסוגריים',
      sub: 'קבע את שני המספרים בגרירה, בכפתורי פלוס ומינוס או בחיצים במקלדת.',
      tip: 'כשאיבר שווה לגורם, נשאר ' + m('1') + ', לא ' + m('0') + '.',
      cue: 'השלם את הסוגריים ובדוק', cueDone: 'הפתיחה חוזרת לביטוי המקורי. המשך ←', btn: 'המשך ←',
      aspect: [402, 330], alt: 'הביטוי ארבע איקס ועוד ארבע, תבנית של ארבע בסוגריים עם שני מספרים, ושני סמנים לבחירת המספרים.',
      nudge: { target: 'leftCheck', text: 'קבע את שני המספרים ולחץ על בדוק.' }, setup: leftScene
    },
    {
      mode: 'quiz', tA: 'הגורם הגדול ביותר', tM: '12 − 8x',
      sub: 'איזו מכפלה שווה ל־' + m('12 − 8x') + ' ומוציאה את הגורם המספרי החיובי הגדול ביותר?',
      tip: 'חפש מחלק משותף ל־' + m('12') + ' ול־' + m('8') + ', והשאר את הסימן של כל איבר.', btn: 'המשך ←',
      win: 'נכון. ארבע הוא הגורם הגדול ביותר, והסימן של האיבר השני נשמר.', wrongSay: 'פתח סוגריים ובדוק אם חזרת לביטוי המקורי.',
      opts: [
        { t: '4(3 − 2x)', c: true, f: 'נכון: ' + m('4 · 3 = 12') + ' ו־' + m('4 · (−2x) = −8x') + '. ' + m('3') + ' ו־' + m('2') + ' אינם חולקים מחלק גדול מ־' + m('1') + '.' },
        { t: '2(6 − 4x)', f: 'זה שקול, כי ' + m('2 · 6 = 12') + ' ו־' + m('2 · (−4x) = −8x') + ', אבל בסוגריים ' + m('6') + ' ו־' + m('4') + ' עדיין מתחלקים ב־' + m('2') + '. אפשר להוציא ' + m('4') + '.' },
        { t: '4(3 + 2x)', f: 'הפתיחה נותנת ' + m('12 + 8x') + '. הסימן של האיבר השני השתנה.' },
        { t: '4(3 − 8x)', f: m('4 · (−8x) = −32x') + '. צריך לחלק את ' + m('8') + ' ב־' + m('4') + ' ולקבל ' + m('2') + '.' }
      ],
      hints: ['מצא את המחלק המשותף הגדול של ' + m('12') + ' ו־' + m('8') + '.', 'חלק כל איבר בגורם ושמור על המינוס.', 'הגורם הוא ' + m('4') + '. מה נשאר מ־' + m('12') + ' ומ־' + m('8x') + '?']
    },
    {
      mode: 'scene', tA: 'המינוס הופך כל כרטיס',
      sub: 'גרור את כרטיס המינוס אל הסוגריים, לחץ על הכפתור, או הקש Enter במקלדת.',
      tip: 'מינוס לפני סוגריים הוא כפל ב־' + m('−1') + ', ולכן הוא משנה כל איבר בפנים.',
      cue: 'הפוך שני כרטיסים וכנס', cueDone: 'המינוס שינה את שני הכרטיסים. המשך ←', btn: 'המשך ←',
      aspect: [402, 260], alt: 'הביטוי עשר פחות סוגריים של איקס פחות שלוש. כרטיס מינוס גדול לפני הסוגריים, שהופך כל כרטיס בפנים.',
      nudge: { target: 'flipNext', text: 'לחץ על הפוך את הכרטיס הבא, פעמיים.' }, setup: flipScene
    },
    {
      mode: 'quiz', tA: 'מינוס לפני סוגריים', tM: '−(x − 5)',
      sub: 'מהו ' + m('−(x − 5)') + ' אחרי פתיחת הסוגריים?',
      tip: 'המינוס משנה את הסימן של כל איבר בסוגריים.', btn: 'המשך ←',
      win: 'נכון. שני האיברים הפכו סימן.', wrongSay: 'בדוק מה קורה לכל איבר בסוגריים. אפשר להציב ' + m('x = 0') + '.',
      opts: [
        { t: '−x + 5', c: true, f: 'נכון: ' + m('x') + ' הופך ל־' + m('−x') + ' ו־' + m('−5') + ' הופך ל־' + m('+5') + '.' },
        { t: '−x − 5', f: 'המינוס משנה את הסימן של כל איבר. ' + m('−(−5) = +5') + '. בהצבת ' + m('x = 0') + ': ' + m('−(0 − 5) = 5') + ', אבל ' + m('−0 − 5 = −5') + '.' },
        { t: 'x + 5', f: 'הפכת את הסימן של ' + m('5') + ' אבל לא של ' + m('x') + '. המינוס משפיע על שני האיברים.' },
        { t: 'x − 5', f: 'התעלמת מהמינוס. ' + m('−(x − 5)') + ' הוא ההפך של ' + m('x − 5') + ', לא אותו ביטוי.' }
      ],
      hints: ['מינוס לפני סוגריים הוא כפל ב־' + m('−1') + '.', 'הפוך את הסימן של ' + m('x') + ' ושל ' + m('−5') + '.', 'הצב ' + m('x = 0') + ' בביטוי המקורי ובכל אפשרות.']
    },
    {
      mode: 'quiz', tA: 'פשט עם מינוס', tM: '5x − (2x − 3)',
      sub: 'מהו ' + m('5x − (2x − 3)') + ' אחרי פישוט?',
      tip: 'קודם פתח את הסוגריים עם הפיכת סימנים, ורק אז כנס.', btn: 'המשך ←',
      win: 'יפה. הפכת את שני האיברים ואז כינסת איברים דומים.', wrongSay: 'פתח קודם את הסוגריים, ובדוק את הסימן של כל איבר.',
      opts: [
        { t: '3x + 3', c: true, f: 'נכון: ' + m('−(2x − 3) = −2x + 3') + ', ולכן ' + m('5x − 2x + 3 = 3x + 3') + '.' },
        { t: '3x − 3', f: 'הפכת את ' + m('2x') + ' אבל לא את ' + m('−3') + '. ' + m('−(−3) = +3') + '.' },
        { t: '7x − 3', f: 'המינוס לפני הסוגריים כופל את שני האיברים ב־' + m('−1') + '. ' + m('−(2x) = −2x') + ', ולא ' + m('+2x') + '.' },
        { t: '7x + 3', f: 'טעית בסימן של ' + m('2x') + ': חיברת במקום לחסר. ' + m('5x − 2x = 3x') + ', לא ' + m('7x') + '.' }
      ],
      hints: ['כתוב ' + m('−(2x − 3)') + ' בלי סוגריים.', 'שני האיברים בסוגריים הופכים סימן.', 'כנס ' + m('5x − 2x') + ' ואחר כך הוסף את המספר.']
    },
    {
      mode: 'quiz', tA: 'פילוג, מינוס וכינוס', tM: '3(x − 4) − (x − 2)',
      sub: 'מהו ' + m('3(x − 4) − (x − 2)') + ' אחרי פישוט?',
      tip: 'פתח כל סוגריים בנפרד: פילוג עם ' + m('3') + ', והפיכת סימנים עם המינוס.', btn: 'המשך ←',
      win: 'מצוין. שילבת פילוג, מינוס לפני סוגריים וכינוס.', wrongSay: 'פתח את שני הסוגריים לפני הכינוס.',
      opts: [
        { t: '2x − 10', c: true, f: 'נכון: ' + m('3x − 12 − x + 2 = 2x − 10') + '.' },
        { t: '2x − 14', f: 'כתבת ' + m('−x − 2') + ' במקום ' + m('−x + 2') + '. ' + m('−(−2) = +2') + '.' },
        { t: '4x − 14', f: 'התייחסת למינוס כאילו הוא פלוס: ' + m('3x − 12 + x − 2') + '. המינוס משנה את הסימנים.' },
        { t: '2x − 2', f: 'כפלת ב־' + m('3') + ' רק את ' + m('x') + ' ולא את ' + m('−4') + '. ' + m('3(x − 4) = 3x − 12') + ', לא ' + m('3x − 4') + '.' }
      ],
      hints: ['פתח את ' + m('3(x − 4)') + ' ואת ' + m('−(x − 2)') + ' בנפרד.', 'מתקבל ' + m('3x − 12') + ' ואחריו הסימנים ההפוכים של ' + m('x − 2') + '.', 'כנס ' + m('3x − x') + ' ואת ' + m('−12 + 2') + '.']
    },
    {
      mode: 'scene', tA: 'שקולים או לא',
      sub: 'גרור את סמן x, לחץ על כפתורי x פחות ופלוס או השתמש בחיצים במקלדת, ואז בדוק.',
      tip: 'בשני הביטויים הראשונים ' + m('x = 1') + ' נותן אותו ערך. האם זה מספיק? מצא דוגמה נגדית.',
      cue: 'מצא הצבה שנותנת ערכים שונים', cueDone: 'בדיקה בהצבות אינה הוכחה. המשך ←', btn: 'המשך ←',
      aspect: [402, 220], alt: 'שני ביטויים עם ערכים לפי הצבה, וסמן לבחירת x מינוס שלוש עד חמש. טבלה מתחת רושמת את ההצבות שנבדקו.',
      nudge: { target: 'testCheck', text: 'בחר ערך x שונה מאחד ולחץ על בדוק.' }, setup: testScene
    },
    {
      mode: 'quiz', tA: 'האם ההצבה של דנה מספיקה',
      sub: 'דנה הציבה ' + m('x = 1') + ' בביטויים ' + m('3x + 2') + ' ו־' + m('2x + 3') + ' וקיבלה ' + m('5') + ' בשניהם. האם הביטויים שקולים?',
      tip: 'שקילות דורשת אותו ערך בכל הצבה, לא רק בהצבה אחת.', btn: 'לסיכום ←',
      win: 'נכון. דוגמה נגדית אחת מפריכה שקילות.', wrongSay: 'בדוק אם אפשר למצוא הצבה שבה הערכים שונים.',
      opts: [
        { t: 'לא. ב־' + m('x = 2') + ' מתקבלים ' + m('8') + ' ו־' + m('7') + '.', c: true, f: 'נכון: ' + m('3 · 2 + 2 = 8') + ' ואילו ' + m('2 · 2 + 3 = 7') + '. דוגמה נגדית אחת מפריכה שקילות.' },
        { t: 'כן, הצבה אחת מספיקה.', f: 'הצבה אחת בודקת ערך אחד בלבד. שקילות דורשת אותו ערך לכל ' + m('x') + '.' },
        { t: 'כן, בשניהם מופיעים ' + m('x') + ' ו־' + m('5') + '.', f: 'אותם איברים אינם מספיקים: המקדמים והקבועים שונים. ' + m('3') + ' ו־' + m('2') + ' לעומת ' + m('2') + ' ו־' + m('3') + '.' },
        { t: 'אי אפשר לדעת.', f: 'אפשר להכריע: ההצבה ' + m('x = 2') + ' נותנת ערכים שונים.' }
      ],
      hints: ['נסה עוד הצבה וחפש הבדל.', 'הצב ' + m('x = 2') + ' בשני הביטויים.', 'בביטוי הראשון מתקבל ' + m('8') + '. מה מתקבל בשני?']
    },
    {
      mode: 'finish', tA: 'סיימת את המשחק',
      sub: 'גורם משותף בחוץ — וכל איבר בפנים נשמר. מינוס לפני סוגריים הופך את הסימן של כל איבר בפנים.',
      tip: 'כל הכבוד. אתה מוציא גורם משותף, פותח מינוס ויודע לבדוק שקילות.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻', finalLead: 'הכללים שגילית:',
      formula: m('ab + ac = a(b + c)') + ' · ' + m('−(a − b) = −a + b') + ' · דוגמה: ' + m('6x + 9 = 3(2x + 3)')
    }
  ];

  window.NoamGame.boot({
    slug: 'gorem-meshutaf-uminus', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'הוצאת גורם משותף', math: '6x + 9 = 3(2x + 3)' },
      { step: 4, name: 'הגורם הגדול ביותר', math: '12 − 8x = 4(3 − 2x)' },
      { step: 6, name: 'מינוס לפני סוגריים', math: '−(x − 5) = −x + 5' },
      { step: 7, name: 'פישוט עם מינוס', math: '5x − (2x − 3) = 3x + 3' },
      { step: 8, name: 'פילוג ומינוס יחד', math: '2x − 10' },
      { step: 10, name: 'שקילות ודוגמה נגדית', math: '8 ≠ 7' }
    ]
  });
}());
