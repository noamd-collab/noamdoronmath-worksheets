/**
 * זווית חיצונית של משולש — זיהוי, משפט בשני כיוונים, אלגברה, קהה־זווית וחוצה.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 300;
  var INK = PAL.ink, MAIN = PAL.main, SOFT = PAL.soft, LINE = PAL.line;
  var EXT = '#c2410c', ADJ = '#7c3aed', GOOD = '#1d7a46', BAD = '#b91c1c', WARM = '#f59e0b';
  var FOCUS_CSS = '<style>g[tabindex]:focus{outline:none}g[tabindex] .ring{opacity:0}'
    + 'g[tabindex]:focus-visible .ring{opacity:1}g[tabindex]:focus-visible .dot{stroke:' + INK + ';stroke-width:4}</style>';
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function rad(d) { return d * Math.PI / 180; }
  function dirv(d) { return { x: Math.cos(rad(d)), y: -Math.sin(rad(d)) }; }
  function angTo(f, t) { return Math.atan2(-(t.y - f.y), t.x - f.x) * 180 / Math.PI; }
  function norm(d) { while (d > 180) d -= 360; while (d <= -180) d += 360; return d; }
  function at(c, d, r) { var v = dirv(d); return { x: c.x + v.x * r, y: c.y + v.y * r }; }
  function put(el, o) { Object.keys(o).forEach(function (k) { el.setAttribute(k, String(o[k])); }); }
  function txt(x, y, s, size, col) {
    return '<text x="' + r1(clamp(x, 16, W - 16)) + '" y="' + r1(clamp(y, 16, H - 6)) + '" direction="ltr" text-anchor="middle" font-family="Secular One, sans-serif"'
      + ' font-size="' + (size || 14) + '" font-weight="700" fill="' + col + '" style="paint-order:stroke;stroke:#fff;stroke-width:3px;stroke-linejoin:round">' + s + '</text>';
  }
  /* Angle mark between two directions (degrees, mathematical orientation) with a label. */
  function mark(c, a1, a2, r, col, label, badge) {
    var dl = norm(a2 - a1), p1 = at(c, a1, r), p2 = at(c, a1 + dl, r), lp = at(c, a1 + dl / 2, r + (badge ? 17 : 19));
    var out = '<path d="M' + r1(p1.x) + ' ' + r1(p1.y) + ' A' + r + ' ' + r + ' 0 0 ' + (dl > 0 ? 0 : 1) + ' ' + r1(p2.x) + ' ' + r1(p2.y)
      + '" fill="none" stroke="' + col + '" stroke-width="3.5" stroke-linecap="round"/>';
    if (badge) {
      var bx = clamp(lp.x, 14, W - 14), by = clamp(lp.y, 14, H - 14);
      out += '<circle cx="' + r1(bx) + '" cy="' + r1(by) + '" r="11" fill="' + col + '"/>'
        + '<text x="' + r1(bx) + '" y="' + r1(by + 5) + '" text-anchor="middle" font-family="Secular One, sans-serif" font-size="14" font-weight="700" fill="#fff">' + label + '</text>';
    } else if (label) out += txt(lp.x, lp.y + 5, label, 14, col);
    return out;
  }
  function line(a, b, col, w, dash) {
    return '<line x1="' + r1(a.x) + '" y1="' + r1(a.y) + '" x2="' + r1(b.x) + '" y2="' + r1(b.y) + '" stroke="' + col + '" stroke-width="' + w + '"'
      + (dash ? ' stroke-dasharray="8 6"' : '') + ' stroke-linecap="round"/>';
  }
  function poly(V) {
    return '<polygon points="' + V.map(function (p) { return r1(p.x) + ',' + r1(p.y); }).join(' ') + '" fill="' + SOFT + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>';
  }
  /* Triangle from interior angles; the side from the previous vertex is extended beyond vertex "i". */
  function fitTri(ang, i, box) {
    var L = 100, s = L * Math.sin(rad(ang[1])) / Math.sin(rad(ang[2]));
    var raw = [{ x: 0, y: 0 }, { x: L, y: 0 }, { x: s * Math.cos(rad(ang[0])), y: -s * Math.sin(rad(ang[0])) }];
    var p = (i + 2) % 3, e0 = angTo(raw[p], raw[i]), tip = at(raw[i], e0, 0.5 * L);
    var all = raw.concat([tip]);
    var x0 = Math.min.apply(null, all.map(function (q) { return q.x; })), x1 = Math.max.apply(null, all.map(function (q) { return q.x; }));
    var y0 = Math.min.apply(null, all.map(function (q) { return q.y; })), y1 = Math.max.apply(null, all.map(function (q) { return q.y; }));
    var k = Math.min(box.w / (x1 - x0), box.h / (y1 - y0));
    function tr(q) { return { x: box.cx + (q.x - (x0 + x1) / 2) * k, y: box.cy + (q.y - (y0 + y1) / 2) * k }; }
    return { V: raw.map(tr), tip: tr(tip) };
  }
  /* Draw a fitted triangle with its exterior mark; labels: {ext, adj, rem0, rem1} (rem0 at the next vertex). */
  function drawTri(ang, i, box, lab, badge) {
    var T = fitTri(ang, i, box), V = T.V, n = (i + 1) % 3, p = (i + 2) % 3;
    var e0 = angTo(V[p], V[i]), toN = angTo(V[i], V[n]), toP = angTo(V[i], V[p]);
    function inner(j) { return [angTo(V[j], V[(j + 1) % 3]), angTo(V[j], V[(j + 2) % 3])]; }
    var a1 = inner(n), a2 = inner(p);
    return poly(V) + line(V[i], T.tip, EXT, 3, true)
      + mark(V[i], e0, toN, 36, EXT, lab.ext, badge) + mark(V[i], toN, toP, 22, ADJ, lab.adj, badge)
      + mark(V[n], a1[0], a1[1], 22, MAIN, lab.rem0, badge) + mark(V[p], a2[0], a2[1], 22, MAIN, lab.rem1, badge);
  }
  function stepperHtml(items) {
    return '<div class="stepper" dir="ltr" style="align-self:stretch;gap:8px">' + items.map(function (it) {
      function btn(d) {
        return '<button type="button" data-key="' + it.key + '" data-delta="' + d + '" aria-label="' + (d < 0 ? 'הקטן' : 'הגדל') + ' את '
          + it.label + ' ב־' + Math.abs(d) + ' מעלות">' + (d < 0 ? '−' : '+') + Math.abs(d) + '</button>';
      }
      return '<div class="unit" dir="ltr" style="gap:5px;padding:6px 6px"><bdi class="math var" dir="ltr" style="color:' + it.color + '">' + it.key + '</bdi>'
        + [-5, -1].map(btn).join('') + '<bdi class="var math" dir="ltr" data-value="' + it.key + '" style="min-width:46px" aria-live="polite"></bdi>'
        + [1, 5].map(btn).join('') + '</div>';
    }).join('') + '</div>';
  }
  function stripHtml(a, b) {
    return '<div class="sceneStrip" style="grid-template-columns:repeat(2,1fr)"><div><b>' + a + '</b><span class="math" dir="ltr" data-c="0"></span></div>'
      + '<div><b>' + b + '</b><span class="math" dir="ltr" data-c="1"></span></div></div>';
  }
  function cellSet(box, k, text) { box.querySelector('[data-c="' + k + '"]').textContent = text; }
  function keyStep(e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') return 1;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') return -1;
    if (e.key === 'PageUp') return 5;
    if (e.key === 'PageDown') return -5;
    return 0;
  }

  /* ---------- scene 1: identify ---------- */
  var ROUNDS = [
    { ang: [45, 65, 70], i: 2, nums: { ext: 3, adj: 1, rem: [2, 4] } },
    { ang: [50, 60, 70], i: 1, nums: { ext: 2, adj: 4, rem: [1, 3] } },
    { ang: [40, 75, 65], i: 0, nums: { ext: 4, adj: 3, rem: [1, 2] } }
  ];
  var BOX1 = { cx: 201, cy: 150, w: 250, h: 215 };
  function identifyScene(ctx) {
    var round = 0, phase = 0, finished = 0, nextBtn = null, numBtns = [];
    var strip = ctx.extra(stripHtml('משולש', 'עכשיו מסמנים'));
    ctx.register('pick', strip);
    function cur() { return ROUNDS[round]; }
    function labelsFor(R, reveal) {
      var a = R.ang, i = R.i, ext = 180 - a[i];
      if (reveal) return { ext: ext + '°', adj: a[i] + '°', rem0: a[(i + 1) % 3] + '°', rem1: a[(i + 2) % 3] + '°' };
      return { ext: R.nums.ext, adj: R.nums.adj, rem0: R.nums.rem[0], rem1: R.nums.rem[1] };
    }
    function render(reveal) {
      ctx.draw(drawTri(cur().ang, cur().i, BOX1, labelsFor(cur(), reveal), !reveal));
      cellSet(strip, 0, (round + 1) + ' מתוך 3');
      cellSet(strip, 1, reveal ? 'הושלם' : (phase === 0 ? 'חיצונית' : 'צמודה'));
      numBtns.forEach(function (b) { b.disabled = !!reveal; });
      nextBtn.disabled = !(reveal && round < 2);
    }
    function pick(n) {
      var R = cur(), N = R.nums;
      if (phase === 0) {
        if (n === N.ext) {
          phase = 1; ctx.sfx('correct'); render(false);
          ctx.note('נכון! זווית ' + n + ' נוצרה מהארכת הצלע, והיא מחוץ למשולש. עכשיו בחר את הפנימית הצמודה לה: זו שיושבת איתה על הקו הישר.', 'good');
        } else if (n === N.adj) {
          ctx.sfx('error'); ctx.note('זו פנימית: היא הצמודה לחיצונית, אבל היא בתוך המשולש. החיצונית נוצרת מהארכת צלע ויושבת מחוץ למשולש.');
        } else {
          ctx.sfx('error'); ctx.note('זו פנימית רחוקה, והיא בתוך המשולש. חפש את הזווית שנוצרת בין הצלע המורחבת לצלע הסמוכה, מחוץ למשולש.');
        }
      } else if (n === N.adj) {
        var a = R.ang, i = R.i, r0 = a[(i + 1) % 3], r1v = a[(i + 2) % 3];
        finished = Math.max(finished, round + 1);
        ctx.sfx('correct'); ctx.burst(12); render(true);
        ctx.caption(m((r0 + r1v) + '° = ' + r0 + '° + ' + r1v + '°'));
        ctx.note('הרחוקות הן ' + m(r0 + '°') + ' ו־' + m(r1v + '°') + '. החיצונית ' + m((r0 + r1v) + '° = ' + r0 + '° + ' + r1v + '°')
          + ', והצמודה ' + m('180° − ' + (r0 + r1v) + '° = ' + a[i] + '°') + '.', 'good');
        if (finished === 3) { ctx.solved(); } else ctx.point('nextTri', 'עבור למשולש הבא.');
      } else if (n === N.ext) {
        ctx.sfx('error'); ctx.note('זו החיצונית שכבר סימנת. עכשיו מחפשים את הפנימית שיושבת איתה על קו ישר.');
      } else {
        ctx.sfx('error'); ctx.note('זו פנימית רחוקה: היא לא נוגעת בקודקוד ההארכה. הצמודה יושבת עם החיצונית על הקו הישר.');
      }
    }
    [1, 2, 3, 4].forEach(function (n) {
      numBtns.push(ctx.button('זווית ' + n, function () { pick(n); }, { id: 'pick' + n }));
    });
    nextBtn = ctx.button('משולש הבא ←', function () {
      round = Math.min(2, round + 1); phase = 0; ctx.caption(''); render(false);
      ctx.note('משולש חדש, הארכה חדשה. בחר את הזווית החיצונית.');
    }, { ghost: true, id: 'nextTri', target: 'nextTri' });
    render(false);
    ctx.note('אליהו הרחיב צלע. לחץ על כפתור המספר, או הגע אליו עם Tab ובחר ב־Enter או Space: איזו זווית נוצרה מההארכה?');
  }

  /* ---------- scene 2: explore ext = a + b ---------- */
  function exploreScene(ctx) {
    var a = 40, b = 50, solvedOnce = false;
    var P = { x: 90, y: 255 }, Q = { x: 210, y: 255 };
    ctx.draw(FOCUS_CSS + '<g id="art"></g><g id="hR" tabindex="0" role="slider" aria-label="הקודקוד העליון. חיצים ימינה ושמאל משנים את a, חיצים למעלה ולמטה משנים את b, ו־Page משנה בחמש"'
      + ' aria-valuemin="30" aria-valuemax="100" aria-valuenow="40" aria-valuetext="" style="cursor:grab">'
      + '<circle class="ring" r="22" fill="none" stroke="' + INK + '" stroke-width="2" stroke-dasharray="4 3"/><circle r="34" fill="transparent"/>'
      + '<circle class="dot" r="10" fill="' + WARM + '" stroke="#fff" stroke-width="3"/></g>');
    var box = ctx.extra(stripHtml('הזווית החיצונית', 'החיצונית והצמודה') + '<div style="margin-top:8px">'
      + stepperHtml([{ key: 'a', color: MAIN, label: 'הזווית a' }, { key: 'b', color: MAIN, label: 'הזווית b' }]) + '</div>');
    ctx.register('controls', box);
    var art = ctx.el('art'), hR = ctx.el('hR');
    function render() {
      var q = 180 - a - b, ext = a + b;
      var s = 120 * Math.sin(rad(a + b)) / Math.sin(rad(b));
      var R = at(P, a, s);
      var tip = { x: Q.x + 100, y: Q.y }, aQ = angTo(Q, R);
      art.innerHTML = poly([P, Q, R]) + line(Q, tip, EXT, 3, true)
        + mark(P, 0, a, 30, MAIN, a + '°') + mark(R, angTo(R, P), angTo(R, Q), 26, MAIN, b + '°')
        + mark(Q, 180, aQ, 24, ADJ, q + '°') + mark(Q, 0, aQ, 42, EXT, ext + '°');
      hR.setAttribute('transform', 'translate(' + r1(R.x) + ' ' + r1(R.y) + ')');
      put(hR, { 'aria-valuenow': a, 'aria-valuemax': Math.min(100, 140 - b), 'aria-valuetext': 'a ' + a + ' מעלות, b ' + b + ' מעלות, החיצונית ' + ext + ' מעלות' });
      cellSet(box, 0, a + '° + ' + b + '° = ' + ext + '°');
      cellSet(box, 1, ext + '° + ' + q + '° = 180°');
      box.querySelector('[data-value="a"]').textContent = a + '°';
      box.querySelector('[data-value="b"]').textContent = b + '°';
      ctx.caption(m(ext + '° = ' + a + '° + ' + b + '°'));
    }
    function setAB(na, nb, acted) {
      na = clamp(Math.round(na), 30, 100); nb = clamp(Math.round(nb), 30, 100);
      if (na + nb > 140) { nb = 140 - na; if (nb < 30) { nb = 30; na = 110; } }
      if (na === a && nb === b) return;
      a = na; b = nb; render();
      var ext = a + b;
      if (ext === 110) {
        ctx.note('בדיוק ' + m('110°') + '! ' + m('110° = ' + a + '° + ' + b + '°') + ', ובנוסף ' + m('110° + ' + (180 - ext) + '° = 180°') + ' כי החיצונית והצמודה על קו ישר.', 'good');
        if (acted && !solvedOnce) { solvedOnce = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); } else ctx.sfx('tick');
      } else {
        ctx.sfx('tick');
        ctx.note('החיצונית עכשיו ' + m(ext + '°') + ', כלומר ' + m(a + '° + ' + b + '°') + '. ' + (ext < 110 ? 'כדי להגיע ל־' + m('110°') + ' צריך להגדיל את ' + m('a') + ' או את ' + m('b') + '.'
          : 'כדי להגיע ל־' + m('110°') + ' צריך להקטין את ' + m('a') + ' או את ' + m('b') + '.'));
      }
    }
    box.querySelectorAll('[data-delta]').forEach(function (bt) {
      bt.addEventListener('click', function () {
        var d = Number(bt.getAttribute('data-delta'));
        if (bt.getAttribute('data-key') === 'a') setAB(a + d, b, true); else setAB(a, b + d, true);
      });
    });
    hR.addEventListener('keydown', function (e) {
      var d = keyStep(e);
      if (!d) return;
      e.preventDefault();
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') setAB(a, b + d, true); else setAB(a + d, b, true);
    });
    ctx.drag(hR, {
      move: function (x, y) {
        var pt = { x: x, y: y }, na = angTo(P, pt), nq = 180 - angTo(Q, pt);
        setAB(na, 180 - na - nq, true);
      }
    });
    render();
    ctx.note('החיצונית היא ' + m('40° + 50° = 90°') + '. הגע ל־' + m('110°') + ' בגרירת הנקודה הכתומה, בכפתורי הפלוס והמינוס, או בחיצי המקלדת.');
  }

  /* ---------- dial scenes: one slider, a live drawing ---------- */
  function dialScene(cfg) {
    return function (ctx) {
      var v = cfg.init, solvedOnce = false, X0 = 50, X1 = 352, TY = 276;
      ctx.draw(FOCUS_CSS + '<g id="art"></g>' + line({ x: X0, y: TY }, { x: X1, y: TY }, LINE, 8)
        + '<g id="thumb" tabindex="0" role="slider" aria-label="' + cfg.aria + '" aria-valuemin="' + cfg.min + '" aria-valuemax="' + cfg.max
        + '" aria-valuenow="' + v + '" aria-valuetext="" style="cursor:grab"><circle class="ring" r="22" fill="none" stroke="' + INK + '" stroke-width="2" stroke-dasharray="4 3"/>'
        + '<circle r="34" fill="transparent"/><circle class="dot" r="12" fill="' + WARM + '" stroke="#fff" stroke-width="3"/></g>');
      var box = ctx.extra(stripHtml(cfg.cells[0], cfg.cells[1]) + '<div style="margin-top:8px">'
        + stepperHtml([{ key: cfg.key, color: MAIN, label: cfg.label }]) + '</div>');
      ctx.register('controls', box);
      var art = ctx.el('art'), thumb = ctx.el('thumb');
      function render() {
        var ok = v === cfg.target;
        art.innerHTML = cfg.draw(v, ok);
        thumb.setAttribute('transform', 'translate(' + r1(X0 + (v - cfg.min) / (cfg.max - cfg.min) * (X1 - X0)) + ' ' + TY + ')');
        put(thumb, { 'aria-valuenow': v, 'aria-valuetext': cfg.valText(v) });
        var c = cfg.strip(v);
        cellSet(box, 0, c[0]); cellSet(box, 1, c[1]);
        box.querySelector('[data-value="' + cfg.key + '"]').textContent = cfg.show(v);
        ctx.caption(cfg.caption(v));
      }
      function commit(nv, acted) {
        nv = clamp(Math.round(nv), cfg.min, cfg.max);
        if (nv === v) return;
        v = nv; render();
        var ok = v === cfg.target;
        ctx.note(cfg.note(v, ok), ok ? 'good' : null);
        if (ok && acted && !solvedOnce) { solvedOnce = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); } else ctx.sfx('tick');
      }
      box.querySelectorAll('[data-delta]').forEach(function (bt) {
        bt.addEventListener('click', function () { commit(v + Number(bt.getAttribute('data-delta')), true); });
      });
      thumb.addEventListener('keydown', function (e) {
        var d = keyStep(e);
        if (e.key === 'Home') { e.preventDefault(); commit(cfg.min, true); return; }
        if (e.key === 'End') { e.preventDefault(); commit(cfg.max, true); return; }
        if (!d) return;
        e.preventDefault(); commit(v + d, true);
      });
      ctx.drag(thumb, { move: function (x) { commit(cfg.min + (clamp(x, X0, X1) - X0) / (X1 - X0) * (cfg.max - cfg.min), true); } });
      render();
      ctx.note(cfg.start);
    };
  }
  var BOXS = { cx: 201, cy: 125, w: 235, h: 165 };
  var reverseScene = dialScene({
    min: 20, max: 100, init: 40, target: 75, key: 'b', label: 'הרחוקה b', aria: 'הרחוקה b. חיצים או Page משנים אותה',
    cells: ['סכום הרחוקות', 'החיצונית הנתונה'],
    start: 'נתון: חיצונית ' + m('125°') + ' ורחוקה ' + m('50°') + '. הזז את ' + m('b') + ' בגרירה, בכפתורים או בחיצים עד שהסכום יהיה ' + m('125°') + '.',
    draw: function (v) {
      return drawTri([50, 75, 55], 2, BOXS, { ext: '125°', adj: '55°', rem0: '50°', rem1: v + '°' }, false);
    },
    strip: function (v) { return ['50° + ' + v + '° = ' + (50 + v) + '°', '125°']; },
    show: function (v) { return v + '°'; },
    valText: function (v) { return 'b ' + v + ' מעלות, הסכום ' + (50 + v) + ' מעלות'; },
    caption: function (v) { return m('125° = 50° + ' + v + '°?'); },
    note: function (v, ok) {
      if (ok) return 'נכון: ' + m('125° − 50° = 75°') + '. כשהחיצונית ידועה, מחסירים ממנה את הרחוקה שידועה ומקבלים את הרחוקה השנייה.';
      return 'הסכום ' + m('50° + ' + v + '° = ' + (50 + v) + '°') + (50 + v > 125 ? ' גדול מ־' : ' קטן מ־') + m('125°') + '. '
        + (50 + v > 125 ? 'הקטן את ' : 'הגדל את ') + m('b') + '.';
    }
  });
  var algebraScene = dialScene({
    min: 5, max: 40, init: 10, target: 30, key: 'x', label: 'הערך x', aria: 'הערך x. חיצים או Page משנים אותו',
    cells: ['צד שמאל: החיצונית', 'צד ימין: סכום הרחוקות'],
    start: 'החיצונית ' + m('4x + 10') + ', הרחוקות ' + m('x + 30') + ' ו־' + m('2x + 10') + '. הזז את ' + m('x') + ' עד ששני הצדדים שווים.',
    draw: function (v, ok) {
      var lab = ok ? { ext: '130°', adj: '50°', rem0: '60°', rem1: '70°' } : { ext: '(4x + 10)°', adj: '?', rem0: '(x + 30)°', rem1: '(2x + 10)°' };
      return drawTri([60, 70, 50], 2, BOXS, lab, false);
    },
    strip: function (v) { return ['4·' + v + ' + 10 = ' + (4 * v + 10), '3·' + v + ' + 40 = ' + (3 * v + 40)]; },
    show: function (v) { return String(v); },
    valText: function (v) { return 'x שווה ' + v + ', צד שמאל ' + (4 * v + 10) + ', צד ימין ' + (3 * v + 40); },
    caption: function (v) { return m('4x + 10 = 3x + 40'); },
    note: function (v, ok) {
      if (ok) return m('4x + 10 = 3x + 40 ⇒ x = 30') + '. החיצונית ' + m('130°') + ', הרחוקות ' + m('60°') + ' ו־' + m('70°') + ', והצמודה ' + m('180° − 130° = 50°') + '.';
      return 'עכשיו ' + m((4 * v + 10) + '°') + (4 * v + 10 < 3 * v + 40 ? ' קטן מ־' : ' גדול מ־') + m((3 * v + 40) + '°') + '. '
        + (4 * v + 10 < 3 * v + 40 ? 'הגדל את ' : 'הקטן את ') + m('x') + '.';
    }
  });
  var obtuseScene = dialScene({
    min: 40, max: 150, init: 70, target: 130, key: 'e', label: 'החיצונית e', aria: 'הזווית החיצונית e. חיצים או Page משנים אותה',
    cells: ['הפנימית הצמודה', 'חצי מהחיצונית'],
    start: 'כשהחיצונית ' + m('70°') + ' הצמודה ' + m('110°') + ', קהה. הגע לחיצונית ' + m('130°') + ' וראה את חוצה החיצונית.',
    draw: function (v) {
      var q = 180 - v, P = { x: 80, y: 225 }, Q = { x: 215, y: 225 }, R = at(Q, 180 - q, 115);
      var h = v / 2, tip = { x: Q.x + 105, y: Q.y }, bis = at(Q, h, 92);
      var cap = q > 90 ? 'קהה ' : '';
      return poly([P, Q, R]) + line(Q, tip, EXT, 3, true) + line(Q, bis, GOOD, 3, true)
        + mark(Q, 180, v, 22, ADJ, q + '°') + mark(Q, 0, h, 46, GOOD, r1(h) + '°') + mark(Q, h, v, 58, GOOD, r1(h) + '°')
        + mark(Q, 0, v, 34, EXT, v + '°') + (cap ? txt(P.x + 45, P.y - 12, 'זווית קהה', 13, ADJ) : '');
    },
    strip: function (v) { return ['180° − ' + v + '° = ' + (180 - v) + '°', v + '° ÷ 2 = ' + r1(v / 2) + '°']; },
    show: function (v) { return v + '°'; },
    valText: function (v) { return 'החיצונית ' + v + ' מעלות, הצמודה ' + (180 - v) + ' מעלות'; },
    caption: function (v) { return m(v + '° + ' + (180 - v) + '° = 180°'); },
    note: function (v, ok) {
      if (ok) return 'החוצה מחלק ' + m('130°') + ' לשתי זוויות שוות: ' + m('130° ÷ 2 = 65°') + '. הצמודה היא ' + m('50°') + '.';
      var q = 180 - v;
      return q > 90 ? 'הצמודה ' + m(q + '°') + ' קהה, ולכן החיצונית ' + m(v + '°') + ' חדה. חיצונית קטנה מ־' + m('90°') + ' פירושה פנימית קהה.'
        : 'החיצונית ' + m(v + '°') + ' והצמודה ' + m(q + '°') + '. החוצה יוצר שתי זוויות של ' + m(r1(v / 2) + '°') + '. יעד: ' + m('130°') + '.';
    }
  });

  var steps = [
    {
      mode: 'intro', tA: 'זווית חיצונית של משולש', sub: 'מאריכים צלע, מזהים את הצמודה והרחוקות, ומגלים כלל שימושי.',
      tip: 'שלום, אני אליהו. כשמאריכים צלע של משולש נוצרת זווית חדשה מחוץ למשולש. נגלה למה היא שווה.',
      emoji: '📐', eq: m('110° = 45° + 65°'),
      note: 'הזווית החיצונית שווה לסכום שתי הפנימיות הרחוקות. בכל סצנה אפשר לפעול בגרירה, בכפתורי המסך או במקלדת: Tab, Enter, Space וחיצים.',
      cue: 'לחץ כדי להתחיל', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מי החיצונית, מי הצמודה?',
      sub: 'בכל משולש הורחבה צלע. בחר בכפתורי המספרים, או ב־Tab ו־Enter, את החיצונית ואחר כך את הצמודה.',
      tip: 'החיצונית נוצרת מהארכת צלע ויושבת מחוץ למשולש. הצמודה לה יושבת איתה על הקו הישר. שתי האחרות הן הרחוקות.',
      cue: 'זהה חיצונית וצמודה בשלושת המשולשים', cueDone: 'זיהית את כולם. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש שבו הורחבה צלע אחת. ארבע זוויות ממוספרות: החיצונית, הצמודה לה ושתי פנימיות רחוקות',
      nudge: { target: 'pick', text: 'חפש את הזווית שנוצרה מחוץ למשולש, בהמשך הצלע.' }, setup: identifyScene
    },
    {
      mode: 'scene', tA: 'החיצונית שווה לסכום הרחוקות',
      sub: 'גרור את הנקודה הכתומה, או השתמש בכפתורי הפלוס והמינוס או בחיצי המקלדת. הגע לחיצונית של 110°.',
      tip: 'שתי הפנימיות הרחוקות הן a ו־b. הזווית החיצונית היא תמיד הסכום שלהן. הגע ל־110°.',
      cue: 'הגע לחיצונית 110°', cueDone: 'החיצונית היא 110°. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש עם צלע מורחבת. שתי זוויות רחוקות a ו־b, הצמודה והחיצונית, שמתעדכנות בזמן הזזת הקודקוד העליון',
      nudge: { target: 'controls', text: 'שנה את a או את b עד שהסכום שלהן יהיה 110°.' }, setup: exploreScene
    },
    {
      mode: 'quiz', tA: 'מחשבים חיצונית', sub: 'במשולש שתי הפנימיות הרחוקות הן ' + m('40°') + ' ו־' + m('75°') + '. מה הזווית החיצונית?',
      tip: 'החיצונית שווה לסכום שתי הרחוקות. חבר רק אותן.', btn: 'המשך ←',
      win: 'נכון. ' + m('40° + 75° = 115°') + '.', wrongSay: 'חבר רק את שתי הרחוקות, ובדוק את החיבור.',
      opts: [
        { t: m('115°'), c: true, f: m('40° + 75° = 115°') + '. החיצונית שווה לסכום שתי הרחוקות.' },
        { t: m('65°'), f: 'זו הצמודה: ' + m('180° − 115° = 65°') + '. היא משלימה את החיצונית ל־' + m('180°') + ', אבל אינה החיצונית.' },
        { t: m('105°'), f: 'טעות בחיבור. בדוק שוב: ' + m('40° + 75°') + ' אינו ' + m('105°') + '.' },
        { t: m('140°'), f: 'חיברת את הצמודה ' + m('65°') + ' לרחוקה ' + m('75°') + '. הצמודה לא נספרת בסכום הרחוקות.' }
      ],
      hints: ['החיצונית נוצרת מהארכת צלע.', 'הרחוקות הן הפנימיות שלא נוגעות בקודקוד ההארכה.', m('40° + 75°') + ' נותן את החיצונית.']
    },
    {
      mode: 'scene', tA: 'כיוון הפוך: מוצאים רחוקה',
      sub: 'ידועות החיצונית ' + 'והרחוקה האחת. הזז את b בגרירה, בכפתורים או בחיצים עד שהסכום יתאים.',
      tip: 'כשהחיצונית ידועה, מחסירים ממנה את הרחוקה שידועה. נסה: הסכום חייב להגיע ל־125°.',
      cue: 'מצא את b שמשלים את הסכום ל־125°', cueDone: 'מצאת את הרחוקה. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש עם חיצונית 125 מעלות, רחוקה אחת 50 מעלות ורחוקה נעלמת b שאפשר לשנות',
      nudge: { target: 'controls', text: 'הסכום של 50° ו־b צריך להיות החיצונית, 125°.' }, setup: reverseScene
    },
    {
      mode: 'quiz', tA: 'מוצאים רחוקה', sub: 'החיצונית היא ' + m('125°') + ', ואחת הרחוקות ' + m('50°') + '. מה הרחוקה השנייה?',
      tip: 'החיצונית היא הסכום. כדי למצוא חלק ממנו, מחסירים.', btn: 'המשך ←',
      win: 'נכון. ' + m('125° − 50° = 75°') + '.', wrongSay: 'החיצונית שווה לסכום הרחוקות, ולכן מחסירים ממנה את הרחוקה הידועה.',
      opts: [
        { t: m('75°'), c: true, f: m('125° − 50° = 75°') + '. בדיקה: ' + m('50° + 75° = 125°') + '.' },
        { t: m('175°'), f: 'חיברת ' + m('125° + 50°') + '. הרחוקה קטנה מהחיצונית, לכן צריך לחסר.' },
        { t: m('55°'), f: 'חישבת ' + m('180° − 125°') + ', וזו הצמודה. כאן מבקשים רחוקה, לכן מחסירים ' + m('125° − 50°') + '.' },
        { t: m('65°'), f: 'טעות בחיסור. ' + m('125° − 50°') + ' הוא ' + m('75°') + ', בדוק את הספרות.' }
      ],
      hints: ['החיצונית היא סכום שתי הרחוקות.', 'אם ידוע הסכום ואחד המחוברים, מחסירים.', m('125° − 50°') + ' נותן את התשובה.']
    },
    {
      mode: 'scene', tA: 'משוואה עם זווית חיצונית',
      sub: 'החיצונית שווה לסכום הרחוקות. הזז את x בגרירה, בכפתורים או בחיצים, עד ששני הצדדים שווים.',
      tip: 'כותבים משוואה: החיצונית שווה לסכום שתי הרחוקות. נסה ערכים עד שהצדדים יתאזנו.',
      cue: 'מצא את x ששני הצדדים בו שווים', cueDone: 'שני הצדדים שווים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש עם חיצונית 4x ועוד 10, רחוקות x ועוד 30 ו־2x ועוד 10, ובקרת x לשינוי הערך',
      nudge: { target: 'controls', text: 'השווה את שני צדי המשוואה שבמסגרת.' }, setup: algebraScene
    },
    {
      mode: 'quiz', tA: 'פותרים משוואה', sub: 'חיצונית ' + m('4x + 10') + ', רחוקות ' + m('x + 30') + ' ו־' + m('2x + 10') + '. מה x?',
      tip: 'כתוב ' + m('4x + 10 = (x + 30) + (2x + 10)') + ', חבר את אגף ימין ופתור.', btn: 'המשך ←',
      win: 'נכון. ' + m('4x + 10 = 3x + 40') + ', ולכן ' + m('x = 30') + '.', wrongSay: 'חבר תחילה את אגף ימין, ואחר כך העבר אגפים והפוך סימן.',
      opts: [
        { t: m('x = 30'), c: true, f: m('4x + 10 = 3x + 40') + ' ⇒ ' + m('x = 30') + '. החיצונית ' + m('130°') + ', הרחוקות ' + m('60°') + ' ו־' + m('70°') + '.' },
        { t: m('x = 50'), f: 'בהעברת ' + m('10') + ' לאגף ימין צריך לחסר: ' + m('x = 40 − 10') + ', לא ' + m('40 + 10') + '.' },
        { t: m('x = 40'), f: 'שכחת את ' + m('+ 10') + ' באגף שמאל. ' + m('4x + 10 = 3x + 40') + ' נותן ' + m('x = 30') + '.' },
        { t: m('x = 20'), f: 'סכום הקבועים באגף ימין הוא ' + m('30 + 10 = 40') + ', לא ' + m('30') + '.' }
      ],
      hints: ['חבר את שתי הרחוקות: ' + m('(x + 30) + (2x + 10)') + '.', 'אגף ימין הוא ' + m('3x + 40') + '.', 'פתור ' + m('4x + 10 = 3x + 40') + '.']
    },
    {
      mode: 'scene', tA: 'צמודה קהה וחוצה חיצונית',
      sub: 'הזז את החיצונית בגרירה, בכפתורים או בחיצים. הגע ל־130° וראה את החוצה.',
      tip: 'חיצונית וצמודה משלימות ל־180°. כשהצמודה קהה, החיצונית חדה. חוצה חיצונית מחלק אותה לשתי זוויות שוות.',
      cue: 'הגע לחיצונית 130°', cueDone: 'החוצה יוצר שתי זוויות של 65°. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש עם צלע מורחבת, חיצונית משתנה, צמודה ותוצר של חוצה החיצונית שמחלק אותה לשתי זוויות שוות',
      nudge: { target: 'controls', text: 'העלה את החיצונית ל־130° ובדוק את שני החצאים.' }, setup: obtuseScene
    },
    {
      mode: 'quiz', tA: 'צמודה לזווית קהה', sub: 'במשולש יש פנימית קהה של ' + m('110°') + '. מה הזווית החיצונית הצמודה לה?',
      tip: 'החיצונית והצמודה משלימות ל־' + m('180°') + '.', btn: 'לסיכום ←',
      win: 'נכון. ' + m('180° − 110° = 70°') + '.', wrongSay: 'חיצונית וצמודה על קו ישר, ולכן סכומן ' + m('180°') + '.',
      opts: [
        { t: m('70°'), c: true, f: m('180° − 110° = 70°') + '. הצמודה קהה, ולכן החיצונית חדה.' },
        { t: m('110°'), f: 'זה גודל הפנימית עצמה. החיצונית משלימה אותה ל־' + m('180°') + '.' },
        { t: m('250°'), f: 'חישבת ' + m('360° − 110°') + '. קו ישר הוא ' + m('180°') + ', לא ' + m('360°') + '.' },
        { t: m('290°'), f: 'חיברת ' + m('180° + 110°') + '. כדי להשלים לקו ישר מחסירים.' }
      ],
      hints: ['הפנימית והחיצונית הצמודות לה יושבות על קו ישר.', 'קו ישר הוא ' + m('180°') + '.', m('180° − 110°') + ' נותן את התשובה.']
    },
    {
      mode: 'finish', tA: 'סיימת את הזווית החיצונית',
      sub: 'החיצונית שווה לסכום שתי הרחוקות, והצמודה משלימה אותה ל־180°.',
      tip: 'כל הכבוד. זיהית, חישבת בשני הכיוונים, פתרת משוואה ובדקת צמודה קהה.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻', finalLead: 'מה שלמדת:',
      formula: m('ext = a + b') + ' · ' + m('ext + c = 180°')
    }
  ];
  function rollTri() {
    var set = [30, 40, 50, 60, 70, 80], a, b, c;
    do { a = set[Math.floor(Math.random() * 6)]; b = set[Math.floor(Math.random() * 6)]; c = 180 - a - b; } while (c < 30 || c > 110);
    return [a, b, c];
  }
  window.NoamGame.boot({
    slug: 'exterior-angle-triangle-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 3, name: 'חיצונית כסכום הרחוקות', math: '40° + 75° = 115°' },
      { step: 5, name: 'מציאת רחוקה מהחיצונית', math: '125° − 50° = 75°' },
      { step: 7, name: 'משוואה עם זווית חיצונית', math: '4x + 10 = 3x + 40' },
      { step: 9, name: 'חיצונית וצמודה קהה', math: '180° − 110° = 70°' }
    ],
    bonus: {
      label: 'סכום שלוש החיצוניות', closeLabel: 'סגור את הבונוס',
      hint: 'הארך כל צלע וחבר את שלוש החיצוניות.',
      setup: function (box, ctx) {
        var tri = [50, 60, 70], shown = [false, false, false];
        box.innerHTML = '<div class="bTitle">סכום שלוש החיצוניות</div>'
          + '<div class="bSub">הארך כל אחת משלוש הצלעות, בלחיצה או ב־Enter, וראה מה מקבלים כשמחברים את החיצוניות.</div>'
          + '<div class="bChip" data-tri dir="ltr"></div>'
          + '<div class="bForms" data-forms dir="ltr"></div>'
          + '<div class="bOk" data-ok role="status" aria-live="polite" hidden></div>'
          + [0, 1, 2].map(function (k) { return '<button type="button" class="bDice" data-ext="' + k + '">הארך צלע ' + (k + 1) + '</button>'; }).join('')
          + '<button type="button" class="bDice" data-roll>🎲 משולש חדש</button>';
        var forms = box.querySelector('[data-forms]'), ok = box.querySelector('[data-ok]');
        function draw() {
          box.querySelector('[data-tri]').textContent = tri.join('° ') + '°';
          var rows = [], sum = 0, all = true;
          shown.forEach(function (on, k) {
            if (on) { rows.push('<div>180° − ' + tri[k] + '° = ' + (180 - tri[k]) + '°</div>'); sum += 180 - tri[k]; } else all = false;
          });
          if (all) rows.push('<div style="color:' + GOOD + '">' + (180 - tri[0]) + '° + ' + (180 - tri[1]) + '° + ' + (180 - tri[2]) + '° = ' + sum + '°</div>');
          forms.innerHTML = rows.join('');
          ok.hidden = !all;
          if (all) ok.textContent = 'תמיד ' + sum + ' מעלות: כל חיצונית היא 180° פחות הפנימית שלה, ושלוש הפנימיות יחד 180°: 540° − 180° = 360°.';
        }
        box.querySelectorAll('[data-ext]').forEach(function (bt) {
          bt.addEventListener('click', function () { shown[Number(bt.getAttribute('data-ext'))] = true; ctx.sfx('click'); draw(); });
        });
        box.querySelector('[data-roll]').addEventListener('click', function () { tri = rollTri(); shown = [false, false, false]; ctx.sfx('click'); draw(); });
        draw();
      }
    }
  });
}());
