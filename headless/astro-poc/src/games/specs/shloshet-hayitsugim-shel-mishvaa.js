/** שלושה ייצוגים של משוואה: משפט, מאזניים ושוויון. כיתה ז׳, נושא 40. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var P = window.NoamGame.palette;
  var INK = P.ink, MAIN = P.main, SOFT = P.soft, LINE = P.line;
  var WARM = '#f59e0b', WARM_SOFT = '#fdf0d8', GOOD = '#1d7a46', BAD = '#b91c1c';
  var W = 402, H = 340, PX = 201, PY = 96, BEAM = 110, STR = 78;

  function bd(s) { return '<bdi dir="ltr">' + s + '</bdi>'; }

  var CSS = '<style>.t3 button,.t3 [role=slider],.t3 [data-pan]{min-height:44px;min-width:44px;font:inherit}'
    + '.t3 button{border:1.5px solid ' + LINE + ';background:#fff;color:' + INK + ';border-radius:10px;'
    + 'padding:6px 10px;font-size:14px;cursor:pointer}'
    + '.t3 button:focus-visible,.t3 [tabindex]:focus-visible{outline:3px solid ' + INK + ';outline-offset:2px}'
    + '.t3 button[aria-pressed=true]{background:' + SOFT + ';border-color:' + MAIN + ';box-shadow:0 0 0 2px ' + MAIN + '}'
    + '.t3 button[data-ok="1"]{background:#e9f9ef;border-color:' + GOOD + '}'
    + '.t3 .grid2{display:grid;grid-template-columns:1fr 1fr;gap:6px}'
    + '.t3 .box{border:1.5px solid ' + LINE + ';border-radius:12px;padding:8px;background:#fff}'
    + '.t3 table{width:100%;border-collapse:collapse;font-size:14px;text-align:center}'
    + '.t3 td,.t3 th{border:1px solid ' + LINE + ';padding:5px 3px}'
    + '</style>';

  function item(t, x, yb, label) {
    if (t === 'b') {
      return '<rect x="' + x + '" y="' + (yb - 22) + '" width="26" height="22" rx="8" fill="' + WARM_SOFT
        + '" stroke="' + WARM + '" stroke-width="1.8"/>'
        + '<text x="' + (x + 13) + '" y="' + (yb - 6) + '" font-size="15" text-anchor="middle" fill="' + INK
        + '" font-family="Secular One, sans-serif">' + label + '</text>';
    }
    return '<rect x="' + x + '" y="' + (yb - 18) + '" width="18" height="18" rx="3" fill="' + MAIN
      + '" stroke="' + INK + '" stroke-width="1"/>'
      + '<text x="' + (x + 9) + '" y="' + (yb - 5) + '" font-size="11" text-anchor="middle" fill="#fff"'
      + ' font-family="Secular One, sans-serif">1</text>';
  }
  function iw(t) { return t === 'b' ? 26 : 18; }
  function flow(items, cx, py, label) {
    var rows = [], cur = [], w = 0, out = '';
    items.forEach(function (t) {
      if (w + iw(t) > 128 && cur.length) { rows.push({ a: cur, w: w - 3 }); cur = []; w = 0; }
      cur.push(t);
      w += iw(t) + 3;
    });
    if (cur.length) rows.push({ a: cur, w: w - 3 });
    rows.forEach(function (r, i) {
      var x = cx - r.w / 2, yb = py - 3 - i * 26;
      r.a.forEach(function (t) { out += item(t, x, yb, label); x += iw(t) + 3; });
    });
    return out;
  }
  function drawScale(o) {
    var a = (o.angle || 0) * Math.PI / 180;
    var dx = BEAM * Math.cos(a), dy = BEAM * Math.sin(a);
    var lx = PX - dx, ly = PY + dy, rx = PX + dx, ry = PY - dy;
    var lpy = ly + STR, rpy = ry + STR;
    var out = '<rect x="151" y="262" width="100" height="8" rx="4" fill="' + INK + '"/>'
      + '<rect x="196" y="' + PY + '" width="10" height="168" rx="3" fill="' + INK + '"/>';
    out += '<line x1="' + lx + '" y1="' + ly + '" x2="' + rx + '" y2="' + ry + '" stroke="' + INK
      + '" stroke-width="8" stroke-linecap="round"/>';
    [[lx, ly, lpy], [rx, ry, rpy]].forEach(function (p) {
      out += '<path d="M' + p[0] + ' ' + p[1] + ' L' + (p[0] - 62) + ' ' + p[2] + ' M' + p[0] + ' ' + p[1]
        + ' L' + (p[0] + 62) + ' ' + p[2] + '" stroke="' + LINE + '" stroke-width="2" fill="none"/>'
        + '<rect x="' + (p[0] - 70) + '" y="' + p[2] + '" width="140" height="8" rx="4" fill="' + MAIN + '"/>';
    });
    if (o.txt) {
      out += '<text x="' + lx + '" y="' + (lpy - 12) + '" font-size="34" text-anchor="middle" fill="' + INK
        + '" font-family="Secular One, sans-serif">' + o.txt[0] + '</text>'
        + '<text x="' + rx + '" y="' + (rpy - 12) + '" font-size="34" text-anchor="middle" fill="' + INK
        + '" font-family="Secular One, sans-serif">' + o.txt[1] + '</text>';
    } else {
      out += flow(o.L, lx, lpy, o.bl || 'x') + flow(o.R, rx, rpy, o.bl || 'x');
    }
    out += '<circle cx="' + PX + '" cy="' + PY + '" r="9" fill="' + WARM + '" stroke="' + INK + '" stroke-width="2"/>';
    return out;
  }
  function rep(t, n) { var r = [], i; for (i = 0; i < n; i++) r.push(t); return r; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function valueControl(ctx, slider, o) {
    var X0 = 50, SP = 302, Y = 312, i, h;
    function px(v) { return X0 + (v - o.min) / (o.max - o.min) * SP; }
    h = '<line x1="' + X0 + '" y1="' + Y + '" x2="' + (X0 + SP) + '" y2="' + Y + '" stroke="' + LINE
      + '" stroke-width="6" stroke-linecap="round"/>';
    for (i = o.min; i <= o.max; i++) {
      h += '<line x1="' + px(i) + '" y1="' + (Y - 8) + '" x2="' + px(i) + '" y2="' + (Y + 8) + '" stroke="' + INK + '"/>';
      if (o.max - o.min <= 8 || i % 2 === 0) {
        h += '<text x="' + px(i) + '" y="' + (Y + 26) + '" font-size="12" text-anchor="middle" fill="' + INK + '">' + i + '</text>';
      }
    }
    h += '<g id="hd" style="cursor:grab;touch-action:none"><circle cx="' + px(o.get()) + '" cy="' + Y
      + '" r="23" fill="#ffffff" fill-opacity="0.01"/><circle id="hdc" cx="' + px(o.get()) + '" cy="' + Y
      + '" r="16" fill="' + WARM + '" stroke="' + INK + '" stroke-width="2"/>'
      + '<text id="hdt" x="' + px(o.get()) + '" y="' + (Y + 5) + '" font-size="14" text-anchor="middle" fill="' + INK + '"></text></g>';
    ctx.el('tr').innerHTML = h;
    function sync() {
      var v = o.get();
      ctx.el('hdc').setAttribute('cx', px(v));
      ctx.el('hdt').setAttribute('x', px(v));
      ctx.el('hdt').textContent = v;
      slider.setAttribute('aria-valuenow', v);
      slider.setAttribute('aria-valuetext', 'x שווה ' + v);
      slider.textContent = 'x = ' + v;
    }
    function go(v) {
      v = clamp(v, o.min, o.max);
      if (v === o.get()) return;
      o.set(v);
      sync();
    }
    ctx.drag(ctx.el('hd'), {
      start: function (x) { go(Math.round(o.min + (x - X0) / SP * (o.max - o.min))); },
      move: function (x) { go(Math.round(o.min + (x - X0) / SP * (o.max - o.min))); }
    });
    slider.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowRight' || k === 'ArrowUp') go(o.get() + 1);
      else if (k === 'ArrowLeft' || k === 'ArrowDown') go(o.get() - 1);
      else if (k === 'Home') go(o.min);
      else if (k === 'End') go(o.max);
      else if (k === 'Enter') o.enter();
      else return;
      e.preventDefault();
    });
    ctx.register('slider', slider);
    ctx.button('x −1', function () { ctx.sfx('click'); go(o.get() - 1); }, { ghost: true });
    ctx.button('x +1', function () { ctx.sfx('click'); go(o.get() + 1); }, { ghost: true });
    sync();
    return { sync: sync };
  }
  function sliderHtml(min, max) {
    return '<div role="slider" tabindex="0" aria-label="ערך x. חיצים משנים, Enter בודק" aria-valuemin="' + min
      + '" aria-valuemax="' + max + '" aria-valuenow="' + min + '" dir="ltr" data-sl style="display:flex;'
      + 'align-items:center;justify-content:center;border:1.5px solid ' + LINE + ';border-radius:12px;background:#fff;'
      + 'font-size:20px;font-weight:800;color:' + INK + '"></div>';
  }

  /* ---------- scene 1: sentence to scale to equation ---------- */
  function buildScene(ctx) {
    var L = { b: 0, w: 0 }, R = { b: 0, w: 0 }, seq = [], eqOk = false, scaleOk = false, last = null;
    var TILES = ['x', '+', '4', '=', '9', '5', '−'];
    function panHtml(k, name) {
      return '<div data-pan="' + k + '" tabindex="0" role="group" class="box" aria-label="' + name
        + '. חיצים למעלה ולמטה משנים משקולות, חיצים ימינה ושמאלה משנים כיסים"><div data-st="' + k
        + '" aria-live="polite" style="font-weight:800;margin-bottom:4px"></div><div class="grid2">'
        + '<button type="button" data-k="' + k + '" data-op="b+">הוסף כיס x</button>'
        + '<button type="button" data-k="' + k + '" data-op="w+">הוסף משקולת</button>'
        + '<button type="button" data-k="' + k + '" data-op="b-">הסר כיס</button>'
        + '<button type="button" data-k="' + k + '" data-op="w-">הסר משקולת</button></div></div>';
    }
    var tiles = TILES.map(function (t) {
      return '<button type="button" data-tile="' + t + '" dir="ltr" style="min-width:48px;font-size:18px;font-weight:800">' + t + '</button>';
    }).join('');
    var box = ctx.extra(CSS + '<div class="t3"><div class="grid2">' + panHtml('L', 'כף שמאל') + panHtml('R', 'כף ימין')
      + '</div><div class="box" style="margin-top:6px"><div style="font-weight:800;margin-bottom:4px">כתוב את המשוואה באריחים</div>'
      + '<div data-eq dir="ltr" aria-live="polite" style="min-height:44px;font-size:22px;font-weight:800;text-align:center;'
      + 'display:flex;align-items:center;justify-content:center"></div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center">' + tiles + '</div></div></div>');
    function isBal(a, b) { return a.b === 1 && a.w === 4 && b.b === 0 && b.w === 9; }
    function paint() {
      var val = (L.b * 5 + L.w) - (R.b * 5 + R.w);
      scaleOk = isBal(L, R) || isBal(R, L);
      var ang = scaleOk ? 0 : clamp(val * 1.5, -12, 12);
      ctx.el('sc').innerHTML = drawScale({ angle: ang, L: rep('b', L.b).concat(rep('w', L.w)), R: rep('b', R.b).concat(rep('w', R.w)) });
      ['L', 'R'].forEach(function (k) {
        var o = k === 'L' ? L : R;
        box.querySelector('[data-st="' + k + '"]').textContent = (k === 'L' ? 'כף שמאל' : 'כף ימין')
          + ': ' + o.b + ' כיסי x, ' + o.w + ' משקולות';
      });
      box.querySelector('[data-eq]').textContent = seq.length ? seq.join(' ') : '□ □ □ □ □';
      ctx.caption(eqOk ? m(seq.join(' ')) : '');
    }
    function check() {
      if (scaleOk && eqOk) {
        ctx.sfx('correct');
        ctx.burst(18);
        ctx.note('המאזניים והשוויון מספרים אותו סיפור: ' + m('x + 4 = 9') + '. המספר שמאזן אותם הוא ' + m('x = 5') + '.', 'good');
        ctx.say('אותה משוואה בשני ייצוגים. המספרים לא השתנו.', { mood: 'happy', attn: true });
        ctx.solved();
      }
    }
    function change(k, op) {
      var o = k === 'L' ? L : R, key = op.charAt(0), d = op.charAt(1) === '+' ? 1 : -1;
      var lim = key === 'b' ? 3 : 12;
      o[key] = clamp(o[key] + d, 0, lim);
      ctx.sfx('tick');
      paint();
      if (L.b + R.b > 1) ctx.note('יש יותר מכיס אחד. במשפט יש רק מספר אחד, אז כיס ' + m('x') + ' אחד. ספור את השקים.');
      else if (scaleOk) { ctx.note('המאזניים מאוזנים: כיס ' + m('x') + ' ועוד ' + m('4') + ' מול ' + m('9') + '.', 'good'); check(); }
      else ctx.note('המשפט: מספר ועוד ' + m('4') + ' שווים ' + m('9') + '. בכף אחת כיס ' + m('x') + ' ו־' + m('4') + ' משקולות, ובשנייה ' + m('9') + ' משקולות.');
    }
    function judge() {
      var s = seq.join('');
      var ok = ['x+4=9', '4+x=9', '9=x+4', '9=4+x'].indexOf(s) >= 0;
      if (ok) { eqOk = true; ctx.sfx('correct'); paint(); ctx.note(scaleOk ? '' : 'השוויון נכון. עכשיו בנה את המאזניים בהתאם.', 'good'); check(); return; }
      ctx.sfx('error');
      var msg;
      if (['x+9=4', '9+x=4', '4=x+9', '4=9+x'].indexOf(s) >= 0) msg = 'הנעלם והמספר ' + m('4') + ' נמצאים בצד אחד, והסכום ' + m('9') + ' בצד השני. קרא שוב את המשפט: מה שווה למה?';
      else if (/x4|4x/.test(s)) msg = '«ועוד» אומר חיבור, לא כפל. בין ' + m('x') + ' ל־' + m('4') + ' צריך סימן חיבור.';
      else if (s.indexOf('5') >= 0) msg = 'המספר ' + m('5') + ' הוא הפתרון, לא חלק מהמשוואה. במשוואה כותבים את המספרים שבמשפט: ' + m('4') + ' ו־' + m('9') + '.';
      else if (s.indexOf('−') >= 0) msg = 'במשפט כתוב «ועוד», כלומר חיבור ולא חיסור.';
      else msg = 'בדוק את האריחים: מספר ועוד ' + m('4') + ' שווים ' + m('9') + '. כתוב אותם לפי הסדר.';
      ctx.note(msg);
      seq = [];
      paint();
    }
    ctx.draw('<g id="sc"></g><g id="tkB" style="cursor:grab;touch-action:none"><rect x="110" y="292" width="48" height="44" rx="10" fill="'
      + WARM_SOFT + '" stroke="' + WARM + '" stroke-width="2"/><text x="134" y="322" font-size="22" text-anchor="middle" fill="' + INK
      + '" font-family="Secular One, sans-serif">x</text></g><g id="tkW" style="cursor:grab;touch-action:none"><rect x="244" y="292" width="48" height="44" rx="6" fill="'
      + MAIN + '" stroke="' + INK + '" stroke-width="2"/><text x="268" y="322" font-size="20" text-anchor="middle" fill="#fff">1</text></g><g id="gh"></g>');
    function ghost(t, x, y) { ctx.el('gh').innerHTML = item(t, x - 13, y + 11, 'x'); }
    function wireTok(id, t) {
      ctx.drag(ctx.el(id), {
        start: function (x, y) { last = { x: x, y: y }; ghost(t, x, y); },
        move: function (x, y) { last = { x: x, y: y }; ghost(t, x, y); },
        end: function () {
          ctx.el('gh').innerHTML = '';
          if (last && last.y < 285) change(last.x < PX ? 'L' : 'R', t + '+');
          last = null;
        }
      });
    }
    wireTok('tkB', 'b');
    wireTok('tkW', 'w');
    [].forEach.call(box.querySelectorAll('button[data-op]'), function (b) {
      b.addEventListener('click', function () { change(b.getAttribute('data-k'), b.getAttribute('data-op')); });
    });
    [].forEach.call(box.querySelectorAll('[data-pan]'), function (el) {
      el.addEventListener('keydown', function (e) {
        if (e.target !== el) return;
        var k = el.getAttribute('data-pan'), key = e.key;
        if (key === 'ArrowUp') change(k, 'w+');
        else if (key === 'ArrowDown') change(k, 'w-');
        else if (key === 'ArrowRight') change(k, 'b+');
        else if (key === 'ArrowLeft') change(k, 'b-');
        else return;
        e.preventDefault();
      });
    });
    [].forEach.call(box.querySelectorAll('[data-tile]'), function (b) {
      b.addEventListener('click', function () {
        if (eqOk) return;
        ctx.sfx('click');
        seq.push(b.getAttribute('data-tile'));
        paint();
        if (seq.length >= 5) judge();
      });
    });
    ctx.button('מחק אריח', function () { if (!eqOk && seq.length) { seq.pop(); paint(); } }, { ghost: true });
    ctx.register('pan', box.querySelector('[data-pan]'));
    paint();
    ctx.caption('');
    ctx.note('המשפט: מספר ועוד ' + m('4') + ' שווים ' + m('9') + '. בנה את המאזניים, ואז כתוב את המשוואה באריחים.');
  }

  /* ---------- scene 2: substitution table for 2x + 1 = 11 ---------- */
  function tableScene(ctx) {
    var v = 3, tried = {}, done = false, rows = [3, 4, 5, 6];
    var trs = rows.map(function (r) {
      return '<tr data-r="' + r + '"><td dir="ltr">x = ' + r + '</td><td data-l></td><td data-rr></td><td data-q></td></tr>';
    }).join('');
    var box = ctx.extra(CSS + '<div class="t3">' + sliderHtml(3, 6) + '<table style="margin-top:6px"><tr><th>x</th><th>צד שמאל</th><th>צד ימין</th><th>שווים?</th></tr>'
      + trs + '</table></div>');
    function lhs(x) { return 2 * x + 1; }
    function render() {
      var l = lhs(v);
      ctx.el('sc').innerHTML = drawScale({ angle: clamp((l - 11) * 2.5, -14, 14), L: ['b', 'b', 'w'], R: rep('w', 11), bl: String(v) });
      rows.forEach(function (r) {
        var tr = box.querySelector('[data-r="' + r + '"]');
        var on = !!tried[r];
        tr.querySelector('[data-l]').textContent = on ? '2·' + r + ' + 1 = ' + lhs(r) : '';
        tr.querySelector('[data-rr]').textContent = on ? '11' : '';
        tr.querySelector('[data-q]').textContent = on ? (lhs(r) === 11 ? 'כן' : 'לא') : '';
        tr.style.background = on && lhs(r) === 11 ? '#e9f9ef' : '';
      });
    }
    function describe() {
      var l = lhs(v);
      var verdict = l === 11 ? 'המאזניים מאוזנים.' : (l < 11 ? 'הצד השמאלי קל מדי.' : 'הצד השמאלי כבד מדי.');
      ctx.note(m('x = ' + v) + ' נותן ' + m(String(l)) + ' מול ' + m('11') + '. ' + verdict);
    }
    function mark() {
      tried[v] = true;
      render();
      if (lhs(v) !== 11) { ctx.sfx('error'); ctx.note(m('x = ' + v) + ' אינו פתרון: ' + m(String(lhs(v))) + ' לא שווה ל־' + m('11') + '. הצב ערך אחר.'); return; }
      var other = rows.some(function (r) { return r !== 5 && tried[r]; });
      if (!other) { ctx.note('הערך ' + m('5') + ' אכן מאזן. כדי להשוות, נסה קודם גם ערך אחר ובדוק מה קורה למאזניים.'); return; }
      if (done) return;
      done = true;
      ctx.sfx('correct');
      ctx.burst(16);
      ctx.note(m('x = 5') + ' הוא הפתרון: ' + m('2 · 5 + 1 = 11') + '. הערכים האחרים לא איזנו את המאזניים.', 'good');
      ctx.say('הטבלה מראה איזה ערך נותן שוויון.', { mood: 'happy', attn: true });
      ctx.solved();
    }
    ctx.draw('<g id="sc"></g><g id="tr"></g>');
    valueControl(ctx, box.querySelector('[data-sl]'), {
      min: 3, max: 6,
      get: function () { return v; },
      set: function (n) { v = n; tried[v] = true; render(); describe(); },
      enter: mark
    });
    ctx.button('זה הפתרון', mark, { target: 'mark' });
    ctx.caption(m('2x + 1 = 11'));
    render();
    ctx.note('בחר ערך ל־' + m('x') + ' ובדוק מה קורה למאזניים. כשמצאת מאזניים מאוזנים, סמן «זה הפתרון».');
  }

  /* ---------- scene 3: match sentence, scale and equation ---------- */
  function mini(nb, wl, wr) {
    var s = '<svg viewBox="0 0 100 60" width="100%" height="46" aria-hidden="true" dir="ltr">'
      + '<polygon points="50,20 43,56 57,56" fill="' + INK + '"/><line x1="8" y1="18" x2="92" y2="18" stroke="' + INK + '" stroke-width="3"/>'
      + '<rect x="2" y="40" width="46" height="3" fill="' + MAIN + '"/><rect x="54" y="40" width="44" height="3" fill="' + MAIN + '"/>';
    var x = 5, i;
    for (i = 0; i < nb; i++) {
      s += '<rect x="' + x + '" y="24" width="12" height="16" rx="4" fill="' + WARM_SOFT + '" stroke="' + WARM + '"/>'
        + '<text x="' + (x + 6) + '" y="36" font-size="10" text-anchor="middle" fill="' + INK + '">x</text>';
      x += 14;
    }
    if (wl) {
      s += '<rect x="' + x + '" y="24" width="20" height="16" rx="2" fill="' + MAIN + '"/>'
        + '<text x="' + (x + 10) + '" y="36" font-size="11" text-anchor="middle" fill="#fff">' + wl + '</text>';
    }
    s += '<rect x="64" y="24" width="24" height="16" rx="2" fill="' + MAIN + '"/>'
      + '<text x="76" y="36" font-size="11" text-anchor="middle" fill="#fff">' + wr + '</text></svg>';
    return s;
  }
  function matchScene(ctx) {
    var SENT = [
      'גדול ב־4 מ־' + bd('x') + ' הוא ' + bd('15'),
      'פעמיים מספר שווים ' + bd('10'),
      'פעמיים מספר ועוד ' + bd('3') + ' שווים ' + bd('11')
    ];
    var PIC = [mini(1, 4, 15), mini(2, 0, 10), mini(2, 3, 11)];
    var PICALT = ['מאזניים: כיס x ועוד משקולת 4 מול משקולת 15', 'מאזניים: שני כיסי x מול משקולת 10', 'מאזניים: שני כיסי x ועוד משקולת 3 מול משקולת 11'];
    var EQ = ['x + 4 = 15', '2x = 10', '2x + 3 = 11'];
    var ORD = { s: [2, 0, 1], p: [1, 2, 0], e: [0, 1, 2] };
    var COLS = ['s', 'p', 'e'];
    var MIST = [
      '«גדול ב־4» אומר להוסיף 4, לא להכפיל. מספר שגדול ב־4 מ־' + m('x') + ' הוא ' + m('x + 4') + '.',
      '«פעמיים מספר» הם שני שקי ' + m('x') + ', כלומר ' + m('2x') + ', ולא ' + m('x') + ' אחד. ספור את השקים.',
      'הפעמיים חלות על המספר בלבד. ה־3 נוספים אחרי הכפל: ' + m('2x + 3') + '.'
    ];
    var conn = [{}, {}, {}], sel = null, count = 0, done = false;
    function inner(c, t) {
      if (c === 's') return SENT[t];
      if (c === 'p') return PIC[t];
      return '<span dir="ltr">' + EQ[t] + '</span>';
    }
    var html = '<div class="grid2" style="grid-template-columns:repeat(3,1fr);gap:6px">';
    ['משפט', 'מאזניים', 'משוואה'].forEach(function (h) { html += '<div style="font-weight:800;text-align:center">' + h + '</div>'; });
    [0, 1, 2].forEach(function (r) {
      COLS.forEach(function (c) {
        var t = ORD[c][r];
        html += '<button type="button" data-c="' + c + '" data-t="' + t + '" aria-pressed="false" aria-label="'
          + (c === 'p' ? PICALT[t] : (c === 's' ? SENT[t].replace(/<[^>]*>/g, '') : EQ[t]))
          + '" style="min-height:64px;font-size:13px;line-height:1.3;padding:4px;display:block">' + inner(c, t) + '</button>';
      });
    });
    html += '</div>';
    var box = ctx.extra(CSS + '<div class="t3">' + html + '</div>');
    function btn(c, t) { return box.querySelector('[data-c="' + c + '"][data-t="' + t + '"]'); }
    function paint() {
      [].forEach.call(box.querySelectorAll('[data-c]'), function (b) {
        var c = b.getAttribute('data-c'), t = +b.getAttribute('data-t');
        b.setAttribute('aria-pressed', String(!!sel && sel.c === c && sel.t === t));
        if (conn[t][c]) b.setAttribute('data-ok', '1'); else b.removeAttribute('data-ok');
      });
    }
    function pick(c, t) {
      ctx.sfx('click');
      if (!sel || sel.c === c) {
        sel = (sel && sel.c === c && sel.t === t) ? null : { c: c, t: t };
        paint();
        if (sel) ctx.note('נבחר כרטיס. בחר כרטיס מעמודה אחרת כדי לחבר אליו.');
        return;
      }
      var a = sel;
      sel = null;
      if (a.t === t) {
        if (!conn[t][a.c]) { conn[t][a.c] = true; count++; }
        if (!conn[t][c]) { conn[t][c] = true; count++; }
        paint();
        ctx.sfx('correct');
        var full = conn[t].s && conn[t].p && conn[t].e;
        ctx.note(full ? 'שלישייה שלמה: ' + m(EQ[t]) + '. אותה משוואה במשפט, על המאזניים ובשוויון.' : 'החיבור נכון. המשך לחבר את הכרטיס השלישי של אותה משוואה.', 'good');
        if (count >= 9 && !done) {
          done = true;
          ctx.burst(18);
          ctx.say('שלוש שלישיות, וכל אחת היא אותה משוואה בשלושה ייצוגים.', { mood: 'happy', attn: true });
          ctx.solved();
        }
        return;
      }
      ctx.sfx('error');
      paint();
      ctx.note('הכרטיסים לא מתאימים. ' + MIST[a.c === 's' ? a.t : (c === 's' ? t : a.t)] + ' אותה משוואה בכל הייצוגים, אותם מספרים בדיוק.');
    }
    [].forEach.call(box.querySelectorAll('[data-c]'), function (b) {
      b.addEventListener('click', function () { pick(b.getAttribute('data-c'), +b.getAttribute('data-t')); });
    });
    box.addEventListener('keydown', function (e) {
      var a = document.activeElement, c = a && a.getAttribute && a.getAttribute('data-c');
      if (!c) return;
      var ci = COLS.indexOf(c), ri = ORD[c].indexOf(+a.getAttribute('data-t')), key = e.key;
      if (key === 'ArrowDown') ri = Math.min(2, ri + 1);
      else if (key === 'ArrowUp') ri = Math.max(0, ri - 1);
      else if (key === 'ArrowLeft') ci = Math.min(2, ci + 1);
      else if (key === 'ArrowRight') ci = Math.max(0, ci - 1);
      else return;
      e.preventDefault();
      btn(COLS[ci], ORD[COLS[ci]][ri]).focus();
    });
    ctx.register('card', btn('s', 2));
    paint();
    ctx.note('בחר כרטיס ואז כרטיס מעמודה אחרת כדי לחבר ביניהם. חיצים עוברים בין כרטיסים, רווח או Enter בוחרים.');
  }

  /* ---------- scene 4: check by substitution ---------- */
  function checkScene(ctx) {
    var PH = [
      { eq: '3x − 4 = 14', r: 14, ans: 6, f: function (x) { return 3 * x - 4; }, show: function (x) { return '3 · ' + x + ' − 4'; },
        why: 'שלוש פעמים 6 הם 18, ופחות 4 נשאר 14.' },
      { eq: 'x + 7 = 12', r: 12, ans: 5, f: function (x) { return x + 7; }, show: function (x) { return x + ' + 7'; },
        why: 'מספר שעוד 7 נותנים 12 הוא 5, כי 5 ועוד 7 שווה 12.' }
    ];
    var p = 0, v = 2, ok = [false, false], shown = false, nextBtn;
    var box = ctx.extra(CSS + '<div class="t3">' + sliderHtml(0, 12) + '</div>');
    function render() {
      var ph = PH[p];
      ctx.el('sc').innerHTML = drawScale({ angle: 0, txt: [shown ? ph.f(v) : '?', ph.r] });
      ctx.caption(m(ph.eq));
    }
    function check() {
      var ph = PH[p], l = ph.f(v);
      shown = true;
      render();
      if (l === ph.r) {
        ctx.sfx('correct');
        ok[p] = true;
        ctx.note(m(ph.show(v) + ' = ' + ph.r) + ', והצד השמאלי שווה לימני. ' + m('x = ' + v) + ' הוא פתרון. ' + ph.why
          + (p === 0 ? ' עכשיו עבור למשוואה השנייה.' : ''), 'good');
        if (p === 0) nextBtn.disabled = false;
        if (ok[0] && ok[1]) {
          ctx.burst(18);
          ctx.say('בדקת בהצבה שני פתרונות. כך בטוחים שהמספר נכון.', { mood: 'happy', attn: true });
          ctx.solved();
        }
      } else {
        ctx.sfx('error');
        ctx.note(m(ph.show(v) + ' = ' + l) + ', ולא ' + m(String(ph.r)) + '. ' + m('x = ' + v) + ' אינו פתרון. '
          + (l < ph.r ? 'הצד השמאלי קטן מדי, נסה ערך גדול יותר.' : 'הצד השמאלי גדול מדי, נסה ערך קטן יותר.'));
      }
    }
    ctx.draw('<g id="sc"></g><g id="tr"></g>');
    var vc = valueControl(ctx, box.querySelector('[data-sl]'), {
      min: 0, max: 12,
      get: function () { return v; },
      set: function (n) { v = n; shown = false; render(); },
      enter: check
    });
    ctx.button('בדוק בהצבה', check, { target: 'check' });
    nextBtn = ctx.button('למשוואה השנייה', function () {
      if (p === 1 || !ok[0]) return;
      p = 1; v = 2; shown = false; nextBtn.disabled = true;
      vc.sync();
      render();
      ctx.note('משוואה חדשה: ' + m('x + 7 = 12') + '. בחר ערך לפי הסדר והצב.');
    }, { ghost: true });
    nextBtn.disabled = true;
    render();
    ctx.note('הצב ערך במשוואה ' + m('3x − 4 = 14') + ' ולחץ «בדוק בהצבה». אם שני הצדדים שווים, הערך הוא פתרון.');
  }

  var steps = [
    {
      mode: 'intro',
      tA: 'אותה משוואה בשלוש דרכים',
      sub: 'משפט, מאזניים ושוויון עם נעלם. גוררים, לוחצים על הכפתורים או משתמשים במקלדת: Tab, Enter, רווח וחיצים.',
      tip: 'שלום, אני אליהו. נלמד לכתוב את אותה משוואה בשלוש דרכים, ולבדוק אותה בהצבה.',
      emoji: '🔁',
      eq: m('x + 4 = 9'),
      note: 'מספר ועוד 4 שווים 9. נבנה אותה על מאזניים ונכתוב אותה כשוויון.',
      cue: 'לחץ כדי להתחיל',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'ממשפט למאזניים ולמשוואה',
      sub: 'גוררים כיס ומשקולות אל הכפות, או משתמשים בכפתורים. במקלדת: Tab לכף, חיצים לשינוי, ואז אריחים לשוויון.',
      tip: 'בנה את המאזניים לפי המשפט, ואחר כך כתוב את המשוואה באריחים.',
      cue: 'בנה מאזניים וכתוב משוואה',
      cueDone: 'בנית וכתבת. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'מאזניים ריקים, ומתחתיהם כיס x ומשקולת אחת לגרירה אל הכפות',
      nudge: { target: 'pan', text: 'הוסף כיס x ו־4 משקולות לכף אחת, ו־9 משקולות לכף השנייה.' },
      setup: buildScene
    },
    {
      mode: 'quiz',
      tA: 'איזו משוואה מתאימה?',
      sub: 'מספר ועוד ' + m('7') + ' שווים ' + m('12') + '. איזו משוואה מתאימה?',
      tip: '«ועוד» הוא חיבור. ובאיזה צד נמצא הסכום?',
      btn: 'המשך ←',
      win: 'נכון. מילים הפכו למשוואה, והפתרון הוא ' + m('x = 5') + '.',
      wrongSay: 'קרא שוב: מה שווה למה, ומה עושים ב־«ועוד»?',
      opts: [
        { t: m('7x = 12'), f: '«ועוד» הוא חיבור ולא כפל.' },
        { t: m('x + 7 = 12'), c: true, f: '«מספר ועוד 7» הוא ' + m('x + 7') + ', והסכום ' + m('12') + '. הפתרון ' + m('x = 5') + ' כי ' + m('5 + 7 = 12') + '.' },
        { t: m('x − 7 = 12'), f: 'זה «מספר פחות 7», והמשפט אומר «ועוד».' },
        { t: m('x + 12 = 7'), f: 'הסכום ' + m('12') + ' נמצא בצד השני של השוויון, לא ' + m('7') + '.' }
      ],
      hints: ['«מספר ועוד 7» נכתב עם נעלם וחיבור.', 'מה הסכום? זה מה שנמצא אחרי סימן השוויון.']
    },
    {
      mode: 'quiz',
      tA: 'ממאזניים למשוואה',
      sub: 'על כף אחת שני כיסי ' + m('x') + ' ושלוש משקולות, ועל הכף השנייה תשע משקולות. מהי המשוואה והפתרון?',
      tip: 'ספור כמה כיסים וכמה משקולות יש בכף הראשונה.',
      btn: 'המשך ←',
      win: 'נכון. ' + m('2 · 3 + 3 = 9') + '.',
      wrongSay: 'ספור שוב: כיסים ומשקולות בכף הראשונה, ומה בכף השנייה.',
      opts: [
        { t: m('3x + 2 = 9'), f: 'מספר הכיסים הוא 2 ומספר המשקולות 3. הם התחלפו.' },
        { t: m('x + 3 = 9'), f: 'יש שני כיסים ולא אחד, ולכן ' + m('2x') + '.' },
        { t: m('2x + 9 = 3'), f: 'התשע נמצאות על הכף השנייה, לא על הראשונה.' },
        { t: m('2x + 3 = 9'), c: true, f: 'שני כיסים ועוד שלוש משקולות מול תשע, ו־' + m('x = 3') + '. בדיקה: ' + m('2 · 3 + 3 = 9') + '.' }
      ],
      hints: ['שני כיסים הם ' + m('2x') + '.', 'המשקולות הבודדות הן ' + m('+ 3') + ', והכף השנייה היא אחרי סימן השוויון.']
    },
    {
      mode: 'scene',
      tA: 'טבלת הצבה',
      sub: 'בוחרים ערך ל־x בגרירת הנקודה, בכפתורים או בחיצים, וקוראים מהטבלה מתי יש שוויון. Enter מסמן פתרון.',
      tip: 'נסה כמה ערכים וראה איזה מהם מאזן את המאזניים.',
      cue: 'נסה ערכים וסמן את הפתרון',
      cueDone: 'מצאת את הפתרון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'מאזניים שבכף אחת שני כיסים ומשקולת ובכף השנייה אחת עשרה משקולות, ומתחתם סרגל לבחירת ערך x',
      nudge: { target: 'slider', text: 'שנה את x עם החיצים או הכפתורים.' },
      setup: tableScene
    },
    {
      mode: 'quiz',
      tA: 'מילים שמתורגמות',
      sub: 'מספר שגדול ב־' + m('4') + ' מ־' + m('x') + ' שווה ' + m('15') + '. מהי המשוואה ומהו ' + m('x') + '?',
      tip: '«גדול ב־4» אומר להוסיף. ואיך מגיעים מ־15 חזרה ל־x?',
      btn: 'המשך ←',
      win: 'נכון. ' + m('11 + 4 = 15') + '.',
      wrongSay: 'חשוב: «גדול ב־4» הוא חיבור. ובדוק בהצבה.',
      opts: [
        { t: m('x − 4 = 15') + ', ' + m('x = 19'), f: 'כך כותבים «קטן ב־4». כאן המספר גדול ב־4.' },
        { t: m('4x = 15') + ', ' + m('x = 3.75'), f: '«גדול ב־4» אומר להוסיף 4, לא להכפיל. מספר שגדול ב־4 מ־' + m('x') + ' הוא ' + m('x + 4') + '.' },
        { t: m('x + 4 = 15') + ', ' + m('x = 19'), f: 'המשוואה נכונה אבל הפתרון שגוי. ' + m('19 + 4 = 23') + ', לא ' + m('15') + '. פותרים בהורדת 4 משני הצדדים.' },
        { t: m('x + 4 = 15') + ', ' + m('x = 11'), c: true, f: m('x + 4') + ' שווה ' + m('15') + ', ולכן ' + m('x = 11') + '. בדיקה: ' + m('11 + 4 = 15') + '.' }
      ],
      hints: ['בדוק כל פתרון בהצבה במשוואה.', 'איזה מספר ועוד 4 נותן 15?']
    },
    {
      mode: 'scene',
      tA: 'שלישיות של אותה משוואה',
      sub: 'מחברים משפט, מאזניים ושוויון של אותה משוואה: בוחרים כרטיס ואז כרטיס מעמודה אחרת, בלחיצה או במקלדת.',
      tip: 'חבר כל משפט עם התמונה והשוויון שלו.',
      cue: 'חבר שלוש שלישיות',
      cueDone: 'חיברת הכול נכון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, 20],
      alt: 'שלוש עמודות של כרטיסים: משפטים, מאזניים ושוויונים, שמחברים לשלישיות',
      nudge: { target: 'card', text: 'בחר כרטיס, ואז כרטיס מעמודה אחרת.' },
      setup: matchScene
    },
    {
      mode: 'quiz',
      tA: 'פעמיים מספר ועוד שלוש',
      sub: 'פעמיים מספר ועוד ' + m('3') + ' שווים ' + m('11') + '. איזו משוואה מתאימה ומהו המספר?',
      tip: 'הפעמיים חלות על המספר בלבד.',
      btn: 'המשך ←',
      win: 'נכון. ' + m('2 · 4 + 3 = 11') + '.',
      wrongSay: 'הפעמיים חלות על המספר בלבד. מה קורה ל־3?',
      opts: [
        { t: m('2(x + 3) = 11'), f: 'כאן ה־3 נכפל גם הוא. במשפט הוא נוסף אחרי הכפל.' },
        { t: m('2x − 3 = 11'), f: '«ועוד» הוא חיבור, לא חיסור.' },
        { t: m('5x = 11'), f: 'אי אפשר לחבר 2 ו־3 למקדם. 2 הוא מספר השקים ו־3 מספר המשקולות.' },
        { t: m('2x + 3 = 11'), c: true, f: 'הפעמיים על המספר ואחר כך ועוד 3. ' + m('x = 4') + ', כי ' + m('2 · 4 + 3 = 11') + '.' }
      ],
      hints: ['שני שקי x הם ' + m('2x') + '. מה מוסיפים אחר כך?', 'בדוק בהצבה ' + m('x = 4') + '.']
    },
    {
      mode: 'scene',
      tA: 'בודקים בהצבה',
      sub: 'מציבים ערך במשוואה בגרירה, בכפתורי ' + m('−1') + ' ו־' + m('+1') + ' או בחיצים, ומקישים Enter לבדיקה. עושים זאת לשתי משוואות.',
      tip: 'אם שני הצדדים שווים, המספר הוא פתרון.',
      cue: 'בדוק פתרון לכל אחת משתי המשוואות',
      cueDone: 'בדקת שתי משוואות. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'מאזניים שמציגים את ערך הצד השמאלי של המשוואה מול הצד הימני, ומתחתם סרגל לבחירת ערך x',
      nudge: { target: 'check', text: 'בחר ערך ולחץ על «בדוק בהצבה».' },
      setup: checkScene
    },
    {
      mode: 'quiz',
      tA: 'איזה ערך הוא פתרון?',
      sub: 'איזה ערך הוא פתרון של ' + m('3x − 4 = 14') + '?',
      tip: 'הצב כל ערך ובדוק אם מקבלים 14.',
      btn: 'לסיכום ←',
      win: 'נכון. ' + m('3 · 6 − 4 = 14') + '.',
      wrongSay: 'הצב את הערך במשוואה ובדוק אם מקבלים 14.',
      opts: [
        { t: m('x = 10'), f: m('3 · 10 − 4 = 26') + ', לא ' + m('14') + '.' },
        { t: m('x = 18'), f: '18 הוא ' + m('3x') + ' ולא ' + m('x') + '. ' + m('3 · 18 − 4 = 50') + '.' },
        { t: m('x = 6'), c: true, f: m('3 · 6 − 4 = 18 − 4 = 14') + '. שני הצדדים שווים.' },
        { t: m('x = 4'), f: m('3 · 4 − 4 = 8') + ', לא ' + m('14') + '. שני הצדדים לא שווים.' }
      ],
      hints: ['הצב ערך במקום x וחשב את הצד השמאלי.', 'הצד השמאלי צריך להיות שווה ל־' + m('14') + '.']
    },
    {
      mode: 'finish',
      tA: 'סיימת את שלושת הייצוגים',
      sub: 'אותה משוואה, שלושה ייצוגים, ואותו פתרון. בודקים בהצבה.',
      tip: 'כל הכבוד. עכשיו אתה יודע לעבור בין משפט, מאזניים ומשוואה.',
      cue: 'אפשר לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'מספר ועוד 4 שווים 9, וכותבים:',
      formula: m('x + 4 = 9, x = 5, 5 + 4 = 9')
    }
  ];

  window.NoamGame.boot({
    slug: 'shloshet-hayitsugim-shel-mishvaa',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'מילים למשוואה', math: 'x + 7 = 12' },
      { step: 3, name: 'מאזניים למשוואה', math: '2x + 3 = 9' },
      { step: 5, name: 'גדול ב־4', math: 'x + 4 = 15' },
      { step: 7, name: 'פעמיים מספר ועוד', math: '2x + 3 = 11' },
      { step: 9, name: 'בדיקה בהצבה', math: '3x − 4 = 14' }
    ]
  });
}());
