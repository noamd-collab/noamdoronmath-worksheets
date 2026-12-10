/**
 * חזרה בזוויות, כיתה ז׳ — an engine game.
 * Bisectors, adjacent and vertical angles, angle sum in a triangle, reading a protractor.
 * Every scene value changes through one set(): drag, on-screen buttons, keyboard.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var INK = PAL.ink, CA = PAL.dark, CB = '#c2410c', CG = '#15803d';
  var DEG = Math.PI / 180;
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function r1(n) { return Math.round(n * 10) / 10; }
  function D(n) { return m(n + '°'); }
  function pol(cx, cy, r, t) { return { x: cx + r * Math.cos(t * DEG), y: cy - r * Math.sin(t * DEG) }; }
  function pang(cx, cy, x, y) {
    var a = Math.atan2(cy - y, x - cx) / DEG;
    return a < 0 ? a + 360 : a;
  }
  function wedge(cx, cy, r, t1, span) {
    if (span <= 0) return '';
    var p = pol(cx, cy, r, t1), q = pol(cx, cy, r, t1 + span);
    return 'M' + cx + ' ' + cy + ' L' + r1(p.x) + ' ' + r1(p.y) + ' A' + r + ' ' + r + ' 0 ' + (span > 180 ? 1 : 0) + ' 0 '
      + r1(q.x) + ' ' + r1(q.y) + 'Z';
  }
  function at(el, o) {
    if (el) Object.keys(o).forEach(function (k) { el.setAttribute(k, o[k]); });
  }
  function txt(id, size, fill) {
    return '<text id="' + id + '" x="0" y="0" direction="ltr" font-family="Secular One, sans-serif" font-size="' + size
      + '" font-weight="700" fill="' + fill + '" text-anchor="middle"></text>';
  }
  function put(el, p, t) {
    if (!el) return;
    el.textContent = t;
    el.setAttribute('x', r1(clamp(p.x, 22, 380)));
    el.setAttribute('y', r1(p.y + 5));
  }
  function ln(id, c, w, dash) {
    return '<line id="' + id + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"' + (dash ? ' stroke-dasharray="7 5"' : '') + '/>';
  }
  function seg(id, x1, y1, x2, y2, c, w) {
    return '<line id="' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"/>';
  }
  function path(id, c, o) {
    return '<path id="' + id + '" fill="' + c + '" fill-opacity="' + (o || '.28') + '" stroke="' + c + '" stroke-width="2"/>';
  }
  function handleG(label, color, val) {
    return '<g id="h" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="0" aria-valuemax="180" aria-valuenow="' + val
      + '" aria-valuetext="' + val + ' מעלות" style="cursor:grab"><circle r="32" fill="transparent"/>'
      + '<circle r="11" fill="#fff" stroke="' + color + '" stroke-width="4.5"/></g>';
  }
  function trackG(y) {
    return seg('tr', 40, y, 362, y, '#94a3b8', 6);
  }
  function stepperHtml(deltas, label) {
    var neg = deltas.filter(function (d) { return d < 0; }).sort(function (x, y) { return x - y; });
    var pos = deltas.filter(function (d) { return d > 0; }).sort(function (x, y) { return x - y; });
    function btn(d) {
      return '<button type="button" data-delta="' + d + '" aria-label="' + (d < 0 ? 'הקטן' : 'הגדל') + ' את ' + label + ' ב־'
        + Math.abs(d) + ' מעלות" style="min-height:44px;min-width:44px">' + (d < 0 ? '−' : '+') + Math.abs(d) + '</button>';
    }
    return '<div class="stepper" dir="ltr" style="align-self:stretch;gap:8px"><div class="unit" dir="ltr" style="gap:5px;padding:6px 6px;flex-wrap:wrap;justify-content:center">'
      + neg.map(btn).join('')
      + '<bdi class="var math" dir="ltr" data-value="a" style="min-width:54px;color:' + CB + '" aria-live="polite"></bdi>'
      + pos.map(btn).join('') + '</div></div>';
  }
  /**
   * One value, three routes: stepper buttons, keys on the handle, pointer drag.
   * All call set(). c: v, st, lo(), hi(), pos(v), from(x, y), big, draw(v).
   */
  function ctl(ctx, box, c) {
    var h = ctx.el('h');
    var v = c.v;
    function refresh() {
      var p = c.pos(v);
      h.setAttribute('transform', 'translate(' + r1(p.x) + ' ' + r1(p.y) + ')');
      at(h, { 'aria-valuenow': v, 'aria-valuetext': v + ' מעלות', 'aria-valuemax': c.hi() });
      box.querySelector('[data-value="a"]').textContent = v + '°';
      c.draw(v);
    }
    function set(n) {
      n = r1(clamp(Math.round(n / c.st) * c.st, 0, c.hi()));
      if (n === v) return;
      v = n;
      ctx.sfx('tick');
      refresh();
    }
    box.querySelectorAll('[data-delta]').forEach(function (b) {
      b.addEventListener('click', function () { set(v + Number(b.getAttribute('data-delta'))); });
    });
    h.addEventListener('keydown', function (e) {
      var d = 0;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') d = c.st;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') d = -c.st;
      else if (e.key === 'PageUp') d = c.big;
      else if (e.key === 'PageDown') d = -c.big;
      else if (e.key === 'Home') { e.preventDefault(); set(0); return; }
      else if (e.key === 'End') { e.preventDefault(); set(c.hi()); return; }
      if (!d) return;
      e.preventDefault();
      set(v + d);
    });
    ctx.drag(ctx.svg, {
      start: function (x, y) { set(c.from(x, y)); },
      move: function (x, y) { set(c.from(x, y)); }
    });
    refresh();
    return { get: function () { return v; }, put: function (n) { v = n; refresh(); } };
  }
  function trackPos(y) { return function (v) { return { x: 40 + 322 * v / 180, y: y }; }; }
  function trackFrom(x) { return (x - 40) / 322 * 180; }
  function angFrom(cx, cy, base) {
    return function (x, y) {
      var p = pang(cx, cy, x, y);
      return (p > 270 ? 0 : p > 180 ? 180 : p) - base;
    };
  }
  /* ---------- scene 1: a bisector ---------- */
  function bisectScene(ctx) {
    var X = 201, Y = 215, R = 150, TS = [76, 130], ti = 0, ok = false, api;
    function T() { return TS[Math.min(ti, 1)]; }
    ctx.draw(path('w1', CA) + path('w2', CB)
      + seg('oa', X, Y, X + R, Y, INK, 4) + ln('oc', INK, 4) + ln('ob', CG, 4, true)
      + txt('l1', 15, CA) + txt('l2', 15, '#9a3412') + txt('tA', 15, INK) + txt('tB', 15, INK) + txt('tC', 15, INK)
      + txt('tO', 15, INK) + handleG('קרן החוצה OB. חצים משנים את הזווית ב־1', CG, 10));
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(3,1fr)"><div><b>הזווית כולה</b><span class="math" dir="ltr" data-v="t"></span></div>'
      + '<div><b>חצי ראשון</b><span class="math" dir="ltr" data-v="a" style="color:' + CA + '"></span></div>'
      + '<div><b>חצי שני</b><span class="math" dir="ltr" data-v="b" style="color:#9a3412"></span></div></div>'
      + '<div style="margin-top:8px">' + stepperHtml([-5, -1, 1, 5], 'הזווית OB') + '</div>');
    api = ctl(ctx, box, {
      v: 10, st: 1, big: 5, hi: T,
      pos: function (b) { return pol(X, Y, R, b); },
      from: angFrom(X, Y, 0),
      draw: function (b) {
        var t = T(), e = pol(X, Y, R, t), f = pol(X, Y, R, b);
        at(ctx.el('oc'), { x1: X, y1: Y, x2: r1(e.x), y2: r1(e.y) });
        at(ctx.el('ob'), { x1: X, y1: Y, x2: r1(f.x), y2: r1(f.y), stroke: 2 * b === t ? CG : CB });
        at(ctx.el('w1'), { d: wedge(X, Y, 58, 0, b) });
        at(ctx.el('w2'), { d: wedge(X, Y, 78, b, t - b) });
        put(ctx.el('l1'), pol(X, Y, 100, b / 2), b + '°');
        put(ctx.el('l2'), pol(X, Y, 100, b + (t - b) / 2), (t - b) + '°');
        put(ctx.el('tA'), { x: X + R + 14, y: Y }, 'A');
        put(ctx.el('tB'), pol(X, Y, R + 16, b), 'B');
        put(ctx.el('tC'), pol(X, Y, R + 16, t), 'C');
        put(ctx.el('tO'), { x: X - 14, y: Y + 12 }, 'O');
        box.querySelector('[data-v="t"]').textContent = t + '°';
        box.querySelector('[data-v="a"]').textContent = b + '°';
        box.querySelector('[data-v="b"]').textContent = (t - b) + '°';
        if (2 * b === t) ctx.note('שני החצאים שווים, ' + D(b) + ' כל אחד. לחץ על "אשר".', 'good');
        else {
          var s = Math.min(b, t - b), g = Math.max(b, t - b);
          ctx.note('החצי הקטן הוא ' + D(s) + ', הגדול ' + D(g) + '. הפרש ' + D(g - s) + '.');
        }
      }
    });
    ctx.button('אשר', function () {
      if (ok) return;
      var b = api.get();
      if (2 * b !== T()) { ctx.sfx('error'); return; }
      ctx.sfx('correct');
      ti += 1;
      if (ti < TS.length) {
        api.put(10);
        ctx.note('נכון! עכשיו זווית של ' + D(TS[1]) + '. מצא את החוצה שלה.', 'good');
        return;
      }
      ok = true;
      ctx.burst(20);
      ctx.solved();
      ctx.note('שתי המשימות נכונות: ' + m('76° ÷ 2 = 38°') + ' ו־' + m('130° ÷ 2 = 65°') + '.', 'good');
    });
  }
  /* ---------- scene 2: two lines cross ---------- */
  function crossScene(ctx) {
    var X = 201, Y = 105, W = [[0, 70], [70, 110], [180, 70], [250, 110]];
    var TG = [110, 70, 110], RS = ['adj', 'vert', 'vert'], n = 0, sel = null, api, i;
    var p1 = pol(X, Y, 100, 70), p2 = pol(X, Y, 100, 250), html = '';
    for (i = 0; i < 4; i += 1) html += path('q' + i, i % 2 ? CB : CA, '.25') + txt('u' + i, 16, INK);
    ctx.draw(html + seg('s1', 51, Y, 351, Y, INK, 3.5) + seg('s2', r1(p2.x), r1(p2.y), r1(p1.x), r1(p1.y), INK, 3.5)
      + trackG(235) + handleG('ערך הזווית. חצים משנים ב־1', CB, 90));
    var box = ctx.extra('<div dir="rtl" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">'
      + '<button type="button" data-r="adj" aria-pressed="false" style="min-height:44px;flex:1">צמודות: <bdi dir="ltr">180°</bdi></button>'
      + '<button type="button" data-r="vert" aria-pressed="false" style="min-height:44px;flex:1">קודקודיות: שוות</button></div>'
      + stepperHtml([-10, -1, 1, 10], 'ערך הזווית'));
    function paintR() {
      box.querySelectorAll('[data-r]').forEach(function (b) {
        var on = b.getAttribute('data-r') === sel;
        b.setAttribute('aria-pressed', String(on));
        b.style.outline = on ? '3px solid ' + CG : '';
      });
    }
    box.querySelectorAll('[data-r]').forEach(function (b) {
      b.addEventListener('click', function () { sel = b.getAttribute('data-r'); ctx.sfx('click'); paintR(); });
    });
    api = ctl(ctx, box, {
      v: 90, st: 1, big: 10, hi: function () { return 180; },
      pos: trackPos(235), from: trackFrom,
      draw: function (v) {
        for (var k = 0; k < 4; k += 1) {
          var cur = k === n + 1;
          at(ctx.el('q' + k), { d: wedge(X, Y, cur ? 62 : 50, W[k][0], W[k][1]), 'fill-opacity': cur ? '.5' : '.25' });
          put(ctx.el('u' + k), pol(X, Y, 80, W[k][0] + W[k][1] / 2), k === 0 ? '70°' : k <= n ? W[k][1] + '°' : cur ? v + '°' : '?');
        }
        ctx.caption(n < 3 ? 'הזווית המסומנת: ' + m(v + '°') : '');
      }
    });
    ctx.button('אשר', function () {
      if (n > 2) return;
      var v = api.get();
      if (v !== TG[n]) {
        ctx.sfx('error');
        ctx.note(D(v) + ' לא נכון. ממול = קודקודית = שווה. ליד על אותו ישר = צמודה = ' + m('180°') + ' פחות.');
        return;
      }
      if (sel !== RS[n]) {
        ctx.sfx('error');
        ctx.note(sel ? 'הערך נכון, אבל הנימוק לא. ממול = קודקודית = שווה. ליד על אותו ישר = צמודה.' : 'הערך נכון. עכשיו בחר נימוק.');
        return;
      }
      ctx.sfx('correct');
      n += 1;
      sel = null;
      paintR();
      api.put(90);
      if (n === 3) {
        ctx.burst(20);
        ctx.solved();
        ctx.note('צמודה ' + D(110) + ', קודקודית ' + D(70) + ', וקודקודית לצמודה ' + D(110) + '.', 'good');
      } else ctx.note('נכון! ממשיכים לזווית הבאה.', 'good');
    });
  }
  /* ---------- scene 3: a bisector inside a chain on a line ---------- */
  function chainScene(ctx) {
    var X = 201, Y = 215, R = 150, st = 0, api;
    ctx.draw(path('p0', '#64748b', '.2') + path('p2', '#64748b', '.2') + path('pm', CA) + path('pn', CB)
      + seg('b0', X - R, Y, X + R, Y, INK, 4) + ln('r1', INK, 3) + ln('r2', INK, 3) + ln('rb', CG, 4, true)
      + txt('l0', 15, INK) + txt('l2', 15, INK) + txt('lm', 15, CA) + txt('ln', 15, '#9a3412')
      + handleG('קרן הגבול. חצים משנים בחצי מעלה', CG, 10));
    var e1 = pol(X, Y, R, 65), e2 = pol(X, Y, R, 140);
    at(ctx.el('r1'), { x1: X, y1: Y, x2: r1(e1.x), y2: r1(e1.y) });
    at(ctx.el('r2'), { x1: X, y1: Y, x2: r1(e2.x), y2: r1(e2.y) });
    at(ctx.el('p0'), { d: wedge(X, Y, 60, 0, 65) });
    at(ctx.el('p2'), { d: wedge(X, Y, 60, 140, 40) });
    var box = ctx.extra(stepperHtml([-10, -1, -0.5, 0.5, 1, 10], 'הזווית'));
    api = ctl(ctx, box, {
      v: 10, st: 0.5, big: 5, hi: function () { return st ? 75 : 115; },
      pos: function (v) { return pol(X, Y, R, 65 + v); },
      from: angFrom(X, Y, 65),
      draw: function (v) {
        var f = pol(X, Y, R, 65 + v);
        at(ctx.el('rb'), { x1: X, y1: Y, x2: r1(f.x), y2: r1(f.y) });
        at(ctx.el('pm'), { d: wedge(X, Y, 80, 65, v), fill: st ? CA : CB, stroke: st ? CA : CB });
        at(ctx.el('pn'), { d: st ? wedge(X, Y, 100, 65 + v, 75 - v) : '' });
        put(ctx.el('l0'), pol(X, Y, 92, 32), '65°');
        put(ctx.el('l2'), pol(X, Y, 92, 160), '40°');
        put(ctx.el('lm'), pol(X, Y, 112, 65 + v / 2), v + '°');
        put(ctx.el('ln'), pol(X, Y, 128, 65 + v + (75 - v) / 2), st ? r1(75 - v) + '°' : '');
        if (!st) {
          ctx.caption(m('65° + ' + v + '° + 40° = ' + r1(105 + v) + '°'));
          ctx.note(105 + v === 180 ? 'הסכום ' + D(180) + ' — הקרן במקום. לחץ על "אשר".' : 'הסכום ' + D(r1(105 + v)) + '. על קו ישר צריך ' + D(180) + '.', 105 + v === 180 ? 'good' : '');
        } else {
          ctx.caption(m(v + '° + ' + r1(75 - v) + '° = 75°'));
          ctx.note(2 * v === 75 ? 'שני החצאים שווים, ' + D(37.5) + ' כל אחד. לחץ על "אשר".' : 'החצי הקטן ' + D(r1(Math.min(v, 75 - v))) + ', הגדול ' + D(r1(Math.max(v, 75 - v))) + '. הפרש ' + D(r1(Math.abs(75 - 2 * v))) + '.', 2 * v === 75 ? 'good' : '');
        }
      }
    });
    ctx.button('אשר', function () {
      var v = api.get();
      if (st > 1) return;
      if (st === 0) {
        if (v !== 75) { ctx.sfx('error'); return; }
        ctx.sfx('correct');
        st = 1;
        api.put(20);
        ctx.note('נכון: ' + m('180° − 40° − 65° = 75°') + '. עכשיו חוצה מחלק את ' + D(75) + ' לשני חצאים שווים. עוצרים ב־' + D(37.5) + '.', 'good');
        return;
      }
      if (2 * v !== 75) { ctx.sfx('error'); return; }
      st = 2;
      ctx.sfx('correct');
      ctx.burst(20);
      ctx.solved();
      ctx.note(m('75° ÷ 2 = 37.5°') + '. ערך עשרוני מותר כאן.', 'good');
    });
  }
  /* ---------- scene 4: the triangle ---------- */
  function triScene(ctx) {
    var Y0 = 200, st = 0, api;
    function tri(a, b, x0, w) {
      var L = w * Math.sin(b * DEG) / Math.sin((180 - a - b) * DEG);
      return { A: { x: x0, y: Y0 }, B: { x: x0 + w, y: Y0 }, C: { x: x0 + L * Math.cos(a * DEG), y: Y0 - L * Math.sin(a * DEG) }, L: L };
    }
    ctx.draw(path('tp', PAL.main, '.12') + path('wa', CA) + path('wb', CB) + path('wc', CG, '.35') + ln('bd', CG, 3, true)
      + txt('t1', 15, CA) + txt('t2', 15, '#9a3412') + txt('t3', 17, CG) + trackG(248)
      + handleG('הזווית השלישית. חצים משנים ב־1', CG, 90));
    var box = ctx.extra(stepperHtml([-10, -1, 1, 10], 'הזווית השלישית'));
    api = ctl(ctx, box, {
      v: 90, st: 1, big: 10, hi: function () { return 180; },
      pos: trackPos(248), from: trackFrom,
      draw: function (v) {
        var P = st ? tri(30, 50, 76, 250) : tri(52, 71, 100, 200), A = P.A, B = P.B, C = P.C;
        at(ctx.el('tp'), { d: 'M' + r1(A.x) + ' ' + A.y + ' L' + r1(B.x) + ' ' + B.y + ' L' + r1(C.x) + ' ' + r1(C.y) + 'Z' });
        if (!st) {
          at(ctx.el('wa'), { d: wedge(A.x, A.y, 34, 0, 52) });
          at(ctx.el('wb'), { d: wedge(B.x, B.y, 34, 109, 71) });
          at(ctx.el('wc'), { d: wedge(C.x, C.y, 30, 232, v) });
          at(ctx.el('bd'), { x1: 0, y1: 0, x2: 0, y2: 0 });
          put(ctx.el('t1'), pol(A.x, A.y, 52, 20), '52°');
          put(ctx.el('t2'), pol(B.x, B.y, 52, 145), '71°');
          put(ctx.el('t3'), { x: C.x, y: C.y - 14 }, v + '°');
          ctx.caption(m('52° + 71° + ' + v + '° = ' + (123 + v) + '°'));
          ctx.note(123 + v === 180 ? 'הסכום ' + D(180) + '. לחץ על "אשר".' : 'הסכום ' + D(123 + v) + '. סכום זוויות המשולש תמיד ' + D(180) + '.', 123 + v === 180 ? 'good' : '');
        } else {
          var ad = P.L * Math.sin(50 * DEG) / Math.sin(100 * DEG), d = A.x + ad;
          at(ctx.el('wa'), { d: wedge(A.x, A.y, 34, 0, 30) });
          at(ctx.el('wb'), { d: wedge(C.x, C.y, 34, 210, 50) });
          at(ctx.el('wc'), { d: wedge(d, Y0, 30, 180 - v, v) });
          at(ctx.el('bd'), { x1: r1(C.x), y1: r1(C.y), x2: r1(d), y2: Y0 });
          put(ctx.el('t1'), pol(A.x, A.y, 52, 12), '30°');
          put(ctx.el('t2'), { x: C.x, y: C.y - 14 }, '100° = 50° + 50°');
          put(ctx.el('t3'), { x: d, y: Y0 + 20 }, v + '°');
          ctx.caption(m('30° + 50° + ' + v + '° = ' + (80 + v) + '°'));
          ctx.note(80 + v === 180 ? 'הסכום ' + D(180) + '. לחץ על "אשר".' : 'BD חוצה את ' + D(100) + ', לכן ' + m('∠ABD = 50°') + '. הסכום עכשיו ' + D(80 + v) + '.', 80 + v === 180 ? 'good' : '');
        }
      }
    });
    ctx.button('אשר', function () {
      var v = api.get();
      if (st > 1) return;
      if (v !== (st ? 100 : 57)) { ctx.sfx('error'); return; }
      ctx.sfx('correct');
      if (!st) {
        st = 1;
        api.put(90);
        ctx.note('נכון: ' + m('180° − 52° − 71° = 57°') + '. עכשיו BD חוצה את ' + m('∠B = 100°') + ', וצריך למצוא את ' + m('∠ADB') + '.', 'good');
        return;
      }
      st = 2;
      ctx.burst(20);
      ctx.solved();
      ctx.note(m('180° − 30° − 50° = 100°') + '.', 'good');
    });
  }
  function o(t, f, c) { return c ? { t: t, f: f, c: true } : { t: t, f: f }; }
  function quiz(a) {
    a.mode = 'quiz';
    a.btn = a.btn || 'המשך ←';
    return a;
  }
  var HOW = 'גרור את הידית, לחץ על כפתורי הפלוס והמינוס, או השתמש בחצים במקלדת (Tab לידית, PageUp ו־PageDown לקפיצה), ואשר.';
  var steps = [
    {
      mode: 'intro', tA: 'חזרה בזוויות', sub: 'חוצה זווית, זוויות צמודות וקודקודיות, וסכום זוויות במשולש.',
      tip: 'שלום, אני אליהו. נחזור על זוויות, ובכל צעד נגיד איזה קשר מצדיק אותו.',
      emoji: '📐', eq: m('α + β = 180°'),
      note: 'חוצה זווית מחלק אותה לשני חצאים. צמודות על ישר מסתכמות ב־' + m('180°') + ', קודקודיות שוות, ובמשולש הסכום ' + m('180°') + '. הכול עובד בגרירה, בכפתורים או במקלדת.',
      cue: 'לחץ כדי להתחיל', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'חוצים זווית', sub: HOW,
      tip: 'חוצה מחלק את הזווית לשני חצאים שווים. הזז את OB עד ששני החצאים שווים.',
      cue: 'הזז את OB ולחץ על "אשר"', cueDone: 'שני החוצים נמצאו. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 250], setup: bisectScene,
      alt: 'זווית AOC עם שוק אופקי ימני וקרן עליונה, וקרן חוצה OB מקווקוות עם ידית. שני החצאים צבועים בכחול ובכתום'
    },
    quiz({
      tA: 'חצי מהזווית',
      sub: 'הקרן OB חוצה את ' + m('∠AOC = 84°') + '. כמה מעלות ' + m('∠AOB') + '?',
      tip: 'חוצה מחלק את הזווית לשני חצאים שווים.',
      win: 'נכון. 84° ÷ 2 = 42°.', wrongSay: 'חוצה מחלק לשני חצאים שווים. מה חצי מ־' + m('84°') + '?',
      opts: [
        o(D(84), 'זו הזווית כולה, לא החצי.'),
        o(D(96), 'חוצה זווית מחלק לשני חצאים שווים. ' + D(96) + ' היא הצמודה: ' + m('180° − 84°') + '.'),
        o(D(42), 'נכון: ' + m('84° ÷ 2 = 42°') + '. כל חצי ' + D(42) + '.', true),
        o(D(168), 'כפלת במקום לחלק. ' + D(168) + ' גדולה מהזווית כולה.')
      ],
      hints: ['חוצה יוצר שני חצאים שווים.', 'חלק את ' + D(84) + ' ב־2.', m('84° ÷ 2') + '.']
    }),
    {
      mode: 'scene', tA: 'שני ישרים נחתכים', sub: 'מלא שלוש זוויות, ובכל אחת בחר נימוק. ' + HOW,
      tip: 'ממול = קודקודית = שווה. ליד על אותו ישר = צמודה = ' + m('180°') + ' פחות.',
      cue: 'הצב ערך, בחר נימוק ואשר', cueDone: 'שלוש הזוויות נכונות. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 260], setup: crossScene,
      alt: 'שני ישרים נחתכים. אחת הזוויות היא 70 מעלות, ושלוש האחרות מסומנות בסימן שאלה. מתחת יש פס עם ידית ערך'
    },
    quiz({
      tA: 'חוצה לצמודה',
      sub: 'שני ישרים נחתכים. זווית אחת היא ' + D(68) + '. הזווית הצמודה לה מחולקת לשניים בחוצה. כמה כל חצי?',
      tip: 'קודם מצא את הצמודה, ואז חצה אותה.',
      win: 'נכון. 180° − 68° = 112°, וחצי הוא 56°.', wrongSay: 'חפש קודם את הצמודה, ורק אחר כך חצה.',
      opts: [
        o(D(34), 'חילקת את ' + D(68) + ' לשניים, אבל החוצה הוא של הצמודה ' + D(112) + '.'),
        o(D(112), 'זו הצמודה, אבל לא חילקת אותה לשניים.'),
        o(D(124), 'חיברת ' + m('68° + 56°') + ', וזה לא קשר בין הזוויות.'),
        o(D(56), 'נכון: ' + m('180° − 68° = 112°') + ', וחצי: ' + D(56) + '.', true)
      ],
      hints: ['צמודות על ישר מסתכמות ב־' + D(180) + '.', 'הצמודה היא ' + m('180° − 68°') + '.', 'חצה את ' + D(112) + '.']
    }),
    {
      mode: 'scene', tA: 'חוצה בתוך שרשרת', sub: 'על קו ישר שלוש זוויות סמוכות: ' + D(65) + ', זווית חסרה ו־' + D(40) + '. ' + HOW,
      tip: 'שלוש הזוויות על ישר מסתכמות ב־' + m('180°') + '. אחר כך חצה את החסרה, בצעדים של חצי מעלה.',
      cue: 'מצא את החסרה, אשר, וחצה אותה', cueDone: 'שני הערכים נכונים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 250], setup: chainScene,
      alt: 'קו ישר ושתי קרניים קבועות, זווית של 65 מעלות מימין וזווית של 40 מעלות משמאל, ובאמצע קרן גבול עם ידית שיוצרת את הזווית החסרה'
    },
    quiz({
      tA: 'הזווית השלישית',
      sub: 'במשולש שתי זוויות הן ' + D(48) + ' ו־' + D(67) + '. כמה הזווית השלישית?',
      tip: 'סכום זוויות משולש הוא ' + D(180) + '.',
      win: 'נכון. 180° − 115° = 65°.', wrongSay: 'חסר את סכום שתי הזוויות מ־' + D(180) + '.',
      opts: [
        o(D(115), m('48° + 67° = 115°') + ' הוא סכום שתי זוויות. לא חיסרת אותו מ־' + D(180) + '.'),
        o(D(245), 'חיסרת מ־' + D(360) + '. במשולש הסכום ' + D(180) + '; ' + D(360) + ' הוא סיבוב שלם או מרובע.'),
        o(D(132), 'חיסרת רק ' + D(48) + ' מ־' + D(180) + '. יש עוד זווית ' + D(67) + '.'),
        o(D(65), 'נכון: ' + m('48° + 67° = 115°') + ', ' + m('180° − 115° = 65°') + '.', true)
      ],
      hints: ['במשולש הסכום ' + D(180) + '.', 'חבר קודם את שתי הנתונות.', m('180° − 115°') + '.']
    }),
    {
      mode: 'scene', tA: 'משולש וחוצה', sub: 'מצא את הזווית החסרה במשולש, ואז בתוך משולש עם חוצה. ' + HOW,
      tip: 'סכום זוויות המשולש תמיד ' + m('180°') + '. הקשת הירוקה מראה את הערך שבחרת.',
      cue: 'הצב את הזווית החסרה ולחץ על "אשר"', cueDone: 'שני המשולשים נפתרו. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 270], setup: triScene,
      alt: 'משולש עם שתי זוויות נתונות וזווית חסרה, וקשת ירוקה שמראה את הערך שנבחר. מתחת פס עם ידית. בשלב השני משולש עם חוצה מקווקו'
    },
    quiz({
      tA: 'חוצה במשולש',
      sub: 'במשולש ABC הזווית ב־B היא ' + D(100) + ', ו־BD חוצה אותה. הזווית ב־A היא ' + D(30) + '. כמה ' + m('∠ADB') + ' במשולש ABD?',
      tip: 'קודם חצה את הזווית ב־B, ואז סכום המשולש ABD.',
      win: 'נכון. 180° − 30° − 50° = 100°.', wrongSay: 'במשולש ABD יש ' + D(30) + ' ו־' + D(50) + '. מה נשאר?',
      opts: [
        o(D(80), 'חיסרת ' + D(100) + ' מ־' + D(180) + ': השתמשת בזווית כולה במקום בחצי.'),
        o(D(50), 'זו ' + m('∠ABD') + '. שאלו על ' + m('∠ADB') + '.'),
        o(D(100), 'נכון: ' + m('∠ABD = 50°') + ', ו־' + m('180° − 30° − 50° = 100°') + '.', true),
        o(D(130), 'חיסרת רק ' + D(50) + ' מ־' + D(180) + '. חסרה גם הזווית ' + D(30) + '.')
      ],
      hints: ['BD חוצה את ' + D(100) + '.', m('∠ABD = 50°') + '.', m('180° − 30° − 50°') + '.']
    }),
    quiz({
      tA: 'קוראים במד זווית',
      sub: 'השוק של הזווית בצד שמאל, והקרן מראה ' + D(112) + ' בסקאלה שה־0 שלה בצד ימין. כמה מעלות הזווית?',
      tip: 'קוראים מהסקאלה שה־0 שלה על השוק. בשתי הסקאלות הסכום ' + D(180) + '.',
      btn: 'לסיכום ←',
      win: 'נכון. 180° − 112° = 68°.', wrongSay: 'הסקאלה שהוצגה מתחילה בצד ימין, אבל השוק בצד שמאל.',
      opts: [
        o(D(22), 'חיסרת ' + D(90) + ' מ־' + D(112) + '. צריך להשלים ל־' + D(180) + '.'),
        o(D(68), 'נכון: ' + m('180° − 112° = 68°') + '. קוראים מהסקאלה שה־0 שלה על השוק.', true),
        o(D(112), 'זה הערך בסקאלה שה־0 שלה לא על השוק.'),
        o(D(78), m('180° − 112°') + ' הוא ' + D(68) + ', לא ' + D(78) + '. בדוק את החיסור.')
      ],
      hints: ['איפה ה־0 על השוק?', 'הסקאלות משלימות ל־' + D(180) + '.', m('180° − 112°') + '.']
    }),
    {
      mode: 'finish', tA: 'סיימת את החזרה', sub: 'חצית, השלמת ופתרת בעזרת קשרים בין זוויות.',
      tip: 'כל הכבוד. בכל שרשרת אמרנו איזה קשר מצדיק כל צעד.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'חוצה מחלק זווית לחצי. צמודות, קודקודיות ומשולש:',
      formula: m('α + β = 180°') + ' · ' + m('α = β') + ' · ' + m('α + β + γ = 180°')
    }
  ];
  window.NoamGame.boot({
    slug: 'angles-review-grade7',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'חוצה זווית', math: '84° ÷ 2 = 42°' },
      { step: 4, name: 'צמודה וחוצה', math: '180° − 68° = 112°' },
      { step: 6, name: 'סכום זוויות במשולש', math: '180° − 115° = 65°' },
      { step: 8, name: 'חוצה בתוך משולש', math: '180° − 30° − 50° = 100°' },
      { step: 9, name: 'קריאה במד זווית', math: '180° − 112° = 68°' }
    ]
  });
}());
