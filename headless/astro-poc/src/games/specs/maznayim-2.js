/** משחק המשוואות בשני שלבים: אותה פעולה בשני האגפים, סוגריים, ובדיקה בהצבה. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var INK = PAL.ink, MAIN = PAL.main, SOFT = PAL.soft, LINE = PAL.line;
  var WARM = PAL.warm, WARM_SOFT = PAL.warmSoft, GOOD = PAL.good;
  var BAD = '#b91c1c', MUTED = '#475569';

  var W = 402, H = 290, PX = 201, PY = 88, BEAM = 110, STR = 76;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function ns(n) { return String(n); }

  function sideText(bags, units) {
    var parts = [];
    if (bags > 0) parts.push((bags > 1 ? bags : '') + 'x');
    if (units > 0) parts.push(ns(units));
    return parts.length ? parts.join(' + ') : '0';
  }
  function eqText(md) { return sideText(md.lb, md.lu) + ' = ' + sideText(md.rb, md.ru); }


  function bagItem(x, y) {
    return '<rect x="' + x + '" y="' + y + '" width="26" height="22" rx="8" fill="' + WARM_SOFT
      + '" stroke="' + WARM + '" stroke-width="1.8"/>'
      + '<path d="M' + (x + 8.5) + ' ' + (y + 6.5) + ' l9 9 m0 -9 l-9 9" stroke="' + INK
      + '" stroke-width="2.4" stroke-linecap="round" fill="none"/>';
  }
  function unitItem(x, y) {
    return '<rect x="' + x + '" y="' + y + '" width="11" height="11" rx="2" fill="' + MAIN
      + '" stroke="' + INK + '" stroke-width="0.8"/>';
  }

  function layoutPan(bags, units, bagSlot) {
    var bagCols = bags > 0 ? Math.min(bags, 3) : (bagSlot ? 1 : 0);
    var bagW = bagCols ? bagCols * 29 - 3 : 0;
    var gap = bagW ? 10 : 0;
    var perRow = Math.max(1, Math.floor((154 - bagW - gap + 2) / 13));
    var unitCols = units > 0 ? Math.min(units, perRow) : 2;
    var unitW = unitCols * 13 - 2;
    var bx = -77;
    var ux = bagW ? bx + bagW + gap : -unitW / 2;
    var split = bagW ? bx + bagW + gap / 2 : -80;
    var bagHtml = '', unitHtml = '', i;
    for (i = 0; i < bags; i++) {
      bagHtml += bagItem(bx + (i % 3) * 29, -3 - 22 - Math.floor(i / 3) * 25);
    }
    for (i = 0; i < units; i++) {
      unitHtml += unitItem(ux + (i % perRow) * 13, -3 - 11 - Math.floor(i / perRow) * 13);
    }
    return {
      bagHtml: bagHtml, unitHtml: unitHtml,
      bagRect: { x: -80, y: -62, w: split + 80, h: 64 },
      unitRect: { x: split, y: -62, w: 80 - split, h: 64 }
    };
  }

  function handleMarkup(side, kind, focusable) {
    var id = side + kind;
    if (!focusable) return '<g id="d' + id + '"></g>';
    return '<g id="h' + id + '" tabindex="0" role="slider" aria-label="" aria-valuemin="0" aria-valuemax="1"'
      + ' aria-valuenow="0">'
      + '<rect id="r' + id + '" fill="transparent" rx="8" style="cursor:grab"></rect>'
      + '<g id="d' + id + '" style="pointer-events:none;cursor:default"></g></g>';
  }
  function panMarkup(side, bagHandles) {
    return '<g id="pan' + side + '">'
      + '<path d="M0 0 L-75 ' + STR + ' M0 0 L75 ' + STR + '" stroke="' + LINE + '" stroke-width="2" fill="none"/>'
      + '<rect x="-80" y="' + STR + '" width="160" height="8" rx="4" fill="' + MAIN + '"/>'
      + '<g transform="translate(0 ' + STR + ')">'
      + handleMarkup(side, 'b', bagHandles) + handleMarkup(side, 'u', true)
      + '</g></g>';
  }

  function makeBalance(ctx, bagHandles) {
    ctx.draw('<rect x="151" y="268" width="100" height="8" rx="4" fill="' + INK + '"/>'
      + '<rect x="196" y="' + PY + '" width="10" height="182" rx="3" fill="' + INK + '"/>'
      + '<line id="beam" x1="91" y1="' + PY + '" x2="311" y2="' + PY + '" stroke="' + INK
      + '" stroke-width="8" stroke-linecap="round"/>'
      + panMarkup('L', bagHandles) + panMarkup('R', bagHandles)
      + '<circle cx="' + PX + '" cy="' + PY + '" r="9" fill="' + WARM + '" stroke="' + INK + '" stroke-width="2"/>');
    var api = { meta: {} };
    function put(id, html) { var e = ctx.el(id); if (e) e.innerHTML = html; }
    function rectOf(id, r, empty) {
      var e = ctx.el(id);
      if (!e) return;
      e.setAttribute('x', r.x); e.setAttribute('y', r.y);
      e.setAttribute('width', r.w); e.setAttribute('height', r.h);
      e.setAttribute('stroke', empty ? LINE : 'none');
      e.setAttribute('stroke-width', '1.6');
      e.setAttribute('stroke-dasharray', empty ? '4 3' : '0');
    }
    function aria(id, label, now, lo, hi) {
      var e = ctx.el(id);
      if (!e) return;
      e.setAttribute('aria-label', label);
      e.setAttribute('aria-valuemin', lo);
      e.setAttribute('aria-valuemax', hi);
      e.setAttribute('aria-valuenow', now);
    }
    function fillPan(side, bags, units) {
      var pan = layoutPan(bags, units, bagHandles);
      put('d' + side + 'b', pan.bagHtml);
      put('d' + side + 'u', pan.unitHtml);
      if (bagHandles) rectOf('r' + side + 'b', pan.bagRect, bags === 0);
      rectOf('r' + side + 'u', pan.unitRect, units === 0);
      var name = side === 'L' ? 'הכף השמאלית' : 'הכף הימנית';
      var mt = api.meta;
      aria('h' + side + 'u', 'משקולות יחידה ב' + name + ': ' + units
        + '. חץ שמאלה או למטה מוריד משקולת משני הצדדים, חץ ימינה או למעלה מוסיף משקולת לשני הצדדים',
      units, mt[side + 'u'] ? mt[side + 'u'][0] : 0, mt[side + 'u'] ? mt[side + 'u'][1] : units);
      if (bagHandles) {
        aria('h' + side + 'b', 'שקי איקס ב' + name + ': ' + bags
          + '. חץ שמאלה או למטה מוריד איקס אחד משני הצדדים, חץ ימינה או למעלה מחזיר איקס אחד לשני הצדדים',
        bags, mt[side + 'b'] ? mt[side + 'b'][0] : 0, mt[side + 'b'] ? mt[side + 'b'][1] : bags);
      }
    }
    api.set = function (md, angle) {
      var a = (angle || 0) * Math.PI / 180;
      var dx = BEAM * Math.cos(a), dy = BEAM * Math.sin(a);
      var lx = PX - dx, ly = PY + dy, rx = PX + dx, ry = PY - dy;
      var beam = ctx.el('beam');
      beam.setAttribute('x1', lx); beam.setAttribute('y1', ly);
      beam.setAttribute('x2', rx); beam.setAttribute('y2', ry);
      ctx.el('panL').setAttribute('transform', 'translate(' + lx + ' ' + ly + ')');
      ctx.el('panR').setAttribute('transform', 'translate(' + rx + ' ' + ry + ')');
      fillPan('L', md.lb, md.lu);
      fillPan('R', md.rb, md.ru);
    };
    return api;
  }

  function wireHandle(ctx, id, act) {
    var handle = ctx.el('h' + id), body = ctx.el('d' + id);
    if (!handle || !body) return;
    handle.addEventListener('keydown', function (event) {
      var dir = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
      if (!dir) return;
      event.preventDefault();
      act(dir);
    });
    var sx = 0, sy = 0, mx = 0, my = 0;
    ctx.drag(handle, {
      start: function (x, y) { sx = x; sy = y; mx = 0; my = 0; },
      move: function (x, y) {
        mx = x - sx; my = y - sy;
        body.setAttribute('transform', 'translate(' + mx + ' ' + my + ')');
      },
      end: function () {
        body.removeAttribute('transform');
        if (Math.hypot(mx, my) > 30) act(-1);
      }
    });
  }

  function stepperHtml(units) {
    return '<div class="stepper" dir="ltr">' + units.map(function (u) {
      return '<div class="unit" dir="ltr">'
        + '<button type="button" dir="ltr" id="' + u.id + 'Minus" aria-label="' + u.minus + '">\u2212' + u.sym + '</button>'
        + '<span dir="rtl" style="font:700 13px Heebo,sans-serif;color:' + INK + '">' + u.label + '</span>'
        + '<button type="button" dir="ltr" id="' + u.id + 'Plus" aria-label="' + u.plus + '">+' + u.sym + '</button></div>';
    }).join('') + '</div>';
  }

  function inactive(btn, off) {
    if (off) { btn.setAttribute('aria-disabled', 'true'); btn.style.opacity = '0.55'; }
    else { btn.removeAttribute('aria-disabled'); btn.style.opacity = ''; }
  }

  /* ---------- scenes 1 and 3: one balance scene, a x + b = d x + c ---------- */
  function balanceScene(a, b, d, c) {
    return function (ctx) {
      var n = a - d, sol = (c - b) / n, r = 0, k = 0, divided = false, done = false, locked = false;
      var bal = makeBalance(ctx, d > 0);
      bal.meta = { Lb: [n, a], Rb: [0, d], Lu: [0, b + 3], Ru: [c - b, c + 3] };
      var U = { id: 's1u', sym: '1', label: 'משני הצדדים', minus: 'הורד משקולת יחידה אחת משני הצדדים', plus: 'הוסף משקולת יחידה אחת לשני הצדדים' };
      var X = { id: 's1x', sym: 'x', label: 'משני הצדדים', minus: 'הורד איקס אחד משני הצדדים', plus: 'החזר איקס אחד לשני הצדדים' };
      var strip = ctx.extra(stepperHtml(d ? [X, U] : [U]));
      var uMinus = strip.querySelector('#s1uMinus'), uPlus = strip.querySelector('#s1uPlus');
      var xMinus = strip.querySelector('#s1xMinus'), xPlus = strip.querySelector('#s1xPlus');
      ctx.register('s1uMinus', uMinus);

      function model() {
        return divided ? { lb: 1, lu: 0, rb: 0, ru: sol } : { lb: a - r, lu: b - k, rb: d - r, ru: c - k };
      }
      function show(angle) {
        var md = model();
        bal.set(md, angle || 0);
        ctx.caption(m(eqText(md)));
        uMinus.disabled = divided || k >= b;
        uPlus.disabled = divided || k <= -3;
        if (d) { xMinus.disabled = divided || r >= d; xPlus.disabled = divided || r <= 0; }
        inactive(divBtn, divided || r < d || md.lu > 0);
      }
      function wobble() {
        ctx.tween(450, function (l) { bal.set(model(), 3 * Math.sin(l * Math.PI * 3) * (1 - l)); })
          .then(function () { show(0); });
      }
      function act(isX, dir) {
        if (locked) return;
        if (divided) {
          ctx.sfx('error');
          ctx.note('אחרי החילוק המשוואה היא ' + m('x = ' + sol) + '. כדי לנסות דרך אחרת לחץ על "התחל מחדש".');
          return;
        }
        var lo = isX ? 0 : -3, hi = isX ? d : b, next = (isX ? r : k) - dir;
        if (next > hi || next < lo) {
          ctx.sfx('error');
          ctx.note(next > hi ? (isX ? 'בצד הימני כבר אין ' + m('x') + ' להוריד.' : 'בצד השמאלי כבר אין יחידות להוריד.')
            : 'זה מספיק. מורידים, לא מוסיפים.');
          return;
        }
        if (isX) r = next; else k = next;
        ctx.sfx('tick');
        ctx.note((dir < 0 ? 'הורדת ' : 'הוספת ') + m(isX ? 'x' : '1') + (dir < 0 ? ' משני הצדדים' : ' לשני הצדדים')
          + ' והמאזניים נשארו ישרים: ' + m(eqText(model())) + '.');
        wobble();
      }
      uMinus.addEventListener('click', function () { act(false, -1); });
      uPlus.addEventListener('click', function () { act(false, 1); });
      wireHandle(ctx, 'Lu', function (dir) { act(false, dir); });
      wireHandle(ctx, 'Ru', function (dir) { act(false, dir); });
      if (d) {
        xMinus.addEventListener('click', function () { act(true, -1); });
        xPlus.addEventListener('click', function () { act(true, 1); });
        wireHandle(ctx, 'Lb', function (dir) { act(true, dir); });
        wireHandle(ctx, 'Rb', function (dir) { act(true, dir); });
        ctx.button('הורד ' + m(d + 'x') + ' משני הצדדים', function () {
          if (locked) return;
          if (r === d) { ctx.note('כבר הורדנו ' + m(d + 'x') + '. עכשיו מורידים את היחידות.'); return; }
          if (divided) { act(true, -1); return; }
          r = d;
          ctx.sfx('click');
          ctx.note('הורדנו את הקבוצה הקטנה, ' + m(d + 'x') + ', משני הצדדים: ' + m(eqText(model())) + '.');
          wobble();
        }, { id: 'rm2x', target: 'rm2x' });
      }
      var divBtn = ctx.button(m('\u00F7' + n) + ' לשני הצדדים', function () {
        if (locked || divided) return;
        var md = model();
        ctx.sfx(r < d || md.lu > 0 ? 'error' : 'click');
        if (r < d) {
          ctx.note('עדיין יש ' + m('x') + ' בשני האגפים. במסלול הזה נוח קודם להוריד ' + m(d + 'x') + ' משני הצדדים, ואחר כך את היחידות.');
        } else if (md.lu > 0) {
          ctx.note('אם מחלקים עכשיו, צריך לחלק כל איבר, גם את ' + m(ns(md.lu)) + '. במסלול הזה נוח קודם להוריד את היחידות.');
        } else {
          divided = true;
          ctx.note('חילקנו את שני הצדדים ב־' + m(ns(n)) + ': ' + m(n + 'x \u00F7 ' + n + ' = x') + ' ו־' + m((c - b) + ' \u00F7 ' + n + ' = ' + sol)
            + '. נשאר ' + m('x = ' + sol) + '. עכשיו לחץ על "בדוק פתרון".');
          wobble();
        }
      }, { id: 'divBtn', ghost: true });
      ctx.button('בדוק פתרון', function () {
        var md = model();
        if (!divided) {
          ctx.sfx('error');
          ctx.note(r < d ? 'עדיין יש ' + m('x') + ' בשני האגפים. הורד את ' + m(d + 'x') + ' משני הצדדים.'
            : md.lu > 0 ? 'נשארו ' + m(ns(md.lu)) + ' יחידות ליד ה־' + m('x') + '. הורד אותן משני הצדדים.'
              : 'נשאר ' + m(n + 'x = ' + (c - b)) + '. עוד צעד: חלק את שני הצדדים ב־' + m(ns(n)) + '.');
          return;
        }
        ctx.sfx('correct');
        ctx.note('מציבים ' + m('x = ' + sol) + ' במקור: ' + m(a + ' \u00B7 ' + sol + ' + ' + b + ' = ' + (a * sol + b)) + ' ו־'
          + (d ? m(d + ' \u00B7 ' + sol + ' + ' + c + ' = ' + (d * sol + c)) : m(ns(c))) + '. שני הצדדים שווים, הפתרון נכון.', 'good');
        if (!done) {
          done = true;
          ctx.burst(18);
          ctx.say('הורדת, חילקת ובדקת, וכל צעד היה לשני הצדדים.', { mood: 'happy', attn: true });
          ctx.solved();
        }
      }, { id: 'chkBtn' });
      if (d) {
        ctx.button('נסה להוריד x מצד אחד בלבד', function () {
          if (locked || divided) return;
          var md = model(), tmp = { lb: md.lb - 1, lu: md.lu, rb: md.rb, ru: md.ru };
          locked = true;
          ctx.busy(true);
          ctx.sfx('error');
          ctx.note('הורדת ' + m('x') + ' רק מצד אחד, והמאזניים נטו. המשוואה נשברת. מחזירים את ה־' + m('x') + '.');
          ctx.tween(500, function (l) { bal.set(tmp, -9 * window.NoamGame.ez(l)); }).then(function () {
            return ctx.wait(1500);
          }).then(function () {
            return ctx.tween(500, function (l) { bal.set(tmp, -9 * (1 - window.NoamGame.ez(l))); });
          }).then(function () { locked = false; ctx.busy(false); show(0); });
        }, { id: 'oneSide', ghost: true });
      }
      ctx.button('התחל מחדש', function () {
        if (locked) return;
        r = 0; k = 0; divided = false;
        ctx.sfx('click');
        ctx.note('חזרנו להתחלה: ' + m(eqText(model())) + '.');
        show(0);
      }, { id: 'resetBtn', ghost: true });
      show(0);
      ctx.note('המשוואה: ' + m(eqText(model())) + '. הורידו קודם את הקבוצה הקטנה של ' + m('x') + ' (אם יש) ואת היחידות משני הצדדים, ואז חלקו.');
    };
  }
  var twoStepScene = balanceScene(3, 4, 0, 19), bothSidesScene = balanceScene(5, 2, 2, 11);

  function parenScene(cfg) {
    return function (ctx) {
      var S = cfg.s, st = 0, sel = 0, cur = cfg.orig, done = false;
      function order() {
        return [0, 1, 2].map(function (i) { return S[st].o[(i + st + cfg.rot) % 3]; });
      }
      function mark() {
        for (var i = 0; i < 3; i++) {
          var r = ctx.el('r' + i);
          r.setAttribute('stroke', i === sel ? INK : LINE);
          r.setAttribute('stroke-width', i === sel ? 4 : 2);
        }
      }
      function choose(i) {
        var o = order()[i];
        if (done) { ctx.note('הפרק הושלם. אפשר להמשיך.'); return; }
        if (o !== S[st].o[0]) { ctx.sfx('error'); ctx.note(o[1] + ' המשוואה לא השתנתה. נסו שוב.'); return; }
        ctx.sfx('correct');
        if (st === S.length - 1) {
          done = true;
          ctx.burst(18);
          ctx.note('נכון: ' + o[1], 'good');
          ctx.say(cfg.win, { mood: 'happy', attn: true });
          ctx.solved();
          return;
        }
        cur = o[0]; st++; sel = 0;
        ctx.note('נכון: ' + o[1] + ' ' + S[st].q, 'good');
        paint(true);
      }
      function paint(keep) {
        var o = order(), had = keep && ctx.svg.contains(document.activeElement);
        var h = '<text x="201" y="22" text-anchor="middle" font-family="Heebo, sans-serif" font-size="13" font-weight="700" fill="' + MUTED + '">' + (cfg.lab || 'המשוואה השקולה כעת:') + '</text>'
          + '<text x="201" y="58" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="26" fill="' + MAIN + '">' + (S[st].e || cur) + '</text>';
        o.forEach(function (c, i) {
          h += '<g id="c' + i + '" tabindex="0" role="button" aria-label="אפשרות ' + (i + 1) + ' מתוך 3: ' + c[0] + '" style="cursor:grab">'
            + '<rect id="r' + i + '" x="16" y="' + (74 + i * 94) + '" width="370" height="86" rx="12" fill="#fff" stroke-width="2"/>'
            + '<text x="201" y="' + (124 + i * 94) + '" text-anchor="middle" direction="' + (c[0].charCodeAt(0) > 1487 ? 'rtl' : 'ltr') + '" font-family="Secular One, sans-serif" font-size="22" fill="' + INK + '" style="pointer-events:none">' + c[0] + '</text></g>';
        });
        ctx.draw(h);
        o.forEach(function (c, i) {
          var g = ctx.el('c' + i), y0 = 0;
          g.addEventListener('keydown', function (ev) {
            var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[ev.key];
            if (d) { ev.preventDefault(); sel = (sel + d + 3) % 3; mark(); ctx.el('c' + sel).focus(); }
            else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choose(i); }
          });
          g.addEventListener('focus', function () { sel = i; mark(); });
          ctx.drag(g, {
            start: function (x, y) { y0 = y; sel = i; mark(); },
            move: function (x, y) { g.setAttribute('transform', 'translate(0 ' + clamp(y - y0, -30, 30) + ')'); },
            end: function () { g.removeAttribute('transform'); choose(i); }
          });
        });
        mark();
        if (had) ctx.el('c' + sel).focus();
      }
      function go(d) {
        sel = (sel + d + 3) % 3; mark(); ctx.sfx('tick');
        ctx.note('אפשרות ' + (sel + 1) + ' מתוך 3: ' + m(order()[sel][0]));
      }
      if (cfg.orig) ctx.caption(m(cfg.orig));
      ctx.button('אפשרות קודמת', function () { go(-1); }, { id: cfg.id + 'P', ghost: true });
      ctx.button('אפשרות הבאה', function () { go(1); }, { id: cfg.id + 'N', ghost: true, target: cfg.id + 'N' });
      ctx.button('בחר באפשרות המסומנת', function () { choose(sel); }, { id: cfg.id + 'C' });
      ctx.button('התחל מחדש', function () {
        if (done) return;
        st = 0; sel = 0; cur = cfg.orig; ctx.sfx('click'); paint(false); ctx.note(S[0].q);
      }, { id: cfg.id + 'R', ghost: true });
      paint(false);
      ctx.note(S[0].q);
    };
  }
  var BRK_A = parenScene({
    id: 'bA', rot: 0, orig: '2(x − 3) + 5 = x + 4', win: 'פתחת את כל הסוגריים, כינסת, שמרת על שני האגפים ובדקת במקור.',
    s: [
      { q: 'שלב 1: פתחו את הסוגריים. מה מקבלים?', o: [
        ['2x − 6 + 5 = x + 4', m('2 · x = 2x') + ' ו־' + m('2 · (−3) = −6') + '. הכפל חל על כל איבר בסוגריים.'],
        ['2x − 3 + 5 = x + 4', 'כפלת רק את x. גם ' + m('−3') + ' מוכפל ב־' + m('2') + ': ' + m('−6') + '.'],
        ['2x + 6 + 5 = x + 4', m('2 · (−3)') + ' הוא ' + m('−6') + ', לא ' + m('+6') + '.']] },
      { q: 'שלב 2: כנסו את המספרים החופשיים באגף שמאל.', o: [
        ['2x − 1 = x + 4', m('−6 + 5 = −1') + '. מכנסים רק איברים דומים.'],
        ['−4x + 5 = x + 4', m('2x') + ' ו־' + m('−6') + ' אינם איברים דומים: מקדם של x לא מכנסים עם מספר חופשי.'],
        ['2x − 11 = x + 4', m('−6 + 5') + ' הוא ' + m('−1') + '. את ' + m('5') + ' מוסיפים, לא מחסרים.']] },
      { q: 'שלב 3: הורידו x משני האגפים.', o: [
        ['x − 1 = 4', m('2x − x = x') + ' ו־' + m('x − x = 0') + '. אותה פעולה בשני האגפים.'],
        ['2x − 1 = 4', 'הורדת x רק מהאגף הימני.'],
        ['x − 1 = x + 4', 'הורדת x רק מהאגף השמאלי.']] },
      { q: 'שלב 4: הוסיפו 1 לשני האגפים.', o: [
        ['x = 5', m('−1 + 1 = 0') + ' ו־' + m('4 + 1 = 5') + '.'],
        ['x = 3', 'ההפוך ל־' + m('−1') + ' הוא ' + m('+1') + ': ' + m('4 + 1 = 5') + ', לא ' + m('4 − 1') + '.'],
        ['x = 4', 'הוספת 1 רק לאגף שמאל. מוסיפים גם ל־' + m('4') + '.']] },
      { q: 'שלב 5: בדקו את x = 5 במשוואה המקורית. מה יוצא?', o: [
        ['9 = 9', m('2(5 − 3) + 5 = 9') + ' וגם ' + m('5 + 4 = 9') + '. הפתרון נכון.'],
        ['4 = 4', 'זו בדיקה רק בשורה ' + m('x − 1 = 4') + '. מציבים במשוואה המקורית.'],
        ['x = 5', 'בלי הצבה אין בדיקה. חשבו את שני האגפים של המקורית.']] }
    ]
  });
  var BRK_C = parenScene({
    id: 'bC', rot: 1, orig: '−2(x − 3) + 5 = x + 20', win: 'שלילי כפול שלילי הוא חיובי, ובדקת בהצבה במקור.',
    s: [
      { q: 'שלב 1: פתחו את הסוגריים בעזרת הגורם ' + m('−2') + ' וכנסו מספרים חופשיים.', o: [
        ['−2x + 11 = x + 20', m('−2 · (−3) = +6') + ' וגם ' + m('6 + 5 = 11') + '. שלילי כפול שלילי חיובי.'],
        ['−2x − 1 = x + 20', m('−2 · (−3)') + ' הוא ' + m('+6') + ', לא ' + m('−6') + '.'],
        ['−2x + 2 = x + 20', 'כפלת רק את x. גם ' + m('−3') + ' מוכפל ב־' + m('−2') + '.']] },
      { q: 'שלב 2: הוסיפו 2x לשני האגפים.', o: [
        ['11 = 3x + 20', m('−2x + 2x = 0') + ' ו־' + m('x + 2x = 3x') + '.'],
        ['11 = x + 20', 'הוספת ' + m('2x') + ' רק לאגף שמאל.'],
        ['11 = −x + 20', 'חיסרת ' + m('2x') + ' מימין במקום להוסיף: ' + m('x − 2x = −x') + '.']] },
      { q: 'שלב 3: הורידו 20 משני האגפים.', o: [
        ['−9 = 3x', m('11 − 20 = −9') + ' ו־' + m('3x + 20 − 20 = 3x') + '.'],
        ['31 = 3x', 'חיברת 20 במקום להוריד: ' + m('11 + 20 = 31') + '.'],
        ['−9 = 3x + 20', 'הורדת 20 רק מהאגף השמאלי.']] },
      { q: 'שלב 4: חלקו את שני האגפים ב־3.', o: [
        ['x = −3', m('−9 ÷ 3 = −3') + '.'],
        ['x = 3', m('−9 ÷ 3') + ' שלילי: שלילי חלקי חיובי נותן ' + m('−3') + '.'],
        ['x = −27', 'כפלת ב־' + m('3') + ' במקום לחלק.']] },
      { q: 'שלב 5: בדקו את x = −3 במשוואה המקורית. מה יוצא?', o: [
        ['17 = 17', m('−2(−3 − 3) + 5 = 17') + ' וגם ' + m('−3 + 20 = 17') + '. הפתרון נכון.'],
        ['−9 = −9', 'זו בדיקה רק בשורה ' + m('−9 = 3x') + '. מציבים במשוואה המקורית.'],
        ['x = −3', 'בלי הצבה אין בדיקה. חשבו את שני האגפים של המקורית.']] }
    ]
  });

  var BRK_K = parenScene({
    id: 'bK', rot: 2, lab: 'כרטיס המשוואה:',
    s: [
      { e: '2x + 5 = 3x + 1', q: 'כרטיס 1: הורידו ' + m('2x') + ' משני האגפים וסווגו.', o: [
        ['פתרון אחד', 'נשאר ' + m('5 = x + 1') + ', ולכן ' + m('x = 4') + '. בדיקה: ' + m('2 · 4 + 5 = 13') + ' וגם ' + m('3 · 4 + 1 = 13') + '.'],
        ['אין פתרון', 'נשאר ' + m('5 = x + 1') + ', וה־' + m('x') + ' לא נעלם. אפשר לפתור: ' + m('x = 4') + '.'],
        ['אינסוף פתרונות', 'כשנשאר ' + m('5 = x + 1') + ' רק מספר אחד מתאים: ' + m('x = 4') + '.']] },
      { e: '2x + 5 = 2x + 9', q: 'כרטיס 2: הורידו ' + m('2x') + ' משני האגפים וסווגו.', o: [
        ['אין פתרון', 'נשאר ' + m('5 = 9') + ', אמירה שקרית. אף ערך של ' + m('x') + ' לא יתקן אותה.'],
        ['פתרון אחד', 'נשארה ' + m('5 = 9') + ' והיא שקרית. אין ערך מיוחד של ' + m('x') + '.'],
        ['אינסוף פתרונות', 'אמירה שקרית פירושה שאף מספר לא מתאים, לא שכל מספר מתאים.']] },
      { e: '2x + 5 = 2x + 5', q: 'כרטיס 3: הורידו ' + m('2x') + ' משני האגפים וסווגו.', o: [
        ['אינסוף פתרונות', 'נשאר ' + m('5 = 5') + ', אמירה נכונה לכל ' + m('x') + '.'],
        ['פתרון אחד', 'נשארה ' + m('5 = 5') + '. אין ערך אחד מיוחד: זה נכון לכל ' + m('x') + '.'],
        ['אין פתרון', 'נשארה ' + m('5 = 5') + ', אמירה נכונה. כל מספר מתאים.']] }
    ]
  });

  var steps = [
    {
      mode: 'intro',
      tA: 'משוואה בשני שלבים',
      sub: 'מבטלים את הפעולות בסדר הפוך, ובכל צעד עושים אותו דבר לשני הצדדים.',
      tip: 'שלום, אני אליהו. הפעם צריך שני צעדים כדי לבודד את ' + m('x') + ', ולפעמים ' + m('x') + ' עומד בשני האגפים.',
      emoji: '⚖️',
      eq: m('3x + 4 = 19'),
      note: 'קודם מורידים את ה־' + m('4') + ', ואחר כך מחלקים ב־' + m('3') + '. בסוף מציבים בחזרה ובודקים.',
      cue: 'לחץ כדי להתחיל',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'שני שלבים',
      sub: 'המטרה: ' + m('x = 5') + '. הורד משקולות משני הצדדים בגרירה, בכפתורים או בחיצים, חלק ב־' + m('3') + ' ובדוק.',
      tip: 'קודם מורידים את ה־' + m('4') + ' משני הצדדים, ורק אחר כך מחלקים.',
      cue: 'הגע ל־' + m('x = 5') + ' ולחץ על בדוק פתרון',
      cueDone: 'הפתרון נבדק ונכון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'מאזניים: בכף השמאלית שלושה שקי איקס וארבע משקולות יחידה, בכף הימנית תשע עשרה משקולות יחידה',
      nudge: { target: 's1uMinus', text: 'לחץ על מינוס אחד כדי להוריד משקולת משני הצדדים.' },
      setup: twoStepScene
    },
    {
      mode: 'quiz',
      tA: 'פתור: ', tM: '2x + 3 = 11',
      tip: 'התחל מה־' + m('3') + ' שליד ה־' + m('x') + '.',
      btn: 'המשך ←',
      win: 'נכון. הורדת ' + m('3') + ' וחילקת ב־' + m('2') + ', שניהם בשני הצדדים.',
      wrongSay: 'התחל בלהוריד ' + m('3') + ' משני הצדדים, ואז חלק.',
      opts: [
        { t: m('x = 4'), c: true, f: m('11 \u2212 3 = 8') + ', ואז ' + m('8 \u00F7 2 = 4') + '. בדיקה: ' + m('2 \u00B7 4 + 3 = 11') + '.' },
        { t: m('x = 8'), f: 'עצרת ב־' + m('2x = 8') + '. צריך לחלק ב־' + m('2') + '.' },
        { t: m('x = 5.5'), f: 'חילקת רק את ' + m('11') + ' ב־' + m('2') + '. בדיקה: ' + m('2 \u00B7 5.5 + 3 = 14') + ', לא ' + m('11') + '.' },
        { t: m('x = 14'), f: 'חיברת ' + m('3') + ' במקום להוריד: ' + m('11 + 3 = 14') + '.' }
      ],
      hints: [
        'בטל קודם את החיבור, ואז את הכפל. כל פעולה נעשית בשני הצדדים.',
        'אחרי שמורידים ' + m('3') + ' משני הצדדים מקבלים ' + m('2x = 8') + '.',
        'שני שקים שווים ' + m('8') + '. כמה שווה שק אחד?'
      ]
    },
    {
      mode: 'scene',
      tA: 'x בשני האגפים',
      sub: 'המטרה: ' + m('x = 3') + '. הורד אותו דבר משני האגפים בגרירה, בכפתורים או בחיצים.',
      tip: 'כש־' + m('x') + ' בשני האגפים, מורידים את הקבוצה הקטנה של ' + m('x') + ' משני הצדדים.',
      cue: 'הגע ל־' + m('x = 3') + ' ולחץ על בדוק פתרון',
      cueDone: 'הפתרון נבדק ונכון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'מאזניים: בכף השמאלית חמישה שקי איקס ושתי משקולות יחידה, בכף הימנית שני שקי איקס ואחת עשרה משקולות יחידה',
      nudge: { target: 'rm2x', text: 'לחץ כדי להוריד את ' + m('2x') + ' משני הצדדים.' },
      setup: bothSidesScene
    },
    {
      mode: 'quiz',
      tA: 'פתור: ', tM: '5x + 2 = 2x + 11',
      tip: 'את ' + m('2x') + ' מורידים משני הצדדים, לא מוסיפים.',
      btn: 'המשך ←',
      win: 'נכון. ' + m('3x = 9') + ', ולכן ' + m('x = 3') + '.',
      wrongSay: 'הורד ' + m('2x') + ' ואת ' + m('2') + ' משני הצדדים, ואז חלק.',
      opts: [
        { t: m('x = 3'), c: true, f: 'מורידים ' + m('2x') + ' ו־' + m('2') + ' משני הצדדים: ' + m('3x = 9') + '. בדיקה: ' + m('5 \u00B7 3 + 2 = 17') + ' ו־' + m('2 \u00B7 3 + 11 = 17') + '.' },
        { t: m('x = 13'), f: 'חיברת ' + m('11 + 2 = 13') + '. בדיקה: ' + m('5 \u00B7 13 + 2 = 67') + ' ו־' + m('2 \u00B7 13 + 11 = 37') + ', לא שווים.' },
        { t: m('x = 4'), f: 'הגעת נכון ל־' + m('3x = 9') + ', אבל ' + m('9 \u00F7 3 = 3') + ' ולא ' + m('4') + '. בדיקה: ' + m('5 \u00B7 4 + 2 = 22') + ' ו־' + m('2 \u00B7 4 + 11 = 19') + '.' },
        { t: m('x = 2'), f: 'לקחת את ה־' + m('2') + ' החופשי. בדיקה: ' + m('5 \u00B7 2 + 2 = 12') + ' ו־' + m('2 \u00B7 2 + 11 = 15') + '.' }
      ],
      hints: [
        'קודם מאחדים את ה־' + m('x') + ' בצד אחד: מורידים את הקבוצה הקטנה משני הצדדים.',
        'אחרי שמורידים ' + m('2x') + ' נשאר ' + m('3x + 2 = 11') + '. עכשיו מורידים ' + m('2') + '.',
        'נשאר ' + m('3x = 9') + '. כמה שווה שק אחד?'
      ]
    },
    {
      mode: 'scene',
      tA: 'מקרים מיוחדים',
      sub: 'הסר את הקבוצה הקטנה של ' + m('x') + ' משני האגפים, קרא מה נשאר וסווג כל כרטיס. בחרו בגרירה, בלחיצה, בכפתורי המסך או במקלדת (Tab, חיצים, Enter או רווח).',
      tip: 'אחרי שה־' + m('x') + ' נעלם, קרא את מה שנשאר: שקר או אמת?',
      cue: 'סווגו את שלושת הכרטיסים נכון',
      cueDone: 'סיווגת את שלושת הכרטיסים נכון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 356],
      alt: 'שלושה כרטיסי בחירה: פתרון אחד, אין פתרון, אינסוף פתרונות. המשוואה בכרטיס: שתיים איקס ועוד חמש מול שלוש איקס ועוד אחת, או מול שתיים איקס ועוד תשע, או מול שתיים איקס ועוד חמש',
      nudge: { target: 'bKN', text: 'עברו בין הכרטיסים עם הכפתור, או גררו כרטיס.' },
      setup: BRK_K
    },
    {
      mode: 'quiz',
      tA: 'כמה פתרונות יש למשוואה ', tM: '4x + 7 = 4x + 2', tB: ' שלפניך?',
      tip: 'כשה־' + m('x') + ' נעלם, בדוק אם האמירה שנשארה נכונה.',
      btn: 'המשך ←',
      win: 'נכון. נשארה ' + m('7 = 2') + ', אמירה שקרית, ולכן אין פתרון.',
      wrongSay: 'הורד ' + m('4x') + ' משני הצדדים ובדוק אם נשארה אמירה נכונה.',
      opts: [
        { t: 'אין פתרון', c: true, f: 'מורידים ' + m('4x') + ' משני הצדדים ונשאר ' + m('7 = 2') + '. זו אמירה שקרית לכל ' + m('x') + ', ולכן אין פתרון.' },
        { t: 'פתרון אחד: ' + m('x = 0'), f: 'בדיקה: ' + m('x = 0') + ' נותן ' + m('7') + ' בצד שמאל ו־' + m('2') + ' בצד ימין.' },
        { t: 'אינסוף פתרונות', f: 'אינסוף פתרונות נשארים כשנשארת אמירה נכונה, כמו ' + m('5 = 5') + '. כאן נשארת ' + m('7 = 2') + ', שקרית.' },
        { t: m('x = \u22121.25'), f: 'חישבת ' + m('4x = 2 \u2212 7') + '. בדיקה: שמאל ' + m('4 \u00B7 (\u22121.25) + 7 = 2') + ', ימין ' + m('4 \u00B7 (\u22121.25) + 2 = \u22123') + '. לא שווים.' }
      ],
      hints: [
        'הורד את אותה קבוצה של ' + m('x') + ' משני הצדדים.',
        'נשארת משוואה בלי ' + m('x') + '. האם היא נכונה?',
        'נשארה ' + m('7 = 2') + '. האם יש מספר שהופך אותה לנכונה?'
      ]
    },
    {
      mode: 'quiz',
      tA: 'מהו המספר?',
      tip: 'כתוב משוואה: אותו מספר מופיע בשני האגפים.',
      btn: 'המשך ←',
      win: 'נכון. ' + m('4x + 6 = x + 24') + ', ואז ' + m('3x = 18') + ' ו־' + m('x = 6') + '.',
      wrongSay: 'כתוב ' + m('4x + 6 = x + 24') + ', הורד ' + m('x') + ' ו־' + m('6') + ' משני הצדדים, ואז חלק.',
      opts: [
        { t: m('6'), c: true, f: 'המשוואה ' + m('4x + 6 = x + 24') + ': מורידים ' + m('x') + ' ו־' + m('6') + ' ונשאר ' + m('3x = 18') + '. בדיקה: ' + m('4 \u00B7 6 + 6 = 30') + ' ו־' + m('6 + 24 = 30') + '.' },
        { t: m('10'), f: 'פתרת ' + m('4x \u2212 6 = x + 24') + '. בדיקה: ' + m('4 \u00B7 10 + 6 = 46') + ' ו־' + m('10 + 24 = 34') + '.' },
        { t: m('5'), f: 'אחרי שמורידים ' + m('x') + ' ו־' + m('6') + ' נשאר ' + m('3x = 18') + ', לא ' + m('3x = 15') + '. בדיקה: ' + m('4 \u00B7 5 + 6 = 26') + ' ו־' + m('5 + 24 = 29') + '.' },
        { t: m('30'), f: 'חיברת ' + m('6 + 24 = 30') + '. בדיקה: ' + m('4 \u00B7 30 + 6 = 126') + ' ו־' + m('30 + 24 = 54') + '.' }
      ],
      hints: [
        'קרא את הסיפור כמשוואה: ' + m('x') + ' הוא המספר, פעמיים בשני האגפים.',
        'צד אחד: ' + m('4x + 6') + '. הצד השני: ' + m('x + 24') + '.',
        'הורד ' + m('x') + ' ו־' + m('6') + ' משני הצדדים. נשאר ' + m('3x = 18') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'סוגריים: פותחים ומכנסים',
      sub: 'פתחו סוגריים, כנסו, הורידו משני האגפים ובדקו במקור. בחרו כרטיס בגרירה, בלחיצה, בכפתורי המסך או במקלדת (Tab, חיצים, Enter או רווח).',
      tip: 'קודם פותחים את כל הסוגריים ומכנסים רק איברים דומים. אחר כך אותה פעולה בשני האגפים.',
      cue: 'פתרו את ' + m('2(x − 3) + 5 = x + 4') + ' ובדקו במקור',
      cueDone: 'הפתרון נבדק ונכון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 356],
      alt: 'שלושה כרטיסי בחירה מתחת למשוואה השקולה הנוכחית. בכל שלב בוחרים את הכרטיס הנכון',
      nudge: { target: 'bAN', text: 'עברו בין הכרטיסים עם הכפתור, או גררו כרטיס.' },
      setup: BRK_A
    },
    {
      mode: 'quiz',
      tA: 'אחרי פתיחת סוגריים וכינוס, ', tM: '2(x − 3) + 5', tB: ' שווה ל:',
      tip: 'חשבו בנפרד ' + m('2 · (−3)') + ' ואחר כך הוסיפו ' + m('5') + '.',
      btn: 'המשך ←',
      win: 'נכון. ' + m('2x − 6 + 5 = 2x − 1') + '.',
      wrongSay: 'כפלו כל איבר בסוגריים ב־' + m('2') + ' ואז כנסו.',
      opts: [
        { t: m('2x − 1'), c: true, f: m('2x − 6 + 5 = 2x − 1') + '. מכפילים בכל איבר ורק אז מכנסים.' },
        { t: m('2x + 2'), f: 'כפלת רק את x והשארת ' + m('−3 + 5') + '. צריך ' + m('2 · (−3) = −6') + '.' },
        { t: m('2x − 11'), f: m('−6 + 5') + ' הוא ' + m('−1') + ', לא ' + m('−11') + '. את ' + m('+5') + ' מחברים.' },
        { t: m('x − 1'), f: 'הקבוע נכון, אך המקדם של x נשאר ' + m('2') + ': ' + m('2 · x = 2x') + '.' }
      ],
      hints: ['לאן מגיעים שני חצי הכפל?', 'חשבו ' + m('2 · (−3)') + ' ואז הוסיפו ' + m('5') + '.']
    },
    {
      mode: 'quiz',
      tA: 'פתור: ', tM: '3(x + 2) − 4 = 2x + 7',
      tip: 'פתחו רק את אגף שמאל: ' + m('3 · x') + ' ו־' + m('3 · 2') + '.',
      btn: 'המשך ←',
      win: 'נכון. ' + m('3x + 2 = 2x + 7') + ', ולכן ' + m('x = 5') + '.',
      wrongSay: 'פתחו את הסוגריים, כנסו ' + m('6 − 4') + ' והורידו ' + m('2x') + '.',
      opts: [
        { t: m('x = 5'), c: true, f: m('3x + 6 − 4 = 3x + 2') + ', ואז ' + m('x + 2 = 7') + '. בדיקה: ' + m('3 · 7 − 4 = 17') + ' וגם ' + m('2 · 5 + 7 = 17') + '.' },
        { t: m('x = 9'), f: 'השארת את ' + m('+2') + ' ללא כפל ופתרת ' + m('3x − 2 = 2x + 7') + '. בדיקה: ' + m('29') + ' מול ' + m('25') + '.' },
        { t: m('x = −3'), f: 'החלפת ' + m('−4') + ' ב־' + m('+4') + ', והקבוע יצא ' + m('10') + '. בדיקה: ' + m('−7') + ' מול ' + m('1') + '.' },
        { t: m('x = 7'), f: 'נשארה ' + m('x + 2 = 7') + ', לא ' + m('x = 7') + '. בדיקה: ' + m('23') + ' מול ' + m('21') + '.' }
      ],
      hints: ['פתחו רק את אגף שמאל.', 'אחרי הפישוט: ' + m('3x + 2 = 2x + 7') + '.']
    },
    {
      mode: 'scene',
      tA: 'סוגריים עם מינוס',
      sub: 'הגורם ' + m('−2') + ' מוכפל בכל איבר בסוגריים. בחרו כרטיס בגרירה, בלחיצה, בכפתורי המסך או במקלדת (Tab, חיצים, Enter או רווח).',
      tip: 'שלילי כפול שלילי הוא חיובי: ' + m('−2 · (−3) = +6') + '.',
      cue: 'פתרו את ' + m('−2(x − 3) + 5 = x + 20') + ' ובדקו במקור',
      cueDone: 'הפתרון נבדק ונכון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 356],
      alt: 'שלושה כרטיסי בחירה מתחת למשוואה השקולה הנוכחית. בכל שלב בוחרים את הכרטיס הנכון',
      nudge: { target: 'bCN', text: 'עברו בין הכרטיסים עם הכפתור, או גררו כרטיס.' },
      setup: BRK_C
    },
    {
      mode: 'quiz',
      tA: 'פתור: ', tM: '−2(x − 3) + 5 = x + 20',
      tip: 'אחרי הפילוג כנסו את ' + m('6') + ' ואת ' + m('5') + '.',
      btn: 'המשך ←',
      win: 'נכון. ' + m('−9 = 3x') + ', ולכן ' + m('x = −3') + ', והבדיקה נותנת ' + m('17') + ' בשני האגפים.',
      wrongSay: 'פתחו עם ' + m('−2') + ', כנסו ' + m('6 + 5') + ' ואחדו את x.',
      opts: [
        { t: m('x = −3'), c: true, f: m('−2x + 11 = x + 20') + ' ו־' + m('−9 = 3x') + '. בדיקה: ' + m('−2 · (−6) + 5 = 17') + ' וגם ' + m('−3 + 20 = 17') + '.' },
        { t: m('x = 3'), f: 'איבדת את המינוס בחלוקה ' + m('−9 ÷ 3') + '. בדיקה: ' + m('5') + ' מול ' + m('23') + '.' },
        { t: m('x = −7'), f: 'חישבת ' + m('−2 · (−3) = −6') + ' במקום ' + m('+6') + '. בדיקה: ' + m('25') + ' מול ' + m('13') + '.' },
        { t: m('x = −9'), f: 'עצרת ב־' + m('3x = −9') + ' לפני החלוקה ב־' + m('3') + '. בדיקה: ' + m('29') + ' מול ' + m('11') + '.' }
      ],
      hints: ['שלילי כפול שלילי הוא חיובי.', 'אחרי הפילוג כנסו ' + m('6') + ' ו־' + m('5') + '. מותר לרכז את x בכל אגף.']
    },
    {
      mode: 'quiz',
      tA: 'תלמיד מציע ', tM: 'x = 4', tB: ' למשוואה ' + m('3(x + 2) − 4 = 2x + 7') + '. מה נכון?',
      tip: 'בסוגריים מתקבל ' + m('4 + 2 = 6') + '.',
      btn: 'לסיכום ←',
      win: 'נכון. ' + m('14') + ' מול ' + m('15') + ': אין שוויון, והפתרון הוא ' + m('5') + '.',
      wrongSay: 'הציבו ' + m('4') + ' בכל אגף של המשוואה המקורית.',
      opts: [
        { t: 'לא פתרון: שמאל ' + m('14') + ', ימין ' + m('15'), c: true, f: m('3(4 + 2) − 4 = 14') + ' ו־' + m('2 · 4 + 7 = 15') + '. הפתרון ' + m('5') + ' נותן ' + m('17') + ' בשני האגפים.' },
        { t: 'פתרון: שני האגפים ' + m('14'), f: 'אגף ימין שגוי: ' + m('2 · 4 + 7 = 15') + ', לא ' + m('14') + '.' },
        { t: 'לא פתרון: שמאל ' + m('10') + ', ימין ' + m('15'), f: 'המסקנה נכונה אך החישוב שגוי: ' + m('3 · 6 − 4 = 14') + ', לא ' + m('10') + '.' },
        { t: 'אי אפשר להציב 4: מאפס מכנה', f: 'אין כאן מכנה עם x, ולכן מותר להציב. ' + m('4') + ' נפסל כי ' + m('14 ≠ 15') + '.' }
      ],
      hints: ['חשבו כל אגף בנפרד במקור.', 'בסוגריים מתקבל ' + m('6') + '.']
    },
    {
      mode: 'finish',
      tA: 'סיימת את המשוואות בשני שלבים',
      sub: 'שומרים על האיזון: אותה פעולה בשני הצדדים, ומציבים בחזרה כדי לבדוק.',
      tip: 'כל הכבוד. עכשיו אתה יודע לפתור משוואה גם כש־' + m('x') + ' בשני האגפים.',
      cue: 'אפשר לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'הכלל שלקחת איתך:',
      formula: 'אותו דבר בשני הצדדים, ואז בדיקה: ' + m('3 \u00B7 5 + 4 = 19')
    }
  ];

  window.NoamGame.boot({
    slug: 'maznayim-2',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'פתרון בשני שלבים', math: '2x + 3 = 11' },
      { step: 4, name: 'x בשני האגפים', math: '5x + 2 = 2x + 11' },
      { step: 6, name: 'משוואה ללא פתרון', math: '4x + 7 = 4x + 2' },
      { step: 7, name: 'תרגום סיפור למשוואה', math: '4x + 6 = x + 24' },
      { step: 9, name: 'פילוג וכינוס', math: '2(x − 3) + 5' },
      { step: 10, name: 'בידוד עם סוגריים', math: '3(x + 2) − 4 = 2x + 7' },
      { step: 12, name: 'פילוג עם מינוס', math: '−2(x − 3) + 5 = x + 20' },
      { step: 13, name: 'בדיקה בהצבה במקור', math: '3(x + 2) − 4 = 2x + 7' }
    ],
    bonus: {
      label: 'מכונת המשוואות בשני האגפים ⚖️',
      closeLabel: 'סגור את המכונה',
      hint: 'קבל משוואה עם איקס בשני האגפים, לפעמים עם סוגריים ומספרים שליליים. בחר את הפתרון בכפתורי פחות ויותר ובדוק בהצבה.',
      setup: function (box, ctx) {
        var q = null, guess = 0;
        function sn(v) { return v < 0 ? '\u2212' + (-v) : String(v); }
        function sg(v) { return v ? (v < 0 ? ' \u2212 ' : ' + ') + Math.abs(v) : ''; }
        function coef(c) { return (c < 0 ? '\u2212' : '') + (Math.abs(c) === 1 ? '' : Math.abs(c)) + 'x'; }
        function pick(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
        function roll() {
          var x, b, a, d, c;
          if (Math.random() < 0.5) {
            // Brackets, whole numbers only: a(x + b) + c = dx + e, with e = (a - d)r + ab + c, so x = r.
            a = [-3, -2, 2, 3][pick(0, 3)];
            do { d = pick(-5, 5); } while (d === a || d === 0);
            b = pick(1, 5) * (Math.random() < 0.5 ? -1 : 1); c = pick(-5, 5); x = pick(-5, 5);
            q = { p: true, a: a, b: b, c: c, d: d, x: x, e: (a - d) * x + a * b + c };
            return;
          }
          x = pick(1, 9); b = pick(1, 9); a = pick(3, 7); d = pick(1, a - 1);
          q = { a: a, b: b, d: d, x: x, e: b + (a - d) * x };
        }
        function rightValue(v) { return q.d * v + q.e; }
        function leftValue(v) { return q.p ? q.a * (v + q.b) + q.c : q.a * v + q.b; }
        box.innerHTML = '<div class="bTitle">מכונת המשוואות בשני האגפים</div>'
          + '<div class="bSub">פתור בראש, בחר את הפתרון ובדוק: המכונה מציבה אותו בשני הצדדים.</div>'
          + '<div class="bChip" data-eq dir="ltr"></div>'
          + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
          + '<button type="button" data-d="-1" aria-label="הקטן את הפתרון">\u2212</button>'
          + '<bdi class="math var" dir="ltr">x =</bdi><bdi class="var math" dir="ltr" data-g aria-live="polite">0</bdi>'
          + '<button type="button" data-d="1" aria-label="הגדל את הפתרון">+</button></div></div>'
          + '<div class="bForms" data-forms dir="ltr" hidden></div>'
          + '<div class="bOk" data-ok role="status" hidden></div>'
          + '<button type="button" class="bDice" data-check style="min-height:44px;min-width:44px">בדוק בהצבה</button>'
          + '<button type="button" class="bDice" data-roll style="min-height:44px;min-width:44px">⚖️ משוואה חדשה</button>';
        var chip = box.querySelector('[data-eq]');
        var gEl = box.querySelector('[data-g]');
        var forms = box.querySelector('[data-forms]');
        var ok = box.querySelector('[data-ok]');
        function show() {
          chip.textContent = (q.p ? sn(q.a) + '(x' + sg(q.b) + ')' + sg(q.c) : coef(q.a) + sg(q.b)) + ' = ' + coef(q.d) + sg(q.e);
          gEl.textContent = sn(guess);
          forms.hidden = true;
          ok.hidden = true;
        }
        box.querySelectorAll('[data-d]').forEach(function (b) {
          b.addEventListener('click', function () {
            guess = clamp(guess + Number(b.getAttribute('data-d')), -20, 20);
            ctx.sfx('click');
            show();
          });
        });
        box.querySelector('[data-check]').addEventListener('click', function () {
          var gl = leftValue(guess), gr = rightValue(guess);
          var shown = guess < 0 ? '(' + sn(guess) + ')' : String(guess);
          var leftTxt = (q.p ? sn(q.a) + ' \u00B7 (' + sn(guess) + sg(q.b) + ')' + sg(q.c) : q.a + ' \u00B7 ' + shown + sg(q.b)) + ' = ' + sn(gl);
          var rightTxt = sn(q.d) + ' \u00B7 ' + shown + sg(q.e) + ' = ' + sn(gr);
          forms.innerHTML = '<div>' + leftTxt + '</div><div>' + rightTxt + '</div>';
          forms.hidden = false;
          ok.hidden = false;
          if (gl === gr) {
            ctx.sfx('correct');
            ok.style.color = GOOD;
            ok.textContent = 'נכון! שני הצדדים שווים ' + sn(gl) + '.';
          } else {
            ctx.sfx('error');
            ok.style.color = BAD;
            ok.textContent = 'עוד לא: בהצבה הצדדים לא שווים (' + sn(gl) + ' מול ' + sn(gr) + '). נסה ערך אחר.';
          }
        });
        box.querySelector('[data-roll]').addEventListener('click', function () {
          roll();
          guess = 0;
          ctx.sfx('click');
          show();
        });
        roll();
        show();
      }
    }
  });
}());
