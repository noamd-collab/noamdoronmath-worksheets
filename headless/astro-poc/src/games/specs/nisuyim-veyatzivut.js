/** שכיחות יחסית: ניסויים ויציבות. שכיחות יחסית, שיעור מצטבר, יציבות ומדגם גדול. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var WIDTH = 402;
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function bdi(v) { return '<bdi class="math" dir="ltr">' + v + '</bdi>'; }
  function mathSvg(x, y, text, colour, size) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 14) + '" text-anchor="middle" fill="' + (colour || PAL.ink) + '">' + text + '</text>';
  }
  function hebSvg(x, y, text, size) {
    return '<text x="' + x + '" y="' + y + '" font-family="Heebo, sans-serif" font-size="' + (size || 13) + '" font-weight="700" text-anchor="middle" fill="' + PAL.ink + '">' + text + '</text>';
  }
  /** ידית שמקבלת פוקוס, חיצים, Home ו-End. */
  function handleSvg(id, label, lo, hi) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + lo + '" aria-valuemax="' + hi + '" aria-valuenow="' + lo + '" style="cursor:grab">'
      + '<rect x="-24" y="-24" width="48" height="48" rx="10" fill="transparent"/>'
      + '<circle id="' + id + 'c" r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function keyStep(event, step, go, lo, hi) {
    var d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step }[event.key];
    if (event.key === 'Home') { event.preventDefault(); go(lo, true); }
    else if (event.key === 'End') { event.preventDefault(); go(hi, true); }
    else if (d) { event.preventDefault(); go(d, false); }
  }
  function btn(ctx, label, fn, id) {
    var b = ctx.button(label, fn, { id: id });
    b.style.minHeight = '44px'; b.style.minWidth = '44px';
    return b;
  }
  function chip(id, label) {
    return '<button type="button" id="' + id + '" aria-pressed="false" style="min-height:44px;min-width:44px;padding:6px 12px;border:2px solid ' + PAL.main + ';border-radius:12px;background:#fff;color:' + PAL.dark + ';font:700 14px Heebo,sans-serif">' + label + '</button>';
  }
  function xAt(v) { return 36 + v * 3.3; }

  /* סצנה 1: שלוש שורות ניסוי וסמן אחוזים לכל שורה */
  var ROWS = [
    { n: 20, k: 13, t: 65, a: 'מטבע: 13 פעמים עץ מתוך 20 הטלות' },
    { n: 60, k: 9, t: 15, a: 'קובייה: 9 פעמים 6 מתוך 60 הטלות' },
    { n: 45, k: 27, t: 60, a: 'מטבע: 27 פעמים עץ מתוך 45 הטלות' }
  ];
  function rowNote(r, v) {
    var g = gcd(r.k, r.n), eq = r.k + ' ÷ ' + r.n + ' = ' + (g > 1 ? (r.k / g) + ' ÷ ' + (r.n / g) + ' = ' : '') + r.t + '%';
    if (v === r.t) return { ok: true, text: 'נכון: ' + m(eq) + '. המכנה הוא כל הניסויים.' };
    if (r.n === 60 && v === 20) return { ok: false, text: 'חילקת את ' + m('9') + ' ב־' + m('51') + ', רק בהטלות שבהן לא יצא 6. המכנה הוא כל ' + m('60') + ' ההטלות.' };
    if (v === 0) return { ok: false, text: 'כתוב ' + m(r.k + ' ÷ ' + r.n) + ' ככל שאפשר. הזז את הסמן בכפתורי ' + m('+5%') + ' ו־' + m('−5%') + ', בחיצים או בגרירה.' };
    return { ok: false, text: (v < r.t ? 'נמוך מדי' : 'גבוה מדי') + '. השכיחות היחסית היא ' + m(r.k + ' ÷ ' + r.n) + ': מספר הפעמים חלקי כל הניסויים, ולא מספר הפעמים עצמו.' };
  }
  function percentScene(ctx) {
    var vals = [0, 0, 0], sel = 0, once = false, ys = [80, 155, 230], out = '';
    ROWS.forEach(function (r, i) {
      out += hebSvg(201, ys[i] - 46, r.a) + mathSvg(201, ys[i] - 26, r.k + ' ÷ ' + r.n, PAL.dark, 15)
        + '<line x1="36" y1="' + ys[i] + '" x2="366" y2="' + ys[i] + '" stroke="' + PAL.ink + '" stroke-width="2"/>'
        + mathSvg(36, ys[i] + 16, '0%', PAL.ink, 11) + mathSvg(366, ys[i] + 16, '100%', PAL.ink, 11)
        + handleSvg('p' + i, 'שורה ' + (i + 1) + ': הזז בחיצים בחמישה אחוזים, Home לאפס ו־End למאה', 0, 100)
        + mathSvg(0, 0, '', PAL.dark, 14).replace('<text ', '<text id="pv' + i + '" ');
    });
    ctx.draw(out);
    var box = ctx.extra('<div id="rowLabel" style="text-align:center;font-weight:700;margin-bottom:6px"></div>');
    ctx.register('percentControls', box);
    function update(acted) {
      ROWS.forEach(function (r, i) {
        var h = ctx.el('p' + i);
        h.setAttribute('transform', 'translate(' + xAt(vals[i]) + ' ' + ys[i] + ')');
        h.setAttribute('aria-valuenow', vals[i]);
        h.setAttribute('aria-valuetext', 'שורה ' + (i + 1) + ', ' + vals[i] + ' אחוז');
        ctx.el('p' + i + 'c').setAttribute('stroke', i === sel ? PAL.warm : '#fff');
        var t = ctx.el('pv' + i);
        t.setAttribute('x', xAt(vals[i])); t.setAttribute('y', ys[i] + 32); t.textContent = vals[i] + '%';
      });
      box.querySelector('#rowLabel').textContent = 'שורה נבחרת: ' + (sel + 1) + ' מתוך 3';
      var res = rowNote(ROWS[sel], vals[sel]);
      ctx.note(res.text, res.ok ? 'good' : undefined);
      if (acted && !once && ROWS.every(function (r, i) { return vals[i] === r.t; })) { once = true; ctx.sfx('correct'); ctx.solved(); }
    }
    function put(v) { vals[sel] = clamp(Math.round(v / 5) * 5, 0, 100); ctx.sfx('tick'); update(true); }
    ROWS.forEach(function (r, i) {
      var h = ctx.el('p' + i);
      h.addEventListener('focus', function () { sel = i; update(false); });
      h.addEventListener('keydown', function (event) {
        sel = i;
        keyStep(event, 5, function (d, abs) { put(abs ? d : vals[i] + d); }, 0, 100);
      });
      ctx.drag(h, { start: function () { sel = i; }, move: function (x) { sel = i; put((x - 36) / 3.3); } });
    });
    btn(ctx, '−5%', function () { put(vals[sel] - 5); }, 'pMinus');
    btn(ctx, '+5%', function () { put(vals[sel] + 5); }, 'pPlus');
    btn(ctx, 'שורה קודמת', function () { sel = (sel + 2) % 3; update(false); }, 'pPrev');
    btn(ctx, 'שורה הבאה', function () { sel = (sel + 1) % 3; update(false); }, 'pNext');
    update(false);
  }

  /* סצנה 2: חמש סדרות והשיעור המצטבר */
  var HEADS = [13, 9, 11, 7, 10], TARGET = [65, 55, 55, 50, 50], LAST = [65, 45, 55, 35, 50];
  function seriesScene(ctx) {
    var s = 0, locked = 0, v = 0, once = false, out = '';
    var ys = [30, 68, 106, 144, 182];
    ys.forEach(function (y, i) { out += '<line x1="36" y1="' + y + '" x2="366" y2="' + y + '" stroke="' + PAL.line + '" stroke-dasharray="3 4"/>' + hebSvg(18, y + 4, 'ס' + (i + 1), 11); });
    out += '<line x1="36" y1="204" x2="366" y2="204" stroke="' + PAL.ink + '" stroke-width="2"/>' + mathSvg(36, 222, '0%', PAL.ink, 11) + mathSvg(201, 222, '50%', PAL.ink, 11) + mathSvg(366, 222, '100%', PAL.ink, 11)
      + '<g id="dots"></g>' + handleSvg('sh', 'שיעור העץ המצטבר; חיצים משנים בחמישה אחוזים, Enter מאשר', 0, 100);
    ctx.draw(out);
    var box = ctx.extra('<div id="tbl" dir="rtl" style="overflow-x:auto"></div>');
    ctx.register('seriesControls', box);
    var addB, okB;
    function cum(i) { var h = 0, k; for (k = 0; k <= i; k++) h += HEADS[k]; return h; }
    function paint() {
      var d = '', h = ctx.el('sh'), pend = s > locked, i;
      for (i = 0; i < locked; i++) d += '<circle cx="' + xAt(TARGET[i]) + '" cy="' + ys[i] + '" r="8" fill="' + PAL.good + '"/>' + mathSvg(xAt(TARGET[i]) + (TARGET[i] > 80 ? -26 : 26), ys[i] + 5, TARGET[i] + '%', PAL.dark, 12);
      ctx.el('dots').innerHTML = d;
      h.style.display = pend ? '' : 'none';
      if (pend) { h.setAttribute('transform', 'translate(' + xAt(v) + ' ' + ys[s - 1] + ')'); h.setAttribute('aria-valuenow', v); h.setAttribute('aria-valuetext', 'סדרה ' + s + ', ' + v + ' אחוז'); }
      var t = '<table style="width:100%;border-collapse:collapse;text-align:center;font-size:13px"><tr><th>סדרה</th><th>עץ בסדרה</th><th>סך העץ</th><th>סך ההטלות</th></tr>';
      for (i = 0; i < s; i++) t += '<tr><td>' + bdi(i + 1) + '</td><td>' + bdi(HEADS[i]) + '</td><td>' + bdi(cum(i)) + '</td><td>' + bdi(20 * (i + 1)) + '</td></tr>';
      box.querySelector('#tbl').innerHTML = t + '</table>';
      addB.disabled = !(locked === s && s < 5); okB.disabled = !pend;
    }
    function put(x) { if (s <= locked) return; v = clamp(Math.round(x / 5) * 5, 0, 100); ctx.sfx('tick'); paint(); }
    function confirm() {
      if (s <= locked) return;
      var h = cum(s - 1), n = 20 * s;
      if (v === TARGET[s - 1]) {
        locked = s; ctx.sfx('correct');
        if (s === 5) {
          ctx.note('נכון: ' + m('50 ÷ 100 = 50%') + '. אחרי ' + m('20') + ' הטלות היה ' + m('65%') + ' ואחרי ' + m('100') + ' הטלות ' + m('50%') + '. הקפיצות נעשו קטנות יותר.', 'good');
          if (!once) { once = true; ctx.solved(); }
        } else ctx.note('נכון: ' + m(h + ' ÷ ' + n + ' = ' + v + '%') + '. לחץ על הוסף סדרה.', 'good');
      } else {
        ctx.sfx('error');
        if (v === LAST[s - 1]) ctx.note('חישבת רק את הסדרה האחרונה, ' + m(HEADS[s - 1] + ' ÷ 20') + '. שיעור מצטבר מחושב מכל הניסויים מההתחלה: ' + m(h + ' ÷ ' + n) + '.');
        else ctx.note('חבר את כל העץ עד כה, ' + m(String(h)) + ', וחלק בכל ההטלות עד כה, ' + m(String(n)) + '.');
      }
      paint();
    }
    addB = btn(ctx, 'הוסף סדרה', function () { if (locked === s && s < 5) { s += 1; v = 0; ctx.sfx('click'); ctx.note('סדרה ' + s + ': הצב את הסמן על השיעור המצטבר של כל ההטלות עד כה.'); paint(); } }, 'addSeries');
    btn(ctx, '−5%', function () { put(v - 5); }, 'sMinus');
    btn(ctx, '+5%', function () { put(v + 5); }, 'sPlus');
    okB = btn(ctx, 'אישור', confirm, 'sOk');
    var hd = ctx.el('sh');
    hd.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); confirm(); return; }
      keyStep(event, 5, function (d, abs) { put(abs ? d : v + d); }, 0, 100);
    });
    ctx.drag(hd, { move: function (x) { put((x - 36) / 3.3); } });
    ctx.note('חמש סדרות של ' + m('20') + ' הטלות כל אחת. לחץ הוסף סדרה, והצב את הסמן בגרירה, בכפתורי ' + m('+5%') + ' ו־' + m('−5%') + ' או בחיצים. Enter או אישור נועלים.');
    paint();
  }

  /* סצנה 3: יציבות */
  var STOPS = [10, 50, 100, 500, 1000], HITS = [4, 12, 20, 85, 168], PCT = [40, 24, 20, 17, 16.8];
  var EST = ['בערך 17%', '40%', '24%', '50%'];
  var ESTF = [
    'נכון: ' + m('168 ÷ 1000 = 16.8%') + ' קרוב מאוד ל־' + m('17%') + '. השכיחות היחסית מתקרבת להסתברות ואינה חייבת להשתוות לה בדיוק.',
    'זו התוצאה אחרי ' + m('10') + ' ניסויים בלבד, והיא עוד מקפצת.',
    'זה ערך מ־' + m('50') + ' ניסויים, עוד לא יציב.',
    'אין סיבה לחצי: הנתונים מראים הרבה פחות.'
  ];
  function stableScene(ctx) {
    var i = 0, seen = [true, false, false, false, false], once = false, out = '', k;
    function px(j) { return 60 + j * 70; }
    function py(p) { return 185 - p * 3.2; }
    out += '<line x1="30" y1="185" x2="372" y2="185" stroke="' + PAL.ink + '" stroke-width="2"/>';
    for (k = 0; k < 5; k++) out += mathSvg(px(k), 208, String(STOPS[k]), PAL.ink, 12);
    out += hebSvg(201, 228, 'מספר הניסויים', 12) + '<g id="gr"></g>' + handleSvg('sv', 'מספר הניסויים; חיצים עוברים בין חמש עצירות, Home ו־End לראשונה ולאחרונה', 0, 4);
    ctx.draw(out);
    var html = '<div id="info" style="text-align:center;font-weight:700;margin-bottom:6px"></div><div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">';
    EST.forEach(function (t, j) { html += chip('est' + j, t); });
    var box = ctx.extra(html + '</div>');
    ctx.register('stableControls', box);
    function paint() {
      var g = '', pts = [], j;
      for (j = 0; j < 5; j++) if (seen[j]) { pts.push(px(j) + ',' + py(PCT[j])); g += '<circle cx="' + px(j) + '" cy="' + py(PCT[j]) + '" r="5" fill="' + PAL.dark + '"/>' + mathSvg(px(j), py(PCT[j]) - 16, PCT[j] + '%', PAL.dark, 12); }
      ctx.el('gr').innerHTML = '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + PAL.line + '" stroke-width="2"/>' + g;
      var h = ctx.el('sv');
      h.setAttribute('transform', 'translate(' + px(i) + ' ' + py(PCT[i]) + ')'); h.setAttribute('aria-valuenow', i); h.setAttribute('aria-valuetext', STOPS[i] + ' ניסויים, ' + PCT[i] + ' אחוז');
      ctx.el('svc').setAttribute('fill', PAL.main);
      box.querySelector('#info').innerHTML = bdi(HITS[i] + ' ÷ ' + STOPS[i] + ' = ' + PCT[i] + '%');
    }
    function go(j) { i = clamp(j, 0, 4); seen[i] = true; ctx.sfx('tick'); paint(); if (seen.every(Boolean)) ctx.note('ביקרת בכל חמש העצירות. הערך משתנה פחות ופחות. עכשיו בחר הערכה להסתברות לקבל 6.'); else ctx.note('עבור בין העצירות וראה איך השכיחות היחסית משתנה.'); }
    EST.forEach(function (t, j) {
      box.querySelector('#est' + j).addEventListener('click', function () {
        EST.forEach(function (_, q) { box.querySelector('#est' + q).setAttribute('aria-pressed', String(q === j)); });
        if (!seen.every(Boolean)) { ctx.note('קודם בקר בכל חמש העצירות. נשארו עצירות שלא ראית.'); return; }
        ctx.sfx(j === 0 ? 'correct' : 'error');
        ctx.note(ESTF[j], j === 0 ? 'good' : undefined);
        if (j === 0 && !once) { once = true; ctx.solved(); }
      });
    });
    var hd = ctx.el('sv');
    hd.addEventListener('keydown', function (event) { keyStep(event, 1, function (d, abs) { go(abs ? (d === 0 ? 0 : 4) : i + d); }, 0, 4); });
    ctx.drag(hd, { move: function (x) { go(Math.round((x - 60) / 70)); } });
    btn(ctx, 'פחות ניסויים', function () { go(i - 1); }, 'less');
    btn(ctx, 'יותר ניסויים', function () { go(i + 1); }, 'more');
    ctx.note('עבור בין חמש העצירות בגרירה, בכפתורים או בחיצים. בכל עצירה מוצג כמה פעמים יצא 6.');
    paint();
  }

  /* סצנה 4: סדר מדגמים לפי אמינות */
  var CARDS = { 5: [3, 60], 20: [13, 65], 200: [104, 52] };
  function orderScene(ctx) {
    var ord = [20, 200, 5], once = false, out = '';
    [5, 20, 200].forEach(function (n) {
      var c = CARDS[n];
      out += '<g id="cd' + n + '" tabindex="0" role="group" aria-label="מדגם של ' + n + ' הטלות; חץ למעלה או למטה מזיז" style="cursor:grab">'
        + '<rect x="0" y="0" width="330" height="56" rx="12" fill="#fff" stroke="' + PAL.main + '" stroke-width="2.5"/>'
        + hebSvg(165, 22, n + ' הטלות', 15).replace('<text ', '<text transform="translate(0 0)" ')
        + mathSvg(165, 44, c[0] + ' ÷ ' + n + ' = ' + c[1] + '%', PAL.dark, 14) + '</g>';
    });
    ctx.draw(hebSvg(201, 12, 'למעלה: הכי פחות אמין', 11) + out + hebSvg(201, 244, 'למטה: הכי אמין', 11));
    var html = '<div style="display:flex;flex-direction:column;gap:6px">';
    [5, 20, 200].forEach(function (n) {
      html += '<div style="display:flex;align-items:center;gap:8px;justify-content:center"><b>' + n + ' הטלות</b>'
        + chip('up' + n, 'למעלה').replace('aria-pressed="false"', 'aria-label="הזז את ' + n + ' הטלות למעלה"')
        + chip('dn' + n, 'למטה').replace('aria-pressed="false"', 'aria-label="הזז את ' + n + ' הטלות למטה"') + '</div>';
    });
    var box = ctx.extra(html + '</div>');
    ctx.register('orderControls', box);
    function paint(acted) {
      ord.forEach(function (n, slot) { ctx.el('cd' + n).setAttribute('transform', 'translate(36 ' + (22 + slot * 72) + ')'); });
      var sorted = ord.join() === '5,20,200';
      if (!acted) { ctx.note('סדר את שלושת המדגמים מהפחות אמין, למעלה, לאמין ביותר, למטה. אפשר לגרור, ללחוץ על הכפתורים או להשתמש בחצים.'); return; }
      if (sorted) {
        ctx.note('נכון: ' + m('52%') + ' קרוב לחצי, בעוד ' + m('60%') + ' ו־' + m('65%') + ' רחוקים. מספר הניסויים קובע את האמינות.', 'good');
        if (!once) { once = true; ctx.sfx('correct'); ctx.solved(); }
      } else ctx.note('לא האחוז הגבוה קובע אלא מספר הניסויים. הרבה ניסויים נותנים הערכה אמינה יותר.');
    }
    function move(n, to) {
      var at = ord.indexOf(n), dest = clamp(to, 0, 2);
      if (at === dest) return;
      ord.splice(at, 1); ord.splice(dest, 0, n); ctx.sfx('tick'); paint(true);
    }
    [5, 20, 200].forEach(function (n) {
      box.querySelector('#up' + n).addEventListener('click', function () { move(n, ord.indexOf(n) - 1); });
      box.querySelector('#dn' + n).addEventListener('click', function () { move(n, ord.indexOf(n) + 1); });
      var g = ctx.el('cd' + n);
      g.addEventListener('keydown', function (event) {
        var d = { ArrowUp: -1, ArrowDown: 1 }[event.key];
        if (d) { event.preventDefault(); move(n, ord.indexOf(n) + d); }
      });
      ctx.drag(g, { move: function (x, y) { move(n, Math.round((y - 50) / 72)); } });
    });
    paint(false);
  }

  var steps = [
    {
      mode: 'intro', tA: 'ניסויים ויציבות', sub: 'סופרים כמה פעמים משהו קרה, מחלקים בכל הניסויים, ובודקים מה קורה כשמוסיפים עוד ועוד הטלות.',
      tip: 'שלום, אני אליהו. שכיחות יחסית היא כמה פעמים זה קרה חלקי כמה פעמים ניסינו. בכל שלב אפשר לגרור, ללחוץ על כפתורי המסך או להשתמש במקלדת.',
      emoji: '🎲', eq: m('9 ÷ 60 = 3 ÷ 20 = 15%'),
      note: 'קובייה הוטלה ' + m('60') + ' פעמים ויצא 6 תשע פעמים: שכיחות יחסית של ' + m('15%') + '.',
      cue: 'מוכן לנסות?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מה קרה בניסוי?', sub: 'הצב כל סמן על השכיחות היחסית באחוזים. גרור, לחץ ' + m('+5%') + ' או ' + m('−5%') + ', או השתמש בחיצים; Tab עובר בין השורות.',
      tip: 'שכיחות יחסית היא מספר הפעמים חלקי מספר כל הניסויים.',
      aspect: [WIDTH, 262], alt: 'שלוש שורות ניסוי, כל אחת עם ציר מאפס עד מאה אחוז וסמן להזזה',
      cue: 'הצב שלושה סמנים על האחוז הנכון', cueDone: 'שלושת האחוזים נכונים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'percentControls', text: 'חלק את מספר הפעמים במספר הניסויים, ואז עבור לאחוז.' }, setup: percentScene
    },
    {
      mode: 'quiz', tA: 'שכיחות יחסית של 6', sub: 'קובייה הוטלה ' + m('60') + ' פעמים, והמספר ' + m('6') + ' התקבל ' + m('9') + ' פעמים. מהי השכיחות היחסית של ' + m('6') + ', כשבר מצומצם וכאחוז?',
      tip: 'המכנה הוא כל ההטלות.', btn: 'המשך ←', win: 'נכון. תשע מתוך שישים הן חמש עשרה אחוז.', wrongSay: 'בדוק מה המכנה ומה המונה.',
      opts: [
        { t: 'שלוש חלקי עשרים, כלומר ' + m('15%'), c: true, f: '9 מתוך 60 הם ' + m('9 ÷ 60 = 3 ÷ 20 = 15%') + '.' },
        { t: 'תשע חלקי חמישים ואחד, כלומר כ־' + m('17.6%'), f: 'המכנה הוא כל ' + m('60') + ' ההטלות, לא רק ההטלות שבהן לא יצא 6. ' + m('9 ÷ 51') + ' הוא יחס בין הצלחות לכישלונות.' },
        { t: 'אחד חלקי שש, כלומר כ־' + m('16.7%'), f: 'זו ההסתברות התאורטית לקובייה הוגנת, לא מה שקרה בניסוי הזה.' },
        { t: 'שני שלישים, כלומר כ־' + m('66.7%'), f: 'חילקת את ' + m('6') + ' ב־' + m('9') + '. מספר הפעמים הוא המונה והמכנה הוא מספר ההטלות.' }
      ], hints: ['שכיחות יחסית היא חלק מכל הניסויים.', 'המונה הוא ' + m('9') + ' והמכנה ' + m('60') + '.', 'צמצם את ' + m('9 ÷ 60') + ' בשלוש.']
    },
    {
      mode: 'scene', tA: 'מוסיפים סדרה', sub: 'מטבע הוטל בחמש סדרות. אחרי כל סדרה הצב את הסמן על השיעור המצטבר: כפתורי ' + m('+5%') + ' ו־' + m('−5%') + ', חיצים או גרירה, ואישור או Enter.',
      tip: 'מצטבר פירושו כל ההטלות מההתחלה, לא רק הסדרה האחרונה.',
      aspect: [WIDTH, 236], alt: 'חמש שורות, שורה לכל סדרה, וציר אחוזים אחד עם נקודה לכל שיעור מצטבר שנקבע',
      cue: 'מצא את חמשת השיעורים המצטברים', cueDone: 'חמש סדרות נכונות. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'seriesControls', text: 'חבר את כל העץ עד כה וחלק בכל ההטלות עד כה.' }, setup: seriesScene
    },
    {
      mode: 'quiz', tA: 'שיעור מצטבר', sub: 'מטבע הוטל בשתי סדרות. בראשונה ' + m('40') + ' הטלות ו־' + m('22') + ' עץ. בשנייה ' + m('60') + ' הטלות ו־' + m('28') + ' עץ. מהו שיעור העץ המצטבר?',
      tip: 'חבר הצלחות, חבר ניסויים, וחלק.', btn: 'המשך ←', win: 'נכון. חמישים מתוך מאה.', wrongSay: 'חשב מכל ההטלות מההתחלה.',
      opts: [
        { t: '50%', c: true, f: m('22 + 28 = 50') + ' עץ מתוך ' + m('40 + 60 = 100') + ' הטלות: ' + m('50 ÷ 100 = 50%') + '.' },
        { t: 'כ־' + m('46.7%'), f: 'חישבת רק את הסדרה השנייה, ' + m('28 ÷ 60') + '. מצטבר כולל את כל ההטלות מההתחלה.' },
        { t: 'כ־' + m('50.8%'), f: 'מיצעת את ' + m('55%') + ' ואת כ־' + m('46.7%') + '. הסדרות אינן באותו גודל, ולכן מחברים הצלחות והטלות ולא אחוזים.' },
        { t: '55%', f: 'חישבת רק את הסדרה הראשונה, ' + m('22 ÷ 40') + '.' }
      ], hints: ['כמה עץ בסך הכול?', 'כמה הטלות בסך הכול?', 'חלק ' + m('50') + ' ב־' + m('100') + '.']
    },
    {
      mode: 'scene', tA: 'כמה ניסויים צריך?', sub: 'עבור בין חמש העצירות בגרירה, בכפתורים פחות ויותר ניסויים או בחיצים, ואז בחר הערכה להסתברות לקבל 6.',
      tip: 'ככל שיש יותר ניסויים, השכיחות היחסית משתנה פחות.',
      aspect: [WIDTH, 240], alt: 'גרף של חמש עצירות: עשר, חמישים, מאה, חמש מאות ואלף הטלות, והשכיחות היחסית של 6 בכל עצירה',
      cue: 'בקר בכל חמש העצירות ובחר הערכה', cueDone: 'בחרת הערכה טובה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'stableControls', text: 'שים לב איך הערך כמעט לא זז בסוף.' }, setup: stableScene
    },
    {
      mode: 'quiz', tA: 'עשר או אלף', sub: 'אחרי ' + m('10') + ' הטלות קובייה יצאו ' + m('4') + ' שישיות, ' + m('40%') + '. אחרי ' + m('1000') + ' הטלות יצאו ' + m('168') + ' שישיות, ' + m('16.8%') + '. מה נכון?',
      tip: 'חשוב על מספר הניסויים.', btn: 'המשך ←', win: 'נכון. ניסוי גדול מתייצב.', wrongSay: 'חשוב מה משתנה כשמוסיפים ניסויים.',
      opts: [
        { t: 'ההערכה אחרי אלף הטלות אמינה יותר, כי הניסוי גדול בהרבה', c: true, f: 'ככל שהניסויים רבים יותר השכיחות המצטברת מתייצבת, ו־' + m('16.8%') + ' קרוב לערך היציב.' },
        { t: 'הקובייה השתנתה בדרך ונעשתה פחות נוטה לשש', f: 'הקובייה לא השתנתה. מה שהשתנה הוא מספר הניסויים, והשיעור התייצב.' },
        { t: 'ארבעים אחוז נכון יותר, כי הוא התקבל ראשון', f: 'הסדר לא קובע. ניסוי קצר נותן הערכה גסה.' },
        { t: 'בהטלה 1001 בטוח לא יצא 6, כי כבר יצאו מספיק', f: 'לקובייה אין זיכרון. כל הטלה היא ניסוי חדש.' }
      ], hints: ['איזה ניסוי גדול יותר?', 'ניסוי קצר נותן הערכה גסה.', 'השיעור מתייצב כשהניסויים רבים.']
    },
    {
      mode: 'scene', tA: 'איזה מדגם אמין יותר?', sub: 'סדר שלושה מדגמים של אותו מטבע מהפחות אמין, למעלה, לאמין ביותר, למטה. גרור, לחץ למעלה או למטה, או השתמש בחצים על הכרטיס.',
      tip: 'לא האחוז הגבוה קובע אלא מספר הניסויים.',
      aspect: [WIDTH, 252], alt: 'שלושה כרטיסי מדגם של חמש, עשרים ומאתיים הטלות, שאותם מסדרים מלמעלה למטה לפי אמינות',
      cue: 'סדר לפי מספר הניסויים', cueDone: 'הסדר נכון. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'orderControls', text: 'המדגם הקטן ביותר למעלה, הגדול ביותר למטה.' }, setup: orderScene
    },
    {
      mode: 'quiz', tA: 'כדורים בקופסה', sub: 'בקופסה כדורים אדומים וכחולים. הוציאו כדור, רשמו צבע והחזירו, ' + m('200') + ' פעמים. אדום יצא ' + m('78') + ' פעמים. מהי הערכה סבירה להסתברות לאדום?',
      tip: 'חלק בכל הניסויים.', btn: 'המשך ←', win: 'נכון. שבעים ושמונה מתוך מאתיים.', wrongSay: 'חשב שכיחות יחסית, לא מספר פעמים.',
      opts: [
        { t: 'כ־' + m('39%'), c: true, f: m('78 ÷ 200 = 0.39') + '. זו הערכה לפי ניסוי גדול.' },
        { t: '78%', f: m('78') + ' הוא מספר הפעמים, לא השכיחות היחסית. צריך לחלק ב־' + m('200') + '.' },
        { t: '50%', f: 'שני צבעים אינם אומרים סיכוי שווה. הנתונים מראים הרבה פחות מחצי.' },
        { t: 'כ־' + m('61%'), f: m('122 ÷ 200 = 61%') + ' הוא השכיחות היחסית של כחול, לא של אדום.' }
      ], hints: ['מה מספר הניסויים?', 'המונה הוא מספר הפעמים שיצא אדום.', 'חלק ' + m('78') + ' ב־' + m('200') + '.']
    },
    {
      mode: 'quiz', tA: 'חמש הטלות בלבד', sub: 'מטבע הוטל ' + m('5') + ' פעמים, ובכל ההטלות יצא עץ. מה אפשר להסיק?',
      tip: 'חמש הטלות הן מעט מאוד.', btn: 'לסיכום ←', win: 'נכון. ניסוי קצר אינו הוכחה.', wrongSay: 'חשוב על גודל הניסוי.',
      opts: [
        { t: 'אי אפשר להסיק שהמטבע אינו הוגן, כי חמש הטלות הן מעט מאוד', c: true, f: 'ניסוי קצר נותן הערכה בלבד. כדאי להמשיך ולהטיל.' },
        { t: 'המטבע בהכרח מזויף', f: 'רצף כזה אפשרי גם במטבע הוגן, ולכן אין הוכחה.' },
        { t: 'בהטלה הבאה בטוח יצא פלי, לאיזון', f: 'למטבע אין זיכרון, וההטלה הבאה אינה מושפעת.' },
        { t: 'השכיחות היחסית של עץ היא ' + m('5%'), f: m('5 ÷ 5 = 100%') + '. עץ יצא בכל הטלות הניסוי.' }
      ], hints: ['כמה הטלות היו?', 'האם רצף כזה אפשרי במטבע הוגן?', 'למטבע אין זיכרון.']
    },
    {
      mode: 'finish', tA: 'סיימת: ניסויים ויציבות', sub: 'שכיחות יחסית, שיעור מצטבר, יציבות ומדגם גדול.',
      tip: 'כל הכבוד. לפני שמסיקים מסקנה, בדוק כמה ניסויים היו.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'שיעור הצלחה מצטבר מחושב מכל הניסויים מההתחלה. ככל שמספר הניסויים גדל הוא מתייצב, ומשמש הערכה להסתברות, בלי חובה להשתוות אליה בדיוק.',
      formula: 'שכיחות יחסית היא מספר הפעמים שהתוצאה התקבלה חלקי מספר כל הניסויים. ' + m('9 ÷ 60 = 3 ÷ 20 = 15%')
    }
  ];
  var BONUS = [[20, 13], [50, 18], [40, 14], [25, 10], [60, 9], [200, 78]];
  window.NoamGame.boot({
    slug: 'nisuyim-veyatzivut', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חישוב שכיחות יחסית', math: '9 ÷ 60 = 15%' },
      { step: 4, name: 'שיעור מצטבר', math: '50 ÷ 100 = 50%' },
      { step: 6, name: 'יציבות במספר גדול של ניסויים', math: '168 ÷ 1000 = 16.8%' },
      { step: 8, name: 'הערכה מניסוי גדול', math: '78 ÷ 200 = 39%' },
      { step: 9, name: 'ניסוי קצר אינו הוכחה', math: '5 ÷ 5 = 100%' }
    ],
    bonus: {
      label: 'מכונת הניסויים', closeLabel: 'סגור את המכונה', hint: 'קבע את השכיחות היחסית באחוזים.',
      setup: function (box, ctx) {
        var row = BONUS[0], v = 0;
        box.innerHTML = '<div class="bTitle">מכונת הניסויים</div><div class="bSub" data-q></div>'
          + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr"><button type="button" data-dn aria-label="הקטן אחוז">−</button>'
          + '<bdi class="var math" dir="ltr" data-v tabindex="0" role="spinbutton" aria-label="אחוז" style="min-width:56px;display:inline-block">0%</bdi>'
          + '<button type="button" data-up aria-label="הגדל אחוז">+</button></div></div>'
          + '<div class="bOk" data-note hidden role="status"></div>'
          + '<button type="button" class="bDice" data-check style="min-height:44px;min-width:44px">בדוק</button> <button type="button" class="bDice" data-roll style="min-height:44px;min-width:44px">תרגיל חדש ↻</button>';
        function paint() { var n = box.querySelector('[data-v]'); n.textContent = v + '%'; n.setAttribute('aria-valuenow', String(v)); }
        function go(d) { v = clamp(v + d, 0, 100); box.querySelector('[data-note]').hidden = true; paint(); }
        function roll() {
          row = BONUS[Math.floor(Math.random() * BONUS.length)]; v = 0;
          box.querySelector('[data-q]').innerHTML = 'בניסוי של ' + bdi(String(row[0])) + ' הטלות התקבלה התוצאה ' + bdi(String(row[1])) + ' פעמים. מהי השכיחות היחסית באחוזים?';
          box.querySelector('[data-note]').hidden = true; paint();
        }
        box.querySelector('[data-up]').addEventListener('click', function () { go(1); });
        box.querySelector('[data-dn]').addEventListener('click', function () { go(-1); });
        box.querySelector('[data-v]').addEventListener('keydown', function (event) {
          var d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[event.key];
          if (d) { event.preventDefault(); go(d); }
        });
        box.querySelector('[data-check]').addEventListener('click', function () {
          var n = box.querySelector('[data-note]'), p = row[1] * 100 / row[0];
          n.hidden = false;
          if (v === p) { ctx.sfx('correct'); n.style.color = PAL.good; n.innerHTML = 'נכון! ' + bdi(row[1] + ' ÷ ' + row[0] + ' = ' + p + '%'); }
          else { ctx.sfx('error'); n.style.color = '#b91c1c'; n.innerHTML = 'חלק את ' + bdi(String(row[1])) + ' ב־' + bdi(String(row[0])) + ' והכפל ב־' + bdi('100') + '.'; }
        });
        box.querySelector('[data-roll]').addEventListener('click', function () { ctx.sfx('click'); roll(); });
        roll();
      }
    }
  });
}());
