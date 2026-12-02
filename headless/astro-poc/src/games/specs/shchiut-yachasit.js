/* שכיחות יחסית — היכרות (כיתה ז׳, נושא 26). */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var INK = PAL.ink;
  var BAD = '#b91c1c', MUTED = '#475569', GRID = '#cbd5e1';
  var RED = '#dc2626', BLUE = '#2563eb', GREEN = '#15803d', GOLD = '#b45309', GREY = '#94a3b8';
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function r1(n) { return Math.round(n * 10) / 10; }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function fr(a, b) {
    return '<span dir="ltr" style="display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;line-height:1.2"><span style="padding:0 5px;border-bottom:2px solid currentColor">' + a + '</span><span>' + b + '</span></span>';
  }
  function dec(v) { return String(Math.round(v * 100) / 100); }
  function setAttrs(el, obj) {
    if (!el) return;
    Object.keys(obj).forEach(function (k) { el.setAttribute(k, obj[k]); });
  }
  function heT(x, y, size, fill, anchor, text) {
    return '<text x="' + x + '" y="' + y + '" font-family="Heebo, sans-serif" font-size="' + size
      + '" font-weight="700" fill="' + fill + '" text-anchor="' + (anchor || 'middle') + '">' + text + '</text>';
  }
  function numT(x, y, size, fill, anchor, text) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + size
      + '" font-weight="700" fill="' + fill + '" text-anchor="' + (anchor || 'middle') + '">' + text + '</text>';
  }
  function handleG(id, label, color, min, max, val, text) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + min + '" aria-valuemax="' + max
      + '" aria-valuenow="' + val + '" aria-valuetext="' + text + '" aria-orientation="horizontal" style="cursor:grab">'
      + '<circle r="32" fill="transparent"/><circle r="12" fill="#fff" stroke="' + color + '" stroke-width="4.5"/></g>';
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
  /** items: [{ k, name, color, deltas, aria }] */
  function stepperHtml(items) {
    return '<div class="stepper" dir="ltr" style="align-self:stretch;gap:8px">' + items.map(function (it) {
      function btn(d) {
        return '<button type="button" data-k="' + it.k + '" data-delta="' + d + '" aria-label="'
          + (d < 0 ? 'הקטן' : 'הגדל') + ' ' + it.aria + ' ב־' + Math.abs(d * (it.mul || 1)) + '" style="min-width:44px;min-height:44px">'
          + (d < 0 ? '\u2212' : '+') + Math.abs(d * (it.mul || 1)) + '</button>';
      }
      var neg = it.deltas.filter(function (d) { return d < 0; }).sort(function (x, y) { return x - y; });
      var pos = it.deltas.filter(function (d) { return d > 0; }).sort(function (x, y) { return x - y; });
      return '<div class="unit" dir="ltr" style="gap:5px;padding:6px 6px"><span dir="rtl" style="font-family:Heebo,sans-serif;font-weight:800;font-size:13px;color:'
        + it.color + ';min-width:50px;text-align:center">' + it.name + '</span>'
        + neg.map(btn).join('')
        + '<bdi class="var math" dir="ltr" data-val="' + it.k + '" style="min-width:52px" aria-live="polite"></bdi>'
        + pos.map(btn).join('') + '</div>';
    }).join('') + '</div>';
  }
  function bindSteppers(box, set) {
    box.querySelectorAll('[data-delta]').forEach(function (bt) {
      bt.addEventListener('click', function () {
        set(bt.getAttribute('data-k'), Number(bt.getAttribute('data-delta')));
      });
    });
  }
  function cell(label, key, color) {
    return '<div><b>' + label + '</b><span class="math" dir="ltr" data-v="' + key + '" style="color:' + color + '"></span></div>';
  }
  function strip(cells) {
    return '<div class="sceneStrip" style="grid-template-columns:repeat(' + cells.length + ',1fr);margin-top:8px">'
      + cells.join('') + '</div>';
  }
  function put(box, k, text) { box.querySelector('[data-v="' + k + '"]').innerHTML = text; }
  function pushBtn(label, extra) {
    return '<button type="button" ' + extra + ' aria-pressed="false" style="min-height:44px;min-width:44px;padding:8px 12px;margin:3px;border:2px solid ' + GRID
      + ';border-radius:12px;background:#fff;font:800 15px Heebo,sans-serif;color:' + INK + '">' + label + '</button>';
  }
  function mark(btn, on) {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.style.borderColor = on ? INK : GRID;
    btn.style.background = on ? '#e2e8f0' : '#fff';
  }

  /* ---------- scene 1: 25 shots, what part went in? ---------- */
  var T1X = 40, T1U = 12.8, T1Y = 262;
  function shotsScene(ctx) {
    var n = 12, pick = '', done = false;
    var s = heT(201, 14, 13, MUTED, 'middle', 'כדור אדום הוא קליעה, כדור אפור הוא פספוס');
    for (var i = 0; i < 25; i++) {
      s += '<circle id="b' + i + '" cx="' + (121 + (i % 5) * 40) + '" cy="' + (44 + Math.floor(i / 5) * 40) + '" r="17" stroke="#fff" stroke-width="2"/>';
    }
    s += '<line x1="' + T1X + '" y1="' + T1Y + '" x2="' + (T1X + 25 * T1U) + '" y2="' + T1Y + '" stroke="' + GRID + '" stroke-width="6" stroke-linecap="round"/>';
    [0, 5, 10, 15, 20, 25].forEach(function (t) { s += numT(T1X + t * T1U, T1Y + 30, 12, MUTED, 'middle', t); });
    s += handleG('h', 'מספר הקליעות מתוך 25. חצים משנים אותו', RED, 0, 25, n, n + ' מתוך 25');
    ctx.draw(s);
    var opts = [[5, 3], [3, 5], [15, 10], [2, 5]];
    var box = ctx.extra(strip([cell('נכנסו', 'n', RED), cell('שבר', 'f', INK), cell('מצומצם', 'r', INK), cell('עשרוני', 'd', INK), cell('אחוז', 'p', INK)])
      + '<div style="margin-top:8px">' + stepperHtml([{ k: 'n', name: 'קליעות', color: RED, deltas: [-5, -1, 1, 5], aria: 'מספר הקליעות' }]) + '</div>'
      + '<div style="margin-top:8px;text-align:center"><div style="font-weight:800;font-size:14px;color:' + INK + '">השבר המצומצם הוא...</div>'
      + '<div dir="ltr" data-opts>' + opts.map(function (o) { return pushBtn(fr(o[0], o[1]), 'data-o="' + o[0] + '"'); }).join('') + '</div></div>');
    ctx.register('controls', box);
    function render() {
      for (var i = 0; i < 25; i++) setAttrs(ctx.el('b' + i), { fill: i < n ? RED : '#e2e8f0' });
      ctx.el('h').setAttribute('transform', 'translate(' + r1(T1X + n * T1U) + ' ' + T1Y + ')');
      setAttrs(ctx.el('h'), { 'aria-valuenow': n, 'aria-valuetext': n + ' מתוך 25' });
      var g = gcd(n, 25) || 1;
      put(box, 'n', n); put(box, 'f', fr(n, 25)); put(box, 'r', n === 0 ? '0' : fr(n / g, 25 / g));
      put(box, 'd', dec(n / 25)); put(box, 'p', Math.round(n * 4) + '%');
      box.querySelector('[data-val="n"]').textContent = n;
      ctx.caption(m(n + ' \u00F7 25 = ' + dec(n / 25) + ' = ' + (n * 4) + '%'));
    }
    function setN(v) {
      var nv = clamp(v, 0, 25);
      if (nv !== n) { n = nv; ctx.sfx('tick'); }
      render();
      ctx.note('נכנסו ' + m(String(n)) + ' מתוך ' + m('25') + ': ' + m(n + ' \u00F7 25') + '.');
    }
    bindSteppers(box, function (k, d) { setN(n + d); });
    bindKeys(ctx.el('h'), function () { return n; }, setN, 0, 25, 1, 5);
    var on = false;
    ctx.drag(ctx.svg, {
      start: function (x, y) { on = y > 215; if (on) setN(Math.round((x - T1X) / T1U)); },
      move: function (x) { if (on) setN(Math.round((x - T1X) / T1U)); }
    });
    box.querySelectorAll('[data-o]').forEach(function (b) {
      b.addEventListener('click', function () {
        pick = b.getAttribute('data-o');
        box.querySelectorAll('[data-o]').forEach(function (o) { mark(o, o === b); });
        ctx.sfx('click');
      });
    });
    ctx.button('בדוק', function () {
      if (n !== 15) {
        ctx.sfx('error');
        ctx.note('קודם הצב ' + m('15') + ' כדורים אדומים: בסל נכנסו ' + m('15') + ' מתוך ' + m('25') + ' זריקות. כרגע יש ' + m(String(n)) + '.');
        return;
      }
      if (!pick) { ctx.sfx('error'); ctx.note('בחר את השבר המצומצם מבין ארבע האפשרויות.'); return; }
      if (pick === '3') {
        ctx.sfx('correct');
        ctx.note(m('15 \u00F7 25 = 3 \u00F7 5 = 0.6 = 60%') + '. מצמצמים ב־' + m('5') + ': ' + m('15 \u00F7 5 = 3') + ' ו־' + m('25 \u00F7 5 = 5') + '.', 'good');
        if (!done) { done = true; ctx.burst(16); ctx.solved(); }
        return;
      }
      ctx.sfx('error');
      if (pick === '5') ctx.note('השבר ההפוך גדול מ־' + m('1') + ', אבל חלק מהנתונים לא יכול להיות גדול מכולם. מספר הפעמים נמצא למעלה והסך הכול למטה.');
      else if (pick === '2') ctx.note('זה החלק של הפספוסים: ' + m('10 \u00F7 25 = 2 \u00F7 5') + '. השאלה היא על הקליעות, ' + m('15') + ' מתוך ' + m('25') + '.');
      else ctx.note('חילקת ב־' + m('10') + ', מספר הפספוסים. המכנה הוא מספר כל הזריקות, ' + m('25') + '.');
    }, { id: 'chk', target: 'check' });
    render();
    ctx.note('הצב ' + m('15') + ' כדורים אדומים ובחר את השבר המצומצם.');
  }

  /* ---------- scene 2: two classes ---------- */
  var B2X = 40, B2W = 320;
  function classesScene(ctx) {
    var v = 10, done = false;
    var s = heT(201, 34, 14, '#1d4ed8', 'middle', 'כיתה א׳: 30 תלמידים, 12 מנגנים')
      + '<rect x="' + B2X + '" y="48" width="' + B2W + '" height="38" rx="5" fill="#f1f5f9" stroke="' + GRID + '" stroke-width="1.5"/>'
      + '<rect x="' + B2X + '" y="48" width="' + (B2W * 12 / 30) + '" height="38" rx="5" fill="#2563eb" fill-opacity=".45" stroke="#2563eb" stroke-width="2.5"/>'
      + heT(201, 138, 14, '#b45309', 'middle', 'כיתה ב׳: 20 תלמידים, מספר המנגנים משתנה')
      + '<rect x="' + B2X + '" y="152" width="' + B2W + '" height="38" rx="5" fill="#f1f5f9" stroke="' + GRID + '" stroke-width="1.5"/>'
      + '<rect id="fb" x="' + B2X + '" y="152" height="38" rx="5" fill="#b45309" fill-opacity=".45" stroke="#b45309" stroke-width="2.5"/>'
      + '<line id="ref" x1="' + (B2X + B2W * 0.4) + '" y1="44" x2="' + (B2X + B2W * 0.4) + '" y2="196" stroke="' + INK + '" stroke-width="2" stroke-dasharray="5 4"/>'
      + numT(B2X, 214, 12, MUTED, 'middle', '0%') + numT(B2X + B2W, 214, 12, MUTED, 'middle', '100%')
      + heT(201, 240, 13, MUTED, 'middle', 'כל פס הוא כל הכיתה')
      + handleG('h', 'מספר המנגנים בכיתה ב׳ מתוך 20. חצים משנים אותו', '#b45309', 0, 20, v, v + ' מתוך 20');
    ctx.draw(s);
    var box = ctx.extra(strip([cell('א׳', 'a1', '#1d4ed8'), cell('שבר', 'a2', INK), cell('עשרוני', 'a3', INK), cell('אחוז', 'a4', INK)])
      + strip([cell('ב׳', 'b1', '#b45309'), cell('שבר', 'b2', INK), cell('עשרוני', 'b3', INK), cell('אחוז', 'b4', INK)])
      + '<div style="margin-top:8px;font-weight:800;font-size:14px;color:' + INK + ';text-align:center" data-cmp aria-live="polite"></div>'
      + '<div style="margin-top:8px">' + stepperHtml([{ k: 'v', name: 'מנגנים ב׳', color: '#b45309', deltas: [-1, 1], aria: 'מספר המנגנים בכיתה ב׳' }]) + '</div>');
    ctx.register('controls', box);
    put(box, 'a1', 12); put(box, 'a2', fr(12, 30)); put(box, 'a3', '0.4'); put(box, 'a4', '40%');
    function render() {
      setAttrs(ctx.el('fb'), { width: Math.max(0.1, B2W * v / 20) });
      ctx.el('h').setAttribute('transform', 'translate(' + r1(B2X + B2W * v / 20) + ' 171)');
      setAttrs(ctx.el('h'), { 'aria-valuenow': v, 'aria-valuetext': v + ' מתוך 20' });
      put(box, 'b1', v); put(box, 'b2', fr(v, 20)); put(box, 'b3', dec(v / 20)); put(box, 'b4', (v * 5) + '%');
      box.querySelector('[data-val="v"]').textContent = v;
      var more = v > 12 ? 'ב׳' : v < 12 ? 'א׳' : '';
      var part = v * 30 > 240 ? 'ב׳' : v * 30 < 240 ? 'א׳' : '';
      box.querySelector('[data-cmp]').innerHTML = 'יותר תלמידים מנגנים: ' + (more ? 'כיתה ' + more : 'שווה') + '. חלק גדול יותר: ' + (part ? 'כיתה ' + part : 'שווה') + '.';
      ctx.caption(m('12 \u00F7 30 = 0.4') + ' ' + m(v + ' \u00F7 20 = ' + dec(v / 20)));
    }
    function setV(x) {
      var nv = clamp(x, 0, 20);
      if (nv !== v) { v = nv; ctx.sfx('tick'); }
      render();
      ctx.note('כמה מנגנים בכיתה ב׳ נותנים חלק של ' + m('40%') + '?');
    }
    bindSteppers(box, function (k, d) { setV(v + d); });
    bindKeys(ctx.el('h'), function () { return v; }, setV, 0, 20, 1, 5);
    var on = false;
    ctx.drag(ctx.svg, {
      start: function (x, y) { on = y > 120 && y < 230; if (on) setV(Math.round((x - B2X) / B2W * 20)); },
      move: function (x) { if (on) setV(Math.round((x - B2X) / B2W * 20)); }
    });
    ctx.button('בדוק', function () {
      if (v === 8) {
        ctx.sfx('correct');
        ctx.note(m('12 \u00F7 30 = 8 \u00F7 20 = 0.4 = 40%') + '. שני הפסים זהים: בכיתה ב׳ יש פחות מנגנים, אבל החלק שווה.', 'good');
        if (!done) { done = true; ctx.burst(16); ctx.solved(); }
        return;
      }
      ctx.sfx('error');
      if (v === 12) ctx.note('הנחת ' + m('12') + ' מנגנים, אותו מספר פעמים כמו בכיתה א׳. אבל הכיתות לא באותו גודל: ' + m('12 \u00F7 20 = 60%') + ', יותר מ־' + m('40%') + '. משווים חלק מהקבוצה, לא כמות.');
      else if (v === 10) ctx.note(m('10 \u00F7 20 = 50%') + ', יותר מ־' + m('40%') + '. צריך להקטין.');
      else ctx.note(m(v + ' \u00F7 20 = ' + (v * 5) + '%') + ' ולא ' + m('40%') + '. ' + (v > 8 ? 'הקטן.' : 'הגדל.'));
    }, { id: 'chk', target: 'check' });
    render();
    setV(10);
  }

  /* ---------- scene 3: all the parts make a whole ---------- */
  var B3X = 30, B3W = 340;
  function wholeScene(ctx) {
    var y = 2, done = false;
    var seg = [[5, RED, 'אדומות 10'], [7, BLUE, 'כחולות 14'], [3, GREEN, 'ירוקות 6']];
    var s = heT(201, 20, 13, MUTED, 'middle', '40 גולות בארבעה צבעים. כל הפס הוא כל הגולות: 1 או 100%')
      + '<rect x="' + B3X + '" y="46" width="' + B3W + '" height="46" rx="5" fill="#f1f5f9" stroke="' + INK + '" stroke-width="2"/>';
    var off = 0;
    seg.forEach(function (g) {
      s += '<rect x="' + r1(B3X + B3W * off / 20) + '" y="46" width="' + r1(B3W * g[0] / 20) + '" height="46" fill="' + g[1] + '" fill-opacity=".5" stroke="' + g[1] + '" stroke-width="2.5"/>'
        + numT(r1(B3X + B3W * (off + g[0] / 2) / 20), 75, 15, INK, 'middle', dec(g[0] * 5 / 100));
      off += g[0];
    });
    s += '<rect id="yl" y="46" height="46" fill="' + GOLD + '" fill-opacity=".5" stroke="' + GOLD + '" stroke-width="2.5"/>'
      + heT(B3X, 170, 13, MUTED, 'start', 'החלק היחסי של הצהובות (עשרוני)')
      + '<line x1="' + B3X + '" y1="212" x2="' + (B3X + B3W) + '" y2="212" stroke="' + GRID + '" stroke-width="6" stroke-linecap="round"/>'
      + '<rect id="yt" x="' + B3X + '" y="209" height="6" fill="' + GOLD + '"/>'
      + numT(B3X, 246, 12, MUTED, 'middle', '0') + numT(B3X + B3W / 2, 246, 12, MUTED, 'middle', '0.5') + numT(B3X + B3W, 246, 12, MUTED, 'middle', '1')
      + handleG('h', 'החלק היחסי של הצהובות. חצים משנים אותו בקפיצות של 0.05', GOLD, 0, 20, y, dec(y * 5 / 100));
    ctx.draw(s);
    var box = ctx.extra(strip([cell('אדומות', 'r', RED), cell('כחולות', 'b', BLUE), cell('ירוקות', 'g', GREEN), cell('צהובות', 'y', GOLD)])
      + '<div style="margin-top:8px">' + stepperHtml([{ k: 'y', name: 'צהובות', color: GOLD, deltas: [-5, -1, 1, 5], aria: 'החלק של הצהובות', mul: 0.05 }]) + '</div>');
    ctx.register('controls', box);
    put(box, 'r', '0.25'); put(box, 'b', '0.35'); put(box, 'g', '0.15');
    function render() {
      var tot = 15 + y;
      setAttrs(ctx.el('yl'), { x: r1(B3X + B3W * 15 / 20), width: Math.max(0.1, r1(Math.min(y, 5) * B3W / 20)) });
      setAttrs(ctx.el('yt'), { width: Math.max(0.1, B3W * y / 20) });
      ctx.el('h').setAttribute('transform', 'translate(' + r1(B3X + B3W * y / 20) + ' 212)');
      setAttrs(ctx.el('h'), { 'aria-valuenow': y, 'aria-valuetext': dec(y * 5 / 100) });
      put(box, 'y', dec(y * 5 / 100));
      box.querySelector('[data-val="y"]').textContent = dec(y * 5 / 100);
      ctx.caption(m('0.25 + 0.35 + 0.15 + ' + dec(y * 5 / 100) + ' = ' + dec(tot * 5 / 100)));
    }
    function setY(x) {
      var nv = clamp(x, 0, 20);
      if (nv !== y) { y = nv; ctx.sfx('tick'); }
      render();
      ctx.note('כל החלקים יחד חייבים להיות ' + m('1') + '. מצא את החלק של הצהובות.');
    }
    bindSteppers(box, function (k, d) { setY(y + d); });
    bindKeys(ctx.el('h'), function () { return y; }, setY, 0, 20, 1, 5);
    var on = false;
    ctx.drag(ctx.svg, {
      start: function (x, yy) { on = yy > 150; if (on) setY(Math.round((x - B3X) / B3W * 20)); },
      move: function (x) { if (on) setY(Math.round((x - B3X) / B3W * 20)); }
    });
    ctx.button('בדוק', function () {
      if (y === 5) {
        ctx.sfx('correct');
        ctx.note(m('0.25 + 0.35 + 0.15 + 0.25 = 1') + '. הצהובות: ' + m('10 \u00F7 40 = 0.25 = 25%') + '.', 'good');
        if (!done) { done = true; ctx.burst(16); ctx.solved(); }
        return;
      }
      ctx.sfx('error');
      if (y === 7) ctx.note('בדוק: ' + m('14') + ' מתוך ' + m('40') + ' הוא הכחול. הצהוב הוא ' + m('10') + ' מתוך ' + m('40') + '.');
      else ctx.note('הסכום הוא ' + m(dec((15 + y) * 5 / 100)) + ' ולא ' + m('1') + '. כל הנתונים יחד הם השלם, ולכן הסכום חייב להיות ' + m('1') + '. אחד החלקים לא נכון.');
    }, { id: 'chk', target: 'check' });
    render();
    setY(2);
  }

  /* ---------- scene 4: fewer times, bigger part ---------- */
  var B4X = 30, B4W = 340, SCH = [
    { n: 'א׳', all: 150, k: 90, pct: 60, y: 100, c: '#1d4ed8' },
    { n: 'ב׳', all: 250, k: 120, pct: 48, y: 200, c: '#b45309' }
  ];
  var SENT = ['בבית ספר ב׳ יש יותר ילדים בחוג', 'בבית ספר א׳ יש יותר ילדים בחוג', 'בבית ספר ב׳ החלק היחסי גדול יותר', 'בבית ספר א׳ החלק היחסי גדול יותר'];
  function schoolsScene(ctx) {
    var vals = [30, 30], sel = {}, done = false;
    var s = '';
    SCH.forEach(function (q, i) {
      s += heT(201, q.y - 28, 14, q.c, 'middle', 'בית ספר ' + q.n + ': ' + q.all + ' תלמידים, ' + q.k + ' בחוג ספורט')
        + '<rect x="' + B4X + '" y="' + (q.y - 18) + '" width="' + B4W + '" height="36" rx="5" fill="#f1f5f9" stroke="' + GRID + '" stroke-width="1.5"/>'
        + '<rect id="f' + i + '" x="' + B4X + '" y="' + (q.y - 18) + '" height="36" rx="5" fill="' + q.c + '" fill-opacity=".4" stroke="' + q.c + '" stroke-width="2.5"/>'
        + numT(B4X, q.y + 38, 12, MUTED, 'middle', '0%') + numT(B4X + B4W, q.y + 38, 12, MUTED, 'middle', '100%');
    });
    SCH.forEach(function (q, i) {
      s += handleG('h' + i, 'האחוז של בית ספר ' + q.n + '. חצים משנים אותו', q.c, 0, 100, vals[i], vals[i] + ' אחוז');
    });
    ctx.draw(s);
    var box = ctx.extra(strip([cell('א׳', 'p0', SCH[0].c), cell('ב׳', 'p1', SCH[1].c)])
      + '<div style="margin-top:8px">' + stepperHtml(SCH.map(function (q, i) {
        return { k: i, name: 'בית ספר ' + q.n, color: q.c, deltas: [-5, -1, 1, 5], aria: 'האחוז של בית ספר ' + q.n };
      })) + '</div>'
      + '<div style="margin-top:8px;text-align:center"><div style="font-weight:800;font-size:14px;color:' + INK + '">סמן את שני המשפטים הנכונים</div><div data-sent>'
      + SENT.map(function (t, i) { return pushBtn(t, 'data-s="' + i + '"'); }).join('') + '</div></div>');
    ctx.register('controls', box);
    function render() {
      SCH.forEach(function (q, i) {
        var x = B4X + B4W * vals[i] / 100;
        setAttrs(ctx.el('f' + i), { width: Math.max(0.1, B4W * vals[i] / 100) });
        ctx.el('h' + i).setAttribute('transform', 'translate(' + r1(x) + ' ' + q.y + ')');
        setAttrs(ctx.el('h' + i), { 'aria-valuenow': vals[i], 'aria-valuetext': vals[i] + ' אחוז' });
        put(box, 'p' + i, vals[i] + '%');
        box.querySelector('[data-val="' + i + '"]').textContent = vals[i] + '%';
      });
      ctx.caption(m(vals[0] + '% , ' + vals[1] + '%'));
    }
    function setP(i, v) {
      i = Number(i);
      var nv = clamp(v, 0, 100);
      if (nv !== vals[i]) { vals[i] = nv; ctx.sfx('tick'); }
      render();
      ctx.note('חשב לכל בית ספר: הילדים בחוג חלקי כל התלמידים.');
    }
    bindSteppers(box, function (k, d) { setP(k, vals[Number(k)] + d); });
    SCH.forEach(function (q, i) {
      bindKeys(ctx.el('h' + i), function () { return vals[i]; }, function (v) { setP(i, v); }, 0, 100, 1, 5);
    });
    var which = -1;
    ctx.drag(ctx.svg, {
      start: function (x, y) {
        which = y < 150 ? 0 : 1;
        if (y < 60 || y > 260) { which = -1; return; }
        setP(which, Math.round((x - B4X) / B4W * 100));
      },
      move: function (x) { if (which >= 0) setP(which, Math.round((x - B4X) / B4W * 100)); }
    });
    box.querySelectorAll('[data-s]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-s');
        sel[k] = !sel[k];
        mark(b, sel[k]);
        ctx.sfx('click');
      });
    });
    ctx.button('בדוק', function () {
      var msg = '', a = vals[0], b = vals[1];
      if (a !== 60) {
        msg = a === 90 ? 'כתבת את מספר הילדים, ' + m('90') + ', כאילו הוא אחוז. אחוז מקבלים כשמחלקים בכל התלמידים: ' + m('90 \u00F7 150 = 0.6 = 60%') + '.'
          : 'האחוז של בית ספר א׳ אינו נכון. חלק ב־' + m('150') + ', מספר כל התלמידים שם: ' + m('90 \u00F7 150') + '.';
      } else if (b !== 48) {
        msg = b === 120 ? 'כתבת את מספר הילדים, ' + m('120') + ', כאילו הוא אחוז. חשב ' + m('120 \u00F7 250 = 0.48 = 48%') + '.'
          : 'האחוז של בית ספר ב׳ אינו נכון. חלק ב־' + m('250') + ', מספר כל התלמידים שם: ' + m('120 \u00F7 250') + '.';
      } else if (sel[2] || sel[1]) {
        msg = 'שני האחוזים נכונים: ' + m('60%') + ' ו־' + m('48%') + '. ' + (sel[2] ? 'החלק הגדול יותר הוא של בית ספר א׳ (' + m('60%') + ' מול ' + m('48%') + ').' : 'מספר הילדים בחוג גדול יותר בבית ספר ב׳ (' + m('120') + ' מול ' + m('90') + ').');
      } else if (!sel[0] || !sel[3]) {
        msg = 'האחוזים נכונים. סמן שני משפטים: אחד על מספר הילדים בחוג, ואחד על החלק היחסי.';
      }
      if (msg) { ctx.sfx('error'); ctx.note(msg); return; }
      ctx.sfx('correct');
      ctx.note('בב׳ השכיחות גדולה יותר (' + m('120') + ' מול ' + m('90') + '), ובא׳ השכיחות היחסית גדולה יותר (' + m('60%') + ' מול ' + m('48%') + ').', 'good');
      if (!done) { done = true; ctx.burst(16); ctx.solved(); }
    }, { id: 'chk', target: 'check' });
    render();
    ctx.note('חשב לכל בית ספר: הילדים בחוג חלקי כל התלמידים.');
  }

  var steps = [
    {
      mode: 'intro',
      tA: 'משחק שכיחות יחסית עם אליהו',
      sub: 'איזה חלק מכל הנתונים? שבר, עשרוני ואחוז, והשוואה הוגנת בין קבוצות.',
      tip: 'שלום, אני אליהו. נבדוק איזה חלק מכל הנתונים הוא ערך מסוים, ונשווה קבוצות בגדלים שונים.',
      emoji: '🏀',
      eq: 'שכיחות ÷ כל הנתונים',
      note: 'שכיחות יחסית היא החלק של ערך מכל הנתונים: השכיחות חלקי מספר כל הנתונים. אפשר לכתוב אותה כשבר, כעשרוני וכאחוז.',
      cue: 'לחץ כדי להתחיל',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'מכל הזריקות, איזה חלק נכנס?',
      sub: 'קבע כמה כדורים אדומים יש: גרור את הידית, לחץ על כפתורי הפלוס והמינוס או השתמש בחיצים. הצב ' + m('15') + ' ובחר את השבר המצומצם.',
      tip: 'חלק ב־' + m('25') + ' וצמצם.',
      cue: 'הצב 15, בחר שבר ובדוק',
      cueDone: 'נכון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 290],
      alt: 'עשרים וחמישה כדורי כדורסל, האדומים הם קליעות, וידית שמשנה את מספרם',
      nudge: { target: 'controls', text: 'הצב חמישה עשר כדורים ובחר שבר מצומצם.' },
      setup: shotsScene
    },
    {
      mode: 'quiz',
      tA: 'שבר מצומצם',
      sub: 'מתוך ' + m('25') + ' זריקות לסל, ' + m('15') + ' נכנסו. מהי השכיחות היחסית של קליעה, כשבר מצומצם?',
      tip: 'מספר הפעמים נמצא למעלה והסך הכול למטה. אחר כך מצמצמים.',
      btn: 'המשך ←',
      win: 'נכון. ' + 'השכיחות היחסית היא הקליעות חלקי כל הזריקות, ואחרי צמצום שלושה חלקי חמישה.',
      wrongSay: 'חלק את מספר הקליעות במספר כל הזריקות, ואז צמצם.',
      opts: [
        { t: 'חמישה חלקי שלושה', f: 'זה ההיפוך. מספר הפעמים הוא המונה והסך הכול המכנה, וחלק מהנתונים לא יכול להיות גדול מ־' + m('1') + '.' },
        { t: 'שני חלקי חמישה', f: 'זו השכיחות היחסית של הפספוסים: ' + m('10 \u00F7 25 = 2 \u00F7 5') + '. השאלה על הקליעות.' },
        { t: 'שלושה חלקי חמישה', c: true, f: 'נכון: ' + m('15 \u00F7 25 = 0.6 = 3 \u00F7 5') + '. מצמצמים ב־' + m('5') + ': ' + m('15 \u00F7 5 = 3') + ' ו־' + m('25 \u00F7 5 = 5') + '.' },
        { t: 'חמישה עשר חלקי עשרה', f: 'חילקת במספר הפספוסים. המכנה הוא מספר כל הזריקות, ' + m('25') + '.' }
      ],
      hints: [
        'השכיחות היחסית היא מספר הפעמים חלקי מספר כל הנתונים.',
        'הקליעות הן ' + m('15') + ' וכל הזריקות הן ' + m('25') + '. כתוב שבר, ואז צמצם.',
        'חלק את ' + m('15') + ' ואת ' + m('25') + ' באותו מספר.'
      ]
    },
    {
      mode: 'scene',
      tA: 'שתי כיתות, מי מנגנת יותר?',
      sub: 'בכיתה א׳ ' + m('12') + ' מתוך ' + m('30') + ' מנגנים. הזז את מספר המנגנים בכיתה ב׳ (גרירה, כפתורים או חיצים) עד שהחלק שלהם שווה, ולחץ "בדוק".',
      tip: 'כל פס הוא כל הכיתה. השווה את הצבע בפסים, לא את המספרים.',
      cue: 'הזז עד שהחלקים שווים ולחץ "בדוק"',
      cueDone: 'החלקים שווים. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 260],
      alt: 'שני פסים באותו אורך, אחד לכל כיתה. בכיתה א׳ ארבעים אחוז צבוע, ובב׳ החלק משתנה בידית',
      nudge: { target: 'controls', text: 'שנה את מספר המנגנים עד שהפסים זהים.' },
      setup: classesScene
    },
    {
      mode: 'quiz',
      tA: 'באיזו כיתה החלק גדול יותר?',
      sub: 'בכיתה א׳ ' + m('12') + ' מתוך ' + m('30') + ' מנגנים, בכיתה ב׳ ' + m('10') + ' מתוך ' + m('20') + '. באיזו כיתה החלק היחסי של המנגנים גדול יותר?',
      tip: 'הכיתות שונות בגודלן. לכן משווים חלקים ולא כמויות.',
      btn: 'המשך ←',
      win: 'נכון. בכיתה ב׳ החלק גדול יותר, למרות שמנגנים בה פחות תלמידים.',
      wrongSay: 'חשב לכל כיתה את החלק של המנגנים מתוך הכיתה כולה.',
      opts: [
        { t: 'כיתה א׳', f: 'הספירה ' + m('12') + ' גדולה מ־' + m('10') + ', אבל הקבוצות שונות בגודלן. השוואה צריכה להיות בין חלקים.' },
        { t: 'שווה בשתיהן', f: 'לא שווה: ' + m('12 \u00F7 30 = 40%') + ' ו־' + m('10 \u00F7 20 = 50%') + '.' },
        { t: 'אי אפשר להשוות', f: 'אפשר, ובדיוק בשביל זה יש שכיחות יחסית: היא מביאה קבוצות בגדלים שונים לאותה סקאלה.' },
        { t: 'כיתה ב׳', c: true, f: 'נכון: ' + m('10 \u00F7 20 = 0.5 = 50%') + ' מול ' + m('12 \u00F7 30 = 0.4 = 40%') + '.' }
      ],
      hints: [
        'כדי להשוות קבוצות בגדלים שונים, מחשבים את החלק של כל קבוצה.',
        'חשב את ' + m('12 \u00F7 30') + ' ואת ' + m('10 \u00F7 20') + '.',
        'הפוך כל חלק לאחוזים והשווה.'
      ]
    },
    {
      mode: 'quiz',
      tA: 'כמה אחוזים?',
      sub: 'בשכבה ' + m('40') + ' תלמידים, ו־' + m('18') + ' מהם מגיעים ברגל. כמה אחוזים מהתלמידים מגיעים ברגל?',
      tip: 'חלק ב־' + m('40') + ', ואז הכפל ב־' + m('100') + '.',
      btn: 'המשך ←',
      win: 'נכון. מחלקים בכל התלמידים ומכפילים ב־100.',
      wrongSay: 'חלק את ' + '18' + ' ב־40 והפוך לאחוזים.',
      opts: [
        { t: m('18%'), f: 'כתבת את מספר הפעמים כאחוז. צריך לחלק ב־' + m('40') + ' ולהכפיל ב־' + m('100') + '.' },
        { t: m('55%'), f: 'זה החלק של מי שלא מגיע ברגל: ' + m('22 \u00F7 40 = 0.55') + '. השאלה על ' + m('18') + '.' },
        { t: m('45%'), c: true, f: 'נכון: ' + m('18 \u00F7 40 = 0.45 = 45%') + '.' },
        { t: 'בערך ' + m('222%'), f: 'חילקת הפוך, ' + m('40 \u00F7 18 = 2.22') + '. חלק מהקבוצה אינו יכול להיות מעל ' + m('100%') + '.' }
      ],
      hints: [
        'אחוז הוא החלק מהשלם, והשלם כאן הוא כל התלמידים.',
        'חשב ' + m('18 \u00F7 40') + '.',
        'את התוצאה העשרונית הכפל ב־' + m('100') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'כל החלקים יחד הם שלם',
      sub: 'בקופסה ' + m('40') + ' גולות: אדומות ' + m('10') + ', כחולות ' + m('14') + ', ירוקות ' + m('6') + ', והשאר צהובות. קבע את החלק של הצהובות בגרירה, בכפתורים או בחיצים כך שהסכום יהיה ' + m('1') + '.',
      tip: 'החלק של כל צבע הוא מספר הגולות חלקי ' + m('40') + '. החלקים יחד הם השלם.',
      cue: 'השלם את הסכום ל־1 ולחץ "בדוק"',
      cueDone: 'הסכום הוא 1. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 260],
      alt: 'פס של כל הגולות בחלקים אדום, כחול, ירוק וצהוב, וידית שקובעת את החלק הצהוב',
      nudge: { target: 'controls', text: 'שנה את החלק של הצהובות עד שהסכום הוא אחד.' },
      setup: wholeScene
    },
    {
      mode: 'quiz',
      tA: 'חלק שחסר',
      sub: 'במדגם יש שלושה ערכים. השכיחויות היחסיות של שניים מהם הן ' + m('0.35') + ' ו־' + m('0.45') + '. מהי השכיחות היחסית של הערך השלישי?',
      tip: 'כל השכיחויות היחסיות יחד הן ' + m('1') + '.',
      btn: 'המשך ←',
      win: 'נכון. החלק החסר משלים את הסכום ל־1.',
      wrongSay: 'השלם את הסכום ל־1.',
      opts: [
        { t: m('0.8'), f: m('0.35 + 0.45 = 0.8') + ' הוא סכום השניים, לא הערך השלישי.' },
        { t: m('0.2'), c: true, f: 'נכון: ' + m('1 \u2212 0.35 \u2212 0.45 = 0.2') + ', כי הסכום הוא ' + m('1') + '.' },
        { t: m('0.1'), f: m('0.45 \u2212 0.35 = 0.1') + ' הוא הפרש בין שני ערכים. החסר משלים ל־' + m('1') + '.' },
        { t: m('1.8'), f: m('1 + 0.8 = 1.8') + '. צריך להשלים ל־' + m('1') + ' ולא להוסיף על ' + m('1') + '.' }
      ],
      hints: [
        'מה הסכום של כל השכיחויות היחסיות?',
        'חבר את ' + m('0.35') + ' ו־' + m('0.45') + '.',
        'חסר מה שמשלים את הסכום ל־' + m('1') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'פחות פעמים, חלק גדול יותר',
      sub: 'בבית ספר א׳ ' + m('90') + ' מתוך ' + m('150') + ' בחוג ספורט, ובבית ספר ב׳ ' + m('120') + ' מתוך ' + m('250') + '. קבע את האחוזים בגרירה, בכפתורים או בחיצים, וסמן שני משפטים נכונים.',
      tip: 'חשב לכל בית ספר את החלק היחסי. ספירה ושכיחות יחסית הן לא אותו דבר.',
      cue: 'קבע אחוזים, סמן משפטים ובדוק',
      cueDone: 'נכון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 290],
      alt: 'שני פסים, אחד לכל בית ספר, שהחלק הצבוע בהם הוא האחוז בחוג וניתן לשנות אותו בידית',
      nudge: { target: 'controls', text: 'קבע לכל בית ספר את האחוז, וסמן שני משפטים.' },
      setup: schoolsScene
    },
    {
      mode: 'quiz',
      tA: 'שכיחות או שכיחות יחסית',
      sub: 'בבית ספר א׳ ' + m('90') + ' מתוך ' + m('150') + ' תלמידים בחוג ספורט, ובבית ספר ב׳ ' + m('120') + ' מתוך ' + m('250') + '. מה נכון?',
      tip: 'שכיחות היא מספר הפעמים. שכיחות יחסית היא החלק מכל הנתונים.',
      btn: 'לסיכום ←',
      win: 'מעולה. הבחנת בין מספר הפעמים לבין החלק מכל הנתונים.',
      wrongSay: 'חשב לכל בית ספר גם את מספר הילדים וגם את החלק היחסי שלהם.',
      opts: [
        { t: 'בב׳ יש יותר ילדים בחוג, ובא׳ החלק היחסי גדול יותר', c: true, f: 'נכון: ' + m('90 \u00F7 150 = 60%') + ' מול ' + m('120 \u00F7 250 = 48%') + '.' },
        { t: 'בב׳ יש יותר ילדים בחוג ולכן גם החלק היחסי גדול יותר', f: m('120') + ' גדול מ־' + m('90') + ', אבל החלק של ב׳ הוא ' + m('48%') + ' ושל א׳ ' + m('60%') + '.' },
        { t: 'בא׳ יש יותר ילדים בחוג, ובב׳ החלק היחסי גדול יותר', f: 'זה הפוך. מספר הילדים בא׳ הוא ' + m('90') + ' ובב׳ ' + m('120') + '.' },
        { t: 'החלק היחסי שווה בשני בתי הספר', f: 'לא שווה: ' + m('0.6') + ' מול ' + m('0.48') + '.' }
      ],
      hints: [
        'בדוק בנפרד את מספר הילדים ואת החלק היחסי.',
        'חשב ' + m('90 \u00F7 150') + ' ואת ' + m('120 \u00F7 250') + '.',
        'השווה אחוזים, ואז מספרי ילדים.'
      ]
    },
    {
      mode: 'finish',
      tA: 'סיימת את משחק השכיחות היחסית',
      sub: 'שבר, עשרוני ואחוז, וגם השוואה הוגנת בין קבוצות.',
      tip: 'כל הכבוד. קבוצות בגדלים שונים משווים לפי החלק.',
      cue: 'אפשר לתרגל או לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'שכיחות יחסית היא השכיחות חלקי מספר כל הנתונים. אפשר לכתוב אותה כשבר, כעשרוני וכאחוז. כל השכיחויות היחסיות יחד הן 1, כלומר מאה אחוז. משווים קבוצות בגדלים שונים לפי השכיחות היחסית:',
      formula: m('15 \u00F7 25 = 3 \u00F7 5 = 0.6 = 60%')
    }
  ];
  window.NoamGame.boot({
    slug: 'shchiut-yachasit',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'שכיחות יחסית כשבר מצומצם', math: '15 \u00F7 25 = 3 \u00F7 5' },
      { step: 4, name: 'השוואת קבוצות בגדלים שונים', math: '10 \u00F7 20 > 12 \u00F7 30' },
      { step: 5, name: 'שכיחות יחסית באחוזים', math: '18 \u00F7 40 = 45%' },
      { step: 7, name: 'סכום השכיחויות היחסיות', math: '1 \u2212 0.35 \u2212 0.45 = 0.2' },
      { step: 9, name: 'שכיחות מול שכיחות יחסית', math: '60% > 48%' }
    ]
  });
}());
