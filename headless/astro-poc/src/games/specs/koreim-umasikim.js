/* koreim-umasikim: grade 7, topic 24, reading data and drawing careful conclusions. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var INK = PAL.ink, MAIN = PAL.main, GOOD = PAL.good;
  var BAD = '#b91c1c', MUTED = '#475569', GRID = '#cbd5e1';
  var MINUS = '\u2212';
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function sum(a) { return a.reduce(function (s, v) { return s + v; }, 0); }
  function setAttrs(el, o) { if (el) Object.keys(o).forEach(function (k) { el.setAttribute(k, o[k]); }); }
  function T(x, y, size, fill, anchor, text, id) {
    var he = /[\u0590-\u05FF]/.test(String(text));
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" direction="' + (he ? 'rtl' : 'ltr')
      + '" font-family="' + (he ? 'Heebo' : 'Secular One') + ', sans-serif" font-size="' + size + '" font-weight="700" fill="' + fill
      + '" text-anchor="' + (anchor || 'middle') + '">' + text + '</text>';
  }
  function handleG(id, label, min, max, val, text, orient) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + min + '" aria-valuemax="' + max
      + '" aria-valuenow="' + val + '" aria-valuetext="' + text + '" aria-orientation="' + (orient || 'vertical') + '" style="cursor:grab">'
      + '<circle r="32" fill="transparent"/><circle r="11" fill="#fff" stroke="' + MAIN + '" stroke-width="4.5"/></g>';
  }
  function bindKeys(el, get, set, lo, hi, step, big) {
    el.addEventListener('keydown', function (e) {
      var d = 0;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') d = step;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') d = -step;
      else if (e.key === 'PageUp') d = big;
      else if (e.key === 'PageDown') d = -big;
      else if (e.key === 'Home') { e.preventDefault(); set(lo); return; }
      else if (e.key === 'End') { e.preventDefault(); set(hi); return; }
      if (!d) return;
      e.preventDefault();
      set(get() + d);
    });
  }
  function stepperHtml(items, btns) {
    return '<div class="stepper" dir="ltr" style="align-self:stretch;gap:8px">' + items.map(function (it) {
      function btn(x) {
        return '<button type="button" data-k="' + it.k + '" data-delta="' + x.d + '" aria-label="' + x.a + ' ' + it.aria + '">' + x.t + '</button>';
      }
      return '<div class="unit" dir="ltr" style="gap:4px;padding:5px 4px"><span dir="rtl" style="font-family:Heebo,sans-serif;font-weight:800;font-size:13px;color:'
        + INK + ';min-width:54px;text-align:center">' + it.name + '</span>'
        + btns.filter(function (x) { return x.d < 0; }).map(btn).join('')
        + '<bdi class="var math" dir="ltr" data-val="' + it.k + '" style="min-width:44px"></bdi>'
        + btns.filter(function (x) { return x.d > 0; }).map(btn).join('') + '</div>';
    }).join('') + '</div>';
  }
  function bindSteppers(box, set) {
    box.querySelectorAll('[data-delta]').forEach(function (bt) {
      bt.addEventListener('click', function () { set(bt.getAttribute('data-k'), Number(bt.getAttribute('data-delta'))); });
    });
  }
  function nearest(arr, v) {
    var b = 0;
    arr.forEach(function (c, i) { if (Math.abs(v - c) < Math.abs(v - arr[b])) b = i; });
    return b;
  }
  var BTN = 'min-height:44px;min-width:44px;font-family:Heebo,sans-serif;font-weight:800;padding:4px 12px';

  /* ---------- scene 1: a picture diagram with a legend ---------- */
  var ROWS = ['שורה א׳', 'שורה ב׳', 'שורה ג׳'], T1 = [7, 4, 9], RY = [76, 122, 168], X0 = 84;
  function sym(x, y, half) {
    var w = half ? 15 : 30;
    return '<rect x="' + x + '" y="' + (y - 16) + '" width="' + w + '" height="32" rx="4" fill="' + MAIN + '" fill-opacity=".25" stroke="' + MAIN + '" stroke-width="2.5"/>'
      + (half ? '' : '<line x1="' + (x + 15) + '" y1="' + (y - 16) + '" x2="' + (x + 15) + '" y2="' + (y + 16) + '" stroke="' + MAIN + '" stroke-width="2"/>');
  }
  function pictScene(ctx) {
    var h = [2, 2, 2], done = false;
    var s = T(190, 24, 14, INK, 'middle', 'מקרא: ציור ספר אחד שווה 10 ספרים') + sym(322, 20, false) + '<g id="sy"></g>';
    ROWS.forEach(function (r, i) {
      s += T(6, RY[i] + 5, 13, INK, 'start', r) + T(396, RY[i] + 6, 18, INK, 'end', '', 'v' + i)
        + handleG('h' + i, 'כמות הציורים ב' + r + ', בחצאי ציור. חצים משנים אותה', 0, 12, 2, 'ציור שלם אחד');
    });
    ctx.draw(s);
    var box = ctx.extra('<div style="font-weight:800;font-size:13px;text-align:center;margin-bottom:4px">קבע לכל שורה כמה ספרים היא מייצגת</div>'
      + stepperHtml(ROWS.map(function (r, i) { return { k: i, name: r, aria: 'כמות הספרים ב' + r }; }), [
        { d: -2, t: MINUS + '10', a: 'הקטן ב־10' }, { d: -1, t: MINUS + '5', a: 'הקטן ב־5' },
        { d: 1, t: '+5', a: 'הגדל ב־5' }, { d: 2, t: '+10', a: 'הגדל ב־10' }]));
    ctx.register('controls', box);
    function render() {
      ctx.el('sy').innerHTML = h.map(function (hv, i) {
        var o = '';
        for (var k = 0; k < Math.floor(hv / 2); k++) o += sym(X0 + 32 * k, RY[i], false);
        return o + (hv % 2 ? sym(X0 + 32 * Math.floor(hv / 2), RY[i], true) : '');
      }).join('');
      h.forEach(function (hv, i) {
        setAttrs(ctx.el('h' + i), { transform: 'translate(' + (X0 + 16 * hv + 4) + ' ' + RY[i] + ')', 'aria-valuenow': hv, 'aria-valuetext': hv * 5 + ' ספרים, ' + (hv / 2) + ' ציורים' });
        ctx.el('v' + i).textContent = hv * 5;
        box.querySelector('[data-val="' + i + '"]').textContent = hv * 5;
      });
      ctx.caption('כמויות הספרים: ' + m(h.map(function (v) { return v * 5; }).join(', ')));
    }
    function defNote() {
      ctx.note(done ? 'שינית אחרי שהצלחת. לחץ שוב "בדוק".'
        : 'כל ציור שווה ' + m('10') + ' ספרים, וחצי ציור שווה ' + m('5') + '. הוסף חצאי ציורים עד שהשורות מתאימות: שורה א׳ ' + m('3.5') + ' ציורים, שורה ב׳ ' + m('2') + ', שורה ג׳ ' + m('4.5') + '. אפשר לגרור את הידית, ללחוץ על הכפתורים או להשתמש בחיצים.');
    }
    function setH(i, v) {
      i = Number(i);
      var nv = clamp(v, 0, 12);
      if (nv !== h[i]) { h[i] = nv; ctx.sfx('tick'); }
      render(); defNote();
    }
    bindSteppers(box, function (k, d) { setH(k, h[Number(k)] + d); });
    ROWS.forEach(function (r, i) { bindKeys(ctx.el('h' + i), function () { return h[i]; }, function (v) { setH(i, v); }, 0, 12, 1, 2); });
    var which = -1;
    ctx.drag(ctx.svg, {
      start: function (x, y) { which = y > 50 ? nearest(RY, y) : -1; },
      move: function (x) { if (which >= 0) setH(which, Math.round((x - X0 - 4) / 16)); }
    });
    ctx.button('בדוק', function () {
      var bad = [];
      ROWS.forEach(function (r, i) {
        if (h[i] !== T1[i]) bad.push(r + ': הציור מראה ' + m(String(h[i] / 2)) + ' ציורים, כלומר ' + m((h[i] / 2) + ' × 10 = ' + h[i] * 5) + ' ספרים. לא תואם.');
      });
      if (bad.length) { ctx.sfx('error'); ctx.note(bad.join(' ') + ' מספר הציורים כפול ' + m('10') + ', וחצי ציור שווה ' + m('5') + '.'); return; }
      ctx.sfx('correct');
      ctx.note(m('3.5 × 10 = 35') + ', ' + m('2 × 10 = 20') + ', ' + m('4.5 × 10 = 45') + '. ההפרש בין שורה א׳ לשורה ב׳ הוא ' + m('35 ' + MINUS + ' 20 = 15') + ' ספרים.', 'good');
      if (!done) { done = true; ctx.burst(16); ctx.solved(); }
    }, { id: 'chk', target: 'check' });
    render(); defNote();
  }

  /* ---------- scene 2: a line diagram from a table ---------- */
  var MON = ['ינואר', 'פברואר', 'מרץ', 'אפריל'], T2 = [20, 35, 30, 50], PX = [80, 160, 240, 320], B2 = 212;
  function lineScene(ctx) {
    var v = [0, 0, 0, 0], sel = -1, done = false, pairBtn = [];
    var s = T(201, 20, 14, INK, 'middle', 'מבקרים בספרייה בכל חודש');
    for (var j = 0; j <= 6; j++) {
      s += '<line x1="56" x2="372" y1="' + (B2 - 30 * j) + '" y2="' + (B2 - 30 * j) + '" stroke="' + GRID + '" stroke-width="1"/>' + T(48, B2 - 30 * j + 4, 11, MUTED, 'end', j * 10);
    }
    s += '<polyline id="pl" fill="none" stroke="' + MAIN + '" stroke-width="3"/>';
    MON.forEach(function (n, i) {
      s += T(PX[i], 232, 12, INK, 'middle', n) + T(PX[i], 0, 14, INK, 'middle', '', 'tv' + i)
        + handleG('h' + i, 'גובה הנקודה של חודש ' + n + ', מספר מבקרים. חצים משנים אותו', 0, 60, 0, '0 מבקרים');
    });
    ctx.draw(s);
    var box = ctx.extra('<div style="font-weight:800;font-size:13px;text-align:center;margin-bottom:4px">טבלה: ' + MON.map(function (n, i) { return n + ' ' + T2[i]; }).join(', ') + '</div>'
      + stepperHtml(MON.map(function (n, i) { return { k: i, name: n, aria: 'מבקרים בחודש ' + n }; }), [
        { d: -5, t: MINUS + '5', a: 'הקטן ב־5' }, { d: -1, t: MINUS + '1', a: 'הקטן ב־1' },
        { d: 1, t: '+1', a: 'הגדל ב־1' }, { d: 5, t: '+5', a: 'הגדל ב־5' }]));
    ctx.register('controls', box);
    function render() {
      ctx.el('pl').setAttribute('points', v.map(function (x, i) { return PX[i] + ',' + (B2 - 3 * x); }).join(' '));
      v.forEach(function (x, i) {
        var y = B2 - 3 * x;
        setAttrs(ctx.el('h' + i), { transform: 'translate(' + PX[i] + ' ' + y + ')', 'aria-valuenow': x, 'aria-valuetext': x + ' מבקרים' });
        setAttrs(ctx.el('tv' + i), { y: Math.max(36, y - 16) });
        ctx.el('tv' + i).textContent = x;
        box.querySelector('[data-val="' + i + '"]').textContent = x;
      });
      pairBtn.forEach(function (b, i) {
        if (i === sel) b.removeAttribute('data-ghost'); else b.setAttribute('data-ghost', '');
        b.setAttribute('aria-pressed', String(i === sel));
      });
      ctx.caption('הערכים: ' + m(v.join(', ')));
    }
    function defNote() {
      ctx.note(done ? 'שינית אחרי שהצלחת. לחץ שוב "בדוק".'
        : 'כל נקודה היא מדידה אחת. הצב נקודה לכל חודש לפי הטבלה, ואחר כך בחר את זוג החודשים הסמוכים שבו העלייה הגדולה ביותר.');
    }
    function setV(i, x) {
      i = Number(i);
      var nv = clamp(x, 0, 60);
      if (nv !== v[i]) { v[i] = nv; ctx.sfx('tick'); }
      render(); defNote();
    }
    bindSteppers(box, function (k, d) { setV(k, v[Number(k)] + d); });
    MON.forEach(function (n, i) { bindKeys(ctx.el('h' + i), function () { return v[i]; }, function (x) { setV(i, x); }, 0, 60, 1, 5); });
    var which = -1;
    ctx.drag(ctx.svg, {
      start: function (x, y) { which = y > 30 && y < 218 ? nearest(PX, x) : -1; },
      move: function (x, y) { if (which >= 0) setV(which, Math.round((B2 - y) / 15) * 5); }
    });
    [['ינואר ופברואר', 0], ['פברואר ומרץ', 1], ['מרץ ואפריל', 2]].forEach(function (p) {
      pairBtn[p[1]] = ctx.button(p[0], function () { sel = p[1]; ctx.sfx('click'); render(); }, { id: 'pair' + p[1], target: 'pairs' });
    });
    ctx.button('בדוק', function () {
      var bad = MON.filter(function (n, i) { return v[i] !== T2[i]; });
      if (bad.length) { ctx.sfx('error'); ctx.note('הנקודות עדיין לא תואמות לטבלה. בדוק את: ' + bad.join(', ') + '.'); return; }
      if (sel < 0) { ctx.sfx('error'); ctx.note('הנקודות נכונות. עכשיו בחר זוג חודשים סמוכים שבו העלייה הגדולה ביותר.'); return; }
      if (sel === 0) { ctx.sfx('error'); ctx.note('בין ינואר לפברואר העלייה היא ' + m('35 ' + MINUS + ' 20 = 15') + ', אבל מרץ עד אפריל גדולה יותר.'); return; }
      if (sel === 1) { ctx.sfx('error'); ctx.note('בין פברואר למרץ הקו יורד: ' + m('35') + ' ל־' + m('30') + ', ירידה של ' + m('5') + ', ולא עלייה.'); return; }
      ctx.sfx('correct');
      ctx.note('בין מרץ לאפריל העלייה היא ' + m('50 ' + MINUS + ' 30 = 20') + ', הגדולה ביותר. שינוי בין שתי נקודות הוא ההפרש בין שני ערכים.', 'good');
      if (!done) { done = true; ctx.burst(16); ctx.solved(); }
    }, { id: 'chk', target: 'check' });
    render(); defNote();
  }

  /* ---------- scene 3: check a frequency table ---------- */
  var CATS = ['כדורגל', 'כדורסל', 'שחייה', 'ריקוד'], T3 = [9, 7, 4, 5];
  var NAMES = [
    { n: 'דנה', t: 'דנה בחרה כדורגל, אבל נספרה גם בשחייה', d: true },
    { n: 'רון', t: 'רון בחר כדורסל, אבל נספר גם בריקוד', d: true },
    { n: 'מיכל', t: 'מיכל בחרה ריקוד ונספרה פעם אחת', d: false },
    { n: 'יוסי', t: 'יוסי בחר שחייה ונספר פעם אחת', d: false }
  ];
  var NY = [44, 90, 136, 182];
  function tableScene(ctx) {
    var f = [9, 7, 5, 6], mk = [false, false, false, false], unit = false, done = false;
    var s = T(201, 22, 14, INK, 'middle', 'סקר של 25 תלמידים: מי נספר פעמיים?')
      + '<rect x="262" y="34" width="134" height="180" rx="12" fill="#fde8ec" stroke="' + BAD + '" stroke-width="2" stroke-dasharray="6 4"/>'
      + T(329, 130, 14, BAD, 'middle', 'ספירה כפולה');
    NAMES.forEach(function (c, i) {
      s += '<g id="c' + i + '" tabindex="0" role="button" aria-pressed="false" aria-label="' + c.t + '. Enter או רווח מסמנים כספירה כפולה" style="cursor:grab">'
        + '<rect id="r' + i + '" x="6" y="' + NY[i] + '" width="246" height="38" rx="8"/>' + T(246, NY[i] + 23, 12, INK, 'start', c.t) + '</g>';
    });
    ctx.draw(s);
    var box = ctx.extra('<div style="font-weight:800;font-size:13px;text-align:center;margin-bottom:4px">כותרת העמודה: <span data-h></span></div>'
      + stepperHtml(CATS.map(function (n, i) { return { k: i, name: n, aria: 'שכיחות ' + n }; }), [
        { d: -1, t: MINUS + '1', a: 'הקטן ב־1' }, { d: 1, t: '+1', a: 'הגדל ב־1' }])
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:8px">'
      + NAMES.map(function (c, i) { return '<button type="button" data-mk="' + i + '" aria-pressed="false" style="' + BTN + '">סמן כפולה: ' + c.n + '</button>'; }).join('') + '</div>');
    ctx.register('controls', box);
    function render() {
      var tot = sum(f);
      f.forEach(function (x, i) { box.querySelector('[data-val="' + i + '"]').textContent = x; });
      box.querySelector('[data-h]').textContent = unit ? 'ספורט מועדף, מספר תלמידים' : 'ספורט מועדף';
      NAMES.forEach(function (c, i) {
        setAttrs(ctx.el('r' + i), { fill: mk[i] ? '#fde8ec' : '#fff', stroke: mk[i] ? BAD : MAIN, 'stroke-width': 2.5 });
        ctx.el('c' + i).setAttribute('aria-pressed', String(mk[i]));
        var b = box.querySelector('[data-mk="' + i + '"]');
        b.setAttribute('aria-pressed', String(mk[i]));
        b.style.background = mk[i] ? '#fde8ec' : '';
      });
      ctx.caption('סכום השכיחויות: ' + m(f.join(' + ') + ' = ' + tot) + (tot === 25 ? ' ✓' : ' (צריך ' + 25 + ')'));
      ctx.el('sceneCap').style.color = tot === 25 ? GOOD : BAD;
    }
    function defNote() {
      ctx.note(done ? 'שינית אחרי שהצלחת. לחץ שוב "בדוק".'
        : 'בסקר ' + m('25') + ' תלמידים, אבל הסכום הוא ' + m('27') + '. סמן את שני הנספרים פעמיים (גרירה לאזור האדום, כפתור או Enter), תקן את השכיחויות והוסף יחידה.');
    }
    function setF(i, x) { i = Number(i); var nv = clamp(x, 0, 20); if (nv !== f[i]) { f[i] = nv; ctx.sfx('tick'); } render(); defNote(); }
    function setM(i, on) { if (mk[i] !== on) { mk[i] = on; ctx.sfx('click'); } render(); defNote(); }
    bindSteppers(box, function (k, d) { setF(k, f[Number(k)] + d); });
    box.querySelectorAll('[data-mk]').forEach(function (b) {
      b.addEventListener('click', function () { var i = Number(b.getAttribute('data-mk')); setM(i, !mk[i]); });
    });
    NAMES.forEach(function (c, i) {
      ctx.el('c' + i).addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setM(i, !mk[i]); }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setM(i, true); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setM(i, false); }
      });
    });
    var which = -1;
    ctx.drag(ctx.svg, {
      start: function (x, y) { which = y > 34 ? nearest(NY.map(function (v) { return v + 19; }), y) : -1; },
      move: function (x) { if (which >= 0) setM(which, x > 252); }
    });
    var ub = ctx.button('הוסף "מספר תלמידים" לכותרת', function () {
      unit = !unit; ctx.sfx('click'); ub.setAttribute('aria-pressed', String(unit));
      if (unit) ub.removeAttribute('data-ghost'); else ub.setAttribute('data-ghost', '');
      render();
    }, { id: 'unit', ghost: true, target: 'unit' });
    ub.setAttribute('aria-pressed', 'false');
    ctx.button('בדוק', function () {
      var tot = sum(f), bad = [];
      if (tot !== 25) bad.push('הסכום הוא ' + m(String(tot)) + ' ולא ' + m('25') + (tot > 25 ? ', ולכן יש ספירה כפולה.' : ', ולכן הושמטו תשובות.'));
      if (NAMES.some(function (c, i) { return mk[i] !== c.d; })) bad.push('סמן כפולה רק את מי שנספר בשתי קטגוריות.');
      if (tot === 25 && f.some(function (x, i) { return x !== T3[i]; })) bad.push('הסכום תקין, אבל התיקון חייב להתאים לרשימה: דנה שייכת לכדורגל בלבד ורון לכדורסל בלבד.');
      if (!unit) bad.push('בכותרת העמודה חסרה יחידה: מספר תלמידים.');
      if (bad.length) { ctx.sfx('error'); ctx.note(bad.join(' ')); return; }
      ctx.sfx('correct');
      ctx.note(m('9 + 7 + 4 + 5 = 25') + '. סכום השכיחויות שווה למספר הנשאלים, ולכותרת יש יחידה.', 'good');
      if (!done) { done = true; ctx.burst(16); ctx.solved(); }
    }, { id: 'chk', target: 'check' });
    render(); defNote();
  }

  /* ---------- scene 4: does the conclusion follow? ---------- */
  var CARDS = [
    { l: ['שתי חמישיות מהנשאלים', 'בכיתה בחרו כדורסל'], ok: 1, r: m('12') + ' מתוך ' + m('30') + ' הם ' + m('12 ÷ 30 = 2 ÷ 5') + ', והנתון נאמר על הכיתה שנשאלה.' },
    { l: ['רוב בית הספר', 'אוהב כדורסל'], ok: 2, r: 'נשאלה כיתה אחת בלבד, והמסקנה תקפה רק לכיתה הזאת.' },
    { l: ['פחות ממחצית', 'מהנשאלים בחרו כדורסל'], ok: 1, r: 'מחצית מ־' + m('30') + ' היא ' + m('15') + ', ו־' + m('12') + ' קטן מ־' + m('15') + '.' },
    { l: ['כדורסל הוא הספורט', 'הפופולרי ביותר'], ok: 2, r: 'אין נתון על הספורטים האחרים, ייתכן שספורט אחר קיבל יותר.' }
  ];
  var CY = [44, 96, 148, 200], CX = [109, 208, 10];
  function sortScene(ctx) {
    var z = [0, 0, 0, 0], done = false;
    var s = '<rect x="206" y="30" width="190" height="228" rx="12" fill="#e9f9ef" stroke="' + GOOD + '" stroke-width="1.5"/>'
      + '<rect x="6" y="30" width="190" height="228" rx="12" fill="#fde8ec" stroke="' + BAD + '" stroke-width="1.5"/>'
      + T(301, 22, 14, GOOD, 'middle', 'נובע מהנתונים') + T(101, 22, 14, BAD, 'middle', 'לא נובע');
    CARDS.forEach(function (c, i) {
      s += '<g id="c' + i + '" tabindex="0" role="button" aria-label="כרטיס ' + (i + 1) + ': ' + c.l.join(' ') + '. חץ ימינה נובע, חץ שמאלה לא נובע" style="cursor:grab">'
        + '<rect id="r' + i + '" y="' + CY[i] + '" width="186" height="44" rx="8" fill="#fff" stroke="' + MAIN + '" stroke-width="2.5"/>'
        + '<g id="t' + i + '">' + T(0, CY[i] + 19, 12, INK, 'middle', c.l[0]) + T(0, CY[i] + 35, 12, INK, 'middle', c.l[1]) + '</g></g>';
    });
    ctx.draw(s);
    var box = ctx.extra('<div style="display:flex;flex-direction:column;gap:6px;align-items:center">' + CARDS.map(function (c, i) {
      return '<div style="display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap"><span style="font-weight:800;font-size:13px;min-width:56px;text-align:center">כרטיס ' + (i + 1) + '</span>'
        + '<button type="button" data-z="' + i + ':1" aria-label="כרטיס ' + (i + 1) + ': נובע" style="' + BTN + '">נובע</button>'
        + '<button type="button" data-z="' + i + ':2" aria-label="כרטיס ' + (i + 1) + ': לא נובע" style="' + BTN + '">לא נובע</button></div>';
    }).join('') + '</div>');
    ctx.register('controls', box);
    function render() {
      z.forEach(function (st, i) {
        var x = CX[st];
        ctx.el('r' + i).setAttribute('x', x);
        ctx.el('t' + i).setAttribute('transform', 'translate(' + (x + 93) + ' 0)');
        box.querySelectorAll('[data-z^="' + i + ':"]').forEach(function (b) {
          var on = b.getAttribute('data-z') === i + ':' + st;
          b.setAttribute('aria-pressed', String(on));
          b.style.background = on ? '#e2ecff' : '';
        });
      });
      ctx.caption('ממוינים: ' + m(String(z.filter(Boolean).length)) + ' מתוך ' + m('4'));
    }
    function defNote() {
      ctx.note(done ? 'שינית אחרי שהצלחת. לחץ שוב "בדוק".'
        : 'בסקר בכיתה ז׳2, ' + m('12') + ' מתוך ' + m('30') + ' בחרו כדורסל. מיין כל כרטיס: האם המסקנה נובעת ישירות מהנתונים? גרור, לחץ על הכפתורים, או השתמש בחיצים ימינה ושמאלה.');
    }
    function setZ(i, st) { if (z[i] !== st) { z[i] = st; ctx.sfx('click'); } render(); defNote(); }
    box.querySelectorAll('[data-z]').forEach(function (b) {
      b.addEventListener('click', function () { var p = b.getAttribute('data-z').split(':'); setZ(Number(p[0]), Number(p[1])); });
    });
    CARDS.forEach(function (c, i) {
      ctx.el('c' + i).addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); setZ(i, 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); setZ(i, 2); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setZ(i, z[i] === 1 ? 2 : 1); }
      });
    });
    var which = -1;
    ctx.drag(ctx.svg, {
      start: function (x, y) { which = y > 30 ? nearest(CY.map(function (v) { return v + 22; }), y) : -1; },
      move: function (x) { if (which >= 0) { if (x < 150) setZ(which, 2); else if (x > 250) setZ(which, 1); } }
    });
    ctx.button('בדוק', function () {
      if (z.indexOf(0) >= 0) { ctx.sfx('error'); ctx.note('מיין את כל ארבעת הכרטיסים לפני הבדיקה.'); return; }
      var bad = [];
      CARDS.forEach(function (c, i) { if (z[i] !== c.ok) bad.push('כרטיס ' + (i + 1) + ': ' + c.r); });
      if (bad.length) { ctx.sfx('error'); ctx.note(bad.join(' ')); return; }
      ctx.sfx('correct');
      ctx.note('כרטיסים 1 ו־3 נובעים מהנתונים. כרטיסים 2 ו־4 לא: מסקנה תקפה רק לקבוצה שנשאלה, ורק על מה שנמדד.', 'good');
      if (!done) { done = true; ctx.burst(16); ctx.solved(); }
    }, { id: 'chk', target: 'check' });
    render(); defNote();
  }

  var steps = [
    {
      mode: 'intro',
      tA: 'קוראים ומסיקים',
      sub: 'מקרא, דיאגרמת קו, טבלת שכיחות ומסקנה זהירה. קודם קוראים, ואז מסיקים.',
      tip: 'שלום, אני אליהו. לפני שמסיקים משהו מנתונים, בודקים כותרת, מקרא, יחידות וכמה אנשים נשאלו.',
      emoji: '🔍',
      eq: m('4 × 10 = 40'),
      note: 'בדיאגרמת תמונות מכפילים את מספר הציורים בערך שבמקרא. בטבלת שכיחות הסכום שווה למספר הנשאלים. בכל תרגיל אפשר לגרור, ללחוץ על כפתורי הפלוס והמינוס, או להשתמש במקלדת: Tab עובר בין הפקדים, חיצים משנים ערך, ו־Enter או רווח מפעילים כפתור.',
      cue: 'לחץ כדי להתחיל',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'קוראים דיאגרמת תמונות',
      sub: 'במקרא ציור ספר אחד שווה ' + m('10') + ' ספרים. קבע לכל שורה כמה ספרים היא מייצגת: גרור את הידית, לחץ על כפתורי הפלוס והמינוס, או השתמש בחיצי המקלדת. לחץ "בדוק".',
      tip: 'שורה א׳ מראה שלושה ציורים וחצי. כמה ספרים זה?',
      cue: 'קבע את שלוש הכמויות ולחץ "בדוק"',
      cueDone: 'שלוש הכמויות נכונות. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 200],
      alt: 'דיאגרמת תמונות עם שלוש שורות ומקרא של ציור אחד לעשרה ספרים. אפשר לשנות את מספר הציורים בכל שורה',
      setup: pictScene
    },
    {
      mode: 'quiz',
      tA: 'חצי ציור במקרא',
      sub: 'במקרא כל ציור ספר מייצג ' + m('10') + ' ספרים. בשורת ספריית כיתה ד׳ מצוירים ' + m('3') + ' ציורים וחצי. כמה ספרים הושאלו?',
      tip: 'הכפל את הציורים השלמים במקרא, והוסף את הערך של חצי ציור.',
      btn: 'המשך ←',
      win: 'נכון. כופלים במקרא, וחצי ציור שווה חצי מהערך.',
      wrongSay: 'כמה שווה ציור אחד, וכמה שווה חצי ציור?',
      opts: [
        { t: m('35'), c: true, f: m('3 × 10 + 5 = 35') + '. חצי ציור שווה ' + m('5') + '.' },
        { t: m('3.5'), f: 'זה מספר הציורים. כל ציור שווה ' + m('10') + ' ספרים, ולכן כופלים: ' + m('3.5 × 10 = 35') + '.' },
        { t: m('30'), f: 'חצי הציור לא נספר. הוא שווה ' + m('5') + ' ספרים.' },
        { t: m('40'), f: 'חצי ציור נספר כציור שלם. חצי ציור שווה ' + m('5') + ' ולא ' + m('10') + '.' }
      ],
      hints: [
        'מה כתוב במקרא? כמה ספרים שווה ציור אחד?',
        'חשב את שלושת הציורים השלמים, ואז הוסף את הערך של חצי ציור.',
        'שלושה ציורים הם ' + m('3 × 10 = 30') + '. חצי ציור הוא חצי מ־' + m('10') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'דיאגרמת קו מטבלה',
      sub: 'הצב נקודה לכל חודש לפי הטבלה: גרור, לחץ על הכפתורים או השתמש בחיצי המקלדת. אחר כך בחר את זוג החודשים הסמוכים עם העלייה הגדולה ביותר ולחץ "בדוק".',
      tip: 'כל נקודה היא מדידה אחת. העלייה בין שתי נקודות היא ההפרש בין שני ערכים.',
      cue: 'הצב ארבע נקודות, בחר זוג חודשים ולחץ "בדוק"',
      cueDone: 'הנקודות והבחירה נכונות. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 240],
      alt: 'דיאגרמת קו של מבקרים בספרייה בארבעה חודשים, עם ציר אנכי בצעדים של עשר. אפשר לשנות את גובה כל נקודה',
      setup: lineScene
    },
    {
      mode: 'quiz',
      tA: 'העלייה הגדולה ביותר',
      sub: 'בדיאגרמת קו: מבקרים בספרייה. ינואר ' + m('20') + ', פברואר ' + m('35') + ', מרץ ' + m('30') + ', אפריל ' + m('50') + '. בין אילו חודשים סמוכים העלייה הגדולה ביותר?',
      tip: 'חשב את ההפרש בכל זוג חודשים סמוכים, ובדוק אם הקו עולה או יורד.',
      btn: 'המשך ←',
      win: 'נכון. משווים הפרשים בין נקודות סמוכות.',
      wrongSay: 'חשב הפרש לכל זוג חודשים סמוכים, ובדוק מה הכיוון.',
      opts: [
        { t: 'מרץ ואפריל', c: true, f: m('50 ' + MINUS + ' 30 = 20') + ', העלייה הגדולה ביותר.' },
        { t: 'ינואר ופברואר', f: 'העלייה ' + m('35 ' + MINUS + ' 20 = 15') + ' קטנה מ־' + m('20') + '.' },
        { t: 'פברואר ומרץ', f: 'כאן הקו יורד: ' + m('35') + ' ל־' + m('30') + ', ירידה של ' + m('5') + ', ולא עלייה.' },
        { t: 'ינואר ואפריל', f: 'אלה לא חודשים סמוכים. ההפרש ' + m('30') + ' הוא עלייה מצטברת.' }
      ],
      hints: [
        'שוואו רק חודשים סמוכים, בלי לדלג.',
        'חשב את ההפרש בכל זוג סמוך. אם הערך קטן יותר, הקו יורד.',
        'ההפרשים הם ' + m('15') + ', ' + m(MINUS + '5') + ' ו־' + m('20') + '.'
      ]
    },
    {
      mode: 'quiz',
      tA: 'חלק מהנשאלים',
      sub: 'נשאלו ' + m('40') + ' תלמידים, ו־' + m('16') + ' מהם בחרו שחייה. איזה חלק מהנשאלים בחר שחייה?',
      tip: 'חלק מהנשאלים הוא שכיחות חלקי כל הנשאלים. אחר כך מצמצמים.',
      btn: 'המשך ←',
      win: 'נכון. המכנה הוא כל הנשאלים, ואחר כך מצמצמים.',
      wrongSay: 'מהו המכנה הנכון: כל הנשאלים או חלק מהם?',
      opts: [
        { t: m('2⁄5'), c: true, f: m('16 ÷ 40 = 2 ÷ 5') + ' אחרי צמצום.' },
        { t: m('2⁄3'), f: 'חילקת ב־' + m('24') + ', מי שלא בחר שחייה. המכנה הוא כל הנשאלים, ' + m('40') + '.' },
        { t: m('5⁄2'), f: 'הפכת את השבר. החלק הוא מי שבחרו חלקי כל הנשאלים.' },
        { t: m('1⁄4'), f: 'חילקת במספר הקטגוריות, ' + m('4') + '. אבל ' + m('16') + ' מתוך ' + m('40') + ' אינו רבע.' }
      ],
      hints: [
        'מי נשאל בסך הכול, וכמה מהם בחרו שחייה?',
        'כתוב שבר: מי שבחרו שחייה למעלה, כל הנשאלים למטה.',
        'כתוב ' + m('16 ÷ 40') + ' וצמצם בגורם משותף.'
      ]
    },
    {
      mode: 'scene',
      tA: 'בודקים טבלת שכיחות',
      sub: 'בסקר ' + m('25') + ' תלמידים, אבל סכום הטבלה הוא ' + m('27') + '. מצא מי נספר פעמיים, תקן את השכיחויות והוסף יחידה לכותרת. אפשר לגרור, ללחוץ על כפתורים או להשתמש במקלדת.',
      tip: 'סכום השכיחויות חייב להיות שווה למספר הנשאלים. אם הוא גדול יותר, מישהו נספר פעמיים.',
      cue: 'סמן את הכפולים, תקן את הסכום והוסף יחידה',
      cueDone: 'הטבלה תקינה. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 226],
      alt: 'ארבעה כרטיסי שמות של תלמידים ואזור של ספירה כפולה. אפשר לסמן כרטיסים כפולים, לשנות שכיחויות ולהוסיף יחידה לכותרת',
      setup: tableScene
    },
    {
      mode: 'quiz',
      tA: 'מה הבעיה בטבלה?',
      sub: 'בסקר השתתפו ' + m('25') + ' תלמידים. הטבלה: כדורגל ' + m('9') + ', כדורסל ' + m('7') + ', שחייה ' + m('5') + ', ריקוד ' + m('6') + '. מה הבעיה בטבלה?',
      tip: 'חשב את סכום השכיחויות והשווה אותו למספר הנשאלים.',
      btn: 'המשך ←',
      win: 'נכון. סכום גדול ממספר הנשאלים מצביע על ספירה כפולה.',
      wrongSay: 'חבר את ארבע השכיחויות והשווה ל־25.',
      opts: [
        { t: 'הסכום 27 גדול מ־25, ייתכן ששני תלמידים נספרו פעמיים', c: true, f: m('9 + 7 + 5 + 6 = 27') + ', ויותר מ־' + m('25') + '.' },
        { t: 'הסכום 27 גדול מ־25, ולכן חסרו תשובות', f: 'הפוך: סכום גדול ממספר הנשאלים מראה ספירה כפולה, לא השמטה.' },
        { t: 'הסכום 27 תקין, כי לכל קטגוריה מותר מספר שונה', f: 'סכום השכיחויות חייב להיות שווה למספר הנשאלים, ' + m('25') + '.' },
        { t: 'הבעיה היחידה היא שחסרה יחידה בכותרת', f: 'היחידה חסרה, אבל גם הסכום ' + m('27') + ' שגוי.' }
      ],
      hints: [
        'כמה תלמידים נשאלו? כמה אמור להיות הסכום?',
        'חבר את ארבע השכיחויות.',
        'הסכום הוא ' + m('27') + ' ו־' + m('27') + ' גדול מ־' + m('25') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'האם המסקנה נובעת?',
      sub: 'בסקר בכיתה ז׳2, ' + m('12') + ' מתוך ' + m('30') + ' תלמידים בחרו כדורסל. מיין כל מסקנה: נובעת מהנתונים או לא. גרור כרטיס, לחץ על כפתור, או השתמש בחיצים ימינה ושמאלה.',
      tip: 'מסקנה נכונה נובעת ישירות מהנתונים ומתייחסת רק לקבוצה שנשאלה.',
      cue: 'מיין את ארבעת הכרטיסים ולחץ "בדוק"',
      cueDone: 'המיון נכון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 262],
      alt: 'ארבעה כרטיסי מסקנה ושני אזורים: נובע מהנתונים ולא נובע. אפשר למיין בגרירה, בכפתורים או בחיצים',
      setup: sortScene
    },
    {
      mode: 'quiz',
      tA: 'איזו מסקנה נובעת?',
      sub: 'בסקר בכיתה ז׳2: ' + m('12') + ' מתוך ' + m('30') + ' תלמידים בחרו כדורסל. איזו מסקנה נובעת מהנתונים?',
      tip: 'מסקנה נכונה נובעת מהנתונים ומתייחסת רק לקבוצה שנשאלה.',
      btn: 'לסיכום ←',
      win: 'נכון. המסקנה נובעת מהנתונים ורק על הקבוצה שנשאלה.',
      wrongSay: 'בדוק: האם הנתונים באמת אומרים את זה, ועל מי?',
      opts: [
        { t: 'שתי חמישיות מהנשאלים בכיתה בחרו כדורסל', c: true, f: m('12 ÷ 30 = 2 ÷ 5') + ', ונאמר על הכיתה.' },
        { t: 'רוב תלמידי בית הספר אוהבים כדורסל', f: 'נשאלה כיתה אחת בלבד, אי אפשר להסיק על כל בית הספר.' },
        { t: 'יותר ממחצית הנשאלים בחרו כדורסל', f: 'מחצית היא ' + m('15') + ', ו־' + m('12') + ' קטן מ־' + m('15') + '.' },
        { t: 'כדורסל הוא הספורט הכי אהוב בכיתה', f: 'לא נתון מה בחרו האחרים, ייתכן שספורט אחר קיבל יותר.' }
      ],
      hints: [
        'מי נשאל, ומה בדיוק נמדד?',
        'בדוק כל מסקנה: האם היא נובעת רק מ־' + m('12') + ' מתוך ' + m('30') + '?',
        'חלק מהנשאלים: ' + m('12 ÷ 30') + ' אחרי צמצום.'
      ]
    },
    {
      mode: 'finish',
      tA: 'סיימת: קוראים ומסיקים',
      sub: 'קראת מקרא ודיאגרמת קו, בדקת סכום שכיחויות, חישבת חלק מהנשאלים ומיינת מסקנות.',
      tip: 'כל הכבוד. קודם קוראים נכון, ורק אחר כך מסיקים, ורק על מי שנשאל.',
      cue: 'אפשר לתרגל או לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'מה לוקחים מכאן:',
      formula: 'קוראים מקרא ומכפילים, בודקים שהסכום שווה למספר הנשאלים, חלק מהנשאלים הוא שכיחות חלקי כל הנשאלים: ' + m('12 ÷ 30 = 2 ÷ 5') + ', ומסיקים רק על הקבוצה שנשאלה.'
    }
  ];
  window.NoamGame.boot({
    slug: 'koreim-umasikim',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'קריאת מקרא וחצי ציור', math: '3.5 × 10 = 35' },
      { step: 4, name: 'השוואה בדיאגרמת קו', math: '50 - 30 = 20' },
      { step: 5, name: 'חלק מהנשאלים', math: '16 ÷ 40 = 2 ÷ 5' },
      { step: 7, name: 'בדיקת סכום שכיחויות', math: '9 + 7 + 5 + 6 = 27' },
      { step: 9, name: 'מסקנה שנובעת מהנתונים', math: '12 ÷ 30 = 2 ÷ 5' }
    ]
  });
}());
